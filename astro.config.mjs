// @ts-check
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

import { createPreloadAndCspIntegration } from "./scripts/preload-island-modules.ts";

const envSiteUrl = process.env["SITE_URL"]?.trim();

const siteUrl =
  envSiteUrl !== undefined && envSiteUrl !== ""
    ? envSiteUrl
    : "https://foveaflow.com";

// https://astro.build/config
export default defineConfig({
  integrations: [svelte(), createPreloadAndCspIntegration()],
  // Disable Shiki's inline style emission so astro build emits zero CSP warnings.
  markdown: {
    syntaxHighlight: false,
  },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self'",
        "font-src 'self'",
        "connect-src 'self' https://cloudflareinsights.com",
        "frame-src 'none'",
        "media-src 'none'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        "manifest-src 'self'",
        "worker-src 'none'",
        "upgrade-insecure-requests",
      ],
      scriptDirective: {
        resources: [
          { kind: "element", resource: "'self'" },
          {
            kind: "element",
            resource: "https://static.cloudflareinsights.com",
          },
          { kind: "attribute", resource: "'none'" },
        ],
      },
      styleDirective: {
        resources: [
          { kind: "element", resource: "'self'" },
          { kind: "attribute", resource: "'unsafe-inline'" },
        ],
      },
    },
  },
  site: siteUrl,
  trailingSlash: "always",
  vite: {
    plugins: [tailwindcss()],
  },
});
