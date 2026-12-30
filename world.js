"use strict";
(function () {
  var POINT = 0.25;
  var RISE = 10, MOST = 2.5;
  var BEAR = 13 * Math.PI / 180;
  var HOUR = 1.5;
  var EYE = 1.7, FLOOR = -0.5;
  var CHANCE = 0.05;
  var LANDS = { road: [-10, -235], balloon: [168, -92], farm: [30, 212], river: [-150, 96], swans: [-129, -112], desk: [-58, 12], views: [-18, -62], mine: [-178, 106], studio: [46, -54], dam: [214, -116], canary: [-60, -6] };
  var SLUICE = { from: [-9, 6.6, 7], to: [17, 1.6, 7] }, BAR = 1.625, HALF = 1.05;
  var PAPER = "#efe7d6", GREY = "#a9adab";

  var KIND = { name: 1, land: 2, plant: 3, cloth: 4, skin: 5, isle: 6, bare: 7, dull: 8 };
  function tag(k, ms, t) { ms.forEach(function (m) { m.tag = k ? KIND[k] << 16 | (t ? 1 + code(t) % 255 : 0) << 24 : 0; }); }
  function sway(t, y) { if (!t) return [0, 0]; var w = 1 + code(t) % 255, q = w * 0.0246, up = Math.max(y, 0), l = up * (0.030 + 0.040 * (w * 0.618 % 1)), b = 0.15 * Math.sin(up * 0.55 + q) * Math.min(up * 0.3, 1); return [l * Math.cos(q) - b * Math.sin(q), l * Math.sin(q) + b * Math.cos(q)]; }
  var SWAY = "  if (a_misc.w > 0.5) { float q = a_misc.w * 0.0246, h = max(w.y, 0.0), l = h * (0.030 + 0.040 * fract(a_misc.w * 0.618)), b = 0.15 * sin(h * 0.55 + q) * min(h * 0.3, 1.0); w.xz += vec2(l * cos(q) - b * sin(q), l * sin(q) + b * cos(q)); }\n";
  var INKS = {
    tree: "#3a3632", wood: "#8f8674",
    page: [[0.935, 0.905, 0.835], [0.500, 0.495, 0.530]], pen: [[0.115, 0.105, 0.125], [0.040, 0.038, 0.052]]
  };
  var TILE = 32, ROOM = 8.5;

  var HEAD = [
    "#extension GL_OES_standard_derivatives : enable",
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 u_res; uniform vec3 u_eye, u_sun, u_page, u_bone, u_pen; uniform float u_time, u_night, u_gloom, u_shadows, u_chop, u_flood, u_px, u_turn, u_went; uniform vec3 u_wave; uniform sampler2D u_depth, u_water, u_clouds, u_speck, u_hatch, u_sheet; uniform mat4 u_sm;",
    "float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }",
    "vec2 noise2(vec2 p) { vec2 i = floor(p), f = p - i; return texture2D(u_speck, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 128.0).ra; }",
    "float noise(vec2 p) { return noise2(p).x; }",
    "float far_(vec2 p) { return dot(texture2D(u_depth, p), vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0)); }",
    "float open_(vec3 w) {",
    "  if (u_shadows < 0.5) return 1.0;",
    "  vec3 s = (u_sm * vec4(w, 1.0)).xyz * 0.5 + 0.5;",
    "  if (s.x < 0.005 || s.x > 0.995 || s.y < 0.005 || s.y > 0.995) return 1.0;",
    "  float o = 0.0;",
    "  for (int i = 0; i < 6; i++) { float t = float(i), r = sqrt((t + 0.5) / 6.0) * 0.0011, b = t * 2.4; o += step(s.z - 0.0016, far_(s.xy + r * vec2(cos(b), sin(b)))); }",
    "  return o / 6.0;",
    "}",
    "float az(vec3 d) { return atan(d.x, -d.z); }",
    "float rise(float a) { float o = a - u_wave.z; o = o - 6.28318 * floor(o / 6.28318 + 0.5); return exp(-o * o * o * o * 0.85); }",
    "float ragged(float a) { return 0.95 + 0.07 * noise(vec2(a * 2.6 + 4.0, u_time * 0.01)) + 0.012 * noise(vec2(a * 17.0, 3.0)); }",
    "vec4 paper() { return texture2D(u_sheet, gl_FragCoord.xy / u_res) * vec4(1.1111, 1.1111, 1.1111, 1.0); }",
    "vec3 mist() { return u_bone * mix(0.94, 0.62, u_gloom); }",
    "vec3 waterC(float v) { vec3 c = mix(vec3(0.25, 0.45, 0.53), vec3(0.47, 0.67, 0.71), v) * dot(u_bone, vec3(0.3333)) / 0.8917; return mix(c, c * vec3(0.80, 0.90, 1.15), u_night); }",
    "float caps(vec2 p, float t, vec3 rd) {",
    "  vec2 px = fwidth(p); float foot = max(length(px), 1e-4), k = clamp((u_chop - 0.16) / 0.62, 0.0, 1.0), share = 0.24 + 0.32 * k;",
    "  vec2 q = p + vec2(0.10, 0.62) * u_time * 0.35, id = floor(q / 9.0), f = q - id * 9.0;",
    "  float h = hash(id), h2 = hash(id + 17.3), h3 = hash(id + 41.7), per = 5.0 + 4.0 * h2, ph = fract(u_time / per + h3), life = smoothstep(0.0, 0.18, ph) * (1.0 - smoothstep(0.62, 0.92, ph));",
    "  vec2 fw = normalize(rd.xz + vec2(1e-5, 0.0)), rt = vec2(-fw.y, fw.x), d = f - 9.0 * (0.31 + 0.38 * vec2(h2, h3));",
    "  float s = (1.25 + 1.05 * h / max(share, 0.01)) * (0.70 + 0.30 * life), x = dot(d, rt) / s, up = max(abs(rd.y), 0.12), y = dot(d, fw) * up / s - 0.06 * sin(u_time * 2.1 + h * 6.28);",
    "  float ax = min(abs(x), 1.0), top = 0.60 * (1.0 - ax) + 0.10 * sin(3.14159 * ax), slope = -0.60 + 0.314 * cos(3.14159 * ax), dist = abs(y - top) / sqrt(1.0 + slope * slope);",
    "  float wide = 0.17 * (1.0 - ax * ax) + 0.035, aa = foot * 0.8 / s;",
    "  return (1.0 - smoothstep(wide - aa, wide + aa, dist)) * step(abs(x), 1.0) * step(h, share) * life * smoothstep(2.5, 6.0, 2.0 * s / foot) * (1.0 - smoothstep(260.0, 420.0, t));",
    "}",
    "float fogged(float t) { return t < 25.0 ? 0.0 : (1.0 - exp(-pow(t * 0.0021, 1.9))) * smoothstep(25.0, 60.0, t); }",
    "vec2 inked(vec4 T, vec2 want, float k, float room) {",
    "  vec2 w = want * mix(2.0, 0.75, k), soft = vec2(2.6 * exp2(-k) / (room * u_px));",
    "  T = 1.0 - smoothstep((w - soft).xxyy, (w + soft).xxyy, T);",
    "  return max(T.xz, T.yw * smoothstep(0.15, 0.85, k)) * smoothstep(0.02, 0.07, want);",
    "}",
    "vec2 hatch(vec2 p, vec2 want, float room) {",
    "  vec2 dx = dFdx(p), dy = dFdy(p); float q = max(length(vec2(dx.x, dy.x)), 0.3 * length(vec2(dx.y, dy.y))) * room * u_px, l = -log2(max(q, 1e-7)), lo = floor(l);",
    "  return inked(texture2D(u_hatch, p * exp2(lo + 1.0) / " + TILE.toFixed(1) + "), want, l - lo, room);",
    "}",
    "vec4 sea(vec3 rd, float t, vec2 p, float lit) {",
    "  float calm = exp(-t * 0.0042) * u_chop, a = az(rd);",
    "  vec2 g = (texture2D(u_water, (p + vec2(0.10, 0.62) * u_time) / 21.0).rg - 0.5) + 0.75 * (texture2D(u_water, (vec2(p.y, -p.x) + vec2(-0.35, 0.40) * u_time) / 11.3).rg - 0.5);",
    "  vec3 rf = reflect(rd, normalize(vec3(-g.x * calm, 1.0, -g.y * calm))); rf.y = abs(rf.y) + 0.03;",
    "  float h = u_wave.x * rise(az(rf)), under = (1.0 - smoothstep(h * 0.55, h + 0.09, rf.y)) * step(0.004, h), glint = pow(max(dot(rf, u_sun), 0.0), 18.0) * lit, sw = texture2D(u_water, p / 34.0).b - 0.5;",
    "  float v = clamp(mix(0.70, 0.46, u_gloom) + 0.55 * sw + 0.9 * dot(g, vec2(0.6, 0.8)) - 0.30 * under - 0.34 * (1.0 - lit) + 0.7 * glint * (1.0 - 0.5 * u_gloom), 0.0, 1.0) * mix(1.0, 0.62, u_night);",
    "  a = a - u_turn; a = (a - 6.28318 * floor(a / 6.28318 + 0.5)) * " + (8 / (Math.PI / 2)).toFixed(6) + ";",
    "  float s = t + 0.7 * sw * min(t * 0.05, 2.0) + 0.28 * g.y * min(t * 0.04, 1.2), l = -log2(max(length(vec2(dFdx(s), dFdy(s))) * 9.0 * u_px, 1e-7)), lo = floor(l);",
    "  float ink = inked(texture2D(u_hatch, vec2((s + u_went) * exp2(lo + 1.0) / " + TILE.toFixed(1) + ", a)), vec2(0.03 + 0.26 * (1.0 - smoothstep(0.22, 0.74, v)) + 0.20 * (1.0 - smoothstep(0.08, 0.38, v)), 0.0), l - lo, 9.0).x * (1.0 - smoothstep(300.0, 900.0, t));",
    "  vec3 c = waterC(smoothstep(0.05, 0.95, v));",
    "  c = mix(c, mix(u_pen, c * 0.42, 0.55), ink * 0.66);",
    "  c = mix(c, mix(vec3(0.95, 0.96, 0.93), u_page * 1.05, 0.35) * mix(1.0, 0.66, u_night) * mix(1.0, 0.82, u_gloom), caps(p, t, rd) * 0.92);",
    "  c = mix(c, mist(), fogged(t) * mix(0.92, 1.0, smoothstep(400.0, 1500.0, t)));",
    "  return vec4(c * paper().rgb, clamp(0.82 + t * 0.001, 0.0, 1.0));",
    "}"
  ].join("\n");
  var VS = [
    "attribute vec3 a_pos; attribute vec4 a_nrm, a_col, a_misc;",
    "uniform mat4 u_vp, u_m; uniform float u_rise, u_night, u_gloom, u_lit; uniform vec3 u_sun, u_eye, u_page; uniform vec4 u_lamps[6];",
    "varying vec4 v_w, v_n, v_b, v_c, v_h, v_how;",
    "bool is(float k) { return abs(a_misc.z - k) < 0.5; }",
    "void main() {",
    "  vec4 w = u_m * vec4(a_pos, 1.0);",
    "  float up = smoothstep(0.0, 1.0, u_rise * 3.4 - length(w.xz) * 0.0044);",
    "  w.y = w.y * up - (1.0 - up) * 3.0;"
  ].join("\n") + "\n" + SWAY + [
    "  vec3 n = mat3(u_m[0].xyz, u_m[1].xyz, u_m[2].xyz) * a_nrm.xyz, al = is(8.0) ? mix(dot(a_col.rgb, vec3(0.2126, 0.7152, 0.0722)) * vec3(1.16, 1.08, 0.92) + 0.06, a_col.rgb, 0.60) : a_col.rgb; float t = length(u_eye - w.xyz), nl = dot(n, u_sun), warm = 0.0;",
    "  for (int i = 0; i < 6; i++) { float r = u_lamps[i].w; if (r > 0.0) { vec3 d = u_lamps[i].xyz - w.xyz; float l = max(length(d), 0.01), f = clamp(1.0 - l / r, 0.0, 1.0); warm += (0.45 + 0.55 * abs(dot(n, d)) / l) * f * sqrt(f); } }",
    "  warm = min(warm, 1.0) * (is(4.0) ? 0.30 : 1.0);",
    "  float data = is(1.0) || is(5.0) || is(7.0) ? 1.0 : 0.0, hue = max(al.r, max(al.g, al.b)) - min(al.r, min(al.g, al.b)), bare = 1.0 - smoothstep(0.0, 0.75, a_col.a);",
    "  vec3 c = al * mix(vec3(1.0), u_page / vec3(0.935, 0.905, 0.835) * (data > 0.5 ? 1.45 : 1.0), u_night * (1.0 - 0.75 * warm)) * mix(u_lit, 1.0, is(1.0) || is(5.0) ? 0.65 : 0.9 * warm);",
    "  c = mix(c, c * 0.55 + vec3(0.46, 0.368, 0.198), 0.75 * warm * (hue > 0.22 ? 0.40 : 1.0));",
    "  v_c = vec4(mix(al * mix(1.02, 1.08, u_night), c, bare), bare);",
    "  vec3 run = u_sun - n * nl; float rl = length(run); run = rl > 0.12 ? run / rl : normalize(cross(n, vec3(0.3, 0.9, 0.2))); vec3 acr = cross(n, run);",
    "  float plain = is(1.0) ? 0.90 - 0.50 * smoothstep(40.0, 150.0, t) : is(5.0) ? 0.55 : is(4.0) ? 0.45 : is(7.0) ? 0.30 : is(3.0) ? 0.5 : 1.0;",
    "  v_h = vec4(dot(w.xyz, acr), dot(w.xyz, run), plain, plain * (is(5.0) ? 0.3 : is(7.0) ? 0.0 : is(1.0) ? 0.62 : 1.0));",
    "  v_how = vec4((t < 25.0 ? 0.0 : (1.0 - exp(-pow(t * 0.0021, 1.9))) * smoothstep(25.0, 60.0, t)) * (is(1.0) ? 0.62 : a_misc.z < 0.5 || is(8.0) ? 0.55 : 0.90), is(2.0) || is(6.0) ? 1.0 : 0.0, is(3.0) ? 0.30 : 9.0, exp(-t * 0.010));",
    "  v_w = vec4(w.xyz, warm);",
    "  v_n = vec4(n, max(a_nrm.w, 0.0));",
    "  float k_ = mod(a_misc.x, 4.0), k = floor(a_misc.x / 4.0 + 0.01);",
    "  vec3 fold = vec3(mod(k, 2.0), mod(floor(k / 2.0), 2.0), floor(k / 4.0));",
    "  v_b = vec4(vec3(k_ < 0.5 ? 1.0 : 0.0, abs(k_ - 1.0) < 0.5 ? 1.0 : 0.0, k_ > 1.5 ? 1.0 : 0.0) + 2.0 * (1.0 - fold), a_misc.y / 255.0);",
    "  gl_Position = u_vp * w;",
    "}"].join("\n");
  var FS = HEAD + "\n" + [
    "uniform vec2 u_fold; varying vec4 v_w, v_n, v_b, v_c, v_h, v_how;",
    "void main() {",
    "  vec3 n = normalize(v_n.xyz); if (dot(n, u_eye - v_w.xyz) < 0.0) n = -n;",
    "  float nl = dot(n, u_sun), lit = open_(v_w.xyz + n * 0.06);",
    "  float tone = (0.52 + 0.48 * n.y) * v_n.w * mix(0.46, 0.33, u_gloom) + lit * (max(nl, 0.0) * mix(0.86, 0.50, u_gloom) + 0.16 * v_b.w * max(-nl, 0.0));",
    "  tone = min(tone * mix(1.0, 0.74, u_night) + 0.62 * v_w.w * mix(0.30 * u_gloom, 1.0, u_night), v_how.z);",
    "  vec3 w = 1.0 - smoothstep(vec3(0.26, 0.10, 0.02), vec3(0.66, 0.36, 0.20), vec3(tone));",
    "  vec2 h = hatch(v_h.xy, vec2(0.05 + 0.22 * w.x, 0.24 * w.y), " + ROOM.toFixed(1) + ") * v_h.zw; h.x *= smoothstep(0.02, 0.25, w.x);",
    "  float ink = (h.x + h.y - h.x * h.y) * 0.78;",
    "  vec4 page = paper(); vec3 f = fwidth(v_b.xyz), e = v_b.xyz / max(f, vec3(1e-5));",
    "  float pen = u_px * u_fold.x * (0.45 + page.a), fold = (1.0 - smoothstep(pen - 0.5, pen + 0.8, min(e.x, min(e.y, e.z)))) * (1.0 - smoothstep(0.05, 0.16, max(f.x, max(f.y, f.z)))) * v_how.w;",
    "  float shore = v_how.y * (1.0 - smoothstep(0.8, 2.4, abs(v_w.y - u_flood - 0.03) / max(fwidth(v_w.y), 1e-4)));",
    "  vec3 c = mix(v_c.rgb * (1.0 - v_c.a * (0.11 * w.x + 0.14 * w.z)), u_pen, v_c.a * max(ink, max(fold * u_fold.y, shore * 0.85)));",
    "  if (v_w.y < u_flood) c = mix(c, waterC(0.35) * 0.85, 1.0 - exp((v_w.y - u_flood) * 1.6));",
    "  gl_FragColor = vec4(mix(c, mist(), v_how.x) * page.rgb, 1.0);",
    "}"].join("\n");
  var SKY_VS = "attribute vec3 a_pos; varying vec2 v_p; void main() { v_p = a_pos.xy; gl_Position = vec4(a_pos.xy, 0.99999, 1.0); }";
  var SKY = HEAD + "\n" + [
    "uniform vec3 u_right, u_up, u_fwd; uniform vec2 u_lens; uniform float u_rain; varying vec2 v_p;",
    "float skyV(float a, float y, float sun) {",
    "  vec4 k = texture2D(u_clouds, vec2(a * 0.4774648 + 0.31 + u_time * 0.0002, 1.0 - clamp((y + 0.02) / 0.24, 0.004, 0.996)));",
    "  vec4 k2 = texture2D(u_clouds, vec2(a * 0.3183099 + 0.57 - u_time * 0.00013, 1.0 - clamp((y - 0.13) / 0.46, 0.004, 0.996)));",
    "  float dim = mix(1.0, 0.62, u_gloom), v = mix(0.98, 0.60, u_gloom) - 0.10 * smoothstep(0.1, 0.7, y), cover = 0.42 + 0.58 * u_gloom;",
    "  v = mix(v, mix(0.10, 0.98, smoothstep(0.35, 0.95, dot(k2.rgb, vec3(0.33)))) * dim, smoothstep(0.1, 0.7, k2.a) * step(0.13, y) * smoothstep(0.13, 0.22, y) * (1.0 - smoothstep(0.45, 0.60, y)) * cover);",
    "  v = mix(v, mix(0.06, 0.98, smoothstep(0.30, 0.95, dot(k.rgb, vec3(0.33)))) * dim, smoothstep(0.1, 0.7, k.a) * smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.19, 0.22, y)) * cover);",
    "  return clamp(v + (0.30 * exp(-sun * sun * 26.0) + 0.12 * exp(-sun * sun * 5.0)) * (1.0 - 0.5 * u_gloom), 0.0, 1.0);",
    "}",
    "float drop(vec2 q, float n, float sp) {",
    "  q.x += q.y * 0.12; float cx = floor(q.x * n), h = hash(vec2(cx, n)), y = q.y * (1.3 + h) + u_time * sp * (0.8 + 0.4 * h) + h * 17.0, r = hash(vec2(cx + 7.0, floor(y))), f = fract(y);",
    "  return step(0.72, r) * (1.0 - smoothstep(0.10, 0.22, abs(fract(q.x * n) - 0.5))) * smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.4, 0.5, f));",
    "}",
    "void main() {",
    "  vec3 d = normalize(u_fwd + u_right * v_p.x * u_lens.x + u_up * v_p.y * u_lens.y), c;",
    "  if (d.y < -0.0004) {",
    "    float t = min(max(u_eye.y - u_flood, 0.0) / -d.y, 4000.0); vec2 p = u_eye.xz + d.xz * t, q = abs(p - u_eye.xz);",
    "    c = t > 185.0 && max(q.x, q.y) < 470.0 ? vec3(0.0) : sea(d, t, p, open_(vec3(p.x, 0.0, p.y))).rgb;",
    "  } else {",
    "    float a = az(d), y = d.y, stands = y < 0.6 ? rise(a) * ragged(a) : 0.0, h = u_wave.x * stands, low = u_wave.y * stands, sun = acos(clamp(dot(d, u_sun), -1.0, 1.0)), one = max(fwidth(y), 1e-6) * u_px, v, b = a - u_turn; b = b - 6.28318 * floor(b / 6.28318 + 0.5);",
    "    bool wave = h > 0.002 && y < h; vec2 g;",
    "    if (wave) {",
    "      float q = y / h; v = clamp(0.16 + 0.30 * (texture2D(u_water, vec2(a * 1.9, y * 2.6)).b - 0.5) + 0.75 * smoothstep(0.80, 1.0, q) + 0.45 * exp(-y * 26.0), 0.0, 1.0);",
    "      g = vec2(b + 0.30 * (y - 0.4 * q * q * h) + 0.012 * noise(vec2(a * 40.0, y * 30.0)), y);",
    "    } else {",
    "      v = skyV(a, y, sun) * mix(1.0, 0.66, u_night); g = vec2(b * 0.25 + y + 0.05 * noise(vec2(a * 5.0, y * 9.0)), b - 0.25 * y);",
    "    }",
    "    float w1 = 1.0 - smoothstep(0.30, 0.90, v), w2 = 1.0 - smoothstep(0.10, 0.56, v); vec2 k = hatch(g * " + (4 * TILE / (Math.PI / 2)).toFixed(4) + ", vec2((wave ? 0.25 : 0.19) * w1, 0.26 * w2), wave ? 7.0 : 10.0);",
    "    vec4 page = paper(); c = u_bone * mix(0.76, 1.03, smoothstep(0.0, 1.0, v));",
    "    c = mix(c, u_pen, (k.x + k.y - k.x * k.y) * 0.74);",
    "    if (sun < 0.24) {",
    "      float s1 = max(fwidth(sun), 1e-5) * u_px, disc = 1.0 - smoothstep(0.048, 0.050, sun); vec3 su = normalize(cross(u_sun, vec3(0.0, 1.0, 0.0)));",
    "      float ray = atan(dot(d, cross(su, u_sun)), dot(d, su)) * 34.0 / 6.28318 + 0.10 * (noise(vec2(sun * 90.0, a * 9.0)) - 0.5), ri = floor(ray);",
    "      float rays = (1.0 - smoothstep(0.5, 1.8, abs(fract(ray) - 0.5) * (6.28318 / 34.0) * sun / s1 - 0.7 * hash(vec2(ri, 9.0)))) * smoothstep(0.057, 0.061, sun) * (1.0 - smoothstep(0.0, 0.004, sun - 0.070 - 0.075 * hash(vec2(ri, 4.0))));",
    "      c = mix(c, mix(u_page, vec3(0.97, 0.95, 0.88), 0.86), wave ? 0.0 : disc);",
    "      c = mix(c, u_pen, (wave ? 0.0 : 1.0) * max((1.0 - smoothstep(0.5, 1.7, abs(sun - 0.050) / s1)) * 0.9, rays * (1.0 - 0.85 * u_gloom) * (1.0 - u_night) * 0.92));",
    "    }",
    "    if (u_night > 0.02 && !wave) { vec2 st = vec2(a * 105.0, y * 125.0), so = fract(st) - 0.5; c = mix(c, vec3(0.93, 0.89, 0.78), step(0.982, hash(floor(st))) * (1.0 - smoothstep(0.10, 0.26, abs(so.x) + abs(so.y))) * u_night * (1.0 - 0.85 * u_gloom) * smoothstep(0.08, 0.3, y)); }",
    "    if (h > 0.002) c = mix(c, u_pen, 0.9 * (1.0 - smoothstep(0.6, 2.2, abs(y - h) / one)) * smoothstep(0.006, 0.02, h));",
    "    if (u_wave.y > 0.002) { float l = (1.0 - smoothstep(0.6, 1.7, abs(y - low) / one)) * step(0.42, fract(a * 26.0)) * exp(-pow((a - u_wave.z) * 1.1, 4.0)); c = mix(c, mix(u_pen, u_page * 1.25, u_night), l * 0.9); }",
    "    c = mix(c, mist(), exp(-y * 70.0)) * page.rgb;",
    "  }",
    "  if (u_rain > 0.01) { vec2 q = vec2(v_p.x * u_lens.x / u_lens.y, v_p.y); c = mix(c, u_pen, (drop(q, 60.0, 2.0) + drop(q + 3.7, 90.0, 1.5)) * u_rain * 0.6); }",
    "  gl_FragColor = vec4(c, 1.0);",
    "}"].join("\n");
  var SEA_VS = "attribute vec3 a_pos; uniform mat4 u_vp; uniform vec3 u_at; varying vec3 v_w; void main() { v_w = vec3(a_pos.x * 520.0 + u_at.x, u_at.y, a_pos.y * 520.0 + u_at.z); gl_Position = u_vp * vec4(v_w, 1.0); }";
  var SEA_FS = HEAD + "\nvarying vec3 v_w; void main() { vec3 d = v_w - u_eye; float t = length(d); gl_FragColor = sea(d / t, t, v_w.xz, open_(v_w)); }";
  var TRACE_VS = "attribute vec3 a_pos; attribute vec4 a_nrm, a_col, a_misc; uniform mat4 u_vp, u_m; uniform float u_rise; varying vec3 v_w, v_n; void main() { vec4 w = u_m * vec4(a_pos, 1.0); float up = smoothstep(0.0, 1.0, u_rise * 3.4 - length(w.xz) * 0.0044); w.y = w.y * up - (1.0 - up) * 3.0;\n" + SWAY + "  v_w = w.xyz; v_n = mat3(u_m[0].xyz, u_m[1].xyz, u_m[2].xyz) * a_nrm.xyz; gl_Position = u_vp * w; }";
  var TRACE_FS = HEAD + "\nvarying vec3 v_w, v_n; uniform vec3 u_front; void main() { float z = max(dot(v_w - u_eye, u_front), 0.25), s = sqrt(0.25 / z) * 255.0; vec3 n = normalize(v_n); if (dot(n, u_eye - v_w) < 0.0) n = -n; gl_FragColor = vec4(floor(s) / 255.0, fract(s), n.x * 0.5 + 0.5, n.y * 0.5 + 0.5); }";
  var NIB_FS = HEAD + "\n" + [
    "uniform sampler2D u_trace; varying vec2 v_p;",
    "vec4 T(vec2 p) { return texture2D(u_trace, p / u_res); }",
    "float D(vec4 k) { float s = k.r + k.g / 255.0; return s * s; }",
    "void main() {",
    "  vec2 p = gl_FragCoord.xy, q = p / u_px; float ink = 0.0;",
    "  vec2 way = ((noise2(q / 37.0) - 0.5) * 2.6 + (noise2(q / 10.0 + 4.0) - 0.5) * 1.1) * u_px, nib = noise2(q / 24.0 + 31.0);",
    "  vec4 c = T(p + way); float z = D(c), r = u_px * (0.45 + 1.15 * nib.x) * mix(0.55, 1.15, exp(-0.003 / max(z, 1e-5)));",
    "  vec4 l = T(p + way - vec2(r, 0.0)), g = T(p + way + vec2(r, 0.0)), u = T(p + way + vec2(0.0, r)), w = T(p + way - vec2(0.0, r));",
    "  float zl = D(l), zg = D(g), zu = D(u), zw = D(w), top = max(max(z, max(zl, zg)), max(max(zu, zw), 1e-5)), dist = 0.25 / top;",
    "  float jump = smoothstep(0.05, 0.16, max(abs(zl + zg - 2.0 * z), abs(zu + zw - 2.0 * z)) / top), turn = smoothstep(0.10, 0.30, max(length(l.ba - g.ba), length(u.ba - w.ba))) * step(1e-4, min(min(zl, zg), min(zu, zw)));",
    "  ink = max(jump * mix(0.45, 1.0, exp(-dist * 0.0065)), turn * 0.72 * exp(-dist * 0.016));",
    "  c = T(p - 1.5 * way); z = D(c); r = u_px * 0.6 * (0.45 + 1.15 * nib.y); l = T(p - 1.5 * way + vec2(r, r)); g = T(p - 1.5 * way - vec2(r, r)); zl = D(l); zg = D(g); top = max(z, max(zl, max(zg, 1e-5))); dist = 0.25 / top;",
    "  ink = max(ink, 0.55 * max(smoothstep(0.05, 0.16, abs(zl + zg - 2.0 * z) / top) * mix(0.45, 1.0, exp(-dist * 0.0065)), smoothstep(0.10, 0.30, length(l.ba - g.ba)) * step(1e-4, min(zl, zg)) * 0.72 * exp(-dist * 0.016)));",
    "  ink = clamp(ink * (0.80 + 0.35 * noise(q / 6.0 + 50.0)), 0.0, 1.0) * 0.92; gl_FragColor = vec4(u_pen * ink, ink);",
    "}"].join("\n");
  var STAIN_FS = HEAD + "\n" + [
    "void main() {",
    "  vec2 p = gl_FragCoord.xy / u_px, e2 = min(gl_FragCoord.xy, u_res - gl_FragCoord.xy) / u_px, r = vec2(p.x * 0.83 + p.y * 0.56, p.y * 0.83 - p.x * 0.56) + 95.0 * vec2(noise(p / 120.0), noise(p / 120.0 + 23.0));",
    "  float fib = noise(p * vec2(0.42, 0.09)) * 0.6 + noise(p * 0.36 + 40.0) * 0.4 - 0.5, blot = noise(r / 230.0 + 3.7) * 0.62 + noise(r / 83.0 + 11.0) * 0.28 + noise(p / 21.0) * 0.10, tide = smoothstep(0.018, 0.0, abs(blot - 0.60));",
    "  float e = min(e2.x, e2.y) + (noise(p / 46.0 + 7.0) - 0.5) * 26.0 + (noise(p / 11.0 + 2.0) - 0.5) * 9.0;",
    "  vec3 c = 1.0 + 0.055 * fib - 0.050 * smoothstep(0.52, 0.70, blot) * vec3(0.5, 0.9, 1.5) - 0.055 * tide * vec3(0.6, 1.0, 1.5);",
    "  c *= 1.0 - 0.20 * smoothstep(26.0, 0.0, e) * vec3(0.7, 0.9, 1.2);",
    "  gl_FragColor = vec4(c * 0.9, noise(p / 19.0));",
    "}"].join("\n");
  function etch(n) {
    var rnd = seeded(77), out = new Uint8Array(n * n * 4), N = TILE;
    function grid(w, h) {
      var a = new Float32Array(w * h), W1 = w - 1, H1 = h - 1;
      for (var i = 0; i < a.length; i++) a[i] = rnd();
      return function (x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = i & W1, l = (i + 1) & W1, r = (j & H1) * w, s = ((j + 1) & H1) * w; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (a[k + r] * (1 - u) + a[l + r] * u) * (1 - v) + (a[k + s] * (1 - u) + a[l + s] * u) * v; };
    }
    [[1, 0, 0, 1], [14 / 32, 28 / 32, -28 / 32, 14 / 32]].forEach(function (q, set) {
      var slow = grid(8, 8), quick = grid(N, N), thick = grid(N, 8), lifts = grid(N, 4);
      for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
        var x = (i + 0.5) / n * N, y = (j + 0.5) / n * N, u = q[0] * x + q[1] * y + 0.85 * (slow(x / 4, y / 4) - 0.5) + 0.30 * (quick(x, y) - 0.5), v = q[2] * x + q[3] * y, even = 2 * Math.floor(u / 2 + 0.5), odd = 2 * Math.floor(u / 2) + 1;
        for (var k = 0; k < 2; k++) {
          var l = k ? odd : even, w = (set ? x + y : v) / 8, e = clamp((lifts(l, w) - 0.16) / 0.18, 0, 1), d = Math.abs(u - l) / (0.72 + 0.56 * thick(l, w * 2)) / Math.max(e * e * (3 - 2 * e), 0.22);
          out[(j * n + i) * 4 + set * 2 + k] = Math.min(255, d * 510);
        }
      }
    });
    return out;
  }
  function sluiceAt(p) { return [LANDS.mine[0] + p[0], p[1], LANDS.mine[1] + p[2]].map(function (v) { return v.toFixed(3); }).join(", "); }
  var DOT_VS = [
    "attribute vec3 a_pos; attribute vec4 a_way; attribute vec4 a_col;",
    "uniform mat4 u_vp; uniform float u_time, u_scale, u_rise, u_night; varying vec4 v_col; varying float v_kind;",
    "const vec3 TOP = vec3(" + sluiceAt(SLUICE.from) + "), END = vec3(" + sluiceAt(SLUICE.to) + "); const float BARS = " + ((SLUICE.to[0] - SLUICE.from[0]) / BAR).toFixed(3) + ";",
    "void main() {",
    "  vec3 p = a_pos; float k = a_way.x, ph = a_way.y, s = a_way.w, al = a_col.a, lit = 1.0;",
    "  if (k < 1.5) {",
    "    float t = fract(ph + u_time * (0.055 + 0.03 * fract(ph * 7.0))), a = ph * 40.0 + t * 5.0, r = fract(k) * 10.0 + 0.9 * fract(ph * 13.0);",
    "    p += vec3(cos(a) * r, (k < 1.0 ? t : 1.0 - t) * a_way.z, sin(a) * r);",
    "    al *= smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.75, 1.0, t));",
    "  } else if (k < 2.5) {",
    "    float t = fract(ph + u_time * 0.9); p += vec3(sin(ph * 50.0 + u_time * 3.0) * 0.16 * a_way.z, t * 1.5 * a_way.z, cos(ph * 33.0 + u_time * 2.3) * 0.16 * a_way.z); al *= 1.0 - t; s *= 1.0 - 0.6 * t;",
    "  } else if (k < 3.5) {",
    "    float t = fract(ph + u_time * 0.06); p += vec3(t * t * 3.5 + sin(ph * 20.0 + t * 6.0) * 0.4, t * 7.0 * a_way.z, t * 1.2); al *= smoothstep(0.0, 0.15, t) * (1.0 - t); s *= 0.6 + 2.2 * t;",
    "  } else if (k < 4.5) al *= 0.92 + 0.08 * sin(u_time * 1.7 + ph * 40.0);",
    "  else {",
    "    float t = fract(ph + u_time * a_way.z) * 1.09, u = min(t, 1.0), o = max(t - 1.0, 0.0), b = (fract(u * BARS - 0.5) - 0.5) * " + BAR.toFixed(3) + ";",
    "    p = a_pos + mix(TOP, END, u) + vec3(o * 22.0, (k < 5.5 ? 0.06 : 0.30) * exp(-b * b * 14.0) - o * o * 190.0, 0.0);",
    "    al *= smoothstep(0.0, 0.03, t) * (1.0 - smoothstep(1.06, 1.09, t)); lit = k < 5.5 ? mix(1.0, 0.55, u_night) : mix(0.95, k < 6.5 ? 0.45 : 0.75, u_night);",
    "  }",
    "  gl_Position = u_vp * vec4(p, 1.0);",
    "  gl_PointSize = clamp(s * u_scale / max(gl_Position.w, 0.5), 1.5, 220.0);",
    "  v_col = vec4(a_col.rgb * lit, al * smoothstep(0.75, 1.0, u_rise) * (1.0 - smoothstep(260.0, 420.0, gl_Position.w))); v_kind = floor(k + 0.001);",
    "}"].join("\n");
  var DOT_FS = ["precision mediump float; uniform highp float u_night; varying vec4 v_col; varying float v_kind;",
    "void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = length(q), a, lit = 1.0;",
    "  if (v_kind > 5.5) { d = max(abs(q.x) * 0.87 + abs(q.y) * 0.5, abs(q.y)) * 1.12; lit = q.y + 0.5 * q.x < -0.12 ? 1.18 : q.y - 0.7 * q.x > 0.25 ? 0.66 : 0.9; }",
    "  a = v_kind < 1.5 ? 1.0 - smoothstep(0.35, 1.0, d) : v_kind < 3.5 ? 1.0 - smoothstep(0.1, 1.0, d) : v_kind < 4.5 ? pow(max(1.0 - d, 0.0), 2.4) : 1.0 - smoothstep(v_kind < 5.5 ? 0.2 : 0.72, 1.0, d);",
    "  a *= v_col.a; if (a < 0.004) discard;",
    "  if (v_kind > 3.5 && v_kind < 4.5) a *= mix(0.55, 1.0, u_night);",
    "  gl_FragColor = vec4(v_col.rgb * lit * a, mix(a, v_kind > 4.5 || (v_kind > 2.5 && v_kind < 3.5) ? a : v_kind < 1.5 ? a * 0.55 : 0.0, u_night)); }"].join("\n");
  var RAY_VS = "attribute vec3 a_pos; attribute vec4 a_col; uniform mat4 u_vp, u_m; uniform float u_rise; varying vec4 v_col; void main() { v_col = vec4(a_col.rgb, a_col.a * smoothstep(0.8, 1.0, u_rise)); gl_Position = u_vp * u_m * vec4(a_pos, 1.0); }";
  var RAY_FS = "precision mediump float; uniform float u_night; varying vec4 v_col; void main() { float a = min(v_col.a * mix(1.25, 0.80, u_night), 0.96); if (v_col.a > 0.995 && abs(v_col.r - v_col.b) < 0.004) { gl_FragColor = vec4(mix(vec3(1.0), v_col.rgb, 0.9), 1.0); return; } gl_FragColor = vec4(v_col.rgb * mix(vec3(0.74, 0.70, 0.70), vec3(1.0), u_night) * a, a * mix(1.0, 0.25, u_night)); }";
  var DEEP_VS = "attribute vec3 a_pos; attribute vec4 a_nrm, a_col, a_misc; uniform mat4 u_sm, u_m; void main() { vec4 w = u_m * vec4(a_pos, 1.0);\n" + SWAY + "  gl_Position = u_sm * w; }";
  var DEEP_FS = "precision highp float; void main() { vec4 p = fract(gl_FragCoord.z * vec4(1.0, 255.0, 65025.0, 16581375.0)); gl_FragColor = p - p.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0); }";

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function mix(a, b, k) { return a.map(function (x, i) { return x + (b[i] - x) * k; }); }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function seeded(n) { var s = n % 2147483646 + 1; return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  function code(t) { var n = 7; for (var i = 0; i < t.length; i++) n = (n * 31 + t.charCodeAt(i)) % 1000003; return n; }

  function Mesh(cap) { this.n = 0; this.tag = 0; this.grow(cap || 4096); }
  Mesh.prototype.grow = function (cap) {
    var old = this.b;
    this.cap = cap;
    this.f = new Float32Array(cap * 7);
    this.b = new Uint8Array(this.f.buffer);
    this.s = new Int8Array(this.f.buffer);
    this.u = new Uint32Array(this.f.buffer);
    if (old) this.b.set(old.subarray(0, this.n * 28));
  };
  Mesh.prototype.corner = function (p, nx, ny, nz, shade, col, glow, mark, thin) {
    if (this.n >= this.cap) this.grow(this.cap * 2);
    var i = this.n++, f = i * 7, b = i * 28;
    this.f[f] = p[0]; this.f[f + 1] = p[1]; this.f[f + 2] = p[2];
    this.s[b + 12] = nx * 127; this.s[b + 13] = ny * 127; this.s[b + 14] = nz * 127; this.s[b + 15] = clamp(shade, 0, 1) * 127;
    this.b[b + 16] = col[0]; this.b[b + 17] = col[1]; this.b[b + 18] = col[2]; this.b[b + 19] = clamp(glow || 0, 0, 1) * 255;
    this.b[b + 20] = mark; this.b[b + 21] = clamp(thin || 0, 0, 1) * 255; this.b[b + 22] = this.tag >> 16 & 255; this.b[b + 23] = this.tag >>> 24;
  };
  Mesh.prototype.copy = function (from, first, n) {
    while (this.n + n > this.cap) this.grow(this.cap * 2);
    this.f.set(from.f.subarray(first * 7, (first + n) * 7), this.n * 7);
    this.n += n;
  };
  Mesh.prototype.face = function (p, col, o) {
    o = o || {};
    var n = p.length, a = p[0], x = 0, y = 0, z = 0, i, j;
    for (i = 0; i < n; i++) {
      j = (i + 1) % n;
      x += (p[i][1] - p[j][1]) * (p[i][2] + p[j][2]); y += (p[i][2] - p[j][2]) * (p[i][0] + p[j][0]); z += (p[i][0] - p[j][0]) * (p[i][1] + p[j][1]);
    }
    var l = Math.hypot(x, y, z) || 1;
    if (o.out && x * (a[0] - o.out[0]) + y * (a[1] - o.out[1]) + z * (a[2] - o.out[2]) < 0) l = -l;
    x /= l; y /= l; z /= l;
    var sh = o.shade === undefined ? 1 : o.shade, each = typeof sh !== "number", nn = ((x * 127) & 255) | (((y * 127) & 255) << 8) | (((z * 127) & 255) << 16), cc = (col[0] & 255) | ((col[1] & 255) << 8) | ((col[2] & 255) << 16) | ((clamp(o.glow || 0, 0, 1) * 255) << 24), tt = (clamp(o.thin || 0, 0, 1) * 255) << 8;
    if (this.n + 3 * n > this.cap) this.grow(this.cap * 2);
    var f = this.f, w = this.u, at = this.n * 7;
    for (i = 1; i < n - 1; i++) {
      var m = o.plain ? 0 : 4 + (i + 1 === n - 1 ? 8 : 0) + (i === 1 ? 16 : 0);
      for (j = 0; j < 3; j++) {
        var k = j ? i + j - 1 : 0, q = p[k];
        f[at] = q[0]; f[at + 1] = q[1]; f[at + 2] = q[2];
        w[at + 3] = nn | ((clamp(each ? sh[k] : sh, 0, 1) * 127) << 24); w[at + 4] = cc; w[at + 5] = (m + j) | tt | this.tag;
        at += 7;
      }
    }
    this.n += 3 * (n - 2);
  };
  function ring(x, y, z, r, n, turn, tilt) {
    var out = [];
    for (var i = 0; i < n; i++) { var a = turn + 2 * Math.PI * i / n; out.push([x + r * Math.cos(a), y + (tilt ? tilt[0] * Math.cos(a) + tilt[1] * Math.sin(a) : 0), z + r * Math.sin(a)]); }
    return out;
  }
  Mesh.prototype.column = function (x, z, y0, y1, r, col, o) {
    o = o || {};
    var n = o.n || 6, t = o.turn || 0, a = ring(x, y0, z, o.foot || r, n, t), b = ring(x, y1, z, r, n, t, o.tilt), c = [x, (y0 + y1) / 2, z], lid = o.lid || col;
    for (var i = 0; i < n; i++) { if (o.skip && o.skip[i]) continue; var j = (i + 1) % n; this.face([a[i], a[j], b[j], b[i]], col, { out: c, shade: [o.dark || 0.45, o.dark || 0.45, 0.95, 0.95], glow: o.glow, thin: o.thin }); }
    if (!o.open) this.face(b, lid, { out: c, shade: 1, glow: o.lidGlow || o.glow });
  };

  var RIGS = { rising: "full", steady: "half", falling: "furled" };
  function rigOf(s) { return isNum(s.ratio) && RIGS[s.state] || (s.where === "gone" && s.state !== "unchecked" ? "furled" : "anchor"); }
  var BULK = 1.25;
  var LANE = 0.19, BEACH = 9.6, SIDE = 1.35, BUOYS = [-1.32, -0.68, -0.32, 0.32, 0.68, 1.32];
  function lane(i) { return Math.atan2(LANDS.swans[1], LANDS.swans[0]) + (i - 1) * LANE; }
  function berth(off, i, side) {
    var a = lane(i), r = Math.hypot(LANDS.swans[0], LANDS.swans[1]) + off;
    return { x: r * Math.cos(a) - (side || 0) * Math.sin(a), z: r * Math.sin(a) + (side || 0) * Math.cos(a), turn: a + Math.PI };
  }
  var LINES = [[-6.7, 0.9, -7.4, 1.7, 1.75, -8.1, 5.2, 1.45], [-4.6, 1.75, -4.7, 1.4, 2.3, -4.8, 4.7, 1.8], [-4.6, 1.75, -4.7, 1.4, 2.3, -4.8, 3.7, 1.95], [-1.9, 2.0, -1.9, 1.2, 2.5, -1.9, 3.4, 2.1], [-1.9, 2.0, -1.9, 1.2, 2.5, -1.9, 2.45, 2.3],
    [2.8, 1.85, 2.8, 1.25, 2.4, 2.8, 2.55, 2.2], [2.8, 1.85, 2.8, 1.25, 2.4, 2.8, 3.45, 2.05], [5.3, 1.05, 5.4, 1.55, 1.75, 5.5, 3.7, 1.65], [6.8, 0, 7.3, 2.0, 0, 7.7, 4.2, 0]];
  var MASTS = [[4.4, 3.0, 12.0], [0.2, 2.0, 15.0], [-5.0, 4.2, 10.6]];
  function ship(m, rig) {
    var grey = rig === "anchor", full = rig === "full", some = full || rig === "half", i, k;
    var hull = rgb(grey ? "#8b8f8d" : "#15171a"), wood = rgb(grey ? "#9da19e" : "#24282c"), cloth = rgb(grey ? "#b3b6b3" : "#3a4046"), dim = rgb(grey ? "#a5a9a6" : "#2a2f34"), trim = rgb(grey ? "#c5c8c4" : "#a5946d"), bone = rgb(grey ? "#d5d7d3" : "#f1ead9"), dark = rgb(grey ? "#6d7170" : "#0c0d0f");
    function both(f) { f(1); f(-1); }
    function bar(p, q, r0, r1, col, n, glow) {
      var d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, u = Math.abs(d[1]) > 0.8 * l ? [1, 0, 0] : [0, 1, 0], A = [], B = [], j;
      var a = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], al = Math.hypot(a[0], a[1], a[2]);
      var b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], c = mix(p, q, 0.5);
      for (j = 0; j < n; j++) { var t = 6.28318 * (j + 0.5) / n, e = [0, 1, 2].map(function (k) { return Math.cos(t) * a[k] / al + Math.sin(t) * b[k] / al / l; }); A.push([p[0] + e[0] * r0, p[1] + e[1] * r0, p[2] + e[2] * r0]); B.push([q[0] + e[0] * r1, q[1] + e[1] * r1, q[2] + e[2] * r1]); }
      for (j = 0; j < n; j++) m.face([A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]], col, { out: c, glow: glow });
      if (r1 > 0.09) m.face(B, col, { out: c, glow: glow });
    }
    function edge(L, lv, z) { return lv ? [L[lv * 3 - 1], L[lv * 3], L[lv * 3 + 1] * z] : [L[0], -0.8, L[1] * z]; }
    function side(x, y, z, off) {
      for (var j = 0; j < LINES.length - 1; j++) {
        var P = LINES[j], Q = LINES[j + 1], v = clamp((y - P[3]) / (P[6] - P[3]), 0, 1), xa = P[2] + (P[5] - P[2]) * v, w = clamp((y - Q[3]) / (Q[6] - Q[3]), 0, 1), xb = Q[2] + (Q[5] - Q[2]) * w;
        if (x < xa - 0.01 || x > xb + 0.01 || xb - xa < 0.1) continue;
        var t = (x - xa) / (xb - xa), za = P[4] + (P[7] - P[4]) * v, zb = Q[4] + (Q[7] - Q[4]) * w;
        return [x, y, (za + (zb - za) * t + off) * z];
      }
      return [x, y, 0];
    }
    both(function (z) {
      for (i = 0; i < LINES.length - 1; i++) {
        var P = LINES[i], Q = LINES[i + 1], c = [(P[0] + Q[0]) / 2, 1, 0];
        if (Q[0] - P[0] < 0.1) { m.face([edge(P, 2, z), edge(Q, 2, z), [Q[5], Q[6], 0], [P[5], P[6], 0]], wood, { shade: 0.8 }); continue; }
        m.face([edge(P, 0, z), edge(Q, 0, z), edge(Q, 1, z), edge(P, 1, z)], hull, { out: c, shade: [0.5, 0.5, 0.95, 0.95] });
        m.face([edge(P, 1, z), edge(Q, 1, z), edge(Q, 2, z), edge(P, 2, z)], hull, { out: c });
        [[1, 0.10], [2, 0.09]].forEach(function (q) {
          var a = edge(P, q[0], z), b = edge(Q, q[0], z);
          m.face([[a[0], a[1] - q[1], a[2] + 0.03 * z], [b[0], b[1] - q[1], b[2] + 0.03 * z], [b[0], b[1] + q[1], b[2] + 0.03 * z], [a[0], a[1] + q[1], a[2] + 0.03 * z]], trim, { out: c, glow: 0.06 });
        });
        var fall = 0.55, a = edge(P, 2, z), b = edge(Q, 2, z);
        m.face([[a[0], a[1] - fall, a[2]], [b[0], b[1] - fall, b[2]], [b[0], b[1] - fall, 0], [a[0], a[1] - fall, 0]], wood, { shade: 0.75 });
      }
    });
    var S = LINES[0];
    m.face([edge(S, 0, 1), edge(S, 1, 1), edge(S, 2, 1), edge(S, 2, -1), edge(S, 1, -1), edge(S, 0, -1)], hull, { out: [0, 2, 0] });
    for (i = -1; i <= 1; i++) m.face([[-0.30, 2.7], [0.30, 2.7], [0.30, 3.6], [0, 3.95], [-0.30, 3.6]].map(function (q) { return [-7.4 - (q[1] - 1.7) * 0.2 - 0.04, q[1], i * 0.86 + q[0]]; }), some ? rgb("#ff9a42") : dark, { out: [0, 2, 0], glow: full ? 0.9 : some ? 0.5 : 0 });
    both(function (z) { m.face([[-7.98, 4.45, 1.52 * z], [-7.98, 4.7, 1.5 * z], [-7.98, 4.7, 0], [-7.98, 4.45, 0]], trim, { out: [0, 4, 0] }); });
    bar([-8.0, 5.1, 0], [-8.5, 6.3, 0], 0.07, 0.07, wood, 4);
    bar([-8.5, 6.3, 0], [-8.5, 6.95, 0], 0.2, 0.3, some ? rgb("#ffbf6e") : dim, 5, some ? 0.9 : 0);
    bar([-8.5, 6.95, 0], [-8.5, 7.3, 0], 0.34, 0.03, wood, 5);
    both(function (z) {
      [-6.3, -3.3, -0.9, 0.7, 2.2, 4.2].forEach(function (x, j) {
        var y = [3.0, 2.35, 1.72, 1.72, 1.72, 2.4][j], q = [[-0.3, 0], [0.3, 0], [0.3, 0.55], [-0.3, 0.55]].map(function (v) { return side(x + v[0], y + v[1], z, 0.035); });
        m.face(q, full ? rgb("#ff7420") : dim, { out: [x, y, 0], glow: full ? 0.9 : 0 });
        if (!full) return;
        var lid = side(x, y + 0.55, z, 0);
        m.face([[x - 0.32, lid[1], lid[2]], [x + 0.32, lid[1], lid[2]], [x + 0.32, lid[1] + 0.26, lid[2] + 0.5 * z], [x - 0.32, lid[1] + 0.26, lid[2] + 0.5 * z]], wood);
        var g = side(x, y + 0.24, z, 0);
        bar([x, g[1], g[2] - 0.1 * z], [x + 0.1, g[1] + 0.03, g[2] + 0.75 * z], 0.15, 0.11, dark, 5);
      });
    });
    bar([5.6, 3.6, 0], [12.4, 6.9, 0], 0.2, 0.08, wood, 5);
    both(function (z) {
      var breast = [8.5, 1.8, 0.2 * z], nape = [8.05, 2.75, 0], throat = [8.9, 3.45, 0.16 * z], back = [8.45, 3.6, 0], brow = [9.4, 4.05, 0.15 * z];
      m.face([[7.05, 0.8, 0], breast, nape, [7.4, 2.4, 0]], cloth); m.face([breast, throat, back, nape], dim); m.face([back, throat, brow, [8.6, 4.4, 0]], cloth);
      m.face([[9.32, 4.12, 0.1 * z], [10.0, 3.62, 0], [9.2, 3.76, 0.12 * z]], grey ? bone : rgb("#c8322c"), { glow: grey ? 0 : 0.15 });
    });
    var c = Math.cos(0.2), n = -Math.sin(0.2);
    function on(k, y, along, out) { var q = MASTS[k], t = (y - q[1]) / (q[2] - q[1]); return [q[0] - 0.5 * t - n * along + c * out, y, c * along + n * out]; }
    for (k = 0; k < 3; k++) bar(on(k, MASTS[k][1] - 1.2, 0, 0), on(k, MASTS[k][2], 0, 0), 0.24, 0.10, wood, 5);
    bar(on(1, 11.7, 0, 0), on(1, 12.5, 0, 0), 0.42, 0.72, wood, 6);
    function sail(k, top, wide, foot, low, belly, set) {
      var a = on(k, top, -wide - 0.4, 0.28), b = on(k, top, wide + 0.4, 0.28);
      bar(a, on(k, top, 0, 0.28), 0.07, 0.14, wood, 4); bar(on(k, top, 0, 0.28), b, 0.14, 0.07, wood, 4);
      if (!set) {
        [-1, 1].forEach(function (z) { bar(on(k, top - 0.24, 0, 0.42), on(k, top - 0.16, wide * z, 0.36), 0.36, 0.13, cloth, 5); [0.3, 0.68].forEach(function (t) { bar(on(k, top - 0.62 + 0.3 * t, wide * t * z, 0.40), on(k, top + 0.18, wide * t * z, 0.36), 0.05, 0.05, trim, 3); }); });
        return;
      }
      var TL = on(k, top - 0.05, -wide, 0.3), TR = on(k, top - 0.05, wide, 0.3), C = on(k, foot + (top - foot) * 0.42, 0, 0.3 + belly), BL = on(k, foot, -low, 0.45), BR = on(k, foot, low, 0.45), BM = on(k, foot + 0.45, 0, 0.3 + belly * 0.55), o = { thin: 0.25 };
      m.face([TL, TR, C], cloth, o); m.face([TR, BR, C], dim, o); m.face([BR, BM, C], cloth, o); m.face([BM, BL, C], cloth, o); m.face([BL, TL, C], dim, o);
      [[BL, BM], [BM, BR]].forEach(function (e, w) {
        for (var j = 0; j < 3; j++) { var p = mix(e[0], e[1], j / 3), q = mix(e[0], e[1], (j + 1) / 3), t = mix(p, q, 0.5); t[1] -= 0.6; m.face([p, q, t], (j + w) % 2 ? cloth : dim, o); }
      });
    }
    sail(0, 7.6, 2.7, 4.7, 3.0, 1.3, full); sail(0, 11.1, 1.9, 8.0, 2.6, 1.2, some);
    sail(1, 8.4, 3.2, 4.5, 3.5, 1.5, full); sail(1, 11.6, 2.5, 8.8, 3.1, 1.3, some); sail(1, 14.0, 1.5, 12.0, 2.3, 0.9, full);
    var low = [-1.9, 4.7, 0.25], peak = [-7.3, 11.4, 0.25], clew = [-8.0, 5.9, 0.9];
    bar([-1.6, 4.35, 0.25], peak, 0.10, 0.06, wood, 4);
    if (full) { var mid = [-5.6, 7.2, 1.15]; m.face([low, peak, mid], cloth, { thin: 0.25 }); m.face([peak, clew, mid], dim, { thin: 0.25 }); m.face([clew, low, mid], cloth, { thin: 0.25 }); }
    else bar([-2.2, 4.9, 0.3], [-6.7, 10.5, 0.3], 0.24, 0.10, cloth, 5);
    if (some) { m.face([[12.0, 6.75, 0], on(0, 10.8, 0, 0.3), [6.4, 5.5, -0.9]], dim, { thin: 0.25 }); }
    else bar([12.0, 6.75, 0], on(0, 10.8, 0, 0.1), 0.03, 0.03, wood, 3);
    both(function (z) { [[0, 9.4], [1, 11.2], [2, 8.8]].forEach(function (q) { [-0.9, 0.1].forEach(function (e) { var a = side(MASTS[q[0]][0] + e - 0.4, [3.4, 2.4, 4.6][q[0]], z, 0.05); bar(a, on(q[0], q[1], 0, 0), 0.035, 0.035, wood, 3); }); }); });
    var pole = MASTS[1][2] + 0.1;
    bar(on(1, MASTS[1][2], 0, 0), on(1, pole + 2.4, 0, 0), 0.07, 0.05, wood, 4);
    function fly(u, v, off) {
      var a = -0.75, w = (some ? 0.24 * Math.sin(u * 1.9) * Math.min(1, u) : 0.10 * Math.sin(u * 3)) + (off || 0), l = some ? 0.06 + u : 0.06 + u * 0.16, q = on(1, pole + 0.35 + (some ? v - 0.05 * u * u : v * 1.05 - u * 0.62), 0, 0);
      return [q[0] + Math.cos(a) * l - Math.sin(a) * w, q[1], Math.sin(a) * l + Math.cos(a) * w];
    }
    var ends = some ? [0, 0.85, 1.7, 2.55, 3.4] : [0, 0.7, 1.4], ink = grey ? dim : dark;
    for (i = 0; i < ends.length - 1; i++) {
      if (some && i === 3) { m.face([fly(ends[3], 0), fly(ends[4], 0.15), fly(2.95, 1.0), fly(ends[3], 1.0)], ink); m.face([fly(ends[3], 1.0), fly(2.95, 1.0), fly(ends[4], 1.85), fly(ends[3], 2)], ink); }
      else m.face([fly(ends[i], 0), fly(ends[i + 1], 0), fly(ends[i + 1], 2), fly(ends[i], 2)], ink);
    }
    if (some) [1, -1].forEach(function (z) {
      var L = [[0.22, 1.62], [0.85, 0.98], [1.7, 1.36], [2.55, 0.52]];
      if (z < 0) L = L.map(function (q, j) { return [q[0], L[3 - j][1]]; });
      for (var j = 0; j < 3; j++) { var a = L[j], b = L[j + 1]; m.face([fly(a[0], a[1] - 0.13, 0.03 * z), fly(b[0], b[1] - 0.13, 0.03 * z), fly(b[0], b[1] + 0.13, 0.03 * z), fly(a[0], a[1] + 0.13, 0.03 * z)], bone, { glow: 0.3 }); }
    });
    if (grey) {
      var hole = [6.5, 2.7, 0.8], deep = [12.6, -0.3, 1.6];
      bar(hole, deep, 0.07, 0.07, dark, 4);
      for (i = 0; i < 9; i++) { var l = mix(hole, deep, (i + 0.5) / 9); m.face(i % 2 ? [[l[0] - 0.34, l[1] + 0.17, l[2]], [l[0], l[1], l[2] + 0.2], [l[0] + 0.34, l[1] - 0.17, l[2]], [l[0], l[1], l[2] - 0.2]] : [[l[0] - 0.34, l[1] + 0.17, l[2]], [l[0] + 0.09, l[1] + 0.2, l[2]], [l[0] + 0.34, l[1] - 0.17, l[2]], [l[0] - 0.09, l[1] - 0.2, l[2]]], dark); }
      bar([8.6, 7.4, 0], [8.6, 8.0, 0], 0.05, 0.5, dark, 6); bar([8.6, 8.0, 0], [8.6, 8.6, 0], 0.5, 0.05, dark, 6);
    }
    return pole + 2.4;
  }

  var SHIELD = { wide: 1.10, high: 1.06, past: 8.5, squash: 0.9, mid: 0.47, ring: 0.31, col: [132, 226, 92], strong: { solid: 1, half: 0.6, thin: 0.32, cracked: 0.5, unread: 0.15 }, bow: { rising: 0.24, steady: 0.09 } };
  function archOf(u) { var e = 0.55; u = Math.min(Math.abs(u), 1); return 0.34 + 0.66 * Math.sqrt(((1 + e) * (1 + e) - (u + e) * (u + e)) / ((1 + e) * (1 + e) - e * e)); }
  function shell(s, isle, ship) {
    var R = isle.r + SHIELD.past, to = Math.atan2(ship.z - isle.z, ship.x - isle.x);
    return { x: isle.x, z: isle.z, R: R, to: to, at: function (u, up, breath) {
      var a = u * SHIELD.wide, bow = (SHIELD.bow[s.press] || 0) * (1 + (breath || 0)), q = R * (1 - bow * Math.exp(-a * a / 0.30 - (up - SHIELD.mid) * (up - SHIELD.mid) / 0.16));
      return [isle.x + q * Math.cos(up) * Math.cos(to + a), q * Math.sin(up) * SHIELD.squash, isle.z + q * Math.cos(up) * Math.sin(to + a)];
    } };
  }
  function window_(K, s, tops, t, few) {
    var A = SHIELD.strong[s.look] || 0, thin = s.look === "thin", cracked = s.look === "cracked", m = SHIELD.mid, R = SHIELD.ring, nu = few ? 8 : 14, nv = few ? 3 : 5, breath = s.press === "rising" ? 0.14 * Math.sin(t * 0.9) : 0, veil = [], lines = [], cracks = [], i, j;
    function at(u, v) { return K.at(u, v * SHIELD.high * archOf(u), breath); }
    function spot(x, y) { return K.at(x / Math.cos(m) / SHIELD.wide, m + y, breath); }
    function line(p, q, wide, k, n) { if (!(thin && dice(n || 0, lines.length, 23) < 0.34)) lines.push([p, q, wide, k * A]); }
    function round_(x, y, r, n, wide, k, turn) { for (var i = 0; i < n; i++) { var a = (turn || 0) + i / n * 6.28318, b = (turn || 0) + (i + 1) / n * 6.28318; line(spot(x + r * Math.cos(a), y + r * Math.sin(a)), spot(x + r * Math.cos(b), y + r * Math.sin(b)), wide, k, i); } }
    for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) {
      if ((cracked && dice(i, j, 21) < 0.30) || (thin && dice(i, j, 22) < 0.36)) continue;
      var u0 = 2 * i / nu - 1, u1 = 2 * (i + 1) / nu - 1, v0 = j / nv, v1 = (j + 1) / nv, edge = Math.max(Math.pow(Math.abs(u0 + u1) / 2, 3), Math.pow((v0 + v1) / 2, 3));
      veil.push([[at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], A * (0.11 + 0.24 * edge) * (thin ? 0.45 + 0.55 * Math.sin(t * 0.9 + i * 2.1 + j * 3.7) : 1 + 0.18 * Math.sin(t * 0.8 + i * 0.9 + j * 1.7))]);
    }
    [[1, 2.0, 1], [0.955, 1.0, 0.7]].slice(0, few ? 1 : 2).forEach(function (q) {
      var n = few ? 12 : 22, P = [];
      for (i = 0; i <= 3; i++) P.push(at(-q[0], q[0] * i / 3));
      for (i = 1; i <= n; i++) P.push(at(q[0] * (2 * i / n - 1), q[0]));
      for (i = 2; i >= 0; i--) P.push(at(q[0], q[0] * i / 3));
      for (i = 1; i < P.length; i++) line(P[i - 1], P[i], q[1], q[2], i);
    });
    var turn = t * 0.05, marks = few ? 12 : 30, N = s.panes.length, r = R * 0.64, small = R * Math.min(0.30, 0.56 * Math.sin(Math.PI / Math.max(N, 3)));
    round_(0, 0, R, few ? 18 : 30, 1.6, 0.95); round_(0, 0, R * 1.15, few ? 18 : 30, 1.0, 0.7); round_(0, 0, R * 0.24, few ? 8 : 12, 1.2, 0.8);
    for (i = 0; i < marks; i++) { var w = turn + i / marks * 6.28318, c = Math.cos(w), z = Math.sin(w), long = i % 5 ? 1.10 : 1.24; line(spot(R * 1.01 * c, R * 1.01 * z), spot(R * long * c, R * long * z), i % 5 ? 0.8 : 1.5, 0.8, i); }
    s.panes.forEach(function (q, n) {
      var w = Math.PI / 2 - n / N * 6.28318, x = r * Math.cos(w), y = r * Math.sin(w), on = !!q.works, sides = few ? 8 : 14, mid = spot(x, y), P = [], top = tops[q.t];
      round_(x, y, small, sides, on ? 1.6 : 1.0, on ? 1 : 0.55);
      line(spot(x * 0.375, y * 0.375), spot(x - small * Math.cos(w), y - small * Math.sin(w)), 1.0, 0.7, n);
      if (on && A > 0.2) for (i = 0; i < sides; i++) { var a = i / sides * 6.28318, b = (i + 1) / sides * 6.28318; P.push([mid, spot(x + small * Math.cos(a), y + small * Math.sin(a)), spot(x + small * Math.cos(b), y + small * Math.sin(b))]); }
      if (on && A > 0.2) for (i = 0; i < 4; i++) { var v = w + i * Math.PI / 2 + 0.785; line(spot(x + small * 0.34 * Math.cos(v), y + small * 0.34 * Math.sin(v)), spot(x + small * 0.92 * Math.cos(v), y + small * 0.92 * Math.sin(v)), 0.7, 0.7, i); }
      P.forEach(function (f) { var k = Math.min(1, 0.45 + 0.55 * A) * (thin ? 0.7 + 0.3 * Math.sin(t * 1.1 + n) : 1); veil.push([f, [0.82 * k, 0.24 * k, 0.24 * k]]); });
      if (!top) return;
      var bend = [(top[0] + mid[0]) / 2, Math.max(top[1], mid[1]) + 4, (top[2] + mid[2]) / 2], S = few ? 6 : 10, last = top, bead = (t * 0.16 + n * 0.37) % 1;
      for (i = 1; i <= S; i++) { var k = i / S, h = 1 - k, p = [0, 1, 2].map(function (o) { return top[o] * h * h + 2 * bend[o] * h * k + mid[o] * k * k; }); if (on || i % 2) line(last, p, on ? 1.5 : 0.8, on ? (Math.abs(k - 0.5 / S - bead) < 0.6 / S ? 1 : 0.7) : 0.4, i); last = p; }
    });
    if (s.press === "rising") for (i = 0; i < 2; i++) { var g = (t * 0.22 + i / 2) % 1; round_(0, 0, R * (1.24 + 0.55 * g), few ? 14 : 26, 1.2, 0.8 * Math.sin(Math.PI * g)); }
    if (cracked) for (i = 0; i < 6; i++) {
      var dir = 0.4 + i * 1.05, from = [0, 0], o = spot(0, 0);
      for (j = 1; j < 7; j++) { var l = 0.12 * j, e = dir + (dice(i, j, 24) - 0.5) * 0.9, to_ = [l * Math.cos(e), l * Math.sin(e) * 0.8]; if (m + to_[1] < 0.02 || Math.abs(to_[0]) > SHIELD.wide * 0.62) break; var q_ = spot(to_[0], to_[1]); cracks.push([o, q_, 3.4 - 0.4 * j]); o = q_; from = to_; }
    }
    return { veil: veil, lines: lines, cracks: cracks };
  }

  var REDS = [[0, rgb(PAPER)], [30, rgb("#eadcc8")], [45, rgb("#eebfae")], [55, rgb("#e8776a")], [65, rgb("#c92d33")], [78, rgb("#7a0913")]];
  function shortCol(v) {
    if (!isNum(v)) return rgb(GREY);
    for (var i = 1; i < REDS.length; i++) if (v <= REDS[i][0]) return mix(REDS[i - 1][1], REDS[i][1], clamp((v - REDS[i - 1][0]) / (REDS[i][0] - REDS[i - 1][0]), 0, 1));
    return REDS[REDS.length - 1][1];
  }
  var GOLDS = [null, rgb("#a07e3c"), rgb("#d19a26"), rgb("#ffc42b")];
  function wallCol(n) { var k = (n.rally || {}).shine || 0, c = shortCol(n.short); return !k ? c : k > 0 ? GOLDS[k] : mix(c, GOLDS[-k], 0.5); }

  var BAND = 10 * POINT;
  var FOOT = { fence: [1.9, 1.75], tents: [2.2, 1.95], ruin: [2.1, 2.0], stakes: [1.95, 1.95], stones: [2.5, 2.1], arches: [2.95, 1.35], keep: [2.3, 2.15], wall: [2.75, 2.75], turrets: [3.4, 2.6], fortress: [4.15, 2.8] };
  var LIP = 0.3;
  function heightOf(n) { return isNum(n.long) ? Math.max(0.6, n.long * POINT) : 1.2; }
  function groundOf(n) { return isNum(n.d50) ? clamp(n.d50 * RISE, -MOST, MOST) : 0; }
  function tint(c, k) { return c.map(function (v) { return Math.min(255, v * k); }); }
  function rect(x, z, a, c) { return [[x - a, z + c], [x + a, z + c], [x + a, z - c], [x - a, z - c]]; }
  function round(x, z, r, n, turn) { var out = []; for (var i = 0; i < n; i++) { var a = (turn || 0) + 2 * Math.PI * i / n; out.push([x + r * Math.cos(a), z + r * Math.sin(a)]); } return out; }
  function about(x, z, make) { return function (k) { return make(k).map(function (p) { return [x + p[0], z + p[1]]; }); }; }
  function cut(a, c, k) { return [[-a + k, c], [a - k, c], [a, c - k], [a, -c + k], [a - k, -c], [-a + k, -c], [-a, -c + k], [-a, c - k]]; }

  function raise(m, f, n, look, o) {
    o = o || {};
    var g = o.mid || m, y0 = groundOf(n), H = heightOf(n), col = wallCol(n), dark = tint(col, 0.55), pale = rgb(PAPER), wood = rgb("#6b5138"), held = n.held, glow = (held ? 0.05 : 0) + (o.lit ? 0.1 : 0), N = o.phone ? 6 : 8, rnd = seeded(code(look) + Math.round(H * 40));
    var eye = held ? rgb("#ffd27a") : n.sideboard ? rgb("#1d2226") : null, wet = Math.min(Math.max(0, -y0), H * 0.45), boxes = [], foot = FOOT[look];
    function P(p, y) { return [n.x + p[0], y0 + y, n.z + p[1]]; }
    function mid(A) { var x = 0, z = 0; A.forEach(function (p) { x += p[0] / A.length; z += p[1] / A.length; }); return [x, z]; }
    function part(A, B, k) { return A.map(function (p, i) { return [p[0] + (B[i][0] - p[0]) * k, p[1] + (B[i][1] - p[1]) * k]; }); }
    function body(A, B, ya, yb, q) {
      q = q || {};
      if (yb - ya < 0.02) return;
      var to = q.in || m, c = P(mid(A), (ya + yb) / 2), from = q.from === undefined ? ya : q.from, y = ya, gl = q.glow === undefined ? glow : q.glow;
      function s(v) { return clamp(0.56 + (v - from) * 0.13, 0.56, 1); }
      while (y < yb - 0.001) {
        var k = Math.floor(y / BAND + 0.001), up = q.col ? yb : Math.min(yb, (k + 1) * BAND), a = part(A, B, (y - ya) / (yb - ya)), b = part(A, B, (up - ya) / (yb - ya)), t = q.col || (k % 2 ? col : tint(col, 0.86));
        for (var i = 0; i < A.length; i++) { if (q.skip && q.skip[i]) continue; var j = (i + 1) % A.length; to.face([P(a[i], y), P(a[j], y), P(b[j], up), P(b[i], up)], t, { out: c, shade: [s(y), s(y), s(up), s(up)], thin: q.thin || 0.35, glow: gl }); }
        y = up;
      }
      if (q.lid !== false) to.face(B.map(function (p) { return P(p, yb); }), q.top || q.col || col, { out: c, glow: gl });
    }
    function roof(A, ya, yb, c, at, q) {
      q = q || {};
      if (yb - ya < 0.02) return;
      var tip = P(at || mid(A), yb), out = P(mid(A), ya);
      for (var i = 0; i < A.length; i++) (q.in || m).face([P(A[i], ya), P(A[(i + 1) % A.length], ya), tip], c, { out: out, shade: [0.8, 0.8, 1], thin: 0.4, glow: q.glow === undefined ? glow : q.glow });
    }
    function rod(p, q, r, c, to) {
      var d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, u = Math.abs(d[1]) > 0.9 * l ? [1, 0, 0] : [0, 1, 0];
      var a = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], al = Math.hypot(a[0], a[1], a[2]) || 1;
      a = a.map(function (v) { return v / al; });
      var b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]].map(function (v) { return v / l; }), R = [0, 1, 2].map(function (i) { var t = i * 2.0944; return [0, 1, 2].map(function (k) { return r * (Math.cos(t) * a[k] + Math.sin(t) * b[k]); }); });
      function e(s, w) { return [n.x + s[0] + w[0], y0 + s[1] + w[1], n.z + s[2] + w[2]]; }
      for (var i = 0; i < 3; i++) { var j = (i + 1) % 3; (to || m).face([e(p, R[i]), e(p, R[j]), e(q, R[j]), e(q, R[i])], c, { out: e(p, [0, 0, 0]), glow: glow }); }
    }
    function on(A, B, ya, yb, i, u, y) {
      var a = part(A, B, clamp((y - ya) / (yb - ya), 0, 1)), p = a[i], q = a[(i + 1) % a.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, c = mid(a), nx = dz / l, nz = -dx / l;
      if (nx * (p[0] - c[0]) + nz * (p[1] - c[1]) < 0) { nx = -nx; nz = -nz; }
      return [p[0] + dx * u + nx * 0.04, p[1] + dz * u + nz * 0.04, dx / l, dz / l, l];
    }
    function hole(A, B, ya, yb, i, u, lo, w, tall, c, gl, to, flat) {
      function q(s, y) { var p = on(A, B, ya, yb, i, u, y); return P([p[0] + p[2] * s, p[1] + p[3] * s], y); }
      var out = P(mid(A), lo);
      (to || m).face(flat === "gem" ? [q(0, lo), q(w, lo + tall / 2), q(0, lo + tall), q(-w, lo + tall / 2)] : flat ? [q(-w, lo), q(w, lo), q(w, lo + tall), q(-w, lo + tall)] : [q(-w, lo), q(w, lo), q(w, lo + tall * 0.68), q(0, lo + tall), q(-w, lo + tall * 0.68)], c, { out: out, glow: gl, shade: 0.8 });
    }
    function eyes(A, B, ya, yb, q) {
      q = q || {};
      for (var k = Math.floor(ya / BAND + 0.001); k * BAND < yb; k++) {
        var lo = Math.max(ya, k * BAND), hi = Math.min(yb, (k + 1) * BAND), room = hi - lo, tall = Math.min(1.15, room * 0.5);
        if (room < 0.9) continue;
        for (var i = 0; i < A.length; i++) {
          var l = on(A, B, ya, yb, i, 0.5, lo)[4], w = Math.min(0.27, l * 0.17);
          if (eye && (!q.half || (i + k) % 2 === 0)) (l > 2.6 ? [0.27, 0.73] : [0.5]).forEach(function (u) { hole(A, B, ya, yb, i, u, lo + room * 0.27, w, tall, eye, held ? 1 : 0, m, q.gem ? "gem" : 0); });
          else if (!q.gem && l > 0.4) hole(A, B, ya, yb, i, 0.5, lo + room * 0.3, 0.055, tall * 0.8, dark, 0, f, 1);
        }
      }
    }
    function merlon(p, q, r, s, y, up, to) { body([p, q, r, s], [p, q, r, s], y, y + up, { in: to, from: y - 2, lid: true, col: y / BAND % 2 < 1 ? tint(col, 0.86) : col }); }
    function horns(A, y, up, s, to) {
      var c = mid(A), i, L = A.length;
      function toward(p, q, d) { var l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + (q[0] - p[0]) * Math.min(1, d / l), p[1] + (q[1] - p[1]) * Math.min(1, d / l)]; }
      for (i = 0; i < L; i++) {
        var v = A[i], e = A[(i + 1) % L], w = A[(i + L - 1) % L], l = Math.hypot(e[0] - v[0], e[1] - v[1]);
        if (L < 6 || i % 2 === 0) merlon(v, toward(v, e, s), toward(v, c, s * (L < 6 ? 1.41 : 1)), toward(v, w, s), y, up, to || m);
        var many = Math.floor((l - 2 * s) / (s * 1.9));
        for (var k = 0; k < many; k++) { var d = s + (l - 2 * s) * (k + 1) / (many + 1) - s * 0.45, a = toward(v, e, d), b = toward(v, e, d + s * 0.9); merlon(a, b, toward(b, c, s * 0.5), toward(a, c, s * 0.5), y, up, f); }
      }
    }
    function main(shape, ya, q) {
      q = q || {};
      var h = H - ya, A, B, C, top;
      if (held === "long") {
        top = H - Math.min(2.4, h * 0.34); A = shape(1.05); B = shape(0.62);
        body(A, B, ya, top, { from: q.from, thin: q.thin, lid: false }); eyes(A, B, ya, top, q);
        roof(shape(0.82), top, H, pale, null, { glow: 0.14 });
        m.face(shape(0.82).map(function (p) { return P(p, top); }), tint(pale, 0.7), {});
      } else if (held === "short") {
        top = H - Math.min(0.42, h * 0.14); var neck = ya + (top - ya) * 0.55;
        A = shape(0.72); B = shape(0.76); C = shape(1.16);
        body(A, B, ya, neck, { from: q.from, thin: q.thin, lid: false }); body(B, C, neck, top, { from: q.from === undefined ? ya : q.from, thin: q.thin, lid: false });
        eyes(A, B, ya, neck, q); eyes(B, C, neck, top, q);
        body(shape(1.3), shape(1.3), top, H, { col: pale, glow: 0.18, from: top - 4 });
        m.face(shape(1.3).map(function (p) { return P(p, top); }), tint(pale, 0.7), {});
      } else if (q.point) {
        top = H - Math.min(3.4, h * 0.36); A = shape(1); B = shape(0.94);
        body(A, B, ya, top, { from: q.from, thin: q.thin, lid: false }); eyes(A, B, ya, top, q);
        roof(shape(q.sharp ? 0.94 : 1.22), top, H, dark);
        if (!q.sharp) m.face(shape(1.22).map(function (p) { return P(p, top); }), dark, {});
      } else {
        var t = Math.min(0.6, h * 0.12); top = H - t; A = shape(1); B = shape(0.94); C = shape(1.09);
        body(A, B, ya, top - t * 1.5, { from: q.from, thin: q.thin, lid: false }); eyes(A, B, ya, top - t * 1.5, q);
        body(B, C, top - t * 1.5, top, { from: q.from === undefined ? ya : q.from });
        horns(C, top, t, q.tooth || 0.5);
      }
      var a = 0, c = 0;
      shape(held === "short" ? 1.3 : 1.1).forEach(function (p) { a = Math.max(a, Math.abs(p[0])); c = Math.max(c, Math.abs(p[1])); });
      boxes.push([a, c, ya, H]);
    }
    function curtain(A, thick, w, tooth) {
      var c = mid(A), I = A.map(function (p) { var l = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1; return [p[0] + (c[0] - p[0]) / l * thick * 1.3, p[1] + (c[1] - p[1]) / l * thick * 1.3]; }), foot_ = A.map(function (p) { return [c[0] + (p[0] - c[0]) * 1.03, c[1] + (p[1] - c[1]) * 1.03]; });
      body(foot_, A, 0, w, { lid: false }); body(I, I, 0, w, { lid: false, in: g });
      for (var i = 0; i < A.length; i++) { var j = (i + 1) % A.length; m.face([P(A[i], w), P(A[j], w), P(I[j], w), P(I[i], w)], tint(col, 0.95), { out: P(c, 0), glow: glow }); }
      if (tooth) horns(A, w, tooth, 0.42, g);
      return I;
    }
    function pennant(p, y, up, c) { rod([p[0], y, p[1]], [p[0], y + up, p[1]], 0.035, wood, f); f.face([P(p, y + up), P([p[0] + 0.95, p[1] + 0.12], y + up - 0.24), P(p, y + up - 0.5)], c, { thin: 0.8 }); }
    function gate(z, w, up, to) {
      var A = rect(0, 0, 5, z), k;
      hole(A, A, 0, up + 1, 0, 0.5, 0, w, up, rgb("#1a1714"), 0, m);
      for (k = -1; k <= 1; k++) rod([k * w * 0.5, 0.05, z + 0.07], [k * w * 0.5, up * (k ? 0.74 : 0.9), z + 0.07], 0.03, rgb("#8a8478"), f);
      for (k = 1; k < 4; k++) rod([-w * 0.92, up * 0.18 * k, z + 0.08], [w * 0.92, up * 0.18 * k, z + 0.08], 0.025, rgb("#8a8478"), f);
      if (held) [-1, 1].forEach(function (s) { hole(A, A, 0, up + 1, 0, 0.5 + s * (w + 0.22) / 10, up * 0.55, 0.07, 0.26, rgb("#ffd27a"), 1, f, "gem"); });
      if (to && !n.strikes && !n.walls && y0 > -0.1) {
        var d = -clamp(y0 - 0.5, 0, 1.6);
        f.face([P([-w, z], 0.06), P([w, z], 0.06), P([w, to], d + 0.06), P([-w, to], d + 0.06)], wood, { shade: 0.95 });
        [-w, w].forEach(function (s) { rod([s, up * 0.8, z], [s, d + 0.08, to - 0.2], 0.025, rgb("#4b4740"), f); });
      }
    }
    var BUILT = {
      wall: function () {
        var w = Math.min(H * 0.34, 3.4), t = Math.min(0.5, H * 0.07);
        curtain(round(0, 0, 2.62, 12, 0.26), 0.45, w, t);
        gate(2.62, 0.45, w * 0.7, 4.3);
        main(about(0, 0, function (k) { return round(0, 0, 1.45 * k, N, 0.39); }), 0);
        boxes.push([2.62, 2.62, 0, w]);
      },
      turrets: function () {
        var w = Math.min(H * 0.25, 2.9), t = Math.min(0.42, H * 0.06);
        curtain(rect(0, 0, 2.7, 1.9), 0.3, w, t);
        [[-2.7, 1.9, 0.46, 6.2], [2.7, 1.9, 0.46, 6.2], [2.7, -1.9, 0.62, 8.6], [-2.7, -1.9, 0.56, 7.6]].forEach(function (q) {
          var h = Math.min(H * q[2], q[3]), r = Math.min(2.2, h * 0.36), s = function (k) { return round(q[0], q[1], k, N, 0.39); };
          body(s(0.5), s(0.44), 0, h - r, { lid: false }); eyes(s(0.5), s(0.44), w, h - r, { half: true });
          roof(s(0.66), h - r, h, dark);
          pennant([q[0], q[1]], h - 0.1, Math.min(1.1, H * 0.1), pale);
        });
        var hall = Math.min(H * 0.42, 5.6), ridge = Math.min(H * 0.14, 1.7), a = 1.75, c = 0.95, z = 0.15;
        body(rect(0, z, a, c), rect(0, z, a, c), 0, hall, { lid: false }); eyes(rect(0, z, a, c), rect(0, z, a, c), w, hall, {});
        var R = rect(0, z, a + 0.12, c + 0.15), e = [[-a, z], [a, z]];
        [[0, 1, 1, 0], [2, 3, 0, 1]].forEach(function (q) { m.face([P(R[q[0]], hall), P(R[q[1]], hall), P(e[q[2]], hall + ridge), P(e[q[3]], hall + ridge)], dark, { out: P([0, z], hall), shade: [0.8, 0.8, 1, 1], glow: glow }); });
        [[1, 2, 1], [3, 0, 0]].forEach(function (q) { m.face([P(R[q[0]], hall), P(R[q[1]], hall), P(e[q[2]], hall + ridge)], col, { out: P([0, z], hall), glow: glow }); });
        var s2 = function (k) { return round(-1.25, -0.75, k, N, 0.39); }, h2 = H * 0.8, r2 = Math.min(2.4, H * 0.2);
        body(s2(0.56), s2(0.5), 0, h2 - r2, { lid: false }); eyes(s2(0.56), s2(0.5), hall, h2 - r2, { half: true }); roof(s2(0.72), h2 - r2, h2, dark);
        gate(1.96, 0.42, w * 0.78, 4.2);
        main(about(0.3, -0.45, function (k) { return round(0, 0, 0.98 * k, N, 0.39); }), 0, { point: true, half: true });
        boxes.push([foot[0], foot[1], 0, w], [2.0, 1.4, 0, h2]);
      },
      keep: function () {
        var b = Math.min(H * 0.16, 2.2), t = Math.min(0.5, H * 0.07);
        body(rect(0, 0, 2.1, 1.98), rect(0, 0, 1.78, 1.68), 0, b);
        main(about(0, 0, function (k) { return rect(0, 0, 1.68 * k, 1.58 * k); }), b, { from: -2, tooth: 0.62 });
        if (!held) [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (s) { var A = rect(s[0] * 1.55, s[1] * 1.45, 0.38, 0.38); body(A, A, b, H - t * 3, { from: -2 }); });
        gate(2.0, 0.4, Math.min(1.7, H * 0.2), 4.0);
        boxes.push([2.1, 1.98, 0, b]);
      },
      stakes: function () {
        var i, up = Math.min(2.3, H * 0.34);
        for (i = 0; i < 12; i++) { var a = (i + 0.5) / 12 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), k = up * (0.85 + 0.3 * rnd()), T = round(c * 1.56, s * 1.56, 0.22, 3, a); body(round(c * 1.38, s * 1.38, 0.25, 3, a), T, 0, wet + k * 0.6, { lid: false, col: tint(col, i % 2 ? 0.8 : 0.92) }); roof(T, wet + k * 0.6, wet + k, dark, [c * 1.72, s * 1.72]); }
        [0.9, 0.58, 0.78, 0.46, 0.68, 0.36].forEach(function (k, i) {
          var a = i / 6 * 6.2832 + 0.5, c = Math.cos(a), s = Math.sin(a), h = H * k, tip = Math.min(2.6, h * 0.36), A = round(c * 0.55, s * 0.55, 0.34, 4, a), B = round(c * 1.0, s * 1.0, 0.27, 4, a);
          body(A, B, 0, h - tip, { lid: false }); eyes(A, B, up + wet, h - tip, { half: true, gem: true }); roof(B, h - tip, h, held === "long" ? pale : dark, [c * 1.25, s * 1.25]);
        });
        main(about(0, 0, function (k) { return round(0, 0, 0.5 * k, 5, 0.2); }), 0, { point: true, half: true, gem: true, sharp: true });
        [0.3, 0.55].forEach(function (k) { for (i = 0; i < 5; i++) { var a = round(0, 0, 1.06, 5, 0.5); if (k * H > up) rod([a[i][0], H * k * 0.9, a[i][1]], [a[(i + 1) % 5][0], H * k * 0.9, a[(i + 1) % 5][1]], 0.05, wood, f); } });
        boxes.push([1.85, 1.85, 0, wet + up], [1.05, 1.05, 0, H * 0.7]);
      },
      arches: function () {
        var T = Math.max(1, Math.ceil(H / BAND - 0.001)), low = held === "short" ? 1 : 0;
        for (var k = 0; k < T; k++) {
          var ya = k * BAND, yb = Math.min(H, ya + BAND), at = T < 2 ? 0 : k / (T - 1), top = k === T - 1, bays = low ? (at < 0.5 ? 1 : top || at > 0.75 ? 3 : 2) : at < 0.38 ? 3 : at < 0.78 ? 2 : 1, half = bays * 0.87, d = (low ? 0.75 + 0.3 * at : 1.15 - 0.5 * at), cap = top && held ? Math.min(0.9, (yb - ya) * 0.45) : 0, hi = yb - cap, deck = Math.min(0.62, (hi - ya) * 0.34), t = k % 2 ? col : tint(col, 0.86), i;
          for (i = 0; i <= bays; i++) { var A = rect(-half + i * 1.74, 0, 0.27, d); body(A, A, ya, hi - deck, { col: t, lid: false }); }
          for (i = 0; i < bays; i++) [d - 0.02, -d + 0.02].forEach(function (z) {
            var x = -half + i * 1.74 + 0.27, w = 1.2, y = hi - deck, r = Math.min(0.62, (y - ya) * 0.4);
            m.face([P([x, z], y), P([x + w * 0.42, z], y), P([x, z], y - r)], t, { shade: 0.85, glow: glow }); m.face([P([x + w, z], y), P([x + w * 0.58, z], y), P([x + w, z], y - r)], t, { shade: 0.85, glow: glow });
          });
          var D = rect(0, 0, half + 0.3, d + 0.1);
          body(D, D, hi - deck, hi, { col: t, from: hi - 3 });
          m.face(D.map(function (p) { return P(p, hi - deck); }), dark, { shade: 0.6 });
          if (eye && deck > 0.4) for (i = 0; i < bays; i++) [0, 2].forEach(function (s) { hole(D, D, hi - deck, hi, s, (i + 0.5) / bays, hi - deck + 0.1, 0.2, deck - 0.18, eye, held ? 1 : 0, m, "gem"); });
          if (cap && held === "long") roof(rect(0, 0, half + 0.2, d), hi, H, pale, null, { glow: 0.14 });
          if (cap && held === "short") body(rect(0, 0, 2.95, d + 0.25), rect(0, 0, 2.95, d + 0.25), hi, H, { col: pale, glow: 0.18, from: hi - 4 });
          boxes.push([half + 0.3, d + 0.15, ya, yb]);
        }
      },
      stones: function () {
        var up = Math.min(2.7, H * 0.3), i;
        for (i = 0; i < 8; i++) {
          var a = (i + 0.5) / 8 * 2 * Math.PI, x = Math.cos(a) * 2.1, z = Math.sin(a) * 1.72, h = up * (i % 4 < 2 ? 1 : 0.62 + 0.3 * rnd()), A = rect(x, z, 0.3, 0.24), B = rect(x * 0.99, z * 0.99, 0.23, 0.18);
          body(A, B, 0, wet + h);
          if (i % 4 === 1) { var b = (i - 0.5) / 8 * 2 * Math.PI, x2 = Math.cos(b) * 2.1, z2 = Math.sin(b) * 1.72; body([[x + 0.2, z + 0.2], [x - 0.2, z - 0.2], [x2 - 0.2, z2 - 0.2], [x2 + 0.2, z2 + 0.2]], [[x + 0.2, z + 0.2], [x - 0.2, z - 0.2], [x2 - 0.2, z2 - 0.2], [x2 + 0.2, z2 + 0.2]], wet + h, wet + h + Math.min(0.38, H * 0.05), { col: tint(col, 0.94) }); }
        }
        [[-0.98, 0.3, 0.7, 0.56], [0.86, 0.42, 0.52, 0.5]].forEach(function (q) { var A = round(q[0], q[1], q[3], 5, q[0]), B = round(q[0] * 0.8, q[1] * 0.7, q[3] * 0.72, 5, q[0]), h = H * q[2]; body(A, B, 0, h - 0.5 * q[3], { lid: false }); eyes(A, B, up, h - 0.5, { half: true, gem: true }); roof(B, h - 0.5 * q[3], h, col, [B[1][0], B[1][1]]); });
        if (held) main(about(0, -0.25, function (k) { return round(0, 0, 0.86 * k, 5, 0.9); }), 0, { half: true, gem: true });
        else { var A2 = round(0, -0.25, 0.98, 5, 0.9), B2 = round(0.08, -0.2, 0.66, 5, 0.9); body(A2, B2, 0, H - Math.min(0.9, H * 0.1), { lid: false }); eyes(A2, B2, 0, H - Math.min(0.9, H * 0.1), { half: true, gem: true }); roof(B2, H - Math.min(0.9, H * 0.1), H, col, [B2[3][0] * 0.7, B2[3][1] * 0.7]); boxes.push([1.0, 1.2, 0, H]); }
        boxes.push([2.4, 2.0, 0, wet + up], [1.5, 1.0, 0, H * 0.6]);
      },
      ruin: function () {
        var k = [0.88, 0.7, 0.5, 0.36, 0.22, 0.12, 0, 0.1, 0.3, 0.44, 0.66, 0.84], s = 1.55, i;
        for (i = 0; i < 12; i++) {
          if (!k[i]) continue;
          var side = Math.floor(i / 3), u = [-s + (i % 3) * s * 2 / 3, -s + (i % 3 + 1) * s * 2 / 3], q = [[1, 0, 0, -1], [0, 1, 1, 0], [-1, 0, 0, 1], [0, -1, -1, 0]][side], h = H * k[i], h2 = H * (k[i] - 0.06);
          function at(v, off) { return [q[0] * v + q[2] * (s + off), q[1] * v + q[3] * (s + off)]; }
          var W4 = [at(u[0], 0.17), at(u[1], 0.17), at(u[1], -0.17), at(u[0], -0.17)], low = [k[(i + 1) % 12], k[(i + 11) % 12]].map(function (v) { return Math.min(h2, H * Math.max(0, v - 0.06)); });
          body(W4, W4, 0, h2, { lid: false, skip: [0, 1, 0, 1] });
          body(W4, W4, low[0], h2, { lid: false, skip: [1, 0, 1, 1], from: 0 }); body(W4, W4, low[1], h2, { lid: false, skip: [1, 1, 1, 0], from: 0 });
          m.face([P(W4[0], h2), P(W4[1], h2), P(W4[1], h), P(W4[0], h2 + (h - h2) * 0.3)], col, { glow: glow }); m.face([P(W4[3], h2), P(W4[2], h2), P(W4[2], h), P(W4[3], h2 + (h - h2) * 0.3)], col, { glow: glow });
          m.face([P(W4[0], h2 + (h - h2) * 0.3), P(W4[1], h), P(W4[2], h), P(W4[3], h2 + (h - h2) * 0.3)], tint(col, 0.9), { glow: glow });
          if (i % 3 === 1 && h2 > 2.4) eyes(W4, W4, 0, h2, {});
        }
        main(about(-1.42, -1.38, function (k) { return rect(0, 0, 0.46 * k, 0.46 * k); }), 0, { tooth: 0.3 });
        for (i = 0; i < 9; i++) { var a = rnd() * 6.28, r = 0.4 + rnd() * 1.3, b = Math.min(0.12 + rnd() * 0.2, H * 0.1), A = round(Math.cos(a) * r + 0.4, Math.sin(a) * r + 0.4, b, 4, a); body(A, A, wet, wet + b * 1.5, { in: i < 3 ? m : f }); }
        boxes.push([1.75, 1.75, 0, H * 0.34]);
      },
      tents: function () {
        var k = Math.min(1, H / 6), up = wet + 0.05;
        if (wet > 0.05) { var A0 = cut(2.1, 1.85, 0.7); body(A0, A0, wet - 0.12, wet, { col: wood }); [[-1.5, 1.2], [1.5, 1.2], [1.5, -1.2], [-1.5, -1.2]].forEach(function (p) { rod([p[0], 0, p[1]], [p[0], wet, p[1]], 0.1, wood); }); }
        [[-1.12, 0.85, 0.98, 1.75], [1.22, 0.62, 0.9, 1.5], [0.1, -1.0, 0.92, 1.6]].forEach(function (q, i) {
          var r = q[2], A = round(q[0], q[1], r, N, 0.39), B = round(q[0], q[1], r * 0.86, N, 0.39), y = up + 0.5 * k, t = up + q[3] * k;
          body(A, B, up, y, { col: tint(col, 0.86), lid: false });
          for (var j = 0; j < N; j++) m.face([P(B[j], y), P(B[(j + 1) % N], y), P([q[0], q[1]], t)], j % 2 ? pale : col, { out: P([q[0], q[1]], 0), shade: [0.75, 0.75, 1], thin: 0.8, glow: glow });
          var d = i === 2 ? N / 2 + 1 : 1; hole(A, B, up, y, Math.floor(N / 4 + (i === 2 ? N / 2 : 0)) % N, 0.5, up, 0.2 * k, 0.47 * k, held ? rgb("#ffd27a") : rgb("#2a2520"), held ? 1 : 0, m, 1);
          rod([q[0], t - 0.1, q[1]], [q[0], t + 0.35 * k, q[1]], 0.03, wood, f);
          for (j = 0; j < 4; j++) { var a = d + j * 1.57, e = r + 0.28; rod([q[0] + Math.cos(a) * r * 0.86, y, q[1] + Math.sin(a) * r * 0.86], [clamp(q[0] + Math.cos(a) * e, -2.1, 2.1), up, clamp(q[1] + Math.sin(a) * e, -1.85, 1.85)], 0.015, wood, f); }
        });
        var from = Math.min(up + 1.9 * k, H * 0.6), end = H - Math.min(0.9, H * 0.12), my = 0.1;
        body(round(0, my, 0.13, 5), round(0, my, 0.08, 5), 0, H - 0.3 * k, { col: wood });
        for (var b = Math.floor(from / BAND); b * BAND < end; b++) {
          var lo = Math.max(from, b * BAND + 0.12), hi = Math.min(end, (b + 1) * BAND - 0.06), at = (hi + lo) / 2 / H, wide = 1.72 * (held === "long" ? 1.15 - 0.75 * at : held === "short" ? 0.5 + 0.7 * at : 1), t = b % 2 ? col : tint(col, 0.86);
          if (hi - lo < 0.25) continue;
          [0, 2.5].forEach(function (more) {
            var a = 0.35 + b * 0.75 + more, c = Math.cos(a), s = Math.sin(a), drop = (hi - lo) * 0.08, tall = hi - lo;
            function q(d, y) { return P([c * d, my + s * d], y); }
            m.face([q(0.06, hi), q(0.06, lo + drop), q(wide * 0.74, lo + tall * 0.5), q(wide, hi - drop)], t, { thin: 0.45, glow: glow, shade: [0.85, 0.8, 1, 1] });
            m.face([q(0.06, lo + drop), q(wide, lo), q(wide * 0.74, lo + tall * 0.5)], t, { thin: 0.45, glow: glow, shade: [0.8, 0.95, 1] });
            if (eye && tall > 1.2) m.face([q(wide * 0.18, lo + tall * 0.55), q(wide * 0.36, lo + tall * 0.34), q(wide * 0.54, lo + tall * 0.55), q(wide * 0.36, lo + tall * 0.76)].map(function (v) { return [v[0] - s * 0.04, v[1], v[2] + c * 0.04]; }), eye, { glow: held ? 1 : 0 });
            if (eye && tall > 1.2) m.face([q(wide * 0.18, lo + tall * 0.55), q(wide * 0.36, lo + tall * 0.34), q(wide * 0.54, lo + tall * 0.55), q(wide * 0.36, lo + tall * 0.76)].map(function (v) { return [v[0] + s * 0.04, v[1], v[2] - c * 0.04]; }), eye, { glow: held ? 1 : 0 });
          });
        }
        var F = Math.min(0.9, H * 0.12);
        if (held === "short") { body(round(0, my, 0.4, 6), round(0, my, 1.0, 6), H - F, H, { col: pale, glow: 0.18, from: H - 4 }); }
        else { body(round(0, my, 0.1, 5), round(0, my, 0.34, 5), H - F, H - F * 0.6, { col: held ? pale : dark, glow: held ? 0.14 : 0, from: H - 4 }); roof(round(0, my, 0.34, 5), H - F * 0.6, H, held ? pale : dark, null, { glow: held ? 0.14 : 0 }); }
        boxes.push([1.0, 1.0, from, H]);
        boxes.push([2.0, 1.75, 0, up + 1.6 * k]);
      },
      fortress: function () {
        var w = Math.min(H * 0.33, 4.3), tw = Math.min(H * 0.46, 6.1), iw = Math.min(H * 0.6, 8.8), t = Math.min(0.55, H * 0.06), s = Math.min(1, H / 5);
        curtain(rect(0, 0, 3.55, 2.1), 0.42, w, t);
        [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (q) {
          var S = function (k) { return round(q[0] * 3.42, q[1] * 2.0, k, N, 0.39); };
          body(S(0.72), S(0.6), 0, tw - t * 2.2, { lid: false }); body(S(0.6), S(0.73), tw - t * 2.2, tw - t); eyes(S(0.72), S(0.6), 0, tw - t * 2.2, { half: true }); horns(S(0.73), tw - t, t, 0.34, g);
        });
        [-1.85, 1.85].forEach(function (x) { var A = rect(x, -2.1, 0.42, 0.34), h = (w + tw) / 2; body(A, A, 0, h - t); horns(A, h - t, t, 0.3, g); });
        [-0.88, 0.88].forEach(function (x) { var A = rect(x, 2.14, 0.4, 0.5), h = (w + tw) / 2; body(A, A, 0, h - t); eyes(A, A, 0, h - t, {}); horns(A, h - t, t, 0.32, g); });
        var G = rect(0, 2.12, 0.5, 0.36); body(G, G, w * 0.62, w + t); gate(2.5, 0.44, w * 0.66, 4.5);
        var I = rect(0, -0.12, 2.42, 1.28), J = rect(0, -0.12, 2.28, 1.18);
        body(I, J, 0, iw - t, {}); eyes(I, J, w * 0.8, iw - t, {}); horns(J, iw - t, t, 0.5, g);
        main(about(0, -0.12, function (k) { return rect(0, 0, 1.42 * k, 1.0 * k); }), iw - t, { from: iw - 3, tooth: 0.46 });
        if (!held) [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (q) { var S = function (k) { return round(q[0] * 1.42, q[1] * 1.0 - 0.12, k, 6, 0.3); }, lo = Math.max(iw, H - Math.min(3.2, H * 0.24)); body(S(0.16), S(0.38), lo - 0.5 * s, lo, { lid: false, in: g }); body(S(0.38), S(0.36), lo, H - t, { lid: false, in: g }); roof(S(0.44), H - t, H, dark, null, { in: g }); });
        [[-3.42, 2.0], [3.42, 2.0]].forEach(function (p) { pennant(p, tw - t, Math.min(1.5, H * 0.12), pale); });
        boxes.push([foot[0], foot[1], 0, tw], [2.42, 1.42, 0, iw]);
      },
      fence: function () {
        var i, A = cut(1.75, 1.6, 0.01), up = wet + Math.min(0.95, H * 0.3), sq = rect(0, 0, 1.75, 1.6);
        for (i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var p = sq[i], q = sq[(i + 1) % 4], a = [p[0] + (q[0] - p[0]) * j / 4, p[1] + (q[1] - p[1]) * j / 4]; body(round(a[0], a[1], 0.09, 4, 0.78), round(a[0], a[1], 0.07, 4, 0.78), 0, up, { col: wood }); }
        [0.45, 0.85].forEach(function (k) { for (i = 0; i < 4; i++) if (i || k < 0.5) { var p = sq[i], q = sq[(i + 1) % 4]; rod([p[0], wet + (up - wet) * k, p[1]], [q[0], wet + (up - wet) * k, q[1]], 0.05, wood); } });
        var cab = Math.max(H * 0.62, H - 3.2), L = rect(0, 0, 0.95, 0.95), K = rect(0, 0, 0.6, 0.6);
        for (i = 0; i < 4; i++) rod([L[i][0], 0, L[i][1]], [K[i][0], cab, K[i][1]], 0.09, wood);
        for (var b = 0; b * BAND < cab; b++) { var lo = b * BAND + 0.6, hi = Math.min(cab, (b + 1) * BAND); if (hi - lo < 0.3) continue; var C = part(L, K, lo / cab), D = part(L, K, hi / cab); body(C, D, lo, hi, { lid: false, thin: 0.8 }); rod([C[0][0], b * BAND, C[0][1]], [C[1][0], lo, C[1][1]], 0.035, wood, f); rod([C[2][0], b * BAND, C[2][1]], [C[3][0], lo, C[3][1]], 0.035, wood, f); }
        main(about(0, 0, function (k) { return rect(0, 0, 0.88 * k, 0.88 * k); }), cab, { point: true });
        boxes.push([1.8, 1.65, 0, up], [0.95, 0.95, 0, H]);
        A = null;
      }
    };
    BUILT[look]();
    return { t: null, x: n.x, z: n.z, y0: y0, y1: y0 + H, a: foot[0], c: foot[1], look: look, boxes: boxes.map(function (b) { return [n.x - b[0] - 0.1, n.x + b[0] + 0.1, y0 + b[2], y0 + b[3] + 0.1, n.z - b[1] - 0.1, n.z + b[1] + 0.1]; }) };
  }
  var CRAGS = { keep: 1, turrets: 1, fortress: 1, wall: 1, ruin: 1 }, SKIRT = 1.15;
  function pad(m, n, look, few) {
    var y = groundOf(n), a = FOOT[look][0] + LIP, c = FOOT[look][1] + LIP, k = Math.min(a, c) * 0.36, col = isNum(n.d50) ? rgb("#cfc4ac") : rgb("#8f9290"), A, B = cut(a - 0.12, c - 0.12, k), i, j, at = [n.x, y - 1, n.z], crag = CRAGS[look], rock = isNum(n.d50) ? rgb(crag ? "#9a9184" : "#bdb097") : rgb("#85898a");
    function p(q, v) { return [n.x + q[0], v, n.z + q[1]]; }
    function own(i, s) { return dice(Math.round(n.x * 7) + i * 31, Math.round(n.z * 7) - i * 17, s); }
    m.face(B.map(function (q) { return p(q, y); }), col, { out: at });
    var rows = crag ? few ? [[0, -0.12], [0.95, 0.30], [1.75, 0.72], [3.4, SKIRT]] : [[0, -0.12], [0.20, 0.10], [1.05, 0.34], [1.75, 0.72], [3.4, SKIRT]] : few ? [[0, -0.12], [0.55, 0], [0.58, 0.36], [3.0, 0.50]] : [[0, -0.12], [0.55, 0], [0.58, 0.34], [1.15, 0.36], [1.18, 0.70], [3.0, 0.80]], n_ = few ? 8 : crag ? 16 : 8, last = null;
    function edge(t) {
      var q = cut(a, c, k), u = t / n_ * 8, w = Math.floor(u) % 8, f = u - Math.floor(u);
      return [q[w][0] + (q[(w + 1) % 8][0] - q[w][0]) * f, q[w][1] + (q[(w + 1) % 8][1] - q[w][1]) * f];
    }
    rows.forEach(function (r, g) {
      var here = [];
      for (i = 0; i < n_; i++) {
        var e = edge(i), l = Math.hypot(e[0], e[1]) || 1, rough = crag && g > (few ? 0 : 1) ? own(i, 60 + g) - 0.5 : 0, out = r[1] + rough * 0.7, v = y - r[0] - (crag && g > 0 ? rough * 0.8 : 0);
        if (g === rows.length - 1) v = Math.min(v, -2.6);
        here.push(p([e[0] + e[0] / l * out, e[1] + e[1] / l * out], v));
      }
      if (last) for (i = 0; i < n_; i++) {
        j = (i + 1) % n_;
        var flat = !crag && r[0] - rows[g - 1][0] < 0.1, t = flat ? tint(col, 0.94) : tint(rock, crag ? 0.74 + 0.36 * own(i, 70 + g) : 0.96);
        m.face([last[i], last[j], here[j], here[i]], t, { out: at, shade: flat ? 0.96 : [0.94, 0.94, 0.62, 0.62] });
      }
      last = here;
    });
    if (crag) for (i = 0; i < (few ? 2 : 4); i++) {
      var u = own(i, 80), side = Math.floor(u * 2.999), f = (0.8 * own(i, 83) - 0.4) * 2, w = 0.18 + 0.22 * own(i, 82), d = 0.8 + w * 1.4 + 0.1 * own(i, 81);
      m.column(n.x + (side === 1 ? f * a : side ? -a - d : a + d), n.z + (side === 1 ? -c - d : f * c), -1.2, 0.10 + 0.34 * own(i, 85), w, tint(rock, 1.0 + 0.2 * own(i, 84)), { n: 5, turn: u * 6, foot: w * 1.35, tilt: [0.14, -0.1], dark: 0.5 });
    }
    if (y < -0.05) {
      A = cut(a - LIP + 0.06, c - LIP + 0.06, k); B = cut(a + 0.2, c + 0.2, k);
      for (i = 0; i < 8; i++) { j = (i + 1) % 8; if (i !== 4) m.face([p(A[i], 0.05), p(A[j], 0.05), p(B[j], 0.05), p(B[i], 0.05)], rgb("#e9ece6"), { out: [n.x, -1, n.z] }); }
    }
  }

  var LAMP = { x: -2.6, z: 4.2, r: 2.95, deck: 33.2, wide: 3.35, light: 37.6, tip: 58.6, top: 60.7 };
  var GOLD = [[0, rgb("#474a38")], [25, rgb("#6a6440")], [50, rgb("#bd8f2c")], [75, rgb("#eda826")], [100, rgb("#ffbf3c")]];
  function goldOf(k) { k = isNum(k) ? clamp(k, 0, 100) : 50; for (var i = 1; i < GOLD.length; i++) if (k <= GOLD[i][0]) return mix(GOLD[i - 1][1], GOLD[i][1], (k - GOLD[i - 1][0]) / 25); }
  function burn(k) { return isNum(k) ? Math.pow(clamp((k - 40) / 60, 0, 1), 1.2) : 0.1; }
  function spire(m, g, f, k, on, few) {
    var X = LAMP.x, Z = LAMP.z, Q = Math.PI / 4, OCT = 0.586, STONE = rgb("#e6dcc6"), SHADE = rgb("#cec3ab"), DARK = rgb("#74674f"), SLATE = rgb("#6d6a74"), LIT = rgb("#ffe0a0"), gold = goldOf(k), shine = 0.45 * burn(k), rnd = seeded(41), i, j;
    function plan(a, k) { return cut(a, a, a * k); }
    function off(v) { return (rnd() - 0.5) * 2 * v; }
    function walls(M, A, ya, B, yb, col, o) {
      o = o || {};
      var a = (o.at || [])[0] || [0, 0], b = (o.at || [])[1] || [0, 0], d = o.dark || 0.7;
      for (var i = 0; i < 8; i++) { var j = (i + 1) % 8; M.face([[X + A[i][0] + a[0], ya, Z + A[i][1] + a[1]], [X + A[j][0] + a[0], ya, Z + A[j][1] + a[1]], [X + B[j][0] + b[0], yb, Z + B[j][1] + b[1]], [X + B[i][0] + b[0], yb, Z + B[i][1] + b[1]]], i % 2 && o.odd || col, { out: [X, (ya + yb) / 2, Z], shade: [d, d, 1, 1], glow: o.glow }); }
      if (o.lid) M.face(B.map(function (p) { return [X + p[0] + b[0], yb, Z + p[1] + b[1]]; }), o.lid, { out: [X, ya, Z] });
    }
    function slab(M, a, pts, w, col, o) {
      o = o || {};
      var c = Math.cos(a), s = Math.sin(a), P = function (q, e) { return [X + q[0] * c - s * e, q[1], Z + q[0] * s + c * e]; };
      [-w, w].forEach(function (e) { M.face(pts.map(function (q) { return P(q, e); }), col, { shade: 0.9, glow: o.glow }); });
      for (var i = 1; i < pts.length - 1; i++) M.face([P(pts[i], -w), P(pts[i], w), P(pts[i + 1], w), P(pts[i + 1], -w)], o.edge || col, { shade: 1, glow: o.glow });
    }
    function on_(side, r, u, y) { var b = side * Q + 2 * Q, c = Math.cos(b), s = Math.sin(b); return [X + r * c + u * s, y, Z + r * s - u * c]; }
    function point(w, foot, spring, apex, n) {
      var h = apex - spring, c = (h * h - w * w) / (2 * w), R = w + c, end = Math.atan2(h, c), L = [], i;
      for (i = 0; i <= n; i++) { var t = end * i / n; L.push([c - R * Math.cos(t), spring + R * Math.sin(t)]); }
      return { left: L, all: [[-w, foot]].concat(L, L.slice(0, n).reverse().map(function (q) { return [-q[0], q[1]]; }), [[w, foot]]) };
    }
    function pane(M, side, r, w, foot, apex, col, o, u) { M.face(point(w, foot, apex - 2.3 * w, apex, few ? 1 : 2).all.map(function (q) { return on_(side, r(q[1]), q[0] + (u || 0), q[1]); }), col, o); }
    function bars(side, r, w, foot, apex) {
      var y = apex - 2.3 * w, t = 0.13 * w;
      [[[-t, foot], [t, foot], [t, y], [-t, y]], [[-t, y], [t, y], [0.66 * w, y + 1.44 * w], [0.56 * w, y + 1.62 * w]], [[t, y], [-t, y], [-0.66 * w, y + 1.44 * w], [-0.56 * w, y + 1.62 * w]]].forEach(function (q) { g.face(q.map(function (v) { return on_(side, r(v[1]) + 0.04, v[0], v[1]); }), DARK, { shade: 0.7, plain: true }); });
    }
    function gable(M, side, r, w, y0, y1, back, col) {
      var a = on_(side, r, -w, y0), b = on_(side, r, w, y0), t = on_(side, r, off(0.12), y1), e = on_(side, back, 0, y1);
      M.face([a, b, t], col, { shade: [0.8, 0.8, 1] });
      M.face([a, t, e, on_(side, back, -w, y0)], SLATE, { shade: 0.9 }); M.face([b, t, e, on_(side, back, w, y0)], SLATE, { shade: 0.9 });
    }
    function pinnacle(M, a, r, y0, y1, y2, w) {
      var c = X + r * Math.cos(a), d = Z + r * Math.sin(a), lean = [off(0.36), off(0.36)], R = ring(c, y1, d, w * 1.3, 4, a + Q);
      M.column(c, d, y0, y1, w, STONE, { n: 4, turn: a + Q, open: true, dark: 0.75 });
      for (var i = 0; i < 4; i++) M.face([R[i], R[(i + 1) % 4], [c + lean[0], y2, d + lean[1]]], i % 2 ? SLATE : tint(SLATE, 1.12), { out: [c, y0, d], shade: [0.75, 0.75, 1] });
    }
    function in1(y) { return side1(y) + 0.08; }
    function in2(y) { return side2(y) + 0.08; }
    walls(m, plan(2.72, OCT), -3.2, plan(2.72, OCT), 0.45, SHADE, { dark: 0.35, lid: STONE });
    walls(m, plan(2.63, OCT), 0.45, plan(2.63, OCT), 0.95, STONE, { lid: STONE });
    function side1(y) { return 1.62 - 0.12 * (y - 0.95) / 11.65; }
    function side2(y) { return 1.46 - 0.12 * (y - 12.6) / 17.9; }
    m.column(X, Z, 0.95, 12.6, side1(12.6) * Math.SQRT2, STONE, { n: 4, foot: side1(0.95) * Math.SQRT2, dark: 0.75, lid: SHADE });
    for (i = 0; i < 4; i++) {
      var a = i * 2 * Q, y1 = 6.0 + off(0.7), y3 = 13.2 + off(0.5), w0 = off(0.25);
      slab(m, a, [[1.4, 0.95], [2.74, 0.95], [2.74, y1], [2.50, y1 + 0.9], [2.50, y3], [1.3, y3]], 0.38, STONE, { edge: SHADE });
      pinnacle(m, a, 2.15, y3, y3 + 2.3, y3 + 7.4 + off(0.6), 0.50);
      slab(g, a, [[1.3, 17.0], [1.55, 16.6], [1.82, 15.4], [1.82, 16.3], [1.3, 18.4]], 0.14, STONE, { edge: SHADE });
      pane(m, i * 2 + 1, function (y) { return side1(y) + 0.04; }, 0.80, 4.2, 12.0 + w0, DARK, { shade: 0.6 });
      pane(m, i * 2 + 1, in1, 0.56, 4.6, 11.3 + w0, LIT, { glow: 0.9 });
      bars(i * 2 + 1, in1, 0.56, 4.6, 11.3 + w0);
      gable(m, i * 2 + 1, 1.60, 1.22, 12.4, 17.8 + off(0.5), 0.9, STONE);
    }
    walls(m, plan(side2(12.6), OCT), 12.6, plan(side2(30.5), OCT), 30.5, STONE, { dark: 0.8, odd: SHADE });
    [19.5, 24.9].forEach(function (y) { walls(m, plan(side2(y) + 0.16, OCT), y, plan(side2(y) + 0.10, OCT), y + 0.45, STONE, { lid: STONE }); });
    for (i = 0; i < 8; i += 2) for (j = 0; j < 2; j++) {
      var v0 = 20.4 + j * 5.4;
      pane(m, i, function (y) { return side2(y) + 0.04; }, 0.50, v0, v0 + 4.1, DARK, { shade: 0.6 });
      pane(m, i, in2, 0.34, v0 + 0.3, v0 + 3.6, LIT, { glow: 0.9 });
      bars(i, in2, 0.34, v0 + 0.3, v0 + 3.6);
    }
    pane(g, 1, function (y) { return side1(y) + 0.05; }, 0.66, 0.95, 3.85, SHADE, { shade: 0.7 });
    pane(g, 1, function (y) { return side1(y) + 0.09; }, 0.48, 0.95, 3.45, rgb("#4a3b2c"), { shade: 0.8 });
    pane(f, 1, function (y) { return side1(y) + 0.06; }, 0.13, 0.95, 1.42, LIT, { glow: 0.9 }, 0.98);
    [[-0.48, 1.55, 0.12, 0.09], [-0.44, 2.70, 0.08, 0.09], [0.24, 2.0, 0.36, 0.26]].forEach(function (q) { f.face([[q[0], q[1]], [q[2], q[1] + 0.01], [q[2] - 0.03, q[1] + q[3]], [q[0], q[1] + q[3]]].map(function (v) { return on_(1, side1(v[1]) + 0.12, v[0], v[1]); }), rgb("#191614"), {}); });
    for (i = 0; i < 6; i++) { var w1 = 3 * Q - 0.04 + 0.09 * i + off(0.05), r1 = 1.95 + 0.13 * i + off(0.05); f.face(ring(X + r1 * Math.cos(w1), 0.98 + 0.02 * i, Z + r1 * Math.sin(w1), 0.13, 6, i, [off(0.03), off(0.03)]), tint(gold, 1.05), { glow: shine }); }
    walls(m, plan(side2(30.5), OCT), 30.5, plan(2.40, 0.3), 32.7, SHADE, { dark: 0.55 });
    walls(m, plan(2.58, 0.3), 32.7, plan(2.58, 0.3), LAMP.deck, STONE, { lid: DARK });
    for (i = 0; i < 4; i++) slab(g, Q + i * 2 * Q, [[1.7, 30.9], [2.93, 31.6], [2.92, 31.8], [2.7, 31.95], [2.58, 32.25], [2.4, 32.02], [2.0, 31.95]], 0.17, SHADE);
    var W0 = 1.62, IN = 1.86, OUT = 2.22, TOP = 41.4, arch = point(W0, LAMP.deck, 36.4, 41.0, few ? 2 : 3);
    for (i = 0; i < 4; i++) m.column(X + 1.92 * (i % 3 ? -1 : 1), Z + 1.92 * (i < 2 ? 1 : -1), LAMP.deck, TOP, 0.43, tint(gold, 0.95), { n: 4, turn: Q, dark: 0.85, open: true, glow: shine });
    for (i = 0; i < 8; i += 2) {
      [OUT, IN].forEach(function (r, w) { [-1, 1].forEach(function (s) {
        m.face([[-W0, TOP]].concat(arch.left, [[0, TOP]]).map(function (q) { return on_(i, r, q[0] * -s, q[1]); }), tint(gold, w ? 0.7 : 1.08), { glow: w ? shine * 0.5 : shine, shade: w ? 0.8 : 1 });
        if (w) arch.left.slice(1).forEach(function (q, n) { var p = arch.left[n]; m.face([on_(i, IN, p[0] * -s, p[1]), on_(i, OUT, p[0] * -s, p[1]), on_(i, OUT, q[0] * -s, q[1]), on_(i, IN, q[0] * -s, q[1])], tint(gold, 0.8), { glow: shine }); });
      }); });
    }
    m.column(X, Z, LAMP.deck, 34.7, 0.30, tint(gold, 0.75), { n: 6, foot: 0.7, glow: shine, open: true });
    m.column(X, Z, 34.7, 35.0, 0.95, tint(gold, 0.9), { n: 6, foot: 0.5, glow: shine });
    var fire = on ? rgb("#ffe9b8") : tint(gold, 0.35);
    m.column(X, Z, 35.0, 36.6, 1.02, fire, { n: 6, foot: 0.62, glow: on ? 1 : 0, open: true, dark: 0.95 }); m.column(X, Z, 36.6, 40.2, 0.10, fire, { n: 6, foot: 1.02, glow: on ? 1 : 0, open: true, dark: 0.95 });
    walls(m, plan(2.5, 0.3), TOP, plan(2.66, 0.3), 41.9, STONE, { lid: SHADE });
    for (i = 0; i < 4; i++) { pinnacle(m, Q + i * 2 * Q, 2.62, 41.9, 43.6, 48.0 + off(0.6), 0.46); gable(m, i * 2, 2.40, 1.35, 41.9, 46.2 + off(0.4), 1.0, STONE); }
    var N = [[41.9, 1.90, [0, 0]], [44.6, 1.36, [0.12, -0.07]], [50.6, 0.72, [-0.24, 0.15]], [55.9, 0.17, [0, 0]]], thorns = few ? 4 : 6;
    for (i = 0; i < 3; i++) walls(m, plan(N[i][1], OCT), N[i][0], plan(N[i + 1][1], OCT), N[i + 1][0], SLATE, { at: [N[i][2], N[i + 1][2]], odd: tint(SLATE, 0.84), dark: 0.9 });
    function edge(j, y, out) {
      var s = y < N[1][0] ? 0 : y < N[2][0] ? 1 : 2, t = (y - N[s][0]) / (N[s + 1][0] - N[s][0]), p = mix(plan(N[s][1], OCT)[j], plan(N[s + 1][1], OCT)[j], t), c = mix(N[s][2], N[s + 1][2], t), l = Math.hypot(p[0], p[1]);
      return [X + c[0] + p[0] * (1 + out / l), y, Z + c[1] + p[1] * (1 + out / l)];
    }
    for (j = 0; j < 8; j += few ? 2 : 1) {
      for (i = 0; i < 3; i++) m.face([edge(j, N[i][0], 0), edge(j, N[i][0], 0.15), edge(j, N[i + 1][0] - 0.001, 0.12), edge(j, N[i + 1][0] - 0.001, 0)], gold, { glow: shine });
      for (i = 0; i < thorns; i++) { var y = 44.9 + (i + (j % 2) * 0.5) * 10.2 / thorns + off(0.2), s = 1.0 - 0.35 * (y - 44.9) / 10.6; m.face([edge(j, y, 0.05), edge(j, y + 0.10, 0.62 * s), edge(j, y + 0.75 * s, 0.70 * s), edge(j, y + 0.5 * s, 0.05)], tint(gold, 1.1), { glow: shine }); }
    }
    var T = LAMP.tip;
    for (i = 0; i < 4; i++) {
      var b = i * 2 * Q + 0.2, c_ = Math.cos(b), s_ = Math.sin(b), L = [[0.12, T - 3.1, 0], [0.62, T - 2.75, 0.26], [1.02, T - 2.05, 0.10], [0.92, T - 1.80, 0], [0.55, T - 2.35, 0]].map(function (q) { return [[X + q[0] * c_ - q[2] * s_, q[1], Z + q[0] * s_ + q[2] * c_], [X + q[0] * c_ + q[2] * s_, q[1], Z + q[0] * s_ - q[2] * c_]]; });
      [0, 1].forEach(function (z) { m.face([L[0][z], L[1][z], L[2][z], L[3][z], L[4][z]], tint(gold, z ? 0.92 : 1.12), { glow: shine }); });
    }
    m.column(X, Z, T - 3.0, T - 0.6, 0.15, tint(gold, 0.95), { n: 5, foot: 0.22, glow: shine, open: true });
    m.column(X, Z, T - 0.6, T - 0.3, 0.48, gold, { n: 6, foot: 0.17, glow: shine, open: true }); m.column(X, Z, T - 0.3, T, 0.36, tint(gold, 1.08), { n: 6, foot: 0.48, glow: shine });
  }
  function rat(m, few) {
    var FUR = rgb("#6a6159"), PALE = rgb("#a99e8e"), PINK = rgb("#bd8d84"), DARK = rgb("#15120f"), N = few ? 5 : 7, X = [1, 0, 0], Y = [0, 1, 0], i;
    function loft(rings, n, col) {
      var P = rings.map(function (r) { var u = r[3] || X, v = r[4] || Y, out = []; for (var t = 0; t < n; t++) { var a = 6.28318 * (t + 0.5) / n, c = Math.cos(a) * r[1], q = Math.sin(a) * r[2]; out.push([0, 1, 2].map(function (i) { return r[0][i] + u[i] * c + v[i] * q; })); } return out; });
      for (var g = 0; g < P.length - 1; g++) for (var t = 0; t < n; t++) { var w = (t + 1) % n; m.face([P[g][t], P[g][w], P[g + 1][w], P[g + 1][t]], tint(typeof col === "function" ? col(g, 6.28318 * (t + 1) / n) : col, (t + g) % 2 ? 0.94 : 1.04), { out: mix(rings[g][0], rings[g + 1][0], 0.5), thin: 0.15, shade: 0.92 }); }
      m.face(P[0], typeof col === "function" ? col(0, 1) : col, { out: rings[1][0] }); m.face(P[P.length - 1], typeof col === "function" ? col(P.length - 2, 1) : col, { out: rings[rings.length - 2][0] });
    }
    function limb(pts, n, col) {
      loft(pts.map(function (p, i) {
        var a = pts[Math.max(0, i - 1)][0], b = pts[Math.min(pts.length - 1, i + 1)][0], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, w = Math.abs(d[1]) > 0.85 * l ? X : Y;
        var u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]], ul = Math.hypot(u[0], u[1], u[2]); u = u.map(function (q) { return q / ul; });
        return [p[0], p[1], p[1], u, [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l]];
      }), n, col);
    }
    loft([[[0, 0.62, -1.12], 0.26, 0.30], [[0, 0.80, -0.90], 0.60, 0.66], [[0, 1.02, -0.38], 0.80, 0.94], [[0, 1.12, 0.20], 0.68, 0.86], [[0, 1.00, 0.72], 0.50, 0.58], [[0, 0.98, 1.00], 0.36, 0.40]], N, function (g, a) { return Math.sin(a) < -0.5 ? PALE : FUR; });
    loft([[[0, 1.08, 0.86], 0.34, 0.34], [[0, 1.12, 1.16], 0.45, 0.41], [[0, 0.98, 1.50], 0.34, 0.31], [[0, 0.80, 1.84], 0.19, 0.17], [[0, 0.73, 2.03], 0.09, 0.08]], few ? 5 : 6, function (g, a) { return g > 0 && Math.sin(a) < -0.1 ? PALE : FUR; });
    m.column(0, 2.06, 0.66, 0.82, 0.09, PINK, { n: 4 });
    [-1, 1].forEach(function (x) {
      loft([[[x * 0.62, 0.16, -0.42], 0.24, 0.16], [[x * 0.68, 0.62, -0.42], 0.24, 0.62], [[x * 0.60, 0.62, 0.06], 0.18, 0.44]], 5, tint(FUR, 0.9));
      limb([[[x * 0.44, 0.62, 0.62], 0.17], [[x * 0.34, 0.30, 0.54], 0.11], [[x * 0.17, 0.06, 0.27], 0.08]], 4, tint(FUR, 0.9)); limb([[[x * 0.56, 0.16, -0.40], 0.11], [[x * 0.30, 0.08, -0.12], 0.09], [[x * 0.24, 0.04, 0.10], 0.05]], 3, PINK);
      var e = [x * 0.40, 1.66, 0.98], c = Math.cos(0.65), s = Math.sin(0.65) * x;
      [[0.42, 0, FUR], [0.28, 0.05, PINK]].forEach(function (q) { var A = []; for (i = 0; i < 7; i++) { var a = 6.28318 * i / 7; A.push([e[0] + q[0] * Math.cos(a) * c + q[1] * s, e[1] + q[0] * Math.sin(a), e[2] - q[0] * Math.cos(a) * s + q[1] * c]); } m.face(A, q[2], { thin: 0.4 }); });
      m.face([[x * 0.40, 1.24, 1.22], [x * 0.38, 1.32, 1.32], [x * 0.31, 1.13, 1.56], [x * 0.34, 1.08, 1.46]], DARK, {});
      m.face([[x * 0.415, 1.225, 1.31], [x * 0.395, 1.265, 1.36], [x * 0.345, 1.155, 1.50], [x * 0.36, 1.13, 1.45]], rgb("#fff6dc"), { glow: 0.8 });
      for (i = 0; i < 2; i++) m.face([[x * 0.13, 0.76 - i * 0.05, 1.86], [x * 0.13, 0.72 - i * 0.05, 1.86], [x * 0.95, 0.86 - i * 0.30, 1.66]], PALE, { thin: 0.8 });
    });
    limb([[-92, 1.02, 0.56, 0.15], [-80, 1.26, 0.22, 0.15], [-52, 1.24, -0.12, 0.145], [-18, 1.02, -0.42, 0.14], [22, 0.76, -0.68, 0.13], [70, 0.56, -0.90, 0.125], [124, 0.48, -1.08, 0.115], [180, 0.48, -1.26, 0.105], [236, 0.52, -1.44, 0.095], [288, 0.66, -1.62, 0.085], [326, 0.94, -1.72, 0.07], [350, 1.26, -1.58, 0.055], [358, 1.42, -1.28, 0.03]].filter(function (q, i) { return !few || i % 2 === 0; }).map(function (q) { var a = q[0] * Math.PI / 180; return [[q[1] * Math.cos(a), q[2], q[1] * Math.sin(a)], q[3]]; }), few ? 3 : 4, PINK);
  }

  var BAY = 204, SEABED = -2.2, SNOW = 21;
  var RANGE = [[-180, 34], [-162, 44], [-140, 62], [-122, 46], [-110, 9], [-101, 0], [4, 0], [10, 38], [18, 52], [25, 22], [35, 12], [45, 20], [57, 46], [76, 66], [96, 44], [116, 68], [138, 50], [158, 30], [172, 26], [180, 34]];
  var KEEP = { road: 0, swans: 0, balloon: 22, farm: 27, river: 21, desk: 12, views: 20, mine: 37, studio: 19, dam: 26, canary: 7 }, EYES = [[0, 72, 178], [33, 72, 178], [-8, 80, 184]];
  var PAPERS = { sand: "#e6dcc6", low: "#e2dac7", turf: "#ddd5c2", stone: "#d6cfbe", crag: "#cbc4b5", snow: "#f3ede0" };
  function dice(i, j, s) { var n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 974711)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function smooth(x, z, s) { var i = Math.floor(x), j = Math.floor(z), u = ease(x - i), v = ease(z - j); return (dice(i, j, s) * (1 - u) + dice(i + 1, j, s) * u) * (1 - v) + (dice(i, j + 1, s) * (1 - u) + dice(i + 1, j + 1, s) * u) * v; }
  function ridge(x, z, s) { return 1 - Math.abs(2 * smooth(x, z, s) - 1); }
  function underSight(seen, x, z, side) {
    var top = 1e9;
    EYES.forEach(function (e) {
      var dx = x - e[0], dz = z - e[2], d = Math.hypot(dx, dz) || 1;
      for (var k = 0; k < seen.length; k++) {
        var q = seen[k], ox = q[0] - x, oz = q[1] - z, along = (ox * dx + oz * dz) / d, off = Math.abs(ox * dz - oz * dx) / d;
        if (off >= q[2] + side || along + q[2] < 0) continue;
        var more = Math.max(0, along - Math.sqrt(Math.max(0, q[2] * q[2] - off * off)));
        top = Math.min(top, e[1] * more / (d + more));
      }
    });
    return top;
  }
  function relief(o) {
    var isles = o.isles.map(function (q) { return { x: q.x, z: q.z, r: Math.ceil(q.r / 3) * 3 }; }), keep = Object.keys(LANDS).map(function (k) { return [LANDS[k][0], LANDS[k][1], KEEP[k] === undefined ? 20 : KEEP[k]]; }), seen = isles.map(function (q) { return [q.x, q.z, q.r - 0.8]; }), sheets = {}, cells = {}, pines = [], CELL = 9, fine = o.phone ? 7.4 : 5.2, wide = o.phone ? 18 : 13.5;
    keep.forEach(function (q) { if (q[2] && q[1] < 150) seen.push([q[0], q[1], q[2] * 0.8]); });
    for (var k = -8; k < 126; k += 12) seen.push([LANDS.road[0] + 10 + k, LANDS.road[1], 8]);
    [0, 1, 2].forEach(function (i) { [0, 30, 60, 90, 120, 135].forEach(function (off) { var b = berth(off, i); seen.push([b.x, b.z, 9]); }); });
    function lanes(x, z) { var r = Math.hypot(x, z), a = Math.atan2(z, x) - lane(1); return Math.max(155 - r, (Math.abs(a - 6.28318 * Math.round(a / 6.28318)) - 1.6 * LANE) * r); }
    function road(x, z) { return Math.hypot(x - clamp(x, LANDS.road[0] - 2, LANDS.road[0] + 132), z - LANDS.road[1]) - 20; }
    function apart(x, z, pad_) {
      var out = 1;
      isles.forEach(function (q) { out = Math.min(out, (Math.hypot(x - q.x, z - q.z) - q.r - pad_) / 3.5); });
      keep.forEach(function (q) { if (q[2]) out = Math.min(out, (Math.hypot(x - q[0], z - q[1]) - q[2] - pad_) / 9); });
      return ease(Math.min(out, road(x, z) / 14, lanes(x, z) / 6));
    }
    function sight(x, z) { return underSight(seen, x, z, 1.5) - 0.5; }
    function hill(x, z) {
      var y = SEABED, f = smooth(x / 9, z / 9, 12) - 0.5, g = ridge(x / 17, z / 17, 9), r = Math.hypot(x, z);
      o.hills.forEach(function (p) {
        var i = Math.round(p[0] * 10), j = Math.round(p[1] * 10), q = Math.hypot(x - p[0], z - p[1]) / (17 + 7 * dice(i, j, 1));
        if (q < 1) y = Math.max(y, SEABED + (9 + 6 * dice(i, j, 2)) * (1 - q * q) * (0.5 + 0.62 * g) + 1.8 * f);
      });
      y = Math.max(y, (smooth(x / 27, z / 27, 11) - 0.70) * 17 + 1.4 * f);
      isles.forEach(function (q) {
        var dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz) || 1, w = (l - q.r - 9) / 8, north = -dz / l;
        if (north > 0.1 && Math.abs(w) < 1) y = Math.max(y, -1.4 + (4.2 + 3.8 * g + 2 * f) * (1 - w * w) * ease((north - 0.1) / 0.6));
      });
      y -= Math.max(0, r - 184) * 0.7;
      var a = Math.atan2(x, -z), open_ = ease((a + 1.92) / 0.17) * (1 - ease((a - 0.05) / 0.17));
      if (open_ > 0) y = Math.min(y, 1.7 + r * 0.019 + (1 - open_) * 30);
      return Math.max(SEABED, Math.min(SEABED + (y - SEABED) * apart(x, z, fine * 0.6), sight(x, z)));
    }
    function peak(x, z) {
      var r = Math.hypot(x, z), a = Math.atan2(x, -z) * 180 / Math.PI, i = 1;
      if (r < BAY - 20) return SEABED;
      while (i < RANGE.length - 1 && a > RANGE[i][0]) i++;
      var P = RANGE[i - 1], Q = RANGE[i], H = P[1] + (Q[1] - P[1]) * ease((a - P[0]) / (Q[0] - P[0])), n = ridge(x / 60, z / 60, 3), y;
      y = H * ease((r - 230) / 66) * (1 - ease((r - 312) / 66)) * (0.20 + 0.92 * n * n + 0.45 * (smooth(x / 24, z / 24, 5) - 0.5));
      y += (3.2 * ease((r - BAY) / 11) + 1.2 * (smooth(x / 13, z / 13, 6) - 0.5)) * Math.min(1, H / 12) * (1 - ease((r - 345) / 25));
      return SEABED + Math.max(0, y) * apart(x, z, wide * 0.6);
    }
    var C = {}; Object.keys(PAPERS).forEach(function (k) { C[k] = rgb(PAPERS[k]); });
    function add(a, b, c, far) {
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, up = Math.abs(ny) / l;
      var mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3, mz = (a[2] + b[2] + c[2]) / 3, tone = 0.93 + 0.14 * dice(Math.round(mx * 5), Math.round(mz * 5), 40);
      var key = (far ? "f" : "n") + Math.floor((Math.atan2(mx, -mz) + Math.PI) / (Math.PI / (far ? 7 : 4))), S = sheets[key] || (sheets[key] = { far: far, tris: [] });
      function put(p, q, r, col) { S.tris.push([p, q, r, tint(col, tone)]); }
      var bare = my < 1.3 ? C.sand : far ? (up < 0.66 ? C.crag : my < 9 ? C.low : C.stone) : up < 0.70 ? C.stone : my < 3.4 ? C.low : C.turf;
      var P = [a, b, c].map(function (p) { return [p, p[1] - SNOW - 11 * (dice(Math.round(p[0] * 3), Math.round(p[2] * 3), 41) - 0.5)]; }), white = P.filter(function (p) { return p[1] > 0; }).length;
      if (!far || !white) put(a, b, c, bare);
      else if (white === 3) put(a, b, c, C.snow);
      else {
        var one = P.filter(function (p) { return (p[1] > 0) === (white === 1); })[0], i = P.indexOf(one), q = P[(i + 1) % 3], r = P[(i + 2) % 3], e = mix(one[0], q[0], one[1] / (one[1] - q[1])), g = mix(one[0], r[0], one[1] / (one[1] - r[1]));
        put(one[0], e, g, white === 1 ? C.snow : bare); put(e, q[0], r[0], white === 1 ? bare : C.snow); put(e, r[0], g, white === 1 ? bare : C.snow);
      }
      if (Math.abs(ny) > 1e-9) {
        var t = [a[0], a[2], b[0], b[2], c[0], c[2], -nx / ny, -nz / ny, a[1] + (nx * a[0] + nz * a[2]) / ny];
        for (var ci = Math.floor(Math.min(a[0], b[0], c[0]) / CELL); ci <= Math.floor(Math.max(a[0], b[0], c[0]) / CELL); ci++) for (var cj = Math.floor(Math.min(a[2], b[2], c[2]) / CELL); cj <= Math.floor(Math.max(a[2], b[2], c[2]) / CELL); cj++) { var ck = ci * 4096 + cj; (cells[ck] || (cells[ck] = [])).push(t); }
      }
      if (my > 1.4 && my < (far ? 15 : 9) && up > 0.72 && dice(Math.round(mx), Math.round(mz), 50) < (far ? 0.20 : 0.10)) pines.push([mx, my, mz, (far ? 1.5 : 0.8) + 0.7 * dice(Math.round(mx), Math.round(mz), 51)]);
    }
    function sheet(step, reach, height, far) {
      var rows = Math.ceil(reach / (step * 0.866)), cols = Math.ceil(reach / step) + 1, V = {}, i, j;
      function v(i, j) {
        var k = i * 4096 + j, q = V[k];
        if (!q) { var x = (i + (j & 1) / 2 + (dice(i, j, 21) - 0.5) * 0.44) * step, z = (j * 0.866 + (dice(i, j, 22) - 0.5) * 0.38) * step; q = V[k] = [x, height(x, z), z]; }
        return q;
      }
      for (j = -rows; j < rows; j++) for (i = -cols; i < cols; i++) {
        var a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1);
        (j & 1 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]).forEach(function (t) { if (Math.max(t[0][1], t[1][1], t[2][1]) > 0.05) add(t[0], t[1], t[2], far); });
      }
    }
    sheet(fine, 206, hill, false);
    sheet(wide, 384, peak, true);
    var list = Object.keys(sheets).sort().map(function (k) {
      var S = sheets[k], lo = [1e9, 1e9], hi = [-1e9, -1e9];
      S.tris.forEach(function (t) { for (var i = 0; i < 3; i++) { lo[0] = Math.min(lo[0], t[i][0]); lo[1] = Math.min(lo[1], t[i][2]); hi[0] = Math.max(hi[0], t[i][0]); hi[1] = Math.max(hi[1], t[i][2]); } });
      S.x = (lo[0] + hi[0]) / 2; S.z = (lo[1] + hi[1]) / 2; S.r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) / 2;
      return S;
    });
    return { sheets: list, pines: pines.filter(function (p, i) { return !o.phone || i % 2 === 0; }), at: function (x, z) {
      var c = cells[Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)], y = null;
      for (var i = 0; c && i < c.length; i++) {
        var t = c[i], a = (t[2] - t[0]) * (z - t[1]) - (t[3] - t[1]) * (x - t[0]), b = (t[4] - t[2]) * (z - t[3]) - (t[5] - t[3]) * (x - t[2]), d = (t[0] - t[4]) * (z - t[5]) - (t[1] - t[5]) * (x - t[4]);
        if ((a >= -1e-6 && b >= -1e-6 && d >= -1e-6) || (a <= 1e-6 && b <= 1e-6 && d <= 1e-6)) { var h = t[6] * x + t[7] * z + t[8]; if (y === null || h > y) y = h; }
      }
      return y;
    } };
  }
  var TERRACE = 1.7, BLUFF = 6.8, CLIMB = 2.2;
  function rimOf(q, x, z) { return q.r - 1.5 - 2.8 * (0.5 + 0.5 * Math.sin(Math.atan2(z - q.z, x - q.x) * 5 + q.turn)); }
  function landform(o) {
    var step = o.phone ? 3.5 : 2.7, CELL = 5;
    return o.isles.map(function (I) {
      var cells = {}, V = [], tris = [], walls = [], n = Math.ceil((I.r + 2) / step) + 2, rows = Math.ceil((I.r + 2) / (step * 0.866)) + 1, wide = 2 * n + 1, i, j;
      var near_ = o.seen.filter(function (q) { return Math.hypot(q[0] - I.x, q[1] - I.z) < I.r + 170; });
      function sight(x, z) { return underSight(near_, x, z, 0.9) - 0.55; }
      function gap(x, z) {
        var g = 99, back = 0;
        for (var k = 0; k < I.feet.length; k++) {
          var f = I.feet[k], l = Math.hypot(Math.max(0, Math.abs(x - f[0]) - f[2]), Math.max(0, Math.abs(z - f[1]) - f[3]));
          g = Math.min(g, l);
          if (f[4] && z < f[1] && l < 9) back = Math.max(back, (1 - l / 9) * clamp((f[1] - z) / (f[3] + 2), 0, 1));
        }
        return [g, back];
      }
      function high(x, z) {
        var coast = rimOf(I, x, z) - Math.hypot(x - I.x, z - I.z), g = gap(x, z), shore = Math.min(coast * 0.62, (g[0] - 1.7) * 0.95), rock, knoll, bold;
        if (shore < 0.1) return Math.max(-1.3, shore);
        rock = ridge(x / 19, z / 19, 31); knoll = smooth(x / 10, z / 10, 33); bold = clamp((smooth(x / 13, z / 13, 37) - 0.42) * 5, 0, 1);
        return Math.max(Math.min(0.12, shore), Math.min(I.base + BLUFF * Math.min(1, 0.10 + 1.15 * rock * (0.35 + 0.65 * knoll) + 0.6 * g[1]) - I.loose * 1.5 * (1 - knoll) * (0.5 + 0.8 * (1 - clamp(coast / I.r, 0, 1))), 0.1 + coast * (0.62 + 1.9 * bold), 0.1 + (g[0] - 1.7) * (g[1] > 0.1 ? 3 : 0.95 + 1.2 * bold), sight(x, z)));
      }
      function level(p) { var f = p[3] > 0 ? clamp((p[4] - I.base) / TERRACE - p[3], 0, 1) : (p[4] - I.base) / TERRACE; p[1] = p[3] > 0 ? I.base + p[3] * TERRACE + 0.2 * f + p[5] : p[4] < I.base ? p[4] : I.base + 0.3 * clamp(f, 0, 1); }
      for (j = -rows; j <= rows; j++) for (i = -n; i <= n; i++) {
        var x = I.x + (i + (j & 1) / 2 + (dice(i, j, 35 + I.turn) - 0.5) * 0.36) * step, z = I.z + (j * 0.866 + (dice(i, j, 36 + I.turn) - 0.5) * 0.30) * step, h = high(x, z), p = [x, 0, z, Math.max(0, Math.floor((h - I.base) / TERRACE)), h, (dice(i, j, 34) - 0.5) * 0.5 * I.rough, smooth(x / 6, z / 6, 38) > 0.62];
        level(p); V.push(p);
      }
      function v(i, j) { return V[(j + rows) * wide + i + n]; }
      function each(f) { for (j = -rows; j <= rows; j++) for (i = -n; i <= n; i++) [[1, 0], [j & 1, 1], [(j & 1) - 1, 1]].forEach(function (q) { if (Math.abs(i + q[0]) <= n && j + q[1] <= rows) f(v(i, j), v(i + q[0], j + q[1])); }); }
      function pieces(f) {
        for (j = -rows; j < rows; j++) for (i = -n; i < n; i++) {
          var a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1);
          if (j & 1) { f(a, b, d); f(a, d, c); } else { f(a, b, c); f(b, d, c); }
        }
      }
      function clear(P, k) {
        var x = 0, y = 0, z = 0, up = P[0];
        P.forEach(function (p, i) { x += p[0] * k[i]; y += p[1] * k[i]; z += p[2] * k[i]; if (p[1] > up[1]) up = p; });
        if (y > -0.05 && gap(x, z)[0] < 0.95) { up[3] = 0; up[4] = -0.4; level(up); }
      }
      each(function (a, b) { if (Math.max(a[1], b[1]) > 0) [0.2, 0.35, 0.5, 0.65, 0.8].forEach(function (t) { clear([a, b], [1 - t, t]); }); });
      pieces(function (a, b, c) { clear([a, b, c], [0.34, 0.33, 0.33]); });
      for (var again = true, turns = 0; again && turns < 9; turns++) {
        again = false;
        each(function (a, b) {
          var up = a[1] > b[1] ? a : b, lo = up === a ? b : a;
          if (up[3] && up[1] - (lo[1] < 0.05 ? FLOOR : lo[1]) > CLIMB) { up[3]--; level(up); again = true; }
        });
      }
      function breaks(a, b) { return a[3] !== b[3] && !(a[6] && b[6] && Math.min(a[1], b[1]) > 0.2); }
      function cross(a, b) { var up = a[3] > b[3] ? a : b, lo = up === a ? b : a, t = clamp((up[4] - I.base - up[3] * TERRACE) / Math.max(0.01, up[4] - lo[4]), 0.1, 0.9); return [up[0] + (lo[0] - up[0]) * t, 0, up[2] + (lo[2] - up[2]) * t]; }
      function on(m, p) { return [m[0], p[1], m[2]]; }
      function add(a, b, c) {
        if (Math.max(a[1], b[1], c[1]) < 0.04) return;
        var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
        if (Math.abs(ny) < 1e-6) return;
        tris.push([a, b, c, Math.abs(ny) / l, (a[1] + b[1] + c[1]) / 3]);
        var t = [a[0], a[2], b[0], b[2], c[0], c[2], -nx / ny, -nz / ny, a[1] + (nx * a[0] + nz * a[2]) / ny];
        for (var ci = Math.floor(Math.min(a[0], b[0], c[0]) / CELL); ci <= Math.floor(Math.max(a[0], b[0], c[0]) / CELL); ci++) for (var cj = Math.floor(Math.min(a[2], b[2], c[2]) / CELL); cj <= Math.floor(Math.max(a[2], b[2], c[2]) / CELL); cj++) { var ck = ci * 4096 + cj; (cells[ck] || (cells[ck] = [])).push(t); }
      }
      function face(P, back) { var top = Math.max.apply(null, P.map(function (p) { return p[1]; })); if (top > 0.1) walls.push([P, top, back]); }
      function patch(a, b, c) {
        var ab = breaks(a, b), bc = breaks(b, c), ca = breaks(c, a), k = ab + bc + ca, p, q, r, M, N, O;
        if (!k) { if (Math.max(a[1], b[1], c[1]) > 0.22) add(a, b, c); return; }
        if (k === 1) {
          if (ab) { p = a; q = b; r = c; } else if (bc) { p = b; q = c; r = a; } else { p = c; q = a; r = b; }
          M = cross(p, q); add(p, on(M, p), r); add(on(M, q), q, r); return face([on(M, p), on(M, q), r], p[1] > q[1] ? p : q);
        }
        if (k === 2) {
          if (ab && ca) { p = a; q = b; r = c; } else if (ab) { p = b; q = c; r = a; } else { p = c; q = a; r = b; }
          M = cross(p, q); N = cross(p, r);
          add(p, on(M, p), on(N, p)); add(on(M, q), q, r); add(on(M, q), r, on(N, r));
          return face([on(M, p), on(N, p), on(N, r), on(M, q)], p[1] > q[1] ? p : q);
        }
        p = [a, b, c].sort(function (s, t) { return s[3] - t[3]; }); q = p[1]; r = p[2]; p = p[0];
        M = cross(p, q); N = cross(q, r); O = cross(p, r);
        add(r, on(O, r), on(N, r)); add(q, on(M, q), on(N, q)); add(p, on(M, p), on(O, p)); add(on(M, q), on(N, q), on(O, q));
        face([on(O, r), on(N, r), on(N, q), on(O, q)], r); face([on(M, q), on(O, q), on(O, p), on(M, p)], q);
      }
      pieces(patch);
      return { tris: tris, walls: walls, at: function (x, z) { return overCells(cells, CELL, x, z); } };
    });
  }
  function overCells(cells, CELL, x, z) {
    var c = cells[Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)], y = null;
    for (var i = 0; c && i < c.length; i++) {
      var t = c[i], a = (t[2] - t[0]) * (z - t[1]) - (t[3] - t[1]) * (x - t[0]), b = (t[4] - t[2]) * (z - t[3]) - (t[5] - t[3]) * (x - t[2]), d = (t[0] - t[4]) * (z - t[5]) - (t[1] - t[5]) * (x - t[4]);
      if ((a >= -1e-6 && b >= -1e-6 && d >= -1e-6) || (a <= 1e-6 && b <= 1e-6 && d <= 1e-6)) { var h = t[6] * x + t[7] * z + t[8]; if (y === null || h > y) y = h; }
    }
    return y;
  }
  function blade(m, a, b, w0, w1, col, flat) {
    var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, u = Math.abs(d[1]) > 0.85 * l ? [flat || 1, 0, 1 - Math.abs(flat || 1)] : [0, 1, 0], s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], sl = Math.hypot(s[0], s[1], s[2]) || 1;
    s = s.map(function (v) { return v / sl; });
    var o = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(function (v) { return v / l; });
    function at(p, w, k) { var t = k * 2.0944 + 0.5; return [0, 1, 2].map(function (i) { return p[i] + w * (Math.cos(t) * s[i] + Math.sin(t) * o[i]); }); }
    if (flat === undefined) { for (var k = 0; k < 3; k++) m.face([at(a, w0, k), at(a, w0, k + 1), at(b, w1, k + 1), at(b, w1, k)], col, { out: mix(a, b, 0.5), shade: 0.85 }); return; }
    var p = [0, 1, 2].map(function (i) { return a[i] - s[i] * w0; }), q = [0, 1, 2].map(function (i) { return a[i] + s[i] * w0; });
    if (w1 < 0.012) m.face([p, q, b], col, { shade: 0.85 }); else m.face([p, q, [0, 1, 2].map(function (i) { return b[i] + s[i] * w1; }), [0, 1, 2].map(function (i) { return b[i] - s[i] * w1; })], col, { shade: 0.85 });
  }
  function shut(x, z) { var s = LANDS.studio; return Math.abs(x - s[0]) < 17 && z > s[1] && z < s[1] + 70; }
  function snag(m, p, few) {
    var rnd = seeded(Math.round(Math.abs(p[0] * 31 + p[2] * 17)) + 7), col = rgb(INKS.tree), k = p[3], tall = 4.3 * k * (0.75 + 0.35 * rnd()), lean = [(rnd() - 0.35) * 0.5, 0, (rnd() - 0.5) * 0.5];
    function limb(a, d, len, w, deep) {
      var n = deep ? (few ? 2 : 3) : (few ? 3 : 5), at = a, i;
      for (i = 0; i < n; i++) {
        var kink = deep ? 0.85 : 0.55, e = [d[0] + (rnd() - 0.5) * kink * 2, d[1] + (rnd() - (deep ? 0.35 : 0.5)) * kink, d[2] + (rnd() - 0.5) * kink * 2], l = Math.hypot(e[0], e[1], e[2]) || 1, step = len / n * (0.8 + 0.4 * rnd()), to = [at[0] + e[0] / l * step, at[1] + Math.max(e[1] / l, deep ? -0.35 : 0.4) * step, at[2] + e[2] / l * step], w0 = w * (1 - i / n * 0.8), w1 = i === n - 1 ? 0.010 : w * (1 - (i + 1) / n * 0.8);
        blade(m, at, to, w0, w1, col, deep || few ? rnd() * 2 - 1 : undefined);
        if (deep < (few ? 1 : 2) && (i || deep)) for (var j = 0, many = deep ? 1 : few ? 1 : 2; j < many; j++) { var t = rnd() * 6.2832; limb(mix(at, to, 0.5 + 0.5 * rnd()), [Math.cos(t) * 0.9 + lean[0], 0.25 + 0.6 * rnd(), Math.sin(t) * 0.9 + lean[2]], len * (deep ? 0.42 : 0.40) * (0.7 + 0.5 * rnd()), Math.max(w0 * 0.60, 0.030), deep + 1); }
        d = [e[0] / l * 0.6 + lean[0], e[1] / l * 0.5 + (deep ? 0.12 : 0.5), e[2] / l * 0.6 + lean[2]]; at = to;
      }
    }
    limb([p[0], p[1] - 0.3, p[2]], [lean[0], 1, lean[2]], tall, 0.17 * k, 0);
    if (!few) for (var i = 0; i < 3; i++) { var a = i * 2.1 + rnd(), r = 0.75 * k; blade(m, [p[0] + Math.cos(a) * r, p[1] - 0.35, p[2] + Math.sin(a) * r], [p[0], p[1] + 0.55 * k, p[2]], 0.02, 0.13 * k, col, undefined); }
  }
  function bramble(m, x, y, z, few) {
    var rnd = seeded(Math.round(Math.abs(x * 13 + z * 29)) + 3), col = rgb(INKS.tree), n = few ? 3 : 5;
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.2832 + rnd(), far = 1.1 + 1.5 * rnd(), up = 0.8 + 0.9 * rnd(), was = [x, y - 0.15, z], parts = few ? 4 : 6;
      for (var j = 1; j <= parts; j++) {
        var t = j / parts, to = [x + Math.cos(a) * far * t, y - 0.15 + 4 * up * t * (1 - t * 0.88), z + Math.sin(a) * far * t];
        blade(m, was, to, 0.045 * (1.15 - t), j === parts ? 0.010 : 0.045 * (1.15 - t - 1 / parts), col, few ? rnd() * 2 - 1 : undefined);
        [1, -1].forEach(function (s) { var b = mix(was, to, 0.3 + 0.4 * rnd()), k = 0.13 * (1.2 - t), tip = [b[0] - Math.sin(a) * k * s, b[1] + k * 0.7, b[2] + Math.cos(a) * k * s]; m.face([[b[0] - Math.cos(a) * 0.04, b[1] - 0.02, b[2] - Math.sin(a) * 0.04], [b[0] + Math.cos(a) * 0.04, b[1] + 0.02, b[2] + Math.sin(a) * 0.04], tip], col, { shade: 0.85 }); });
        was = to;
      }
    }
  }
  function palings(m, p, land, few) {
    var rnd = seeded(Math.round(Math.abs(p[0] * 7 + p[2] * 37)) + 11), col = rgb(INKS.wood), a = rnd() * 6.2832, x = p[0], z = p[2], was = null, n = few ? 4 : 7;
    for (var i = 0; i < n; i++) {
      var y = land(x, z);
      if (y === null || y < 0.3 || shut(x, z)) break;
      var lean = [(rnd() - 0.5) * 0.62, (rnd() - 0.5) * 0.62], tall = 1.15 + 0.75 * rnd(), top = [x + lean[0] * tall, y + tall, z + lean[1] * tall];
      blade(m, [x, y - 0.3, z], top, 0.085, 0.07, col, undefined);
      blade(m, top, [top[0] + lean[0] * 0.2, top[1] + 0.22, top[2] + lean[1] * 0.2], 0.07, 0.008, col, 0.5);
      if (was) [0.42, 0.78].forEach(function (k) { if (rnd() < 0.82) { var from = mix(was[0], was[1], k), to = rnd() < 0.2 ? [x, y + 0.05, z] : mix([x, y, z], top, k + (rnd() - 0.5) * 0.12); blade(m, from, to, 0.055, 0.045, col, 0.2); } });
      was = [[x, y, z], top];
      a += (rnd() - 0.5) * 0.7; x += Math.cos(a) * 1.75; z += Math.sin(a) * 1.75;
    }
  }
  function wild(m, p, few, land) {
    var c = dice(Math.round(p[0] * 7), Math.round(p[2] * 7), 60);
    if (shut(p[0], p[2])) return;
    snag(m, p, few);
    if (few) return;
    if (c < 0.55) palings(m, [p[0] + 1.6, p[1], p[2] + 1.1], land, few); else { var y = land(p[0] - 1.3, p[2] + 0.9); if (y !== null && y > 0.3) bramble(m, p[0] - 1.3, y, p[2] + 0.9, few); }
  }
  function thorns(m, land, few) {
    land.sheets.forEach(function (S) {
      if (S.far) return;
      S.tris.forEach(function (t) { var x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3, z = (t[0][2] + t[1][2] + t[2][2]) / 3, c = dice(Math.round(x * 3), Math.round(z * 3), 61); if (y > 0.9 && c < (few ? 0.05 : 0.11) && !shut(x, z)) { if (c < 0.022) palings(m, [x, y, z, 1], land.at, few); else bramble(m, x, y, z, few); } });
    });
  }
  function lay(m, S) { S.tris.forEach(function (t) { m.face([t[0], t[1], t[2]], t[3], { out: [t[0][0], -1e4, t[0][2]], shade: 0.94, thin: 0.06 }); }); }

  function sewer(m) {
    var P = {};
    return { parts: P,
      part: function (name, at, draw) { var from = m.n; draw(); P[name] = { first: from, n: m.n - from, at: at }; },
      limb: function (a, b, wa, wb, col, thin) {
        function box(c, w) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { return [c[0] + k[0] * w, c[1], c[2] + k[1] * w]; }); }
        var A = box(a, wa), B = box(b, wb), c = mix(a, b, 0.5), i;
        for (i = 0; i < 4; i++) m.face([A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]], tint(col, i % 2 ? 0.9 : 1), { out: c, thin: thin || 0.3 });
        m.face(A, col, { out: c }); m.face(B, col, { out: c });
      },
      tube: function (rows, col, n, o) {
        o = o || {};
        var R = rows.map(function (q) { var out = []; for (var i = 0; i < n; i++) { var a = (i + 0.5) / n * 6.28318; out.push([q[1] * Math.cos(a), q[0], (q[3] || 0) + q[2] * Math.sin(a)]); } return out; }), i, k;
        for (k = 0; k < R.length - 1; k++) for (i = 0; i < n; i++) m.face([R[k][i], R[k][(i + 1) % n], R[k + 1][(i + 1) % n], R[k + 1][i]], tint(col, i % 2 ? 0.88 : 1.02), { out: [0, (rows[k][0] + rows[k + 1][0]) / 2, rows[k][3] || 0], thin: o.thin || 0.3, glow: o.glow });
        m.face(R[R.length - 1], col, { out: [0, rows[0][0], 0], glow: o.glow }); if (!o.open) m.face(R[0], tint(col, 0.7), { out: [0, rows[rows.length - 1][0], 0] });
      },
      slab: function (x0, x1, y0, y1, z0, z1, col, o) {
        var c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], v = function (i) { return [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; };
        [[0, 1, 3, 2], [4, 5, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5], [2, 3, 7, 6], [0, 1, 5, 4]].forEach(function (f, i) { m.face(f.map(v), tint(col, [0.95, 0.95, 0.88, 0.88, 1.05, 0.7][i]), Object.assign({ out: c, thin: 0.2 }, o)); });
      } };
  }
  var FEET = { walk: 1.4, run: 4.5, gain: 9, lose: 13, step: 0.5, jump: 1.6, pull: 16, hold: 0.25, reach: 0.32 };
  var LEGS = { you: { thigh: 0.39, shin: 0.45, toe: 0.10, heel: 0.06, more: 0.58, run: 1.9 }, him: { thigh: 0.4185, shin: 0.465, toe: 0.14, heel: 0.08, more: 0.52, run: 2.6 } };
  function strideOf(v, L) { return 0.42 + L.more * v; }
  function gait(v, s, L) {
    var k = ease((v - L.run) / 0.9), down = 0.54 - 0.27 * k, far = strideOf(v, L), a = down * far / 2, leg = L.thigh + L.shin, lift = 0.05 + 0.03 * Math.min(v, 2) + 0.17 * k;
    return { hip: Math.min(leg - 0.003, Math.sqrt(leg * leg - a * a) + 0.032 * (1 - k) + (0.018 - 0.063 * k) * Math.cos(4 * Math.PI * (s - down / 2))), run: k,
      feet: [0, 0.5].map(function (off) {
        var p = (s + off) % 1, u = (p - down) / (1 - down), e = -far * (1 - down);
        if (p < down) return { f: a - far * p, y: 0, down: true };
        return { f: a * (4 * u * u * u - 6 * u * u + 1) * -1 + e * (2 * u * u * u - 3 * u * u + u), y: lift * Math.sin(Math.PI * Math.pow(u, 0.8)), down: false };
      }) };
  }
  function leg_(f, h, L) {
    var up = 0, A, b, t, i, D;
    for (i = 0; i < 4; i++) {
      D = clamp(Math.hypot(f, h - up), Math.abs(L.shin - L.thigh) + 0.08, L.thigh + L.shin - 1e-4);
      A = Math.acos(clamp((L.thigh * L.thigh + D * D - L.shin * L.shin) / (2 * L.thigh * D), -1, 1)); b = Math.PI - Math.acos(clamp((L.thigh * L.thigh + L.shin * L.shin - D * D) / (2 * L.thigh * L.shin), -1, 1)); t = Math.atan2(f, h - up) + A;
      up = Math.max(L.heel * Math.sin(t - b), -L.toe * Math.sin(t - b), 0);
    }
    return { hip: t, knee: b, up: up };
  }
  function walker(m) {
    var S = sewer(m), coat = rgb("#3f6f55"), legs = rgb("#cdbf9f"), boot = rgb("#5b4430"), skin = rgb("#efdcc0"), straw = rgb("#dcb866"), band = rgb("#2c4d3d"), pack = rgb("#8a6a48"), leaf = [rgb("#7fae54"), rgb("#9cc568")], cream = rgb(PAPER);
    [["R", 1], ["L", -1]].forEach(function (q) {
      var k = q[1];
      S.part("thigh" + q[0], [0.11 * k, 0.84, 0], function () { S.limb([0.11 * k, 0.86, 0], [0.115 * k, 0.45, -0.01], 0.088, 0.070, legs); });
      S.part("shin" + q[0], [0.115 * k, 0.45, -0.01], function () { S.limb([0.115 * k, 0.46, -0.01], [0.115 * k, 0.12, 0], 0.070, 0.058, legs); S.slab(0.115 * k - 0.066, 0.115 * k + 0.066, 0, 0.15, -0.18, 0.08, boot); });
      S.part("arm" + q[0], [0.24 * k, 1.29, 0], function () { S.limb([0.245 * k, 1.32, 0], [0.30 * k, 1.03, 0.01], 0.068, 0.058, coat); });
      S.part("fore" + q[0], [0.30 * k, 1.03, 0.01], function () { S.limb([0.30 * k, 1.05, 0.01], [0.31 * k, 0.80, -0.03], 0.058, 0.048, coat); S.limb([0.31 * k, 0.80, -0.03], [0.31 * k, 0.70, -0.05], 0.040, 0.030, skin); });
    });
    S.part("coat", [0, 0.84, 0], function () { S.tube([[0.60, 0.315, 0.25, 0.01], [0.98, 0.235, 0.185], [1.30, 0.25, 0.165], [1.41, 0.115, 0.10]], coat, 8); S.tube([[1.36, 0.15, 0.135], [1.47, 0.105, 0.10]], straw, 8, { open: true }); });
    S.part("head", [0, 1.44, 0], function () {
      S.tube([[1.42, 0.07, 0.07], [1.48, 0.115, 0.12], [1.62, 0.130, 0.135], [1.72, 0.10, 0.10]], skin, 8);
      [-1, 1].forEach(function (k) { m.face([[0.045 * k - 0.016, 1.575, -0.132], [0.045 * k + 0.016, 1.575, -0.132], [0.045 * k + 0.012, 1.615, -0.134], [0.045 * k - 0.012, 1.615, -0.134]], rgb("#2a2520"), { out: [0, 1.6, 0] }); });
      m.face([[-0.018, 1.54, -0.13], [0.018, 1.54, -0.13], [0, 1.555, -0.17]], tint(skin, 0.9), {}); m.face([[-0.018, 1.54, -0.13], [0, 1.555, -0.17], [0, 1.60, -0.13]], skin, { out: [0.2, 1.5, 0] }); m.face([[0.018, 1.54, -0.13], [0, 1.555, -0.17], [0, 1.60, -0.13]], skin, { out: [-0.2, 1.5, 0] });
      var A = ring(0, 1.655, 0, 0.44, 10, 0.31), B = ring(0, 1.715, 0, 0.185, 10, 0.31);
      for (var i = 0; i < 10; i++) { var j = (i + 1) % 10; m.face([A[i], A[j], B[j], B[i]], tint(straw, i % 2 ? 0.88 : 1.05), { out: [0, 1.4, 0], thin: 0.6 }); }
      S.tube([[1.70, 0.186, 0.186], [1.745, 0.182, 0.182]], band, 10, { open: true }); S.tube([[1.745, 0.178, 0.178], [1.83, 0.15, 0.15], [1.865, 0.08, 0.08]], straw, 10, { open: true, thin: 0.5 });
    });
    S.part("pack", [0, 1.24, 0.15], function () {
      S.slab(-0.175, 0.175, 0.86, 1.25, 0.15, 0.335, pack); S.slab(-0.185, 0.185, 1.18, 1.275, 0.14, 0.35, tint(pack, 1.18));
      S.slab(-0.27, 0.27, 0.74, 0.845, 0.17, 0.285, cream); [-0.13, 0.13].forEach(function (x) { S.slab(x - 0.02, x + 0.02, 0.73, 0.86, 0.16, 0.295, band); });
    });
    S.part("tree", [0.03, 1.27, 0.25], function () {
      S.limb([0.03, 1.27, 0.25], [0.045, 1.68, 0.26], 0.014, 0.008, rgb("#6b5138"));
      [[1.40, 0.4, 0.17], [1.47, 2.6, 0.19], [1.55, 4.5, 0.18], [1.60, 1.5, 0.16], [1.66, 3.5, 0.14]].forEach(function (q, i) {
        var c = Math.cos(q[1]), e = Math.sin(q[1]), l = q[2], b = [0.04, q[0], 0.256], t = [b[0] + c * l, q[0] + 0.09, b[2] + e * l], h = [b[0] + c * l * 0.5, q[0] + 0.09, b[2] + e * l * 0.5];
        [1, -1].forEach(function (k) { m.face([b, [h[0] - e * 0.052 * k, h[1] + 0.02, h[2] + c * 0.052 * k], t], leaf[(i + (k > 0 ? 1 : 0)) % 2], { thin: 0.8, glow: 0.04 }); });
      });
    });
    S.part("ring", [0, 0, 0], function () { for (var i = 0; i < 12; i++) if (i % 4) { var a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832; m.face([[0.40 * Math.cos(a), 0, 0.40 * Math.sin(a)], [0.40 * Math.cos(b), 0, 0.40 * Math.sin(b)], [0.52 * Math.cos(b), 0, 0.52 * Math.sin(b)], [0.52 * Math.cos(a), 0, 0.52 * Math.sin(a)]], rgb("#e9ece6"), { out: [0, -1, 0] }); } });
    return S.parts;
  }
  function songbird(m) {
    var S = sewer(m), Y = rgb("#f0bf27"), PALE = rgb("#ffdc62"), DEEP = rgb("#cf9618"), BEAK = rgb("#dd7430"), LEG = rgb("#a9603a"), INK = rgb("#1f1b18"), CREAM = rgb(PAPER);
    S.part("body", [0, 0.40, 0], function () { S.tube([[0.07, 0.09, 0.11, 0.07], [0.25, 0.225, 0.285, 0.04], [0.50, 0.245, 0.285, -0.02], [0.74, 0.15, 0.17, -0.07]], Y, 8); m.face([[-0.11, 0.20, -0.235], [0.11, 0.20, -0.235], [0.10, 0.60, -0.285], [-0.10, 0.60, -0.285]], PALE, { out: [0, 0.4, 0], thin: 0.5 }); });
    S.part("head", [0, 0.76, -0.06], function () {
      S.tube([[0.70, 0.13, 0.14, -0.08], [0.84, 0.19, 0.20, -0.10], [1.01, 0.15, 0.16, -0.10], [1.10, 0.05, 0.06, -0.07]], PALE, 8);
      m.face([[-0.065, 0.875, -0.28], [0.065, 0.875, -0.28], [0, 0.865, -0.47]], tint(BEAK, 0.8), { out: [0, 1.2, -0.3] }); [-1, 1].forEach(function (k) {
        m.face([[0.065 * k, 0.875, -0.28], [0, 0.945, -0.27], [0, 0.865, -0.47]], BEAK, { out: [-0.3 * k, 0.8, -0.2] });
        m.face([[0.135 * k, 0.90, -0.235], [0.158 * k, 0.935, -0.20], [0.135 * k, 0.975, -0.225], [0.105 * k, 0.94, -0.262]], INK, { out: [0, 0.9, 0] }); });
      m.face([[0, 1.08, -0.12], [0.05, 1.10, 0.02], [0, 1.26, 0.03]], Y, { out: [-0.4, 1.1, 0], thin: 0.5 }); m.face([[0, 1.08, -0.12], [-0.05, 1.10, 0.02], [0, 1.26, 0.03]], DEEP, { out: [0.4, 1.1, 0], thin: 0.5 });
    });
    S.part("jaw", [0, 0.87, -0.26], function () { m.face([[-0.05, 0.868, -0.27], [0.05, 0.868, -0.27], [0, 0.845, -0.42]], BEAK, { out: [0, 1.2, -0.3] }); });
    [["R", 1], ["L", -1]].forEach(function (q) {
      var k = q[1];
      S.part("wing" + q[0], [0.21 * k, 0.66, -0.02], function () { [[Y, 0], [DEEP, 0.07]].forEach(function (c) { m.face([[0.215 * k, 0.68 - c[1], -0.08], [(0.275 + c[1] * 0.3) * k, 0.44 - c[1], 0.10], [0.215 * k, 0.20 - c[1], 0.46], [0.20 * k, 0.56 - c[1], 0.16]], c[0], { out: [0, 0.5, 0], thin: 0.5 }); }); });
      S.part("leg" + q[0], [0.075 * k, 0.12, 0.02], function () { S.limb([0.075 * k, 0.14, 0.02], [0.075 * k, 0.01, 0], 0.022, 0.018, LEG); S.slab(0.075 * k - 0.045, 0.075 * k + 0.045, -0.015, 0.018, -0.09, 0.05, LEG); });
    });
    S.part("tail", [0, 0.22, 0.26], function () { [1, -1].forEach(function (k) { m.face([[0, 0.27, 0.24], [0.11 * k, 0.16, 0.30], [0.085 * k, -0.13, 0.78], [0, -0.08, 0.80]], k > 0 ? Y : DEEP, { out: [0, 0.3, -0.5], thin: 0.6 }); }); });
    S.part("note", [0, 0, 0], function () { m.face([[-0.09, -0.02, 0], [-0.03, -0.07, 0], [0.04, -0.03, 0], [0.04, 0.03, 0], [-0.04, 0.05, 0], [-0.09, 0.03, 0]], INK, {}); m.face([[0.02, 0, 0], [0.045, 0, 0], [0.045, 0.32, 0], [0.02, 0.32, 0]], INK, {}); m.face([[0.045, 0.32, 0], [0.045, 0.24, 0], [0.14, 0.17, 0], [0.13, 0.23, 0]], INK, {}); });
    [["ring", "#ff4a40"], ["amber", "#ffbe3d"]].forEach(function (c) { S.part(c[0], [0, 0, 0], function () { for (var i = 0; i < 20; i++) { var a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832; m.face([[Math.cos(a), 0, Math.sin(a)], [Math.cos(b), 0, Math.sin(b)], [1.16 * Math.cos(b), 0, 1.16 * Math.sin(b)], [1.16 * Math.cos(a), 0, 1.16 * Math.sin(a)]], rgb(c[1]), { out: [0, -5, 0], glow: 0.95 }); } }); });
    void CREAM;
    return S.parts;
  }
  function songPose(k_, P, q) {
    var up = [0, 1, 0], X = [1, 0, 0], O = [0, 0, 1], t = q.t, L = [], M, H, sings = q.state === "clear" && Math.sin(t * 0.6) > -0.2, trill = sings ? Math.abs(Math.sin(t * 9.5)) : 0, hop = t * 0.21 % 1, flat = [0, 0.4, 0];
    function put(name, m) { L.push([P[name], m]); }
    function on(m, ax, a, name) { return k_.mMul(m, k_.mTurn(ax, a, P[name].at)); }
    if (q.state === "out") M = k_.mMul(q.base, k_.mMul(k_.mPut(0, q.floor - 0.09, 0.05, 1), k_.mMul(k_.mTurn(up, -q.turn, [0, 0, 0]), k_.mTurn(X, 1.5, flat))));
    else if (q.state === "warn") M = k_.mMul(q.base, k_.mMul(k_.mPut(0, 0, 0, 1.34 + 0.02 * Math.sin(t * 1.5), 0.94, 1.27 + 0.02 * Math.sin(t * 1.5)), k_.mTurn(up, -q.turn, [0, 0, 0])));
    else M = k_.mMul(q.base, k_.mMul(k_.mPut(0, hop < 0.10 ? 0.20 * Math.sin(hop * 31.4) * (q.state === "clear" ? 1 : 0) : 0, 0, 1), k_.mTurn(up, -q.turn + (q.state === "clear" ? 0.45 * Math.sin(t * 0.33) : 0), [0, 0, 0])));
    H = q.state === "out" ? on(on(M, up, 0.5, "head"), X, -0.35, "head") : q.state === "warn" ? k_.mMul(M, k_.mPut(0, -0.09, 0.03, 0.86, 1, 0.9)) : q.state === "clear" ? on(on(M, up, 0.45 * Math.sin(t * 0.83), "head"), X, sings ? 0.28 : 0.05, "head") : k_.mMul(on(M, up, 2.7, "head"), k_.mPut(0, -0.10, 0, 1));
    put("body", M); put("head", H); put("jaw", on(H, X, -0.55 * trill, "jaw")); put("tail", on(M, X, q.state === "out" ? 1.25 : q.state === "clear" ? 0.10 * trill : q.state === "warn" ? -0.25 : 0, "tail"));
    [["R", 1], ["L", -1]].forEach(function (w) { put("wing" + w[0], q.state === "out" ? on(on(M, O, w[1] * 1.0, "wing" + w[0]), X, 0.82, "wing" + w[0]) : on(M, O, w[1] * (q.state === "warn" ? 0.30 : 0.05 + 0.10 * trill), "wing" + w[0])); put("leg" + w[0], q.state === "out" ? on(M, X, 1.35 + 0.2 * w[1], "leg" + w[0]) : M); });
    if (sings) for (var i = 0; i < 3; i++) { var f = (t * 0.27 + i / 3) % 1; put("note", k_.mMul(q.base, k_.mPut(0.34 * Math.sin(f * 7 + i * 2.4) + 0.2, 1.15 + f * 1.9, -0.25 + 0.2 * Math.cos(i * 3), 1.15 * Math.sin(Math.PI * f)))); }
    return L;
  }
  var CAGE = { r: 1.0, h: 1.62, perch: 0.62 };
  function cage(m, x, y, z, k) {
    var S = sewer(m), G = rgb("#c89b3f"), D = rgb("#94702a"), n = 14, i, j, R = CAGE.r * k, h = CAGE.h * k, w = 0.022 * k, dome = [[1, 0], [0.90, 0.30], [0.62, 0.56], [0.14, 0.72]];
    function P(a, q, up) { return [x + R * q * Math.cos(a), y + up, z + R * q * Math.sin(a)]; }
    m.column(x, z, y - 0.09 * k, y, R * 1.05, G, { n: n, dark: 0.7, lid: rgb("#e4d5ae") });
    S.slab(x - R * 0.96, x + R * 0.96, y + CAGE.perch * k - 0.05 * k, y + CAGE.perch * k, z - 0.03 * k, z + 0.03 * k, rgb("#8a6239"));
    for (i = 0; i < n; i++) {
      var a = i / n * 6.2832, d = 0.030 * k / R;
      m.face([P(a - d, 1, 0), P(a + d, 1, 0), P(a + d, 1, h), P(a - d, 1, h)], i % 2 ? G : tint(G, 0.9), { out: [x, y + h / 2, z], glow: 0.08 });
      for (j = 0; j < 3; j++) m.face([P(a - d, dome[j][0], h + dome[j][1] * k), P(a + d, dome[j][0], h + dome[j][1] * k), P(a + d * 1.5, dome[j + 1][0], h + dome[j + 1][1] * k), P(a - d * 1.5, dome[j + 1][0], h + dome[j + 1][1] * k)], G, { out: [x, y + h * 0.4, z], glow: 0.08 });
      [0.02 * k, h * 0.62, h].forEach(function (up) { var b = (i + 1) / n * 6.2832; m.face([P(a, 1.01, up), P(b, 1.01, up), P(b, 1.01, up + 2.4 * w), P(a, 1.01, up + 2.4 * w)], D, { out: [x, y + up, z] }); });
    }
    m.column(x, z, y + h + 0.70 * k, y + h + 0.80 * k, 0.16 * k, G, { n: 8 }); m.column(x, z, y + h + 0.80 * k, y + h + 0.98 * k, 0.05 * k, D, { n: 6 });
  }
  var WHEEL = { r: 0.58, x: 1.02, z: [-1.22, 1.22] }, DRAFT = -0.52;
  function amphibian(m) {
    var S = sewer(m), hull = rgb(PAPER), low = rgb("#d8ccb2"), stripe = rgb("#2f7a6c"), deck = rgb("#9a7850"), dark = rgb("#33393c"), lit = rgb("#ffd27a");
    var L = [[-2.45, 0, 1.02, 0.03, 1.20, 0.05, 1.50], [-1.65, 0.34, 0.52, 0.62, 0.86, 0.74, 1.26], [-0.4, 0.52, 0.42, 0.84, 0.72, 0.96, 1.12], [1.2, 0.52, 0.42, 0.84, 0.72, 0.95, 1.12], [2.05, 0.40, 0.56, 0.68, 0.84, 0.78, 1.22]];
    S.part("hull", [0, 0, 0], function () {
      var i, c = [0, 0.8, 0];
      for (i = 0; i < L.length - 1; i++) [1, -1].forEach(function (k) {
        var A = L[i], B = L[i + 1], v = function (q, j) { return [q[1 + j * 2] * k, q[2 + j * 2], q[0]]; };
        m.face([v(A, 0), v(B, 0), v(B, 1), v(A, 1)], low, { out: c, thin: 0.3, shade: 0.8 }); m.face([v(A, 1), v(B, 1), v(B, 2), v(A, 2)], hull, { out: c, thin: 0.3 });
        m.face([[0, A[2] - 0.05, A[0]], [0, B[2] - 0.05, B[0]], v(B, 0), v(A, 0)], tint(low, 0.8), { out: c, shade: 0.6 });
        var a = v(A, 2), b = v(B, 2), o = 0.012 * k; m.face([[a[0] + o, a[1] - 0.17, a[2]], [b[0] + o, b[1] - 0.17, b[2]], [b[0] + o, b[1] - 0.03, b[2]], [a[0] + o, a[1] - 0.03, a[2]]], stripe, { out: c });
        m.face([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0] * 0.80, b[1] - 0.03, b[2]], [a[0] * 0.80, a[1] - 0.03, a[2]]], tint(hull, 1.03), { out: [0, 0, 0] });
        m.face([[a[0] * 0.80, a[1] - 0.03, a[2]], [b[0] * 0.80, b[1] - 0.03, b[2]], [b[0] * 0.72, 0.72, b[2]], [a[0] * 0.72, 0.72, a[2]]], tint(hull, 0.8), { shade: 0.8 });
        m.face([[0, 0.72, A[0]], [0, 0.72, B[0]], [b[0] * 0.72, 0.72, b[2]], [a[0] * 0.72, 0.72, a[2]]], deck, { out: [0, 0, 0], shade: 0.75 });
      });
      var T = L[4]; m.face([[-T[1], T[2], T[0]], [T[1], T[2], T[0]], [T[3], T[4], T[0]], [T[5], T[6], T[0]], [-T[5], T[6], T[0]], [-T[3], T[4], T[0]]], hull, { out: c });
      var B = L[1], F = L[0]; [1, -1].forEach(function (k) { m.face([[F[5] * k, F[6], F[0]], [B[5] * k, B[6], B[0]], [0, B[6] + 0.07, B[0] + 0.12], [0, F[6] + 0.01, F[0]]], tint(hull, 0.96), { out: [0, 0, 0] }); });
      m.face([[-0.60, 1.22, -1.42], [0.60, 1.22, -1.42], [0.48, 1.66, -1.16], [-0.48, 1.66, -1.16]], rgb("#cfe0df"), { thin: 0.8, glow: 0.05 });
      S.slab(-0.42, 0.42, 0.72, 0.84, 0.12, 0.62, deck); S.slab(-0.42, 0.42, 0.80, 1.28, 0.60, 0.70, tint(deck, 0.9));
      S.limb([0, 0.74, -0.72], [0, 1.16, -0.50], 0.03, 0.03, dark); var W_ = ring(0, 0, 0, 0.19, 8, 0), w_ = ring(0, 0, 0, 0.14, 8, 0); for (i = 0; i < 8; i++) { var j = (i + 1) % 8; m.face([W_[i], W_[j], w_[j], w_[i]].map(function (q) { return [q[0], 1.18 + q[2] * 0.75, -0.49 - q[2] * 0.62]; }), dark, {}); }
      S.limb([0, 1.48, -2.30], [0, 1.62, -2.30], 0.02, 0.02, dark); S.limb([0, 1.62, -2.30], [0, 1.78, -2.30], 0.075, 0.075, lit); m.face([[-0.1, 1.79, -2.4], [0.1, 1.79, -2.4], [0.1, 1.79, -2.2], [-0.1, 1.79, -2.2]], dark, {});
      WHEEL.z.forEach(function (z) { S.limb([-WHEEL.x, WHEEL.r, z], [-WHEEL.x + 0.001, WHEEL.r + 0.02, z], 0.05, 0.05, dark); S.slab(-WHEEL.x, WHEEL.x, WHEEL.r - 0.035, WHEEL.r + 0.035, z - 0.035, z + 0.035, dark); });
      S.limb([0.55, 1.18, 1.92], [0.55, 2.35, 2.0], 0.022, 0.014, dark);
    });
    S.part("lamp", [0, 1.7, -2.30], function () { S.limb([0, 1.63, -2.30], [0, 1.77, -2.30], 0.079, 0.079, lit); for (var i = P0(S), n = m.n; i < n; i++) m.b[i * 28 + 19] = 255; });
    S.part("flag", [0.55, 2.3, 2.0], function () { m.face([[0.55, 2.33, 2.0], [0.55, 2.02, 1.98], [0.55, 2.17, 2.62]], stripe, { thin: 0.7 }); m.face([[0.556, 2.24, 2.12], [0.556, 2.10, 2.12], [0.556, 2.17, 2.36]], rgb("#9cc568"), { thin: 0.7 }); m.face([[0.544, 2.24, 2.12], [0.544, 2.10, 2.12], [0.544, 2.17, 2.36]], rgb("#9cc568"), { thin: 0.7 }); });
    S.part("wheel", [0, 0, 0], function () {
      var i, R = 0.43, w = 0.13, r = WHEEL.r;
      for (i = 0; i < 8; i++) {
        var a = i / 8 * 6.28318, b = (i + 1) / 8 * 6.28318, c = Math.cos(a), q = Math.sin(a), A = [R * c, R * q], B = [R * Math.cos(b), R * Math.sin(b)];
        m.face([[-w, A[0], A[1]], [w, A[0], A[1]], [w, B[0], B[1]], [-w, B[0], B[1]]], i % 2 ? dark : tint(dark, 1.25), { out: [0, 0, 0] });
        [1, -1].forEach(function (k) { m.face([[w * k, 0, 0], [w * k, A[0], A[1]], [w * k, B[0], B[1]]], i % 2 ? hull : low, { out: [0, 0, 0] }); });
        m.face([[-w * 1.35, R * 0.86 * c, R * 0.86 * q], [w * 1.35, R * 0.86 * c, R * 0.86 * q], [w * 1.35, r * c, r * q], [-w * 1.35, r * c, r * q]], stripe, { thin: 0.2 });
      }
    });
    return S.parts;
  }
  function P0(S) { var k = Object.keys(S.parts), q = S.parts[k[k.length - 1]]; return q ? q.first + q.n : 0; }

  var NAMED = 7, LEFT = 9.5, NEARER = 1.5, STANDS = /^(name|lamp|ship|road|balloon|farm|find|mine|studio|dam|canary|desk|side|point|island)$/;
  function gapTo(t, x, z) {
    if (t.b) return Math.hypot(Math.max(0, Math.abs(x - t.b.x) - t.b.a), Math.max(0, Math.abs(z - t.b.z) - t.b.c));
    if (t.box) return Math.hypot(Math.max(0, t.box[0] - x, x - t.box[1]), Math.max(0, t.box[4] - z, z - t.box[5]));
    return Math.max(0, Math.hypot(x - t.x, z - t.z) - (t.r || 0));
  }
  function stoodBefore(things, x, z, yaw, was) {
    var best = null, low = Infinity;
    things.forEach(function (t) {
      if (!STANDS.test(t.kind)) return;
      var isle = t.kind === "island" || (t.kind === "farm" && !t.d && t.r > 10), gap = gapTo(t, x, z);
      if (gap > (isle ? 0 : t === was ? LEFT : NAMED)) return;
      var dx = t.x - x, dz = t.z - z, l = Math.hypot(dx, dz) || 1, off = Math.acos(clamp((dx * Math.sin(yaw) - dz * Math.cos(yaw)) / l, -1, 1));
      if (!isle && gap > 1.5 && off > (t === was ? 1.75 : 1.0)) return;
      var cost = isle ? 99 : gap * (1 + 0.6 * off) + off - (t === was ? NEARER : 0);
      if (cost < low) { low = cost; best = t; }
    });
    return best;
  }

  var AVI_VS = "attribute vec3 a_pos; attribute vec4 a_nrm, a_col; uniform mat4 u_vp, u_m; varying vec3 v_n, v_w; varying vec4 v_c; varying float v_s; void main() { vec4 w = u_m * vec4(a_pos, 1.0); v_w = w.xyz; v_n = mat3(u_m[0].xyz, u_m[1].xyz, u_m[2].xyz) * a_nrm.xyz; v_c = a_col; v_s = max(a_nrm.w, 0.0); gl_Position = u_vp * w; }";
  var AVI_FS = "precision mediump float; uniform vec3 u_air; uniform float u_dark; varying vec3 v_n, v_w; varying vec4 v_c; varying float v_s; void main() { vec3 n = normalize(v_n); float l = 0.62 + 0.42 * max(dot(n, normalize(vec3(0.45, 0.75, 0.55))), 0.0) + 0.08 * n.y; vec3 c = v_c.rgb * l * mix(0.72, 1.0, v_s) * mix(1.0, 0.62, u_dark); c = mix(c, v_c.rgb * 1.12, v_c.a); float f = smoothstep(12.0, 60.0, length(v_w.xz)); c = mix(c, u_air, f * 0.85); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.045; gl_FragColor = vec4(c, 1.0); }";
  var POLE = 6.0, TOPS = 0.30;
  function aviary(canvas, kit) {
    var gl = canvas.getContext("webgl", { antialias: true, alpha: false, preserveDrawingBuffer: false }), A = { d: null, rows: [], lost: !gl }, prog, u = {}, buf = {}, n = {}, part, vp, bird_ = {};
    if (!gl) return A;
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); A.lost = true; });
    function sh(kind, src) { var q = gl.createShader(kind); gl.shaderSource(q, src); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); return q; }
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, AVI_VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, AVI_FS));
    ["a_pos", "a_nrm", "a_col"].forEach(function (a, i) { gl.bindAttribLocation(prog, i, a); }); gl.linkProgram(prog);
    ["u_vp", "u_m", "u_air", "u_dark"].forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });
    function send(name, m) { if (!buf[name]) buf[name] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.bufferData(gl.ARRAY_BUFFER, m.b.subarray(0, m.n * 28), gl.STATIC_DRAW); n[name] = m.n; }
    function use(name) { gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 28, 12); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 16); }
    var f_ = new Mesh(2048); part = songbird(f_); send("bird", f_);
    function high(gap) { return isNum(gap) ? clamp(gap, -0.02, TOPS) / TOPS * POLE : POLE; }
    A.x = function (i) { return 3.1 + i * 2.15; };
    A.show = function (d, most) {
      var m = new Mesh(1 << 14), i, j, rnd = seeded(5), SEA_ = [rgb("#437780"), rgb("#467b84"), rgb("#40737c")], SKIN = { out: rgb("#e2493f"), warn: rgb("#f2b03a"), clear: rgb("#f3e6c4"), blind: rgb("#9a9a94") };
      A.d = d; A.rows = d.rows.slice(0, most);
      for (i = -9; i < 16; i++) for (j = -12; j < 5; j++) {
        var a = i * 3.4, b = j * 2.8, q = [[a, b], [a + 3.4, b], [a + 3.4, b + 2.8], [a, b + 2.8]].map(function (c) { return [c[0], -0.06 + 0.07 * dice(Math.round(c[0] * 5), Math.round(c[1] * 5), 3), c[1]]; });
        m.face([q[0], q[1], q[2]], tint(SEA_[(i + j + 40) % 3], 0.98 + 0.04 * rnd()), { out: [a, -9, b] }); m.face([q[0], q[2], q[3]], tint(SEA_[(i * 2 + j + 60) % 3], 0.98 + 0.04 * rnd()), { out: [a, -9, b] });
      }
      m.column(0, 0, -1, 0.42, 1.35, rgb("#8f8a7c"), { n: 6, lid: rgb("#c3bba6") }); m.column(0, 0, 0.42, 2.0, 0.09, rgb("#5b4a35"), { n: 6, foot: 0.17 }); cage(m, 0, 2.05, 0, 1.45);
      A.rows.forEach(function (r, k) {
        var x = A.x(k), y = high(r.gap), W_ = r.side === "short", c = SKIN[r.state], g = { out: 0.75, warn: 0.6, clear: 0.42, blind: 0 }[r.state], line = r.lines.filter(function (q) { return !q.hit; })[0] || r.lines[0];
        m.column(x, -0.42, -1, POLE + 1.05, 0.05, rgb("#6b5a42"), { n: 6, foot: 0.075 });
        m.face([[x - 0.03, POLE + 0.98, -0.42], [x + 0.03, POLE + 0.98, -0.42], [x + 0.03, POLE + 0.98, 0.06], [x - 0.03, POLE + 0.98, 0.06]], rgb("#6b5a42"), { out: [x, 0, 0] });
        [0.1, 0.2, 0.3].forEach(function (t) { m.column(x, -0.42, t / TOPS * POLE - 0.03, t / TOPS * POLE + 0.03, 0.11, rgb("#d9ceb4"), { n: 6 }); });
        if (isNum(r.clear_at) && line && r.price) { var up = high(Math.abs(r.clear_at - (r.state === "out" ? (r.lines[0] || line).price : line.price)) / r.price); for (j = 0; j < 10; j++) { var p = j / 10 * 6.2832, e = (j + 1) / 10 * 6.2832; m.face([[x + 0.30 * Math.cos(p), up, -0.42 + 0.30 * Math.sin(p)], [x + 0.30 * Math.cos(e), up, -0.42 + 0.30 * Math.sin(e)], [x + 0.30 * Math.cos(e), up + 0.07, -0.42 + 0.30 * Math.sin(e)], [x + 0.30 * Math.cos(p), up + 0.07, -0.42 + 0.30 * Math.sin(p)]], rgb("#6fd0b4"), { out: [x, up, -0.42], glow: 0.6 }); } }
        m.face([[x - 0.008, y + 0.55, 0], [x + 0.008, y + 0.55, 0], [x + 0.008, POLE + 0.98, 0], [x - 0.008, POLE + 0.98, 0]], rgb("#4b4740"), {});
        m.column(x, 0, y - 0.30, y + 0.42, W_ ? 0.40 : 0.24, c, { n: 6, foot: W_ ? 0.24 : 0.40, glow: g, lidGlow: g * 0.6 });
        m.column(x, 0, y + 0.42, y + 0.55, 0.05, rgb("#4b4740"), { n: 6, foot: 0.14 });
        if (r.state === "out") for (j = 0; j < 14; j++) { var s0 = j / 14 * 6.2832, s1 = (j + 1) / 14 * 6.2832; m.face([[x + 0.62 * Math.cos(s0), 0.10, 0.62 * Math.sin(s0)], [x + 0.62 * Math.cos(s1), 0.10, 0.62 * Math.sin(s1)], [x + 0.78 * Math.cos(s1), 0.10, 0.78 * Math.sin(s1)], [x + 0.78 * Math.cos(s0), 0.10, 0.78 * Math.sin(s0)]], SKIN.out, { out: [x, -4, 0], glow: 0.9 }); }
      });
      send("world", m);
      bird_.turn = d.state === "out" || d.state === "warn" ? 1.35 : 2.7;
    };
    A.draw = function (t) {
      if (A.lost || !A.d) return;
      var W_ = canvas.width, H = canvas.height, ar = W_ / H, half = 0.30, right = A.rows.length ? A.x(A.rows.length - 1) + 1.0 : 2.2, mid = (right - 1.6) / 2, far = Math.max((right + 1.6) / 2 / (half * ar), 15.4) + 0.6, dark = kit.isDark() ? 1 : 0, air = dark ? [0.075, 0.115, 0.125] : [0.80, 0.84, 0.81];
      vp = kit.mMul(kit.mLens(half, ar, 0.5, 120), kit.mLook([mid + Math.sin(t * 0.21) * 0.35, 4.2, far], [mid, 2.45, 0]));
      gl.viewport(0, 0, W_, H); gl.enable(gl.DEPTH_TEST); gl.clearColor(air[0], air[1], air[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog); [0, 1, 2].forEach(function (i) { gl.enableVertexAttribArray(i); });
      gl.uniformMatrix4fv(u.u_vp, false, vp); gl.uniform3f(u.u_air, air[0], air[1], air[2]); gl.uniform1f(u.u_dark, dark);
      use("world"); gl.uniformMatrix4fv(u.u_m, false, kit.mPut(0, 0, 0, 1)); gl.drawArrays(gl.TRIANGLES, 0, n.world);
      use("bird"); songPose(kit, part, { state: A.d.state, t: t, turn: bird_.turn, floor: -CAGE.perch * 1.45 / 1.22, base: kit.mPut(0, 2.05 + CAGE.perch * 1.45, 0, 1.22) }).forEach(function (q) { gl.uniformMatrix4fv(u.u_m, false, q[1]); gl.drawArrays(gl.TRIANGLES, q[0].first, q[0].n); });
    };
    A.at = function (x, y) { var a = function (i) { return vp[i] * x + vp[i + 4] * y + vp[i + 12]; }, w = a(3); return [(a(0) / w + 1) / 2, (1 - a(1) / w) / 2]; };
    A.high = high;
    return A;
  }
  window.SystemViz = function (kit) {
    var h = kit.h, mMul = kit.mMul;
    var W = { el: null, stage: null, canvas: null, gl: null, d: null, failed: "", soft: false, lost: false, gone: 0, blank: true, two: {}, raf: 0, last: 0, t: 0, rise: 0, dirty: true, w: 0, hh: 0, cw: 0, ch: 0, phone: false, prog: {}, tex: {}, buf: {}, n: {},
      flood: 0, went: 0, eye: null, nib: true, pace: 16, cam: { x: 0, y: 60, z: 158, yaw: 0, pitch: -0.27 }, view: { x: 0, y: 60, z: 158, yaw: 0, pitch: -0.27 }, fly: true, eyes: false, go: null, keys: {}, drag: null, hover: null, pick: null, stick: null, night: 0, touched: 0, things: [], towers: [], shape: null, fleet: [], lines: [], labels: [], lens: [1, 1], vp: null, shaded: "" };

    var STAGE = { forming: ["#dccfae", 0.42, 0.22, 0, 0.42], working: ["#b6c39c", 0, 0.16, 0, 0.86], crowded: ["#dcb669", 0, 0.10, 0, 1], breaking: ["#98928d", 0.16, 0.5, 0.16, 0.62], none: ["#dcd0b4", 0.05, 0.22, 0, 0.6] };
    function shapes(d) {
      var isles = d.districts.map(function (x) {
        var st = STAGE[x.stage] || STAGE.none, feet = [];
        Object.keys(d.names).forEach(function (t) {
          var n = d.names[t], look = lookOf(n).look;
          if (n.home !== x.key) return;
          feet.push([n.x, n.z, FOOT[look][0] + LIP, FOOT[look][1] + LIP, CRAGS[look] || 0]);
          if (n.strikes) feet.push([n.x, n.z, 5.3, 4.5, 0]);
        });
        if (x.key === "book") feet.push([LAMP.x, LAMP.z, LAMP.r, LAMP.r, 0]);
        return { x: x.x, z: x.z, r: x.r, turn: code(x.key) % 97, base: Math.round((0.55 + clamp((x.month || 0) * 5, -0.42, 1.1)) * 20) / 20, loose: st[1], rough: st[2] * 0.5, feet: feet };
      }), seen = [];
      Object.keys(d.names).forEach(function (t) { var n = d.names[t], w = FOOT[lookOf(n).look]; seen.push([n.x, n.z, Math.max(w[0], w[1]) + LIP + 0.4]); });
      Object.keys(LANDS).forEach(function (k) { var c = LANDS[k], q = KEEP[k] === undefined ? 20 : KEEP[k]; if (q && c[1] < 150) seen.push([c[0], c[1], q * 0.8]); });
      [0, 1, 2].forEach(function (i) { [0, 60, 120].forEach(function (off) { var b = berth(off, i); seen.push([b.x, b.z, 9]); }); });
      var key = JSON.stringify([isles, W.phone]);
      if (!W.shape || W.shape.key !== key) W.shape = { key: key, isles: isles, at: landform({ isles: isles, seen: seen, phone: W.phone }) };
      return W.shape;
    }
    function isleAt(x, z) {
      var S = W.shape, y = null;
      if (S) for (var i = 0; i < S.isles.length; i++) { var q = S.isles[i]; if ((x - q.x) * (x - q.x) + (z - q.z) * (z - q.z) < (q.r + 3) * (q.r + 3)) { var h = S.at[i].at(x, z); if (h !== null && (y === null || h > y)) y = h; } }
      return y;
    }
    function island(m, dist, k_) {
      var st = STAGE[dist.stage] || STAGE.none, col = rgb(st[0]), I = W.shape.isles[k_], L = W.shape.at[k_], SAND = mix(col, rgb("#c9c0aa"), 0.5), ROCK = mix(col, rgb("#857f74"), 0.72), BANK = mix(col, rgb("#8b8577"), 0.32), rnd = seeded(code(dist.key) + 11), size = W.phone ? 2.5 : 1.9, dx = size * Math.sqrt(3), dz = size * 1.5;
      L.tris.forEach(function (t) {
        var a = t[0], b = t[1], c = t[2], far = dice(Math.round((a[0] + b[0]) * 5), Math.round((c[2] + b[2]) * 5), 42), up = t[3];
        if (st[3] && far < 0.08) return;
        m.face([a, b, c], tint(t[4] < 0.34 ? SAND : up < 0.8 ? BANK : col, (up > 0.985 ? 0.96 : 0.92) + 0.08 * far), { out: [a[0], -1e4, a[2]], shade: 0.96, thin: 0.05, plain: up > 0.97 });
      });
      L.walls.forEach(function (w) {
        var P = w[0], lo = Math.min.apply(null, P.map(function (p) { return p[1]; })), hi = Math.max(w[1], lo + 0.1), far = dice(Math.round(P[0][0] * 7), Math.round(P[0][2] * 7), 43);
        m.face(P, tint(ROCK, 0.84 + 0.3 * far), { out: [w[2][0], P[0][1], w[2][2]], shade: P.map(function (p) { return 0.62 + 0.34 * (p[1] - lo) / (hi - lo); }) });
        if (W.phone || far < 0.9 || lo < 0.2 || P.length < 4) return;
        var at = P.slice().sort(function (p, q) { return p[1] - q[1]; }), x = (at[0][0] + at[1][0]) / 2, z = (at[0][2] + at[1][2]) / 2, l = Math.hypot(x - w[2][0], z - w[2][2]) || 1, big = 0.24 + 2.6 * (far - 0.9), go = 0.3 + big;
        m.column(x + (x - w[2][0]) / l * go, z + (z - w[2][2]) / l * go, lo - 0.3, lo + big * 1.1, big, tint(ROCK, 1.0 + 0.2 * far), { n: 5, turn: far * 40, foot: big * 1.3, tilt: [0.13, -0.08], dark: 0.55 });
      });
      for (var q = -Math.ceil(I.r / dz); q <= Math.ceil(I.r / dz); q++) for (var p = -Math.ceil(I.r / dx) - 1; p <= Math.ceil(I.r / dx) + 1; p++) {
        var x = dist.x + (p + (Math.abs(q) % 2) / 2) * dx, z = dist.z + q * dz, here = rnd(), c_ = rnd(), e = rnd(), y = L.at(x, z);
        if (y === null || y < 0.22 || here > st[4] || rimOf(I, x, z) - Math.hypot(x - dist.x, z - dist.z) < size * 0.8) continue;
        var R = size * (W.phone ? 0.84 : 0.88), H = ring(x, 0, z, R, 6, Math.PI / 6), lo = y, hi = y, tilt = st[3] ? (c_ - 0.5) * 0.7 : 0;
        H.forEach(function (o, i) { var g = L.at(o[0], o[2]); o[1] = g === null ? -9 : g; lo = Math.min(lo, o[1]); hi = Math.max(hi, o[1]); });
        if (hi - lo > (st[3] ? 0.8 : 0.42)) continue;
        H.forEach(function (o, i) { o[1] = (st[3] ? y : Math.max(y, o[1])) + 0.05 + tilt * Math.cos(i * 1.0472); });
        m.face(H, tint(col, 1.00 + 0.18 * c_), { out: [x, -1e4, z], shade: 1 });
        if (dist.stage === "crowded" && e > 0.90) flag(m, x, z, y, rgb("#ffcb52"));
        if (dist.stage === "working" && e > 0.86) tuft(m, x, z, y, c_);
      }
    }
    function flag(m, x, z, y, col) {
      m.column(x, z, y, y + 2.6, 0.05, rgb("#6b6257"), { n: 4 });
      m.face([[x, y + 2.6, z], [x + 1.1, y + 2.3, z + 0.1], [x, y + 1.9, z]], col, { thin: 0.7 });
    }
    function tuft(m, x, z, y, a) {
      for (var i = 0; i < 4; i++) { var t = a * 6 + i * 1.7, c = Math.cos(t), s = Math.sin(t); m.face([[x - s * 0.08, y, z + c * 0.08], [x + s * 0.08, y, z - c * 0.08], [x + c * 0.35, y + 0.55, z + s * 0.35]], rgb("#5f8f57"), { thin: 0.6 }); }
    }
    function lookOf(n) {
      var g = W.group && n.group === W.group && (W.d.groups || []).filter(function (q) { return q.id === n.group; })[0], look = g ? g.look : n.build;
      return { look: FOOT[look] ? look : "fence", lit: !!g };
    }
    function litUp(rays, n, b) {
      var h1 = Math.max(b.y0, 0) + 0.7, V = rgb("#a274ff"), i;
      function oval(k) { return ring(0, 0, 0, 1, 18, 0).map(function (p) { return [n.x + p[0] * (b.a * 1.2 + k), h1, n.z + p[2] * (b.c * 1.2 + k)]; }); }
      [[0.1, 1.1, 0.6], [1.1, 2.2, 0.25]].forEach(function (q) { var a = oval(q[0]), b = oval(q[1]); for (i = 0; i < 18; i++) { var j = (i + 1) % 18; ray(rays, [a[i], a[j], b[j], b[i]], V, q[2]); } });
      for (i = 0; i < 2; i++) { var c = i ? [0, 0.5] : [0.5, 0], top = b.y1 + 1.6; ray(rays, [[n.x - c[0], top, n.z - c[1]], [n.x + c[0], top, n.z + c[1]], [n.x + c[0], top + 7, n.z + c[1]], [n.x - c[0], top + 7, n.z - c[1]]], V, 0.5); }
    }
    var SPAN = 4.7, ROW = 3.5, TALL = 3.4;
    function strikeX(at) { return clamp(at / 0.30, -1, 1) * SPAN; }
    function strikes(m, n) {
      var s = n.strikes, w = n.walls;
      function bar(at, v, side, wall, year) {
        var hh = Math.max(0.06, v * TALL), x = n.x + strikeX(at), z = n.z + (side === "c" ? -ROW : ROW), col = side === "c" ? rgb(wall ? "#2f7de1" : "#6aa3e8") : rgb(wall ? "#d8322f" : "#e8847f");
        m.column(x, z, -1.2, 0.12 + hh, wall ? 0.24 : 0.17, col, { n: 6, turn: 0.5, dark: 0.55, glow: wall ? 0.16 : 0.03, lidGlow: wall ? 0.5 : 0.1 });
        if (!year) return;
        var top = 0.12 + hh, far = side === "c" ? -1 : 1, deep = rgb(side === "c" ? "#1b5cb8" : "#a81d1f");
        m.column(x, z, top, top + 1.55, 0.035, rgb("#4b4740"), { n: 4 });
        [[0, "#f5eedd"], [0.46, deep]].forEach(function (q) { var y = top + 1.5 - q[0]; m.face([[x, y, z], [x + 0.62, y - 0.08, z + far * 0.05], [x + 0.46, y - 0.23, z + far * 0.04], [x + 0.62, y - 0.40, z + far * 0.05], [x, y - 0.46, z]], typeof q[1] === "string" ? rgb(q[1]) : q[1], { thin: 0.6, glow: 0.12 }); });
      }
      if (s) s.at.forEach(function (at, i) {
        bar(at, s.c[i] / s.most, "c", s.call === i, s.ycall === i);
        bar(at, s.p[i] / s.most, "p", s.put === i, s.yput === i);
      });
      else if (w) {
        if (isNum(w.call) && Math.abs(w.call / w.spot - 1) <= 0.3) bar(w.call / w.spot - 1, 0.45, "c", true);
        if (isNum(w.put) && Math.abs(w.put / w.spot - 1) <= 0.3) bar(w.put / w.spot - 1, 0.45, "p", true);
      }
    }

    function days(ds) { return Date.parse(ds + "T00:00:00Z") / 864e5; }
    function roadX(ds) { return LANDS.road[0] + (days(ds) - days("2026-12-31")) / 365.25 * 46 + 92; }
    function road(m, rays, r) {
      if (!r) return;
      var z = LANDS.road[1], now = String(W.d.today), steps = r.steps.filter(function (s) { return s[1] >= "2023"; });
      steps.forEach(function (s, i) {
        var x0 = roadX(s[1]), x1 = Math.max(x0 + 1.2, roadX(i + 1 < steps.length ? steps[i + 1][1] : now)), y = s[2] * HOUR + 1.2, c = [(x0 + x1) / 2, y - 0.4, z], P = rgb("#e6dcc6");
        [[z - 3.4, z + 3.4]].forEach(function (q) {
          m.face([[x0, y, q[0]], [x1, y, q[0]], [x1, y, q[1]], [x0, y, q[1]]], P, { out: c });
          m.face([[x0, y, q[1]], [x1, y, q[1]], [x1, y - 0.8, q[1]], [x0, y - 0.8, q[1]]], rgb("#c9bda3"), { out: c, shade: 0.9 });
          m.face([[x0, y - 0.8, q[0]], [x1, y - 0.8, q[0]], [x1, y - 0.8, q[1]], [x0, y - 0.8, q[1]]], rgb("#8b8272"), { out: c, shade: 0.5 });
        });
        var under = i ? steps[i - 1][2] * HOUR + 1.2 : 0;
        m.face([[x0, under, z - 3.4], [x0, under, z + 3.4], [x0, y, z + 3.4], [x0, y, z - 3.4]], P, { out: [x0 + 1, y, z], shade: [0.7, 0.7, 1, 1] });
        m.face([[x0 - 0.1, y - 0.35, z + 3.5], [x0 + 0.35, y - 0.35, z + 3.5], [x0 + 0.35, y + 0.1, z + 3.5], [x0 - 0.1, y + 0.1, z + 3.5]], rgb("#ffd27a"), { glow: 1, out: c });
        for (var x = x0 + 1; x < x1; x += 9) m.column(x, z, -2, y - 0.8, 0.6, rgb("#a89c86"), { n: 5, dark: 0.3 });
        W.things.push({ kind: "road", i: i, step: s, x: (x0 + x1) / 2, z: z, r: (x1 - x0) / 2 + 0.5, box: [x0 - 0.4, x1 + 0.4, 0, y + 1, z - 4, z + 4], top: y });
      });
      var last = steps[steps.length - 1], d0 = days(last[1]), x = roadX(now);
      for (var k = 0; k < 13; k++) {
        var ds = days(now) + k * 9, y = last[2] * HOUR * Math.pow(2, (ds - d0) / (r.months * 30.44)) + 1.2, px = x + 1 + k * 1.5, al = 0.30 * (1 - k / 13);
        if (y > 260) break;
        ray(rays, [[px, y, z - 3.4], [px + 1.2, y, z - 3.4], [px + 1.2, y, z + 3.4], [px, y, z + 3.4]], rgb("#ffd9a0"), al);
        ray(rays, [[px, y - 0.7, z + 3.4], [px + 1.2, y - 0.7, z + 3.4], [px + 1.2, y, z + 3.4], [px, y, z + 3.4]], rgb("#ffd9a0"), al);
      }
      W.things.push({ kind: "roadahead", x: x + 10, z: z, box: [x + 1, x + 22, 40, 200, z - 4, z + 4] });
    }
    function waters(m, d) {
      var R = Math.hypot(LANDS.swans[0], LANDS.swans[1]), n = W.phone ? 13 : 21, SAND = rgb("#d3c6a5"), WET = rgb("#a59b80"), FOAM = rgb("#eef0ea"), DEEP = rgb("#7d9293"), WOOD = rgb("#6b5a42"), rows = [[-3.4, -0.4], [-1.6, 0.42], [1.3, 0.55], [3.9, -0.4]], i, j;
      function spot(r, a, y) { return [r * Math.cos(a), y, r * Math.sin(a)]; }
      function shore(i, j) { return spot(R - BEACH + rows[j][0] + 1.5 * (dice(i, j, 71) - 0.5), lane(1) + 1.55 * LANE * (2 * i / n - 1), rows[j][1] + (j % 3 ? 0.22 * dice(i, j, 72) : 0)); }
      for (i = 0; i < n; i++) for (j = 0; j < 3; j++) {
        var a = shore(i, j), b = shore(i + 1, j), c = shore(i + 1, j + 1), e = shore(i, j + 1), col = tint(j === 1 ? SAND : WET, 0.95 + 0.1 * dice(i, j, 73));
        m.face([a, b, c], col, { out: [a[0], -99, a[2]] }); m.face([a, c, e], tint(col, 0.97), { out: [a[0], -99, a[2]] });
        if (j === 1) W.grid.push([(a[0] + c[0]) / 2, (a[2] + c[2]) / 2, 0.5, 2.6]);
      }
      W.lines = [{ at: spot(R - BEACH, lane(1) - 1.62 * LANE, 0), name: "Landfall", says: "the beach" }];
      (d.buoys || []).forEach(function (q, near) {
        BUOYS.forEach(function (k, w) {
          var p = spot(R + q.off, lane(1) + k * LANE, 0), x = p[0], z = p[2], red = rgb(near ? "#d9542b" : "#e6c25a"), tall = near ? 5.4 : 4.2;
          m.column(x, z, -0.7, 0.8, 0.8, red, { n: 6, foot: 1.35, turn: w }); m.column(x, z, 0.8, tall, 0.09, WOOD, { n: 3, open: true, foot: 0.13 });
          if (near) { m.column(x, z, tall - 0.5, tall + 0.2, 0.62, red, { n: 6, foot: 0.3, turn: w, glow: 0.1 }); m.column(x, z, tall + 0.2, tall + 0.75, 0.2, red, { n: 6, foot: 0.62, turn: w, glow: 0.1 }); }
          else m.face([[x, tall, z], [x + 1.5, tall - 0.45, z + 0.25], [x, tall - 0.95, z]], rgb("#f5eedd"), { thin: 0.6, glow: 0.05 });
        });
        W.lines.push({ at: spot(R + q.off, lane(1) - 1.62 * LANE, 0), name: q.name, says: q.says });
      });
      d.swans.forEach(function (s, i) {
        var P = (s.trail || []).map(function (off, j, all) { var k = all.length - 1 - j, q = berth(off, i, k * SIDE); return [q.x, q.z, 1 - k / 9]; });
        P.forEach(function (q, j) {
          var col = mix(DEEP, FOAM, q[2]), y = 0.07 + j * 0.003, to = P[j + 1];
          if (to) {
            var dx = to[0] - q[0], dz = to[1] - q[1], l = Math.hypot(dx, dz) || 1, w = 0.22 + 0.22 * q[2], ox = -dz / l * w, oz = dx / l * w;
            m.face([[q[0] + ox, y, q[1] + oz], [to[0] + ox, y, to[1] + oz], [to[0] - ox, y, to[1] - oz], [q[0] - ox, y, q[1] - oz]], col, { out: [q[0], -99, q[1]], glow: 0.05 + 0.1 * q[2] });
            m.face(ring(q[0], y + 0.05, q[1], 0.75 + 0.45 * q[2], 6, 0), col, { out: [q[0], -99, q[1]], glow: 0.05 + 0.12 * q[2] });
          }
        });
      });
    }
    var LEG = 18, SAILS = 3.2;
    function swans(w, d) {
      var m = new Mesh(), white = rgb("#e9ece6"), list = d.swans || [];
      W.lines = [];
      if (list.length) waters(w, d);
      W.fleet = list.map(function (s, i) {
        var off = isNum(s.off) ? s.off : 120, was = isNum(s.was) ? s.was : off, to = berth(off, i), from_ = berth(was, i), away = s.where === "gone", ashore = s.where === "ashore", turn = away || (s.way === "out" && !ashore) ? to.turn - Math.PI : to.turn;
        var rig = rigOf(s), full = rig === "full", some = full || rig === "half", from = m.n, top = BULK * ship(m, rig), foam = m.n, c = Math.cos(turn), q = Math.sin(turn), k, low = away ? 3.2 : 0;
        function flat(x0, z0, x1, z1, x2, z2, x3, z3) { m.face([[x0, 0.06, z0], [x1, 0.06, z1], [x2, 0.06, z2], [x3, 0.06, z3]], white); }
        if (!away) [1, -1].forEach(function (z) {
          var L = [[-6.9, 1.0], [-4.6, 1.95], [-1.9, 2.2], [2.8, 2.05], [5.3, 1.2], [7.0, 0.1]];
          for (k = 0; k < (ashore ? 3 : 5); k++) flat(L[k][0], L[k][1] * z, L[k + 1][0], L[k + 1][1] * z, L[k + 1][0], (L[k + 1][1] + 0.22) * z, L[k][0], (L[k][1] + 0.22) * z);
          for (k = 0; k < (ashore ? 0 : full ? 7 : some ? 3 : 0); k++) { var x = 6.2 - k * 3.6, w = 0.75 + k * 1.05, t = 0.42 - k * 0.035; flat(x, w * z, x - 2.7, (w + 0.8) * z, x - 2.9, (w + 0.8 + t) * z, x + 0.2, (w + t * 1.4) * z); }
        });
        for (k = 0; k < (away || ashore ? 0 : full ? 6 : some ? 2 : 0); k++) flat(-8 - k * 2.6, -0.8 + 0.1 * k, -9.7 - k * 2.6, -0.55 + 0.1 * k, -9.5 - k * 2.6, 0.75 - 0.1 * k, -8.2 - k * 2.6, 0.5 - 0.06 * k);
        if (some && !away && Math.abs(was - off) < 3) W.dots.push([to.x - 8.5 * BULK * c, 6.7 * BULK, to.z - 8.5 * BULK * q, 4, 0.2 + i * 0.3, 1, full ? 5.5 : 4, rgb("#ffb35c"), 0.45]);
        return { kind: "ship", s: s, x: to.x, z: to.z, way: [from_, to], low: low, ashore: ashore, r: 8, y0: 0, y1: top - low, turn: turn, calm: ashore ? 0 : some ? 1 : 0.5, hull: [from, foam - from], foam: [foam, m.n - foam], b: { x: to.x, z: to.z, y0: 0, y1: top - low, a: 10 * Math.abs(c) + 4 * Math.abs(q), c: 10 * Math.abs(q) + 4 * Math.abs(c) } };
      });
      W.things = W.things.concat(W.fleet.slice().sort(function (a, b) { return Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z); }));
      sail();
      upload("ships", m);
    }
    function guard(d) {
      W.shields = (d.shields || []).map(function (s) {
        var isle = d.districts.filter(function (q) { return q.key === s.theme; })[0], ship_ = W.fleet.filter(function (q) { return q.s.key === s.key; })[0], tops = {};
        if (!isle || !ship_) return null;
        var K = shell(s, isle, ship_.way[1]), c = K.at(0, SHIELD.mid);
        W.towers.forEach(function (b) { if (b.t && d.names[b.t].home === isle.key) { var o = sway(b.t, b.y1); tops[b.t] = [b.x + o[0], b.y1 + 0.2, b.z + o[1]]; } });
        W.things.push({ kind: "shield", d: s, K: K, isle: isle, x: c[0], z: c[2], mid: c[1], r: 5, y0: 0, y1: K.at(0, SHIELD.high)[1] });
        return { s: s, K: K, tops: tops };
      }).filter(Boolean);
    }
    function guarded(common, only) {
      if (!W.shields || !W.shields.length || W.rise < 0.98) return;
      var gl = W.gl, c = W.view, eye = [c.x, c.y, c.z], f = basis().f, day = 1 - W.night, P = [], INK = [44, 36, 42], up = Math.max(W.flood, 0);
      function one(p, rgb_, v) { P.push([[p[0], p[1] + up, p[2]], rgb_, v]); }
      function strip(p, q, wide, rgb_, v) {
        if (v < 0.02) return;
        var a = [p[0], p[1] + up, p[2]], b = [q[0], q[1] + up, q[2]], n = vnorm(vcross(vsub(b, a), vsub(eye, a))), e = [p, q].map(function (o) { var w = wide * W.lens[1] / W.hh * Math.max(vdot(vsub(o, eye), f), 1); return [-1, 1].map(function (z) { return [o[0] + n[0] * w * z, o[1] + n[1] * w * z, o[2] + n[2] * w * z]; }); });
        [e[0][0], e[0][1], e[1][1], e[0][0], e[1][1], e[1][0]].forEach(function (o) { one(o, rgb_, v); });
      }
      W.shields.forEach(function (q) {
        if (vdot(vsub([q.K.x, 0, q.K.z], eye), f) < -q.K.R - 6) return;
        var far = Math.hypot(q.K.x - c.x, c.y, q.K.z - c.z), thin = clamp(80 / far, 0.25, 1), G = window_(q.K, q.s, q.tops, W.t, W.phone || far > 125), col = SHIELD.col;
        G.veil.forEach(function (x) { for (var i = 1; i < x[0].length - 1; i++) [0, i, i + 1].forEach(function (k) { one(x[0][k], col, x[1].length ? x[1][k] : x[1]); }); });
        G.lines.forEach(function (x) {
          strip(x[0], x[1], x[2] * (0.4 + 0.6 * thin) + 1.1 * thin, INK, 0.70 * day * thin * Math.min(1, 0.35 + x[3]));
          if (W.night > 0.02 && !W.phone) strip(x[0], x[1], x[2] * 4, col, 0.16 * W.night * x[3]);
          strip(x[0], x[1], x[2] * (0.4 + 0.6 * thin), col, Math.min(0.96, 0.25 + 0.75 * x[3]) * (0.55 + 0.45 * Math.max(W.night, x[3])));
        });
        G.cracks.forEach(function (x) { strip(x[0], x[1], x[2], INK, 0.9); if (W.night > 0.02) strip(x[0], x[1], x[2] * 0.5, [238, 240, 226], 0.55 * W.night); });
      });
      if (!P.length) return;
      var F = new Float32Array(P.length * 4), C = new Uint8Array(F.buffer);
      P.forEach(function (p, i) { F.set(p[0], i * 4); C[i * 16 + 12] = p[1][0]; C[i * 16 + 13] = p[1][1]; C[i * 16 + 14] = p[1][2]; C[i * 16 + 15] = clamp(p[2], 0, 0.98) * 255; });
      common(W.prog.rays);
      fill("shield", F, P.length);
      only(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12);
      gl.drawArrays(gl.TRIANGLES, 0, P.length);
    }
    function hitShield(o, d, K) {
      var k = SHIELD.squash, x = o[0] - K.x, y = o[1] / k, z = o[2] - K.z, dy = d[1] / k, a = d[0] * d[0] + dy * dy + d[2] * d[2], b = x * d[0] + y * dy + z * d[2], q = b * b - a * (x * x + y * y + z * z - K.R * K.R), best = Infinity;
      if (q >= 0) [-1, 1].forEach(function (s) {
        var l = (-b + s * Math.sqrt(q)) / a, px = x + d[0] * l, py = y + dy * l, pz = z + d[2] * l, u = Math.atan2(Math.sin(Math.atan2(pz, px) - K.to), Math.cos(Math.atan2(pz, px) - K.to)) / SHIELD.wide;
        if (l > 0 && l < best && py >= 0 && Math.abs(u) <= 1 && Math.asin(clamp(py / K.R, -1, 1)) <= SHIELD.high * archOf(u)) best = l;
      });
      return best;
    }
    function sail() {
      var k = ease((W.t - SAILS) / LEG);
      W.fleet.forEach(function (q) { q.x = q.b.x = blend(q.way[0].x, q.way[1].x, k); q.z = q.b.z = blend(q.way[0].z, q.way[1].z, k); });
    }
    W.sail = sail;
    function ride(bind, chop) {
      var gl = W.gl, u = W.prog.main.u, up = [0, 1, 0], o = [0, 0, 0];
      sail();
      bind("ships");
      W.fleet.forEach(function (q, i) {
        var t = W.t + i * 2.3, k = (0.5 + chop) * q.calm, at = mMul(kit.mPut(q.x, W.flood - q.low, q.z, BULK), kit.mTurn(up, -q.turn, o));
        gl.uniformMatrix4fv(u.u_m, false, at);
        if (q.foam[1]) gl.drawArrays(gl.TRIANGLES, q.foam[0], q.foam[1]);
        gl.uniformMatrix4fv(u.u_m, false, q.ashore ? mMul(mMul(at, kit.mPut(0, 0.35, 0, 1)), mMul(kit.mTurn([1, 0, 0], 0.17, o), kit.mTurn([0, 0, 1], 0.05, o)))
          : mMul(mMul(at, kit.mPut(0, k * 0.13 * Math.sin(t * 0.9), 0, 1)), mMul(kit.mTurn([1, 0, 0], k * 0.055 * Math.sin(t * 0.62 + 1), o), kit.mTurn([0, 0, 1], k * 0.03 * Math.sin(t * 0.8), o))));
        gl.drawArrays(gl.TRIANGLES, q.hull[0], q.hull[1]);
      });
    }
    function behind(q) {
      var o = [W.view.x, W.view.y, W.view.z], v = vsub([q.x, q.y, q.z], o), l = Math.hypot(v[0], v[1], v[2]) || 1;
      return W.fleet.some(function (f) { return f !== q.t && hitCyl(o, vnorm(v), { x: f.x, z: f.z, r: 5, y0: 0, y1: 17 }) < l - 2; });
    }
    var BALL = { R: 6.2, step: 0.95, right: [0.735, 0.678] };
    function balloon(m, b) {
      W.ball = null;
      if (!b || !isNum(b.y)) return;
      var x = LANDS.balloon[0], z = LANDS.balloon[1], q = new Mesh(2048), P = {}, i, k, cols = ["#d9542b", "#f5eedd"].map(rgb), rows = 6, n = 12, R = BALL.R, last = null, r = BALL.right;
      function part(name, draw) { var from = q.n; draw(); P[name] = [from, q.n - from]; }
      part("bag", function () {
        for (k = 0; k < rows; k++) {
          var a0 = Math.PI * k / rows, a1 = Math.PI * (k + 1) / rows, ra = ring(0, 9.6 - R * Math.cos(a0) * 1.12, 0, Math.max(0.55 * !k, R * Math.sin(a0)), n, k * 0.26), rb = ring(0, 9.6 - R * Math.cos(a1) * 1.12, 0, Math.max(0.01, R * Math.sin(a1)), n, k * 0.26 + 0.26);
          for (i = 0; i < n; i++) { var j = (i + 1) % n, c = [0, 9.6, 0]; q.face([ra[i], ra[j], rb[i]], cols[i % 2], { out: c, thin: 0.8 }); q.face([ra[j], rb[j], rb[i]], cols[i % 2], { out: c, thin: 0.8, shade: 0.95 }); }
        }
      });
      part("basket", function () {
        q.column(0, 0, -0.6, 0.7, 0.8, rgb("#8a5f3a"), { n: 4 });
        for (k = 0; k < 4; k++) { var a = k * Math.PI / 2, c = Math.cos(a), t = Math.sin(a); q.face([[0.74 * c - 0.04 * t, 0.6, 0.74 * t + 0.04 * c], [0.74 * c + 0.04 * t, 0.6, 0.74 * t - 0.04 * c], [0.5 * c + 0.04 * t, 2.75, 0.5 * t - 0.04 * c], [0.5 * c - 0.04 * t, 2.75, 0.5 * t + 0.04 * c]], rgb("#4b4740")); }
      });
      part("flame", function () { q.column(0, 0, 0, 1, 0.02, rgb("#ffb03a"), { n: 5, foot: 0.42, glow: 1, open: true }); });
      part("rope", function () { q.column(0, 0, 0, 1, 0.07, rgb("#6b6257"), { n: 4, open: true }); });
      upload("ball", q);
      m.column(x, z, -1.5, 0.7, 2.6, rgb("#8c8576"), { n: 7 });
      (b.past || []).forEach(function (o) {
        m.face([[x, o.y + 0.35, z], [x + 2.4, o.y + 0.15, z], [x + 2.4, o.y - 0.35, z], [x, o.y - 0.35, z]], rgb("#23262b"));
      });
      (b.trail || []).forEach(function (o, j, all) {
        var back = all.length - j, px = x - r[0] * back * BALL.step, pz = z - r[1] * back * BALL.step, up = !j || o.y >= all[j - 1].y, w = back === 1 ? 0.60 : 0.44, col = rgb(up ? "#f5eedd" : "#6f7a7d");
        function at(a, h) { return [px + r[0] * a, o.y + h, pz + r[1] * a]; }
        m.face(up ? [at(-w, -w * 0.7), at(w, -w * 0.7), at(0, w)] : [at(-w, w * 0.7), at(0, -w), at(w, w * 0.7)], col, { glow: up ? 0.25 : 0.05 });
        if (last) m.face([[last[0], last[1] - 0.07, last[2]], [px, o.y - 0.07, pz], [px, o.y + 0.07, pz], [last[0], last[1] + 0.07, last[2]]], rgb("#a9a08c"), { thin: 0.5, glow: 0.05 });
        last = [px, o.y, pz];
      });
      if (isNum(b.was)) [-1, 1].forEach(function (s) { m.face([[x + r[0] * 0.5 * s, b.was - 0.1, z + r[1] * 0.5 * s], [x + r[0] * 3.4 * s, b.was - 0.1, z + r[1] * 3.4 * s], [x + r[0] * 3.4 * s, b.was + 0.1, z + r[1] * 3.4 * s], [x + r[0] * 0.5 * s, b.was + 0.1, z + r[1] * 0.5 * s]], rgb("#ffd27a"), { glow: 0.55 }); });
      var things = [{ kind: "balloon", b: b, x: x, z: z, r: R, y0: b.y - 1, y1: b.y + 16.6 }, { kind: "balloon", b: b, x: x, z: z, r: 2.4, y0: 0, y1: b.y - 1 }];
      W.things.push(things[0], things[1]);
      W.dots.push([x, b.y + 1.7, z, 4, 0.3, 1, 5, rgb("#ffb35c"), 0.55]);
      W.ball = { b: b, x: x, z: z, P: P, y: isNum(W.ballAt) ? W.ballAt : isNum(b.was) ? b.was : b.y, v: 0, things: things };
    }
    function hover(bind, dt, moving) {
      var q = W.ball, gl = W.gl, u = W.prog.main.u.u_m, d, v, t = W.t, I = kit.mPut;
      if (!q) return;
      d = q.b.y - q.y; v = !moving || Math.abs(d) < 0.01 ? 0 : W.t < SAILS && !isNum(W.ballAt) ? 0 : clamp(d * 0.35, -1.5, 1.5);
      if (!moving || Math.abs(d) < 0.01) q.y = q.b.y; else q.y += v * dt;
      q.v += (v - q.v) * (moving ? Math.min(1, dt * 1.8) : 1);
      if (!d || W.t > SAILS) W.ballAt = q.y;
      q.things[0].y0 = q.y - 1; q.things[0].y1 = q.y + 16.6; q.things[1].y1 = q.y - 1;
      var day = isNum(q.b.change) ? q.b.change : 0, burn_ = clamp(q.v * 0.9, 0, 1) + clamp(day * 7, 0, 0.7), sag = clamp(-q.v * 0.35, 0, 0.6) + clamp(-day * 6, 0, 0.6), y = q.y + (moving ? 0.14 * Math.sin(t * 0.55) : 0);
      bind("ball");
      function draw_(name, M) { gl.uniformMatrix4fv(u, false, M); gl.drawArrays(gl.TRIANGLES, q.P[name][0], q.P[name][1]); }
      draw_("rope", I(q.x, 0, q.z, 1, Math.max(0.1, y - 0.6), 1));
      draw_("basket", I(q.x, y, q.z, 1));
      draw_("bag", I(q.x, y, q.z, 1 + 0.045 * sag, 1 - 0.12 * sag, 1 + 0.045 * sag));
      var f = (0.45 + 1.5 * burn_) * (moving ? 1 + 0.16 * Math.sin(t * 13) * Math.sin(t * 5.3) : 1);
      draw_("flame", I(q.x, y + 0.80, q.z, 0.7 + 0.8 * burn_, f, 0.7 + 0.8 * burn_));
    }
    function lamp(m, mid, fine, eyes, greed) {
      var here = ((eyes && eyes.names) || []).filter(function (e) { return W.d.names[e.key]; }), to = eyes && (eyes.names || []).map(function (e) { return [e, W.d.names[e.key]]; }).filter(function (e) { return e[1]; })[0], k = greed ? greed.value : null, was = [mid.n, fine.n], C = new Mesh(2048);
      spire(m, mid, fine, k, !!to, W.phone);
      W.near.mid.push([LAMP.x, LAMP.z, was[0], mid.n - was[0]]); W.near.fine.push([LAMP.x, LAMP.z, was[1], fine.n - was[1]]);
      rat(C, W.phone);
      upload("rat", C);
      var b = { x: LAMP.x, z: LAMP.z, a: LAMP.r, c: LAMP.r, wide: LAMP.wide + 0.5, y0: 0, y1: LAMP.top, boxes: [[LAMP.r, 0, 21], [1.6, 21, 31], [LAMP.wide, 31, 47], [1.3, 47, LAMP.tip], [1.8, LAMP.tip, LAMP.top]].map(function (q) { return [LAMP.x - q[0], LAMP.x + q[0], q[1], q[2], LAMP.z - q[0], LAMP.z + q[0]]; }) };
      W.solid = [b];
      W.things.push({ kind: "lamp", eyes: eyes, on: to ? to[0].key : null, greed: greed || null, x: LAMP.x, z: LAMP.z, r: LAMP.r, y0: 0, y1: b.y1, b: b });
      if (burn(k) > 0.12) W.dots.push([LAMP.x, LAMP.light, LAMP.z, 4, 0.6, 1, 40 + 34 * burn(k), goldOf(k), 0.6 * burn(k)]);
      W.beam = to ? here.slice(0, 4).map(function (e) {
        var n = W.d.names[e.key], dx = n.x - LAMP.x, dz = n.z - LAMP.z, y = Math.max(groundOf(n), 0) + heightOf(n) * 0.6;
        return { t: e.key, yaw: Math.atan2(dx, dz), far: Math.hypot(dx, dz), x: n.x, y: y, z: n.z };
      }) : [];
      W.beam.slice(1).forEach(function (q) { q.on = ((q.yaw - W.beam[0].yaw) % 6.2832 + 6.2832) % 6.2832; });
      W.beam = W.beam.slice(0, 1).concat(W.beam.slice(1).sort(function (a, b) { return a.on - b.on; }));
    }
    var ROUND = 36, STAY = 20;
    function aim() {
      var q = W.beam, a = q[0], t = moves() ? W.t % ROUND : 0;
      if (!a) return { yaw: 0, lean: 0, to: null, sure: 0 };
      var legs = q.slice(1).concat([{ yaw: a.yaw, on: 6.2832, far: a.far, x: a.x, y: a.y, z: a.z }]), each = (ROUND - STAY) / legs.length, from = { on: 0, far: a.far, y: a.y }, yaw = a.yaw, far = a.far, y = a.y, sure = 1;
      if (t > STAY) {
        var i = Math.min(legs.length - 1, Math.floor((t - STAY) / each)), k = (t - STAY - i * each) / each, e = ease(k / 0.72);
        if (i) from = legs[i - 1];
        yaw += from.on + (legs[i].on - from.on) * e;
        var out = Math.sin(Math.PI * clamp(e, 0, 1));
        far = from.far + (legs[i].far - from.far) * e + 70 * out; y = from.y + (legs[i].y - from.y) * e; sure = i === legs.length - 1 ? ease((k - 0.6) / 0.3) : 0;
      } else if (moves()) yaw += 0.006 * Math.sin(t * 2.1) * Math.sin(t * 0.7);
      return { yaw: yaw, lean: clamp(Math.atan2(LAMP.tip - y, far) * 0.18, 0.02, 0.10), to: [LAMP.x + Math.sin(yaw) * far, y, LAMP.z + Math.cos(yaw) * far], sure: sure };
    }
    function turned(a) { return mMul(kit.mPut(LAMP.x, LAMP.tip, LAMP.z, 1), mMul(kit.mTurn([0, 1, 0], a.yaw, [0, 0, 0]), kit.mTurn([1, 0, 0], a.lean, [0, 0, 0]))); }
    function shine(common, only) {
      var a = W.aim, c = W.view, gl = W.gl, P = [];
      if (!a || !a.to || W.rise < 0.98) return;
      function one(p, v, ink) { P.push([p, v, ink]); }
      var s = [LAMP.x, LAMP.light, LAMP.z], d = vsub(a.to, s), side = vnorm(vcross(d, vsub([c.x, c.y, c.z], s))), day = 1 - W.night, f = basis(), i;
      function out(k, w) { return s.map(function (v, i) { return v + d[i] * k + side[i] * w; }); }
      function stroke(p, q, wide, k) {
        var n = vnorm(vcross(vsub(q, p), vsub([c.x, c.y, c.z], p))), e = [p, q].map(function (o) { var w = wide * W.lens[1] / W.hh * Math.max(vdot(vsub(o, [c.x, c.y, c.z]), f.f), 1); return [-1, 1].map(function (z) { return o.map(function (v, i) { return v + n[i] * w * z; }); }); });
        [e[0][0], e[0][1], e[1][1], e[0][0], e[1][1], e[1][0]].forEach(function (o) { one(o, 0.8 * day * k, true); });
      }
      function rays(at, r0, r1, n, k, all) {
        for (var i = 0; i < n; i++) {
          var w = (i + 0.5 * dice(i, n, 5)) / n * 6.2832, x = Math.cos(w), y = Math.sin(w);
          if (all || Math.abs(x) > 0.5) stroke.apply(null, [r0, r0 + (r1 - r0) * (0.4 + 0.6 * dice(i, n, 6))].map(function (r) { return at.map(function (v, m) { return v + (f.r[m] * x + f.u[m] * y) * r; }); }).concat(1.2, k));
        }
      }
      [[0.30, 0.10, 2.1, 4.6], [0.34, 0.16, 1.1, 2.0]].forEach(function (q, n) { [1, -1].forEach(function (k) {
        [[0, 0.35], [0.35, 1]].forEach(function (z) {
          var e = z.map(function (u) { return { mid: out(u, 0), side: out(u, (q[2] + (q[3] - q[2]) * u) * k), v: (q[0] + (q[1] - q[0]) * u) * (1 - day * (u ? 0.42 : 0.1)), hem: n ? 0 : 0.08 * day }; });
          one(e[0].mid, e[0].v); one(e[0].side, e[0].hem); one(e[1].side, e[1].hem); one(e[0].mid, e[0].v); one(e[1].side, e[1].hem); one(e[1].mid, e[1].v);
        });
      }); });
      if (day > 0.02) {
        [1, -1].forEach(function (k) { for (i = 0; i < 9; i++) { var u = 0.05 + 0.95 * (i + 0.10 * dice(i, k, 5)) / 9, v = 0.05 + 0.95 * (i + 0.80 + 0.16 * dice(i, k, 6)) / 9; stroke(out(u, k * (2.1 + 2.5 * u)), out(v, k * (2.1 + 2.5 * v)), 1.1 + 0.6 * dice(i, k, 7), 1); } });
        rays(s, 4.7, 7.2, 18, 1); rays(a.to, 6.2, 8.4, 15, a.sure, true);
      }
      [[s, 5.5, 0.8], [a.to, 6.5, (0.5 - 0.36 * day) * a.sure]].forEach(function (q) {
        if (q[2] > 0.01) for (var i = 0; i < 14; i++) [null, i, i + 1].forEach(function (j) { var w = j / 14 * 6.2832; one(j === null ? q[0] : q[0].map(function (v, n) { return v + (f.r[n] * Math.cos(w) + f.u[n] * Math.sin(w)) * q[1]; }), j === null ? q[2] : 0); });
      });
      var F = new Float32Array(P.length * 4), C = new Uint8Array(F.buffer), light = mix([255, 188, 72], [255, 226, 160], W.night);
      P.forEach(function (p, i) { F.set(p[0], i * 4); C.set((p[2] ? [44, 36, 42] : light).concat(p[1] * 255), i * 16 + 12); });
      common(W.prog.rays);
      fill("beam", F, P.length);
      only(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12);
      gl.drawArrays(gl.TRIANGLES, 0, P.length);
    }
    function river(m, small, finds) {
      if (!finds || !finds.length) return;
      var x = LANDS.river[0], z = LANDS.river[1], rnd = seeded(77), i, k;
      for (i = 0; i < 90; i++) { var a = rnd() * 6.283, r = Math.sqrt(rnd()), px = x + Math.cos(a) * r * 17, pz = z + Math.sin(a) * r * 8; (i % 2 ? small : m).column(px, pz, -0.9, 0.12 + rnd() * 0.3, 0.5 + rnd() * 1.1, rgb(["#7d7a70", "#948d7c", "#6a6a66"][i % 3]), { n: 5, turn: a }); }
      finds.slice(0, 12).forEach(function (f, j) {
        var hx = x + (j % 6 - 2.5) * 5.2, hz = z + (j < 6 ? -2.6 : 3.0), many = Math.min(f.n, 60);
        m.column(hx, hz, 0, 0.5, 0.9, rgb("#5d5a52"), { n: 6, foot: 1.7 });
        for (k = 0; k < many; k++) { var lay = Math.floor(Math.sqrt(k)), t = k * 2.4, q = Math.max(0, 1.05 - 0.02 * many + 0.13 * (lay % 5)); (k % 4 ? small : m).column(hx + Math.cos(t) * q, hz + Math.sin(t) * q, 0.45, 0.72 + 0.06 * (many - k), 0.27, rgb("#e8b13a"), { n: 4, turn: t, glow: 0.3, lidGlow: 0.55 }); }
        W.things.push({ kind: "find", f: f, x: hx, z: hz, r: 2.0, y0: 0, y1: 2 + 0.055 * many });
      });
    }
    var MINE = "the mine";
    function beam(m, a, b, w, tall, col, glow) {
      var dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2, c = [(a[0] + b[0]) / 2, (a[1] + b[1] + tall) / 2, (a[2] + b[2]) / 2], i;
      var s = [[a, 1], [b, 1], [b, -1], [a, -1]].map(function (q) { return [q[0][0] + nx * q[1], q[0][1], q[0][2] + nz * q[1]]; }), t = s.map(function (p) { return [p[0], p[1] + tall, p[2]]; });
      for (i = 0; i < 4; i++) m.face([s[i], s[(i + 1) % 4], t[(i + 1) % 4], t[i]], col, { out: c, shade: [0.6, 0.6, 0.95, 0.95], glow: glow });
      m.face(t, col, { out: c, glow: glow });
    }
    function mine(m, d) {
      if (!d) return;
      var x0 = LANDS.mine[0], z0 = LANDS.mine[1], A = SLUICE.from, B = SLUICE.to, long = B[0] - A[0], bars = Math.round(long / BAR), hx = x0 - 18, hz = z0 - 6, rnd = seeded(41), busy = d.today.length + d.opened.length, wide = busy ? HALF - 0.06 : 0.40, i, j, k, p, q, y;
      var WOOD = rgb("#8a5f3a"), PLANK = rgb("#b3905f"), DARK = rgb("#5c432c"), ROCK = rgb("#8b8270"), GOLD = rgb("#f2b32b"), WATER = rgb("#6f9ea8"), FOAM = rgb("#dfe9e6"), LIT = rgb("#ffd97a"), DULL = rgb("#8f7f56");
      function at(u, up, side) { return [x0 + A[0] + long * u, A[1] + (B[1] - A[1]) * u + up, z0 + A[2] + side]; }
      var size = W.phone ? 3.3 : 2.45, dx = size * Math.sqrt(3), dz = size * 1.5;
      for (j = -Math.ceil(15 / dz); j <= Math.ceil(15 / dz); j++) for (i = -Math.ceil(17 / dx) - 1; i <= Math.ceil(17 / dx) + 1; i++) {
        var px = hx + (i + (Math.abs(j) % 2) / 2) * dx, pz = hz + j * dz, o = Math.hypot((px - hx) / 17, (pz - hz) / 15), a = rnd(), b = rnd();
        if (o > 1) continue;
        y = 0.5 + 12.5 * Math.pow(1 - o, 0.92) * (0.84 + 0.30 * a);
        k = 0.86 + 0.24 * b;
        m.column(px, pz, -1.4, y, size * 0.97, tint(ROCK, k * 0.82), { turn: Math.PI / 6, lid: tint(o > 0.62 ? rgb("#97976b") : rgb("#a99d84"), k), dark: 0.35 });
        W.grid.push([px, pz, y, size]);
        if (o > 0.5 && b > 0.55) tuft(m, px, pz, y, a);
      }
      [[-9, 5, 1.0], [-3, -8, 1.25], [4, -10, 0.9], [-12, -3, 1.15]].forEach(function (t) {
        var f = groundAt(hx + t[0], hz + t[1]) - 0.2;
        m.column(hx + t[0], hz + t[1], f, f + 1.7 * t[2], 0.2, rgb("#6b4a30"), { n: 5 });
        for (k = 0; k < 3; k++) m.column(hx + t[0], hz + t[1], f + (0.9 + k * 1.1) * t[2], f + (2.6 + k * 1.1) * t[2], 0.03, rgb("#4d6b4a"), { n: 7, foot: (1.45 - 0.33 * k) * t[2], thin: 0.5 });
      });
      var gx = x0 - 10.5, gz = z0 + 2.42;
      [[0, -2.1, 3.0, 9.0], [-3.0, -2.6, 2.3, 7.4], [2.7, -3.0, 2.2, 7.9], [-0.6, -5.0, 2.8, 10.4]].forEach(function (t, n) { m.column(gx + t[0], gz + t[1], -1.2, t[3], t[2], tint(ROCK, n ? 0.88 : 0.96), { n: n ? 6 : 4, turn: n ? 0.4 * n : Math.PI / 4, dark: 0.4 }); });
      m.face([[gx - 1.15, 5.45, gz + 0.05], [gx + 1.15, 5.45, gz + 0.05], [gx + 1.0, 7.7, gz + 0.05], [gx, 8.05, gz + 0.05], [gx - 1.0, 7.7, gz + 0.05]], rgb("#14110e"), { out: [gx, 6, gz - 2] });
      [-1.32, 1.32].forEach(function (s) { m.column(gx + s, gz + 0.22, 5.3, 8.1, 0.19, WOOD, { n: 4, turn: 0.785 }); });
      beam(m, [gx - 1.85, 8.05, gz + 0.22], [gx + 1.85, 8.05, gz + 0.22], 0.36, 0.38, WOOD);
      m.column(gx + 1.95, gz + 0.45, 7.0, 7.42, 0.15, LIT, { n: 6, glow: 1 });
      W.dots.push([gx + 1.95, 7.25, gz + 0.5, 4, 0.2, 1, 3.4, rgb("#ffcf7a"), 0.6]);
      for (k = 0; k < 5; k++) beam(m, [gx - 1.35, 5.3, gz + 0.55 + k * 1.12], [gx + 1.35, 5.3, gz + 0.55 + k * 1.12], 1.02, 0.14, tint(PLANK, k % 2 ? 0.92 : 1));
      [[-1.2, 0.5], [1.2, 0.5], [-1.2, 5.2], [1.2, 5.2]].forEach(function (s) { m.column(gx + s[0], gz + s[1], -1.2, 5.3, 0.13, WOOD, { n: 4 }); });
      [1.2, 3.2, 5.0].forEach(function (s) { W.grid.push([gx, gz + s, 5.44, 1.3]); });
      [-0.36, 0.36].forEach(function (s) { beam(m, [gx + s, 5.44, gz + 0.1], [gx + s, 5.44, gz + 5.4], 0.07, 0.07, rgb("#4b4740")); });
      beam(m, [gx, 5.74, gz + 2.6], [gx, 5.74, gz + 4.3], 1.05, 0.78, rgb("#4f5a5e"));
      for (k = 0; k < 7; k++) m.column(gx - 0.32 + rnd() * 0.64, gz + 2.85 + k * 0.2, 6.3, 6.62 + rnd() * 0.16, 0.2, rgb(k % 2 ? "#8b8270" : "#6f6a60"), { n: 5, turn: k });
      [2.95, 3.95].forEach(function (s) { [-0.56, 0.56].forEach(function (t) { m.column(gx + t, gz + s, 5.5, 5.86, 0.2, rgb("#2f2b27"), { n: 8 }); }); });
      beam(m, [x0 - 17.5, 10.6, z0 - 2.0], at(0, 1.75, -0.4), 0.95, 0.16, PLANK);
      beam(m, [x0 - 17.5, 10.78, z0 - 2.0], at(0, 1.93, -0.4), 0.3 + wide * 0.5, 0.04, busy ? WATER : tint(WATER, 0.85));
      m.column(x0 + A[0] + 0.1, z0 + A[2], A[1] - 0.6, A[1] + 1.25, 1.62, WOOD, { n: 4, turn: Math.PI / 4, lid: WATER });
      m.face([at(0, 0, -HALF), at(1, 0, -HALF), at(1, 0, HALF), at(0, 0, HALF)], tint(PLANK, 0.8), { out: at(0.5, -5, 0) });
      [-1, 1].forEach(function (s) { beam(m, at(0, -0.14, s * (HALF + 0.06)), at(1, -0.14, s * (HALF + 0.06)), 0.12, 0.92, tint(PLANK, s > 0 ? 1 : 0.94)); beam(m, at(0, 0.78, s * (HALF + 0.06)), at(1, 0.78, s * (HALF + 0.06)), 0.24, 0.07, WOOD); });
      [0.04, 0.27, 0.5, 0.73, 0.96].forEach(function (u) {
        var l = at(u, -0.14, -HALF - 0.1), r = at(u, -0.14, HALF + 0.1);
        [l, r].forEach(function (v) { m.column(v[0], v[2], -1.2, v[1] + 0.5, 0.13, WOOD, { n: 4, turn: 0.785 }); });
        beam(m, [l[0], l[1] - 0.24, l[2]], [r[0], r[1] - 0.24, r[2]], 0.2, 0.22, DARK);
      });
      for (k = 0; k < bars; k++) {
        var u0 = k / bars, u1 = (k + 1) / bars, e = 0.06 / long, f = 0.17 / long;
        m.face([at(u0 + (k ? f : 0), 0.16, -wide), at(u1 - e, 0.42, -wide), at(u1 - e, 0.42, wide), at(u0 + (k ? f : 0), 0.16, wide)], tint(WATER, k % 2 ? 1 : 0.92), { out: at(u0, -5, 0), thin: 0.4, glow: 0.03 });
        if (k < bars - 1) {
          m.face([at(u1 - e, 0.42, -wide), at(u1 + f, 0.16, -wide), at(u1 + f, 0.16, wide), at(u1 - e, 0.42, wide)], FOAM, { out: at(u1, -5, 0), thin: 0.4, glow: 0.05 });
          beam(m, at(u1, 0, -HALF), at(u1, 0, HALF), 0.13, 0.36, DARK);
          for (j = 0; j < (W.phone ? 1 : 3); j++) { p = at(u1 - (0.24 + 0.3 * rnd()) / long, 0, (rnd() * 1.7 - 0.85) * HALF); m.column(p[0], p[2], p[1], p[1] + 0.34 + rnd() * 0.12, 0.11 + rnd() * 0.08, rgb(j % 2 ? "#7a746a" : "#948b7b"), { n: 5, turn: k + j }); }
        }
      }
      p = at(1, 0.16, 0);
      [[0, 0, 0.45, 0.10], [0.45, 0.10, 0.85, 0.36], [0.85, 0.36, 1.12, 0.82], [1.12, 0.82, 1.28, p[1] - 0.03]].forEach(function (s, n) {
        var w0 = wide * (1 - 0.05 * n), w1 = wide * (0.95 - 0.05 * n);
        m.face([[p[0] + s[0], p[1] - s[1], p[2] - w0], [p[0] + s[2], p[1] - s[3], p[2] - w1], [p[0] + s[2], p[1] - s[3], p[2] + w1], [p[0] + s[0], p[1] - s[1], p[2] + w0]], n < 2 ? tint(WATER, 1 + 0.12 * n) : mix(WATER, FOAM, n - 2 ? 0.85 : 0.5), { thin: 0.6, glow: 0.04 });
      });
      [[0.35, 0.62], [0.95, 1.10], [1.45, 1.53]].forEach(function (s, n) {
        a = ring(p[0] + 1.5, 0.05, p[2], s[0] + wide * 0.7, 14, n * 0.5); b = ring(p[0] + 1.5, 0.05, p[2], s[1] + wide * 0.7, 14, n * 0.5);
        for (i = 0; i < 14; i++) if ((i + n) % 4) m.face([a[i], a[(i + 1) % 14], b[(i + 1) % 14], b[i]], mix(WATER, FOAM, 0.9 - 0.3 * n), { out: [p[0], -1, p[2]] });
      });
      for (k = -1; k < 18; k++) { p = at(0.965 - k * 0.0515, -0.74, -HALF - 0.95); beam(m, [p[0] - 0.62, p[1], p[2]], [p[0] + 0.62, p[1], p[2]], 1.25, 0.12, tint(PLANK, k % 2 ? 0.86 : 0.94)); W.grid.push([p[0], p[2], p[1] + 0.12, 0.95]); if (k % 3 === 0) m.column(p[0], p[2] - 0.55, -1.2, p[1], 0.1, WOOD, { n: 4 }); }
      for (k = 0; k < 5; k++) beam(m, [x0 + 14.6, 0.46, z0 + 0.1 + k * 1.2], [x0 + 25.2, 0.46, z0 + 0.1 + k * 1.2], 1.1, 0.14, tint(PLANK, k % 2 ? 0.9 : 1));
      for (i = 0; i < 6; i++) for (j = 0; j < 3; j++) { W.grid.push([x0 + 15.4 + i * 1.85, z0 + 0.4 + j * 2.1, 0.6, 1.5]); if (i % 5 === 0 && j !== 1) m.column(x0 + 15.0 + i * 1.95, z0 + 0.1 + j * 2.4, -1.2, 0.46, 0.14, WOOD, { n: 4 }); }
      [[26.0, 2.5, 1.3, 2.2], [19.6, 6.5, 3.4, 1.3]].forEach(function (q) { beam(m, [x0 + q[0] - q[2] / 2, 0.16, z0 + q[1]], [x0 + q[0] + q[2] / 2, 0.16, z0 + q[1]], q[3], 0.14, tint(PLANK, 0.92)); for (i = -1; i <= 1; i++) W.grid.push([x0 + q[0] + i * Math.max(0, q[2] / 2 - 0.65), z0 + q[1] + i * Math.max(0, q[3] / 2 - 0.65), 0.3, 0.8]); });
      var cx = x0 + 21.2, cz = z0 + 2.5;
      [[0.6, 0.74, 2.75, 2.95], [0.74, 0.96, 1.8, 2.1], [0.96, 1.2, 0.95, 1.25]].forEach(function (t, n) { m.column(cx, cz, t[0], t[1], t[2], tint(rgb("#6f6556"), 1 + n * 0.08), { n: 11, turn: n * 0.5, foot: t[3], dark: 0.6 }); });
      function lump(p, r, col, glow, turn) { m.column(p[0], p[2], p[1], p[1] + r * 1.05, r * 0.72, col, { n: 6, turn: turn, foot: r, glow: glow, lidGlow: Math.min(1, glow * 1.5) }); }
      W.ore = [];
      function piece(kind, q, p, r) { var t = { kind: kind, q: q, x: p[0], z: p[2], r: Math.max(r * 1.3, 0.26), y0: p[1] - 0.1, y1: p[1] + r * 1.2 + 0.1 }; W.things.push(t); W.ore.push(t); }
      d.ideas.forEach(function (q) {
        var r = 0.35 * Math.sqrt(q.place + 0.35), t = q.place * 2.39996, R = 0.29 + 0.05 * Math.sin(q.place * 1.7), p = [cx + r * Math.cos(t), r < 0.9 ? 1.18 : r < 1.72 ? 0.94 : 0.72, cz + r * Math.sin(t)], lit = q.look === "lit";
        lump(p, R, lit ? LIT : q.look === "dull" ? DULL : tint(GOLD, 0.92 + 0.12 * (q.place % 3 / 2)), lit ? 0.9 : q.look === "dull" ? 0 : 0.28, t);
        if (q.look !== "dull") W.dots.push([p[0], p[1] + 0.25, p[2], 4, rnd(), 1, lit ? 3.0 : 1.3, rgb("#ffd45e"), lit ? 0.8 : 0.3]);
        piece("idea", q, p, R);
      });
      d.today.forEach(function (q, i) {
        var b = 1 + (i * 5 + 2) % (bars - 2), row = Math.floor(i / (bars - 2)) % 3, p = at((b * BAR - 0.36) / long, 0.36, [-0.42, 0.44, 0.02][row] + 0.16 * Math.sin(i * 2.1));
        lump(p, 0.19, GOLD, 0.4, i);
        W.dots.push([p[0], p[1] + 0.2, p[2], 4, rnd(), 1, 1.7, rgb("#ffd45e"), 0.6]);
        piece("fleck", q, p, 0.19);
      });
      d.opened.forEach(function (q, i) {
        var p = at(((3 + i * 4) % (bars - 2) * BAR + BAR - 0.62) / long, 0.32, i % 2 ? 0.3 : -0.12);
        lump(p, 0.40, GOLD, 0.5, i + 1); lump([p[0] + 0.24, p[1], p[2] + 0.22], 0.26, GOLD, 0.5, i);
        W.dots.push([p[0], p[1] + 0.3, p[2], 4, rnd(), 1, 3.4, rgb("#ffd45e"), 0.7]);
        piece("fleck", { bucket: q.name, to: q.id }, p, 0.42);
      });
      var few = W.phone ? 0.5 : 1;
      [[5, busy ? 40 : 10, 0.050, 0.30, "#e9f1ee", 0.75, 0.46], [6, busy ? 22 : 6, 0.030, 0.17, "#7d766a", 1, 0.30], [7, Math.min(6, d.today.length), 0.026, 0.13, "#ffc93c", 1, 0.32]].forEach(function (q) {
        for (i = 0; i < Math.ceil(q[1] * (q[0] === 7 ? 1 : few)); i++) W.dots.push([0, q[6] + 0.05 * rnd(), (rnd() * 2 - 1) * (wide - 0.12), q[0], rnd(), q[2] * (0.75 + 0.5 * rnd()) * (busy ? 1 : 0.45), q[3] * (0.7 + 0.7 * rnd()), rgb(i % 3 === 2 && q[0] === 6 ? "#a2988a" : q[4]), q[5]]);
      });
      W.things.push({ kind: "mine", d: d, first: true, x: hx + 1, z: hz + 1, r: 14, y0: 0, y1: 10 }, { kind: "mine", d: d, x: x0 + 4, z: z0 + 7, r: 13, box: [x0 + A[0] - 3, x0 + B[0] + 0.4, 0, 8.4, z0 + A[2] - HALF - 0.3, z0 + A[2] + HALF + 0.3] },
        { kind: "mine", d: d, x: cx, z: cz, r: 3, y0: 0, y1: 1.5 });
    }
    var STUDIO = { a: 8.8, back: -7.6, front: 4.4, w: 7.2, low: 4.5, high: 12.6, door: 1.6, floor: 0.6, top: 15.9 };
    var SCREEN_VS = "attribute vec3 a_pos; attribute vec2 a_uv; uniform mat4 u_vp; uniform float u_rise; varying vec3 v_w; varying vec2 v_uv; void main() { vec3 w = a_pos; float up = smoothstep(0.0, 1.0, u_rise * 3.4 - length(w.xz) * 0.0044); w.y = w.y * up - (1.0 - up) * 3.0; v_w = w; v_uv = a_uv; gl_Position = u_vp * vec4(w, 1.0); }";
    var SCREEN_FS = HEAD + "\nuniform sampler2D u_air; varying vec3 v_w; varying vec2 v_uv; void main() { vec3 d = v_w - u_eye; float t = length(d); vec3 c = texture2D(u_air, v_uv).rgb * mix(1.0, 0.90, u_night); gl_FragColor = vec4(mix(c, mist(), fogged(t) * 0.6) * paper().rgb, 1.0); }";
    function studio(m, mid) {
      var X = LANDS.studio[0], Z = LANDS.studio[1], S = STUDIO, i, j, k, rnd = seeded(23), PALE = rgb("#efe7d6"), INK = rgb("#17383a"), DEEP = rgb("#2c5f60"), TIDE = rgb("#4f8381"), FOAM = rgb("#f6f2e6"), WARM = rgb("#ffd9a0"), PLUM = rgb("#8d4c70");
      function P(x, y, z) { return [X + x, y, Z + z]; }
      for (j = -3; j <= 5; j++) for (i = -4; i <= 3; i++) {
        var px = (i + (Math.abs(j) % 2) / 2 + 0.25) * 3.12, pz = j * 2.7 + 0.8, tone = 0.90 + 0.14 * rnd();
        m.column(X + px, Z + pz, -1.4, S.floor, 1.8, tint(rgb("#8f8a7c"), tone), { turn: Math.PI / 6, lid: tint(rgb("#c3bba6"), tone), dark: 0.35 });
        W.grid.push([X + px, Z + pz, S.floor, 2.0]);
      }
      var L = [[-7.6, 0.4], [-6.3, 4.7], [-3.8, 9.3], [-0.6, 12.9], [2.7, 15.1], [5.2, 15.5], [7.0, 14.4], [7.5, 12.9]], N = W.phone ? 6 : 10, side = 9.0;
      function on(n, q) {
        var a = L[Math.max(0, q - 1)], b = L[Math.min(L.length - 1, q + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, o = n % 2 ? 0.55 : 0;
        return P(-side + 2 * side * n / N, L[q][1] + dz / l * o, L[q][0] - dy / l * o);
      }
      for (k = 0; k < N; k++) for (j = 0; j < L.length - 1; j++) {
        var foam = j >= L.length - 3, c = foam ? (k % 2 ? FOAM : tint(FOAM, 0.93)) : k % 2 ? mix(TIDE, FOAM, 0.05 * j) : mix(DEEP, TIDE, 0.12 * j);
        m.face([on(k, j), on(k + 1, j), on(k + 1, j + 1), on(k, j + 1)], c, { out: P(0, 6, 1), thin: 0.3, shade: [0.72 + 0.04 * j, 0.72 + 0.04 * j, 0.76 + 0.04 * j, 0.76 + 0.04 * j] });
      }
      for (k = 0; k < N; k++) m.face([on(k, L.length - 1), on(k + 1, L.length - 1), P(-side + 2 * side * (k + 1) / N, 13.0, S.front), P(-side + 2 * side * k / N, 13.0, S.front)], k % 2 ? tint(DEEP, 0.75) : tint(DEEP, 0.9), { shade: 0.55 });
      [-1, 1].forEach(function (s) {
        var A = [P(s * S.a, 0.3, S.back + 0.2), P(s * S.a, 4.6, -6.2), P(s * S.a, 9.1, -3.8), P(s * S.a, 12.6, -0.6), P(s * S.a, 13.0, S.front), P(s * S.a, 0.3, S.front)];
        m.face(A, INK, { out: P(0, 6, -1), shade: [0.5, 0.75, 0.9, 1, 1, 0.5] });
        [[-3.4, 2.2, 3.2], [-1.4, 2.2, 5.4], [0.6, 2.2, 7.6], [2.6, 2.2, 8.6]].forEach(function (q) { m.face([P(s * (S.a + 0.04), q[1], q[0] - 0.22), P(s * (S.a + 0.04), q[1], q[0] + 0.22), P(s * (S.a + 0.04), q[1] + q[2] - 0.4, q[0] + 0.22), P(s * (S.a + 0.04), q[1] + q[2], q[0]), P(s * (S.a + 0.04), q[1] + q[2] - 0.4, q[0] - 0.22)], WARM, { out: P(0, 5, 0), glow: 0.85 }); });
      });
      var f = S.front, d = S.door;
      [[-S.a, -d], [d, S.a]].forEach(function (q) { m.face([P(q[0], 0.3, f), P(q[1], 0.3, f), P(q[1], S.low - 0.35, f), P(q[0], S.low - 0.35, f)], PALE, { out: P(0, 2, 0), shade: [0.7, 0.7, 1, 1] }); });
      m.face([P(-d, 3.2, f), P(0, 3.75, f), P(d, 3.2, f), P(d, S.low - 0.35, f), P(-d, S.low - 0.35, f)], PALE, { out: P(0, 2, 0) });
      m.face([P(-d, S.floor, f - 2.6), P(d, S.floor, f - 2.6), P(d, 3.7, f - 2.6), P(-d, 3.7, f - 2.6)], WARM, { out: P(0, 2, -6), glow: 0.75 });
      [-d, d].forEach(function (x) { m.face([P(x, S.floor, f), P(x, S.floor, f - 2.6), P(x, 3.7, f - 2.6), P(x, 3.2, f)], tint(rgb("#c9a173"), 0.8), { shade: 0.8, glow: 0.18 }); });
      m.face([P(-S.a, S.low - 0.35, f + 0.02), P(S.a, S.low - 0.35, f + 0.02), P(S.a, 13.0, f + 0.02), P(-S.a, 13.0, f + 0.02)], rgb("#10272a"), { out: P(0, 6, 0) });
      [[-S.w - 0.28, -S.w, S.low - 0.28, S.high + 0.28], [S.w, S.w + 0.28, S.low - 0.28, S.high + 0.28], [-S.w, S.w, S.low - 0.28, S.low], [-S.w, S.w, S.high, S.high + 0.28]].forEach(function (q) { m.face([P(q[0], q[2], f + 0.16), P(q[1], q[2], f + 0.16), P(q[1], q[3], f + 0.16), P(q[0], q[3], f + 0.16)], PALE, { out: P(0, 6, 0) }); });
      m.column(X - 6.3, Z - 1.2, 11.5, 18.2, 0.13, rgb("#4b4740"), { n: 5 });
      var ring_ = [];
      for (i = 0; i < 18; i++) ring_.push([1.95 * Math.cos(i / 18 * 6.2832), 1.95 * Math.sin(i / 18 * 6.2832)]);
      [0.14, -0.14].forEach(function (o) { for (i = 0; i < 18; i++) { var a = ring_[i], b = ring_[(i + 1) % 18]; m.face([P(-6.3, 20.0, -1.2 + o * 2), P(-6.3 + a[0], 20.0 + a[1], -1.2 + o), P(-6.3 + b[0], 20.0 + b[1], -1.2 + o)], i % 3 ? PLUM : tint(PLUM, 1.18), { out: P(-6.3, 20.0, -1.2), glow: 0.34 }); } });
      [-8.6, 8.6].forEach(function (x) { mid.column(X + x, Z + 12.6, S.floor, 3.5, 0.07, rgb("#4b4740"), { n: 4 }); mid.column(X + x, Z + 12.6, 3.5, 4.4, 0.34, WARM, { n: 6, glow: 0.9, lidGlow: 1 }); W.dots.push([X + x, 3.95, Z + 12.6, 4, rnd(), 1, 4, WARM, 0.5]); });
      W.dots.push([X, 8.4, Z + f + 0.6, 4, 0.2, 1, 24, rgb("#cfe9e2"), 0.12]);
      var b = { t: "studio", x: X, z: Z - 1.6, a: S.a + 0.2, c: 6.0, y0: S.floor, y1: S.top, boxes: [[X - 9.1, X + 9.1, 0, 13.2, Z - 7.8, Z + 4.6], [X - 9.1, X + 9.1, 12.6, 16.1, Z - 1, Z + 7.6]] };
      W.solid.push(b);
      W.things.push({ kind: "studio", x: X, z: Z, r: 9, y0: 0, y1: S.top, b: b, box: [X - 9.1, X + 9.1, 0, 16.1, Z - 7.8, Z + 7.6] });
      var q = [[-1, S.low, 0, 1], [1, S.low, 1, 1], [1, S.high, 1, 0], [-1, S.low, 0, 1], [1, S.high, 1, 0], [-1, S.high, 0, 0]], F = new Float32Array(30);
      q.forEach(function (v, n) { F.set([X + v[0] * S.w, v[1], Z + f + 0.1, v[2], v[3]], n * 5); });
      fill("screen", F, 6);
    }
    var DAM = { half: 42, bow: 9, n: 14, thick: 3.4, rows: [[-1.6, 4.2], [3.4, 2.4], [8.4, 1.0], [13.6, 0]] };
    var DAMMED = (function () {
      var x = LANDS.dam[0], z = LANDS.dam[1], l = Math.hypot(x, z), out = [x / l, z / l], R = (DAM.half * DAM.half + DAM.bow * DAM.bow) / 2 / DAM.bow, most = Math.asin(DAM.half / R), at = [];
      for (var i = 0; i <= DAM.n; i++) { var f = most * (2 * i / DAM.n - 1); at.push([R * Math.sin(f), R * (Math.cos(f) - Math.cos(most))]); }
      return { x: x + out[0] * 11, z: z + out[1] * 11, out: out, along: [-out[1], out[0]], at: at };
    })();
    function blend(p, q, k) { return p + (q - p) * k; }
    function damP(a, y, q) { var D = DAMMED; return [D.x + D.along[0] * a + D.out[0] * q, y, D.z + D.along[1] * a + D.out[1] * q]; }
    function stands(y) { var L = DAM.rows, i = 1; while (i < L.length - 1 && y > L[i][0]) i++; return blend(L[i - 1][1], L[i][1], (y - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); }
    function onDam(a, y, off) {
      var L = DAMMED.at, i = 1;
      while (i < L.length - 1 && a > L[i][0]) i++;
      return damP(a, y, blend(L[i - 1][1], L[i][1], (a - L[i - 1][0]) / (L[i][0] - L[i - 1][0])) - stands(y) - (off || 0));
    }
    function hitDam(o, d) {
      var k = hitDam.was;
      if (k && k.o === o && k.d === d) return k.at;
      var D = DAMMED, best = null, ox = o[0] - D.x, oz = o[2] - D.z, oa = ox * D.along[0] + oz * D.along[1], oq = ox * D.out[0] + oz * D.out[1], da = d[0] * D.along[0] + d[2] * D.along[1], dq = d[0] * D.out[0] + d[2] * D.out[1];
      for (var i = 0; i < DAM.n; i++) {
        var A = D.at[i], B = D.at[i + 1], ex = B[0] - A[0], ey = B[1] - A[1], den = da * ey - dq * ex;
        if (den > -1e-9) continue;
        for (var y = 7, l, n = 0; n < 3; n++) { l = ((A[0] - oa) * ey - (A[1] - stands(clamp(y, -1.6, 13.6)) - oq) * ex) / den; y = o[1] + d[1] * l; }
        var a = oa + da * l;
        if (l > 0 && a >= A[0] - 0.01 && a <= B[0] + 0.01 && y > -1.6 && y < 14.5 && (!best || l < best.l)) best = { l: l, a: a, y: y };
      }
      hitDam.was = { o: o, d: d, at: best };
      return best;
    }
    function hitCrack(o, d, t) { var k = hitDam(o, d), g = 0.35; return k && k.a > t.on[0] - g && k.a < t.on[1] + g && k.y > t.y0 - g && k.y < t.y1 + g ? k.l - 0.3 - 0.4 / (1 + (t.on[1] - t.on[0]) * (t.y1 - t.y0)) : Infinity; }
    var GAP = { 5: 13.6, 6: 4.6, 7: 0.7, 8: 2.6, 9: 13.6 }, HOLE = 12.2;
    var FLOW = { from: DAM.bow + DAM.thick + 2, speed: 5.2, reach: 50 };
    var FLOW_VS = [
      "attribute vec3 a_pos; attribute vec4 a_way, a_col; uniform mat4 u_vp; uniform vec3 u_eye; uniform float u_time, u_flood, u_rise; varying vec4 v_c; varying vec3 v_w, v_at;",
      "float bed(float s, float a) { return 1.7 * (1.0 - smoothstep(1.0, 15.0, s)) + (0.30 * sin(s * 0.80 - u_time * 3.4 + a * 0.5) + 0.15 * sin(s * 1.70 - u_time * 5.3 - a * 1.1)) * (1.0 - smoothstep(10.0, 44.0, s)); }",
      "float wide(float s) { return 1.0 + 2.6 * smoothstep(6.0, 60.0, s); }",
      "vec3 at_(float s, float a, float y) { float q = " + FLOW.from.toFixed(2) + " - s; return vec3(" + DAMMED.x.toFixed(3) + " + " + DAMMED.along[0].toFixed(5) + " * a + " + DAMMED.out[0].toFixed(5) + " * q, u_flood + y, " + DAMMED.z.toFixed(3) + " + " + DAMMED.along[1].toFixed(5) + " * a + " + DAMMED.out[1].toFixed(5) + " * q); }",
      "void main() {",
      "  float k = a_way.x, t, a, s, y, al = a_col.a; v_at = vec3(0.0, 0.0, a_pos.z);",
      "  if (k < 0.5) { s = a_pos.y; a = 0.8 + a_pos.x * 7.4 * wide(s); y = bed(s, a) + 0.05; al *= smoothstep(0.0, 2.5, s) * (1.0 - smoothstep(12.0, 40.0, s)); v_at = vec3(a_pos.x * 9.0, s - u_time * " + FLOW.speed.toFixed(1) + ", -1.0); }",
      "  else if (k < 1.5) { t = fract(a_way.y + u_time * " + FLOW.speed.toFixed(1) + " / a_way.w); s = 1.5 + t * a_way.w + a_pos.y * (0.7 + 0.8 * t); a = 0.8 + a_way.z * wide(s) + a_pos.x * (0.8 + 0.9 * t); y = bed(s, a) + 0.12; al *= smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.50, 1.0, t)); }",
      "  else if (k < 2.5) { t = u_time * a_way.w + a_way.y * 6.283; float up = abs(sin(t)), big = 0.55 + 0.6 * up; s = 5.0 + 3.6 * fract(a_way.y * 7.3) + a_pos.y * big + 0.8 * cos(t * 0.7); a = 0.8 + a_way.z + a_pos.x * big; y = bed(s, a) + 0.95 * up; al *= 0.35 + 0.65 * up; }",
      "  else {",
      "    t = fract(a_way.y + u_time * 0.15); float r = 0.8 + 9.0 * t + a_pos.y * length(u_eye - at_(a_way.w, a_way.z, 0.0)) * 0.0018 * (1.15 - 0.6 * t) * (0.75 + 0.45 * sin(a_pos.x * 3.0 + a_way.y * 20.0)); r *= 1.0 + 0.035 * sin(a_pos.x * 5.0 + a_way.z);",
      "    s = a_way.w + sin(a_pos.x) * r; a = a_way.z + cos(a_pos.x) * r; y = 0.10; al *= smoothstep(0.0, 0.08, t) * (1.0 - t * t); v_at.z = 2.0;",
      "  }",
      "  v_w = at_(s, a, y);",
      "  v_c = vec4(a_col.rgb, al * smoothstep(0.9, 1.0, u_rise) * smoothstep(0.3, 1.2, u_flood)); gl_Position = u_vp * vec4(v_w, 1.0);",
      "}"].join("\n").replace(/\+ -/g, "- ");
    var FLOW_FS = HEAD + "\n" + [
      "uniform float u_lit; varying vec4 v_c; varying vec3 v_w, v_at;",
      "void main() {",
      "  float t = length(v_w - u_eye), ink; vec4 page = paper();",
      "  if (v_at.z < 0.0) ink = hatch(v_at.xy, vec2(0.17, 0.0), 8.0).x * 0.8; else if (v_at.z > 1.5) ink = 1.0; else ink = (1.0 - smoothstep(u_px * 0.5, u_px * 1.8, v_at.z / max(fwidth(v_at.z), 1e-5))) * 0.8 * exp(-t * 0.006);",
      "  vec3 c = mix(v_c.rgb * mix(vec3(1.0), u_page * 1.45, u_night) * mix(u_lit, 1.0, 0.5), u_pen, ink);",
      "  gl_FragColor = vec4(mix(c, mist(), fogged(t) * 0.55) * page.rgb, 1.0) * v_c.a;",
      "}"].join("\n");
    function flow(burst) {
      var V = [], rnd = seeded(61), few = W.phone, WHITE = rgb("#f6f2e6"), PALE = rgb("#dfe6e0"), i, j, k;
      function one(p, way, col, al) { V.push([p, way, col, al]); }
      function scrap(way, r0, r1, n, col, al) {
        var rim = [], turn = rnd() * 6.2832;
        for (i = 0; i < n; i++) { var w = turn + i / n * 6.2832, r = 0.72 + 0.5 * rnd(); rim.push([Math.cos(w) * r0 * r, Math.sin(w) * r1 * r, 0]); }
        for (i = 0; i < n; i++) { one([0, 0, 1], way, col, al); one(rim[i], way, col, al); one(rim[(i + 1) % n], way, col, al); }
      }
      if (burst) {
        var across = few ? 4 : 8, down = few ? 8 : 16, turn_ = few ? 20 : 36;
        for (i = 0; i < across; i++) for (j = 0; j < down; j++) {
          var x0 = i / across * 2 - 1, x1 = (i + 1) / across * 2 - 1, s0 = 40 * Math.pow(j / down, 1.4), s1 = 40 * Math.pow((j + 1) / down, 1.4);
          [[x0, s0], [x1, s0], [x1, s1], [x0, s0], [x1, s1], [x0, s1]].forEach(function (q) { one([q[0], q[1], 0], [0, 0, 0, 0], PALE, 0.86 * (1 - 0.7 * Math.pow(Math.abs(q[0]), 6))); });
        }
        for (k = 0; k < (few ? 6 : 11); k++) for (j = 0; j < (few ? 3 : 5); j++) scrap([1, (j + 0.5 * rnd()) / (few ? 3 : 5) + k * 0.37, (k / (few ? 5 : 10) * 2 - 1) * 6.6, 32 + 18 * rnd()], 0.42 + 0.34 * rnd(), 0.9 + 0.7 * rnd(), 5 + k % 3, WHITE, 0.97);
        for (k = 0; k < (few ? 5 : 12); k++) scrap([2, rnd(), (k / (few ? 4 : 11) * 2 - 1) * 6.4, 1.6 + 1.4 * rnd()], 0.85 + 0.5 * rnd(), 0.75 + 0.4 * rnd(), 6, WHITE, 0.95);
        [[-8, 17], [8, 15], [-1, 24], [13, 28], [-15, 27]].slice(0, few ? 3 : 5).forEach(function (q, n) {
          for (k = 0; k < 3; k++) for (i = 0; i < turn_; i++) { var a0 = i / turn_ * 6.2832, a1 = (i + 1) / turn_ * 6.2832, way = [3, n * 0.29 + k / 3, q[0], q[1]]; if ((i + n + 4 * k) % 13 < 11) [[a0, -1, 0], [a1, -1, 0], [a1, 1, 0], [a0, -1, 0], [a1, 1, 0], [a0, 1, 0]].forEach(function (p) { one(p, way, WHITE, 0.85); }); }
        });
      }
      var F = new Float32Array(V.length * 8), C = new Uint8Array(F.buffer);
      V.forEach(function (v, i) { F.set(v[0].concat(v[1]), i * 8); C.set(v[2].concat(Math.round(255 * v[3])), i * 32 + 28); });
      fill("flow", F, V.length);
    }
    function pour(common, only) {
      var c = W.view, gl = W.gl;
      if (!W.n.flow || (DAMMED.x - c.x) * Math.sin(c.yaw) - (DAMMED.z - c.z) * Math.cos(c.yaw) < -FLOW.reach) return;
      common(W.prog.flow);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, W.buf.flow);
      only(3);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 32, 28);
      gl.drawArrays(gl.TRIANGLES, 0, W.n.flow);
    }
    function flooded(moving, dt) {
      var k = ((W.d && W.d.dam) || {}).lake, to = (k && k.flood_m) || 0, want = to && moving && k.state === "broken" ? to * ease((W.t - SAILS) / LEG) : to;
      return moving && W.t > 1 ? W.flood + clamp(want - W.flood, -0.5 * dt, 0.5 * dt) : want;
    }
    function gauge(m, a, k, in_) {
      function on(a0, a1, y0, y1, off, col, glow) {
        DAM.rows.slice(1).forEach(function (r, i) { var lo = Math.max(y0, DAM.rows[i][0]), hi = Math.min(y1, r[0]); if (hi > lo) m.face([onDam(a + a0, lo, off), onDam(a + a1, lo, off), onDam(a + a1, hi, off), onDam(a + a0, hi, off)], col, { out: in_, glow: glow }); });
      }
      on(-2.0, 2.0, 0.1, DAM.rows[3][0] - 0.1, 0.35, rgb("#f1ead9"), 0.04); on(-0.75, 0.75, 0.4, DAM.rows[3][0] - 0.3, 0.42, rgb("#3a4348"));
      if (k.y > 0.6 && k.state === "whole") on(-0.75, 0.75, 0.4, Math.min(k.y, DAM.rows[3][0] - 0.3), 0.48, rgb("#2f8fd0"), 0.3);
      k.marks.forEach(function (q, i) { for (var j = 0; j <= i; j++) [-1, 1].forEach(function (s) { on(s > 0 ? 0.8 : -1.95, s > 0 ? 1.95 : -0.8, q.y - 0.42 - j * 0.42, q.y - 0.22 - j * 0.42, 0.44, rgb(["#23262b", "#c9711c", "#c8322c"][i])); }); });
      if (a > 0) k.marks.forEach(function (q) { var p = onDam(a + 3.6, q.y, 1); W.lines.push({ at: [p[0], q.y - 6.6, p[2]], name: q.name.charAt(0).toUpperCase() + q.name.slice(1), says: "", far: 85 }); });
    }
    function dam(m, d) {
      if (!d) { W.n.flow = 0; return; }
      var lake = d.lake || { y: 8.5, state: "whole", marks: [] }, burst = lake.state !== "whole", cut = function (n) { return burst && GAP[n] !== undefined ? GAP[n] : DAM.rows[3][0]; };
      var L = DAM.rows, F = DAMMED.at, rnd = seeded(61), i, j, k, top = L[L.length - 1][0], WALL = rgb("#c6baa1"), DARK = rgb("#857a65"), RIB = rgb("#a3967d"), WALK = rgb("#ddd3bc"), ROCK = rgb("#87929b"), CRAG = rgb("#747f89"), in_ = damP(0, 6, 30), out_ = damP(0, 6, -60);
      function P(n, y, q) { return damP(F[n][0], y, F[n][1] + q); }
      for (i = 0; i < DAM.n; i++) {
        for (j = 0; j < L.length - 1; j++) {
          var lo = L[j], hi = L[j + 1], tone = (i % 2 ? 0.97 : 1.03) * (0.97 + 0.06 * rnd());
          var y0_ = Math.min(cut(i), hi[0]), y1_ = Math.min(cut(i + 1), hi[0]);
          if (y0_ <= lo[0] && y1_ <= lo[0]) continue;
          m.face([P(i, Math.min(y0_, lo[0]), -stands(Math.min(y0_, lo[0]))), P(i + 1, Math.min(y1_, lo[0]), -stands(Math.min(y1_, lo[0]))), P(i + 1, y1_, -stands(y1_)), P(i, y0_, -stands(y0_))], tint(j ? WALL : mix(DARK, WALL, 0.45), tone), { out: in_, shade: [0.72 + 0.1 * j, 0.72 + 0.1 * j, 0.82 + 0.09 * j, 0.82 + 0.09 * j] });
        }
        var c0 = cut(i), c1 = cut(i + 1);
        if (c0 < top || c1 < top) {
          m.face([P(i, c0, -stands(c0)), P(i + 1, c1, -stands(c1)), P(i + 1, c1, DAM.thick), P(i, c0, DAM.thick)], tint(DARK, i % 2 ? 1.1 : 1.25), { out: damP(0, -20, 0) });
          m.face([P(i, -1.6, DAM.thick), P(i + 1, -1.6, DAM.thick), P(i + 1, c1, DAM.thick), P(i, c0, DAM.thick)], DARK, { out: out_, shade: 0.7 });
          continue;
        }
        m.face([P(i, top, 0), P(i + 1, top, 0), P(i + 1, top, DAM.thick), P(i, top, DAM.thick)], tint(WALK, i % 2 ? 0.96 : 1.02), { out: damP(0, 0, 0) });
        [[0, 0.32], [DAM.thick - 0.32, DAM.thick]].forEach(function (q) {
          m.face([P(i, top, q[0]), P(i + 1, top, q[0]), P(i + 1, top + 0.95, q[0]), P(i, top + 0.95, q[0])], WALK, { out: in_ }); m.face([P(i, top, q[1]), P(i + 1, top, q[1]), P(i + 1, top + 0.95, q[1]), P(i, top + 0.95, q[1])], WALK, { out: out_, shade: 0.8 });
          m.face([P(i, top + 0.95, q[0]), P(i + 1, top + 0.95, q[0]), P(i + 1, top + 0.95, q[1]), P(i, top + 0.95, q[1])], tint(WALK, 1.08), { out: damP(0, 0, 0) });
        });
        m.face([P(i, -0.6, DAM.thick), P(i + 1, -0.6, DAM.thick), P(i + 1, top, DAM.thick), P(i, top, DAM.thick)], DARK, { out: out_, shade: 0.7 });
        var c = [P(i, 0, -3), P(i + 1, 0, -3), P(i, 0, DAM.thick), P(i + 1, 0, DAM.thick)], X = c.map(function (q) { return q[0]; }), Z = c.map(function (q) { return q[2]; }), x0 = Math.min.apply(null, X), x1 = Math.max.apply(null, X), z0 = Math.min.apply(null, Z), z1 = Math.max.apply(null, Z);
        if (!burst || (cut(i) > 4 && cut(i + 1) > 4)) W.solid.push({ t: "dam", x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: (x1 - x0) / 2, c: (z1 - z0) / 2, y0: 0, y1: top + 1, boxes: [[x0, x1, 0, top + 0.9, z0, z1]] });
      }
      var parts = d.kinds.length, wide = d.wide, left = -parts * wide / 2;
      for (k = 0; k <= parts; k++) {
        var a = left + k * wide;
        if (burst && Math.abs(a) < HOLE) continue;
        for (j = 0; j < L.length - 1; j++) {
          var y0 = L[j][0], y1 = L[j + 1][0], A = [onDam(a - 0.45, y0, 0.55), onDam(a + 0.45, y0, 0.55), onDam(a + 0.45, y1, 0.55), onDam(a - 0.45, y1, 0.55)], B = [onDam(a - 0.45, y0, -0.1), onDam(a + 0.45, y0, -0.1), onDam(a + 0.45, y1, -0.1), onDam(a - 0.45, y1, -0.1)], mid_ = onDam(a, (y0 + y1) / 2, -0.4);
          m.face(A, RIB, { out: mid_, shade: [0.75 + 0.08 * j, 0.75 + 0.08 * j, 0.84 + 0.08 * j, 0.84 + 0.08 * j] }); m.face([B[0], A[0], A[3], B[3]], RIB, { out: mid_, shade: 0.7 }); m.face([A[1], B[1], B[2], A[2]], RIB, { out: mid_, shade: 0.9 });
        }
      }
      [-1, 1].forEach(function (s) {
        [[48, 3, 10.5, 7.5, 17.5, 0], [53, 11, 12, 6, 20.5, 1], [51, -7, 9, 5, 10.5, 0.4]].forEach(function (q, n) { var p = damP(s * q[0], 0, q[1]); m.column(p[0], p[2], -2, q[4] + s, q[3], tint(n % 2 ? CRAG : ROCK, 0.96 + 0.08 * rnd()), { n: 7, foot: q[2], turn: q[5] + s, tilt: [1.3 * s, 0.9], lid: tint(ROCK, 1.12) }); W.rocks.push({ x: p[0], z: p[2], n: 7, foot: q[2], r: q[3], y0: -2, y1: q[4] + s, turn: q[5] + s, tilt: [1.3 * s, 0.9] }); });
        var p = damP(s * 11.2, 0, F[DAM.n / 2][1] + DAM.thick + 2.2); m.column(p[0], p[2], 6, 17.2, 1.7, WALL, { n: 8, open: true }); m.column(p[0], p[2], 17.2, 19.6, 0.12, rgb("#5f7f80"), { n: 8, foot: 2.3 });
      });
      [left - 4.4, -left + 4.4].forEach(function (a) { gauge(m, a, lake, in_); });
      var shore = [], mid = damP(0, lake.y, DAM.bow + DAM.thick + 9), WATER = rgb("#48757c"), WHITE = rgb("#e6efec");
      for (i = 0; i < 40 && !burst && lake.y > 0.6; i++) {
        var w = i / 40 * 2 * Math.PI, u = [Math.cos(w), Math.sin(w)], far = 3, hit = false;
        for (; far < 70 && !hit; far += 0.5) {
          var X_ = mid[0] + u[0] * far, Z_ = mid[2] + u[1] * far, dx = X_ - DAMMED.x, dz = Z_ - DAMMED.z, back = dx * DAMMED.out[0] + dz * DAMMED.out[1], al = dx * DAMMED.along[0] + dz * DAMMED.along[1], g = W.land && W.land.at(X_, Z_);
          hit = (isNum(g) && g > lake.y + 0.5) || back < DAM.thick * 0.7 + DAM.bow * Math.max(0, 1 - al * al / DAM.half / DAM.half);
        }
        shore.push([mid[0] + u[0] * far, lake.y, mid[2] + u[1] * far]);
        if (!hit) W.dry = (W.dry || 0) + 1;
      }
      shore.forEach(function (q, n) { m.face([mid, q, shore[(n + 1) % shore.length]], tint(WATER, 0.94 + 0.12 * rnd()), { out: [mid[0], 0, mid[2]], glow: 0.04 }); });
      if (!burst && lake.mark === "spilling") for (k = 0; k <= parts; k++) {
        var a_ = left + k * wide, S = [[top + 1.05, -1.6], [top + 1.1, 0.35], [9.2, 1.0], [4.0, 1.3], [0.15, 2.4]];
        for (j = 0; j < 4; j++) { var w0 = 0.95 + 0.14 * j, q0 = S[j], q1 = S[j + 1], at_ = function (a, y, off) { return onDam(a, Math.min(y, top), off).map(function (v, i) { return i === 1 ? y : v; }); }; m.face([at_(a_ - w0, q0[0], q0[1]), at_(a_ + w0, q0[0], q0[1]), at_(a_ + w0 + 0.14, q1[0], q1[1]), at_(a_ - w0 - 0.14, q1[0], q1[1])], tint(WHITE, j % 2 ? 0.93 : 1), { out: j ? in_ : damP(0, 0, 0), glow: 0.1, thin: 0.3 }); }
        var pool = onDam(a_, 0.05, 3.0); m.face(ring(pool[0], 0.09, pool[2], 2.6, 9, rnd()), WHITE, { out: [pool[0], -5, pool[2]], glow: 0.1 });
      }
      flow(burst);
      if (burst) {
        [[-9, 9, 2.0, 3.4], [-3.5, 15, 2.6, 3.0], [4.5, 11, 2.3, 4.3], [9.5, 19, 1.7, 3.1], [0.5, 25, 1.5, 2.9], [-8, 24, 1.3, 2.7]].forEach(function (q, n) { var p = damP(q[0], 0, DAM.bow - q[1]); m.column(p[0], p[2], -1.8, q[3], q[2], tint(n % 2 ? WALL : RIB, 0.95 + 0.1 * rnd()), { n: 4 + n % 3, turn: n * 0.7, tilt: [0.5, -0.4] }); });
      }
      var TORN = rgb("#e9e0cc"), NEW = rgb("#1c1815"), OLD = rgb("#6d6352"), FRESH = rgb("#f6eedb"), AGED = rgb("#c9bfa9"), TAPE = rgb("#c08f52"), FOAM = rgb("#e6efec"), at = {};
      d.kinds.forEach(function (q, n) { at[q.key] = left + n * wide; });
      W.things.push({ kind: "dam", d: d, x: damP(0, 0, 0)[0], z: damP(0, 0, 0)[2], r: 30, y0: 0, y1: top + 1, b: null });
      d.rows.slice().reverse().forEach(function (q, n) {
        var x = at[q.kind] + q.at[0], y = 1.6 + q.at[1], w = q.at[2], h_ = q.at[3], r = seeded(code(q.id)), lift = 0.05 + n * 0.0015, p = onDam(x, y), i;
        if (x !== x || (burst && Math.abs(x) - w / 2 < HOLE)) return;
        var t = { kind: q.side === "repair" ? "patch" : "crack", k: q, x: p[0], z: p[2], r: w / 2, y0: y - h_ / 2, y1: y + h_ / 2, on: [x - w / 2, x + w / 2] };
        W.things.push(t);
        if (t.kind === "patch") {
          var tilt = (r() - 0.5) * 0.22, sheet = function (a0, a1, b0, b1, off, col) { m.face([[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(function (c) { return onDam(x + c[0] * Math.cos(tilt) - c[1] * Math.sin(tilt), y + c[0] * Math.sin(tilt) + c[1] * Math.cos(tilt), off); }), col, { out: in_ }); };
          sheet(-w / 2 - 0.09, w / 2 + 0.09, -h_ / 2 - 0.09, h_ / 2 + 0.09, lift + 0.05, DARK); sheet(-w / 2, w / 2, -h_ / 2, h_ / 2, lift + 0.09, q.near ? FRESH : AGED);
          [[-1, 1], [1, -1]].forEach(function (c) { var cx = c[0] * w * 0.40, cy = c[1] * h_ * 0.42; sheet(cx - w * 0.17, cx + w * 0.17, cy - 0.17, cy + 0.17, lift + 0.13, q.near ? TAPE : mix(TAPE, AGED, 0.5)); });
          return;
        }
        var N = 4 + 2 * q.weight, line = [], W0 = [0, 0.13, 0.22, 0.36, 0.55][q.weight], way = r() < 0.5 ? 1 : -1, cx_ = (r() - 0.5) * w * 0.5, down = [0];
        for (i = 0; i < N; i++) down.push(down[i] + 0.35 + r());
        for (i = 0; i <= N; i++) {
          line.push([x + cx_, y + h_ / 2 - h_ * down[i] / down[N], W0 * Math.sin(Math.PI * Math.pow((i + 0.35) / (N + 0.7), 0.7)) * (0.7 + 0.6 * r())]);
          if (r() < 0.62 || Math.abs(cx_) > w * 0.36) way = cx_ > w * 0.30 ? -1 : cx_ < -w * 0.30 ? 1 : -way;
          cx_ = clamp(cx_ + way * w * (0.10 + 0.42 * r()), -w / 2, w / 2);
        }
        var ink = q.near ? NEW : OLD, tear = function (P_, more, off, col) { for (var i = 0; i < P_.length - 1; i++) { var a = P_[i], b = P_[i + 1]; m.face([onDam(a[0] - a[2] - more, a[1], off), onDam(a[0] + a[2] + more, a[1], off), onDam(b[0] + b[2] + more, b[1], off), onDam(b[0] - b[2] - more, b[1], off)], col, { out: in_ }); } };
        tear(line, q.near ? 0.09 : 0.05, lift, TORN); tear(line, 0, lift + 0.03, ink);
        for (i = 1; i < q.weight; i++) {
          var from = line[1 + Math.floor(r() * (N - 2))], s = i % 2 ? 1 : -1, reach = Math.min(w * 0.75, 2.2), twig = [[from[0], from[1], W0 * 0.5], [from[0] + s * reach * 0.45, from[1] - 0.25 - 0.4 * r(), W0 * 0.32], [from[0] + s * reach, from[1] - 0.5 - 0.7 * r(), 0.02]];
          tear(twig, 0.05, lift, TORN); tear(twig, 0, lift + 0.03, ink);
        }
        if (q.near && !burst && q.weight > (lake.mark === "spilling" ? 0 : lake.mark === "high" ? 1 : 2)) {
          var e = line[N], ww = [0, 0.12, 0.17, 0.26, 0.42][q.weight], fall = [];
          for (i = 0; i <= 4; i++) { var yy = blend(e[1] + 0.3, 0.02, i / 4); fall.push([e[0] + 0.12 * Math.sin(i * 2.1), yy, ww * (0.7 + 0.25 * i)]); }
          for (i = 0; i < 4; i++) m.face([onDam(fall[i][0] - fall[i][2], fall[i][1], 0.2 + 0.1 * i), onDam(fall[i][0] + fall[i][2], fall[i][1], 0.2 + 0.1 * i), onDam(fall[i + 1][0] + fall[i + 1][2], fall[i + 1][1], 0.3 + 0.1 * i), onDam(fall[i + 1][0] - fall[i + 1][2], fall[i + 1][1], 0.3 + 0.1 * i)], tint(FOAM, i % 2 ? 0.94 : 1), { out: in_, glow: 0.12 });
          var f = onDam(fall[4][0], 0.05, 1.1); m.face(ring(f[0], 0.07, f[2], 1.5 + ww * 2, 9, r()), FOAM, { out: [f[0], -5, f[2]], glow: 0.1 }); m.face(ring(f[0], 0.10, f[2], 0.8 + ww * 1.5, 7, r()), tint(FOAM, 1.05), { out: [f[0], -5, f[2]], glow: 0.16 });
        }
      });
    }
    var PERCH = { floor: 2.7, k: 1.75, bird: 1.5 }, bird = { part: null, turn: 0, at: [] };
    function canary(m, rays, c) {
      bird.at = [];
      if (!c) return;
      var x = LANDS.canary[0], z = LANDS.canary[1], P = PERCH, top = P.floor + (CAGE.h + 1) * P.k;
      m.column(x, z, -1.6, 0.55, 3.0, rgb("#7f7a6d"), { n: 6, lid: rgb("#a39b87"), dark: 0.35 }); W.grid.push([x, z, 0.55, 2.9]);
      m.column(x, z, 0.55, P.floor - 0.1, 0.17, rgb("#5b4a35"), { n: 6, foot: 0.30 }); cage(m, x, P.floor, z, P.k);
      bird.at = c.rows.filter(function (r) { return r.state === c.state && (c.state === "out" || c.state === "warn"); }).map(function (r) { return W.towers.filter(function (b) { return b.t === r.ticker; })[0]; }).filter(Boolean).slice(0, c.state === "out" ? 4 : 2);
      bird.turn = bird.at.length ? Math.atan2(bird.at[0].x - x, -(bird.at[0].z - z)) : 2.6;
      bird.at.forEach(function (b) {
        var at_ = sway(b.t, b.y1), to = [b.x + at_[0], b.y1 + 1.2, b.z + at_[1]], dx = to[0] - x, dz = to[2] - z, l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l, C = rgb(c.state === "out" ? "#ff5147" : "#ffbe3d");
        ray(rays, [[x - sx * 0.10, top, z - sz * 0.10], [x + sx * 0.10, top, z + sz * 0.10], [to[0] + sx * 0.55, to[1], to[2] + sz * 0.55], [to[0] - sx * 0.55, to[1], to[2] - sz * 0.55]], C, 0.5);
        ray(rays, [[x, top - 0.10, z], [x, top + 0.10, z], [to[0], to[1] + 0.55, to[2]], [to[0], to[1] - 0.55, to[2]]], C, 0.42);
      });
      var b_ = { t: "canary", x: x, z: z, a: 0.7, c: 0.7, y0: 0, y1: top, boxes: [[x - P.k, x + P.k, P.floor - 0.2, top, z - P.k, z + P.k], [x - 0.3, x + 0.3, 0, P.floor, z - 0.3, z + 0.3]] };
      W.solid.push(b_);
      W.things.push({ kind: "canary", d: c, x: x, z: z, r: 2.2, y0: 0, y1: top, b: b_, box: [x - P.k, x + P.k, 0, top, z - P.k, z + P.k] });
    }
    function birdPose(t) {
      var P = PERCH, c = W.d.canary, x = LANDS.canary[0], z = LANDS.canary[1], y = P.floor + CAGE.perch * P.k, L = songPose(kit, bird.part, { state: c.state, t: t, turn: bird.turn, floor: -CAGE.perch * P.k / P.bird, base: kit.mPut(x, y, z, P.bird) }), k = 0.5 + 0.5 * Math.sin(t * 3.1);
      bird.at.forEach(function (b) { var r = Math.max(b.a, b.c) * (1.25 + 0.45 * k); L.push([bird.part[c.state === "out" ? "ring" : "amber"], kit.mPut(b.x, Math.max(groundAt(b.x + b.a + 1, b.z), 0) + 0.12, b.z, r, 1, r)]); });
      return L;
    }
    function onAir(common, only, now) {
      var gl = W.gl, c = W.view, X = LANDS.studio[0], Z = LANDS.studio[1] + STUDIO.front, A = W.air || (W.air = { at: -1e9, cv: null });
      if (!W.n.screen) return;
      var far = Math.hypot(X - c.x, 8 - c.y, Z - c.z), p = project(X, 8.5, Z), seen = c.z > Z && (far < 26 || (p && p[0] > -W.w * 0.4 && p[0] < W.w * 1.4 && p[1] > -W.hh * 0.4 && p[1] < W.hh * 1.4));
      gl.activeTexture(gl.TEXTURE3);
      if (!W.tex.screen) { W.tex.screen = blank(90); A.at = -1e9; }
      gl.bindTexture(gl.TEXTURE_2D, W.tex.screen);
      if (kit.air && seen && (!moves() || now - A.at > (far > 90 ? 1000 : W.phone ? 330 : 160))) {
        if (!A.cv) { A.cv = document.createElement("canvas"); A.cv.width = W.phone ? 512 : 1024; A.cv.height = A.cv.width / 2; }
        var ctx = A.cv.getContext("2d", { alpha: false });
        ctx.setTransform(A.cv.width / 1024, 0, 0, A.cv.height / 576, 0, 0);
        if (kit.air(ctx, 1024, 576)) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, A.cv);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          A.at = now;
        }
      }
      if (c.z <= Z) { gl.activeTexture(gl.TEXTURE0); return; }
      common(W.prog.screen);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, W.tex.screen);
      gl.uniform1i(W.prog.screen.u.u_air, 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, W.buf.screen);
      only(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.activeTexture(gl.TEXTURE0);
    }
    function atTheDoor(x, z, yaw) {
      var dx = Math.abs(x - LANDS.studio[0]), dz = z - LANDS.studio[1] - STUDIO.front;
      if (dx > 4 || dz > 4 || dz < -1) { W.wasIn = false; return false; }
      return !W.wasIn && dx < STUDIO.door + 0.3 && dz < 1.25 && Math.cos(yaw) > 0.5;
    }
    var BLUE = "#257de0", ORANGE = "#f47230", END = 12, DEB = "the debate";
    function views(m, v) {
      var x = LANDS.views[0], z = LANDS.views[1], n = z - END, s = z + END, rnd = seeded(19), pts = (v && v.points) || [], i, j, k, a, b;
      for (i = -7; i <= 7; i++) for (j = -1; j <= 1; j++) {
        var px = x + (j + (Math.abs(i) % 2) / 2 - 0.25) * 2.5, pz = z + i * 2.15, y = 0.5 - rnd() * 0.12;
        m.column(px, pz, -1.4, y, 1.4, rgb("#8f8a7c"), { turn: Math.PI / 6, lid: rgb("#b9b2a0"), dark: 0.35 });
        W.grid.push([px, pz, y, 1.6]);
      }
      m.column(x, n, 0.3, 4.6, 1.25, rgb(PAPER), { n: 8, foot: 1.75, dark: 0.5 });
      m.column(x, n, 4.6, 4.9, 1.6, rgb("#8a5f3a"), { n: 8 });
      for (k = 0; k < 3; k++) {
        a = ring(x, 4.9 + 1.35 * Math.sin(k * 0.5236), n, 1.35 * Math.cos(k * 0.5236), 8, 0); b = ring(x, 4.9 + 1.35 * Math.sin((k + 1) * 0.5236), n, Math.max(0.01, 1.35 * Math.cos((k + 1) * 0.5236)), 8, 0);
        for (i = 0; i < 8; i++) { j = (i + 1) % 8; m.face([a[i], a[j], b[j], b[i]], rgb(BLUE), { out: [x, 4.9, n], shade: 0.82 + 0.16 * (i % 2) }); }
      }
      m.face([[x - 0.36, 2.0, n + 1.62], [x + 0.36, 2.0, n + 1.62], [x + 0.36, 3.2, n + 1.46], [x - 0.36, 3.2, n + 1.46]], rgb("#ffe6a8"), { glow: 1, out: [x, 2, n] });
      m.column(x, s, 0.3, 1.35, 1.2, rgb("#8a5f3a"), { n: 4, turn: Math.PI / 4, lid: rgb("#a9794e") });
      m.column(x + 1.7, s + 0.5, 0.3, 5.0, 0.06, rgb("#6b6257"), { n: 4 });
      m.face([[x + 1.7, 5.0, s + 0.5], [x + 3.5, 4.6, s + 0.7], [x + 1.7, 4.1, s + 0.5]], rgb(ORANGE), { thin: 0.5 });
      for (k = 0; k < (v ? clamp(Math.round(v.his.posts / 10), 0, 12) : 0); k++) m.column(x - 1.9, s + 0.2, 0.45 + k * 0.11, 0.54 + k * 0.11, 0.55, rgb(k % 2 ? "#f5eedd" : "#ddd2ba"), { n: 4, turn: 0.785 + (rnd() - 0.5) * 0.5 });
      W.talk = [{ kind: "side", who: "site", x: x, z: n, r: 2.0, y0: 0, y1: 6.3 }, { kind: "side", who: "him", x: x, z: s, r: 1.8, y0: 0, y1: 4.8 }];
      function post(px, pz, p, col, lit, gave) {
        var hh = 0.4 + (isNum(p) ? Math.max(0.1, p * CHANCE) : 0.1), k, lo = 0.4;
        for (k = 0; lo < hh - 0.001; k++) { var hi = Math.min(hh, 0.4 + (k + 1) * 10 * CHANCE); m.column(px, pz, lo, hi, 0.42, rgb(k % 2 ? "#ddd2ba" : PAPER), { dark: 0.6 }); lo = hi; }
        m.column(px, pz, hh, hh + 0.24, 0.58, rgb(col), { glow: lit ? 0.45 : 0, lidGlow: lit ? 0.75 : 0 });
        if (gave) { m.column(px, pz, hh + 0.24, hh + 1.7, 0.045, rgb("#6b6257"), { n: 4 }); m.face([[px, hh + 1.7, pz], [px + 1.0, hh + 1.45, pz + 0.1], [px, hh + 1.1, pz]], rgb("#fbf8f0"), { thin: 0.7, glow: 0.15 }); }
        return hh + 0.24;
      }
      pts.forEach(function (p, q) {
        var pz = z + (q - (pts.length - 1) / 2) * 6.5, open = p.state === "open", l = post(x - 1.35, pz, p.site_p, BLUE, open, p.conceded === "site"), r = post(x + 1.35, pz, p.his_p, ORANGE, open, p.conceded === "him");
        if (p.state === "agreed") m.face([[x - 1.35, l + 0.03, pz - 0.22], [x + 1.35, r + 0.03, pz - 0.22], [x + 1.35, r + 0.03, pz + 0.22], [x - 1.35, l + 0.03, pz + 0.22]], rgb(PAPER), { thin: 0.6 });
        W.talk.push({ kind: "point", p: p, x: x, z: pz, r: 2.0, y0: 0, y1: Math.max(l, r) + 0.6, tops: [[x - 1.35, l, pz], [x + 1.35, r, pz]] });
      });
      W.things = W.things.concat(W.talk, [{ kind: "talk", x: x, z: z, r: 15, y0: 0, y1: 6, box: [x - 3.6, x + 3.6, 0, 0.55, z - 15.5, z + 15.5] }]);
    }
    function heard() {
      var v = W.d.debate, c = W.cam, x = LANDS.views[0], z = LANDS.views[1], far = Math.hypot(x - c.x, z - c.z), most = W.phone ? 230 : 380;
      if (!v || !v.turns.length || !W.talk || (W.fly && bare()) || far > (W.fly ? 62 : 40) || (W.fly && c.y > 45)) return null;
      function cut(s, n) { return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }
      function speaker(q) { var t = W.talk[q.who === "site" ? 0 : 1]; return { who: q.who, x: t.x, y: t.y1 - 0.4, z: t.z, lead: q.who === "site" ? "The site" : "He", text: [cut(q.text, most)] }; }
      if (!W.fly) {
        var near = W.talk.map(function (t) {
          var dx = t.x - c.x, dz = t.z - c.z, l = Math.hypot(dx, dz) || 1, off = Math.acos(clamp((dx * Math.sin(c.yaw) - dz * Math.cos(c.yaw)) / l, -1, 1));
          return [l * (1 + 2 * off), t, l > 1.6 && l < 8 && off < 0.62];
        }).filter(function (q) { return q[2]; }).sort(function (a, b) { return a[0] - b[0]; })[0], t = near && near[1];
        if (t) {
          if (t.kind === "side") { var last = v.turns.filter(function (q) { return q.who === t.who; }).pop(); return last ? Object.assign(speaker(last), { near: true }) : null; }
          return { near: true, x: t.x, y: 3.2, z: t.z, lead: t.p.about.charAt(0).toUpperCase() + t.p.about.slice(1), text: ["The site: " + cut(t.p.site, most / 2), "He: " + (t.p.him ? cut(t.p.him, most / 2) : "didn't answer it.")] };
        }
      }
      var time = v.turns.map(function (q) { return 2.5 + Math.min(q.text.length, most) / 15; }), at = moves() ? W.t % (time.reduce(function (a, b) { return a + b; }, 0) + 4) : 0;
      for (var k = 0; k < time.length; k++) { if (at < time[k]) return speaker(v.turns[k]); at -= time[k]; }
      return null;
    }
    function panned() {
      var c = W.cam, best = null;
      if (W.fly || W.go || !W.say || Math.hypot(LANDS.mine[0] - c.x, LANDS.mine[1] - c.z) > 60) return null;
      W.ore.concat(W.things.filter(function (t) { return t.kind === "find"; })).forEach(function (t) {
        var dx = t.x - c.x, dz = t.z - c.z, l = Math.hypot(dx, dz) || 1, off = Math.acos(clamp((dx * Math.sin(c.yaw) - dz * Math.cos(c.yaw)) / l, -1, 1)), far = l * (1 + 2 * off);
        if (l < (t.kind === "find" ? 5 : 3.3) && off < 0.75 && (!best || far < best.far)) best = { far: far, t: t };
      });
      var s = best && W.say(best.t);
      return s ? { near: true, low: true, x: best.t.x, y: best.t.y1 + 0.3, z: best.t.z, lead: s.title, text: s.texts.filter(Boolean).slice(0, 2) } : null;
    }
    function words() {
      var b = W.words, q = b && W.rise > 0.98 && !(him.sewn && W.d.him && him.near) ? heard() || panned() : null, p = q && project(q.x, q.y, q.z), to = edge();
      if (q && q.low && to) p = p && p[0] > 0 && p[0] < to ? p : [to / 2, W.hh];
      else if (p && (p[0] < 0 || p[0] > to || p[1] < -60 || p[1] > W.hh)) p = null;
      W.spoke = p && !q.near ? q : null;
      if (!b) return;
      b.classList.toggle("hidden", !p);
      if (!p) return;
      var key = q.lead + "|" + q.text.join("|");
      if (b.vzText !== key) { b.replaceChildren.apply(b, [h("p", null, h("b", null, q.lead))].concat(q.text.map(function (s) { return h("p", null, s); }))); b.vzText = key; b.classList.toggle("vz-w-site", q.who === "site"); b.classList.toggle("vz-w-him", q.who === "him"); }
      var wide = b.offsetWidth, tall = b.offsetHeight, top = W.phone ? 118 : 88;
      b.style.transform = "translate(" + Math.round(clamp(p[0] - wide / 2, 6, Math.max(6, to - wide - 6))) + "px," + Math.round(clamp(p[1] - tall - 10, top, Math.max(top, W.hh - tall - 8))) + "px)";
    }
    var YARD = { porch: { at: [0.8, 3.0], r: 1.9, top: 3.3, read: [0.3, 0.4], near: 2.5 }, table: { at: [-5.4, 6.6], r: 1.9, top: 3.9, read: [-5.2, 3.7], near: 2.4 }, fields: { at: [-7.8, -4.1], r: 6.6, top: 2.9, read: [0.0, -4.1], near: 2.3, box: [-13.9, -1.7, -8.8, 0.6] },
      barn: { at: [10.6, 4.4], r: 3.4, top: 6.9, read: [9.9, -1.0], near: 2.8, box: [7.5, 13.7, 1.1, 7.7] }, well: { at: [8.2, -6.4], r: 1.4, top: 4.1, read: [5.6, -5.6], near: 2.4 }, gate: { at: [0, -12.4], r: 1.9, top: 4.6, read: [0.2, -9.7], near: 2.4 }, bench: { at: [-12.6, 7.0], r: 1.6, top: 2.6, read: [-10.4, 5.4], near: 2.3 } };
    var PLOTS = [[-4.6, -6.6], [-11.0, -6.6], [-4.6, -1.6], [-11.0, -1.6]], PLOT = [5.6, 4.2], SOWN = [7, 5];
    function lies(u, v) { return 0.9 + (1 - Math.min(1, Math.hypot(u / 21, v / 15))) * 1.1; }
    function farm(m, mid) {
      var x = LANDS.farm[0], z = LANDS.farm[1], rnd = seeded(5), sown = (kit.sown && kit.sown()) || [], i, j, k, y;
      var RED = rgb("#b4543a"), DARK = rgb("#4a382c"), WOOD = rgb("#8a6a48"), PALE = rgb("#efe7d6"), SLATE = rgb("#53636b"), STONE = rgb("#a59c88"), SOIL = rgb("#6d4c35"), LIT = rgb("#ffd27a"), WATER = rgb("#6f9ea8"), LEAF = rgb("#5f8f57");
      function P(u, y, v) { return [x + u, y, z + v]; }
      function box(M, u0, u1, y0, y1, v0, v1, col, glow) { beam(M, P(u0, y0, (v0 + v1) / 2), P(u1, y0, (v0 + v1) / 2), v1 - v0, y1 - y0, col, glow); }
      for (i = -5; i <= 5; i++) for (j = -4; j <= 4; j++) {
        var px = x + (i + (Math.abs(j) % 2) / 2) * 4.3, pz = z + j * 3.75, o = Math.hypot((px - x) / 21, (pz - z) / 15);
        if (o < 1) { m.column(px, pz, -1.4, 0.9 + (1 - o) * 1.1 + rnd() * 0.2, 2.45, rgb("#6f8a55"), { turn: Math.PI / 6, lid: rgb("#93a56b"), dark: 0.35 }); W.grid.push([px, pz, 0.9 + (1 - o) * 1.1, 2.5]); }
      }
      for (i = 0; i < 9; i++) { var pv = -11.2 + i * 1.45; m.column(x + 0.2 + 0.35 * Math.sin(i * 1.9), z + pv, lies(0, pv) - 0.3, lies(0, pv) + 0.24, 0.62, tint(STONE, 0.92), { n: 6, turn: i, lid: tint(STONE, 1.08 + 0.05 * (i % 2)) }); }
      [[-14.9, 0.42], [-13.5, 0.80]].forEach(function (q, n) { m.column(x + 0.2, z + q[0], -1.4, q[1], 1.0, tint(STONE, 0.9 + 0.06 * n), { n: 6, turn: n * 0.6, lid: tint(STONE, 1.1), dark: 0.4 }); W.grid.push([x + 0.2, z + q[0], q[1], 1.05]); });
      [[14.8, -1.8, 1.3], [4.8, -10.3, 1.2], [16.2, 3.0, 1.1], [-16.6, 3.0, 1.3], [-13.9, 9.0, 1.7], [5.4, 10.8, 1.2], [-7.6, 11.0, 1.1]].forEach(function (t) { var g = lies(t[0], t[1]); m.column(x + t[0], z + t[1], g - 0.2, 3.0 * t[2], 0.22, rgb("#6b4a30"), { n: 5 }); for (k = 0; k < 3; k++) m.column(x + t[0], z + t[1], (1.9 + k * 1.1) * t[2], (3.6 + k * 1.1) * t[2], 0.03, rgb("#2f7a5c"), { n: 7, foot: (1.5 - 0.34 * k) * t[2], thin: 0.5 }); });
      m.column(x + 1, z + 6.4, 1.4, 4.4, 2.85, PALE, { n: 4, turn: 0.785 });
      m.column(x + 1, z + 6.4, 4.4, 6.9, 0.05, rgb("#d9542b"), { n: 4, turn: 0.785, foot: 3.6 });
      box(m, 2.6, 3.0, 4.6, 6.9, 7.2, 7.6, STONE);
      box(m, -1.4, 3.4, 1.4, 2.05, 2.0, 4.5, WOOD); W.grid.push([x + 1, z + 3.1, 2.05, 1.8]);
      m.face([P(-1.6, 3.5, 1.8), P(3.6, 3.5, 1.8), P(3.6, 4.35, 4.5), P(-1.6, 4.35, 4.5)], rgb("#d9542b"), { out: P(1, 2, 3), thin: 0.3 });
      [-1.2, 3.2].forEach(function (u) { box(m, u - 0.09, u + 0.09, 2.05, 3.55, 2.0, 2.18, PALE); });
      m.face([P(1.0, 2.05, 4.36), P(2.1, 2.05, 4.36), P(2.1, 3.75, 4.36), P(1.0, 3.75, 4.36)], DARK, { out: P(1, 3, 6) });
      m.face([P(-0.7, 2.75, 4.36), P(0.3, 2.75, 4.36), P(0.3, 3.6, 4.36), P(-0.7, 3.6, 4.36)], LIT, { glow: 1, out: P(1, 3, 6) });
      box(mid, -0.12, 0.12, 2.05, 2.85, 2.55, 2.75, WOOD);
      [[-0.62, 0], [0, 0.62]].forEach(function (q, n) { mid.face([P(q[0], n ? 2.86 : 3.0, 2.3), P(q[1], n ? 3.0 : 2.86, 2.3), P(q[1], n ? 3.2 : 3.06, 2.95), P(q[0], n ? 3.06 : 3.2, 2.95)], tint(PALE, 1.05), { out: P(0, 2, 2.6), glow: 0.12 });
        for (k = 0; k < 4; k++) mid.face([P(q[0] + 0.1, 3.0 + k * 0.045, 2.4 + k * 0.13), P(q[1] - 0.1, 3.0 + k * 0.045, 2.4 + k * 0.13), P(q[1] - 0.1, 3.01 + k * 0.045, 2.43 + k * 0.13), P(q[0] + 0.1, 3.01 + k * 0.045, 2.43 + k * 0.13)], tint(DARK, 1.4), { out: P(0, 2, 2.6) }); });
      for (k = 0; k < 4; k++) box(mid, 2.35 - 0.03 * k, 2.95 + 0.02 * k, 2.05 + 0.1 * k, 2.13 + 0.1 * k, 2.4, 2.85, k % 2 ? PALE : tint(rgb("#d8c39a"), 0.95));
      y = lies(-5.4, 6.6) + 0.1;
      box(m, -6.6, -4.2, y + 0.82, y + 0.94, 6.0, 7.2, WOOD);
      [[-6.4, 6.15], [-4.4, 6.15], [-6.4, 7.05], [-4.4, 7.05]].forEach(function (q) { box(mid, q[0] - 0.06, q[0] + 0.06, y - 0.2, y + 0.82, q[1] - 0.06, q[1] + 0.06, DARK); });
      [[-7.3, 5.2], [-3.5, 5.2], [-7.3, 8.0], [-3.5, 8.0]].forEach(function (q) { m.column(x + q[0], z + q[1], y - 0.3, q[1] < 6 ? 3.5 : 3.9, 0.07, WOOD, { n: 5 }); });
      for (k = 0; k < 6; k++) m.face([P(-7.4 + k * 0.67, 3.45, 5.0), P(-7.4 + (k + 1) * 0.67, 3.45, 5.0), P(-7.4 + (k + 1) * 0.67, 3.9, 8.2), P(-7.4 + k * 0.67, 3.9, 8.2)], k % 2 ? PALE : tint(RED, 1.15), { out: P(-5.4, 1, 6.6), thin: 0.35 });
      [[-6.1, 6.4, 0.3], [-5.4, 6.7, -0.2], [-4.9, 6.3, 0.15]].forEach(function (q) { mid.face([P(q[0] - 0.26, y + 0.955, q[1] - 0.2), P(q[0] + 0.24, y + 0.955, q[1] - 0.2 + q[2] * 0.4), P(q[0] + 0.2, y + 0.955, q[1] + 0.34), P(q[0] - 0.3, y + 0.955, q[1] + 0.3 - q[2] * 0.4)], tint(PALE, 1.06), { out: P(q[0], 0, q[1]) }); });
      [[-4.6, 6.9, 5], [-4.85, 7.02, 3], [-4.42, 6.62, 2]].forEach(function (q) { mid.column(x + q[0], z + q[1], y + 0.94, y + 0.94 + q[2] * 0.055, 0.11, rgb("#e0ac3a"), { n: 8, glow: 0.12 }); });
      [-6.0, -4.8].forEach(function (u) { mid.column(x + u, z + 5.4, y - 0.1, y + 0.46, 0.24, WOOD, { n: 6 }); });
      PLOTS.forEach(function (q, n) {
        var top = 1.80, u0 = q[0] - PLOT[0] / 2, v0 = q[1] - PLOT[1] / 2, all = SOWN[0] * SOWN[1], stage = sown[n] || { name: "", k: 0 }, here = Math.round(all * clamp(stage.k, 0, 1)), c;
        box(m, u0, u0 + PLOT[0], 0.5, top, v0, v0 + PLOT[1], STONE); box(m, u0 + 0.14, u0 + PLOT[0] - 0.14, top - 0.1, top + 0.05, v0 + 0.14, v0 + PLOT[1] - 0.14, SOIL);
        W.grid.push([x + q[0] - 1.3, z + q[1], top, 1.9], [x + q[0] + 1.3, z + q[1], top, 1.9]);
        for (j = 0; j < SOWN[1]; j++) m.face([P(u0 + 0.3, top + 0.06, v0 + 0.62 + j * 0.76), P(u0 + PLOT[0] - 0.3, top + 0.06, v0 + 0.62 + j * 0.76), P(u0 + PLOT[0] - 0.3, top + 0.06, v0 + 0.78 + j * 0.76), P(u0 + 0.3, top + 0.06, v0 + 0.78 + j * 0.76)], tint(SOIL, 0.66), { out: P(q[0], 0, q[1]) });
        for (c = 0; c < here; c++) crop(m, x + u0 + 0.62 + (c % SOWN[0]) * 0.73, top + 0.04, z + v0 + 0.7 + Math.floor(c / SOWN[0]) * 0.76, n, rnd());
        var pu = u0 + PLOT[0] + 0.02, pv = v0 - 0.02;
        box(m, pu - 0.09, pu + 0.09, 1.2, 3.0, pv - 0.09, pv + 0.09, WOOD);
        for (k = 0; k <= n; k++) box(mid, pu - 0.24, pu + 0.24, 2.86 - k * 0.2, 2.96 - k * 0.2, pv - 0.13, pv + 0.13, PALE);
        if (stage.name) W.plots.push([x + q[0], 2.6, z + q[1], stage.name, here >= all ? "sown" : here ? Math.round(stage.k * 100) + "% sown" : "not yet"]);
      });
      y = lies(10.6, 4.4) - 0.2;
      box(m, 7.6, 13.6, y, y + 3.3, 1.2, 7.6, RED);
      var G = [[-3.3, 3.2], [-2.3, 4.9], [0, 6.0], [2.3, 4.9], [3.3, 3.2]].map(function (q) { return [10.6 + q[0], y + q[1]]; });
      [1.2, 7.6].forEach(function (v) { m.face(G.map(function (q) { return P(clamp(q[0], 7.6, 13.6), q[1], v); }), RED, { out: P(10.6, 3, 4.4) }); });
      for (k = 0; k < 4; k++) m.face([P(G[k][0], G[k][1], 0.8), P(G[k + 1][0], G[k + 1][1], 0.8), P(G[k + 1][0], G[k + 1][1], 8.0), P(G[k][0], G[k][1], 8.0)], tint(SLATE, k % 3 ? 1.12 : 0.95), { out: P(10.6, 2, 4.4), thin: 0.15 });
      m.face([P(9.3, y, 1.17), P(11.9, y, 1.17), P(11.9, y + 2.7, 1.17), P(9.3, y + 2.7, 1.17)], tint(LIT, 0.42), { out: P(10.6, 2, 4), glow: 0.4 });
      [[9.3, 8.0], [11.9, 13.2]].forEach(function (q) {
        m.face([P(q[0], y, 1.14), P(q[1], y, 0.72), P(q[1], y + 2.7, 0.72), P(q[0], y + 2.7, 1.14)], tint(RED, 0.8), { out: P(10.6, 2, 4) });
        [[0.12, 2.58], [2.58, 0.12]].forEach(function (w) { mid.face([P(q[0], y + w[0], 1.08), P(q[0], y + w[0] + 0.16, 1.08), P(q[1], y + w[1] + 0.16, 0.66), P(q[1], y + w[1], 0.66)], PALE, { out: P(10.6, 2, 4) }); });
      });
      m.column(x + 10.6, z + 1.1, y + 3.9, y + 4.7, 0.5, LIT, { n: 4, turn: 0.785, glow: 0.6 });
      var ry = lies(7.6, -0.9) + 0.12;
      box(m, 6.9, 8.5, ry + 0.42, ry + 0.62, -1.35, -0.35, rgb("#e6a53a")); box(mid, 7.1, 7.9, ry + 0.62, ry + 1.0, -1.2, -0.5, WOOD); box(mid, 8.25, 8.35, ry + 0.62, ry + 1.35, -0.9, -0.8, DARK); mid.column(x + 8.3, z - 0.85, ry + 1.35, ry + 1.55, 0.13, SLATE, { n: 6, glow: 0.2 });
      [[7.15, -1.4], [8.25, -1.4], [7.15, -0.3], [8.25, -0.3]].forEach(function (q) { mid.face([0, 1, 2, 3, 4, 5, 6, 7].map(function (a) { return P(q[0] + 0.3 * Math.cos(a * 0.7854), ry + 0.3 + 0.3 * Math.sin(a * 0.7854), q[1]); }), DARK, {}); });
      for (k = 0; k < 3; k++) tuft(mid, x + 7.25 + k * 0.25, z - 0.85 + (k % 2) * 0.15, ry + 0.95, rnd());
      y = lies(8.2, -6.4);
      m.column(x + 8.2, z - 6.4, y - 0.4, y + 0.95, 0.95, STONE, { n: 8, lid: tint(STONE, 1.05) }); m.column(x + 8.2, z - 6.4, y + 0.9, y + 0.97, 0.68, WATER, { n: 8, lidGlow: 0.15 });
      [-0.85, 0.85].forEach(function (u) { box(m, 8.2 + u - 0.07, 8.2 + u + 0.07, y + 0.6, y + 2.45, -6.47, -6.33, WOOD); });
      box(mid, 7.3, 9.1, y + 1.95, y + 2.05, -6.45, -6.35, DARK); mid.column(x + 8.2, z - 6.4, y + 1.15, y + 1.5, 0.2, WOOD, { n: 7, open: true }); box(mid, 8.18, 8.22, y + 1.5, y + 1.95, -6.42, -6.38, PALE);
      [-1, 1].forEach(function (s) { m.face([P(6.9, y + 2.45, -6.4 + s * 1.15), P(9.5, y + 2.45, -6.4 + s * 1.15), P(9.5, y + 3.2, -6.4), P(6.9, y + 3.2, -6.4)], SLATE, { out: P(8.2, y + 1, -6.4), thin: 0.3 }); });
      y = lies(12.2, -7.3); m.column(x + 12.2, z - 7.3, y - 0.3, y + 0.16, 1.9, tint(STONE, 0.9), { n: 9, lid: tint(STONE, 0.95) }); m.column(x + 12.2, z - 7.3, y, y + 0.2, 1.6, WATER, { n: 9, lidGlow: 0.12 });
      y = lies(0, -12.4);
      [-1.7, 1.7].forEach(function (u) { m.column(x + u, z - 12.4, y - 0.6, y + 2.75, 0.2, WOOD, { n: 6, foot: 0.26 }); });
      box(m, -2.3, 2.3, y + 2.6, y + 2.82, -12.52, -12.28, WOOD); box(m, -1.15, 1.15, y + 1.95, y + 2.5, -12.46, -12.34, PALE);
      mid.face([P(-0.3, y + 2.08, -12.48), P(0, y + 2.4, -12.48), P(0.3, y + 2.42, -12.48), P(0.05, y + 2.1, -12.48)], LEAF, {}); mid.face([P(0.3, y + 2.08, -12.32), P(0, y + 2.4, -12.32), P(-0.3, y + 2.42, -12.32), P(-0.05, y + 2.1, -12.32)], LEAF, {});
      [-1, 1].forEach(function (s) {
        var was = null;
        for (k = 0; k < 6; k++) {
          var a = 0.09 + k * 0.17, u = s * 21 * 0.905 * Math.sin(a), v = -15 * 0.905 * Math.cos(a), g = lies(u, v), at = [u, g, v];
          m.column(x + u, z + v, g - 0.4, g + 1.15, 0.11, WOOD, { n: 5 });
          if (was) [0.45, 0.85].forEach(function (up) { beam(mid, P(was[0], was[1] + up, was[2]), P(at[0], at[1] + up, at[2]), 0.07, 0.11, tint(WOOD, 1.1)); });
          was = at;
        }
      });
      y = lies(-12.6, 7.0) + 0.1;
      box(m, -14.2, -11.0, y + 0.42, y + 0.52, 6.6, 7.1, WOOD); box(m, -14.2, -11.0, y + 0.75, y + 1.15, 7.12, 7.2, WOOD);
      [-13.9, -12.6, -11.3].forEach(function (u) { box(mid, u - 0.07, u + 0.07, y - 0.2, y + 1.15, 7.02, 7.16, DARK); box(mid, u - 0.07, u + 0.07, y - 0.2, y + 0.42, 6.62, 6.74, DARK); });
      m.column(x + 17, z - 6, 1, 15.6, 0.16, rgb("#f5eedd"), { n: 6, foot: 0.42 });
      W.hub = [x + 17, 15.8, z - 5.4];
      W.things.push({ kind: "farm", x: x, z: z, r: 19, y0: 0, y1: 8 }, { kind: "farm", x: x + 17, z: z - 6, r: 5, y0: 6, y1: 22 });
      (W.d.farm || []).forEach(function (q) {
        var a = YARD[q.key], b = a && a.box;
        if (!a) return;
        W.things.push({ kind: "farm", d: q, x: x + a.at[0], z: z + a.at[1], r: a.r, y0: 0.6, y1: a.top, box: b ? [x + b[0], x + b[1], 0.6, a.top, z + b[2], z + b[3]] : null });
        W.spots.push({ key: q.key, x: x + a.read[0], z: z + a.read[1], near: a.near });
      });
    }
    var CROPS = ["#6f9b52", "#7fae6a", "#5c8a4b", "#8a9a4a"];
    function crop(m, x, y, z, n, a) {
      var t = a * 6, c = rgb(CROPS[n]), i, k, tall = [0.95, 0.42, 1.15, 0.8][n], wide = [0.20, 0.34, 0.15, 0.2][n];
      for (i = 0; i < 3; i++) { k = t + i * 2.0944; m.face([[x - Math.sin(k) * 0.07, y, z + Math.cos(k) * 0.07], [x + Math.sin(k) * 0.07, y, z - Math.cos(k) * 0.07], [x + Math.cos(k) * wide, y + tall * (0.75 + 0.25 * a), z + Math.sin(k) * wide]], tint(c, 0.9 + 0.1 * i), { thin: 0.6 }); }
      if (n === 2 || n === 0) m.column(x, z, y + tall * 0.72, y + tall * (n ? 0.86 : 1.12), n ? 0.17 : 0.05, rgb(n ? "#e9b13b" : "#d9b765"), { n: 5, foot: n ? 0.10 : 0.07 });
      if (n === 3) m.column(x, z, y + tall * 0.5, y + tall * 1.15, 0.03, rgb("#a5475a"), { n: 4, foot: 0.12 });
    }
    function stopped() {
      var c = W.cam, s = W.read || (W.read = { key: null, x: 0, z: 0, at: 0 }), t = clock(), key = null, low = Infinity;
      if (!W.onplace || !W.spots.length) return;
      if (Math.hypot(c.x - s.x, c.z - s.z) > 0.3) { s.x = c.x; s.z = c.z; s.at = t; }
      if (!W.fly && !W.go) W.spots.forEach(function (q) { var l = Math.hypot(c.x - q.x, c.z - q.z) - (q.key === s.key ? 2.6 : 0); if (l < q.near && l < low) { low = l; key = q.key; } });
      if (key === s.key) return;
      if (key && moves() && t - s.at < 0.35) return;
      s.key = key;
      W.onplace(key);
    }
    function blades(m) {
      for (var k = 0; k < 3; k++) { var a = 2.0944 * k, s = Math.sin(a), c = Math.cos(a); m.face([[0, 0, 0], [s * 1.2 + c * 0.5, c * 1.2 - s * 0.5, 0], [s * 6, c * 6, 0.1], [s * 1.2, c * 1.2, 0]], rgb("#f5eedd"), { thin: 0.6 }); }
      m.column(0, 0, -0.3, 0.3, 0.3, rgb("#d9542b"));
    }
    function ray(R, p, col, al) { for (var i = 1; i < p.length - 1; i++) [p[0], p[i], p[i + 1]].forEach(function (q) { R.push([q, col, al]); }); }
    function rayFan(R, a, ends, col, a0, a1) { R.push([a, col, a0], [ends[0], col, a1], [ends[1], col, a1]); }

    function settle(m, mid, fine, rays, t, n) {
      var g = lookOf(n), all = [m, mid, fine], first = all.map(function (q) { return q.n; }), sign = [g.look, g.lit, n.long, n.short, (n.rally || {}).shine, n.d50, n.held, n.sideboard, !!(n.strikes || n.walls), n.x, n.z, W.phone].join(), had = W.kept && W.kept.at[t], b;
      tag("name", all, t);
      if (had && had.sign === sign) {
        b = had.b;
        all.forEach(function (q, i) { q.copy(W.kept.all[i], had.first[i], had.many[i]); });
      } else { b = raise(m, fine, n, g.look, { phone: W.phone, lit: g.lit, mid: mid }); b.t = t; pad(m, n, g.look, W.phone); }
      W.keep.at[t] = { sign: sign, b: b, first: first, many: all.map(function (q, i) { return q.n - first[i]; }) };
      tag(null, all);
      if (g.lit) litUp(rays, n, b);
      W.near.mid.push([n.x, n.z, first[1], mid.n - first[1]]); W.near.fine.push([n.x, n.z, first[2], fine.n - first[2]]);
      strikes(m, n);
      W.towers.push(b);
      W.things.push({ kind: "name", t: t, n: n, x: n.x, z: n.z, r: Math.min(b.a, b.c), y0: Math.min(0, b.y0), y1: b.y1, b: b });
      if (n.strikes || n.walls) W.things.push({ kind: "strikes", t: t, n: n, x: n.x, z: n.z });
      lights(t, n, b);
    }
    function ground(m, d, far) {
      var key = JSON.stringify([d.districts.map(function (q) { return [q.x, q.z, q.r]; }), d.land, W.phone]);
      if (!W.land || W.land.key !== key) { W.land = relief({ isles: d.districts, hills: (d.land || {}).hills || [], phone: W.phone }); W.land.key = key; }
      W.land.sheets.forEach(function (S) {
        if (S.far !== far) return;
        var at = m.n;
        tag("land", [m]);
        lay(m, S);
        tag(null, [m]);
        W.parts.push([at, m.n - at, S.x, S.z, S.r]); W.pieces.push([at, m.n - at, S.x, S.z, S.r]);
      });
      var at = m.n, some = W.land.pines.filter(function (p) { return (Math.hypot(p[0], p[2]) > BAY - 4) === far; });
      tag("plant", [m]);
      some.forEach(function (p) { wild(m, p, far || W.phone, W.land.at); });
      if (!far) thorns(m, W.land, W.phone);
      tag(null, [m]);
      W.parts.push([at, m.n - at, 0, 0, 400]); W.pieces.push([at, m.n - at, 0, 0, 400]);
    }
    function build() {
      var d = W.d, m = new Mesh(1 << 18), mid = new Mesh(1 << 16), fine = new Mesh(1 << 16), rays = [];
      W.built = d;
      W.keep = { all: [m, mid, fine], at: {} };
      W.things = []; W.towers = []; W.grid = []; W.dots = []; W.hub = null; W.looks = []; W.near = { mid: [], fine: [] }; W.solid = []; W.rocks = []; W.high = null; W.parts = []; W.pieces = []; W.talk = null; W.spoke = null; W.ore = []; W.spots = []; W.plots = [];
      shapes(d);
      d.districts.forEach(function (x, k_) {
        var at = m.n, here = Object.keys(d.names).filter(function (t) { return d.names[t].home === x.key; });
        tag("isle", [m]);
        island(m, x, k_);
        tag(null, [m]);
        W.things.push({ kind: "island", d: x, x: x.x, z: x.z, r: x.r });
        W.pieces.push([at, m.n - at, x.x, x.z, x.r + 2]);
        here.forEach(function (t) { var from = m.n; settle(m, mid, fine, rays, t, d.names[t]); W.pieces.push([from, m.n - from, d.names[t].x, d.names[t].z, 6.5]); });
        W.parts.push([at, m.n - at, x.x, x.z, x.r + 6]);
      });
      ground(m, d, false);
      var dug = m.n;
      mine(m, d.mine);
      [W.parts, W.pieces].forEach(function (q) { q.push([dug, m.n - dug, LANDS.mine[0], LANDS.mine[1], 40]); });
      W.parts.push([m.n, 0, 0, 0, 0]);
      road(m, rays, d.road);
      swans(m, d);
      guard(d);
      lamp(m, mid, fine, d.lamp, d.greed);
      var set = mid.n;
      river(m, mid, d.river);
      W.near.mid.push([LANDS.river[0], LANDS.river[1], set, mid.n - set]);
      views(m, d.debate);
      set = mid.n;
      studio(m, mid);
      W.near.mid.push([LANDS.studio[0], LANDS.studio[1] + 12, set, mid.n - set]);
      set = mid.n;
      tag("dull", [m, mid]);
      farm(m, mid);
      W.near.mid.push([LANDS.farm[0], LANDS.farm[1], set, mid.n - set]);
      set = mid.n;
      desk(m, mid);
      tag(null, [m, mid]);
      W.near.mid.push([LANDS.desk[0], LANDS.desk[1], set, mid.n - set]);
      W.n.casts = m.n;
      balloon(m, d.balloon);
      tag("bare", [m]); dam(m, d.dam); canary(m, rays, d.canary); tag(null, [m]);
      W.kept = W.keep;
      var b = new Mesh(), rest = W.parts.pop();
      blades(b);
      rest[1] = m.n - rest[0];
      ground(m, d, true);
      W.parts.push(rest);
      upload("world", m); upload("mid", mid); upload("fine", fine); upload("blades", b);
      if (him.sewn) upload("him", him.mesh); else if (d.him && !him.asked) sew();
      if (!W.buf.you) { var y_ = new Mesh(2048), c_ = new Mesh(2048); you.part = walker(y_); car.part = amphibian(c_); upload("you", y_); upload("car", c_); }
      if (d.canary && !W.buf.bird) { var f_ = new Mesh(2048); tag("bare", [f_]); bird.part = songbird(f_); upload("bird", f_); }
      var gl = W.gl, R = new Float32Array(rays.length * 4), C = new Uint8Array(R.buffer);
      rays.forEach(function (q, i) { R[i * 4] = q[0][0]; R[i * 4 + 1] = q[0][1]; R[i * 4 + 2] = q[0][2]; C[i * 16 + 12] = q[1][0]; C[i * 16 + 13] = q[1][1]; C[i * 16 + 14] = q[1][2]; C[i * 16 + 15] = clamp(q[2], 0, 1) * 255; });
      fill("rays", R, rays.length);
      var D = new Float32Array(W.dots.length * 8), E = new Uint8Array(D.buffer);
      W.dots.forEach(function (q, i) { D.set([q[0], q[1], q[2], q[3], q[4], q[5], q[6]], i * 8); E[i * 32 + 28] = q[7][0]; E[i * 32 + 29] = q[7][1]; E[i * 32 + 30] = q[7][2]; E[i * 32 + 31] = clamp(q[8], 0, 1) * 255; });
      fill("dots", D, W.dots.length);
      W.shaded = "";
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      tidy();
      if (him.seen) resettle();
    }
    function many(v) { return isNum(v) && v > 0 ? clamp(Math.round(6 * Math.log10(v / 1e5)), 1, W.phone ? 9 : 18) : 0; }
    function lights(t, n, b) {
      var rnd = seeded(code(t) + 3), f = n.flow, i, top = b.y1 + 0.2, at_ = sway(t, top), hot = n.alerts.length ? n.alerts[0].severity : 0;
      var out = Math.max(1.6, b.a * 0.62), lift = b.a > 3 ? heightOf(n) * 0.35 : 0;
      if (f) [["bull", 0, "#59a6ff"], ["bear", 1, "#ff6a62"]].forEach(function (q) { for (i = 0; i < many(f[q[0]]); i++) W.dots.push([n.x, Math.max(0, b.y0) + 0.3 + lift, n.z, q[1] + out / 10, rnd(), heightOf(n) + 5 - lift, 0.34, rgb(q[2]), 0.95]); });
      if (hot) {
        var s = hot > 2 ? 1.5 : 0.9;
        for (i = 0; i < 7; i++) W.dots.push([n.x + at_[0], top, n.z + at_[1], 2, rnd(), s, 1.15 * s, rgb(i % 2 ? "#ff8a2a" : "#ffc24a"), 0.75]);
        for (i = 0; i < 5; i++) W.dots.push([n.x + at_[0], top + 0.8 * s, n.z + at_[1], 3, rnd(), s, 1.3 * s, rgb("#5b5753"), 0.30]);
      }
      if (n.held) W.dots.push([n.x, b.y0 + heightOf(n) * 0.55, n.z, 4, rnd(), 1, 13 + 2 * b.a, rgb("#ffca78"), 0.34]);
    }

    var HIS = 1.55, SEAT = [-0.74, 0, 0.46], TURN = 2.47;
    var PARTS = /^(body|skirt|arm|fore|jaw|eye|brow|tie|cane|lantern|flame|boat|island|desk|main|side|things|lamp|stool|farm|sprouts)/, SET = ["island", "desk", "main", "main_screen", "side", "side_screen", "things", "lamp", "stool", "farm", "sprouts"];
    var MASK = { 0: true, 2: true, 5: true, 6: true, 13: true };
    var PACE = { walk: 2.0, wade: 1.6, boat: 5.6, hurry: 1.7 }, CALLED = 4.6, STRIDE = 0.42, NARROW = 12;
    var him = { x: LANDS.desk[0], z: LANDS.desk[1] + 7, y: 0, turn: Math.PI, v: 0, boat: false, wet: false, waded: 0, sail: 0, dock: null, soft: 0, air: false, up: 0, top: 0, hard: 0, down: 9, hang: 0, flow: 0, fade: 1, seen: false, far: 0, path: null, lost: 0, step: 0, gait: 0, look: [0, 0], beak: 0, stop: 0, wait: 2, to: null, talk: 0, thinks: false, called: false, came: false, cover: 0, near: false, point: null, raise: 0, sewn: null };
    W.him = him; W.live = live; W.meet = meet; W.steer = steer; W.ground = groundAt; W.point = pickAt; W.draw = draw; W.frame = frame; W.flooded = flooded; W.hover = hover; W.isleAt = isleAt;
    function clock() { return performance.now() / 1000; }
    function sew() {
      him.asked = true;
      fetch(kit.model, { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); }).then(function (buf) {
        var v = new DataView(buf), n = v.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), m = new Mesh(), part = {}, pal = kit.palette.map(function (c) { return c.map(function (x) { return Math.round(255 * Math.pow(x, 1 / 2.2)); }); });
        head.parts.forEach(function (p) {
          if (!PARTS.test(p[0])) return;
          var first = m.n, glow = /_screen/.test(p[0]) ? 0.55 : p[0] === "flame" ? 1 : 0, col = /_screen/.test(p[0]) ? rgb("#123a48") : null, mine = /^(body|skirt|arm|fore|jaw|eye|brow|tie|cane)/.test(p[0]);
          tag(null, [m]);
          for (var i = 0, o = 8 + n + p[1] * 16; i < p[2]; i++, o += 16) {
            var shade = v.getUint8(o + 12) / 255, ink = v.getUint8(o + 13);
            if (mine && i % 3 === 0) tag(MASK[ink] ? "bare" : "cloth", [m]);
            m.corner([v.getInt16(o, true) / 2048, v.getInt16(o + 2, true) / 2048, v.getInt16(o + 4, true) / 2048], v.getInt8(o + 8) / 127, v.getInt8(o + 9) / 127, v.getInt8(o + 10) / 127, 0.25 + 0.75 * shade * shade, col || pal[ink] || pal[0], mine && ink === 13 ? 0.7 : glow, v.getUint8(o + 14), 0.35);
          }
          part[p[0]] = { first: first, n: p[2], at: p[3] };
        });
        tag("cloth", [m]);
        [["R", -1], ["L", 1]].forEach(function (q) {
          var s = q[1], suit = pal[1], hip = [s * 0.095, 0.57, 0.01], knee = [s * 0.105, 0.30, 0.035], foot = [s * 0.105, 0.05, 0.0];
          function box(c, w, d) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { return [c[0] + k[0] * w, c[1], c[2] + k[1] * d]; }); }
          function limb(name, a, b, wa, wb, at, more) {
            var first = m.n, A = box(a, wa, wa * 1.05).map(placed), B = box(b, wb, wb * 1.05).map(placed), c = placed([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
            for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; m.face([A[i], A[j], B[j], B[i]], suit, { out: c, shade: [1, 1, 0.8, 0.8], thin: 0.3 }); }
            m.face(A, suit, { out: c }); m.face(B, suit, { out: c });
            if (more) more();
            part[name + q[0]] = { first: first, n: m.n - first, at: placed(at) };
          }
          limb("thigh", hip, knee, 0.078, 0.060, hip);
          limb("shin", knee, foot, 0.060, 0.046, knee, function () {
            var lo = [[-0.05, -0.07], [0.05, -0.07], [0.045, 0.17], [-0.045, 0.17]].map(function (k) { return placed([foot[0] + k[0], 0, k[1]]); }), hi = [[-0.045, -0.06], [0.045, -0.06], [0.03, 0.05], [-0.03, 0.05]].map(function (k) { return placed([foot[0] + k[0], 0.075, k[1]]); }), c = placed([foot[0], 0.03, 0.03]);
            for (var i = 0; i < 4; i++) { var j = (i + 1) % 4; m.face([lo[i], lo[j], hi[j], hi[i]], pal[9], { out: c, shade: 0.8 }); }
            m.face(hi, pal[9], { out: c });
          });
        });
        tag(null, [m]);
        var white = rgb("#e9ece6"), foam = m.n, a, b, k;
        for (a = 0; a < 14; a++) if (a % 5) { b = a / 14 * 6.2832; k = (a + 1) / 14 * 6.2832; m.face([[0.62 * Math.cos(b), 0.05, 0.62 * Math.sin(b)], [0.62 * Math.cos(k), 0.05, 0.62 * Math.sin(k)], [0.80 * Math.cos(k), 0.05, 0.80 * Math.sin(k)], [0.80 * Math.cos(b), 0.05, 0.80 * Math.sin(b)]], white, { out: [0, -1, 0] }); }
        part.ring = { first: foam, n: m.n - foam, at: [0, 0, 0] }; foam = m.n;
        [1, -1].forEach(function (s) { for (k = 0; k < 4; k++) { var x0 = (0.75 + k * 0.62) * s, z0 = 0.2 + k * 1.5, t = 0.22 - 0.035 * k; m.face([[x0, 0.05, z0], [x0 + 0.5 * s, 0.05, z0 + 1.2], [x0 + (0.5 + t) * s, 0.05, z0 + 1.15], [x0 + t * 1.3 * s, 0.05, z0 - 0.1]], white, { out: [0, -1, 0] }); } });
        for (k = 0; k < 3; k++) m.face([[-0.34 + 0.06 * k, 0.05, 2.6 + k * 1.5], [0.30 - 0.07 * k, 0.05, 2.75 + k * 1.5], [0.24 - 0.06 * k, 0.05, 3.35 + k * 1.5], [-0.28 + 0.05 * k, 0.05, 3.2 + k * 1.5]], white, { out: [0, -1, 0] });
        part.wake = { first: foam, n: m.n - foam, at: [0, 0, 0] };
        if (!part.cane || !part.lantern || !part.skirtR || !head.axes.reach) throw new Error("an older model of him, from this browser's store");
        him.mesh = m; him.part = part; him.axes = head.axes; him.sewn = true; him.fade = W.soft ? 1 : 0;
        if (W.gl && !W.lost && W.d) { build(); meet(); W.dirty = true; kick(); }
      }).catch(function (e) { if (window.console && console.warn) console.warn("SystemViz without the trader: " + e.message); });
    }
    function placed(p) { var c = Math.cos(TURN), s = Math.sin(TURN); return [SEAT[0] + c * p[0] + s * p[2], SEAT[1] + p[1], SEAT[2] - s * p[0] + c * p[2]]; }
    function desk(big, small) {
      if (!him.sewn) return;
      var k = HIS, c = Math.cos(0.35), s = Math.sin(0.35), x = LANDS.desk[0], z = LANDS.desk[1], y = 0.62;
      SET.forEach(function (name) {
        var p = him.part[name], M = him.mesh, m = /^(island|desk|main)$/.test(name) ? big : small;
        for (var i = p.first; i < p.first + p.n; i++) {
          var f = i * 7, b = i * 28, px = (M.f[f] - 0.4) * k, pz = M.f[f + 2] * k, nx = M.s[b + 12] / 127, nz = M.s[b + 14] / 127;
          m.corner([x + c * px + s * pz, y + M.f[f + 1] * k, z - s * px + c * pz], c * nx + s * nz, M.s[b + 13] / 127, -s * nx + c * nz, M.s[b + 15] / 127, [M.b[b + 16], M.b[b + 17], M.b[b + 18]], M.b[b + 19] / 255, M.b[b + 20], M.b[b + 21] / 255);
        }
      });
      W.grid.push([x - 2.5, z, y, 2.6], [x + 0.5, z, y, 2.6], [x + 3.4, z, y, 2.6]);
      W.things.push({ kind: "desk", x: x, z: z, r: 5, y0: 0, y1: 4.4 });
    }
    function beside(t) {
      if (t === DEB) return { x: LANDS.views[0] - 0.4, z: LANDS.views[1] + END - 2.3, t: DEB };
      if (t === MINE) return { x: LANDS.mine[0] + 16.4, z: LANDS.mine[1] + 3.2, t: MINE };
      var n = W.d.names[t], at = clear(n.x + 1.3, n.z + (n.strikes ? 5.6 : 4.2), 1.2);
      at.t = t;
      return at;
    }
    function walls() { return W.towers.concat(W.solid); }
    function off(b, x, z) { return Math.hypot(Math.max(0, Math.abs(x - b.x) - b.a), Math.max(0, Math.abs(z - b.z) - b.c)); }
    function open(x, z, gap) { return !W.towers.concat(W.solid).some(function (b) { return Math.abs(x - b.x) < b.a + gap && Math.abs(z - b.z) < b.c + gap; }); }
    function clear(x, z, gap) {
      if (open(x, z, gap)) return { x: x, z: z };
      for (var r = 0.4; r < 14; r += 0.4) for (var i = 0, n = Math.ceil(r * 5) + 3; i <= n; i++) { var a = 6.2832 * i / n, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (open(px, pz, gap)) return { x: px, z: pz }; }
      return { x: x, z: z };
    }
    function keepOut(x, z, gap, was) {
      for (var k = 0; k < 3; k++) W.towers.concat(W.solid).forEach(function (b) {
        var dx = x - b.x, dz = z - b.z, ex = b.a + gap - Math.abs(dx), ez = b.c + gap - Math.abs(dz);
        if (ex > 0 && ez > 0) { if (ex < ez) x = b.x + (dx < 0 ? -1 : 1) * (b.a + gap + 0.001); else z = b.z + (dz < 0 ? -1 : 1) * (b.c + gap + 0.001); }
      });
      return open(x, z, gap) ? { x: x, z: z } : was && open(was.x, was.z, gap) ? was : clear(x, z, gap);
    }
    function stops() {
      return ((W.d.him || {}).stops || []).filter(function (s) { return W.d.names[s.t]; }).concat(W.d.him && W.d.debate && W.d.debate.points.length ? [{ t: DEB, kind: "debate" }] : [], W.d.him && W.d.mine && W.d.mine.n.finds ? [{ t: MINE, kind: "mine" }] : []);
    }
    function meet() {
      var s = stops(), first = him.topic && W.d.names[him.topic] ? him.topic : s.length ? s[0].t : null, at = first ? beside(first) : { x: LANDS.desk[0] - 1, z: LANDS.desk[1] + 3.2, t: null };
      him.x = at.x; him.z = at.z; him.at = at.t; him.to = null; him.wait = 9; him.v = 0;
      alight();
    }
    function shore(x, z) { var y = groundAt(x, z); return y > 0.03 + W.flood ? y : null; }
    function alight() {
      var y = shore(him.x, him.z), k = 0;
      him.wet = y === null; him.boat = him.wet; him.waded = 0; him.dock = null;
      for (; him.boat && k < 24; k++) if (shore(him.x + Math.cos(k * 0.7854) * (2 + Math.floor(k / 8) * 3), him.z + Math.sin(k * 0.7854) * (2 + Math.floor(k / 8) * 3)) !== null) him.boat = false;
      him.sail = him.boat ? 1 : 0;
      him.y = him.boat ? 0.16 + W.flood : y === null ? FLOOR + W.flood : y;
      him.air = false; him.soft = him.flow = 0;
    }
    function afloat() {
      var x = him.x, z = him.z, left = NARROW, i, P = him.path.pts;
      for (i = 0; i < P.length; i++) for (var l = Math.hypot(P[i].x - x, P[i].z - z); l > 0.5; l = Math.hypot(P[i].x - x, P[i].z - z)) {
        var k = Math.min(1, 1 / l);
        x += (P[i].x - x) * k; z += (P[i].z - z) * k;
        if (shore(x, z) !== null) return false;
        if (--left <= 0) return true;
      }
      return false;
    }
    function between(ax, az, bx, bz, gap) {
      var d = [bx - ax, bz - az];
      return walls().some(function (b) {
        var from = 0, to = 1, o = [ax - b.x, az - b.z], r = [b.a + gap, b.c + gap];
        for (var i = 0; i < 2; i++) {
          if (Math.abs(d[i]) < 1e-9) { if (Math.abs(o[i]) >= r[i]) return false; continue; }
          var p = (-r[i] - o[i]) / d[i], q = (r[i] - o[i]) / d[i];
          from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q));
        }
        return from < to;
      });
    }
    function high(x, z) {
      var k = (Math.round(z) + 400) * 801 + Math.round(x) + 400;
      if (!W.high || W.highOf !== W.flood) { W.high = new Float32Array(801 * 801).fill(1e9); W.highOf = W.flood; }
      return W.high[k] < 1e8 ? W.high[k] : W.high[k] = Math.max(groundAt(Math.round(x), Math.round(z)), W.flood);
    }
    function climbs(ax, az, bx, bz) {
      var l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l)), was = high(ax, az), most = 0, i, h;
      for (i = 1; i <= n; i++) { h = high(ax + (bx - ax) * i / n, az + (bz - az) * i / n); most = Math.max(most, h - was); was = h; }
      return most;
    }
    function foot(x, z) { var h = high(x, z) + FEET.step; return high(x + 1, z) > h || high(x - 1, z) > h || high(x, z + 1) > h || high(x, z - 1) > h; }
    function route(ax, az, bx, bz, room_, feet, some) {
      var R = room_ || 0.55;
      some = (some || []).filter(function (q) { return Math.hypot(q[0] - bx, q[1] - bz) > q[2] + R; });
      function meets(ax, az, bx, bz) { var dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1; return some.some(function (q) { var t = clamp(((q[0] - ax) * dx + (q[1] - az) * dz) / l, 0, 1); return Math.hypot(ax + dx * t - q[0], az + dz * t - q[1]) < q[2] + R - 0.02; }); }
      function kept(ax, az, bx, bz) { return between(ax, az, bx, bz, R) || meets(ax, az, bx, bz) || !!(feet && climbs(ax, az, bx, bz) > FEET.step); }
      if (!kept(ax, az, bx, bz)) return [{ x: bx, z: bz }];
      var C = 2, pad_ = 26, x0 = Math.min(ax, bx) - pad_, z0 = Math.min(az, bz) - pad_, nx = Math.ceil((Math.abs(bx - ax) + 2 * pad_) / C) + 1, nz = Math.ceil((Math.abs(bz - az) + 2 * pad_) / C) + 1, shut = new Uint8Array(nx * nz), cost = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1), heap = [], i, j, k;
      function at(x, z) { return Math.round((z - z0) / C) * nx + Math.round((x - x0) / C); }
      walls().forEach(function (b) {
        for (j = Math.max(0, Math.ceil((b.z - b.c - R - 0.25 - z0) / C)); j <= Math.min(nz - 1, Math.floor((b.z + b.c + R + 0.25 - z0) / C)); j++) for (i = Math.max(0, Math.ceil((b.x - b.a - R - 0.25 - x0) / C)); i <= Math.min(nx - 1, Math.floor((b.x + b.a + R + 0.25 - x0) / C)); i++) shut[j * nx + i] = 1;
      });
      some.forEach(function (q) { var r = q[2] + R + 0.1; for (j = Math.max(0, Math.ceil((q[1] - r - z0) / C)); j <= Math.min(nz - 1, Math.floor((q[1] + r - z0) / C)); j++) for (i = Math.max(0, Math.ceil((q[0] - r - x0) / C)); i <= Math.min(nx - 1, Math.floor((q[0] + r - x0) / C)); i++) if (Math.hypot(x0 + i * C - q[0], z0 + j * C - q[1]) < r) shut[j * nx + i] = 1; });
      var start = at(ax, az), end = at(bx, bz), ex = end % nx, ez = Math.floor(end / nx);
      function push(f, c) { var n = heap.push([f, c]) - 1; while (n) { var up = (n - 1) >> 1; if (heap[up][0] <= f) break; heap[n] = heap[up]; heap[up] = [f, c]; n = up; } }
      function pop() {
        var top = heap[0], last = heap.pop(), n = 0;
        if (!heap.length) return top;
        for (;;) { var c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[n] = heap[c]; n = c; }
        heap[n] = last;
        return top;
      }
      shut[start] = shut[end] = 0; cost[start] = 0; push(0, start);
      while (heap.length) {
        var q = pop()[1], x = q % nx, z = Math.floor(q / nx);
        if (q === end) break;
        if (shut[q] === 2) continue;
        shut[q] = 2;
        for (j = -1; j <= 1; j++) for (i = -1; i <= 1; i++) {
          if ((!i && !j) || x + i < 0 || x + i >= nx || z + j < 0 || z + j >= nz) continue;
          k = q + j * nx + i;
          if (shut[k] || (i && j && (shut[q + i] === 1 || shut[q + j * nx] === 1))) continue;
          var v = cost[q] + (i && j ? 1.4142 : 1), X = x0 + x * C, Z = z0 + z * C, rise;
          if (feet) { rise = climbs(X, Z, X + i * C, Z + j * C); if (rise > FEET.jump) continue; v += rise > FEET.step ? 1.5 : foot(X + i * C, Z + j * C) ? 0.5 : 0; }
          if (v < cost[k] - 1e-6) { cost[k] = v; from[k] = q; push(v + Math.hypot(x + i - ex, z + j - ez), k); }
        }
      }
      if (from[end] < 0) return feet ? null : [{ x: bx, z: bz }];
      var pts = [{ x: bx, z: bz }], out = [], here = { x: ax, z: az };
      for (k = from[end]; k !== start && k >= 0; k = from[k]) pts.unshift({ x: x0 + (k % nx) * C, z: z0 + Math.floor(k / nx) * C });
      for (i = 0; i < pts.length; i++) if (i === pts.length - 1 || kept(here.x, here.z, pts[i + 1].x, pts[i + 1].z)) { out.push(pts[i]); here = pts[i]; }
      return out;
    }
    function gone(t) { return t !== DEB && t !== MINE && !W.d.names[t]; }
    function resettle() {
      if (him.to && him.to.t) him.to = gone(him.to.t) ? null : beside(him.to.t);
      him.path = null;
      if (him.at && gone(him.at)) { him.at = him.by = null; him.wait = Math.min(him.wait, 1); }
      if (him.at && !him.to && !him.called) { var q = beside(him.at); if (Math.hypot(q.x - him.x, q.z - him.z) > 0.6) him.to = q; }
    }
    function live(dt, moving) {
      var c = W.cam, on = !W.fly, dx = c.x - him.x, dz = c.z - him.z, far = Math.hypot(dx, dz), face = null, go = null, v = 0, got = 0, stepped = false;
      if (him.called && on) {
        var fx = Math.sin(c.yaw), fz = -Math.cos(c.yaw), off = -5.2 * W.lens[0] * him.cover / W.w + 1.3 * you.out, ahead = 5.2 + (car.on ? 3 : 1) * you.out, want = clear(c.x + fx * ahead - fz * off, c.z + fz * ahead + fx * off, 1.2);
        if (far > 9 + 3 * you.out) him.came = false;
        if (!him.came) { if (Math.hypot(want.x - him.x, want.z - him.z) < 0.5) him.came = true; else go = want; }
        him.at = null;
      } else if (him.at) him.by = him.at;
      him.near = on && far < 9;
      if (!go && (him.near || (him.called && on))) face = Math.atan2(dx, -dz);
      else if (!go && him.to) go = him.to;
      else if (!go) {
        him.wait -= dt;
        var n = him.at && W.d.names[him.at];
        if (n) face = Math.atan2(n.x - him.x, -(n.z - him.z)) + (him.wait % 5 < 1.6 ? 2.2 : 0);
        else if (him.at === DEB) face = 0;
        else if (him.at === MINE) face = him.wait % 9 < 5 ? 1.75 : -1.25;
        if (him.wait <= 0 && moving) { var s = stops(); if (s.length > 1) { him.mind = { t: him.at, until: clock() + 14 }; him.stop = (him.stop + 1) % s.length; if (s[him.stop].t === him.at) him.stop = (him.stop + 1) % s.length; him.to = beside(s[him.stop].t); } him.wait = 16; }
      }
      if (go) {
        if (!him.path || Math.hypot(him.path.x - go.x, him.path.z - go.z) > 3 || him.lost > 4) him.path = { x: go.x, z: go.z, pts: moving ? route(him.x, him.z, go.x, go.z, 0.55, true) || route(him.x, him.z, go.x, go.z) : [go], best: 1e9 };
        var P = him.path.pts, left = Math.hypot(go.x - him.x, go.z - him.z);
        P[P.length - 1] = go;
        while (P.length > 1 && Math.hypot(P[0].x - him.x, P[0].z - him.z) < 0.6) { P.shift(); him.path.best = 1e9; }
        var way = P[0], gx = way.x - him.x, gz = way.z - him.z, l = Math.hypot(gx, gz);
        if (l < him.path.best - 0.3) { him.path.best = l; him.lost = 0; } else him.lost += dt;
        if (!moving) {
          him.fade = l > 0.4 ? Math.max(0, him.fade - dt * (W.soft ? 5 : 2.8)) : 0;
          if (!him.fade) { him.x = go.x; him.z = go.z; alight(); face = Math.atan2(c.x - go.x, -(c.z - go.z)); if (go === him.to) { him.at = go.t; him.to = null; } else him.came = true; }
        }
        else if (l < 0.4 && way === go) { if (go === him.to) { him.at = go.t; him.to = null; him.wait = 16; } }
        else {
          l = l || 1; gx /= l; gz /= l;
          face = Math.atan2(gx, -gz);
          var wet = shore(him.x, him.z) === null;
          if (wet && !him.wet) { him.waded = 0; him.boat = afloat(); }
          else if (wet && !him.boat && him.waded > NARROW + 2) him.boat = afloat();
          else if (!wet && him.boat) { him.boat = false; him.dock = { x: him.x, z: him.z, turn: him.turn }; }
          him.wet = wet;
          v = (him.boat ? PACE.boat * (0.15 + 0.85 * him.sail) * (him.called ? PACE.hurry : 1) : him.called ? CALLED : wet ? PACE.wade : PACE.walk) * Math.min(1, left / 1.2 + 0.2);
          him.v = Math.min(v, him.v + dt * 5);
          if (!him.air && barred(him, him.x, him.z, gx, gz)) { if (him.boat) { him.boat = false; him.dock = { x: him.x, z: him.z, turn: him.turn }; } hop(him, Math.max(groundAt(him.x + gx * FEET.reach, him.z + gz * FEET.reach), groundAt(him.x + gx * 0.7, him.z + gz * 0.7)) - him.y + 0.15); }
          var step = Math.min(him.v * dt, l, STRIDE), n_ = Math.max(1, Math.ceil(dt * 60 - 1e-6));
          for (var i_ = 0; i_ < n_; i_++) { got += tread(him, him, gx, gz, step / n_, 0.45, keepOut, step / n_); if (!him.boat || him.air) weigh(him, him, dt / n_); }
          stepped = true;
          if (wet) him.waded += step;
        }
      }
      else him.path = null;
      if (!go || !moving) him.v = 0;
      v = him.v;
      if (moving || !go) him.fade = Math.min(1, him.fade + dt * (W.soft ? 5 : 2.8));
      him.sail = moving ? clamp((him.boat ? 1 : 0), him.sail - dt * 2.2, him.sail + dt * 1.8) : him.boat ? 1 : 0;
      if (him.dock && !him.sail) him.dock = null;
      him.far = far;
      if (him.point && clock() > him.point.until) him.point = null;
      if (him.point) face = Math.atan2(him.point.x - him.x, -(him.point.z - him.z)) - (him.near ? 0.5 : 0);
      if (face !== null) { var q = (face - him.turn) % (2 * Math.PI); if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; him.turn += moving ? q * Math.min(1, dt * 5) : q; }
      var gy = shore(him.x, him.z);
      if (!moving) { him.y = him.boat ? 0.16 + W.flood : gy === null ? FLOOR + W.flood : gy; him.air = false; }
      else if (him.boat && !him.air) him.y += (0.16 + W.flood - him.y) * Math.min(1, dt * 8);
      else if (!stepped) weigh(him, him, Math.min(dt, 0.1));
      eased(him, dt, moving);
      got = dt ? got / dt : 0;
      him.flow += (got - him.flow) * (moving ? Math.min(1, dt * 12) : 1);
      him.gait += ((got > 0.12 && !him.boat && !him.air ? 1 : 0) - him.gait) * (moving ? Math.min(1, dt * 7) : 1);
      if (!him.boat && !him.air) him.step = (him.step + got * dt / strideOf(him.flow, LEGS.him)) % 1;
      var talking = clock() < him.talk || (him.at === DEB && W.spoke && W.spoke.who === "him");
      him.beak += ((talking ? 0.30 + 0.42 * Math.abs(Math.sin(W.t * 7.5)) : 0.05 + 0.02 * Math.sin(W.t * 1.7)) - him.beak) * (moving ? Math.min(1, dt * 14) : 1);
      var up = him.point ? Math.atan2(him.point.y - him.y - 2, Math.hypot(him.point.x - him.x, him.point.z - him.z)) * 0.5 : him.near ? Math.atan2(c.y - him.y - 2.1, Math.max(far, 1)) : him.at && !go ? 0.45 : 0;
      him.raise += ((him.point ? 1 : 0) - him.raise) * (moving ? Math.min(1, dt * 6) : 1);
      him.look = [him.look[0] + ((him.thinks ? 0.35 * Math.sin(W.t * 0.9) : him.near ? (him.point ? 0.35 : W.t % 19 < 11 ? 0.5 : -0.5) : 0) - him.look[0]) * (moving ? Math.min(1, dt * 5) : 1), him.look[1] + (up + (him.thinks ? 0.2 : 0) - him.look[1]) * (moving ? Math.min(1, dt * 4) : 1)];
    }
    function hisPose(t) {
      var A = him.axes, P = him.part, L = [], g = him.gait, up = [0, 1, 0], sat = him.boat ? him.sail : 0, sway = 0.05 * Math.sin(t * 1.1) * sat, K = LEGS.him, tall = K.thigh + K.shin, G = gait(him.flow, him.step, K), hung = him.hang * (1 - sat), hip = tall + (G.hip - tall) * g * (1 - hung) - dip(him), bob = him.boat ? 0.05 * Math.sin(t * 1.4) * sat : hip - tall + him.soft, beat = him.step * 6.2832;
      var fx = Math.sin(him.turn), fz = -Math.cos(him.turn), back = 0.95 * sat, base = mMul(kit.mPut(him.x - fx * back, him.y + bob + 0.42 * sat, him.z - fz * back, HIS), mMul(kit.mTurn(up, Math.PI - him.turn - TURN, [0, 0, 0]), kit.mPut(-SEAT[0], 0, -SEAT[2], 1)));
      function put(name, m) { L.push([P[name], mMul(base, m)]); }
      function turn(a, p, axis) { return kit.mTurn(axis || A.side, a, p); }
      function at_(m, p) { return [0, 1, 2].map(function (i) { return m[i] * p[0] + m[i + 4] * p[1] + m[i + 8] * p[2] + m[i + 12]; }); }
      function swing(a, b, p, k) { var x = vcross(a, b), l = Math.hypot(x[0], x[1], x[2]); return kit.mTurn(l > 1e-5 ? vnorm(x) : up, Math.atan2(l, vdot(a, b)) * k, p); }
      var lean = turn(0.012 * Math.sin(t * 1.7) + 0.09 * g + sway, P.body.at);
      put("body", lean);
      [["R", 1], ["L", -1]].forEach(function (q, i) {
        var s = q[0], F = G.feet[i], w = clamp(F.f / 0.42, -1.2, 1.2) * (1 - hung), up_ = i ? [-0.14, 0.18] : [0.20, 0.32], b = leg_(F.f * g * (1 - hung) + up_[0] * hung, hip - F.y * g * (1 - hung) - up_[1] * hung, K), thigh = turn(-b.hip, P["thigh" + s].at);
        put("thigh" + s, thigh);
        put("shin" + s, mMul(thigh, turn(b.knee, P["shin" + s].at)));
        put("skirt" + s, mMul(turn(-w * 0.13 * g + 0.07 * g + 0.012 * Math.sin(t * 1.3 + q[1]) + 0.8 * sway, P["skirt" + s].at), turn(0.035 * Math.sin(beat) * g, P["skirt" + s].at, A.fwd)));
        var k = s === "R" ? him.raise : 0, at = P["arm" + s].at, el = P["fore" + s].at, arm = mMul(lean, turn((0.18 + w * 0.3 * g + 0.02 * Math.sin(t * 1.7)) * (1 - k), at));
        var fore = mMul(turn((s === "R" ? -0.5 : 0.35) * (1 - k), el, up), turn((s === "R" ? 0.42 : 0.55 - 0.1 * g + (clock() < him.talk ? 0.16 * Math.sin(t * 3.1 + q[1]) : 0)) * (1 - k), el));
        if (k > 0.01 && (him.point || him.aim)) {
          var u = vsub(el, at), T = him.aim;
          if (him.point) { var a = Math.PI - him.turn - TURN, dx = him.point.x - him.x, dz = him.point.z - him.z; T = him.aim = vnorm([Math.cos(a) * dx - Math.sin(a) * dz, him.point.y - him.y - 1.6, Math.sin(a) * dx + Math.cos(a) * dz]); }
          arm = mMul(arm, swing(u, T, at, k)); fore = mMul(fore, swing(vsub(A.grip, el), u, el, k));
        }
        fore = mMul(arm, fore);
        put("arm" + s, arm); put("fore" + s, fore);
        if (s === "L") {
          var ring = at_(fore, A.held), hang = mMul(kit.mPut(ring[0] - P.lantern.at[0], ring[1] - P.lantern.at[1], ring[2] - P.lantern.at[2], 1), turn((0.05 + 0.10 * g) * Math.sin(t * 2.1), P.lantern.at));
          put("lantern", hang); put("flame", hang);
          him.light = at_(mMul(base, hang), [P.flame.at[0], P.flame.at[1] - 0.18, P.flame.at[2]]);
        } else {
          var fist = at_(fore, A.grip), h = Math.min(Math.max(fist[1] + bob / HIS, 0.1), 0.98 * A.reach), out = Math.sqrt(A.reach * A.reach - h * h), D = [A.fwd[0] * out, -h, A.fwd[2] * out];
          if (k > 0.01 && him.aim) D = mix(D, him.aim.map(function (x) { return x * A.reach; }), k);
          D = vnorm(D);
          put("cane", mMul(kit.mPut(fist[0] - P.cane.at[0], fist[1] - P.cane.at[1], fist[2] - P.cane.at[2], 1), swing(A.cane, D, P.cane.at, 1)));
          him.hand = at_(base, [0, 1, 2].map(function (i) { return fist[i] + D[i] * A.reach; }));
        }
      });
      var head = mMul(lean, mMul(kit.mTurn(up, 0.62 + him.look[0], A.neck), kit.mTurn(A.x, -him.look[1], A.neck))), jaw = mMul(head, kit.mTurn(A.x, -him.beak * 0.10, P.jawU.at)), blink = moves() && (t % 4.3 < 0.11 || (t + 1.9) % 11.7 < 0.1);
      put("jawU", jaw);
      put("jawD", mMul(jaw, kit.mTurn(A.x, him.beak * 0.50, P.jawD.at)));
      var a = (W.d.him || {}).account, worry = a ? clamp(0.3 - a.day_ret / 0.015 * 0.7, 0, 1) : 0.12;
      ["R", "L"].forEach(function (s, i) { if (!blink) put("eye" + s, jaw); put("brow" + s, mMul(jaw, kit.mTurn(A["brow" + s], (i ? -1 : 1) * (0.10 + 0.55 * worry), P["brow" + s].at))); });
      var tie = lean, wind = 0.35 + 0.5 * sat + 0.25 * g;
      for (var k = 0; k < 5; k++) { tie = mMul(tie, turn((k ? -0.06 : -0.92 + 0.35 * sat + 0.10 * g) + wind * (0.10 + 0.045 * k) * Math.sin(t * 3.4 - k * 1.05), P["tie" + k].at)); put("tie" + k, tie); }
      if (him.sail > 0.02) {
        var q = him.boat || !him.dock ? him : him.dock, open_ = 0.25 + 0.75 * him.sail;
        L.push([P.boat, mMul(kit.mPut(q.x, W.flood + 0.30 * him.sail + 0.02 + bob * sat, q.z, 5.4 * open_, 4 * him.sail, 7.6 * open_), mMul(kit.mTurn(up, Math.PI / 2 - q.turn, [0, 0, 0]), kit.mTurn([1, 0, 0], sway, [0, 0, 0])))]);
      }
      if (him.boat && him.v > 0.5) { k = clamp(him.v / PACE.boat, 0.2, 1.4); L.push([P.wake, mMul(kit.mPut(him.x, W.flood, him.z, 1, 1, k), kit.mTurn(up, -him.turn, [0, 0, 0]))]); }
      else if (him.wet && !him.boat) { k = 1 + 0.10 * Math.sin(t * 2.6) + 0.12 * g; L.push([P.ring, mMul(kit.mPut(him.x, W.flood, him.z, k, 1, k), kit.mTurn(up, W.t * 0.4, [0, 0, 0]))]); }
      return L;
    }
    var you = { turn: 0, v: 0, flow: 0, pace: 0, way: [0, -1], y: 0, soft: 0, air: false, up: 0, top: 0, hard: 0, down: 9, hang: 0, gait: 0, step: 0, out: 0, near: 1, lift: 0, open: 0, path: null, slip: [0, 0, 0], looked: -9, told: "" }, car = { x: 7, z: 49, y: 0, turn: 2.6, v: 0, on: false, open: 1, tip: 0, roll: 0, spin: 0, steer: 0, fall: 0, wet: false, went: 0 }, trail = [];
    var SEA = 17, LANDED = 14, FAST = 1.7, LEDGE = 2.4;
    W.you = you; W.car = car; W.look = look; W.stopped = stopped; W.yard = YARD; W.yourPose = yourPose; W.route = route; W.jump = jump; W.stand = posts;
    function angle(a) { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; }
    function posts() {
      if (W.posts && W.postsOf === W.things) return W.posts;
      var P = W.posts = []; W.postsOf = W.things;
      W.things.forEach(function (t) {
        if (t.kind === "side") P.push([t.x, t.z, t.who === "site" ? 1.8 : 1.3]);
        else if (t.kind === "point") t.tops.forEach(function (q) { P.push([q[0], q[2], 0.6]); });
        else if (t.kind === "desk") P.push([t.x, t.z, 2.2]);
        else if (t.kind === "studio") P.push([t.x - 8.6, t.z + 12.6, 0.4], [t.x + 8.6, t.z + 12.6, 0.4]);
        else if (t.kind === "balloon" && t.r < 5) P.push([t.x, t.z, 2.7]);
        else if (t.kind === "farm" && t.r > 10) [[1, 6.4, 2.6], [17, -6, 0.5], [10.6, 3.6, 3.3], [10.6, 5.6, 3.3], [8.2, -6.4, 1.1], [-5.4, 6.6, 1.3], [-13.4, 7.0, 0.8], [-11.8, 7.0, 0.8], [7.7, -0.85, 0.9], [-1.7, -12.4, 0.3], [1.7, -12.4, 0.3]].forEach(function (q) { P.push([t.x + q[0], t.z + q[1], q[2]]); });
        else if (t.kind === "road") for (var x = t.box[0] + 1.4; x < t.box[1] - 0.4; x += 9) P.push([x, t.z, 0.7]);
        else if (t.kind === "mine" && t.box) for (var u = 0; u <= 1; u += 0.05) P.push([LANDS.mine[0] + SLUICE.from[0] + (SLUICE.to[0] - SLUICE.from[0]) * u, LANDS.mine[1] + SLUICE.from[2], HALF + 0.15]);
      });
      return P;
    }
    function bump(x, z, gap, was) {
      var at = keepOut(x, z, gap, was), some = posts();
      W.fleet.forEach(function (f) { var b = f.b, dx = at.x - b.x, dz = at.z - b.z, k = Math.hypot(dx / (b.a * 0.72 + gap), dz / (b.c * 0.72 + gap)); if (k < 1) { at.x = b.x + dx / (k || 1); at.z = b.z + dz / (k || 1); } });
      if (him.sewn && W.d.him && him.fade > 0) some = some.concat([[him.x, him.z, 0.7]]);
      if (!car.on && car.open > 0.5 && gap < 1) some = some.concat([[car.x, car.z, 1.35]]);
      some.forEach(function (q) { var dx = at.x - q[0], dz = at.z - q[1], l = Math.hypot(dx, dz), r = q[2] + gap; if (l < r) { if (l < 1e-6) { dx = 0; dz = 1; l = 1; } at.x = q[0] + dx / l * r; at.z = q[1] + dz / l * r; } });
      if (!open(at.x, at.z, gap - 0.02)) return open(was.x, was.z, gap - 0.02) ? was : at;
      return at;
    }
    function barred(o, x, z, dx, dz, own) {
      var h = o.air ? o.y : Math.max(o.y, W.flood), most = o.air ? Math.min(FEET.hold, o.top + 0.001 - h) : FEET.step, a = 0, i, d;
      for (i = 0; i < 4; i++) { d = i ? FEET.reach * i / 3 : own || 0.03; a = groundAt(x + dx * d, z + dz * d) - h; if (a > most) return true; }
      return !o.air && a > 0.33 && groundAt(x + dx * 2 * FEET.reach, z + dz * 2 * FEET.reach) - h > 0.66;
    }
    function rock(o, x, z) {
      var X = 0, Z = 0, i, a, l;
      for (i = 0; i < 16; i++) { a = i * Math.PI / 8; if (barred(o, x, z, Math.cos(a), Math.sin(a))) { X += Math.cos(a); Z += Math.sin(a); } }
      l = Math.hypot(X, Z);
      return l > 0.01 ? [X / l, Z / l] : null;
    }
    function tread(o, p, dx, dz, far, gap, push, most) {
      var was = { x: p.x, z: p.z }, at = push(clamp(was.x + dx * far, -330, 330), clamp(was.z + dz * far, -330, 330), gap, was), mx = at.x - was.x, mz = at.z - was.z, l = Math.hypot(mx, mz), k = 0, w, into, q, a, c_, s_, full = l, wx = mx, wz = mz;
      while (l > 1e-6 && barred(o, was.x, was.z, mx / l, mz / l, l)) {
        w = k < 2 ? rock(o, was.x, was.z) : null; into = w ? mx * w[0] + mz * w[1] : 0; k++;
        if (into >= 1e-7) { mx -= into * w[0]; mz -= into * w[1]; l = Math.hypot(mx, mz); continue; }
        for (a = 1; a <= 10; a++) {
          c_ = Math.cos(Math.ceil(a / 2) * 0.262); s_ = Math.sin(Math.ceil(a / 2) * 0.262) * (a % 2 ? 1 : -1); mx = (wx * c_ - wz * s_) * c_; mz = (wx * s_ + wz * c_) * c_; l = full * c_;
          if (!barred(o, was.x, was.z, mx / l, mz / l, l)) break;
        }
        if (a > 10) return 0;
        break;
      }
      if (l < 1e-6) return 0;
      if (k) { at = push(was.x + mx, was.z + mz, gap, was); mx = at.x - was.x; mz = at.z - was.z; l = Math.hypot(mx, mz); }
      if (groundAt(at.x, at.z) > (o.air ? Math.min(o.y + FEET.hold, o.top + 0.001) : Math.max(o.y, W.flood) + FEET.step)) return 0;
      q = most && l > most ? most / l : 1;
      p.x = was.x + mx * q; p.z = was.z + mz * q;
      return l * q;
    }
    function weigh(o, p, dt) {
      var gy = groundAt(p.x, p.z);
      if (!o.air && o.y - gy > FEET.step) { o.air = true; o.up = 0; o.top = o.y; }
      if (!o.air) { o.soft = clamp(o.soft + o.y - gy, -0.6, 0.6); o.y = gy; }
      else {
        o.y += o.up * dt - FEET.pull * dt * dt / 2; o.up -= FEET.pull * dt;
        if (o.y <= gy) { o.hard = clamp(-o.up * 0.018, 0, 0.13); o.down = 0; if (o.up > 0 || gy - o.y > 0.13) o.soft += o.y - gy; o.y = gy; o.air = false; o.up = 0; }
      }
      o.down += dt;
    }
    function eased(o, dt, moving) {
      o.soft *= moving ? Math.max(0, 1 - dt * 11) : 0;
      o.hang += ((o.air ? 1 : 0) - o.hang) * (moving ? Math.min(1, dt * (o.air ? 12 : 16)) : 1);
    }
    function dip(o) { return o.down < 0.32 ? o.hard * Math.sin(Math.PI * o.down / 0.32) : 0; }
    function above(o) { return Math.max(0, W.flood - o.y); }
    function hop(o, high) { o.air = true; o.up = Math.sqrt(2 * FEET.pull * high); o.top = o.y + high; o.soft = 0; }
    function onfoot() { return !W.fly && !car.on && !(W.go && W.go.far > 3); }
    function jump() {
      var c = W.cam, r, x, z, up;
      if (!onfoot() || you.air) return false;
      W.go = null;
      if (moves()) hop(you, FEET.jump + above(you));
      else for (r = 0.3; r < 1.2; r += 0.15) {
        x = c.x + Math.sin(c.yaw) * r; z = c.z - Math.cos(c.yaw) * r; up = groundAt(x, z) - Math.max(you.y, W.flood);
        if (up > FEET.jump) break;
        if (up > FEET.step && open(x, z, 0.5)) { c.x = x; c.z = z; you.y = groundAt(x, z); c.y = you.y + EYE; break; }
      }
      wake();
      return true;
    }
    function afoot(dt, moving, dir, want) {
      var c = W.cam, n = Math.max(1, Math.ceil(dt * 60 - 1e-6)), t = dt / n, got = 0, i, a, slow;
      if (!you.at || Math.hypot(c.x - you.at[0], c.z - you.at[1]) > 1) { you.air = false; you.y = groundAt(c.x, c.z); you.pace = you.soft = 0; }
      if (dir) you.way = dir; else want = 0;
      for (i = 0; i < n; i++) {
        a = (want > you.pace ? FEET.gain : FEET.lose) * t * (you.air ? 0.35 : 1);
        you.pace = moving ? you.pace + clamp(want - you.pace, -a, a) : want;
        if (you.pace > 0.01 && t) {
          slow = you.air || barred(you, c.x, c.z, you.way[0], you.way[1]) ? 1 : clamp(1.08 - (groundAt(c.x + you.way[0] * FEET.reach, c.z + you.way[1] * FEET.reach) - you.y) / FEET.reach * 0.45, 0.6, 1);
          got += tread(you, c, you.way[0], you.way[1], you.pace * slow * t, 0.5, bump);
        }
        weigh(you, c, t);
      }
      you.at = [c.x, c.z];
      you.v = dt ? got / dt : 0;
      eased(you, dt, moving);
      you.flow += (you.v - you.flow) * (moving ? Math.min(1, dt * 14) : 1);
      if (dir) you.turn += angle(Math.atan2(dir[0], -dir[1]) - you.turn) * (moving ? Math.min(1, dt * 11) : 1);
      you.gait += ((moving && you.v > 0.12 && !you.air ? 1 : 0) - you.gait) * (moving ? Math.min(1, dt * 12) : 1);
      if (!you.air) you.step = (you.step + got / strideOf(you.flow, LEGS.you)) % 1;
    }
    function stride(dx, dz, far, gap) {
      var c = W.cam, n = Math.max(1, Math.ceil(far / 0.4)), got = 0, i, was, at, h = groundAt(c.x, c.z), up;
      for (i = 0; i < n; i++) {
        was = { x: c.x, z: c.z };
        at = bump(clamp(c.x + dx * far / n, -330, 330), clamp(c.z + dz * far / n, -330, 330), gap, was);
        up = groundAt(at.x, at.z);
        if (up - h > LEDGE) { at = was; up = h; }
        h = up;
        got += Math.hypot(at.x - was.x, at.z - was.z);
        c.x = clamp(at.x, -330, 330); c.z = clamp(at.z, -330, 330);
      }
      return got;
    }
    function uphill(dx, dz) { var c = W.cam; return (Math.max(groundAt(c.x + dx * 1.6, c.z + dz * 1.6), FLOOR) - Math.max(groundAt(c.x, c.z), FLOOR)) / 1.6; }
    function along(near) {
      var P = you.path, c = W.cam, q, left, i;
      while (P.pts.length > 1 && Math.hypot(P.pts[0].x - c.x, P.pts[0].z - c.z) < near) { P.pts.shift(); P.best = 1e9; }
      q = P.pts[0]; left = Math.hypot(q.x - c.x, q.z - c.z);
      if (left < P.best - 0.3) { P.best = left; P.stuck = 0; }
      for (i = 1; i < P.pts.length; i++) left += Math.hypot(P.pts[i].x - P.pts[i - 1].x, P.pts[i].z - P.pts[i - 1].z);
      if (left < (car.on ? 2.6 : 0.4) || P.stuck > (car.on ? 2.5 : 1.6) || (!car.on && left < 1.2 && P.stuck > 0.4)) {
        you.path = null;
        you.pace = 0;
        if (!car.on && left > 1.2) { carry(P.to, 0, P.done); return null; }
        travel({ x: c.x, y: car.on ? c.y : you.y + EYE, z: c.z, yaw: left < 6 ? P.to.yaw : c.yaw, pitch: left < 6 ? P.to.pitch : c.pitch }, 0.6, P.done);
        return null;
      }
      return { yaw: Math.atan2(q.x - c.x, -(q.z - c.z)), left: left };
    }
    function drive(dt, moving, fwd, side, turn) {
      var c = W.cam, hurry = W.keys.shift ? FAST : 1, aim_ = null, q, d, dir, top, want, got;
      if (you.path) { you.path.stuck += dt; q = along(Math.abs(car.v) * 0.25 + 1.5); if (!q) { car.v = 0; return; } aim_ = q.yaw; fwd = clamp(q.left / 16, 0.2, 1); hurry = 1.4; }
      else if (W.stick) { fwd = Math.min(1, Math.hypot(W.stick[0], W.stick[1])); side = 0; if (fwd > 0.12) aim_ = c.yaw + Math.atan2(W.stick[0], -W.stick[1]); else fwd = 0; }
      if (aim_ !== null) { d = angle(aim_ - car.turn); car.steer += (clamp(d * 1.6, -1, 1) - car.steer) * Math.min(1, dt * 8); car.turn += clamp(d * 2.6, -2.3, 2.3) * dt; fwd *= clamp(1.15 - Math.abs(d) / 1.8, 0.25, 1); }
      else { d = clamp(side + turn, -1, 1); car.steer += (d - car.steer) * Math.min(1, dt * 7); car.turn += car.steer * dt * 1.9 * clamp(Math.abs(car.v) / 6, 0, 1) * (car.v < 0 ? -1 : 1); }
      dir = car.v < 0 || (fwd < 0 && car.v < 0.5) ? -1 : 1;
      var fx = Math.sin(car.turn), fz = -Math.cos(car.turn);
      top = (car.wet ? SEA : LANDED) * hurry * clamp(1.10 - uphill(fx * dir, fz * dir) * 0.70, 0.10, 1);
      want = clamp(fwd, -1, 1) * top * (fwd < 0 ? 0.4 : 1);
      car.v += (want - car.v) * Math.min(1, dt * (Math.abs(want) < Math.abs(car.v) ? 2.4 : 1.4));
      if (Math.abs(car.v) > top) car.v = Math.sign(car.v) * Math.max(top, Math.abs(car.v) - dt * 45);
      if (Math.abs(car.v) < 0.05 && !fwd) car.v = 0;
      if (!moving && !fwd) car.v = 0;
      got = car.v ? stride(fx * Math.sign(car.v), fz * Math.sign(car.v), Math.abs(car.v) * dt, 1.5) : 0;
      if (car.v && dt && got < Math.abs(car.v) * dt * 0.6) car.v *= Math.max(0, 1 - dt * 7);
      car.x = c.x; car.z = c.z; car.spin += car.v * dt / WHEEL.r; car.went += got;
      sit(dt, moving);
      c.y = car.y + 2.0;
      if (!W.drag && W.t - you.looked > 1.4 && Math.abs(car.v) > 1) { c.yaw += angle(car.turn - c.yaw) * Math.min(1, dt * 2.1); c.pitch += (-0.05 - c.pitch) * Math.min(1, dt * 0.8); }
      if (moving) churn();
    }
    function sit(dt, moving) {
      var a = Math.sin(car.turn), b = Math.cos(car.turn), l = WHEEL.z[1], w = WHEEL.x, k = moving ? Math.min(1, dt * 9) : 1;
      function under(f, r) { return Math.max(groundAt(car.x + a * f + b * r, car.z - b * f + a * r), DRAFT + W.flood); }
      var fr = under(l, w), fl = under(l, -w), br = under(-l, w), bl = under(-l, -w), mid = under(0, 0), y = Math.max((fr + fl + br + bl) / 4, mid);
      car.wet = y < W.flood - 0.25;
      var to = car.y + (y + (car.wet && moving ? 0.05 * Math.sin(W.t * 1.5) : 0) - car.y) * k;
      if (to < car.y && moving) { car.fall = Math.min(26, car.fall + 20 * dt); to = Math.max(to, car.y - car.fall * dt); car.fall = Math.min(car.fall, (car.y - to) / (dt || 1) + 2); } else car.fall = 0;
      car.y = to;
      if (car.y < mid - 0.5) car.y = mid - 0.5;
      car.tip += (Math.atan2((fr + fl - br - bl) / 2, 2 * l) + (car.wet ? clamp(car.v, 0, 20) * 0.006 + (moving ? 0.02 * Math.sin(W.t * 1.1) : 0) : 0) - car.tip) * k;
      car.roll += (Math.atan2((fr + br - fl - bl) / 2, 2 * w) - car.steer * clamp(car.v / 20, -0.2, 1) * 0.10 + (car.wet && moving ? 0.025 * Math.sin(W.t * 0.9 + 1) : 0) - car.roll) * k;
    }
    function churn() {
      if (Math.abs(car.v) < 3) { car.went = 0; return; }
      while (car.went > 0.8) {
        car.went -= 0.8;
        [-1, 1].forEach(function (k) {
          var a = Math.sin(car.turn), b = Math.cos(car.turn), r = (car.wet ? 0.85 : 0.95) * k, f = car.wet ? -1.9 : -1.5;
          trail.push({ x: car.x + a * f + b * r, z: car.z - b * f + a * r, y: car.wet ? W.flood + 0.05 : car.y, wet: car.wet, side: k, turn: car.turn, at: W.t, seed: dice(trail.length, Math.round(W.t * 60), 7) });
        });
      }
      if (trail.length > 72) trail.splice(0, trail.length - 72);
    }
    function strewn() {
      var m = you.scraps || (you.scraps = new Mesh(2048)), white = rgb("#e9ece6"), sand = rgb("#cfc4a8");
      m.n = 0;
      trail = trail.filter(function (q) { return W.t - q.at < (q.wet ? 1.9 : 0.9) && W.t >= q.at; });
      trail.forEach(function (q) {
        var a = Math.sin(q.turn), b = Math.cos(q.turn), k = (W.t - q.at) / (q.wet ? 1.9 : 0.9), r = q.side * k * (q.wet ? 2.0 : 0.6), x = q.x + b * r, z = q.z + a * r, i;
        if (q.wet) { var l = 0.31, w = 0.13 * (1 - k) + 0.02, s2 = q.side * 0.16; m.face([[-w, -l], [w, -l], [w, l], [-w, l]].map(function (p) { var u = p[0] - p[1] * s2 * 0.5, v = p[1]; return [x + a * v + b * u, 0.05, z - b * v + a * u]; }), white, { out: [x, -1, z] }); }
        else {
          var h = 0.20 * (1 - k) * (0.7 + 0.7 * q.seed), y = q.y + 0.15 + k * (0.5 + 0.7 * q.seed), P = [[h, 0], [-h * 0.6, h * 0.8], [-h * 0.6, -h * 0.8]].map(function (p) { return [x + p[0], y - h * 0.5, z + p[1]]; });
          for (i = 0; i < 3; i++) m.face([P[i], P[(i + 1) % 3], [x, y + h, z]], sand, { out: [x, y, z], thin: 0.5 });
        }
      });
      return m;
    }
    function board(on) {
      var c = W.cam, was = [c.x, c.y, c.z], at;
      if (W.fly || W.go || on === car.on) return;
      you.path = null;
      if (on) {
        if (Math.hypot(car.x - c.x, car.z - c.z) > 5) { at = clear(c.x, c.z, 1.6); car.x = at.x; car.z = at.z; car.turn = c.yaw; car.open = moves() ? 0 : 1; }
        you.pace = you.v = you.flow = you.gait = 0; you.air = false;
        car.on = true; car.v = 0; car.steer = 0; c.x = car.x; c.z = car.z; sit(0, false); c.y = car.y + 2.0;
      } else {
        car.on = false; car.v = 0;
        at = bump(car.x - Math.cos(car.turn) * 2.1, car.z - Math.sin(car.turn) * 2.1, 0.5, { x: c.x, z: c.z });
        c.x = at.x; c.z = at.z; c.y = groundAt(c.x, c.z) + EYE; you.y = c.y - EYE; you.turn = car.turn; you.air = false; you.pace = you.soft = 0;
      }
      if (moves()) you.slip = [was[0] - c.x, was[1] - c.y, was[2] - c.z];
      feet(); wake();
    }
    function beside_() { return !W.fly && !car.on && !W.go && car.open > 0.5 && Math.hypot(car.x - W.cam.x, car.z - W.cam.z) < 4.5; }
    function feet() {
      var say = [W.fly ? 0 : 1, car.on ? 1 : 0, W.eyes ? 1 : 0, beside_() ? 1 : 0].join("");
      if (say !== you.told) { you.told = say; if (W.onfoot) W.onfoot({ foot: !W.fly, riding: car.on, eyes: !!W.eyes, beside: beside_() }); }
    }
    function freely(o, d) {
      var l = Math.hypot(d[0], d[1], d[2]) || 1, u = d.map(function (v) { return v / l; }), sx = -u[2] * 0.3, sz = u[0] * 0.3, n = Math.max(8, Math.ceil(l / 0.3)), i, j, a, b, t,
        k = clamp((walls().reduce(function (best, b) { return Math.min(best, Math.hypot(b.x - o[0], b.z - o[2]) < l + 9 ? hitBuilt(o, u, b) : Infinity); }, Infinity) - 0.4) / l, 0, 1);
      function low(t) { var x = o[0] + d[0] * t, z = o[2] + d[2] * t, w = Math.min(0.5, 0.1 + t * l * 0.35); return Math.max(groundAt(x, z), t * l > 0.6 ? Math.max(groundAt(x + sx, z + sz), groundAt(x - sx, z - sz)) : -9) + w > o[1] + d[1] * t; }
      for (i = 1; i <= n && (i - 1) / n < k; i++) if (low(i / n)) {
        a = (i - 1) / n; b = i / n;
        for (j = 0; j < 5; j++) { t = (a + b) / 2; if (low(t)) b = t; else a = t; }
        return Math.min(k, a);
      }
      return k;
    }
    function look(dt) {
      var c = W.cam, V = W.view, m = moves(), out = !W.fly && !W.eyes && !(W.go && W.go.far > 3), k;
      you.slip = you.slip.map(function (v) { return m ? v * Math.max(0, 1 - dt * 5) : 0; });
      you.out = m ? clamp(out ? 1 : 0, you.out - dt * 3.5, you.out + dt * 2.2) : out ? 1 : 0;
      V.x = c.x + you.slip[0]; V.y = c.y + you.slip[1]; V.z = c.z + you.slip[2]; V.yaw = c.yaw; V.pitch = c.pitch;
      if (you.out < 0.001) return;
      var e = ease(you.out), far = (car.on ? 8.6 : 5.0) * (W.w < W.hh ? 1.15 : 1), sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), side = car.on ? 0 : 0.75, head = [V.x, V.y - 0.05, V.z], best = null, p, d;
      function from(up) { p = clamp(clamp(c.pitch - (car.on ? 0.14 : 0.11), -1.25, 0.55) - up, -1.45, 0.55); return [-sy * Math.cos(p) * far + cy * side, -Math.sin(p) * far + (car.on ? 0.9 : 0.45), cy * Math.cos(p) * far + sy * side]; }
      function clear_(up) { return freely(head, from(up).map(function (v) { return v * 1.35; })); }
      k = clear_(0);
      if (k < 0.98 || you.lift > 0.01) [0, 0.3, 0.6, 0.95, 1.25].forEach(function (up) {
        var f = up ? clear_(up) : k, good = f * (1 - up * (0.26 + 0.5 * Math.max(0, c.pitch))) + (Math.abs(up - you.lift) < 0.16 ? 0.05 : 0);
        if (!best || good > best.good) best = { good: good, up: up };
      });
      k = best ? best.up : 0;
      you.lift = m ? you.lift + (k - you.lift) * Math.min(1, dt * 5) : k;
      if (you.lift < 0.005) you.lift = 0;
      d = from(you.lift); k = freely(head, d);
      you.near = m ? (k < you.near ? k : Math.min(k, you.near + dt * 1.1)) : k;
      V.x += d[0] * you.near * e; V.y += (-0.05 + d[1] * you.near) * e; V.z += d[2] * you.near * e;
      V.y = Math.max(V.y, groundAt(V.x, V.z) + 0.45, W.flood + 0.4);
      V.pitch = c.pitch + (p - c.pitch) * e * Math.min(1, you.near * 3);
    }
    function yourPose(t) {
      var P = you.part, c = W.cam, up = [0, 1, 0], X = [1, 0, 0], g = you.gait, h = you.hang, k = ease(you.open), L = [], base, ride = car.on, K = LEGS.you, tall = K.thigh + K.shin, G = gait(you.flow, you.step, K), run = G.run * g;
      var hip = ride ? tall : tall + (G.hip - tall) * g * (1 - h) - dip(you), swing = clamp((G.feet[0].f - G.feet[1].f) / 0.8, -1.2, 1.2) * g * (1 - h);
      function put(name, m) { L.push([P[name], mMul(base, m)]); }
      function bend(a, name) { return kit.mTurn(X, a, P[name].at); }
      if (ride) base = mMul(carBase(), kit.mPut(0, -0.02, 0.36, 1)); else base = mMul(kit.mPut(c.x, you.y + you.soft + hip - tall, c.z, 0.45 + 0.55 * k, k, 0.45 + 0.55 * k), kit.mTurn(up, -you.turn, [0, 0, 0]));
      var lean = bend((ride ? -0.04 : -(0.05 + 0.13 * run) * g - 0.10 * h - dip(you)) - 0.012 * Math.sin(t * 1.6), "coat");
      [["R", 1], ["L", -1]].forEach(function (q, i) {
        var s = q[0], F = G.feet[i], hung = i ? [-0.16, 0.20] : [0.20, 0.36], b = leg_((F.f * g) * (1 - h) + hung[0] * h, hip - F.y * g * (1 - h) - hung[1] * h, K), thigh = bend(ride ? 1.38 : b.hip, "thigh" + s), arm = mMul(lean, bend(ride ? 0.95 : -q[1] * swing * (0.42 + 0.45 * run) + 0.05 + 0.75 * h, "arm" + s));
        put("thigh" + s, thigh); put("shin" + s, mMul(thigh, bend(ride ? -1.22 : -b.knee, "shin" + s)));
        put("arm" + s, arm); put("fore" + s, mMul(arm, bend(ride ? 0.55 : 0.18 + (0.15 + 0.95 * run) * g + 0.5 * h, "fore" + s)));
      });
      put("coat", lean);
      put("head", mMul(lean, mMul(kit.mTurn(up, -clamp(angle(c.yaw - (ride ? car.turn : you.turn)), -1.1, 1.1) * 0.75, P.head.at), kit.mTurn(X, clamp(c.pitch, -0.5, 0.5) * 0.5 + 0.10 * run, P.head.at))));
      put("pack", lean); put("tree", mMul(lean, mMul(kit.mTurn(X, 0.05 * Math.sin(t * 1.9) + (0.05 + 0.08 * run) * g * Math.sin(you.step * 12.566 + 1) - (ride ? 0.012 * car.v : 0), P.tree.at), kit.mTurn([0, 0, 1], 0.05 * Math.sin(t * 1.3 + 2), P.tree.at))));
      if (!ride && !you.air && you.y < W.flood - 0.1) L.push([P.ring, kit.mPut(c.x, W.flood + 0.05, c.z, 1 + 0.10 * Math.sin(t * 2.7) + 0.15 * g, 1, 1 + 0.10 * Math.sin(t * 2.7) + 0.15 * g)]);
      return L;
    }
    function carBase() {
      var k = ease(car.open), wide = 0.25 + 0.75 * k;
      return mMul(kit.mPut(car.x, car.y, car.z, wide, k, wide), mMul(kit.mTurn([0, 1, 0], -car.turn, [0, 0, 0]), mMul(kit.mTurn([1, 0, 0], car.tip, [0, 0.4, 0]), kit.mTurn([0, 0, 1], car.roll, [0, 0.4, 0]))));
    }
    function carPose(t) {
      var P = car.part, base = carBase(), L = [[P.hull, base], [P.lamp, base], [P.flag, mMul(base, kit.mTurn([0, 1, 0], 0.35 * Math.sin(t * 3.1) + 0.12 * Math.sin(t * 7.3), P.flag.at))]];
      WHEEL.z.forEach(function (z, i) { [-1, 1].forEach(function (k) { L.push([P.wheel, mMul(base, mMul(kit.mPut(WHEEL.x * k, WHEEL.r, z, 1), mMul(kit.mTurn([0, 1, 0], i ? 0 : -car.steer * 0.45, [0, 0, 0]), kit.mTurn([1, 0, 0], -car.spin, [0, 0, 0]))))]); }); });
      return L;
    }
    W.self = function (g) {
      var gl = W.gl, u = W.prog.main.u.u_m, m, c = W.cam, foot = !W.fly && !(W.go && W.go.far > 3);
      if (!you.part) return;
      if (g.moving) { you.open = clamp(foot ? 1 : 0, you.open - g.dt * 5, you.open + g.dt * 2.4); car.open = Math.min(1, car.open + g.dt * 2.4); } else { you.open = foot ? 1 : 0; car.open = 1; }
      if (!car.on) sit(g.dt, g.moving);
      function draw_(L) { L.forEach(function (q) { gl.uniformMatrix4fv(u, false, q[1]); gl.drawArrays(gl.TRIANGLES, q[0].first, q[0].n); }); }
      if (car.open > 0.02 && Math.hypot(car.x - W.view.x, car.z - W.view.z) < 260) { g.bind("car"); draw_(carPose(W.t)); }
      if (you.open > 0.02 && you.out > 0.15 && Math.hypot(W.view.x - c.x, W.view.y - c.y, W.view.z - c.z) > 1.1) { g.bind("you"); draw_(yourPose(W.t)); }
      if (W.d.canary && bird.part && Math.hypot(LANDS.canary[0] - W.view.x, LANDS.canary[1] - W.view.z) < 300) { g.bind("bird"); draw_(birdPose(W.t)); if (g.moving && kit.sing && W.d.canary.state === "clear") kit.sing(Math.hypot(LANDS.canary[0] - W.view.x, LANDS.canary[1] - W.view.z)); }
      if (trail.length) { m = strewn(); if (m.n) { upload("scraps", m); g.bind("scraps"); gl.uniformMatrix4fv(u, false, kit.mPut(0, 0, 0, 1)); gl.drawArrays(gl.TRIANGLES, 0, m.n); } }
      feet();
      stopped();
    };
    W.extra = function (g) {
      if (!him.sewn || !W.d.him) return;
      if (g.dt) live(g.dt, g.moving);
      if (W.rise > 0.5) him.seen = true;
      if (him.fade >= 1) { g.bind("him"); parts(); }
    };
    function parts() { var gl = W.gl, u = W.prog.main.u.u_m; hisPose(W.t).forEach(function (q) { gl.uniformMatrix4fv(u, false, q[1]); gl.drawArrays(gl.TRIANGLES, q[0].first, q[0].n); }); }
    W.ghost = function (common, bind) {
      var gl = W.gl;
      if (!him.sewn || !W.d.him || him.fade >= 1 || him.fade <= 0) return;
      common(W.prog.main); bind("him");
      gl.colorMask(false, false, false, false); parts(); gl.colorMask(true, true, true, true);
      gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, him.fade); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      parts();
      gl.disable(gl.BLEND);
    };
    W.glow = function (common, only) {
      if (W.rise < 0.98) return;
      var gl = W.gl, P = [], k, gy, here = him.sewn && W.d.him, c = W.view;
      function one(p, a) { P.push([p, a]); }
      function shade_(x, y, z, r, much) { for (k = 0; k < 12; k++) [null, k, k + 1].forEach(function (i) { var a = i / 12 * 6.2832; one([x + (i === null ? 0 : Math.cos(a) * r), y + 0.05, z + (i === null ? 0 : Math.sin(a) * r)], i === null ? much : 0); }); }
      if (here && !him.wet && him.fade >= 1) shade_(him.x, him.y, him.z, 0.95, 0.55);
      if (you.part && you.open > 0.6 && you.out > 0.5 && !car.on && (gy = groundAt(W.cam.x, W.cam.z)) > W.flood - 0.05) shade_(W.cam.x, gy, W.cam.z, 0.6, 0.5 / (1 + 0.8 * Math.max(0, you.y - gy)));
      if (you.part && car.open > 0.6 && !car.wet) shade_(car.x, car.y, car.z, 2.1, 0.45);
      var dark = P.length;
      if (here && him.point && him.hand && him.raise > 0.7) {
        var hand = him.hand, q = him.point, l = Math.hypot(q.x - hand[0], q.z - hand[2]) || 1, sx = -(q.z - hand[2]) / l, sz = (q.x - hand[0]) / l;
        [[sx * 0.5, 0, sz * 0.5], [0, 0.5, 0]].forEach(function (w) { one(hand, 0.75); [1, -1].forEach(function (s) { one([q.x + s * w[0], q.y + s * w[1], q.z + s * w[2]], 0.22); }); });
      }
      if (W.spoke && moves()) {
        var sp = W.spoke, side = sp.who === "site" ? 0 : 1;
        W.talk.forEach(function (t) { if (t.tops) { var e = t.tops[side]; [[0.12, 0], [0, 0.12]].forEach(function (w) { one([sp.x, sp.y, sp.z], 0.55); one([e[0] + w[0], e[1] + w[1], e[2]], 0.3); one([e[0] - w[0], e[1] - w[1], e[2]], 0.3); }); } });
      }
      W.looks.forEach(function (m, i) {
        var wide = Math.max(0.9, Math.hypot(m.x - c.x, m.z - c.z) * 0.009), a = 0.62 + (moves() ? 0.12 * Math.sin(W.t * 1.4 + i * 1.7) : 0);
        [-1, 1].forEach(function (s) { one([m.x, m.y - 1, m.z], a); one([m.x + s * wide * Math.cos(c.yaw), m.y - 1, m.z + s * wide * Math.sin(c.yaw)], 0); one([m.x, m.y + 44, m.z], 0); });
      });
      if (!P.length) return;
      var n = P.length, F = new Float32Array(n * 4), C = new Uint8Array(F.buffer);
      P.forEach(function (p, i) { var v = p[1], d = 255 * (1 - v); F.set(p[0], i * 4); C.set(i < dark ? [d, d, d, 255] : [90 + 37 * W.night, 218 + 18 * W.night, 202 + 18 * W.night, v * 255], i * 16 + 12); });
      common(W.prog.rays);
      fill("glow", F, n);
      only(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12);
      if (dark) { gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.drawArrays(gl.TRIANGLES, 0, dark); }
      if (n > dark) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, dark, n - dark); }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
    function mused() {
      if (!him.mind || !him.to || him.near || him.called || bare() || clock() > him.mind.until) return null;
      return ((W.d.him || {}).thoughts || {})[him.mind.t === DEB ? "debate" : him.mind.t === MINE ? "mine" : him.mind.t] || null;
    }
    function hisSay() {
      var s = stops().filter(function (q) { return q.t === him.at; })[0];
      if (him.said && clock() < him.said.until) return him.said.text;
      if (him.thinks) return "…";
      if (s && s.kind === "debate") {
        var ps = W.d.debate.points, q = ps.filter(function (p) { return p.state === "open"; })[0] || ps[0];
        return q.words && isNum(q.site_p) && isNum(q.his_p) ? q.words.charAt(0).toUpperCase() + q.words.slice(1) + "? The site says " + q.site_p + "%, I say " + q.his_p + "%." : "The site's view and I argue here.";
      }
      if (s && s.kind === "mine") {
        var f = W.d.him.finds[0], q = W.d.mine.today[W.d.mine.today.length - 1], short = function (v, n) { v = String(v || ""); return v.length > n ? v.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : v; };
        if (f) return "Your find " + f.find + ": " + f.ticker + " " + f.side + (f.state === "rejected" ? ", and I turned it down. " + short(f.no, 120) : f.state === "watching" ? ", and I'm watching it. " + short(f.why, 120) : ", and it's in my plan. " + short(f.why, 120));
        return q ? "\u201c" + short(q.about, 110) + "\u201d Ask me what I make of it." : "A quiet day at the sluice. Ask me about any of your finds.";
      }
      if (!s) return him.called ? "Ask me anything. I've read your book." : him.at ? him.at + ". Ask me about it." : "Ask me anything. I've read your book.";
      return s.t + ": " + (s.kind === "held" ? "I'm " + s.side + (isNum(s.ret) ? ", " + kit.pct(s.ret, 1) : "") + "." : "I'm waiting to go " + s.side + (isNum(s.level) ? " at " + kit.px(s.level) : "") + ".");
    }

    function fail(why) {
      W.gl = null; W.failed = why;
      if (window.console) console[why === "no WebGL" ? "warn" : "error"]("SystemViz: " + why);
      if (W.onfail) W.onfail();
    }
    function program(vs, fs, attribs) {
      var gl = W.gl, p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
        var s = gl.createShader(x[0]);
        gl.shaderSource(s, x[1]);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) || "a shader didn't compile");
        gl.attachShader(p, s);
      });
      attribs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) || "a shader didn't link");
      var u = {};
      for (var i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var nm = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ""); u[nm] = gl.getUniformLocation(p, nm); }
      return { p: p, u: u };
    }
    function fill(name, data, n) {
      var gl = W.gl;
      if (!W.buf[name]) W.buf[name] = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, W.buf[name]);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      W.n[name] = n;
    }
    function upload(name, m) { fill(name, m.f.subarray(0, m.n * 7), m.n); }
    function setup() {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { W.sizes = {}; W.taken = null; wake(); });
      var c = W.canvas = h("canvas", { class: "vz-canvas", "aria-hidden": "true" }), gl = null, opts = { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: "high-performance" };
      try { gl = c.getContext("webgl", opts) || c.getContext("experimental-webgl", opts); } catch (e) { gl = null; }
      if (!gl) { fail("no WebGL"); return; }
      W.gl = gl;
      try {
        var dbg = gl.getExtension("WEBGL_debug_renderer_info");
        W.soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ""));
      } catch (e) {  }
      c.addEventListener("webglcontextlost", function (e) { e.preventDefault(); W.lost = true; if (W.raf) { cancelAnimationFrame(W.raf); W.raf = 0; } W.gone = setTimeout(function () { if (W.lost && W.gl) fail("the graphics card went away"); }, 8000); });
      c.addEventListener("webglcontextrestored", function () { clearTimeout(W.gone); if (!W.gl) return; W.lost = false; W.buf = {}; W.tex = {}; if (start()) kick(); });
      start();
    }
    function start() {
      var gl = W.gl;
      try {
        gl.getExtension("OES_standard_derivatives");
        var four = ["a_pos", "a_nrm", "a_col", "a_misc"];
        W.prog = { main: program(VS, FS, four), sky: program(SKY_VS, SKY, ["a_pos"]), sea: program(SEA_VS, SEA_FS, ["a_pos"]), dots: program(DOT_VS, DOT_FS, ["a_pos", "a_way", "a_col"]),
          rays: program(RAY_VS, RAY_FS, ["a_pos", "a_col"]), screen: program(SCREEN_VS, SCREEN_FS, ["a_pos", "a_uv"]), deep: program(DEEP_VS, DEEP_FS, four), stain: program(SKY_VS, STAIN_FS, ["a_pos"]), flow: program(FLOW_VS, FLOW_FS, ["a_pos", "a_way", "a_col"]) };
        if (!W.phone && !W.soft) { W.prog.trace = program(TRACE_VS, TRACE_FS, four); W.prog.nib = program(SKY_VS, NIB_FS, ["a_pos"]); }
        W.easel = W.sheet = null;
        fill("tri", new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3);
        fill("quad", new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 6);
        W.size = W.phone ? 0 : W.soft ? 512 : 2048;
        W.tex.depth = blank(255);
        if (W.size) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W.size, W.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          var rb = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
          gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W.size, W.size);
          W.fbo = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, W.fbo);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, W.tex.depth, 0);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) W.size = 0;
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }
        W.tex.water = blank(128); W.tex.clouds = blank(0);
        W.tex.speck = tile(128, gl.LUMINANCE_ALPHA, chance(2 * 128 * 128)); W.tex.hatch = tile(W.phone ? 128 : 256, gl.RGBA, etch(W.phone ? 128 : 256));
        picture("water", kit.pics[0]); picture("clouds", kit.pics[1]);
        if (W.d) build();
      } catch (e) { fail(e.message); return false; }
      return true;
    }
    function chance(n) { var rnd = seeded(77), out = new Uint8Array(n); for (var i = 0; i < n; i++) out[i] = rnd() * 256; return out; }
    function tile(n, kind, px) {
      var gl = W.gl, t = blank(0);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, kind, n, n, 0, kind, gl.UNSIGNED_BYTE, px);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
      return t;
    }
    function blank(v) {
      var gl = W.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([v, v, v, v]));
      [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
      return t;
    }
    function picture(name, src) {
      var im = new Image();
      im.onload = function () {
        var gl = W.gl;
        if (!gl || W.lost) return;
        gl.bindTexture(gl.TEXTURE_2D, W.tex[name]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        W.dirty = true; kick();
      };
      im.src = src;
    }

    function light() {
      var mk = W.d.market || {}, he = mk.health ? mk.health.score : 50, gloom = clamp((68 - he) / 48, 0, 1), n = W.night, s = gloom, up = 0.07 + 0.55 * clamp((he - 15) / 60, 0, 1), a = 0.62;
      var fall = (mk.fall || {}).QQQ || {}, v = mk.vix ? mk.vix.value : 18, slope = function (x) { return isNum(x) ? Math.tan(clamp(-x, 0, 0.45) / 0.20 * BEAR) : 0; };
      var warm = mix([3.0, 2.72, 2.2], [2.3, 0.92, 0.42], clamp((50 - he) / 25, 0, 1));
      return { sun: vnorm([Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up)]), gloom: gloom, wave: [slope(fall.now), slope(fall.low), -0.78], chop: 0.16 + 0.62 * clamp((v - 12) / 24, 0, 1), rain: clamp((v - 26) / 14, 0, 1),
        sunC: mix(mix(warm, warm.map(function (x) { return x * 0.42; }), s), mix([0.34, 0.42, 0.62], [0.30, 0.17, 0.15], s), n),
        skyC: mix(mix([0.74, 0.80, 0.86], [0.50, 0.53, 0.56], s), mix([0.100, 0.125, 0.190], [0.090, 0.098, 0.125], s), n),
        gndC: mix(mix([0.42, 0.38, 0.32], [0.25, 0.245, 0.24], s), [0.050, 0.050, 0.064], n),
        low: mix(mix([0.93, 0.80, 0.60], [0.50, 0.44, 0.37], s), mix([0.065, 0.090, 0.150], [0.060, 0.050, 0.055], s), n),
        high: mix(mix([0.33, 0.50, 0.58], [0.135, 0.155, 0.175], s), mix([0.010, 0.016, 0.038], [0.010, 0.012, 0.018], s), n) };
    }
    function vnorm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    function vsub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function vdot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function vcross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function moves() { return kit.moves() && !W.soft; }
    function basis() {
      var c = W.view, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), sp = Math.sin(c.pitch), cp = Math.cos(c.pitch);
      return { f: [sy * cp, sp, -cy * cp], r: [cy, 0, sy], u: [-sy * sp, cp, cy * sp] };
    }

    function glims() {
      var c = W.view, L = W.towers.filter(function (b) { return b.t && W.d.names[b.t] && W.d.names[b.t].held; }).map(function (b) { return [b.x, b.y0 + (b.y1 - b.y0) * 0.45, b.z, 13 + 2.4 * b.a]; });
      if (him.light && W.d.him && him.fade >= 1) L.push(him.light.concat(7.5));
      L.sort(function (a, b) { return Math.hypot(a[0] - c.x, a[2] - c.z) - Math.hypot(b[0] - c.x, b[2] - c.z); });
      W.lamps = new Float32Array(24);
      L.slice(0, 6).forEach(function (q, i) { W.lamps.set(q, i * 4); });
    }
    function canvas_(had, deep) {
      var gl = W.gl, E = had;
      if (E && E.w === W.cw && E.h === W.ch) return E;
      if (E) { gl.deleteTexture(E.tex); if (E.rb) gl.deleteRenderbuffer(E.rb); gl.deleteFramebuffer(E.fbo); }
      E = { w: W.cw, h: W.ch, tex: blank(0), rb: deep ? gl.createRenderbuffer() : null, fbo: gl.createFramebuffer(), fresh: true };
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, E.w, E.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, E.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, E.tex, 0);
      if (deep) { gl.bindRenderbuffer(gl.RENDERBUFFER, E.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, E.w, E.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, E.rb); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return E;
    }
    function whole(only) { var gl = W.gl; gl.bindBuffer(gl.ARRAY_BUFFER, W.buf.tri); only(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    function stain(common, only) {
      var gl = W.gl;
      W.sheet = canvas_(W.sheet);
      if (W.sheet.fresh) {
        W.sheet.fresh = false; W.tex.sheet = null;
        gl.bindFramebuffer(gl.FRAMEBUFFER, W.sheet.fbo);
        gl.viewport(0, 0, W.cw, W.ch); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
        common(W.prog.stain); whole(only);
        gl.enable(gl.DEPTH_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      W.tex.sheet = W.sheet.tex;
    }
    function outline(common, only) {
      var gl = W.gl, P = W.prog.nib;
      common(P);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, W.easel.tex); gl.uniform1i(P.u.u_trace, 4); gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      whole(only);
      gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    }

    function draw(now) {
      var gl = W.gl, P = W.prog, moving = moves(), dt = Math.min(0.1, (now - W.last) / 1000 || 0.03), dark = kit.isDark() ? 1 : 0;
      W.last = now;
      if (moving) { W.t += dt; W.night += (dark - W.night) * Math.min(1, dt * 3); if (Math.abs(dark - W.night) < 0.004) W.night = dark; W.rise = Math.min(1, W.rise + dt / 2.6); }
      else { W.t = 37.5; W.night = dark; W.rise = 1; }
      W.flood = flooded(moving, dt);
      steer(dt, moving);
      look(dt);
      var c = W.view, b = basis(), ar = W.cw / W.ch, half = Math.tan((ar < 0.8 ? 34 : ar < 1.2 ? 28 : 24) * Math.PI / 180), eye = [c.x, c.y, c.z], L = light();
      W.lens = [half * ar, half];
      W.vp = mMul(kit.mLens(half, ar, 0.25, 900), kit.mLook(eye, [c.x + b.f[0], c.y + b.f[1], c.z + b.f[2]]));
      var one = kit.mPut(0, 0, 0, 1), S = 150, sun = L.sun.map(function (v, i) { return i === 1 ? Math.max(v, 0.34) : v; });
      sun = vnorm(sun);
      var sm = mMul(kit.mFlat(S, S * 0.72, 10, 700), kit.mLook([sun[0] * 350, sun[1] * 350, sun[2] * 350], [0, 0, 0]));
      function only(k) { for (var i = 0; i < 4; i++) if (i < k) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i); }
      function bind(name) {
        gl.bindBuffer(gl.ARRAY_BUFFER, W.buf[name]);
        only(4);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
        gl.vertexAttribPointer(1, 4, gl.BYTE, true, 28, 12);
        gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 16);
        gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, 28, 20);
      }
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      var key = sun.join();
      if (W.size && W.shaded !== key) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, W.fbo);
        gl.viewport(0, 0, W.size, W.size);
        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(P.deep.p);
        gl.uniformMatrix4fv(P.deep.u.u_sm, false, sm);
        gl.uniformMatrix4fv(P.deep.u.u_m, false, one);
        bind("world");
        gl.drawArrays(gl.TRIANGLES, 0, W.n.casts);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        W.shaded = key;
      }
      var night = W.night, clear = mix([1.02, 1.22], [0.76, 0.70], L.gloom), lit = clear[0] + (clear[1] - clear[0]) * night, page = mix(INKS.page[0], INKS.page[1], night), pen = mix(INKS.pen[0], INKS.pen[1], night), bone = page.map(function (v) { return v * lit; });
      var twice = !!P.trace && W.nib !== false, pics = [["depth", 0], ["water", 1], ["clouds", 2], ["speck", 5], ["hatch", 6], ["sheet", 7]], q90 = Math.PI / 2;
      function common(p) {
        var u = p.u;
        gl.useProgram(p.p);
        pics.forEach(function (x) { if (!u["u_" + x[0]] || !W.tex[x[0]]) return; gl.activeTexture(gl.TEXTURE0 + x[1]); gl.bindTexture(gl.TEXTURE_2D, W.tex[x[0]]); gl.uniform1i(u["u_" + x[0]], x[1]); });
        if (u.u_res) gl.uniform2f(u.u_res, W.cw, W.ch);
        [["u_eye", eye], ["u_sun", L.sun], ["u_wave", L.wave], ["u_page", page], ["u_bone", bone], ["u_pen", pen], ["u_front", b.f]].forEach(function (x) { if (u[x[0]]) gl.uniform3fv(u[x[0]], x[1]); });
        [["u_time", W.t % 1800], ["u_night", W.night], ["u_gloom", L.gloom], ["u_lit", lit], ["u_shadows", W.size && W.rise > 0.98 ? 1 : 0], ["u_chop", L.chop], ["u_rise", W.rise], ["u_rain", L.rain], ["u_flood", W.flood], ["u_px", clamp(Math.min(W.cw, W.ch * 1.7) / 1350, W.phone ? 0.8 : 0.55, 2.4)], ["u_turn", Math.round(c.yaw / q90) * q90], ["u_went", ((W.went + 0.3 * W.t) % 1024 + 1024) % 1024]].forEach(function (x) { if (u[x[0]]) gl.uniform1f(u[x[0]], x[1]); });
        if (u.u_lamps) gl.uniform4fv(u.u_lamps, W.lamps);
        if (u.u_fold) gl.uniform2f(u.u_fold, twice ? 1.0 : 1.15, twice ? 0.62 : 0.86);
        if (u.u_sm) gl.uniformMatrix4fv(u.u_sm, false, sm);
        if (u.u_vp) gl.uniformMatrix4fv(u.u_vp, false, W.vp);
        if (u.u_m) gl.uniformMatrix4fv(u.u_m, false, one);
        gl.activeTexture(gl.TEXTURE0);
      }
      if (W.eye) W.went += (eye[0] - W.eye[0]) * Math.sin(c.yaw) - (eye[2] - W.eye[2]) * Math.cos(c.yaw);
      W.eye = eye;
      glims();
      stain(common, only);
      gl.viewport(0, 0, W.cw, W.ch);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var real = P.main, again = twice ? 2 : 1, step = dt;
      while (again--) {
      P.main = again ? P.trace : real;
      if (twice) {
        W.easel = again ? canvas_(W.easel, true) : W.easel;
        gl.bindFramebuffer(gl.FRAMEBUFFER, again ? W.easel.fbo : null);
        if (again) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.clearColor(1, 1, 1, 1); }
      }
      common(P.main);
      bind("world");
      var sin = Math.sin(c.yaw), cos = Math.cos(c.yaw), down = Math.abs(Math.sin(c.pitch)) * Math.abs(c.y), flat = Math.cos(c.pitch);
      var from = -1, to = 0, wide = Math.hypot(W.lens[0], 1);
      (c.y > 34 ? W.parts : W.pieces.concat(W.parts.slice(-1))).map(function (q) { return [q[4] ? Math.hypot(q[2] - c.x, q[3] - c.z) : 1e9, q]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) {
        var q = r[1];
        var dx = q[2] - c.x, dz = q[3] - c.z, deep = dx * sin + dz * -cos, side = Math.abs(dx * cos + dz * sin);
        if (q[4] && Math.abs(c.pitch) < 0.9 && (deep < -q[4] || side - (Math.max(deep, 0) * flat + down) * W.lens[0] > q[4] * wide)) return;
        if (from >= 0 && q[0] !== to) { gl.drawArrays(gl.TRIANGLES, from, to - from); from = -1; }
        if (from < 0) from = q[0];
        to = q[0] + q[1];
      });
      if (from >= 0) gl.drawArrays(gl.TRIANGLES, from, to - from);
      [["mid", W.phone ? 105 : 125], ["fine", W.phone ? 30 : 38]].forEach(function (r) {
        var bound = false;
        W.near[r[0]].forEach(function (q) {
          var dx = q[0] - c.x, dz = q[1] - c.z, deep = dx * sin - dz * cos;
          if (!q[3] || Math.hypot(dx, dz, c.y) > r[1] || (Math.abs(c.pitch) < 0.9 && (deep < -6 || Math.abs(dx * cos + dz * sin) - (Math.max(deep, 0) * flat + down) * W.lens[0] > 6 * wide))) return;
          if (!bound) { bind(r[0]); bound = true; }
          gl.drawArrays(gl.TRIANGLES, q[2], q[3]);
        });
      });
      if (W.hub) {
        bind("blades");
        gl.uniformMatrix4fv(P.main.u.u_m, false, mMul(kit.mPut(W.hub[0], W.hub[1], W.hub[2], 1), kit.mTurn([0, 0, 1], -W.t * 0.7, [0, 0, 0])));
        gl.drawArrays(gl.TRIANGLES, 0, W.n.blades);
      }
      if (W.n.rat) {
        W.aim = aim();
        bind("rat");
        gl.uniformMatrix4fv(P.main.u.u_m, false, turned(W.aim));
        gl.drawArrays(gl.TRIANGLES, 0, W.n.rat);
      }
      if (W.extra) W.extra({ gl: gl, prog: P.main, bind: bind, t: W.t, dt: step, moving: moving });
      W.self({ bind: bind, dt: step, moving: moving });
      if (W.n.ships) ride(bind, L.chop);
      hover(bind, step, moving);
      if (!again) onAir(common, only, now);
      step = 0;
      }
      common(P.sky);
      gl.uniform3fv(P.sky.u.u_right, b.r); gl.uniform3fv(P.sky.u.u_up, b.u); gl.uniform3fv(P.sky.u.u_fwd, b.f); gl.uniform2fv(P.sky.u.u_lens, W.lens);
      gl.bindBuffer(gl.ARRAY_BUFFER, W.buf.tri);
      only(1);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (twice) outline(common, only);
      if (W.ghost) W.ghost(common, bind);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      if (W.glow) W.glow(common, only);
      if (c.y > W.flood) {
        common(P.sea);
        gl.uniform3f(P.sea.u.u_at, c.x, W.flood, c.z);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindBuffer(gl.ARRAY_BUFFER, W.buf.quad);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      pour(common, only);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (W.n.rays) {
        common(P.rays);
        gl.bindBuffer(gl.ARRAY_BUFFER, W.buf.rays);
        only(2);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
        gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12);
        gl.drawArrays(gl.TRIANGLES, 0, W.n.rays);
      }
      shine(common, only);
      guarded(common, only);
      if (W.n.dots) {
        common(P.dots);
        gl.uniform1f(P.dots.u.u_scale, W.ch / (2 * half));
        gl.bindBuffer(gl.ARRAY_BUFFER, W.buf.dots);
        only(3);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 12);
        gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 32, 28);
        gl.drawArrays(gl.POINTS, 0, W.n.dots);
      }
      gl.depthMask(true);
      gl.activeTexture(gl.TEXTURE0);
      tags(now);
    }

    function landAt(x, z) {
      var a = W.land ? W.land.at(x, z) : null, b = isleAt(x, z);
      return a === null ? b : b === null || a > b ? a : b;
    }
    function rockAt(q, x, z) {
      var dx = x - q.x, dz = z - q.z, w = 2 * Math.PI / q.n, l = Math.hypot(dx, dz), a = Math.atan2(dz, dx), c = (((a - q.turn) % w) + w) % w - w / 2, R = l * Math.cos(c) / Math.cos(w / 2), top;
      if (R >= q.foot) return -9;
      top = q.y1 + (q.tilt[0] * dx + q.tilt[1] * dz) / Math.max(l, q.r);
      return R <= q.r ? q.y1 + (q.tilt[0] * dx + q.tilt[1] * dz) / q.r : q.y0 + (q.foot - R) / (q.foot - q.r) * (top - q.y0);
    }
    function groundAt(x, z) {
      var y = FLOOR + W.flood;
      for (var r = 0; r < W.rocks.length; r++) { var R = W.rocks[r]; if (Math.abs(x - R.x) < R.foot && Math.abs(z - R.z) < R.foot) y = Math.max(y, rockAt(R, x, z)); }
      W.towers.forEach(function (b) { if (Math.abs(x - b.x) < b.a + LIP && Math.abs(z - b.z) < b.c + LIP) y = Math.max(y, b.y0); });
      for (var i = 0; i < W.grid.length; i++) { var g = W.grid[i], dx = x - g[0], dz = z - g[1]; if (dx * dx + dz * dz < g[3] * g[3] && g[2] > y) y = g[2]; }
      var up = landAt(x, z);
      return up !== null && up > y ? up : y;
    }
    function steer(dt, moving) {
      var c = W.cam, k = W.keys, g = W.go;
      if (g) {
        g.t = moving ? g.t + dt / g.secs : 1;
        var q = ease(g.t), arc = g.arc * 4 * q * (1 - q);
        c.x = g.a.x + (g.b.x - g.a.x) * q; c.z = g.a.z + (g.b.z - g.a.z) * q; c.y = g.a.y + (g.b.y - g.a.y) * q + arc;
        c.yaw = g.a.yaw + g.turn * q; c.pitch = g.a.pitch + (g.b.pitch - g.a.pitch) * q;
        c.y = Math.max(c.y, groundAt(c.x, c.z) + 1.2);
        if (!W.fly && g.far > 3) { you.y = c.y - EYE; you.air = false; you.pace = you.flow = you.gait = you.soft = 0; you.turn = c.yaw; if (car.on) { car.x = c.x; car.z = c.z; car.turn = c.yaw; car.open = 0; } }
        else if (!W.fly && !car.on) { weigh(you, c, moving ? dt : 0); if (!moving) { you.y = groundAt(c.x, c.z); you.air = false; } eased(you, dt, moving); you.gait *= moving ? Math.max(0, 1 - dt * 12) : 0; }
        if (g.t >= 1) { W.go = null; c.yaw = g.b.yaw; W.dirty = true; if (g.done) g.done(); }
        return;
      }
      var fwd = (k.w ? 1 : 0) - (k.s ? 1 : 0), side = (k.d ? 1 : 0) - (k.a ? 1 : 0), turn = (k.right ? 1 : 0) - (k.left ? 1 : 0), up = (k.r ? 1 : 0) - (k.f ? 1 : 0);
      if (W.stick) { side += W.stick[0]; fwd -= W.stick[1]; }
      var v = clamp(c.y * 0.75, 9, 60) * (k.shift ? 2.6 : 1), sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), l = Math.hypot(fwd, side), m = Math.min(1, l), way = l ? [(sy * fwd + cy * side) / l, (-cy * fwd + sy * side) / l] : null, want = 0;
      if (!W.fly && car.on) { drive(dt, moving, fwd, side, turn); return; }
      if (turn) { c.yaw += turn * dt * 1.5; you.looked = W.t; }
      if (W.fly) {
        if (way) { c.x = clamp(c.x + way[0] * m * v * dt, -330, 330); c.z = clamp(c.z + way[1] * m * v * dt, -330, 330); }
        if (up) c.y = clamp(c.y + up * v * 0.7 * dt, 3, 190);
        c.y = Math.max(c.y, groundAt(c.x, c.z) + 3);
        return;
      }
      if (you.path) {
        you.path.stuck += dt;
        if (you.path.stuck > 0.8 && (you.path.anew = (you.path.anew || 0) + 1) < 3) { you.path.pts = route(c.x, c.z, you.path.to.x, you.path.to.z, 0.6, true, posts()) || you.path.pts; you.path.best = 1e9; you.path.stuck = 0; }
        var q_ = along(0.4);
        if (!q_) return;
        way = [Math.sin(q_.yaw), -Math.cos(q_.yaw)]; want = clamp(q_.left * 1.2, FEET.walk, FEET.run);
        c.yaw += angle(q_.yaw - c.yaw) * Math.min(1, dt * 2.6); c.pitch += (0 - c.pitch) * Math.min(1, dt * 1.5);
        if (!you.air && barred(you, c.x, c.z, way[0], way[1]) && Math.max(groundAt(c.x + way[0] * FEET.reach, c.z + way[1] * FEET.reach), groundAt(c.x + way[0] * 0.6, c.z + way[1] * 0.6)) - Math.max(you.y, W.flood) < FEET.jump) { if (moving) hop(you, FEET.jump + above(you)); else jump(); }
      } else if (way) want = W.stick ? FEET.walk * Math.min(1, m / 0.7) + (FEET.run - FEET.walk) * clamp((m - 0.75) / 0.25, 0, 1) : k.shift ? FEET.run : FEET.walk;
      afoot(dt, moving, way, want);
      if (way && W.onwatch && atTheDoor(c.x, c.z, c.yaw)) { W.wasIn = true; you.path = null; W.keys = {}; W.stick = null; W.onwatch(); }
      c.y += (you.y + EYE - dip(you) * 1.3 - c.y) * (moving ? Math.min(1, dt * 11) : 1);
      c.y = Math.max(c.y, groundAt(c.x, c.z) + 1);
    }
    function busy() { var k = W.keys; return !!(W.go || W.stick || k.w || k.s || k.a || k.d || k.left || k.right || k.r || k.f || you.path || you.air || you.pace > 0.01 || car.v || (him.sewn && W.d.him && him.fade < 1)); }
    var NEAR = 48;
    function travel(to, secs, done) {
      var c = W.cam, far = Math.hypot(to.x - c.x, to.z - c.z);
      var way = !W.fly && !W.eyes && moves() && you.open > 0.5 && far > 2.5 && far < (car.on ? 420 : NEAR) ? route(c.x, c.z, to.x, to.z, car.on ? 1.7 : 0.6, !car.on, posts()) : null;
      if (way && !car.on && way.reduce(function (q, p) { return { x: p.x, z: p.z, l: q.l + Math.hypot(p.x - q.x, p.z - q.z) }; }, { x: c.x, z: c.z, l: 0 }).l > NEAR * 1.4) way = null;
      if (way) {
        W.go = null;
        you.path = { pts: way, to: to, done: done, best: 1e9, stuck: 0 };
        wake();
        return;
      }
      carry(to, secs, done);
    }
    function carry(to, secs, done) {
      var c = W.cam, far = Math.hypot(to.x - c.x, to.z - c.z);
      you.path = null; you.pace = 0; if (far > 3) you.air = false;
      W.go = { far: far, a: { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }, b: to, t: 0, turn: angle(to.yaw - c.yaw), secs: secs || clamp(far / 45, 0.9, 3.2), arc: far > 30 && c.y < 20 && to.y < 20 ? clamp(far * 0.16, 4, 30) : 0, done: done };
      wake();
    }
    function visit(x, z, y, back) {
      var c = W.cam, dx = c.x - x, dz = c.z - z, l = Math.hypot(dx, dz) || 1;
      if (l < 0.5) { dx = 0; dz = 1; l = 1; }
      var px = x + dx / l * back, pz = z + dz / l * back;
      if (!W.fly || y < 12) { var at = clear(px, pz, 1); px = at.x; pz = at.z; }
      var py = W.fly ? clamp(y + back * 0.42, 5, 120) : groundAt(px, pz) + EYE;
      travel({ x: px, y: py, z: pz, yaw: Math.atan2(x - px, -(z - pz)), pitch: clamp(Math.atan2(y - py, Math.hypot(x - px, z - pz)), -1.2, 0.9) });
    }
    function room() {
      var q = W.stage.parentNode.querySelector(".vz-panel:not(.hidden)"), top = W.phone ? 122 : 84, low = q && q.offsetWidth > W.w * 0.6 ? q.offsetTop : W.hh;
      return low - top > 90 ? [top, low - 8] : [top, W.hh - 8];
    }
    function level(y, far) { var q = room(); return clamp(Math.atan2(y - W.cam.y, far) - Math.atan((1 - (q[0] + q[1]) / W.hh) * W.lens[1]), -1.35, 1.1); }
    function face(b) {
      var c = W.cam, q = room(), tall = b.y1 - Math.max(b.y0, 0), part = (q[1] - q[0]) / W.hh * 0.86, need = Math.max(((b.wide || b.a) + 0.9) / W.lens[0] + b.c, (tall + 1.5) / (2 * W.lens[1] * part)), from = b.wide && W.beam[0] ? W.beam[0].yaw + 0.7 : Math.atan2(c.x - b.x, c.z - b.z), best = null;
      need = W.fly ? clamp(need * 1.12, 19, b.wide ? 110 : 74) : clamp(need, 10, b.wide ? 56 : W.phone ? 26 : 21);
      (W.fly ? [1, 1.15] : [1, 0.86, 0.72, 0.6]).forEach(function (k, j) {
        for (var i = 0; i < 24; i++) {
          var a = i * Math.PI / 12, far = Math.max(need * k, b.a + 3.5), x = b.x + Math.sin(a) * far, z = b.z + Math.cos(a) * far, y = W.fly ? Math.max(Math.max(b.y0, 0) + tall * 0.5 + far * 0.40, groundAt(x, z) + 4) : groundAt(x, z) + EYE;
          var turn = Math.abs(Math.atan2(Math.sin(a - from), Math.cos(a - from))), south = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), bad = W.fly ? 0 : open(x, z, 0.9) ? 0 : 50;
          [0.08, 0.7].forEach(function (up) { [-0.6, 0.6].forEach(function (s) {
            var to = [b.x + Math.cos(a) * b.a * s, Math.max(b.y0, 0) + tall * up, b.z - Math.sin(a) * b.c * s], d = vsub(to, [x, y, z]), l = Math.hypot(d[0], d[1], d[2]), e = vnorm(d);
            if (W.towers.concat(W.solid).some(function (o) { return o !== b && hitBuilt([x, y, z], e, o) < l; }) || meetsLand([x, y, z], e, l - 1) < Infinity) bad += 2;
          }); });
          var cost = turn * 0.55 + south * 0.45 + bad + j * 1.1;
          if (!best || cost < best.cost) best = { cost: cost, x: x, y: y, z: z, far: far };
        }
      });
      var was = c.y;
      c.y = best.y;
      var pitch = level(Math.max(b.y0, 0) + tall * (b.wide && !W.fly ? 0.74 : 0.5), best.far);
      c.y = was;
      travel({ x: best.x, y: best.y, z: best.z, yaw: Math.atan2(b.x - best.x, -(b.z - best.z)), pitch: pitch });
    }
    function reveal(t) {
      var b = t && (t.kind === "name" || t.kind === "ship") && t.b, p = b && !W.go && project(b.x, b.y1, b.z), d = b && project(b.x, Math.max(b.y0, 0), b.z), q = room();
      if (p && d && (d[1] > q[1] || p[1] > q[1])) { var c = W.cam; travel({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: level((b.y1 + Math.max(b.y0, 0)) / 2, Math.hypot(b.x - c.x, b.z - c.z)) }, 0.7); }
    }
    function aside() { var q = W.stage.parentNode.querySelector(".vz-panel:not(.hidden)"); return q && q.offsetLeft > W.w * 0.4 ? Math.atan((1 - q.offsetLeft / W.w) * W.lens[0]) : 0; }
    function stare(from, to, side) {
      var dx = to[0] - from[0], dz = to[2] - from[2];
      travel({ x: from[0], y: from[1], z: from[2], yaw: Math.atan2(dx, -dz) + (side || 0), pitch: clamp(Math.atan2(to[1] - from[1], Math.hypot(dx, dz)), -1.2, 0.9) });
    }
    function overview(now) {
      var to = W.cw < W.ch ? { x: -8, y: 80, z: 184, yaw: 0, pitch: -0.46 } : { x: 0, y: 72, z: 178, yaw: 0, pitch: -0.31 };
      var q = W.stage.parentNode.querySelector(".vz-panel:not(.hidden)"), side = q && q.offsetLeft > W.w * 0.4 ? 1 - q.offsetLeft / W.w : 0;
      to.x = side * 82 * W.w / W.hh;
      W.fly = true; you.path = null; car.on = false; car.v = 0;
      if (now) Object.assign(W.cam, to); else travel(to);
      if (W.onmode) W.onmode();
    }
    function mode(fly) {
      if (fly === W.fly) return;
      W.fly = fly; you.path = null; car.on = false; car.v = 0;
      var c = W.cam, b = basis();
      if (fly) travel({ x: c.x - b.f[0] * 24, y: 34, z: c.z - b.f[2] * 24, yaw: c.yaw, pitch: -0.5 }, 1.4);
      else {
        var t = b.f[1] < -0.05 ? Math.min(c.y / -b.f[1], 160) : 40, x = clamp(c.x + b.f[0] * t * 0.8, -300, 300), z = clamp(c.z + b.f[2] * t * 0.8, -300, 300);
        var at = clear(x, z, 1.2); x = at.x; z = at.z;
        travel({ x: x, y: groundAt(x, z) + EYE, z: z, yaw: c.yaw, pitch: 0.02 }, 1.6);
      }
      if (W.onmode) W.onmode();
      wake();
    }

    function rayAt(px, py) {
      var b = basis(), x = (px / W.w * 2 - 1) * W.lens[0], y = (1 - py / W.hh * 2) * W.lens[1];
      return vnorm([0, 1, 2].map(function (i) { return b.f[i] + b.r[i] * x + b.u[i] * y; }));
    }
    function hitCyl(o, d, t) {
      var ox = o[0] - t.x, oz = o[2] - t.z, a = d[0] * d[0] + d[2] * d[2], b = ox * d[0] + oz * d[2], q = b * b - a * (ox * ox + oz * oz - t.r * t.r), s;
      if (a > 1e-9 && q >= 0) { s = (-b - Math.sqrt(q)) / a; var y = o[1] + d[1] * s; if (s > 0 && y >= t.y0 && y <= t.y1) return s; }
      if (d[1] < -1e-6 && o[1] > t.y1) { s = (t.y1 - o[1]) / d[1]; var hx = ox + d[0] * s, hz = oz + d[2] * s; if (hx * hx + hz * hz <= t.r * t.r) return s; }
      return Infinity;
    }
    function hitBox(o, d, b) {
      var lo = 0, hi = Infinity;
      for (var i = 0; i < 3; i++) {
        var a = [b[0], b[2], b[4]][i], z = [b[1], b[3], b[5]][i];
        if (Math.abs(d[i]) < 1e-9) { if (o[i] < a || o[i] > z) return Infinity; continue; }
        var p = (a - o[i]) / d[i], q = (z - o[i]) / d[i];
        lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q));
      }
      return lo <= hi && hi > 0 ? lo : Infinity;
    }
    function hitBuilt(o, d, b) { return b.boxes.reduce(function (q, x) { return Math.min(q, hitBox(o, d, x)); }, Infinity); }
    function hitRow(o, d, t) {
      var n = t.n, best = Infinity;
      t.at = null;
      if (Math.abs(d[2]) < 1e-6) return best;
      ["c", "p"].forEach(function (side) {
        var s = (n.z + (side === "c" ? -ROW : ROW) - o[2]) / d[2], x = o[0] + d[0] * s - n.x, y = o[1] + d[1] * s;
        if (s <= 0 || s >= best || Math.abs(x) > SPAN + 0.3 || y < -0.1) return;
        var k = -1, near = 0.3, st = n.strikes;
        if (st) { st.at.forEach(function (at, i) { var q = Math.abs(strikeX(at) - x); if (q < near) { near = q; k = i; } }); if (k < 0 || y > 0.5 + TALL * st[side][k] / st.most + (st[side === "c" ? "ycall" : "yput"] === k ? 1.4 : 0)) return; }
        else { var w = n.walls, lv = side === "c" ? w.call : w.put; if (!isNum(lv) || Math.abs(strikeX(lv / w.spot - 1) - x) > 0.45 || y > 2) return; }
        best = s; t.at = [side, k];
      });
      return best;
    }
    function meetsLand(o, d, most) {
      if (!W.land || (d[1] > 0.02 && o[1] > 80)) return Infinity;
      for (var s = 1, was = 0; s < most; was = s, s += clamp(s * 0.025, 0.7, 5)) {
        var y = landAt(o[0] + d[0] * s, o[2] + d[2] * s);
        if (y === null || y < 0.05 || o[1] + d[1] * s > y) continue;
        for (var k = 0; k < 7; k++) { var m = (was + s) / 2; y = landAt(o[0] + d[0] * m, o[2] + d[2] * m); if (y !== null && o[1] + d[1] * m <= y) s = m; else was = m; }
        return s;
      }
      return Infinity;
    }
    function beneath(px, py) {
      var best = null;
      W.things.forEach(function (t) {
        var gold = t.kind === "fleck" || t.kind === "idea";
        if (t.kind !== "name" && !gold) return;
        var a = project(t.x, gold ? t.y0 : Math.max(0, t.b.y0), t.z), b = project(t.x, t.y1, t.z);
        if (!a || !b) return;
        var dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = Math.hypot(px - a[0] - dx * k, py - a[1] - dy * k);
        if (q < 14 && (!best || q < best.q)) best = { q: q, s: a[2], t: t };
      });
      return best;
    }
    function pickAt(px, py, press) {
      var o = [W.view.x, W.view.y, W.view.z], d = rayAt(px, py), best = null, pane = null, s = d[1] < 0 ? (Math.max(0.6, W.flood) - o[1]) / d[1] : Infinity, reach = 460;
      W.things.forEach(function (t) {
        var q = t.kind === "island" || t.kind === "shield" ? Infinity : t.kind === "strikes" ? hitRow(o, d, t) : t.kind === "name" || t.kind === "lamp" ? hitBuilt(o, d, t.b) : t.kind === "crack" || t.kind === "patch" ? hitCrack(o, d, t) : t.kind === "dam" ? (hitDam(o, d) || { l: Infinity }).l : t.box ? hitBox(o, d, t.box) : t.kind === "farm" && !t.d && t.r > 10 && o[1] < 40 && Math.hypot(o[0] - t.x, o[2] - t.z) < 55 ? hitCyl(o, d, { x: t.x, z: t.z, r: t.r, y0: 0, y1: 1.1 }) : hitCyl(o, d, t);
        if (t.kind === "fleck" || t.kind === "idea") q -= 3;
        if (q < (t.kind === "ship" ? 700 : reach) && (!best || q < best.s)) best = { s: q, t: t, at: t.at };
      });
      if (him.sewn && W.d.him) { var hq = hitCyl(o, d, { x: him.x, z: him.z, r: W.fly ? 2.2 : 0.95, y0: him.y - 0.3, y1: him.y + 2.7 }); if (hq < reach && (!best || hq < best.s)) best = { s: hq, t: { kind: "him", x: him.x, z: him.z, r: 1, y0: 0, y1: 2.6 } }; }
      if (!car.on && car.open > 0.5) { var bq = hitCyl(o, d, { x: car.x, z: car.z, r: W.fly ? 2.4 : 1.7, y0: car.y, y1: car.y + 2 }); if (bq < reach && (!best || bq < best.s)) best = { s: bq, t: { kind: "car", x: car.x, z: car.z, r: 1.6, y0: car.y, y1: car.y + 2 } }; }
      var land_ = meetsLand(o, d, Math.min(reach, s + 3, best ? best.s : 1e9));
      var on_ = land_ < Infinity && [o[0] + d[0] * land_, o[2] + d[2] * land_], isle_ = on_ && isleAt(on_[0], on_[1]) !== null && W.things.filter(function (t) { return t.kind === "island" && Math.hypot(on_[0] - t.x, on_[1] - t.z) < t.r; })[0];
      if (isle_) { var by_ = press && beneath(px, py); return by_ && by_.s < land_ ? by_ : { s: land_, t: isle_ }; }
      if (land_ < Infinity) { var near = press && beneath(px, py); return near && near.s < land_ ? near : press ? { s: land_, t: { kind: "land" }, spot: [o[0] + d[0] * land_, o[2] + d[2] * land_] } : null; }
      if (best && best.s < s + 3) return best;
      var by = press && beneath(px, py);
      if (by) return by;
      W.things.forEach(function (t) { var q = t.kind === "shield" ? hitShield(o, d, t.K) : Infinity; if (q < Math.min(s, reach) && (!pane || q < pane.s)) pane = { s: q, t: t }; });
      if (pane && !best) return pane;
      if (s < reach) {
        var x = o[0] + d[0] * s, z = o[2] + d[2] * s;
        for (var i = 0; i < W.things.length; i++) { var t = W.things[i]; if (t.kind === "island" && Math.hypot(x - t.x, z - t.z) < t.r) return { s: s, t: t }; }
        return press ? { s: s, t: { kind: "sea" }, spot: [x, z] } : null;
      }
      if (best) return best;
      var a = Math.atan2(d[0], -d[2]), el = Math.asin(clamp(d[1], -1, 1)), L = light(), off = a - L.wave[2], H = Math.max(L.wave[0], L.wave[1]) * Math.exp(-0.85 * Math.pow(off, 4));
      if (Math.acos(clamp(d[0] * L.sun[0] + d[1] * L.sun[1] + d[2] * L.sun[2], -1, 1)) < 0.07) return { s: 999, t: { kind: "sun" } };
      if (H > 0.01 && el < H + 0.012 && el > -0.02) return { s: 999, t: { kind: "wave" } };
      return press ? { s: 999, t: { kind: "sun" } } : null;
    }

    function project(x, y, z) {
      var m = W.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (w <= 0.3) return null;
      return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * W.w, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * W.hh, w];
    }
    function bare() { return !!W.bare && moves(); }
    function nameOf(t) {
      var n = t.n;
      return t.kind === "name" ? [t.t, n.held || "", n.held ? "vz-l-held " + n.held : n.sideboard ? "vz-l-side" : "vz-l-name", t.y1 + 1.4] : t.kind === "road" ? [t.step[0], kit.hours(t.step[2]), "vz-l-mark", t.top + 3] : t.kind === "ship" ? [t.s.short, t.s.say || "", "vz-l-mark", 7]
        : t.kind === "farm" && t.d ? [t.d.name, "", "vz-l-mark", t.y1 + 0.6] : t.kind === "balloon" ? [t.b.name || "ANT's balloon", t.b.say || "", "vz-l-mark", 9] : t.kind === "point" ? [t.p.about.charAt(0).toUpperCase() + t.p.about.slice(1), "", "vz-l-name", t.y1 + 0.9] : t.kind === "side" ? [t.who === "site" ? "The site's view" : "His view", "", "vz-l-mark", t.y1 + 0.5] : t.kind === "island" ? [t.d.name, t.d.stage || "", "vz-l-isle", 8]
        : [{ lamp: "The lamp", balloon: "ANT's balloon", farm: "The farm", find: "The riverbed", mine: "The mine", studio: "The newsroom", dam: "The dam", canary: "The canary", desk: "His desk" }[t.kind], "", "vz-l-mark", Math.min(t.y1 || 5, 9) + 1];
    }
    function within(t) {
      var s = W.close || {}, q = t.kind === "strikes" ? W.things.filter(function (x) { return x.kind === "name" && x.t === t.t; })[0] : t;
      return !W.fly && !!q && isNum(q.x) && (q === s.t || q === (s.sent && s.sent.t) || gapTo(q, W.cam.x, W.cam.z) <= (q.kind === "island" ? 0 : NAMED));
    }
    function walkTo(q) {
      var t = q.t.kind === "strikes" ? W.things.filter(function (x) { return x.kind === "name" && x.t === q.t.t; })[0] : q.t.kind === "roadahead" ? W.things.filter(function (x) { return x.kind === "road" && x.last; })[0] || q.t : q.t;
      W.close = Object.assign(W.close || { t: null, k: 0, last: 0 }, { sent: { t: t, at: null } });
      if (W.fly) { W.fly = false; if (W.onmode) W.onmode(); }
      go({ t: t });
    }
    function standing(now, used) {
      var s = W.close || (W.close = { t: null, k: 0, last: now }), c = W.cam, dt = clamp((now - s.last) / 1000, 0, 0.2), t = null, el = s.el;
      s.last = now;
      if (bare() && !W.fly && !W.go && W.rise > 0.98) {
        if (s.sent && !s.sent.at) s.sent.at = [c.x, c.z];
        if (s.sent && Math.hypot(c.x - s.sent.at[0], c.z - s.sent.at[1]) > 2.5) s.sent = null;
        t = s.sent && STANDS.test(s.sent.t.kind) ? s.sent.t : stoodBefore(W.things, c.x, c.z, c.yaw, s.t);
      }
      if (t !== s.want) { s.want = t; s.since = now; }
      if (t !== s.t && !s.sent && now - s.since < 150) t = s.t;
      if (t && s.t && t !== s.t && nameOf(t)[0] === nameOf(s.t)[0]) s.t = t;
      if (t !== s.t) { s.k -= dt / 0.25; if (s.k <= 0 || !s.t) { s.t = t; s.k = 0; } } else if (t) s.k = Math.min(1, s.k + dt / 0.35);
      if (!s.t) { if (el) el.className = "hidden"; return; }
      if (!el || !el.isConnected) el = s.el = W.tagBox.appendChild(h("span", null, h("b"), h("i")));
      var n = nameOf(s.t), p = project(s.t.x, n[3], s.t.z) || [W.w / 2, 0], size = sized({ cls: "vz-l-near " + n[2], text: n[0], sub: n[1] }), wd = size[0] + 2, x = clamp(p[0], wd / 2 + 6, W.w - wd / 2 - 6), low = W.phone ? 146 : 112, y = clamp(p[1], low, W.hh - 12);
      [0, 21, 42, -21, 63, 84].some(function (d) {
        var b = [x - wd / 2, y + d - size[1], x + wd / 2, y + d];
        if (b[1] < low - size[1] - 2 || b[3] > W.hh - 4 || used.some(function (u) { return b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]; })) return false;
        y += d;
        return true;
      });
      el.className = "vz-l vz-l-near " + n[2];
      if (el.firstChild.textContent !== n[0]) el.firstChild.textContent = n[0];
      if (el.lastChild.textContent !== n[1]) el.lastChild.textContent = n[1];
      el.style.opacity = s.k.toFixed(2);
      el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px) translate(-50%,-100%)";
    }
    function wanted() {
      var out = [], c = W.cam, d = W.d, high = c.y > 22;
      function put(rank, x, y, z, text, cls, t, sub, keep) { out.push({ rank: rank, x: x, y: y, z: z, text: text, cls: cls, t: t, sub: sub, keep: keep }); }
      W.things.forEach(function (t) {
        var far = Math.hypot(t.x - c.x, t.z - c.z);
        if (t.kind === "name") {
          var n = t.n, b = 1.4, g = W.group && n.group === W.group ? d.groups.filter(function (q) { return q.id === W.group; })[0] : null;
          if (g) put(0.6 + far / 1000, t.x, t.y1 + b, t.z, t.t, "vz-l-name vz-l-group", t, g.label + (n.held ? ", " + n.held : ""));
          else if (n.held) put(2 + far / 1000, t.x, t.y1 + b, t.z, t.t, "vz-l-held", t, n.held);
          else if (far < (high ? 95 : 60)) put(5 + far / 1000 - (n.sideboard ? 0.3 : 0), t.x, t.y1 + b, t.z, t.t, n.sideboard ? "vz-l-side" : "vz-l-name", t);
        } else if (t.kind === "island") { if (far > t.r * 0.9 || high) put(high ? 1 + far / 1000 : 4, t.x, high ? 1.5 : 8, t.z + (high ? t.r * 0.86 : 0), t.d.name, "vz-l-isle", t, t.d.stage || ""); }
        else if (t.kind === "ship") put(3.4, t.x, t.y1 + 0.8, t.z, t.s.short, "vz-l-mark", t, t.s.say || "");
        else if (t.kind === "balloon" && t.r > 5) put(3.2, t.x, t.y1 + 1.5, t.z, t.b.name || "ANT's balloon", "vz-l-mark", t, t.b.say || "");
        else if (t.kind === "farm" && t.d) { if (far < 46) put(3.55 + far / 1000, t.x, t.y1 + 0.6, t.z, t.d.name, "vz-l-mark", t); }
        else if (t.kind === "farm" && t.r > 10) { if (far > 46) put(3.6, t.x, 9, t.z, "The farm", "vz-l-mark", t); }
        else if (t.kind === "find" && t === W.firstFind) put(3.7, LANDS.river[0], 5, LANDS.river[1], "The riverbed", "vz-l-mark", t);
        else if (t.kind === "mine" && t.first) put(3.15, t.x, 14.5, t.z, "The mine", "vz-l-mark", t, t.d.n.today ? t.d.n.today + (t.d.n.today === 1 ? " find" : " finds") + " today" : "");
        else if (t.kind === "studio") { if (high || far > 48) put(3.12, t.x, t.y1 + 1, t.z, "The newsroom", "vz-l-mark", t, "on air"); }
        else if (t.kind === "canary") put(t.d.state === "out" ? 0.9 : t.d.state === "warn" ? 1.9 : 3.11, t.x, t.y1 + 0.8, t.z, "The canary", "vz-l-mark", t, { out: "down: get out", warn: "quiet: a warning", clear: "singing", blind: "can't tell", none: "resting" }[t.d.state]);
        else if (t.kind === "dam") put(3.13, t.x, t.y1 + 2.5, t.z, "The dam", "vz-l-mark", t, t.d.tell || t.d.word.toLowerCase());
        else if (t.kind === "road" && t.last) put(3.1, t.x, t.top + 5, t.z, "The road: " + kit.hours(t.step[2]), "vz-l-mark", t);
        else if (t.kind === "desk" && far < 120) put(3.8, t.x, 5.2, t.z, "His desk", "vz-l-mark", t);
        else if (t.kind === "talk" && (high || far > 34)) put(3.05, t.x, 9, t.z, "The debate", "vz-l-mark", t);
        else if (t.kind === "side" && !high && far < 60) put(3.06, t.x, t.y1 + 0.5, t.z, t.who === "site" ? "The site's view" : "His view", "vz-l-mark", t);
        else if (t.kind === "point" && !high && far < 45) put(2.9 + far / 1000, t.x, t.y1 + 0.9, t.z, t.p.about.charAt(0).toUpperCase() + t.p.about.slice(1), "vz-l-name", t, { open: "still open", conceded: t.p.conceded === "him" ? "he conceded" : "the site conceded", agreed: "they met", settled: "settled" }[t.p.state] || "not graded");
        else if (t.kind === "shield") put(3.36, t.x, t.y1 + 1, t.z, "The shield", "vz-l-mark", t, { solid: "whole", half: "half as bright", thin: "thin", cracked: "cracked", unread: "no reading" }[t.d.look] + (t.d.press === "rising" ? ", bent in" : ""));
        else if (t.kind === "lamp") put(3.3, t.x, t.y1 + 2, t.z, "The lamp", "vz-l-mark", t, t.on ? "on " + t.on : "dark");
      });
      W.lines.forEach(function (q) { if (Math.hypot(q.at[0] - c.x, q.at[2] - c.z) < (q.far || 430)) put(3.9, q.at[0], q.at[1] + 6.5, q.at[2], q.name, "vz-l-name", null, q.says); });
      if (him.sewn && d.him && !him.near && him.fade > 0.5) put(0.5, him.x, him.y + 2.75, him.z, "The paper trader", "vz-l-him", null, him.to ? "off to " + him.to.t : him.at ? (him.at === DEB || him.at === MINE ? "at " : "by ") + him.at : "");
      W.looks.forEach(function (m, i) { put(0.4 + i / 100, m.x, m.y + 9, m.z, m.say, m.out ? "vz-l-look vz-l-out" : "vz-l-look", m.t, m.more ? "+" + m.more : "", m.out); });
      if (Math.hypot(LANDS.farm[0] - c.x, LANDS.farm[1] - c.z) < 42) W.plots.forEach(function (q) { put(3.58, q[0], q[1], q[2], q[3], "vz-l-name", null, q[4]); });
      if (him.point) put(0.3, him.point.x, him.point.y + 2.5, him.point.z, him.point.name, "vz-l-look", null, "he means this", true);
      if (W.more) W.more(put);
      return bare() ? out.filter(function (q) { return q.keep; }) : out;
    }
    function hidden(q) {
      if (behind(q)) return true;
      var o = [W.view.x, W.view.y, W.view.z], v = [q.x - o[0], q.y - o[1], q.z - o[2]], l = Math.hypot(v[0], v[1], v[2]) || 1, d = v.map(function (x) { return x / l; });
      return W.towers.concat(W.solid).some(function (b) { return (!q.t || b !== q.t.b) && hitBuilt(o, d, b) < l - 2; }) || meetsLand(o, d, Math.min(l - 3, 200)) < Infinity;
    }
    function edge() {
      var q = W.stage.parentNode.querySelector(".vz-panel:not(.hidden)");
      return !q ? W.w : q.offsetLeft > W.w * 0.4 ? q.offsetLeft : 0;
    }
    function bubble() {
      var says = him.near || (him.said && clock() < him.said.until && !W.fly), mind = says ? null : mused(), b = W.bubble, p = him.sewn && W.d.him && (says || mind) ? project(him.x, him.y + 2.15, him.z) : null;
      if (!b) return;
      if (p && mind && p[2] > (W.fly ? 160 : 70)) p = null;
      if (p && (p[0] < 0 || p[0] > W.w || p[1] < 0 || p[1] > W.hh)) p = null;
      b.classList.toggle("hidden", !p);
      if (!p) return;
      var off = 0.62 * W.hh / (2 * W.lens[1] * p[2]) + 16, wide = W.phone ? 190 : 250, left = p[0] + off + wide > (edge() || W.w) - 8;
      b.classList.toggle("vz-left", left);
      var text = mind || hisSay();
      b.classList.toggle("vz-mind", !!mind);
      if (b.vzText !== text) { b.firstChild.textContent = text; b.vzText = text; }
      b.lastChild.classList.toggle("hidden", him.called || !!mind);
      b.style.transform = "translate(" + Math.round(left ? Math.max(4, p[0] - off - wide) : p[0] + off) + "px," + Math.round(clamp(p[1], W.phone ? 150 : 120, W.hh - 60)) + "px) translate(0,-50%)";
    }
    function sized(q) {
      var k = q.cls + "|" + q.text + "|" + (q.sub || ""), r = W.ruler;
      if (!r) { r = W.ruler = W.tagBox.appendChild(h("span", null, h("b"), h("i"))); W.sizes = {}; }
      if (!W.sizes[k]) { r.className = "vz-l vz-ruler " + q.cls; r.firstChild.textContent = q.text; r.lastChild.textContent = q.sub || ""; W.sizes[k] = [r.offsetWidth, r.offsetHeight]; }
      return W.sizes[k];
    }
    function tags(now) {
      if (moves() && now - (W.tagged || 0) < 45 && !W.go) return;
      W.tagged = now;
      if (!moves() || now - (W.taken ? W.taken.at : -1e9) > 400) {
        var o = W.stage.getBoundingClientRect();
        W.taken = [].map.call(document.querySelectorAll(".vz-menu > *, .vz-read, .vz-say, .vz-panel:not(.hidden), .vz-bubble:not(.hidden), .vz-words:not(.hidden), .vz-point > *, .vz-stick, .vz-jump, .vz-foot > *, .tr-btn, .tr-box:not(.hidden)"), function (e) { var q = e.getBoundingClientRect(); return [q.left - o.left - 4, q.top - o.top - 4, q.right - o.left + 4, q.bottom - o.top + 4]; });
        W.taken.at = now;
      }
      var used = W.taken.slice(), mid = W.solid.length && project(LAMP.x, (LAMP.deck + LAMP.top) / 2, LAMP.z), big = mid && W.hh / (2 * W.lens[1] * mid[2]), up_ = big * (LAMP.top - LAMP.deck) / 2;
      if (mid && up_ > 5 && up_ < W.hh * 0.6) used.push([mid[0] - big * LAMP.wide, mid[1] - up_, mid[0] + big * LAMP.wide, mid[1] + up_]);
      var shown = 0, most = W.phone ? 16 : 34;
      (W.rise < 0.7 ? [] : wanted()).sort(function (a, b) { return a.rank - b.rank; }).forEach(function (q) {
        if (shown >= most) return;
        var by_ = sway(q.t && q.t.kind === "name" ? q.t.t : "", q.t && q.t.y1), p = project(q.x + by_[0], q.y, q.z + by_[1]);
        if (!p) return;
        if (!W.fly && p[1] < 112 && q.t && (q.t.kind === "name" || q.t.kind === "ship") && p[2] < 34) p[1] = q.rank < 1 ? 138 : 112;
        if (p[0] < 4 || p[0] > W.w - 4 || p[1] < 24 || p[1] > W.hh - 6 || (!W.fly && hidden(q))) return;
        var size = sized(q), wd = size[0] + 2, box = null;
        if (p[0] - wd / 2 < 2 || p[0] + wd / 2 > W.w - 2) return;
        (q.cls === "vz-l-held" || q.rank < 1 || (q.t && q.t.kind === "ship") ? [0, -19, -38, 19, -57] : [0]).some(function (up) {
          var y = p[1] + up, b = [p[0] - wd / 2, y - size[1], p[0] + wd / 2, y];
          if (y < 20 || used.some(function (u) { return b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]; })) return false;
          p[1] = y; box = b;
          return true;
        });
        if (!box) return;
        used.push(box);
        var el = W.labels[shown] || (W.labels[shown] = W.tagBox.appendChild(h("span", { class: "vz-l" }, h("b"), h("i"))));
        if (el.vzText !== q.text + q.sub) { el.firstChild.textContent = q.text; el.lastChild.textContent = q.sub || ""; el.vzText = q.text + q.sub; }
        el.className = "vz-l " + q.cls + (q.cls === "vz-l-held" ? " " + q.sub : "");
        el.style.transform = "translate(" + Math.round(p[0]) + "px," + Math.round(p[1]) + "px) translate(-50%,-100%)";
        shown++;
      });
      standing(now, used);
      bubble();
      words();
      for (var i = shown; i < W.labels.length; i++) if (W.labels[i].className !== "hidden") { W.labels[i].className = "hidden"; W.labels[i].vzText = null; }
    }

    function frame(now) {
      W.raf = 0;
      if (!W.gl || W.lost || document.hidden || !W.canvas.isConnected || kit.away()) return;
      var moving = moves(), go = busy();
      if (moving || go) W.raf = requestAnimationFrame(frame);
      else if (!W.dirty) return;
      if (!W.blank && moving && !go && !W.drag && W.rise >= 1 && now - W.last < (now - W.touched > 120000 ? (him.v > 0 && him.far < 160 ? 48 : 83) : 31)) return;
      if (!W.blank && W.phone && now - W.last < 30) { if (!W.raf) W.raf = requestAnimationFrame(frame); return; }
      var late = now - W.last, free = go || W.drag;
      if (moving && W.rise >= 1 && late < 400 && (free || now - W.touched < 120000)) { W.pace += (Math.min(late, 100) - W.pace) * 0.08; if (W.pace > (free ? 45 : 60)) W.nib = false; else if (free && W.pace < 25) W.nib = true; }
      W.dirty = W.blank = false;
      try { draw(now); } catch (e) { fail(e.message); }
      if (busy()) kick();
    }
    function kick() { if (W.gl && !W.raf && !W.lost && W.d) W.raf = requestAnimationFrame(frame); }
    function wake() { W.touched = performance.now(); W.dirty = true; kick(); }
    function resize() {
      if (!W.stage || !W.gl) return;
      var w = Math.max(1, W.stage.clientWidth), hh = Math.max(1, W.stage.clientHeight), s = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((W.soft ? 260000 : W.phone ? 520000 : 1900000) / (w * hh)));
      W.w = w; W.hh = hh; W.cw = Math.round(w * s); W.ch = Math.round(hh * s);
      if (W.canvas.width !== W.cw || W.canvas.height !== W.ch) { W.canvas.width = W.cw; W.canvas.height = W.ch; W.blank = true; }
      W.dirty = true; kick();
    }
    var KEYS = { KeyW: "w", ArrowUp: "w", KeyS: "s", ArrowDown: "s", KeyA: "a", KeyD: "d", ArrowLeft: "left", ArrowRight: "right", KeyR: "r", PageUp: "r", KeyF: "f", PageDown: "f", ShiftLeft: "shift", ShiftRight: "shift" };
    function typing(e) { return /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable; }
    function hands() {
      var c = W.canvas;
      function here() { return W.stage && W.stage.isConnected && !W.shut; }
      window.addEventListener("keydown", function (e) {
        if (!here() || typing(e) || e.ctrlKey || e.metaKey || e.altKey || !KEYS[e.code] || (e.target.tagName === "BUTTON" && /Arrow|Page/.test(e.code) && e.target.closest(".vz-menu"))) return;
        W.keys[KEYS[e.code]] = true;
        W.go = null; if (KEYS[e.code] !== "shift") you.path = null;
        if (KEYS[e.code] !== "shift") e.preventDefault();
        kit.hideTip();
        wake();
      });
      window.addEventListener("keydown", function (e) { if (here() && e.code === "KeyE" && him.near && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey && W.ontalk) { e.preventDefault(); W.ontalk(); } });
      window.addEventListener("keydown", function (e) {
        if (!here() || W.fly || e.repeat || typing(e) || e.ctrlKey || e.metaKey || e.altKey || !/^Key[QV]$/.test(e.code)) return;
        e.preventDefault();
        if (e.code === "KeyQ") board(!car.on); else eyes(!W.eyes);
      });
      function spaced(e) { return here() && !W.fly && e.code === "Space" && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.closest && e.target.closest(".tr-box, dialog, [role=dialog]")); }
      window.addEventListener("keydown", function (e) { if (!spaced(e)) return; e.preventDefault(); kit.hideTip(); if (!e.repeat) jump(); });
      window.addEventListener("keyup", function (e) { if (spaced(e)) e.preventDefault(); });
      window.addEventListener("keyup", function (e) { if (KEYS[e.code]) { W.keys[KEYS[e.code]] = false; W.dirty = true; } });
      window.addEventListener("blur", function () { W.keys = {}; W.stick = null; });
      document.addEventListener("visibilitychange", function () { if (!document.hidden && here()) { W.raf = 0; wake(); } });
      function at(e) { var r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
      c.addEventListener("pointerdown", function (e) {
        W.two[e.pointerId] = at(e);
        if (c.setPointerCapture) c.setPointerCapture(e.pointerId);
        W.drag = { p: at(e), from: at(e), when: performance.now(), far: 0, touch: e.pointerType !== "mouse" };
        W.stage.focus({ preventScroll: true });
        wake();
      });
      c.addEventListener("pointermove", function (e) {
        var p = at(e), ids = Object.keys(W.two), g = W.drag;
        if (W.two[e.pointerId] && ids.length === 2) {
          var o = W.two[ids[0] == e.pointerId ? ids[1] : ids[0]], was = Math.hypot(W.two[e.pointerId][0] - o[0], W.two[e.pointerId][1] - o[1]), is = Math.hypot(p[0] - o[0], p[1] - o[1]);
          W.two[e.pointerId] = p;
          if (g) g.far = 99;
          zoom((is - was) * 0.012);
          return;
        }
        if (g && W.two[e.pointerId]) {
          W.two[e.pointerId] = p;
          var dx = p[0] - g.p[0], dy = p[1] - g.p[1], k = 2 * W.lens[1] / W.hh * (g.touch ? 1.5 : 1.1);
          g.far = Math.max(g.far, Math.hypot(p[0] - g.from[0], p[1] - g.from[1]));
          g.p = p;
          if (g.far > 5) { W.go = null; you.looked = W.t; W.cam.yaw -= dx * k; W.cam.pitch = clamp(W.cam.pitch + dy * k, -1.45, 1.2); kit.hideTip(); wake(); }
          return;
        }
        if (e.pointerType === "mouse") point(e, p);
      });
      function up(e) {
        var g = W.drag;
        delete W.two[e.pointerId];
        if (Object.keys(W.two).length) return;
        W.drag = null;
        if (g && e.type === "pointerup" && g.far <= 5 && performance.now() - g.when < 600) press(at(e));
        W.dirty = true; kick();
      }
      c.addEventListener("pointerup", up);
      c.addEventListener("pointercancel", up);
      c.addEventListener("pointerleave", function () { kit.hideTip(); W.hover = null; });
      c.addEventListener("dblclick", function (e) { var q = pickAt.apply(null, at(e).concat(true)); if (q) go(q); });
      c.addEventListener("wheel", function (e) { e.preventDefault(); zoom(-clamp(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160) / 260); }, { passive: false });
    }
    function eyes(on) { W.eyes = on; feet(); if (W.oneyes) W.oneyes(on); wake(); }
    function zoom(k) {
      var c = W.cam, b = basis();
      if (!W.fly) { if (k < -0.2) mode(true); return; }
      var v = clamp(c.y * 0.9, 8, 60) * k;
      W.go = null;
      c.x = clamp(c.x + b.f[0] * v, -330, 330); c.z = clamp(c.z + b.f[2] * v, -330, 330); c.y = clamp(c.y + b.f[1] * v, 3, 190);
      wake();
    }
    function point(e, p) {
      if (W.go) return;
      var q = pickAt(p[0], p[1]);
      W.canvas.classList.toggle("vz-hit", !!q);
      if (!q || (bare() && !within(q.t))) { kit.hideTip(); return; }
      var s = W.say(q.t, q.at);
      if (s) kit.showTip(kit.tipContent(s.title, s.rows, s.texts), e); else kit.hideTip();
    }
    function press(p) {
      var q = pickAt(p[0], p[1], true);
      kit.hideTip();
      if (q && bare() && !q.spot && isNum(q.t.x) && !within(q.t)) { walkTo(q); return; }
      if (W.onpick) W.onpick(q);
    }
    function go(q) {
      var t = q.t;
      if (q.spot) travel({ x: clamp(q.spot[0], -300, 300), y: W.fly ? W.cam.y : groundAt(q.spot[0], q.spot[1]) + EYE, z: clamp(q.spot[1] + (W.fly ? W.cam.y : 0), -300, 300), yaw: W.cam.yaw, pitch: W.cam.pitch });
      else if (t.kind === "ship") face(t.b);
      else if (t.kind === "shield") {
        var hx = Math.cos(t.K.to), hz = Math.sin(t.K.to), bk = W.fly ? clamp(27 / W.lens[0] - t.K.R, t.isle.r + 6, 74) : t.isle.r + 1.5, fx = t.isle.x - hx * bk + hz * 4, fz = t.isle.z - hz * bk - hx * 4, fs = W.fly ? { x: fx, z: fz } : clear(fx, fz, 1);
        stare([fs.x, W.fly ? 21 : groundAt(fs.x, fs.z) + EYE, fs.z], [t.x, t.mid + (W.fly ? 0 : 1), t.z]);
      }
      else if (t.kind === "car") visit(t.x, t.z, 1.2, W.fly ? 16 : 3.4);
      else if (t.kind === "island") visit(t.x, t.z, 4, W.fly ? t.r + 26 : t.r + 4);
      else if (t.kind === "road" || t.kind === "roadahead") visit(t.x, t.z, 22, W.fly ? 95 : 70);
      else if (t.kind === "name" || t.kind === "lamp") face(t.b);
      else if (t.kind === "mine") {
        var x = LANDS.mine[0], z = LANDS.mine[1], far = clamp(21 / W.lens[0], 31, 62);
        if (W.fly) stare([x + 4 + far * 0.62, 3 + far * 0.44, z + 5 + far * 0.72], [x + 4, 4.6, z + 4]); else stare([x + 15.4, 1.0 + EYE, z + 4.9], [x + 4, 3.6, z + 6.8]);
      } else if (t.kind === "studio") {
        var sx = LANDS.studio[0], sz = LANDS.studio[1] + STUDIO.front, back = clamp(8.6 / W.lens[0], 14, 34);
        if (W.fly) stare([sx, 12 + back * 0.12, sz + back * 1.25], [sx, 8.6, sz]); else stare([sx, groundAt(sx, sz + back) + EYE, sz + back], [sx, 7.6, sz]);
      } else if (t.kind === "dam" || t.kind === "crack" || t.kind === "patch") {
        var one = t.kind !== "dam", a_ = one ? (t.on[0] + t.on[1]) / 2 : 0, y_ = one ? (t.y0 + t.y1) / 2 : 6, off_ = one ? clamp(5.5 / W.lens[0], 9, 20) : clamp(35 / W.lens[0] + DAM.bow, 40, W.fly ? 56 : 48), p_ = onDam(a_, 6, off_), to_ = onDam(a_, y_, 0);
        stare([p_[0], W.fly ? (one ? y_ + 1 : 15 + off_ * 0.16) : groundAt(p_[0], p_[2]) + EYE, p_[2]], to_);
      } else if (t.kind === "balloon") {
        var bx = LANDS.balloon[0], bz = LANDS.balloon[1], by = W.ball ? W.ball.y : 20, off__ = clamp(21 / W.lens[0], 30, 64), away_ = W.fly ? off__ : Math.max(off__, by * 0.95), ex = bx - BALL.right[1] * away_, ez = bz + BALL.right[0] * away_;
        stare([ex, W.fly ? by + 5 : groundAt(ex, ez) + EYE, ez], [bx, by + (W.fly ? 4 : 0), bz]);
      } else if (t.kind === "fleck") stare(W.fly ? [t.x + 3, t.y1 + 4.2, t.z + 5] : [t.x + 0.7, t.y0 - 0.6 + EYE, LANDS.mine[1] + SLUICE.to[2] - HALF - 0.95], [t.x, t.y1, t.z]);
      else if (t.kind === "idea") stare(W.fly ? [t.x + 2.4, t.y1 + 3.6, t.z + 4.2] : [LANDS.mine[0] + 18.0, 0.6 + EYE, clamp(t.z, LANDS.mine[1] + 0.6, LANDS.mine[1] + 4.6)], [t.x, t.y1, t.z]);
      else if (t.kind === "farm" && t.d && YARD[t.d.key]) {
        var s_ = YARD[t.d.key].read, gx = LANDS.farm[0] + s_[0], gz = LANDS.farm[1] + s_[1], ux = gx - t.x, uz = gz - t.z, ul = Math.hypot(ux, uz) || 1;
        if (W.fly) stare([gx + ux / ul * 8, 9 + t.y1 * 0.4, gz + uz / ul * 8], [t.x, t.y1 * 0.45, t.z], aside()); else { var gy = groundAt(gx, gz) + EYE; stare([gx, gy, gz], [t.x, Math.max(clamp(t.y1 * 0.5, 1.6, 3.2) + 0.6, gy - 0.16 * ul), t.z], aside()); }
      } else if (t.kind === "farm" && t.r > 10) {
        var wide_ = clamp(23 / W.lens[0], 30, 64);
        if (W.fly) stare([t.x - 3, 7 + wide_ * 0.52, t.z - wide_], [t.x, 0.6, t.z + 1.5], aside()); else stare([t.x + 0.4, groundAt(t.x, t.z - 15.6) + EYE, t.z - 15.6], [t.x, 3.0, t.z], aside());
      }
      else if (isNum(t.x)) { var tall = Math.min(t.y1 || 5, 40); visit(t.x, t.z, tall * (W.fly ? 0.55 : 0.42), W.fly ? 22 + tall * 0.4 : Math.max(9, tall * 0.95)); }
    }

    return {
      state: W,
      mount: function (stage, d, o) {
        W.ruler = null;
        if (W.stage !== stage) { W.keys = {}; W.stick = W.drag = null; W.two = {}; }
        W.stage = stage; W.say = o.say; W.onpick = o.pick; W.onmode = o.mode; W.onfail = o.fail; W.ontalk = o.talk; W.onwatch = o.watch; W.onfoot = o.foot; W.oneyes = o.eyes; W.onplace = o.place; W.read = null; you.told = ""; W.bubble = o.bubble; W.words = o.words; W.tagBox = o.tags; W.labels = [];
        o.tags.replaceChildren();
        W.phone = Math.min(window.innerWidth, window.innerHeight) < 600;
        var first = !W.canvas;
        W.d = d;
        if (first) { W.night = kit.isDark() ? 1 : 0; setup(); if (!W.failed) hands(); }
        else if (W.gl && !W.lost && W.built !== d) build();
        if (W.failed) return false;
        stage.insertBefore(W.canvas, stage.firstChild);
        resize();
        if (first) { overview(true); meet(); }
        wake();
        return true;
      },
      update: function (d) { W.d = d; if (W.gl && !W.lost) { try { build(); } catch (e) { fail(e.message); return; } wake(); } },
      again: function (t) {
        function who(q) { return q.t || (q.d && q.d.key) || (q.s && q.s.key) || (q.f && q.f.name) || (q.step && q.step[0]) || q.who || (q.p && q.p.id) || (q.q && String(q.q.id || q.q.bucket)) || (q.k && q.k.id) || ""; }
        return W.things.filter(function (q) { return q.kind === t.kind && who(q) === who(t); })[0] || (/^(name|strikes|island|point|fleck|idea)$/.test(t.kind) ? null : t);
      },
      resize: resize, wake: wake, overview: overview, mode: mode, go: go, reveal: reveal, zoom: zoom,
      find: function (kind, key) { return W.things.filter(function (t) { return t.kind === kind && (kind === "name" ? t.t === key : kind === "island" ? t.d.key === key : kind === "point" ? t.p.id === key : kind === "side" ? t.who === key : kind === "ship" && key ? t.s.key === key : kind === "farm" && key ? !!t.d && t.d.key === key : true); })[0]; },
      stick: function (v) { W.stick = v; if (v) { you.path = null; W.go = null; } wake(); },
      ride: board, beside: beside_, eyes: eyes, jump: jump,
      bare: function (on) { W.bare = on; W.close = null; W.taken = null; kit.hideTip(); [].forEach.call(W.tagBox ? W.tagBox.querySelectorAll(".vz-l-near") : [], function (e) { e.remove(); }); wake(); }, moves: moves,
      group: function (id) { if (W.group === id) return; W.group = id; if (W.gl && !W.lost && W.d) build(); wake(); },
      call: function (on, cover) { him.called = on; him.came = false; him.cover = cover || 0; if (on) him.wait = 16; wake(); },
      thinks: function (on) { if (on !== him.thinks) { him.thinks = on; wake(); } },
      says: function (text, at) {
        var now = clock();
        him.talk = now + clamp(1.5 + text.length / 40, 2, 9);
        him.said = { text: text, until: now + 14 };
        [him.talk, now + 14].forEach(function (at) { setTimeout(wake, (at - now) * 1000 + 80); });
        if (at && isNum(at.x)) { him.point = { x: at.x, y: clamp((at.y1 || 6) * 0.7, 2, 2 + 0.5 * Math.hypot(at.x - him.x, at.z - him.z)), z: at.z, name: at.name, until: now + 14 }; if (at.t) { him.topic = at.t; him.to = beside(at.t); } }
        wake();
      },
      nearest: function () {
        if (W.fly) return null;
        var c = W.cam, by = him.by && W.d.names[him.by];
        if (him.near && by && Math.hypot(by.x - c.x, by.z - c.z) < 18) return him.by;
        var best = W.towers.map(function (b) {
          var dx = b.x - c.x, dz = b.z - c.z, l = Math.hypot(dx, dz), off_ = Math.acos(clamp((dx * Math.sin(c.yaw) - dz * Math.cos(c.yaw)) / (l || 1), -1, 1)), far = off(b, c.x, c.z);
          return [far * (1 + 3 * off_), far, b.t];
        }).filter(function (q) { return q[1] < 12; }).sort(function (a, b) { return a[0] - b[0]; })[0];
        return best ? best[2] : null;
      },
      arguing: function () { var c = W.cam; return !W.fly && !!(W.d.debate && W.d.debate.points.length) && Math.hypot(LANDS.views[0] - c.x, LANDS.views[1] - c.z) < 18; },
      topic: function (t) { if (W.d.names[t] && !him.topic) { him.topic = t; if (!him.seen) meet(); else if (him.at !== t) him.to = beside(t); wake(); } }
    };
    function tidy() {
      var r = W.things.filter(function (t) { return t.kind === "road"; }), f = W.things.filter(function (t) { return t.kind === "find"; });
      if (r.length) r[r.length - 1].last = true;
      W.firstFind = f[0];
      var by = {};
      (W.d.marks || []).forEach(function (m) {
        var key = m.t || m.isle || "point " + m.point;
        if (by[key]) { by[key].more++; return; }
        var t = W.things.filter(function (q) { return m.t ? q.kind === "name" && q.t === m.t : m.isle ? q.kind === "island" && q.d.key === m.isle : q.kind === "point" && q.p.id === m.point; })[0];
        var by_ = sway(t && t.kind === "name" ? t.t : "", t && t.y1);
        if (t) W.looks.push(by[key] = { x: t.x + by_[0], y: isNum(t.y1) ? t.y1 : 3, z: t.z + by_[1], t: t, say: m.say, out: m.kind === "out", more: 0 });
      });
    }
  };
  window.SystemViz.aviary = aviary;
  window.SystemViz.labels = { stoodBefore: stoodBefore, gapTo: gapTo, NAMED: NAMED, LEFT: LEFT };
  window.SystemViz.land = { relief: relief, landform: landform, rimOf: rimOf, TERRACE: TERRACE, BLUFF: BLUFF, CRAGS: CRAGS, SKIRT: SKIRT, RANGE: RANGE, BAY: BAY, EYES: EYES, KEEP: KEEP, LANDS: LANDS };
  window.SystemViz.built = { etch: etch, sway: sway, songbird: songbird, songPose: songPose, CAGE: CAGE, walker: walker, amphibian: amphibian, WHEEL: WHEEL, DRAFT: DRAFT, FOOT: FOOT, LIP: LIP, FEET: FEET, LEGS: LEGS, strideOf: strideOf, gait: gait, leg: leg_, Mesh: Mesh, raise: raise, pad: pad, shortCol: shortCol, wallCol: wallCol, ship: ship, berth: berth, lane: lane, LANE: LANE, BEACH: BEACH, SIDE: SIDE, BUOYS: BUOYS, rigOf: rigOf, BULK: BULK, LAMP: LAMP, spire: spire, rat: rat, goldOf: goldOf, burn: burn, SHIELD: SHIELD, shell: shell, window_: window_, archOf: archOf };
})();
