// Browser Save Helper (localStorage + Cookie dual persistence for 365 days)
window.SheepSave = (() => {
  const MAX_AGE = 60 * 60 * 24 * 365; // 1 year

  function readCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    } catch {
      return null;
    }
  }

  function writeCookie(name, value) {
    try {
      document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax`;
    } catch {}
  }

  function deleteCookie(name) {
    try {
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
    } catch {}
  }

  function get(key, fallback = null) {
    try {
      const ls = localStorage.getItem(key);
      if (ls !== null) return JSON.parse(ls);
    } catch {}
    try {
      const ck = readCookie(key);
      if (ck !== null) return JSON.parse(ck);
    } catch {}
    return fallback;
  }

  function set(key, value) {
    const raw = JSON.stringify(value);
    try {
      localStorage.setItem(key, raw);
    } catch {}
    writeCookie(key, raw);
  }

  function clearAll() {
    const keys = ['sheep_drop_save_v1', 'sheep_rock_save_v1', 'sheep_rock_best', 'sheep_mochi_save_v1'];
    for (const k of keys) {
      try { localStorage.removeItem(k); } catch {}
      deleteCookie(k);
    }
  }

  const FORTUNE_RANK = { '超大吉': 6, '大吉': 5, '中吉': 4, '小吉': 3, '吉': 2, '末吉': 1 };
  const ACTION_RANK = { 'S': 4, 'A': 3, 'B': 2, 'C': 1 };

  function loadPuzzle() {
    return get('sheep_drop_save_v1', {
      highScore: 0,
      maxChain: 0,
      bestFortune: '-',
      playCount: 0,
    });
  }

  function recordPuzzle({ score = 0, maxChain = 0, fortune = '-' }) {
    const cur = loadPuzzle();
    cur.playCount = (cur.playCount || 0) + 1;
    if (score > (cur.highScore || 0)) cur.highScore = score;
    if (maxChain > (cur.maxChain || 0)) cur.maxChain = maxChain;
    if ((FORTUNE_RANK[fortune] || 0) > (FORTUNE_RANK[cur.bestFortune] || 0)) {
      cur.bestFortune = fortune;
    }
    set('sheep_drop_save_v1', cur);
    return cur;
  }

  function loadAction() {
    const fallbackBest = Number(get('sheep_rock_best', 0)) || 0;
    return get('sheep_rock_save_v1', {
      bestScore: fallbackBest,
      bestRank: '-',
      bestTime: null,
      bestViewers: 0,
      playCount: 0,
      clearCount: 0,
    });
  }

  function recordAction({ score = 0, rank = '-', timeSec = 0, viewers = 0, cleared = false }) {
    const cur = loadAction();
    cur.playCount = (cur.playCount || 0) + 1;
    if (cleared) {
      cur.clearCount = (cur.clearCount || 0) + 1;
      if (cur.bestTime === null || timeSec < cur.bestTime) cur.bestTime = Number(timeSec.toFixed(1));
    }
    if (score > (cur.bestScore || 0)) cur.bestScore = score;
    if (viewers > (cur.bestViewers || 0)) cur.bestViewers = viewers;
    if ((ACTION_RANK[rank] || 0) > (ACTION_RANK[cur.bestRank] || 0)) cur.bestRank = rank;
    set('sheep_rock_save_v1', cur);
    set('sheep_rock_best', cur.bestScore);
    return cur;
  }

  function loadMochi() {
    return get('sheep_mochi_save_v1', {
      highScore: 0,
      bestMochiId: null,
      bestMochiName: '-',
      bestRank: '-',
      maxStretch: 0,
      maxHits: 0,
      unlocked: [],
      playCount: 0,
    });
  }

  function recordMochi({ score = 0, mochiId = null, mochiName = '-', rank = '-', stretch = 0, hits = 0 }) {
    const cur = loadMochi();
    cur.playCount = (cur.playCount || 0) + 1;
    if (score >= (cur.highScore || 0)) {
      cur.highScore = score;
      if (mochiId) cur.bestMochiId = mochiId;
      if (mochiName && mochiName !== '-') cur.bestMochiName = mochiName;
      if (rank && rank !== '-') cur.bestRank = rank;
    }
    if (stretch > (cur.maxStretch || 0)) cur.maxStretch = Number(stretch.toFixed(1));
    if (hits > (cur.maxHits || 0)) cur.maxHits = hits;
    if (!Array.isArray(cur.unlocked)) cur.unlocked = [];
    if (mochiId && !cur.unlocked.includes(mochiId)) cur.unlocked.push(mochiId);
    set('sheep_mochi_save_v1', cur);
    return cur;
  }

  return {
    get, set, clearAll,
    loadPuzzle, recordPuzzle,
    loadAction, recordAction,
    loadMochi, recordMochi,
  };
})();
