import {
  getDailyDateString,
  getYesterdayDateString,
  seededRandom,
  getDailyOperator,
  getDailyEmojiOrder,
  getTimeUntilNextDaily,
  getStats,
  recordWin,
  loadDailyState,
  saveDailyState,
} from "./dailyStorage";

// Freeze "now" so anything that calls new Date() is deterministic.
// Date is constructed from local components so the tests are timezone-agnostic.
const setNow = (y, m, d, h = 12, min = 0, s = 0) => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(y, m - 1, d, h, min, s));
};

const makeOperator = (name, emojis = null) => ({ name, emojis });

describe("date helpers", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test("getDailyDateString formats as zero-padded YYYY-MM-DD", () => {
    expect(getDailyDateString(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(getDailyDateString(new Date(2026, 11, 31))).toBe("2026-12-31");
  });

  test("getDailyDateString uses local time, not UTC", () => {
    // 23:30 local on Jan 5 is Jan 6 in UTC for a negative offset and
    // Jan 5 in UTC for a positive offset - local time must win either way.
    const lateEvening = new Date(2026, 0, 5, 23, 30);
    expect(getDailyDateString(lateEvening)).toBe("2026-01-05");
  });

  test("getYesterdayDateString handles month and year boundaries", () => {
    setNow(2026, 3, 1);
    expect(getYesterdayDateString()).toBe("2026-02-28");

    setNow(2026, 1, 1);
    expect(getYesterdayDateString()).toBe("2025-12-31");

    setNow(2026, 3, 11);
    expect(getYesterdayDateString()).toBe("2026-03-10");
  });

  test("getTimeUntilNextDaily counts down to local midnight as HH:MM:SS", () => {
    setNow(2026, 5, 5, 23, 59, 30);
    expect(getTimeUntilNextDaily()).toBe("00:00:30");

    setNow(2026, 5, 5, 12, 0, 0);
    expect(getTimeUntilNextDaily()).toBe("12:00:00");

    setNow(2026, 5, 5, 0, 0, 0);
    expect(getTimeUntilNextDaily()).toBe("24:00:00");
  });
});

describe("seededRandom", () => {
  test("is deterministic for the same seed", () => {
    expect(seededRandom("2026-01-01_classic")).toBe(seededRandom("2026-01-01_classic"));
  });

  test("returns a number in [0, 1)", () => {
    const seeds = ["a", "b", "2026-01-01_daily", "", "very-long-seed-string-here"];
    seeds.forEach((seed) => {
      const value = seededRandom(seed);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    });
  });

  test("different seeds produce different values", () => {
    expect(seededRandom("2026-01-01")).not.toBe(seededRandom("2026-01-02"));
  });
});

describe("getDailyOperator", () => {
  const operators = Array.from({ length: 20 }, (_, i) => makeOperator(`op${i}`));

  test("is stable for the same mode and date", () => {
    const first = getDailyOperator(operators, "classic", "2026-01-01");
    const second = getDailyOperator(operators, "classic", "2026-01-01");
    expect(first).toBe(second);
  });

  test("varies across dates", () => {
    const picks = new Set(
      ["2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04", "2026-01-05"].map(
        (date) => getDailyOperator(operators, "classic", date).name
      )
    );
    expect(picks.size).toBeGreaterThan(1);
  });

  test("classic and emoji modes can answer differently on the same date", () => {
    const withEmojis = operators.map((op) => ({
      ...op,
      emojis: [["🥚", "🔥"]],
    }));
    const classic = getDailyOperator(withEmojis, "classic", "2026-01-01");
    const emoji = getDailyOperator(withEmojis, "emoji", "2026-01-01");
    // Both must at least be valid operators; the seeds differ, so the pools
    // are indexed independently rather than shared.
    expect(withEmojis).toContain(classic);
    expect(withEmojis).toContain(emoji);
  });

  test("returns null for an empty or missing list", () => {
    expect(getDailyOperator([], "classic")).toBeNull();
    expect(getDailyOperator(null, "classic")).toBeNull();
    expect(getDailyOperator(undefined, "emoji")).toBeNull();
  });

  test("emoji mode only picks operators with a non-empty emoji set", () => {
    const pool = [
      makeOperator("noEmojis", null),
      makeOperator("emptyEmojis", []),
      makeOperator("blankEmojis", [["", "  "]]),
      makeOperator("valid", [["", "🔥"]]),
    ];

    // Every date must resolve to the only operator with usable emojis.
    ["2026-01-01", "2026-02-14", "2026-03-09", "2026-04-30"].forEach((date) => {
      expect(getDailyOperator(pool, "emoji", date).name).toBe("valid");
    });
  });

  test("falls back to the full list when no operator has emojis", () => {
    const pool = [makeOperator("a", null), makeOperator("b", null)];
    expect(pool).toContain(getDailyOperator(pool, "emoji", "2026-01-01"));
  });
});

describe("getDailyEmojiOrder", () => {
  const set = ["🔥", "🥚", "🐉", "🎯", "🌙"];

  test("is stable for the same date", () => {
    expect(getDailyEmojiOrder(set, "2026-01-01")).toEqual(
      getDailyEmojiOrder(set, "2026-01-01")
    );
  });

  test("is a permutation: same length, same members", () => {
    const order = getDailyEmojiOrder(set, "2026-01-01");
    expect(order).toHaveLength(set.length);
    expect([...order].sort()).toEqual([...set].sort());
  });

  test("does not mutate the input", () => {
    const input = [...set];
    getDailyEmojiOrder(input, "2026-01-01");
    expect(input).toEqual(set);
  });

  test("returns an empty array for invalid input", () => {
    expect(getDailyEmojiOrder(null)).toEqual([]);
    expect(getDailyEmojiOrder("not an array")).toEqual([]);
  });
});

describe("stats", () => {
  const defaults = {
    currentStreak: 0,
    maxStreak: 0,
    gamesWon: 0,
    totalGuesses: 0,
    averageGuesses: "0.0",
    lastWonDate: null,
  };

  let errorSpy;

  beforeEach(() => {
    localStorage.clear();
    errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.useRealTimers();
    errorSpy.mockRestore();
  });

  test("returns defaults when nothing is stored", () => {
    setNow(2026, 3, 10);
    expect(getStats("classic")).toEqual(defaults);
  });

  test("returns defaults when stored data is corrupt", () => {
    localStorage.setItem("arknights_stats_classic", "{not json");
    expect(getStats("classic")).toEqual(defaults);
    expect(errorSpy).toHaveBeenCalled();
  });

  test("first win starts a streak of 1", () => {
    setNow(2026, 3, 10);
    const stats = recordWin("classic", 3);
    expect(stats).toEqual({
      currentStreak: 1,
      maxStreak: 1,
      gamesWon: 1,
      totalGuesses: 3,
      averageGuesses: "3.0",
      lastWonDate: "2026-03-10",
    });
    expect(getStats("classic")).toEqual(stats);
  });

  test("winning on consecutive days extends the streak", () => {
    setNow(2026, 3, 10);
    recordWin("classic", 3);
    setNow(2026, 3, 11);
    const stats = recordWin("classic", 5);
    expect(stats.currentStreak).toBe(2);
    expect(stats.maxStreak).toBe(2);
    expect(stats.gamesWon).toBe(2);
    // (3 + 5) / 2
    expect(stats.averageGuesses).toBe("4.0");
  });

  test("recording the same day twice does not double count", () => {
    setNow(2026, 3, 10);
    recordWin("classic", 3);
    const again = recordWin("classic", 3);
    expect(again.gamesWon).toBe(1);
    expect(again.totalGuesses).toBe(3);
  });

  test("skipping a day resets the streak but keeps the max", () => {
    setNow(2026, 3, 10);
    recordWin("classic", 2);
    setNow(2026, 3, 11);
    recordWin("classic", 4);
    setNow(2026, 3, 15);
    const stats = recordWin("classic", 1);
    expect(stats.currentStreak).toBe(1);
    expect(stats.maxStreak).toBe(2);
    expect(stats.gamesWon).toBe(3);
  });

  test("getStats expires a streak older than yesterday", () => {
    localStorage.setItem(
      "arknights_stats_classic",
      JSON.stringify({ ...defaults, currentStreak: 7, maxStreak: 9, lastWonDate: "2026-03-01" })
    );
    setNow(2026, 3, 10);
    const stats = getStats("classic");
    expect(stats.currentStreak).toBe(0);
    expect(stats.maxStreak).toBe(9);
  });

  test("getStats keeps a streak won yesterday active", () => {
    localStorage.setItem(
      "arknights_stats_classic",
      JSON.stringify({ ...defaults, currentStreak: 4, maxStreak: 4, lastWonDate: "2026-03-09" })
    );
    setNow(2026, 3, 10);
    expect(getStats("classic").currentStreak).toBe(4);
  });

  test("keeps modes separate", () => {
    setNow(2026, 3, 10);
    recordWin("classic", 3);
    recordWin("emoji", 1);
    expect(getStats("classic").gamesWon).toBe(1);
    expect(getStats("emoji").gamesWon).toBe(1);
    expect(getStats("other")).toEqual(defaults);
  });

  test("still returns updated stats when localStorage writes fail", () => {
    setNow(2026, 3, 10);
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const stats = recordWin("classic", 2);
    expect(stats.gamesWon).toBe(1);
    expect(errorSpy).toHaveBeenCalled();
    Storage.prototype.setItem.mockRestore();
  });
});

describe("daily state persistence", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("round-trips a state for today", () => {
    const state = { date: "2026-03-10", guesses: ["a", "b"], solved: true };
    saveDailyState("classic", state);
    expect(loadDailyState("classic", "2026-03-10")).toEqual(state);
  });

  test("ignores state saved on a previous day", () => {
    saveDailyState("classic", { date: "2026-03-09", guesses: ["a"] });
    expect(loadDailyState("classic", "2026-03-10")).toBeNull();
  });

  test("returns null when nothing is stored or the data is corrupt", () => {
    expect(loadDailyState("classic", "2026-03-10")).toBeNull();

    localStorage.setItem("arknights_daily_state_classic", "}{");
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    expect(loadDailyState("classic", "2026-03-10")).toBeNull();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  test("keeps modes separate", () => {
    saveDailyState("classic", { date: "2026-03-10", guesses: ["a"] });
    expect(loadDailyState("emoji", "2026-03-10")).toBeNull();
  });
});
