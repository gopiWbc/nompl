import * as THREE from 'three';

/* -------- products: colours are sampled from each pack (copy is placeholder) -------- */
const PRODUCTS = [
    { img: 'assets/Product/anjali-gingelly-oil.png', word: 'GINGELLY', name: 'Anjali Cold Pressed Gingelly Oil', tamil: 'அஞ்சலி செக்கு நல்லெண்ணெய்', cat: 'Edible Oil',
      col: ['#e5473a', '#a3161a', '#3f0607'], desc: 'The Queen of Oils. Traditionally cold-pressed sesame oil with a rich aroma, made for everyday South Indian cooking.' },
    { img: 'assets/Product/yenstar-groundnut-15kg-madurai.png', word: 'GROUNDNUT', name: 'Yenstar Cold Pressed Groundnut Oil', tamil: 'கடலை எண்ணெய்', cat: 'Edible Oil',
      col: ['#f39a3a', '#b5520c', '#3d1a03'], desc: 'Pure groundnut oil pressed from selected nuts, keeping its natural flavour for frying and tempering.' },
    { img: 'assets/Product/Sunlora-sunflower-15kg-madurai.png', word: 'SUNFLOWER', name: 'Sunlora Refined Sunflower Oil', tamil: 'சூரியகாந்தி எண்ணெய்', cat: 'Edible Oil',
      col: ['#f0bf2c', '#b07a06', '#3e2a02'], desc: 'Light, clear refined sunflower oil for healthy everyday cooking.' },
];
const N = PRODUCTS.length;
const TOTAL_P = N + 0.5;   // 0..1 hero → first product, then 1 unit per product
const UNIT_VH = 0.68;
const GLOW_OPACITY = 0.45;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let start = 0;                           // showcase starts from the pack that was in front of the stack
const ord = (n) => (start + n) % N;
const glow = (c) => `radial-gradient(ellipse 26% 43% at 50% 52%, ${c[0]}7a 0%, ${c[0]}30 42%, transparent 100%)`;

/* -------- DOM -------- */
const $ = (id) => document.getElementById(id);
const section = $('showcase'), stage = $('stage');
const bgBase = $('bg-base'), bgNext = $('bg-next'), contrast = $('scene-contrast'), ring1 = $('ring1'), ring2 = $('ring2');
const wordA = $('word-a'), wordB = $('word-b'), shadow = $('shadow');
const heroLayer = $('hero-layer'), infoLayer = $('info-layer'), progress = $('progress');
const heroVideo = section.querySelector('.hero-video');
const heroScrim = section.querySelector('.hero-video-scrim');
if (reduceMotion) heroVideo?.pause();
else heroVideo?.play().catch(() => {});

const sizeSection = () => { section.style.height = (innerHeight * (1 + TOTAL_P * UNIT_VH)) + 'px'; };
const scrollToUnit = (u) => {
    const scrollable = section.offsetHeight - innerHeight;
    window.scrollTo({ top: section.offsetTop + (u / TOTAL_P) * scrollable, behavior: reduceMotion ? 'auto' : 'smooth' });
};
document.querySelectorAll('[data-goto]').forEach(el => el.addEventListener('click', event => {
    event.preventDefault();
    scrollToUnit(1);
}));

const segs = PRODUCTS.map((p, i) => {
    const s = document.createElement('button'); s.type = 'button'; s.className = 'seg';
    s.title = p.name; s.setAttribute('aria-label', p.name);
    s.addEventListener('click', () => scrollToUnit(1 + i));
    progress.appendChild(s); return s;
});

let shown = -1;
function showInfo(i) {
    const key = i + ':' + start;
    if (key === shown) return;
    shown = key;
    const product = PRODUCTS[ord(i)];
    $('i-cat').textContent = product.cat; $('i-name').textContent = product.name; $('i-tamil').textContent = product.tamil;
    $('i-desc').textContent = product.desc;
}
showInfo(0);

/* -------- WebGL: one quad that draws the pack with an oil-ripple cross-fade -------- */
const canvas = $('webgl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 1024 ? 1.25 : 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);

const MARGIN = 1.3;   // quad is larger than the pack so the ripple has room
const uniforms = {
    uA: { value: null }, uB: { value: null }, uP: { value: 0 }, uT: { value: 0 }, uM: { value: MARGIN },
};
const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
        uniform sampler2D uA, uB; uniform float uP, uT, uM;
        varying vec2 vUv;
        vec4 samp(sampler2D t, vec2 uv) {
            if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
            return texture2D(t, uv);
        }
        void main() {
            vec2 c = (vUv - 0.5) * uM;                    // pack-space, pack spans -0.5..0.5
            float d = length(c);
            vec2 dir = c / max(d, 1e-4);
            float amp = sin(uP * 3.14159);                // ripple strongest mid-transition
            float wave = sin(d * 34.0 - uP * 16.0 - uT * 1.5) * 0.03 * amp;
            vec2 ua = 0.5 + c * (1.0 + uP * 0.35) + dir * wave;          // old pack shrinks + melts
            vec2 ub = 0.5 + c * (1.0 + (1.0 - uP) * 0.35) + dir * wave;  // new pack grows in
            vec4 a = samp(uA, ua), b = samp(uB, ub);
            float aa = a.a * (1.0 - smoothstep(0.1, 0.6, uP));
            float ab = b.a * smoothstep(0.4, 0.9, uP);
            float outA = aa + ab * (1.0 - aa);
            vec3 rgb = (a.rgb * aa + b.rgb * ab * (1.0 - aa)) / max(outA, 1e-4);
            rgb += vec3(1.0, 0.95, 0.85) * max(wave, 0.0) * 6.0 * amp;   // liquid sheen on the crests
            gl_FragColor = vec4(rgb, outA);
            #include <colorspace_fragment>
        }`,
});
const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
scene.add(quad);

const loader = new THREE.TextureLoader();
const textures = await Promise.all(PRODUCTS.map(p => loader.loadAsync(p.img).then(t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
})));
uniforms.uA.value = textures[0]; uniforms.uB.value = textures[0];

/* -------- layout -------- */
let W = 0, H = 0, L;
function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    renderer.setSize(W, H, false);
    camera.left = 0; camera.right = W; camera.top = 0; camera.bottom = -H; camera.updateProjectionMatrix();
    const centerY = (96 + H) / 2;
    const styles = getComputedStyle(stage);
    const nav = parseFloat(styles.getPropertyValue('--nav-height'));
    if (!nav) {
        L = {
            hero: { x: W * .70, y: centerY - 18, s: Math.min((H - 96) * .48, W * .25) },
            scene: { x: W * .5, y: centerY, s: Math.min((H - 96) * .59, W * (W < 1280 ? .29 : .34)) }
        };
    } else {
        // Fit the stack and its caption between the navbar and the actual wrapped copy.
        const wide = styles.getPropertyValue('--side-by-side').trim() === '1';
        const room = (wide ? H : heroLayer.firstElementChild.offsetTop) - nav - $('fan-meta').offsetHeight - 12;
        const sceneRoom = (wide ? H - 36 : infoLayer.firstElementChild.offsetTop) - nav;
        L = {
            hero: { x: W * (wide ? .775 : .5), y: nav + room / 2, s: Math.max(1, Math.min(room * .87, W * (wide ? .31 : .69))) },
            scene: { x: W * (wide ? .74 : .5), y: nav + sceneRoom / 2, s: Math.max(1, Math.min(sceneRoom * .85, W * (wide ? .4 : .86))) }
        };
    }
    const hs = L.hero.s;
    Object.assign(fanWrap.style, { left: (L.hero.x - hs / 2) + 'px', top: (L.hero.y - hs / 2) + 'px', width: hs + 'px', height: hs + 'px' });
    Object.assign(fanGlow.style, { left: (-0.45 * hs) + 'px', top: (-0.45 * hs) + 'px', width: (1.9 * hs) + 'px', height: (1.9 * hs) + 'px' });
    $('fan-meta').style.top = (hs * 1.04 + 6) + 'px';
}

/* -------- hero fanned stack -------- */
const fanWrap = $('fan-wrap'), fan = $('fan'), fanGlow = $('fan-glow');
const SLOTS = [
    { t: 'translate(0,0) rotate(0deg) scale(1)', z: 10, b: 1, dir: 0 },
    { t: 'translate(-26%,2%) rotate(-9deg) scale(.86)', z: 9, b: .72, dir: -1 },
    { t: 'translate(26%,2%) rotate(9deg) scale(.86)', z: 8, b: .72, dir: 1 },
    { t: 'translate(-44%,5%) rotate(-16deg) scale(.74)', z: 7, b: .5, dir: -1 },
    { t: 'translate(44%,5%) rotate(16deg) scale(.74)', z: 6, b: .5, dir: 1 },
];
const HIDDEN = { t: 'translate(0,6%) rotate(0deg) scale(.6)', z: 1, b: .4, dir: 0, hide: true };
let front = 0, fanHover = false, autoTimer = null, captionTimer = null, leaveTimer = null;

fan.replaceChildren();
const cards = PRODUCTS.map((p, j) => {
    const c = document.createElement('div');
    c.className = 'fan-card';
    c.innerHTML = `<div class="fly"><img src="${p.img}" alt="${p.name}"></div>`;
    c.addEventListener('click', () => { bringToFront(j); scrollToUnit(1); });
    fan.appendChild(c);
    return c;
});
const fdots = PRODUCTS.map((p, j) => {
    const d = document.createElement('button');
    d.type = 'button'; d.setAttribute('aria-label', p.name);
    d.addEventListener('click', () => {
        if (targetP() > .01) return;
        bringToFront(j); restartAuto();
    });
    $('fan-dots').appendChild(d);
    return d;
});

function applySlots(skip = null) {
    cards.forEach((c, j) => {
        if (c === skip) return;
        const slot = (j - front + N) % N;
        const s = SLOTS[slot] || HIDDEN;
        c.style.transform = s.t; c.style.zIndex = s.z; c.style.filter = `brightness(${s.b})`;
        c.style.opacity = s.hide ? 0 : 1; c.style.pointerEvents = s.hide ? 'none' : 'auto';
        c.style.setProperty('--dir', s.dir);
        c.classList.toggle('front', slot === 0);
    });
    fanGlow.style.backgroundColor = PRODUCTS[front].col[0];
    fdots.forEach((d, j) => { d.className = 'h-1.5 rounded-full transition-all duration-300 ' + (j === front ? 'w-5 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/80'); });
    const nameEl = $('fan-name');
    if (nameEl.textContent === PRODUCTS[front].name && !nameEl.classList.contains('swap')) return;
    if (!nameEl.textContent) { nameEl.textContent = PRODUCTS[front].name; return; }
    nameEl.classList.add('swap');
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => { nameEl.textContent = PRODUCTS[front].name; nameEl.classList.remove('swap'); }, 220);
}
function bringToFront(k) {
    clearTimeout(leaveTimer);
    cards.forEach(card => card.classList.remove('leaving'));
    front = k; applySlots();
}
function advance() {
    const leaving = cards[front];
    leaving.classList.add('leaving');          // front pack slides out to the right…
    front = (front + 1) % N;
    applySlots(leaving);                       // …while the rest move up one place
    leaveTimer = setTimeout(() => { leaving.classList.remove('leaving'); applySlots(); }, 450);
}
function restartAuto() {
    clearInterval(autoTimer);
    if (reduceMotion) return;
    autoTimer = setInterval(() => { if (!fanHover && targetP() < .01 && !document.hidden) advance(); }, 3200);
}
fan.addEventListener('pointerenter', () => { fanHover = true; });
fan.addEventListener('pointerleave', () => { fanHover = false; });
applySlots();

sizeSection();
layout();
addEventListener('resize', () => {
    sizeSection(); layout(); lastRenderedP = NaN;
    if (window.ScrollTrigger) ScrollTrigger.refresh();
});

const targetP = () => {
    const r = section.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight)) * TOTAL_P;
};

// One wheel gesture advances one scene. Keep the sticky section's regular scroll
// position as the source of truth so progress links, touch and keyboard still work.
let wheelGesture = false;
let wheelQuietTimer;
let wheelLockedUntil = 0;
section.addEventListener('wheel', event => {
    const rect = section.getBoundingClientRect();
    if (rect.top > 1 || rect.bottom < innerHeight - 1 || Math.abs(event.deltaY) < 1) return;

    if (wheelGesture || performance.now() < wheelLockedUntil) {
        event.preventDefault();
        clearTimeout(wheelQuietTimer);
        wheelQuietTimer = setTimeout(() => { wheelGesture = false; }, 220);
        return;
    }
    const direction = Math.sign(event.deltaY);
    const current = Math.round(targetP());
    if ((direction < 0 && current <= 0) || (direction > 0 && current >= N)) return;

    event.preventDefault();
    wheelGesture = true;
    wheelLockedUntil = performance.now() + (reduceMotion ? 220 : 600);
    clearTimeout(wheelQuietTimer);
    wheelQuietTimer = setTimeout(() => { wheelGesture = false; }, 220);
    scrollToUnit(clamp(current + direction, 0, N));
}, { passive: false });

const playhead = { value: 0 };
const hasScrollTrigger = Boolean(window.gsap && window.ScrollTrigger);
if (hasScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const stops = [...Array(N + 1)].map((_, index) => index / TOTAL_P);
    stops.push(1);
    gsap.fromTo(playhead, { value: 0 }, {
        value: TOTAL_P, ease: 'none',
        scrollTrigger: {
            trigger: section, start: 'top top', end: 'bottom bottom',
            scrub: reduceMotion ? true : .28,
            invalidateOnRefresh: true,
            snap: reduceMotion ? false : {
                snapTo: stops, directional: true, inertia: false,
                delay: .12, duration: { min: .25, max: .52 }, ease: 'power2.inOut',
            },
        },
    });
}
let p = targetP();
const clock = new THREE.Clock();
let lastA = -2, lastB = -2, lastStart = -1;
let sceneStartLocked = false, lastRenderedP = NaN, lastFly = -1;
// Fonts, product titles and the mobile browser toolbar can change the space available.
const reflow = new ResizeObserver(() => {
    layout();
    lastRenderedP = NaN;
});
[stage, heroLayer.firstElementChild, infoLayer.firstElementChild, $('fan-meta')].forEach(el => reflow.observe(el));
restartAuto();

function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime;
    const r = section.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;

    p = hasScrollTrigger ? playhead.value : p + (targetP() - p) * (1 - Math.exp(-dt * 8));
    if (targetP() < .01) { sceneStartLocked = false; start = front; }
    else if (!sceneStartLocked) { start = front; sceneStartLocked = true; }
    if (Math.abs(p - lastRenderedP) < .0003 && start === lastStart) return;
    lastRenderedP = p;
    if (start !== lastStart) {
        segs.forEach((s, n) => {
            s.title = PRODUCTS[ord(n)].name;
            s.setAttribute('aria-label', s.title);
        });
        lastStart = start;
    }

    // where are we: i = -1 is the hero, then products 0..N-1; f is progress inside the unit
    const k = p - 1;
    let i = Math.floor(k), f = k - i, prog;
    if (i < 0) { i = -1; prog = smooth(0.1, 0.9, f); }
    else if (i >= N - 1) { i = N - 1; prog = 0; }
    else prog = smooth(0.45, 0.95, f);           // hold first half, transition second half
    const A = Math.max(i, 0), B = i < 0 ? 0 : Math.min(i + 1, N - 1);
    const oA = ord(A), oB = ord(B);

    // product position / size
    const pos = i < 0 ? { x: lerp(L.hero.x, L.scene.x, prog), y: lerp(L.hero.y, L.scene.y, prog), s: lerp(L.hero.s, L.scene.s, prog) } : L.scene;
    const px = pos.x, py = pos.y;
    quad.position.set(px, -py, 0);
    quad.scale.set(pos.s * MARGIN, pos.s * MARGIN, 1);
    if (oA !== lastA || oB !== lastB) { uniforms.uA.value = textures[oA]; uniforms.uB.value = textures[oB]; lastA = oA; lastB = oB; }

    // hand-off: DOM stack while resting in the hero, WebGL pack once scrolling starts
    const heroPhase = i < 0;
    if (heroScrim) heroScrim.style.opacity = heroPhase ? 1 - .7 * prog : .3;
    const handoff = heroPhase ? smooth(0, .28, prog) : 1;
    quad.visible = handoff > 0;
    canvas.style.opacity = handoff;
    const fly = heroPhase ? smooth(0, .6, prog) : 1;
    if (Math.abs(fly - lastFly) > .001) {
        cards.forEach((card, n) => {
            const dir = SLOTS[(n - front + N) % N]?.dir || 0;
            card.style.setProperty('--fly-x', `${(dir * fly * 160).toFixed(1)}px`);
            card.style.setProperty('--fly-y', `${(-fly * 30).toFixed(1)}px`);
            card.style.setProperty('--fly-scale', (1 - fly * .25).toFixed(3));
            card.style.setProperty('--fly-opacity', Math.max(0, 1 - fly * 1.6).toFixed(3));
            if (n === front) card.style.opacity = heroPhase ? (1 - handoff).toFixed(3) : '0';
        });
        lastFly = fly;
    }
    fanWrap.style.opacity = heroPhase ? 1 - smooth(0, .32, prog) : 0;
    fanWrap.style.visibility = heroPhase && prog < .35 ? 'visible' : 'hidden';
    const metaOp = heroPhase ? 1 - smooth(0, 0.35, prog) : 0;
    $('fan-meta').style.opacity = metaOp; fanGlow.style.opacity = 0.55 * metaOp;
    uniforms.uP.value = i < 0 ? 0 : prog;
    uniforms.uT.value = time;

    shadow.style.width = pos.s * 0.62 + 'px'; shadow.style.height = pos.s * 0.09 + 'px';
    shadow.style.left = (px - pos.s * 0.31) + 'px'; shadow.style.top = (pos.y + pos.s * 0.45) + 'px';
    shadow.style.opacity = (i < 0 ? prog : 1) * (1 - 0.6 * Math.sin(prog * Math.PI) * (i < 0 ? 0 : 1));

    // A contained product-colour glow transitions over the neutral mill sketch.
    const diag = Math.hypot(Math.max(px, W - px), Math.max(py, H - py));
    const radius = prog * diag * 1.02;
    bgBase.style.background = i < 0 ? 'transparent' : glow(PRODUCTS[oA].col);
    bgNext.style.background = glow(PRODUCTS[oB].col);
    bgNext.style.clipPath = heroPhase ? 'none' : `circle(${radius.toFixed(1)}px at ${px.toFixed(1)}px ${py.toFixed(1)}px)`;
    bgBase.style.opacity = heroPhase ? 0 : GLOW_OPACITY;
    bgNext.style.opacity = heroPhase ? prog * GLOW_OPACITY : GLOW_OPACITY;
    contrast.style.opacity = heroPhase ? prog : 1;
    const ringOp = heroPhase ? 0 : Math.sin(prog * Math.PI);
    [[ring1, 1, 0.55], [ring2, 0.82, 0.3]].forEach(([el, k2, o]) => {
        const rr = radius * k2;
        el.style.width = el.style.height = rr * 2 + 'px';
        el.style.left = (px - rr) + 'px'; el.style.top = (py - rr) + 'px';
        el.style.opacity = ringOp * o;
    });

    // giant words
    wordA.style.top = wordB.style.top = (pos.y - 0.5 * Math.min(innerWidth * 0.14, innerHeight * 0.22)) + 'px';
    if (i < 0) {
        wordA.style.opacity = 0;
        if (wordB.textContent !== PRODUCTS[oA].word) wordB.textContent = PRODUCTS[oA].word;
        wordB.style.opacity = prog * .9;
        wordB.style.transform = `translateY(${(1 - prog) * 60}px)`;
    } else {
        if (wordA.textContent !== PRODUCTS[oA].word) wordA.textContent = PRODUCTS[oA].word;
        if (wordB.textContent !== PRODUCTS[oB].word) wordB.textContent = PRODUCTS[oB].word;
        const same = A === B;
        wordA.style.opacity = .9 * (same ? 1 : 1 - smooth(0, 0.6, prog));
        wordA.style.transform = `translateY(${-prog * 60}px)`;
        wordB.style.opacity = same ? 0 : .9 * smooth(0.4, 1, prog);
        wordB.style.transform = `translateY(${(1 - prog) * 60}px)`;
    }

    // DOM text layers
    const heroOut = i < 0 ? smooth(0, 0.5, prog) : 1;
    heroLayer.style.opacity = 1 - heroOut;
    heroLayer.style.transform = `translateY(${-heroOut * 40}px)`;
    heroLayer.style.visibility = heroOut > 0.99 ? 'hidden' : 'visible';
    const infoIn = i < 0 ? smooth(0.55, 1, prog) : 1;
    infoLayer.style.opacity = infoIn;
    infoLayer.style.visibility = infoIn < 0.01 ? 'hidden' : 'visible';
    progress.style.opacity = infoIn;
    progress.style.pointerEvents = infoIn > 0.5 ? 'auto' : 'none';
    const cur = i < 0 ? 0 : (prog > 0.5 ? B : A);
    showInfo(cur);
    segs.forEach((s, n) => {
        const active = infoIn > 0.5 && n === cur;
        s.classList.toggle('on', active);
        if (active) s.setAttribute('aria-current', 'true');
        else s.removeAttribute('aria-current');
    });

    renderer.render(scene, camera);
}
frame();
