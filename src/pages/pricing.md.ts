import { pricingMarkdown, serve } from "$lib/seo/endpoints";

export const GET = serve("text/markdown", pricingMarkdown);
