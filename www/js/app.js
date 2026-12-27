/* Köstebek Kim? — Arayüz Kontrolcüsü */
(function () {
  const WORDS = window.KOSTEBEK_WORDS;
  const ENGINE = window.KOSTEBEK_ENGINE;
  const AUDIO = window.KOSTEBEK_AUDIO;
  const TRANSPORT = window.KOSTEBEK_TRANSPORT;

  const DEFAULT_NAMES = [
    'Oyuncu 1', 'Oyuncu 2', 'Oyuncu 3', 'Oyuncu 4', 'Oyuncu 5',
    'Oyuncu 6', 'Oyuncu 7', 'Oyuncu 8', 'Oyuncu 9', 'Oyuncu 10'
  ];

  const PREFS_KEY = 'kostebek_kim_pro_v2';

  const state = {
    mode: 'local', // 'local' | 'online'
    playerCount: 4,
    moleCount: 1,
    names: DEFAULT_NAMES.slice(),
    category: 'karisik',
    ageGroup: 'all',
    moleKnows: false,
    soundOn: true,
    usedPairKeys: [],
    round: null,
    timerId: null,
    transport: TRANSPORT.createTransport('local')
  };

  // Load saved preferences
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p.playerCount === 'number' && p.playerCount >= 3 && p.playerCount <= 10) state.playerCount = p.playerCount;
      if (typeof p.moleCount === 'number' && p.moleCount >= 1) state.moleCount = Math.min(p.moleCount, ENGINE.maxMolesFor(state.playerCount));
      if (Array.isArray(p.names)) state.names = DEFAULT_NAMES.map((d, i) => (p.names[i] && p.names[i].trim()) ? p.names[i].trim() : d);
      if (p.category && WORDS.CATEGORIES.some((c) => c.id === p.category)) state.category = p.category;
      if (p.ageGroup && WORDS.AGE_GROUPS.some((a) => a.id === p.ageGroup)) state.ageGroup = p.ageGroup;
      if (typeof p.moleKnows === 'boolean') state.moleKnows = p.moleKnows;
      if (typeof p.soundOn === 'boolean') state.soundOn = p.soundOn;
    }
  } catch (e) {}

  AUDIO.setEnabled(state.soundOn);

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        playerCount: state.playerCount,
        moleCount: state.moleCount,
        names: state.names,
        category: state.category,
        ageGroup: state.ageGroup,
        moleKnows: state.moleKnows,
        soundOn: state.soundOn
      }));
    } catch (e) {}
  }

  // Wake Lock helper for mobile play
  let wakeLockObj = null;
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLockObj) {
        wakeLockObj = await navigator.wakeLock.request('screen');
        wakeLockObj.addEventListener('release', () => { wakeLockObj = null; });
      }
    } catch (e) {}
  }

  function releaseWakeLock() {
    try {
      if (wakeLockObj) {
        wakeLockObj.release();
        wakeLockObj = null;
      }
    } catch (e) {}
  }

  // Confetti
  function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width = window.innerWidth;
    const h = canvas.height = window.innerHeight;
    const colors = ['#F59E0B', '#0D9488', '#F43F5E', '#3B82F6', '#10B981', '#FCD34D'];
    const parts = Array.from({ length: 70 }, () => ({
      x: w * 0.5 + (Math.random() - 0.5) * w * 0.4,
      y: h * 0.25 + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 8,
      vy: -Math.random() * 7 - 3,
      size: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.25,
      life: 1
    }));

    if (launchConfetti._raf) cancelAnimationFrame(launchConfetti._raf);
    function frame() {
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      parts.forEach((p) => {
        if (p.life <= 0) return;
        alive += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.rot += p.vr;
        p.life -= 0.011;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      });
      if (alive > 0) {
        launchConfetti._raf = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    }
    frame();
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(() => t.classList.remove('show'), 2300);
  }

  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    const el = document.getElementById('screen-' + id);
    if (el) el.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    if (state.round) state.round.timerRunning = false;
    updateTimerUI();
  }

  function formatTime(sec) {
    const s = Math.max(0, sec);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  // Render Setup
  function renderSetup() {
    const soundBtn = document.getElementById('soundToggle');
    soundBtn.textContent = state.soundOn ? '🔊' : '🔇';
    soundBtn.classList.toggle('muted', !state.soundOn);

    // Total badge on hero
    const totalPairs = WORDS.WORD_DATABASE.length;
    document.getElementById('heroPairBadge').textContent = `📚 ${totalPairs} yakın kelime çifti`;

    // Mode tabs
    document.getElementById('modeLocalTab').classList.toggle('active', state.mode === 'local');
    document.getElementById('modeOnlineTab').classList.toggle('active', state.mode === 'online');
    document.getElementById('localSetupPanel').classList.toggle('hidden', state.mode !== 'local');
    document.getElementById('onlinePreviewPanel').classList.toggle('hidden', state.mode !== 'online');

    // Age groups
    const ageGrid = document.getElementById('ageGrid');
    ageGrid.innerHTML = '';
    WORDS.AGE_GROUPS.forEach((a) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'age-card' + (state.ageGroup === a.id ? ' active' : '');
      const em = document.createElement('span');
      em.className = 'age-emoji';
      em.textContent = a.emoji;
      const lb = document.createElement('span');
      lb.className = 'age-label';
      lb.textContent = a.label;
      btn.appendChild(em);
      btn.appendChild(lb);
      btn.addEventListener('click', () => {
        AUDIO.click();
        state.ageGroup = a.id;
        savePrefs();
        renderSetup();
      });
      ageGrid.appendChild(btn);
    });

    // Steppers
    const maxM = ENGINE.maxMolesFor(state.playerCount);
    if (state.moleCount > maxM) state.moleCount = maxM;
    document.getElementById('playerCountVal').textContent = state.playerCount;
    document.getElementById('moleCountVal').textContent = state.moleCount;
    document.getElementById('playerMinus').disabled = state.playerCount <= 3;
    document.getElementById('playerPlus').disabled = state.playerCount >= 10;
    document.getElementById('moleMinus').disabled = state.moleCount <= 1;
    document.getElementById('molePlus').disabled = state.moleCount >= maxM;

    // Players
    const pGrid = document.getElementById('playersGrid');
    pGrid.innerHTML = '';
    for (let i = 0; i < state.playerCount; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'player-field';
      const num = document.createElement('span');
      num.className = 'player-num';
      num.textContent = i + 1;
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 18;
      input.value = state.names[i] || DEFAULT_NAMES[i];
      input.placeholder = DEFAULT_NAMES[i];
      input.setAttribute('aria-label', `${i + 1}. oyuncu adı`);
      input.addEventListener('input', (e) => {
        state.names[i] = e.target.value;
        savePrefs();
      });
      input.addEventListener('blur', (e) => {
        const v = e.target.value.trim();
        state.names[i] = v || DEFAULT_NAMES[i];
        e.target.value = state.names[i];
        savePrefs();
      });
      wrap.appendChild(num);
      wrap.appendChild(input);
      pGrid.appendChild(wrap);
    }

    // Categories
    const chips = document.getElementById('categoryChips');
    chips.innerHTML = '';
    WORDS.CATEGORIES.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (state.category === c.id ? ' active' : '');
      btn.textContent = `${c.emoji} ${c.label}`;
      btn.addEventListener('click', () => {
        AUDIO.click();
        state.category = c.id;
        savePrefs();
        renderSetup();
      });
      chips.appendChild(btn);
    });

    const filteredCount = WORDS.getFilteredPairs(state.category, state.ageGroup).length;
    document.getElementById('filteredPairCount').textContent = `${filteredCount} çift hazır`;

    // Toggle
    const toggle = document.getElementById('moleKnowsToggle');
    const sw = document.getElementById('moleKnowsSwitch');
    const desc = document.getElementById('moleKnowsDesc');
    toggle.setAttribute('aria-checked', String(state.moleKnows));
    sw.classList.toggle('on', state.moleKnows);
    desc.textContent = state.moleKnows
      ? 'Açık: Köstebeğe "Sen köstebeksin" uyarısı gösterilir.'
      : 'Kapalı: Kimse rolünü bilmez, sadece yakın kelimeyi görür!';
  }

  // Start Game
  function startNewRound() {
    stopTimer();
    const res = ENGINE.createRound({
      names: state.names,
      playerCount: state.playerCount,
      moleCount: state.moleCount,
      categoryId: state.category,
      ageGroupId: state.ageGroup,
      usedPairKeys: state.usedPairKeys,
      moleKnows: state.moleKnows,
      wordBank: WORDS
    });
    state.round = res.round;
    state.usedPairKeys = res.usedPairKeys;
    state.transport.createRoom({ players: state.round.players });
    AUDIO.startGame();
    requestWakeLock();
    renderReveal();
    showScreen('reveal');
  }

  // Reveal
  function renderReveal() {
    const r = state.round;
    if (!r) return;
    const p = r.players[r.revealIndex];
    const total = r.players.length;
    const curr = r.revealIndex + 1;

    document.getElementById('revealProgressLabel').textContent = `Oyuncu ${curr} / ${total}`;
    document.getElementById('revealMetaBadge').textContent = `${r.ageMeta.emoji} ${r.ageMeta.label} • ${r.categoryMeta.emoji} ${r.categoryMeta.label}`;
    document.getElementById('revealProgressFill').style.width = `${(curr / total) * 100}%`;
    document.getElementById('revealPlayerName').textContent = p.name;

    const flipCard = document.getElementById('flipCard');
    const back = document.getElementById('flipBackFace');
    flipCard.classList.toggle('flipped', r.isRevealed);
    back.classList.toggle('mole-warn', r.moleKnows && p.isMole);

    if (r.moleKnows && p.isMole) {
      document.getElementById('secretLabel').textContent = '🕵️ Sen Köstebeksin!';
      document.getElementById('secretNote').textContent = 'Çaktırmadan uyum sağla ve gizle!';
    } else {
      document.getElementById('secretLabel').textContent = 'Senin Gizli Kelimen';
      document.getElementById('secretNote').textContent = 'Aklında tut ve tekrar dokunup gizle!';
    }
    document.getElementById('secretWord').textContent = p.word.toUpperCase();

    const nextBtn = document.getElementById('nextPlayerBtn');
    nextBtn.disabled = !r.viewedCurrent;
    nextBtn.textContent = r.revealIndex === total - 1
      ? 'Gizle ve Oyuna Başla →'
      : 'Gizle ve Sıradakine Geç →';
  }

  function toggleCardFlip() {
    const r = state.round;
    if (!r) return;
    r.isRevealed = !r.isRevealed;
    if (r.isRevealed) {
      r.viewedCurrent = true;
      AUDIO.flipOpen();
    } else {
      AUDIO.flipClose();
    }
    renderReveal();
  }

  function goNextPlayer() {
    const r = state.round;
    if (!r || !r.viewedCurrent) return;
    const wasFlipped = r.isRevealed;
    r.isRevealed = false;
    AUDIO.flipClose();

    const proceed = () => {
      if (r.revealIndex < r.players.length - 1) {
        r.revealIndex += 1;
        r.viewedCurrent = false;
        renderReveal();
      } else {
        renderDiscuss();
        showScreen('discuss');
      }
    };

    if (wasFlipped) {
      renderReveal();
      setTimeout(proceed, 260);
    } else {
      proceed();
    }
  }

  // Discuss
  function ensureAliveStarter() {
    const r = state.round;
    const alive = r.players.filter((p) => !p.eliminated);
    if (alive.length === 0) return r.players[0];
    if (!r.players[r.starterIndex].eliminated) return r.players[r.starterIndex];
    const next = alive[Math.floor(Math.random() * alive.length)];
    r.starterIndex = next.id;
    return next;
  }

  function renderDiscuss() {
    const r = state.round;
    if (!r) return;
    const starter = ensureAliveStarter();
    document.getElementById('starterName').textContent = starter.name;
    const remMoles = ENGINE.countAlive(r, true);
    document.getElementById('remainingMolesHint').textContent =
      remMoles === 1 ? '1 köstebek gizli' : `${remMoles} köstebek gizli`;

    const grid = document.getElementById('clueGrid');
    grid.innerHTML = '';
    const n = r.players.length;
    for (let offset = 0; offset < n; offset++) {
      const idx = (r.starterIndex + offset) % n;
      const p = r.players[idx];
      const done = r.spoken.includes(p.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'clue-item' + (done ? ' done' : '') + (p.eliminated ? ' eliminated' : '');
      const left = document.createElement('span');
      left.textContent = p.name;
      const right = document.createElement('span');
      right.textContent = p.eliminated ? 'Elendi' : (done ? '✓' : 'Sırada');
      right.style.fontSize = '0.76rem';
      btn.appendChild(left);
      btn.appendChild(right);
      if (!p.eliminated) {
        btn.addEventListener('click', () => {
          AUDIO.click();
          const pos = r.spoken.indexOf(p.id);
          if (pos === -1) r.spoken.push(p.id);
          else r.spoken.splice(pos, 1);
          renderDiscuss();
        });
      }
      grid.appendChild(btn);
    }

    updateTimerUI();
  }

  function updateTimerUI() {
    const r = state.round;
    if (!r) return;
    const disp = document.getElementById('timerDisplay');
    const btn = document.getElementById('timerToggleBtn');
    disp.textContent = formatTime(r.timerSec);
    disp.classList.toggle('urgent', r.timerSec <= 10 && r.timerSec > 0 && r.timerRunning);
    btn.textContent = r.timerRunning ? '⏸ Duraklat' : '▶ Başlat';
  }

  function toggleTimer() {
    const r = state.round;
    if (!r) return;
    if (r.timerRunning) {
      stopTimer();
      AUDIO.click();
      return;
    }
    if (r.timerSec <= 0) r.timerSec = r.timerDefault;
    r.timerRunning = true;
    AUDIO.click();
    updateTimerUI();
    state.timerId = setInterval(() => {
      r.timerSec -= 1;
      if (r.timerSec <= 10 && r.timerSec > 0) AUDIO.tick();
      if (r.timerSec <= 0) {
        r.timerSec = 0;
        stopTimer();
        AUDIO.timeUp();
        showToast('⏰ Süre doldu! Oylama zamanı.');
      } else {
        updateTimerUI();
      }
    }, 1000);
  }

  // Vote
  function renderVote() {
    const r = state.round;
    if (!r) return;
    const grid = document.getElementById('voteGrid');
    grid.innerHTML = '';
    r.players.forEach((p) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'vote-card';
      card.disabled = p.eliminated;

      const av = document.createElement('div');
      av.className = 'vote-avatar';
      av.textContent = p.name.slice(0, 1).toUpperCase();

      const nm = document.createElement('div');
      nm.className = 'vote-name';
      nm.textContent = p.name;

      const st = document.createElement('div');
      st.className = 'vote-status';
      st.textContent = p.eliminated
        ? (p.isMole ? 'Elendi (Köstebekti)' : 'Elendi (Sivildi)')
        : 'Seçmek için dokun';

      card.appendChild(av);
      card.appendChild(nm);
      card.appendChild(st);

      if (!p.eliminated) {
        card.addEventListener('click', () => {
          AUDIO.click();
          r.pendingVoteId = p.id;
          document.getElementById('confirmVoteTitle').textContent = `${p.name} seçilsin mi?`;
          document.getElementById('confirmVoteText').textContent = 'Bu oyuncunun gizli rolü açıklanacak.';
          document.getElementById('confirmVoteModal').classList.add('open');
        });
      }
      grid.appendChild(card);
    });
  }

  function runElimination(id) {
    const r = state.round;
    const outcome = ENGINE.evaluateElimination(r, id);
    if (!outcome) return;

    const { player, remainingMoles, winner } = outcome;
    const emoji = document.getElementById('elimEmoji');
    const title = document.getElementById('elimTitle');
    const desc = document.getElementById('elimDesc');
    const btn = document.getElementById('elimContinueBtn');

    if (player.isMole) {
      AUDIO.caught();
      emoji.textContent = '🎯';
      title.textContent = `${player.name} KÖSTEBEKTİ!`;
      if (winner === 'civilians') {
        desc.textContent = 'Tüm köstebekleri yakaladınız! Sonuçlara geçelim.';
        btn.textContent = 'Sonucu Gör 🎉';
      } else {
        desc.textContent = `Harika tahmin! Hâlâ ${remainingMoles} köstebek saklanıyor.`;
        btn.textContent = 'Devam Et →';
      }
    } else {
      AUDIO.wrong();
      emoji.textContent = '😅';
      title.textContent = `${player.name} masum bir sivildi!`;
      if (winner === 'moles') {
        desc.textContent = 'Köstebekler saklanmayı başardı! Sonuçlara geçelim.';
        btn.textContent = 'Sonucu Gör';
      } else {
        desc.textContent = `Yanlış tahmin! Hâlâ ${remainingMoles} köstebek aranızda.`;
        btn.textContent = 'Devam Et →';
      }
    }
    document.getElementById('elimModal').classList.add('open');
  }

  // Result
  function renderResult(winnerOverride) {
    stopTimer();
    releaseWakeLock();
    const r = state.round;
    if (!r) return;
    const winner = winnerOverride || r.winner || 'summary';
    const banner = document.getElementById('resultBanner');
    banner.className = 'result-banner ' + winner;

    if (winner === 'civilians') {
      document.getElementById('resultEmoji').textContent = '🎉';
      document.getElementById('resultTitle').textContent = 'Siviller Kazandı!';
      document.getElementById('resultSub').textContent = 'Köstebeği yakalamayı başardınız!';
      launchConfetti();
    } else if (winner === 'moles') {
      document.getElementById('resultEmoji').textContent = '🕵️';
      document.getElementById('resultTitle').textContent = 'Köstebek Kazandı!';
      document.getElementById('resultSub').textContent = 'Yakın kelimeyle herkesi şaşırttı!';
      launchConfetti();
    } else {
      document.getElementById('resultEmoji').textContent = '👀';
      document.getElementById('resultTitle').textContent = 'Tur Özeti';
      document.getElementById('resultSub').textContent = 'İşte gizli kelimeler ve roller!';
    }

    document.getElementById('resCivilWord').textContent = r.civilWord.toUpperCase();
    document.getElementById('resMoleWord').textContent = r.moleWord.toUpperCase();

    const list = document.getElementById('rolesList');
    list.innerHTML = '';
    r.players.forEach((p) => {
      const row = document.createElement('div');
      row.className = 'role-row' + (p.isMole ? ' is-mole' : '');
      const left = document.createElement('span');
      left.textContent = `${p.name} — ${p.word}`;
      const badge = document.createElement('span');
      badge.className = 'role-badge';
      badge.textContent = p.isMole ? '🕵️ Köstebek' : '😊 Sivil';
      row.appendChild(left);
      row.appendChild(badge);
      list.appendChild(row);
    });

    AUDIO.win();
    showScreen('result');
  }

  // Event Binding
  document.getElementById('brandHome').addEventListener('click', () => {
    stopTimer();
    releaseWakeLock();
    renderSetup();
    showScreen('setup');
  });

  document.getElementById('soundToggle').addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    AUDIO.setEnabled(state.soundOn);
    savePrefs();
    renderSetup();
    if (state.soundOn) AUDIO.click();
  });

  document.getElementById('rulesBtn').addEventListener('click', () => {
    AUDIO.click();
    document.getElementById('rulesModal').classList.add('open');
  });

  document.getElementById('closeRulesBtn').addEventListener('click', () => {
    AUDIO.click();
    document.getElementById('rulesModal').classList.remove('open');
  });

  document.getElementById('rulesModal').addEventListener('click', (e) => {
    if (e.target.id === 'rulesModal') e.currentTarget.classList.remove('open');
  });

  document.getElementById('modeLocalTab').addEventListener('click', () => {
    AUDIO.click();
    state.mode = 'local';
    state.transport = TRANSPORT.createTransport('local');
    renderSetup();
  });

  document.getElementById('modeOnlineTab').addEventListener('click', () => {
    AUDIO.click();
    state.mode = 'online';
    state.transport = TRANSPORT.createTransport('online');
    renderSetup();
  });

  document.getElementById('switchToLocalBtn').addEventListener('click', () => {
    AUDIO.click();
    state.mode = 'local';
    state.transport = TRANSPORT.createTransport('local');
    renderSetup();
  });

  document.getElementById('playerMinus').addEventListener('click', () => {
    if (state.playerCount > 3) {
      state.playerCount -= 1;
      state.moleCount = Math.min(state.moleCount, ENGINE.maxMolesFor(state.playerCount));
      AUDIO.click();
      savePrefs();
      renderSetup();
    }
  });

  document.getElementById('playerPlus').addEventListener('click', () => {
    if (state.playerCount < 10) {
      state.playerCount += 1;
      AUDIO.click();
      savePrefs();
      renderSetup();
    }
  });

  document.getElementById('moleMinus').addEventListener('click', () => {
    if (state.moleCount > 1) {
      state.moleCount -= 1;
      AUDIO.click();
      savePrefs();
      renderSetup();
    }
  });

  document.getElementById('molePlus').addEventListener('click', () => {
    if (state.moleCount < ENGINE.maxMolesFor(state.playerCount)) {
      state.moleCount += 1;
      AUDIO.click();
      savePrefs();
      renderSetup();
    }
  });

  document.getElementById('resetNamesBtn').addEventListener('click', () => {
    state.names = DEFAULT_NAMES.slice();
    AUDIO.click();
    savePrefs();
    renderSetup();
    showToast('İsimler sıfırlandı.');
  });

  const mToggle = document.getElementById('moleKnowsToggle');
  function toggleMoleKnows() {
    state.moleKnows = !state.moleKnows;
    AUDIO.click();
    savePrefs();
    renderSetup();
  }
  mToggle.addEventListener('click', toggleMoleKnows);
  mToggle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleMoleKnows();
    }
  });

  document.getElementById('startGameBtn').addEventListener('click', () => {
    savePrefs();
    startNewRound();
  });

  const flipCard = document.getElementById('flipCard');
  flipCard.addEventListener('click', toggleCardFlip);
  flipCard.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleCardFlip();
    }
  });

  document.getElementById('nextPlayerBtn').addEventListener('click', goNextPlayer);

  document.getElementById('cancelRoundBtn').addEventListener('click', () => {
    stopTimer();
    releaseWakeLock();
    renderSetup();
    showScreen('setup');
  });

  document.getElementById('timerToggleBtn').addEventListener('click', toggleTimer);

  document.getElementById('timerAddBtn').addEventListener('click', () => {
    if (!state.round) return;
    state.round.timerSec += 30;
    AUDIO.click();
    updateTimerUI();
  });

  document.getElementById('timerResetBtn').addEventListener('click', () => {
    if (!state.round) return;
    stopTimer();
    state.round.timerSec = state.round.timerDefault;
    AUDIO.click();
    updateTimerUI();
  });

  document.getElementById('newClueRoundBtn').addEventListener('click', () => {
    if (!state.round) return;
    state.round.spoken = [];
    state.round.timerSec = state.round.timerDefault;
    stopTimer();
    AUDIO.click();
    renderDiscuss();
    showToast('Yeni ipucu turu hazır!');
  });

  document.getElementById('goToVoteBtn').addEventListener('click', () => {
    stopTimer();
    AUDIO.click();
    renderVote();
    showScreen('vote');
  });

  document.getElementById('backToDiscussBtn').addEventListener('click', () => {
    AUDIO.click();
    renderDiscuss();
    showScreen('discuss');
  });

  document.getElementById('revealAllEarlyBtn').addEventListener('click', () => {
    AUDIO.click();
    renderResult('summary');
  });

  document.getElementById('confirmVoteCancel').addEventListener('click', () => {
    AUDIO.click();
    document.getElementById('confirmVoteModal').classList.remove('open');
  });

  document.getElementById('confirmVoteOk').addEventListener('click', () => {
    const r = state.round;
    document.getElementById('confirmVoteModal').classList.remove('open');
    if (r && r.pendingVoteId !== null) {
      const id = r.pendingVoteId;
      r.pendingVoteId = null;
      runElimination(id);
    }
  });

  document.getElementById('elimContinueBtn').addEventListener('click', () => {
    document.getElementById('elimModal').classList.remove('open');
    const r = state.round;
    if (!r) return;
    if (r.winner) {
      renderResult(r.winner);
    } else {
      r.spoken = [];
      r.timerSec = r.timerDefault;
      renderDiscuss();
      showScreen('discuss');
    }
  });

  document.getElementById('playAgainSameBtn').addEventListener('click', () => {
    startNewRound();
  });

  document.getElementById('backToSetupBtn').addEventListener('click', () => {
    stopTimer();
    releaseWakeLock();
    renderSetup();
    showScreen('setup');
  });

  // Register Service Worker when hosted over http/https (GitHub Pages / PWA)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Initial render
  renderSetup();
})();
