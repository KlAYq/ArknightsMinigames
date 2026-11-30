import React, { useEffect, useRef } from "react";
import GameShell from "../components/GameShell";
import "./classic.css";
import { useGameSession } from "../hooks/useGameSession";

const stripNewFlag = (guesses) => guesses.map((g) => ({ ...g, isNew: false }));

const simpleClass = (guessVal, targetVal) =>
  guessVal === targetVal ? "correct-cell" : "incorrect-cell";

const compareSets = (guessSet = [], targetSet = []) => {
  const guess = guessSet || [];
  const target = targetSet || [];
  const intersection = guess.filter((value) => target.includes(value));

  let cellClass = "incorrect-cell";
  if (guess.length === target.length && intersection.length === target.length) {
    cellClass = "correct-cell";
  } else if (intersection.length > 0) {
    cellClass = "partial-cell";
  }

  return { cellClass, text: guess.join(", ") };
};

const compareYear = (guessYear, targetYear) => {
  if (guessYear === targetYear) {
    return { cellClass: "correct-cell", arrow: "" };
  }
  return {
    cellClass: "incorrect-cell",
    arrow: targetYear > guessYear ? " ⬆" : " ⬇",
  };
};

const CLASSIC_EXTRA_KEYS = [];

function Classic() {
  const {
    gameMode,
    operators,
    targetOperator,
    guesses,
    setGuesses,
    status,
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
    gameId: "classic",
    extraKeys: CLASSIC_EXTRA_KEYS,
    restoreGuesses: stripNewFlag,
    saveGuesses: stripNewFlag,
    winDelay: 3600,
  });

  const animTimerRef = useRef(null);

  // Clear the guess animation timer on unmount.
  useEffect(() => {
    return () => {
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
    };
  }, []);

  const handleGuess = (guess) => {
    const operatorDetails = operators.find(
      (op) => op.name.toLowerCase() === guess.name.toLowerCase()
    );
    if (!operatorDetails || !targetOperator) return;

    const isCorrect =
      operatorDetails.name.toLowerCase() === targetOperator.name.toLowerCase();

    if (animTimerRef.current) clearTimeout(animTimerRef.current);

    // Mark previous guesses as isNew: false, and the prepended guess as isNew: true.
    const newGuesses = [
      { ...operatorDetails, isNew: true },
      ...guesses.map((g) => ({ ...g, isNew: false })),
    ];
    setGuesses(newGuesses);

    // After the animation completes (~4.2s), clear the flag so it does not replay.
    animTimerRef.current = setTimeout(() => {
      setGuesses((prev) => prev.map((g) => ({ ...g, isNew: false })));
    }, 4200);

    // Save progress in Daily mode (never persist animation flags).
    if (gameMode === "daily") {
      persistDaily(stripNewFlag(newGuesses), isCorrect ? "correct" : "playing");
    }

    if (isCorrect) {
      finishWin({ guessCount: newGuesses.length });
    }
  };

  const handleSwitchMode = (newMode) => {
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    switchMode(newMode);
  };

  const availableOperators = operators.filter(
    (op) => !guesses.some((g) => g.name.toLowerCase() === op.name.toLowerCase())
  );

  return (
    <GameShell
      pageClassName="classic-page"
      panelClassName="classic-panel"
      title="Guess the Arknights Operator"
      modeName="Classic"
      gameMode={gameMode}
      onSwitchMode={handleSwitchMode}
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
        guesses.length > 0 && (
          <div className="table-container">
            <table className="classic-table">
              <thead>
                <tr>
                  <th>Operator</th>
                  <th>Gender</th>
                  <th>Position</th>
                  <th>Race</th>
                  <th>Tags</th>
                  <th>Main Faction</th>
                  <th>Skill Type</th>
                  <th>Release Yr</th>
                </tr>
              </thead>
              <tbody>
                {guesses.map((guess) => {
                  const tagsInfo = compareSets(guess.tags, targetOperator?.tags);
                  const mainFactionInfo = compareSets(
                    guess.main_faction,
                    targetOperator?.main_faction
                  );
                  const skillTypeInfo = compareSets(
                    guess.skill_type,
                    targetOperator?.skill_type
                  );
                  const yearInfo = compareYear(
                    guess.release_year,
                    targetOperator?.release_year
                  );

                  return (
                    <tr
                      key={guess.id}
                      className={`guess-row ${guess.isNew ? "is-new" : ""}`}
                    >
                      <td className="operator-cell" style={{ "--delay": 0 }}>
                        <div className="op-info">
                          <img
                            src={guess.url}
                            alt={guess.name}
                            className="table-avatar"
                          />
                          <span className="op-name">{guess.name}</span>
                        </div>
                      </td>
                      <td
                        className={simpleClass(guess.gender, targetOperator?.gender)}
                        style={{ "--delay": 1 }}
                      >
                        {guess.gender}
                      </td>
                      <td
                        className={simpleClass(guess.position, targetOperator?.position)}
                        style={{ "--delay": 2 }}
                      >
                        {guess.position}
                      </td>
                      <td
                        className={simpleClass(guess.race, targetOperator?.race)}
                        style={{ "--delay": 3 }}
                      >
                        {guess.race}
                      </td>
                      <td className={tagsInfo.cellClass} style={{ "--delay": 4 }}>
                        {tagsInfo.text}
                      </td>
                      <td className={mainFactionInfo.cellClass} style={{ "--delay": 5 }}>
                        {mainFactionInfo.text}
                      </td>
                      <td className={skillTypeInfo.cellClass} style={{ "--delay": 6 }}>
                        {skillTypeInfo.text}
                      </td>
                      <td className={yearInfo.cellClass} style={{ "--delay": 7 }}>
                        {guess.release_year}
                        {yearInfo.arrow && (
                          <span className="direction-arrow">{yearInfo.arrow}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      }
    />
  );
}

export default Classic;
