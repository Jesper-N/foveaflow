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

const schemaId = (site: URL, fragment: string) =>
  `${absoluteUrl("/", site)}#${fragment}`;

const createGraph = (nodes: readonly unknown[]) => ({
  "@context": "https://schema.org",
  "@graph": nodes,
});

export type StructuredData = ReturnType<typeof createGraph>;

export const serializeJsonLd = (data: StructuredData) =>
  JSON.stringify(data).replaceAll("<", String.raw`\u003c`);

interface WebPageSpec {
  readonly url: string;
  readonly name: string;
  readonly headline: string;
  readonly description: string;
  readonly image?: string;
  readonly citation?: readonly string[];
  readonly aboutApp?: boolean;
  readonly mainEntity?: Record<string, string>;
}

const createWebPage = (site: URL, spec: WebPageSpec) => ({
  "@id": `${spec.url}#webpage`,
  "@type": "WebPage",
  about:
    spec.aboutApp === false ? undefined : { "@id": schemaId(site, "software") },
  citation: spec.citation,
  description: spec.description,
  headline: spec.headline,
  image: spec.image,
  inLanguage: "en",
  isPartOf: { "@id": schemaId(site, "website") },
  mainEntity: spec.mainEntity,
  name: spec.name,
  publisher: { "@id": schemaId(site, "organization") },
  url: spec.url,
});

const createBreadcrumb = (site: URL, url: string, name: string) => ({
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

const createPageGraph = (
  site: URL,
  spec: Omit<WebPageSpec, "url"> & {
    readonly path: string;
    readonly crumbName: string;
  }
) => {
  const url = absoluteUrl(spec.path, site);

  return createGraph([
    createWebPage(site, { ...spec, url }),
    createBreadcrumb(site, url, spec.crumbName),
  ]);
};

export const homeStructuredData = (site: URL) => {
  const homeUrl = absoluteUrl("/", site);
  const imageUrl = absoluteUrl(siteMetadata.imagePath, site);
  const organizationRef = { "@id": schemaId(site, "organization") };

  return createGraph([
    {
      "@id": schemaId(site, "website"),
      "@type": "WebSite",
      alternateName: siteMetadata.alternateName,
      description: siteMetadata.shortDescription,
      inLanguage: "en",
      name: siteMetadata.name,
      publisher: organizationRef,
      url: homeUrl,
    },
    {
      "@id": schemaId(site, "organization"),
      "@type": "Organization",
      alternateName: siteMetadata.alternateName,
      description: siteMetadata.entityDescription,
      image: imageUrl,
      logo: {
        "@type": "ImageObject",
        height: 192,
        url: absoluteUrl("/metadata/android-chrome-192x192.png", site),
        width: 192,
      },
      name: siteMetadata.name,
      sameAs: siteMetadata.sameAs,
      url: homeUrl,
    },
    {
      "@id": schemaId(site, "software"),
      "@type": "WebApplication",
      applicationCategory: "HealthApplication",
      audience: audiences.map((audience) => ({
        "@type": "Audience",
        audienceType: audience.title,
      })),
      browserRequirements: "Requires JavaScript and a modern browser.",
      creator: organizationRef,
      description: siteMetadata.description,
      featureList: [
        "Smooth Pursuit visual tracking drill",
        "Reaction Jumps quick refocus drill",
        "Multiple Distractions selective focus drill",
        "Lilac Chaser fixation and peripheral awareness drill",
        "Adjustable speed, target size, color, opacity, trail, shape, and path",
      ],
      image: imageUrl,
      isAccessibleForFree: true,
      license: siteMetadata.licenseUrl,
      name: siteMetadata.name,
      offers: {
        "@type": "Offer",
        availability: "https://schema.org/InStock",
        price: "0",
        priceCurrency: "USD",
        url: absoluteUrl("/pricing.md", site),
      },
      operatingSystem: "Any modern browser",
      publisher: organizationRef,
      sameAs: siteMetadata.sameAs,
      url: homeUrl,
    },
    createWebPage(site, {
      aboutApp: false,
      description: siteMetadata.description,
      headline: siteMetadata.title,
      image: imageUrl,
      mainEntity: { "@id": schemaId(site, "software") },
      name: siteMetadata.title,
      url: homeUrl,
    }),
  ]);
};

export const guideStructuredData = (site: URL) => {
  const url = absoluteUrl("/guide/", site);

  return createGraph([
    createWebPage(site, {
      citation: referenceLinks.map((reference) => reference.url),
      description: guideMetadata.description,
      headline: guideMetadata.title,
      image: absoluteUrl(siteMetadata.imagePath, site),
      name: guideMetadata.title,
      url,
    }),
    {
      "@id": `${url}#routes`,
      "@type": "ItemList",
      itemListElement: indexableDrillRoutes.map((route, index) => ({
        "@type": "ListItem",
        description: route.description,
        name: route.label,
        position: index + 1,
        url: absoluteUrl(route.path, site),
      })),
      name: "FoveaFlow practice routes",
    },
    createBreadcrumb(site, url, "Guide"),
  ]);
};

export const contentStructuredData = (page: ContentPage, site: URL) => {
  if (page.kind === "legal") {
    return createPageGraph(site, {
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

  return createPageGraph(
    site,
    page.lead.kind === "comparison"
      ? { ...base, citation: [page.lead.source.href] }
      : base
  );
};

export const drillRouteStructuredData = (route: DrillRoute, site: URL) =>
  createPageGraph(site, {
    crumbName: route.label,
    description: route.description,
    headline: route.title,
    image: absoluteUrl(siteMetadata.imagePath, site),
    name: route.title,
    path: route.path,
  });

const setJsonLd = (data: StructuredData | undefined) => {
  let script = document.head.querySelector<HTMLScriptElement>(
    "script[data-seo-structured-data]"
  );

  if (!data) {
    script?.remove();

    return;
  }

  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset["seoStructuredData"] = "";
    document.head.append(script);
  }

  script.textContent = JSON.stringify(data);
};

const headForPath = (path: string, site: URL) => {
  const route = findDrillRoute(slugFromPath(path));

  if (!route) {
    return {
      description: siteMetadata.description,
      ogDescription: siteMetadata.ogDescription,
      robots: robotsMeta.index,
      structuredData: homeStructuredData(site),
      title: siteMetadata.title,
      twitterDescription: siteMetadata.twitterDescription,
      url: absoluteUrl("/", site),
    };
  }

  return {
    description: route.description,
    ogDescription: route.description,
    robots: route.indexable ? robotsMeta.index : robotsMeta.noindex,
    structuredData: route.indexable
      ? drillRouteStructuredData(route, site)
      : undefined,
    title: route.title,
    twitterDescription: route.description,
    url: absoluteUrl(route.path, site),
  };
};

export const syncDocumentHead = (path: string) => {
  const head = headForPath(path, new URL(window.location.origin));
  document.title = head.title;
  document.head
    .querySelector('link[rel="canonical"]')
    ?.setAttribute("href", head.url);

  for (const [selector, content] of [
    ['meta[name="description"]', head.description],
    ['meta[name="robots"]', head.robots],
    ['meta[property="og:title"]', head.title],
    ['meta[property="og:description"]', head.ogDescription],
    ['meta[property="og:url"]', head.url],
    ['meta[name="twitter:title"]', head.title],
    ['meta[name="twitter:description"]', head.twitterDescription],
  ] as const) {
    document.head.querySelector(selector)?.setAttribute("content", content);
  }

  setJsonLd(head.structuredData);
};
