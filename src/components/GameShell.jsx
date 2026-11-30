import React from "react";
import Confetti from "./Confetti";
import GuessInput from "./guessInput";
import StatsModal from "./StatsModal";
import ModeSwitchBar from "./ModeSwitchBar";
import DailyWinBanner from "./DailyWinBanner";
import InfiniteWinPanel from "./InfiniteWinPanel";

/**
 * Shared page shell for the daily/infinite guess games: confetti, stats modal,
 * mode switcher, title, guess input, win states and an optional history slot.
 */
function GameShell({
  pageClassName,
  panelClassName,
  title,
  modeName,
  gameMode,
  onSwitchMode,
  stats,
  isStatsOpen,
  onOpenStats,
  onCloseStats,
  showConfetti,
  status,
  guesses,
  answerName,
  dailyCountdown,
  onGuess,
  availableOperators,
  onPlayAgain,
  children,
  history,
}) {
  return (
    <div className={pageClassName}>
      <Confetti active={showConfetti} />

      <StatsModal
        isOpen={isStatsOpen}
        onClose={onCloseStats}
        stats={stats}
        modeName={modeName}
        onSwitchToInfinite={() => onSwitchMode("infinite")}
      />

      <div className={panelClassName}>
        <ModeSwitchBar
          mode={gameMode}
          onSwitchMode={onSwitchMode}
          onOpenStats={onOpenStats}
        />

        <h1 className="title">{title}</h1>

        {children}

        {status !== "correct" && (
          <GuessInput
            onGuess={onGuess}
            disabled={status !== "playing"}
            operators={availableOperators}
          />
        )}

        {status === "correct" && gameMode === "daily" && (
          <DailyWinBanner
            answerName={answerName}
            guessCount={guesses.length}
            stats={stats}
            countdown={dailyCountdown}
          />
        )}

        {status === "correct" && gameMode === "infinite" && (
          <InfiniteWinPanel answerName={answerName} onPlayAgain={onPlayAgain} />
        )}
      </div>

      {history}
    </div>
  );
}

export default GameShell;
