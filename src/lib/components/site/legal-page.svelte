<script lang="ts">
  import { legalPages } from "$lib/content/pages";
  import { SITE_NAME } from "$lib/content/route-paths";
  import { formatDate, t } from "$lib/i18n/i18n.svelte";

  import DocSectionBody from "./doc-section-body.svelte";
  import PageHero from "./page-hero.svelte";
  import PageSection from "./page-section.svelte";
  import SectionNav from "./section-nav.svelte";
  import SiteShell from "./site-shell.svelte";
  import { pageWidth } from "./site-styles";

  interface Props {
    kind: keyof typeof legalPages;
  }

  let { kind }: Props = $props();

  let page = $derived(legalPages[kind]);

  let breadcrumb = $derived([
    { href: "/", label: SITE_NAME },
    { label: page.label },
  ]);

  let contents = $derived(
    page.sections.map(({ id, heading }) => ({ id, label: heading }))
  );
</script>

<SiteShell path={page.path}>
  <PageHero {breadcrumb} lede={t(page.summary)} title={t(page.heading)}>
    {#snippet meta()}
      {t("Updated")}
      <time datetime={page.lastModified}>{formatDate(page.lastModified)}</time>
    {/snippet}
  </PageHero>

  <SectionNav links={contents} />
  <div class={[pageWidth, "grid gap-16 pt-16 lg:gap-24 lg:pt-20"]}>
    {#each page.sections as section (section.id)}
      <PageSection id={section.id} heading={t(section.heading)}>
        <DocSectionBody {section} />
      </PageSection>
    {/each}
  </div>
</SiteShell>
