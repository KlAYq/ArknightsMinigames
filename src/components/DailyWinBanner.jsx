import React from "react";

function DailyWinBanner({ answerName, guessCount, stats, countdown }) {
  return (
    <div className="daily-win-banner">
      <div className="daily-win-title">
        🎉 Correct! Today's Operator is {answerName}!
      </div>
      <div className="daily-win-stats-preview">
        <span>
          Guessed in <strong>{guessCount}</strong> {guessCount === 1 ? "try" : "tries"}
        </span>
        <span>•</span>
        <span>🔥 Streak: <strong>{stats.currentStreak}</strong></span>
        <span>•</span>
        <span>🏆 Max: <strong>{stats.maxStreak}</strong></span>
      </div>
      <div className="daily-win-timer">
        Next Daily Operator in <strong>{countdown}</strong>
      </div>
    </div>
  );
}

export default DailyWinBanner;
