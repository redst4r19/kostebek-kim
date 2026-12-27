/* Köstebek Kim? — Web Audio SFX & Mobil Titreşim (Haptics) */
(function (global) {
  let audioCtx = null;
  let enabled = true;

  function setEnabled(val) {
    enabled = Boolean(val);
  }

  function isEnabled() {
    return enabled;
  }

  function getCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {}
  }

  function tone(freq, duration, type, volume, delay) {
    if (!enabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.1, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (duration || 0.12));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (duration || 0.12) + 0.03);
  }

  global.KOSTEBEK_AUDIO = {
    setEnabled,
    isEnabled,
    click() {
      tone(520, 0.055, 'triangle', 0.075, 0);
      vibrate(8);
    },
    flipOpen() {
      tone(440, 0.08, 'sine', 0.09, 0);
      tone(660, 0.13, 'sine', 0.1, 0.055);
      vibrate(14);
    },
    flipClose() {
      tone(560, 0.07, 'sine', 0.07, 0);
      tone(370, 0.1, 'sine', 0.07, 0.045);
      vibrate(8);
    },
    startGame() {
      tone(392, 0.08, 'triangle', 0.1, 0);
      tone(523.25, 0.08, 'triangle', 0.1, 0.07);
      tone(659.25, 0.14, 'triangle', 0.11, 0.14);
      vibrate([15, 30, 15]);
    },
    tick() {
      tone(880, 0.035, 'square', 0.025, 0);
    },
    timeUp() {
      tone(440, 0.16, 'triangle', 0.11, 0);
      tone(392, 0.16, 'triangle', 0.11, 0.17);
      tone(330, 0.28, 'triangle', 0.11, 0.34);
      vibrate([60, 40, 60]);
    },
    caught() {
      tone(587.33, 0.1, 'sine', 0.11, 0);
      tone(880, 0.22, 'triangle', 0.12, 0.09);
      vibrate([20, 20, 40]);
    },
    wrong() {
      tone(280, 0.15, 'sawtooth', 0.06, 0);
      tone(220, 0.24, 'sawtooth', 0.06, 0.13);
      vibrate(90);
    },
    win() {
      tone(523.25, 0.11, 'triangle', 0.11, 0);
      tone(659.25, 0.11, 'triangle', 0.11, 0.1);
      tone(783.99, 0.13, 'triangle', 0.11, 0.2);
      tone(1046.5, 0.34, 'triangle', 0.12, 0.32);
      vibrate([20, 30, 20, 30, 50]);
    }
  };
})(window);
