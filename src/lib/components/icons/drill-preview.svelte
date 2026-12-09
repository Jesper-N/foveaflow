<script lang="ts" module>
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
</script>

<script lang="ts">
  import { TAU } from "$lib/trainer/engine/core";
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";
  import { isPursuitPattern } from "$lib/trainer/settings/settings";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";

  import { setStyle } from "../ui/browser";

  let {
    drillId,
    patternId,
    playing,
    backdrop = "grid",
    class: className,
  }: {
    drillId: DrillId;
    patternId?: string | undefined;
    backdrop?: "grid" | "fovea";
    playing?: boolean | undefined;
    class?: ClassValue;
  } = $props();

  const FIGURE_EIGHT =
    "M16 12C19 8 26 7.5 26 12S19 16 16 12 6 7.5 6 12 13 16 16 12Z";

  let route = $derived(
    isPursuitPattern(patternId) && patternId !== "figureEight"
      ? patternGlyphs[patternId]
      : FIGURE_EIGHT
  );

  let backgroundClass = $derived.by(() => {
    if (drillId === "lilacChaser") {
      return "bg-lilac-stage";
    }

    return backdrop === "fovea" ? "fovea-grid" : "bg-canvas";
  });

  const jumps = [
    { delay: 0, x: 8, y: 7 },
    { delay: -2.4, x: 24, y: 16 },
    { delay: -1.6, x: 10, y: 17.5 },
    { delay: -0.8, x: 23.5, y: 7 },
  ] as const;

  const swarm = [
    { delay: -2, duration: 11, path: patternGlyphs.clover, reverse: false },
    { delay: -7, duration: 13, path: patternGlyphs.lissajous, reverse: false },
    { delay: -5, duration: 8, path: patternGlyphs.ellipse, reverse: true },
    { delay: -1, duration: 7, path: patternGlyphs.wave, reverse: false },
    { delay: -4, duration: 10, path: patternGlyphs.diamondLoop, reverse: true },
    { delay: -9, duration: 12, path: patternGlyphs.hourglass, reverse: false },
  ] as const;

  const lilacDots = Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * TAU - Math.PI / 2;

    return {
      cx: Math.round((16 + Math.cos(angle) * 7.5) * 100) / 100,
      cy: Math.round((12 + Math.sin(angle) * 7.5) * 100) / 100,
      delay: index ? `${(-1.2 + index * 0.1).toFixed(1)}s` : undefined,
      index,
    };
  });

  const playWhenVisible: Attachment<SVGSVGElement> = (node) =>
    playing === undefined ? observeVisibility(node) : undefined;
</script>

<svg
  class={["preview text-foreground", backgroundClass, className]}
  {@attach playWhenVisible}
  aria-hidden="true"
  data-playing={playing === true ? "" : undefined}
  fill="none"
  viewBox="0 0 32 24"
>
  {#if drillId === "pursuit"}
    <path
      d={route}
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-opacity="0.16"
      stroke-width="0.3"
    />
    <circle
      class="mover fill-target"
      {@attach setStyle({ "offset-path": `path("${route}")` })}
      r="1.5"
    />
  {:else if drillId === "reactionTime"}
    {#each jumps as jump (jump.x)}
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
          "animation-delay": `${distractor.delay}s`,
          "animation-direction": distractor.reverse ? "reverse" : undefined,
          "animation-duration": `${distractor.duration}s`,
          "offset-path": `path("${distractor.path}")`,
        })}
        r="1.35"
      />
    {/each}
    <g class="lead">
      <circle
        class="fill-target"
        {@attach setStyle({ "offset-path": `path("${FIGURE_EIGHT}")` })}
        r="1.5"
      />
      <circle
        class="stroke-target"
        {@attach setStyle({ "offset-path": `path("${FIGURE_EIGHT}")` })}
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
        fill="#ff00fe"
        r="1.25"
      />
    {/each}
    <path
      d="M16 11v2M15 12h2"
      stroke="#050505"
      stroke-linecap="round"
      stroke-width="0.35"
    />
  {/if}
</svg>

<style>
  .preview * {
    animation-play-state: paused;
  }

  .preview:global([data-playing]) * {
    animation-play-state: running;
  }

  .mover,
  .lead circle,
  .distractor {
    offset-rotate: 0deg;
    offset-distance: 62%;
  }

  .distractor {
    fill: color-mix(in srgb, var(--foreground) 42%, var(--background));
  }

  .jump {
    opacity: 0.16;
  }

  .jump:last-child {
    opacity: 1;
  }

  .ripple {
    opacity: 0;
    transform-box: fill-box;
    transform-origin: center;
  }

  @media (prefers-reduced-motion: no-preference) {
    .mover {
      animation: travel 6s linear infinite;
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
      opacity: 0.16;
    }
  }

  @keyframes ripple {
    0% {
      opacity: 0.7;
      scale: 1;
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
