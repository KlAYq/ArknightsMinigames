import React from "react";

function InfiniteWinPanel({ answerName, onPlayAgain }) {
  return (
    <div className="game-complete">
      <p className="success-message">🎉 Correct! The operator was {answerName}!</p>
      <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={onPlayAgain} className="play-again">
          Play Again
        </button>
      </div>
    </div>
  );
}

export default InfiniteWinPanel;
