<script lang="ts">
  import { isPursuitPattern } from "$lib/trainer/catalog";
  import type { DrillId } from "$lib/trainer/catalog";
  import {
    PREVIEW_JUMPS,
    PREVIEW_LILAC_DOTS,
    PREVIEW_SWARM,
  } from "$lib/trainer/glyphs/artwork";
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";
  import { isClosedRoute } from "$lib/trainer/glyphs/route";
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
  data-playing={playing ? "" : undefined}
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
    {#each PREVIEW_JUMPS as jump (jump.x)}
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
    {#each PREVIEW_SWARM as distractor (distractor.path)}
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
    {#each PREVIEW_LILAC_DOTS as dot (dot.index)}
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
