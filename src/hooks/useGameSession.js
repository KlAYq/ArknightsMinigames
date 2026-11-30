import { useCallback, useEffect, useRef, useState } from "react";
import operatorData from "../res/operatorsInfo.json";
import {
  getDailyDateString,
  getDailyOperator,
  getTimeUntilNextDaily,
  getStats,
  loadDailyState,
  recordWin,
  saveDailyState,
} from "../utils/dailyStorage";

export const buildOperatorList = () =>
  Object.entries(operatorData).map(([id, info]) => ({
    id,
    name: info.name,
    url: info.url,
    gender: info.gender,
    position: info.position,
    race: info.race,
    tags: info.tags || [],
    main_faction: Array.isArray(info.main_faction)
      ? info.main_faction
      : info.main_faction
        ? [info.main_faction]
        : [],
    skill_type: info.skill_type || [],
    release_year: info.release_year,
    emojis: info.emojis,
  }));

const pickExtras = (source, keys) => {
  const picked = {};
  keys.forEach((key) => {
    if (source && source[key] !== undefined) {
      picked[key] = source[key];
    }
  });
  return picked;
};

/**
 * Shared daily/infinite game session used by the Classic and Emoji pages.
 *
 * Game-specific round state (e.g. the emoji strip and revealed count) is passed
 * through the `extraKeys` / `dailyExtra` / `infiniteExtra` options and exposed as
 * `extras`, so it is saved and restored alongside the common state.
 */
export function useGameSession({
  gameId,
  extraKeys = [],
  dailyExtra = () => ({}),
  infiniteExtra = () => ({}),
  restoreGuesses = (guesses) => guesses || [],
  saveGuesses = (guesses) => guesses,
  pickInfiniteTarget = (operators) =>
    operators[Math.floor(Math.random() * operators.length)],
  winDelay = 0,
}) {
  const [gameMode, setGameMode] = useState("daily");
  const [operators, setOperators] = useState([]);
  const [targetOperator, setTargetOperator] = useState(null);
  const [guesses, setGuesses] = useState([]);
  const [status, setStatus] = useState("playing");
  const [extras, setExtras] = useState({});
  const [stats, setStats] = useState(() => getStats(gameId));
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [dailyCountdown, setDailyCountdown] = useState(getTimeUntilNextDaily);
  const [showConfetti, setShowConfetti] = useState(false);

  // Snapshot of the infinite round while the daily mode is active.
  const infiniteRef = useRef(null);
  const winTimerRef = useRef(null);

  // Clean up the win timer on unmount.
  useEffect(() => {
    return () => {
      if (winTimerRef.current) clearTimeout(winTimerRef.current);
    };
  }, []);

  // Ticking countdown timer.
  useEffect(() => {
    const timer = setInterval(() => {
      setDailyCountdown(getTimeUntilNextDaily());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const persistDaily = useCallback(
    (nextGuesses = guesses, nextStatus = status, nextExtras = extras) => {
      if (!targetOperator) return;
      saveDailyState(gameId, {
        date: getDailyDateString(),
        targetId: targetOperator.id,
        targetName: targetOperator.name,
        guesses: saveGuesses(nextGuesses),
        status: nextStatus === "correct-pending" ? "correct" : nextStatus,
        ...pickExtras(nextExtras, extraKeys),
      });
    },
    [gameId, targetOperator, guesses, status, extras, extraKeys, saveGuesses]
  );

  const beginInfiniteRound = useCallback(
    (operatorList) => {
      const target = pickInfiniteTarget(operatorList);
      if (!target) return;
      const extra = infiniteExtra(target);
      setTargetOperator(target);
      setGuesses([]);
      setStatus("playing");
      setExtras(extra);
      infiniteRef.current = { target, guesses: [], status: "playing", extras: extra };
    },
    [pickInfiniteTarget, infiniteExtra]
  );

  const loadDailyRound = useCallback(
    (operatorList) => {
      const target = getDailyOperator(operatorList, gameId);
      if (!target) return;

      const saved = loadDailyState(gameId);
      setTargetOperator(target);

      if (saved && saved.targetName === target.name) {
        setGuesses(restoreGuesses(saved.guesses || []));
        setStatus(saved.status || "playing");
        setExtras(pickExtras(saved, extraKeys));
      } else {
        setGuesses([]);
        setStatus("playing");
        setExtras(dailyExtra(target));
      }
    },
    [gameId, dailyExtra, extraKeys, restoreGuesses]
  );

  // Load operators and initialize the daily challenge.
  useEffect(() => {
    const list = buildOperatorList();
    setOperators(list);
    loadDailyRound(list);
    // Intentionally runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finishWin = useCallback(
    ({ guessCount, mode = gameMode } = {}) => {
      if (mode === "daily") {
        setStats(recordWin(gameId, guessCount));
      }

      if (winDelay > 0) {
        setStatus("correct-pending");
        winTimerRef.current = setTimeout(() => {
          setStatus("correct");
          setShowConfetti(true);
        }, winDelay);
      } else {
        setStatus("correct");
        setShowConfetti(true);
      }
    },
    [gameId, gameMode, winDelay]
  );

  const switchMode = useCallback(
    (newMode) => {
      if (newMode === gameMode) return;

      if (winTimerRef.current) clearTimeout(winTimerRef.current);
      setShowConfetti(false);

      if (newMode === "infinite") {
        // Preserve the daily progress before leaving it.
        if (gameMode === "daily") persistDaily();

        if (infiniteRef.current) {
          const snapshot = infiniteRef.current;
          setTargetOperator(snapshot.target);
          setGuesses(restoreGuesses(snapshot.guesses || []));
          setStatus(snapshot.status);
          setExtras(snapshot.extras);
        } else {
          beginInfiniteRound(operators);
        }
        setGameMode("infinite");
      } else {
        // Keep the infinite round in memory while playing daily.
        infiniteRef.current = {
          target: targetOperator,
          guesses,
          status: status === "correct-pending" ? "correct" : status,
          extras,
        };
        loadDailyRound(operators);
        setGameMode("daily");
      }
    },
    [
      gameMode,
      persistDaily,
      restoreGuesses,
      beginInfiniteRound,
      operators,
      targetOperator,
      guesses,
      status,
      extras,
      loadDailyRound,
    ]
  );

  const playAgain = useCallback(() => {
    if (winTimerRef.current) clearTimeout(winTimerRef.current);
    setShowConfetti(false);
    beginInfiniteRound(operators);
  }, [beginInfiniteRound, operators]);

  return {
    gameMode,
    operators,
    targetOperator,
    guesses,
    setGuesses,
    status,
    setStatus,
    extras,
    setExtras,
    stats,
    isStatsOpen,
    setIsStatsOpen,
    dailyCountdown,
    showConfetti,
    switchMode,
    playAgain,
    persistDaily,
    finishWin,
  };
}

export default useGameSession;
