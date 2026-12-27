<script lang="ts" module>
  import type { Component } from "svelte";

  const makeLoader = (
    importer: () => Promise<{ readonly default: Component }>
  ) => {
    let cached = $state.raw<Component | null>(null);
    let pending: Promise<Component> | null = null;

    const load = async () => {
      if (cached) {
        return cached;
      }

      pending ??= (async () => {
        try {
          const mod = await importer();
          cached = mod.default;

          return cached;
        } catch (error) {
          pending = null;
          throw error;
        }
      })();

      return await pending;
    };

    return {
      get current() {
        return cached;
      },
      load,
      warm() {
        if (cached === null && pending === null) {
          void load().catch(() => {
            // Retry on open.
          });
        }
      },
    };
  };

  const loaders = {
    controls: makeLoader(async () => await import("./controls-body.svelte")),
    guide: makeLoader(async () => await import("./guide-body.svelte")),
  };

  export const warmControls = () => {
    loaders.controls.warm();
  };

  export const warmGuide = () => {
    loaders.guide.warm();
  };

  const DIALOG_CLASSES = {
    controls: [
      "data-[presentation=dialog]:fixed data-[presentation=dialog]:inset-s-auto data-[presentation=dialog]:inset-e-2 data-[presentation=dialog]:top-2 data-[presentation=dialog]:bottom-auto data-[presentation=dialog]:h-auto data-[presentation=dialog]:max-h-[calc(100dvh-1rem)] data-[presentation=dialog]:w-104 data-[presentation=dialog]:max-w-[calc(100vw-1rem)] data-[presentation=dialog]:rounded-3xl",
      "data-[presentation=dialog]:ease-drawer data-[presentation=dialog]:transition-[opacity,translate] data-[presentation=dialog]:duration-[120ms,320ms] data-[presentation=dialog]:data-ending-style:translate-x-6 data-[presentation=dialog]:data-ending-style:opacity-0 data-[presentation=dialog]:data-ending-style:duration-200 data-[presentation=dialog]:data-starting-style:translate-x-24 data-[presentation=dialog]:data-starting-style:opacity-0 rtl:data-[presentation=dialog]:data-ending-style:-translate-x-6 rtl:data-[presentation=dialog]:data-starting-style:-translate-x-24",
    ],
    guide: [
      "data-[presentation=dialog]:fixed data-[presentation=dialog]:inset-0 data-[presentation=dialog]:m-auto data-[presentation=dialog]:h-[min(46rem,calc(100dvh-2rem))] data-[presentation=dialog]:w-176 data-[presentation=dialog]:max-w-[calc(100vw-2rem)] data-[presentation=dialog]:rounded-3xl",
      "data-[presentation=dialog]:transition-[opacity,scale] data-[presentation=dialog]:duration-300 data-[presentation=dialog]:ease-out data-[presentation=dialog]:data-ending-style:scale-96 data-[presentation=dialog]:data-ending-style:opacity-0 data-[presentation=dialog]:data-ending-style:duration-180 data-[presentation=dialog]:data-starting-style:scale-96 data-[presentation=dialog]:data-starting-style:opacity-0",
    ],
  } as const;
</script>

<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import { cuePanel } from "$lib/sound/sound.svelte";
  import { Dialog, DialogBackdrop, DialogContent } from "@ui-sdk/svelte/dialog";

  import {
    backdrop,
    dialogSurface,
    panelBackdrop,
    sheetHandle,
  } from "../ui/styles";
  import { getTrainer } from "./trainer.svelte";

  interface Props {
    kind: "controls" | "guide";
  }

  let { kind }: Props = $props();

  const trainer = getTrainer();
  let open = $derived(trainer.panel === kind);
  let loader = $derived(loaders[kind]);
  let Body = $derived(loader.current);

  let guideLabel = $derived(
    trainer.route ? t("Open guide") : t("About FoveaFlow")
  );

  let label = $derived(kind === "controls" ? t("Controls") : guideLabel);

  const ensureBody = async () => {
    try {
      await loader.load();
    } catch {
      if (open) {
        trainer.setPanel(kind, false);
      }
    }
  };

  $effect(() => {
    if (open && Body === null) {
      void ensureBody();
    }
  });
</script>

<Dialog
  controller={
    kind === "controls" ? trainer.controlsDialog : trainer.guideDialog
  }
  onOpenChange={cuePanel}
  presentation="auto"
  bind:open={
    () => open,
    (next) => {
      trainer.setPanel(kind, next);
    }
  }
>
  <DialogBackdrop class={kind === "controls" ? panelBackdrop : backdrop} />
  <DialogContent
    class={[
      dialogSurface,
      sheetHandle,
      "m-0 p-0 focus-visible:-outline-offset-2 data-[presentation=sheet]:inset-x-0 data-[presentation=sheet]:top-auto data-[presentation=sheet]:bottom-0 data-[presentation=sheet]:h-[85dvh] data-[presentation=sheet]:w-full data-[presentation=sheet]:max-w-none data-[presentation=sheet]:rounded-t-3xl data-[presentation=sheet]:rounded-b-none data-[presentation=sheet]:pb-[env(safe-area-inset-bottom)] data-[presentation=sheet]:before:mt-2",
      Body === null && "min-h-40",
      DIALOG_CLASSES[kind],
    ]}
    aria-busy={open && Body === null ? true : undefined}
    aria-label={Body === null ? label : undefined}
    initialFocus="content"
  >
    {#if Body}
      <Body />
    {/if}
  </DialogContent>
</Dialog>
