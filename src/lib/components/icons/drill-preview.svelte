<script lang="ts" module>
  import { quartOut } from "svelte/easing";

  let sharedObserver: IntersectionObserver | null = null;

  const observeVisibility = (node: SVGSVGElement) => {
    sharedObserver ??= new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-playing", entry.isIntersecting);
      }
    });

    sharedObserver.observe(node);

    return () => {
      sharedObserver?.unobserve(node);
    };
  };

  const SETTLE_MS = 480;

  const settleHome = (node: SVGSVGElement) => {
    const loops = node
      .getAnimations({ subtree: true })
      .filter((animation) => animation instanceof CSSAnimation)
      .map((animation) => {
        const timing = animation.effect?.getComputedTiming();

        const period =
          Number(timing?.duration) *
          (timing?.direction === "alternate" ? 2 : 1);

        const from = Number(animation.currentTime) % period;

        return { animation, from, home: from > period / 2 ? period : 0 };
      });

    const startedAt = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const progress = Math.min(Math.max(now - startedAt, 0) / SETTLE_MS, 1);
      const eased = quartOut(progress);

      for (const { animation, from, home } of loops) {
        animation.currentTime = from + (home - from) * eased;
      }

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    step(startedAt);

    return () => {
      cancelAnimationFrame(frameId);
    };
  };
</script>

<script lang="ts">
  import { TAU } from "$lib/trainer/engine/core";
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";
  import { isPursuitPattern } from "$lib/trainer/settings/settings";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";

  import { setStyle } from "../ui/browser";
  import FoveaRings from "./fovea-rings.svelte";
  import HalftoneRoute from "./halftone-route.svelte";

  let {
    drillId,
    patternId,
    playing,
    backdrop = "grid",
    class: className,
  }: {
    drillId: DrillId;
    patternId?: string | undefined;
    backdrop?: "grid" | "fovea" | "clear";
    playing?: boolean | undefined;
    class?: ClassValue;
  } = $props();

  let route = $derived(
    patternGlyphs[isPursuitPattern(patternId) ? patternId : "figureEight"]
  );

  const WELL = "[--background:var(--color-well)]";

  const backgrounds = {
    clear: "in-[html.dark]:[--background:var(--color-card)]",
    fovea: `${WELL} bg-background`,
    grid: "bg-canvas",
  } as const;

  let hasRings = $derived(
    backdrop !== "grid" && (drillId === "reactionTime" || drillId === "mot")
  );

  const RING_RADII = [3.84, 7.44, 11.04] as const;

  const jumps = [
    { delay: -2.4, x: 22.63, y: 15.38 },
    { delay: -1.6, x: 10.56, y: 17.07 },
    { delay: -0.8, x: 25.44, y: 6.18 },
    { delay: 0, x: 6.84, y: 5.84 },
  ] as const;

  const swarm = [
    { at: 0.514, duration: 11, path: patternGlyphs.clover, reverse: false },
    { at: 0.209, duration: 13, path: patternGlyphs.lissajous, reverse: false },
    { at: 0.884, duration: 8, path: patternGlyphs.ellipse, reverse: true },
    { at: 0.073, duration: 7, path: patternGlyphs.wave, reverse: false },
    { at: 0.407, duration: 10, path: patternGlyphs.diamondLoop, reverse: true },
    { at: 0.919, duration: 12, path: patternGlyphs.hourglass, reverse: false },
  ].map(({ at, duration, path, reverse }) => ({
    delay: `${((reverse ? at - 1 : -at) * duration).toFixed(2)}s`,
    duration: `${duration}s`,
    path,
    rest: `${at * 100}%`,
    reverse,
  }));

  const lilacDots = Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * TAU - Math.PI / 2;

    return {
      cx: Math.round((16 + Math.cos(angle) * 7.5) * 100) / 100,
      cy: Math.round((12 + Math.sin(angle) * 7.5) * 100) / 100,
      delay: `${(-1.2 + index * 0.1).toFixed(1)}s`,
      index,
    };
  });

  let stopSettling: (() => void) | undefined;

  const followPlaying: Attachment<SVGSVGElement> = (node) => {
    if (playing === undefined) {
      return observeVisibility(node);
    }

    if (playing) {
      stopSettling?.();
    }

    return playing
      ? () => {
          stopSettling = settleHome(node);
        }
      : undefined;
  };
</script>

<svg
  class={["preview text-foreground", backgrounds[backdrop], className]}
  {@attach followPlaying}
  aria-hidden="true"
  data-playing={playing === true ? "" : undefined}
  fill="none"
  viewBox="0 0 32 24"
>
  {#if hasRings}
    <FoveaRings cx={16} cy={12} radii={RING_RADII} />
  {/if}
  {#if drillId === "pursuit"}
    {#if backdrop === "grid"}
      <path
        d={route}
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-opacity="0.48"
        stroke-width="0.3"
      />
    {:else}
      <HalftoneRoute class="opacity-56" d={route} spread={1.5} />
    {/if}
    <circle
      class={["mover fill-target", !route.endsWith("Z") && "there-and-back"]}
      {@attach setStyle({ "offset-path": `path("${route}")` })}
      r="1.5"
    />
  {:else if drillId === "reactionTime"}
    {#each jumps as jump (jump.x)}
      <circle class="fill-(--background)" cx={jump.x} cy={jump.y} r="2" />
      <g
        class="jump"
        {@attach setStyle({ "animation-delay": `${jump.delay}s` })}
      >
        <circle
          class="ripple stroke-target"
          cx={jump.x}
          cy={jump.y}
          r="1.6"
          stroke-width="0.3"
        />
        <circle class="fill-target" cx={jump.x} cy={jump.y} r="1.6" />
      </g>
    {/each}
  {:else if drillId === "mot"}
    {#each swarm as distractor (distractor.path)}
      <circle
        class="distractor"
        {@attach setStyle({
          "animation-delay": distractor.delay,
          "animation-direction": distractor.reverse ? "reverse" : undefined,
          "animation-duration": distractor.duration,
          "offset-distance": distractor.rest,
          "offset-path": `path("${distractor.path}")`,
        })}
        r="1.35"
      />
    {/each}
    <g class="lead">
      <circle
        class="fill-target"
        {@attach setStyle({
          "offset-path": `path("${patternGlyphs.figureEight}")`,
        })}
        r="1.5"
      />
      <circle
        class="stroke-target"
        {@attach setStyle({
          "offset-path": `path("${patternGlyphs.figureEight}")`,
        })}
        r="2.7"
        stroke-opacity="0.55"
        stroke-width="0.25"
      />
    </g>
  {:else}
    {#each lilacDots as dot (dot.index)}
      <circle
        class="lilac"
        {@attach setStyle({ "animation-delay": dot.delay })}
        cx={dot.cx}
        cy={dot.cy}
        r="1.25"
      />
    {/each}
    <path
      d="M16 11v2M15 12h2"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-width="0.35"
    />
  {/if}
</svg>

<style>
  .mover,
  .lead circle,
  .distractor {
    offset-rotate: 0deg;
    offset-distance: 0%;
  }

  .mover {
    offset-distance: 15%;
  }

  .mover:not([style]),
  .lead circle:not([style]),
  .distractor:not([style]) {
    opacity: 0;
  }

  .jump:not([style]),
  .lilac:not([style]) {
    animation: none;
  }

  .distractor {
    fill: color-mix(in srgb, var(--foreground) 42%, var(--background));
  }

  .lilac {
    fill: color-mix(in oklab, #ff00fe 74%, #e6e6e9);
  }

  .jump {
    opacity: 0.2;
  }

  .jump:last-of-type {
    opacity: 1;
  }

  .ripple {
    opacity: 0;
    transform-box: fill-box;
    transform-origin: center;
  }

  @media (prefers-reduced-motion: no-preference) {
    .mover {
      animation: travel 6s linear -0.9s infinite;
    }

    .there-and-back {
      animation-direction: alternate;
    }

    .jump {
      animation: jump 3.2s steps(1, end) infinite;
    }

    .jump .ripple {
      animation: ripple 3.2s var(--ease-out) infinite;
      animation-delay: inherit;
    }

    .distractor,
    .lead circle {
      animation: travel 9s linear infinite;
    }

    .lilac {
      animation: lilac 1.2s steps(1, end) infinite;
    }
  }

  .preview:not(:global([data-playing])) :global(*) {
    animation-play-state: paused;
  }

  @media (prefers-reduced-motion: reduce) {
    .lilac:first-child {
      opacity: 0;
    }
  }

  @keyframes jump {
    0% {
      opacity: 1;
    }

    25% {
      opacity: 0.2;
    }
  }

  @keyframes ripple {
    0% {
      opacity: 0.7;
      scale: 0.9;
    }

    22%,
    100% {
      opacity: 0;
      scale: 2.6;
    }
  }

  @keyframes lilac {
    0% {
      opacity: 0;
    }

    8.33% {
      opacity: 1;
    }
  }
</style>
