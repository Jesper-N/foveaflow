<script lang="ts" module>
  import { PREVIEW_RING_RADII } from "$lib/trainer/glyphs/artwork";
  import { quartOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";

  const BACKGROUNDS = {
    clear: "in-[html.dark]:[--background:var(--color-card)]",
    fovea: "[--background:var(--color-well)] bg-background",
    transparent: "",
  } as const;

  const visibilityHandlers = new WeakMap<Element, (visible: boolean) => void>();
  let sharedObserver: IntersectionObserver | null = null;

  const observeVisibility = (
    node: SVGSVGElement,
    onChange: (visible: boolean) => void
  ) => {
    sharedObserver ??= new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visibilityHandlers.get(entry.target)?.(entry.isIntersecting);
      }
    });

    visibilityHandlers.set(node, onChange);
    sharedObserver.observe(node);

    return () => {
      sharedObserver?.unobserve(node);
      visibilityHandlers.delete(node);
      onChange(false);
    };
  };

  const settleHome = (node: SVGSVGElement) => {
    if (prefersReducedMotion.current) {
      return;
    }

    const loops = node.getAnimations({ subtree: true }).flatMap((anim) => {
      if (!(anim instanceof CSSAnimation)) {
        return [];
      }

      const timing = anim.effect?.getComputedTiming();
      const dur = Number(timing?.duration);
      const now = Number(anim.currentTime);

      if (!(dur > 0 && Number.isFinite(now))) {
        return [];
      }

      const period = dur * (timing?.direction === "alternate" ? 2 : 1);
      const from = ((now % period) + period) % period;

      return [{ anim, from, home: from > period / 2 ? period : 0 }];
    });

    if (loops.length === 0) {
      return;
    }

    const startedAt = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      if (!node.isConnected) {
        return;
      }

      const progress = Math.min(Math.max(now - startedAt, 0) / 480, 1);
      const eased = quartOut(progress);

      for (const { anim, from, home } of loops) {
        anim.currentTime = from + (home - from) * eased;
      }

      frameId = progress < 1 ? requestAnimationFrame(step) : 0;
    };

    frameId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frameId);
    };
  };
</script>

<script lang="ts">
  import type { DrillId } from "$lib/trainer/settings/settings";
  import { onDestroy } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";

  import DrillMotion from "./drill-motion.svelte";
  import FoveaRings from "./fovea-rings.svelte";

  interface Props {
    drillId: DrillId;
    patternId?: string | undefined;
    backdrop: keyof typeof BACKGROUNDS;
    playing?: boolean | undefined;
    class?: ClassValue;
  }

  let {
    drillId,
    patternId,
    playing,
    backdrop,
    class: className,
  }: Props = $props();

  let hasRings = $derived(drillId === "reactionTime" || drillId === "mot");
  let visible = $state(false);
  let activePlaying = $derived(playing ?? visible);
  let destroyed = false;
  let stopSettling: (() => void) | undefined;

  const clearSettling = () => {
    stopSettling?.();
    stopSettling = undefined;
  };

  onDestroy(() => {
    destroyed = true;
    clearSettling();
  });

  const followPlaying: Attachment<SVGSVGElement> = (node) => {
    if (playing === undefined) {
      return observeVisibility(node, (next) => {
        visible = next;
      });
    }

    if (playing) {
      clearSettling();

      return () => {
        clearSettling();
        stopSettling =
          !destroyed && node.isConnected ? settleHome(node) : undefined;
      };
    }

    return clearSettling;
  };
</script>

{#snippet dottedTrack(route: string)}
  <path
    class="opacity-56"
    d={route}
    stroke="currentColor"
    stroke-dasharray="0 1.4"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="0.65"
  />
{/snippet}

<DrillMotion
  class={[BACKGROUNDS[backdrop], className]}
  attachSvg={followPlaying}
  {drillId}
  {patternId}
  playing={activePlaying}
  pursuitTrack={dottedTrack}
>
  {#snippet backdropLayer()}
    {#if hasRings}
      <FoveaRings cx={16} cy={12} radii={PREVIEW_RING_RADII} />
    {/if}
  {/snippet}
</DrillMotion>
