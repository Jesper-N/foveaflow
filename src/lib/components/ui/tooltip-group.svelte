<script lang="ts">
  import type { Snippet } from "svelte";
  import { tick } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { cubicOut } from "svelte/easing";
  import type { ClassValue } from "svelte/elements";
  import { on } from "svelte/events";
  import type { TransitionConfig } from "svelte/transition";

  interface Props {
    side?: "top" | "bottom";
    offset?: number;
    clearOf?: string | undefined;
    contained?: boolean;
    highlight?: boolean;
    class?: ClassValue;
    children: Snippet;
  }

  let {
    side = "top",
    offset = 8,
    clearOf,
    contained = false,
    highlight = false,
    class: className,
    children,
  }: Props = $props();

  const OPEN_DELAY_MS = 300;
  const HIDE_GRACE_MS = 140;
  const REOPEN_WINDOW_MS = 400;
  const EDGE_PADDING_PX = 8;
  const GLYPH_INSET_PX = 9;

  let tipText = $state("");
  let shortcut = $state<string | undefined>();
  let serial = $state(0);
  let open = $state(false);
  let travel = $state(0);

  let tipElement: HTMLDivElement | undefined;
  let measureElement: HTMLSpanElement | undefined;
  let highlightElement = $state<HTMLSpanElement>();
  let currentTrigger: HTMLElement | null = null;
  let pressedTrigger: HTMLElement | null = null;
  let litTrigger: HTMLElement | null = null;
  let closedAtMs = 0;
  let revealToken = 0;
  let openTimer: number | undefined;
  let hideTimer: number | undefined;
  let litTimer: number | undefined;

  let labelClass = $derived([
    "flex items-center gap-1.5 text-xs font-medium whitespace-nowrap",
    shortcut === undefined ? "px-2" : "ps-2 pe-1",
  ]);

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

  const leftOf = (element: HTMLElement) => element.getBoundingClientRect().left;

  const travelBetween = (from: HTMLElement | null, to: HTMLElement) =>
    from === null ? 0 : Math.sign(leftOf(to) - leftOf(from));

  const boundsFor = (trigger: HTMLElement, group: HTMLElement) => {
    const clearRect =
      clearOf === undefined
        ? trigger.getBoundingClientRect()
        : (trigger.closest(clearOf)?.getBoundingClientRect() ??
          trigger.getBoundingClientRect());

    if (!contained) {
      return {
        clearRect,
        maxRight: window.innerWidth - EDGE_PADDING_PX,
        minLeft: EDGE_PADDING_PX,
      };
    }

    const box =
      clearOf === undefined ? group.getBoundingClientRect() : clearRect;

    return {
      clearRect,
      maxRight: box.right - EDGE_PADDING_PX,
      minLeft: box.left + GLYPH_INSET_PX,
    };
  };

  const place = (trigger: HTMLElement, group: HTMLElement) => {
    if (!tipElement || !measureElement) {
      return;
    }

    const triggerRect = trigger.getBoundingClientRect();
    const { clearRect, minLeft, maxRight } = boundsFor(trigger, group);
    const width = measureElement.offsetWidth;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const center = triggerRect.left + triggerRect.width / 2;

    const left = Math.max(
      minLeft,
      Math.min(center - width / 2, maxRight - width)
    );

    const originX = Math.max(10, Math.min(width - 10, center - left));

    tipElement.style.setProperty("left", `${left}px`);
    tipElement.style.setProperty("right", `${viewportWidth - left - width}px`);
    tipElement.style.setProperty("--origin-x", `${originX}px`);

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
    await tick();

    if (token === revealToken && trigger.isConnected) {
      place(trigger, group);
      open = true;
    }
  };

  const menuOpen = (group: HTMLElement) =>
    group.querySelector('[data-tip][aria-expanded="true"]') !== null;

  const show = (trigger: HTMLElement, group: HTMLElement) => {
    window.clearTimeout(hideTimer);

    if (trigger === currentTrigger || menuOpen(group)) {
      return;
    }

    window.clearTimeout(openTimer);

    travel = travelBetween(open ? currentTrigger : null, trigger);
    currentTrigger = trigger;
    tipText = trigger.dataset["tip"] ?? "";
    shortcut = trigger.dataset["tipKey"];
    serial += 1;
    revealToken += 1;
    const token = revealToken;

    if (open || performance.now() - closedAtMs < REOPEN_WINDOW_MS) {
      void reveal(trigger, group, token);
    } else {
      openTimer = window.setTimeout(() => {
        void reveal(trigger, group, token);
      }, OPEN_DELAY_MS);
    }
  };

  const close = () => {
    revealToken += 1;

    if (open) {
      closedAtMs = performance.now();
    }

    open = false;
    currentTrigger = null;
  };

  const hide = (immediately = false) => {
    window.clearTimeout(openTimer);
    window.clearTimeout(hideTimer);

    if (immediately || !open) {
      close();
    } else {
      hideTimer = window.setTimeout(close, HIDE_GRACE_MS);
    }
  };

  const light = (trigger: HTMLElement | null, group: HTMLElement) => {
    window.clearTimeout(litTimer);

    if (!highlightElement || trigger === litTrigger) {
      return;
    }

    if (trigger) {
      const triggerRect = trigger.getBoundingClientRect();
      const groupRect = group.getBoundingClientRect();
      const left = triggerRect.left - groupRect.left;
      const right = groupRect.right - triggerRect.right;

      highlightElement.dataset["travel"] = String(
        travelBetween(litTrigger, trigger)
      );
      highlightElement.style.setProperty("left", `${left}px`);
      highlightElement.style.setProperty("right", `${right}px`);
      highlightElement.style.setProperty(
        "border-radius",
        getComputedStyle(trigger).borderRadius
      );
    }

    highlightElement.toggleAttribute("data-open", trigger !== null);
    litTrigger = trigger;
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

        if (event.pointerType === "touch" || trigger === null) {
          return;
        }

        light(trigger, group);

        if (trigger !== pressedTrigger) {
          show(trigger, group);
        }
      }),
      on(group, "pointerout", (event) => {
        const next = triggerInside(event.relatedTarget, group);

        if (next !== pressedTrigger) {
          pressedTrigger = null;
        }

        if (next === null) {
          hide();
          window.clearTimeout(litTimer);
          litTimer = window.setTimeout(light, HIDE_GRACE_MS, null, group);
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
        hide(menuOpen(group));
      }),
      on(group, "pointerdown", (event) => {
        pressedTrigger = triggerInside(event.target, group);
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
      window.clearTimeout(openTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(litTimer);
    };
  };

  const settleIn = (_label: Element): TransitionConfig => ({
    css: (progress) =>
      `opacity: ${0.4 + progress * 0.6}; filter: blur(${((1 - progress) * 2).toFixed(2)}px)`,
    duration: travel === 0 ? 0 : 160,
    easing: cubicOut,
  });
</script>

<div class={["group/tips relative", className]} {@attach follow}>
  {#if highlight}
    <span
      bind:this={highlightElement}
      class="two-edge bg-fill-hover pointer-events-none absolute inset-y-0 rounded-sm opacity-0 group-has-aria-expanded/tips:opacity-0! data-open:opacity-100"
      aria-hidden="true"
    ></span>
  {/if}
  {@render children()}

  <div
    class="morph-tip two-edge bg-primary text-primary-foreground shadow-menu pointer-events-none m-0 h-6 overflow-visible rounded-sm border-0 p-0"
    {@attach trackTip}
    aria-hidden="true"
    data-open={open ? "" : undefined}
    data-side={side}
    data-travel={travel}
    popover="manual"
  >
    <span class="morph-caret bg-primary" aria-hidden="true"></span>
    <span class="relative block size-full overflow-hidden rounded-[inherit]">
      {#key serial}
        <span
          class={["absolute inset-y-0 left-1/2 -translate-x-1/2", labelClass]}
          in:settleIn
        >
          {tipText}
          {#if shortcut}
            <kbd
              class="bg-primary-foreground/15 text-2xs ring-primary-foreground/12 grid h-4 min-w-4 place-items-center rounded-xs px-1 font-sans font-semibold ring-1 ring-inset"
            >
              {shortcut}
            </kbd>
          {/if}
        </span>
      {/key}
    </span>
  </div>
  <span
    class={["pointer-events-none invisible fixed top-0 left-0", labelClass]}
    {@attach trackMeasure}
    aria-hidden="true"
  >
    {tipText}
    {#if shortcut}
      <kbd class="text-2xs grid h-4 min-w-4 px-1 font-sans font-semibold">
        {shortcut}
      </kbd>
    {/if}
  </span>
</div>

<style>
  .two-edge {
    --pop: 80ms var(--ease-out);
    --lead: 190ms var(--ease-edge-lead);
    --trail: 300ms var(--ease-edge-trail);

    transition:
      opacity var(--pop),
      scale var(--pop);
  }

  .two-edge[data-open] {
    --pop: 160ms var(--ease-out);
  }

  .two-edge[data-travel="1"] {
    transition:
      right var(--lead),
      left var(--trail),
      border-radius var(--lead),
      opacity var(--pop),
      scale var(--pop);
  }

  .two-edge[data-travel="-1"] {
    transition:
      left var(--lead),
      right var(--trail),
      border-radius var(--lead),
      opacity var(--pop),
      scale var(--pop);
  }

  .morph-tip {
    position: fixed;
    inset: auto;
    width: auto;
    opacity: 0;
    scale: 0.8;
    transform-origin: var(--origin-x, 50%) 140%;
  }

  .morph-tip[data-side="bottom"] {
    transform-origin: var(--origin-x, 50%) -40%;
  }

  .morph-tip[data-open] {
    opacity: 1;
    scale: 1;
  }

  .morph-caret {
    position: absolute;
    left: var(--origin-x, 50%);
    bottom: -2.5px;
    width: 6px;
    height: 6px;
    translate: -50% 0;
    rotate: 45deg;
    border-radius: 1px;
  }

  .morph-tip[data-side="bottom"] .morph-caret {
    top: -2.5px;
    bottom: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    .morph-tip {
      scale: 1;
    }
  }
</style>
