export interface WebMcpToolInput {
  readonly route?: string;
  readonly text?: string;
  readonly within?: string;
  readonly kind?: string;
  readonly closed?: boolean;
  readonly from?: number;
  readonly steps?: {
    readonly ref: string;
    readonly action: string;
    readonly args?: unknown[];
  }[];
}

export interface WebMcpToolDefinition {
  readonly annotations?: {
    readonly consequentialHint?: boolean;
    readonly readOnlyHint?: boolean;
    readonly untrustedContentHint?: boolean;
  };
  readonly name: string;
  readonly title?: string;
  readonly description: string;
  readonly inputSchema: object;
  readonly execute: (
    input?: WebMcpToolInput,
    context?: { readonly signal?: AbortSignal | undefined }
  ) => object | Promise<object>;
}

export interface ModelContext {
  readonly registerTool?: (
    tool: WebMcpToolDefinition,
    options?: { readonly signal?: AbortSignal }
  ) => Promise<void> | void;
  readonly unregisterTool?: (name: string) => Promise<void> | void;
  readonly waitForToolsUntil?: (promise: Promise<unknown>) => void;
}

declare global {
  interface Document {
    readonly modelContext?: ModelContext;
  }

  interface Navigator {
    readonly modelContext?: ModelContext;
  }
}

let started = false;

const noop = () => {
  // No WebMCP host present or bridge already active.
};

const isMc = (v: unknown): v is ModelContext =>
  typeof v === "object" &&
  v !== null &&
  "registerTool" in v &&
  typeof v.registerTool === "function";

const getMc = () => {
  if (isMc(document.modelContext)) {
    return document.modelContext;
  }

  return isMc(navigator.modelContext) ? navigator.modelContext : undefined;
};

export const startAgentBridge = (): (() => void) => {
  if (started || typeof document === "undefined") {
    return noop;
  }

  const mc = getMc();

  if (!mc) {
    return noop;
  }

  started = true;
  let disposed = false;
  let disposeRuntime: (() => void) | undefined;

  const ready = (async () => {
    try {
      const { mountAgentRuntime } = await import("./agent-runtime");

      if (disposed) {
        return;
      }

      const mounted = mountAgentRuntime(mc);
      disposeRuntime = mounted.dispose;
      await mounted.ready;
    } catch {
      // Optional WebMCP never breaks the app.
    }
  })();

  mc.waitForToolsUntil?.(ready);

  return () => {
    disposed = true;
    disposeRuntime?.();
    disposeRuntime = undefined;
    started = false;
  };
};
