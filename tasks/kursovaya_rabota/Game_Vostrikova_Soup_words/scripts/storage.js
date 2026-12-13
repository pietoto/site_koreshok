// работа с localStorage для текущего игрока, истории партии, последней партии и рейтинга
const SoupStore = (() => {
  const KEY_PLAYER = "wordsoup.player";
  const KEY_RESULTS = "wordsoup.results";
  const KEY_LAST = "wordsoup.last";

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  return {
    getPlayer() {
      return read(KEY_PLAYER, null);
    },

    setPlayer(name) {
      write(KEY_PLAYER, name);
    },

    clearPlayer() {
      localStorage.removeItem(KEY_PLAYER);
    },

    getResults() {
      return read(KEY_RESULTS, []);
    },

    // партия попадает в общую историю и отдельно сохраняется как последняя для страницы итогов
    saveResult(result) {
      const results = this.getResults();
      results.push(result);
      write(KEY_RESULTS, results);
      write(KEY_LAST, result);
    },

    getLast() {
      return read(KEY_LAST, null);
    },

    // партии одного игрока, новые сверху
    getHistory(name) {
      const key = name.toLowerCase();
      return this.getResults()
        .filter((r) => r.name.toLowerCase() === key)
        .reverse();
    },

    // лучшая партия каждого игрока; при равенстве очков выше тот, кто прошёл больше уровней
    getRating() {
      const best = new Map();
      for (const r of this.getResults()) {
        const key = r.name.toLowerCase();
        const prev = best.get(key);
        if (!prev || r.score > prev.score) best.set(key, { ...r, games: (prev?.games || 0) + 1 });
        else prev.games++;
      }
      return [...best.values()].sort(
        (a, b) => b.score - a.score || b.levelsPassed - a.levelsPassed,
      );
    },

    // поиск игрока без учёта регистра
    isKnown(name) {
      const key = name.toLowerCase();
      return this.getResults().some((r) => r.name.toLowerCase() === key);
    },
  };
})();
