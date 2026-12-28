/* Σελίδα Live + κομμάτι live στην αρχική.
   1. Οι καταστάσεις αλλάζουν μόνες τους, και σε σελίδα που είναι ήδη ανοιχτή:
      πριν · από τις 19:00 «οι πόρτες άνοιξαν» (html.is-on) · μετά τις 06:00
      data-after = φαίνεται από τότε, data-until = φαίνεται μέχρι τότε
      Δοκιμή: /live?ora=2027-01-16T19:00 (αλλάζει μόνο ό,τι βλέπεις εσύ)
   2. αντίστροφη μέτρηση
   3. η αφίσα σπάει και ενώνεται (WebGL, χωρίς βιβλιοθήκη) */
{
  const DOORS = Date.parse('2027-01-16T19:00:00+02:00'), END = Date.parse('2027-01-17T06:00:00+02:00');
  const ora = new URLSearchParams(location.search).get('ora');
  const skew = ora && Date.parse(ora + ':00+02:00') - Date.now() || 0;

  // Μέρες με ημερολόγιο Ελλάδας, όχι ώρες
  const day = d => Date.parse(new Date(d).toLocaleDateString('en-CA', { timeZone: 'Europe/Athens' }));
  const state = () => {
    const now = Date.now() + skew;
    document.documentElement.classList.toggle('is-on', now >= DOORS && now < END);
    document.querySelectorAll('[data-until],[data-after]').forEach(el => {
      el.hidden = now >= Date.parse(el.dataset.until) || now < Date.parse(el.dataset.after);
    });
    document.querySelectorAll('[data-count]').forEach(el => {
      const n = Math.round((day(el.dataset.count) - day(now)) / 864e5);
      el.textContent = n > 1 ? `Σε ${n} μέρες` : n === 1 ? 'Αύριο' : n === 0 ? 'Απόψε' : '';
    });
  };
  state();
  setInterval(state, 15e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) state(); });

  // Μενού κινητού (στην αρχική το κάνει το script.js)
  const burger = document.getElementById('navBurger'), links = document.getElementById('navLinks');
  if (burger && document.body.classList.contains('live-page')) burger.addEventListener('click', () => {
    burger.setAttribute('aria-expanded', String(links.classList.toggle('open')));
  });

  // Στείλ' το στην παρέα
  const share = document.getElementById('share');
  if (share) share.addEventListener('click', async () => {
    const data = { title: 'FLOWSTATE στη Λάρισα', text: 'FLOWSTATE, Σάββατο 16 Γενάρη στο Skyland, Λάρισα. Πάμε;', url: 'https://flowlessmusic.gr/live' };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(`${data.text} ${data.url}`); share.textContent = 'Αντιγράφηκε, στείλ\' το'; }
    } catch { /* το έκλεισε */ }
  });

  // Στο κινητό ανάβει το όνομα που περνάει από τη μέση της οθόνης
  const rows = [...document.querySelectorAll('.act')];
  if (rows.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: '-46% 0px -46% 0px' });
    if (!matchMedia('(hover: hover)').matches) rows.forEach(r => io.observe(r));
  }

  const img = document.getElementById('poster'), stage = document.getElementById('stage');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (img && stage && !still) {
    const start = () => { try { shatter(img, stage); } catch (e) { console.warn('poster', e); img.classList.remove('gl'); } };
    img.complete && img.naturalWidth ? start() : img.addEventListener('load', start, { once: true });
  }

  function shatter(img, cv) {
    const gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return;

    /* ---- Τα κομμάτια: πλέγμα με στραβές κορυφές, κάθε κελί γίνεται 1 ή 2 κομμάτια ---- */
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const NX = 7, NY = 9, P = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++)
      P.push([i % NX ? (i + (rnd() - .5) * .85) / NX : i / NX, j % NY ? (j + (rnd() - .5) * .85) / NY : j / NY]);
    const at = (i, j) => P[j * (NX + 1) + i], V = [];
    const tri = (a, b, c, ce, r, open) => {
      const A = [a, b, c], ar = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]));
      A.forEach((p, k) => {
        const q = A[(k + 1) % 3], s = A[(k + 2) % 3], h = ar / Math.hypot((q[0] - s[0]), (q[1] - s[1]) * 1.25);
        const e = [9, 9, 9]; for (let m = 0; m < 3; m++) e[m] = m === k ? h : 0; if (open >= 0) e[open] = 9;
        V.push(...p, ...ce, ...r, ...e);
      });
    };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], R = () => [rnd(), rnd(), rnd(), rnd()];
      const mid = (...p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
      if (rnd() > .42) { tri(a, b, c, mid(a, b, c), R(), -1); tri(a, c, d, mid(a, c, d), R(), -1); }
      else { const m = mid(a, b, c, d), r = R(); tri(a, b, c, m, r, 1); tri(a, c, d, m, r, 2); }
    }
    const N = V.length / 11;

    const vs = `
      attribute vec2 p, c; attribute vec4 r; attribute vec3 e;
      uniform vec2 res, org, size, ptr; uniform float t, intro, scroll, push, tap;
      varying vec2 uv; varying vec3 ed; varying float q, li;
      mat3 rot(vec3 a){ vec3 s=sin(a),k=cos(a);
        return mat3(1,0,0,0,k.x,s.x,0,-s.x,k.x)*mat3(k.y,0,-s.y,0,1,0,s.y,0,k.y)*mat3(k.z,s.z,0,-s.z,k.z,0,0,0,1); }
      float ez(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
      void main(){
        float a = 1. - ez((intro - r.x*.35)/.65);                       // μπαίνει και ενώνεται
        float s = ez((scroll*1.5 - (1.-c.y)*.15 - r.y*.35));            // φεύγει με το scroll
        vec2 ap = vec2(size.y/size.x, 1.);
        float d = length((c-ptr)/ap);
        float m = push*exp(-d*d*26.) + tap*exp(-d*d*2.2);               // δάχτυλο ή ποντίκι
        q = clamp(a + s + m, 0., 1.4);
        vec2 out2 = normalize(c - mix(vec2(.5), ptr, step(.001, push+tap)) + (r.xy-.5)*.35);
        vec3 o = vec3(out2*size*(.62*a + .3*s + .42*m), 0.);
        o.x += (r.z-.5)*size.x*(1.3*a + .7*s);
        o.y += size.y*(s*s*(.25+.75*r.w) + a*(r.w-.5)*.9);
        o.z  = size.x*(a*1.1*r.y + s*(.2+.75*r.x) + m*(.15+.5*r.y));
        o.xy += q*vec2(sin(t*.9+r.x*20.), cos(t*.8+r.y*20.))*size.x*.02;
        mat3 M = rot((r.xyz-.5)*vec3(5.6,5.6,4.4)*q*(1.+.12*sin(t*.5+r.w*9.)));
        vec3 l = M*vec3((p-c)*size, 0.) + o; l.xy += c*size;
        vec2 ce = org + size*.5, w = org + l.xy;
        float z = 1. / (1. - min(l.z, size.x*1.25)/(size.x*1.9));       // προοπτική
        w = ce + (w-ce)*z;
        li = dot(M*vec3(0,0,1), normalize(vec3(-.35,-.5,.8)));
        uv = p; ed = e;
        gl_Position = vec4(w.x/res.x*2.-1., 1.-w.y/res.y*2., -l.z/(size.x*8.), 1.);
      }`;
    const fs = `
      precision mediump float; varying vec2 uv; varying vec3 ed; varying float q, li;
      uniform sampler2D tex; uniform float w;
      void main(){
        float k = min(q*7., 1.);
        vec3 c = texture2D(tex, uv).rgb;
        if(!gl_FrontFacing){ vec2 g = fract(uv*vec2(58.,72.5))-.5;       // πίσω όψη: χαρτί με κουκίδες
          c = mix(vec3(.94,.9,.81), vec3(.66,.9,.12), smoothstep(.31,.25,length(g))); }
        c *= mix(1., .5+.62*abs(li), k);
        float e = min(ed.x, min(ed.y, ed.z));
        c = mix(c, vec3(.94,.9,.81), k*smoothstep(w*2.2, w, e));         // σκισμένη άκρη
        gl_FragColor = vec4(c, 1.);
      }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    [['p', 2, 0], ['c', 2, 2], ['r', 4, 4], ['e', 3, 8]].forEach(([n, l, o]) => { const i = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, l, gl.FLOAT, false, 44, o * 4); });
    const U = n => gl.getUniformLocation(pr, n), u = Object.fromEntries(['res', 'org', 'size', 'ptr', 't', 'intro', 'scroll', 'push', 'tap', 'w'].map(n => [n, U(n)]));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, ...a));
    gl.enable(gl.DEPTH_TEST); gl.frontFace(gl.CW); // ο άξονας y είναι ανάποδα

    let box, W, H, tall = 1, last = ''; const dpr = Math.min(devicePixelRatio || 1, 2);
    const measure = () => {
      const c = cv.getBoundingClientRect(), r = img.getBoundingClientRect();
      const b = [r.left - c.left, r.top - c.top, r.width, r.height];
      if (c.width === W && c.height === H && b.join() === box.join()) return;   // η μπάρα του κινητού στέλνει resize χωρίς να αλλάζει τίποτα
      W = c.width; H = c.height; box = b; tall = cv.parentElement.offsetHeight; last = '';
      cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
    };
    measure(); addEventListener('resize', measure); document.fonts?.ready.then(measure);

    const ptr = [.5, .4]; let want = 0, push = 0, tapAt = -9, t0 = performance.now(), seen = true;
    const where = e => { const r = img.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const hero = cv.parentElement;
    hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const q = where(e); want = q[0] > -.1 && q[0] < 1.1 && q[1] > -.1 && q[1] < 1.1 ? 1 : 0; if (want) { ptr[0] += (q[0] - ptr[0]) * .5; ptr[1] += (q[1] - ptr[1]) * .5; } });
    hero.addEventListener('pointerleave', () => { want = 0; });
    img.addEventListener('click', e => { [ptr[0], ptr[1]] = where(e); tapAt = performance.now(); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) requestAnimationFrame(draw); }).observe(cv);

    function draw(ms) {
      if (!seen) return;
      const t = (ms - t0) / 1000, intro = Math.min(1, Math.max(0, (t - .1) / 1.5)), k = (ms - tapAt) / 1000;
      const scroll = Math.min(1, Math.max(0, (scrollY - 40) / (tall * .8)));
      push += (want * .5 - push) * .09; if (push < .002) push = 0;
      const tap = k < 0 || k > 2.6 ? 0 : k < .16 ? k / .16 : Math.pow(1 - Math.min(1, Math.max(0, (k - .75) / 1.5)), 3);
      const key = [intro, scroll, push, tap, W, box].join();
      if (key !== last || push || (scroll > 0 && scroll < 1)) {          // ακίνητη αφίσα = καμία δουλειά
        last = key;
        gl.uniform2f(u.res, W, H); gl.uniform2f(u.org, box[0], box[1]); gl.uniform2f(u.size, box[2], box[3]); gl.uniform2f(u.ptr, ptr[0], ptr[1]);
        gl.uniform1f(u.t, t); gl.uniform1f(u.intro, intro); gl.uniform1f(u.scroll, scroll); gl.uniform1f(u.push, push); gl.uniform1f(u.tap, tap); gl.uniform1f(u.w, 1.1 / box[2]);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, N);
        img.classList.add('gl');
      }
      requestAnimationFrame(draw);
    }
    cv.addEventListener('webglcontextlost', () => { seen = false; img.classList.remove('gl'); });
  }
}
