import { serve, sitemapXml } from "$lib/seo/endpoints";

export const GET = serve("application/xml", sitemapXml);
