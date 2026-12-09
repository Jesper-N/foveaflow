<script lang="ts">
  import DrillPreview from "../icons/drill-preview.svelte";
  import { buttonClass } from "../ui/styles";

  let { title, href, label }: { title: string; href: string; label: string } =
    $props();
</script>

<section
  class="dark text-foreground ring-border in-[html.dark]:bg-card grid items-center gap-2 overflow-hidden rounded-4xl bg-black p-2 ring-1 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
>
  <div class="grid justify-items-start gap-4 p-6 sm:p-10">
    <h2 class="text-xl font-semibold text-balance sm:text-2xl">{title}</h2>
    <a class={[buttonClass("primary", "lg"), "mt-3"]} {href}>{label}</a>
  </div>
  <DrillPreview
    class="aspect-4/3 w-full rounded-3xl"
    backdrop="fovea"
    drillId="pursuit"
  />
</section>
