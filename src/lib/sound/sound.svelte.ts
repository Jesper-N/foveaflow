import { soundController } from "./sound";
import type { ChangeDetails } from "./sound";
import type { PlayOptions, SoundName } from "./synth";

export {
  cueNavigate,
  cuePanel,
  cuePick,
  cueToggle,
  isPersonChange,
} from "./sound";

export type { ChangeDetails } from "./sound";

let enabled = $state(soundController.enabled);

soundController.subscribe((next) => {
  enabled = next;
});

export const sound = {
  get enabled() {
    return enabled;
  },
  playCue: (name: SoundName, options?: PlayOptions) => {
    soundController.playCue(name, options);
  },
  setEnabled: (next: boolean, details?: ChangeDetails) => {
    soundController.setEnabled(next, details);
  },
  slide: (position: number) => {
    soundController.slide(position);
  },
  start: (options?: { readonly warmUp?: boolean }) => {
    soundController.start(options);
  },
};
