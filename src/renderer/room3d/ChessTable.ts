import * as T from "three";
import { Resources } from "./resources";
import { chessPiece } from "./ChessPieces";
import { GAME_TABLES } from "../../shared/gameTables";
import {
  chessSquare,
  chessTravel,
  CHESS_BOARD_TOP,
  CHESS_SQUARE,
  CHESS_TIMING,
} from "../../shared/chessMotion";
import type { ChessView } from "../../shared/chess";
const PIECE_SCALE = CHESS_SQUARE / 0.072;
type Piece = { square: string; type: string; color: string; group: T.Group };
function readFen(fen: string) {
  return fen
    .split(" ")[0]
    .split("/")
    .flatMap((row, rank) => {
      let file = 0;
      const out: { square: string; type: string; color: string }[] = [];
      for (const char of row) {
        if (/\d/.test(char)) file += Number(char);
        else {
          out.push({
            square: String.fromCharCode(97 + file) + (8 - rank),
            type: char.toLowerCase(),
            color: char === char.toUpperCase() ? "w" : "b",
          });
          file++;
        }
      }
      return out;
    });
}
export class ChessTable {
  private r = new Resources();
  readonly group = new T.Group();
  private pieces: Piece[] = [];
  private signature = "";
  private highlights = new T.Group();
  private selected?: string;
  private templates = new Map<string, T.Group>();
  private title: T.Sprite;
  // The sign only invites people in; it never hangs over a running game.
  setSign(visible: boolean) {
    this.title.visible = visible;
  }
  constructor(scene: T.Scene) {
    const r = this.r,
      t = GAME_TABLES.chess;
    scene.add(this.group);
    this.group.position.set(t.x, 0, t.z);
    for (const color of ["w", "b"])
      for (const type of ["p", "r", "n", "b", "q", "k"]) {
        const model = chessPiece(r, type, color);
        r.batch(model);
        this.templates.set(color + type, model);
      }
    const wood = r.material("#6a4630", 0.42),
      dark = r.material("#2f211a", 0.5),
      brass = r.material("#b8935a", 0.35, 0.75);
    const side = t.half * 2;
    r.box(this.group, 0, 0.785, 0, side, 0.054, side, wood, 0.02);
    r.box(this.group, 0, 0.74, 0, side - 0.12, 0.05, side - 0.12, dark, 0);
    // Turned pedestal on a cross base: knees and feet have room underneath.
    const column = new T.Mesh(
      r.keep(
        new T.LatheGeometry(
          [
            [0.09, 0],
            [0.095, 0.03],
            [0.055, 0.08],
            [0.042, 0.2],
            [0.062, 0.34],
            [0.046, 0.46],
            [0.05, 0.58],
            [0.1, 0.65],
          ].map(([x, y]) => new T.Vector2(x, y)),
          24,
        ),
      ),
      wood,
    );
    column.position.y = 0.07;
    column.castShadow = column.receiveShadow = true;
    this.group.add(column);
    const ring = new T.Mesh(
      r.keep(new T.TorusGeometry(0.05, 0.007, 8, 24)),
      brass,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.29;
    this.group.add(ring);
    for (const angle of [0, Math.PI / 2]) {
      const foot = r.box(this.group, 0, 0.045, 0, 0.56, 0.05, 0.07, dark, 0);
      foot.rotation.y = angle + Math.PI / 4;
    }
    const frame = CHESS_SQUARE * 8 + 0.05;
    r.box(this.group, 0, 0.82, 0, frame, 0.02, frame, dark, 0);
    r.box(
      this.group,
      0,
      0.8215,
      0,
      frame - 0.032,
      0.02,
      frame - 0.032,
      brass,
      0,
    );
    for (let file = 0; file < 8; file++)
      for (let rank = 0; rank < 8; rank++)
        r.box(
          this.group,
          (file - 3.5) * CHESS_SQUARE,
          CHESS_BOARD_TOP - 0.002,
          (rank - 3.5) * CHESS_SQUARE,
          CHESS_SQUARE,
          0.004,
          CHESS_SQUARE,
          (file + rank) % 2 ? "#40584f" : "#dccfae",
          0,
        );
    r.batch(this.group);
    this.group.add(this.highlights);
    this.title = r.label("Xadrez", "#e4d7ad", 256, 64);
    this.title.position.set(0, 1.62, 0);
    this.title.scale.set(0.42, 0.105, 1);
    this.group.add(this.title);
  }
  select(square: string | undefined) {
    this.selected = square;
  }
  update(s: ChessView | undefined, clock: number) {
    if (!s) return;
    const last = s.last,
      age = last ? (clock - last.at) / 1000 : 10,
      animated = !!last && age < CHESS_TIMING.drop + 0.02,
      fen = animated ? last.before : s.fen,
      signature = fen;
    if (signature !== this.signature) {
      this.signature = signature;
      for (const p of this.pieces) p.group.removeFromParent();
      this.pieces = readFen(fen).map((p) => {
        const group = this.templates.get(p.color + p.type)!.clone(true);
        group.scale.setScalar(PIECE_SCALE);
        this.group.add(group);
        return { ...p, group };
      });
    }
    for (const p of this.pieces) {
      const target = chessSquare(p.square);
      p.group.position.set(
        target.x - this.group.position.x,
        CHESS_BOARD_TOP,
        target.z - this.group.position.z,
      );
      p.group.rotation.set(0, p.color === "w" ? 0 : Math.PI, 0);
      p.group.visible = true;
      if (animated && last) {
        const travel = chessTravel(last, clock);
        if (p.square === last.from) {
          p.group.position.set(
            travel.x - this.group.position.x,
            travel.y,
            travel.z - this.group.position.z,
          );
        }
        if (
          last.captured &&
          (p.square === last.to ||
            (last.flags.includes("e") &&
              p.square === last.to[0] + last.from[1])) &&
          travel.p > 0.66
        ) {
          p.group.position.y -= Math.min(0.19, (travel.p - 0.66) * 0.55);
          p.group.visible = travel.p < 0.95;
        }
        if (last.flags.includes("k") || last.flags.includes("q")) {
          const rank = last.from[1],
            rookFrom = last.flags.includes("k") ? "h" + rank : "a" + rank,
            rookTo = last.flags.includes("k") ? "f" + rank : "d" + rank;
          if (p.square === rookFrom) {
            const to = chessSquare(rookTo);
            p.group.position.x =
              T.MathUtils.lerp(target.x, to.x, travel.p) -
              this.group.position.x;
          }
        }
      }
    }
    const markSig = JSON.stringify([s.revision, this.selected]);
    if (this.highlights.userData.signature !== markSig) {
      this.highlights.userData.signature = markSig;
      for (const child of this.highlights.children) {
        (child as T.Mesh).geometry.dispose();
      }
      this.highlights.clear();
      for (const square of [
        this.selected,
        ...s.moves.filter((m) => m.from === this.selected).map((m) => m.to),
      ].filter(Boolean) as string[]) {
        const p = chessSquare(square),
          mesh = new T.Mesh(
            square === this.selected
              ? new T.RingGeometry(0.021, 0.027, 28)
              : new T.CircleGeometry(0.009, 20),
            this.r.material(square === this.selected ? "#edcb75" : "#82d9ad"),
          );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(
          p.x - this.group.position.x,
          CHESS_BOARD_TOP + 0.0015,
          p.z - this.group.position.z,
        );
        this.highlights.add(mesh);
      }
    }
  }
  pick(ray: T.Raycaster) {
    const point = ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), -CHESS_BOARD_TOP),
      new T.Vector3(),
    );
    if (!point) return;
    const file = Math.floor((point.x - GAME_TABLES.chess.x) / CHESS_SQUARE + 4),
      rank = 7 - Math.floor((point.z - GAME_TABLES.chess.z) / CHESS_SQUARE + 4);
    return file >= 0 && file < 8 && rank >= 0 && rank < 8
      ? String.fromCharCode(97 + file) + (rank + 1)
      : undefined;
  }
  dispose() {
    this.r.dispose();
    for (const child of this.highlights.children)
      (child as T.Mesh).geometry.dispose();
    this.group.removeFromParent();
  }
}
