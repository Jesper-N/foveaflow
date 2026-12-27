<script lang="ts" module>
  import { TAU } from "$lib/trainer/engine/core";
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";

  const JUMPS = [
    { delay: -2.4, x: 22.63, y: 15.38 },
    { delay: -1.6, x: 10.56, y: 17.07 },
    { delay: -0.8, x: 25.44, y: 6.18 },
    { delay: 0, x: 6.84, y: 5.84 },
  ] as const;

  const SWARM = [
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

  const LILAC_DOTS = Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * TAU - Math.PI / 2;

    return {
      cx: Math.round((16 + Math.cos(angle) * 7.5) * 100) / 100,
      cy: Math.round((12 + Math.sin(angle) * 7.5) * 100) / 100,
      delay: `${(-1.2 + index * 0.1).toFixed(1)}s`,
      index,
    };
  });
</script>

<script lang="ts">
  import { isClosedRoute } from "$lib/trainer/glyphs/route";
  import { isPursuitPattern } from "$lib/trainer/settings/settings";
  import type { DrillId } from "$lib/trainer/settings/settings";
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import type { ClassValue } from "svelte/elements";

  interface Props {
    drillId: DrillId;
    patternId?: string | undefined;
    playing?: boolean | undefined;
    attachSvg?: Attachment<SVGSVGElement> | undefined;
    backdropLayer?: Snippet | undefined;
    pursuitTrack?: Snippet<[string]> | undefined;
    class?: ClassValue;
  }

  let {
    drillId,
    patternId,
    playing = false,
    attachSvg,
    backdropLayer,
    pursuitTrack,
    class: className,
  }: Props = $props();

  let route = $derived(
    patternGlyphs[isPursuitPattern(patternId) ? patternId : "figureEight"]
  );
</script>

<svg
  class={["preview text-foreground forced-colors:text-[CanvasText]", className]}
  {@attach attachSvg}
  aria-hidden="true"
  data-playing={playing === true ? "" : undefined}
  fill="none"
  viewBox="0 0 32 24"
>
  {@render backdropLayer?.()}
  {#if drillId === "pursuit"}
    {#if pursuitTrack}
      {@render pursuitTrack(route)}
    {:else}
      <path
        d={route}
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-opacity="0.48"
        stroke-width="0.3"
      />
    {/if}
    <circle
      class={["mover fill-target", !isClosedRoute(route) && "there-and-back"]}
      style:offset-path={`path("${route}")`}
      r="1.5"
    />
  {:else if drillId === "reactionTime"}
    {#each JUMPS as jump (jump.x)}
      <circle
        class="fill-(--background) forced-colors:fill-[Canvas]"
        cx={jump.x}
        cy={jump.y}
        r="2"
      />
      <g class="jump" style:animation-delay={`${jump.delay}s`}>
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
    {#each SWARM as distractor (distractor.path)}
      <circle
        class="distractor"
        style:animation-delay={distractor.delay}
        style:animation-direction={distractor.reverse ? "reverse" : undefined}
        style:animation-duration={distractor.duration}
        style:offset-distance={distractor.rest}
        style:offset-path={`path("${distractor.path}")`}
        r="1.35"
      />
    {/each}
    <g class="lead">
      <circle
        class="fill-target"
        style:offset-path={`path("${patternGlyphs.figureEight}")`}
        r="1.5"
      />
      <circle
        class="stroke-target"
        style:offset-path={`path("${patternGlyphs.figureEight}")`}
        r="2.7"
        stroke-opacity="0.55"
        stroke-width="0.25"
      />
    </g>
  {:else}
    {#each LILAC_DOTS as dot (dot.index)}
      <circle
        class="lilac"
        style:animation-delay={dot.delay}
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

  .preview:not([data-playing]) .mover,
  .preview:not([data-playing]) .jump,
  .preview:not([data-playing]) .jump .ripple,
  .preview:not([data-playing]) .distractor,
  .preview:not([data-playing]) .lead circle,
  .preview:not([data-playing]) .lilac {
    animation-play-state: paused;
  }

  @media (forced-colors: active) {
    .distractor {
      fill: GrayText;
    }

    .lilac {
      fill: Highlight;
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
