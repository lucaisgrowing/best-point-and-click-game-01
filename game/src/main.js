// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. Three screens: title, play, win.
// The world carries no randomness of its own — rain and ripples are hash functions of
// the sim clock — so ?seed= is accepted and ignored: the same clicks always replay
// the same game.
//
// ?shot=workshop|street|rooftop|parade (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
// ?selftest=1 plays every shot headlessly and writes the results into the document.
import { BEST_KEY, STEP } from './config.js';
import { createWorld, EVENT_DIALOGUE, EVENT_PICKUP, EVENT_REPAIR, EVENT_SCENE, EVENT_TALK, EVENT_WIN } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runSelftest() {
  const results = {};
  for (const name of ['workshop', 'street', 'rooftop', 'parade']) {
    const w = createWorld();
    const t0 = performance.now();
    const scene = stageShot(name, w);
    const ms = Math.round(performance.now() - t0);
    const s = w.state;
    results[name] = {
      screen: scene.screen,
      scene: s.scene,
      won: s.won,
      clicks: s.clicks,
      time: Math.round(s.time * 1000) / 1000,
      winTime: Math.round(s.winTime * 1000) / 1000,
      inventory: [...s.inventory],
      flags: { ...s.flags },
      lanternsLit: s.lanternsLit,
      dialogueOpen: s.dialogue ? s.dialogue.key : null,
      logEntries: s.log.length,
      stageMs: ms,
    };
  }
  // Determinism: the full playthrough staged twice gives the same end state.
  const a = createWorld();
  stageShot('parade', a);
  const b = createWorld();
  stageShot('parade', b);
  const det = a.state.won === b.state.won
    && a.state.clicks === b.state.clicks
    && a.state.winTime === b.state.winTime
    && a.state.inventory.join(',') === b.state.inventory.join(',')
    && JSON.stringify(a.state.flags) === JSON.stringify(b.state.flags);
  // Expectations: what each shot must show for the judging criteria.
  const checks = {
    workshopShowsDialogue: results.workshop.dialogueOpen === 'ribsDone',
    workshopInventoryTwoPlus: results.workshop.inventory.length >= 2,
    streetHasGear: results.street.inventory.includes('gear'),
    rooftopHasMended: results.rooftop.inventory.includes('mended'),
    rooftopLanternsLit: results.rooftop.lanternsLit,
    paradeWon: results.parade.won === true,
    paradeScreenWin: results.parade.screen === SCREEN_WIN,
  };
  const passed = det && Object.values(checks).every(Boolean);
  document.body.innerHTML = `<pre id="selftest">${JSON.stringify({ passed, deterministic: det, checks, results }, null, 2)}</pre>`;
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Fix the Mayor\'s umbrella before the parade.');
  }

  function endGame() {
    screen = SCREEN_WIN;
    audio.win();
    const secs = Math.floor(world.state.winTime);
    if (best === 0 || secs < best) {
      best = secs;
      saveBest(best);
    }
    announce(`The parade begins! Mended in ${secs} seconds.`);
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_WIN) {
        startGame();
        return;
      }
      const events = world.click(click.x, click.y);
      if (events & EVENT_WIN) { endGame(); return; }
      if (events & EVENT_REPAIR) audio.repair();
      else if (events & EVENT_PICKUP) audio.pickup();
      else if (events & (EVENT_TALK | EVENT_DIALOGUE)) audio.talk();
      else if (events & EVENT_SCENE) audio.scene();
      else audio.click();
      const lastLog = world.state.log[world.state.log.length - 1];
      if (events & EVENT_PICKUP && lastLog) announce(lastLog);
    }
    for (const key of input.takeKeys()) {
      if (key === 'm') {
        const muted = audio.toggleMute();
        announce(muted ? 'Sound off.' : 'Sound on.');
      } else if (key === 'r' && screen === SCREEN_WIN) {
        startGame();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, best, input.hover());
  }

  announce('The Umbrella Mender. Click to begin.');
  requestAnimationFrame(frame);
}

if (selftest) runSelftest();
else if (shot) runShot(shot);
else runGame();
