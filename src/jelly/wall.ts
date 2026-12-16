// The wall far behind him: one plain colour with a word printed on it. When the theme changes, the new colour
// spreads out from behind him like something spilled, and the new word is already printed on it.
import gsap from 'gsap';
import { BLANK, FLAVOURS, linear, type FlavourName } from './flavours';
import type { V3 } from './molds';

/** A box on the screen, in CSS pixels. */
export interface Box { x: number; y: number; w: number; h: number }
export type Where = () => Box | null;
interface Print { tex: WebGLTexture; w: number; h: number; text: string; used: number }
interface World { milk: V3; ink: V3; word: Print | null; where: Where }
export interface Label { text: string; x: number; y: number }

const nowhere: Where = () => null;

export class Wall {
  static font = 'Bagel Fat One';
  private worlds: [World, World];
  private names: { print: Print; where: Where; gap: Where } | null = null;
  private prints = new Map<string, Print>(); private clock = 0;
  /** Where the newest world starts, how far it has got, and how hard its edge bends what it passes. */
  private wipe = { x: 0, y: 0, r: 99, ring: 0 };

  constructor(private gl: WebGL2RenderingContext) {
    const w = (): World => ({ milk: linear(BLANK), ink: linear(BLANK), word: null, where: nowhere });
    this.worlds = [w(), w()];
  }

  get moving() { return this.wipe.r < 99; }
  private next: (() => void) | null = null;

  /** Change the colour and the word. `from` is where on the wall it starts, `reach` how far it has to go. */
  turn(flavour: FlavourName, text: string, where: Where, tall: boolean, from: [number, number], reach: number, still: boolean) {
    const w = this.wipe;
    if (this.moving && !still) {
      if (!this.next) { gsap.killTweensOf(w); gsap.to(w, { r: Math.max(reach, w.r), ring: 0, duration: 0.14, ease: 'power1.in', onComplete: () => { w.r = 99; const go = this.next; this.next = null; go?.(); } }); }
      this.next = () => this.turn(flavour, text, where, tall, from, reach, still); return;
    }
    const f = FLAVOURS[flavour];
    this.worlds = [this.worlds[1], { milk: linear(f.milk), ink: linear(f.word), word: text.trim() ? this.print(text, tall) : null, where }];
    gsap.killTweensOf(w);
    if (still) { w.r = 99; w.ring = 0; return; }
    w.x = from[0]; w.y = from[1]; w.r = 0.2; w.ring = 1;
    gsap.to(w, { r: reach, duration: 0.85, ease: 'power2.inOut', onComplete: () => { w.r = 99; } });
    gsap.to(w, { ring: 0, duration: 0.3, delay: 0.55, ease: 'power1.in' });
  }

  private canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  private keep(key: string, c: HTMLCanvasElement, text: string): Print {
    const gl = this.gl, tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    const print = { tex, w: c.width, h: c.height, text, used: ++this.clock };
    this.prints.set(key, print);
    const busy = new Set([this.worlds[0].word, this.worlds[1].word, print]), old = [...this.prints].filter(([, p]) => !busy.has(p)).sort((a, b) => a[1].used - b[1].used);
    while (this.prints.size > 8 && old.length) { const [k, p] = old.shift()!; gl.deleteTexture(p.tex); this.prints.delete(k); }
    return print;
  }

  /** A word, as large as it is ever needed. Long names take two lines on a tall screen. */
  print(text: string, tall: boolean): Print {
    const key = `${text}|${tall}`, had = this.prints.get(key); if (had) { had.used = ++this.clock; return had; }
    const c = this.canvas(8, 8), g = c.getContext('2d')!, font = (px: number) => { g.font = `${px}px "${Wall.font}", system-ui, sans-serif`; };
    const lines = tall && text.length > 9 ? halves(text) : [text], leap = 0.86;
    const span = (t: string) => { const m = g.measureText(t); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; };
    font(200);
    const size = Math.min((200 * 2200) / Math.max(...lines.map(span), 1), 800); font(size);
    const pad = 20, all = lines.map((t) => g.measureText(t)), up = all[0].actualBoundingBoxAscent;
    c.width = Math.ceil(Math.max(...lines.map(span))) + pad * 2;
    c.height = Math.ceil(up + all[all.length - 1].actualBoundingBoxDescent + (lines.length - 1) * size * leap) + pad * 2;
    font(size); g.fillStyle = '#fff';
    lines.forEach((t, i) => g.fillText(t, (c.width - span(t)) / 2 + all[i].actualBoundingBoxLeft, pad + up + i * size * leap));
    return this.keep(key, c, text);
  }

  /** The long list of names, printed exactly where the page has laid it out. x is the left of each, y its baseline. `gap` is left blank. */
  list(labels: Label[], size: number, w: number, h: number, where: Where, gap: Where = nowhere) {
    const k = Math.min(2, 4000 / Math.max(w, h)), c = this.canvas(w * k, h * k), g = c.getContext('2d')!;
    g.scale(k, k); g.font = `${size}px "${Wall.font}", system-ui, sans-serif`; g.fillStyle = '#fff';
    for (const l of labels) g.fillText(l.text, l.x, l.y);
    if (this.names) { this.gl.deleteTexture(this.names.print.tex); this.prints.delete('names'); }
    const print = this.keep('names', c, 'names'); this.prints.delete('names');
    this.names = { print, where, gap };
  }

  /** Hand everything to the picture. `unit` is how many pixels one step along the wall covers. */
  show(u: Record<string, WebGLUniformLocation | null>, unit: number, W: number, H: number) {
    const gl = this.gl, [a, b] = this.worlds;
    const rect = (p: Print | null | undefined, where: Where | undefined) => {
      const box = p && where?.(); if (!p || !box || box.w < 1 || box.h < 1) return [0, 0, 1e-3, 1e-3, 1];
      const hw = Math.min(box.w, (box.h * p.w) / p.h) / 2 / unit;
      return [(box.x + box.w / 2 - W / 2) / unit, (H / 2 - box.y - box.h / 2) / unit, hw, (hw * p.h) / p.w, p.w / (2 * hw)];
    };
    const all = [rect(a.word, a.where), rect(b.word, b.where), rect(this.names?.print, this.names?.where)];
    [a.word, b.word, this.names?.print].forEach((p, i) => {
      gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, p?.tex ?? null); gl.uniform1i(u[`uW${i}`], 1 + i);
      const [x, y, hw, hh] = all[i]; gl.uniform4f(u[`uR${i}`], p ? x : 1e4, y, hw, hh);
    });
    gl.uniform3f(u.uD, all[0][4], all[1][4], all[2][4]);
    const g = this.names?.gap(); gl.uniform4f(u.uGap, g ? (g.x + g.w / 2 - W / 2) / unit : 1e4, g ? (H / 2 - g.y - g.h / 2) / unit : 0, g ? g.w / 2 / unit : 0, g ? g.h / 2 / unit : 0);
    gl.uniform3fv(u.uM0, a.milk); gl.uniform3fv(u.uI0, a.ink); gl.uniform3fv(u.uM1, b.milk); gl.uniform3fv(u.uI1, b.ink);
    const w = this.wipe; gl.uniform4f(u.uWipe, w.x, w.y, w.r, w.ring);
  }

  destroy() { gsap.killTweensOf(this.wipe); }
}

/** Break a name into two lines of about the same length. */
function halves(text: string) {
  const w = text.split(' '); let best = [text], n = Infinity;
  for (let i = 1; i < w.length; i++) { const two = [w.slice(0, i).join(' '), w.slice(i).join(' ')], long = Math.max(...two.map((t) => t.length)); if (long < n) { n = long; best = two; } }
  return best;
}
