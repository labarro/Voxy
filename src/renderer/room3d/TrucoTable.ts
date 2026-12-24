import * as T from "three";
import { GAME_TABLES, tableSeat } from "../../shared/gameTables";
import { type TrucoView, manilha } from "../../shared/truco";
import { Resources } from "./resources";
import { CARD_SIZE, CardDeck } from "./CardDeck";
import { cardSpot, CARD_TIMING, playedCard } from "../../shared/cardMotion";
export class TrucoTable {
  private r = new Resources();
  readonly group = new T.Group();
  private cards = new T.Group();
  private deck: CardDeck;
  private signature = "";
  private badge: T.Sprite;
  private board: T.Sprite;
  private boardCanvas = document.createElement("canvas");
  private boardTexture: T.CanvasTexture;
  private handCards: T.Mesh[] = [];
  private played: {
    mesh: T.Mesh;
    seat: number;
    trick: number;
    order: number;
    at: number;
  }[] = [];
  private fans: { group: T.Group; seat: number }[] = [];
  constructor(scene: T.Scene) {
    const r = this.r,
      t = GAME_TABLES.truco;
    this.group.position.set(t.x, 0, t.z);
    scene.add(this.group);
    const side = t.half * 2,
      wood = r.material("#5b3a28", 0.42),
      dark = r.material("#2f211a", 0.5),
      brass = r.material("#b8935a", 0.35, 0.75),
      felt = r.material("#1f5f52", 0.96);
    r.box(this.group, 0, 0.75, 0, side, 0.11, side, wood, 0.04);
    r.box(this.group, 0, 0.8, 0, side - 0.15, 0.018, side - 0.15, brass, 0);
    r.box(this.group, 0, 0.802, 0, side - 0.17, 0.02, side - 0.17, felt, 0);
    const leg = t.half - 0.09;
    for (const x of [-leg, leg])
      for (const z of [-leg, leg]) {
        r.cylinder(this.group, x, 0.36, z, 0.042, 0.026, 0.68, "#5b3a28");
        r.cylinder(this.group, x, 0.05, z, 0.03, 0.026, 0.09, "#b39964");
      }
    for (const [w, d, x, z] of [
      [leg * 2, 0.04, 0, leg],
      [leg * 2, 0.04, 0, -leg],
      [0.04, leg * 2, leg, 0],
      [0.04, leg * 2, -leg, 0],
    ])
      r.box(this.group, x, 0.66, z, w, 0.08, d, dark, 0);
    this.deck = new CardDeck(r);
    this.group.add(this.cards);
    for (let i = 0; i < 10; i++) {
      const card = this.deck.mesh();
      card.rotation.set(-Math.PI / 2, 0, Math.sin(i * 7) * 0.025);
      card.position.set(0.09, 0.814 + i * 0.0026, 0);
      this.group.add(card);
    }
    this.badge = r.label("TRUCO!", "#f9d588", 512, 112);
    this.badge.position.set(0, 1.7, 0);
    this.badge.visible = false;
    this.group.add(this.badge);
    this.boardCanvas.width = 512;
    this.boardCanvas.height = 160;
    this.boardTexture = r.keep(new T.CanvasTexture(this.boardCanvas));
    this.boardTexture.colorSpace = T.SRGBColorSpace;

    this.board = new T.Sprite(
      r.keep(
        new T.SpriteMaterial({ map: this.boardTexture, depthWrite: false }),
      ),
    );
    this.board.position.set(0, 1.98, 0);
    this.board.scale.set(0.72, 0.225, 1);
    this.group.add(this.board);
  }
  // Players read the score in the HUD; the floating board is for onlookers.
  setSign(visible: boolean) {
    this.board.visible = visible;
  }
  // Cards fan out from the thumb, pivoting around their lower edge.
  private fanCard(i: number, count: number) {
    const angle = (i - (count - 1) / 2) * -0.24,
      reach = CARD_SIZE.height * 0.62;
    return {
      x: -Math.sin(angle) * reach,
      y: Math.cos(angle) * reach - reach,
      z: 0.004 * i,
      angle,
    };
  }
  private rebuild(s: TrucoView, self: string) {
    this.cards.clear();
    this.handCards = [];
    this.played = [];
    this.fans = [];
    const own = s.players.indexOf(self);
    for (let seat = 0; seat < 4; seat++) {
      if (!s.players[seat]) continue;
      const fan = new T.Group();
      fan.userData.seat = seat;
      this.cards.add(fan);
      this.fans.push({ group: fan, seat });
      const visible =
        seat === own
          ? s.hand
          : own >= 0 && seat === (own + 2) % 4
            ? s.partnerHand
            : undefined;
      for (let i = 0; i < s.counts[seat]; i++) {
        const card = this.deck.mesh(visible?.[i]);
        const place = this.fanCard(i, s.counts[seat]);
        card.position.set(place.x, place.y, place.z);
        card.rotation.z = place.angle;
        fan.add(card);
        if (seat === own) {
          card.userData.cardIndex = i;
          this.handCards.push(card);
        }
      }
    }
    if (s.vira) {
      const vira = this.deck.mesh(s.vira);
      vira.rotation.x = -Math.PI / 2;
      vira.position.set(-0.09, 0.815, 0);
      this.cards.add(vira);
    }
    s.played.forEach((trick, trickIndex) =>
      trick.forEach((play, order) => {
        const card = this.deck.mesh(play.card);
        card.userData.playSequence = play.sequence;
        this.cards.add(card);
        this.played.push({
          mesh: card,
          seat: play.seat,
          trick: trickIndex,
          order,
          at: play.at,
        });
      }),
    );
    const c = this.boardCanvas.getContext("2d")!;
    c.clearRect(0, 0, 512, 160);
    c.fillStyle = "#172c30";
    c.beginPath();
    c.roundRect(0, 0, 512, 160, 18);
    c.fill();
    c.textAlign = "center";
    c.fillStyle = "#edddb2";
    c.font = "600 26px system-ui";
    c.fillText(`Dupla 1   ${s.scores[0]} : ${s.scores[1]}   Dupla 2`, 256, 43);
    c.font = "22px system-ui";
    c.fillText(
      s.vira
        ? `Manilhas: ${manilha(s.vira)} · Mão vale ${s.value}`
        : "Truco Paulista · quatro lugares",
      256,
      85,
    );
    c.fillStyle = "#c0dbd7";
    c.font = "20px system-ui";
    c.fillText(
      s.paused
        ? "Aguardando reconexão"
        : s.phase === "waiting"
          ? `${s.players.filter(Boolean).length}/4 participantes`
          : `Vaza ${s.trick + 1} · Assento ${s.turn + 1}`,
      256,
      127,
    );
    this.boardTexture.needsUpdate = true;
  }
  update(
    s: TrucoView | undefined,
    self: string,
    clock: number,
    hand: (seat: number, index: number) => T.Vector3 | undefined,
  ) {
    if (!s) return;
    const signature = JSON.stringify([s.revision, s.hand, s.partnerHand]);
    if (signature !== this.signature) {
      this.signature = signature;
      this.rebuild(s, self);
    }
    const t = GAME_TABLES.truco;
    for (const fan of this.fans) {
      const seat = tableSeat("truco", fan.seat),
        palm = hand(fan.seat, 1),
        // The palm supports the lower corner; the fan rises in front of it.
        offset = new T.Vector3(-0.045, 0.095, 0.012).applyAxisAngle(
          new T.Vector3(0, 1, 0),
          seat.yaw,
        );
      fan.group.visible = !!palm;
      if (!palm) continue;
      fan.group.position.copy(palm).add(offset).sub(this.group.position);
      fan.group.rotation.set(-0.4, seat.yaw + Math.PI, 0, "YXZ");
      if (s.partnerHand && fan.seat === (s.players.indexOf(self) + 2) % 4)
        fan.group.rotation.set(-Math.PI / 2, 0, 0);
      if (s.phase === "dealing" && s.animation) {
        const age = (clock - s.animation.at) / 1000;
        fan.group.updateWorldMatrix(true, false);
        for (let i = 0; i < fan.group.children.length; i++) {
          const card = fan.group.children[i],
            progress = T.MathUtils.clamp(
              (age - 0.4 - (((fan.seat - s.mano + 4) % 4) + i * 4) * 0.22) /
                0.32,
              0,
              1,
            );
          const source = fan.group.worldToLocal(
              new T.Vector3(t.x + 0.09, 0.85, t.z),
            ),
            place = this.fanCard(i, s.counts[fan.seat]),
            target = new T.Vector3(place.x, place.y, place.z);
          card.visible = progress > 0;
          card.position.lerpVectors(source, target, progress);
          card.position.y += Math.sin(progress * Math.PI) * 0.14;
        }
      }
    }
    for (const play of this.played) {
      const yaw = tableSeat("truco", play.seat).yaw + Math.PI,
        spot = cardSpot(play.seat, play.trick),
        card = playedCard(play.seat, play.trick, (clock - play.at) / 1000);
      play.mesh.position.set(card.x, card.y, card.z).sub(this.group.position);
      play.mesh.position.y = Math.max(
        play.mesh.position.y,
        spot.y + play.order * 0.0004,
      );
      // Upright while it leaves the fan, flat (and slightly askew) on the felt.
      play.mesh.rotation.set(
        T.MathUtils.lerp(-0.4, -Math.PI / 2, Math.min(1, card.t * 1.25)),
        yaw,
        Math.sin(play.seat * 5 + play.trick * 3) * 0.09 * card.t,
        "YXZ",
      );
    }
    const a = s.animation,
      age = a ? (clock - a.at) / 1000 : 10;
    this.badge.visible = !!a && a.type === "raise" && age < 2;
    this.badge.scale.setScalar(
      1 + Math.sin(Math.min(1, age / 0.2) * Math.PI) * 0.08,
    );
    if (a?.type === "raise" && this.badge.userData.value !== a.value) {
      this.badge.material.dispose();
      this.badge.removeFromParent();
      this.badge = this.r.label(
        a.value === 3 ? "TRUCO!" : `${a.value}!`,
        "#f9d588",
        512,
        112,
      );
      this.badge.userData.value = a.value;
      this.badge.position.set(0, 1.7, 0);
      this.group.add(this.badge);
    }
  }
  pick(ray: T.Raycaster) {
    return ray.intersectObjects(this.handCards, false)[0]?.object.userData
      .cardIndex as number | undefined;
  }
  dispose() {
    this.r.dispose();
    this.group.removeFromParent();
  }
}
