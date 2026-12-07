// Everything the player can read or pick up: dialogue lines, inventory items and the
// hotspots of each scene. Positions are in the 1280x720 canvas; nothing interactive
// sits below y 636, where the inventory strip lives.
import { ITEM_GEAR, ITEM_MENDED, ITEM_OIL, ITEM_THREAD, ITEM_UMBRELLA } from './config.js';

export const ITEMS = {
  [ITEM_UMBRELLA]: { name: 'Broken Umbrella', blurb: 'Ribs snapped, canopy torn, hinge rusted.', color: '#8a5a3b' },
  [ITEM_GEAR]: { name: 'Brass Gear', blurb: 'Still warm from the workshop floor.', color: '#d9a441' },
  [ITEM_THREAD]: { name: 'Red Thread', blurb: 'Strong enough to hold a storm.', color: '#c0392b' },
  [ITEM_OIL]: { name: 'Oil Can', blurb: 'Half full. Enough for one rusty hinge.', color: '#4a7a8c' },
  [ITEM_MENDED]: { name: 'Mended Umbrella', blurb: 'Good as the day it was made. Better.', color: '#e8b13c' },
};

// The story beats, each a short exchange. Clicking advances one line; the last line of
// the Mayor's first talk hands over the broken umbrella.
export const DIALOGUE = {
  mayor: [
    { speaker: 'Mayor Bramble', text: 'Milo! Thank goodness. The Lantern Parade starts at dusk and my grand umbrella is ruined.' },
    { speaker: 'Milo', text: 'Ribs snapped, canopy torn, hinge rusted. I can fix it — I just need the right parts.' },
    { speaker: 'Mayor Bramble', text: 'Take it. The whole lane is counting on you — and so is the parade.' },
  ],
  cat: [
    { speaker: 'Pickles the cat', text: 'Mrrp. (It bats a spool of red thread across the cobbles with one paw.)' },
    { speaker: 'Milo', text: 'Red thread — exactly what the canopy needs. Thanks, Pickles.' },
  ],
  benchHint: [
    { speaker: 'Milo', text: 'Three repairs: ribs, canopy, hinge. Select a part from below, then click the bench.' },
  ],
  benchWrong: [
    { speaker: 'Milo', text: 'That does not belong on the bench. The umbrella needs a part that fits.' },
  ],
  ribsDone: [
    { speaker: 'Milo', text: 'Ribs fixed — they turn smooth as new. Two repairs to go.' },
  ],
  canopyDone: [
    { speaker: 'Milo', text: 'Canopy stitched — not a tear left to see. One repair to go.' },
  ],
  handleDone: [
    { speaker: 'Milo', text: 'Hinge oiled — it opens like a sigh.' },
  ],
  mended: [
    { speaker: 'Milo', text: 'The umbrella is mended! Ribs, canopy, hinge — good as new. To the parade pole!' },
  ],
  win: [
    { speaker: 'Mayor Bramble', text: 'It opens! It opens like the sun coming out! The parade is saved, Milo!' },
  ],
};

// Hotspots: id, rect, label shown on hover, and what kind of thing it is. The world
// decides what a click does from the scene, the flags and the selected item.
export const HOTSPOTS = {
  street: [
    { id: 'mayor', x: 790, y: 270, w: 140, h: 280, label: 'Talk to Mayor Bramble', kind: 'talk' },
    { id: 'cat', x: 285, y: 430, w: 110, h: 110, label: 'Pickles the cat', kind: 'talk' },
    { id: 'gutter', x: 520, y: 595, w: 160, h: 40, label: 'Something glints in the gutter', kind: 'take' },
    { id: 'door', x: 90, y: 295, w: 100, h: 270, label: 'Step inside the workshop', kind: 'exit' },
    { id: 'puddle', x: 685, y: 565, w: 125, h: 60, label: 'A rain puddle', kind: 'look' },
    { id: 'tailor', x: 1050, y: 290, w: 120, h: 270, label: "The tailor's shop", kind: 'look' },
  ],
  workshop: [
    { id: 'bench', x: 430, y: 380, w: 420, h: 190, label: 'The workbench', kind: 'work' },
    { id: 'shelf', x: 1000, y: 140, w: 180, h: 190, label: 'The shelf', kind: 'take' },
    { id: 'rack', x: 90, y: 170, w: 170, h: 320, label: 'The umbrella rack', kind: 'look' },
    { id: 'window', x: 520, y: 80, w: 200, h: 180, label: 'Rain on the window', kind: 'look' },
    { id: 'stove', x: 900, y: 410, w: 140, h: 150, label: 'The little stove', kind: 'look' },
    { id: 'hatch', x: 1140, y: 50, w: 110, h: 160, label: 'Climb to the roof', kind: 'exit' },
    { id: 'door', x: 40, y: 370, w: 110, h: 210, label: 'Back to the rainy lane', kind: 'exit' },
  ],
  rooftop: [
    { id: 'pole', x: 590, y: 140, w: 110, h: 430, label: 'The parade pole', kind: 'work' },
    { id: 'lanterns', x: 150, y: 50, w: 980, h: 110, label: 'The lantern strings', kind: 'take' },
    { id: 'crowd', x: 100, y: 550, w: 420, h: 80, label: 'The crowd below', kind: 'look' },
    { id: 'sky', x: 850, y: 50, w: 350, h: 210, label: 'The evening sky', kind: 'look' },
    { id: 'hatch', x: 1140, y: 470, w: 110, h: 140, label: 'Climb back down', kind: 'exit' },
  ],
};

// One-line toasts for the look spots, and for pickups.
export const LOOK_TEXT = {
  puddle: 'The lanterns swim in the puddle, upside down and twice as bright.',
  tailor: 'The tailor waves through the glass. "Parade tonight! Don\'t be late, Milo!"',
  rack: 'Spare ribs, spare canopies, one spare handle. Every umbrella has a second chance here.',
  window: 'Rain threads the glass. Somewhere out there the parade is gathering.',
  stove: 'The stove ticks warmly. Tea later. Umbrella first.',
  crowd: 'The whole lane is down there, lanterns lit, waiting for the parade to begin.',
  sky: 'The clouds are breaking. If the rain holds off, the parade will be perfect.',
};

export const TAKE_TEXT = {
  gutter: 'A brass gear, still warm from the workshop. The ribs will turn again.',
  shelf: 'Oil can, half full. Enough for one rusty hinge.',
};
