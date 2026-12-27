<script lang="ts" module>
  import { lilacChaserColors } from "$lib/trainer/settings/settings";

  const colorIds = lilacChaserColors.map((color) => color.id);
</script>

<script lang="ts">
  import { t } from "$lib/i18n/i18n.svelte";
  import { cuePick } from "$lib/sound/sound.svelte";
  import { Field, FieldLabel } from "@ui-sdk/svelte/field";
  import { Radio, RadioGroup } from "@ui-sdk/svelte/radio";

  import SwatchDot from "../ui/swatch-dot.svelte";
  import { getTrainer } from "./trainer.svelte";

  interface Props {
    compact?: boolean;
  }

  let { compact = false }: Props = $props();

  const trainer = getTrainer();
</script>

<Field
  class={[
    "flex items-center justify-between gap-3",
    !compact && "max-sm:flex-col max-sm:items-start max-sm:gap-2",
  ]}
  data-setting-row
>
  <FieldLabel
    class={[
      "text-md min-w-0 truncate font-medium",
      compact && "text-muted-foreground max-sm:sr-only pointer-coarse:sr-only",
    ]}
  >
    <span class="sr-only">{t("Lilac Chaser dot color")}</span>
    <span aria-hidden="true">{t("Dot color")}</span>
  </FieldLabel>
  <RadioGroup
    class={[
      "-me-1 flex items-center gap-1 max-sm:-ms-1.5 max-sm:me-0",
      compact && "max-sm:pointer-coarse:gap-0",
    ]}
    onValueChange={cuePick(
      () => colorIds,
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
</Field>
