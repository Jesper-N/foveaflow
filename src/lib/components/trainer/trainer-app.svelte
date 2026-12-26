<script lang="ts">
  import { homeCopy } from "$lib/content/content";
  import { languageState, t } from "$lib/i18n/i18n.svelte";
  import { themeColors } from "$lib/trainer/settings/settings";
  import { useShortcut } from "@ui-sdk/svelte/shortcuts";
  import { ModeWatcher } from "mode-watcher";
  import { onMount, untrack } from "svelte";

  import ControlsDialog from "./controls/controls-dialog.svelte";
  import GuideDialog from "./guide/guide-dialog.svelte";
  import TrainerIsland from "./island/trainer-island.svelte";
  import { isKeyCapturedBy, trainerShortcuts } from "./shortcuts";
  import { Trainer, setTrainer } from "./trainer.svelte";

  interface Props {
    routeSlug?: string;
  }

  let { routeSlug = "" }: Props = $props();

  const trainer = setTrainer(new Trainer(untrack(() => routeSlug)));

  onMount(() => trainer.mount());

  for (const { action, keys, ...options } of trainerShortcuts) {
    useShortcut(
      keys,
      () => {
        trainer.runShortcut(action);
      },
      {
        ...options,
        when: () => !isKeyCapturedBy(document.activeElement, keys),
      }
    );
  }
</script>

<ModeWatcher
  defaultMode="dark"
  disableHeadScriptInjection
  {themeColors}
  track={false}
/>
<svelte:window
  onpagehide={trainer.flushSettings}
  onpointermove={(event) => {
    if (event.pointerType !== "touch") {
      trainer.wakeCursor();
    }
  }}
  onpopstate={trainer.handlePopState}
/>
<svelte:document onvisibilitychange={trainer.handleVisibilityChange} />

<main
  class="trainer-stage group/stage bg-canvas stage-dots relative h-dvh overflow-hidden overscroll-none data-[cursor-hidden=true]:cursor-none data-[cursor-hidden=true]:**:cursor-none"
  aria-label={t("FoveaFlow eye trainer")}
  data-cursor-hidden={trainer.cursorHidden}
>
  <h1 class="sr-only">{t((trainer.route?.copy ?? homeCopy).heading)}</h1>
  <p id="trainer-motion-status" class="sr-only" aria-live="polite">
    {t("Motion")}
    {trainer.motionPaused ? t("paused") : t("playing")}.
    {t("Direction")}
    {trainer.settings.motionDirection === 1 ? t("forward") : t("reverse")}.
  </p>

  <canvas
    class="absolute inset-0 size-full touch-none"
    {@attach trainer.attachCanvas}
    aria-describedby="trainer-motion-status"
    aria-label={t("FoveaFlow visual tracking canvas")}
  ></canvas>

  {#if languageState.ready}
    <TrainerIsland />
  {/if}
  <GuideDialog />
  <ControlsDialog />
</main>
