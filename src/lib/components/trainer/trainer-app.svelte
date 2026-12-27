<script lang="ts">
  import { homeCopy } from "$lib/content/route-paths";
  import { t } from "$lib/i18n/i18n.svelte";
  import { useShortcut } from "@ui-sdk/svelte/shortcuts";
  import { onMount, untrack } from "svelte";

  import LazyDialog from "./lazy-dialog.svelte";
  import {
    isCharacterShortcut,
    isKeyCapturedBy,
    trainerShortcuts,
  } from "./shortcuts";
  import TrainerIsland from "./trainer-island.svelte";
  import { Trainer, setTrainer } from "./trainer.svelte";

  interface Props {
    routeSlug?: string;
  }

  let { routeSlug = "" }: Props = $props();

  const trainer = setTrainer(new Trainer(untrack(() => routeSlug)));

  onMount(() => trainer.mount());

  for (const { action, keys, ...options } of trainerShortcuts) {
    const characterKey = isCharacterShortcut(keys);

    useShortcut(
      keys,
      () => {
        trainer.runShortcut(action);
      },
      {
        ...options,
        when: () =>
          (!characterKey || trainer.characterShortcutsEnabled) &&
          !isKeyCapturedBy(document.activeElement, keys),
      }
    );
  }
</script>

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
  class="trainer-stage stage-dots relative h-dvh overflow-hidden overscroll-none bg-canvas data-[cursor-hidden=true]:cursor-none data-[cursor-hidden=true]:**:cursor-none"
  aria-label={t("FoveaFlow eye trainer")}
  data-cursor-hidden={trainer.stageIdle}
>
  <h1 class="sr-only">{t(trainer.route?.heading ?? homeCopy.heading)}</h1>
  <p id="trainer-motion-status" class="sr-only">
    {trainer.motionPaused ? t("Motion paused.") : t("Motion playing.")}
    {#if trainer.canReverse}
      {trainer.settings.motionDirection === 1
        ? t("Direction forward.")
        : t("Direction reverse.")}
    {/if}
  </p>
  <p class="sr-only" aria-atomic="true" aria-live="polite">
    {trainer.statusAnnouncement}
  </p>

  <div
    class="absolute inset-0 size-full"
    aria-describedby="trainer-motion-status"
    aria-label={t("FoveaFlow visual tracking canvas")}
    role="img"
  >
    <canvas
      class="size-full touch-none"
      {@attach trainer.attachCanvas}
      aria-hidden="true"
    ></canvas>
  </div>

  <TrainerIsland />
  <LazyDialog kind="guide" />
  <LazyDialog kind="controls" />
</main>
