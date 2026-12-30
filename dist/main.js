const STATE_LEN = 12288;
const INST_MAX = 1536;
const INST_FLOATS = 24;
const HUD_LEN = 32;
const SFX_LEN = 64;
const POP_MAX = 24;
const POP_OUT_FLOATS = 6;
const POP_OUT_LEN = POP_MAX * POP_OUT_FLOATS;
const MESH_COUNT = 19;
const MAX_MESH_FLOATS = 131072;
const VERTEX_FLOATS = 10;
const LB_STORAGE_KEY = 'galactic_cluck_scores_v1';

// ── Matrix Helpers (column-major) ───────────────────────────────────────────
function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let zl = Math.hypot(zx, zy, zz) || 1;
  zx /= zl; zy /= zl; zz /= zl;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  let xl = Math.hypot(xx, xy, xz) || 1;
  xx /= xl; xy /= xl; xz /= xl;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1,
  ]);
}

function mat4Mul(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const c4 = col * 4;
    const b0 = b[c4], b1 = b[c4 + 1], b2 = b[c4 + 2], b3 = b[c4 + 3];
    for (let row = 0; row < 4; row++) {
      out[c4 + row] = a[row] * b0 + a[4 + row] * b1 + a[8 + row] * b2 + a[12 + row] * b3;
    }
  }
  return out;
}

function mat4Invert(m) {
  const inv = new Float32Array(16);
  inv[0] = m[5]*m[10]*m[15] - m[5]*m[11]*m[14] - m[9]*m[6]*m[15] + m[9]*m[7]*m[14] + m[13]*m[6]*m[11] - m[13]*m[7]*m[10];
  inv[4] = -m[4]*m[10]*m[15] + m[4]*m[11]*m[14] + m[8]*m[6]*m[15] - m[8]*m[7]*m[14] - m[12]*m[6]*m[11] + m[12]*m[7]*m[10];
  inv[8] = m[4]*m[9]*m[15] - m[4]*m[11]*m[13] - m[8]*m[5]*m[15] + m[8]*m[7]*m[13] + m[12]*m[5]*m[11] - m[12]*m[7]*m[9];
  inv[12] = -m[4]*m[9]*m[14] + m[4]*m[10]*m[13] + m[8]*m[5]*m[14] - m[8]*m[6]*m[13] - m[12]*m[5]*m[10] + m[12]*m[6]*m[9];
  inv[1] = -m[1]*m[10]*m[15] + m[1]*m[11]*m[14] + m[9]*m[2]*m[15] - m[9]*m[3]*m[14] - m[13]*m[2]*m[11] + m[13]*m[3]*m[10];
  inv[5] = m[0]*m[10]*m[15] - m[0]*m[11]*m[14] - m[8]*m[2]*m[15] + m[8]*m[3]*m[14] + m[12]*m[2]*m[11] - m[12]*m[3]*m[10];
  inv[9] = -m[0]*m[9]*m[15] + m[0]*m[11]*m[13] + m[8]*m[1]*m[15] - m[8]*m[3]*m[13] - m[12]*m[1]*m[11] + m[12]*m[3]*m[9];
  inv[13] = m[0]*m[9]*m[14] - m[0]*m[10]*m[13] - m[8]*m[1]*m[14] + m[8]*m[2]*m[13] + m[12]*m[1]*m[10] - m[12]*m[2]*m[9];
  inv[2] = m[1]*m[6]*m[15] - m[1]*m[7]*m[14] - m[5]*m[2]*m[15] + m[5]*m[3]*m[14] + m[13]*m[2]*m[7] - m[13]*m[3]*m[6];
  inv[6] = -m[0]*m[6]*m[15] + m[0]*m[7]*m[14] + m[4]*m[2]*m[15] - m[4]*m[3]*m[14] - m[12]*m[2]*m[7] + m[12]*m[3]*m[6];
  inv[10] = m[0]*m[5]*m[15] - m[0]*m[7]*m[13] - m[4]*m[1]*m[15] + m[4]*m[3]*m[13] + m[12]*m[1]*m[7] - m[12]*m[3]*m[5];
  inv[14] = -m[0]*m[5]*m[14] + m[0]*m[6]*m[13] + m[4]*m[1]*m[14] - m[4]*m[2]*m[13] - m[12]*m[1]*m[6] + m[12]*m[2]*m[5];
  inv[3] = -m[1]*m[6]*m[11] + m[1]*m[7]*m[10] + m[5]*m[2]*m[11] - m[5]*m[3]*m[10] - m[9]*m[2]*m[7] + m[9]*m[3]*m[6];
  inv[7] = m[0]*m[6]*m[11] - m[0]*m[7]*m[10] - m[4]*m[2]*m[11] + m[4]*m[3]*m[10] + m[8]*m[2]*m[7] - m[8]*m[3]*m[6];
  inv[11] = -m[0]*m[5]*m[11] + m[0]*m[7]*m[9] + m[4]*m[1]*m[11] - m[4]*m[3]*m[9] - m[8]*m[1]*m[7] + m[8]*m[3]*m[5];
  inv[15] = m[0]*m[5]*m[10] - m[0]*m[6]*m[9] - m[4]*m[1]*m[10] + m[4]*m[2]*m[9] + m[8]*m[1]*m[6] - m[8]*m[2]*m[5];
  let det = m[0]*inv[0] + m[1]*inv[4] + m[2]*inv[8] + m[3]*inv[12];
  if (Math.abs(det) < 1e-8) return null;
  det = 1.0 / det;
  for (let i = 0; i < 16; i++) inv[i] *= det;
  return inv;
}

function unproject(invVP, nx, ny, nz) {
  const x = invVP[0]*nx + invVP[4]*ny + invVP[8]*nz + invVP[12];
  const y = invVP[1]*nx + invVP[5]*ny + invVP[9]*nz + invVP[13];
  const z = invVP[2]*nx + invVP[6]*ny + invVP[10]*nz + invVP[14];
  const w = invVP[3]*nx + invVP[7]*ny + invVP[11]*nz + invVP[15];
  return [x / w, y / w, z / w];
}

function projectToScreen(vp, x, y, z, width, height) {
  const cx = vp[0]*x + vp[4]*y + vp[8]*z + vp[12];
  const cy = vp[1]*x + vp[5]*y + vp[9]*z + vp[13];
  const cw = vp[3]*x + vp[7]*y + vp[11]*z + vp[15];
  if (cw <= 0.1) return null;
  const ndcX = cx / cw;
  const ndcY = cy / cw;
  return [(ndcX * 0.5 + 0.5) * width, (1.0 - (ndcY * 0.5 + 0.5)) * height];
}

// ── Saved High Scores & Pilot Ranks ─────────────────────────────────────────
function getPilotRank(score) {
  if (score >= 60000) return 'Supreme Rooster';
  if (score >= 35000) return 'Colonel Crispy';
  if (score >= 18000) return 'Wing Commander';
  if (score >= 8000) return 'Feather Duster';
  if (score >= 2500) return 'Egg Scrambler';
  return 'Hatchling Recruit';
}

function loadScores() {
  try {
    const raw = localStorage.getItem(LB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRunScore(score, wave, kills) {
  const cleanScore = Math.floor(score);
  if (cleanScore <= 0) return loadScores();
  const list = loadScores();
  list.push({
    score: cleanScore,
    wave: wave | 0,
    kills: kills | 0,
    rank: getPilotRank(cleanScore),
  });
  list.sort((a, b) => b.score - a.score);
  const top5 = list.slice(0, 5);
  try {
    localStorage.setItem(LB_STORAGE_KEY, JSON.stringify(top5));
  } catch {}
  return top5;
}

// ── Procedural Web Audio Arcade Synth + Dynamic Music Beat ──────────────────
class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmEnabled = true;
    this.stepIdx = 0;
    this.nextNoteTime = 0;
  }
  unlock() {
    if (!this.ctx && (this.sfxEnabled || this.bgmEnabled)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        this.ctx = new Ctx();
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(type, f0, f1, dur, gainVal = 0.12, delay = 0) {
    if (!this.sfxEnabled || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + dur);
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }
  bgmNote(type, freq, dur, gainVal, startAt) {
    if (!this.bgmEnabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    g.gain.setValueAtTime(gainVal, startAt);
    g.gain.exponentialRampToValueAtTime(0.0008, startAt + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.01);
  }
  tickMusic(active, bossActive, bossRage) {
    if (!this.bgmEnabled || !this.ctx || !active) {
      if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.06;
      return;
    }
    const bpm = bossRage ? 168 : bossActive ? 152 : 132;
    const stepDur = 60 / bpm / 2; // eighth notes
    const bassSeq = bossActive
      ? [110, 110, 130.81, 110, 146.83, 130.81, 116.54, 98]
      : [110, 110, 164.81, 110, 130.81, 130.81, 146.83, 164.81];
    const arpSeq = bossActive
      ? [440, 523.25, 659.25, 587.33, 440, 622.25, 523.25, 466.16]
      : [440, 523.25, 659.25, 880, 659.25, 523.25, 587.33, 659.25];

    while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
      const idx = this.stepIdx % 8;
      this.bgmNote('triangle', bassSeq[idx], stepDur * 0.85, 0.055, this.nextNoteTime);
      if (this.stepIdx % 2 === 0 || bossActive) {
        this.bgmNote('square', arpSeq[idx], stepDur * 0.55, bossRage ? 0.026 : 0.018, this.nextNoteTime);
      }
      this.nextNoteTime += stepDur;
      this.stepIdx++;
    }
  }
  noise(dur, gainVal = 0.15, filterFreq = 900) {
    if (!this.sfxEnabled || !this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * dur);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
  }
  play(id) {
    if (!this.sfxEnabled || !this.ctx) return;
    switch (id) {
      case 1: this.tone('sawtooth', 880, 260, 0.08, 0.06); break;
      case 2: this.tone('triangle', 520, 140, 0.11, 0.08); break;
      case 3: this.tone('square', 680, 310, 0.055, 0.045); break;
      case 4: this.tone('sawtooth', 1240, 380, 0.13, 0.07); break;
      case 5: this.tone('triangle', 260, 95, 0.06, 0.07); break;
      case 6:
        this.tone('sawtooth', 620, 920, 0.06, 0.08);
        this.tone('sawtooth', 880, 340, 0.12, 0.07, 0.05);
        this.noise(0.14, 0.10, 1600);
        break;
      case 7: this.tone('square', 170, 75, 0.09, 0.09); break;
      case 8:
        this.noise(0.7, 0.25, 650);
        this.tone('sawtooth', 220, 40, 0.65, 0.18);
        this.tone('triangle', 440, 880, 0.35, 0.12, 0.25);
        break;
      case 9: this.noise(0.07, 0.05, 2200); break;
      case 10:
        this.tone('triangle', 523, 523, 0.09, 0.11, 0);
        this.tone('triangle', 659, 659, 0.09, 0.11, 0.07);
        this.tone('triangle', 784, 1046, 0.18, 0.12, 0.14);
        break;
      case 11: this.tone('sine', 740, 1180, 0.09, 0.09); break;
      case 12:
        this.noise(0.55, 0.24, 900);
        this.tone('sine', 280, 36, 0.55, 0.22);
        break;
      case 13:
        this.noise(0.32, 0.22, 850);
        this.tone('sawtooth', 320, 70, 0.28, 0.16);
        break;
      case 14:
        this.tone('triangle', 440, 440, 0.10, 0.1, 0);
        this.tone('triangle', 554, 554, 0.10, 0.1, 0.09);
        this.tone('triangle', 659, 659, 0.10, 0.1, 0.18);
        this.tone('triangle', 880, 880, 0.24, 0.12, 0.27);
        break;
      case 15: this.tone('sawtooth', 180, 120, 0.22, 0.09); break;
      case 16: // Egg Graze crisp zip
        this.tone('sine', 960, 1640, 0.09, 0.09);
        break;
      case 17: // Boss Rage roar
        this.tone('sawtooth', 160, 520, 0.35, 0.15);
        this.noise(0.4, 0.18, 1200);
        break;
    }
  }
}

// ── WebGL2 Shaders ──────────────────────────────────────────────────────────
const BG_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.9999, 1.0);
}`;

const BG_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform float uTime;
out vec4 fragColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float scroll = uTime * 0.045;
  float n1 = fbm(uv * 3.2 + vec2(0.0, scroll));
  float n2 = fbm(uv * 5.5 - vec2(scroll * 0.4, -scroll * 0.7));

  vec3 base = mix(vec3(0.015, 0.022, 0.065), vec3(0.035, 0.055, 0.145), uv.y);
  vec3 neb1 = vec3(0.09, 0.24, 0.48) * smoothstep(0.38, 0.85, n1);
  vec3 neb2 = vec3(0.32, 0.09, 0.34) * smoothstep(0.45, 0.88, n2) * 0.65;
  float horizonGlow = exp(-abs(uv.y - 0.72) * 5.2) * 0.16;
  vec3 col = base + neb1 + neb2 + vec3(0.08, 0.25, 0.48) * horizonGlow;
  fragColor = vec4(col, 1.0);
}`;

const MESH_VS = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
layout(location = 2) in vec3 aVertCol;
layout(location = 3) in float aVertEmissive;

layout(location = 4) in vec4 iMat0;
layout(location = 5) in vec4 iMat1;
layout(location = 6) in vec4 iMat2;
layout(location = 7) in vec4 iMat3;
layout(location = 8) in vec4 iTint;
layout(location = 9) in vec4 iMeta;

uniform mat4 uViewProj;
uniform vec3 uCamPos;

out vec3 vWorldPos;
out vec3 vWorldNorm;
out vec3 vColor;
out float vEmissive;
out float vFlash;
out float vAlpha;

void main() {
  mat4 model = mat4(iMat0, iMat1, iMat2, iMat3);
  vec4 wp = model * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  mat3 nmat = transpose(inverse(mat3(model)));
  vWorldNorm = normalize(nmat * aNorm);
  vColor = aVertCol * iTint.rgb;
  vAlpha = iTint.a;
  vFlash = iMeta.y;
  vEmissive = max(aVertEmissive, aVertEmissive * 0.6 + iMeta.z);
  gl_Position = uViewProj * wp;
}`;

const MESH_FS = `#version 300 es
precision highp float;
in vec3 vWorldPos;
in vec3 vWorldNorm;
in vec3 vColor;
in float vEmissive;
in float vFlash;
in float vAlpha;

uniform vec3 uCamPos;
uniform vec3 uPointPos;
uniform vec3 uPointCol;
uniform float uPointInt;

out vec4 fragColor;

void main() {
  vec3 N = normalize(vWorldNorm) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 V = normalize(uCamPos - vWorldPos);

  vec3 L1 = normalize(vec3(0.45, 0.82, 0.55));
  float diff1 = max(dot(N, L1), 0.0);
  vec3 H1 = normalize(L1 + V);
  float spec1 = pow(max(dot(N, H1), 0.0), 36.0) * 0.45;

  vec3 L2 = normalize(vec3(-0.7, -0.2, 0.4));
  float diff2 = max(dot(N, L2), 0.0) * 0.35;

  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.8) * 0.48;

  vec3 pVec = uPointPos - vWorldPos;
  float pDistSq = dot(pVec, pVec) + 2.5;
  vec3 Lp = normalize(pVec);
  float pDiff = max(dot(N, Lp), 0.0) * (uPointInt * 14.0 / pDistSq);

  vec3 ambient = vColor * 0.28;
  vec3 lit = ambient
    + vColor * (diff1 * vec3(1.05, 0.98, 0.90) + diff2 * vec3(0.40, 0.65, 1.0))
    + vec3(spec1)
    + vec3(0.28, 0.72, 1.0) * rim
    + vColor * uPointCol * pDiff
    + vColor * vEmissive;

  lit = mix(lit, vec3(1.6, 1.5, 1.25), clamp(vFlash, 0.0, 1.0));

  float dist = length(uCamPos - vWorldPos);
  float fog = smoothstep(38.0, 82.0, dist);
  lit = mix(lit, vec3(0.03, 0.05, 0.13), fog * 0.75);

  lit = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  lit = pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.1));

  fragColor = vec4(lit, vAlpha);
}`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'Shader compile failed');
  }
  return s;
}

function linkProgram(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || 'Program link failed');
  }
  return p;
}

// ── Main Boot ───────────────────────────────────────────────────────────────
async function boot() {
  const canvas = document.getElementById('glcanvas');
  const uiCanvas = document.getElementById('ui-overlay');
  const uiCtx = uiCanvas.getContext('2d');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) {
    alert('WebGL2 is required to play Galactic Cluck 3D.');
    return;
  }

  const resp = await fetch('./game.wasm');
  const bytes = await resp.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  if (e.__wasm_call_ctors) e.__wasm_call_ctors();
  if (e.game_root(0x43484943) !== 0x43484943) throw new Error('WASM root mismatch');

  const alloc = (numBytes) => {
    const p = e.blood_alloc(numBytes, 16) >>> 0;
    if (!p) throw new Error(`blood_alloc failed for ${numBytes} bytes`);
    return p;
  };

  const vertsPtr = alloc(MAX_MESH_FLOATS * 4);
  const tablePtr = alloc(MESH_COUNT * 2 * 4);
  const statePtr = alloc(STATE_LEN * 4);
  const instPtr = alloc(INST_MAX * INST_FLOATS * 4);
  const hudPtr = alloc(HUD_LEN * 4);
  const sfxPtr = alloc(SFX_LEN * 4);
  const popPtr = alloc(POP_OUT_LEN * 4);

  const totalVertFloats = e.game_build_meshes(vertsPtr, MAX_MESH_FLOATS, tablePtr, MESH_COUNT * 2) >>> 0;
  const meshVerts = new Float32Array(e.memory.buffer, vertsPtr, totalVertFloats);
  const meshTable = new Uint32Array(e.memory.buffer, tablePtr, MESH_COUNT * 2);

  const meshes = [];
  for (let m = 0; m < MESH_COUNT; m++) {
    meshes.push({ start: meshTable[m * 2], count: meshTable[m * 2 + 1] });
  }

  const bgProg = linkProgram(gl, BG_VS, BG_FS);
  const meshProg = linkProgram(gl, MESH_VS, MESH_FS);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const meshVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, meshVbo);
  gl.bufferData(gl.ARRAY_BUFFER, meshVerts, gl.STATIC_DRAW);

  const vStride = VERTEX_FLOATS * 4;
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, vStride, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, vStride, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, vStride, 24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, vStride, 36);

  const instVbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instVbo);
  gl.bufferData(gl.ARRAY_BUFFER, INST_MAX * INST_FLOATS * 4, gl.DYNAMIC_DRAW);

  const iStride = INST_FLOATS * 4;
  for (let k = 0; k < 6; k++) {
    const loc = 4 + k;
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, iStride, k * 16);
    gl.vertexAttribDivisor(loc, 1);
  }
  gl.bindVertexArray(null);

  const bgVao = gl.createVertexArray();

  e.game_init(statePtr, STATE_LEN);
  const initialScores = loadScores();
  if (initialScores.length > 0) {
    e.game_set_high_score(statePtr, STATE_LEN, initialScores[0].score);
  }

  const sortedInst = new Float32Array(INST_MAX * INST_FLOATS);
  const bucketCounts = new Uint32Array(MESH_COUNT);
  const bucketOffsets = new Uint32Array(MESH_COUNT);
  const bucketCursors = new Uint32Array(MESH_COUNT);

  const audio = new ArcadeAudio();
  const keys = new Set();
  let useMouse = false;
  let mouseNdcX = 0, mouseNdcY = 0;
  let mouseWorldX = 0, mouseWorldZ = 5.5;
  let mouseDownLeft = false;
  let mouseDownRight = false;
  let autoFire = false;
  let qualityPerf = false;
  let lastViewProj = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);

  // DOM refs
  const elScore = document.getElementById('hud-score');
  const elHigh = document.getElementById('hud-high');
  const elWave = document.getElementById('hud-wave');
  const elCombo = document.getElementById('hud-combo');
  const elLives = document.getElementById('hud-lives');
  const elNovas = document.getElementById('hud-novas');
  const elWeapon = document.getElementById('hud-weapon');
  const elWLevel = document.getElementById('hud-wlevel');
  const elHeat = document.getElementById('hud-heat');
  const elOverheat = document.getElementById('hud-overheat');
  const elBossWrap = document.getElementById('boss-wrap');
  const elBossTitle = document.getElementById('boss-title');
  const elBossFill = document.getElementById('boss-fill');
  const elBonusPill = document.getElementById('bonus-pill');
  const elBadgeMagnet = document.getElementById('badge-magnet');
  const elBadgeShield = document.getElementById('badge-shield');
  const elBanner = document.getElementById('wave-banner');
  const elBannerTitle = document.getElementById('banner-title');
  const elBannerSub = document.getElementById('banner-sub');
  const elOverlay = document.getElementById('overlay');
  const elRulesOverlay = document.getElementById('rules-overlay');
  const elModalTitle = document.getElementById('modal-title');
  const elModalSub = document.getElementById('modal-sub');
  const elRankBadge = document.getElementById('rank-badge');
  const elFinalStats = document.getElementById('final-stats');
  const elEndScore = document.getElementById('end-score');
  const elEndWave = document.getElementById('end-wave');
  const elEndKills = document.getElementById('end-kills');
  const elControlsGrid = document.getElementById('controls-grid');
  const elLbBox = document.getElementById('leaderboard-box');
  const elLbRows = document.getElementById('lb-rows');
  const btnStart = document.getElementById('btn-start');
  const btnResume = document.getElementById('btn-resume');
  const btnOpenRules = document.getElementById('btn-open-rules');
  const btnCloseRules = document.getElementById('btn-close-rules');
  const btnAutofire = document.getElementById('btn-autofire');
  const btnQuality = document.getElementById('btn-quality');
  const btnSound = document.getElementById('btn-sound');
  const btnMusic = document.getElementById('btn-music');
  const btnRules = document.getElementById('btn-rules');
  const btnPause = document.getElementById('btn-pause');
  const btnFs = document.getElementById('btn-fs');

  function renderLeaderboard(rows) {
    if (!rows || rows.length === 0) {
      elLbBox.style.display = 'none';
      return;
    }
    elLbBox.style.display = 'block';
    elLbRows.innerHTML = rows.map((r, i) =>
      `<div class="lb-row"><span>#${i + 1} ${r.rank} (W${r.wave})</span><b>${r.score.toLocaleString()}</b></div>`
    ).join('');
  }
  renderLeaderboard(initialScores);

  let rulesOpen = false;
  function setRulesOpen(open) {
    rulesOpen = open;
    elRulesOverlay.classList.toggle('hidden', !open);
    if (open) {
      const hud = new Float32Array(e.memory.buffer, hudPtr, HUD_LEN);
      if (hud[0] === 1 || hud[0] === 3) {
        e.game_toggle_pause(statePtr, STATE_LEN);
      }
    }
  }

  function toggleAutoFire() {
    autoFire = !autoFire;
    e.game_set_options(statePtr, STATE_LEN, qualityPerf ? 1 : 0, autoFire ? 1 : 0);
    btnAutofire.textContent = autoFire ? 'Auto: ON' : 'Auto: OFF';
    btnAutofire.classList.toggle('on', autoFire);
  }
  function toggleQuality() {
    qualityPerf = !qualityPerf;
    e.game_set_options(statePtr, STATE_LEN, qualityPerf ? 1 : 0, autoFire ? 1 : 0);
    btnQuality.textContent = qualityPerf ? 'Laptop Saver' : 'High';
    btnQuality.classList.toggle('on', qualityPerf);
    resize();
  }
  function toggleSound() {
    audio.sfxEnabled = !audio.sfxEnabled;
    btnSound.textContent = audio.sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
    btnSound.classList.toggle('on', audio.sfxEnabled);
  }
  function toggleMusic() {
    audio.bgmEnabled = !audio.bgmEnabled;
    btnMusic.textContent = audio.bgmEnabled ? 'BGM: ON' : 'BGM: OFF';
    btnMusic.classList.toggle('on', audio.bgmEnabled);
  }

  btnAutofire.onclick = () => { audio.unlock(); toggleAutoFire(); };
  btnQuality.onclick = () => { audio.unlock(); toggleQuality(); };
  btnSound.onclick = () => { toggleSound(); if (audio.sfxEnabled) audio.unlock(); };
  btnMusic.onclick = () => { toggleMusic(); if (audio.bgmEnabled) audio.unlock(); };
  btnRules.onclick = () => { audio.unlock(); setRulesOpen(!rulesOpen); };
  btnOpenRules.onclick = () => { audio.unlock(); setRulesOpen(true); };
  btnCloseRules.onclick = () => { setRulesOpen(false); };
  btnPause.onclick = () => { audio.unlock(); e.game_toggle_pause(statePtr, STATE_LEN); };
  btnFs.onclick = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  btnStart.onclick = () => { audio.unlock(); setRulesOpen(false); e.game_start(statePtr, STATE_LEN); };
  btnResume.onclick = () => { audio.unlock(); setRulesOpen(false); e.game_toggle_pause(statePtr, STATE_LEN); };

  window.addEventListener('keydown', (ev) => {
    audio.unlock();
    const code = ev.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) ev.preventDefault();
    keys.add(code);
    if (code === 'KeyH') {
      setRulesOpen(!rulesOpen);
    } else if (code === 'Escape' && rulesOpen) {
      setRulesOpen(false);
    } else if (code === 'KeyP' || code === 'Escape') {
      e.game_toggle_pause(statePtr, STATE_LEN);
    } else if (code === 'KeyF') {
      toggleAutoFire();
    } else if (code === 'KeyQ') {
      toggleQuality();
    } else if (code === 'KeyM') {
      toggleSound();
    } else if (code === 'KeyN') {
      toggleMusic();
    } else if (code === 'Enter') {
      if (rulesOpen) {
        setRulesOpen(false);
      } else {
        const hud = new Float32Array(e.memory.buffer, hudPtr, HUD_LEN);
        if (hud[0] === 0 || hud[0] === 4) e.game_start(statePtr, STATE_LEN);
      }
    }
  });
  window.addEventListener('keyup', (ev) => keys.delete(ev.code));

  canvas.addEventListener('mousemove', (ev) => {
    const r = canvas.getBoundingClientRect();
    mouseNdcX = ((ev.clientX - r.left) / r.width) * 2 - 1;
    mouseNdcY = 1 - ((ev.clientY - r.top) / r.height) * 2;
    useMouse = true;
  });
  canvas.addEventListener('mousedown', (ev) => {
    audio.unlock();
    if (ev.button === 0) mouseDownLeft = true;
    if (ev.button === 2) mouseDownRight = true;
  });
  window.addEventListener('mouseup', (ev) => {
    if (ev.button === 0) mouseDownLeft = false;
    if (ev.button === 2) mouseDownRight = false;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  function resize() {
    const dprCap = qualityPerf ? 1.0 : Math.min(window.devicePixelRatio || 1, 2.0);
    const w = Math.max(320, Math.floor(window.innerWidth * dprCap));
    const h = Math.max(200, Math.floor(window.innerHeight * dprCap));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (uiCanvas.width !== window.innerWidth || uiCanvas.height !== window.innerHeight) {
      uiCanvas.width = window.innerWidth;
      uiCanvas.height = window.innerHeight;
    }
  }
  window.addEventListener('resize', resize);
  resize();

  const WEAPONS = [
    { name: 'Ion Blaster', color: '#38e8ff' },
    { name: 'Plasma Spread', color: '#c261ff' },
    { name: 'Neutron Gatling', color: '#ffd447' },
    { name: 'Hyper Laser', color: '#3df596' },
  ];
  const WAVE_NAMES = [
    'THE FLOCK APPROACHES',
    'ARMORED PHALANX',
    'ASTEROID METEOR STORM',
    'CYBER SQUADRON',
    'BOSS: CYBER ROOSTER',
    'BONUS: DRUMSTICK RAIN!',
  ];
  const POP_TEXTS = {
    1: 'BOK!',
    2: 'CLUCKED!',
    3: 'EXTRA CRISPY!',
    4: 'CLOSE CALL! +50',
    5: 'OVERCOOKED!',
    6: 'MAGNET ON!',
    7: 'MEGA EGG!',
    8: 'RAGE PHASE!',
    9: 'ROASTED!!',
    10: '+NOVA!',
    11: 'POWER UP!',
    12: 'SHIELD!',
    13: 'YUM! +150',
    14: '+1 HEALTH!',
  };
  const POP_COLORS = {
    1: '#38e8ff',
    2: '#ff4764',
    3: '#ffd447',
    4: '#3df596',
  };

  let lastT = performance.now();
  let lastMode = -1;

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;

    if (useMouse) {
      const invVP = mat4Invert(lastViewProj);
      if (invVP) {
        const p0 = unproject(invVP, mouseNdcX, mouseNdcY, -1);
        const p1 = unproject(invVP, mouseNdcX, mouseNdcY, 1);
        const dy = p1[1] - p0[1];
        if (Math.abs(dy) > 1e-4) {
          const t = -p0[1] / dy;
          if (t > 0) {
            mouseWorldX = p0[0] + (p1[0] - p0[0]) * t;
            mouseWorldZ = p0[2] + (p1[2] - p0[2]) * t;
          }
        }
      }
    }

    let inMask = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) inMask |= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) inMask |= 2;
    if (keys.has('ArrowUp') || keys.has('KeyW')) inMask |= 4;
    if (keys.has('ArrowDown') || keys.has('KeyS')) inMask |= 8;
    if (keys.has('Space') || mouseDownLeft) inMask |= 16;
    if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyE') || keys.has('KeyB') || mouseDownRight) inMask |= 32;
    if (useMouse) inMask |= 64;

    const instCount = e.game_step(
      statePtr, STATE_LEN, dt, inMask, mouseWorldX, mouseWorldZ,
      instPtr, INST_MAX * INST_FLOATS, hudPtr, HUD_LEN, sfxPtr, SFX_LEN, popPtr, POP_OUT_LEN
    ) >>> 0;

    const hud = new Float32Array(e.memory.buffer, hudPtr, HUD_LEN);
    const sfx = new Uint32Array(e.memory.buffer, sfxPtr, SFX_LEN);
    const rawInst = new Float32Array(e.memory.buffer, instPtr, instCount * INST_FLOATS);
    const popCount = Math.min(POP_MAX, hud[27] | 0);
    const popData = new Float32Array(e.memory.buffer, popPtr, popCount * POP_OUT_FLOATS);

    const sfxN = Math.min(sfx[0], SFX_LEN - 1);
    for (let i = 1; i <= sfxN; i++) audio.play(sfx[i]);

    const mode = hud[0] | 0;
    const bossActive = hud[11] > 0.5;
    const bossRage = hud[29] > 0.5;
    audio.tickMusic(mode === 1 || mode === 3, bossActive, bossRage);

    // ── Camera + Shake ──
    const shake = hud[19];
    const sx = shake > 0.001 ? (Math.random() * 2 - 1) * shake * 0.55 : 0;
    const sy = shake > 0.001 ? (Math.random() * 2 - 1) * shake * 0.45 : 0;
    const camPos = [sx, 14.8 + sy, 19.8];
    const aspect = canvas.width / canvas.height;
    const proj = mat4Perspective((47 * Math.PI) / 180, aspect, 0.5, 130.0);
    const view = mat4LookAt(camPos, [sx * 0.3, 0.0, -5.2], [0, 1, 0]);
    const viewProj = mat4Mul(proj, view);
    lastViewProj = viewProj;

    // ── Render WebGL2 ──
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(bgProg);
    gl.uniform1f(gl.getUniformLocation(bgProg, 'uTime'), now * 0.001);
    gl.bindVertexArray(bgVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    bucketCounts.fill(0);
    for (let i = 0; i < instCount; i++) {
      const mId = rawInst[i * INST_FLOATS + 20] | 0;
      if (mId >= 0 && mId < MESH_COUNT) bucketCounts[mId]++;
    }
    let acc = 0;
    for (let m = 0; m < MESH_COUNT; m++) {
      bucketOffsets[m] = acc;
      bucketCursors[m] = acc;
      acc += bucketCounts[m];
    }
    for (let i = 0; i < instCount; i++) {
      const srcOff = i * INST_FLOATS;
      const mId = rawInst[srcOff + 20] | 0;
      if (mId < 0 || mId >= MESH_COUNT) continue;
      const dstSlot = bucketCursors[mId]++;
      sortedInst.set(rawInst.subarray(srcOff, srcOff + INST_FLOATS), dstSlot * INST_FLOATS);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, instVbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, sortedInst.subarray(0, acc * INST_FLOATS));

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(meshProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(meshProg, 'uViewProj'), false, viewProj);
    gl.uniform3f(gl.getUniformLocation(meshProg, 'uCamPos'), camPos[0], camPos[1], camPos[2]);
    gl.uniform3f(gl.getUniformLocation(meshProg, 'uPointPos'), hud[20], hud[21], hud[22]);
    gl.uniform3f(gl.getUniformLocation(meshProg, 'uPointCol'), hud[23], hud[24], hud[25]);
    gl.uniform1f(gl.getUniformLocation(meshProg, 'uPointInt'), hud[26]);

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, instVbo);
    const drawOrder = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 15, 17];
    for (const m of drawOrder) {
      const cnt = bucketCounts[m];
      if (!cnt) continue;
      const meshInfo = meshes[m];
      if (m === 15 || m === 17) gl.depthMask(false);
      else gl.depthMask(true);
      const firstInst = bucketOffsets[m];
      for (let k = 0; k < 6; k++) {
        gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, iStride, firstInst * iStride + k * 16);
      }
      gl.drawArraysInstanced(gl.TRIANGLES, meshInfo.start, meshInfo.count, cnt);
    }
    gl.depthMask(true);
    gl.bindVertexArray(null);

    // ── Render Floating Arcade Popups on 2D Canvas ──
    uiCtx.clearRect(0, 0, uiCanvas.width, uiCanvas.height);
    if (popCount > 0) {
      uiCtx.save();
      uiCtx.textAlign = 'center';
      uiCtx.textBaseline = 'middle';
      for (let i = 0; i < popCount; i++) {
        const base = i * POP_OUT_FLOATS;
        const pos = projectToScreen(viewProj, popData[base], popData[base + 1], popData[base + 2], uiCanvas.width, uiCanvas.height);
        if (!pos) continue;
        const text = POP_TEXTS[popData[base + 3] | 0] || 'BOK!';
        const alpha = popData[base + 4];
        const col = POP_COLORS[popData[base + 5] | 0] || '#ffd447';
        const scale = 0.85 + (1 - alpha) * 0.28;
        uiCtx.globalAlpha = Math.min(1, alpha * 1.4);
        uiCtx.font = `900 ${Math.round(18 * scale)}px "Segoe UI", system-ui, sans-serif`;
        uiCtx.lineWidth = 4;
        uiCtx.strokeStyle = 'rgba(5, 8, 22, 0.88)';
        uiCtx.strokeText(text, pos[0], pos[1]);
        uiCtx.fillStyle = col;
        uiCtx.fillText(text, pos[0], pos[1]);
      }
      uiCtx.restore();
    }

    // ── Update DOM HUD ──
    const wave = hud[1] | 0;
    elScore.textContent = Math.floor(hud[2]).toLocaleString();
    elHigh.textContent = Math.floor(hud[3]).toLocaleString();
    elWave.textContent = String(wave);
    const hp = hud[4] | 0;
    elLives.textContent = `${hp} / 5`;
    elLives.style.color = hp <= 2 ? '#ff4764' : '#3df596';
    elNovas.textContent = String(hud[5] | 0);

    const combo = hud[10];
    elCombo.textContent = `x${combo.toFixed(combo % 1 === 0 ? 0 : 2)}`;
    elCombo.classList.toggle('active', combo > 1.05);

    const wIdx = Math.min(3, Math.max(0, hud[6] | 0));
    const wInfo = WEAPONS[wIdx];
    elWeapon.textContent = wInfo.name;
    elWeapon.style.color = wInfo.color;
    elWLevel.textContent = `LVL ${hud[7] | 0}`;
    elHeat.style.width = `${Math.round(hud[8] * 100)}%`;
    elOverheat.classList.toggle('active', hud[9] > 0.5);

    elBossWrap.classList.toggle('active', bossActive);
    elBossWrap.classList.toggle('rage', bossRage);
    if (bossActive) {
      const tier = Math.floor((wave - 1) / 6) + 1;
      elBossTitle.textContent = `CYBER ROOSTER MK-${'I'.repeat(Math.min(5, tier))}${bossRage ? ' — RAGE PHASE!' : ''}`;
      const pct = Math.max(0, Math.min(100, (hud[12] / Math.max(1, hud[13])) * 100));
      elBossFill.style.width = `${pct.toFixed(1)}%`;
    }

    const bonusT = hud[30];
    elBonusPill.classList.toggle('active', mode === 1 && bonusT > 0.05);
    if (bonusT > 0.05) {
      elBonusPill.textContent = `DRUMSTICK RAIN: ${bonusT.toFixed(1)}s`;
    }

    const magT = hud[28];
    elBadgeMagnet.classList.toggle('active', magT > 0.05);
    if (magT > 0.05) elBadgeMagnet.textContent = `MAGNET ${magT.toFixed(1)}s`;

    const shT = hud[16];
    elBadgeShield.classList.toggle('active', shT > 0.05 && mode === 1);
    if (shT > 0.05) elBadgeShield.textContent = `SHIELD ${shT.toFixed(1)}s`;

    const showBanner = mode === 3;
    elBanner.classList.toggle('active', showBanner);
    if (showBanner) {
      elBannerTitle.textContent = ((wave - 1) % 6 === 5) ? `BONUS WAVE ${wave}` : `WAVE ${wave}`;
      elBannerSub.textContent = WAVE_NAMES[(wave - 1) % 6];
    }

    if (mode !== lastMode) {
      lastMode = mode;
      if (mode === 0) {
        elOverlay.classList.remove('hidden');
        elModalTitle.textContent = 'GALACTIC CLUCK 3D';
        elModalSub.textContent = 'Intergalactic poultry have entered the sector. Dodge crimson eggs, collect haloed drumsticks & weapon crates, and roast the Cyber Rooster!';
        elRankBadge.style.display = 'none';
        elFinalStats.style.display = 'none';
        elControlsGrid.style.display = 'grid';
        btnStart.textContent = 'Launch Mission';
        btnResume.style.display = 'none';
        renderLeaderboard(loadScores());
      } else if (mode === 2) {
        elOverlay.classList.remove('hidden');
        elModalTitle.textContent = 'MISSION PAUSED';
        elModalSub.textContent = 'Catch your breath, pilot. The flock is waiting.';
        elRankBadge.style.display = 'none';
        elFinalStats.style.display = 'none';
        elControlsGrid.style.display = 'grid';
        elLbBox.style.display = 'none';
        btnStart.textContent = 'Restart Mission';
        btnResume.style.display = 'block';
      } else if (mode === 4) {
        const finalScore = Math.floor(hud[2]);
        const kills = hud[15] | 0;
        const rank = getPilotRank(finalScore);
        const top = saveRunScore(finalScore, wave, kills);
        elOverlay.classList.remove('hidden');
        elModalTitle.textContent = 'SHIP DESTROYED';
        elModalSub.textContent = 'The poultry swarm overwhelmed your shields!';
        elRankBadge.textContent = `Pilot Rank: ${rank}`;
        elRankBadge.style.display = 'inline-block';
        elEndScore.textContent = finalScore.toLocaleString();
        elEndWave.textContent = String(wave);
        elEndKills.textContent = String(kills);
        elFinalStats.style.display = 'flex';
        elControlsGrid.style.display = 'none';
        renderLeaderboard(top);
        btnStart.textContent = 'Fly Again';
        btnResume.style.display = 'none';
      } else {
        elOverlay.classList.add('hidden');
      }
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot().catch((err) => {
  console.error(err);
  document.body.innerHTML = `<pre style="color:#ff7b7b;padding:24px;font:14px monospace">${err.stack || err}</pre>`;
});
