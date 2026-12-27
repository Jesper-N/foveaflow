import { indexableDrillRoutes } from "$lib/content/content";
import type { DrillRoute } from "$lib/content/content";
import type { ContentPage } from "$lib/content/pages";
import {
  audiences,
  guideMetadata,
  referenceLinks,
  siteMetadata,
} from "$lib/content/site-meta";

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
  readonly lastModified: string;
  readonly hasBreadcrumb?: boolean;
  readonly citation?: readonly string[];
  readonly aboutApp?: boolean;
  readonly mainEntity?: Record<string, string>;
}

const createWebPage = (site: URL, spec: WebPageSpec) => ({
  "@id": `${spec.url}#webpage`,
  "@type": "WebPage",
  about:
    spec.aboutApp === false ? undefined : { "@id": schemaId(site, "software") },
  breadcrumb:
    spec.hasBreadcrumb === false
      ? undefined
      : { "@id": `${spec.url}#breadcrumb` },
  citation: spec.citation,
  dateModified: spec.lastModified,
  description: spec.description,
  headline: spec.headline,
  image: absoluteUrl(siteMetadata.imagePath, site),
  inLanguage: "en",
  isPartOf: { "@id": schemaId(site, "website") },
  mainEntity: spec.mainEntity,
  name: spec.name,
  publisher: { "@id": schemaId(site, "organization") },
  url: spec.url,
});

const createBreadcrumb = (
  url: string,
  trail: readonly (readonly [string, string])[]
) => ({
  "@id": `${url}#breadcrumb`,
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, item], index) => ({
    "@type": "ListItem",
    item,
    name,
    position: index + 1,
  })),
});

const sharedNodes = (site: URL, detailed = false) => {
  const homeUrl = absoluteUrl("/", site);
  const imageUrl = absoluteUrl(siteMetadata.imagePath, site);
  const orgRef = { "@id": schemaId(site, "organization") };

  const org = {
    "@id": schemaId(site, "organization"),
    "@type": "Organization",
    logo: {
      "@type": "ImageObject",
      height: 192,
      url: absoluteUrl("/metadata/android-chrome-192x192.png", site),
      width: 192,
    },
    name: siteMetadata.name,
    url: homeUrl,
  };

  const website = {
    "@id": schemaId(site, "website"),
    "@type": "WebSite",
    name: siteMetadata.name,
    publisher: orgRef,
    url: homeUrl,
  };

  const offer = {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  };

  const app = {
    "@id": schemaId(site, "software"),
    "@type": "WebApplication",
    applicationCategory: "UtilitiesApplication",
    name: siteMetadata.name,
    offers: offer,
    operatingSystem: "Any modern browser",
    publisher: orgRef,
    url: homeUrl,
  };

  if (!detailed) {
    return [org, website, app];
  }

  return [
    {
      ...org,
      alternateName: siteMetadata.alternateName,
      description: siteMetadata.entityDescription,
      image: imageUrl,
      sameAs: siteMetadata.sameAs,
    },
    {
      ...website,
      alternateName: siteMetadata.alternateName,
      description: siteMetadata.shortDescription,
      inLanguage: "en",
    },
    {
      ...app,
      audience: audiences.map((a) => ({
        "@type": "Audience",
        audienceType: a.title,
      })),
      browserRequirements: "Requires JavaScript and a modern browser.",
      creator: orgRef,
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
      offers: {
        ...offer,
        availability: "https://schema.org/InStock",
        url: homeUrl,
      },
      sameAs: siteMetadata.sameAs,
    },
  ];
};

export const homeStructuredData = (site: URL) =>
  createGraph([
    ...sharedNodes(site, true),
    createWebPage(site, {
      aboutApp: false,
      description: siteMetadata.description,
      hasBreadcrumb: false,
      headline: siteMetadata.title,
      lastModified: siteMetadata.homepageLastModified,
      mainEntity: { "@id": schemaId(site, "software") },
      name: siteMetadata.title,
      url: absoluteUrl("/", site),
    }),
  ]);

export const drillRouteStructuredData = (route: DrillRoute, site: URL) => {
  const url = absoluteUrl(route.path, site);

  return createGraph([
    ...sharedNodes(site),
    createWebPage(site, {
      description: route.description,
      headline: route.title,
      lastModified: route.lastModified,
      name: route.title,
      url,
    }),
    createBreadcrumb(url, [
      [siteMetadata.name, absoluteUrl("/", site)],
      [route.label, url],
    ]),
  ]);
};

export const guideStructuredData = (site: URL) => {
  const url = absoluteUrl("/guide/", site);

  return createGraph([
    ...sharedNodes(site),
    createWebPage(site, {
      citation: referenceLinks.map((r) => r.url),
      description: guideMetadata.description,
      headline: guideMetadata.title,
      lastModified: guideMetadata.lastModified,
      mainEntity: { "@id": `${url}#routes` },
      name: guideMetadata.title,
      url,
    }),
    {
      "@id": `${url}#routes`,
      "@type": "ItemList",
      itemListElement: indexableDrillRoutes.map((route, i) => ({
        "@type": "ListItem",
        description: route.description,
        name: route.label,
        position: i + 1,
        url: absoluteUrl(route.path, site),
      })),
      name: "FoveaFlow practice routes",
    },
    createBreadcrumb(url, [
      [siteMetadata.name, absoluteUrl("/", site)],
      ["Guide", url],
    ]),
  ]);
};

export const contentStructuredData = (page: ContentPage, site: URL) => {
  const homeUrl = absoluteUrl("/", site);
  const url = absoluteUrl(page.path, site);

  if (page.kind === "legal") {
    return createGraph([
      ...sharedNodes(site),
      createWebPage(site, {
        description: page.description,
        headline: page.heading,
        lastModified: page.lastModified,
        name: page.metaTitle,
        url,
      }),
      createBreadcrumb(url, [
        [siteMetadata.name, homeUrl],
        [page.label, url],
      ]),
    ]);
  }

  const orgRef = { "@id": schemaId(site, "organization") };

  return createGraph([
    ...sharedNodes(site),
    createWebPage(site, {
      description: page.description,
      headline: page.heading,
      lastModified: page.lastModified,
      mainEntity: { "@id": `${url}#article` },
      name: page.metaTitle,
      url,
    }),
    {
      "@id": `${url}#article`,
      "@type": "Article",
      about: { "@id": schemaId(site, "software") },
      author: orgRef,
      citation:
        page.lead.kind === "comparison" ? [page.lead.source.href] : undefined,
      dateModified: page.lastModified,
      datePublished: page.datePublished,
      description: page.description,
      headline: page.heading,
      image: absoluteUrl(siteMetadata.imagePath, site),
      inLanguage: "en",
      isPartOf: { "@id": schemaId(site, "website") },
      mainEntityOfPage: { "@id": `${url}#webpage` },
      name: page.metaTitle,
      publisher: orgRef,
      url,
    },
    createBreadcrumb(url, [
      [siteMetadata.name, homeUrl],
      ["Guide", absoluteUrl("/guide/", site)],
      [page.kicker, url],
    ]),
  ]);
};
