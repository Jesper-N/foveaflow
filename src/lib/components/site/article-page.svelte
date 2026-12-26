<script lang="ts">
  import { mainRouteForDrill, siteMetadata } from "$lib/content/content";
  import type { ContentPage } from "$lib/content/pages";
  import { formatDate, formatMinutes, t } from "$lib/i18n/i18n.svelte";
  import { getDrill } from "$lib/trainer/settings/settings";

  import DrillIcon from "../icons/drill-icon.svelte";
  import DrillPreview from "../icons/drill-preview.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import { buttonClass, pageWidth, textLink } from "../ui/styles";
  import PageCta from "./page-cta.svelte";
  import PageHero from "./page-hero.svelte";
  import PageSection from "./page-section.svelte";
  import SectionNav from "./section-nav.svelte";
  import SiteShell from "./site-shell.svelte";
  import StepList from "./step-list.svelte";

  interface Props {
    page: ContentPage;
  }

  let { page }: Props = $props();

  const cellClass = "border-border px-5 py-3.5 sm:px-6 sm:py-4 text-start";

  const headCellClass = `${cellClass} align-middle`;
  const bodyCellClass = `${cellClass} align-baseline`;

  let activeStepIndex = $state<number | null>(null);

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
          gap: "pt-12 lg:pt-16",
          lead: page.lead,
        }
      : {
          actions: undefined,
          breadcrumb: [
            { href: "/", label: "FoveaFlow" },
            { label: page.label },
          ],
          cta: null,
          gap: "pt-16 lg:pt-20",
          lead: { kind: "none" as const },
        }
  );
</script>

{#snippet articleActions()}
  {#if page.kind === "article"}
    <a class={buttonClass("primary", "lg")} href={page.primaryCta.href}>
      {t(page.primaryCta.label)}
    </a>
    {#if page.secondaryCta}
      <a class={buttonClass("secondary", "lg")} href={page.secondaryCta.href}>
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
      <section class="grid gap-6" aria-labelledby="feature-comparison">
        <h2 id="feature-comparison" class="sr-only">
          {t("Feature comparison")}
        </h2>
        <div
          class="bg-well shadow-inset hidden overflow-x-auto rounded-3xl p-2 sm:block"
        >
          <table
            class="text-md w-full table-fixed border-separate border-spacing-0"
          >
            <caption class="sr-only">
              {siteMetadata.name}
              /
              {alternative}:
              {t("Feature comparison")}
            </caption>
            <colgroup>
              <col class="w-[22%]" />
              <col class="w-[39%]" />
              <col class="w-[39%]" />
            </colgroup>
            <thead>
              <tr>
                <th
                  class={[
                    headCellClass,
                    "text-muted-foreground border-b text-sm font-medium",
                  ]}
                  scope="col"
                >
                  {t("Feature")}
                </th>
                <th
                  class={[
                    headCellClass,
                    "bg-popover rounded-t-xl border-x border-t border-b text-sm font-semibold",
                  ]}
                  scope="col"
                >
                  <span class="inline-flex items-center gap-2 align-middle">
                    <BrandMark class="size-5 rounded-xs" />
                    {siteMetadata.name}
                  </span>
                </th>
                <th
                  class={[
                    headCellClass,
                    "text-muted-foreground border-b text-sm font-medium",
                  ]}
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
                      bodyCellClass,
                      "font-medium group-not-last/row:border-b",
                    ]}
                    scope="row"
                  >
                    {t(row.feature)}
                  </th>
                  <td
                    class={[
                      bodyCellClass,
                      "bg-popover border-x text-pretty group-not-last/row:border-b group-last/row:rounded-b-xl group-last/row:border-b",
                    ]}
                  >
                    {t(row.foveaflow)}
                  </td>
                  <td
                    class={[
                      bodyCellClass,
                      "text-muted-foreground text-pretty group-not-last/row:border-b",
                    ]}
                  >
                    {t(row.alternative)}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="grid gap-3 sm:hidden">
          {#each rows as row (row.feature)}
            <article class="bg-card shadow-card grid gap-2 rounded-xl p-2">
              <h3 class="text-md px-3.5 pt-2 font-semibold">
                {t(row.feature)}
              </h3>
              <div class="bg-well shadow-inset grid gap-1 rounded-sm p-3.5">
                <span class="flex items-center gap-2 text-xs font-semibold">
                  <BrandMark class="size-4 rounded-xs" />
                  {siteMetadata.name}
                </span>
                <p class="text-md text-pretty">{t(row.foveaflow)}</p>
              </div>
              <div class="grid gap-1 px-3.5 pt-1 pb-2.5">
                <span class="text-muted-foreground text-xs font-medium">
                  {alternative}
                </span>
                <p class="text-muted-foreground text-md text-pretty">
                  {t(row.alternative)}
                </p>
              </div>
            </article>
          {/each}
        </div>
        <p
          class="text-muted-foreground mx-auto max-w-2xl text-center text-sm text-pretty"
        >
          {t("Checked against the public browser interface on")}
          <time class="whitespace-nowrap" datetime={page.lastModified}>
            {formatDate(page.lastModified)}
          </time>.
          <a
            class={textLink}
            href={source.href}
            rel="noopener noreferrer"
            target="_blank"
          >
            {t(source.label)}
          </a>
        </p>
      </section>
    {:else if pageUi.lead.kind === "routine"}
      {const { steps } = $derived(pageUi.lead)}
      <nav aria-label={t("Choose a drill")}>
        <ol
          class="bg-card shadow-card grid gap-1.5 rounded-3xl p-2 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.75fr)_minmax(0,1.35fr)_minmax(0,1.35fr)]"
          onpointerleave={() => (activeStepIndex = null)}
        >
          {#each steps as step, index (step.drillId)}
            {const isActive = $derived(activeStepIndex === index)}
            <li class="grid">
              <a
                class={[
                  "grid rounded-xl outline-offset-2 transition-[background-color,box-shadow,opacity,scale] duration-160 ease-out select-none active:duration-100 motion-safe:active:scale-98 lg:pb-3.5",
                  isActive ? "bg-popover shadow-thumb" : "bg-well",
                  activeStepIndex !== null && !isActive && "opacity-65",
                ]}
                aria-label="{t(getDrill(step.drillId).name)}, {formatMinutes(
                  step.minutes
                )}"
                href={mainRouteForDrill(step.drillId).path}
                onblur={() => (activeStepIndex = null)}
                onfocus={() => (activeStepIndex = index)}
                onpointerenter={() => (activeStepIndex = index)}
              >
                <span
                  class="relative isolate flex h-12 items-center gap-3 overflow-hidden px-4 lg:h-58 lg:items-start lg:px-4 lg:pt-3.5"
                >
                  <span
                    class="pointer-events-none absolute inset-x-3 top-12 bottom-2 -z-1 flex items-center justify-center max-lg:hidden"
                    aria-hidden="true"
                  >
                    <DrillPreview
                      class={[
                        "size-full max-h-full max-w-full bg-transparent!",
                        isActive
                          ? "[--background:var(--color-popover)]"
                          : "[--background:var(--color-well)]",
                      ]}
                      backdrop="fovea"
                      drillId={step.drillId}
                      playing={isActive}
                    />
                  </span>
                  <DrillIcon class="size-5 lg:hidden" drillId={step.drillId} />
                  <span
                    class="lg:text-md min-w-0 text-base font-medium tracking-tight lg:whitespace-nowrap"
                  >
                    {t(getDrill(step.drillId).name)}
                  </span>
                  <span class="text-muted-foreground text-md ms-auto lg:hidden">
                    {formatMinutes(step.minutes)}
                  </span>
                </span>
                <span class="grid gap-2 px-4 pt-2 max-lg:hidden">
                  <span class="bg-fill-active relative h-0.5 rounded-full">
                    <span
                      class={[
                        "bg-foreground/85 absolute inset-0 origin-left rounded-full transition-[scale] duration-330 ease-out rtl:origin-right",
                        !isActive && "scale-x-0",
                      ]}
                    ></span>
                  </span>
                  <span
                    class={[
                      "text-sm font-medium tabular-nums transition-colors duration-160 ease-out",
                      !isActive && "text-muted-foreground",
                    ]}
                  >
                    {formatMinutes(step.minutes)}
                  </span>
                </span>
              </a>
            </li>
          {/each}
        </ol>
      </nav>
    {/if}
  </PageHero>

  <SectionNav links={contents} />
  <div class={[pageWidth, "grid gap-16 lg:gap-24", pageUi.gap]}>
    {#each page.sections as section (section.id)}
      <PageSection id={section.id} heading={t(section.heading)}>
        {#each section.body ?? [] as paragraph (paragraph)}
          <p class="text-muted-foreground max-w-xl text-base text-pretty">
            {t(paragraph)}
          </p>
        {/each}
        {#if section.orderedList}
          <StepList
            class="text-muted-foreground max-w-xl gap-3 text-base text-pretty"
            steps={section.orderedList}
          />
        {/if}
        {#if section.list}
          <ul class="text-muted-foreground grid max-w-xl gap-3">
            {#each section.list as item (item)}
              <li class="flex gap-3 text-base text-pretty">
                <span
                  class="mt-2.5 size-1.5 shrink-0 rounded-full bg-current"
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
                  class={textLink}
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
