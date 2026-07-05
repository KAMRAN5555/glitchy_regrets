(function () {
  const MAX_CLICKS = 5; // Maximum number of clicks before auto-reset
  const GLITCH_DURATION_SECONDS = 1; // How long each glitch effect lasts (in seconds)

  const glitchButton = document.getElementById("glitchButton");
  const mainWindow = document.getElementById("mainWindow");
  const glitchCanvas = document.getElementById("glitchCanvas");
  const closeBtn = document.getElementById("closeBtn");

  let glitchActive = false;
  let clickCount = 0;
  let glitchTimer = null;
  let canvasAnimationId = null;
  let audioCtx = null;

  function initAudio() {
    if (audioCtx) return;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn("Audio context not supported");
    }
  }

  function playGlitchSound(intensity) {
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    try {
      const now = audioCtx.currentTime;
      const duration = 0.2 + intensity * 0.5;
      const oscCount = 1 + Math.floor(intensity * 5);

      for (let i = 0; i < oscCount; i++) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = ["square", "sawtooth", "triangle"][i % 3];

        const baseFreq = 300 + Math.random() * 800;
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.linearRampToValueAtTime(
          80 + Math.random() * 200,
          now + duration,
        );

        gain.gain.setValueAtTime(0.12 / oscCount, now);
        gain.gain.linearRampToValueAtTime(0.01, now + duration);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + duration);
      }

      if (intensity > 0.6) {
        const bufferSize = audioCtx.sampleRate * 0.15;
        const buffer = audioCtx.createBuffer(
          1,
          bufferSize,
          audioCtx.sampleRate,
        );
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * intensity * 0.8;
        }
        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;
        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.08 * intensity, now);
        noiseGain.gain.linearRampToValueAtTime(0, now + 0.15);
        noise.connect(noiseGain);
        noiseGain.connect(audioCtx.destination);
        noise.start(now);
      }
    } catch (e) {
      console.warn("audio error", e);
    }
  }

  function updateGlitchVisuals() {
    const intensity = clickCount / MAX_CLICKS;

    if (glitchActive) {
      mainWindow.classList.remove(
        "light-shake",
        "medium-shake",
        "intense-shake",
        "corrupted",
        "heavily-corrupted",
      );

      if (intensity >= 1) {
        mainWindow.classList.add("heavily-corrupted");
        mainWindow.classList.add("intense-shake");
      } else if (intensity >= 0.6) {
        mainWindow.classList.add("corrupted");
        mainWindow.classList.add("medium-shake");
      } else if (intensity >= 0.3) {
        mainWindow.classList.add("light-shake");
      }
    }
  }

  function startGlitchEffect() {
    initAudio();

    if (clickCount >= MAX_CLICKS) {
      clickCount = 0;
    }

    clickCount++;
    const intensity = clickCount / MAX_CLICKS;

    playGlitchSound(intensity);

    if (glitchActive) {
      if (glitchTimer) clearTimeout(glitchTimer);
      glitchTimer = setTimeout(
        stopGlitchEffect,
        GLITCH_DURATION_SECONDS * 1000,
      );
      updateGlitchVisuals();
      return;
    }

    glitchActive = true;
    glitchCanvas.style.display = "block";

    updateGlitchVisuals();
    drawGlitchFrames();

    if (glitchTimer) clearTimeout(glitchTimer);
    glitchTimer = setTimeout(stopGlitchEffect, GLITCH_DURATION_SECONDS * 1000);
  }

  function stopGlitchEffect() {
    if (!glitchActive) return;
    glitchActive = false;

    mainWindow.classList.remove(
      "light-shake",
      "medium-shake",
      "intense-shake",
      "corrupted",
      "heavily-corrupted",
    );

    glitchCanvas.style.display = "none";
    if (canvasAnimationId) {
      cancelAnimationFrame(canvasAnimationId);
      canvasAnimationId = null;
    }

    const ctx = glitchCanvas.getContext("2d");
    ctx.clearRect(0, 0, glitchCanvas.width, glitchCanvas.height);

    // Clear timer
    if (glitchTimer) {
      clearTimeout(glitchTimer);
      glitchTimer = null;
    }
  }

  function drawGlitchFrames() {
    if (!glitchActive) return;

    const canvas = glitchCanvas;
    const ctx = canvas.getContext("2d");
    const intensity = clickCount / MAX_CLICKS;

    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.clearRect(0, 0, w, h);

    const slices = Math.floor(3 + intensity * 25);
    for (let i = 0; i < slices; i++) {
      const y = Math.random() * h;
      const sliceHeight = Math.random() * (8 + intensity * 35) + 3;
      const offsetX = (Math.random() - 0.5) * (15 + intensity * 80);

      ctx.save();
      ctx.globalAlpha = 0.1 + intensity * 0.5;

      if (intensity > 0.8) {
        ctx.fillStyle = ["#ff0000", "#000000", "#ff00ff"][
          Math.floor(Math.random() * 3)
        ];
      } else if (intensity > 0.5) {
        ctx.fillStyle = Math.random() > 0.5 ? "#ff00ff" : "#00ffff";
      } else {
        ctx.fillStyle = Math.random() > 0.5 ? "#8888ff" : "#ff8888";
      }

      ctx.fillRect(
        offsetX,
        y,
        60 + Math.random() * (80 + intensity * 200),
        sliceHeight,
      );

      if (Math.random() < intensity) {
        ctx.fillStyle = "#000000";
        ctx.globalAlpha = 0.4 + intensity * 0.6;
        ctx.fillRect(offsetX + 5, y, 15 + Math.random() * 50, sliceHeight);
      }
      ctx.restore();
    }

    const blocks = Math.floor(8 + intensity * 35);
    for (let j = 0; j < blocks; j++) {
      const rx = Math.random() * w;
      const ry = Math.random() * h;
      const rw = Math.random() * (12 + intensity * 45) + 6;
      const rh = Math.random() * (8 + intensity * 35) + 3;

      ctx.globalAlpha = 0.15 + intensity * 0.65;

      if (intensity > 0.7) {
        ctx.fillStyle = `rgb(${Math.floor(Math.random() * 255)}, 0, 0)`;
      } else {
        ctx.fillStyle = `rgb(${Math.floor(Math.random() * 255)}, ${Math.floor(Math.random() * 255)}, ${Math.floor(Math.random() * 255)})`;
      }

      ctx.fillRect(rx, ry, rw, rh);
    }

    ctx.fillStyle = `rgba(0,0,0,${0.08 + intensity * 0.35})`;
    const scanGap = Math.max(2, 10 - Math.floor(intensity * 8));
    for (let sy = 0; sy < h; sy += scanGap) {
      ctx.fillRect(0, sy, w, 1 + Math.floor(intensity * 3));
    }

    if (intensity > 0.15) {
      const textCount = Math.floor(intensity * 10);
      ctx.font = `bold ${12 + Math.floor(intensity * 22)}px "Courier New", monospace`;

      const glitchTexts = [
        "REGRET",
        "MEMORY",
        "0xDEAD",
        "FORGET",
        "ERASE",
        "LOST",
        "VOID",
        "EMPTY",
        "NULL",
        "0xBEEF",
        "WHO AM I?",
        "GONE",
        "CORRUPT",
        "MISSING",
      ];

      for (let t = 0; t < textCount; t++) {
        ctx.fillStyle = ["#0f0", "#f0f", "#f00", "#0ff", "#ff0", "#fff"][
          Math.floor(Math.random() * 6)
        ];
        ctx.globalAlpha = 0.3 + intensity * 0.7;
        const text =
          glitchTexts[Math.floor(Math.random() * glitchTexts.length)];
        ctx.fillText(text, Math.random() * w * 0.85, Math.random() * h);
      }
    }

    if (intensity > 0.4) {
      ctx.fillStyle = `rgba(255, 255, 255, ${intensity * 0.25})`;
      for (let i = 0; i < 4; i++) {
        const ty = Math.random() * h;
        ctx.fillRect(0, ty, w, 1 + Math.floor(intensity * 5));
      }
    }

    if (intensity > 0.6) {
      const gradient = ctx.createRadialGradient(
        w / 2,
        h / 2,
        w * 0.3,
        w / 2,
        h / 2,
        w * 0.8,
      );
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(1, `rgba(0,0,0,${intensity * 0.6})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }

    canvasAnimationId = requestAnimationFrame(drawGlitchFrames);
  }

  function onGlitchClick(e) {
    startGlitchEffect();
  }

  function onCloseClick() {
    if (glitchActive) stopGlitchEffect();
  }

  glitchButton.addEventListener("click", onGlitchClick);

  closeBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    onCloseClick();
  });

  const minBtn = document.querySelector('.win-btn[aria-label="Minimize"]');
  const maxBtn = document.querySelector('.win-btn[aria-label="Maximize"]');
  if (minBtn) {
    minBtn.addEventListener("click", (e) => {
      e.stopPropagation();
    });
  }
  if (maxBtn) {
    maxBtn.addEventListener("click", (e) => {
      e.stopPropagation();
    });
  }

  document.body.addEventListener(
    "click",
    function initialAudioUnlock() {
      initAudio();
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume();
      }
    },
    { once: true },
  );

  window.addEventListener("beforeunload", () => {
    stopGlitchEffect();
  });
})();
