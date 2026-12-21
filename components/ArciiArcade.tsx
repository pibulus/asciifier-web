// ===================================================================
// ARCII ARCADE - Native In-Terminal ASCII Games (Snake, Life, Tetris)
// ===================================================================
// Lives directly on the unified obsidian CRT glass — zero nested fake
// terminal windows, zero glossy Web2 buttons, zero emojis.

import { useEffect, useRef, useState } from "preact/hooks";
import { sounds } from "../utils/sounds.ts";
import {
  TuiAsciiSlider,
  TuiButton,
  TuiDivider,
  TuiSelect,
  type TuiSelectOption,
} from "./TuiPrimitives.tsx";

type GameType = "snake" | "life" | "tetris";

const LIFE_PRESETS: Record<
  "glider" | "pulsar" | "beacon" | "gosper",
  [number, number][]
> = {
  glider: [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
  pulsar: [
    [2, 4],
    [2, 5],
    [2, 6],
    [2, 10],
    [2, 11],
    [2, 12],
    [4, 2],
    [4, 7],
    [4, 9],
    [4, 14],
    [5, 2],
    [5, 7],
    [5, 9],
    [5, 14],
    [6, 2],
    [6, 7],
    [6, 9],
    [6, 14],
    [7, 4],
    [7, 5],
    [7, 6],
    [7, 10],
    [7, 11],
    [7, 12],
    [9, 4],
    [9, 5],
    [9, 6],
    [9, 10],
    [9, 11],
    [9, 12],
    [10, 2],
    [10, 7],
    [10, 9],
    [10, 14],
    [11, 2],
    [11, 7],
    [11, 9],
    [11, 14],
    [12, 2],
    [12, 7],
    [12, 9],
    [12, 14],
    [14, 4],
    [14, 5],
    [14, 6],
    [14, 10],
    [14, 11],
    [14, 12],
  ],
  beacon: [
    [1, 1],
    [1, 2],
    [2, 1],
    [2, 2],
    [3, 3],
    [3, 4],
    [4, 3],
    [4, 4],
  ],
  gosper: [
    [5, 1],
    [5, 2],
    [6, 1],
    [6, 2],
    [5, 11],
    [6, 11],
    [7, 11],
    [4, 12],
    [8, 12],
    [3, 13],
    [9, 13],
    [3, 14],
    [9, 14],
    [6, 15],
    [4, 16],
    [8, 16],
    [5, 17],
    [6, 17],
    [7, 17],
    [6, 18],
    [3, 21],
    [4, 21],
    [5, 21],
    [3, 22],
    [4, 22],
    [5, 22],
    [2, 23],
    [6, 23],
    [1, 25],
    [2, 25],
    [6, 25],
    [7, 25],
    [3, 35],
    [4, 35],
    [3, 36],
    [4, 36],
  ],
};

type SeedChoice = "glider" | "pulsar" | "beacon" | "gosper" | "random";

const SEED_OPTIONS: TuiSelectOption<SeedChoice>[] = [
  { value: "glider", label: "glider" },
  { value: "pulsar", label: "pulsar" },
  { value: "beacon", label: "beacon" },
  { value: "gosper", label: "glider gun" },
  { value: "random", label: "random" },
];

interface ArciiArcadeProps {
  blocked?: boolean;
}

export default function ArciiArcade({ blocked = false }: ArciiArcadeProps) {
  const [activeGame, setActiveGame] = useState<GameType>("snake");
  const [hudStat, setHudStat] = useState("score: 0");

  const selectGame = (game: GameType) => {
    sounds.click();
    setActiveGame(game);
  };

  return (
    <div class="flex-1 min-h-0 flex flex-col font-mono">
      {/* Single-Line In-Terminal Game Switcher + Live Stat */}
      <div
        class="shrink-0 border-b px-3 sm:px-5 py-1 flex items-center justify-between gap-2 text-[11px]"
        style="border-color: var(--crt-border-subtle); background: rgba(255, 255, 255, 0.015);"
      >
        <div
          class="flex items-center gap-1"
          role="tablist"
          aria-label="Arcade games"
        >
          {(
            [
              ["snake", "snake"],
              ["life", "life"],
              ["tetris", "tetris"],
            ] as const
          ).map(([id, label]) => {
            const active = activeGame === id;
            return (
              <button
                type="button"
                role="tab"
                aria-selected={active}
                key={id}
                onClick={() => selectGame(id)}
                onMouseEnter={() => sounds.hover()}
                class="tui-cmd px-2 py-1 min-h-[28px] rounded-[2px] font-bold lowercase transition-colors"
                style={active
                  ? "background: var(--crt-accent, #FF6B9D); color: #0A0B0F;"
                  : "background: transparent; color: var(--crt-ink-muted);"}
              >
                {active ? `▸ ${label}` : label}
              </button>
            );
          })}
        </div>

        <div
          class="text-[10px] sm:text-[11px] font-bold tabular-nums truncate"
          style="color: var(--crt-secondary, #FFB482);"
        >
          {hudStat}
        </div>
      </div>

      {/* Active Game Directly On The CRT Glass */}
      {activeGame === "snake"
        ? <SnakeGame blocked={blocked} onStat={setHudStat} />
        : activeGame === "life"
        ? <GameOfLife onStat={setHudStat} />
        : <TetrisGame blocked={blocked} onStat={setHudStat} />}
    </div>
  );
}

// ===================================================================
// SNAKE.TXT
// ===================================================================
function SnakeGame({
  blocked = false,
  onStat,
}: {
  blocked?: boolean;
  onStat: (s: string) => void;
}) {
  const COLS = 24;
  const ROWS = 14;
  const SPEED_MS = 135;

  const [snake, setSnake] = useState<{ x: number; y: number }[]>([]);
  const [direction, setDirection] = useState<{ x: number; y: number }>({
    x: 1,
    y: 0,
  });
  const [food, setFood] = useState<{ x: number; y: number }>({ x: 10, y: 7 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const directionRef = useRef(direction);
  directionRef.current = direction;

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("arcii-snake-highscore");
      if (stored) setHighScore(parseInt(stored, 10) || 0);
    }
  }, []);

  useEffect(() => {
    onStat(`score: ${score} · high: ${highScore}`);
  }, [score, highScore, onStat]);

  const spawnFood = (body: { x: number; y: number }[]) => {
    let next = { x: 0, y: 0 };
    let onBody = true;
    while (onBody) {
      next = {
        x: Math.floor(Math.random() * COLS),
        y: Math.floor(Math.random() * ROWS),
      };
      onBody = body.some((seg) => seg.x === next.x && seg.y === next.y);
    }
    setFood(next);
  };

  const startGame = () => {
    sounds.resume();
    sounds.click();
    const initial = [
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ];
    setSnake(initial);
    setDirection({ x: 1, y: 0 });
    setScore(0);
    spawnFood(initial);
    setIsGameOver(false);
    setIsPlaying(true);
  };

  const handleGameOver = () => {
    sounds.error();
    setIsGameOver(true);
    setIsPlaying(false);
  };

  const steer = (dir: { x: number; y: number }) => {
    sounds.resume();
    if (!isPlaying || isGameOver) return;
    const cur = directionRef.current;
    if (dir.x !== 0 && cur.x !== 0) return;
    if (dir.y !== 0 && cur.y !== 0) return;
    sounds.toggle();
    setDirection(dir);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (blocked) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" || target.isContentEditable)
      ) {
        return;
      }

      if (!isPlaying && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        startGame();
        return;
      }

      if (!isPlaying || isGameOver) return;
      const cur = directionRef.current;
      let next = cur;

      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          if (cur.y !== 1) next = { x: 0, y: -1 };
          e.preventDefault();
          break;
        case "ArrowDown":
        case "s":
        case "S":
          if (cur.y !== -1) next = { x: 0, y: 1 };
          e.preventDefault();
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          if (cur.x !== 1) next = { x: -1, y: 0 };
          e.preventDefault();
          break;
        case "ArrowRight":
        case "d":
        case "D":
          if (cur.x !== -1) next = { x: 1, y: 0 };
          e.preventDefault();
          break;
        default:
          return;
      }

      if (next.x !== cur.x || next.y !== cur.y) {
        sounds.toggle();
        setDirection(next);
      }
    };

    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [blocked, isPlaying, isGameOver]);

  useEffect(() => {
    if (!isPlaying || isGameOver) return;
    const timer = setInterval(() => {
      setSnake((prev) => {
        const head = prev[0];
        const cur = directionRef.current;
        const newHead = { x: head.x + cur.x, y: head.y + cur.y };

        if (
          newHead.x < 0 || newHead.x >= COLS ||
          newHead.y < 0 || newHead.y >= ROWS ||
          prev.some((seg) => seg.x === newHead.x && seg.y === newHead.y)
        ) {
          handleGameOver();
          return prev;
        }

        const next = [newHead, ...prev];
        if (newHead.x === food.x && newHead.y === food.y) {
          sounds.success();
          setScore((s) => {
            const ns = s + 10;
            if (ns > highScore) {
              setHighScore(ns);
              if (typeof window !== "undefined") {
                localStorage.setItem("arcii-snake-highscore", ns.toString());
              }
            }
            return ns;
          });
          spawnFood(prev);
        } else {
          next.pop();
        }
        return next;
      });
    }, SPEED_MS);
    return () => clearInterval(timer);
  }, [isPlaying, isGameOver, food, highScore]);

  const gridText = (() => {
    const g: string[][] = Array.from(
      { length: ROWS },
      () => Array(COLS).fill("·"),
    );
    snake.forEach((seg, idx) => {
      if (seg.y >= 0 && seg.y < ROWS && seg.x >= 0 && seg.x < COLS) {
        g[seg.y][seg.x] = idx === 0 ? "█" : "▓";
      }
    });
    if (food.y >= 0 && food.y < ROWS && food.x >= 0 && food.x < COLS) {
      g[food.y][food.x] = "@";
    }
    return g.map((r) => r.join(" ")).join("\n");
  })();

  return (
    <div class="flex-1 min-h-0 flex flex-col">
      {/* Main Arena Directly On CRT Glass */}
      <div class="flex-1 min-h-0 flex items-center justify-center p-3 overflow-hidden relative">
        {snake.length === 0
          ? (
            <div class="text-center space-y-3 max-w-xs">
              <pre
                class="text-xs sm:text-sm font-black tracking-widest"
                style="color: var(--crt-accent, #FF6B9D); text-shadow: 0 0 10px var(--crt-top-bar-glow);"
              >
{`╭──────────────────╮
│    SNAKE.TXT     │
╰──────────────────╯`}
              </pre>
              <p
                class="text-[11px] leading-relaxed"
                style="color: var(--crt-ink-muted);"
              >
                eat <span style="color: var(--crt-secondary);">@</span>{" "}
                · avoid walls · steer with wasd or arrows
              </p>
              <TuiButton size="sm" active onClick={startGame}>
                ▸ start snake
              </TuiButton>
            </div>
          )
          : (
            <div
              class="relative border rounded-[2px] px-2.5 py-2 overflow-hidden"
              style="border-color: var(--crt-border-subtle); background: rgba(0, 0, 0, 0.35);"
            >
              <pre
                class="ascii-display font-mono font-bold select-none leading-[1.15]"
                style="font-size: clamp(0.46rem, 2.1vw, 1rem); color: #2BFF88; text-shadow: 0 0 6px rgba(43, 255, 136, 0.35);"
              >
                {gridText}
              </pre>

              {isGameOver && (
                <div
                  class="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-center p-4"
                  style="background: rgba(10, 11, 15, 0.9);"
                >
                  <div
                    class="text-sm font-black tracking-widest uppercase"
                    style="color: var(--crt-accent);"
                  >
                    ── game over ──
                  </div>
                  <div
                    class="text-xs"
                    style="color: var(--crt-secondary);"
                  >
                    score: {score} · high: {highScore}
                  </div>
                  <TuiButton size="sm" active onClick={startGame}>
                    ▸ play again
                  </TuiButton>
                </div>
              )}
            </div>
          )}
      </div>

      {/* Compact Bottom Terminal Control Strip */}
      <div
        class="shrink-0 border-t px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
        style="border-color: var(--crt-border-subtle); background: rgba(10, 11, 15, 0.94);"
      >
        <div class="flex items-center gap-1">
          <TuiButton
            size="sm"
            framed
            disabled={!isPlaying}
            ariaLabel="Steer Left"
            onClick={() => steer({ x: -1, y: 0 })}
          >
            ◀
          </TuiButton>
          <TuiButton
            size="sm"
            framed
            disabled={!isPlaying}
            ariaLabel="Steer Up"
            onClick={() => steer({ x: 0, y: -1 })}
          >
            ▲
          </TuiButton>
          <TuiButton
            size="sm"
            framed
            disabled={!isPlaying}
            ariaLabel="Steer Down"
            onClick={() => steer({ x: 0, y: 1 })}
          >
            ▼
          </TuiButton>
          <TuiButton
            size="sm"
            framed
            disabled={!isPlaying}
            ariaLabel="Steer Right"
            onClick={() => steer({ x: 1, y: 0 })}
          >
            ▶
          </TuiButton>
        </div>

        <span
          class="hidden sm:inline text-[10px] opacity-55"
          style="color: var(--crt-ink-muted);"
        >
          wasd / arrows
        </span>

        <div class="flex items-center gap-1 ml-auto">
          {isPlaying
            ? (
              <TuiButton size="xs" tone="danger" onClick={handleGameOver}>
                quit
              </TuiButton>
            )
            : isGameOver
            ? (
              <TuiButton size="xs" active onClick={startGame}>
                ▸ retry
              </TuiButton>
            )
            : (
              <span
                class="text-[10px] opacity-55"
                style="color: var(--crt-ink-muted);"
              >
                [enter] start
              </span>
            )}
        </div>
      </div>
    </div>
  );
}

// ===================================================================
// TETRIS.TXT
// ===================================================================
const TETROMINOES = {
  I: { shape: [[1, 1, 1, 1]], char: "▒" },
  O: { shape: [[1, 1], [1, 1]], char: "█" },
  T: { shape: [[0, 1, 0], [1, 1, 1]], char: "▓" },
  S: { shape: [[0, 1, 1], [1, 1, 0]], char: "▞" },
  Z: { shape: [[1, 1, 0], [0, 1, 1]], char: "▚" },
  J: { shape: [[1, 0, 0], [1, 1, 1]], char: "▜" },
  L: { shape: [[0, 0, 1], [1, 1, 1]], char: "▛" },
};

type PieceType = keyof typeof TETROMINOES;
const PIECE_TYPES: PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

function TetrisGame({
  blocked = false,
  onStat,
}: {
  blocked?: boolean;
  onStat: (s: string) => void;
}) {
  const COLS = 10;
  const ROWS = 18;

  const [board, setBoard] = useState<string[][]>(() =>
    Array.from({ length: ROWS }, () => Array(COLS).fill("·"))
  );
  const [currentPiece, setCurrentPiece] = useState<
    { shape: number[][]; char: string; x: number; y: number } | null
  >(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const boardRef = useRef(board);
  boardRef.current = board;
  const pieceRef = useRef(currentPiece);
  pieceRef.current = currentPiece;

  useEffect(() => {
    onStat(`lvl: ${level} · lines: ${lines} · score: ${score}`);
  }, [level, lines, score, onStat]);

  const checkCollision = (
    piece: { shape: number[][]; x: number; y: number },
    ox: number,
    oy: number,
    b: string[][],
  ): boolean => {
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (!piece.shape[r][c]) continue;
        const tx = piece.x + c + ox;
        const ty = piece.y + r + oy;
        if (tx < 0 || tx >= COLS || ty >= ROWS) return true;
        if (ty >= 0 && b[ty][tx] !== "·") return true;
      }
    }
    return false;
  };

  const spawnPiece = (b: string[][]) => {
    const type = PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
    const proto = TETROMINOES[type];
    const next = {
      shape: proto.shape,
      char: proto.char,
      x: Math.floor((COLS - proto.shape[0].length) / 2),
      y: 0,
    };
    if (checkCollision(next, 0, 0, b)) {
      sounds.error();
      setIsGameOver(true);
      setIsPlaying(false);
      setCurrentPiece(null);
    } else {
      setCurrentPiece(next);
    }
  };

  const startGame = () => {
    sounds.resume();
    sounds.click();
    const clean = Array.from({ length: ROWS }, () => Array(COLS).fill("·"));
    setBoard(clean);
    setScore(0);
    setLines(0);
    setLevel(1);
    setIsGameOver(false);
    setIsPlaying(true);
    spawnPiece(clean);
  };

  const movePiece = (dx: number, dy: number) => {
    const piece = pieceRef.current;
    if (!piece || !isPlaying || isGameOver) return false;
    if (!checkCollision(piece, dx, dy, boardRef.current)) {
      setCurrentPiece({ ...piece, x: piece.x + dx, y: piece.y + dy });
      if (dx !== 0 || dy > 0) sounds.toggle();
      return true;
    }
    return false;
  };

  const rotatePiece = () => {
    const piece = pieceRef.current;
    if (!piece || !isPlaying || isGameOver) return;
    const N = piece.shape.length;
    const M = piece.shape[0].length;
    const rot: number[][] = Array.from({ length: M }, () => Array(N).fill(0));
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < M; c++) {
        rot[c][N - 1 - r] = piece.shape[r][c];
      }
    }
    const candidate = { ...piece, shape: rot };
    let ox = 0;
    if (checkCollision(candidate, 0, 0, boardRef.current)) {
      if (!checkCollision(candidate, -1, 0, boardRef.current)) ox = -1;
      else if (!checkCollision(candidate, 1, 0, boardRef.current)) ox = 1;
      else if (!checkCollision(candidate, -2, 0, boardRef.current)) ox = -2;
      else if (!checkCollision(candidate, 2, 0, boardRef.current)) ox = 2;
      else return;
    }
    sounds.click();
    setCurrentPiece({ ...candidate, x: candidate.x + ox });
  };

  const lockPiece = (
    piece: { shape: number[][]; char: string; x: number; y: number },
  ) => {
    const nextBoard = boardRef.current.map((r) => [...r]);
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (piece.shape[r][c]) {
          const ty = piece.y + r;
          if (ty >= 0 && ty < ROWS) nextBoard[ty][piece.x + c] = piece.char;
        }
      }
    }

    let cleared = 0;
    const kept = nextBoard.filter((row) => {
      const full = row.every((cell) => cell !== "·");
      if (full) cleared++;
      return !full;
    });
    while (kept.length < ROWS) kept.unshift(Array(COLS).fill("·"));

    if (cleared > 0) {
      sounds.success();
      setLines((prev) => {
        const total = prev + cleared;
        setLevel(Math.floor(total / 10) + 1);
        return total;
      });
      const pts = [0, 100, 300, 500, 800];
      setScore((s) => s + (pts[cleared] || 800) * level);
    }

    setBoard(kept);
    spawnPiece(kept);
  };

  const hardDrop = () => {
    const piece = pieceRef.current;
    if (!piece || !isPlaying || isGameOver) return;
    let dist = 0;
    while (!checkCollision(piece, 0, dist + 1, boardRef.current)) dist++;
    sounds.drop();
    lockPiece({ ...piece, y: piece.y + dist });
  };

  const handleQuit = () => {
    sounds.error();
    setIsGameOver(true);
    setIsPlaying(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (blocked) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" || target.isContentEditable)
      ) {
        return;
      }

      if (!isPlaying && e.key === "Enter") {
        e.preventDefault();
        startGame();
        return;
      }
      if (!isPlaying || isGameOver) return;

      switch (e.key) {
        case "ArrowLeft":
        case "a":
        case "A":
          movePiece(-1, 0);
          e.preventDefault();
          break;
        case "ArrowRight":
        case "d":
        case "D":
          movePiece(1, 0);
          e.preventDefault();
          break;
        case "ArrowDown":
        case "s":
        case "S":
          movePiece(0, 1);
          e.preventDefault();
          break;
        case "ArrowUp":
        case "w":
        case "W":
          rotatePiece();
          e.preventDefault();
          break;
        case " ":
          hardDrop();
          e.preventDefault();
          break;
      }
    };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [blocked, isPlaying, isGameOver]);

  useEffect(() => {
    if (!isPlaying || isGameOver) return;
    const speed = Math.max(85, 680 - (level - 1) * 65);
    const timer = setInterval(() => {
      const piece = pieceRef.current;
      if (!piece) return;
      if (!checkCollision(piece, 0, 1, boardRef.current)) {
        setCurrentPiece({ ...piece, y: piece.y + 1 });
      } else {
        lockPiece(piece);
      }
    }, speed);
    return () => clearInterval(timer);
  }, [isPlaying, isGameOver, level]);

  const renderedBoard = (() => {
    const copy = board.map((r) => [...r]);
    if (currentPiece) {
      for (let r = 0; r < currentPiece.shape.length; r++) {
        for (let c = 0; c < currentPiece.shape[r].length; c++) {
          if (currentPiece.shape[r][c]) {
            const ty = currentPiece.y + r;
            if (ty >= 0 && ty < ROWS) {
              copy[ty][currentPiece.x + c] = currentPiece.char;
            }
          }
        }
      }
    }
    return copy.map((r) => r.join(" ")).join("\n");
  })();

  return (
    <div class="flex-1 min-h-0 flex flex-col">
      <div class="flex-1 min-h-0 flex items-center justify-center p-2.5 overflow-hidden relative">
        {!isPlaying && !isGameOver
          ? (
            <div class="text-center space-y-3 max-w-xs">
              <pre
                class="text-xs sm:text-sm font-black tracking-widest"
                style="color: var(--crt-accent, #FF6B9D); text-shadow: 0 0 10px var(--crt-top-bar-glow);"
              >
{`╭──────────────────╮
│    TETRIS.TXT    │
╰──────────────────╯`}
              </pre>
              <p
                class="text-[11px] leading-relaxed"
                style="color: var(--crt-ink-muted);"
              >
                a/d steer · w rotate · space hard drop
              </p>
              <TuiButton size="sm" active onClick={startGame}>
                ▸ start tetris
              </TuiButton>
            </div>
          )
          : (
            <div
              class="relative border rounded-[2px] px-3 py-1.5 overflow-hidden"
              style="border-color: var(--crt-border-subtle); background: rgba(0, 0, 0, 0.35);"
            >
              <pre
                class="ascii-display font-mono font-bold select-none leading-[1.12]"
                style="font-size: clamp(0.68rem, 2.2vh, 1.05rem); color: var(--crt-cyan, #6EE7F9); text-shadow: 0 0 6px rgba(110, 231, 249, 0.32);"
              >
                {renderedBoard}
              </pre>

              {isGameOver && (
                <div
                  class="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-center p-4"
                  style="background: rgba(10, 11, 15, 0.9);"
                >
                  <div
                    class="text-sm font-black tracking-widest uppercase"
                    style="color: var(--crt-accent);"
                  >
                    ── stack overflow ──
                  </div>
                  <div
                    class="text-xs"
                    style="color: var(--crt-secondary);"
                  >
                    score: {score} · lines: {lines}
                  </div>
                  <TuiButton size="sm" active onClick={startGame}>
                    ▸ play again
                  </TuiButton>
                </div>
              )}
            </div>
          )}
      </div>

      {/* Compact Bottom Terminal Control Strip */}
      <div
        class="shrink-0 border-t px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
        style="border-color: var(--crt-border-subtle); background: rgba(10, 11, 15, 0.94);"
      >
        <div class="flex items-center gap-1">
          <TuiButton
            size="sm"
            framed
            disabled={!isPlaying}
            ariaLabel="Move Left"
            onClick={() => movePiece(-1, 0)}
          >
            ◀
          </TuiButton>
          <TuiButton
            size="sm"
            framed
            disabled={!isPlaying}
            ariaLabel="Soft Drop"
            onClick={() => movePiece(0, 1)}
          >
            ▼
          </TuiButton>
          <TuiButton
            size="sm"
            framed
            disabled={!isPlaying}
            ariaLabel="Move Right"
            onClick={() => movePiece(1, 0)}
          >
            ▶
          </TuiButton>
          <TuiDivider />
          <TuiButton
            size="xs"
            tone="accent"
            framed
            disabled={!isPlaying}
            onClick={rotatePiece}
          >
            rot
          </TuiButton>
          <TuiButton
            size="xs"
            tone="secondary"
            framed
            disabled={!isPlaying}
            onClick={hardDrop}
          >
            drop
          </TuiButton>
        </div>

        <div class="flex items-center gap-1 ml-auto">
          {isPlaying
            ? (
              <TuiButton size="xs" tone="danger" onClick={handleQuit}>
                quit
              </TuiButton>
            )
            : isGameOver
            ? (
              <TuiButton size="xs" active onClick={startGame}>
                ▸ retry
              </TuiButton>
            )
            : (
              <span
                class="text-[10px] opacity-55"
                style="color: var(--crt-ink-muted);"
              >
                [enter] start
              </span>
            )}
        </div>
      </div>
    </div>
  );
}

// ===================================================================
// CONWAY'S GAME OF LIFE (LIFE.TXT)
// ===================================================================
function GameOfLife({ onStat }: { onStat: (s: string) => void }) {
  const COLS = 32;
  const ROWS = 18;

  const [grid, setGrid] = useState<boolean[][]>(() =>
    Array.from({ length: ROWS }, () => Array(COLS).fill(false))
  );
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(140);
  const [generation, setGeneration] = useState(0);
  const [seed, setSeed] = useState<SeedChoice>("glider");

  const runningRef = useRef(isRunning);
  runningRef.current = isRunning;
  const gridRef = useRef(grid);
  gridRef.current = grid;

  useEffect(() => {
    onStat(`gen: ${generation} · ${isRunning ? "running" : "paused"}`);
  }, [generation, isRunning, onStat]);

  // Seed initial glider so the screen is immediately alive to inspect
  useEffect(() => {
    applySeed("glider", false);
  }, []);

  const toggleCell = (r: number, c: number) => {
    sounds.resume();
    sounds.toggle();
    setGrid((prev) =>
      prev.map((row, ri) =>
        row.map((val, ci) => (ri === r && ci === c ? !val : val))
      )
    );
  };

  const stepGen = () => {
    let changed = false;
    const cur = gridRef.current;
    const next = cur.map((row, r) =>
      row.map((cell, c) => {
        let n = 0;
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            if (i === 0 && j === 0) continue;
            if (cur[(r + i + ROWS) % ROWS][(c + j + COLS) % COLS]) n++;
          }
        }
        const alive = cell ? n === 2 || n === 3 : n === 3;
        if (alive !== cell) changed = true;
        return alive;
      })
    );

    if (!changed && runningRef.current) {
      setIsRunning(false);
    } else {
      setGrid(next);
      setGeneration((g) => g + 1);
    }
  };

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(stepGen, speed);
    return () => clearInterval(timer);
  }, [isRunning, speed]);

  const applySeed = (choice: SeedChoice, playSound = true) => {
    setSeed(choice);
    setIsRunning(false);
    setGeneration(0);
    if (playSound) sounds.success();

    if (choice === "random") {
      setGrid(
        Array.from(
          { length: ROWS },
          () => Array.from({ length: COLS }, () => Math.random() < 0.24),
        ),
      );
      return;
    }

    const next = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
    const coords = LIFE_PRESETS[choice];
    const maxR = Math.max(...coords.map(([r]) => r));
    const maxC = Math.max(...coords.map(([, c]) => c));
    const offR = Math.max(0, Math.floor((ROWS - maxR) / 2));
    const offC = Math.max(0, Math.floor((COLS - maxC) / 2));
    coords.forEach(([r, c]) => {
      const tr = (r + offR) % ROWS;
      const tc = (c + offC) % COLS;
      next[tr][tc] = true;
    });
    setGrid(next);
  };

  const handleClear = () => {
    setIsRunning(false);
    setGeneration(0);
    setGrid(Array.from({ length: ROWS }, () => Array(COLS).fill(false)));
  };

  return (
    <div class="flex-1 min-h-0 flex flex-col">
      {/* Interactive Phosphor Cell Grid Directly On CRT Glass */}
      <div class="flex-1 min-h-0 flex flex-col items-center justify-center p-2.5 overflow-auto custom-scrollbar gap-2">
        <div
          class="border rounded-[2px] p-1 grid gap-[1px]"
          style={`border-color: var(--crt-border-subtle); background: rgba(0, 0, 0, 0.45); grid-template-columns: repeat(${COLS}, minmax(0, 1fr));`}
        >
          {grid.map((row, r) =>
            row.map((cell, c) => (
              <button
                type="button"
                key={`${r}-${c}`}
                onClick={() => toggleCell(r, c)}
                aria-label={`Cell ${r},${c}`}
                class="w-[9px] h-[9px] sm:w-[13px] sm:h-[13px] transition-colors"
                style={cell
                  ? "background: #2BFF88; box-shadow: 0 0 5px rgba(43, 255, 136, 0.65);"
                  : "background: rgba(255, 255, 255, 0.04);"}
              />
            ))
          )}
        </div>
        <span
          class="text-[10px] opacity-55"
          style="color: var(--crt-ink-muted);"
        >
          tap cells to toggle · conway&apos;s cellular automaton
        </span>
      </div>

      {/* Compact Bottom Terminal Control Strip */}
      <div
        class="shrink-0 border-t px-3 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
        style="border-color: var(--crt-border-subtle); background: rgba(10, 11, 15, 0.94);"
      >
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <TuiButton
            size="xs"
            active={isRunning}
            framed={!isRunning}
            tone="accent"
            onClick={() => setIsRunning((r) => !r)}
          >
            {isRunning ? "▪ pause" : "▸ run"}
          </TuiButton>

          <TuiButton
            size="xs"
            disabled={isRunning}
            onClick={stepGen}
          >
            step
          </TuiButton>

          <TuiButton size="xs" onClick={handleClear}>
            clear
          </TuiButton>

          <TuiDivider />

          <TuiSelect
            label="seed"
            value={seed}
            options={SEED_OPTIONS}
            onChange={(val) => applySeed(val, true)}
            openUp
            menuTitle="SEED PATTERN"
          />
        </div>

        <TuiAsciiSlider
          label="ms"
          value={speed}
          min={60}
          max={400}
          step={20}
          blocks={6}
          onChange={setSpeed}
        />
      </div>
    </div>
  );
}
