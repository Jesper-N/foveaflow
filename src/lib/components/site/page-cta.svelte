<script lang="ts">
  import { patternGlyphs } from "$lib/trainer/glyphs/pattern-glyphs";

  import HalftoneRoute from "../icons/halftone-route.svelte";
  import { buttonClass } from "../ui/styles";

  interface Props {
    title: string;
    href: string;
    label: string;
  }

  let { title, href, label }: Props = $props();

  const route = patternGlyphs.wave;
</script>

<section
  class="dark relative overflow-hidden rounded-3xl bg-background text-foreground in-[html.dark]:bg-card in-[html.dark]:shadow-card lg:flex lg:min-h-104 lg:items-center forced-colors:border forced-colors:border-[CanvasText]"
>
  <div
    class="relative z-1 grid justify-items-start gap-8 p-8 sm:p-12 lg:max-w-104 lg:pe-0"
  >
    <h2 class="text-2xl font-semibold text-balance wrap-break-word sm:text-3xl">
      {title}
    </h2>
    <a class={buttonClass("primary", "lg")} {href}>{label}</a>
  </div>
  <div
    class="px-8 pt-8 pb-12 [contain-intrinsic-size:auto_14rem] [content-visibility:auto] lg:absolute lg:inset-y-0 lg:inset-e-0 lg:w-3/4 lg:py-0 lg:ps-36 lg:pe-0 xl:ps-28"
    aria-hidden="true"
  >
    <svg
      class="size-full overflow-visible forced-colors:text-[CanvasText]"
      viewBox="-1 3 35 18"
    >
      <HalftoneRoute class="opacity-56" d={route} spread={2} />
      <circle
        class="fill-target travel-dot motion-safe:animate-[travel_8s_linear_infinite]"
        style:offset-path={`path("${route}")`}
        r="1.5"
      />
    </svg>
  </div>
</section>
