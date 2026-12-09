<script lang="ts">
  import type { Snippet } from "svelte";
  import { tick } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";
  import { on } from "svelte/events";
  import { fly } from "svelte/transition";

  import { prefersReducedMotion } from "./browser";

  let {
    side = "top",
    offset = 8,
    clearOf,
    class: className,
    children,
  }: {
    side?: "top" | "bottom";
    offset?: number;
    clearOf?: string | undefined;
    class?: ClassValue;
    children: Snippet;
  } = $props();

  const OPEN_DELAY_MS = 420;
  const HIDE_GRACE_MS = 140;
  const REOPEN_WINDOW_MS = 400;
  const EDGE_PADDING_PX = 8;

  let tipText = $state("");
  let shortcut = $state<string | undefined>();
  let serial = $state(0);
  let shift = $state(0);
  let open = $state(false);
  let snap = $state(true);

  let tipElement: HTMLDivElement | undefined;
  let measureElement: HTMLSpanElement | undefined;
  let currentTrigger: HTMLElement | null = null;
  let lastTriggerLeft: number | null = null;
  let lastTipLeft: number | null = null;
  let closedAtMs = 0;
  let revealToken = 0;
  let snapFrame = 0;
  let openTimer: number | undefined;
  let hideTimer: number | undefined;

  const trackTip: Attachment<HTMLDivElement> = (node) => {
    tipElement = node;
    node.showPopover();

    return () => {
      if (node.matches(":popover-open")) {
        node.hidePopover();
      }

      tipElement = undefined;
    };
  };

  const trackMeasure: Attachment<HTMLSpanElement> = (node) => {
    measureElement = node;

    return () => {
      measureElement = undefined;
    };
  };

  const place = (trigger: HTMLElement, group: HTMLElement) => {
    if (!tipElement || !measureElement) {
      return;
    }

    const triggerRect = trigger.getBoundingClientRect();

    const clearRect =
      clearOf === undefined
        ? triggerRect
        : (trigger.closest(clearOf)?.getBoundingClientRect() ?? triggerRect);

    const width = measureElement.offsetWidth;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const center = triggerRect.left + triggerRect.width / 2;

    const left = Math.min(
      Math.max(EDGE_PADDING_PX, center - width / 2),
      viewportWidth - EDGE_PADDING_PX - width
    );

    const previousLeft = lastTipLeft ?? left;

    lastTriggerLeft = triggerRect.left;
    lastTipLeft = left;
    group.dataset["direction"] = left >= previousLeft ? "right" : "left";
    tipElement.style.setProperty("left", `${left}px`);
    tipElement.style.setProperty("right", `${viewportWidth - left - width}px`);

    if (side === "bottom") {
      tipElement.style.setProperty("top", `${clearRect.bottom + offset}px`);
    } else {
      tipElement.style.setProperty(
        "bottom",
        `${viewportHeight - clearRect.top + offset}px`
      );
    }
  };

  const reveal = async (
    trigger: HTMLElement,
    group: HTMLElement,
    token: number
  ) => {
    snap = !open;
    await tick();

    if (token !== revealToken || !trigger.isConnected) {
      return;
    }

    place(trigger, group);
    open = true;
    cancelAnimationFrame(snapFrame);
    snapFrame = requestAnimationFrame(() => {
      snapFrame = 0;

      if (token === revealToken) {
        snap = false;
      }
    });
  };

  const show = (trigger: HTMLElement, group: HTMLElement) => {
    window.clearTimeout(hideTimer);
    window.clearTimeout(openTimer);

    if (trigger === currentTrigger && open) {
      return;
    }

    const travelling =
      open || performance.now() - closedAtMs < REOPEN_WINDOW_MS;

    const nextLeft = trigger.getBoundingClientRect().left;
    shift =
      currentTrigger === null || lastTriggerLeft === null
        ? 0
        : Math.sign(nextLeft - lastTriggerLeft);
    currentTrigger = trigger;
    lastTriggerLeft = nextLeft;
    tipText = trigger.dataset["tip"] ?? "";
    shortcut = trigger.dataset["tipKey"];
    serial += 1;
    revealToken += 1;
    const token = revealToken;

    if (travelling) {
      void reveal(trigger, group, token);
    } else {
      openTimer = window.setTimeout(() => {
        void reveal(trigger, group, token);
      }, OPEN_DELAY_MS);
    }
  };

  const close = () => {
    revealToken += 1;
    cancelAnimationFrame(snapFrame);
    snapFrame = 0;

    if (open) {
      closedAtMs = performance.now();
    }

    open = false;
    currentTrigger = null;
    lastTriggerLeft = null;
    lastTipLeft = null;
  };

  const hide = (immediately = false) => {
    window.clearTimeout(openTimer);
    window.clearTimeout(hideTimer);

    if (immediately) {
      close();
    } else {
      hideTimer = window.setTimeout(close, HIDE_GRACE_MS);
    }
  };

  const triggerInside = (target: EventTarget | null, group: HTMLElement) => {
    const candidate =
      target instanceof Element
        ? target.closest<HTMLElement>("[data-tip]")
        : null;

    return candidate && group.contains(candidate) ? candidate : null;
  };

  const follow: Attachment<HTMLElement> = (group) => {
    const stops = [
      on(group, "pointerover", (event) => {
        const trigger = triggerInside(event.target, group);

        if (event.pointerType !== "touch" && trigger) {
          show(trigger, group);
        }
      }),
      on(group, "pointerout", (event) => {
        if (triggerInside(event.relatedTarget, group) === null) {
          hide();
        }
      }),
      on(group, "focusin", (event) => {
        const trigger = triggerInside(event.target, group);

        if (trigger?.matches(":focus-visible") === true) {
          closedAtMs = performance.now();
          show(trigger, group);
        }
      }),
      on(group, "focusout", () => {
        hide();
      }),
      on(group, "pointerdown", () => {
        hide(true);
      }),
      on(group, "keydown", (event) => {
        if (event.key === "Escape" || event.key === "Enter") {
          hide(true);
        }
      }),
    ];

    return () => {
      for (const stop of stops) {
        stop();
      }

      revealToken += 1;
      cancelAnimationFrame(snapFrame);
      snapFrame = 0;
      window.clearTimeout(openTimer);
      window.clearTimeout(hideTimer);
    };
  };

  const labelIn = (node: Element) =>
    fly(node, {
      duration: 220,
      opacity: 0,
      x: prefersReducedMotion() ? 0 : shift * 14,
    });

  const labelOut = (node: Element) =>
    fly(node, {
      duration: 160,
      opacity: 0,
      x: prefersReducedMotion() ? 0 : shift * -14,
    });
</script>

<div class={["relative", className]} {@attach follow}>
  {@render children()}

  <div
    class="morph-tip bg-primary text-primary-foreground pointer-events-none m-0 h-7 overflow-hidden rounded-md border-0 p-0"
    {@attach trackTip}
    aria-hidden="true"
    data-open={open ? "" : undefined}
    data-side={side}
    data-snap={snap ? "" : undefined}
    popover="manual"
  >
    {#key serial}
      <span
        class="absolute inset-y-0 left-1/2 flex -translate-x-1/2 items-center gap-2 ps-2.5 pe-1.5 text-xs font-medium whitespace-nowrap"
        in:labelIn
        out:labelOut
      >
        {tipText}
        {#if shortcut}
          <kbd
            class="bg-primary-foreground/16 text-2xs grid h-4.5 min-w-4.5 place-items-center rounded-xs px-1 font-sans font-semibold"
          >
            {shortcut}
          </kbd>
        {/if}
      </span>
    {/key}
  </div>
  <span
    class="pointer-events-none invisible fixed top-0 left-0 flex items-center gap-2 ps-2.5 pe-1.5 text-xs font-medium whitespace-nowrap"
    {@attach trackMeasure}
    aria-hidden="true"
  >
    {tipText}
    {#if shortcut}
      <kbd class="text-2xs grid h-4.5 min-w-4.5 px-1 font-sans font-semibold">
        {shortcut}
      </kbd>
    {/if}
  </span>
</div>

<style>
  .morph-tip {
    --lead: 330ms;
    --trail: 790ms;
    --scale-timing: 160ms var(--ease-out);

    position: fixed;
    inset: auto;
    width: auto;
    opacity: 0;
    scale: 0.72;
    transform-origin: 50% 140%;
    transition:
      left var(--lead) var(--ease-edge-lead),
      right var(--lead) var(--ease-edge-lead),
      opacity 140ms var(--ease-out),
      scale var(--scale-timing);
  }

  .morph-tip[data-side="bottom"] {
    transform-origin: 50% -40%;
  }

  :global([data-direction="right"]) > .morph-tip {
    transition:
      right var(--lead) var(--ease-edge-lead),
      left var(--trail) var(--ease-edge-trail),
      opacity 140ms var(--ease-out),
      scale var(--scale-timing);
  }

  :global([data-direction="left"]) > .morph-tip {
    transition:
      left var(--lead) var(--ease-edge-lead),
      right var(--trail) var(--ease-edge-trail),
      opacity 140ms var(--ease-out),
      scale var(--scale-timing);
  }

  .morph-tip[data-open] {
    --scale-timing: 200ms var(--ease-out);

    opacity: 1;
    scale: 1;
  }

  .morph-tip[data-snap] {
    --lead: 0s;
    --trail: 0s;
  }

  @media (prefers-reduced-motion: reduce) {
    .morph-tip {
      scale: 1;
    }
  }
</style>
