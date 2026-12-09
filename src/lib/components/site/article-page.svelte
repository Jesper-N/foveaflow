<script lang="ts">
  import { mainRouteForDrill, siteMetadata } from "$lib/content/content";
  import type { ContentPage } from "$lib/content/pages";
  import { formatDate, formatMinutes, t } from "$lib/i18n/i18n.svelte";
  import { getDrill } from "$lib/trainer/settings/settings";
  import { ArrowUpRightIcon } from "@lucide/svelte";

  import DrillIcon from "../icons/drill-icon.svelte";
  import DrillPreview from "../icons/drill-preview.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import * as U from "../ui/styles";
  import PageCta from "./page-cta.svelte";
  import PageHero from "./page-hero.svelte";
  import PageSection from "./page-section.svelte";
  import SectionNav from "./section-nav.svelte";
  import SiteShell from "./site-shell.svelte";
  import StepList from "./step-list.svelte";

  let { page }: { page: ContentPage } = $props();

  const cell = "px-3 py-3 sm:px-5 sm:py-4 align-top text-start";
  let exploring = $state<number | null>(null);

  let contents = $derived(
    page.sections.map(({ id, heading }) => ({ id, label: heading }))
  );

  let pageUi = $derived(
    page.kind === "article"
      ? {
          actions: articleActions,
          breadcrumb: [
            { href: "/guide/", label: "Guide" },
            { label: page.kicker },
          ],
          cta: page.primaryCta,
          gap: [U.sectionGap, "pt-12 lg:pt-16"],
          lead: page.lead,
        }
      : {
          actions: undefined,
          breadcrumb: [
            { href: "/", label: "FoveaFlow" },
            { label: page.label },
          ],
          cta: null,
          gap: "grid gap-20 pt-20 lg:gap-28",
          lead: { kind: "none" as const },
        }
  );
</script>

{#snippet articleActions()}
  {#if page.kind === "article"}
    <a class={U.buttonClass("primary", "lg")} href={page.primaryCta.href}>
      {t(page.primaryCta.label)}
    </a>
    {#if page.secondaryCta}
      <a class={U.buttonClass("secondary", "lg")} href={page.secondaryCta.href}>
        {t(page.secondaryCta.label)}
      </a>
    {/if}
  {/if}
{/snippet}

<SiteShell path={page.path}>
  <PageHero
    actions={pageUi.actions}
    breadcrumb={pageUi.breadcrumb}
    lede={t(page.summary)}
    title={t(page.heading)}
  >
    {#snippet meta()}
      {t("Updated")}
      <time datetime={page.lastModified}>{formatDate(page.lastModified)}</time>
    {/snippet}

    {#if pageUi.lead.kind === "comparison"}
      {const { alternative, rows, source } = $derived(pageUi.lead)}
      <section class="grid gap-5" aria-labelledby="feature-comparison">
        <h2 id="feature-comparison" class="sr-only">
          {t("Feature comparison")}
        </h2>
        <div class="bg-card overflow-x-auto rounded-4xl p-2">
          <table
            class="sm:text-md w-full border-separate border-spacing-0 text-sm"
          >
            <caption class="sr-only">
              {siteMetadata.name} / {alternative}: {t("Feature comparison")}
            </caption>
            <thead>
              <tr>
                <th
                  class={[cell, "text-muted-foreground text-xs font-medium"]}
                  scope="col"
                >
                  {t("Feature")}
                </th>
                <th
                  class={[cell, "bg-fill rounded-t-3xl font-semibold"]}
                  scope="col"
                >
                  <span class="flex items-center gap-2">
                    <BrandMark class="size-5 rounded-md sm:size-6" />
                    {siteMetadata.name}
                  </span>
                </th>
                <th
                  class={[cell, "text-muted-foreground font-medium"]}
                  scope="col"
                >
                  {alternative}
                </th>
              </tr>
            </thead>
            <tbody>
              {#each rows as row (row.feature)}
                <tr class="group/row">
                  <th
                    class={[
                      cell,
                      "group-not-last/row:border-border font-medium group-not-last/row:border-b",
                    ]}
                    scope="row"
                  >
                    {t(row.feature)}
                  </th>
                  <td
                    class={[
                      cell,
                      "bg-fill group-not-last/row:border-border text-pretty group-not-last/row:border-b group-last/row:rounded-b-3xl",
                    ]}
                  >
                    {t(row.foveaflow)}
                  </td>
                  <td
                    class={[
                      cell,
                      "text-muted-foreground group-not-last/row:border-border text-pretty group-not-last/row:border-b",
                    ]}
                  >
                    {t(row.alternative)}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <p
          class="text-muted-foreground mx-auto max-w-2xl text-center text-sm text-pretty"
        >
          {t("Checked against the public browser interface on")}
          <time datetime={page.lastModified}
            >{formatDate(page.lastModified)}</time
          >.
          <a
            class={[U.textLink, "inline-flex items-center gap-0.5"]}
            href={source.href}
            rel="noopener noreferrer"
            target="_blank"
          >
            {t(source.label)}
            <ArrowUpRightIcon
              class="size-3.5 rtl:-scale-x-100"
              aria-hidden="true"
            />
          </a>
        </p>
      </section>
    {:else if pageUi.lead.kind === "routine"}
      {const { steps } = $derived(pageUi.lead)}
      {const total = $derived(steps.reduce((sum, s) => sum + s.minutes, 0))}
      <nav aria-label={t("Choose a drill")}>
        <div class="bg-card grid gap-2 rounded-4xl p-2">
          <ol class="flex h-14 gap-1.5 sm:h-60">
            {#each steps as step, i (step.drillId)}
              <li
                class={[
                  "bg-canvas relative grid min-w-0 basis-0 place-items-center overflow-hidden rounded-2xl transition-opacity duration-300 ease-out sm:rounded-3xl",
                  exploring !== null && exploring !== i && "opacity-50",
                ]}
                {@attach U.setStyle({ flexGrow: String(step.minutes) })}
              >
                <a
                  class="absolute inset-0 flex items-center justify-center rounded-[inherit] outline-offset-2"
                  aria-label="{t(getDrill(step.drillId).name)}, {formatMinutes(
                    step.minutes
                  )}"
                  href={mainRouteForDrill(step.drillId).path}
                  onblur={() => (exploring = null)}
                  onfocus={() => (exploring = i)}
                  onpointerenter={() => (exploring = i)}
                  onpointerleave={() => (exploring = null)}
                >
                  <DrillPreview
                    class="size-full max-sm:hidden"
                    backdrop="fovea"
                    drillId={step.drillId}
                    playing={exploring === i}
                  />
                  <span
                    class="sm:bg-popover/90 sm:shadow-thumb flex h-7 items-center gap-1.5 rounded-full text-xs font-medium whitespace-nowrap tabular-nums sm:absolute sm:inset-s-2 sm:top-2 sm:ps-1.5 sm:pe-2.5 sm:backdrop-blur-md"
                    aria-hidden="true"
                  >
                    <DrillIcon class="size-4" drillId={step.drillId} />
                    <span class="max-sm:hidden"
                      >{formatMinutes(step.minutes)}</span
                    >
                  </span>
                </a>
              </li>
            {/each}
          </ol>
          <div
            class="text-muted-foreground flex justify-between px-3 pb-1 text-xs tabular-nums"
            aria-hidden="true"
          >
            <span>{formatMinutes(0)}</span>
            <span>{formatMinutes(total)}</span>
          </div>
        </div>
      </nav>
    {/if}
  </PageHero>

  <SectionNav links={contents} />
  <div class={[U.pageWidth, pageUi.gap]}>
    {#each page.sections as section (section.id)}
      <PageSection id={section.id} heading={t(section.heading)}>
        {#each section.body ?? [] as paragraph (paragraph)}
          <p class={[U.bodyText, "max-w-prose"]}>{t(paragraph)}</p>
        {/each}
        {#if section.orderedList}
          <StepList steps={section.orderedList} />
        {/if}
        {#if section.list}
          <ul class="grid max-w-prose gap-3">
            {#each section.list as item (item)}
              <li class="flex gap-3 text-base text-pretty">
                <span
                  class="bg-foreground mt-2.5 size-1.5 shrink-0 rounded-full"
                  aria-hidden="true"
                ></span>
                {t(item)}
              </li>
            {/each}
          </ul>
        {/if}
        {#if section.links}
          <ul class="grid gap-2">
            {#each section.links as link (link.url)}
              <li>
                <a
                  class={U.textLink}
                  href={link.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t(link.label)}
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </PageSection>
    {/each}
    {#if pageUi.cta}
      <PageCta
        href={pageUi.cta.href}
        label={t(pageUi.cta.label)}
        title={t("Try it with your settings")}
      />
    {/if}
  </div>
</SiteShell>
