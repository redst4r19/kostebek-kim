/* Köstebek Kim? — Saf Oyun Motoru (UI'dan bağımsız, online sunucuya taşınabilir mantık) */
(function (global) {
  function maxMolesFor(playerCount) {
    if (playerCount >= 8) return 3;
    if (playerCount >= 5) return 2;
    return 1;
  }

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function createRound(opts) {
    const {
      names,
      playerCount,
      moleCount,
      categoryId,
      ageGroupId,
      usedPairKeys,
      moleKnows,
      wordBank
    } = opts;

    const allFiltered = wordBank.getFilteredPairs(categoryId, ageGroupId);
    const basePool = allFiltered.length > 0 ? allFiltered : wordBank.WORD_DATABASE;

    let unused = basePool.filter((entry) => !usedPairKeys.includes(`${entry[0]}|${entry[1]}`));
    let nextUsed = usedPairKeys.slice();
    if (unused.length === 0) {
      nextUsed = [];
      unused = basePool.slice();
    }

    const chosen = unused[Math.floor(Math.random() * unused.length)];
    const pairKey = `${chosen[0]}|${chosen[1]}`;
    nextUsed.push(pairKey);
    if (nextUsed.length > 180) nextUsed.shift();

    const flip = Math.random() < 0.5;
    const civilWord = flip ? chosen[1] : chosen[0];
    const moleWord = flip ? chosen[0] : chosen[1];
    const pairCategory = chosen[2];
    const pairAge = chosen[3];

    const indices = shuffle(Array.from({ length: playerCount }, (_, i) => i));
    const safeMoleCount = Math.min(Math.max(1, moleCount), maxMolesFor(playerCount));
    const moleSet = new Set(indices.slice(0, safeMoleCount));

    const players = Array.from({ length: playerCount }, (_, i) => {
      const cleanName = (names[i] && names[i].trim()) ? names[i].trim() : `Oyuncu ${i + 1}`;
      const isMole = moleSet.has(i);
      return {
        id: i,
        name: cleanName,
        isMole,
        word: isMole ? moleWord : civilWord,
        eliminated: false
      };
    });

    const catMeta = wordBank.CATEGORIES.find((c) => c.id === pairCategory) || { label: 'Karışık', emoji: '🎲' };
    const ageMeta = wordBank.AGE_GROUPS.find((a) => a.id === pairAge) || { label: 'Tüm Yaşlar', emoji: '🌈' };

    return {
      round: {
        players,
        civilWord,
        moleWord,
        categoryMeta: catMeta,
        ageMeta,
        moleKnows: Boolean(moleKnows),
        revealIndex: 0,
        isRevealed: false,
        viewedCurrent: false,
        starterIndex: Math.floor(Math.random() * players.length),
        spoken: [],
        timerDefault: playerCount >= 7 ? 180 : (playerCount >= 5 ? 150 : 120),
        timerSec: playerCount >= 7 ? 180 : (playerCount >= 5 ? 150 : 120),
        timerRunning: false,
        pendingVoteId: null,
        winner: null
      },
      usedPairKeys: nextUsed
    };
  }

  function countAlive(round, isMoleFlag) {
    return round.players.filter((p) => !p.eliminated && p.isMole === isMoleFlag).length;
  }

  function evaluateElimination(round, playerId) {
    const player = round.players[playerId];
    if (!player || player.eliminated) return null;
    player.eliminated = true;

    const remainingMoles = countAlive(round, true);
    const remainingCivs = countAlive(round, false);

    if (player.isMole && remainingMoles === 0) {
      round.winner = 'civilians';
    } else if (!player.isMole && remainingMoles >= remainingCivs) {
      round.winner = 'moles';
    }

    return {
      player,
      remainingMoles,
      remainingCivs,
      winner: round.winner
    };
  }

  global.KOSTEBEK_ENGINE = {
    maxMolesFor,
    createRound,
    countAlive,
    evaluateElimination
  };
})(window);
