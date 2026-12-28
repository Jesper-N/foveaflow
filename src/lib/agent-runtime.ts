import { indexableDrillRoutes } from "$lib/content/content";
import { contentPages } from "$lib/content/pages";
import { legalPageLinks, medicalDisclaimer } from "$lib/content/site-meta";
import type { agentTools, createAgent } from "@ui-sdk/svelte/agent";

import type {
  ModelContext,
  WebMcpToolDefinition,
  WebMcpToolInput,
} from "./agent";

const ROUTES = new Map<string, string>([
  ["home", "/"],
  ["guide", "/guide/"],
  ...indexableDrillRoutes.map((r): readonly [string, string] => [
    r.slug,
    r.path,
  ]),
  ...contentPages.map((p): readonly [string, string] => [p.slug, p.path]),
]);

const ROUTE_KEYS = [...ROUTES.keys()];
const toUrl = (p: string) => new URL(p, location.origin).toString();
let sharedUiAgent: ReturnType<typeof createAgent> | null = null;

const siteTools: readonly WebMcpToolDefinition[] = [
  {
    annotations: { readOnlyHint: false },
    description:
      "Open a FoveaFlow drill, guide, article, or legal route in the current browser tab.",
    execute: (input) => {
      const path = ROUTES.get(input?.route ?? "");

      if (path === undefined) {
        return {
          error: `Unknown route. Choose one of: ${ROUTE_KEYS.join(", ")}.`,
        };
      }

      const opened = toUrl(path);
      location.assign(opened);

      return { opened };
    },
    inputSchema: {
      additionalProperties: false,
      properties: {
        route: {
          description: "The FoveaFlow route to open.",
          enum: ROUTE_KEYS,
          type: "string",
        },
      },
      required: ["route"],
      type: "object",
    },
    name: "open_foveaflow_route",
    title: "Open FoveaFlow Route",
  },
  {
    annotations: { readOnlyHint: true },
    description:
      "Return public FoveaFlow discovery, documentation, and safety resources.",
    execute: () => ({
      app: toUrl("/"),
      guide: toUrl("/guide/"),
      llms: toUrl("/llms.txt"),
      note: medicalDisclaimer,
      pricing: toUrl("/pricing.md"),
      privacy: toUrl(legalPageLinks.privacy.path),
      sitemap: toUrl("/sitemap.xml"),
      terms: toUrl(legalPageLinks.terms.path),
    }),
    inputSchema: {
      additionalProperties: false,
      properties: {},
      type: "object",
    },
    name: "get_foveaflow_resources",
    title: "Get FoveaFlow Resources",
  },
];

const toolErr = (name: string, message: string) =>
  name === "act"
    ? { error: { message, step: 0 }, ok: false }
    : { error: message };

const runUiTool = async (
  agent: ReturnType<typeof createAgent>,
  name: string,
  signal: AbortSignal,
  input?: WebMcpToolInput
): Promise<object> => {
  if (signal.aborted) {
    return toolErr(name, "Aborted");
  }

  if (name === "snapshot") {
    return agent.snapshot();
  }

  if (name === "query") {
    return await agent.query(input ?? {});
  }

  return input && Array.isArray(input.steps)
    ? await agent.act({ ...input, steps: input.steps }, { signal })
    : toolErr(name, 'act requires { "steps": [...] }.');
};

const toUiTool = (
  agent: ReturnType<typeof createAgent>,
  tool: (typeof agentTools)[number],
  mountSignal: AbortSignal
): WebMcpToolDefinition => ({
  annotations: {
    consequentialHint: tool.name === "act",
    readOnlyHint: tool.name === "snapshot",
    untrustedContentHint: true,
  },
  description: tool.description,
  execute: async (input, context) => {
    try {
      const signal = context?.signal
        ? AbortSignal.any([mountSignal, context.signal])
        : mountSignal;

      return await runUiTool(agent, tool.name, signal, input);
    } catch (error) {
      return toolErr(
        tool.name,
        error instanceof Error ? error.message : String(error)
      );
    }
  },
  inputSchema: tool.inputSchema,
  name: tool.name,
});

export const mountAgentRuntime = (mc: ModelContext) => {
  const controller = new AbortController();
  const { signal } = controller;
  const owned: string[] = [];

  const register = async (tool: WebMcpToolDefinition) => {
    if (signal.aborted || !mc.registerTool) {
      return;
    }

    try {
      await mc.registerTool(tool, { signal });
      owned.push(tool.name);
    } catch {
      // Ignore polyfill registration errors.
    }
  };

  const ready = Promise.all([
    ...siteTools.map(register),
    ...(document.querySelector("[data-slot]") === null
      ? []
      : [
          (async () => {
            try {
              const { agentTools: uiTools, createAgent: makeUiAgent } =
                await import("@ui-sdk/svelte/agent");

              if (signal.aborted) {
                return;
              }

              sharedUiAgent ??= makeUiAgent({
                allow: (step) => step.confirm === undefined,
              });

              const uiAgent = sharedUiAgent;
              await Promise.all(
                uiTools.map(async (t) => {
                  await register(toUiTool(uiAgent, t, signal));
                })
              );
            } catch {
              // Site tools remain active if UI agent chunk fails.
            }
          })(),
        ]),
  ]);

  return {
    dispose: () => {
      controller.abort();

      for (const name of owned.splice(0)) {
        void Promise.resolve(mc.unregisterTool?.(name)).catch(() => {
          // Ignore teardown unregister errors.
        });
      }
    },
    ready,
  };
};
