import { BufferAttribute, BufferGeometry } from "three";

const COLS = 22;
const ROWS = 24;
const STEP = 1 / 120;
/** Pull of the longest links. They only keep big folds soft, so they get two passes a step. */
const FAR = 0.3;

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * One pasted sheet of paper. Every point starts glued to the wall. Pulling on
 * the paper stretches it, and points let go once the pull beats the glue.
 */
export class Sheet {
  readonly geometry = new BufferGeometry();
  readonly count = (COLS + 1) * (ROWS + 1);
  gone = false;
  asleep = true;

  private pos: Float32Array;
  private old: Float32Array;
  private home: Float32Array;
  private loose: Float32Array;
  private glue: Float32Array;
  private links: Uint16Array;
  private rest: Float32Array;
  private give: Float32Array;
  private faces: Uint16Array;
  private moving: Uint16Array;
  private weight: Float32Array;
  private long: Uint8Array;
  private looseCount = 0;
  private held: { index: number; dx: number; dy: number }[] = [];
  private target = { x: 0, y: 0, z: 0 };
  private hand = { x: 0, y: 0, z: 0 };
  private clock = Math.random() * 10;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly w: number,
    readonly h: number,
    turn: number,
    uv: { u0: number; v0: number; u1: number; v1: number },
  ) {
    const n = this.count;
    this.home = new Float32Array(n * 3);
    this.loose = new Float32Array(n);
    this.glue = new Float32Array(n);
    const uvs = new Float32Array(n * 2);
    const local = new Float32Array(n * 2);
    const faces: number[] = [];
    const links: number[] = [];
    const give: number[] = [];
    const at = (c: number, r: number) => r * (COLS + 1) + c;
    for (let r = 0; r <= ROWS; r++) {
      for (let c = 0; c <= COLS; c++) {
        const i = at(c, r);
        const px = (c / COLS - 0.5) * w;
        const py = (0.5 - r / ROWS) * h;
        this.home[i * 3] = x + px * Math.cos(turn) - py * Math.sin(turn);
        this.home[i * 3 + 1] = y + px * Math.sin(turn) + py * Math.cos(turn);
        this.home[i * 3 + 2] = 1.2;
        this.glue[i] = 0.035 + Math.random() * 0.05;
        uvs[i * 2] = uv.u0 + (uv.u1 - uv.u0) * (c / COLS);
        uvs[i * 2 + 1] = uv.v0 + (uv.v1 - uv.v0) * (1 - r / ROWS);
        local[i * 2] = c / COLS;
        local[i * 2 + 1] = 1 - r / ROWS;
        if (c < COLS && r < ROWS) {
          const [a, b, d, e] = [i, at(c + 1, r), at(c, r + 1), at(c + 1, r + 1)];
          if ((c + r) % 2) faces.push(a, d, b, b, d, e);
          else faces.push(a, d, e, a, e, b);
        }
        const link = (c2: number, r2: number, stiffness: number) => {
          if (c2 < 0 || c2 > COLS || r2 > ROWS) return;
          links.push(i, at(c2, r2));
          give.push(stiffness);
        };
        link(c + 1, r, 1);
        link(c, r + 1, 1);
        link(c + 1, r + 1, 0.8);
        link(c - 1, r + 1, 0.8);
        link(c + 2, r, 0.28);
        link(c, r + 2, 0.28);
        link(c + 5, r, FAR);
        link(c, r + 5, FAR);
      }
    }
    this.pos = this.home.slice();
    this.old = this.home.slice();
    this.links = new Uint16Array(links);
    this.give = new Float32Array(give);
    this.rest = new Float32Array(give.length);
    this.moving = new Uint16Array(give.length);
    this.weight = new Float32Array(give.length);
    this.long = Uint8Array.from(give, (pull) => Number(pull === FAR));
    for (let k = 0; k < give.length; k++) this.rest[k] = this.distance(links[k * 2], links[k * 2 + 1]);

    this.faces = new Uint16Array(faces);
    this.geometry.setIndex(new BufferAttribute(this.faces, 1));
    this.geometry.setAttribute("position", new BufferAttribute(this.pos, 3));
    this.geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
    this.geometry.setAttribute("local", new BufferAttribute(local, 2));
    this.geometry.setAttribute("loose", new BufferAttribute(this.loose, 1));
    this.geometry.computeVertexNormals();
  }

  private distance(a: number, b: number) {
    const p = this.home;
    return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1]);
  }

  get isHeld() {
    return this.held.length > 0;
  }

  get isOff() {
    return this.looseCount === this.count;
  }

  get isMostlyOff() {
    return this.looseCount > this.count * 0.5;
  }

  covers(x: number, y: number) {
    return !this.gone && Math.abs(x - this.x) < this.w / 2 && Math.abs(y - this.y) < this.h / 2;
  }

  private free(i: number) {
    if (this.loose[i]) return;
    this.loose[i] = 1;
    this.looseCount++;
  }

  /** Get a fingernail under the edge nearest to the pointer, or take hold of a loose part. */
  grab(x: number, y: number) {
    let best = 0;
    let bestScore = Infinity;
    for (let i = 0; i < this.count; i++) {
      const c = i % (COLS + 1);
      const r = Math.floor(i / (COLS + 1));
      const edge = c === 0 || c === COLS || r === 0 || r === ROWS;
      if (!edge && !this.loose[i]) continue;
      const score = Math.hypot(this.pos[i * 3] - x, this.pos[i * 3 + 1] - y);
      if (score < bestScore) [bestScore, best] = [score, i];
    }
    const [bx, by, bz] = this.pos.subarray(best * 3, best * 3 + 3);
    const reach = Math.min(this.w, this.h) * 0.16;
    this.held = [];
    for (let i = 0; i < this.count; i++) {
      const dx = this.pos[i * 3] - bx;
      const dy = this.pos[i * 3 + 1] - by;
      const d = Math.hypot(dx, dy);
      if (d < reach) this.free(i);
      if (d < reach * 0.45) this.held.push({ index: i, dx, dy });
    }
    this.hand = { x: bx, y: by, z: bz };
    this.target = { x: bx, y: by, z: bz + 26 };
    this.asleep = false;
    return { x: bx, y: by };
  }

  pull(x: number, y: number, z: number) {
    this.target = { x, y, z };
  }

  letGo() {
    this.held = [];
  }

  /** Let go after a full pull. Whatever glue still holds gives way, so no sheet is left hanging. */
  finish() {
    this.held = [];
    this.leaving = true;
  }
  private leaving = false;

  /** Loosen a corner, so it is clear the paper comes off. */
  loosenCorner(size: number) {
    const cx = this.home[COLS * 3];
    const cy = this.home[COLS * 3 + 1];
    for (let i = 0; i < this.count; i++) {
      const away = Math.abs(this.home[i * 3] - cx) + Math.abs(this.home[i * 3 + 1] - cy);
      if (away < size) this.free(i);
    }
    this.corner = true;
    this.asleep = false;
  }
  private corner = false;

  /** Put the sheet up, top to bottom. `t` runs from 0 to 1. */
  paste(t: number) {
    const arrive = smooth(Math.min(1, t / 0.35));
    const sweep = smooth(Math.max(0, (t - 0.25) / 0.75)) * 1.25;
    const radius = this.h * 0.34;
    const most = 1.15;
    for (let i = 0; i < this.count; i++) {
      const c = (i % (COLS + 1)) / COLS;
      const down = Math.floor(i / (COLS + 1)) / ROWS;
      const past = Math.max(0, down + c * 0.18 - sweep) * this.h;
      const bent = Math.min(past, radius * most);
      const beyond = past - bent;
      const angle = bent / radius;
      const along = radius * Math.sin(angle) + beyond * Math.cos(most);
      const out = radius * (1 - Math.cos(angle)) + beyond * Math.sin(most);
      this.pos[i * 3] = this.home[i * 3];
      this.pos[i * 3 + 1] = this.home[i * 3 + 1] + past - along + (1 - arrive) * this.h * 0.35;
      this.pos[i * 3 + 2] = this.home[i * 3 + 2] + out + (1 - arrive) * 620;
    }
    this.publish();
  }

  reset() {
    this.pos.set(this.home);
    this.old.set(this.home);
    this.loose.fill(0);
    this.looseCount = 0;
    this.held = [];
    this.gone = false;
    this.asleep = true;
    this.corner = false;
    this.leaving = false;
    this.geometry.getAttribute("loose").needsUpdate = true;
    this.publish();
  }

  advance(floor: number, passes: number) {
    if (this.asleep || this.gone) return;
    this.step(passes);
    this.step(passes);
    this.geometry.getAttribute("loose").needsUpdate = true;
    this.publish();
    if (this.isOff && !this.isHeld) {
      let top = -Infinity;
      for (let i = 0; i < this.count; i++) top = Math.max(top, this.pos[i * 3 + 1]);
      if (top < floor) this.gone = true;
    }
  }

  private step(passes: number) {
    const { pos, old, loose, home, links, rest, give, glue } = this;
    this.clock += STEP;
    const t = this.clock;
    const share = this.looseCount / this.count;
    const gravity = (this.isOff ? 2100 : 900) * STEP * STEP;

    for (let i = 0; i < this.count; i++) {
      const k = i * 3;
      if (!loose[i]) {
        pos[k] = old[k] = home[k];
        pos[k + 1] = old[k + 1] = home[k + 1];
        pos[k + 2] = old[k + 2] = home[k + 2];
        continue;
      }
      const drag = 0.982;
      const vx = (pos[k] - old[k]) * drag;
      const vy = (pos[k + 1] - old[k + 1]) * drag;
      const vz = (pos[k + 2] - old[k + 2]) * 0.965;
      old[k] = pos[k];
      old[k + 1] = pos[k + 1];
      old[k + 2] = pos[k + 2];
      const gust = Math.sin(t * 2.1 + home[k] * 0.012) * Math.sin(t * 3.7 + home[k + 1] * 0.015);
      const wind = this.isOff ? gust * 0.12 : 0.02 + gust * 0.035;
      const curl = this.corner && !this.isHeld && share < 0.4 ? 0.1 : 0;
      pos[k] += vx + (this.isOff ? gust * 0.05 : 0) - curl * 0.9;
      pos[k + 1] += vy - gravity - curl * 0.5;
      pos[k + 2] += vz + wind + curl;
    }

    const { hand, target } = this;
    if (this.isHeld) {
      hand.x += (target.x - hand.x) * 0.16;
      hand.y += (target.y - hand.y) * 0.16;
      hand.z += (target.z - hand.z) * 0.1;
    }
    const hold = () => {
      for (const { index, dx, dy } of this.held) {
        pos[index * 3] = hand.x + dx * 0.8;
        pos[index * 3 + 1] = hand.y + dy * 0.8;
        pos[index * 3 + 2] = hand.z;
      }
    };
    hold();

    // Links between two glued points can't move, so only the others are worked out.
    const { moving, weight } = this;
    let n = 0;
    let far = rest.length;
    for (let k = 0; k < rest.length; k++) {
      const both = loose[links[k * 2]] + loose[links[k * 2 + 1]];
      if (!both) continue;
      if (this.long[k]) moving[--far] = k;
      else moving[n++] = k;
      weight[k] = give[k] / both;
    }
    const tighten = (from: number, to: number) => {
      for (let m = from; m < to; m++) {
        const k = moving[m];
        const a = links[k * 2];
        const b = links[k * 2 + 1];
        const ax = a * 3;
        const bx = b * 3;
        const dx = pos[bx] - pos[ax];
        const dy = pos[bx + 1] - pos[ax + 1];
        const dz = pos[bx + 2] - pos[ax + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4;
        const fix = (1 - rest[k] / d) * weight[k];
        const la = fix * loose[a];
        const lb = fix * loose[b];
        pos[ax] += dx * la;
        pos[ax + 1] += dy * la;
        pos[ax + 2] += dz * la;
        pos[bx] -= dx * lb;
        pos[bx + 1] -= dy * lb;
        pos[bx + 2] -= dz * lb;
      }
    };
    for (let pass = 0; pass < passes; pass++) {
      tighten(0, n);
      if (pass === 0 || pass === passes >> 1) tighten(far, rest.length);
      hold();
    }

    // The more of it is off, the less the rest holds.
    const weaker = Math.max(0.12, 1 - share * 1.15);
    for (let m = 0; m < n; m++) {
      const k = moving[m];
      if (give[k] < 0.8) continue;
      const a = links[k * 2];
      const b = links[k * 2 + 1];
      if (loose[a] === loose[b]) continue;
      const i = a * 3;
      const j = b * 3;
      const d = Math.sqrt((pos[i] - pos[j]) ** 2 + (pos[i + 1] - pos[j + 1]) ** 2 + (pos[i + 2] - pos[j + 2]) ** 2);
      const stuck = loose[a] ? b : a;
      if (d / rest[k] - 1 > glue[stuck] * weaker) this.free(stuck);
    }
    if (this.leaving || share > 0.8 || (share > 0.6 && !this.isHeld)) {
      for (let i = 0; i < this.count; i++) if (Math.random() < 0.06) this.free(i);
    }

    for (let i = 0; i < this.count; i++) {
      const z = i * 3 + 2;
      if (loose[i] && pos[z] < 2.4) pos[z] = 2.4;
    }
  }

  /** Same result as computeVertexNormals, without its per-point objects. */
  private publish() {
    const { pos, faces } = this;
    const normals = this.geometry.getAttribute("normal").array;
    normals.fill(0);
    for (let f = 0; f < faces.length; f += 3) {
      const a = faces[f] * 3;
      const b = faces[f + 1] * 3;
      const c = faces[f + 2] * 3;
      const ux = pos[c] - pos[b];
      const uy = pos[c + 1] - pos[b + 1];
      const uz = pos[c + 2] - pos[b + 2];
      const vx = pos[a] - pos[b];
      const vy = pos[a + 1] - pos[b + 1];
      const vz = pos[a + 2] - pos[b + 2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      normals[a] += nx;
      normals[a + 1] += ny;
      normals[a + 2] += nz;
      normals[b] += nx;
      normals[b + 1] += ny;
      normals[b + 2] += nz;
      normals[c] += nx;
      normals[c + 1] += ny;
      normals[c + 2] += nz;
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.sqrt(normals[i] ** 2 + normals[i + 1] ** 2 + normals[i + 2] ** 2) || 1;
      normals[i] /= length;
      normals[i + 1] /= length;
      normals[i + 2] /= length;
    }
    this.geometry.getAttribute("position").needsUpdate = true;
    this.geometry.getAttribute("normal").needsUpdate = true;
  }
}
