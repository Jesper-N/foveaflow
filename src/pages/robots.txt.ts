import { robotsText, serve } from "$lib/seo/endpoints";

export const GET = serve("text/plain", robotsText);
