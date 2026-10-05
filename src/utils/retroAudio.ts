/**
 * Silent audio stub - retro sound synthesizer has been decommissioned
 * for ultra-fast, luxury minimalism performance.
 */
class SilentAudioEngine {
  public enabled: boolean = false;
  public playKeyClick(): void {}
  public playSlideSwitch(): void {}
  public playSaveFloppy(): void {}
}

export const retroAudio = new SilentAudioEngine();
