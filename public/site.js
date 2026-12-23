/* Interactions de la page : lecteur, accueil, formulaires, galerie agrandie. */
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* Photos de l'anneau. Les nouvelles (n_) reviennent toutes les quatre images. */
const PHOTOS = [
  ['n_up', 'Alioune ABN assis, un clavier contre lui, sous un micro suspendu'], ['p_fist', 'Poings levés, veste à motif rouge et crème'], ['p_hands', 'Mains ouvertes, veste noire et t-shirt rouge'], ['p_kick', 'De profil, jambe lancée'],
  ['n_close', 'Portrait devant le clavier, lumière bleue et rouge'], ['p_reach', 'Bras tendu vers le ciel'], ['p_pool1', 'Appuyé sur une queue de billard'], ['p_cross', 'Debout, veste noire'],
  ['n_kiss', 'Debout, un micro doré à la main, appuyé sur le clavier'], ['p_dance', 'En mouvement, veste à motif'], ['p_finger', 'Sourire, index levé'], ['p_sparkle', 'Veste noire pailletée'], ['p_claw', 'De profil, mains levées'],
  ['n_sit', 'Assis dans le fauteuil rouge, une main sur les touches'], ['p_pattern', 'De face, veste à motif'], ['p_pool2', 'Contre la table de billard'], ['p_stand', 'Debout, mains dans les poches']
];

/* ---------- Lecteur (en boucle : seul le visiteur l'arrête) ---------- */
const au = $('#au'), DUR = 52.06;
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function paint() {
  const d = au.duration || DUR, p = clamp(au.currentTime / d), t = mmss(au.currentTime) + ' / ' + mmss(d);
  $('#time').textContent = t; $('#mtime').textContent = t; $('#mbar').style.transform = `scaleX(${p})`;
  const s = $('#seek'); if (document.activeElement !== s || !au.paused) s.value = p * 1000;
  s.setAttribute('aria-valuetext', t);
  const b = $('#wave').children, n = p * b.length; for (let i = 0; i < b.length; i++) b[i].classList.toggle('d', i < n);
}
function state() {
  const on = !au.paused && !au.ended;
  $$('.play').forEach(b => {
    b.classList.toggle('playing', on);
    const l = b.querySelector('[data-lab]'); if (l) l.textContent = on ? 'Pause' : 'Écouter le teaser'; else b.setAttribute('aria-label', on ? 'Pause' : 'Écouter le teaser');
  });
  if (on) { $('#mini').hidden = false; document.body.classList.add('pl'); }
}
$$('[data-play]').forEach(b => b.addEventListener('click', async () => {
  $('#aerr').hidden = true;
  if (!au.paused) return au.pause();
  try { await au.play(); } catch (e) { if (e.name !== 'AbortError') { $('#aerr').hidden = false; } }
}));
['play', 'pause', 'ended'].forEach(e => au.addEventListener(e, state)); au.addEventListener('timeupdate', paint);
/* filet de sécurité si un serveur sans requêtes partielles empêche la boucle native */
au.addEventListener('ended', () => { au.load(); au.play().catch(() => { }); });
$('#seek').addEventListener('input', e => { au.currentTime = e.target.value / 1000 * (au.duration || DUR); paint(); });
$('#mclose').addEventListener('click', () => { au.pause(); $('#mini').hidden = true; document.body.classList.remove('pl'); });
if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: 'Ça finira jamais (teaser)', artist: 'Alioune ABN', artwork: [{ src: 'img/n_close.webp', type: 'image/webp' }] });
const NOTES = fetch('media/notes.json').then(r => r.json()).then(d => {
  $('#wave').innerHTML = d.wave.map(v => `<i style="height:${Math.round(6 + v * 94)}%"></i>`).join(''); paint();
  d.notes = d.notes.map(s => [...s].map(c => c.charCodeAt(0) - 20)); return d;
}).catch(() => null);

/* ---------- Accueil : diaporama en profondeur, puis plongée vers le clavier ---------- */
const slides = $$('.slide'), cuts = $$('.cuts i'), scene = $('#scene'), hero = $('.hero'), pin = $('.hero-pin');
const tall = matchMedia('(max-aspect-ratio: 1/1)');
const setCuts = () => cuts.forEach((c, i) => c.style.backgroundImage = slides[i].style.getPropertyValue(tall.matches ? '--pc' : '--wc'));
setCuts(); tall.addEventListener('change', setCuts);
let cur = 0;
function origin() {
  const s = slides[cur].style, P = [[37, 72], [22, 37], [70, 66]][cur];
  scene.style.setProperty('--oxx', tall.matches ? P[0] + '%' : s.getPropertyValue('--ox')); scene.style.setProperty('--oyy', tall.matches ? P[1] + '%' : s.getPropertyValue('--oy'));
}
origin();
if (!calm) setInterval(() => {
  if (scrollY > 30 || document.hidden) return;
  slides[cur].classList.remove('on'); cuts[cur].classList.remove('on'); cur = (cur + 1) % slides.length;
  slides[cur].classList.add('on'); cuts[cur].classList.add('on'); origin();
}, 5200);

/* ---------- Scroll unifié (Hero + Parcours + Quote) à 60fps ---------- */
const nav = $('#nav'), zones = $$('section[data-t],footer[data-t]'), heroTxt = $('.hero-txt');
const q = $('#quote'); q.innerHTML = q.textContent.trim().split(' ').map(w => `<span>${w}</span>`).join(' '); const words = [...q.children];
const pSec = $('#parcours'), pTrack = $('#ptrack'), pSlides = $$('#ptrack .p-slide'), pBtns = $$('#prail button'), pFill = $('#pfill');
let hp = 0, hpT = 0, qk = 0, qkT = 0, pp = 0, ppT = 0, sRaf = 0, sLast = 0;

function applyHero(p) {
  scene.style.setProperty('--z', calm ? 1 : 1 + p * p * 5);
  pin.style.setProperty('--v', clamp((p - .45) / .5));
  const op = 1 - clamp(p * 3.4);
  heroTxt.style.opacity = op;
  heroTxt.style.transform = calm ? '' : `translate3d(0,${(1 - op) * -18}px,0)`;
  heroTxt.style.visibility = op <= .01 ? 'hidden' : '';
}
function applyParcours(p) {
  if (!pSec || !pTrack) return;
  const maxX = Math.max(0, pTrack.scrollWidth - pTrack.parentElement.clientWidth);
  pTrack.style.transform = `translate3d(${-p * maxX}px,0,0)`;
  if (pFill) pFill.style.transform = `scaleX(${p})`;
  const idx = Math.min(pSlides.length - 1, Math.round(p * (pSlides.length - 1)));
  pSlides.forEach((s, i) => s.classList.toggle('on', i === idx));
  pBtns.forEach((b, i) => b.classList.toggle('on', i === idx));
}
function applyQuote(k) { words.forEach((w, i) => w.classList.toggle('l', i < k * words.length + .01)); }

function scrollStep(t) {
  const dt = Math.max(0, Math.min(.05, (t - sLast) / 1000 || .016)); sLast = t;
  const f = calm ? 1 : 1 - Math.exp(-dt * 12);
  hp += (hpT - hp) * f; pp += (ppT - pp) * f; qk += (qkT - qk) * f;
  if (Math.abs(hpT - hp) < .0004) hp = hpT;
  if (Math.abs(ppT - pp) < .0004) pp = ppT;
  if (Math.abs(qkT - qk) < .001) qk = qkT;
  applyHero(hp); applyParcours(pp); applyQuote(qk);
  sRaf = (hp !== hpT || pp !== ppT || qk !== qkT) ? requestAnimationFrame(scrollStep) : 0;
}
function onScroll() {
  const vh = innerHeight, hd = hero.offsetHeight - vh;
  hpT = hd > 0 ? clamp(scrollY / hd) : 0;
  let z0 = zones[0]; for (const z of zones) if (z.getBoundingClientRect().top <= 73) z0 = z;
  nav.dataset.t = z0.dataset.t; nav.classList.toggle('solid', !z0.matches('.hero'));
  if (pSec) { const span = pSec.offsetHeight - vh; ppT = span > 0 ? clamp(-pSec.getBoundingClientRect().top / span) : 0; }
  const r = q.getBoundingClientRect();
  qkT = calm ? 1 : clamp((vh * .86 - r.top) / (vh * .5 + r.height * .4));
  if (calm) { hp = hpT; pp = ppT; qk = qkT; applyHero(hp); applyParcours(pp); applyQuote(qk); return; }
  if (!sRaf) { sLast = performance.now(); sRaf = requestAnimationFrame(scrollStep); }
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

if (pSec) {
  pBtns.forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.i, span = pSec.offsetHeight - innerHeight;
    if (span > 0) scrollTo({ top: pSec.offsetTop + span * (i / (pSlides.length - 1)), behavior: calm ? 'auto' : 'smooth' });
  }));
}
/* Apparition fluide des sections au scroll (desktop + mobile) */
if (!calm) {
  const revs = $$('.band .lead, .tracks li, .about > *, .gigs > *, .fan > *, .book > *');
  revs.forEach((el, i) => { el.classList.add('reveal'); if (el.matches('.tracks li')) el.style.transitionDelay = `${(i % 6) * 35}ms`; });
  const ro = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('vis'); ro.unobserve(e.target); } }, { rootMargin: '0px 0px -6% 0px', threshold: .05 });
  revs.forEach(el => ro.observe(el));
}

/* menu */
const burger = $('#burger'), menu = o => { document.body.classList.toggle('mo', o); burger.setAttribute('aria-expanded', o); burger.firstChild.textContent = o ? 'Fermer' : 'Menu'; };
burger.addEventListener('click', () => menu(!document.body.classList.contains('mo')));
$$('#menu a').forEach(a => a.addEventListener('click', () => menu(false))); addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

/* video du tournage : démarre dès qu'on approche, s'arrête dès qu'on quitte */
const vid = $('#vid'), vb = $('#vbtn'); let want = !calm;
if (vid) { vid.muted = true; vid.playsInline = true; }
const vl = () => vb.textContent = vid.paused ? 'Lire la vidéo' : 'Mettre en pause'; vid.addEventListener('play', vl); vid.addEventListener('pause', vl); vl();
const vo = new IntersectionObserver(e => { if (e[0].isIntersecting) { if (want) vid.play().catch(() => { }); } else vid.pause(); }, { rootMargin: '150px 0px', threshold: .05 }); vo.observe(vid);
vb.addEventListener('click', () => { want = vid.paused; want ? vid.play().catch(() => { }) : vid.pause(); });

/* galerie agrandie */
const lb = $('#lb'), li = $('#lbi'); let L = 0;
function openPhoto(i) { L = (i + PHOTOS.length) % PHOTOS.length; li.src = `img/${PHOTOS[L][0]}.webp`; li.alt = PHOTOS[L][1]; if (!lb.open) lb.showModal(); }
$('#lbp').onclick = () => openPhoto(L - 1); $('#lbn').onclick = () => openPhoto(L + 1); $('#lbc').onclick = () => lb.close(); $('#lbx').onclick = () => lb.close();
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
li.onclick = () => openPhoto(L + 1); lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') openPhoto(L - 1); if (e.key === 'ArrowRight') openPhoto(L + 1); });
$$('[data-dlg]').forEach(b => b.onclick = () => $('#' + b.dataset.dlg).showModal()); $$('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

/* carte de fan */
const card = $('#card');
$('#fname').addEventListener('input', e => { const v = e.target.value.trim() || 'Aminata'; $('#cname').textContent = v; if ($('#cthanks')) $('#cthanks').textContent = v; });
$$('[name=tier]').forEach(r => r.addEventListener('change', () => { card.dataset.tier = r.value; $('#ctier').textContent = r.value; }));
if (!calm) {
  const cbox = $('#cardbox');
  cbox.addEventListener('pointermove', e => {
    const b = cbox.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
    card.style.setProperty('--ry', (px - .5) * 30 + 'deg');
    card.style.setProperty('--rx', -(py - .5) * 22 + 'deg');
    card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
  });
  cbox.addEventListener('pointerleave', () => {
    card.style.setProperty('--rx', '4deg'); card.style.setProperty('--ry', '-12deg');
    card.style.setProperty('--mx', '30%'); card.style.setProperty('--my', '25%');
  });
}

/* booking */
const bv = i => $('#' + i).value.trim();
function build() {
  const d = bv('bd'), l = ['Bonjour, je souhaite inviter Alioune ABN.', 'Nom : ' + bv('bn'), 'Demande : ' + bv('bt')];
  if (d) l.push('Date : ' + d.split('-').reverse().join('/')); if (bv('bc')) l.push('Ville : ' + bv('bc')); if (bv('bm')) l.push('', bv('bm'));
  $('#bgo').href = 'https://wa.me/221768467700?text=' + encodeURIComponent(l.join('\n'));
}
$('#bf').addEventListener('input', () => { build(); if (bv('bn')) $('#berr').textContent = ''; }); $('#bf').addEventListener('submit', e => { e.preventDefault(); $('#bgo').click(); }); build();
$('#bgo').addEventListener('click', e => { if (!bv('bn')) { e.preventDefault(); $('#berr').textContent = 'Indique ton nom ou ta structure pour préparer le message.'; $('#bn').focus(); } });
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copié'; } catch (e) { b.textContent = 'Sélectionne le texte'; } setTimeout(() => b.textContent = 'Copier', 1800); }));
