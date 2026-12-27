<script lang="ts" module>
  const LAYOUTS = {
    center: {
      actions: "justify-center",
      box: "mx-auto justify-items-center text-center",
      crumbs: "justify-center",
      h1: "",
      header: "",
    },
    split: {
      actions: "",
      box: "justify-items-start text-start",
      crumbs: "",
      h1: "xl:text-4xl",
      header:
        "lg:grid-cols-[minmax(0,1fr)_minmax(0,40rem)] lg:items-center lg:gap-16 lg:pt-16",
    },
  } as const;
</script>

<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import ChevronRightIcon from "@hugeicons/core-free-icons/ChevronRightIcon";
  import type { Snippet } from "svelte";

  import Icon from "../ui/icon.svelte";
  import { pageWidth } from "./site-styles";

  interface Props {
    breadcrumb?: readonly { readonly href?: string; readonly label: string }[];
    title: string;
    lede: string;
    actions?: Snippet | undefined;
    meta?: Snippet;
    layout?: keyof typeof LAYOUTS;
    children?: Snippet;
  }

  let {
    breadcrumb,
    title,
    lede,
    actions,
    meta,
    layout = "center",
    children,
  }: Props = $props();

  let ui = $derived(LAYOUTS[layout]);
</script>

<header
  class={[pageWidth, "grid gap-14 pt-14 pb-10 sm:pt-24 sm:pb-14", ui.header]}
>
  <div
    class={["motion-safe:animate-rise grid min-w-0 max-w-3xl gap-6", ui.box]}
  >
    {#if breadcrumb}
      <nav aria-label={t("Breadcrumb")}>
        <ol class={["flex flex-wrap items-center gap-1.5 text-sm", ui.crumbs]}>
          {#each breadcrumb as crumb, index (crumb.label)}
            <li class="flex items-center gap-1.5">
              {#if index > 0}
                <Icon
                  class="size-3.5 text-faint rtl:rotate-180 forced-colors:text-inherit"
                  icon={ChevronRightIcon}
                />
              {/if}
              {#if crumb.href}
                <a
                  class="text-muted-foreground transition-colors duration-160 ease-out hover:text-foreground pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2.5 pointer-coarse:after:-inset-y-3.25"
                  href={crumb.href}
                >
                  {t(crumb.label)}
                </a>
              {:else}
                <span class="font-medium text-foreground" aria-current="page">
                  {t(crumb.label)}
                </span>
              {/if}
            </li>
          {/each}
        </ol>
      </nav>
    {/if}
    <h1
      class={[
        "text-[clamp(1.75rem,8.5vw,2.25rem)]/[1.12] font-semibold text-balance wrap-break-word hyphens-auto max-sm:tracking-[-0.02em] sm:text-3xl",
        ui.h1,
      ]}
    >
      {title}
    </h1>
    <p
      class="max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg sm:leading-7 sm:tracking-normal"
    >
      {lede}
    </p>
    {#if actions}
      <div class={["flex flex-wrap items-center gap-2 pt-2", ui.actions]}>
        {@render actions()}
      </div>
    {/if}
    {#if meta}
      <p class="text-sm text-muted-foreground">{@render meta()}</p>
    {/if}
  </div>
  {@render children?.()}
</header>
