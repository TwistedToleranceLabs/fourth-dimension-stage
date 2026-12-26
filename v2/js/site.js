// Fourth Dimension Tap Company
import { Letters, settled } from './light.js';
import { place, shadow, sound } from './steps.js';

const root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let held = false, show = null;
const still = () => held || calm.matches;

/* ---------- the menu, and the button that stops everything moving ---------- */
const menu = $('#menu');
$('.menu')?.addEventListener('click', () => { menu.showModal(); document.body.style.overflow = 'hidden'; });
menu?.addEventListener('close', () => { document.body.style.overflow = ''; });
menu?.addEventListener('click', e => { if (e.target.closest('.shut') || (e.target.closest('a') && e.target.closest('a').pathname === location.pathname)) menu.close(); });
const hush = $('.hush');
const rest = on => { held = on; if (show) { show.paused = on; show.dirty = true; if (!on) show.movies(); for (const v of Object.values(show.films)) on ? v.pause() : v.play().catch(() => {}); } $$('.photo video').forEach(v => { on ? v.pause() : v.play().catch(() => {}); }); hush.setAttribute('aria-pressed', on); hush.setAttribute('aria-label', on ? 'Start motion' : 'Pause motion'); hush.title = hush.ariaLabel; };
hush?.addEventListener('click', () => rest(!held));

/* ---------- films in the page: only while you can see them ---------- */
const reels = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { if (on && !still()) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { rootMargin: '10% 0px' });
$$('.photo video').forEach(v => reels.observe(v));

/* ---------- the opening: the curtain waits for the name, and for the stage, but never long ---------- */
const curtain = (() => {
  const el = $('.opening'), me = { up: true, lamps() {}, again() {}, clock: () => null }; if (!el) return me; if (!root.classList.contains('dark')) { el.remove(); return me; }
  let zero = performance.now() - (el.getAnimations?.()[0]?.currentTime || 0); me.clock = () => el.isConnected ? (performance.now() - zero) / 1000 : null;
  me.up = false; const hints = ['pointerdown', 'keydown', 'wheel', 'touchmove', 'scroll'];
  const gone = () => { root.classList.remove('dark'); el.remove(); ahead(); };
  const begin = () => { if (me.up) return; me.up = true; hints.forEach(h => removeEventListener(h, raise)); el.style.pointerEvents = 'none'; me.lamps(); setTimeout(gone, 1200); };
  const raise = e => { if (!me.up && !e?.target?.closest?.('.hear')) { el.classList.add('up'); begin(); } };
  // both lamps come up as the curtain leaves the floor
  me.lamps = () => { if (show) { show.shut = false; const v = show.films.duo; if (v?.used && show.cur?.cue === 'hero') { v.currentTime = place(me.clock() + 0.04); v.play().catch(() => {}); } }      // and she is dancing the same step in front of it as she was behind it
    if (me.lit || !show?.cur || !root.classList.contains('lit')) return; me.lit = true; show.age = 0; show.mx = 1.5; };
  el.addEventListener('animationstart', e => { if (e.target === el && e.animationName === 'lift') begin(); });      // its own four seconds are over
  hints.forEach(h => addEventListener(h, raise, { passive: true }));
  if (el.classList.contains('up') || el.getAnimations?.()[0]?.currentTime > 4000) begin();      // someone tapped before this arrived, or the four seconds are over
  shadow(el, me.clock).catch(() => {});
  const last = el.querySelector('.name div:last-child>i:last-child').getAnimations?.()[0]; let run = 0;
  const set = () => !$('.scene.first') || !root.classList.contains('live') || root.classList.contains('lit') && show?.cur && show.cast();
  const wait = mine => { if (me.up || mine !== run) return; set() ? raise() : setTimeout(wait, 40, mine); };
  const named = () => { const mine = ++run; Promise.resolve(last?.finished).catch(() => {}).then(() => setTimeout(wait, 160, mine)); }; named();
  // someone asked to hear it: from the top, with sound
  me.again = () => { if (me.up) return; el.getAnimations({ subtree: true }).forEach(a => { a.currentTime = 0; a.play(); }); zero = performance.now(); named(); };
  return me;
})();
// While someone looks at the first scene, quietly fetch the pictures for the ones below it.
function ahead() {
  if (navigator.connection?.saveData) return; const later = window.requestIdleCallback || (f => setTimeout(f, 400));
  later(async () => { const { needs } = await import('./cues.js'), names = new Set((show?.scenes || []).flatMap(s => needs[s.cue] || [])); for (const n of names) if (n !== 'film') await fetch(new URL(`../img/${n}.webp`, import.meta.url), { priority: 'low' }).then(r => r.blob()).catch(() => {}); });
}

/* ---------- the stage, the headings and the faces ---------- */
const letters = fetch(new URL('../data/type.json', import.meta.url)).then(r => r.json()).then(j => new Letters(j));
letters.then(async L => { if ($('.T')) (await import('./title.js')).titles(L, still); }).catch(() => root.classList.remove('js'));

if (root.classList.contains('live') && $('.scene')) {
  Promise.all([import('./show.js'), letters]).then(async ([{ Show }, L]) => {
    const canvas = document.createElement('canvas'); canvas.id = 'stage'; canvas.ariaHidden = 'true'; document.body.prepend(canvas);
    show = new Show(canvas, L); show.paused = held; show.tired = () => rest(true); welcome(); clock(); await settled(show.stage.gl);
    if ($('[data-cue=rehearsal]')) (await import('./rehearsal.js')).rehearsal(show);
    if ($('[data-cue=taps]')) (await import('./trade.js')).trade(show);
    show.start(); window.show = show; show.shut = !curtain.up; if (curtain.up) curtain.lamps();
  }).catch(e => { root.classList.remove('live', 'lit'); $('#stage')?.remove(); console.info('The stage could not be lit, so here are the photographs.', e); });
}
if ($('[data-face]')) {
  const go = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; go.disconnect(); import('./faces.js').then(({ wall }) => {
    const w = wall(document, still), grid = $('.wall'), on = { o: true, p: true };
    $$('.lamps button').forEach(b => b.addEventListener('click', () => { const k = b.dataset.lamp, other = k === 'o' ? 'p' : 'o'; on[k] = !on[k]; if (!on.o && !on.p) on[other] = true; $$('.lamps button').forEach(q => q.setAttribute('aria-pressed', on[q.dataset.lamp])); grid.classList.toggle('no-o', !on.o); grid.classList.toggle('no-p', !on.p); w.lamps(on.o ? 1 : 0, on.p ? 1 : 0); }));
  }).catch(() => {}); }, { rootMargin: '80% 0px' });
  go.observe($('.wall') || $('[data-face]'));
}

/* ---------- her taps, for anyone who wants to hear them ---------- */
const tone = $('.tone'), hear = $('.hear');
if (tone && (window.AudioContext || window.webkitAudioContext) && !calm.matches && root.classList.contains('live')) {
  const near = () => show?.cur?.cue === 'hero' && !document.hidden, film = () => { const v = show?.films.duo; return v?.used && !v.paused && !v.seeking && near() ? v.currentTime : null; };
  const taps = sound(() => { const t = curtain.up ? null : curtain.clock(); return t === null ? film() : place(t); }, () => curtain.up ? 1 - Math.min(1, Math.max(0, (scrollY / innerHeight - 0.5) / 0.7)) : 1);
  const set = on => { taps.set(on); tone.setAttribute('aria-pressed', on); tone.setAttribute('aria-label', on ? 'Turn the taps off' : 'Hear the dancer’s taps'); tone.title = tone.ariaLabel; };
  tone.hidden = false; tone.addEventListener('click', () => { set(!taps.on); if (taps.on && scrollY > innerHeight * 0.6) scrollTo({ top: 0, behavior: 'smooth' }); });
  if (hear && !curtain.up) { hear.classList.add('on'); hear.addEventListener('click', e => { e.stopPropagation(); hear.classList.remove('on'); set(true); curtain.again(); taps.again(); }); }
}

/* ---------- the welcome: it arrives in orange, readable at once, then turns purple and ink as you read ---------- */
function welcome() {
  const el = $('.welcome'), s = show.scenes.find(q => q.cue === 'hero'); if (!el || !s) return; el.style.opacity = 0;
  const text = el.textContent.trim().split(/\s+/), read = document.createElement('span'); read.className = 'vh'; read.style.opacity = 1; read.textContent = text.join(' ');
  const words = text.map(w => { const i = document.createElement('span'); i.textContent = w; return i; }), line = document.createElement('div'); line.ariaHidden = 'true'; words.forEach((w, i) => line.append(...(i ? [' ', w] : [w]))); el.replaceChildren(read, line);
  const mixed = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), O = [226, 104, 52], P = [142, 100, 160], D = [18, 10, 22];
  const cap = s.el.querySelector('.cap');
  s.move = (p, v) => {
    // on a phone the caption steps aside, so there is room to read
    const away = v.asp < 0.86 ? Math.min(1, Math.max(0, (p - 0.05) / 0.12)) : 0; cap.style.opacity = 1 - away; cap.style.visibility = away === 1 ? 'hidden' : '';
    const q = (p - 0.36) / 0.5 * (words.length + 7); el.style.opacity = p > 0.2 ? 1 : 0;
    words.forEach((w, i) => { const d = q - i, a = Math.min(1, Math.max(0, (p - 0.23 - 0.07 * i / words.length) / 0.05)), c = d < 2.4 ? O : d < 4.8 ? mixed(O, P, (d - 2.4) / 2.4) : mixed(P, D, Math.min(1, (d - 4.8) / 2.4)); w.style.opacity = a; w.style.color = `rgb(${c})`; });
  };
}

/* ---------- the clock from the logo, turned back a show at a time ---------- */
function clock() {
  const c = $('.clock'), first = show.scenes.find(s => s.el.classList.contains('timed')); if (!c || !first) return;
  const [a, b] = $$('g', c), last = show.scenes.filter(s => s.el.classList.contains('timed')).pop(); let t = 0;
  const tick = () => { requestAnimationFrame(tick); const y = scrollY, on = y > first.top - innerHeight * 0.5 && y < last.top + last.h * 0.5; if (on !== c.classList.contains('on')) c.classList.toggle('on', on); if (!on) return; const want = Math.max(0, (y - first.top) / first.h); t += (want - t) * (still() ? 1 : 0.14); a.style.transform = `rotate(${(-360 * t).toFixed(2)}deg)`; b.style.transform = `rotate(${(-98 - 30 * t).toFixed(2)}deg)`; };
  tick();
}

/* ---------- biographies ---------- */
const open = id => { const d = document.getElementById('bio-' + id); if (!d || d.open) return; d.showModal(); d.scrollTop = 0; document.body.style.overflow = 'hidden'; };
$$('.bio').forEach(d => { d.addEventListener('close', () => { document.body.style.overflow = ''; if (location.hash) history.replaceState(null, '', location.pathname + location.search); }); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.shut')) d.close(); }); });
$$('[data-bio]').forEach(b => b.addEventListener('click', () => open(b.dataset.bio)));
if ($('.bio')) { const go = () => open(location.hash.slice(1)); go(); addEventListener('hashchange', go); }

/* ---------- the week's classes ---------- */
const sift = $('.sift');
if (sift) {
  const n = $('.count'), run = () => { const f = new FormData(sift), l = f.get('level'), d = f.get('day'); let k = 0; $$('.week > div').forEach(day => { let some = 0; $$('li', day).forEach(li => { const ok = (l === 'all' || li.dataset.l === l) && (d === 'all' || day.dataset.d === d); li.hidden = !ok; some += ok; }); day.hidden = !some && d !== 'all'; if (d !== 'all') day.hidden = day.dataset.d !== d; k += some; }); n.textContent = k === 0 ? 'Nothing at that level on that day. Try another.' : k === 1 ? '1 class' : k + ' classes'; };
  sift.addEventListener('change', run); run();
}

/* ---------- forms ---------- */
const ways = $$('[name=kind]');
if (ways.length) {
  const swap = () => { const k = ways.find(w => w.checked)?.value; $$('[data-for]').forEach(f => { f.hidden = f.dataset.for !== k; f.disabled = f.hidden; }); };
  // audition.html#stage and #idea open on the right question
  const asked = () => { const w = ways.find(q => '#' + q.value === location.hash); if (w) { w.checked = true; swap(); requestAnimationFrame(() => w.closest('form').scrollIntoView()); } };
  ways.forEach(w => w.addEventListener('change', swap)); swap(); asked(); addEventListener('hashchange', asked);
}
$$('form').forEach(f => f.addEventListener('submit', e => e.preventDefault()));
