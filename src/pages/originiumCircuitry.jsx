import React, { useEffect, useMemo, useRef, useState } from "react";
import "./originiumCircuitry.css";
import Confetti from "../components/Confetti";
import PieceSVG from "../components/PieceSVG";
import {
  buildActiveGrid,
  canPlaceOnGrid,
  createPuzzle,
  rotateMatrix,
  sumGrid,
} from "../utils/puzzle";

function OriginiumCircuitry() {
  const [gridSize] = useState({ rows: 5, cols: 5 });
  const [rowTargets, setRowTargets] = useState([]);
  const [colTargets, setColTargets] = useState([]);
  const [placedPieces, setPlacedPieces] = useState([]); // { id, shape, r, c, color, originalShape, rotation }
  const [inventory, setInventory] = useState([]); // { id, shape, color, originalShape }

  // Dragging/holding state
  const [draggedPiece, setDraggedPiece] = useState(null); // { id, shape, color, source, originalPos, originalShape, visualRotation }
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [hoverGridPos, setHoverGridPos] = useState(null); // { r, c }

  // Game state
  const [isSolved, setIsSolved] = useState(false);
  const [triggerSolvedAnimation, setTriggerSolvedAnimation] = useState(false);
  const [showVictoryControls, setShowVictoryControls] = useState(false);

  // Rendered cell size, measured from the board so the overlays always line up.
  const [cellSize, setCellSize] = useState(70);

  const gridRef = useRef(null);

  useEffect(() => {
    startNewGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridSize]);

  // Keep cell size in sync with the rendered board width (responsive safe).
  useEffect(() => {
    const board = gridRef.current;
    if (!board) return;

    const measure = () => {
      const rect = board.getBoundingClientRect();
      if (rect.width > 0) {
        setCellSize(rect.width / gridSize.cols);
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(board);
    return () => observer.disconnect();
  }, [gridSize]);

  // Can `shape` be placed with its top-left at (r, c), ignoring one piece?
  const canPlacePiece = (shape, r, c, ignoreId) =>
    canPlaceOnGrid(
      shape,
      buildActiveGrid(
        placedPieces.filter((p) => p.id !== ignoreId),
        gridSize.rows,
        gridSize.cols
      ),
      r,
      c
    );

  // Convert a screen point into the grid coordinate for the piece being dragged.
  const updateHoverPosition = (clientX, clientY) => {
    if (!draggedPiece || !gridRef.current) return;

    const rect = gridRef.current.getBoundingClientRect();
    const size = rect.width / gridSize.cols;
    if (!size) return;

    const cursorR = Math.floor((clientY - rect.top) / size);
    const cursorC = Math.floor((clientX - rect.left) / size);

    setHoverGridPos({
      r: cursorR - Math.floor(draggedPiece.shape.length / 2),
      c: cursorC - Math.floor(draggedPiece.shape[0].length / 2),
    });
  };

  // Commit the currently dragged piece to the grid (or send it back).
  const commitDraggedPiece = () => {
    if (!draggedPiece) return;

    if (
      hoverGridPos &&
      canPlacePiece(
        draggedPiece.shape,
        hoverGridPos.r,
        hoverGridPos.c,
        draggedPiece.id
      )
    ) {
      const { r, c } = hoverGridPos;
      setPlacedPieces((prev) => [
        ...prev.filter((p) => p.id !== draggedPiece.id),
        {
          id: draggedPiece.id,
          shape: draggedPiece.shape,
          r,
          c,
          color: draggedPiece.color,
          originalShape: draggedPiece.originalShape,
          rotation: draggedPiece.visualRotation,
        },
      ]);
    } else {
      returnToInventoryWithOriginalShape(draggedPiece);
    }

    setDraggedPiece(null);
    setHoverGridPos(null);
  };

  // Handle global mouse move & click-to-place logic (Desktop)
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePos({ x: e.clientX, y: e.clientY });
      updateHoverPosition(e.clientX, e.clientY);
    };

    const handleGlobalClick = () => {
      if (draggedPiece) commitDraggedPiece();
    };

    const handleKeyDown = (e) => {
      if (e.key === "r" || e.key === "R") {
        rotateDraggedPiece();
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleGlobalClick);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("click", handleGlobalClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draggedPiece, hoverGridPos, placedPieces, gridSize]);

  // Handle global touch events (Mobile compatibility)
  useEffect(() => {
    const handleTouchStart = (e) => {
      if (!draggedPiece) return;
      // If a second finger touches the screen while dragging, rotate!
      if (e.touches.length === 2) {
        e.preventDefault();
        rotateDraggedPiece();
      }
    };

    const handleTouchMove = (e) => {
      if (!draggedPiece) return;
      // Prevent browser scroll/move/refresh while dragging.
      e.preventDefault();

      const touch = e.touches[0];
      setMousePos({ x: touch.clientX, y: touch.clientY });
      updateHoverPosition(touch.clientX, touch.clientY);
    };

    const handleTouchEnd = (e) => {
      if (!draggedPiece) return;
      // When the dragging finger is released.
      if (e.touches.length === 0) {
        commitDraggedPiece();
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: false });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: false });

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draggedPiece, hoverGridPos, placedPieces, gridSize]);

  // Solve detection
  useEffect(() => {
    if (rowTargets.length === 0 || colTargets.length === 0 || isSolved) return;

    const { rowSums, colSums } = sumGrid(
      buildActiveGrid(placedPieces, gridSize.rows, gridSize.cols)
    );

    const rowsMatch = rowSums.every((sum, i) => sum === rowTargets[i]);
    const colsMatch = colSums.every((sum, i) => sum === colTargets[i]);

    if (rowsMatch && colsMatch) {
      setIsSolved(true);
      setTriggerSolvedAnimation(true);

      setTimeout(() => {
        setTriggerSolvedAnimation(false);
        setShowVictoryControls(true);
      }, 1300);
    }
  }, [placedPieces, rowTargets, colTargets, gridSize, isSolved]);

  const returnToInventoryWithOriginalShape = (piece) => {
    setPlacedPieces((prev) => prev.filter((p) => p.id !== piece.id));
    setInventory((prev) =>
      prev.map((item) =>
        item.id === piece.id ? { ...item, shape: piece.originalShape } : item
      )
    );
  };

  const startNewGame = () => {
    setIsSolved(false);
    setTriggerSolvedAnimation(false);
    setShowVictoryControls(false);
    setPlacedPieces([]);

    const {
      inventory: nextInventory,
      rowSums: newRowTargets,
      colSums: newColTargets,
    } = createPuzzle(gridSize.rows, gridSize.cols);

    setRowTargets(newRowTargets);
    setColTargets(newColTargets);
    setInventory(nextInventory);
  };

  const rotateDraggedPiece = () => {
    if (!draggedPiece) return;
    const rotated = rotateMatrix(draggedPiece.shape);

    setDraggedPiece((prev) => ({
      ...prev,
      visualRotation: prev.visualRotation + 90,
      shape: rotated,
    }));

    // Also update rotation in the inventory preview.
    setInventory((prev) =>
      prev.map((item) =>
        item.id === draggedPiece.id ? { ...item, shape: rotated } : item
      )
    );
  };

  // Click handler to pick up piece from sidebar.
  const handleInventoryPieceClick = (e, piece) => {
    if (isSolved || draggedPiece) return;

    const isPlaced = placedPieces.some((p) => p.id === piece.id);
    if (isPlaced) return;

    e.preventDefault();
    e.stopPropagation();

    setDraggedPiece({
      id: piece.id,
      shape: piece.shape,
      color: piece.color,
      source: "inventory",
      originalShape: piece.originalShape,
      visualRotation: 0,
    });
  };

  // Touch pick up handler from sidebar (Mobile).
  const handleInventoryPieceTouchStart = (e, piece) => {
    if (isSolved || draggedPiece) return;

    const isPlaced = placedPieces.some((p) => p.id === piece.id);
    if (isPlaced) return;

    e.stopPropagation();
    const touch = e.touches[0];

    setDraggedPiece({
      id: piece.id,
      shape: piece.shape,
      color: piece.color,
      source: "inventory",
      originalShape: piece.originalShape,
      visualRotation: 0,
    });

    setMousePos({ x: touch.clientX, y: touch.clientY });
  };

  // Click handler to pick up an already placed piece from the grid.
  const handlePlacedPieceClick = (e, piece) => {
    if (isSolved || draggedPiece) return;

    e.preventDefault();
    e.stopPropagation();

    setDraggedPiece({
      id: piece.id,
      shape: piece.shape,
      color: piece.color,
      source: "grid",
      originalPos: { r: piece.r, c: piece.c },
      originalShape: piece.originalShape,
      visualRotation: piece.rotation || 0,
    });
  };

  // Touch pick up handler from grid (Mobile).
  const handlePlacedPieceTouchStart = (e, piece) => {
    if (isSolved || draggedPiece) return;

    e.stopPropagation();
    const touch = e.touches[0];

    setDraggedPiece({
      id: piece.id,
      shape: piece.shape,
      color: piece.color,
      source: "grid",
      originalPos: { r: piece.r, c: piece.c },
      originalShape: piece.originalShape,
      visualRotation: piece.rotation || 0,
    });

    setMousePos({ x: touch.clientX, y: touch.clientY });
  };

  // Right-click on a floating piece rotates it (Desktop).
  const handleContextMenu = (e) => {
    e.preventDefault();
    rotateDraggedPiece();
  };

  // Current board sums, used to highlight satisfied row/column labels.
  const { rowSums, colSums } = useMemo(
    () => sumGrid(buildActiveGrid(placedPieces, gridSize.rows, gridSize.cols)),
    [placedPieces, gridSize]
  );

  return (
    <div
      className={`circuitry-page ${draggedPiece ? "holding-piece" : ""}`}
      onContextMenu={draggedPiece ? handleContextMenu : undefined}
    >
      <Confetti active={showVictoryControls} />
      <div className="circuitry-panel">
        <h1 className="title">Originium Circuitry Module</h1>
        <p className="subtitle">
          <span>Move components to the board to repair it</span>
          <span className="subtitle-tooltip-wrapper" tabIndex={0}>
            <span className="subtitle-tooltip-icon" aria-label="How to play">?</span>
            <span className="subtitle-tooltip-box" role="tooltip">
              - Each <text style={{ color: "yellow" }}> row </text> and{" "}
              <text style={{ color: "yellow" }}> column </text> number represents the exact number of boxes that need to be filled. <br />
              - Satisfy all row and column requirements to complete the puzzle.
            </span>
          </span>
        </p>
        <div className="game-layout">

          {/* Left: Instructions Card */}
          <div className="instructions-sidebar">
            <h2 className="sidebar-title">Controls</h2>
            <div className="instructions-card">
              <div className="instruction-row">
                <span className="key-cap">Left Click</span>
                <span>Pick up / place pieces.</span>
              </div>
              <div className="instruction-row">
                <span className="key-cap">R or Right Click</span>
                <span>Rotate piece clockwise.</span>
              </div>
              <div className="instruction-row mobile-controls-info">
                <span className="key-cap">For Mobile</span>
                <span>Drag to move. Multi-touch to rotate.</span>
              </div>
            </div>
          </div>

          {/* Center: Main Puzzle Grid Container */}
          <div className="grid-outer-wrapper">

            {/* Top row labels for columns */}
            <div className="col-labels-row" style={{ gridTemplateColumns: `repeat(${gridSize.cols}, 1fr)` }}>
              {colTargets.map((target, c) => {
                const satisfied = colSums[c] === target;
                return (
                  <div key={c} className={`label-cell col-label ${satisfied ? "satisfied" : ""}`}>
                    {target}
                  </div>
                );
              })}
            </div>

            {/* Grid rows with left row labels */}
            <div className="grid-and-row-labels">
              <div className="row-labels-column">
                {rowTargets.map((target, r) => {
                  const satisfied = rowSums[r] === target;
                  return (
                    <div key={r} className={`label-cell row-label ${satisfied ? "satisfied" : ""}`}>
                      {target}
                    </div>
                  );
                })}
              </div>

              {/* The interactive board */}
              <div className="grid-board-wrapper">
                {/* Complete outline effect */}
                {triggerSolvedAnimation && <div className="completion-outline-effect"></div>}

                <div
                  ref={gridRef}
                  className="grid-board"
                  style={{
                    gridTemplateRows: `repeat(${gridSize.rows}, 1fr)`,
                    gridTemplateColumns: `repeat(${gridSize.cols}, 1fr)`,
                  }}
                >
                  {Array.from({ length: gridSize.rows }).map((_, r) =>
                    Array.from({ length: gridSize.cols }).map((_, c) => (
                      <div key={`${r}-${c}`} className="grid-cell" />
                    ))
                  )}

                  {/* Render placed pieces */}
                  {placedPieces.map((piece) => {
                    if (draggedPiece?.id === piece.id) return null;

                    return (
                      <div
                        key={piece.id}
                        className="placed-piece-svg-wrapper"
                        style={{
                          position: "absolute",
                          left: `${piece.c * cellSize}px`,
                          top: `${piece.r * cellSize}px`,
                          width: `${piece.shape[0].length * cellSize}px`,
                          height: `${piece.shape.length * cellSize}px`,
                          zIndex: 10,
                          pointerEvents: "none",
                        }}
                      >
                        <PieceSVG
                          shape={piece.shape}
                          cellSize={cellSize}
                          color={piece.color}
                          rotation={0}
                          onClick={(e) => handlePlacedPieceClick(e, piece)}
                          onTouchStart={(e) => handlePlacedPieceTouchStart(e, piece)}
                        />
                      </div>
                    );
                  })}

                  {/* Render hover grid preview as overlay */}
                  {draggedPiece && hoverGridPos && (() => {
                    const placeable = canPlacePiece(
                      draggedPiece.shape,
                      hoverGridPos.r,
                      hoverGridPos.c,
                      draggedPiece.id
                    );
                    // Only draw preview if it is fully inside the grid.
                    const sRows = draggedPiece.shape.length;
                    const sCols = draggedPiece.shape[0].length;
                    const outOfBounds = (
                      hoverGridPos.r < 0 || hoverGridPos.r + sRows > gridSize.rows ||
                      hoverGridPos.c < 0 || hoverGridPos.c + sCols > gridSize.cols
                    );
                    if (outOfBounds) return null;

                    return (
                      <div
                        className="placed-piece-svg-wrapper preview-overlay"
                        style={{
                          position: "absolute",
                          left: `${hoverGridPos.c * cellSize}px`,
                          top: `${hoverGridPos.r * cellSize}px`,
                          width: `${sCols * cellSize}px`,
                          height: `${sRows * cellSize}px`,
                          zIndex: 8,
                          pointerEvents: "none",
                        }}
                      >
                        <PieceSVG
                          shape={draggedPiece.shape}
                          cellSize={cellSize}
                          color={placeable ? "white" : "#ff3b30"}
                          opacity={0.6}
                          rotation={0}
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Inline Victory Controls below the puzzle */}
            {showVictoryControls && (
              <div className="victory-controls-inline">
                <button className="play-again-btn" onClick={startNewGame}>
                  Play Again
                </button>
              </div>
            )}
          </div>

          {/* Right Sidebar: Inventory List (2 columns grid) */}
          <div className="inventory-sidebar">
            <h2 className="sidebar-title"></h2>

            <div className="inventory-grid">
              {inventory.map((piece) => {
                const isPlaced = placedPieces.some((p) => p.id === piece.id);
                const isDragging = draggedPiece?.id === piece.id;
                const isEmpty = isPlaced || isDragging;

                return (
                  <div
                    key={piece.id}
                    className={`inventory-item-card ${isEmpty ? "empty-item" : ""}`}
                    onClick={(e) => handleInventoryPieceClick(e, piece)}
                    onTouchStart={(e) => handleInventoryPieceTouchStart(e, piece)}
                  >
                    {!isEmpty && (
                      <PieceSVG
                        shape={piece.shape}
                        cellSize={Math.min(22, 60 / Math.max(piece.shape.length, piece.shape[0].length))}
                        color={piece.color}
                        rotation={0}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {inventory.length === 0 && !isSolved && (
              <div className="empty-inventory-message">All pieces placed!</div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Drag Representation */}
      {draggedPiece && (() => {
        const originalRows = draggedPiece.originalShape.length;
        const originalCols = draggedPiece.originalShape[0].length;
        return (
          <div
            className="floating-drag-piece"
            style={{
              position: "fixed",
              pointerEvents: "none",
              zIndex: 10000,
              left: `${mousePos.x - (originalCols * cellSize) / 2}px`,
              top: `${mousePos.y - (originalRows * cellSize) / 2}px`,
            }}
          >
            <PieceSVG
              shape={draggedPiece.originalShape}
              cellSize={cellSize}
              color={draggedPiece.color}
              rotation={draggedPiece.visualRotation}
            />
          </div>
        );
      })()}
    </div>
  );
}

export default OriginiumCircuitry;
