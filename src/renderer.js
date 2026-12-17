(() => {
  'use strict';

  const Gen = window.CipherForgeGen;

  // DOM Elements
  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas.getContext('2d');
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas.getContext('2d');

  const passwordDisplay = document.getElementById('password-display');
  const telemetryLine = document.getElementById('telemetry-line');
  const forgeBtn = document.getElementById('forge-btn');
  const copyBtn = document.getElementById('copy-btn');
  const copyText = document.getElementById('copy-text');
  const soundToggle = document.getElementById('sound-toggle');
  const soundLabel = document.getElementById('sound-label');
  const soundDot = soundToggle.querySelector('.btn-dot');
  const engineStatus = document.getElementById('engine-status');
  const appVersionEl = document.getElementById('app-version');

  const animStyleEl = document.getElementById('anim-style');
  const animSpeedEl = document.getElementById('anim-speed');

  const tabBtns = document.querySelectorAll('.tab-btn');
  const lengthControl = document.getElementById('length-control');
  const wordsControl = document.getElementById('words-control');
  const charsetToggles = document.getElementById('charset-toggles');
  const passphraseToggles = document.getElementById('passphrase-toggles');

  const lengthSlider = document.getElementById('length-slider');
  const lengthVal = document.getElementById('length-val');
  const wordsSlider = document.getElementById('words-slider');
  const wordsVal = document.getElementById('words-val');

  const optUpper = document.getElementById('opt-upper');
  const optLower = document.getElementById('opt-lower');
  const optNumbers = document.getElementById('opt-numbers');
  const optSymbols = document.getElementById('opt-symbols');
  const optAmbiguous = document.getElementById('opt-ambiguous');
  const optCap = document.getElementById('opt-cap');
  const optPpNum = document.getElementById('opt-pp-num');
  const optSep = document.getElementById('opt-sep');

  const entropyBar = document.getElementById('entropy-bar');
  const strengthRating = document.getElementById('strength-rating');
  const entropyBitsEl = document.getElementById('entropy-bits');
  const crackTimeEl = document.getElementById('crack-time');

  const clipboardBar = document.getElementById('clipboard-bar');
  const clipboardFill = document.getElementById('clipboard-fill');
  const clipboardMsg = document.getElementById('clipboard-msg');

  const historyList = document.getElementById('history-list');
  const clearHistoryBtn = document.getElementById('clear-history-btn');

  // State
  let currentMode = 'quantum';
  let currentPassword = '';
  let isForging = false;
  let soundEnabled = true;
  let energySurge = 0; // 0..1 drives background + fx canvas intensity
  let forgeProgress = 0; // 0..1
  let activeAnimId = 0;
  let clipboardTimer = null;
  let clipboardRemaining = 0;
  const sessionHistory = [];

  // Web Audio Synth (Zero external assets)
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration = 0.04, type = 'sine', gainVal = 0.035) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  }

  function playLockChime(index, total) {
    const base = 420 + (index / Math.max(1, total)) * 460;
    playTone(base, 0.06, 'triangle', 0.04);
  }

  function playForgeComplete() {
    if (!soundEnabled) return;
    setTimeout(() => playTone(523.25, 0.12, 'sine', 0.05), 0);
    setTimeout(() => playTone(659.25, 0.14, 'sine', 0.05), 60);
    setTimeout(() => playTone(783.99, 0.22, 'triangle', 0.06), 120);
  }

  // Canvas Sizing
  function resizeCanvases() {
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
    const rect = fxCanvas.parentElement.getBoundingClientRect();
    fxCanvas.width = Math.max(300, Math.floor(rect.width));
    fxCanvas.height = Math.max(120, Math.floor(rect.height));
  }
  window.addEventListener('resize', resizeCanvases);
  resizeCanvases();

  // Background Matrix / Particle Grid
  const columns = [];
  const MATRIX_CHARS = '01ABCDEF#$%@&*<>[]{}アイウエオカキクケコ';
  function initMatrix() {
    columns.length = 0;
    const count = Math.ceil(bgCanvas.width / 22);
    for (let i = 0; i < count; i++) {
      columns.push({
        x: i * 22,
        y: Math.random() * bgCanvas.height,
        speed: 0.7 + Math.random() * 1.6
      });
    }
  }
  initMatrix();
  window.addEventListener('resize', initMatrix);

  // FX Particles for Reactor / Quantum bursts
  const particles = [];
  function spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 1.5 + Math.random() * 4.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.02 + Math.random() * 0.025,
        size: 1.5 + Math.random() * 2.5,
        color
      });
    }
  }

  // Continuous Animation Loop
  let tick = 0;
  function renderLoop() {
    tick += 1;
    energySurge = Math.max(0, energySurge - 0.015);

    // 1. Background Canvas
    bgCtx.fillStyle = 'rgba(5, 8, 17, 0.24)';
    bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

    bgCtx.font = '13px monospace';
    for (let i = 0; i < columns.length; i++) {
      const col = columns[i];
      const ch = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
      const alpha = 0.08 + energySurge * 0.32;
      bgCtx.fillStyle = energySurge > 0.3
        ? `rgba(168, 85, 247, ${alpha})`
        : `rgba(34, 211, 238, ${alpha})`;
      bgCtx.fillText(ch, col.x, col.y);

      col.y += col.speed * (1 + energySurge * 4.5);
      if (col.y > bgCanvas.height + 20) {
        col.y = -10;
      }
    }

    // 2. Central FX Canvas
    const w = fxCanvas.width;
    const h = fxCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    fxCtx.clearRect(0, 0, w, h);

    // Subtle cyber grid
    fxCtx.strokeStyle = 'rgba(34, 211, 238, 0.07)';
    fxCtx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 32) {
      fxCtx.beginPath();
      fxCtx.moveTo(gx, 0);
      fxCtx.lineTo(gx, h);
      fxCtx.stroke();
    }
    for (let gy = 0; gy < h; gy += 32) {
      fxCtx.beginPath();
      fxCtx.moveTo(0, gy);
      fxCtx.lineTo(w, gy);
      fxCtx.stroke();
    }

    const style = animStyleEl.value;
    if (style === 'reactor') {
      drawReactorFX(w, h, cx, cy);
    } else if (style === 'quantum') {
      drawQuantumFX(w, h, cx, cy);
    } else if (style === 'terminal') {
      drawTerminalFX(w, h, cx, cy);
    } else {
      drawDecryptFX(w, h, cx, cy);
    }

    // Render burst particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      fxCtx.globalAlpha = p.life;
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.globalAlpha = 1;

    requestAnimationFrame(renderLoop);
  }

  function drawDecryptFX(w, h, cx, cy) {
    // Oscilloscope / Entropy waveform + scanning laser
    const amp = isForging ? 28 + energySurge * 18 : 10;
    fxCtx.beginPath();
    fxCtx.strokeStyle = isForging ? '#a855f7' : '#22d3ee';
    fxCtx.lineWidth = 2;
    for (let x = 0; x < w; x += 4) {
      const y = cy + Math.sin(x * 0.03 + tick * 0.12) * amp * Math.cos(x * 0.01 - tick * 0.05);
      if (x === 0) fxCtx.moveTo(x, y);
      else fxCtx.lineTo(x, y);
    }
    fxCtx.stroke();

    // Progress scanline
    if (isForging) {
      const scanX = forgeProgress * w;
      const grad = fxCtx.createLinearGradient(scanX - 40, 0, scanX + 4, 0);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.7)');
      fxCtx.fillStyle = grad;
      fxCtx.fillRect(scanX - 40, 0, 44, h);
    }
  }

  function drawQuantumFX(w, h, cx, cy) {
    // Orbiting qubit rings
    const rings = 3;
    for (let r = 0; r < rings; r++) {
      const radius = 26 + r * 18 + (isForging ? Math.sin(tick * 0.2 + r) * 5 : 0);
      fxCtx.save();
      fxCtx.translate(cx, cy);
      fxCtx.rotate(tick * (0.015 + r * 0.01) * (r % 2 === 0 ? 1 : -1) * (1 + energySurge * 3));
      fxCtx.strokeStyle = r === 1 ? 'rgba(168, 85, 247, 0.65)' : 'rgba(34, 211, 238, 0.55)';
      fxCtx.lineWidth = 2;
      fxCtx.setLineDash([12, 8]);
      fxCtx.beginPath();
      fxCtx.ellipse(0, 0, radius * 1.9, radius * 0.75, 0, 0, Math.PI * 2);
      fxCtx.stroke();
      fxCtx.restore();
    }

    // Core glow
    const coreGrad = fxCtx.createRadialGradient(cx, cy, 2, cx, cy, isForging ? 34 : 20);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.4, isForging ? '#a855f7' : '#22d3ee');
    coreGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    fxCtx.fillStyle = coreGrad;
    fxCtx.beginPath();
    fxCtx.arc(cx, cy, isForging ? 34 : 20, 0, Math.PI * 2);
    fxCtx.fill();
  }

  function drawReactorFX(w, h, cx, cy) {
    // Hexagonal plasma core + energy arcs
    const speed = 0.02 + energySurge * 0.14;
    const baseR = 44 + (isForging ? Math.sin(tick * 0.35) * 6 : 0);

    for (let layer = 0; layer < 2; layer++) {
      fxCtx.save();
      fxCtx.translate(cx, cy);
      fxCtx.rotate(tick * speed * (layer === 0 ? 1 : -1.5));
      fxCtx.strokeStyle = layer === 0 ? '#22d3ee' : '#10b981';
      fxCtx.lineWidth = 2.5;
      fxCtx.beginPath();
      const sides = 6;
      const r = baseR - layer * 14;
      for (let i = 0; i <= sides; i++) {
        const ang = (i * Math.PI * 2) / sides;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) fxCtx.moveTo(px, py);
        else fxCtx.lineTo(px, py);
      }
      fxCtx.stroke();
      fxCtx.restore();
    }

    if (isForging) {
      // Lightning arcs radiating left & right
      for (let side of [-1, 1]) {
        fxCtx.beginPath();
        fxCtx.strokeStyle = '#38bdf8';
        fxCtx.lineWidth = 1.8;
        fxCtx.moveTo(cx + side * 42, cy);
        for (let step = 1; step <= 6; step++) {
          const lx = cx + side * (42 + step * ((w / 2 - 50) / 6));
          const ly = cy + (Math.random() - 0.5) * 34;
          fxCtx.lineTo(lx, ly);
        }
        fxCtx.stroke();
      }
    }
  }

  function drawTerminalFX(w, h) {
    fxCtx.font = '11px monospace';
    const lines = 5;
    for (let i = 0; i < lines; i++) {
      const y = 24 + i * 22;
      const hex = Math.floor((Math.sin(tick * 0.13 + i * 7) + 1) * 0x7fffffff)
        .toString(16)
        .toUpperCase()
        .padStart(8, '0');
      const status = isForging ? 'XOR_MIXING' : 'CSPRNG_IDLE';
      fxCtx.fillStyle = isForging ? 'rgba(16, 185, 129, 0.72)' : 'rgba(34, 211, 238, 0.35)';
      fxCtx.fillText(`0x${hex}  [${status}]  ENTROPY_POOL_${i} :: ${isForging ? 'ACTIVE' : 'READY'}`, 16, y);
    }
  }

  requestAnimationFrame(renderLoop);

  // Build Generator Options from UI
  function getOptions() {
    return {
      mode: currentMode,
      length: Number(lengthSlider.value),
      wordCount: Number(wordsSlider.value),
      uppercase: optUpper.checked,
      lowercase: optLower.checked,
      numbers: optNumbers.checked,
      symbols: optSymbols.checked,
      excludeAmbiguous: optAmbiguous.checked,
      capitalize: optCap.checked,
      addNumber: optPpNum.checked,
      separator: optSep.value
    };
  }

  function getSpeedMs() {
    const val = animSpeedEl.value;
    if (val === 'turbo') return 18;
    if (val === 'dramatic') return 62;
    return 34;
  }

  // Render character cells with scramble-and-lock animation
  const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*?░▒▓◈◇⟐';
  const QUANTUM_GLYPHS = '░▒▓█◈◇⟐⧖01';

  function classifyChar(ch) {
    if (ch === ' ') return 'type-space';
    if (/[0-9]/.test(ch)) return 'type-num';
    if (/[^a-zA-Z0-9]/.test(ch)) return 'type-sym';
    return 'type-alpha';
  }

  function forgePassword() {
    let result;
    try {
      result = Gen.generate(getOptions());
    } catch (err) {
      telemetryLine.textContent = `ERR // ${err.message}`;
      return;
    }

    const animId = ++activeAnimId;
    const target = result.password;
    currentPassword = target;
    isForging = true;
    energySurge = 1.0;
    forgeProgress = 0;

    passwordDisplay.classList.remove('forged-flash');
    passwordDisplay.classList.add('forging');
    engineStatus.innerHTML = '<span class="pulse-dot"></span><span>FORGING...</span>';

    // Prepare cells
    passwordDisplay.innerHTML = '';
    const cells = [];
    for (let i = 0; i < target.length; i++) {
      const span = document.createElement('span');
      span.className = 'char-cell scrambling';
      span.textContent = SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
      passwordDisplay.appendChild(span);
      cells.push(span);
    }

    // Update entropy immediately
    entropyBitsEl.textContent = `${result.entropyBits} bits`;
    crackTimeEl.textContent = result.crackTime;
    strengthRating.textContent = result.rating;
    entropyBar.style.width = `${result.score}%`;

    const style = animStyleEl.value;
    const glyphSet = style === 'quantum' ? QUANTUM_GLYPHS : SCRAMBLE_GLYPHS;
    const stepMs = getSpeedMs();

    let lockedCount = 0;
    let frame = 0;
    const framesPerLock = style === 'quantum' ? 3 : 2;

    telemetryLine.textContent = `SYS.CSPRNG // SEEDING ${result.entropyBits} BITS [${style.toUpperCase()}]...`;

    const interval = setInterval(() => {
      if (animId !== activeAnimId) {
        clearInterval(interval);
        return;
      }

      frame++;
      if (frame % framesPerLock === 0 && lockedCount < target.length) {
        const idx = lockedCount;
        const ch = target[idx];
        cells[idx].textContent = ch;
        cells[idx].className = `char-cell locked ${classifyChar(ch)}`;
        lockedCount++;
        forgeProgress = lockedCount / target.length;
        energySurge = Math.max(energySurge, 0.55);

        playLockChime(idx, target.length);
        if (idx % 3 === 0) {
          spawnBurst(
            (idx / Math.max(1, target.length)) * fxCanvas.width,
            fxCanvas.height / 2,
            style === 'quantum' ? '#a855f7' : '#22d3ee',
            8
          );
        }
      }

      // Scramble remaining unlocked cells
      for (let i = lockedCount; i < target.length; i++) {
        cells[i].textContent = glyphSet[Math.floor(Math.random() * glyphSet.length)];
      }

      if (frame % 4 === 0) {
        playTone(180 + Math.random() * 240, 0.025, 'square', 0.012);
      }

      if (lockedCount >= target.length) {
        clearInterval(interval);
        isForging = false;
        forgeProgress = 1;
        passwordDisplay.classList.remove('forging');
        passwordDisplay.classList.add('forged-flash');
        engineStatus.innerHTML = '<span class="pulse-dot"></span><span>ENTROPY READY</span>';
        telemetryLine.textContent = `FORGE COMPLETE // ${target.length} CHARS LOCKED (${result.entropyBits} BITS)`;

        spawnBurst(fxCanvas.width / 2, fxCanvas.height / 2, '#10b981', 26);
        playForgeComplete();
        addToHistory(target, result.entropyBits);
      }
    }, stepMs);
  }

  // Session History (RAM only)
  function addToHistory(pw, bits) {
    if (sessionHistory.length > 0 && sessionHistory[0].pw === pw) return;
    sessionHistory.unshift({ pw, bits, revealed: false });
    if (sessionHistory.length > 12) sessionHistory.pop();
    renderHistory();
  }

  function renderHistory() {
    if (sessionHistory.length === 0) {
      historyList.innerHTML = '<li class="history-empty">No passwords forged yet in this session.</li>';
      return;
    }

    historyList.innerHTML = '';
    sessionHistory.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const meta = document.createElement('span');
      meta.className = 'history-meta';
      meta.textContent = `${item.bits}b`;

      const pwSpan = document.createElement('span');
      pwSpan.className = 'history-pw';
      pwSpan.textContent = item.revealed ? item.pw : '•'.repeat(Math.min(20, item.pw.length));

      const actions = document.createElement('div');
      actions.className = 'history-actions';

      const eyeBtn = document.createElement('button');
      eyeBtn.textContent = item.revealed ? 'HIDE' : 'SHOW';
      eyeBtn.addEventListener('click', () => {
        sessionHistory[idx].revealed = !sessionHistory[idx].revealed;
        renderHistory();
      });

      const cpBtn = document.createElement('button');
      cpBtn.textContent = 'COPY';
      cpBtn.addEventListener('click', () => copyPassword(item.pw));

      actions.appendChild(eyeBtn);
      actions.appendChild(cpBtn);
      li.appendChild(meta);
      li.appendChild(pwSpan);
      li.appendChild(actions);
      historyList.appendChild(li);
    });
  }

  // Clipboard Copy + 30s Auto-Clear
  async function copyPassword(textToCopy = currentPassword) {
    if (!textToCopy) return;
    try {
      if (window.cipherForgeAPI && typeof window.cipherForgeAPI.copyToClipboard === 'function') {
        await window.cipherForgeAPI.copyToClipboard(textToCopy);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(textToCopy);
      }
      copyText.textContent = 'COPIED!';
      setTimeout(() => { copyText.textContent = 'COPY'; }, 1500);
      startClipboardCountdown(textToCopy);
    } catch {
      telemetryLine.textContent = 'WARN // Clipboard access failed.';
    }
  }

  function startClipboardCountdown(copiedText) {
    if (clipboardTimer) clearInterval(clipboardTimer);
    clipboardRemaining = 30;
    clipboardBar.classList.remove('hidden');
    clipboardFill.style.width = '100%';
    clipboardMsg.textContent = `Copied! Clipboard auto-clears in ${clipboardRemaining}s`;

    clipboardTimer = setInterval(async () => {
      clipboardRemaining -= 1;
      if (clipboardRemaining <= 0) {
        clearInterval(clipboardTimer);
        clipboardTimer = null;
        clipboardBar.classList.add('hidden');
        if (window.cipherForgeAPI && typeof window.cipherForgeAPI.clearClipboard === 'function') {
          await window.cipherForgeAPI.clearClipboard(copiedText);
        }
        telemetryLine.textContent = 'SEC // Clipboard cleared after 30s timeout.';
      } else {
        clipboardFill.style.width = `${(clipboardRemaining / 30) * 100}%`;
        clipboardMsg.textContent = `Copied! Clipboard auto-clears in ${clipboardRemaining}s`;
      }
    }, 1000);
  }

  // Mode Switching
  function setMode(mode) {
    currentMode = mode;
    tabBtns.forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });

    const isPassphrase = mode === 'passphrase';
    lengthControl.classList.toggle('hidden', isPassphrase);
    charsetToggles.classList.toggle('hidden', isPassphrase);
    wordsControl.classList.toggle('hidden', !isPassphrase);
    passphraseToggles.classList.toggle('hidden', !isPassphrase);

    // Disable ambiguous/upper/lower toggles in pronounceable mode? Keep numbers/symbols active
    const isPronounceable = mode === 'pronounceable';
    optUpper.disabled = isPronounceable;
    optLower.disabled = isPronounceable;
    optAmbiguous.disabled = isPronounceable;

    forgePassword();
  }

  // Event Listeners
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  lengthSlider.addEventListener('input', () => {
    lengthVal.textContent = lengthSlider.value;
  });
  lengthSlider.addEventListener('change', forgePassword);

  wordsSlider.addEventListener('input', () => {
    wordsVal.textContent = wordsSlider.value;
  });
  wordsSlider.addEventListener('change', forgePassword);

  [optUpper, optLower, optNumbers, optSymbols, optAmbiguous, optCap, optPpNum, optSep].forEach((el) => {
    el.addEventListener('change', () => {
      // Ensure at least one charset stays checked in quantum mode
      if (currentMode === 'quantum' && !optUpper.checked && !optLower.checked && !optNumbers.checked && !optSymbols.checked) {
        el.checked = true;
        return;
      }
      forgePassword();
    });
  });

  forgeBtn.addEventListener('click', forgePassword);
  copyBtn.addEventListener('click', () => copyPassword(currentPassword));

  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    soundLabel.textContent = soundEnabled ? 'AUDIO: ON' : 'AUDIO: OFF';
    soundDot.classList.toggle('active', soundEnabled);
  });

  clearHistoryBtn.addEventListener('click', () => {
    sessionHistory.length = 0;
    renderHistory();
    telemetryLine.textContent = 'MEM // Session buffer purged.';
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g') {
      e.preventDefault();
      forgePassword();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !window.getSelection().toString()) {
      e.preventDefault();
      copyPassword(currentPassword);
    }
  });

  // Load app version from Electron main process
  if (window.cipherForgeAPI && typeof window.cipherForgeAPI.getAppVersion === 'function') {
    window.cipherForgeAPI.getAppVersion().then((v) => {
      if (v) appVersionEl.textContent = `v${v}`;
    }).catch(() => {});
  }

  // Initial Forge on boot
  forgePassword();
})();
