// The Umbrella Mender, world: the pure state machine. No drawing, no sound, no DOM.
// Clicks go through click(); the world answers with events and the renderer paints the
// state. Rain and ripples are pure functions of the sim clock, so a fixed seed and a
// fixed click list always replay the same game.
import {
  INVENTORY_STRIP, ITEM_GEAR, ITEM_MENDED, ITEM_OIL, ITEM_THREAD, ITEM_UMBRELLA,
  REPAIRS, SCENE_ROOFTOP, SCENE_STREET, SCENE_WORKSHOP, SLOT_GAP, SLOT_SIZE,
} from './config.js';
import { DIALOGUE, HOTSPOTS, LOOK_TEXT, TAKE_TEXT } from './data.js';

export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_REPAIR = 2;
export const EVENT_TALK = 4;
export const EVENT_WIN = 8;
export const EVENT_SCENE = 16;
export const EVENT_DIALOGUE = 32;

// A stateless hash: drop and ripple placement needs no rng, so reset() is exact.
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createWorld() {
  const state = freshState();
  return {
    state,
    reset() {
      const next = freshState();
      for (const key of Object.keys(next)) state[key] = next[key];
    },
    step(dt) {
      state.time += dt;
      if (state.toast && state.time > state.toast.until) state.toast = null;
      return EVENT_NONE;
    },
    click(x, y) {
      state.clicks += 1;
      if (state.dialogue) return this.advanceDialogue();
      if (y >= INVENTORY_STRIP.y) return this.clickInventory(x);
      const spot = hotspotAt(state, x, y);
      if (!spot) {
        state.selected = null;
        return EVENT_NONE;
      }
      return this.useHotspot(spot);
    },
    clickInventory(x) {
      const start = (1280 - (5 * SLOT_SIZE + 4 * SLOT_GAP)) / 2;
      const index = Math.floor((x - start + SLOT_GAP / 2) / (SLOT_SIZE + SLOT_GAP));
      if (index < 0 || index >= 5) { state.selected = null; return EVENT_NONE; }
      const item = state.inventory[index];
      state.selected = item === undefined || state.selected === item ? null : item;
      return EVENT_NONE;
    },
    advanceDialogue() {
      const dlg = state.dialogue;
      dlg.index += 1;
      if (dlg.index < dlg.lines.length) return EVENT_DIALOGUE;
      state.dialogue = null;
      return closeDialogue(state, dlg.key);
    },
    selectItem(item) {
      if (!state.inventory.includes(item)) return;
      state.selected = state.selected === item ? null : item;
    },
    useHotspot(spot) {
      return useHotspot(state, spot);
    },
  };
}

function freshState() {
  return {
    scene: SCENE_STREET,
    time: 0,
    clicks: 0,
    flags: {},
    inventory: [],
    selected: null,
    dialogue: null,
    toast: null,
    won: false,
    winTime: 0,
    lanternsLit: false,
    log: [],
  };
}

export function hotspotAt(state, x, y) {
  for (const spot of HOTSPOTS[state.scene]) {
    if (x >= spot.x && x < spot.x + spot.w && y >= spot.y && y < spot.y + spot.h) return spot;
  }
  return null;
}

/** Hotspots that still have something new to do glow; spent ones and look spots do not. */
export function hotspotActive(state, spot) {
  const f = state.flags;
  if (spot.id === 'mayor') return !f.metMayor;
  if (spot.id === 'cat') return !f.threadTaken;
  if (spot.id === 'gutter') return !f.gearTaken;
  if (spot.id === 'shelf') return !f.oilTaken;
  if (spot.id === 'lanterns') return !state.lanternsLit;
  if (spot.id === 'pole') return state.inventory.includes(ITEM_MENDED) && !state.won;
  if (spot.id === 'bench') return state.inventory.includes(ITEM_UMBRELLA) || state.inventory.includes(ITEM_MENDED);
  if (spot.kind === 'exit') return true;
  return false;
}

export function repairsDone(state) {
  return REPAIRS.filter((r) => state.flags[r.flag]).length;
}

export function objective(state) {
  if (state.won) return { text: 'The parade begins!', done: 3, total: 3 };
  if (state.inventory.includes(ITEM_MENDED)) return { text: 'Hang the mended umbrella on the parade pole', done: 3, total: 3 };
  const done = repairsDone(state);
  if (state.inventory.includes(ITEM_UMBRELLA)) return { text: 'Fix the Mayor\'s umbrella at the workbench', done, total: 3 };
  if (state.flags.metMayor) return { text: 'Gather parts: gear, thread, oil', done: 0, total: 3 };
  return { text: 'Talk to Mayor Bramble', done: 0, total: 3 };
}

function say(state, text, seconds = 3) {
  state.toast = { text, until: state.time + seconds };
}

function log(state, text) {
  state.log.push(text);
}

function openDialogue(state, key) {
  state.dialogue = { key, index: 0, lines: DIALOGUE[key] };
  return EVENT_DIALOGUE;
}

function closeDialogue(state, key) {
  if (key === 'mayor' && !state.flags.metMayor) {
    state.flags.metMayor = true;
    state.inventory.push(ITEM_UMBRELLA);
    log(state, 'The Mayor hands over his broken umbrella.');
    return EVENT_TALK | EVENT_PICKUP;
  }
  if (key === 'cat' && !state.flags.threadTaken) {
    state.flags.threadTaken = true;
    state.inventory.push(ITEM_THREAD);
    log(state, 'Pickles bats over a spool of red thread.');
    return EVENT_TALK | EVENT_PICKUP;
  }
  return EVENT_TALK;
}

function useHotspot(state, spot) {
  const f = state.flags;
  switch (spot.id) {
    case 'mayor': {
      if (!f.metMayor) return openDialogue(state, 'mayor');
      say(state, 'The Mayor wrings his hat. "Dusk, Milo. Dusk!"');
      return EVENT_NONE;
    }
    case 'cat': {
      if (!f.threadTaken) return openDialogue(state, 'cat');
      say(state, 'Pickles purrs, pleased with itself, and goes back to watching the rain.');
      return EVENT_NONE;
    }
    case 'gutter': {
      if (f.gearTaken) { say(state, 'Just rainwater now, running for the drain.'); return EVENT_NONE; }
      f.gearTaken = true;
      state.inventory.push(ITEM_GEAR);
      say(state, TAKE_TEXT.gutter);
      log(state, 'Found a brass gear in the gutter.');
      return EVENT_PICKUP;
    }
    case 'shelf': {
      if (f.oilTaken) { say(state, 'Jars and tins. Nothing else loose up here.'); return EVENT_NONE; }
      f.oilTaken = true;
      state.inventory.push(ITEM_OIL);
      say(state, TAKE_TEXT.shelf);
      log(state, 'Took the oil can from the shelf.');
      return EVENT_PICKUP;
    }
    case 'bench': return useBench(state);
    case 'pole': {
      if (state.won) return EVENT_NONE;
      if (!state.inventory.includes(ITEM_MENDED)) {
        say(state, 'The pole waits for the parade umbrella. It is not ready yet.');
        return EVENT_NONE;
      }
      state.flags.umbrellaHung = true;
      state.won = true;
      state.winTime = state.time;
      state.inventory = state.inventory.filter((item) => item !== ITEM_MENDED);
      log(state, 'The mended umbrella rises on the parade pole.');
      return EVENT_WIN;
    }
    case 'lanterns': {
      if (state.lanternsLit) { say(state, 'The lanterns sway, already lit, warm as honey.'); return EVENT_NONE; }
      state.lanternsLit = true;
      say(state, 'The lanterns bloom, one by one, warm as honey.');
      log(state, 'Lit the lantern strings.');
      return EVENT_PICKUP;
    }
    case 'door': {
      state.scene = state.scene === SCENE_WORKSHOP ? SCENE_STREET : SCENE_WORKSHOP;
      state.selected = null;
      return EVENT_SCENE;
    }
    case 'hatch': {
      state.scene = state.scene === SCENE_WORKSHOP ? SCENE_ROOFTOP : SCENE_WORKSHOP;
      state.selected = null;
      return EVENT_SCENE;
    }
    default: {
      if (LOOK_TEXT[spot.id]) say(state, LOOK_TEXT[spot.id]);
      return EVENT_NONE;
    }
  }
}

function useBench(state) {
  if (!state.inventory.includes(ITEM_UMBRELLA)) {
    if (state.inventory.includes(ITEM_MENDED)) {
      say(state, 'It is perfect. Time to hang it on the parade pole.');
    } else {
      say(state, 'The bench is empty. Bring the Mayor\'s umbrella here first.');
    }
    return EVENT_NONE;
  }
  if (state.selected === null) return openDialogue(state, 'benchHint');
  const repair = REPAIRS.find((r) => r.item === state.selected);
  if (!repair) return openDialogue(state, 'benchWrong');
  if (state.flags[repair.flag]) {
    say(state, 'That repair is already done — good as new.');
    return EVENT_NONE;
  }
  state.flags[repair.flag] = true;
  state.inventory = state.inventory.filter((item) => item !== repair.item);
  state.selected = null;
  log(state, `Bench: ${repair.verb}.`);
  if (repairsDone(state) === REPAIRS.length) {
    state.inventory = state.inventory.filter((item) => item !== ITEM_UMBRELLA);
    state.inventory.push(ITEM_MENDED);
    return openDialogue(state, 'mended');
  }
  return openDialogue(state, repairLineKey(repair));
}

function repairLineKey(repair) {
  return repair.flag === 'ribsFixed' ? 'ribsDone' : repair.flag === 'canopyFixed' ? 'canopyDone' : 'handleDone';
}

// Rain drops and puddle ripples, placed by the stateless hash so the picture is the
// same for a given sim time on every run.
export function rainDrops(count, time, width, height) {
  const drops = [];
  for (let i = 0; i < count; i += 1) {
    const speed = 520 + hash(i + 3000) * 320;
    const y = ((hash(i + 1000) * height + speed * time) % (height + 40)) - 20;
    drops.push({
      x: hash(i) * width,
      y,
      len: 9 + hash(i + 2000) * 15,
    });
  }
  return drops;
}

export function ripples(cx, cy, time) {
  const out = [];
  for (let i = 0; i < 5; i += 1) {
    const phase = (time * 0.6 + i * 0.37 + hash(i + 500) * 0.3) % 1;
    out.push({ x: cx + (hash(i + 700) - 0.5) * 120, y: cy + (hash(i + 900) - 0.5) * 24, r: 5 + phase * 26, a: (1 - phase) * 0.32 });
  }
  return out;
}
