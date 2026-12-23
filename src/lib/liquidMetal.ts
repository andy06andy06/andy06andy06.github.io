// Liquid-metal renderer. One WebGL2 field draws the headline, the app drops, the pointer
// drop and the window frames, so they can melt into each other. It reads their positions
// from the live DOM every frame, using these attributes inside `root`:
//   [data-metal-text]    the headline (its real text is rasterised, so it stays editable)
//   [data-app="<id>"]    an app button, containing a [data-drop] element
//   [data-window="<id>"] an open window, framed in metal and poured from the matching app

const VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p*2. - 1., 0, 1); }`;

const fragment = (count: number) => `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uDpr, uT, uPour, uK, uTR, uIR;
uniform sampler2D uTex; uniform vec4 uTx;
uniform vec4 uIcon[${count}]; uniform vec4 uWin[${count}]; uniform vec3 uCur[3];
out vec4 o;
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h*h*h*k/6.; }
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float text(vec2 p){
  if (uTx.z < 1.) return 1e4;
  vec2 q = clamp(p, uTx.xy + 1., uTx.xy + uTx.zw - 1.);
  return texture(uTex, (q - uTx.xy) / uTx.zw).r + length(p - q);
}
float drops(vec2 p){
  float d = 1e4;
  for (int i = 0; i < ${count}; i++) {
    vec2 q = p - uIcon[i].xy; float a = atan(q.y, q.x), f = float(i);
    float w = 2.6*sin(a*2. + uT*.9 + f*1.7) + 1.8*sin(a*3. - uT*.7 + f*2.3);
    d = smin(d, length(q) - uIcon[i].z - w*(1. + uIcon[i].w), uK);
  }
  return d;
}
float curs(vec2 p){
  float d = 1e4;
  for (int i = 0; i < 3; i++) if (uCur[i].z > .5) d = smin(d, length(p - uCur[i].xy) - uCur[i].z, uK);
  return d;
}
float wins(vec2 p){
  float d = 1e4;
  for (int i = 0; i < ${count}; i++) if (uWin[i].z > 1.) d = smin(d, box(p - uWin[i].xy, uWin[i].zw, min(26., min(uWin[i].z, uWin[i].w))), 30.);
  return d;
}
float map(vec2 p){ return smin(smin(smin(text(p), curs(p), uK), drops(p), uK), wins(p), 30.) - uPour*900.; }
float band(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y) / uDpr;
  float d = map(p);
  vec3 bg = vec3(.031, .034, .037) + vec3(.045, .048, .052) * exp(-max(d, 0.) / 70.);
  vec3 col = bg;
  if (d < 1.5) {
    float s = 1.;
    vec2 g = vec2(map(p + vec2(s, 0)) - map(p - vec2(s, 0)), map(p + vec2(0, s)) - map(p - vec2(0, s))) / (2.*s);
    float wt = exp(-max(text(p), 0.) / 10.), wd = exp(-max(drops(p), 0.) / 10.), ww = exp(-max(wins(p), 0.) / 10.), wc = exp(-max(curs(p), 0.) / 10.);
    float sum = wt + wd + ww + wc + 1e-4;
    float R = (wt*uTR + wd*uIR + ww*58. + wc*20.) / sum;
    float tx = (wt + .6*wc) / sum;
    float lift = clamp(1. + d / R, 0., 1.);
    vec2 fl = vec2(sin(p.y*.017 + uT*.7 + 1.7*sin(p.x*.009 - uT*.4)), cos(p.x*.015 - uT*.6 + 1.9*sin(p.y*.011 + uT*.3)));
    vec2 n = g * lift + fl * (.07 + .07*tx + .75*min(uPour*3., 1.));
    float m = length(n); if (m > .999) n *= .999 / m;
    float a = dot(n, normalize(vec2(-.38, -1.)));
    float c = dot(n, normalize(vec2(1., -.38)));
    a = mix(a, sign(a)*pow(abs(a), .62), tx);
    float rim = length(n);
    float u = a - .42*c*c*(1. - tx) + .10*c;
    float e = .03 + .05*smoothstep(-.2, .4, a);
    e += 1.05 * band(u, .46, .80, .07) * smoothstep(.95, .70, abs(c));
    e += .55 * band(rim, .93, 1.2, .035) * smoothstep(-.2, .9, a);
    e += .55 * smoothstep(.45, .95, -a - .30*c) * band(rim, .72, .90, .06);
    e += .95 * band(rim, .95, 1.2, .025) * smoothstep(.1, .8, -a);
    e += .30 * band(rim, .80, .93, .05) * smoothstep(.55, .95, c);
    float hz = sin(p.y*.045 + p.x*.004 + fl.x*1.1 + uT*.25);
    e += tx * (.20 + .34*smoothstep(-.35, .55, hz)) * smoothstep(1., .5, rim);
    e += tx * (.14 + .55*band(a, -.99, -.72, .06));
    vec3 metal = mix(vec3(.90, .95, 1.), vec3(1.), smoothstep(.2, .9, e)) * e;
    metal = metal / (1. + .16*metal);
    metal = pow(clamp(metal, 0., 1.), vec3(.86));
    col = mix(bg, metal, smoothstep(.6, -.6, d * min(uDpr, 1.5)));
  }
  float nz = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(col + (nz - .5) / 200., 1.);
}`;

const TEXT_PAD = 40;
const POUR_SECONDS = 1.7;
const VISCOSITY = 61; // px over which neighbouring shapes merge, at a 1440px wide viewport
const FRAME_BEZEL = 9; // px of metal showing around a window
const UNIFORMS = ['uRes', 'uDpr', 'uT', 'uPour', 'uK', 'uTR', 'uIR', 'uTx', 'uIcon', 'uWin', 'uCur'] as const;

type Point = { x: number; y: number };
type Uniforms = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

export interface LiquidMetal {
    // Floods the screen with metal, which then recedes into the headline and drops
    pour: () => void;
    destroy: () => void;
}

// 1D pass of the Felzenszwalb-Huttenlocher squared distance transform
function edt1d(f: Float64Array, n: number, v: Int32Array, z: Float64Array, q: Float64Array) {
    v[0] = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    for (let i = 0; i < n; i++) q[i] = f[i];
    for (let i = 1, k = 0, s = 0; i < n; i++) {
        do {
            const r = v[k];
            s = (q[i] - q[r] + i * i - r * r) / (i - r) / 2;
        } while (s <= z[k] && --k > -1);
        k++;
        v[k] = i;
        z[k] = s;
        z[k + 1] = 1e20;
    }
    for (let i = 0, k = 0; i < n; i++) {
        while (z[k + 1] < i) k++;
        const r = v[k];
        f[i] = q[r] + (i - r) * (i - r);
    }
}

function edt(a: Float64Array, w: number, h: number) {
    const m = Math.max(w, h);
    const f = new Float64Array(m);
    const v = new Int32Array(m);
    const z = new Float64Array(m + 1);
    const q = new Float64Array(m);
    for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) f[y] = a[y * w + x];
        edt1d(f, h, v, z, q);
        for (let y = 0; y < h; y++) a[y * w + x] = f[y];
    }
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) f[x] = a[y * w + x];
        edt1d(f, w, v, z, q);
        for (let x = 0; x < w; x++) a[y * w + x] = f[x];
    }
}

function boxBlur(a: Float32Array, w: number, h: number, r: number) {
    const t = new Float32Array(a.length);
    const k = 2 * r + 1;
    const clamp = (v: number, m: number) => Math.min(m, Math.max(0, v));
    for (let y = 0; y < h; y++) {
        const o = y * w;
        let s = 0;
        for (let i = -r; i <= r; i++) s += a[o + clamp(i, w - 1)];
        for (let x = 0; x < w; x++) {
            t[o + x] = s / k;
            s += a[o + clamp(x + r + 1, w - 1)] - a[o + clamp(x - r, w - 1)];
        }
    }
    for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += t[clamp(i, h - 1) * w + x];
        for (let y = 0; y < h; y++) {
            a[y * w + x] = s / k;
            s += t[clamp(y + r + 1, h - 1) * w + x] - t[clamp(y - r, h - 1) * w + x];
        }
    }
}

// Signed distance field of the headline as laid out right now, slightly blurred so the
// strokes read as inflated liquid. Returns null while its font has not painted yet.
function headlineField(el: HTMLElement) {
    const cs = getComputedStyle(el);
    const fontSize = parseFloat(cs.fontSize);
    const box = el.getBoundingClientRect();
    if (box.width < 2) return null;
    const w = Math.ceil(box.width + TEXT_PAD * 2);
    const h = Math.ceil(box.height + TEXT_PAD * 2);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.font = `${cs.fontWeight} ${fontSize}px ${cs.fontFamily}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;

    // Draw word by word at the position the browser gave each word, so line wraps match
    const ascent = ctx.measureText('Hg').fontBoundingBoxAscent;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        for (const m of Array.from(node.data.matchAll(/[^\s-]+-?|-/g))) {
            range.setStart(node, m.index ?? 0);
            range.setEnd(node, (m.index ?? 0) + m[0].length);
            const r = range.getClientRects()[0];
            if (r) ctx.fillText(m[0], r.left - box.left + TEXT_PAD, r.top - box.top + TEXT_PAD + ascent);
        }
    }

    const px = ctx.getImageData(0, 0, w, h).data;
    const size = w * h;
    const outer = new Float64Array(size);
    const inner = new Float64Array(size);
    let painted = false;
    for (let i = 0; i < size; i++) {
        const a = px[i * 4 + 3] / 255;
        if (a === 0) {
            outer[i] = 1e12;
        } else if (a === 1) {
            inner[i] = 1e12;
            painted = true;
        } else {
            const d = 0.5 - a;
            outer[i] = d > 0 ? d * d : 0;
            inner[i] = d < 0 ? d * d : 0;
        }
    }
    if (!painted) return null;
    edt(outer, w, h);
    edt(inner, w, h);

    const field = new Float32Array(size);
    for (let i = 0; i < size; i++) {
        field[i] = Math.max(-400, Math.min(400, Math.sqrt(outer[i]) - Math.sqrt(inner[i])));
    }
    const r = Math.max(1, Math.round(fontSize * 0.018));
    boxBlur(field, w, h, r);
    boxBlur(field, w, h, r);
    for (let i = 0; i < size; i++) field[i] -= fontSize * 0.006;
    return { field, w, h, bevel: fontSize * 0.098 };
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    if (!gl.isContextLost()) console.error(gl.getShaderInfoLog(shader));
    return null;
}

// Returns null when WebGL2 is unavailable: the page then stays usable with its plain styles.
// `onLost` fires if the GPU context goes away, so the page can fall back the same way.
export function createLiquidMetal(root: HTMLElement, canvas: HTMLCanvasElement, onLost: () => void): LiquidMetal | null {
    const headline = root.querySelector<HTMLElement>('[data-metal-text]');
    const hero = root.querySelector<HTMLElement>('[data-metal-hero]');
    const apps = Array.from(root.querySelectorAll<HTMLElement>('[data-app]'));
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl || !headline || !hero || !apps.length) return null;

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragment(apps.length));
    const program = gl.createProgram();
    if (!vs || !fs || !program) return null;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    const uniforms = {} as Uniforms;
    UNIFORMS.forEach((name) => { uniforms[name] = gl.getUniformLocation(program, name); });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hover = apps.map(() => 0);
    const frames: (number[] | null)[] = apps.map(() => null);
    let trail: Point[] | null = null;
    let pointer: Point | null = null;
    let pourLeft = reduced.matches ? 0 : 1;
    let clock = 3;
    let last = performance.now();
    let raf = 0;
    let textKey = '';
    let textSize = [0, 0];
    let textBevel = 10;
    let drawnKey = '';

    const drawText = () => {
        const text = headlineField(headline);
        if (!text) {
            textKey = '';
            return;
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, text.w, text.h, 0, gl.RED, gl.FLOAT, text.field);
        textSize = [text.w, text.h];
        textBevel = text.bevel;
        drawnKey = '';
    };

    const render = (now: number) => {
        raf = requestAnimationFrame(render);
        const elapsed = Math.max(0, now - last) / 1000;
        last = now;
        const dt = Math.min(0.05, elapsed);
        const still = reduced.matches;
        if (!still) clock += dt;

        const R = root.getBoundingClientRect();
        if (R.width < 2 || R.height < 2) return;
        const title = headline.getBoundingClientRect();
        const key = [headline.textContent, title.width, title.height, getComputedStyle(headline).fontSize].join('|');
        if (key !== textKey) {
            textKey = key;
            drawText();
        }
        const text = [title.left - R.left - TEXT_PAD, title.top - R.top - TEXT_PAD, ...textSize];

        const ease = (value: number, to: number, rate: number) => still ? to : value + (to - value) * (1 - Math.exp(-rate * dt));
        pourLeft = still ? 0 : Math.max(0, pourLeft - Math.min(0.25, elapsed) / POUR_SECONDS);
        const pour = pourLeft ** 3;
        hero.style.opacity = String(1 - Math.min(1, pour * 14));

        const icons: number[] = [];
        const windows: number[] = [];
        apps.forEach((app, i) => {
            const drop = (app.querySelector('[data-drop]') ?? app).getBoundingClientRect();
            hover[i] = ease(hover[i], app.matches(':hover, :focus-visible') ? 1 : 0, 9);
            const x = drop.left - R.left + drop.width / 2;
            const y = drop.top - R.top + drop.height / 2;
            icons.push(x, y, drop.width / 2 - 6 + hover[i] * 7, hover[i]);

            const win = root.querySelector(`[data-window="${app.dataset.app}"]`)?.getBoundingClientRect();
            const isShown = !!win && win.width > 1;
            const target = isShown
                ? [win.left - R.left + win.width / 2, win.top - R.top + win.height / 2, win.width / 2 + FRAME_BEZEL, win.height / 2 + FRAME_BEZEL]
                : [x, y, 0, 0];
            const from = frames[i] ?? target;
            const next = target.map((to, k) => ease(from[k], to, isShown ? 16 : 11));
            frames[i] = next;
            windows.push(...next);
        });

        // The loose drop follows the pointer, or drifts along the top of the headline when there is none
        const scale = Math.max(0.42, Math.min(1.15, R.width / 1440));
        const lead = !still && pointer ? { x: pointer.x - R.left, y: pointer.y - R.top } : {
            x: title.left - R.left + title.width * (0.5 + 0.46 * Math.sin(clock * 0.33)),
            y: title.top - R.top - 6 * scale + 9 * scale * Math.cos(clock * 0.8),
        };
        let ahead = lead;
        trail = (trail ?? [lead, lead, lead]).map((p, i) => {
            const rate = pointer ? 13 - i * 3 : 4;
            ahead = { x: ease(p.x, ahead.x, rate), y: ease(p.y, ahead.y, rate) };
            return ahead;
        });
        const drops = trail.flatMap((p, i) => [p.x, p.y, 22 * scale * [1, 0.72, 0.46][i]]);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.round(R.width * dpr);
        const height = Math.round(R.height * dpr);

        // With reduced motion, only redraw when something on the page actually changed
        if (still) {
            const state = [width, height, ...text, ...icons, ...windows, ...drops].join();
            if (state === drawnKey) return;
            drawnKey = state;
        } else {
            drawnKey = '';
        }

        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        gl.viewport(0, 0, width, height);
        gl.uniform2f(uniforms.uRes, width / dpr, height / dpr);
        gl.uniform1f(uniforms.uDpr, dpr);
        gl.uniform1f(uniforms.uT, clock);
        gl.uniform1f(uniforms.uPour, pour);
        gl.uniform1f(uniforms.uK, VISCOSITY * scale);
        gl.uniform1f(uniforms.uTR, textBevel);
        gl.uniform1f(uniforms.uIR, icons[2] * 0.76);
        gl.uniform4fv(uniforms.uTx, text);
        gl.uniform4fv(uniforms.uIcon, icons);
        gl.uniform4fv(uniforms.uWin, windows);
        gl.uniform3fv(uniforms.uCur, drops);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const onMove = (e: PointerEvent) => { if (e.pointerType !== 'touch') pointer = { x: e.clientX, y: e.clientY }; };
    const onLeave = () => { pointer = null; };
    const onFont = () => { textKey = ''; };
    const stop = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('pointermove', onMove);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        document.fonts.removeEventListener('loadingdone', onFont);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        hero.style.opacity = '';
    };
    const onContextLost = () => {
        stop();
        onLost();
    };
    window.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.fonts.addEventListener('loadingdone', onFont);
    canvas.addEventListener('webglcontextlost', onContextLost);
    render(last);

    return {
        pour: () => { if (!reduced.matches) pourLeft = 1; },
        destroy: stop,
    };
}
