<script lang="ts">
  import { articleCatalog } from "$lib/content/pages";
  import type { ArticleSlug } from "$lib/content/pages";
  import { mainRouteRefs } from "$lib/content/route-paths";
  import { siteMetadata } from "$lib/content/site-meta";
  import { formatDate, formatNumber, t } from "$lib/i18n/i18n.svelte";
  import { getDrill } from "$lib/trainer/settings/settings";

  import DrillIcon from "../icons/drill-icon.svelte";
  import DrillPreview from "../icons/drill-preview.svelte";
  import BrandMark from "../ui/brand-mark.svelte";
  import { buttonClass } from "../ui/styles";
  import DocSectionBody from "./doc-section-body.svelte";
  import PageCta from "./page-cta.svelte";
  import PageHero from "./page-hero.svelte";
  import PageSection from "./page-section.svelte";
  import SectionNav from "./section-nav.svelte";
  import SiteShell from "./site-shell.svelte";
  import { pageWidth, textLink } from "./site-styles";

  interface Props {
    slug: ArticleSlug;
  }

  let { slug }: Props = $props();

  const cellClass =
    "border-border px-4 py-3.5 text-start wrap-break-word hyphens-auto md:px-6 md:py-4";

  const headCellClass = `${cellClass} align-middle`;
  const bodyCellClass = `${cellClass} align-baseline`;

  let activeStepIndex = $state<number | null>(null);
  let page = $derived(articleCatalog[slug]);

  let contents = $derived(
    page.sections.map(({ id, heading }) => ({ id, label: heading }))
  );

  let breadcrumb = $derived([
    { href: "/", label: siteMetadata.name },
    { href: "/guide/", label: "Guide" },
    { label: page.kicker },
  ]);
</script>

{#snippet articleActions()}
  <a class={buttonClass("primary", "lg")} href={page.primaryCta.href}>
    {t(page.primaryCta.label)}
  </a>
  <a class={buttonClass("secondary", "lg")} href={page.secondaryCta.href}>
    {t(page.secondaryCta.label)}
  </a>
{/snippet}

<SiteShell path={page.path}>
  <PageHero
    actions={articleActions}
    {breadcrumb}
    lede={t(page.summary)}
    title={t(page.heading)}
  >
    {#snippet meta()}
      {t("Updated")}
      <time datetime={page.lastModified}>{formatDate(page.lastModified)}</time>
    {/snippet}

    {#if page.lead.kind === "comparison"}
      {const { alternative, rows, source } = $derived(page.lead)}
      <section class="grid gap-6" aria-labelledby="feature-comparison">
        <h2 id="feature-comparison" class="sr-only">
          {t("Feature comparison")}
        </h2>
        <div
          class="hidden overflow-x-auto rounded-3xl bg-card p-2 shadow-card sm:block forced-colors:border forced-colors:border-[CanvasText]"
        >
          <table
            class="w-full table-fixed border-separate border-spacing-0 text-md"
          >
            <caption class="sr-only">
              {siteMetadata.name}
              /
              {alternative}:
              {t("Feature comparison")}
            </caption>
            <colgroup>
              <col class="w-[26%]" />
              <col class="w-[37%]" />
              <col class="w-[37%]" />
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
                    <BrandMark class="size-5" rounded="xs" />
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
            <article
              class="grid gap-2 rounded-2xl bg-card p-2 shadow-card forced-colors:border forced-colors:border-[CanvasText]"
            >
              <h3 class="px-3.5 pt-2 text-md font-semibold">
                {t(row.feature)}
              </h3>
              <div
                class="grid gap-1 rounded-lg bg-popover p-3.5 shadow-inset forced-colors:border forced-colors:border-[CanvasText]"
              >
                <span class="flex items-center gap-2 text-xs font-semibold">
                  <BrandMark class="size-4" rounded="xs" />
                  {siteMetadata.name}
                </span>
                <p class="text-md text-pretty">{t(row.foveaflow)}</p>
              </div>
              <div class="grid gap-1 px-3.5 pt-1 pb-2.5">
                <span class="text-xs font-medium text-muted-foreground">
                  {alternative}
                </span>
                <p class="text-md text-pretty text-muted-foreground">
                  {t(row.alternative)}
                </p>
              </div>
            </article>
          {/each}
        </div>
        {const [checkedBefore = "", checkedAfter = ""] = $derived(
          t("Checked against the public browser interface on {date}.").split(
            "{date}"
          )
        )}
        <p
          class="mx-auto max-w-2xl text-center text-sm text-pretty text-muted-foreground"
        >
          {checkedBefore}<time
            class="whitespace-nowrap"
            datetime={page.lastModified}
          >
            {formatDate(page.lastModified)}
          </time>{checkedAfter}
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
    {:else if page.lead.kind === "routine"}
      {const { steps } = $derived(page.lead)}
      <nav aria-label={t("Choose a drill")}>
        <ol
          class="grid gap-1.5 rounded-3xl bg-card p-2 shadow-card lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.75fr)_minmax(0,1.35fr)_minmax(0,1.35fr)] forced-colors:border forced-colors:border-[CanvasText]"
          onpointerleave={() => {
            activeStepIndex = null;
          }}
        >
          {#each steps as step, index (step.drillId)}
            {const isActive = $derived(activeStepIndex === index)}
            <li class="grid">
              <a
                class={[
                  "grid rounded-xl outline-offset-2 transition-[background-color,box-shadow,scale] duration-160 ease-out select-none active:duration-100 motion-safe:active:scale-98 lg:pb-3.5",
                  isActive
                    ? "bg-menu shadow-thumb forced-colors:border forced-colors:border-[Highlight]"
                    : "bg-well forced-colors:border forced-colors:border-[CanvasText]",
                ]}
                aria-label="{t(getDrill(step.drillId).name)}, {formatNumber(
                  'minute',
                  step.minutes
                )}"
                href={mainRouteRefs[step.drillId].path}
                onblur={() => {
                  activeStepIndex = null;
                }}
                onfocus={(event) => {
                  if (event.currentTarget.matches(":focus-visible")) {
                    activeStepIndex = index;
                  }
                }}
                onpointerenter={(event) => {
                  if (event.pointerType !== "touch") {
                    activeStepIndex = index;
                  }
                }}
              >
                <span
                  class="relative isolate flex min-h-12 items-center gap-3 overflow-hidden px-4 py-2.5 lg:h-58 lg:items-start lg:py-0 lg:pt-3.5"
                >
                  <span
                    class="pointer-events-none absolute inset-x-3 top-12 bottom-2 -z-1 flex items-center justify-center max-lg:hidden"
                    aria-hidden="true"
                  >
                    <DrillPreview
                      class={[
                        "size-full max-h-full max-w-full transition-opacity duration-160 ease-out",
                        isActive
                          ? "[--background:var(--color-menu)]"
                          : "[--background:var(--color-well)]",
                        activeStepIndex !== null && !isActive && "opacity-55",
                      ]}
                      backdrop="transparent"
                      drillId={step.drillId}
                      playing={isActive}
                    />
                  </span>
                  <DrillIcon
                    class="size-5 shrink-0 lg:hidden"
                    drillId={step.drillId}
                  />
                  <span
                    class="min-w-0 text-base font-medium tracking-tight lg:truncate lg:text-md"
                  >
                    {t(getDrill(step.drillId).name)}
                  </span>
                  <span
                    class="ms-auto shrink-0 text-md whitespace-nowrap text-muted-foreground lg:hidden forced-colors:text-inherit"
                  >
                    {formatNumber("minute", step.minutes)}
                  </span>
                </span>
                <span class="grid gap-2 px-4 pt-2 max-lg:hidden">
                  <span
                    class="relative h-0.5 rounded-full bg-fill-active forced-colors:bg-[CanvasText]"
                  >
                    <span
                      class={[
                        "bg-foreground/85 absolute inset-0 origin-left rounded-full transition-[scale] duration-330 ease-out rtl:origin-right forced-colors:bg-[Highlight]",
                        !isActive && "scale-x-0",
                      ]}
                    ></span>
                  </span>
                  <span
                    class={[
                      "text-sm font-medium tabular-nums transition-colors duration-160 ease-out",
                      !isActive && "not-forced-colors:text-muted-foreground",
                    ]}
                  >
                    {formatNumber("minute", step.minutes)}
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
  <div class={[pageWidth, "grid gap-16 pt-12 lg:gap-24 lg:pt-16"]}>
    {#each page.sections as section (section.id)}
      <PageSection id={section.id} heading={t(section.heading)}>
        <DocSectionBody {section} />
      </PageSection>
    {/each}
    <PageCta
      href={page.primaryCta.href}
      label={t(page.primaryCta.label)}
      title={t("Try it with your settings")}
    />
  </div>
</SiteShell>
