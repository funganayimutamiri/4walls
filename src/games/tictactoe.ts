import { h, clear } from "../dom";
import { recordWin } from "../sim";
import { addLog, getState, update } from "../state";

type Cell = "" | "X" | "O";
interface BoardState {
  cells: Cell[];
  turn: "X" | "O";
  winner: "X" | "O" | "draw" | null;
  winLine: number[] | null;
}

const LINES: number[][] = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6],
];

let game: BoardState = newBoard();
let resolved = false;

function newBoard(): BoardState {
  return { cells: ["","","","","","","","",""], turn: "X", winner: null, winLine: null };
}

export function renderTicTacToe(root: HTMLElement): void {
  const s = getState();
  const playerName = s.player.name;
  const partnerName = s.partner.name;

  const wrap = h("div", { class: "panel col" }, [
    h("h2", { class: "h1" }, ["Tic-Tac-Toe"]),
    h("p", { class: "muted" }, [
      `${playerName} (X) vs ${partnerName} (O). Winning earns money and affection. Even a draw boosts mood — playing together matters.`,
    ]),
    h("div", { id: "ttt-status", class: "row", style: "justify-content:center;" }, [statusText()]),
    boardEl(),
    h("div", { class: "row", style: "justify-content:center;" }, [
      h("button", { class: "primary", onclick: () => { game = newBoard(); resolved = false; refresh(); } }, ["New game"]),
    ]),
  ]);
  root.appendChild(wrap);
}

function refresh(): void {
  const status = document.getElementById("ttt-status");
  const board = document.querySelector(".ttt");
  if (!status || !board) return;
  clear(status);
  status.appendChild(statusText());
  // Rebuild the board cells in place so we don't tear down the panel.
  clear(board);
  for (let i = 0; i < 9; i++) board.appendChild(cellEl(i));
}

function statusText(): HTMLElement {
  const s = getState();
  if (game.winner === "X") return h("b", {}, [`${s.player.name} wins!`]);
  if (game.winner === "O") return h("b", {}, [`${s.partner.name} wins.`]);
  if (game.winner === "draw") return h("b", {}, ["A draw — fun anyway."]);
  return h("span", {}, [game.turn === "X" ? `${s.player.name}'s turn (X)` : `${s.partner.name} is thinking…`]);
}

function boardEl(): HTMLElement {
  const board = h("div", { class: "ttt" }, []);
  for (let i = 0; i < 9; i++) board.appendChild(cellEl(i));
  return board;
}

function cellEl(i: number): HTMLElement {
  const c = game.cells[i] ?? "";
  const isWin = game.winLine?.includes(i);
  return h("div", {
    class: `cell ${c.toLowerCase()} ${isWin ? "win" : ""}`,
    onclick: () => onPlayerMove(i),
  }, [c]);
}

function onPlayerMove(i: number): void {
  if (game.winner || game.turn !== "X" || game.cells[i] !== "") return;
  game.cells[i] = "X";
  evaluate();
  refresh();
  if (game.winner) { settle(); return; }
  game.turn = "O";
  refresh();
  // Slight delay so the partner's move feels deliberate.
  setTimeout(() => { aiMove(); evaluate(); refresh(); if (game.winner) settle(); else { game.turn = "X"; refresh(); } }, 380);
}

function aiMove(): void {
  // The "partner" leans on personality. An ambitious partner plays to win
  // (minimax); a lazy or playful one picks a decent-but-imperfect move.
  const s = getState();
  const ambitious = s.partner.traits.includes("ambitious");
  const playful = s.partner.traits.includes("playful");
  const lazy = s.partner.traits.includes("lazy");

  let move: number;
  if (ambitious && !lazy) {
    move = bestMove("O");
  } else if (playful && Math.random() < 0.5) {
    move = randomMove();
  } else {
    // mild strategy: take a winning move if available, else block, else random.
    move = winningMove("O") ?? winningMove("X") ?? randomMove();
  }
  if (move >= 0) game.cells[move] = "O";
}

function randomMove(): number {
  const empties = game.cells
    .map((c, i) => (c === "" ? i : -1))
    .filter((x) => x >= 0);
  if (empties.length === 0) return -1;
  return empties[Math.floor(Math.random() * empties.length)]!;
}

function winningMove(p: "X" | "O"): number | null {
  for (const line of LINES) {
    const vals = line.map((i) => game.cells[i]);
    const empties = line.filter((_, idx) => vals[idx] === "");
    const owns = vals.filter((v) => v === p).length;
    if (owns === 2 && empties.length === 1) return empties[0]!;
  }
  return null;
}

function bestMove(p: "X" | "O"): number {
  let best = -Infinity, choice = -1;
  for (let i = 0; i < 9; i++) {
    if (game.cells[i] !== "") continue;
    game.cells[i] = p;
    const score = -minimax(p === "X" ? "O" : "X");
    game.cells[i] = "";
    if (score > best) { best = score; choice = i; }
  }
  return choice;
}

function minimax(turn: "X" | "O"): number {
  const w = winnerOf(game.cells);
  if (w === "O") return 1;
  if (w === "X") return -1;
  if (game.cells.every((c) => c !== "")) return 0;
  let best = -Infinity;
  for (let i = 0; i < 9; i++) {
    if (game.cells[i] !== "") continue;
    game.cells[i] = turn;
    const s = -minimax(turn === "X" ? "O" : "X");
    game.cells[i] = "";
    if (s > best) best = s;
  }
  return best;
}

function winnerOf(cells: Cell[]): "X" | "O" | null {
  for (const line of LINES) {
    const [a, b, c] = line;
    const v = cells[a!];
    if (v && v === cells[b!] && v === cells[c!]) return v;
  }
  return null;
}

function evaluate(): void {
  for (const line of LINES) {
    const [a, b, c] = line;
    const v = game.cells[a!];
    if (v && v === game.cells[b!] && v === game.cells[c!]) {
      game.winner = v as "X" | "O";
      game.winLine = line;
      return;
    }
  }
  if (game.cells.every((c) => c !== "")) game.winner = "draw";
}

function settle(): void {
  if (resolved) return;
  resolved = true;
  const s = getState();
  if (game.winner === "X") {
    recordWin(20, +6, `Won at tic-tac-toe vs ${s.partner.name}`);
  } else if (game.winner === "O") {
    update((d) => {
      d.relationship.affection = Math.min(100, d.relationship.affection + 3);
      addLog(d, `${d.partner.name} won the game. A good loss.`, "heart");
    });
  } else {
    update((d) => {
      d.relationship.affection = Math.min(100, d.relationship.affection + 2);
      addLog(d, "A friendly draw.", "heart");
    });
  }
}
