// Pure helpers for the Originium Circuitry puzzle.

// Rotate a 2D matrix clockwise.
export const rotateMatrix = (matrix) => {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const result = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      result[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return result;
};

export const rotateMatrixTimes = (matrix, times) => {
  let result = matrix;
  for (let i = 0; i < times; i++) {
    result = rotateMatrix(result);
  }
  return result;
};

// Available base shapes.
export const BASE_SHAPES = [
  { name: "Dot", shape: [[1]] },
  { name: "Domino", shape: [[1, 1]] },
  { name: "Tromino-I", shape: [[1, 1, 1]] },
  { name: "Tromino-L", shape: [[1, 0], [1, 1]] },
  { name: "Tetromino-O", shape: [[1, 1], [1, 1]] },
  { name: "Tetromino-T", shape: [[1, 1, 1], [0, 1, 0]] },
  { name: "Tetromino-L", shape: [[1, 0], [1, 0], [1, 1]] },
  { name: "Tetromino-Z", shape: [[1, 1, 0], [0, 1, 1]] },
];

// Unbiased Fisher-Yates shuffle.
export const shuffle = (arr) => {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const createEmptyGrid = (rows, cols) =>
  Array.from({ length: rows }, () => Array(cols).fill(0));

// Can `shape` be placed with its top-left corner at (row, col) on `grid`
// without leaving the board or overlapping an occupied cell?
export const canPlaceOnGrid = (shape, grid, row, col) => {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] !== 1) continue;
      const gridR = row + r;
      const gridC = col + c;
      if (gridR < 0 || gridR >= rows || gridC < 0 || gridC >= cols) return false;
      if (grid[gridR][gridC] === 1) return false;
    }
  }
  return true;
};

// Does `shape` at (row, col) overlap any already placed piece?
export const overlapsPlacedPieces = (shape, placedPieces, row, col, ignoreId) =>
  placedPieces.some((piece) => {
    if (piece.id === ignoreId) return false;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c] !== 1) continue;
        const relativeR = row + r - piece.r;
        const relativeC = col + c - piece.c;
        if (
          relativeR >= 0 &&
          relativeR < piece.shape.length &&
          relativeC >= 0 &&
          relativeC < piece.shape[0].length &&
          piece.shape[relativeR][relativeC] === 1
        ) {
          return true;
        }
      }
    }
    return false;
  });

// Render placed pieces into a 0/1 occupancy grid.
export const buildActiveGrid = (placedPieces, rows, cols) => {
  const grid = createEmptyGrid(rows, cols);
  placedPieces.forEach((piece) => {
    piece.shape.forEach((row, ri) => {
      row.forEach((cell, ci) => {
        if (cell !== 1) return;
        const r = piece.r + ri;
        const c = piece.c + ci;
        if (r >= 0 && r < rows && c >= 0 && c < cols) {
          grid[r][c] = 1;
        }
      });
    });
  });
  return grid;
};

// Row and column sums of a 0/1 grid.
export const sumGrid = (grid) => {
  const rowSums = grid.map((row) => row.reduce((sum, val) => sum + val, 0));
  const cols = grid[0]?.length ?? 0;
  const colSums = Array(cols).fill(0);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < grid.length; r++) {
      colSums[c] += grid[r][c];
    }
  }
  return { rowSums, colSums };
};

// Build a random puzzle: a set of non-overlapping pieces plus the
// row/column targets they satisfy.
export const createPuzzle = (rows, cols, minPieces = 3, maxPieces = 5) => {
  const grid = createEmptyGrid(rows, cols);
  const placed = [];

  const numPieces = minPieces + Math.floor(Math.random() * (maxPieces - minPieces + 1));
  let attempts = 0;

  while (placed.length < numPieces && attempts < 150) {
    attempts++;
    const basePiece = BASE_SHAPES[Math.floor(Math.random() * BASE_SHAPES.length)];
    const shape = rotateMatrixTimes(basePiece.shape, Math.floor(Math.random() * 4));

    const pRows = shape.length;
    const pCols = shape[0].length;
    const maxR = rows - pRows;
    const maxC = cols - pCols;

    if (maxR < 0 || maxC < 0) continue;

    const r = Math.floor(Math.random() * (maxR + 1));
    const c = Math.floor(Math.random() * (maxC + 1));

    if (!canPlaceOnGrid(shape, grid, r, c)) continue;

    for (let pr = 0; pr < pRows; pr++) {
      for (let pc = 0; pc < pCols; pc++) {
        if (shape[pr][pc] === 1) {
          grid[r + pr][c + pc] = 1;
        }
      }
    }

    placed.push({
      id: `piece_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      shape,
      r,
      c,
      color: "#8FC000",
      originalShape: shape,
      rotation: 0,
    });
  }

  // Shuffle inventory order (unbiased) so it is not insertion-ordered.
  const inventory = shuffle(
    placed.map((p) => ({
      id: p.id,
      shape: p.shape,
      color: p.color,
      originalShape: p.shape,
    }))
  );

  return { placed, inventory, ...sumGrid(grid) };
};
