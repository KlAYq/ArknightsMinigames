import React from "react";

function ModeSwitchBar({ mode, onSwitchMode, onOpenStats }) {
  return (
    <div className="mode-switch-bar">
      <div className="mode-tabs">
        <button
          className={`mode-tab-btn ${mode === "daily" ? "active daily" : ""}`}
          onClick={() => onSwitchMode("daily")}
        >
          Daily
        </button>
        <button
          className={`mode-tab-btn ${mode === "infinite" ? "active infinite" : ""}`}
          onClick={() => onSwitchMode("infinite")}
        >
          Infinite
        </button>
      </div>

      <button className="stats-trigger-btn" onClick={onOpenStats}>
        Stats
      </button>
    </div>
  );
}

export default ModeSwitchBar;
