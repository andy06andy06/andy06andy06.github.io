// Desktop renderer. One WebGL2 pass draws a quiet backdrop, the headline in liquid metal,
// and clear glass (app buttons, a lens under the pointer, window rims) that refracts both.
// It reads positions from the live DOM every frame, using these attributes inside `root`:
//   [data-metal-text]    the headline (its real text is rasterised, so it stays editable)
//   [data-app="<id>"]    an app button, containing a [data-drop] element
//   [data-window="<id>"] an open window; its glass rim grows out of the matching app
// Window interiors are frosted with CSS, so they also blur the page text behind them.

const VERTEX = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p*2. - 1., 0, 1); }`;

const fragment = (count: number) => `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uDpr, uT, uK, uTR, uIR;
uniform sampler2D uTex; uniform vec4 uTx;
uniform vec4 uIcon[${count}]; uniform vec4 uWin[${count}]; uniform vec3 uCur, uRipple;
out vec4 o;
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h*h*h*k/6.; }
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float band(float x, float a, float b, float s){ return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
float text(vec2 p){
  if (uTx.z < 1.) return 1e4;
  vec2 q = clamp(p, uTx.xy + 1., uTx.xy + uTx.zw - 1.);
  return texture(uTex, (q - uTx.xy) / uTx.zw).r + length(p - q);
}
// Buttons and the pointer lens: they flow together when close
float drops(vec2 p){
  float d = 1e4;
  for (int i = 0; i < ${count}; i++) {
    vec2 q = p - uIcon[i].xy; float a = atan(q.y, q.x), f = float(i);
    d = smin(d, length(q) - uIcon[i].z - 1.3*sin(a*2. + uT*.6 + f*1.7) - .8*sin(a*3. - uT*.5 + f*2.3), uK);
  }
  return uCur.z > .5 ? smin(d, length(p - uCur.xy) - uCur.z, uK) : d;
}
float wins(vec2 p){
  float d = 1e4;
  for (int i = 0; i < ${count}; i++) if (uWin[i].z > 1.) d = min(d, box(p - uWin[i].xy, uWin[i].zw, min(28., min(uWin[i].z, uWin[i].w))));
  return d;
}
float glass(vec2 p){ return smin(drops(p), wins(p), 24.); }
// Slow folds of soft light: something quiet for the glass to bend
vec3 backdrop(vec2 p){
  vec2 q = p / uRes.y;
  float w = q.x*1.5 - q.y*1.1 + .55*sin(q.y*2.3 + uT*.10) + .30*sin(q.x*2.9 - uT*.08 + q.y*1.4);
  float a = .5 + .5*sin(w*3.1 + uT*.05), b = .5 + .5*sin(w*5.3 - q.y*2.2 - uT*.07);
  float l = .022 + .105*a*a*a + .06*smoothstep(.55, .95, b)*(.35 + .65*a);
  return l * vec3(.93, .98, 1.07) + .012;
}
// The headline is the only metal
vec3 scene(vec2 p){
  vec3 bg = backdrop(p);
  float d = text(p);
  if (d > 1.5) return bg;
  vec2 g = vec2(text(p + vec2(1, 0)) - text(p - vec2(1, 0)), text(p + vec2(0, 1)) - text(p - vec2(0, 1))) / 2.;
  vec2 fl = vec2(sin(p.y*.017 + uT*.4 + 1.7*sin(p.x*.009 - uT*.2)), cos(p.x*.015 - uT*.35 + 1.9*sin(p.y*.011 + uT*.2)));
  vec2 n = g * clamp(1. + d / uTR, 0., 1.) + fl * .12;
  float rim = length(n); if (rim > .999) { n *= .999 / rim; rim = .999; }
  float a = dot(n, normalize(vec2(-.38, -1.)));
  a = sign(a)*pow(abs(a), .62);
  float c = dot(n, normalize(vec2(1., -.38)));
  float e = .06 + .05*smoothstep(-.2, .4, a);
  e += .95 * band(a + .10*c, .46, .80, .09);
  e += .45 * band(rim, .93, 1.2, .035) * smoothstep(-.2, .9, a);
  e += (.26 + .28*smoothstep(-.35, .55, sin(p.y*.045 + p.x*.004 + fl.x*1.1 + uT*.15))) * smoothstep(1., .5, rim);
  e += .14 + .45*band(a, -.99, -.72, .06);
  vec3 metal = pow(clamp(mix(vec3(.90, .95, 1.), vec3(1.), smoothstep(.2, .9, e)) * e / (1. + .16*e), 0., 1.), vec3(.86));
  return mix(bg, metal, smoothstep(.6, -.6, d * min(uDpr, 1.5)));
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y*uDpr - gl_FragCoord.y) / uDpr;
  float crest = 0.; vec2 push = vec2(0); // the ripple bends the view, never the glass itself
  if (uRipple.z > 0.) {
    vec2 v = p - uRipple.xy; float r = length(v), x = (r - uRipple.z*length(uRes)*1.15) / 90.;
    float env = exp(-x*x) * smoothstep(1., .55, uRipple.z);
    push = -v / max(r, 1.) * env * sin(x*2.6) * 16.; crest = env * max(0., -x*.5 + .5);
  }
  float d = glass(p);
  vec3 col;
  if (d < 1.) {
    vec2 g = vec2(glass(p + vec2(1, 0)) - glass(p - vec2(1, 0)), glass(p + vec2(0, 1)) - glass(p - vec2(0, 1))) / 2.;
    float R = wins(p) < drops(p) ? 22. : uIR;
    if (uCur.z > .5) R = mix(R, uCur.z*.55, smoothstep(6., -2., length(p - uCur.xy) - uCur.z));
    float lift = clamp(1. + d / R, 0., 1.);
    // Thick at the rim: light from beyond the edge is pulled in, slightly split by colour
    vec2 bend = g * lift*lift*lift * R * 2.;
    vec3 thru = vec3(scene(p + push + bend*.90).r, scene(p + push + bend).g, scene(p + push + bend*1.10).b);
    float key = dot(g, normalize(vec2(-.55, -1.)));
    vec3 lit = thru * 1.2 + .04 + .10*smoothstep(.1, 1., lift)*smoothstep(-.4, 1., key) + .06*smoothstep(.35, 1., lift)*smoothstep(.2, 1., -key);
    lit += .85 * smoothstep(-2.6, -.8, d) * pow(abs(key), 2.2) * (key > 0. ? 1. : .55);
    lit += .07 * smoothstep(-2.6, -.8, d);
    lit += .16 * band(lift, .62, .86, .10) * pow(max(key, 0.), 3.);
    vec3 under = scene(p + push);
    col = mix(under, lit, smoothstep(.6, -.6, d * min(uDpr, 1.5)));
  } else {
    col = scene(p + push) * (1. - .42*exp(-max(glass(p - vec2(0, 10)), 0.) / 22.));
  }
  col += crest * vec3(.05, .055, .06);
  float nz = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(col + (nz - .5) / 180., 1.);
}`;

const TEXT_PAD = 40;
const RIPPLE_SECONDS = 1.8;
const VISCOSITY = 48; // px over which neighbouring glass merges, at a 1440px wide viewport
const WINDOW_RIM = 10; // px of clear glass showing around a window
const UNIFORMS = ['uRes', 'uDpr', 'uT', 'uK', 'uTR', 'uIR', 'uTx', 'uIcon', 'uWin', 'uCur', 'uRipple'] as const;

type Point = { x: number; y: number };
type Uniforms = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

export interface LiquidGlass {
    // Sends one refracting ripple across the desktop from a point in the viewport
    ripple: (x: number, y: number) => void;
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
export function createLiquidGlass(root: HTMLElement, canvas: HTMLCanvasElement, onLost: () => void): LiquidGlass | null {
    const headline = root.querySelector<HTMLElement>('[data-metal-text]');
    const apps = Array.from(root.querySelectorAll<HTMLElement>('[data-app]'));
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl || !headline || !apps.length) return null;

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
    let pointer: Point | null = null;
    let pointerOnUi = false;
    let lens: Point = { x: 0, y: 0 };
    let lensSize = 0;
    let wave = { x: 0, y: 0, progress: 0 };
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
        wave.progress = still || !wave.progress ? 0 : wave.progress + Math.min(0.1, elapsed) / RIPPLE_SECONDS;
        if (wave.progress >= 1) wave.progress = 0;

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
                ? [win.left - R.left + win.width / 2, win.top - R.top + win.height / 2, win.width / 2 + WINDOW_RIM, win.height / 2 + WINDOW_RIM]
                : [x, y, 0, 0];
            const from = frames[i] ?? target;
            const next = target.map((to, k) => ease(from[k], to, isShown ? 16 : 11));
            frames[i] = next;
            windows.push(...next);
        });

        // A small lens follows a mouse; it shrinks away over windows and when there is no pointer
        const scale = Math.max(0.42, Math.min(1.15, R.width / 1440));
        const showLens = !still && pointer !== null && !pointerOnUi;
        if (pointer) {
            const to = { x: pointer.x - R.left, y: pointer.y - R.top };
            lens = lensSize < 1 ? to : { x: ease(lens.x, to.x, 14), y: ease(lens.y, to.y, 14) };
        }
        lensSize = ease(lensSize, showLens ? 26 * scale : 0, 10);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.round(R.width * dpr);
        const height = Math.round(R.height * dpr);

        // With reduced motion, only redraw when something on the page actually changed
        if (still) {
            const state = [width, height, ...text, ...icons, ...windows, lensSize].join();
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
        gl.uniform1f(uniforms.uK, VISCOSITY * scale);
        gl.uniform1f(uniforms.uTR, textBevel);
        gl.uniform1f(uniforms.uIR, icons[2] * 0.6);
        gl.uniform4fv(uniforms.uTx, text);
        gl.uniform4fv(uniforms.uIcon, icons);
        gl.uniform4fv(uniforms.uWin, windows);
        gl.uniform3f(uniforms.uCur, lens.x, lens.y, lensSize);
        gl.uniform3f(uniforms.uRipple, wave.x, wave.y, wave.progress);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const onMove = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        pointer = { x: e.clientX, y: e.clientY };
        pointerOnUi = e.target instanceof Element && e.target.closest('[data-window], nav') !== null;
    };
    const onLeave = () => { pointer = null; };
    const onFont = () => { textKey = ''; };
    const stop = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('pointermove', onMove);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        document.fonts.removeEventListener('loadingdone', onFont);
        canvas.removeEventListener('webglcontextlost', onContextLost);
    };
    const onContextLost = () => {
        stop();
        onLost();
    };
    window.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.fonts.addEventListener('loadingdone', onFont);
    canvas.addEventListener('webglcontextlost', onContextLost);
    const ripple = (x: number, y: number) => {
        if (reduced.matches) return;
        const R = root.getBoundingClientRect();
        wave = { x: x - R.left, y: y - R.top, progress: 0.001 };
    };
    const title = headline.getBoundingClientRect();
    ripple(title.left, title.top + title.height / 2);
    render(last);

    return {
        ripple,
        destroy: stop,
    };
}
