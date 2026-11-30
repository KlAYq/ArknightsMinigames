import React from "react";
import { VStack, HStack, Text } from "@chakra-ui/react";
import GameShell from "../components/GameShell";
import "./Emoji.css";
import questionIcon from "../res/questionMark.png";
import { useGameSession } from "../hooks/useGameSession";
import { getDailyEmojiOrder } from "../utils/dailyStorage";

const isImage = (val) => {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return (
    /\.(png|jpe?g|svg|webp|gif|ico)$/i.test(trimmed) ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/")
  );
};

const resolveImagePath = (val) => {
  if (!val || typeof val !== "string") return "";
  let clean = val.trim();
  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }
  clean = clean.replace(/^\/?public\//, "/");
  if (!clean.startsWith("/")) {
    if (clean.startsWith("res/")) {
      clean = "/" + clean;
    } else if (clean.startsWith("icon/")) {
      clean = "/res/" + clean;
    } else {
      clean = "/res/icon/" + clean;
    }
  }
  const publicUrl = process.env.PUBLIC_URL || "";
  return `${publicUrl}${clean}`;
};

const shuffleArray = (arr) => {
  const a = [...(arr || [])];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const hasEmojis = (op) =>
  op.emojis &&
  op.emojis.some(
    (set) =>
      Array.isArray(set) &&
      set.some((e) => e && typeof e === "string" && e.trim() !== "")
  );

const pickInfiniteTarget = (operators) => {
  const valid = operators.filter(hasEmojis);
  const pool = valid.length > 0 ? valid : operators;
  return pool[Math.floor(Math.random() * pool.length)];
};

const dailyExtra = (target) => ({
  emoji: getDailyEmojiOrder(
    (target && target.emojis && target.emojis[0]) || ["", "", "", ""]
  ),
  revealed: 1,
});

const infiniteExtra = (target) => {
  const sets = (target && target.emojis) || [];
  const chosen = sets.length > 0 ? sets[Math.floor(Math.random() * sets.length)] : [];
  return { emoji: shuffleArray(chosen), revealed: 1 };
};

const EMOJI_EXTRA_KEYS = ["emoji", "revealed"];

function Emoji() {
  const {
    gameMode,
    operators,
    targetOperator,
    guesses,
    setGuesses,
    status,
    extras,
    setExtras,
    stats,
    isStatsOpen,
    setIsStatsOpen,
    dailyCountdown,
    showConfetti,
    switchMode,
    playAgain,
    finishWin,
    persistDaily,
  } = useGameSession({
    gameId: "emoji",
    extraKeys: EMOJI_EXTRA_KEYS,
    dailyExtra,
    infiniteExtra,
    pickInfiniteTarget,
  });

  const emoji = extras.emoji || [];
  const revealed = extras.revealed ?? 1;

  const handleGuess = (guess) => {
    if (!targetOperator) return;

    const isCorrect =
      guess.name.toLowerCase() === targetOperator.name.toLowerCase();
    const newGuesses = [
      ...guesses,
      { text: guess.name, correct: isCorrect, url: guess.url },
    ];
    setGuesses(newGuesses);

    let newRevealed = revealed;
    if (!isCorrect && revealed < emoji.length) {
      newRevealed = revealed + 1;
    }
    const newExtras = { ...extras, revealed: newRevealed };
    setExtras(newExtras);

    // Save progress if in Daily mode.
    if (gameMode === "daily") {
      persistDaily(newGuesses, isCorrect ? "correct" : "playing", newExtras);
    }

    if (isCorrect) {
      finishWin({ guessCount: newGuesses.length });
    }
  };

  const availableOperators = operators.filter(
    (op) => !guesses.some((g) => g.text.toLowerCase() === op.name.toLowerCase())
  );

  return (
    <GameShell
      pageClassName="guess-page"
      panelClassName="guess-panel"
      title="Which operator do these emojis describe?"
      modeName="Emoji"
      gameMode={gameMode}
      onSwitchMode={switchMode}
      stats={stats}
      isStatsOpen={isStatsOpen}
      onOpenStats={() => setIsStatsOpen(true)}
      onCloseStats={() => setIsStatsOpen(false)}
      showConfetti={showConfetti}
      status={status}
      guesses={guesses}
      answerName={targetOperator?.name}
      dailyCountdown={dailyCountdown}
      onGuess={handleGuess}
      availableOperators={availableOperators}
      onPlayAgain={playAgain}
      history={
        <div className="guess-history">
          <VStack>
            {guesses.map((g, i) => (
              <HStack
                width={"200px"}
                key={i}
                className={`guess-item ${g.correct ? "correct" : "incorrect"}`}
              >
                <img src={g.url} alt={g.text} className="suggestion-avatar" />
                <Text textAlign={"left"}> {g.text} </Text>
              </HStack>
            ))}
          </VStack>
        </div>
      }
    >
      <div className="emoji-container">
        {emoji.map((item, i) => (
          <span key={i} className={`emoji-slot ${i < revealed ? "show" : "hidden"}`}>
            {i < revealed ? (
              isImage(item) ? (
                <img
                  src={resolveImagePath(item)}
                  alt="custom emoji"
                  className="emoji-custom-icon"
                />
              ) : (
                <span className="emoji">{item}</span>
              )
            ) : (
              <img src={questionIcon} alt="Hidden" className="hidden-icon" />
            )}
          </span>
        ))}
      </div>
    </GameShell>
  );
}

export default Emoji;
