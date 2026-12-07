// Entry point and main loop for "The Last Lantern of Foghill".

import { sound } from './audio.js';
import { PipCharacter } from './character.js';
import { DialogueController } from './dialogue.js';
import { createHotspots, findHotspotAt } from './hotspots.js';
import { InventoryController } from './inventory.js';
import { SceneRenderer } from './scene.js';
import { createInitialState, getObjectiveHint } from './state.js';

export function bootLanternGame() {
  const canvas = document.getElementById('scene');
  const stage = document.getElementById('game-stage');
  const objectiveEl = document.getElementById('objective-pill');
  const hoverEl = document.getElementById('hover-pill');
  const btnHotspots = document.getElementById('btn-hotspots');
  const btnSound = document.getElementById('btn-sound');
  const btnRestart = document.getElementById('btn-restart');
  const endingBanner = document.getElementById('ending-banner');

  const dialogue = new DialogueController({
    box: document.getElementById('dialogue-box'),
    speaker: document.getElementById('dialogue-speaker'),
    badge: document.getElementById('dialogue-badge'),
    text: document.getElementById('dialogue-text'),
    prompt: document.getElementById('dialogue-prompt'),
  });

  let state = createInitialState();
  let pip = new PipCharacter();
  const renderer = new SceneRenderer(canvas);
  const pointer = { x: 640, y: 400, inside: false };
  let hoveredSpot = null;

  const inventory = new InventoryController(
    state,
    document.getElementById('inventory-strip'),
    () => updateHud()
  );

  let hotspots = [];

  function showEndingBanner() {
    endingBanner.classList.add('is-visible');
  }

  function hideEndingBanner() {
    endingBanner.classList.remove('is-visible');
  }

  function rebuildHotspots() {
    hotspots = createHotspots({
      state,
      dialogue,
      inventory,
      onWin: showEndingBanner,
    });
  }

  function resetGame() {
    sound.stopGramophone();
    state = createInitialState();
    pip = new PipCharacter();
    inventory.state = state;
    inventory.render();
    hideEndingBanner();
    rebuildHotspots();
    dialogue.sayInstant(
      'Granny Wen',
      'Thank goodness you made it through the mist, Pip! The storm blew out Foghill’s last lantern—talk to me, or check the old mailbox and windowsill.'
    );
    updateHud();
  }

  function updateHud() {
    objectiveEl.textContent = getObjectiveHint(state);
    btnHotspots.classList.toggle('is-active', state.highlightHotspots);
    btnHotspots.textContent = state.highlightHotspots ? 'Hotspots: Shown' : 'Hotspots (H)';
    btnSound.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
    btnSound.classList.toggle('is-muted', state.muted);

    if (hoveredSpot) {
      const selected = inventory.getSelectedItem();
      hoverEl.textContent = hoveredSpot.getHoverText(selected);
      hoverEl.classList.add('is-active');
    } else if (state.selectedItemId) {
      const item = inventory.getSelectedItem();
      hoverEl.textContent = `Selected: ${item.name} — click a target in the street`;
      hoverEl.classList.add('is-active');
    } else {
      hoverEl.textContent = 'Hover an object or click the street to walk';
      hoverEl.classList.remove('is-active');
    }

    stage.classList.toggle('cursor-hotspot', Boolean(hoveredSpot && !state.selectedItemId));
    stage.classList.toggle('cursor-use', Boolean(state.selectedItemId));
  }

  function toSceneCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    const pt = toSceneCoords(e.clientX, e.clientY);
    pointer.x = pt.x;
    pointer.y = pt.y;
    pointer.inside = pt.y < renderer.sceneBottom;
    hoveredSpot = pointer.inside ? findHotspotAt(hotspots, pt.x, pt.y) : null;
    updateHud();
  });

  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
    hoveredSpot = null;
    updateHud();
  });

  canvas.addEventListener('click', (e) => {
    sound.ensureContext();
    const pt = toSceneCoords(e.clientX, e.clientY);

    if (pt.y >= renderer.sceneBottom) return;

    const spot = findHotspotAt(hotspots, pt.x, pt.y);
    if (spot) {
      const chosenItem = state.selectedItemId;
      const targetCenter = spot.rect.x + spot.rect.w / 2;
      pip.walkTo(
        spot.walkX,
        () => {
          spot.interact(chosenItem);
          hoveredSpot = findHotspotAt(hotspots, pointer.x, pointer.y);
          updateHud();
        },
        targetCenter
      );
      return;
    }

    // Clicked open street: walk there immediately (fast-forward typing if active)
    if (dialogue.isTyping()) {
      dialogue.handleAdvance();
    }
    if (pt.y >= 540) {
      inventory.clearSelection();
      pip.showWalkRipple(pt.x, Math.max(658, Math.min(722, pt.y)));
      pip.walkTo(pt.x);
    } else if (state.selectedItemId) {
      inventory.clearSelection();
    } else if (dialogue.isActive()) {
      dialogue.handleAdvance();
    }
  });

  document.getElementById('dialogue-box').addEventListener('click', () => {
    sound.ensureContext();
    dialogue.handleAdvance();
  });

  btnHotspots.addEventListener('click', (e) => {
    e.stopPropagation();
    state.highlightHotspots = !state.highlightHotspots;
    updateHud();
  });

  btnSound.addEventListener('click', (e) => {
    e.stopPropagation();
    state.muted = !state.muted;
    sound.setMuted(state.muted);
    updateHud();
  });

  btnRestart.addEventListener('click', (e) => {
    e.stopPropagation();
    resetGame();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'h' || e.key === 'H') {
      state.highlightHotspots = !state.highlightHotspots;
      updateHud();
    } else if (e.key === 'm' || e.key === 'M') {
      state.muted = !state.muted;
      sound.setMuted(state.muted);
      updateHud();
    } else if (e.key === '1' || e.key === '2' || e.key === '3') {
      inventory.selectBySlotIndex(Number(e.key) - 1);
    } else if (e.key === 'Escape') {
      inventory.clearSelection();
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (dialogue.isActive()) {
        e.preventDefault();
        dialogue.handleAdvance();
      }
    }
  });

  // Expose debug/inspection hook on window for automated playthrough verification
  window.__FOGHILL__ = {
    getState: () => state,
    getHotspots: () =>
      hotspots
        .filter((s) => s.isVisible())
        .map((s) => ({ id: s.id, label: s.label, rect: s.rect })),
  };

  resetGame();

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    pip.update(dt);
    dialogue.update(dt);
    renderer.update(dt, state);
    if (state.endingReached && state.endingProgress >= 1 && !endingBanner.classList.contains('is-visible')) {
      showEndingBanner();
    }
    renderer.render(state, pip, hotspots, hoveredSpot, pointer);

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootLanternGame();
