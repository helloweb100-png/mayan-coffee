/* =========================================================
   MAYAN COFFEE · GALERÍA CASA MAYA — «El Templo»
   JS propio, sin dependencias. Si algo falla, la página queda completa y legible.
   ========================================================= */

/* Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos). */
const WHATSAPP_NUMERO = "526692462194";

(function () {
  'use strict';
  window.__mc = 1;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const guard = (name, fn) => { try { fn(); } catch (e) { console.warn('[mayan]', name, e); } };
  const waLink = texto => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}`;

  /* progreso: vista (0 al entrar por abajo → 1 al salir por arriba) y pin (sección alta con contenido sticky) */
  const viewP = el => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (innerHeight + r.height)); };
  const pinP = el => { const r = el.getBoundingClientRect(); const t = r.height - innerHeight; return t > 0 ? clamp(-r.top / t) : 0; };

  const pinOn = !reduce;
  if (pinOn) root.classList.add('pin-on');
  const mouse = { x: -999, y: -999 };

  /* ---------- WhatsApp ---------- */
  guard('whatsapp', () => {
    if (!WHATSAPP_NUMERO) {
      root.classList.add('no-wa');
      const lw = $('#lbWa'); if (lw) lw.style.display = 'none';
      return;
    }
    $$('[data-wa]').forEach(a => {
      a.href = waLink(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
  });

  /* ---------- Texto partido (h1 y manifiesto) ---------- */
  function splitNode(node, mk) {
    Array.from(node.childNodes).forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) frag.append(document.createTextNode(' '));
          else frag.append(mk(tok));
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('oro')) {
        splitNode(n, mk);
      }
    });
  }

  guard('h1', () => {
    const h1 = $('#h1');
    h1.setAttribute('aria-label', h1.textContent.trim());
    let k = 0;
    splitNode(h1, word => {
      const w = document.createElement('span');
      w.className = 'wd'; w.setAttribute('aria-hidden', 'true');
      Array.from(word).forEach(c => {
        const s = document.createElement('span');
        s.className = 'ch'; s.textContent = c; s.style.setProperty('--k', k++);
        w.append(s);
      });
      return w;
    });
    const em = $('em.oro', h1);
    if (em) { em.classList.add('ch'); em.style.setProperty('--k', k + 4); em.setAttribute('aria-hidden', 'true'); }
  });

  let words = [];
  guard('manifiesto-split', () => {
    const t = $('#manText');
    splitNode(t, tok => { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; return s; });
    words = $$('.w', t);
  });

  /* ---------- Cargador ---------- */
  let exited = false;
  function exitLoader() {
    if (exited) return; exited = true;
    const ld = $('#loader');
    root.classList.add('go');
    root.classList.remove('ld');
    if (ld) {
      ld.classList.add('out');
      setTimeout(() => { ld.remove(); }, 1000);
    }
    setTimeout(() => { const w = $('#waFloat'); if (w) { w.classList.add('show'); setTimeout(() => w.classList.remove('show'), 6000); } }, 3000);
    onScroll();
  }
  guard('loader', () => {
    const num = $('#ldNum'); const t0 = performance.now(); const dur = 1150;
    (function tick(now) {
      const p = clamp((now - t0) / dur);
      if (num) num.textContent = Math.round((1 - Math.pow(1 - p, 2.2)) * 100);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  });
  setTimeout(exitLoader, 1250);

  /* ---------- Efecto de vapor y brasas (canvas) ---------- */
  class Fx {
    constructor(cv, host, getSrc, o) {
      this.cv = cv; this.host = host; this.getSrc = getSrc; this.o = o;
      this.ctx = cv.getContext('2d'); this.ps = []; this.es = [];
      this.emit = o.emit !== false; this.run = false; this.vis = false; this.t = 0;
      this.sprite = Fx.makeSprite();
      this.resize();
      new IntersectionObserver(es => { this.vis = es[0].isIntersecting; this.sync(); }, { threshold: 0 }).observe(host);
      document.addEventListener('visibilitychange', () => this.sync());
    }
    static makeSprite() {
      if (Fx._s) return Fx._s;
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,246,226,.55)'); gr.addColorStop(.5, 'rgba(255,240,210,.22)'); gr.addColorStop(1, 'rgba(255,240,210,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return (Fx._s = c);
    }
    resize() {
      const r = this.host.getBoundingClientRect();
      this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      this.cv.width = Math.round(this.w * d); this.cv.height = Math.round(this.h * d);
      this.ctx.setTransform(d, 0, 0, d, 0, 0);
      const small = this.w < 700;
      const nS = small ? this.o.sSm : this.o.sLg, nE = small ? this.o.eSm : this.o.eLg;
      while (this.ps.length < nS) this.ps.push(this.newS(true));
      this.ps.length = nS;
      while (this.es.length < nE) this.es.push(this.newE(true));
      this.es.length = nE;
    }
    newS(init) {
      const src = this.getSrc(this);
      const max = 160 + Math.random() * 120;
      return { x: src.x + (Math.random() - .5) * 14, y: src.y, vy: -(.35 + Math.random() * .5), a: Math.random() * 6.28, sw: .3 + Math.random() * .5, sz: 14 + Math.random() * 18, life: init ? -Math.random() * max : 0, max, k: .6 + Math.random() * .4, dead: false };
    }
    newE(init) {
      return { x: Math.random() * this.w, y: init ? Math.random() * this.h : this.h + Math.random() * 20, vy: -(.3 + Math.random() * .8), r: 1 + Math.random() * 2, ph: Math.random() * 6.28, dr: Math.random() * 6.28 };
    }
    step() {
      this.t++;
      const src = this.getSrc(this);
      this.ps.forEach(p => {
        if (p.dead) { if (this.emit) Object.assign(p, this.newS(true), { dead: false }); return; }
        p.life++;
        if (p.life < 0) return;
        if (p.life > p.max) {
          if (this.emit) Object.assign(p, this.newS(false), { x: src.x + (Math.random() - .5) * 14, y: src.y });
          else p.dead = true;
          return;
        }
        p.y += p.vy; p.x += Math.sin(p.a + p.life * .03) * p.sw; p.sz *= 1.006;
      });
      const mx = mouse.x - this.hostLeft, my = mouse.y - this.hostTop;
      this.es.forEach(e => {
        e.y += e.vy; e.x += Math.sin(e.dr + this.t * .01) * .3;
        const dx = e.x - mx, dy = e.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 8100 && d2 > 0) { const d = Math.sqrt(d2); e.x += dx / d * 2.2; e.y += dy / d * 2.2; }
        if (e.y < -10) Object.assign(e, this.newE(false));
      });
    }
    draw() {
      const c = this.ctx; c.clearRect(0, 0, this.w, this.h);
      c.globalCompositeOperation = 'lighter';
      this.ps.forEach(p => {
        if (p.dead || p.life < 0) return;
        const a = Math.sin(Math.PI * p.life / p.max) * .55 * p.k;
        if (a <= .01) return;
        c.globalAlpha = a; const s = p.sz * 2;
        c.drawImage(this.sprite, p.x - s / 2, p.y - s / 2, s, s);
      });
      c.fillStyle = '#E8C77A';
      this.es.forEach(e => {
        c.globalAlpha = (.25 + .75 * Math.abs(Math.sin(this.t * .03 + e.ph))) * .8;
        c.beginPath(); c.arc(e.x, e.y, e.r, 0, 6.283); c.fill();
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    sync() {
      const should = this.vis && !document.hidden && !reduce;
      if (should && !this.run) { this.run = true; this.loop(); } else if (!should) this.run = false;
    }
    loop() {
      if (!this.run) return;
      const r = this.host.getBoundingClientRect(); this.hostLeft = r.left; this.hostTop = r.top;
      this.step(); this.draw();
      requestAnimationFrame(() => this.loop());
    }
    still() {
      const r = this.host.getBoundingClientRect(); this.hostLeft = r.left; this.hostTop = r.top;
      for (let i = 0; i < 220; i++) { this.ps.forEach(p => { if (p.life < 0) p.life = 0; }); this.step(); }
      this.draw();
    }
  }
  const fxs = [];

  /* punto de nacimiento del vapor: la taza del logo (x 49 %, y 46 % del escenario) */
  const STEAM_X = .49, STEAM_Y = .46;
  guard('vapor-hero', () => {
    const cv = $('#steamHero'), host = $('#inicio'), stage = $('.stage');
    const fx = new Fx(cv, host, () => {
      const r = stage.getBoundingClientRect(), h = host.getBoundingClientRect();
      return { x: r.left - h.left + r.width * STEAM_X, y: r.top - h.top + r.height * STEAM_Y };
    }, { sSm: 60, sLg: 130, eSm: 30, eLg: 60 });
    fxs.push(fx);
    if (reduce) fx.still();
  });

  let cimaFx = null;
  guard('vapor-cima', () => {
    const cv = $('#steamCima'), host = $('#contacto');
    cimaFx = new Fx(cv, host, f => {
      const rh = Math.min(f.h * .8, f.w * .625);
      return { x: f.w / 2, y: f.h - rh * .52 };
    }, { sSm: 30, sLg: 60, eSm: 14, eLg: 30, emit: false });
    fxs.push(cimaFx);
  });

  /* ---------- Revelados con respaldo por geometría ---------- */
  const pending = new Set($$('.rv, .rvw'));
  let io = null;
  function reveal(el) { el.classList.add('in'); pending.delete(el); if (io) io.unobserve(el); }
  guard('io', () => {
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) reveal(e.target); }), { threshold: .01, rootMargin: '0px 0px -6% 0px' });
    pending.forEach(el => io.observe(el));
  });
  function geoReveal() {
    pending.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * .94 && r.bottom > 0 && r.right > 0 && r.left < innerWidth) reveal(el);
    });
  }

  /* ---------- Referencias ---------- */
  const hero = $('#inicio'), hdr = $('#hdr'), bar = $('#progBar');
  const manPin = $('#manPin'), photosMp = $$('[data-mp]');
  const niveles = $('#niveles'), track = $('#hzTrack'), hzFill = $('#hzFill');
  const zoomPin = $('#zoomPin'), zFrame = $('#zoomFrame'), zImg = $('#zoomImg'), zLabel = $('#zoomLabel'), zText = $('#zoomText');
  const stackCards = $$('#stack .card');
  const ringStage = $('#ringStage'), ringScroll = $('#ringScroll');
  const pars = $$('[data-par]');
  const cima = $('#contacto'), pyrLine = $('#pyrLine');
  const mqRows = $$('.mq-track');
  const desktopMQ = matchMedia('(min-width: 900px)');
  let hzOn = false, hzMax = 0;

  function setHz() {
    hzOn = pinOn && desktopMQ.matches && !!track;
    niveles.classList.toggle('hz', hzOn);
    if (!hzOn) { track.style.removeProperty('--tx'); }
    measure();
  }
  function measure() {
    if (hzOn) hzMax = Math.max(0, track.scrollWidth - innerWidth);
  }
  setHz();
  if (desktopMQ.addEventListener) desktopMQ.addEventListener('change', () => { setHz(); onScroll(); });

  /* palabras del manifiesto: apagadas al inicio solo si hay pin */
  if (pinOn && words.length) words.forEach(w => { w.style.opacity = '.14'; });
  if (pinOn && zText) zText.style.setProperty('--tx', '0');

  /* ---------- Bucle de scroll ---------- */
  let ticking = false, lastY = scrollY, marqTimer = null;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  function frame() {
    ticking = false;
    const y = scrollY;
    const dy = y - lastY; lastY = y;

    guard('barra', () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
      hdr.classList.toggle('small', y > 40);
    });

    guard('hero', () => { if (y < innerHeight * 1.3) hero.style.setProperty('--p', clamp(y / innerHeight).toFixed(3)); });

    guard('manifiesto', () => {
      const rect = manPin.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > innerHeight + 100) return;
      const p = pinOn ? pinP(manPin) : .5;
      if (pinOn && words.length) {
        const N = words.length, p2 = clamp(p / .85);
        words.forEach((w, i) => { w.style.opacity = (.14 + .86 * clamp((p2 * (N + 6) - i) / 5)).toFixed(2); });
      }
      photosMp.forEach(el => el.style.setProperty('--my', ((.5 - p) * parseFloat(el.dataset.mp) * 160).toFixed(1) + 'px'));
    });

    guard('horizontal', () => {
      if (!hzOn) return;
      const p = pinP(niveles);
      track.style.setProperty('--tx', (-p * hzMax).toFixed(1) + 'px');
      if (hzFill) hzFill.style.transform = `scaleX(${p.toFixed(3)})`;
    });

    guard('zoom', () => {
      if (!pinOn || !zoomPin) return;
      const rect = zoomPin.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > innerHeight + 100) return;
      const p = pinP(zoomPin), e = ease(clamp(p / .65));
      const vw = innerWidth, vh = innerHeight;
      const w0 = vw < 700 ? vw * .7 : vw * .42, h0 = vh * .52;
      zFrame.style.width = lerp(w0, vw, e).toFixed(1) + 'px';
      zFrame.style.height = lerp(h0, vh, e).toFixed(1) + 'px';
      zFrame.style.borderRadius = lerp(28, 0, e).toFixed(1) + 'px';
      zImg.style.setProperty('--zs', lerp(1.25, 1, e).toFixed(3));
      zLabel.style.setProperty('--lb', (1 - clamp(p / .2)).toFixed(2));
      zText.style.setProperty('--tx', clamp((p - .7) / .2).toFixed(2));
    });

    guard('tarjetas', () => {
      if (!desktopMQ.matches || !stackCards.length) return;
      stackCards.forEach((c, i) => {
        const next = stackCards[i + 1];
        if (!next || reduce) return;
        const top0 = 88 + (i + 1) * 22;
        const q = clamp(1 - (next.getBoundingClientRect().top - top0) / (innerHeight * .8));
        c.style.setProperty('--sc', (1 - .06 * q).toFixed(3));
        c.style.setProperty('--br', (1 - .5 * q).toFixed(3));
      });
    });

    guard('anillo', () => {
      if (!ringStage || reduce) return;
      const r = ringStage.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      ringScroll.style.setProperty('--rp', (viewP(ringStage) * 240).toFixed(1));
    });

    guard('parallax', () => {
      if (reduce) return;
      pars.forEach(el => {
        const ref = el.parentElement.getBoundingClientRect();
        if (ref.bottom < -250 || ref.top > innerHeight + 250) return;
        const p = clamp((innerHeight - ref.top) / (innerHeight + ref.height));
        el.style.transform = `translate3d(0,${((.5 - p) * parseFloat(el.dataset.par) * 80).toFixed(1)}px,0)`;
      });
    });

    guard('cima', () => {
      const r = cima.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100) return;
      const p = clamp((innerHeight - r.top) / Math.min(r.height * .9, innerHeight));
      pyrLine.style.strokeDashoffset = (1 - p).toFixed(3);
      const lit = p >= .98;
      cima.classList.toggle('lit', lit);
      if (cimaFx) { cimaFx.emit = lit; if (reduce && lit && !cimaFx.drawn) { cimaFx.drawn = true; cimaFx.still(); } }
    });

    guard('marquee', () => {
      if (reduce || !mqRows.length) return;
      const rate = 1 + Math.min(Math.abs(dy) / 18, 3.5);
      mqRows.forEach(t => { const a = t.getAnimations && t.getAnimations()[0]; if (a) a.updatePlaybackRate(rate); });
      clearTimeout(marqTimer);
      marqTimer = setTimeout(() => mqRows.forEach(t => { const a = t.getAnimations && t.getAnimations()[0]; if (a) a.updatePlaybackRate(1); }), 160);
    });

    geoReveal();
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); fxs.forEach(f => f.resize()); onScroll(); });
  addEventListener('load', () => { measure(); fxs.forEach(f => f.resize()); onScroll(); setTimeout(() => { geoReveal(); onScroll(); }, 2000); });
  setTimeout(() => { geoReveal(); onScroll(); }, 2000);
  onScroll();

  /* ---------- Menú móvil ---------- */
  guard('menu', () => {
    const b = $('#burger'), m = $('#menu');
    const set = open => {
      root.classList.toggle('menu-open', open);
      document.body.classList.toggle('menu-open', open);
      b.setAttribute('aria-expanded', open);
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.setAttribute('aria-hidden', !open);
    };
    b.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    $$('a', m).forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) set(false); });
    desktopMQ.addEventListener && desktopMQ.addEventListener('change', e => { if (e.matches) set(false); });
  });

  /* ---------- Cursor dorado ---------- */
  guard('cursor', () => {
    const c = $('#cursor'); let x = 0, y = 0, tx = 0, ty = 0, on = false;
    addEventListener('pointermove', e => {
      mouse.x = e.clientX; mouse.y = e.clientY; tx = e.clientX; ty = e.clientY;
      if (!on && e.pointerType === 'mouse') { on = true; c.classList.add('on'); x = tx; y = ty; loop(); }
      c.classList.toggle('big', !!e.target.closest && !!e.target.closest('a,button,[data-lb],.lupa'));
    }, { passive: true });
    document.addEventListener('mouseleave', () => c.classList.remove('on'));
    document.addEventListener('mouseenter', () => { if (on) c.classList.add('on'); });
    function loop() { x = lerp(x, tx, .18); y = lerp(y, ty, .18); c.style.transform = `translate3d(${x}px,${y}px,0)`; requestAnimationFrame(loop); }
  });

  /* ---------- Inclinación 3D del logo ---------- */
  guard('tilt', () => {
    const tilt = $('#logoTilt'); if (!tilt || reduce) return;
    const set = (rx, ry) => { tilt.style.setProperty('--rx', rx.toFixed(2)); tilt.style.setProperty('--ry', ry.toFixed(2)); };
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      set(((e.clientY - r.top) / r.height - .5) * -16, ((e.clientX - r.left) / r.width - .5) * 16);
    });
    hero.addEventListener('pointerleave', () => set(0, 0));
    addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      set(clamp((e.beta - 45) / 45, -1, 1) * -8, clamp(e.gamma / 30, -1, 1) * 8);
    }, { passive: true });
  });

  /* ---------- Lupa interactiva (collar) ---------- */
  guard('lupa', () => {
    const box = $('#lupa'), lens = $('#lupaLens'); if (!box) return;
    const img = $('img', box); const Z = 2.4;
    let mode = 'auto', last = 0, vis = false, fx = .5, fy = .5;
    const init = () => { lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`; place(.5, .45); };
    function place(x, y) {
      const w = box.clientWidth, h = box.clientHeight, L = lens.offsetWidth;
      const nw = img.naturalWidth || w, nh = img.naturalHeight || h;
      const s0 = Math.max(w / nw, h / nh), ox = (w - nw * s0) / 2, oy = (h - nh * s0) / 2;
      const px = x * w, py = y * h;
      lens.style.transform = `translate(${(px - L / 2).toFixed(1)}px,${(py - L / 2).toFixed(1)}px)`;
      lens.style.backgroundSize = `${(nw * s0 * Z).toFixed(1)}px ${(nh * s0 * Z).toFixed(1)}px`;
      lens.style.backgroundPosition = `${(L / 2 - (px - ox) * Z).toFixed(1)}px ${(L / 2 - (py - oy) * Z).toFixed(1)}px`;
    }
    if (img.complete && img.naturalWidth) init(); else img.addEventListener('load', init);
    const follow = e => {
      const r = box.getBoundingClientRect();
      fx = clamp((e.clientX - r.left) / r.width); fy = clamp((e.clientY - r.top) / r.height);
      mode = 'user'; last = performance.now(); place(fx, fy);
    };
    box.addEventListener('pointermove', follow);
    box.addEventListener('pointerdown', follow);
    new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: 0 }).observe(box);
    if (reduce) return;
    (function loop(now) {
      if (vis) {
        if (mode === 'user' && now - last > 2500) mode = 'auto';
        if (mode === 'auto') {
          const t = now / 1000;
          place(.5 + .27 * Math.sin(t * 2 * Math.PI / 8), .45 + .2 * Math.sin(t * 4 * Math.PI / 8 + 1));
        }
      }
      requestAnimationFrame(loop);
    })(performance.now());
  });

  /* ---------- Foco de luz en las tarjetas de esculturas ---------- */
  guard('foco', () => {
    $$('#stack .card').forEach(c => {
      const s = $('.spot', c);
      c.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = c.getBoundingClientRect();
        s.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        s.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  });

  /* ---------- Reloj solar ---------- */
  guard('sol', () => {
    const a = $('#sunAnim'); if (reduce && a && a.ownerSVGElement && a.ownerSVGElement.pauseAnimations) a.ownerSVGElement.pauseAnimations();
  });

  /* ---------- Visor de imágenes (FLIP) ---------- */
  guard('visor', () => {
    const lb = $('#lb'), bg = $('#lbBg'), img = $('#lbImg'), cap = $('#lbCap'), wa = $('#lbWa');
    const bClose = $('#lbClose'), bPrev = $('#lbPrev'), bNext = $('#lbNext');
    const items = $$('[data-lb]');
    let cur = -1, opener = null;

    const fit = () => {
      const nw = img.naturalWidth || 4, nh = img.naturalHeight || 5;
      const maxW = innerWidth * (innerWidth < 700 ? .94 : .86), maxH = innerHeight * .72;
      const s = Math.min(maxW / nw, maxH / nh), w = nw * s, h = nh * s;
      return { w, h, l: (innerWidth - w) / 2, t: Math.max(64, (innerHeight - h) / 2 - 24) };
    };
    const place = t => { img.style.width = t.w + 'px'; img.style.height = t.h + 'px'; img.style.left = t.l + 'px'; img.style.top = t.t + 'px'; };
    const info = i => {
      const el = items[i]; const c = el.dataset.cap || '';
      cap.textContent = c;
      const nombre = /^Pieza/.test(c) ? 'la pieza ' + c.replace('Pieza ', '') : '«' + c + '»';
      if (WHATSAPP_NUMERO) wa.href = waLink(`Hola, me interesa ${nombre} que vi en su página.`);
    };
    const load = (i, cb) => {
      const s = $('img', items[i]);
      img.alt = s.alt;
      img.onload = () => cb(); img.onerror = () => cb();
      img.src = s.currentSrc || s.src;
      if (img.complete && img.naturalWidth) { img.onload = null; cb(); }
    };

    function open(i) {
      cur = i; opener = items[i]; info(i);
      lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
      root.style.overflow = 'hidden';
      load(i, () => {
        const t = fit(); place(t);
        const r = $('img', items[i]).getBoundingClientRect();
        img.style.transition = 'none';
        img.style.transform = `translate(${r.left - t.l}px,${r.top - t.t}px) scale(${r.width / t.w},${r.height / t.h})`;
        void img.offsetWidth;
        img.style.transition = reduce ? 'none' : 'transform .6s cubic-bezier(.2,.7,.2,1), opacity .3s';
        img.style.transform = 'none';
        bClose.focus({ preventScroll: true });
      });
    }
    function close() {
      if (cur < 0) return;
      const el = items[cur], r = $('img', el).getBoundingClientRect(), t = fit();
      const visible = r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true');
      if (visible && !reduce) img.style.transform = `translate(${r.left - t.l}px,${r.top - t.t}px) scale(${r.width / t.w},${r.height / t.h})`;
      root.style.overflow = '';
      const back = opener; cur = -1;
      if (back) back.focus({ preventScroll: true });
    }
    function go(d) {
      if (cur < 0) return;
      const n = (cur + d + items.length) % items.length;
      img.style.transition = 'opacity .2s'; img.style.opacity = '0';
      setTimeout(() => {
        cur = n; info(n);
        load(n, () => { const t = fit(); img.style.transition = 'none'; img.style.transform = 'none'; place(t); void img.offsetWidth; img.style.transition = 'opacity .3s'; img.style.opacity = ''; });
      }, 200);
    }
    items.forEach((el, i) => el.addEventListener('click', () => open(i)));
    bClose.addEventListener('click', close);
    bg.addEventListener('click', close);
    img.addEventListener('click', close);
    bPrev.addEventListener('click', () => go(-1));
    bNext.addEventListener('click', () => go(1));
    addEventListener('keydown', e => {
      if (cur < 0) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'Tab') {
        const f = [bClose, bPrev, bNext, wa].filter(x => x.offsetParent !== null || x === bClose);
        const a = document.activeElement, i = f.indexOf(a);
        if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
        else if (i === -1) { e.preventDefault(); f[0].focus(); }
      }
    });
    addEventListener('resize', () => { if (cur >= 0) { img.style.transition = 'none'; img.style.transform = 'none'; place(fit()); } });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  guard('formulario', () => {
    const form = $('#form'); if (!form) return;
    $$('#fchips .fchip').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')));
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (!WHATSAPP_NUMERO) return;
      const nombre = $('#f-nombre').value.trim();
      const chips = $$('#fchips .fchip[aria-pressed="true"]').map(b => b.textContent.trim());
      const msg = $('#f-msg').value.trim();
      const texto = `Hola, soy ${nombre}. ${chips.length ? 'Me interesa: ' + chips.join(', ') + '. ' : ''}${msg ? msg.replace(/[.\s]+$/, '') + '. ' : ''}Vi su página web.`;
      window.open(waLink(texto), '_blank', 'noopener');
    });
  });
})();
