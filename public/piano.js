/* Le piano : un seul objet 3D. Le scroll le parcourt, puis le courbe jusqu'à fermer le cercle.
   Tout le clavier est plié dans le vertex shader (uC = courbure, uRot = rotation). */
'use strict';
{
const story = document.querySelector('.ring-stage') || document.querySelector('.story'), cv = document.querySelector('#gl'), chs = [...document.querySelectorAll('.ch')];
const N = 56, R = N / (2 * Math.PI), TAU = Math.PI * 2, IS_BLACK = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0], WH = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const lowMem = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || innerWidth < 768;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
let gl;
try { gl = new THREE.WebGLRenderer({ canvas: cv, antialias: !lowMem, alpha: true, powerPreference: lowMem ? 'low-power' : 'high-performance' }); }
catch (_) { try { gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true }); } catch (e) { story.classList.add('nogl'); } }
let ac; function tone(k) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const f = 440 * 2 ** ((k + 24 - 69) / 12), t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + 1.8);
  [[1, .7], [2, .22], [3, .09], [4.01, .04]].forEach(([m, v]) => { const o = ac.createOscillator(), h = ac.createGain(); o.frequency.value = f * m; h.gain.value = v; o.connect(h).connect(g); o.start(t); o.stop(t + 1.9); }); } catch (e) { } }
if (!gl && story) {
  const n = PHOTOS.length, stage3d = document.createElement('div'), ring3d = document.createElement('div'), kb = document.createElement('div');
  stage3d.className = 'css3d-stage'; ring3d.className = 'css3d-ring'; kb.className = 'css3d-kb';
  let rotDeg = 0, spin = !calm, drag = null, lastT = 0, notes = null, curIdx = 0;
  NOTES.then(d => notes = d);
  PHOTOS.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'css3d-card';
    b.style.setProperty('--a', `${(i / n) * 360}deg`);
    b.setAttribute('aria-label', p[1]);
    b.innerHTML = `<img src="img/t_${p[0]}.webp" alt="${p[1]}" loading="lazy">`;
    b.onclick = () => { if (!drag || drag.m < 8) openPhoto(i); };
    ring3d.append(b);
  });
  const kbKeys = [];
  for (let i = 0; i < 24; i++) {
    const k = document.createElement('button'); k.type = 'button';
    const isB = IS_BLACK[i % 12]; k.className = isB ? 'k b' : 'k w';
    k.setAttribute('aria-label', `Touche ${i + 1}`);
    k.onpointerdown = () => { tone(i + 24); k.classList.add('on'); };
    k.onpointerup = k.onpointerleave = () => k.classList.remove('on');
    kb.append(k); kbKeys.push(k);
  }
  stage3d.append(ring3d, kb); story.prepend(stage3d);
  stage3d.addEventListener('pointerdown', e => { if (e.target.closest('.css3d-kb')) return; drag = { x: e.clientX, r: rotDeg, m: 0 }; });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.abs(dx)); rotDeg = drag.r + dx * .35; });
  addEventListener('pointerup', () => { drag = null; });
  const rs = document.querySelector('#rstop'), lab = () => { rs.textContent = spin ? 'Arrêter la rotation' : 'Relancer la rotation'; rs.setAttribute('aria-pressed', !spin); };
  rs.onclick = () => { spin = !spin; lab(); }; lab();
  document.querySelector('#rprev').onclick = () => { curIdx = (curIdx - 1 + n) % n; rotDeg = -(curIdx / n) * 360; };
  document.querySelector('#rnext').onclick = () => { curIdx = (curIdx + 1) % n; rotDeg = -(curIdx / n) * 360; };
  document.querySelector('#ropen').onclick = () => openPhoto(Math.round((((-rotDeg % 360) + 360) % 360) / 360 * n) % n);
  let raf3d = 0, seen3d = false;
  const tick3d = t => {
    const dt = Math.min(.05, (t - lastT) / 1000 || .016); lastT = t;
    if (!drag && spin) rotDeg -= dt * 12;
    ring3d.style.transform = `translateZ(-360px) rotateY(${rotDeg}deg)`;
    if (!au.paused && notes) {
      const f = (au.currentTime * notes.fps | 0) % notes.notes.length;
      const act = new Set((notes.notes[f] || []).map(m => (m - 24) % 24));
      kbKeys.forEach((k, idx) => k.classList.toggle('on', act.has(idx)));
    }
    raf3d = seen3d ? requestAnimationFrame(tick3d) : 0;
  };
  new IntersectionObserver(e => {
    seen3d = e[0].isIntersecting;
    if (seen3d && !raf3d) { lastT = performance.now(); raf3d = requestAnimationFrame(tick3d); }
  }, { rootMargin: '150px 0px', threshold: .01 }).observe(story);
}
var front;
if (gl) {
  document.querySelector('#ropen').onclick = () => openPhoto(typeof front === 'function' ? front() : 0);
  let dpr = lowMem ? 1 : Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1.25 : 1.75); gl.setPixelRatio(dpr); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  cv.addEventListener('webglcontextlost', e => e.preventDefault(), false);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 160), NUIT = new THREE.Color('#05042e');
  sc.fog = new THREE.Fog(NUIT, 16, 46);
  /* lumières du shooting : clé chaude à gauche, contre rouge à droite, mur bleu */
  { const e = new THREE.Scene(), disposables = [], box = (c, k, w, h, x, y, z) => { const g = new THREE.PlaneGeometry(w, h), mt = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 }); disposables.push(g, mt); const m = new THREE.Mesh(g, mt); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new THREE.Color('#030318'); box('#fff1dc', 7, 7, 5, -9, 8, 5); box('#ff3a1c', 4, 3, 8, 12, 3, -3); box('#3a3cff', .9, 22, 3, 0, 9, -14); box('#dfe3ff', 1.5, 3, 12, 3, 12, -5);
    const pm = new THREE.PMREMGenerator(gl); sc.environment = pm.fromScene(e, .03).texture; pm.dispose(); disposables.forEach(d => d.dispose()); }
  const key = new THREE.DirectionalLight('#fff0dc', 1.7); key.position.set(-8, 14, 9); sc.add(key);
  const rim = new THREE.DirectionalLight('#ff3a1a', 1.5); rim.position.set(14, 5, -8); sc.add(rim);

  const U = { uC: { value: 1e-4 }, uRot: { value: 0 } };
  function bend(mat, white) {
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute float aX, aPress; uniform float uC, uRot; varying float vPress, vUp, vZ, vX; vec3 bentP;`)
        .replace('#include <beginnormal_vertex>', `vec3 q = position; q.y -= aPress * .085 * max(q.z, 0.); q.x += aX;
        float th = q.x * uC + uRot, rad = 1. / uC, s1 = sin(th), c1 = cos(th), h1 = sin(th * .5);
        bentP = vec3((rad + q.z) * s1, q.y, q.z * c1 - 2. * rad * h1 * h1);
        vec3 objectNormal = vec3(normal.x * c1 + normal.z * s1, normal.y, normal.z * c1 - normal.x * s1);
        vPress = aPress; vUp = normal.y; vZ = position.z; vX = position.x + aX + 28.;`)
        .replace('#include <begin_vertex>', 'vec3 transformed = bentP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPress, vUp, vZ, vX;')
        .replace('#include <color_fragment>', white ? `diffuseColor.rgb *= 1. - vec3(.35, .8, .9) * vPress; diffuseColor.rgb *= mix(.16, 1., smoothstep(.1, .7, vUp + step(5.8, vZ) * .75)); diffuseColor.rgb *= mix(.45, 1., smoothstep(0., 1.8, vZ));
        { float o = mod(vX, 7.), sh = 0.; for (int i = 0; i < 5; i++) { float c = i == 0 ? .92 : i == 1 ? 2.08 : i == 2 ? 3.9 : i == 3 ? 5. : 6.1; float d = o - c; sh = max(sh, smoothstep(-.42, -.25, d) * (1. - smoothstep(.3, .78, d))); } diffuseColor.rgb *= 1. - .62 * sh * (1. - smoothstep(3.7, 4.55, vZ)) * step(.5, vUp); }` : '')
        .replace('#include <emissivemap_fragment>', white ? 'totalEmissiveRadiance += vec3(1.25, .1, .015) * vPress * vPress * (.4 + .6 * smoothstep(1., 6., vZ));' : 'totalEmissiveRadiance += vec3(.8, .07, .01) * vPress * vPress * .7;');
    }; mat.customProgramCacheKey = () => 'b' + (white ? 1 : 0); return mat;
  }
  function inst(geo, xs, mat) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'uv']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]);
    const pr = new THREE.InstancedBufferAttribute(new Float32Array(xs.length), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aX', new THREE.InstancedBufferAttribute(new Float32Array(xs), 1)); g.setAttribute('aPress', pr); g.instanceCount = xs.length;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; sc.add(m); return pr;
  }
  const slab = (w, h, d, b, y) => { const s = new THREE.Shape(), a = w / 2 - b, c = h - b; s.moveTo(-a, b); s.lineTo(a, b); s.lineTo(a, c); s.lineTo(-a, c); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: lowMem ? 1 : 3 }); g.translate(0, y, b); return g; };
  const long = (h, d, y, z) => { const g = new THREE.BoxGeometry(N, h, d, lowMem ? 96 : 224, 1, 1); g.translate(0, y + h / 2, z + d / 2); return g; };
  const wx = [], bx = [], KEY = []; /* KEY[k] = [noire ?, index] */
  for (let i = 0; i < N; i++) wx.push(i + .5 - N / 2);
  for (let k = 0; k < 96; k++) { const o = k / 12 | 0, p = k % 12, w = o * 7 + WH[p]; if (IS_BLACK[p]) { KEY.push([1, bx.length]); bx.push(w + 1 - N / 2 + [0, -.08, 0, .08, 0, 0, -.1, 0, 0, 0, .1][p]); } else KEY.push([0, w]); }
  const mw = bend(new THREE.MeshStandardMaterial({ color: '#efece6', roughness: .26, metalness: 0, envMapIntensity: .62 }), 1);
  const mb = bend(new THREE.MeshStandardMaterial({ color: '#060609', roughness: .27, metalness: 0, envMapIntensity: 1 }), 0);
  const pw = inst(slab(.955, .9, 6, .045, 0), wx, mw), pb = inst(slab(.56, 1.05, 3.9, .08, .55), bx, mb);
  inst(long(.5, 6.5, -.62, -.3), [0], bend(new THREE.MeshStandardMaterial({ color: '#05050d', roughness: .35 }), 0));
  inst(long(.12, .3, .92, -.22), [0], bend(new THREE.MeshStandardMaterial({ color: '#c9341a', roughness: 1, envMapIntensity: .5 }), 0)); /* feutre */
  inst(long(2.1, 1.1, -.62, -1.35), [0], bend(new THREE.MeshStandardMaterial({ color: '#06060f', roughness: .25, envMapIntensity: .9 }), 0));

  /* photos dressées sur le bord intérieur du cercle */
  const ring = new THREE.Group(); ring.position.z = -R; sc.add(ring); const n = PHOTOS.length, RP = R + 2.7, PW = TAU * RP / n * .9, PH = PW / .75, SEG = lowMem ? 8 : 14, cards = [];
  { const g = new THREE.PlaneGeometry(PW, PH, SEG, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const f = a.getX(i) / RP; a.setXYZ(i, RP * Math.sin(f), a.getY(i) + PH / 2, RP * Math.cos(f)); }
    const tl = new THREE.TextureLoader(); let loaded = 0;
    const load = () => { if (loaded++) return; PHOTOS.forEach((p, i) => tl.load(`img/t_${p[0]}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = lowMem ? 1 : 8; t.generateMipmaps = !lowMem; t.minFilter = lowMem ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; cards[i].material.map = t; cards[i].material.color.set('#fff'); cards[i].material.needsUpdate = true; })); };
    PHOTOS.forEach((p, i) => { const m = new THREE.MeshBasicMaterial({ color: '#0a0a24', side: 2, toneMapped: false });
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= gl_FrontFacing ? .96 : .3;'); };
      const c = new THREE.Mesh(g, m); c.rotation.y = i / n * TAU; c.position.y = 2.5; c.userData.i = i; ring.add(c); cards.push(c); });
    ring.load = load; }

  /* caméra : [progression, position, cible] */
  const K = [[0, -25, 1.7, 10.5, -14, 3.4, 0], [.06, -19, 3.4, 13, -13.5, 3.6, 0], [.12, -17, 3.6, 13, -12, 3.6, 0], [.19, -8, 5.6, 13.5, -7, 3.4, 0], [.245, -5, 5.4, 13.5, -4.5, 3.4, 0], [.32, -5, 2.3, 11.5, 3, 3.3, 0], [.375, -2, 2.4, 11.5, 5, 3.3, 0], [.45, 5, 8.5, 12, 6.5, 2.4, 0], [.505, 8, 8, 12.5, 9, 2.6, 0], [.575, 20, 3.4, 12.5, 12, 3.4, 0], [.63, 19, 4.4, 14, 10, 3.4, 0], [.72, 3, 19, 27, 0, -1, -6], [.8, 0, 15, 27, 0, 2.6, -R], [.9, 0, 10, 26, 0, 1.6, -R], [1, 0, 7.4, 24, 0, 1.7, -R]];
  const V = new Array(6);
  function camera(p) { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = ss(a[0], b[0], p); for (let j = 0; j < 6; j++) V[j] = mix(a[j + 1], b[j + 1], t);
    const as = cam.aspect, w = ss(.63, .76, p), k = as < 1.45 ? mix(as < 1 ? 1.28 : 1.05, Math.min(1.22, 1.45 / as), w) : 1;
    cam.position.set(V[3] + (V[0] - V[3]) * k, V[4] + (V[1] - V[4]) * k, V[5] + (V[2] - V[5]) * k); cam.lookAt(V[3], V[4] + (as < 1 ? mix(.9, -1.2, w) : 0), V[5]); sc.fog.near = mix(15, 27 * k, w); sc.fog.far = mix(44, 66 * k, w); }

  /* accords joués par le scroll, en mi majeur comme le morceau */
  const CH = [[.19, [40, 44, 47, 52]], [.32, [49, 52, 56, 61]], [.45, [57, 61, 64, 69]], [.575, [59, 63, 66, 71]]];
  const tgt = new Float32Array(96), cur2 = new Float32Array(96); let notes = null; NOTES.then(d => notes = d);
  let hoverK = -1, P = .94, rot = 0, vel = 0, spin = !calm, goal = null, seen = false, last = 0, idle = 0;
  const prog = () => .94;
  const ang = i => i / n * TAU; const norm = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  front = () => { let b = 0, m = 9; for (let i = 0; i < n; i++) { const d = Math.abs(norm(ang(i) + rot)); if (d < m) { m = d; b = i; } } return b; };

  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    const tp = prog(); P = calm ? tp : P + (tp - P) * (1 - Math.exp(-dt * 9)); draw(dt, t);
  }
  function draw(dt, t) {
    const c = ss(.635, .775, P), full = ss(.9, 1, c); U.uC.value = Math.max(1e-4, c * TAU / N);
    if (P > .15) ring.load();
    if (goal !== null) { const d = norm(goal - rot); rot += d * (1 - Math.exp(-dt * 6)); if (Math.abs(d) < .003) goal = null; }
    else if (!drag) { vel += ((spin && full > .5 ? .2 : 0) - vel) * (1 - Math.exp(-dt * 1.6)); rot += vel * dt; }
    rot = norm(rot); if (full === 0) { rot = 0; } U.uRot.value = rot * full; ring.rotation.y = rot * full;
    ring.visible = c > .86; cards.forEach((m, i) => { const e = ss(.86, .97, c - Math.abs(norm(ang(i))) / Math.PI * .03); m.scale.y = Math.max(.001, e); });
    /* touches */
    tgt.fill(0); const play = !au.paused && notes;
    if (play || (notes && full > .5 && spin)) { idle += dt * .6; const f = play ? au.currentTime * notes.fps | 0 : (idle * notes.fps | 0) % notes.notes.length; for (const m of notes.notes[Math.min(f, notes.notes.length - 1)] || []) { const k = m - 24 + (P < .63 ? 12 : 0); tgt[k] = play ? 1 : .7; if (full > .5) tgt[(k + 48) % 96] = tgt[k]; } }
    if (!play && P < .64) for (const [at, ks] of CH) { const a = 1 - ss(.028, .055, Math.abs(P - at)); if (a > 0) ks.forEach((m, j) => tgt[m - 12] = Math.max(tgt[m - 12], ss(j * .12, .4 + j * .12, a))); }
    if (!play && P < .12) { const w = (t / 1000 * 2.2) % 26; for (let k = 0; k < 4 && !calm; k++) { const e = [16, 20, 23, 28, 32, 35, 28, 23][(Math.floor(w) + k * 0) % 8]; tgt[e] = Math.max(tgt[e], .8); } }
    if (hoverK >= 0) tgt[hoverK] = 1;
    let dirty = false;
    for (let k = 0; k < 96; k++) { const nv = cur2[k] + (tgt[k] - cur2[k]) * (1 - Math.exp(-dt * (tgt[k] > cur2[k] ? 30 : 9))); if (Math.abs(nv - cur2[k]) > 1e-4) { cur2[k] = nv; (KEY[k][0] ? pb : pw).array[KEY[k][1]] = nv; dirty = true; } } if (dirty) pw.needsUpdate = pb.needsUpdate = true;
    for (const e of chs) { const a = +e.dataset.a, b = +e.dataset.b, o = (a ? ss(a, a + .022, P) : 1) * (1 - ss(b - .022, b, P)); e.style.opacity = o; e.style.transform = calm ? '' : `translate3d(0,${(1 - o) * 18}px,0)`; e.style.visibility = o > .02 ? 'visible' : 'hidden'; }
    camera(P); gl.render(sc, cam);
  }
  function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(cv); size(); gl.compile(sc, cam);
  let raf = 0, slow = 0; const loop = t => { if (document.hidden) { raf = 0; return; } const d = t - last; if (d > 34 && d < 200) { if (++slow === 40 && dpr > 1) { dpr = 1; gl.setPixelRatio(1); size(); } } else if (slow > 0 && slow < 40) slow--; frame(t); raf = seen ? requestAnimationFrame(loop) : 0; };
  const io = new IntersectionObserver(e => { seen = e[0].isIntersecting && !window.__still; if (seen) { ring.load(); if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } } }, { rootMargin: '250px 0px', threshold: .01 }); io.observe(story);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && seen && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } });
  window.__piano = (p, r = 0) => { P = p; const d = r - rot; rot = r; for (let i = 0; i < 25; i++) { draw(.03, 0); rot = r; } gl.render(sc, cam); return d; };

  /* pointeur : jouer les touches, tourner l'anneau, ouvrir une photo */
  var drag = null; const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.9), hit = new THREE.Vector3();
  const aim = e => { const b = cv.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(pt, cam); };
  const photoAt = () => { if (!ring.visible) return null; const h = ray.intersectObjects(cards)[0]; return h ? h.object.userData.i : null; };
  function keyAt() { if (!ray.ray.intersectPlane(pl, hit)) return -1; let x = hit.x, z = hit.z; const c = U.uC.value; if (c > .001) { const r = 1 / c, d = Math.hypot(hit.x, hit.z + r); z = d - r; x = norm(Math.atan2(hit.x, hit.z + r) - U.uRot.value) / c; }
    if (z < 0 || z > 6 || Math.abs(x) > N / 2) return -1; if (z < 3.9) { const j = bx.findIndex(b => Math.abs(b - x) < .3); if (j >= 0) return KEY.findIndex(k => k[0] && k[1] === j); } const w = Math.floor(x + N / 2); return KEY.findIndex(k => !k[0] && k[1] === w); }
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, r: rot, m: 0, t: performance.now(), lx: e.clientX, lt: performance.now() }; if (P > .78) { goal = null; try { cv.setPointerCapture(e.pointerId); } catch (_) { } } });
  cv.addEventListener('pointermove', e => {
    if (drag && P > .78) { const d = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.abs(d)); rot = norm(drag.r + d * .0052); const n2 = performance.now(); vel = clamp((e.clientX - drag.lx) * .0052 / Math.max(.008, (n2 - drag.lt) / 1000), -5, 5); drag.lx = e.clientX; drag.lt = n2; cv.style.cursor = 'grabbing'; return; }
    if (e.pointerType === 'mouse') { aim(e); const ph = photoAt(); hoverK = ph === null ? keyAt() : -1; cv.style.cursor = ph !== null || hoverK >= 0 ? 'pointer' : P > .78 ? 'grab' : ''; }
  });
  addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null; cv.style.cursor = ''; if (e.target !== cv || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || d.m > 8) return; vel = 0; aim(e); const ph = photoAt(); if (ph !== null) return openPhoto(ph); const k = keyAt(); if (k >= 0) { tone(k); hoverK = k; if (e.pointerType !== 'mouse') setTimeout(() => hoverK = -1, 260); } });
  addEventListener('pointercancel', () => drag = null); cv.addEventListener('pointerleave', () => { if (!drag) hoverK = -1; });
  const step = d => { goal = norm(-ang((front() + d + n) % n)); };
  document.querySelector('#rprev').onclick = () => step(-1); document.querySelector('#rnext').onclick = () => step(1);
  const rs = document.querySelector('#rstop'), lab = () => { rs.textContent = spin ? 'Arrêter la rotation' : 'Relancer la rotation'; rs.setAttribute('aria-pressed', !spin); }; rs.onclick = () => { spin = !spin; lab(); }; lab();
}
}
