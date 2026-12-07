// The autopilot plays the real rules: it returns the next click (or item to select) for
// a scripted playthrough, and the caller feeds it through world.click() like a player
// would. A step is done when its `until` predicate holds on the live state.
import { HOTSPOTS } from './data.js';
import { ITEM_MENDED } from './config.js';

const PLAYTHROUGH = [
  { scene: 'street', hotspot: 'mayor', until: (s) => s.flags.metMayor },
  { scene: 'street', hotspot: 'cat', until: (s) => s.flags.threadTaken },
  { scene: 'street', hotspot: 'gutter', until: (s) => s.flags.gearTaken },
  { scene: 'street', hotspot: 'door', until: (s) => s.scene === 'workshop' },
  { scene: 'workshop', hotspot: 'shelf', until: (s) => s.flags.oilTaken },
  { scene: 'workshop', hotspot: 'bench', item: 'gear', until: (s) => s.flags.ribsFixed },
  { scene: 'workshop', hotspot: 'bench', item: 'thread', until: (s) => s.flags.canopyFixed },
  { scene: 'workshop', hotspot: 'bench', item: 'oil', until: (s) => s.flags.handleFixed },
  { scene: 'workshop', hotspot: 'hatch', until: (s) => s.scene === 'rooftop' },
  { scene: 'rooftop', hotspot: 'lanterns', until: (s) => s.lanternsLit },
  { scene: 'rooftop', hotspot: 'pole', item: ITEM_MENDED, until: (s) => s.won },
];

function exitToward(scene, target) {
  if (scene === 'street') return 'door';
  if (scene === 'rooftop') return 'hatch';
  return target === 'rooftop' ? 'hatch' : 'door';
}

function hotspotCenter(scene, id) {
  const spot = HOTSPOTS[scene].find((h) => h.id === id);
  return { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 };
}

export function createAutopilot(steps = PLAYTHROUGH) {
  // Steps latch once done: a scene step's `until` ("we are in the workshop") goes
  // false again the moment we leave, so without this the pilot would walk back.
  const done = new Set();
  return {
    /** The next action for this state, or null when the playthrough is done. */
    nextAction(state) {
      if (state.dialogue) {
        // Advance the open dialogue: click the middle of its box.
        return { kind: 'click', x: 640, y: 557 };
      }
      for (let i = 0; i < steps.length; i += 1) {
        if (!done.has(i) && steps[i].until(state)) done.add(i);
      }
      const index = steps.findIndex((st, i) => !done.has(i));
      if (index === -1) return null;
      const step = steps[index];
      if (state.scene !== step.scene) {
        const exit = exitToward(state.scene, step.scene);
        const at = hotspotCenter(state.scene, exit);
        return { kind: 'click', x: at.x, y: at.y };
      }
      if (step.item && state.selected !== step.item) {
        return { kind: 'select', item: step.item };
      }
      const at = hotspotCenter(state.scene, step.hotspot);
      return { kind: 'click', x: at.x, y: at.y };
    },
  };
}

/** Run the autopilot forward until `done(state)` holds (or the playthrough ends). */
export function playUntil(world, done, maxSeconds = 120) {
  const pilot = createAutopilot();
  const limit = Math.floor(maxSeconds / (1 / 60));
  for (let i = 0; i < limit; i += 1) {
    if (done(world.state)) return true;
    const action = pilot.nextAction(world.state);
    if (!action) return done(world.state);
    if (action.kind === 'select') world.selectItem(action.item);
    else world.click(action.x, action.y);
    for (let f = 0; f < 6; f += 1) world.step(1 / 60);
  }
  return done(world.state);
}

/** Play the whole game through to the win. Returns true when the parade begins. */
export function playThrough(world) {
  return playUntil(world, (s) => s.won, 180);
}
