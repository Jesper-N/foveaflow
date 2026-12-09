<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";

  import { setStyle } from "../ui/browser";
  import { buttonClass, pageWidth } from "../ui/styles";
  import SiteShell from "./site-shell.svelte";

  const RUN_PATH = "M14 74C34 26 58 22 74 46S106 74 122 50";

  const runnerStyle = {
    "offset-distance": "100%",
    "offset-path": `path("${RUN_PATH}")`,
  };
</script>

<SiteShell path="/404/">
  <div
    class={[
      pageWidth,
      "grid justify-items-center gap-8 pt-16 text-center sm:pt-24",
    ]}
  >
    <div class="bg-card w-full max-w-md rounded-4xl p-2">
      <svg
        class="fovea-grid text-foreground aspect-8/5 w-full rounded-3xl"
        aria-hidden="true"
        fill="none"
        viewBox="0 0 160 100"
      >
        <path
          d={RUN_PATH}
          stroke="currentColor"
          stroke-dasharray="0.5 5"
          stroke-linecap="round"
          stroke-opacity="0.3"
          stroke-width="2"
        />
        <g stroke="currentColor" stroke-width="2">
          <circle
            cx="138"
            cy="36"
            r="9"
            stroke-dasharray="2.5 3.5"
            stroke-opacity="0.35"
          />
          <path
            d="m134.5 32.5 7 7m0-7-7 7"
            stroke-linecap="round"
            stroke-opacity="0.45"
          />
        </g>
        {#each [[11, "opacity-18"], [6, ""]] as const as [r, extra] (r)}
          <circle
            class={[
              "travel-dot fill-target motion-safe:animate-[travel_2.4s_var(--ease-in-out)_0.3s_both]",
              extra,
            ]}
            {@attach setStyle(runnerStyle)}
            {r}
          />
        {/each}
      </svg>
    </div>
    <div
      class="motion-safe:animate-rise grid max-w-lg justify-items-center gap-4"
    >
      <h1 class="text-2xl font-semibold text-balance sm:text-3xl">
        {t("This path ends here")}
      </h1>
      <p class="text-muted-foreground text-base text-pretty">
        {t("This page does not exist.")}
      </p>
      <div class="flex flex-wrap justify-center gap-2 pt-2">
        <a class={buttonClass("primary", "lg")} href="/">
          {t("Open FoveaFlow")}
        </a>
        <a class={buttonClass("secondary", "lg")} href="/guide/">
          {t("Read the guide")}
        </a>
      </div>
    </div>
  </div>
</SiteShell>
