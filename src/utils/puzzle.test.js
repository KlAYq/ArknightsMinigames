import {
  BASE_SHAPES,
  rotateMatrix,
  rotateMatrixTimes,
  shuffle,
  createEmptyGrid,
  canPlaceOnGrid,
  overlapsPlacedPieces,
  buildActiveGrid,
  sumGrid,
  createPuzzle,
} from "./puzzle";

const cellsOf = (shape) =>
  shape.reduce((sum, row) => sum + row.filter((c) => c === 1).length, 0);

describe("rotateMatrix", () => {
  test("rotates a non-square matrix clockwise", () => {
    expect(
      rotateMatrix([
        [1, 2, 3],
        [4, 5, 6],
      ])
    ).toEqual([
      [4, 1],
      [5, 2],
      [6, 3],
    ]);
  });

  test("four rotations return the original shape", () => {
    const shape = [
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    expect(rotateMatrixTimes(shape, 4)).toEqual(shape);
  });

  test("rotating zero times is a no-op", () => {
    const shape = [[1, 1]];
    expect(rotateMatrixTimes(shape, 0)).toEqual(shape);
  });
});

describe("canPlaceOnGrid", () => {
  const emptyGrid = createEmptyGrid(4, 4);

  test("allows a piece that fits on empty cells", () => {
    expect(canPlaceOnGrid([[1, 1]], emptyGrid, 0, 0)).toBe(true);
    expect(canPlaceOnGrid([[1, 1]], emptyGrid, 3, 2)).toBe(true);
  });

  test("rejects pieces that leave the board", () => {
    expect(canPlaceOnGrid([[1, 1]], emptyGrid, 0, 3)).toBe(false);
    expect(canPlaceOnGrid([[1], [1]], emptyGrid, 3, 0)).toBe(false);
    expect(canPlaceOnGrid([[1]], emptyGrid, -1, 0)).toBe(false);
    expect(canPlaceOnGrid([[1]], emptyGrid, 0, -1)).toBe(false);
  });

  test("rejects pieces overlapping an occupied cell", () => {
    const grid = createEmptyGrid(4, 4);
    grid[1][1] = 1;
    expect(canPlaceOnGrid([[1]], grid, 1, 1)).toBe(false);
    expect(canPlaceOnGrid([[1, 1]], grid, 1, 0)).toBe(false);
    // Zeroes in the shape are skipped, so leading padding is allowed...
    expect(canPlaceOnGrid([[0, 1]], grid, 0, 0)).toBe(true);
    // ...but a filled cell under the occupied position is still a collision.
    expect(canPlaceOnGrid([[0, 1]], grid, 1, 0)).toBe(false);
  });
});

describe("overlapsPlacedPieces", () => {
  const placed = [{ id: "a", shape: [[1, 1]], r: 0, c: 0 }];

  test("detects an overlap with a placed piece", () => {
    expect(overlapsPlacedPieces([[1]], placed, 0, 1)).toBe(true);
  });

  test("ignores non-overlapping placements", () => {
    expect(overlapsPlacedPieces([[1]], placed, 1, 0)).toBe(false);
  });

  test("skips the piece being moved", () => {
    expect(overlapsPlacedPieces([[1, 1]], placed, 0, 0, "a")).toBe(false);
  });

  test("is false when nothing is placed", () => {
    expect(overlapsPlacedPieces([[1, 1]], [], 0, 0)).toBe(false);
  });
});

describe("buildActiveGrid", () => {
  test("renders placed pieces into the occupancy grid", () => {
    const grid = buildActiveGrid(
      [{ id: "a", shape: [[1, 1]], r: 1, c: 1 }],
      3,
      3
    );
    expect(grid).toEqual([
      [0, 0, 0],
      [0, 1, 1],
      [0, 0, 0],
    ]);
  });

  test("clips pieces that extend past the board instead of throwing", () => {
    const grid = buildActiveGrid(
      [{ id: "a", shape: [[1, 1], [1, 1]], r: 1, c: 1 }],
      2,
      2
    );
    expect(grid).toEqual([
      [0, 0],
      [0, 1],
    ]);
  });

  test("returns a clean grid when no pieces are placed", () => {
    expect(buildActiveGrid([], 2, 3)).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ]);
  });
});

describe("sumGrid", () => {
  test("computes row and column sums", () => {
    const grid = [
      [1, 0, 1],
      [0, 1, 0],
      [1, 1, 0],
    ];
    expect(sumGrid(grid)).toEqual({ rowSums: [2, 1, 2], colSums: [2, 2, 1] });
  });

  test("handles an all-zero grid", () => {
    expect(sumGrid(createEmptyGrid(2, 2))).toEqual({
      rowSums: [0, 0],
      colSums: [0, 0],
    });
  });
});

describe("shuffle", () => {
  test("returns a permutation without mutating the input", () => {
    const input = [1, 2, 3, 4, 5];
    const copy = [...input];
    const result = shuffle(input);
    expect(input).toEqual(copy);
    expect([...result].sort()).toEqual([...input].sort());
  });
});

describe("createPuzzle", () => {
  // Deterministic stand-in for Math.random so puzzle generation is reproducible.
  const seededMathRandom = (seed) => {
    let state = seed;
    return () => {
      state = (state * 1664525 + 1013904223) % 4294967296;
      return state / 4294967296;
    };
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("generates between minPieces and maxPieces non-overlapping pieces", () => {
    for (let seed = 1; seed <= 25; seed++) {
      jest.spyOn(Math, "random").mockImplementation(seededMathRandom(seed));
      const { placed } = createPuzzle(6, 6, 3, 5);

      expect(placed.length).toBeGreaterThanOrEqual(3);
      expect(placed.length).toBeLessThanOrEqual(5);

      placed.forEach((piece, i) => {
        // Fully inside the board.
        expect(piece.r).toBeGreaterThanOrEqual(0);
        expect(piece.c).toBeGreaterThanOrEqual(0);
        expect(piece.r + piece.shape.length).toBeLessThanOrEqual(6);
        expect(piece.c + piece.shape[0].length).toBeLessThanOrEqual(6);

        // Does not collide with any earlier piece.
        const earlier = placed.slice(0, i);
        expect(overlapsPlacedPieces(piece.shape, earlier, piece.r, piece.c)).toBe(false);
      });
    }
  });

  test("row and column targets match the generated solution", () => {
    for (let seed = 1; seed <= 10; seed++) {
      jest.spyOn(Math, "random").mockImplementation(seededMathRandom(seed));
      const { placed, rowSums, colSums } = createPuzzle(7, 5, 3, 5);

      const grid = buildActiveGrid(placed, 7, 5);
      expect(rowSums).toEqual(grid.map((row) => row.reduce((a, b) => a + b, 0)));
      expect(colSums).toEqual(
        Array.from({ length: 5 }, (_, c) => grid.reduce((a, row) => a + row[c], 0))
      );

      // Every filled cell came from a piece, so the total matches the shapes.
      const totalCells = placed.reduce((sum, p) => sum + cellsOf(p.shape), 0);
      expect(rowSums.reduce((a, b) => a + b, 0)).toBe(totalCells);
    }
  });

  test("inventory is a permutation of the placed pieces", () => {
    jest.spyOn(Math, "random").mockImplementation(seededMathRandom(7));
    const { placed, inventory } = createPuzzle(6, 6, 3, 5);

    expect(inventory.map((p) => p.id).sort()).toEqual(placed.map((p) => p.id).sort());
    expect(inventory.every((p) => p.shape && p.color)).toBe(true);
  });

  test("only uses cells defined by BASE_SHAPES", () => {
    const allowed = new Set(BASE_SHAPES.map((s) => JSON.stringify(s.shape)));
    jest.spyOn(Math, "random").mockImplementation(seededMathRandom(3));

    for (let seed = 0; seed < 5; seed++) {
      const { placed } = createPuzzle(6, 6, 3, 5);
      placed.forEach((piece) => {
        const rotations = [0, 1, 2, 3].map((n) => JSON.stringify(rotateMatrixTimes(piece.originalShape, n)));
        expect(rotations.some((r) => allowed.has(r))).toBe(true);
      });
    }
  });

  test("does not hang or overflow on a 1x1 board", () => {
    jest.spyOn(Math, "random").mockImplementation(seededMathRandom(11));
    const { placed, rowSums, colSums } = createPuzzle(1, 1, 3, 5);
    expect(placed.length).toBeLessThanOrEqual(1);
    expect(rowSums).toEqual([placed.reduce((sum, p) => sum + cellsOf(p.shape), 0)]);
    expect(colSums).toEqual(rowSums);
  });
});
