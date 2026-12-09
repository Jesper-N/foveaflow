import {
  audiences,
  findDrillRoute,
  guideMetadata,
  indexableDrillRoutes,
  referenceLinks,
  siteMetadata,
  slugFromPath,
} from "$lib/content/content";
import type { DrillRoute } from "$lib/content/content";
import type { ContentPage } from "$lib/content/pages";

export const getSiteOrigin = (site: URL | undefined) => {
  if (!site) {
    throw new Error("Set `site` in astro.config.mjs.");
  }

  return new URL(site.origin);
};

export const absoluteUrl = (path: string, site: URL) =>
  new URL(path, site).toString();

export const robotsMeta = {
  index: "index,follow,max-image-preview:large",
  noindex: "noindex,follow",
} as const;

const id = (site: URL, hash: string) => `${absoluteUrl("/", site)}#${hash}`;

const graph = (nodes: readonly unknown[]) => ({
  "@context": "https://schema.org",
  "@graph": nodes,
});

export type StructuredData = ReturnType<typeof graph>;

interface PageSpec {
  url: string;
  name: string;
  headline: string;
  description: string;
  image?: string;
  citation?: readonly string[];
  aboutApp?: boolean;
  mainEntity?: Record<string, string>;
}

const webPage = (site: URL, s: PageSpec) => ({
  "@id": `${s.url}#webpage`,
  "@type": "WebPage",
  about: s.aboutApp === false ? undefined : { "@id": id(site, "software") },
  citation: s.citation,
  description: s.description,
  headline: s.headline,
  image: s.image,
  inLanguage: "en",
  isPartOf: { "@id": id(site, "website") },
  mainEntity: s.mainEntity,
  name: s.name,
  publisher: { "@id": id(site, "organization") },
  url: s.url,
});

const crumb = (site: URL, url: string, name: string) => ({
  "@id": `${url}#breadcrumb`,
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      item: absoluteUrl("/", site),
      name: siteMetadata.name,
      position: 1,
    },
    { "@type": "ListItem", item: url, name, position: 2 },
  ],
});

const pageGraph = (
  site: URL,
  spec: Omit<PageSpec, "url"> & { path: string; crumbName: string }
) => {
  const url = absoluteUrl(spec.path, site);

  return graph([
    webPage(site, { ...spec, url }),
    crumb(site, url, spec.crumbName),
  ]);
};

export const homeStructuredData = (site: URL) => {
  const s = siteMetadata;
  const home = absoluteUrl("/", site);
  const img = absoluteUrl(s.imagePath, site);
  const org = { "@id": id(site, "organization") };

  return graph([
    {
      "@id": id(site, "website"),
      "@type": "WebSite",
      alternateName: s.alternateName,
      description: s.shortDescription,
      inLanguage: "en",
      name: s.name,
      publisher: org,
      url: home,
    },
    {
      "@id": id(site, "organization"),
      "@type": "Organization",
      alternateName: s.alternateName,
      description: s.entityDescription,
      image: img,
      logo: {
        "@type": "ImageObject",
        height: 192,
        url: absoluteUrl("/metadata/android-chrome-192x192.png", site),
        width: 192,
      },
      name: s.name,
      sameAs: s.sameAs,
      url: home,
    },
    {
      "@id": id(site, "software"),
      "@type": "WebApplication",
      applicationCategory: "HealthApplication",
      audience: audiences.map((a) => ({
        "@type": "Audience",
        audienceType: a.title,
      })),
      browserRequirements: "Requires JavaScript and a modern browser.",
      creator: org,
      description: s.description,
      featureList: [
        "Smooth Pursuit visual tracking drill",
        "Reaction Jumps quick refocus drill",
        "Multiple Distractions selective focus drill",
        "Lilac Chaser fixation and peripheral awareness drill",
        "Adjustable speed, target size, color, opacity, trail, shape, and path",
      ],
      image: img,
      isAccessibleForFree: true,
      license: s.licenseUrl,
      name: s.name,
      offers: {
        "@type": "Offer",
        availability: "https://schema.org/InStock",
        price: "0",
        priceCurrency: "USD",
        url: absoluteUrl("/pricing.md", site),
      },
      operatingSystem: "Any modern browser",
      publisher: org,
      sameAs: s.sameAs,
      url: home,
    },
    webPage(site, {
      aboutApp: false,
      description: s.description,
      headline: s.title,
      image: img,
      mainEntity: { "@id": id(site, "software") },
      name: s.title,
      url: home,
    }),
  ]);
};

export const guideStructuredData = (site: URL) => {
  const url = absoluteUrl("/guide/", site);

  return graph([
    webPage(site, {
      citation: referenceLinks.map((r) => r.url),
      description: guideMetadata.description,
      headline: guideMetadata.title,
      image: absoluteUrl(siteMetadata.imagePath, site),
      name: guideMetadata.title,
      url,
    }),
    {
      "@id": `${url}#routes`,
      "@type": "ItemList",
      itemListElement: indexableDrillRoutes.map((r, i) => ({
        "@type": "ListItem",
        description: r.description,
        name: r.label,
        position: i + 1,
        url: absoluteUrl(r.path, site),
      })),
      name: "FoveaFlow practice routes",
    },
    crumb(site, url, "Guide"),
  ]);
};

export const contentStructuredData = (page: ContentPage, site: URL) => {
  if (page.kind === "legal") {
    return pageGraph(site, {
      crumbName: page.label,
      description: page.description,
      headline: page.heading,
      name: page.metaTitle,
      path: page.path,
    });
  }

  const base = {
    crumbName: page.heading,
    description: page.description,
    headline: page.heading,
    image: absoluteUrl(siteMetadata.imagePath, site),
    name: page.metaTitle,
    path: page.path,
  };

  return pageGraph(
    site,
    page.lead.kind === "comparison"
      ? { ...base, citation: [page.lead.source.href] }
      : base
  );
};

export const drillRouteStructuredData = (r: DrillRoute, site: URL) =>
  pageGraph(site, {
    crumbName: r.label,
    description: r.description,
    headline: r.title,
    image: absoluteUrl(siteMetadata.imagePath, site),
    name: r.title,
    path: r.path,
  });

const setJsonLd = (data: StructuredData | undefined) => {
  let el = document.head.querySelector<HTMLScriptElement>(
    "script[data-seo-structured-data]"
  );

  if (!data) {
    el?.remove();

    return;
  }

  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.dataset["seoStructuredData"] = "";
    document.head.append(el);
  }

  el.textContent = JSON.stringify(data);
};

const headFor = (path: string, site: URL) => {
  const route = findDrillRoute(slugFromPath(path));

  if (!route) {
    return {
      desc: siteMetadata.description,
      ld: homeStructuredData(site),
      ogDesc: siteMetadata.ogDescription,
      robots: robotsMeta.index,
      title: siteMetadata.title,
      twDesc: siteMetadata.twitterDescription,
      url: absoluteUrl("/", site),
    };
  }

  return {
    desc: route.description,
    ld: route.indexable ? drillRouteStructuredData(route, site) : undefined,
    ogDesc: route.description,
    robots: route.indexable ? robotsMeta.index : robotsMeta.noindex,
    title: route.title,
    twDesc: route.description,
    url: absoluteUrl(route.path, site),
  };
};

export const syncDocumentHead = (path: string) => {
  const h = headFor(path, new URL(window.location.origin));
  document.title = h.title;
  document.head
    .querySelector('link[rel="canonical"]')
    ?.setAttribute("href", h.url);

  for (const [sel, val] of [
    ['meta[name="description"]', h.desc],
    ['meta[name="robots"]', h.robots],
    ['meta[property="og:title"]', h.title],
    ['meta[property="og:description"]', h.ogDesc],
    ['meta[property="og:url"]', h.url],
    ['meta[name="twitter:title"]', h.title],
    ['meta[name="twitter:description"]', h.twDesc],
  ] as const) {
    document.head.querySelector(sel)?.setAttribute("content", val);
  }

  setJsonLd(h.ld);
};
