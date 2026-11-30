import React from "react";

// Reusable Piece SVG component that draws a contiguous outline around the shape.
export const PieceSVG = ({ shape, cellSize, color, opacity = 1, rotation = 0, onClick, onTouchStart }) => {
  const pRows = shape.length;
  const pCols = shape[0].length;
  const width = pCols * cellSize;
  const height = pRows * cellSize;

  // Generate outer boundary line segments.
  const lines = [];
  for (let r = 0; r < pRows; r++) {
    for (let c = 0; c < pCols; c++) {
      if (shape[r][c] !== 1) continue;

      const x1 = c * cellSize;
      const x2 = (c + 1) * cellSize;
      const y1 = r * cellSize;
      const y2 = (r + 1) * cellSize;

      // Top edge
      if (r === 0 || shape[r - 1][c] === 0) {
        lines.push({ x1, y1, x2, y2: y1 });
      }
      // Bottom edge
      if (r === pRows - 1 || shape[r + 1][c] === 0) {
        lines.push({ x1, y1: y2, x2, y2 });
      }
      // Left edge
      if (c === 0 || shape[r][c - 1] === 0) {
        lines.push({ x1, y1, x2: x1, y2 });
      }
      // Right edge
      if (c === pCols - 1 || shape[r][c + 1] === 0) {
        lines.push({ x1: x2, y1, x2, y2 });
      }
    }
  }

  return (
    <div
      className="piece-svg-container"
      style={{
        display: "inline-block",
        opacity,
        transform: `rotate(${rotation}deg)`,
        transition: "transform 0.22s cubic-bezier(0.25, 0.8, 0.25, 1)",
        transformOrigin: "center center",
        pointerEvents: "none",
      }}
    >
      <svg width={width} height={height} style={{ display: "block", pointerEvents: "none" }}>
        {/* 1. Filled cells */}
        {shape.map((row, r) =>
          row.map((cell, c) => {
            if (cell === 0) return null;
            return (
              <rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize}
                height={cellSize}
                fill={color}
                stroke="none"
                onClick={onClick}
                onTouchStart={onTouchStart}
                style={{ pointerEvents: "auto", cursor: (onClick || onTouchStart) ? "pointer" : "default" }}
              />
            );
          })
        )}

        {/* Inner thick black border */}
        {lines.map((line, i) => (
          <line
            key={`black-outer-${i}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="#000000ff"
            strokeWidth={6}
            strokeLinecap="square"
          />
        ))}

        {/* Outer green highlight stripe */}
        {lines.map((line, i) => (
          <line
            key={`green-${i}`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke={color}
            strokeWidth={2}
            strokeLinecap="square"
          />
        ))}
      </svg>
    </div>
  );
};

export default PieceSVG;
