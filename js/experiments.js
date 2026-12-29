/* ==========================================================================
   ROSMARI VARELA — EXPERIMENTS (Pocket Synth & Community Garden)
   100% Vanilla JS · Sincronizado con tus diseños finales de Figma
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  initExperimentSwitcher();
  initPocketSynth();
  initCommunityGarden();
});

/* --------------------------------------------------------------------------
   1. INTERCALADO AL AZAR AL RECARGAR + BOTÓN "SHUFFLE GAME"
   -------------------------------------------------------------------------- */
const EXPERIMENTS = [
  { id: "synth",  eyebrowEn: "EXPERIMENT 01 / 02", eyebrowEs: "EXPERIMENTO 01 / 02", title: "Pocket Synth" },
  { id: "garden", eyebrowEn: "EXPERIMENT 02 / 02", eyebrowEs: "EXPERIMENTO 02 / 02", title: "Community Garden" }
];
let currentExperiment = "synth";

function initExperimentSwitcher() {
  const last = sessionStorage.getItem("rv-last-exp");
  const pool = EXPERIMENTS.filter((e) => e.id !== last);
  const chosen = pool.length ? pool[Math.floor(Math.random() * pool.length)] : EXPERIMENTS[0];
  showExperiment(chosen.id);

  const shuffleBtn = document.getElementById("exp-shuffle");
  if (shuffleBtn) {
    shuffleBtn.addEventListener("click", () => {
      const next = currentExperiment === "synth" ? "garden" : "synth";
      showExperiment(next);
    });
  }
}

function showExperiment(id) {
  currentExperiment = id;
  sessionStorage.setItem("rv-last-exp", id);

  const meta = EXPERIMENTS.find((e) => e.id === id) || EXPERIMENTS[0];
  const eyebrowEl = document.getElementById("exp-eyebrow");
  const titleEl = document.getElementById("exp-title");
  const lang = document.documentElement.getAttribute("lang") || "en";

  if (eyebrowEl) {
    eyebrowEl.dataset.en = meta.eyebrowEn;
    eyebrowEl.dataset.es = meta.eyebrowEs;
    eyebrowEl.textContent = lang === "es" ? meta.eyebrowEs : meta.eyebrowEn;
  }
  if (titleEl) titleEl.textContent = meta.title;

  EXPERIMENTS.forEach((e) => {
    const stage = document.getElementById(`exp-${e.id}`);
    if (stage) stage.hidden = e.id !== id;
  });
}

/* --------------------------------------------------------------------------
   2. POCKET SYNTH (2 octavas outlined + 4 pads de sonido · Web Audio API)
   Teclado:
   - Octava grave (verde): blancas Z X C V B N M · negras S D G H J
   - Octava aguda (salmón): blancas Q W E R T Y U · negras 2 3 5 6 7
   -------------------------------------------------------------------------- */
function initPocketSynth() {
  const stage = document.getElementById("exp-synth");
  if (!stage) return;

  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const SOUND_PROFILES = {
    triangle: { type: "triangle", cutoff: 3400, attack: 0.015, release: 0.18, gain: 0.22 },
    sawtooth: { type: "sawtooth", cutoff: 1450, attack: 0.025, release: 0.22, gain: 0.14 },
    sine:     { type: "sine",     cutoff: 4500, attack: 0.04,  release: 0.35, gain: 0.24 },
    square:   { type: "square",   cutoff: 1200, attack: 0.012, release: 0.16, gain: 0.11 }
  };

  let audioCtx = null;
  let currentSound = "triangle";
  const activeVoices = new Map();
  const readout = document.getElementById("synth-readout");

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function midiToName(midi) {
    const oct = Math.floor(midi / 12) - 1;
    return `${NOTE_NAMES[midi % 12]}${oct}`;
  }

  function startNote(midi, btn) {
    if (activeVoices.has(midi)) return;
    ensureAudio();

    const p = SOUND_PROFILES[currentSound] || SOUND_PROFILES.triangle;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc.type = p.type;
    osc.frequency.setValueAtTime(midiToFreq(midi), now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(p.cutoff, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(p.gain, now + p.attack);
    gain.gain.exponentialRampToValueAtTime(p.gain * 0.65, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);

    activeVoices.set(midi, { osc, gain, btn, release: p.release });
    if (btn) btn.classList.add("is-pressed");
    if (readout) readout.textContent = `PLAYING  ·  ${midiToName(midi)}`;
  }

  function stopNote(midi) {
    const v = activeVoices.get(midi);
    if (!v) return;
    activeVoices.delete(midi);

    const now = audioCtx.currentTime;
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setValueAtTime(Math.max(v.gain.gain.value, 0.0001), now);
    v.gain.gain.exponentialRampToValueAtTime(0.0001, now + v.release);
    v.osc.stop(now + v.release + 0.02);

    if (v.btn) v.btn.classList.remove("is-pressed");
  }

  // 4 pads de sonido (también reproducen una nota suave de preview al elegir!)
  stage.querySelectorAll("[data-sound]").forEach((pad) => {
    pad.addEventListener("click", () => {
      currentSound = pad.dataset.sound;
      stage.querySelectorAll("[data-sound]").forEach((b) => b.classList.toggle("is-active", b === pad));
      // Preview cortito en C4 para oír el timbre elegido
      startNote(60, null);
      setTimeout(() => stopNote(60), 170);
    });
  });

  // Mapa teclado + ratón/táctil
  const keyMap = new Map();
  stage.querySelectorAll(".o-key").forEach((btn) => {
    const midi = Number(btn.dataset.midi);
    const k = btn.dataset.key;
    keyMap.set(k, { midi, btn });

    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      startNote(midi, btn);
    });
    btn.addEventListener("pointerup", () => stopNote(midi));
    btn.addEventListener("pointercancel", () => stopNote(midi));
    btn.addEventListener("lostpointercapture", () => stopNote(midi));
  });

  window.addEventListener("keydown", (e) => {
    if (currentExperiment !== "synth" || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const entry = keyMap.get(e.key.toLowerCase());
    if (entry) {
      e.preventDefault();
      startNote(entry.midi, entry.btn);
    }
  });

  window.addEventListener("keyup", (e) => {
    const entry = keyMap.get(e.key.toLowerCase());
    if (entry) stopNote(entry.midi);
  });
}

/* --------------------------------------------------------------------------
   3. COMMUNITY GARDEN (Matriz de puntos 18x10 + flores pixel art + 4 semillas)
   -------------------------------------------------------------------------- */
const FLOWER_SVGS = {
  daisy: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="6" y="2" width="4" height="3" fill="#fca180"/>
    <rect x="6" y="11" width="4" height="3" fill="#fca180"/>
    <rect x="2" y="6" width="3" height="4" fill="#fca180"/>
    <rect x="11" y="6" width="3" height="4" fill="#fca180"/>
    <rect x="4" y="4" width="2" height="2" fill="#f7896a"/>
    <rect x="10" y="4" width="2" height="2" fill="#f7896a"/>
    <rect x="4" y="10" width="2" height="2" fill="#f7896a"/>
    <rect x="10" y="10" width="2" height="2" fill="#f7896a"/>
    <rect x="6" y="6" width="4" height="4" fill="#fffef5"/>
  </svg>`,
  tulip: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="7" y="9" width="2" height="5" fill="#63b55a"/>
    <rect x="5" y="11" width="2" height="2" fill="#4f994a"/>
    <rect x="9" y="11" width="2" height="2" fill="#4f994a"/>
    <rect x="4" y="3" width="2" height="5" fill="#f27357"/>
    <rect x="10" y="3" width="2" height="5" fill="#f27357"/>
    <rect x="6" y="4" width="4" height="5" fill="#fca180"/>
    <rect x="5" y="7" width="6" height="2" fill="#d95f43"/>
  </svg>`,
  sprout: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="7" y="7" width="2" height="7" fill="#68b35e"/>
    <rect x="5" y="10" width="2" height="2" fill="#89d678"/>
    <rect x="9" y="9" width="2" height="2" fill="#89d678"/>
    <rect x="6" y="3" width="4" height="4" fill="#f5d564"/>
    <rect x="7" y="4" width="2" height="2" fill="#fffef5"/>
  </svg>`,
  clover: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="7" y="10" width="2" height="4" fill="#4f994a"/>
    <rect x="4" y="4" width="4" height="4" fill="#92d669"/>
    <rect x="8" y="4" width="4" height="4" fill="#bbf189"/>
    <rect x="4" y="8" width="4" height="3" fill="#7bc456"/>
    <rect x="8" y="8" width="4" height="3" fill="#92d669"/>
    <rect x="7" y="7" width="2" height="2" fill="#4f994a"/>
  </svg>`,
  blossom: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="6" y="2" width="4" height="3" fill="#c39eff"/>
    <rect x="6" y="11" width="4" height="3" fill="#c39eff"/>
    <rect x="2" y="6" width="3" height="4" fill="#c39eff"/>
    <rect x="11" y="6" width="3" height="4" fill="#c39eff"/>
    <rect x="4" y="4" width="2" height="2" fill="#b388ff"/>
    <rect x="10" y="4" width="2" height="2" fill="#b388ff"/>
    <rect x="6" y="6" width="4" height="4" fill="#f6e27a"/>
  </svg>`,
  buttercup: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="6" y="2" width="4" height="3" fill="#f7e38c"/>
    <rect x="6" y="11" width="4" height="3" fill="#f7e38c"/>
    <rect x="2" y="6" width="3" height="4" fill="#f7e38c"/>
    <rect x="11" y="6" width="3" height="4" fill="#f7e38c"/>
    <rect x="6" y="6" width="4" height="4" fill="#fca180"/>
  </svg>`
};

const PICKABLE_SEEDS = ["daisy", "tulip", "sprout", "clover"];
const ALL_FLOWERS = Object.keys(FLOWER_SVGS);
const GARDEN_STORAGE_KEY = "rv-garden-v2";
const BASE_COMMUNITY_COUNT = 1262; // 1262 + 22 flores iniciales = 1,284 igual que en tu Figma!

// Ramo central inicial imitando tu composición de Figma (grid 18 cols x 10 filas = 180 puntos)
const INITIAL_BOUQUET = {
  58: "sprout", 60: "blossom", 62: "tulip", 64: "clover", 66: "sprout",
  74: "tulip", 75: "buttercup", 76: "clover", 77: "blossom", 78: "tulip", 79: "buttercup",
  80: "daisy", 81: "sprout", 82: "blossom", 83: "buttercup", 84: "clover", 85: "tulip", 86: "sprout", 87: "daisy",
  94: "daisy", 95: "sprout", 96: "clover", 97: "tulip", 98: "clover", 99: "buttercup", 100: "tulip", 101: "sprout", 102: "blossom", 103: "blossom", 104: "tulip",
  115: "sprout", 118: "clover"
};

function initCommunityGarden() {
  const gridEl = document.getElementById("garden-grid");
  const counterEl = document.getElementById("garden-counter");
  const seedCircles = document.getElementById("seed-circles");
  const luckyBtn = document.querySelector("[data-flower='random']");
  if (!gridEl) return;

  const COLS = 18;
  const ROWS = 10;
  const TOTAL = COLS * ROWS;
  const HINT_INDEX = 45; // Punto destacado con el tooltip "Click any dot to plant"

  let selectedSeed = "random";
  let userFlowers = loadUserFlowers();
  let hintDismissed = Object.keys(userFlowers).length > 0;

  function loadUserFlowers() {
    try {
      const saved = JSON.parse(localStorage.getItem(GARDEN_STORAGE_KEY) || "{}");
      return saved && typeof saved === "object" ? saved : {};
    } catch (_) {
      return {};
    }
  }

  function saveUserFlowers() {
    localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(userFlowers));
  }

  function updateCounter() {
    const count = BASE_COMMUNITY_COUNT + Object.keys(INITIAL_BOUQUET).length + Object.keys(userFlowers).length - 10;
    if (counterEl) {
      const lang = document.documentElement.getAttribute("lang") || "en";
      counterEl.dataset.en = `${count.toLocaleString("en-US")} FLOWERS PLANTED`;
      counterEl.dataset.es = `${count.toLocaleString("es-ES")} FLORES PLANTADAS`;
      counterEl.textContent = lang === "es" ? counterEl.dataset.es : counterEl.dataset.en;
    }
  }

  // Render los 4 botones circulares de semillas en el footer
  if (seedCircles) {
    seedCircles.innerHTML = "";
    PICKABLE_SEEDS.forEach((seedName) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seed-circle-btn";
      btn.dataset.flower = seedName;
      btn.setAttribute("aria-label", `Select ${seedName}`);
      btn.innerHTML = FLOWER_SVGS[seedName];
      btn.addEventListener("click", () => selectSeed(seedName));
      seedCircles.appendChild(btn);
    });
  }

  if (luckyBtn) {
    luckyBtn.addEventListener("click", () => selectSeed("random"));
  }

  function selectSeed(name) {
    selectedSeed = name;
    if (luckyBtn) luckyBtn.classList.toggle("is-active", name === "random");
    document.querySelectorAll(".seed-circle-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.flower === name);
    });
  }

  function renderMatrix() {
    gridEl.innerHTML = "";
    const allPlanted = { ...INITIAL_BOUQUET, ...userFlowers };

    for (let i = 0; i < TOTAL; i++) {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "dot-slot";
      slot.dataset.index = String(i);

      const flowerType = allPlanted[i];
      if (flowerType) {
        slot.classList.add("has-flower");
        slot.innerHTML = FLOWER_SVGS[flowerType] || FLOWER_SVGS.daisy;
        slot.setAttribute("aria-label", `Planted ${flowerType}`);
      } else {
        const dot = document.createElement("span");
        dot.className = "soil-dot";
        slot.appendChild(dot);
        slot.setAttribute("aria-label", "Click to plant a flower");

        // Hint flotante "Click any dot to plant" igual que tu Figma
        if (i === HINT_INDEX && !hintDismissed) {
          slot.classList.add("has-hint");
          const hint = document.createElement("span");
          hint.className = "plant-hint-pill";
          hint.dataset.en = "Click any dot to plant";
          hint.dataset.es = "Haz clic en un punto";
          const lang = document.documentElement.getAttribute("lang") || "en";
          hint.textContent = lang === "es" ? hint.dataset.es : hint.dataset.en;
          slot.appendChild(hint);

          const plus = document.createElement("span");
          plus.className = "plant-hint-plus";
          plus.textContent = "+";
          slot.appendChild(plus);
        }
      }

      slot.addEventListener("click", () => {
        if (allPlanted[i] || userFlowers[i]) return;
        const type =
          selectedSeed === "random"
            ? ALL_FLOWERS[Math.floor(Math.random() * ALL_FLOWERS.length)]
            : selectedSeed;

        userFlowers[i] = type;
        saveUserFlowers();

        // Quita el hint inicial al plantar la primera flor
        if (!hintDismissed) {
          hintDismissed = true;
          const oldHint = gridEl.querySelector(".has-hint");
          if (oldHint) {
            oldHint.classList.remove("has-hint");
            oldHint.querySelectorAll(".plant-hint-pill, .plant-hint-plus").forEach((el) => el.remove());
          }
        }

        slot.classList.add("has-flower", "just-planted");
        slot.innerHTML = FLOWER_SVGS[type];
        slot.setAttribute("aria-label", `Planted ${type}`);
        updateCounter();
      });

      gridEl.appendChild(slot);
    }

    updateCounter();
  }

  renderMatrix();
}
