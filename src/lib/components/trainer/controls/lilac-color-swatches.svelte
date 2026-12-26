<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import { cuePick } from "$lib/sound/sound.svelte";
  import { lilacChaserColors } from "$lib/trainer/settings/settings";
  import { Radio, RadioGroup } from "@ui-sdk/svelte/radio";

  import SwatchDot from "../../ui/swatch-dot.svelte";
  import { getTrainer } from "../trainer.svelte";

  const trainer = getTrainer();
  const colorIds = lilacChaserColors.map((c) => c.id);
</script>

<div class="flex items-center justify-between gap-3" data-setting-row>
  <span class="text-md min-w-0 truncate font-medium" aria-hidden="true">
    {t("Dot color")}
  </span>
  <RadioGroup
    class="-me-1 flex items-center gap-1"
    aria-label={t("Lilac Chaser dot color")}
    onValueChange={cuePick(
      colorIds,
      () => trainer.settings.lilacChaserBallColor
    )}
    bind:value={
      () => trainer.settings.lilacChaserBallColor,
      (next) => {
        if (typeof next === "string") {
          trainer.setLilacColor(next);
        }
      }
    }
  >
    {#each lilacChaserColors as color (color.id)}
      <Radio
        class="group/swatch grid size-8 cursor-pointer place-items-center rounded-full transition-[scale] duration-160 ease-out select-none active:duration-100 motion-safe:active:scale-90 pointer-coarse:size-11"
        aria-label={t(color.name)}
        value={color.id}
      >
        <SwatchDot color={color.id} />
      </Radio>
    {/each}
  </RadioGroup>
</div>
