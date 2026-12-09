import { llmsText, serve } from "$lib/seo/endpoints";

export const GET = serve("text/markdown", llmsText);
