(() => {
  "use strict";

  /* ===================== Config ===================== */
  const MAX_LEVEL = 10;
  const MAX_BASE_HP = 5;
  const STORAGE_SETTINGS_KEY = "save_the_motherland_settings_v1";

  const LEVEL_CONFIG = [
    { drones: 12, speedMult: 1.01, spawnInterval: 1.42, maxConcurrent: 4, burstChance: 0.09 },
    { drones: 14, speedMult: 1.11, spawnInterval: 1.32, maxConcurrent: 5, burstChance: 0.11 },
    { drones: 16, speedMult: 1.22, spawnInterval: 1.23, maxConcurrent: 5, burstChance: 0.13 },
    { drones: 18, speedMult: 1.32, spawnInterval: 1.16, maxConcurrent: 5, burstChance: 0.15 },
    { drones: 20, speedMult: 1.43, spawnInterval: 1.09, maxConcurrent: 6, burstChance: 0.17 },
    { drones: 22, speedMult: 1.54, spawnInterval: 1.04, maxConcurrent: 6, burstChance: 0.18 },
    { drones: 24, speedMult: 1.65, spawnInterval: 1.00, maxConcurrent: 6, burstChance: 0.20 },
    { drones: 25, speedMult: 1.76, spawnInterval: 0.95, maxConcurrent: 7, burstChance: 0.22 },
    { drones: 27, speedMult: 1.87, spawnInterval: 0.91, maxConcurrent: 7, burstChance: 0.23 },
    { drones: 30, speedMult: 2.00, spawnInterval: 0.87, maxConcurrent: 7, burstChance: 0.25 }
  ];

  /* ===================== DOM elements ===================== */
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudEl = document.getElementById("hud");
  const hudScoreEl = document.getElementById("hud-score");
  const hudLevelEl = document.getElementById("hud-level");
  const hudSpeedEl = document.getElementById("hud-speed");
  const hudWaveBarEl = document.getElementById("hud-wave-bar");
  const hudComboBoxEl = document.getElementById("hud-combo-box");
  const hudComboEl = document.getElementById("hud-combo");
  const hudHpEl = document.getElementById("hud-hp");
  const btnHudSfx = document.getElementById("btn-hud-sfx");
  const btnHudMenu = document.getElementById("btn-hud-menu");

  const inputBoxEl = document.getElementById("input-box");
  const typedWordEl = document.getElementById("typed-word");
  const damageFlashEl = document.getElementById("damage-flash");

  const levelBannerEl = document.getElementById("level-banner");
  const bannerTitleEl = document.getElementById("banner-title");
  const bannerSubEl = document.getElementById("banner-sub");

  const menuOverlay = document.getElementById("menu-overlay");
  const btnPlay = document.getElementById("btn-play");
  const btnOptions = document.getElementById("btn-options");
  const mainMenuButtons = [btnPlay, btnOptions];

  const optionsOverlay = document.getElementById("options-overlay");
  const optLanguage = document.getElementById("opt-language");
  const optSfxToggle = document.getElementById("opt-sfx-toggle");
  const optVolume = document.getElementById("opt-volume");
  const optComboToggle = document.getElementById("opt-combo-toggle");
  const btnOptionsBack = document.getElementById("btn-options-back");

  const pauseOverlay = document.getElementById("pause-overlay");
  const btnResume = document.getElementById("btn-resume");
  const btnPauseOptions = document.getElementById("btn-pause-options");
  const btnPauseMenu = document.getElementById("btn-pause-menu");

  const gameoverOverlay = document.getElementById("gameover-overlay");
  const goScoreEl = document.getElementById("go-score");
  const goLevelEl = document.getElementById("go-level");
  const goKillsEl = document.getElementById("go-kills");
  const goComboEl = document.getElementById("go-combo");
  const goAccEl = document.getElementById("go-acc");
  const btnGoRetry = document.getElementById("btn-go-retry");
  const btnGoMenu = document.getElementById("btn-go-menu");

  const victoryOverlay = document.getElementById("victory-overlay");
  const vicScoreEl = document.getElementById("vic-score");
  const vicLevelsEl = document.getElementById("vic-levels");
  const vicKillsEl = document.getElementById("vic-kills");
  const vicComboEl = document.getElementById("vic-combo");
  const vicAccEl = document.getElementById("vic-acc");
  const btnVicRetry = document.getElementById("btn-vic-retry");
  const btnVicMenu = document.getElementById("btn-vic-menu");

  /* ===================== Sound synthesis ===================== */
  class RetroSoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.volume = 0.75;
      this.noiseBuffer = null;
    }

    ensureContext() {
      if (!this.enabled) return false;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.noiseBuffer = this.createNoiseBuffer();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    createNoiseBuffer() {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 1.5;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    masterGainValue(mult = 1) {
      return Math.max(0.0001, this.volume * mult);
    }

    playKeyTick(pitchBoost = 0) {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(520 + pitchBoost * 38, now);
      osc.frequency.exponentialRampToValueAtTime(840 + pitchBoost * 42, now + 0.035);
      gain.gain.setValueAtTime(this.masterGainValue(0.09), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    playErrorBuzz() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.linearRampToValueAtTime(98, now + 0.11);
      gain.gain.setValueAtTime(this.masterGainValue(0.14), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.125);
    }

    playRocketLaunch() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;

      // Rail whistle
      const whistle = this.ctx.createOscillator();
      const wGain = this.ctx.createGain();
      whistle.type = "sawtooth";
      whistle.frequency.setValueAtTime(580, now);
      whistle.frequency.exponentialRampToValueAtTime(1480, now + 0.14);
      whistle.frequency.exponentialRampToValueAtTime(760, now + 0.34);
      wGain.gain.setValueAtTime(this.masterGainValue(0.11), now);
      wGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      whistle.connect(wGain);
      wGain.connect(this.ctx.destination);
      whistle.start(now);
      whistle.stop(now + 0.36);

      // Exhaust noise
      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1100, now);
        filter.frequency.exponentialRampToValueAtTime(2400, now + 0.25);
        filter.Q.value = 1.8;

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(this.masterGainValue(0.24), now);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.35);
      }
    }

    playDroneExplosion() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;

      const sub = this.ctx.createOscillator();
      const sGain = this.ctx.createGain();
      sub.type = "triangle";
      sub.frequency.setValueAtTime(155, now);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.28);
      sGain.gain.setValueAtTime(this.masterGainValue(0.32), now);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      sub.connect(sGain);
      sGain.connect(this.ctx.destination);
      sub.start(now);
      sub.stop(now + 0.31);

      if (this.noiseBuffer) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1700, now);
        filter.frequency.exponentialRampToValueAtTime(220, now + 0.36);

        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(this.masterGainValue(0.3), now);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + 0.39);
      }
    }

    playBaseHit() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      this.playDroneExplosion();

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.setValueAtTime(185, now + 0.13);
      gain.gain.setValueAtTime(this.masterGainValue(0.18), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    playLevelUp() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.08;
        osc.type = "square";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(this.masterGainValue(0.12), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    }

    playVictoryFanfare() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.11, 0.22, 0.34, 0.5, 0.63];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + times[idx];
        const dur = idx === notes.length - 1 ? 0.42 : 0.15;
        osc.type = "square";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(this.masterGainValue(0.14), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      });
    }

    playMenuMove() {
      if (!this.ensureContext()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(380, now);
      gain.gain.setValueAtTime(this.masterGainValue(0.1), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  }

  const sfx = new RetroSoundEngine();

  /* ===================== Pixel sprites ===================== */
  function createPixelCanvas(w, h, drawFn) {
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    octx.imageSmoothingEnabled = false;
    drawFn(octx);
    return off;
  }

  function pxRect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  function pxBox(c, x, y, w, h, fill, hi = null, sh = null, outline = "#111518") {
    pxRect(c, x, y, w, h, outline);
    if (w > 2 && h > 2) {
      pxRect(c, x + 1, y + 1, w - 2, h - 2, fill);
      if (hi && h > 3) pxRect(c, x + 1, y + 1, w - 2, 1, hi);
      if (sh && h > 3) pxRect(c, x + 1, y + h - 2, w - 2, 1, sh);
    }
  }

  function pxWheel(c, cx, cy) {
    pxRect(c, cx - 3, cy - 4, 7, 9, "#111518");
    pxRect(c, cx - 4, cy - 3, 9, 7, "#111518");
    pxRect(c, cx - 3, cy - 3, 7, 7, "#282e34");
    pxRect(c, cx - 2, cy - 3, 5, 1, "#444d56");
    pxRect(c, cx - 2, cy - 2, 5, 5, "#4a5e38");
    pxRect(c, cx - 1, cy - 1, 3, 3, "#1a2024");
    pxRect(c, cx, cy, 1, 1, "#8ea477");
  }

  const SPRITES = {};

  function buildSprites() {
    // Launcher truck (68x32)
    SPRITES.launcherTruck = createPixelCanvas(68, 32, (c) => {
      pxBox(c, 3, 21, 5, 9, "#3d4752", "#5c6a78", "#252b31");
      pxRect(c, 1, 29, 9, 2, "#111518");
      pxRect(c, 2, 29, 7, 1, "#6c7a89");

      pxBox(c, 5, 18, 57, 6, "#2d353d", "#495562", "#1c2126");

      pxBox(c, 15, 13, 16, 6, "#3f5230", "#688250", "#29361e");
      pxBox(c, 18, 10, 10, 4, "#4b535c", "#737f8c", "#2b3036");

      pxBox(c, 33, 14, 10, 6, "#4a5e38", "#708a58", "#2d3a21");
      pxRect(c, 35, 16, 2, 2, "#111518");
      pxRect(c, 39, 16, 2, 2, "#111518");

      pxBox(c, 43, 7, 14, 13, "#4a5e38", "#728c59", "#2c3820");
      pxBox(c, 55, 12, 10, 8, "#4a5e38", "#728c59", "#2c3820");
      pxRect(c, 64, 13, 2, 6, "#111518");
      pxRect(c, 63, 14, 1, 4, "#8896a4");
      pxRect(c, 64, 14, 1, 2, "#fff3a1");
      pxBox(c, 62, 18, 5, 4, "#363e47", "#596573", "#20252b");

      pxBox(c, 46, 9, 7, 5, "#4298bd", "#9be4ff", "#255870");
      pxRect(c, 48, 10, 2, 1, "#d9f7ff");
      pxRect(c, 47, 11, 2, 1, "#d9f7ff");
      pxBox(c, 53, 9, 3, 5, "#5ab7de", "#bff0ff", "#2a637d");

      pxRect(c, 46, 14, 7, 5, "#435632");
      pxRect(c, 51, 15, 2, 1, "#111518");
      pxRect(c, 48, 15, 1, 3, "#e9f2e1");
      pxRect(c, 47, 16, 3, 1, "#e9f2e1");

      pxRect(c, 42, 4, 2, 15, "#111518");
      pxRect(c, 42, 5, 1, 13, "#5d6874");

      pxRect(c, 8, 19, 23, 3, "#111518");
      pxRect(c, 9, 19, 21, 1, "#60784a");
      pxRect(c, 50, 19, 12, 3, "#111518");
      pxRect(c, 51, 19, 10, 1, "#60784a");

      pxWheel(c, 13, 25);
      pxWheel(c, 25, 25);
      pxWheel(c, 56, 25);
    });

    // Rocket projectile (22x7)
    SPRITES.rocket = createPixelCanvas(22, 7, (c) => {
      pxRect(c, 1, 0, 5, 7, "#111518");
      pxRect(c, 2, 1, 3, 5, "#4b5663");
      pxRect(c, 2, 1, 3, 1, "#748394");
      pxBox(c, 5, 1, 11, 5, "#dce3eb", "#ffffff", "#9aa7b5");
      pxRect(c, 9, 2, 2, 3, "#d91e1e");
      pxRect(c, 15, 1, 4, 5, "#111518");
      pxRect(c, 18, 2, 3, 3, "#111518");
      pxRect(c, 20, 3, 2, 1, "#111518");
      pxRect(c, 15, 2, 4, 3, "#e01b1b");
      pxRect(c, 15, 2, 4, 1, "#ff5c5c");
      pxRect(c, 18, 3, 2, 1, "#e01b1b");
    });

    // HQ bunker (84x52)
    SPRITES.hqBase = createPixelCanvas(84, 52, (c) => {
      pxRect(c, 17, 3, 2, 20, "#111518");
      pxRect(c, 18, 4, 1, 18, "#6f7e8c");
      pxRect(c, 14, 8, 9, 1, "#111518");
      pxRect(c, 15, 13, 7, 1, "#111518");

      pxBox(c, 24, 15, 34, 9, "#485c37", "#6f8a57", "#2b3820");
      pxBox(c, 28, 18, 11, 4, "#318eb5", "#9be7ff", "#1c5169");
      pxBox(c, 43, 18, 11, 4, "#318eb5", "#9be7ff", "#1c5169");

      pxBox(c, 10, 23, 64, 24, "#59636b", "#828f99", "#394046");
      pxBox(c, 8, 22, 68, 5, "#4a5e38", "#74915a", "#2b3820");

      pxBox(c, 34, 31, 16, 16, "#2e363d", "#4b5763", "#1b2024");
      pxRect(c, 41, 32, 2, 14, "#111518");
      for (let hx = 35; hx < 49; hx += 4) {
        pxRect(c, hx, 45, 2, 1, "#ffe600");
      }

      pxBox(c, 16, 30, 12, 5, "#d98a1e", "#ffe082", "#7d4908");
      pxBox(c, 56, 30, 12, 5, "#d98a1e", "#ffe082", "#7d4908");

      pxBox(c, 69, 36, 11, 11, "#5c6e3b", "#839958", "#394523");
      pxRect(c, 71, 38, 7, 7, "#48572e");

      const drawSandbag = (sx, sy) => {
        pxBox(c, sx, sy, 9, 4, "#b89b64", "#d9be89", "#876e40");
      };
      for (let i = 0; i < 4; i++) {
        drawSandbag(4 + i * 8, 44);
        if (i < 3) drawSandbag(8 + i * 8, 41);
      }
      for (let i = 0; i < 3; i++) {
        drawSandbag(53 + i * 8, 44);
        if (i < 2) drawSandbag(57 + i * 8, 41);
      }
    });

    // Drone classes (2 rotor frames each)
    SPRITES.drones = {
      scout: [0, 1].map((frame) =>
        createPixelCanvas(30, 16, (c) => {
          pxRect(c, 5, 3, 2, 5, "#111518");
          pxRect(c, 23, 3, 2, 5, "#111518");
          if (frame === 0) {
            pxRect(c, 0, 2, 12, 2, "#111518");
            pxRect(c, 1, 2, 10, 1, "#cfd8e3");
            pxRect(c, 18, 2, 12, 2, "#111518");
            pxRect(c, 19, 2, 10, 1, "#cfd8e3");
          } else {
            pxRect(c, 3, 2, 6, 2, "#111518");
            pxRect(c, 4, 2, 4, 1, "#ffffff");
            pxRect(c, 21, 2, 6, 2, "#111518");
            pxRect(c, 22, 2, 4, 1, "#ffffff");
          }
          pxBox(c, 4, 6, 22, 3, "#3b4552", "#5d6b7d", "#232930");
          pxBox(c, 9, 5, 12, 7, "#4e5e41", "#758c62", "#2e3826");
          pxRect(c, 13, 7, 4, 3, "#111518");
          pxRect(c, 14, 8, 2, 1, "#ff2a2a");
          pxRect(c, 8, 12, 2, 3, "#111518");
          pxRect(c, 20, 12, 2, 3, "#111518");
          pxRect(c, 6, 14, 6, 1, "#111518");
          pxRect(c, 18, 14, 6, 1, "#111518");
        })
      ),

      tactical: [0, 1].map((frame) =>
        createPixelCanvas(36, 18, (c) => {
          pxBox(c, 4, 4, 5, 6, "#37404a", "#586675", "#20252b");
          pxBox(c, 27, 4, 5, 6, "#37404a", "#586675", "#20252b");
          if (frame === 0) {
            pxRect(c, 0, 2, 14, 2, "#111518");
            pxRect(c, 1, 2, 12, 1, "#dce5f0");
            pxRect(c, 22, 2, 14, 2, "#111518");
            pxRect(c, 23, 2, 12, 1, "#dce5f0");
          } else {
            pxRect(c, 3, 2, 8, 2, "#111518");
            pxRect(c, 4, 2, 6, 1, "#ffffff");
            pxRect(c, 25, 2, 8, 2, "#111518");
            pxRect(c, 26, 2, 6, 1, "#ffffff");
          }
          pxBox(c, 6, 7, 24, 4, "#46525e", "#6e8091", "#2a3138");
          pxBox(c, 10, 5, 16, 9, "#3d4f5c", "#637f94", "#242f38");
          pxRect(c, 12, 7, 12, 1, "#ffe600");
          pxRect(c, 14, 9, 8, 3, "#111518");
          pxRect(c, 15, 10, 6, 1, "#ff2626");
          pxBox(c, 15, 13, 6, 4, "#9e2424", "#db4242", "#5e1111");
        })
      ),

      heavy: [0, 1].map((frame) =>
        createPixelCanvas(42, 20, (c) => {
          pxRect(c, 5, 3, 2, 6, "#111518");
          pxRect(c, 12, 2, 2, 6, "#111518");
          pxRect(c, 28, 2, 2, 6, "#111518");
          pxRect(c, 35, 3, 2, 6, "#111518");
          if (frame === 0) {
            pxRect(c, 0, 2, 12, 2, "#111518");
            pxRect(c, 1, 2, 10, 1, "#e3ebf5");
            pxRect(c, 30, 2, 12, 2, "#111518");
            pxRect(c, 31, 2, 10, 1, "#e3ebf5");
            pxRect(c, 8, 1, 10, 1, "#b8c6d6");
            pxRect(c, 24, 1, 10, 1, "#b8c6d6");
          } else {
            pxRect(c, 2, 2, 8, 2, "#111518");
            pxRect(c, 3, 2, 6, 1, "#ffffff");
            pxRect(c, 32, 2, 8, 2, "#111518");
            pxRect(c, 33, 2, 6, 1, "#ffffff");
            pxRect(c, 10, 1, 6, 1, "#ffffff");
            pxRect(c, 26, 1, 6, 1, "#ffffff");
          }
          pxBox(c, 4, 7, 34, 4, "#313840", "#55616e", "#1c2024");
          pxBox(c, 10, 5, 22, 10, "#7a2228", "#ad3941", "#4a1216");
          pxBox(c, 13, 7, 16, 6, "#2c343d", "#4c5969", "#191e24");
          pxRect(c, 15, 9, 12, 2, "#ff2222");
          pxRect(c, 19, 9, 4, 2, "#fff08a");
          pxBox(c, 13, 14, 5, 4, "#404954", "#667485", "#23282e");
          pxBox(c, 24, 14, 5, 4, "#404954", "#667485", "#23282e");
        })
      )
    };
  }

  buildSprites();

  /* ===================== State ===================== */
  let wordsPool = window.WORDS_POOL.slice();

  const settings = {
    lang: "en",
    sfxEnabled: true,
    volume: 75,
    showCombo: true
  };

  function t() {
    return (window.I18N && window.I18N[settings.lang]) || window.I18N.en;
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function initLanguageSelector() {
    optLanguage.innerHTML = "";
    const langs = window.SUPPORTED_LANGUAGES || [{ code: "en", label: "English" }];
    for (const item of langs) {
      const opt = document.createElement("option");
      opt.value = item.code;
      opt.textContent = item.label;
      optLanguage.appendChild(opt);
    }
  }

  function applyLanguage() {
    const tr = t();
    document.documentElement.lang = settings.lang === "zh" ? "zh-CN" : settings.lang;

    setText("lbl-btn-play", tr.play);
    setText("lbl-btn-options", tr.options);

    setText("lbl-hud-score", tr.score);
    setText("lbl-hud-level", tr.level);
    setText("lbl-hud-combo", tr.combo);
    setText("lbl-hud-hp", tr.baseHp);
    btnHudMenu.textContent = tr.menuBtn;

    setText("lbl-opt-title", tr.optionsTitle);
    setText("lbl-opt-lang", tr.optLanguage);
    setText("lbl-opt-sound", tr.optSound);
    setText("lbl-opt-volume", tr.optVolume);
    setText("lbl-opt-combo", tr.optShowCombo);
    setText("lbl-opt-back", tr.back);

    setText("lbl-pause-title", tr.pausedTitle);
    setText("lbl-btn-resume", tr.resume);
    setText("lbl-btn-pause-options", tr.options);
    setText("lbl-btn-pause-menu", tr.mainMenu);

    setText("lbl-go-badge", tr.defenseBreached);
    setText("lbl-go-title", tr.gameOverTitle);
    setText("lbl-go-score", tr.statScore);
    setText("lbl-go-level", tr.statLevelReached);
    setText("lbl-go-kills", tr.statDronesDowned);
    setText("lbl-go-combo", tr.statMaxCombo);
    setText("lbl-go-acc", tr.statAccuracy);
    setText("lbl-go-retry", tr.playAgain);
    setText("lbl-go-menu", tr.mainMenu);

    setText("lbl-vic-badge", tr.allLevelsCleared);
    setText("lbl-vic-title", tr.victoryTitle);
    setText("lbl-vic-score", tr.statFinalScore);
    setText("lbl-vic-levels", tr.statLevelsCleared);
    setText("lbl-vic-kills", tr.statDronesDowned);
    setText("lbl-vic-combo", tr.statMaxCombo);
    setText("lbl-vic-acc", tr.statAccuracy);
    setText("lbl-vic-retry", tr.playAgain);
    setText("lbl-vic-menu", tr.mainMenu);
  }

  let menuSelectedIndex = 0;
  let optionsReturnState = "MENU"; // "MENU" | "PAUSED"

  const state = {
    mode: "MENU", // "MENU" | "PLAYING" | "PAUSED" | "OPTIONS" | "GAMEOVER" | "VICTORY"
    width: window.innerWidth,
    height: window.innerHeight,
    groundTopY: 0,
    defenseLineY: 0,
    hqPos: { x: 0, y: 0 },
    launcherPos: { x: 0, y: 0 },

    level: 1,
    score: 0,
    baseHp: MAX_BASE_HP,
    combo: 1,
    maxCombo: 1,
    dronesDowned: 0,
    levelSpawned: 0,
    levelResolved: 0,
    levelTargetCount: LEVEL_CONFIG[0].drones,
    spawnTimer: 0.7,
    levelTransitionTimer: 0,

    lockedDroneId: null,
    typedCount: 0,
    correctKeys: 0,
    totalKeys: 0,
    inputErrorTimer: 0,

    // Launcher state
    aimAngle: -0.68,
    targetAimAngle: -0.68,
    recoil: 0,
    railCooldowns: [0, 0, 0],
    nextRailIndex: 0,
    radarPhase: 0,
    shakeTime: 0,
    shakeMag: 0,

    nextDroneId: 1,
    drones: [],
    rockets: [],
    particles: [],
    debris: [],
    popups: [],
    clouds: [],
    trees: [],
    mountains: [],
    victoryFireworkTimer: 0
  };

  /* ===================== Persistence ===================== */
  function loadSettings() {
    try {
      const rawSettings = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (typeof parsed.lang === "string" && window.I18N && window.I18N[parsed.lang]) {
          settings.lang = parsed.lang;
        }
        if (typeof parsed.sfxEnabled === "boolean") settings.sfxEnabled = parsed.sfxEnabled;
        if (typeof parsed.volume === "number") settings.volume = Math.max(0, Math.min(100, parsed.volume));
        if (typeof parsed.showCombo === "boolean") settings.showCombo = parsed.showCombo;
      }
    } catch (_) {
    }
    applyLanguage();
    applySettings();
    updateHud();
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch (_) {}
  }

  function applySettings() {
    const tr = t();
    sfx.enabled = settings.sfxEnabled;
    sfx.volume = settings.volume / 100;
    optLanguage.value = settings.lang;
    optSfxToggle.textContent = settings.sfxEnabled ? tr.on : tr.off;
    btnHudSfx.textContent = settings.sfxEnabled ? tr.sfxOn : tr.sfxOff;
    optVolume.value = String(settings.volume);
    optComboToggle.textContent = settings.showCombo ? tr.on : tr.off;
    hudComboBoxEl.style.display = settings.showCombo ? "" : "none";
  }

  /* ===================== Scenery & layout ===================== */
  function initScenery() {
    state.clouds = [];
    for (let i = 0; i < 7; i++) {
      state.clouds.push({
        x: Math.random() * state.width,
        y: 64 + Math.random() * Math.max(120, state.height * 0.32),
        scale: 2 + Math.floor(Math.random() * 3),
        speed: 8 + Math.random() * 14,
        variant: i % 3
      });
    }

    state.mountains = [];
    const peakCount = 11;
    for (let i = 0; i <= peakCount; i++) {
      state.mountains.push({
        nx: i / peakCount,
        heightRatio: 0.09 + ((i * 37) % 11) * 0.011
      });
    }

    state.trees = [];
    const treeCount = 22;
    for (let i = 0; i < treeCount; i++) {
      const nx = (i + 0.3 + ((i * 19) % 7) * 0.08) / treeCount;
      // Keep firing lane clear around base and launcher
      if (nx > 0.14 && nx < 0.54) continue;
      state.trees.push({
        nx,
        depth: (i % 3) * 0.35,
        type: i % 2
      });
    }
  }

  function handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.floor(state.width * dpr);
    canvas.height = Math.floor(state.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    state.groundTopY = Math.floor(state.height * 0.76);
    const padY = state.groundTopY + Math.floor((state.height - state.groundTopY) * 0.44);

    state.hqPos.x = Math.max(150, Math.floor(state.width * 0.23));
    state.hqPos.y = padY;

    state.launcherPos.x = Math.max(340, Math.floor(state.width * 0.48));
    state.launcherPos.y = padY + 8;

    state.defenseLineY = state.groundTopY - 12;

    if (state.clouds.length === 0) {
      initScenery();
    }
  }

  /* ===================== HUD & UI ===================== */
  function renderHpPips() {
    hudHpEl.innerHTML = "";
    for (let i = 0; i < MAX_BASE_HP; i++) {
      const pip = document.createElement("div");
      pip.className = "hp-pip";
      if (i >= state.baseHp) {
        pip.classList.add("lost");
      } else if (state.baseHp <= 1) {
        pip.classList.add("low");
      } else if (state.baseHp <= 2) {
        pip.classList.add("warn");
      }
      hudHpEl.appendChild(pip);
    }
  }

  function computeAccuracy() {
    if (state.totalKeys === 0) return 100;
    return Math.round((state.correctKeys / state.totalKeys) * 100);
  }

  function updateHud() {
    const tr = t();
    const cfg = LEVEL_CONFIG[state.level - 1];
    hudScoreEl.textContent = state.score.toLocaleString("en-US");
    hudLevelEl.textContent = String(state.level);
    hudSpeedEl.textContent = `${cfg.speedMult.toFixed(2)}x ${tr.speedSuffix}`;

    const pct = Math.min(100, Math.round((state.levelResolved / state.levelTargetCount) * 100));
    hudWaveBarEl.style.width = `${pct}%`;

    hudComboEl.textContent = `x${state.combo}`;

    const locked = getLockedDrone();
    typedWordEl.textContent = locked ? locked.word.slice(0, state.typedCount) : "";
  }

  let bannerTimeout = null;
  function showBanner(title, subtitle, durationMs = 2300) {
    bannerTitleEl.textContent = title;
    bannerSubEl.textContent = subtitle || "";
    bannerSubEl.classList.toggle("hidden", !subtitle);
    levelBannerEl.classList.remove("hidden");
    if (bannerTimeout) clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => {
      levelBannerEl.classList.add("hidden");
    }, durationMs);
  }

  function triggerDamageFlash() {
    damageFlashEl.classList.add("active");
    setTimeout(() => damageFlashEl.classList.remove("active"), 180);
  }

  /* ===================== Game flow ===================== */
  function hideAllOverlays() {
    menuOverlay.classList.add("hidden");
    optionsOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    victoryOverlay.classList.add("hidden");
  }

  function setMenuSelection(idx) {
    menuSelectedIndex = (idx + mainMenuButtons.length) % mainMenuButtons.length;
    mainMenuButtons.forEach((btn, i) => {
      btn.classList.toggle("selected", i === menuSelectedIndex);
    });
  }

  function goToMainMenu() {
    state.mode = "MENU";
    hideAllOverlays();
    hudEl.classList.add("hidden");
    levelBannerEl.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    state.drones = [];
    state.rockets = [];
    state.lockedDroneId = null;
    state.typedCount = 0;
    setMenuSelection(0);
  }

  function startNewGame() {
    sfx.ensureContext();
    hideAllOverlays();
    hudEl.classList.remove("hidden");

    state.mode = "PLAYING";
    state.level = 1;
    state.score = 0;
    state.baseHp = MAX_BASE_HP;
    state.combo = 1;
    state.maxCombo = 1;
    state.dronesDowned = 0;
    state.correctKeys = 0;
    state.totalKeys = 0;

    state.drones = [];
    state.rockets = [];
    state.particles = [];
    state.debris = [];
    state.popups = [];
    state.railCooldowns = [0, 0, 0];

    setupLevel(1, true);
  }

  function setupLevel(lvl, isFirstLevel = false) {
    state.level = lvl;
    const cfg = LEVEL_CONFIG[lvl - 1];

    // Restore base HP at the start of each level
    state.baseHp = MAX_BASE_HP;

    state.levelSpawned = 0;
    state.levelResolved = 0;
    state.levelTargetCount = cfg.drones;
    state.spawnTimer = isFirstLevel ? 0.35 : 0.85;
    state.levelTransitionTimer = 0;
    state.lockedDroneId = null;
    state.typedCount = 0;

    renderHpPips();
    updateHud();

    const tr = t();
    if (isFirstLevel) {
      showBanner(tr.levelBannerTitle(1, MAX_LEVEL), "", 1800);
    } else {
      sfx.playLevelUp();
      state.popups.push({
        x: state.hqPos.x,
        y: state.hqPos.y - 125,
        text: tr.popupHpRestored,
        color: "#38ff38",
        life: 1.5,
        maxLife: 1.5
      });
      showBanner(
        tr.levelBannerTitle(lvl, MAX_LEVEL),
        tr.levelUpSub(cfg.speedMult.toFixed(2)),
        2400
      );
    }
  }

  function pauseGame() {
    if (state.mode !== "PLAYING") return;
    state.mode = "PAUSED";
    hideAllOverlays();
    pauseOverlay.classList.remove("hidden");
  }

  function resumeGame() {
    if (state.mode !== "PAUSED") return;
    state.mode = "PLAYING";
    hideAllOverlays();
  }

  function openOptions(fromState) {
    optionsReturnState = fromState;
    state.mode = "OPTIONS";
    hideAllOverlays();
    optionsOverlay.classList.remove("hidden");
  }

  function closeOptions() {
    hideAllOverlays();
    if (optionsReturnState === "PAUSED") {
      state.mode = "PAUSED";
      pauseOverlay.classList.remove("hidden");
    } else {
      goToMainMenu();
    }
  }

  function triggerGameOver() {
    state.mode = "GAMEOVER";
    state.lockedDroneId = null;
    state.typedCount = 0;
    levelBannerEl.classList.add("hidden");

    goScoreEl.textContent = state.score.toLocaleString("en-US");
    goLevelEl.textContent = `${state.level} / ${MAX_LEVEL}`;
    goKillsEl.textContent = String(state.dronesDowned);
    goComboEl.textContent = `x${state.maxCombo}`;
    goAccEl.textContent = `${computeAccuracy()}%`;

    hideAllOverlays();
    gameoverOverlay.classList.remove("hidden");
  }

  function triggerVictory() {
    state.mode = "VICTORY";
    state.lockedDroneId = null;
    state.typedCount = 0;
    levelBannerEl.classList.add("hidden");
    sfx.playVictoryFanfare();

    vicScoreEl.textContent = state.score.toLocaleString("en-US");
    vicLevelsEl.textContent = `${MAX_LEVEL} / ${MAX_LEVEL}`;
    vicKillsEl.textContent = String(state.dronesDowned);
    vicComboEl.textContent = `x${state.maxCombo}`;
    vicAccEl.textContent = `${computeAccuracy()}%`;

    hideAllOverlays();
    victoryOverlay.classList.remove("hidden");
  }

  /* ===================== Spawning & word selection ===================== */
  function pickWordForLevel(level) {
    const activeWords = new Set(state.drones.map((d) => d.word));
    const activeInitials = new Set(
      state.drones.filter((d) => !d.targetedByRocket).map((d) => d.word[0])
    );

    const activeHeavyCount = state.drones.filter(
      (d) => !d.dead && !d.targetedByRocket && d.word.length >= 6
    ).length;

    let candidates = wordsPool.filter((w) => !activeWords.has(w));
    // Limit concurrent 6+ letter drones to avoid sudden backlogs
    if (activeHeavyCount >= 2) {
      const lighter = candidates.filter((w) => w.length <= 5);
      if (lighter.length > 0) candidates = lighter;
    }
    if (candidates.length === 0) candidates = wordsPool.slice();

    const weighted = [];
    for (const word of candidates) {
      const len = word.length;
      let weight = 2;
      if (level <= 2) {
        weight = len <= 3 ? 5 : len <= 5 ? 5 : 2;
      } else if (level <= 5) {
        weight = len <= 3 ? 4 : len <= 5 ? 6 : len <= 7 ? 3 : 1;
      } else {
        weight = len === 2 ? 2 : len === 3 ? 4 : len <= 6 ? 6 : 3;
      }

      // Prefer unique initial letters among active drones
      if (!activeInitials.has(word[0])) {
        weight *= 5;
      }

      for (let i = 0; i < weight; i++) weighted.push(word);
    }

    return weighted[Math.floor(Math.random() * weighted.length)] || "the";
  }

  function pickClearSpawnX(marginX) {
    const span = Math.max(120, state.width - marginX * 2);
    const highDrones = state.drones.filter((d) => !d.dead && d.y < 165);
    let bestX = marginX + Math.random() * span;
    let bestClearance = -1;

    for (let attempt = 0; attempt < 7; attempt++) {
      const candidateX = marginX + Math.random() * span;
      let minDist = 99999;
      for (const d of highDrones) {
        const dist = Math.abs(candidateX - d.x);
        if (dist < minDist) minDist = dist;
      }
      if (minDist > bestClearance) {
        bestClearance = minDist;
        bestX = candidateX;
      }
      if (minDist >= 145) break;
    }
    return bestX;
  }

  function spawnDrone() {
    const cfg = LEVEL_CONFIG[state.level - 1];
    const word = pickWordForLevel(state.level);

    const marginX = Math.max(95, state.width * 0.1);
    const spawnX = pickClearSpawnX(marginX);
    const spawnY = 66;

    const defenseCenter = (state.hqPos.x + state.launcherPos.x) * 0.5;
    const targetGroundX = Math.max(
      marginX,
      Math.min(state.width - marginX, defenseCenter + (Math.random() - 0.5) * Math.min(560, state.width * 0.54))
    );

    const droneClass = word.length >= 6 ? "heavy" : word.length >= 4 ? "tactical" : "scout";
    const classSpeedMod = droneClass === "scout" ? 1.09 : droneClass === "tactical" ? 1.00 : 0.885;

    const verticalSpan = Math.max(280, state.defenseLineY - spawnY);
    const baseFallSpeed = verticalSpan / 7.85;
    const vy = baseFallSpeed * cfg.speedMult * classSpeedMod * (0.94 + Math.random() * 0.14);
    const flightTime = verticalSpan / vy;
    const vx = (targetGroundX - spawnX) / flightTime;

    state.drones.push({
      id: state.nextDroneId++,
      word,
      droneClass,
      x: spawnX,
      y: spawnY,
      vx,
      vy,
      wobblePhase: Math.random() * Math.PI * 2,
      rotorTimer: 0,
      rotorFrame: 0,
      targetedByRocket: false,
      dead: false
    });

    state.levelSpawned++;
  }

  function getLockedDrone() {
    if (state.lockedDroneId === null) return null;
    const found = state.drones.find(
      (d) => d.id === state.lockedDroneId && !d.dead && !d.targetedByRocket
    );
    if (!found) {
      state.lockedDroneId = null;
      state.typedCount = 0;
      return null;
    }
    return found;
  }

  /* ===================== Rockets & explosions ===================== */
  function getLauncherPivot() {
    return {
      x: state.launcherPos.x - 32,
      y: state.launcherPos.y - 52
    };
  }

  function fireRocketAtDrone(drone) {
    const pivot = getLauncherPivot();
    const dx = drone.x - pivot.x;
    const dy = drone.y - pivot.y;
    const angle = Math.atan2(dy, dx);
    state.targetAimAngle = angle;
    state.aimAngle = angle;
    state.recoil = 1.0;

    const slot = state.nextRailIndex;
    state.nextRailIndex = (state.nextRailIndex + 1) % state.railCooldowns.length;
    state.railCooldowns[slot] = 0.55;

    const muzzleDist = 42;
    const startX = pivot.x + Math.cos(angle) * muzzleDist;
    const startY = pivot.y + Math.sin(angle) * muzzleDist;

    // Backblast smoke
    const backX = pivot.x - Math.cos(angle) * 26;
    const backY = pivot.y - Math.sin(angle) * 26;
    for (let i = 0; i < 12; i++) {
      const spread = angle + Math.PI + (Math.random() - 0.5) * 0.85;
      const spd = 40 + Math.random() * 110;
      state.particles.push({
        x: backX + (Math.random() - 0.5) * 8,
        y: backY + (Math.random() - 0.5) * 8,
        vx: Math.cos(spread) * spd,
        vy: Math.sin(spread) * spd - 15,
        size: 5 + Math.random() * 7,
        color: i < 4 ? "#ffb72b" : "#d8dee6",
        life: 0.35 + Math.random() * 0.28,
        maxLife: 0.63,
        gravity: -18
      });
    }

    // Muzzle sparks
    for (let i = 0; i < 8; i++) {
      const spAngle = angle + (Math.random() - 0.5) * 0.55;
      const spd = 90 + Math.random() * 150;
      state.particles.push({
        x: startX,
        y: startY,
        vx: Math.cos(spAngle) * spd,
        vy: Math.sin(spAngle) * spd,
        size: 4 + Math.random() * 4,
        color: i % 2 === 0 ? "#fff799" : "#ff6f00",
        life: 0.16 + Math.random() * 0.12,
        maxLife: 0.28,
        gravity: 0
      });
    }

    const dist = Math.hypot(dx, dy);
    const speed = Math.max(920, dist * 3.1);

    state.rockets.push({
      x: startX,
      y: startY,
      angle,
      speed,
      targetDrone: drone,
      smokeTimer: 0,
      pointsAwarded: drone.word.length * 25 * state.level + (state.combo - 1) * 15
    });

    sfx.playRocketLaunch();
    state.shakeTime = 0.12;
    state.shakeMag = 3.5;
  }

  function detonateDrone(drone, points) {
    if (drone.dead) return;
    drone.dead = true;
    state.dronesDowned++;
    state.levelResolved++;

    state.score += points;

    sfx.playDroneExplosion();
    state.shakeTime = 0.18;
    state.shakeMag = 6;

    const colors = ["#ffffff", "#fff24b", "#ff8811", "#e62e1b", "#596069"];
    for (let i = 0; i < 28; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 210;
      state.particles.push({
        x: drone.x + (Math.random() - 0.5) * 14,
        y: drone.y + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: 5 + Math.random() * 9,
        color: colors[Math.min(colors.length - 1, Math.floor(Math.random() * colors.length))],
        life: 0.28 + Math.random() * 0.42,
        maxLife: 0.7,
        gravity: 95
      });
    }

    for (let i = 0; i < 5; i++) {
      state.debris.push({
        x: drone.x,
        y: drone.y,
        vx: (Math.random() - 0.5) * 180,
        vy: -60 - Math.random() * 90,
        size: 4 + (i % 3) * 2,
        color: i % 2 === 0 ? "#2f3740" : "#5d7049",
        life: 0.9 + Math.random() * 0.4
      });
    }

    state.popups.push({
      x: drone.x,
      y: drone.y - 16,
      text: `+${points}`,
      color: "#ffe600",
      life: 0.95,
      maxLife: 0.95
    });

    updateHud();
  }

  function handleDroneBreach(drone) {
    if (drone.dead) return;
    drone.dead = true;
    state.levelResolved++;

    if (state.lockedDroneId === drone.id) {
      state.lockedDroneId = null;
      state.typedCount = 0;
    }

    state.baseHp = Math.max(0, state.baseHp - 1);
    state.combo = 1;
    renderHpPips();
    updateHud();

    sfx.playBaseHit();
    triggerDamageFlash();
    state.shakeTime = 0.32;
    state.shakeMag = 11;

    const hitX = drone.x;
    const hitY = state.defenseLineY + 10;
    const colors = ["#fff275", "#ff6a00", "#d91e1e", "#43484d"];
    for (let i = 0; i < 24; i++) {
      const ang = -Math.PI * Math.random();
      const spd = 50 + Math.random() * 190;
      state.particles.push({
        x: hitX + (Math.random() - 0.5) * 20,
        y: hitY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 6 + Math.random() * 8,
        color: colors[i % colors.length],
        life: 0.35 + Math.random() * 0.4,
        maxLife: 0.75,
        gravity: 160
      });
    }

    state.popups.push({
      x: hitX,
      y: hitY - 24,
      text: t().popupBaseHit,
      color: "#ff3b3b",
      life: 1.15,
      maxLife: 1.15
    });

    if (state.baseHp <= 0) {
      triggerGameOver();
    }
  }

  /* ===================== Input ===================== */
  function handleTypingKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === "Escape") {
      e.preventDefault();
      if (state.lockedDroneId !== null) {
        state.lockedDroneId = null;
        state.typedCount = 0;
        updateHud();
      } else {
        pauseGame();
      }
      return;
    }

    if (e.key === "Backspace") {
      e.preventDefault();
      const locked = getLockedDrone();
      if (locked && state.typedCount > 0) {
        state.typedCount--;
        if (state.typedCount === 0) {
          state.lockedDroneId = null;
        }
        sfx.playMenuMove();
        updateHud();
      }
      return;
    }

    if (e.key.length !== 1) return;
    let ch = e.key.toLowerCase();
    if (ch === "ı") ch = "i";
    // Map physical key on non-Latin layouts (e.g. Cyrillic)
    if (!/^[a-z0-9._-]$/.test(ch) && e.key.charCodeAt(0) > 127 && /^Key[A-Z]$/.test(e.code || "")) {
      ch = e.code.slice(3).toLowerCase();
    }
    if (!/^[a-z0-9._-]$/.test(ch)) return;

    e.preventDefault();
    state.totalKeys++;

    let locked = getLockedDrone();

    if (!locked) {
      // Lock onto lowest matching drone
      const candidates = state.drones.filter(
        (d) => !d.dead && !d.targetedByRocket && d.word[0] === ch
      );
      if (candidates.length === 0) {
        state.combo = 1;
        state.inputErrorTimer = 0.22;
        inputBoxEl.classList.add("error");
        sfx.playErrorBuzz();
        updateHud();
        return;
      }

      candidates.sort((a, b) => b.y - a.y);
      locked = candidates[0];
      state.lockedDroneId = locked.id;
      state.typedCount = 1;
      state.correctKeys++;
      sfx.playKeyTick(1);

      if (state.typedCount >= locked.word.length) {
        completeLockedDrone(locked);
      } else {
        aimAtDrone(locked);
        updateHud();
      }
      return;
    }

    const expected = locked.word[state.typedCount];
    if (ch === expected) {
      state.typedCount++;
      state.correctKeys++;
      sfx.playKeyTick(state.typedCount);
      aimAtDrone(locked);

      if (state.typedCount >= locked.word.length) {
        completeLockedDrone(locked);
      } else {
        updateHud();
      }
    } else {
      state.combo = 1;
      state.inputErrorTimer = 0.22;
      inputBoxEl.classList.add("error");
      sfx.playErrorBuzz();
      updateHud();
    }
  }

  function aimAtDrone(drone) {
    const pivot = getLauncherPivot();
    state.targetAimAngle = Math.atan2(drone.y - pivot.y, drone.x - pivot.x);
  }

  function completeLockedDrone(drone) {
    drone.targetedByRocket = true;
    state.lockedDroneId = null;
    state.typedCount = 0;

    state.combo++;
    if (state.combo > state.maxCombo) state.maxCombo = state.combo;

    fireRocketAtDrone(drone);
    updateHud();
  }

  window.addEventListener("keydown", (e) => {
    if (state.mode === "PLAYING") {
      handleTypingKey(e);
      return;
    }

    if (state.mode === "MENU") {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMenuSelection(menuSelectedIndex + 1);
        sfx.playMenuMove();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setMenuSelection(menuSelectedIndex - 1);
        sfx.playMenuMove();
      } else if (e.key === "Enter") {
        e.preventDefault();
        mainMenuButtons[menuSelectedIndex].click();
      }
      return;
    }

    if (state.mode === "PAUSED" && e.key === "Escape") {
      e.preventDefault();
      resumeGame();
      return;
    }

    if (state.mode === "OPTIONS" && e.key === "Escape") {
      e.preventDefault();
      closeOptions();
    }
  });

  /* ===================== UI events ===================== */
  mainMenuButtons.forEach((btn, idx) => {
    btn.addEventListener("mouseenter", () => {
      if (menuSelectedIndex !== idx) {
        setMenuSelection(idx);
        sfx.playMenuMove();
      }
    });
  });

  btnPlay.addEventListener("click", () => startNewGame());
  btnOptions.addEventListener("click", () => openOptions("MENU"));

  optLanguage.addEventListener("change", () => {
    const selected = optLanguage.value;
    if (window.I18N && window.I18N[selected]) {
      settings.lang = selected;
      applyLanguage();
      applySettings();
      updateHud();
      saveSettings();
      sfx.playMenuMove();
    }
  });

  btnHudSfx.addEventListener("click", () => {
    settings.sfxEnabled = !settings.sfxEnabled;
    applySettings();
    saveSettings();
    btnHudSfx.blur();
  });

  btnHudMenu.addEventListener("click", () => {
    btnHudMenu.blur();
    pauseGame();
  });

  optSfxToggle.addEventListener("click", () => {
    settings.sfxEnabled = !settings.sfxEnabled;
    applySettings();
    saveSettings();
    if (settings.sfxEnabled) sfx.playMenuMove();
  });

  optVolume.addEventListener("input", () => {
    settings.volume = parseInt(optVolume.value, 10) || 0;
    applySettings();
    saveSettings();
  });

  optComboToggle.addEventListener("click", () => {
    settings.showCombo = !settings.showCombo;
    applySettings();
    saveSettings();
  });

  btnOptionsBack.addEventListener("click", () => closeOptions());

  btnResume.addEventListener("click", () => resumeGame());
  btnPauseOptions.addEventListener("click", () => openOptions("PAUSED"));
  btnPauseMenu.addEventListener("click", () => goToMainMenu());

  btnGoRetry.addEventListener("click", () => startNewGame());
  btnGoMenu.addEventListener("click", () => goToMainMenu());

  btnVicRetry.addEventListener("click", () => startNewGame());
  btnVicMenu.addEventListener("click", () => goToMainMenu());

  /* ===================== Update loop ===================== */
  function update(dt) {
    state.radarPhase += dt * 2.2;
    for (const cl of state.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x - 120 > state.width) {
        cl.x = -140;
        cl.y = 64 + Math.random() * Math.max(120, state.height * 0.32);
      }
    }

    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
    }

    if (state.recoil > 0) {
      state.recoil = Math.max(0, state.recoil - dt * 5.2);
    }

    for (let i = 0; i < state.railCooldowns.length; i++) {
      if (state.railCooldowns[i] > 0) {
        state.railCooldowns[i] = Math.max(0, state.railCooldowns[i] - dt);
      }
    }

    if (state.inputErrorTimer > 0) {
      state.inputErrorTimer -= dt;
      if (state.inputErrorTimer <= 0) {
        inputBoxEl.classList.remove("error");
      }
    }

    // Background fireworks on victory screen
    if (state.mode === "VICTORY") {
      state.victoryFireworkTimer -= dt;
      if (state.victoryFireworkTimer <= 0) {
        state.victoryFireworkTimer = 0.45 + Math.random() * 0.45;
        const fx = state.width * (0.18 + Math.random() * 0.64);
        const fy = state.height * (0.16 + Math.random() * 0.35);
        const palette = ["#ffe600", "#27ff27", "#00e5ff", "#ff4d4d", "#ffffff"];
        const col = palette[Math.floor(Math.random() * palette.length)];
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          const s = 60 + Math.random() * 130;
          state.particles.push({
            x: fx,
            y: fy,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            size: 5,
            color: col,
            life: 0.65 + Math.random() * 0.3,
            maxLife: 0.95,
            gravity: 70
          });
        }
      }
    }

    if (state.mode !== "PAUSED") {
      updateEffects(dt);
    }

    if (state.mode === "MENU") {
      state.targetAimAngle = -0.62 + Math.sin(state.radarPhase * 0.45) * 0.16;
      state.aimAngle += (state.targetAimAngle - state.aimAngle) * Math.min(1, dt * 6);
      return;
    }

    if (state.mode !== "PLAYING") return;

    const locked = getLockedDrone();
    if (locked) {
      aimAtDrone(locked);
    } else if (state.drones.length > 0) {
      let closest = null;
      for (const d of state.drones) {
        if (!d.dead && !d.targetedByRocket && (!closest || d.y > closest.y)) {
          closest = d;
        }
      }
      if (closest) aimAtDrone(closest);
    }
    state.aimAngle += (state.targetAimAngle - state.aimAngle) * Math.min(1, dt * 15);

    const cfg = LEVEL_CONFIG[state.level - 1];
    const untargetedCount = state.drones.filter((d) => !d.dead && !d.targetedByRocket).length;
    const activeDronesCount = state.drones.filter((d) => !d.dead).length;
    if (state.levelSpawned < state.levelTargetCount) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && activeDronesCount < cfg.maxConcurrent) {
        spawnDrone();
        if (
          state.levelSpawned < state.levelTargetCount &&
          activeDronesCount + 1 < cfg.maxConcurrent &&
          Math.random() < cfg.burstChance
        ) {
          spawnDrone();
        }
        state.spawnTimer = cfg.spawnInterval * (0.86 + Math.random() * 0.28);
      } else if (untargetedCount === 0 && state.spawnTimer > 0.2) {
        state.spawnTimer = 0.16;
      }
    }

    for (let i = state.drones.length - 1; i >= 0; i--) {
      const d = state.drones[i];
      if (d.dead) {
        state.drones.splice(i, 1);
        continue;
      }

      d.wobblePhase += dt * 3.8;
      d.rotorTimer += dt;
      if (d.rotorTimer >= 0.05) {
        d.rotorTimer = 0;
        d.rotorFrame = 1 - d.rotorFrame;
      }

      const speedFactor = d.targetedByRocket ? 0.3 : 1.0;
      d.x += (d.vx + Math.sin(d.wobblePhase) * 12) * dt * speedFactor;
      d.y += d.vy * dt * speedFactor;

      const padX = 72;
      if (d.x < padX) {
        d.x = padX;
        d.vx = Math.abs(d.vx);
      } else if (d.x > state.width - padX) {
        d.x = state.width - padX;
        d.vx = -Math.abs(d.vx);
      }

      if (!d.targetedByRocket && d.y >= state.defenseLineY) {
        handleDroneBreach(d);
        if (state.mode !== "PLAYING") return;
      }
    }

    for (let i = state.rockets.length - 1; i >= 0; i--) {
      const r = state.rockets[i];
      const target = r.targetDrone;
      if (!target || target.dead) {
        state.rockets.splice(i, 1);
        continue;
      }

      const dx = target.x - r.x;
      const dy = target.y - r.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= Math.max(24, r.speed * dt * 1.15)) {
        detonateDrone(target, r.pointsAwarded);
        state.rockets.splice(i, 1);
        continue;
      }

      const desiredAngle = Math.atan2(dy, dx);
      let diff = desiredAngle - r.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      r.angle += diff * Math.min(1, dt * 22);

      r.x += Math.cos(r.angle) * r.speed * dt;
      r.y += Math.sin(r.angle) * r.speed * dt;

      r.smokeTimer += dt;
      if (r.smokeTimer >= 0.014) {
        r.smokeTimer = 0;
        const tailX = r.x - Math.cos(r.angle) * 18;
        const tailY = r.y - Math.sin(r.angle) * 18;
        state.particles.push({
          x: tailX + (Math.random() - 0.5) * 4,
          y: tailY + (Math.random() - 0.5) * 4,
          vx: -Math.cos(r.angle) * 28 + (Math.random() - 0.5) * 20,
          vy: -Math.sin(r.angle) * 28 - 10 + (Math.random() - 0.5) * 20,
          size: 6 + Math.random() * 5,
          color: Math.random() < 0.28 ? "#ffb732" : "#e3e9f0",
          life: 0.34 + Math.random() * 0.22,
          maxLife: 0.56,
          gravity: -14
        });
      }
    }

    if (
      state.levelSpawned >= state.levelTargetCount &&
      state.levelResolved >= state.levelTargetCount &&
      state.drones.length === 0 &&
      state.rockets.length === 0
    ) {
      if (state.level >= MAX_LEVEL) {
        triggerVictory();
      } else {
        state.levelTransitionTimer += dt;
        if (state.levelTransitionTimer >= 0.65) {
          setupLevel(state.level + 1, false);
        }
      }
    }
  }

  function updateEffects(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = state.debris.length - 1; i >= 0; i--) {
      const d = state.debris[i];
      d.life -= dt;
      if (d.life <= 0 || d.y > state.groundTopY + 35) {
        state.debris.splice(i, 1);
        continue;
      }
      d.vy += 380 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        state.popups.splice(i, 1);
        continue;
      }
      pop.y -= 34 * dt;
    }
  }

  /* ===================== Renderer ===================== */
  function drawSkyAndAtmosphere() {
    const w = state.width;
    const gTop = state.groundTopY;

    const lateWarmth = (state.level - 1) / (MAX_LEVEL - 1);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, gTop);
    if (lateWarmth < 0.55) {
      skyGrad.addColorStop(0, "#3b7ec9");
      skyGrad.addColorStop(0.62, "#7ab8eb");
      skyGrad.addColorStop(1, "#c7e7f7");
    } else {
      skyGrad.addColorStop(0, "#3468b0");
      skyGrad.addColorStop(0.6, "#7aa8d9");
      skyGrad.addColorStop(1, "#ebd3a7");
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, gTop + 2);

    const sunX = Math.floor(w * 0.83);
    const sunY = Math.floor(gTop * 0.22);
    ctx.fillStyle = "rgba(255, 246, 175, 0.22)";
    ctx.fillRect(sunX - 34, sunY - 34, 68, 68);
    ctx.fillStyle = "rgba(255, 246, 175, 0.42)";
    ctx.fillRect(sunX - 24, sunY - 24, 48, 48);
    ctx.fillStyle = "#fff7b2";
    ctx.fillRect(sunX - 15, sunY - 15, 30, 30);

    for (const cl of state.clouds) {
      drawPixelCloud(Math.floor(cl.x), Math.floor(cl.y), cl.scale, cl.variant);
    }

    if (state.mountains.length > 1) {
      ctx.fillStyle = "#5a748c";
      ctx.beginPath();
      ctx.moveTo(0, gTop);
      for (const m of state.mountains) {
        ctx.lineTo(Math.floor(m.nx * w), Math.floor(gTop - m.heightRatio * state.height));
      }
      ctx.lineTo(w, gTop);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#85a3bd";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < state.mountains.length; i++) {
        const m = state.mountains[i];
        const mx = Math.floor(m.nx * w);
        const my = Math.floor(gTop - m.heightRatio * state.height);
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.stroke();
    }

    ctx.fillStyle = "#4d7843";
    ctx.fillRect(0, gTop - 22, w, 24);
    for (let x = 0; x < w; x += 48) {
      const hillH = 10 + ((x * 13) % 16);
      ctx.fillStyle = "#5c8c4f";
      ctx.fillRect(x, gTop - 18 - hillH, 52, hillH + 6);
      ctx.fillStyle = "#75ab65";
      ctx.fillRect(x + 4, gTop - 18 - hillH, 40, 4);
    }
  }

  function drawPixelCloud(x, y, s, variant) {
    const blocks =
      variant === 0
        ? [
            [-6, 0, 14, 4],
            [-3, -3, 8, 3],
            [2, -2, 5, 2]
          ]
        : variant === 1
        ? [
            [-8, 0, 17, 4],
            [-5, -3, 7, 3],
            [1, -4, 6, 4]
          ]
        : [
            [-5, 0, 11, 3],
            [-2, -2, 6, 2]
          ];

    ctx.fillStyle = "rgba(175, 202, 226, 0.88)";
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillRect(x + bx * s, y + (by + 1) * s, bw * s, bh * s);
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    for (const [bx, by, bw, bh] of blocks) {
      ctx.fillRect(x + bx * s, y + by * s, bw * s, bh * s);
    }
  }

  function draw25DGround() {
    const w = state.width;
    const gTop = state.groundTopY;
    const gH = state.height - gTop;

    ctx.fillStyle = "#263b22";
    ctx.fillRect(0, gTop - 2, w, 3);

    const strips = [
      { ratio: 0.0, h: 0.11, col: "#5b8f47" },
      { ratio: 0.11, h: 0.14, col: "#51823f" },
      { ratio: 0.25, h: 0.18, col: "#487838" },
      { ratio: 0.43, h: 0.24, col: "#3f6b30" },
      { ratio: 0.67, h: 0.34, col: "#355c28" }
    ];
    for (const st of strips) {
      ctx.fillStyle = st.col;
      ctx.fillRect(0, Math.floor(gTop + st.ratio * gH), w, Math.ceil(st.h * gH) + 2);
    }

    for (const tr of state.trees) {
      const tx = Math.floor(tr.nx * w);
      const ty = Math.floor(gTop + tr.depth * 18);
      drawPixelPine(tx, ty, tr.type);
    }

    const padLeftTop = Math.max(40, state.hqPos.x - 140);
    const padRightTop = Math.min(w - 40, state.launcherPos.x + 150);
    const padTopY = gTop + Math.floor(gH * 0.14);
    const padBotY = gTop + Math.floor(gH * 0.72);

    ctx.fillStyle = "#202622";
    ctx.beginPath();
    ctx.moveTo(padLeftTop - 4, padTopY - 3);
    ctx.lineTo(padRightTop + 4, padTopY - 3);
    ctx.lineTo(padRightTop + 46, padBotY + 4);
    ctx.lineTo(padLeftTop - 46, padBotY + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#69716d";
    ctx.beginPath();
    ctx.moveTo(padLeftTop, padTopY);
    ctx.lineTo(padRightTop, padTopY);
    ctx.lineTo(padRightTop + 40, padBotY);
    ctx.lineTo(padLeftTop - 40, padBotY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#838c87";
    ctx.fillRect(padLeftTop, padTopY, padRightTop - padLeftTop, 4);

    if (state.mode === "PLAYING") {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 230, 0, 0.22)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(0, state.defenseLineY);
      ctx.lineTo(w, state.defenseLineY);
      ctx.stroke();
      ctx.restore();
    }

    // Ground drop shadows for airborne drones
    for (const d of state.drones) {
      if (d.dead) continue;
      const altitudeFrac = Math.max(0, Math.min(1, (d.y - 60) / Math.max(1, state.defenseLineY - 60)));
      const shadowW = Math.floor(22 + altitudeFrac * 38);
      const shadowH = Math.floor(6 + altitudeFrac * 8);
      const shadowY = gTop + 14 + Math.floor(altitudeFrac * (gH * 0.35));
      ctx.fillStyle = `rgba(12, 20, 12, ${(0.12 + altitudeFrac * 0.26).toFixed(2)})`;
      ctx.fillRect(Math.floor(d.x - shadowW * 0.5), shadowY, shadowW, shadowH);
    }
  }

  function drawPixelPine(x, y, type) {
    ctx.fillStyle = "rgba(15, 28, 14, 0.35)";
    ctx.fillRect(x - 12, y - 2, 24, 5);
    ctx.fillStyle = "#111518";
    ctx.fillRect(x - 4, y - 12, 8, 12);
    ctx.fillStyle = "#5c3d24";
    ctx.fillRect(x - 3, y - 11, 6, 10);

    if (type === 0) {
      const tiers = [
        [26, 10, -18],
        [20, 10, -26],
        [12, 9, -33]
      ];
      for (const [tw, th, oy] of tiers) {
        ctx.fillStyle = "#111518";
        ctx.fillRect(x - tw / 2 - 2, y + oy - 2, tw + 4, th + 4);
        ctx.fillStyle = "#2d5927";
        ctx.fillRect(x - tw / 2, y + oy, tw, th);
        ctx.fillStyle = "#48853d";
        ctx.fillRect(x - tw / 2, y + oy, tw - 4, 4);
      }
    } else {
      ctx.fillStyle = "#111518";
      ctx.fillRect(x - 15, y - 29, 30, 19);
      ctx.fillStyle = "#396e30";
      ctx.fillRect(x - 13, y - 27, 26, 15);
      ctx.fillStyle = "#5aa14a";
      ctx.fillRect(x - 11, y - 27, 20, 5);
    }
  }

  function drawMainBaseHQ() {
    const scale = 3;
    const spr = SPRITES.hqBase;
    const drawW = spr.width * scale;
    const drawH = spr.height * scale;
    const x = Math.floor(state.hqPos.x - drawW * 0.5);
    const y = Math.floor(state.hqPos.y - drawH + 14);

    ctx.fillStyle = "rgba(10, 16, 12, 0.42)";
    ctx.fillRect(x + 8, state.hqPos.y + 4, drawW - 16, 16);

    ctx.drawImage(spr, x, y, drawW, drawH);

    const blinkOn = Math.sin(state.radarPhase * 3.2) > 0;
    const mastX = x + 18 * scale;
    const mastY = y + 2 * scale;
    ctx.fillStyle = blinkOn ? "#ff2a2a" : "#6e1111";
    ctx.fillRect(mastX - 3, mastY - 3, 6, 6);
    if (blinkOn) {
      ctx.fillStyle = "rgba(255, 50, 50, 0.35)";
      ctx.fillRect(mastX - 7, mastY - 7, 14, 14);
    }

    // Rotating radar dish
    const dishCx = x + 53 * scale;
    const dishCy = y + 11 * scale;
    ctx.fillStyle = "#111518";
    ctx.fillRect(dishCx - 5, dishCy + 4, 10, 12);
    ctx.fillStyle = "#5c6a78";
    ctx.fillRect(dishCx - 3, dishCy + 5, 6, 10);

    const sweepWidth = Math.max(6, Math.floor(Math.abs(Math.cos(state.radarPhase)) * 26));
    ctx.fillStyle = "#111518";
    ctx.fillRect(dishCx - Math.floor(sweepWidth / 2) - 2, dishCy - 10, sweepWidth + 4, 16);
    ctx.fillStyle = "#aebbc7";
    ctx.fillRect(dishCx - Math.floor(sweepWidth / 2), dishCy - 8, sweepWidth, 12);
    ctx.fillStyle = "#e3ecf5";
    ctx.fillRect(dishCx - Math.floor(sweepWidth / 2), dishCy - 8, sweepWidth, 3);

    // World-space HP bar
    const barW = 92;
    const barH = 10;
    const barX = Math.floor(state.hqPos.x - barW * 0.5);
    const barY = y + 4;
    ctx.fillStyle = "#111518";
    ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
    ctx.fillStyle = "#262e26";
    ctx.fillRect(barX, barY, barW, barH);
    const hpRatio = state.baseHp / MAX_BASE_HP;
    ctx.fillStyle = hpRatio > 0.5 ? "#1ee61e" : hpRatio > 0.25 ? "#ffb700" : "#ff2929";
    ctx.fillRect(barX, barY, Math.floor(barW * hpRatio), barH);
  }

  function drawRocketLauncher() {
    const scale = 3;
    const spr = SPRITES.launcherTruck;
    const drawW = spr.width * scale;
    const drawH = spr.height * scale;
    const recoilOffsetY = Math.round(state.recoil * 4);
    const recoilOffsetX = Math.round(-Math.cos(state.aimAngle) * state.recoil * 4);

    const x = Math.floor(state.launcherPos.x - drawW * 0.5) + recoilOffsetX;
    const y = Math.floor(state.launcherPos.y - drawH + 14) + recoilOffsetY;

    ctx.fillStyle = "rgba(10, 15, 12, 0.45)";
    ctx.fillRect(x + 10, state.launcherPos.y + 6, drawW - 14, 16);

    const pivot = getLauncherPivot();
    const px = pivot.x + recoilOffsetX;
    const py = pivot.y + recoilOffsetY;

    ctx.save();
    ctx.translate(px, py);

    // Keep sprite shading upright when aiming left
    let rot = state.aimAngle;
    const aimingLeft = Math.cos(rot) < 0;
    if (aimingLeft) {
      ctx.scale(1, -1);
      rot = -rot;
    }
    ctx.rotate(rot);

    ctx.fillStyle = "#111518";
    ctx.fillRect(-16, -8, 66, 18);
    ctx.fillStyle = "#3f5230";
    ctx.fillRect(-14, -6, 62, 14);
    ctx.fillStyle = "#698551";
    ctx.fillRect(-14, -6, 62, 3);
    ctx.fillStyle = "#111518";
    ctx.fillRect(-18, -12, 74, 5);
    ctx.fillStyle = "#8a99a8";
    ctx.fillRect(-16, -11, 70, 3);

    const rSpr = SPRITES.rocket;
    const rW = rSpr.width * 2.45;
    const rH = rSpr.height * 2.45;
    for (let slot = 0; slot < state.railCooldowns.length; slot++) {
      if (state.railCooldowns[slot] <= 0.1) {
        const offsetX = -12 + slot * 5;
        const offsetY = -27 + slot * 5;
        ctx.drawImage(rSpr, offsetX, offsetY, rW, rH);
      }
    }

    ctx.restore();

    ctx.drawImage(spr, x, y, drawW, drawH);
  }

  function drawDronesAndTargets() {
    const locked = getLockedDrone();

    if (locked) {
      const pivot = getLauncherPivot();
      ctx.save();
      ctx.strokeStyle = "rgba(255, 234, 0, 0.36)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(pivot.x, pivot.y);
      ctx.lineTo(locked.x, locked.y);
      ctx.stroke();
      ctx.restore();
    }

    const ordered = state.drones.slice().sort((a, b) => {
      const aLock = locked && a.id === locked.id ? 1 : 0;
      const bLock = locked && b.id === locked.id ? 1 : 0;
      return aLock - bLock || a.y - b.y;
    });

    for (const d of ordered) {
      if (d.dead) continue;
      const isLocked = locked && d.id === locked.id;
      const frames = SPRITES.drones[d.droneClass] || SPRITES.drones.scout;
      const spr = frames[d.rotorFrame];
      const scale = 3;
      const dw = spr.width * scale;
      const dh = spr.height * scale;

      const dx = Math.floor(d.x - dw * 0.5);
      const dy = Math.floor(d.y - dh * 0.5);

      ctx.drawImage(spr, dx, dy, dw, dh);

      if (isLocked) {
        ctx.strokeStyle = "#ffe600";
        ctx.lineWidth = 3;
        const rx = dx - 6;
        const ry = dy - 6;
        const rw = dw + 12;
        const rh = dh + 12;
        const corner = 10;

        ctx.beginPath();
        ctx.moveTo(rx, ry + corner);
        ctx.lineTo(rx, ry);
        ctx.lineTo(rx + corner, ry);

        ctx.moveTo(rx + rw - corner, ry);
        ctx.lineTo(rx + rw, ry);
        ctx.lineTo(rx + rw, ry + corner);

        ctx.moveTo(rx, ry + rh - corner);
        ctx.lineTo(rx, ry + rh);
        ctx.lineTo(rx + corner, ry + rh);

        ctx.moveTo(rx + rw - corner, ry + rh);
        ctx.lineTo(rx + rw, ry + rh);
        ctx.lineTo(rx + rw, ry + rh - corner);
        ctx.stroke();
      }

      if (!d.targetedByRocket) {
        drawDroneWordBadge(d, isLocked);
      }
    }
  }

  function drawDroneWordBadge(drone, isLocked) {
    ctx.save();
    ctx.font = "900 18px 'Courier New', Consolas, monospace";
    ctx.textBaseline = "middle";

    const word = drone.word;
    const typedLen = isLocked ? state.typedCount : 0;
    const typedPart = word.slice(0, typedLen);
    const restPart = word.slice(typedLen);

    const fullTextWidth = ctx.measureText(word).width;
    const padX = 10;
    const boxW = Math.ceil(fullTextWidth + padX * 2);
    const boxH = 26;
    const bx = Math.floor(drone.x - boxW * 0.5);
    const by = Math.floor(drone.y - 46);

    ctx.fillStyle = isLocked ? "#ffe600" : "#0b0f0c";
    ctx.fillRect(bx - 2, by - 2, boxW + 4, boxH + 4);

    ctx.fillStyle = isLocked ? "rgba(18, 28, 16, 0.96)" : "rgba(15, 20, 24, 0.9)";
    ctx.fillRect(bx, by, boxW, boxH);

    const textStartX = bx + padX;
    const textY = by + boxH * 0.5 + 1;

    if (typedPart.length > 0) {
      ctx.fillStyle = "#39ff14";
      ctx.fillText(typedPart, textStartX, textY);
    }

    const prefixWidth = typedPart.length > 0 ? ctx.measureText(typedPart).width : 0;
    ctx.fillStyle = isLocked ? "#fff7b8" : "#f2f7fa";
    ctx.fillText(restPart, textStartX + prefixWidth, textY);

    ctx.restore();
  }

  function drawRocketsAndEffects() {
    for (const p of state.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const sz = Math.ceil(p.size);
      ctx.fillRect(Math.floor(p.x - sz * 0.5), Math.floor(p.y - sz * 0.5), sz, sz);
    }
    ctx.globalAlpha = 1;

    for (const d of state.debris) {
      ctx.fillStyle = "#111518";
      ctx.fillRect(Math.floor(d.x) - 1, Math.floor(d.y) - 1, d.size + 2, d.size + 2);
      ctx.fillStyle = d.color;
      ctx.fillRect(Math.floor(d.x), Math.floor(d.y), d.size, d.size);
    }

    const rSpr = SPRITES.rocket;
    for (const r of state.rockets) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);

      ctx.fillStyle = "#ff5e00";
      ctx.fillRect(-38, -5, 16, 10);
      ctx.fillStyle = "#fff257";
      ctx.fillRect(-31, -3, 11, 6);

      const rw = rSpr.width * 2.8;
      const rh = rSpr.height * 2.8;
      ctx.drawImage(rSpr, -rw * 0.45, -rh * 0.5, rw, rh);
      ctx.restore();
    }

    ctx.save();
    ctx.font = "900 18px 'Courier New', Consolas, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.textAlign = "center";
    for (const pop of state.popups) {
      const alpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#000000";
      ctx.fillText(pop.text, Math.floor(pop.x) + 2, Math.floor(pop.y) + 2);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, Math.floor(pop.x), Math.floor(pop.y));
    }
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (state.shakeTime > 0) {
      const ox = (Math.random() - 0.5) * state.shakeMag * 2;
      const oy = (Math.random() - 0.5) * state.shakeMag * 2;
      ctx.translate(Math.round(ox), Math.round(oy));
    }

    drawSkyAndAtmosphere();
    draw25DGround();
    drawMainBaseHQ();
    drawRocketLauncher();
    drawDronesAndTargets();
    drawRocketsAndEffects();

    ctx.restore();
  }

  /* ===================== Main loop ===================== */
  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function boot() {
    window.addEventListener("resize", handleResize);
    handleResize();
    initLanguageSelector();
    loadSettings();
    renderHpPips();

    requestAnimationFrame((t) => {
      lastTime = t;
      frame(t);
    });
  }

  boot();
})();
