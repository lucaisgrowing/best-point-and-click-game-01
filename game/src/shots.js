// The screenshot scenes behind ?shot=workshop|street|rooftop|parade. Each one plays the
// real rules forward from a fresh world with the autopilot, so the frame is what a real
// playthrough looks like and the same seed always gives the same frame.
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { playThrough, playUntil } from './autopilot.js';

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * time to show. Any other name stages the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'workshop') {
    // Mid-repair, dialogue open on the first fixed rib: the cover shows the bench, the
    // umbrella, three inventory objects and a line of dialogue at once.
    playUntil(world, (s) => s.flags.ribsFixed);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'street') {
    // Umbrella, thread and gear collected; the Mayor, the cat and the rainy lane.
    playUntil(world, (s) => s.flags.gearTaken);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'rooftop') {
    // Umbrella mended, lanterns lit, the pole waiting under the evening sky.
    playUntil(world, (s) => s.lanternsLit);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'parade') {
    playThrough(world);
    return { screen: world.state.won ? SCREEN_WIN : SCREEN_PLAY, best: 0 };
  }
  for (let i = 0; i < 5 / (1 / 60); i += 1) world.step(1 / 60);
  return { screen: SCREEN_TITLE, best: 0 };
}
