import{n as e}from"./dia.ar5IseKw.js";import{t}from"./terreno.BxxefL_C.js";var n=`uniform sampler3D uNoise;
uniform vec2 uWind;
uniform float uTime;
const float SKY_LOW = 40.0, SKY_HIGH = 78.0;
float coverAt(vec2 p, float cover) {
vec2 q = p * 0.0021 + uWind * uTime * 0.00055;
float wide = textureLod(uNoise, vec3(q, 0.37), 0.0).a, lumps = textureLod(uNoise, vec3(q * 3.1, 0.81), 0.0).a;
return smoothstep(0.0, 0.26, wide * 0.92 + lumps * 0.16 - 0.655 + cover);
}
`,r=`uniform sampler2D uDigits;
uniform vec3 uSunlight, uShadelight, uInk;
uniform vec3 uLampAt, uLamp, uSign;
uniform vec4 uNow, uNext, uTurn;
uniform vec4 uPlace[5];
uniform vec4 uBoard;
uniform vec4 uCard;
uniform vec2 uCardIs;
uniform vec2 uClockAt;
uniform float uCover, uNight;
uniform highp int uPanes;
uniform vec4 uPane[4];
uniform vec4 uPaneIs[4];
uniform vec4 uMown;
uniform vec2 uMownIs;
vec4 project(vec3 p) {
vec3 v = (p - uEye) * uView;
return vec4(v.x * uFocal / uRatio, v.y * uFocal, v.z * 1.0005 - 0.1, v.z);
}
float digitAt(float which, vec2 at, float lod) {
if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return 0.0;
return textureLod(uDigits, vec2((which + clamp(at.x, 0.01, 0.99)) / GLYPHS, at.y), lod).r;
}
float sinkOf(float turn) { return (turn < 0.5 ? smoothstep(0.0, 0.5, turn) : 1.0 - smoothstep(0.5, 1.0, turn)) * 1.05; }
float sunAt(vec3 p) {
float open = 1.0 - 0.52 * coverAt(p.xz + uSun.xz / max(uSun.y, 0.12) * (SKY_LOW + 2.0 - p.y), uCover);
float gap = uClockAt.y - p.z, run = gap / (abs(uSun.z) < 0.02 ? 0.02 : uSun.z);
if (run > 0.0 && uBoard.w > 0.01) {
vec2 hit = vec2(p.x - uClockAt.x, p.y) + uSun.xy * run;
if (hit.y < uBoard.z && abs(hit.x - uBoard.x) < uBoard.y) {
float ink = 0.0, lod = clamp(1.5 + log2(1.0 + run * 0.35), 0.0, 6.0);
for (int i = 0; i < 5; i++) {
vec4 place = uPlace[i];
float turn = i < 4 ? uTurn[i] : 0.0;
ink = max(ink, place.w * digitAt(i == 4 ? 10.0 : turn < 0.5 ? uNow[i] : uNext[i], (hit - place.xy) / vec2(place.z * 0.56, place.z) + vec2(0.5, sinkOf(turn)), lod));
}
open *= 1.0 - 0.86 * ink;
}
}
for (int i = 0; i < uPanes; i++) {
vec4 a = uPane[i], b = uPaneIs[i];
float turned = dot(uSun, vec3(sin(b.y), 0.0, cos(b.y))), away = dot(a.xyz - p, vec3(sin(b.y), 0.0, cos(b.y))) / (abs(turned) < 0.02 ? 0.02 : turned);
if (away < 0.0) continue;
vec3 off = p + uSun * away - a.xyz;
vec2 q = vec2(off.x * cos(b.y) - off.z * sin(b.y), off.y);
q = vec2(cos(b.z) * q.x + sin(b.z) * q.y, -sin(b.z) * q.x + cos(b.z) * q.y);
vec2 edge = abs(q - vec2(0.0, b.x * 0.5)) - vec2(a.w, b.x * 0.5);
open *= 1.0 - 0.86 * (1.0 - smoothstep(-0.05, 0.05 + away * 0.02, max(edge.x, edge.y)));
}
float reach = uEye.z + uCardIs.x - p.z, far = reach / (abs(uSun.z) < 0.02 ? 0.02 : uSun.z);
if (uCardIs.y > 0.01) {
vec2 hit = vec2(p.x - uEye.x, p.y) + uSun.xy * max(far, 0.0) - uCard.xy, edge = abs(hit) - uCard.zw;
float out_ = length(max(edge, 0.0)) + min(max(edge.x, edge.y), 0.0);
open *= 1.0 - uCardIs.y * (1.0 - smoothstep(-0.25, 0.5, out_)) * step(0.0, far);
}
return open;
}
float mownAt(vec2 p) {
if (uMownIs.y < 0.01) return 0.0;
vec2 mid = vec2(uMown.x + uMown.y, uMown.z + uMown.w) * 0.5, half_ = vec2(uMown.y - uMown.x, uMown.w - uMown.z) * 0.5, edge = abs(p - mid) - half_ + 0.5;
float off = length(max(edge, 0.0)) + min(max(edge.x, edge.y), 0.0) - 0.5;
float rim = 1.0 - smoothstep(0.07, 0.13, abs(off + 0.10)), full = (1.0 - smoothstep(-0.36, -0.28, off)) * (1.0 - smoothstep(uMownIs.x - 0.05, uMownIs.x + 0.05, p.x));
return max(rim * 0.92, full) * uMownIs.y;
}
vec2 patchAt(vec2 p) {
return vec2(textureLod(uNoise, vec3(p * 0.0125, 0.13), 0.0).a, textureLod(uNoise, vec3(p * 0.062, 0.57), 0.0).a);
}
vec3 tuftAt(vec2 p, float lod) {
const float STEP = 0.018;
vec3 at = vec3(p * 0.30, dot(p, vec2(0.031, 0.047)));
float c = textureLod(uNoise, at, lod).g;
return vec3(c - vec2(textureLod(uNoise, at + vec3(STEP, 0.0, 0.0), lod).g, textureLod(uNoise, at + vec3(0.0, STEP, 0.0), lod).g), c) * vec3(14.0, 14.0, 1.0);
}
float gustAt(vec2 p) {
float wide = textureLod(uNoise, vec3(p * 0.0110 - uWind * uTime * 0.026, 0.63), 0.0).a, ripple = textureLod(uNoise, vec3(p * 0.047 - uWind * uTime * 0.070, 0.29), 0.0).a;
return smoothstep(0.40, 0.68, wide * 0.68 + ripple * 0.33);
}
vec3 grassAt(vec3 p, vec3 n, vec3 face, vec3 rd, float tip, float rank, float odd, vec2 kind, float gust, float sun) {
float dry = clamp(0.42 + (kind.x - 0.5) * 2.0 + (odd - 0.5) * 0.55 + (kind.y - 0.5) * 0.9 + gust * 0.22, 0.0, 1.0);
vec3 albedo = mix(vec3(0.088, 0.290, 0.012), vec3(0.370, 0.690, 0.036), dry) * mix(vec3(0.62, 0.74, 0.55), vec3(1.0), tip);
vec3 dim = mix(albedo, vec3(dot(albedo, vec3(0.2126, 0.7152, 0.0722))) * vec3(0.50, 0.92, 1.20), uNight * 0.72);
float up = tip * mix(0.58, 1.0, rank), in_ = mix(0.05, 1.0, up * up * (3.0 - 2.0 * up));
float slope = clamp((dot(n, uSun) + 0.10) / 1.10, 0.0, 1.0), leaf = clamp(dot(face, uSun), 0.0, 1.0);
float through = pow(clamp(dot(rd, uSun), 0.0, 1.0), 3.0) + clamp(-dot(face, uSun), 0.0, 1.0) * 0.38;
vec3 half_ = normalize(uSun - rd);
float sheen = pow(clamp(dot(face, half_), 0.0, 1.0), 18.0) * tip;
vec3 sky = airAt(vec3(0.0, 0.8, 0.6)) * 0.30 + uShadelight * 0.34;
sky = mix(sky, vec3(dot(sky, vec3(0.3, 0.5, 0.2))) * vec3(1.15, 1.12, 0.55), 0.6);
vec3 c = dim * (uSunlight * sun * in_ * (slope * (0.34 + 0.80 * leaf) + through * vec3(1.05, 1.0, 0.45) * tip) + sky * mix(0.10, 1.0, up) * (0.55 + 0.45 * n.y));
c += (uSunlight * sun * 0.075 + sky * 0.05) * sheen * in_ * (1.0 + gust);
vec3 off = uLampAt - p;
c += albedo * uLamp / (1.0 + dot(off, off) * 0.22) * (0.15 + 0.85 * up) * 1.6;
vec3 gap = vec3(max(abs(p.x - uClockAt.x - uBoard.x) - uBoard.y, 0.0), max(p.y - uBoard.z, 0.0), p.z - uClockAt.y);
c += albedo * uSign * uBoard.w * exp(-length(gap) * 0.30) * (0.12 + 0.88 * up) * 1.5;
return c;
}
vec3 hazeOver(vec3 c, vec3 rd, float away) { return mix(c, airAt(vec3(rd.x, max(rd.y, 0.0) + 0.015, rd.z)), 1.0 - exp(-away * uHaze)); }
vec4 pack(vec3 c) { return vec4(sqrt(clamp(c * 0.25, 0.0, 1.0)), 1.0); }
`,i=`in vec2 vAt;
flat in ivec2 vWho;
out vec4 o;
void main() {
vec4 place = uPlace[vWho.x];
float turn = vWho.x < 4 ? uTurn[vWho.x] : 0.0;
vec2 at = vAt + vec2(0.0, sinkOf(turn)), dx = dFdx(vAt), dy = dFdy(vAt);
if (at.y > 1.0) discard;
float which = vWho.x == 4 ? 10.0 : turn < 0.5 ? uNow[vWho.x] : uNext[vWho.x];
float ink = textureGrad(uDigits, vec2((which + clamp(at.x, 0.004, 0.996)) / GLYPHS, at.y), dx / vec2(GLYPHS, 1.0), dy / vec2(GLYPHS, 1.0)).r;
float soft = fwidth(ink) + 0.001, seen = clamp((ink - 0.5) / soft + 0.5, 0.0, 1.0) * place.w;
if (seen < 0.01) discard;
vec3 p = vec3(uClockAt.x + place.x + (vAt.x - 0.5) * place.z * 0.56, place.y + vAt.y * place.z, uClockAt.y), rd = normalize(p - uEye);
const vec2 STEP = vec2(0.030, 0.017);
vec2 slope = vec2(digitAt(which, at + vec2(STEP.x, 0.0), 3.4) - digitAt(which, at - vec2(STEP.x, 0.0), 3.4), digitAt(which, at + vec2(0.0, STEP.y), 3.4) - digitAt(which, at - vec2(0.0, STEP.y), 3.4));
vec3 rim = vec3(-slope / max(length(slope), 0.02), 0.0);
float edge = vWho.y > 0 ? 1.0 : 0.9 * smoothstep(0.96, 0.50, digitAt(which, at, 2.6));
vec3 n = normalize(mix(vec3(0.0, 0.0, -1.0), rim + vec3(0.0, 0.0, vWho.y > 0 ? 0.0 : -0.5), edge));
float open = 1.0 - 0.52 * coverAt(p.xz + uSun.xz / max(uSun.y, 0.12) * (SKY_LOW - p.y), uCover);
float low = p.y - hillAt(p.xz), buried = exp(-max(low, 0.0) * 0.9);
vec3 up = airAt(vec3(0.0, 0.7, -0.6)) * 0.45 + uShadelight * 0.65, field = vec3(0.15, 0.24, 0.05) * uSunlight * 0.40 * open;
up = mix(up, vec3(dot(up, vec3(0.3, 0.5, 0.2))), 0.45);
vec3 light = uSunlight * 0.62 * max(dot(n, uSun), 0.0) * open + mix(field, up, 0.62 + 0.38 * n.y) * (1.0 - 0.45 * buried) + field * buried * 0.8;
vec3 c = uInk * light + uSign * (vWho.y > 0 ? 0.55 : 1.0);
vec3 off = uLampAt - p;
c += uLamp * 0.10 / (1.0 + dot(off, off) * 0.12);
c = hazeOver(c, rd, length(p - uEye));
o = vec4(pack(c).rgb * seen, seen);
}
`,a=`uniform float uThick;
out vec2 vAt;
flat out ivec2 vWho;
const int SHEETS = 9;
void main() {
int who = gl_InstanceID % 5, sheet = SHEETS - 1 - gl_InstanceID / 5;
vec4 place = uPlace[who];
vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1);
vWho = ivec2(who, sheet);
vec3 p = vec3(uClockAt.x + place.x + (vAt.x - 0.5) * place.z * 0.56, place.y + vAt.y * place.z, uClockAt.y + float(sheet) / float(SHEETS - 1) * uThick);
gl_Position = place.w < 0.01 ? vec4(0.0, 0.0, -2.0, 1.0) : project(p);
}
`,o=`in vec3 vColor;
out vec4 o;
void main() { o = pack(vColor); }
`,s=`layout(location = 0) in vec2 aPatch;
uniform float uCell, uFar, uTall, uPixel, uLevel;
uniform vec4 uWake[8];
uniform vec2 uWakeTo[8];
out vec3 vColor;
const int SIDE = 8;
vec4 random(vec2 cell) {
uvec2 c = uvec2(ivec2(cell) + 65536);
uint h = c.x * 73856093u ^ c.y * 19349663u ^ uint(uLevel) * 83492791u;
h = (h ^ (h >> 15u)) * 2246822519u; h = (h ^ (h >> 13u)) * 3266489917u; h ^= h >> 16u;
return vec4(h & 255u, (h >> 8u) & 255u, (h >> 16u) & 255u, h >> 24u) / 255.0;
}
void main() {
int blade = gl_VertexID / 5, corner = gl_VertexID % 5;
vec2 cell = aPatch * float(SIDE) + vec2(blade % SIDE, blade / SIDE);
vec4 r = random(cell);
vec2 root = (cell + 0.5 + (r.xy - 0.5) * 1.15) * uCell;
vec2 toEye = uEye.xz - root;
float away = length(toEye);
float keep = 1.0 - smoothstep(0.80, 1.0, away / (uFar * (0.62 + 0.38 * r.z)));
if (keep < 0.03) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); vColor = vec3(0.0); return; }
vec2 kind = patchAt(root);
vec3 tuft = tuftAt(root, clamp(log2(away * 0.14), 0.0, 5.0));
float rank = clamp(0.62 * r.w + 0.95 * (tuft.z - 0.36), 0.0, 1.0);
float high = uTall * (0.42 + 0.78 * rank + 0.35 * (kind.y - 0.4)) * (1.0 + away * 0.010) * keep;
float cut = mownAt(root);
high *= 1.0 - 0.80 * cut;
rank = mix(rank, 0.85, cut);
kind = mix(kind, vec2(0.92, 0.80), cut);
float gust = gustAt(root);
float spin = r.x * 6.2832, shake = sin(uTime * (2.1 + r.y * 2.4) + r.w * 6.2832 + dot(root, uWind) * 1.7);
vec2 lean = vec2(cos(spin), sin(spin)) * (0.16 + 0.36 * r.z) + tuft.xy * 0.30 + uWind * (0.06 + 0.72 * gust + shake * (0.05 + 0.13 * gust));
lean *= 1.0 - 0.7 * cut;
for (int i = 0; i < 8; i++) {
vec4 w = uWake[i];
if (w.w < 0.01) continue;
vec2 off = root - w.xy;
float q = dot(off, off) / (w.z * w.z);
if (q > 6.0) continue;
float far = sqrt(q) * w.z, push = w.w * exp(-q);
lean += (off / max(far, 0.05)) * push * (1.15 + 0.35 * sin(far * 5.0 - uTime * 7.0)) + uWakeTo[i] * push;
}
float bend = length(lean), arc = min(bend * 1.05, 1.45);
vec2 dir = bend > 0.001 ? lean / bend : vec2(1.0, 0.0);
float v = corner == 4 ? 1.0 : corner > 1 ? 0.52 : 0.0, side = corner == 4 ? 0.0 : (corner & 1) == 0 ? -1.0 : 1.0;
float turn = arc * v, round_ = max(arc, 0.02);
vec3 up = vec3(dir.x * sin(turn), cos(turn), dir.y * sin(turn));
vec3 p = vec3(root.x, hillAt(root), root.y) + vec3(dir.x, 0.0, dir.y) * (high / round_ * (1.0 - cos(turn))) + vec3(0.0, high / round_ * sin(turn), 0.0);
float wide = max(0.0036 * (0.75 + 0.6 * r.y), away * uPixel * (0.52 + 0.26 * r.y)) * (corner > 1 ? 0.80 : 1.0);
vec2 across = normalize(vec2(-toEye.y, toEye.x) / max(away, 0.01) + vec2(cos(spin * 2.0), sin(spin * 2.0)) * 0.45);
p.xz += across * side * wide;
vec3 rd = normalize(p - uEye), n = normalize(vec3(-slopeAt(root) + tuft.xy * 0.42, 1.0).xzy);
vec3 face = normalize(vec3(-dir.x * cos(turn), sin(turn) + 0.15, -dir.y * cos(turn)));
if (dot(face, rd) > 0.0) face = -face;
face = normalize(face + vec3(across.x, 0.0, across.y) * side * 0.55);
face = normalize(mix(face, n, clamp(away * 0.016, 0.10, 0.80)));
float tip = mix(v * (0.55 + 0.45 * v), 0.74, clamp(away * 0.010, 0.0, 0.60));
vColor = hazeOver(grassAt(p, n, face, rd, tip, rank, r.z, kind, gust, sunAt(vec3(root.x, p.y, root.y))), rd, away);
gl_Position = project(p);
}
`,c=`in vec2 vAt;
in float vGlow;
out vec4 o;
void main() {
float far = length(vAt), heart = exp(-far * far * 26.0), halo = exp(-far * far * 5.0) * 0.30, seen = (heart + halo * (1.0 - smoothstep(0.7, 1.0, far))) * vGlow;
if (seen < 0.004) discard;
o = vec4(pack(mix(vec3(0.75, 1.15, 0.10), vec3(2.6, 2.9, 1.2), heart)).rgb * seen, seen);
}
`,l=`uniform float uFlies, uPixel;
out vec2 vAt;
out float vGlow;
float one(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
float id = float(gl_InstanceID);
const vec2 ROOM = vec2(46.0, 34.0);
vec2 home = vec2(one(id + 1.0), one(id + 71.0));
vec2 at = (home + round(uEye.xz / ROOM - home + vec2(0.0, 0.42))) * ROOM;
float pace = 0.35 + 0.5 * one(id + 9.0), from = one(id + 33.0) * 6.2832;
at += vec2(sin(uTime * pace + from), cos(uTime * pace * 0.8 + from * 2.0)) * 1.1;
vec3 p = vec3(at.x, hillAt(at) + 0.35 + 1.5 * one(id + 17.0) + 0.3 * sin(uTime * pace * 1.7 + from), at.y);
vGlow = uFlies * pow(max(0.0, sin(uTime * (0.7 + 0.8 * one(id + 5.0)) + from)), 2.0);
vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
float size = max(0.16, length(p - uEye) * uPixel * 5.0);
vec4 q = project(p);
q.xy += vAt * size * vec2(uFocal / uRatio, uFocal);
gl_Position = vGlow < 0.01 ? vec4(0.0, 0.0, -2.0, 1.0) : q;
}
`,u=`in vec3 vAt;
out vec4 o;
void main() {
vec3 to = vAt - uEye;
float away = length(to);
vec3 tuft = tuftAt(vAt.xz, clamp(log2(away * 0.14), 0.0, 5.0));
vec3 rd = to / away, n = normalize(vec3(-slopeAt(vAt.xz) + tuft.xy * 0.42, 1.0).xzy);
vec2 kind = patchAt(vAt.xz);
float size = max(away * 0.035, 0.35), level = log2(size), part = fract(level);
vec2 near = vAt.xz / exp2(floor(level)), far = near * 0.5;
float grain = mix(textureLod(uNoise, vec3(near * vec2(0.42, 0.20), 0.21), 0.0).b, textureLod(uNoise, vec3(far * vec2(0.42, 0.20), 0.21), 0.0).b, part);
float tip = mix(0.10, 0.72, smoothstep(3.0, 60.0, away)) * (0.60 + 0.80 * grain), cut = mownAt(vAt.xz);
tip = mix(tip, 0.55 + 0.25 * grain, cut);
kind = mix(kind, vec2(0.92, 0.80), cut);
o = pack(hazeOver(grassAt(vAt, n, n, rd, clamp(tip, 0.0, 1.0), 0.35 + tuft.z * 0.6, 0.5, kind, gustAt(vAt.xz), sunAt(vAt)), rd, away));
}
`,d=`uniform vec2 uFan;
out vec3 vAt;
const int WIDE = 220, DEEP = 130;
void main() {
float a = uFan.x + (float(gl_VertexID % WIDE) / float(WIDE - 1) * 2.0 - 1.0) * uFan.y;
float away = 0.3 * exp(float(gl_VertexID / WIDE) / float(DEEP - 1) * 6.95);
vec2 at = uEye.xz + vec2(sin(a), cos(a)) * away;
vAt = vec3(at.x, hillAt(at) - 0.012, at.y);
gl_Position = project(vAt);
}
`,f=`uniform highp sampler2DArray uFaces;
uniform float uGlare;
in vec2 vAt;
flat in ivec2 vWho;
in float vAway;
out vec4 o;
void main() {
vec4 a = uPane[vWho.x], b = uPaneIs[vWho.x];
vec2 size = vec2(a.w * 2.0, b.x), edge = abs(vAt - 0.5) * size - size * 0.5 + 0.11;
float off = length(max(edge, 0.0)) + min(max(edge.x, edge.y), 0.0) - 0.11, soft = fwidth(off) + 0.0001;
float seen = clamp(0.5 - off / soft, 0.0, 1.0);
if (seen < 0.01) discard;
vec3 s = textureGrad(uFaces, vec3(vAt, b.w), dFdx(vAt), dFdy(vAt)).rgb;
vec3 c = exp2(((20.623 * s - 31.567) * s + 22.722) * s - 9.127) * uGlare;
if (vWho.y > 0) c = vec3(0.05) * uSunlight + uShadelight * 0.06;
vec3 rd = normalize(a.xyz + vec3(0.0, 1.0, 0.0) - uEye);
o = vec4(pack(hazeOver(c, rd, vAway)).rgb * seen, seen);
}
`,p=`out vec2 vAt;
flat out ivec2 vWho;
out float vAway;
const int SLABS = 4;
void main() {
int who = gl_InstanceID / SLABS, slab = SLABS - 1 - gl_InstanceID % SLABS;
vec4 a = uPane[who], b = uPaneIs[who];
vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1);
vWho = ivec2(who, slab);
vec2 q = vec2((vAt.x * 2.0 - 1.0) * a.w, vAt.y * b.x);
q = vec2(cos(b.z) * q.x - sin(b.z) * q.y, sin(b.z) * q.x + cos(b.z) * q.y);
vec3 p = a.xyz + vec3(cos(b.y), 0.0, -sin(b.y)) * q.x + vec3(0.0, q.y, 0.0) + vec3(sin(b.y), 0.0, cos(b.y)) * float(slab) * 0.030;
vAway = length(p - uEye);
gl_Position = who < uPanes ? project(p) : vec4(0.0, 0.0, -2.0, 1.0);
}
`,m=n,h=n+`uniform int uSteps;
uniform vec3 uLit, uShade;
uniform vec2 uJitter;
uniform float uSwell, uCover, uReach, uFrame, uVeil;
in vec2 vUv;
layout(location = 0) out vec4 oNear;
layout(location = 1) out vec4 oFar;
float puffAt(vec3 p, float cover, float lod) {
float up = (p.y - SKY_LOW) / (SKY_HIGH - SKY_LOW);
vec3 drift = vec3(uWind.x, 0.0, uWind.y) * uTime;
float body = cover * 1.16 - up * up * 0.72 - up * 0.26 - 0.34 - smoothstep(0.06, -0.03, up);
float big = textureLod(uNoise, p * vec3(0.0105, 0.0125, 0.0105) + drift * 0.00045 + vec3(0.0, -uTime * 0.0006, 0.0), lod).g;
float f = body + (big - 0.55) * 1.05 * uSwell;
if (f > -0.45 && lod < 4.0) {
vec4 d = textureLod(uNoise, p * 0.033 + drift * 0.0011 + vec3(0.0, -uTime * 0.0012, 0.0), lod + 0.4);
f += (d.g - 0.58) * 0.56;
if (lod < 2.6) f += (textureLod(uNoise, p * 0.092 + vec3(0.0, -uTime * 0.0021, 0.0), lod + 1.2).b - 0.55) * 0.26;
}
return f;
}
float phase(float c, float g) {
float k = 1.0 - g * g;
return k / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.0796;
}
void main() {
vec3 rd = rayOf(vUv + uJitter), air = airAt(rd);
vec4 far = vec4(0.0, 0.0, 0.0, 1.0);
if (rd.y > 0.012 && uVeil < 0.995) {
float t = (SKY_LOW - uEye.y) / rd.y, end = min((SKY_HIGH - uEye.y) / rd.y, uReach);
float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame * 5.588238, vec2(0.06711056, 0.00583715))));
float toSun = dot(rd, uSun), glare = phase(toSun, 0.72) * 0.55 + phase(toSun, -0.18) * 1.1 + 0.035;
float light = 1.0;
vec3 sum = vec3(0.0);
t += dither * (1.0 + t * 0.010);
for (int i = 0; i < uSteps; i++) {
if (t > end || light < 0.012) break;
vec3 p = uEye + rd * t;
float cover = coverAt(p.xz, uCover), least = 0.55 + t * 0.0062, lod = clamp(log2(t * 0.0065), 0.0, 5.0);
if (cover < 0.004) { t += least * 3.4; continue; }
float f = puffAt(p, cover, lod);
if (f < 0.0) { t += max(least, -f * 9.0); continue; }
float thick = clamp(f * 5.0, 0.0, 1.0) * 0.62;
vec3 a = p + uSun * 2.2, b = p + uSun * 6.5, c = p + uSun * 16.0;
float shut = max(puffAt(a, cover, lod + 0.4), 0.0) * 2.2 + max(puffAt(b, coverAt(b.xz, uCover), lod + 1.0), 0.0) * 3.4 + max(puffAt(c, coverAt(c.xz, uCover), lod + 2.0), 0.0) * 4.6;
float direct = exp(-shut * 1.35) + 0.36 * exp(-shut * 0.30);
float up = clamp((p.y - SKY_LOW) / (SKY_HIGH - SKY_LOW), 0.0, 1.0);
vec3 color = uLit * direct * glare * 7.5 + uShade * (0.50 + 0.85 * up) * (0.72 + 0.28 * exp(-f * 3.0)) + uLit * vec3(0.030, 0.055, 0.012) * (1.0 - up);
color = mix(color, air, 1.0 - exp(-t * uHaze * 0.55));
float dt = least * 1.05, keep = exp(-thick * dt);
sum += light * color * (1.0 - keep);
light *= keep;
t += dt;
}
far = vec4(sum, light);
}
oNear = vec4(mix(air, uLit, 0.35) * uVeil, 1.0 - uVeil);
oFar = far;
}
`,g=Math.PI/180,_=8,v=220,y=[{cell:.036,far:6.5},{cell:.074,far:15},{cell:.158,far:34},{cell:.34,far:76},{cell:.76,far:165}],b=[{scale:1,dense:1.25,soft:4},{scale:1,dense:1,soft:4},{scale:.85,dense:.62,soft:4},{scale:.7,dense:.4,soft:2},{scale:.55,dense:.24,soft:0}],x=9e3,S=4,C=4,w=130,T=1.6,E=class n{gl;programs;picture=null;blades=0;#e=null;#t=new Float32Array(x*2);#n;#r;#i;#a;static async make(e,m){let h=t+r,[g,_,v,y,b]=await Promise.all([[s,o],[d,u],[a,i],[p,f],[l,c]].map(([e,t])=>m(h+e,h+t)));return new n(e,{leaves:g,ground:_,figures:v,windows:y,flies:b})}constructor(e,t){this.gl=e,this.programs=t,this.#n=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.#n),e.bufferData(e.ARRAY_BUFFER,this.#t.byteLength,e.DYNAMIC_DRAW);let n=e=>Uint16Array.from({length:64*e.length},(t,n)=>Math.floor(n/e.length)*5+e[n%e.length]),r=(t,n)=>{let r=e.createVertexArray();return e.bindVertexArray(r),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,t,e.STATIC_DRAW),n&&(e.bindBuffer(e.ARRAY_BUFFER,this.#n),e.enableVertexAttribArray(0),e.vertexAttribDivisor(0,1)),r};this.#r=r(n([0,1,2,2,1,3,2,3,4]),!0),this.#i=r(n([0,1,4]),!0);let i=[];for(let e=0;e<129;e++)for(let t=0;t<219;t++){let n=e*v+t;i.push(n,n+1,n+v,n+v,n+1,n+v+1)}this.#a=r(Uint16Array.from(i),!1),e.bindVertexArray(null)}#o(e,t,n){let r=`${e}×${t}×${n}`;if(this.#e?.size===r)return this.#e;let{gl:i}=this,a=this.#e;a&&(i.deleteFramebuffer(a.draw),i.deleteFramebuffer(a.out),i.deleteTexture(a.picture),a.buffers.forEach(e=>i.deleteRenderbuffer(e)));let o=i.createTexture(),s=i.createFramebuffer(),c=n?i.createFramebuffer():s;i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,o),i.texStorage2D(i.TEXTURE_2D,1,i.RGBA8,e,t);for(let[e,t]of[[i.TEXTURE_MIN_FILTER,i.LINEAR],[i.TEXTURE_MAG_FILTER,i.LINEAR],[i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE],[i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE]])i.texParameteri(i.TEXTURE_2D,e,t);i.bindFramebuffer(i.FRAMEBUFFER,s),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,o,0),i.bindFramebuffer(i.FRAMEBUFFER,c);let l=[[i.DEPTH_COMPONENT24,i.DEPTH_ATTACHMENT],...n?[[i.RGBA8,i.COLOR_ATTACHMENT0]]:[]].map(([r,a])=>{let o=i.createRenderbuffer();return i.bindRenderbuffer(i.RENDERBUFFER,o),i.renderbufferStorageMultisample(i.RENDERBUFFER,n,r,e,t),i.framebufferRenderbuffer(i.FRAMEBUFFER,a,i.RENDERBUFFER,o),o});return this.picture=o,this.#e={size:r,draw:c,out:s,picture:o,buffers:l}}#s(e,t,n,{x:r,z:i,yaw:a},o,s){let c=t*_,l=[Math.sin(a),Math.cos(a)],u=Math.sin(o),d=Math.cos(o),f=this.#t,p=e,[m,h,g,v]=[r-n,r+n,i-n,i+n].map(e=>Math.floor(e/c));for(let e=g;e<=v;e++)for(let t=m;t<=h;t++){let a=(t+.5)*c-r,o=(e+.5)*c-i,m=a*l[0]+o*l[1],h=a*l[1]-o*l[0];m<s-c||a*a+o*o>(n+c)**2||Math.abs(h)*d>m*u+c*.8||p>=x||(f[p*2]=t,f[p*2+1]=e,p++)}return p}render(t,n,{size:r,tier:i,noise:a,digits:o,windows:s,common:c}){let{gl:l}=this,{look:u,camera:d,clock:f,lamp:p}=t,m=b[i],h=Math.max(2,Math.round(r[0]*m.scale)),v=Math.max(2,Math.round(r[1]*m.scale)),x=this.#o(h,v,m.soft),E=d.yaw*g,D=Math.abs(d.pitch)*g,O=Math.min(1.45,Math.atan(r[0]/r[1]/Math.max(.2,d.focal*Math.cos(D)-Math.sin(D)))+Math.abs(d.roll)*g),k=s?[...n.panes??[]].sort((e,t)=>t.z-e.z).slice(0,S):[],{mown:A}=n,j=new Float32Array(16),M=new Float32Array(16);k.forEach((e,t)=>{j.set([e.x,e.y,e.z,e.wide/2],t*4),M.set([e.high,e.yaw,e.roll,e.face],t*4)});let N=r=>(l.useProgram(r.id),c(r),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_3D,a),l.uniform1i(r.at(`uNoise`),0),l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,o),l.uniform1i(r.at(`uDigits`),1),l.uniform3f(r.at(`uSunlight`),u.lit[0]*T,u.lit[1]*T,u.lit[2]*T),l.uniform3fv(r.at(`uShadelight`),u.shade),l.uniform3fv(r.at(`uInk`),u.ink),l.uniform3f(r.at(`uSign`),u.ink[0]*u.sign,u.ink[1]*u.sign,u.ink[2]*u.sign),l.uniform2f(r.at(`uWind`),t.wind[0],t.wind[1]),l.uniform1f(r.at(`uCover`),u.cover),l.uniform1f(r.at(`uNight`),Math.min(1,u.stars)),l.uniform4fv(r.at(`uNow`),f.now),l.uniform4fv(r.at(`uNext`),f.next),l.uniform4fv(r.at(`uTurn`),f.turn),l.uniform4fv(r.at(`uPlace`),f.place),l.uniform4fv(r.at(`uBoard`),e(f.place)),l.uniform2fv(r.at(`uClockAt`),n.clockAt),l.uniform4fv(r.at(`uCard`),n.card),l.uniform2f(r.at(`uCardIs`),n.cardAt,n.shade),l.uniform1i(r.at(`uPanes`),k.length),l.uniform4fv(r.at(`uPane`),j),l.uniform4fv(r.at(`uPaneIs`),M),l.uniform4f(r.at(`uMown`),A?.x[0]??0,A?.x[1]??0,A?.z[0]??0,A?.z[1]??0),l.uniform2f(r.at(`uMownIs`),A?.to??0,A?.show??0),l.uniform3f(r.at(`uLampAt`),p.x,p.y,p.z),l.uniform3f(r.at(`uLamp`),p.color[0]*p.power,p.color[1]*p.power,p.color[2]*p.power),r);l.bindFramebuffer(l.FRAMEBUFFER,x.draw),l.viewport(0,0,h,v),l.enable(l.DEPTH_TEST),l.clearColor(0,0,0,0),l.clear(l.COLOR_BUFFER_BIT|l.DEPTH_BUFFER_BIT);let P=N(this.programs.leaves),F=1/Math.sqrt(m.dense),I=[0];for(let{cell:e,far:t}of y)I.push(this.#s(I.at(-1),e*F,t,{x:d.x,z:d.z,yaw:E},O,0));l.bindBuffer(l.ARRAY_BUFFER,this.#n),l.bufferSubData(l.ARRAY_BUFFER,0,this.#t,0,I.at(-1)*2),l.uniform1f(P.at(`uTall`),.17),l.uniform1f(P.at(`uPixel`),2/(d.focal*v)*F),l.uniform4fv(P.at(`uWake`),n.wakes),l.uniform2fv(P.at(`uWakeTo`),n.wakesTo),y.forEach(({cell:e,far:t},n)=>{let r=I[n+1]-I[n],i=n<2;r&&(l.bindVertexArray(i?this.#r:this.#i),l.vertexAttribPointer(0,2,l.FLOAT,!1,0,I[n]*8),l.uniform1f(P.at(`uCell`),e*F),l.uniform1f(P.at(`uFar`),t),l.uniform1f(P.at(`uLevel`),n),l.drawElementsInstanced(l.TRIANGLES,64*(i?9:3),l.UNSIGNED_SHORT,0,r))}),this.blades=I.at(-1)*_*_;let L=N(this.programs.ground);l.uniform2f(L.at(`uFan`),E,O+.05),l.bindVertexArray(this.#a),l.drawElements(l.TRIANGLES,169506,l.UNSIGNED_SHORT,0);let R=N(this.programs.figures);if(l.uniform1f(R.at(`uThick`),.42),l.enable(l.BLEND),l.blendFunc(l.ONE,l.ONE_MINUS_SRC_ALPHA),l.drawArraysInstanced(l.TRIANGLE_STRIP,0,4,45),k.length){let e=N(this.programs.windows);l.activeTexture(l.TEXTURE2),l.bindTexture(l.TEXTURE_2D_ARRAY,s),l.uniform1i(e.at(`uFaces`),2),l.uniform1f(e.at(`uGlare`),2/u.exposure),l.drawArraysInstanced(l.TRIANGLE_STRIP,0,4,k.length*C)}if(n.flies&&n.flies>.01){let e=N(this.programs.flies);l.uniform1f(e.at(`uFlies`),n.flies),l.uniform1f(e.at(`uPixel`),2/(d.focal*v)),l.depthMask(!1),l.drawArraysInstanced(l.TRIANGLE_STRIP,0,4,w),l.depthMask(!0)}l.disable(l.BLEND),l.disable(l.DEPTH_TEST),x.draw!==x.out&&(l.bindFramebuffer(l.READ_FRAMEBUFFER,x.draw),l.bindFramebuffer(l.DRAW_FRAMEBUFFER,x.out),l.blitFramebuffer(0,0,h,v,0,0,h,v,l.COLOR_BUFFER_BIT,l.NEAREST),l.invalidateFramebuffer(l.READ_FRAMEBUFFER,[l.COLOR_ATTACHMENT0,l.DEPTH_ATTACHMENT])),l.bindFramebuffer(l.FRAMEBUFFER,null)}};export{m as COVER,E as Field,h as PUFFS};