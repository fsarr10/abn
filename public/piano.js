/* L'anneau 3D de photos dans Galerie (WebGL Three.js 0.160.0 + repli CSS 3D). */
'use strict';
{
const story = document.querySelector('.ring-stage') || document.querySelector('.story'), cv = document.querySelector('#gl');
const N = 56, R = N / (2 * Math.PI), TAU = Math.PI * 2;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
let gl;
try { gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (_) { try { gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true }); } catch (e) { story.classList.add('nogl'); } }

if (!gl && story) {
  const n = PHOTOS.length, stage3d = document.createElement('div'), ring3d = document.createElement('div');
  stage3d.className = 'css3d-stage'; ring3d.className = 'css3d-ring';
  let rotDeg = 0, spin = !calm, drag = null, lastT = 0, curIdx = 0;
  PHOTOS.forEach((p, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'css3d-card';
    b.style.setProperty('--a', `${(i / n) * 360}deg`);
    b.setAttribute('aria-label', p[1]);
    b.innerHTML = `<img src="img/t_${p[0]}.webp" alt="${p[1]}" loading="lazy">`;
    b.onclick = () => { if (!drag || drag.m < 8) openPhoto(i); };
    ring3d.append(b);
  });
  stage3d.append(ring3d); story.prepend(stage3d);
  stage3d.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: rotDeg, m: 0 }; });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.abs(dx)); rotDeg = drag.r + dx * .35; });
  addEventListener('pointerup', () => { drag = null; });
  const rs = document.querySelector('#rstop'), lab = () => { rs.textContent = spin ? 'Arrêter la rotation' : 'Relancer la rotation'; rs.setAttribute('aria-pressed', !spin); };
  rs.onclick = () => { spin = !spin; lab(); }; lab();
  document.querySelector('#rprev').onclick = () => { curIdx = (curIdx - 1 + n) % n; rotDeg = -(curIdx / n) * 360; };
  document.querySelector('#rnext').onclick = () => { curIdx = (curIdx + 1) % n; rotDeg = -(curIdx / n) * 360; };
  document.querySelector('#ropen').onclick = () => openPhoto(Math.round((((-rotDeg % 360) + 360) % 360) / 360 * n) % n);
  const tick3d = t => {
    const dt = Math.min(.05, (t - lastT) / 1000 || .016); lastT = t;
    if (!drag && spin) rotDeg -= dt * 12;
    ring3d.style.transform = `translateZ(-360px) rotateY(${rotDeg}deg)`;
    requestAnimationFrame(tick3d);
  };
  requestAnimationFrame(tick3d);
}

var front;
if (gl) {
  document.querySelector('#ropen').onclick = () => openPhoto(typeof front === 'function' ? front() : 0);
  let dpr = Math.min(devicePixelRatio || 1, 1.75); gl.setPixelRatio(dpr); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 160), NUIT = new THREE.Color('#05042e');
  sc.fog = new THREE.Fog(NUIT, 26, 64);

  const ring = new THREE.Group(); ring.position.z = -R; sc.add(ring);
  const n = PHOTOS.length, RP = R + 2.7, PW = TAU * RP / n * .9, PH = PW / .75, SEG = 14, cards = [];
  const g = new THREE.PlaneGeometry(PW, PH, SEG, 1), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const f = a.getX(i) / RP; a.setXYZ(i, RP * Math.sin(f), a.getY(i) + PH / 2, RP * Math.cos(f)); }
  const tl = new THREE.TextureLoader(); let loaded = 0;
  const load = () => { if (loaded++) return; PHOTOS.forEach((p, i) => tl.load(`img/t_${p[0]}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cards[i].material.map = t; cards[i].material.color.set('#fff'); cards[i].material.needsUpdate = true; })); };
  PHOTOS.forEach((p, i) => {
    const m = new THREE.MeshBasicMaterial({ color: '#0a0a24', side: 2, toneMapped: false });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= gl_FrontFacing ? .96 : .3;'); };
    const c = new THREE.Mesh(g, m); c.rotation.y = i / n * TAU; c.position.y = 0; c.userData.i = i; ring.add(c); cards.push(c);
  });

  let rot = 0, vel = 0, spin = !calm, goal = null, seen = false, last = 0;
  const ang = i => i / n * TAU, norm = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  front = () => { let b = 0, m = 9; for (let i = 0; i < n; i++) { const d = Math.abs(norm(ang(i) + rot)); if (d < m) { m = d; b = i; } } return b; };

  function camera() {
    const as = cam.aspect, k = as < 1.45 ? Math.min(1.22, 1.45 / as) : 1;
    cam.position.set(0, mix(5.5, 6.5, k - 1), 24 * k);
    cam.lookAt(0, PH * .46, -R);
  }
  function draw(dt) {
    if (goal !== null) { const d = norm(goal - rot); rot += d * (1 - Math.exp(-dt * 6)); if (Math.abs(d) < .003) goal = null; }
    else if (!drag) { vel += ((spin ? .2 : 0) - vel) * (1 - Math.exp(-dt * 1.6)); rot += vel * dt; }
    rot = norm(rot); ring.rotation.y = rot;
    camera(); gl.render(sc, cam);
  }
  function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(cv); size(); gl.compile(sc, cam); load();

  let raf = 0, slow = 0;
  const loop = t => {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    if (dt > .034 && dt < .2) { if (++slow === 40 && dpr > 1) { dpr = 1; gl.setPixelRatio(1); size(); } } else if (slow > 0 && slow < 40) slow--;
    draw(dt); raf = seen ? requestAnimationFrame(loop) : 0;
  };
  const io = new IntersectionObserver(e => { seen = e[0].isIntersecting && !window.__still; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: '20% 0px' });
  io.observe(story);

  var drag = null; const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  const aim = e => { const b = cv.getBoundingClientRect(); pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(pt, cam); };
  const photoAt = () => { const h = ray.intersectObjects(cards)[0]; return h ? h.object.userData.i : null; };
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, r: rot, m: 0, lx: e.clientX, lt: performance.now() }; goal = null; try { cv.setPointerCapture(e.pointerId); } catch (_) { } });
  cv.addEventListener('pointermove', e => {
    if (drag) { const d = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.abs(d)); rot = norm(drag.r + d * .0052); const n2 = performance.now(); vel = clamp((e.clientX - drag.lx) * .0052 / Math.max(.008, (n2 - drag.lt) / 1000), -5, 5); drag.lx = e.clientX; drag.lt = n2; cv.style.cursor = 'grabbing'; return; }
    if (e.pointerType === 'mouse') { aim(e); cv.style.cursor = photoAt() !== null ? 'pointer' : 'grab'; }
  });
  addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null; cv.style.cursor = ''; if (e.target !== cv || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || d.m > 8) return; vel = 0; aim(e); const ph = photoAt(); if (ph !== null) return openPhoto(ph); });
  addEventListener('pointercancel', () => drag = null);
  const step = d => { goal = norm(-ang((front() + d + n) % n)); };
  document.querySelector('#rprev').onclick = () => step(-1);
  document.querySelector('#rnext').onclick = () => step(1);
  const rs = document.querySelector('#rstop'), lab = () => { rs.textContent = spin ? 'Arrêter la rotation' : 'Relancer la rotation'; rs.setAttribute('aria-pressed', !spin); };
  rs.onclick = () => { spin = !spin; lab(); }; lab();
}
}
