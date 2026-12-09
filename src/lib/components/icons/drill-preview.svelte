<script lang="ts">
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";
  import { isPursuitPattern } from "$lib/trainer/settings/settings";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";

  import { setStyle } from "../ui/styles";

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

  let bg = $derived.by(() => {
    if (drillId === "lilacChaser") {
      return "bg-lilac-stage";
    }

    return backdrop === "fovea" ? "fovea-grid" : "bg-canvas";
  });

  const jumps = [
    [8, 7, 0],
    [24, 16, -2.4],
    [10, 17.5, -1.6],
    [23.5, 7, -0.8],
  ] as const;

  const swarm = [
    [patternGlyphs.clover, 11, -2, false],
    [patternGlyphs.lissajous, 13, -7, false],
    [patternGlyphs.ellipse, 8, -5, true],
    [patternGlyphs.wave, 7, -1, false],
    [patternGlyphs.diamondLoop, 10, -4, true],
    [patternGlyphs.hourglass, 12, -9, false],
  ] as const;

  const lilacDots = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;

    return [
      Math.round((16 + Math.cos(a) * 7.5) * 100) / 100,
      Math.round((12 + Math.sin(a) * 7.5) * 100) / 100,
      i ? `${(-1.2 + i * 0.1).toFixed(1)}s` : undefined,
      i,
    ] as const;
  });

  const playWhenVisible: Attachment<SVGSVGElement> = (node) => {
    const observer =
      playing === undefined
        ? new IntersectionObserver(([entry]) => {
            node.toggleAttribute(
              "data-playing",
              entry?.isIntersecting === true
            );
          })
        : null;

    if (observer) {
      observer.observe(node);
    } else {
      node.toggleAttribute("data-playing", playing === true);
    }

    return () => {
      observer?.disconnect();
    };
  };
</script>

<svg
  class={["preview text-foreground", bg, className]}
  {@attach playWhenVisible}
  aria-hidden="true"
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
      {@attach setStyle({ offsetPath: `path("${route}")` })}
      r="1.5"
    />
  {:else if drillId === "reactionTime"}
    {#each jumps as [x, y, delay] (x)}
      <g class="jump" {@attach setStyle({ animationDelay: `${delay}s` })}>
        <circle
          class="ripple stroke-target"
          cx={x}
          cy={y}
          r="1.6"
          stroke-width="0.3"
        />
        <circle class="fill-target" cx={x} cy={y} r="1.6" />
      </g>
    {/each}
  {:else if drillId === "mot"}
    {#each swarm as [path, dur, delay, rev] (path)}
      <circle
        class="distractor"
        {@attach setStyle({
          animationDelay: `${delay}s`,
          animationDirection: rev ? "reverse" : undefined,
          animationDuration: `${dur}s`,
          offsetPath: `path("${path}")`,
        })}
        r="1.35"
      />
    {/each}
    <g class="lead">
      <circle
        class="fill-target"
        {@attach setStyle({ offsetPath: `path("${FIGURE_EIGHT}")` })}
        r="1.5"
      />
      <circle
        class="stroke-target"
        {@attach setStyle({ offsetPath: `path("${FIGURE_EIGHT}")` })}
        r="2.7"
        stroke-opacity="0.55"
        stroke-width="0.25"
      />
    </g>
  {:else}
    {#each lilacDots as [cx, cy, delay, i] (i)}
      <circle
        class="lilac"
        {@attach setStyle({ animationDelay: delay })}
        {cx}
        {cy}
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
