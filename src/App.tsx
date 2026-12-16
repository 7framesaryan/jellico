import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Goo, jelly } from './goo';
import { intro } from './intro';
import { castMold } from './jelly/bake';
import { CORE, MAX_HELPERS, Stage, type Spot } from './jelly/engine';
import { FLAVOURS } from './jelly/flavours';
import { moldFor } from './jelly/molds';
import { sound } from './jelly/sound';
import type { Box, Label } from './jelly/wall';
import { article, PARADE, roleFor, spoken, type Role } from './roles';
import { signUp, type Outcome } from './signup';
import { smoothWheel } from './wheel';

gsap.registerPlugin(useGSAP, SplitText);

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const HIMSELF: Role = { word: 'Jellico', mold: 'ball', flavour: 'strawberry' };
/** Who he splits into for the big job, and what each of them does there. */
const TEAM = [['Designer', 'draws the pages'], ['Writer', 'writes the menu'], ['Coder', 'builds the site'], ['Marketer', 'tells the town']]
  .map(([word, doing], i) => ({ id: `t${i}`, doing, role: PARADE.find((r) => r.word === word)! }));
const STEPS = [
  ['Give him the whole job.', 'Say it in one line, the way you would to a friend.'],
  ['He splits into a team.', 'A designer, a writer, a coder and a marketer come off him, and all work at the same time.'],
  ['They melt back into one.', 'You get one finished job from one agent. There is nobody to chase.'],
];

interface Piece { id: string; role: Role }
const part = (name: string) => document.querySelector<HTMLElement>(name);
const boxOf = (el: Element | null): Box | null => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const picked1 = () => part('.names [aria-pressed=true]');
const spotOf = (el: Element | null): Spot | null => { const b = boxOf(el); return b && { x: b.x + b.w / 2, y: b.y + b.h / 2, wide: Math.min(b.w, b.h) }; };
/** Him, small, for the tab: in whatever colour he is now. */
const badge = (c: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M33 4c17-1 27 11 27 28 0 18-11 28-28 28C14 60 4 49 4 32 4 15 16 5 33 4z" fill="${c}"/><path d="M15 19c4-6 10-8 17-8" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85"/><ellipse cx="23" cy="32" rx="5" ry="7"/><ellipse cx="42" cy="32" rx="5" ry="7"/><circle cx="21.6" cy="29" r="2" fill="#fff"/><circle cx="40.6" cy="29" r="2" fill="#fff"/></svg>`)}`;
const heroWall = () => boxOf(part('.hero .wall')), getWall = () => boxOf(part('.get .wall'));

export function App() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), bead = useRef<HTMLSpanElement>(null);
  const stage = useRef<Stage | null>(null), turn = useRef(-1), over = useRef(false), rolled = useRef(0);
  const [open, setOpen] = useState(false), [broken, setBroken] = useState(false), [loud, setLoud] = useState(false), [auto, setAuto] = useState(() => !still());
  const [scene, setScene] = useState(0), [step, setStep] = useState(0), [out, setOut] = useState(false), [whole, setWhole] = useState(true), [redrawn, setRedrawn] = useState(0);
  const [typed, setTyped] = useState(''), [role, setRole] = useState(HIMSELF), [pieces, setPieces] = useState<Piece[]>([]), [picked, setPicked] = useState<string | null>(null), [taught, setTaught] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | 'sending' | null>(null);
  const now = useRef(role); now.current = role;

  // ---------------------------------------------------------------- where everybody belongs, worked out afresh every frame
  const place = useCallback(() => {
    const s = stage.current; if (!s) return;
    const H = innerHeight, tops = ['.who', '.team', '.get'].map((n) => part(n)!.getBoundingClientRect().top);
    // how far down the page we are, counted in scenes: each begins as it comes up over the bottom edge
    const at = tops.reduce((a, t) => a + gsap.utils.clamp(0, 1, (H * 0.96 - t) / (H * 0.9)), 0), from = Math.min(Math.floor(at), 2), k = gsap.parseEase('sine.inOut')(at - from);
    const spots = [spotOf(part('.hero .spot')), spotOf(picked1() ?? part('.names')), spotOf(part('.team .spot')), spotOf(part('.get .spot'))];
    const names = part('.names')!, big = parseFloat(getComputedStyle(names).fontSize); if (spots[1]) spots[1] = { ...spots[1], y: spots[1].y - big * 0.95, wide: Math.max(128, big * 2.9) }; // he looks over the top of his name
    const a = spots[from], b = spots[from + 1]; if (!a || !b) return;
    s.place(CORE, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, wide: a.wide + (b.wide - a.wide) * k });
    document.querySelectorAll<HTMLElement>('.team .mate').forEach((m, i) => { const p = spotOf(m); if (p) s.place(`t${i}`, { ...p, z: 0.5 }); });
    const yard = part('.hero .room')!.getBoundingClientRect(); s.yard = at < 0.3 ? { left: 6, top: yard.top, right: innerWidth - 6, bottom: yard.bottom } : { left: 0, top: 0, right: innerWidth, bottom: 9e3 };
    setScene(Math.round(at));
    const t = part('.team')!.getBoundingClientRect(), p = -t.top / Math.max(1, t.height - H); setStep(p < 0.24 ? 0 : p < 0.72 ? 1 : 2);
  }, []);

  /** Print the long list of names on the wall, exactly over the buttons that carry them. */
  const printNames = useCallback(() => {
    const s = stage.current, list = part('.names'); if (!s || !list) return;
    const size = parseFloat(getComputedStyle(list).fontSize), pad = size * 0.4, r = list.getBoundingClientRect(), g = document.createElement('canvas').getContext('2d')!, range = document.createRange();
    g.font = `${size}px "Bagel Fat One"`; const up = g.measureText('H').fontBoundingBoxAscent;
    const labels = [...list.querySelectorAll('button')].map((b): Label => { range.selectNodeContents(b); const q = range.getBoundingClientRect(); return { text: b.textContent!, x: q.left - r.left + pad, y: q.top - r.top + pad + up }; });
    s.list(labels, size, r.width + pad * 2, r.height + pad * 2, () => { const b = boxOf(part('.names')); return b && { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }; }, () => boxOf(picked1()));
  }, []);

  // ---------------------------------------------------------------- him
  const tap = useRef<(id: string) => void>(() => {});
  useEffect(() => {
    let gone = false, s: Stage | null = null; const ctl = new AbortController();
    const hurry = (e: KeyboardEvent) => { if (e.key === 'Escape') ctl.abort(); };
    addEventListener('keydown', hurry); history.scrollRestoration = 'manual';
    void (async () => {
      await document.fonts.load('200px "Bagel Fat One"', 'Jellico').catch(() => {});
      if (gone) return;
      const straight = still() || !!part(location.hash || '#none');
      try {
        let placing = straight;
        s = stage.current = new Stage(canvas.current!, {
          frame: () => { if (placing) place(); },
          tap: (id) => tap.current(id),
          pinch: (id) => { setPieces((p) => [...p, { id, role: now.current }]); setPicked(id); setTyped(''); setTaught((n) => Math.max(n, 1)); },
          broken: (e) => { console.error(e); setBroken(true); ctl.abort(); },
          returned: (id) => void s!.absorb(id).then(() => { setPieces((p) => p.filter((x) => x.id !== id)); setPicked((k) => (k === id ? null : k)); setTyped(''); }),
        });
        printNames();
        if (straight) { place(); s.rest(); }
        else {
          scrollTo(0, 0);
          await intro(s, ctl.signal); if (gone) return;
          // from the middle of the screen down to his place, while a drop of him flies up and becomes the navigation
          const was = s.core.size * s.core.part; placing = true; place(); s.locked = false;
          if (ctl.signal.aborted) s.rest();
          else {
            const spot = spotOf(part('.hero .spot'))!, nav = spotOf(part('.nav'))!;
            gsap.fromTo(s.core, { part: was / (spot.wide / 2 / s.unit) }, { part: 1, duration: 0.7, ease: 'back.out(1.6)', overwrite: 'auto' });
            s.land(); gsap.delayedCall(0.06, () => void s!.toss(nav.x, nav.y, 54, 0.42));
          }
        }
      } catch (e) { console.error(e); setBroken(true); }
      if (!gone) setOpen(true);
    })();
    return () => { gone = true; ctl.abort(); removeEventListener('keydown', hurry); s?.destroy(); stage.current = null; };
  }, [place, printNames]);

  useEffect(() => {
    const again = new ResizeObserver(printNames); again.observe(part('.names')!);
    const restart = () => { printNames(); setRedrawn((n) => n + 1); }; // the graphics card dropped everything; print it all again
    addEventListener('jellico:again', restart);
    return () => { again.disconnect(); removeEventListener('jellico:again', restart); };
  }, [printNames]);

  // the page drags him, and the navigation, along a little
  useEffect(() => {
    if (!open) return;
    const calm = still(), off = calm ? () => {} : smoothWheel();
    let y = scrollY; const f = () => { const d = gsap.utils.clamp(-120, 120, scrollY - y); y = scrollY; rolled.current = performance.now(); if (!calm) jelly.sag(-d * 0.75); stage.current?.drag(calm ? 0 : d * 0.0026); };
    addEventListener('scroll', f, { passive: true }); return () => { off(); removeEventListener('scroll', f); };
  }, [open]);

  // ---------------------------------------------------------------- the page arrives around him
  useLayoutEffect(() => { if (open) document.documentElement.classList.add('open'); if (open && location.hash) part(location.hash)?.scrollIntoView(); }, [open]);
  useGSAP((_c, safe) => {
    if (!open || still() || part(location.hash || '#none')) return;
    const { chars } = SplitText.create('.hero h1', { type: 'words,chars' }); gsap.set('.nav', { opacity: 0 });
    gsap.timeline()
      .from(chars, { yPercent: 130, scaleY: 0.2, opacity: 0, duration: 0.85, ease: 'elastic.out(1,0.65)', stagger: { each: 0.011, from: 'center' }, transformOrigin: '50% 100%' }, 0.2)
      .from('.hero .sub', { y: 26, opacity: 0, duration: 0.5, ease: 'power3.out' }, 0.46)
      // the drop lands and spreads out; for a moment it is still the colour he is
      .set('.nav', { opacity: 1 }, 0.42).from('.nav', { scaleX: 0.075, duration: 0.85, ease: 'elastic.out(1,0.62)' }, 0.42)
      .from('.nav', { scaleY: 0.72, duration: 0.7, ease: 'elastic.out(1.1,0.5)' }, 0.42)
      .from('.nav', { '--raw': 1, duration: 0.5, ease: 'power1.inOut' }, 0.42)
      .from('.nav > :not(.goo)', { opacity: 0, duration: 0.25 }, 0.64)
      .call(() => jelly.shake(part('.nav'), 160), [], 0.56)
      .from('.hero .ask', { y: 150, scaleX: 0.5, duration: 0.85, ease: 'elastic.out(1,0.7)' }, 0.44)
      .call(() => jelly.shake(part('.ask'), 160), [], 0.66)
      .from('.hero .hint, .knobs', { opacity: 0, duration: 0.4 }, 0.95);
    // letters squash when you run over them
    const squash = safe!((e: Event) => { const c = e.currentTarget as Element; gsap.timeline().to(c, { scaleY: 0.66, scaleX: 1.2, duration: 0.09, transformOrigin: '50% 100%', overwrite: true }).to(c, { scaleY: 1, scaleX: 1, duration: 1, ease: 'elastic.out(1.1,0.4)' }); });
    chars.forEach((c) => c.addEventListener('pointerenter', squash));
    return () => chars.forEach((c) => c.removeEventListener('pointerenter', squash));
  }, { dependencies: [open], scope: root });

  // ---------------------------------------------------------------- the theme, and what he is in it
  const about = pieces.find((p) => p.id === picked)?.role;
  const world = scene < 2 ? { flavour: role.flavour, word: (about ?? role).word, mold: role.mold } : scene === 2 ? { flavour: 'ice' as const, word: '', mold: 'ball' } : { flavour: 'strawberry' as const, word: 'Jellico', mold: 'ball' };
  useEffect(() => {
    if (!open) return;
    stage.current?.theme(world.flavour, world.word, scene === 3 ? getWall : heroWall);
    const r = document.documentElement.style, c = FLAVOURS[world.flavour];
    for (const k of ['milk', 'ink', 'jelly', 'word'] as const) r.setProperty(`--${k}`, c[k]);
    part('meta[name=theme-color]')?.setAttribute('content', c.milk); part('link[rel=icon]')?.setAttribute('href', badge(c.jelly));
  }, [open, world.flavour, world.word, scene === 3, redrawn]); // eslint-disable-line -- the last scene has its own wall
  useEffect(() => { if (open) void stage.current?.become(CORE, moldFor(world.mold), world.flavour); }, [open, world.mold, world.flavour]);

  /** Turn him, or the piece that is picked, into something. */
  const be = useCallback((r: Role, who: string | null = null) => {
    if (!who) { setRole(r); const i = PARADE.indexOf(r); if (i >= 0) turn.current = i; return; }
    setTaught(2); void stage.current?.become(who, moldFor(r.mold), r.flavour); setPieces((p) => p.map((x) => (x.id === who ? { ...x, role: r } : x)));
  }, []);
  const next = useCallback((who: string | null = null) => {
    turn.current = (turn.current + 1) % PARADE.length; be(PARADE[turn.current], who);
    const then = PARADE[(turn.current + 1) % PARADE.length]; void castMold(moldFor(then.mold)); // have the next one ready
    setTimeout(() => stage.current?.ready(then.word), 1600);
  }, [be]);

  tap.current = (id) => {
    const s = stage.current; if (!s || !open) return;
    s.hopUp(id);
    if (id.startsWith('t')) return;
    if (id === CORE) { if (!picked && scene < 2) { setTyped(''); next(); } setPicked(null); } else if (picked === id) { setTyped(''); next(id); } else { setPicked(id); setTyped(''); }
  };

  // he tries things on by himself, unless somebody is typing or playing with him
  useEffect(() => {
    if (!auto || !open || typed || pieces.length || scene > 1) return;
    let t = 0; const go = () => { const s = stage.current; if (s && !document.hidden && s.idleFor > 2.5 && !over.current) next(); t = window.setTimeout(go, 3300); };
    t = window.setTimeout(go, turn.current < 0 ? 1500 : 2200);
    return () => clearTimeout(t);
  }, [auto, open, typed, pieces.length, scene, next]);

  // down among the names he has to be one of them
  useEffect(() => { if (scene === 1 && !PARADE.includes(now.current)) { setTyped(''); be(PARADE.find((r) => r.mold === now.current.mold) ?? PARADE[Math.max(turn.current, 0)]); } }, [scene, be]);

  // and becomes what is typed, as it is typed
  useEffect(() => {
    if (!typed.trim()) return;
    const t = setTimeout(() => { const r = roleFor(typed, now.current.flavour); if (r) be(r, picked); }, 240);
    return () => clearTimeout(t);
  }, [typed, be]); // eslint-disable-line -- picking another piece must not retype the last word onto it

  const together = useCallback(async () => { setPicked(null); setTyped(''); await stage.current?.gather(); setPieces([]); }, []);
  useEffect(() => { if (scene > 0 && pieces.length) void together(); }, [scene]); // eslint-disable-line -- pieces stay where they were pulled off

  // ---------------------------------------------------------------- the big job: out they go, and home again
  const troupe = useRef({ want: false, is: false, busy: false, leaving: false });
  useEffect(() => {
    const t = troupe.current; t.want = open && scene === 2 && step === 1;
    if (t.leaving && !t.want) stage.current?.halt(); // called back half way
    void (async () => {
      if (t.busy) return; t.busy = true;
      try {
        while (t.want !== t.is) {
          const s = stage.current; if (!s) break;
          if (t.want) {
            if (s.helpers) await s.gather();
            setOut(true); setWhole(false); t.leaving = true; await s.split(TEAM.map(({ id, role: r }) => ({ id, mold: moldFor(r.mold), flavour: r.flavour }))); t.leaving = false;
            if (t.want) for (const m of TEAM) s.work(m.id, true);
            t.is = true;
          } else { setOut(false); await s.gather(); t.is = false; if (!t.want) { s.cheer(); setWhole(true); } }
        }
      } finally { t.busy = false; }
    })();
  }, [open, scene, step]);

  // he looks up at what he has been asked
  useEffect(() => { if (!open || scene !== 2 || step !== 0) return; const s = stage.current; s?.lookAt([0.05, 0.85]); return () => s?.lookAt(null); }, [open, scene, step]);

  // ---------------------------------------------------------------- the bubble inside the navigation
  const slide = useCallback((to: Element | null) => {
    const b = bead.current; if (!b) return;
    if (!to) { gsap.to(b, { opacity: 0, scale: 0.6, duration: 0.25, overwrite: 'auto' }); return; }
    const el = to as HTMLElement, l = el.offsetLeft, r = l + el.offsetWidth, hidden = +gsap.getProperty(b, 'opacity') < 0.1, right = l > +gsap.getProperty(b, '--l').toString().replace('px', '');
    if (hidden) gsap.set(b, { '--l': `${l}px`, '--r': `${r}px` });
    // the front edge goes first and the back edge snaps after it
    const fast = { duration: 0.28, ease: 'power3.out' }, slow = { duration: 0.7, ease: 'elastic.out(1,0.6)', delay: 0.04 };
    gsap.to(b, { opacity: 1, scale: 1, duration: 0.2, overwrite: true });
    gsap.to(b, { '--r': `${r}px`, ...(right ? fast : slow) }); gsap.to(b, { '--l': `${l}px`, ...(right ? slow : fast) });
  }, []);
  const here = () => root.current!.querySelector('.nav [aria-current]');
  useEffect(() => { slide(here()); }, [scene, open, slide]);

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, email = String(new FormData(form).get('email') ?? '').trim();
    setOutcome('sending'); const r = await signUp(email, role.word); setOutcome(r);
    if (r === 'sent') { stage.current?.cheer(); form.reset(); }
  };

  const eg = spoken(about ?? (role === HIMSELF ? PARADE[0] : role)), given = typed.trim();
  const label = `Make ${picked ? 'this one' : 'him'} ${/^\s*(a|an|the)\s/i.test(typed) ? '' : article(given || eg)}`;
  const hint = broken ? '' : taught === 0 ? 'Pull hard and a piece comes off.' : taught === 1 && pieces.length ? 'Change this one, or drop it back on him.' : '';
  const told = role.does ? role : PARADE[0];

  return (
    <div ref={root} className={broken ? 'broken' : undefined}>
      <canvas ref={canvas} className="set" aria-hidden="true" />
      {pieces.map((p) => (
        <button key={p.id} className="plate" ref={(el) => { stage.current?.tag(p.id, el); }} aria-pressed={picked === p.id} onClick={() => tap.current(p.id)}><b key={p.role.word}>{p.role.word}</b></button>
      ))}
      {out && TEAM.map((m, i) => (
        <p key={m.id} className="plate mate" ref={(el) => { stage.current?.tag(m.id, el); }}><b style={{ animationDelay: `${0.55 + i * 0.09}s` }}>{m.role.word}<span>{m.doing}</span></b></p>
      ))}

      <header className="nav" onPointerLeave={() => slide(here())}>
        <Goo />
        <a className="logo" href="#be">Jellico</a>
        <nav aria-label="On this page">
          <span ref={bead} className="bead" />
          <a href="#who" aria-current={scene === 1 || undefined} onPointerEnter={(e) => slide(e.currentTarget)} onFocus={(e) => slide(e.currentTarget)}>Who he can be</a>
          <a href="#team" aria-current={scene === 2 || undefined} onPointerEnter={(e) => slide(e.currentTarget)} onFocus={(e) => slide(e.currentTarget)}>How he splits</a>
        </nav>
        <a className="cta" href="#get"><Goo dark /><span>Get Jellico</span></a>
      </header>

      <main>
        <section className="hero" id="be">
          <div className="say">
            <h1>What do you want your agent to be?</h1>
            <p className="sub">Jellico is one AI agent that turns into whoever you need. For a big job, he splits into a whole team.</p>
            {broken && <p>This browser can’t draw him. He needs WebGL 2, which any recent Chrome, Edge, Safari or Firefox has.</p>}
          </div>
          <div className="room"><i className="wall" /><i className="spot" /></div>
          <div className="press">
            <p className="hint">{hint}</p>
            <form className="ask" onSubmit={(e) => { e.preventDefault(); stage.current?.hopUp(picked ?? CORE); }}>
              <Goo dark />
              <div className="line">
                <label htmlFor="role">{label}</label>
                <input id="role" value={typed} placeholder={eg} maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go"
                  onChange={(e) => { setTyped(e.target.value); stage.current?.tick(); }} onFocus={() => stage.current?.attend(true)} onBlur={() => stage.current?.attend(false)} />
              </div>
              {pieces.length > 0 && <button type="button" className="fat quiet" onClick={() => void together()}>Merge</button>}
              <button type="button" className="fat" onClick={() => { setTyped(''); next(picked); }}>Swap</button>
            </form>
          </div>
          <div className="knobs">
            <button onClick={() => setAuto((a) => !a)} aria-label={auto ? 'Hold still' : 'Carry on changing'} title={auto ? 'Hold still' : 'Carry on changing'}><svg viewBox="0 0 24 24"><path d={auto ? 'M8 6v12M16 6v12' : 'M8.5 6.2v11.6L18 12z'} /></svg></button>
            <button onClick={() => { sound.set(!loud); setLoud(!loud); }} aria-label={loud ? 'Turn sound off' : 'Turn sound on'} title={loud ? 'Turn sound off' : 'Turn sound on'}><svg viewBox="0 0 24 24"><path d={`M4 9.8v4.4h3.4L12 18V6L7.4 9.8z${loud ? 'M15.4 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4' : 'M16 10l4 4M20 10l-4 4'}`} /></svg></button>
          </div>
        </section>

        <section className="who" id="who">
          <h2>One agent instead of sixteen.</h2>
          <ul className="names" onPointerEnter={() => { over.current = true; }} onPointerLeave={() => { over.current = false; }}>
            {PARADE.map((r) => <li key={r.word}><button aria-pressed={r === told} onPointerMove={(e) => { if (e.pointerType === 'mouse' && scene === 1 && r !== role && performance.now() - rolled.current > 160) { setTyped(''); be(r); } }} onClick={() => { setTyped(''); be(r); stage.current?.hopUp(); }}>{r.word}</button></li>)}
          </ul>
          <p className="does" key={told.word}>As {article(spoken(told))} <b>{spoken(told)}</b>, he {told.does}</p>
          <p className="more">Need somebody else? <a href="#be" onClick={() => setTimeout(() => document.getElementById('role')?.focus({ preventScroll: true }), 700)}>Type it in</a> and he will have a go.</p>
        </section>

        <section className="team" id="team">
          <div className="hold">
            <div className="tale">
              <h2><span>Too big for one?</span> <span>He splits.</span></h2>
              <ol>{STEPS.map(([title, text], i) => <li key={title} className={i === step ? 'on' : undefined}><h3>{title}</h3><div><p>{text}</p></div></li>)}</ol>
            </div>
            <div className="room">
              <i className="spot" />{TEAM.map((m) => <i key={m.id} className="mate" />)}
              <p className={step === 0 ? 'bubble on' : 'bubble'} aria-hidden={step !== 0}><Goo dark />Get my bakery online by Friday.</p>
              <p className={step === 2 && whole ? 'bubble his on' : 'bubble his'} aria-hidden={step !== 2}><Goo />Done! Your bakery is open online.</p>
            </div>
          </div>
        </section>

        <section className="get" id="get">
          <div className="say">
            <h2>Take him home.</h2>
            <p className="sub">He is still setting. Leave your email and we will write when he is ready.</p>
          </div>
          <div className="room"><i className="wall" /><i className="spot" /></div>
          <div className="press">
            <p className="hint" role="status">{outcome === 'sent' ? 'Got it. You will hear from him.' : outcome === 'closed' ? 'Sign-ups are not open yet. Please try again soon.' : outcome === 'failed' ? 'That did not go through. Please try again.' : ''}</p>
            <form className="ask" onSubmit={(e) => void send(e)}>
              <Goo dark />
              <div className="line"><label htmlFor="email">Your email</label><input id="email" name="email" type="email" required placeholder="you@example.com" autoComplete="email" /></div>
              <button className="fat" disabled={outcome === 'sending'}>Get Jellico</button>
            </form>
          </div>
          <footer><a href="#be">Back to the top</a><a href="#who">Who he can be</a><a href="#team">How he splits</a></footer>
        </section>
      </main>
      <p className="hidden" aria-live="polite">{pieces.length ? `${pieces.length} of ${MAX_HELPERS} pieces are out` : ''}</p>
    </div>
  );
}
