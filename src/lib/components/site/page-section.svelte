<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import { bodyText, sectionHeading } from "./site-styles";

  interface Props extends HTMLAttributes<HTMLElement> {
    heading: string;
    intro?: string;
    children?: Snippet;
  }

  let { heading, intro, children, class: className, ...rest }: Props = $props();
</script>

<section
  class={[
    "short:scroll-mt-16 grid scroll-mt-36 gap-6 lg:grid-cols-3 lg:gap-x-2",
    className,
  ]}
  {...rest}
>
  <div
    class="grid content-start gap-3 lg:sticky lg:top-36 lg:pe-14 lg:short:top-16"
  >
    <h2 class={sectionHeading}>{heading}</h2>
    {#if intro}
      <p class={bodyText}>{intro}</p>
    {/if}
  </div>
  <div
    class="grid min-w-0 content-start gap-5 lg:col-span-2 lg:has-[>p:first-child]:pt-2.75"
  >
    {@render children?.()}
  </div>
</section>
