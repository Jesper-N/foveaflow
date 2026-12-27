<script lang="ts" module>
  import { createTooltipController } from "@ui-sdk/svelte/tooltip";
  import { getContext, setContext } from "svelte";

  interface TipPayload {
    readonly shortcut?: string | undefined;
    readonly text: string;
  }

  type TipController = ReturnType<typeof createTooltipController<TipPayload>>;

  const KEY = Symbol("tooltip-group");

  export const getTooltipGroup = (): TipController | undefined =>
    getContext<TipController | undefined>(KEY);
</script>

<script lang="ts">
  import {
    Tooltip,
    TooltipArrow,
    TooltipContent,
  } from "@ui-sdk/svelte/tooltip";
  import type { TooltipContentState } from "@ui-sdk/svelte/tooltip";
  import type { ComponentProps, Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";
  import { on } from "svelte/events";

  interface Props {
    side?: "top" | "bottom" | "left" | "right" | "start" | "end";
    offset?: number;
    highlight?: boolean;
    class?: ClassValue;
    children: Snippet<[TipController]>;
  }

  let {
    side = "top",
    offset = 8,
    highlight = false,
    class: className,
    children,
  }: Props = $props();

  const BLOCKING_POPUP =
    "[data-slot='select-content'][data-open],[data-slot='popover-content'][data-open],[data-slot='dialog-content'][data-open]";

  const controller = createTooltipController<TipPayload>();

  setContext(KEY, controller);

  const handleOpenChange: NonNullable<
    ComponentProps<typeof Tooltip>["onOpenChange"]
  > = (open, details) => {
    if (!open || details.reason !== "trigger-hover") {
      return;
    }

    const target = details.event?.target ?? null;

    for (const popup of document.querySelectorAll(BLOCKING_POPUP)) {
      if (!(target instanceof Node) || !popup.contains(target)) {
        details.cancel();

        return;
      }
    }
  };

  const wireHighlight: Attachment<HTMLElement> = (group) => {
    const pill = highlight
      ? group.querySelector<HTMLElement>("[data-hover-highlight]")
      : null;

    if (!pill) {
      return;
    }

    let lit: HTMLElement | null = null;
    let timer: number | undefined;

    const itemIn = (target: EventTarget | null) => {
      const el =
        target instanceof Element
          ? target.closest<HTMLElement>("button,a")
          : null;

      return el && group.contains(el) ? el : null;
    };

    const clear = () => {
      window.clearTimeout(timer);
      timer = undefined;
      pill.toggleAttribute("data-open", false);
      lit = null;
    };

    const light = (item: HTMLElement, force = false) => {
      if (
        (!force && item === lit) ||
        group.querySelector('[aria-expanded="true"]') !== null
      ) {
        return;
      }

      window.clearTimeout(timer);
      const tr = item.getBoundingClientRect();
      const gr = group.getBoundingClientRect();

      const travel =
        lit === null || force
          ? 0
          : Math.sign(tr.left - lit.getBoundingClientRect().left);

      const raw = getComputedStyle(item).borderTopLeftRadius;
      const px = Number(raw.replace(/px$/u, ""));

      const radius = Number.isFinite(px)
        ? `${Math.min(px, Math.min(tr.width, tr.height) / 2)}px`
        : raw;

      pill.dataset["travel"] = String(travel);
      pill.style.setProperty("left", `${tr.left - gr.left}px`);
      pill.style.setProperty("right", `${gr.right - tr.right}px`);
      pill.style.setProperty("border-radius", radius);
      pill.toggleAttribute("data-open", true);
      lit = item;
    };

    const ro = new ResizeObserver(() => {
      if (lit) {
        light(lit, true);
      }
    });

    ro.observe(group);

    const stops = [
      on(group, "pointerover", (e) => {
        const item = itemIn(e.target);

        if (e.pointerType !== "touch" && item) {
          light(item);
        }
      }),
      on(group, "pointerout", (e) => {
        if (!itemIn(e.relatedTarget)) {
          window.clearTimeout(timer);
          timer = window.setTimeout(clear, 140);
        }
      }),
      on(group, "pointerdown", clear),
      on(group, "focusout", clear),
      on(window, "blur", clear),
    ];

    return () => {
      ro.disconnect();
      clear();

      for (const stop of stops) {
        stop();
      }
    };
  };
</script>

<div
  class={["group/tips relative isolate", className]}
  {@attach wireHighlight}
  data-highlight={highlight ? "" : undefined}
>
  {#if highlight}
    <span
      class="hover-pill pointer-events-none absolute inset-y-0 -z-1 rounded-full bg-fill-hover opacity-0 group-has-aria-expanded/tips:opacity-0! data-open:opacity-100 forced-colors:border forced-colors:border-[Highlight]"
      aria-hidden="true"
      data-hover-highlight
    ></span>
  {/if}
  {@render children(controller)}
  <Tooltip
    closeDelay={280}
    {controller}
    delay={300}
    onOpenChange={handleOpenChange}
    type="description"
  >
    <TooltipContent
      class="morph-tip flex h-6.5 items-center gap-1.5 overflow-visible rounded-full border-0 bg-primary px-2.5 text-xs font-medium whitespace-nowrap text-primary-foreground shadow-menu forced-colors:border forced-colors:border-[CanvasText]"
      arrowPadding={10}
      collisionPadding={8}
      data-agent-hidden=""
      {side}
      sideOffset={offset}
    >
      {#snippet children(state: TooltipContentState<TipPayload>)}
        <TooltipArrow
          class="size-1.5 rotate-45 rounded-[1px] bg-primary data-[side=bottom]:top-[-2.5px] data-[side=left]:right-[-2.5px] data-[side=right]:left-[-2.5px] data-[side=top]:bottom-[-2.5px] forced-colors:hidden"
        />
        {#if state.payload}
          <span>{state.payload.text}</span>
          {#if state.payload.shortcut}
            <kbd
              class="-me-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary-foreground/15 px-1.5 font-sans text-2xs font-semibold ring-1 ring-primary-foreground/12 ring-inset forced-colors:border forced-colors:border-[CanvasText]"
              aria-hidden="true"
            >
              {state.payload.shortcut}
            </kbd>
          {/if}
        {/if}
      {/snippet}
    </TooltipContent>
  </Tooltip>
</div>

<style>
  .hover-pill {
    --pop: 80ms var(--ease-out);
    --lead: 190ms var(--ease-edge-lead);
    --trail: 300ms var(--ease-edge-trail);

    transition: opacity var(--pop);
  }

  .hover-pill:global([data-open]) {
    --pop: 160ms var(--ease-out);
  }

  .hover-pill:global([data-travel="1"]) {
    transition:
      right var(--lead),
      left var(--trail),
      border-radius var(--lead),
      opacity var(--pop);
  }

  .hover-pill:global([data-travel="-1"]) {
    transition:
      left var(--lead),
      right var(--trail),
      border-radius var(--lead),
      opacity var(--pop);
  }

  :global(.morph-tip) {
    transform-origin: var(--transform-origin);
    transition:
      left 190ms var(--ease-edge-lead),
      top 190ms var(--ease-edge-lead),
      opacity 160ms var(--ease-out),
      scale 160ms var(--ease-out);
  }

  :global(.morph-tip:is([data-starting-style], [data-ending-style])) {
    opacity: 0;
    scale: 0.85;
  }

  :global(.morph-tip[data-ending-style]) {
    transition:
      opacity 80ms var(--ease-out),
      scale 80ms var(--ease-out);
  }

  @media (prefers-reduced-motion: reduce) {
    :global(.morph-tip:is([data-starting-style], [data-ending-style])) {
      scale: 1;
    }
  }
</style>
