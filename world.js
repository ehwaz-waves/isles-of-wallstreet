"use strict";
(function () {
  var POINT = 0.25;
  var RISE = 10, MOST = 2.5;
  var SMALL = 1, HUGE = 30;
  var FADES = 1.4;
  var HOUR = 1.5;
  var EYE = 1.7, FLOOR = -0.5;
  var CHANCE = 0.05;
  var LANDS = { road: [-10, -235], balloon: [168, -92], farm: [30, 212], river: [-150, 96], swans: [-129, -112], desk: [-58, 12], views: [-18, -62], mine: [-178, 106], studio: [46, -54], dam: [214, -116], canary: [-60, -6], pit: [-16, 198], refinery: [-130, 115] };
  var SLUICE = { from: [-9, 6.6, 7], to: [17, 1.6, 7] }, BAR = 1.625, HALF = 1.05;
  var WORKS = { at: [-11.8, -6.2, -0.9, 5.1, 10.0], deck: [-16.6, 12.9, -3.3, 3.2, 0.42], sign: [2.1, 0.9], pan: [10.0, 0.5], rack: [10.0, -2.5], heap: [16.4, -0.4], top: 10.6, most: 160,
    posts: [[-19.2, -1, 0.6], [-18.1, -1, 0.6], [-16.4, -1, 0.5], [-14.8, -1, 0.5], [-12.9, -1, 1.85], [-10.7, -1, 1.85], [-7.5, -0.8, 1.55], [-4.9, -0.8, 1.55], [-0.9, -1, 2.0], [-0.9, 0.3, 0.95], [1.0, 0.9, 0.3], [2.1, 0.9, 0.35], [3.2, 0.9, 0.3], [5.1, -1, 1.35], [3.1, -1, 0.5], [7.4, -0.5, 0.5], [10.0, 0.5, 1.3], [8.3, -2.9, 0.5], [9.4, -2.9, 0.5], [10.6, -2.9, 0.5], [11.7, -2.9, 0.5]] };
  var PAPER = "#efe7d6", GREY = "#a9adab";

  var KIND = { name: 1, land: 2, plant: 3, cloth: 4, skin: 5, isle: 6, bare: 7, dull: 8, beast: 9 };
  function tag(k, ms, t) { ms.forEach(function (m) { m.tag = k ? KIND[k] << 16 | (t ? 1 + code(t) % 255 : 0) << 24 : 0; }); }
  function sway(t, y) { if (!t) return [0, 0]; var w = 1 + code(t) % 255, q = w * 0.0246, up = Math.max(y, 0), l = up * (0.030 + 0.040 * (w * 0.618 % 1)), b = 0.15 * Math.sin(up * 0.55 + q) * Math.min(up * 0.3, 1); return [l * Math.cos(q) - b * Math.sin(q), l * Math.sin(q) + b * Math.cos(q)]; }
  var SWAY = "  if (a_misc.w > 0.5) { float q = a_misc.w * 0.0246, h = max(w.y, 0.0), l = h * (0.030 + 0.040 * fract(a_misc.w * 0.618)), b = 0.15 * sin(h * 0.55 + q) * min(h * 0.3, 1.0); w.xz += vec2(l * cos(q) - b * sin(q), l * sin(q) + b * cos(q)); }\n";
  var INKS = {
    tree: "#3a3632", wood: "#8f8674",
    page: [[0.935, 0.905, 0.835], [0.500, 0.495, 0.530]], pen: [[0.115, 0.105, 0.125], [0.040, 0.038, 0.052]]
  };
  var TILE = 32, ROOM = 11.5, NIB = 8.5;
  var SLANT = (function (v) { var l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return (x / l).toFixed(4); }).join(", "); })([0.36, 0.92, 0.14]);

  var HEAD = [
    "#extension GL_OES_standard_derivatives : enable",
    "#ifdef GL_FRAGMENT_PRECISION_HIGH",
    "precision highp float;",
    "#else",
    "precision mediump float;",
    "#endif",
    "uniform vec2 u_res; uniform vec3 u_eye, u_sun, u_page, u_bone, u_pen; uniform float u_time, u_night, u_gloom, u_shadows, u_chop, u_jolt, u_flood, u_px, u_turn, u_went; uniform vec4 u_sky; uniform vec2 u_fog; uniform vec3 u_wave; uniform sampler2D u_depth, u_water, u_clouds, u_speck, u_hatch, u_sheet; uniform mat4 u_sm;",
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
    "float rise(float a) { float o = a - u_wave.z; o = o - 6.28318 * floor(o / 6.28318 + 0.5); return exp(-o * o * o * o * " + FADES.toFixed(2) + "); }",
    "float ragged(float a) { return 0.95 + 0.07 * noise(vec2(a * 2.6 + 4.0, u_time * 0.01)) + 0.012 * noise(vec2(a * 17.0, 3.0)); }",
    "vec4 paper() { return texture2D(u_sheet, gl_FragCoord.xy / u_res) * vec4(1.1111, 1.1111, 1.1111, 1.0); }",
    "vec3 mist() { return u_bone * mix(0.94, 0.62, u_gloom); }",
    "vec3 waterC(float v) { vec3 c = mix(vec3(0.25, 0.45, 0.53), vec3(0.47, 0.67, 0.71), v) * dot(u_bone, vec3(0.3333)) / 0.8917; return mix(c, c * vec3(0.80, 0.90, 1.15), u_night); }",
    "float caps(vec2 p, float t, vec3 rd) {",
    "  vec2 px = fwidth(p); float foot = max(length(px), 1e-4), k = clamp((u_chop - 0.16) / 0.62, 0.0, 1.0), share = 0.24 + 0.32 * k + 0.10 * u_jolt;",
    "  vec2 q = p + vec2(0.10, 0.62) * u_time * 0.35, id = floor(q / 9.0), f = q - id * 9.0;",
    "  float h = hash(id), h2 = hash(id + 17.3), h3 = hash(id + 41.7), per = 5.0 + 4.0 * h2, ph = fract(u_time / per + h3), life = smoothstep(0.0, 0.18, ph) * (1.0 - smoothstep(0.62, 0.92, ph));",
    "  vec2 fw = normalize(rd.xz + vec2(1e-5, 0.0)), rt = vec2(-fw.y, fw.x), d = f - 9.0 * (0.31 + 0.38 * vec2(h2, h3));",
    "  float s = (1.25 + 1.05 * h / max(share, 0.01)) * (0.70 + 0.30 * life), x = dot(d, rt) / s, up = max(abs(rd.y), 0.12), y = dot(d, fw) * up / s - 0.06 * sin(u_time * 2.1 + h * 6.28);",
    "  float ax = min(abs(x), 1.0), top = 0.60 * (1.0 - ax) + 0.10 * sin(3.14159 * ax), slope = -0.60 + 0.314 * cos(3.14159 * ax), dist = abs(y - top) / sqrt(1.0 + slope * slope);",
    "  float wide = 0.17 * (1.0 - ax * ax) + 0.035, aa = foot * 0.8 / s;",
    "  return (1.0 - smoothstep(wide - aa, wide + aa, dist)) * step(abs(x), 1.0) * step(h, share) * life * smoothstep(2.5, 6.0, 2.0 * s / foot) * (1.0 - smoothstep(260.0, 420.0, t));",
    "}",
    "float bank(vec2 p, float t) { return u_fog.x < 0.004 || t < 14.0 ? 0.0 : u_fog.x * (1.0 - smoothstep(u_fog.y - 90.0, u_fog.y, dot(p, vec2(0.7071)))) * (1.0 - exp(-t * 0.024)) * smoothstep(14.0, 42.0, t); }",
    "float fogged(float t) { return t < 25.0 ? 0.0 : (1.0 - exp(-pow(t * 0.0021, 1.9))) * smoothstep(25.0, 60.0, t); }",
    "float fogged(float t, vec2 p) { return max(fogged(t), 0.92 * bank(p, t)); }",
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
    "  g += u_jolt * 0.85 * (texture2D(u_water, (vec2(-p.x, p.y) + vec2(0.55, -0.85) * u_time) / 4.6).rg - 0.5);",
    "  vec3 rf = reflect(rd, normalize(vec3(-g.x * calm, 1.0, -g.y * calm))); rf.y = abs(rf.y) + 0.03;",
    "  float h = u_wave.x * rise(az(rf)), under = (1.0 - smoothstep(h * 0.55, h + 0.09, rf.y)) * step(0.004, h), glint = pow(max(dot(rf, u_sun), 0.0), 18.0) * lit, sw = texture2D(u_water, p / 34.0).b - 0.5;",
    "  float v = clamp(mix(0.70, 0.46, u_gloom) + 0.55 * sw + 0.9 * dot(g, vec2(0.6, 0.8)) - 0.30 * under - 0.34 * (1.0 - lit) + 0.7 * glint * (1.0 - 0.5 * u_gloom), 0.0, 1.0) * mix(1.0, 0.62, u_night);",
    "  a = a - u_turn; a = (a - 6.28318 * floor(a / 6.28318 + 0.5)) * " + (8 / (Math.PI / 2)).toFixed(6) + ";",
    "  float s = t + 0.7 * sw * min(t * 0.05, 2.0) + 0.28 * g.y * min(t * 0.04, 1.2), l = -log2(max(length(vec2(dFdx(s), dFdy(s))) * 9.0 * u_px, 1e-7)), lo = floor(l);",
    "  float ink = inked(texture2D(u_hatch, vec2((s + u_went) * exp2(lo + 1.0) / " + TILE.toFixed(1) + ", a)), vec2(0.03 + 0.26 * (1.0 - smoothstep(0.22, 0.74, v)) + 0.20 * (1.0 - smoothstep(0.08, 0.38, v)), 0.0), l - lo, 9.0).x * (1.0 - smoothstep(300.0, 900.0, t));",
    "  vec3 c = waterC(smoothstep(0.05, 0.95, v));",
    "  c = mix(c, mix(u_pen, c * 0.42, 0.55), ink * 0.66);",
    "  c = mix(c, mix(vec3(0.95, 0.96, 0.93), u_page * 1.05, 0.35) * mix(1.0, 0.66, u_night) * mix(1.0, 0.82, u_gloom), caps(p, t, rd) * 0.92);",
    "  c = mix(c, mist(), fogged(t, p) * mix(0.92, 1.0, smoothstep(400.0, 1500.0, t)));",
    "  return vec4(c * paper().rgb, clamp(0.82 + t * 0.001, 0.0, 1.0));",
    "}"
  ].join("\n");
  var VS = [
    "attribute vec3 a_pos; attribute vec4 a_nrm, a_col, a_misc;",
    "uniform mat4 u_vp, u_m; uniform float u_rise, u_night, u_gloom, u_lit; uniform vec3 u_sun, u_eye, u_page; uniform vec4 u_lamps[6]; uniform vec2 u_fog;",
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
    "  float data = is(1.0) || is(7.0) ? 1.0 : 0.0, hue = max(al.r, max(al.g, al.b)) - min(al.r, min(al.g, al.b)), bare = 1.0 - smoothstep(0.0, 0.75, a_col.a);",
    "  vec3 c = al * mix(vec3(1.0), u_page / vec3(0.935, 0.905, 0.835) * (data > 0.5 ? 1.45 : 1.0), u_night * (1.0 - 0.75 * warm)) * mix(u_lit, 1.0, is(1.0) ? 0.65 : 0.9 * warm);",
    "  c = mix(c, c * 0.55 + vec3(0.46, 0.368, 0.198), 0.75 * warm * (hue > 0.22 ? 0.40 : 1.0));",
    "  v_c = vec4(mix(al * mix(1.02, 1.08, u_night), c, bare), bare);",
    "  vec3 run = u_sun - n * nl; float rl = length(run); run = rl > 0.12 ? run / rl : normalize(cross(n, vec3(0.3, 0.9, 0.2))); vec3 acr = cross(n, run), at = w.xyz;",
    "  mat4 d_ = u_m - mat4(1.0); float own = step(1e-5, dot(abs(d_[0]) + abs(d_[1]) + abs(d_[2]) + abs(d_[3]), vec4(1.0)));",
    "  if (own > 0.5) { vec3 s = vec3(length(u_m[0].xyz), length(u_m[1].xyz), length(u_m[2].xyz)), o = normalize(a_nrm.xyz / max(s, vec3(1e-4))), k = vec3(" + SLANT + "); run = k - o * dot(o, k); rl = length(run);",
    "    run = rl > 0.12 ? run / rl : normalize(cross(o, vec3(0.9, 0.2, 0.3))); acr = cross(o, run); at = a_pos * s; }",
    "  float plain = is(1.0) ? 0.90 - 0.50 * smoothstep(40.0, 150.0, t) : is(5.0) ? 0.0 : is(4.0) ? 0.45 : is(7.0) ? 0.30 : is(9.0) ? 0.50 : is(3.0) ? 0.5 : 1.0;",
    "  v_h = vec4(dot(at, acr), dot(at, run), plain, plain * (is(5.0) ? 0.0 : is(7.0) ? 0.0 : is(1.0) ? 0.62 : 1.0));",
    "  float bank = u_fog.x < 0.004 || t < 14.0 ? 0.0 : u_fog.x * (1.0 - smoothstep(u_fog.y - 90.0, u_fog.y, dot(w.xz, vec2(0.7071)))) * (1.0 - exp(-t * 0.024)) * smoothstep(14.0, 42.0, t) * exp(-max(w.y - 3.0, 0.0) * 0.06) * (is(1.0) ? 0.34 : 0.92);",
    "  v_how = vec4(max(bank, t < 25.0 ? 0.0 : (1.0 - exp(-pow(t * 0.0021, 1.9))) * smoothstep(25.0, 60.0, t) * (is(1.0) ? 0.62 : a_misc.z < 0.5 || is(8.0) ? 0.55 : 0.90)), is(2.0) || is(6.0) ? 1.0 : 0.0, is(3.0) ? 0.30 : 9.0, exp(-t * 0.010));",
    "  v_w = vec4(w.xyz, warm);",
    "  v_n = vec4(n, max(a_nrm.w, 0.0) + 2.0 * own);",
    "  float k_ = mod(a_misc.x, 4.0), k = floor(a_misc.x / 4.0 + 0.01);",
    "  vec3 fold = vec3(mod(k, 2.0), mod(floor(k / 2.0), 2.0), floor(k / 4.0));",
    "  v_b = vec4(vec3(k_ < 0.5 ? 1.0 : 0.0, abs(k_ - 1.0) < 0.5 ? 1.0 : 0.0, k_ > 1.5 ? 1.0 : 0.0) + 2.0 * (1.0 - fold), a_misc.y / 255.0);",
    "  gl_Position = u_vp * w;",
    "}"].join("\n");
  var FS = HEAD + "\n" + [
    "uniform vec2 u_fold; varying vec4 v_w, v_n, v_b, v_c, v_h, v_how;",
    "void main() {",
    "  vec3 n = normalize(v_n.xyz); if (dot(n, u_eye - v_w.xyz) < 0.0) n = -n;",
    "  float own = step(1.5, v_n.w), nl = dot(n, u_sun), lit = open_(v_w.xyz + n * 0.06);",
    "  nl = mix(nl, 0.36 + 0.5 * nl, own);",
    "  float tone = (0.52 + 0.48 * n.y) * (v_n.w - 2.0 * own) * mix(0.46, 0.33, u_gloom) + lit * (max(nl, 0.0) * mix(0.86, 0.50, u_gloom) + 0.16 * v_b.w * max(-nl, 0.0));",
    "  tone = min(tone * mix(1.0, 0.74, u_night) + 0.62 * v_w.w * mix(0.30 * u_gloom, 1.0, u_night), v_how.z);",
    "  vec3 w = 1.0 - smoothstep(vec3(mix(0.22, 0.26, u_night), 0.10, 0.02), vec3(mix(0.48, 0.66, u_night), 0.36, 0.20), vec3(tone));",
    "  vec2 h = hatch(v_h.xy, vec2(0.05 + 0.22 * w.x, 0.24 * w.y) * " + (NIB / ROOM).toFixed(4) + ", " + ROOM.toFixed(1) + ") * v_h.zw; h.x *= smoothstep(0.02, 0.25, w.x);",
    "  float ink = (h.x + h.y - h.x * h.y) * 0.78;",
    "  vec4 page = paper(); vec3 f = fwidth(v_b.xyz), e = v_b.xyz / max(f, vec3(1e-5));",
    "  float pen = u_px * u_fold.x * (0.45 + page.a), fold = (1.0 - smoothstep(pen - 0.5, pen + 0.8, min(e.x, min(e.y, e.z)))) * (1.0 - smoothstep(0.05, 0.16, max(f.x, max(f.y, f.z)))) * v_how.w;",
    "  float shore = v_how.y * (1.0 - smoothstep(0.8, 2.4, abs(v_w.y - u_flood - 0.03) / max(fwidth(v_w.y), 1e-4)));",
    "  vec3 c = mix(v_c.rgb * (1.0 - v_c.a * (0.11 * w.x + 0.14 * w.z) * (1.9 - 0.9 * step(0.001, v_h.z + v_h.w))), u_pen, v_c.a * max(ink, max(fold * u_fold.y, shore * 0.85)));",
    "  if (v_w.y < u_flood) c = mix(c, waterC(0.35) * 0.85, 1.0 - exp((v_w.y - u_flood) * 1.6));",
    "  gl_FragColor = vec4(mix(c, mist(), v_how.x) * page.rgb, 1.0);",
    "}"].join("\n");
  var SKY_VS = "attribute vec3 a_pos; varying vec2 v_p; void main() { v_p = a_pos.xy; gl_Position = vec4(a_pos.xy, 0.99999, 1.0); }";
  var SKY = HEAD + "\n" + [
    "uniform vec3 u_right, u_up, u_fwd, u_ev; uniform vec2 u_lens, u_bolt; uniform vec4 u_met; uniform float u_puff; varying vec2 v_p;",
    "float skyV(float a, float y, float sun) {",
    "  vec4 k = texture2D(u_clouds, vec2(a * 0.4774648 + 0.31 + u_time * 0.0002, 1.0 - clamp((y + 0.02) / 0.24, 0.004, 0.996)));",
    "  vec4 k2 = texture2D(u_clouds, vec2(a * 0.3183099 + 0.57 - u_time * 0.00013, 1.0 - clamp((y - 0.13) / 0.46, 0.004, 0.996)));",
    "  float dim = u_sky.y, v = u_sky.z - 0.10 * smoothstep(0.1, 0.7, y), cover = u_sky.x;",
    "  v = mix(v, mix(0.10, 0.98, smoothstep(0.35, 0.95, dot(k2.rgb, vec3(0.33)))) * dim, smoothstep(0.1, 0.7, k2.a) * step(0.13, y) * smoothstep(0.13, 0.22, y) * (1.0 - smoothstep(0.45, 0.60, y)) * cover);",
    "  v = mix(v, mix(0.06, 0.98, smoothstep(0.30, 0.95, dot(k.rgb, vec3(0.33)))) * dim, smoothstep(0.1, 0.7, k.a) * smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.19, 0.22, y)) * cover);",
    "  if (u_bolt.y > 0.002) { float o = a - u_bolt.x; o -= 6.28318 * floor(o / 6.28318 + 0.5); v += u_bolt.y * exp(-o * o * 2.6) * (0.45 + 0.55 * k.r) * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.30, 0.62, y)); }",
    "  return clamp(v + (0.30 * exp(-sun * sun * 26.0) + 0.12 * exp(-sun * sun * 5.0)) * (1.0 - 0.5 * u_sky.w), 0.0, 1.0);",
    "}",
    "void main() {",
    "  vec3 d = normalize(u_fwd + u_right * v_p.x * u_lens.x + u_up * v_p.y * u_lens.y), c;",
    "  if (d.y < -0.0004) {",
    "    float t = min(max(u_eye.y - u_flood, 0.0) / -d.y, 4000.0); vec2 p = u_eye.xz + d.xz * t, q = abs(p - u_eye.xz);",
    "    c = t > 185.0 && max(q.x, q.y) < 470.0 ? vec3(0.0) : sea(d, t, p, open_(vec3(p.x, 0.0, p.y))).rgb;",
    "  } else {",
    "    float a = az(d), y = d.y, stands = y < 0.6 ? rise(a) * ragged(a) : 0.0, h = u_wave.x * stands, low = u_wave.y * stands, sun = acos(clamp(dot(d, u_sun), -1.0, 1.0)), one = max(fwidth(y), 1e-6) * u_px, v, b = a - u_turn; b = b - 6.28318 * floor(b / 6.28318 + 0.5);",
    "    bool wave = h > 0.002 && y < h; vec2 g; float rim = 0.0, blue = u_puff < -0.5 || u_sky.z < 0.9 ? 0.0 : 1.0;",
    "    if (wave) {",
    "      float q = y / h; v = clamp(0.16 + 0.30 * (texture2D(u_water, vec2(a * 1.9, y * 2.6)).b - 0.5) + 0.75 * smoothstep(0.80, 1.0, q) + 0.45 * exp(-y * 26.0), 0.0, 1.0);",
    "      g = vec2(b + 0.30 * (y - 0.4 * q * q * h) + 0.012 * noise(vec2(a * 40.0, y * 30.0)), y);",
    "    } else {",
    "      v = skyV(a, y, sun);",
    "      if (u_puff > 0.01) {",
    "        vec2 q = d.xz / (y + 0.16) * 1.15 + vec2(0.006, 0.0035) * u_time; float f = 0.54 * noise(q) + 0.30 * noise(q * 2.3 + 7.0) + 0.16 * noise(q * 5.3 + 3.0), e = mix(0.74, 0.10, u_puff), w_ = max(fwidth(f), 1e-4);",
    "        float in_ = smoothstep(-0.5, 0.5, (f - e) / w_) * smoothstep(0.012, 0.05, y); v = mix(v, mix(0.99, u_sky.y, smoothstep(0.02, u_puff > 0.9 ? 0.62 : 0.20, f - e)) + 0.25 * (v - u_sky.z), in_);",
    "        rim = (1.0 - smoothstep(0.6, 1.9, abs(f - e) / w_ / u_px)) * smoothstep(0.03, 0.10, y) * (1.0 - smoothstep(0.02, 0.10, w_)) * 0.55; blue *= 1.0 - in_;",
    "      }",
    "      v *= mix(1.0, 0.66 + 0.20 * blue, u_night); g = vec2(b * 0.25 + y + 0.05 * noise(vec2(a * 5.0, y * 9.0)), b - 0.25 * y);",
    "    }",
    "    float w1 = 1.0 - smoothstep(0.30, 0.90, v), w2 = 1.0 - smoothstep(0.10, 0.56, v); vec2 k = hatch(g * " + (4 * TILE / (Math.PI / 2)).toFixed(4) + ", vec2((wave ? 0.25 : 0.19) * w1, 0.26 * w2), wave ? 7.0 : 10.0);",
    "    vec4 page = paper(); c = u_bone * mix(0.76, 1.03, smoothstep(0.0, 1.0, v));",
    "    if (!wave) c *= mix(vec3(1.0), vec3(0.78, 0.90, 1.02), blue * smoothstep(0.02, 0.40, y));",
    "    if (u_ev.y > 0.004 && !wave && y > 0.05 && y < 0.62) {",
    "      float n = noise(vec2(a * 3.1 + u_time * 0.016, 7.0)), low_ = 0.14 + 0.07 * sin(a * 2.3 + u_time * 0.021) + 0.05 * n, q = (y - low_) / (0.22 + 0.14 * n), fold = 0.55 + 0.45 * noise(vec2(a * 17.0 + 2.0 * n - u_time * 0.05, y * 1.7));",
    "      float l = u_ev.y * smoothstep(0.0, 0.10, q) * exp(-max(q, 0.0) * 1.9) * fold * exp(-a * a * a * a * 0.9);",
    "      v += 0.9 * l; k *= 1.0 - 0.8 * min(l * 1.5, 1.0); c = mix(c, mix(vec3(0.66, 0.84, 0.76), vec3(0.64, 0.54, 0.82), smoothstep(0.1, 1.2, q)) * (0.55 + 0.5 * dot(u_bone, vec3(0.3333))), min(1.6 * l, 0.90));",
    "    }",
    "    if (u_ev.x > 0.004 && !wave) {",
    "      float r = (acos(clamp(dot(d, -u_sun), -1.0, 1.0)) - 0.690) / 0.062;",
    "      if (r > 0.0 && r < 1.0) { vec3 q = r < 0.25 ? mix(vec3(0.66, 0.60, 0.78), vec3(0.60, 0.71, 0.84), r * 4.0) : r < 0.5 ? mix(vec3(0.60, 0.71, 0.84), vec3(0.70, 0.83, 0.70), r * 4.0 - 1.0) : r < 0.75 ? mix(vec3(0.70, 0.83, 0.70), vec3(0.97, 0.92, 0.70), r * 4.0 - 2.0) : mix(vec3(0.97, 0.92, 0.70), vec3(0.93, 0.70, 0.64), r * 4.0 - 3.0);",
    "        c = mix(c, c * q * 1.06, u_ev.x * smoothstep(0.0, 0.16, r) * (1.0 - smoothstep(0.84, 1.0, r)) * (0.55 + 0.45 * smoothstep(0.0, 0.10, y))); }",
    "    }",
    "    c = mix(c, u_pen, max((k.x + k.y - k.x * k.y) * 0.74, rim));",
    "    if (sun < 0.24) {",
    "      float s1 = max(fwidth(sun), 1e-5) * u_px, disc = 1.0 - smoothstep(0.048, 0.050, sun); vec3 su = normalize(cross(u_sun, vec3(0.0, 1.0, 0.0)));",
    "      float ray = atan(dot(d, cross(su, u_sun)), dot(d, su)) * 34.0 / 6.28318 + 0.10 * (noise(vec2(sun * 90.0, a * 9.0)) - 0.5), ri = floor(ray);",
    "      float rays = (1.0 - smoothstep(0.5, 1.8, abs(fract(ray) - 0.5) * (6.28318 / 34.0) * sun / s1 - 0.7 * hash(vec2(ri, 9.0)))) * smoothstep(0.057, 0.061, sun) * (1.0 - smoothstep(0.0, 0.004, sun - 0.070 - 0.075 * hash(vec2(ri, 4.0))));",
    "      c = mix(c, mix(u_page, vec3(0.97, 0.95, 0.88), 0.86), wave ? 0.0 : disc);",
    "      c = mix(c, u_pen, (wave ? 0.0 : 1.0) * max((1.0 - smoothstep(0.5, 1.7, abs(sun - 0.050) / s1)) * 0.9, rays * (1.0 - 0.85 * u_sky.w) * (1.0 - u_night) * 0.92));",
    "    }",
    "    if (u_night > 0.02 && !wave) { vec2 st = vec2(a * 105.0, y * 125.0), so = fract(st) - 0.5; c = mix(c, vec3(0.93, 0.89, 0.78), step(0.982 - 0.026 * blue, hash(floor(st))) * (1.0 - smoothstep(0.10, 0.26 + 0.12 * blue, abs(so.x) + abs(so.y))) * u_night * (1.0 - 0.85 * u_sky.w) * smoothstep(0.08, 0.3, y)); }",
    "    if (u_ev.z > 0.004 && !wave) { vec2 g_ = vec2(a - u_met.x, y - u_met.y), e_ = u_met.zw - u_met.xy; g_.x -= 6.28318 * floor(g_.x / 6.28318 + 0.5); g_.x *= cos(y); e_.x *= cos(y); float q = clamp(dot(g_, e_) / max(dot(e_, e_), 1e-6), 0.0, 1.0);",
    "      c = mix(c, vec3(0.93, 0.89, 0.78), u_ev.z * (1.0 - q) * (1.0 - smoothstep(0.3, 1.5, length(g_ - e_ * q) / one * (1.0 + 0.8 * q)))); }",
    "    if (h > 0.002) c = mix(c, u_pen, 0.9 * (1.0 - smoothstep(0.6, 2.2, abs(y - h) / one)) * smoothstep(0.006, 0.02, h));",
    "    if (u_wave.y > 0.002) { float l = (1.0 - smoothstep(0.6, 1.7, abs(y - low) / one)) * step(0.42, fract(a * 26.0)) * exp(-pow((a - u_wave.z) * 1.1, 4.0)); c = mix(c, mix(u_pen, u_page * 1.25, u_night), l * 0.9); }",
    "    c = mix(c, mist(), max(exp(-y * 70.0), 0.85 * bank(u_eye.xz + d.xz * 260.0, 260.0) * exp(-y * 13.0))) * page.rgb;",
    "  }",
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
    "  ink = max(jump * mix(0.45, 1.0, exp(-dist * 0.0065)), turn * 0.72 * exp(-dist * 0.016)); float loose = smoothstep(5.0, 12.0, dist);",
    "  c = T(p - 1.5 * way); z = D(c); r = u_px * 0.6 * (0.45 + 1.15 * nib.y); l = T(p - 1.5 * way + vec2(r, r)); g = T(p - 1.5 * way - vec2(r, r)); zl = D(l); zg = D(g); top = max(z, max(zl, max(zg, 1e-5))); dist = 0.25 / top;",
    "  ink = max(ink, 0.55 * smoothstep(5.0, 12.0, dist) * max(smoothstep(0.05, 0.16, abs(zl + zg - 2.0 * z) / top) * mix(0.45, 1.0, exp(-dist * 0.0065)), smoothstep(0.10, 0.30, length(l.ba - g.ba)) * step(1e-4, min(zl, zg)) * 0.72 * exp(-dist * 0.016)));",
    "  ink = clamp(ink * (0.80 + 0.35 * mix(0.55, noise(q / 6.0 + 50.0), loose)), 0.0, 1.0) * 0.92; gl_FragColor = vec4(u_pen * ink, ink);",
    "}"].join("\n");
  var STAIN_FS = HEAD + "\n" + [
    "void main() {",
    "  vec2 p = gl_FragCoord.xy / u_px, e2 = min(gl_FragCoord.xy, u_res - gl_FragCoord.xy) / u_px;",
    "  float fib = noise(p * vec2(0.42, 0.09)) * 0.6 + noise(p * 0.36 + 40.0) * 0.4 - 0.5;",
    "  float e = min(e2.x, e2.y) + (noise(p / 46.0 + 7.0) - 0.5) * 26.0 + (noise(p / 11.0 + 2.0) - 0.5) * 9.0;",
    "  vec3 c = vec3(1.0 + 0.055 * fib);",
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

  var DROP_VS = [
    "attribute vec4 a_drop; uniform mat4 u_vp; uniform vec3 u_eye, u_front, u_wet; uniform vec2 u_res; uniform float u_time, u_px, u_flood; varying vec2 v_a;",
    "vec3 box(vec3 p, vec3 b) { vec3 o = u_eye + u_front * 13.0 - b * 0.5; p -= o; return p - b * floor(p / b) + o; }",
    "void main() {",
    "  float k = floor(a_drop.w), own = fract(a_drop.w) * 1.25, far; vec4 q; v_a = vec2(0.0);",
    "  if (k < 2.5) {",
    "    vec3 way = vec3(0.10 + 0.40 * u_wet.y, -1.0, 0.03 + 0.16 * u_wet.y), b = vec3(28.0, 23.0, 28.0), p = box(a_drop.xyz * b + way * (17.0 + 8.0 * own) * u_time, b);",
    "    far = length(p - u_eye); q = u_vp * vec4(p, 1.0); vec4 r = u_vp * vec4(p - way * (0.55 + 0.55 * u_wet.y + 0.35 * own), 1.0);",
    "    if (own > u_wet.x || far < 1.6 || far > 26.0 || p.y < u_flood || q.w < 0.4 || r.w < 0.4) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }",
    "    vec2 e = (r.xy / r.w - q.xy / q.w) * u_res; e = vec2(-e.y, e.x) / max(length(e), 1e-4);",
    "    if (k > 1.5) q = r; else q.xy += e * (k * 2.0 - 1.0) * (1.05 + 0.75 * own) * u_px * 2.0 / u_res * q.w;",
    "    v_a = vec2(0.72 * smoothstep(26.0, 17.0, far) * smoothstep(1.6, 4.0, far), 0.0);",
    "  } else {",
    "    vec3 b = vec3(34.0, 12.0, 34.0), p = a_drop.xyz * b + vec3(6.5 + 2.0 * own, 0.0, 4.4) * u_time; p.y += 1.1 * sin(u_time * (0.7 + 0.5 * own) + own * 40.0); p = box(p, b);",
    "    far = length(p - u_eye); if (own > u_wet.z || far < 1.4 || far > 26.0 || p.y < u_flood) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }",
    "    float c = k - 3.0, a = u_time * (1.6 + 1.7 * own) + own * 50.0, t = own * 31.0 + u_time * 0.9, up = 0.42 * sin(a); vec3 u = vec3(cos(t), 0.5 * sin(a * 0.7), sin(t)), n = vec3(-sin(t), 0.25, cos(t)) * cos(a) + vec3(0.0, sin(a), 0.0);",
    "    float size = (0.20 + 0.13 * own) * smoothstep(26.0, 19.0, far); p += size * (c < 0.5 ? u : c < 1.5 ? -u : c < 2.5 ? n * 0.55 + vec3(0.0, 0.16, 0.0) : -n * 0.55 + vec3(0.0, 0.16, 0.0));",
    "    q = u_vp * vec4(p, 1.0); v_a = vec2(1.0, 0.5 + 0.5 * sin(a) * (c < 1.5 ? 1.0 : c < 2.5 ? 1.4 : 0.4));",
    "  }",
    "  gl_Position = q;",
    "}"].join("\n");
  var DROP_FS = "precision mediump float; varying vec2 v_a; uniform vec3 u_pen, u_page, u_bone; uniform float u_night; void main() { gl_FragColor = v_a.y < 0.001 ? vec4(mix(u_pen, u_page * 1.3, u_night), 1.0) * v_a.x * mix(1.0, 0.70, u_night) : vec4(u_bone * mix(vec3(0.60, 0.55, 0.46), vec3(0.93, 0.88, 0.76), v_a.y), 1.0); }";
  var AIRS = { sun: [0, 1, 0.98, 0, 0, 0, 0], cloud: [0, 0.52, 0.98, 0.35, 0, 0, 0.35], rain: [0, 0.28, 0.55, 0.92, 0.50, 0.05, 1], storm: [0, 0.08, 0.35, 1, 1, 1, 1], none: [0, 1, 0.62, 0.95, 0, 0, 0] }, TURNS = 60;
  function airOf(w, gloom, vix) {
    if (w === undefined) return [0.42 + 0.58 * gloom, 1 - 0.38 * gloom, 0.98 - 0.38 * gloom, gloom, clamp((vix - 26) / 14, 0, 1), 0, -1];
    var a = AIRS[(w && w.state) || "none"], h_ = w && w.state === "rain" ? clamp(w.hard || 0, 0, 1) : 0;
    a = h_ ? mix(a, AIRS.storm, 0.62 * h_) : a.slice(); a[5] = Math.min(a[5], w && w.state === "storm" ? 1 : 0.30);
    return a;
  }
  var BOLT = 34;
  function bolt(t) { var i = Math.floor(t / BOLT), at = 4 + 20 * dice(i, 3, 71), q = t - i * BOLT - at, most = 0.55 + 0.45 * dice(i, 7, 73); return [6.28318 * dice(i, 5, 72), q < 0 || q > 5.4 ? 0 : most * (q < 1.8 ? ease(q / 1.8) : ease((5.4 - q) / 3.6)), most]; }
  var HAPPENS = { fog: [240, 420], bow: [180, 300], stars: [180, 300], lights: [240, 420], leaves: [70, 150], crows: [80, 100], whale: [180, 300] }, SLOT = 1800;
  function lot(ms) {
    var n = Math.floor(ms / 1000 / SLOT), rnd = seeded((n * 7919 + 13) % 2147483629), keys = Object.keys(HAPPENS), order = [], i;
    for (i = 0; i < 5; i++) rnd();
    while (keys.length) order.push(keys.splice(Math.floor(rnd() * keys.length), 1)[0]);
    var at = 90 + rnd() * (SLOT - 90 - 420 - 60), long = rnd();
    return { n: n, order: order, seed: Math.floor(rnd() * 1e6), from: (n * SLOT + at) * 1000, long: long };
  }
  function canBe(k, q) { var w = q.weather, open_ = w === undefined || !w || w.state === "sun" || w.state === "cloud"; return k === "fog" ? !q.banner : k === "bow" ? !q.night && !!w && (w.state === "sun" || w.state === "cloud") && (w.was === "rain" || w.was === "storm") && !!w.since && q.ms - Date.parse(w.since) < 4 * 36e5 : k === "stars" || k === "lights" ? q.night && open_ && !!(w || w === undefined) : k === "crows" || k === "whale" ? !q.night : true; }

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
    var bones = { walls: [], ledges: [], keep: [], holes: [], base: y0, top: y0 + H, look: look, x: n.x, z: n.z };
    function flat(A) { return A.map(function (p) { return [n.x + p[0], n.z + p[1]]; }); }
    function P(p, y) { return [n.x + p[0], y0 + y, n.z + p[1]]; }
    function mid(A) { var x = 0, z = 0; A.forEach(function (p) { x += p[0] / A.length; z += p[1] / A.length; }); return [x, z]; }
    function part(A, B, k) { return A.map(function (p, i) { return [p[0] + (B[i][0] - p[0]) * k, p[1] + (B[i][1] - p[1]) * k]; }); }
    function body(A, B, ya, yb, q) {
      q = q || {};
      if (yb - ya < 0.02) return;
      var to = q.in || m, c = P(mid(A), (ya + yb) / 2), from = q.from === undefined ? ya : q.from, y = ya, gl = q.glow === undefined ? glow : q.glow;
      var rec = { A: flat(A), B: flat(B), ya: y0 + ya, yb: y0 + yb, skip: q.skip || null, lid: q.lid !== false };
      bones.walls.push(rec); if (rec.lid) bones.ledges.push({ w: rec, I: null });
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
      var out = P(mid(A), lo), at_ = on(A, B, ya, yb, i, u, lo), o_ = mid(A), nn = [at_[3], -at_[2]];
      if (nn[0] * (at_[0] - o_[0]) + nn[1] * (at_[1] - o_[1]) < 0) nn = [-nn[0], -nn[1]];
      bones.holes.push({ c: [n.x + at_[0], n.z + at_[1]], t: [at_[2], at_[3]], n: nn, w: w, y0: y0 + lo, y1: y0 + lo + tall });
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
      body(foot_, A, 0, w, { lid: false }); bones.ledges.push({ w: bones.walls[bones.walls.length - 1], I: flat(I) }); body(I, I, 0, w, { lid: false, in: g });
      for (var i = 0; i < A.length; i++) { var j = (i + 1) % A.length; m.face([P(A[i], w), P(A[j], w), P(I[j], w), P(I[i], w)], tint(col, 0.95), { out: P(c, 0), glow: glow }); }
      if (tooth) horns(A, w, tooth, 0.42, g);
      return I;
    }
    function pennant(p, y, up, c) { rod([p[0], y, p[1]], [p[0], y + up, p[1]], 0.035, wood, f); f.face([P(p, y + up), P([p[0] + 0.95, p[1] + 0.12], y + up - 0.24), P(p, y + up - 0.5)], c, { thin: 0.8 }); }
    function gate(z, w, up, to) {
      var A = rect(0, 0, 5, z), k;
      bones.keep.push([n.x - w - 0.5, n.x + w + 0.5, n.z + z - 1.3, n.z + z + 2]);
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
    return { t: null, x: n.x, z: n.z, y0: y0, y1: y0 + H, a: foot[0], c: foot[1], look: look, bones: bones, boxes: boxes.map(function (b) { return [n.x - b[0] - 0.1, n.x + b[0] + 0.1, y0 + b[2], y0 + b[3] + 0.1, n.z - b[1] - 0.1, n.z + b[1] + 0.1]; }) };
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

  var IVY = { most: 0.72, low: 0.78, side: 0.62, reach: 3.4, share: 0.42, clear: 0.12, mass: [0.8, 1], climb: [6, 15], off: 0.075, leaf: [0.5, 0.68], take: [0.5, 0.35], patches: [18, 14], drop: [0.8, 3.6], falls: [7, 6], gate: 3, spot: 0.9 };
  var GREENS = { mass: ["#4f7a3e", "#5a8546", "#476f39"], leaf: ["#7fae5a", "#90bb68", "#729c52", "#9cc274"], moss: ["#7aa056", "#86ac5c", "#6f964e"], grass: ["#729c53", "#84ae5f"], root: ["#66573f", "#76674c"], flower: "#f2eddc" };
  function ivyLot(t) {
    var r = seeded(code("ivy:" + t) + 11), much = r(), n = IVY.take[0] + IVY.take[1] * much;
    return { r: r, much: much, n: n, climb: IVY.climb[0] + (IVY.climb[1] - IVY.climb[0]) * r(), moss: r() < 0.75 + 0.25 * much, flowers: 2 + Math.floor(r() * 5), key: code("ivy:" + t) };
  }
  function area_(P) { var s = 0; for (var i = 0; i < P.length; i++) { var j = (i + 1) % P.length; s += P[i][0] * P[j][1] - P[j][0] * P[i][1]; } return Math.abs(s) / 2; }
  function tenths(p) { return Math.round(p * 10); }
  function overgrow(m, b, t, few, fine) {
    var g = fine || m;
    var L = ivyLot(t), r = L.r, H = Math.max(b.top - b.base, 0.6), cap = b.base + IVY.most * H, lowest = b.base + IVY.low * H, size = IVY.leaf[few ? 1 : 0], spots = [], flowers = few ? 0 : L.flowers, holes = b.holes || [], i, j;
    var col = function (list) { return rgb(list[Math.floor(r() * list.length) % list.length]); }, tuftsOnly = b.look === "tents";
    function kept(x, z) { return b.keep.some(function (k) { return x > k[0] && x < k[1] && z > k[2] && z < k[3]; }); }
    function blocked(p) {
      if ((!b.holes || p[1] < b.base + IVY.gate) && kept(p[0], p[2])) return true;
      return holes.some(function (h) { var dx = p[0] - h.c[0], dz = p[2] - h.c[1], a = dx * h.t[0] + dz * h.t[1], d = h.n ? dx * h.n[0] + dz * h.n[1] : Math.abs(dz * h.t[0] - dx * h.t[1]); return Math.abs(a) < h.w + IVY.clear && d > -0.08 && d < 0.5 && p[1] > h.y0 - IVY.clear && p[1] < h.y1 + IVY.clear; });
    }
    function mid(P) { var x = 0, z = 0; P.forEach(function (p) { x += p[0] / P.length; z += p[1] / P.length; }); return [x, z]; }
    function at(w, y) { var k = w.yb - w.ya > 1e-6 ? clamp((y - w.ya) / (w.yb - w.ya), 0, 1) : 0; return w.A.map(function (p, i) { return [p[0] + (w.B[i][0] - p[0]) * k, p[1] + (w.B[i][1] - p[1]) * k]; }); }
    function around(P) { var l = 0; P.forEach(function (p, i) { var q = P[(i + 1) % P.length]; l += Math.hypot(q[0] - p[0], q[1] - p[1]); }); return l; }
    if (b.holes) holes = b.holes = holes.filter(function (h) {
      if (!h.n) return true;
      var y = (h.y0 + h.y1) / 2, x = h.c[0] + h.n[0] * 0.1, z = h.c[1] + h.n[1] * 0.1;
      return !b.walls.some(function (w) { if (y < w.ya || y > w.yb) return false; var P = at(w, y), side = 0; return P.every(function (p, i) { var q = P[(i + 1) % P.length], k = (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]), g_ = k > 0 ? 1 : -1; if (!side) side = g_; return g_ === side; }); });
    });
    function on(w, f, c, s, y) {
      var P = at(w, y), a = P[f], e = P[(f + 1) % P.length], dx = e[0] - a[0], dz = e[1] - a[1], l = Math.hypot(dx, dz) || 1, o = mid(P), tx = dx / l, tz = dz / l, nx = tz, nz = -tx, from = c === f ? a : e, s_ = c === f ? 1 : -1;
      if (nx * (a[0] - o[0]) + nz * (a[1] - o[1]) < 0) { nx = -nx; nz = -nz; }
      return { p: [from[0] + tx * s * s_, y, from[1] + tz * s * s_], n: [nx, nz], t: [tx * s_, tz * s_], l: l };
    }
    function leaf(q, s, out, turn, c, tally, over) {
      var ax = [q.t[0] * Math.sin(turn), Math.cos(turn), q.t[1] * Math.sin(turn)], sd = [q.t[0] * Math.cos(turn), -Math.sin(turn), q.t[1] * Math.cos(turn)], w = 0.40 * s, o = IVY.off;
      function p(a, u, d) { return [q.p[0] + ax[0] * a + sd[0] * u + q.n[0] * d, q.p[1] + ax[1] * a + sd[1] * u, q.p[2] + ax[2] * a + sd[2] * u + q.n[1] * d]; }
      var P = [p(0, 0, o), p(0.45 * s, w, o + out * 0.5), p(s, 0, o + out), p(0.45 * s, -w, o + out * 0.5)];
      if ((!over && tally.used + 0.4 * s * s > tally.most) || P.some(blocked)) return;
      if (!over) tally.used += 0.4 * s * s;
      g.face(P, c, { thin: 0.5, shade: [0.78, 0.92, 1, 0.92] });
    }
    function blade(p, n, tall, lean, c) {
      var a = r() * 6.2832, w = 0.05;
      g.face([[p[0] - Math.sin(a) * w, p[1], p[2] + Math.cos(a) * w], [p[0] + Math.sin(a) * w, p[1], p[2] - Math.cos(a) * w], [p[0] + n[0] * lean + Math.cos(a) * 0.05, p[1] + tall, p[2] + n[1] * lean + Math.sin(a) * 0.05]], c, { thin: 0.6 });
    }
    function flower(p, n) {
      var top = [p[0] + n[0] * 0.08, p[1] + 0.2 + 0.1 * r(), p[2] + n[1] * 0.08], R = 0.05, a = r() * 6.2832, P = [];
      blade(p, n, top[1] - p[1], 0.08, col(GREENS.grass));
      for (var k = 0; k < 5; k++) P.push([top[0] + R * Math.cos(a + k * 1.2566), top[1] + 0.012 * Math.sin(k * 2.1), top[2] + R * Math.sin(a + k * 1.2566)]);
      g.face(P, rgb(GREENS.flower), { plain: true, thin: 0.3, out: [top[0], top[1] - 1, top[2]] });
    }
    function tuft(p, n) {
      var c = col(GREENS.grass), k;
      if (blocked(p) || blocked([p[0] + n[0] * 0.2, p[1] + 0.4, p[2] + n[1] * 0.2])) return;
      for (k = 0; k < (few ? 2 : 4); k++) blade([p[0] + n[0] * 0.06 + (r() - 0.5) * 0.16, p[1], p[2] + n[1] * 0.06 + (r() - 0.5) * 0.16], n, 0.28 + 0.34 * r(), 0.1 + 0.1 * r(), c);
      if (flowers > 0 && r() < 0.7) { flowers--; flower([p[0] + n[0] * 0.1, p[1], p[2] + n[1] * 0.1], n); }
    }
    function hang(p, len) {
      var a = r() * 3.1416, sx = Math.cos(a), sz = Math.sin(a), segs = few ? 1 : 3, was = [p[0], p[1], p[2]], wt = 0.035, j;
      for (j = 1; j <= segs; j++) {
        var k = j / segs, now = [p[0] + 0.06 * Math.sin(k * 3 + a) * k, p[1] - len * k, p[2] + 0.06 * Math.cos(k * 3 + a) * k], w = 0.035 * (1 - 0.5 * k);
        m.face([[was[0] - sx * wt, was[1], was[2] - sz * wt], [was[0] + sx * wt, was[1], was[2] + sz * wt], [now[0] + sx * w, now[1], now[2] + sz * w], [now[0] - sx * w, now[1], now[2] - sz * w]], col(j === segs ? GREENS.leaf : GREENS.root), { thin: 0.4 });
        was = now; wt = w;
      }
    }
    var corners = [];
    b.walls.forEach(function (w) {
      w.up = w.ya - b.base > 0.08;
      if (w.yb - w.ya < 0.5 || w.up && (w.ya > b.base + 0.55 * H || w.yb - w.ya < 1.5 || around(w.A) < 3)) return;
      w.tally = { used: 0, most: IVY.share * around(w.A) * (w.yb - w.ya) };
      w.A.forEach(function (p, i) {
        var f0 = (i + w.A.length - 1) % w.A.length, side = w.skip || [];
        if ((side[f0] && side[i]) || !w.up && kept(p[0], p[1])) return;
        corners.push({ w: w, i: i, f: [side[f0] ? -1 : f0, side[i] ? -1 : i], key: dice(tenths(p[0] - b.x), tenths(p[1] - b.z), L.key % 9973), rank: 0 });
      });
    });
    corners.forEach(function (q) { q.rank = q.key / clamp(around(q.w.A), 1, 8); });
    corners.sort(function (a, c) { return a.rank - c.rank; });
    var most = tuftsOnly ? 0 : Math.min(IVY.patches[few ? 1 : 0], Math.ceil(corners.length * L.n));
    var chosen = [];
    corners.forEach(function (q) { var p = q.w.A[q.i]; if (chosen.length < most && chosen.every(function (o) { var e = o.w.A[o.i]; return Math.hypot(e[0] - p[0], e[1] - p[1]) > 0.7 || Math.abs(o.w.ya - q.w.ya) > 1; })) chosen.push(q); });
    function room(w, f, c, y0, y1, most) {
      var a = on(w, f, c, 0, y0), far = most;
      holes.forEach(function (h) {
        if (h.y1 + IVY.clear < y0 || h.y0 - IVY.clear > y1) return;
        var dx = h.c[0] - a.p[0], dz = h.c[1] - a.p[2], along = dx * a.t[0] + dz * a.t[1], d = h.n ? -(dx * h.n[0] + dz * h.n[1]) : Math.abs(dz * a.t[0] - dx * a.t[1]);
        if (d > -0.08 && d < 0.5 && along > -h.w) far = Math.min(far, along - h.w - IVY.clear);
      });
      return Math.max(0, far);
    }
    function lie(w, f, c, s, y) { var v = on(w, f, c, s, y); return [v.p[0] + v.n[0] * 0.05, y, v.p[2] + v.n[1] * 0.05]; }
    function shut(w, f, c, a, e) {
      for (var n = Math.max(1, Math.ceil(Math.max(a[1] - a[0], e[1] - e[0]) / 0.24)), v = 0; v <= 2; v++) for (var u = 0; u <= n; u++) { var x0 = a[0] + (e[0] - a[0]) * v / 2, x1 = a[1] + (e[1] - a[1]) * v / 2; if (blocked(lie(w, f, c, x0 + (x1 - x0) * u / n, a[2] + (e[2] - a[2]) * v / 2))) return true; }
      return false;
    }
    function patch(w, f, c, rows) {
      var laid = [], k, c_ = mid(w.A), at_ = 0, best = [0, 0];
      for (k = 0; k + 1 <= rows.length; k++) if (k + 1 === rows.length || shut(w, f, c, rows[k], rows[k + 1])) { if (k - at_ > best[1] - best[0]) best = [at_, k]; at_ = k + 1; }
      for (k = best[0]; k < best[1]; k++) {
        var a = rows[k], e = rows[k + 1], area = Math.abs(e[2] - a[2]) * (a[1] - a[0] + e[1] - e[0]) / 2;
        if (area < 0.01) continue;
        if (w.tally.used + area > w.tally.most) break;
        w.tally.used += area; laid.push(k);
        m.face([lie(w, f, c, a[0], a[2]), lie(w, f, c, a[1], a[2]), lie(w, f, c, e[1], e[2]), lie(w, f, c, e[0], e[2])], col(GREENS.mass), { out: [c_[0], (a[2] + e[2]) / 2, c_[1]], thin: 0.35, shade: 0.9 });
      }
      return laid;
    }
    function leafy(w, f, c, rows, laid) {
      laid.forEach(function (j) {
        var wide = (rows[j][1] + rows[j + 1][1] - rows[j][0] - rows[j + 1][0]) / 2, n = few ? 1 + (wide > 0.7 ? 1 : 0) : 2 + Math.round(wide);
        for (var e = 0; e < n; e++) {
          var u = e ? r() : 0.8 + 0.25 * r(), v = r(), from = Math.max(0, rows[j][0] + (rows[j + 1][0] - rows[j][0]) * v), yy = rows[j][2] + (rows[j + 1][2] - rows[j][2]) * v, s = (rows[j][1] + (rows[j + 1][1] - rows[j][1]) * v) * u + from * (1 - u);
          leaf(on(w, f, c, s, yy), size * (0.8 + 0.5 * r()), 0.05 + 0.1 * r(), (r() - 0.5) * 1.9, col(GREENS.leaf), w.tally, true);
        }
      });
    }
    function sheets(w, f) {
      var z = on(w, f, f, 0, w.ya), h = Math.min(L.climb * (0.7 + 0.5 * r()), cap - w.ya, w.yb - w.ya), J = Math.max(2, Math.round(h / IVY.mass[few ? 1 : 0])), tried;
      if (h < 1) return;
      tried = [[0.25, 1], [0.75, 1], [0.5, 0.55], [0.5, 1]].map(function (q) {
        var c = q[0], R = Math.min(0.19 * z.l, 1.9) * (0.75 + 0.3 * r()) * q[1], c0 = z.l * c, rows = [], j, tall = h * (0.65 + 0.35 * r()), run = 0, top = 0;
        for (j = 0; j <= J; j++) { var k = Math.pow(1 - j / J, 0.45), m_ = c0 + 0.15 * R * Math.sin(j * 1.3 + c0); rows.push([Math.max(0, m_ - R * k * (0.55 + 0.5 * r())), Math.min(z.l, m_ + R * k * (0.55 + 0.5 * r())), w.ya + 0.01 + (tall - 0.01) * j / J]); }
        for (j = 0; j < J; j++) { run = shut(w, f, f, rows[j], rows[j + 1]) ? 0 : run + 1; top = Math.max(top, run); }
        return { c: c, rows: rows, run: top };
      }).filter(function (q) { return q.run >= 2; }).sort(function (a, c) { return c.run - a.run; }).filter(function (q, i, all) { return all.every(function (o, j) { return j >= i || o.c !== q.c; }); });
      tried.slice(0, z.l > 2.6 ? 2 : 1).forEach(function (q) { leafy(w, f, f, q.rows, patch(w, f, f, q.rows)); });
    }
    function climb(q, h) {
      var w = q.w, out = [0, 0];
      q.f.forEach(function (f) {
        if (f < 0) return;
        var z = on(w, f, q.i, 0, w.ya), reach = Math.min(IVY.side * z.l, IVY.reach) * (0.75 + 0.3 * r()), J = Math.max(2, Math.round(h / IVY.mass[few ? 1 : 0])), rows = [], j, e;
        out[0] += z.n[0]; out[1] += z.n[1];
        for (j = 0; j <= J; j++) {
          var k = j / J, y = w.ya + 0.01 + (h - 0.01) * k, far = Math.min(reach * Math.pow(1 - k, 0.42) * (j ? 0.55 + 0.6 * r() : 1), room(w, f, q.i, y - h / J, y + h / J, reach));
          rows.push([-0.05, j === J ? 0 : Math.max(0, far), y]);
        }
        leafy(w, f, q.i, rows, patch(w, f, q.i, rows));
      });
      return out;
    }
    function shrub(x, y, z, R) {
      var n = few ? 5 : 7, ring = [], i, a0 = r() * 6.2832, top = [x + 0.15 * R * (r() - 0.5), y + R * (0.9 + 0.35 * r()), z + 0.15 * R * (r() - 0.5)], c = col(GREENS.moss);
      for (i = 0; i < n; i++) { var a = a0 + i * 6.2832 / n, k = R * (0.75 + 0.4 * r()); ring.push([x + k * Math.cos(a), y - 0.03, z + k * Math.sin(a), x + 0.8 * k * Math.cos(a + 0.2), y + R * (0.45 + 0.25 * r()), z + 0.8 * k * Math.sin(a + 0.2)]); }
      if (blocked(top) || ring.some(function (q) { return blocked([q[0], q[1] + 0.1, q[2]]) || blocked([q[3], q[4], q[5]]); })) return;
      for (i = 0; i < n; i++) {
        var p = ring[i], q = ring[(i + 1) % n];
        m.face([p.slice(0, 3), q.slice(0, 3), q.slice(3), p.slice(3)], c, { out: [x, y, z], shade: [0.7, 0.7, 0.9, 0.9], thin: 0.3 });
        m.face([p.slice(3), q.slice(3), top], i % 2 ? c : tint(c, 1.08), { out: [x, y, z], thin: 0.3 });
      }
    }
    chosen.forEach(function (q) {
      r = seeded(L.key + Math.floor(q.key * 999983));
      var w = q.w, h = Math.min(L.climb * (0.75 + 0.5 * r()), cap - w.ya, w.yb - w.ya), out = climb(q, h);
      var l = Math.hypot(out[0], out[1]) || 1, c = w.A[q.i], foot = [c[0] + out[0] / l * 0.1, w.ya, c[1] + out[1] / l * 0.1];
      if (w.up) return;
      tuft(foot, [out[0] / l, out[1] / l]);
      if (r() < 0.6) { var R_ = Math.min(0.75, 0.05 * H) * (0.6 + 0.5 * r()); shrub(c[0] + out[0] / l * R_ * 0.5, w.ya, c[1] + out[1] / l * R_ * 0.5, R_); }
      spots.push([c[0] + out[0] / l * IVY.spot, w.ya, c[1] + out[1] / l * IVY.spot, Math.atan2(-out[0] / l, out[1] / l)]);
    });
    if (!tuftsOnly) b.walls.forEach(function (w, i) {
      if (!w.tally) return;
      w.A.forEach(function (p, f) {
        var e = w.A[(f + 1) % w.A.length], l = Math.hypot(e[0] - p[0], e[1] - p[1]);
        r = seeded(L.key + 101 + 17 * i + f);
        if (l > 1.5 && !(w.skip && w.skip[f]) && r() < 0.9) sheets(w, f);
      });
    });
    corners.filter(function (q) { return chosen.indexOf(q) < 0 && !q.w.up; }).slice(0, tuftsOnly ? 2 + (L.key % 3) : 6 + (L.key % 3)).forEach(function (q, k) {
      r = seeded(L.key + 7 + k);
      var f = q.f[0] >= 0 ? q.f[0] : q.f[1], z = on(q.w, f, q.i, 0.05, q.w.ya), c = q.w.A[q.i];
      tuft([c[0] + z.n[0] * 0.08, q.w.ya, c[1] + z.n[1] * 0.08], z.n);
    });
    if (b.hang && b.hang.length && !tuftsOnly) {
      var groups = {};
      b.hang.forEach(function (q) { (groups[q[3]] = groups[q[3]] || []).push(q); });
      Object.keys(groups).map(function (g) { return [dice(+g, 3, L.key % 4099), groups[g]]; }).sort(function (a, c) { return a[0] - c[0]; }).slice(0, few ? 1 : 2).forEach(function (o, k) {
        r = seeded(L.key + 31 + k);
        o[1].forEach(function (q) { if (r() < 0.85) hang(q, 0.6 + 0.8 * r()); });
      });
    }
    if (tuftsOnly || !L.moss) return spots;
    var ledges = b.ledges.filter(function (e) {
      var w = e.w, P = w.B;
      if (w.yb - b.base < 0.6 || w.yb > lowest || w.yb > b.top - 0.6 || around(P) < 2.4) return false;
      return !b.walls.some(function (v) { return v !== w && Math.abs(v.ya - w.yb) < 0.02 && area_(v.A) > 0.85 * area_(P); });
    }).map(function (e) { var c = mid(e.w.B); return { e: e, key: dice(tenths(c[0] - b.x), tenths(c[1] - b.z) + 7 * e.w.B.length, L.key % 7919) }; }).sort(function (a, c) { return a.key - c.key; });
    ledges.slice(0, IVY.falls[few ? 1 : 0]).forEach(function (o) {
      r = seeded(L.key + 13 + Math.floor(o.key * 999983));
      var w = o.e.w, P = w.B, n = P.length, c_ = mid(P), f;
      if (!w.tally) w.tally = { used: 0, most: IVY.share * around(w.A) * (w.yb - w.ya) };
      for (f = 0; f < n; f++) {
        if (w.skip && w.skip[f] || r() > (n > 5 ? 0.6 : 0.8)) continue;
        var z = on(w, f, f, 0, w.yb), from = z.l * 0.35 * r(), to = z.l * (0.65 + 0.35 * r()), step = few ? 0.9 : 0.55, cols = Math.max(1, Math.round((to - from) / step)), was = null, j;
        if (z.l < 0.5) continue;
        for (j = 0; j <= cols; j++) {
          var s_ = from + (to - from) * j / cols, len = Math.min((IVY.drop[0] + (IVY.drop[1] - IVY.drop[0]) * Math.pow(r(), 1.6)) * (j && j < cols ? 1 : 0.35), 0.75 * (w.yb - w.ya));
          holes.forEach(function (h) {
            var q = on(w, f, f, s_, h.y1), dx = q.p[0] - h.c[0], dz = q.p[2] - h.c[1], d = dx * h.n[0] + dz * h.n[1];
            if (Math.abs(dx * h.t[0] + dz * h.t[1]) < h.w + IVY.clear + step && d > -0.3 && d < 0.5 && h.y0 < w.yb) len = Math.min(len, w.yb - h.y1 - IVY.clear - 0.02);
          });
          var now = len > 0.12 ? { s: s_, len: len } : null;
          if (was && now) {
            var lie = function (q, y) { var v = on(w, f, f, q.s, Math.max(y, w.ya)); return [v.p[0] + v.n[0] * 0.065, y, v.p[2] + v.n[1] * 0.065]; }, area = (was.len + now.len) / 2 * (now.s - was.s), y1 = w.yb + 0.03;
            var A = lie(was, y1), B = lie(now, y1), Q = [A, B, lie(now, w.yb - now.len), lie(was, w.yb - was.len)], k = Math.min(0.3, 0.25 * z.l);
            if (w.tally.used + area <= w.tally.most && !Q.some(blocked)) {
              w.tally.used += area;
              m.face(Q, col(GREENS.mass), { out: [c_[0], w.yb - 0.5, c_[1]], thin: 0.35, shade: [1, 1, 0.82, 0.82] });
              m.face([A, B, [B[0] - z.n[0] * k, y1, B[2] - z.n[1] * k], [A[0] - z.n[0] * k, y1, A[2] - z.n[1] * k]], col(GREENS.moss), { out: [c_[0], y1 - 2, c_[1]], thin: 0.3 });
              for (var e = 0; e < (few ? 1 : 2); e++) { var u = r(), q = { s: was.s + (now.s - was.s) * u }, L_ = was.len + (now.len - was.len) * u; leaf(on(w, f, f, q.s, w.yb - L_ * (e ? r() : 1)), size * (0.7 + 0.5 * r()), 0.06 + 0.08 * r(), 3.1416 + (r() - 0.5) * 1.4, col(GREENS.leaf), w.tally, true); }
            }
          }
          was = now;
        }
        if (r() < 0.45) { var R = 0.3 + 0.35 * r(), p = P[f], l = Math.hypot(c_[0] - p[0], c_[1] - p[1]) || 1; if (l > 2 * R && w.yb + 1.2 * R < b.top - 0.6) shrub(p[0] + (c_[0] - p[0]) / l * R, w.yb, p[1] + (c_[1] - p[1]) / l * R, R); }
      }
    });
    return spots;
  }
  var LAMP = { x: -2.6, z: 4.2, r: 2.95, deck: 33.2, wide: 3.35, light: 37.6, tip: 58.6, top: 60.7, turn: 58.6, foot: 0, lean: [0.18, 0.10], boxes: [[2.95, 0, 21], [1.6, 21, 31], [3.35, 31, 47], [1.3, 47, 58.6], [1.8, 58.6, 60.7]] };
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
  function tubed(pts) {
    return pts.map(function (p, i) {
      var a = pts[Math.max(0, i - 1)][0], b = pts[Math.min(pts.length - 1, i + 1)][0], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, w = Math.abs(d[1]) > 0.85 * l ? [1, 0, 0] : [0, 1, 0];
      var u = [d[1] * w[2] - d[2] * w[1], d[2] * w[0] - d[0] * w[2], d[0] * w[1] - d[1] * w[0]], ul = Math.hypot(u[0], u[1], u[2]); u = u.map(function (q) { return q / ul; });
      return [p[0], p[1], p[1], u, [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l]];
    });
  }
  function rat(m, few) {
    var FUR = rgb("#6a6159"), PALE = rgb("#a99e8e"), PINK = rgb("#bd8d84"), DARK = rgb("#15120f"), N = few ? 5 : 7, X = [1, 0, 0], Y = [0, 1, 0], i;
    function loft(rings, n, col) {
      var P = rings.map(function (r) { var u = r[3] || X, v = r[4] || Y, out = []; for (var t = 0; t < n; t++) { var a = 6.28318 * (t + 0.5) / n, c = Math.cos(a) * r[1], q = Math.sin(a) * r[2]; out.push([0, 1, 2].map(function (i) { return r[0][i] + u[i] * c + v[i] * q; })); } return out; });
      for (var g = 0; g < P.length - 1; g++) for (var t = 0; t < n; t++) { var w = (t + 1) % n; m.face([P[g][t], P[g][w], P[g + 1][w], P[g + 1][t]], tint(typeof col === "function" ? col(g, 6.28318 * (t + 1) / n) : col, (t + g) % 2 ? 0.94 : 1.04), { out: mix(rings[g][0], rings[g + 1][0], 0.5), thin: 0.15, shade: 0.92 }); }
      m.face(P[0], typeof col === "function" ? col(0, 1) : col, { out: rings[1][0] }); m.face(P[P.length - 1], typeof col === "function" ? col(P.length - 2, 1) : col, { out: rings[rings.length - 2][0] });
    }
    function limb(pts, n, col) { loft(tubed(pts), n, col); }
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
  var KEEP = { road: 0, swans: 0, balloon: 22, farm: 27, river: 21, desk: 12, views: 20, mine: 37, studio: 19, dam: 26, canary: 7, pit: 13, refinery: 18 }, EYES = [[0, 72, 178], [33, 72, 178], [-8, 80, 184]];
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

  function hull(m, rows, col, n, o) {
    var R = rows.map(function (q) { var out = []; for (var i = 0; i < n; i++) { var a = (i + 0.5) / n * 6.28318; out.push([q[2] * Math.cos(a), q[1] + q[3] * Math.sin(a), q[0]]); } return out; }), i, k;
    for (k = 0; k < R.length - 1; k++) for (i = 0; i < n; i++) m.face([R[k][i], R[k][(i + 1) % n], R[k + 1][(i + 1) % n], R[k + 1][i]], Math.sin((i + 1) / n * 6.28318) < -0.4 ? (o && o.belly) || col : tint(col, i % 2 ? 0.92 : 1.03), { out: [0, (rows[k][1] + rows[k + 1][1]) / 2, (rows[k][0] + rows[k + 1][0]) / 2], thin: 0.2 });
    m.face(R[0], col, { out: [0, rows[0][1], rows[0][0] + 1] }); m.face(R[R.length - 1], col, { out: [0, rows[rows.length - 1][1], rows[rows.length - 1][0] - 1] });
  }
  var DEER = { back: 1.27, neck: [0, 1.12, -0.48], hip: 0.96, fore: -0.40, hind: 0.46, scale: { stag: 1.16, doe: 1, fawn: 0.62 } };
  function deer(m) {
    var S = sewer(m), C = rgb("#a08f78"), PALE = rgb("#d8ceba"), DARK = rgb("#39322c"), HORN = rgb("#bdb199");
    S.part("body", [0, DEER.hip, 0], function () {
      hull(m, [[-0.62, 1.10, 0.07, 0.10], [-0.46, 1.03, 0.165, 0.245], [-0.12, 1.05, 0.155, 0.195], [0.26, 1.07, 0.160, 0.190], [0.50, 1.08, 0.165, 0.200], [0.66, 1.10, 0.06, 0.10]], C, 6, { belly: PALE });
      m.face([[-0.05, 1.20, 0.64], [0.05, 1.20, 0.64], [0.035, 1.00, 0.75], [-0.035, 1.00, 0.75]], PALE, { out: [0, 1.1, 0], thin: 0.4 });
    });
    S.part("head", DEER.neck, function () {
      S.limb([0, 1.02, -0.47], [0, 1.66, -0.90], 0.115, 0.058, C, 0.2);
      hull(m, [[-1.33, 1.575, 0.030, 0.034], [-1.18, 1.605, 0.042, 0.050], [-0.98, 1.665, 0.072, 0.080], [-0.84, 1.685, 0.050, 0.058]], C, 6, { belly: PALE });
      m.face([[-0.026, 1.600, -1.334], [0.026, 1.600, -1.334], [0.022, 1.562, -1.336], [-0.022, 1.562, -1.336]], DARK, { out: [0, 1.6, 0] });
      [1, -1].forEach(function (k) {
        m.face([[0.045 * k, 1.735, -0.90], [0.20 * k, 1.845, -0.86], [0.095 * k, 1.715, -0.83]], tint(C, 0.9), { out: [0, 1.2, -0.9], thin: 0.5 });
        m.face([[0.068 * k, 1.700, -1.03], [0.060 * k, 1.700, -1.075], [0.066 * k, 1.672, -1.055]], DARK, { out: [0, 1.68, -1.0] });
      });
    });
    [["FR", 1, DEER.fore, 0], ["FL", -1, DEER.fore, 0], ["BR", 1, DEER.hind, 1], ["BL", -1, DEER.hind, 1]].forEach(function (q) {
      var x = 0.105 * q[1], z = q[2];
      S.part("leg" + q[0], [x, DEER.hip, z], function () {
        var knee = q[3] ? [x, 0.52, z + 0.14] : [x, 0.50, z - 0.02], foot = q[3] ? [x, 0.06, z + 0.05] : [x, 0.06, z - 0.01];
        S.limb([x, 1.02, z], knee, q[3] ? 0.085 : 0.062, 0.030, C, 0.2); S.limb(knee, foot, 0.028, 0.021, tint(C, 0.86), 0.2); S.limb([foot[0], 0.07, foot[2]], [foot[0], 0, foot[2] - 0.03], 0.026, 0.034, DARK, 0.1);
      });
    });
    S.part("horns", DEER.neck, function () {
      [1, -1].forEach(function (k) {
        var a = [0.035 * k, 1.745, -0.92], b = [0.17 * k, 1.99, -0.80], c = [0.31 * k, 2.20, -0.80], d = [0.27 * k, 2.47, -0.92];
        blade(m, a, b, 0.024, 0.020, HORN); blade(m, b, c, 0.020, 0.016, HORN); blade(m, c, d, 0.016, 0.005, HORN);
        [[a, b, 0.35, [0.03, 0.17, -0.20]], [b, c, 0.25, [0.02, 0.22, -0.16]], [c, d, 0.20, [0.10, 0.20, 0.06]]].forEach(function (q) { var o = mix(q[0], q[1], q[2]); blade(m, o, [o[0] + q[3][0] * k, o[1] + q[3][1], o[2] + q[3][2]], 0.014, 0.004, HORN, 0.6); });
      });
    });
    var P = S.parts, all = P.horns.first + P.horns.n - P.body.first;
    P.whole = { first: P.body.first, n: all - P.horns.n, at: P.body.at }; P.stag = { first: P.body.first, n: all, at: P.body.at };
    return P;
  }
  function deerPose(K, P, q) {
    var X = [1, 0, 0], Y = [0, 1, 0], O = [0, 0, 0], L = [], run = clamp((q.v - 3) / 3, 0, 1), go = clamp(q.v / 0.7, 0, 1), a = q.step * (run ? 2.0 : 5.2), hop = run * Math.max(0, Math.sin(a)) * 0.42, B, lie = ease(q.lie || 0);
    B = K.mMul(K.mPut(q.x, q.y + (hop - 0.70 * lie) * q.k, q.z, q.k), K.mTurn(Y, -q.turn, O));
    if (q.afar && q.v < 0.4 && lie < 0.1 && q.up > 0.5) return [[q.stag ? P.stag : P.whole, B]];
    function on(ax, w, name) { return K.mMul(B, K.mTurn(ax, w, P[name].at)); }
    L.push([P.body, on(X, run * 0.22 * Math.cos(a), "body")]);
    var bow = (-1.72 * (1 - q.up) - 0.55 * run * 0.5) * (1 - 0.55 * lie) - 0.35 * lie, H = K.mMul(on(Y, -clamp(q.aside || 0, -1.2, 1.2), "head"), K.mTurn(X, bow, DEER.neck));
    L.push([P.head, H]); if (q.stag) L.push([P.horns, H]);
    [["FR", 0, 0], ["FL", Math.PI, 0.3], ["BR", Math.PI, 3.4], ["BL", 0, 3.7]].forEach(function (w, i) {
      var swing = run ? 0.75 * Math.sin(a + w[2]) * run : 0.34 * go * Math.sin(a + w[1]);
      L.push([P["leg" + w[0]], on(X, swing * (1 - lie) + lie * (i < 2 ? 1.45 : 1.35), "leg" + w[0])]);
    });
    return L;
  }
  var BIRDS = { gull: { k: 1.15, back: "#c9c6bd", breast: "#ece7da", tip: "#4b4a4d", bill: "#8d7a63" }, crow: { k: 1.0, back: "#2b292e", breast: "#353238", tip: "#1f1d22", bill: "#17161a" }, wren: { k: 0.52, back: "#8b7c69", breast: "#d9cfbc", tip: "#5f5548", bill: "#4a4138" } };
  function bird_(m, S, name) {
    var c = BIRDS[name], C = rgb(c.back), W_ = rgb(c.breast), T = rgb(c.tip), B = rgb(c.bill), LEG = rgb("#5a4d42");
    function head(y, z) { hull(m, [[z - 0.075, y + 0.005, 0.022, 0.024], [z - 0.03, y + 0.012, 0.043, 0.045], [z + 0.03, y, 0.048, 0.052], [z + 0.09, y - 0.03, 0.040, 0.046]], name === "gull" ? W_ : C, 6); m.face([[-0.014, y + 0.012, z - 0.07], [0.014, y + 0.012, z - 0.07], [0, y - 0.006, z - 0.155]], B, { out: [0, y - 1, z] }); [1, -1].forEach(function (k) { m.face([[0.014 * k, y + 0.012, z - 0.07], [0.012 * k, y - 0.014, z - 0.07], [0, y - 0.006, z - 0.155]], B, { out: [-k, y, z] }); m.face([[0.044 * k, y + 0.022, z - 0.022], [0.043 * k, y + 0.022, z - 0.040], [0.046 * k, y + 0.008, z - 0.030]], T, { out: [0, y, z] }); }); }
    S.part(name + "sit", [0, 0.14, 0], function () {
      hull(m, [[-0.15, 0.235, 0.040, 0.050], [-0.09, 0.205, 0.072, 0.082], [0.02, 0.170, 0.080, 0.078], [0.14, 0.140, 0.052, 0.045], [0.22, 0.125, 0.026, 0.016]], C, 6, { belly: W_ }); head(0.315, -0.135);
      [1, -1].forEach(function (k) { m.face([[0.070 * k, 0.245, -0.08], [0.088 * k, 0.165, 0.00], [0.060 * k, 0.125, 0.17], [0.018 * k, 0.130, 0.33], [0.045 * k, 0.215, 0.10]], tint(C, 0.9), { out: [0, 0.18, 0], thin: 0.3 }); S.limb([0.032 * k, 0.10, 0.02], [0.032 * k, 0, 0.0], 0.008, 0.007, LEG); m.face([[0.032 * k - 0.028, 0.004, -0.055], [0.032 * k + 0.028, 0.004, -0.055], [0.032 * k, 0.004, 0.02]], LEG, { out: [0, -1, 0] }); });
      m.face([[-0.03, 0.135, 0.20], [0.03, 0.135, 0.20], [0.045, 0.105, 0.37], [-0.045, 0.105, 0.37]], T, { out: [0, 0, 0.2], thin: 0.4 });
    });
    S.part(name + "body", [0, 0, 0], function () {
      hull(m, [[-0.16, 0.012, 0.036, 0.040], [-0.09, 0.0, 0.066, 0.066], [0.03, 0.0, 0.066, 0.060], [0.16, 0.012, 0.034, 0.030], [0.22, 0.016, 0.018, 0.012]], C, 6, { belly: W_ }); head(0.028, -0.215);
      m.face([[-0.02, 0.018, 0.18], [0.02, 0.018, 0.18], [0.075, 0.018, 0.36], [0, 0.018, 0.34], [-0.075, 0.018, 0.36]], T, { out: [0, -1, 0.2], thin: 0.4 });
    });
    [["R", 1], ["L", -1]].forEach(function (q) { S.part(name + q[0], [0.045 * q[1], 0.035, 0], function () { var k = q[1], a = [0.040 * k, 0.035, -0.085], b = [0.040 * k, 0.035, 0.085], c_ = [0.33 * k, 0.075, -0.125], d = [0.31 * k, 0.065, 0.075], e = [0.70 * k, 0.030, 0.035], f = [0.46 * k, 0.050, 0.095];
      m.face([a, c_, d, b], C, { out: [0, -1, 0], thin: 0.4 }); m.face([c_, e, f, d], name === "gull" ? tint(C, 1.05) : T, { out: [0, -1, 0], thin: 0.4 }); m.face([mix(c_, e, 0.66), e, mix(f, e, 0.55)].map(function (p) { return [p[0], p[1] + 0.006, p[2]]; }), T, { out: [0, -1, 0], thin: 0.4 }); }); });
  }
  function whale(m, S) {
    var C = rgb("#59606a"), PALE = rgb("#aeb2b1");
    S.part("whale", [0, 0, 0], function () { hull(m, [[-8.6, -0.55, 0.35, 0.30], [-7.2, -0.50, 1.35, 0.95], [-4.4, -0.45, 1.85, 1.45], [-0.8, -0.45, 1.75, 1.40], [2.8, -0.55, 1.15, 0.95], [5.6, -0.65, 0.55, 0.50], [7.2, -0.65, 0.22, 0.22]], C, 8, { belly: PALE }); });
    S.part("fluke", [0, -0.6, 5.2], function () { S.limb([0, -0.62, 5.0], [0.001, -0.60, 7.6], 0.3, 0.2, C); [1, -1].forEach(function (k) { m.face([[0, -0.55, 7.0], [1.3 * k, -0.45, 7.3], [2.6 * k, -0.35, 8.7], [1.1 * k, -0.45, 8.3], [0, -0.52, 8.5]], C, { out: [0, -9, 7], thin: 0.2 }); }); });
    S.part("spout", [0, 0.9, -5.6], function () { for (var i = 0; i < 7; i++) { var a = i * 0.9, r = 0.28 + 0.12 * (i % 3), y = 2.5 + 0.5 * (i % 2); blade(m, [0, 0.8, -5.6], [Math.cos(a) * r, 0.8 + y, -5.6 + Math.sin(a) * r], 0.07, 0.05, PALE, 0.6); blade(m, [Math.cos(a) * r, 0.8 + y, -5.6 + Math.sin(a) * r], [Math.cos(a) * r * 3.2, 0.7 + y * 0.86, -5.6 + Math.sin(a) * r * 3.2], 0.05, 0.004, PALE, 0.6); } });
  }
  function whaleAt(K, P, q) {
    var DIVE = 38, u = (q.t % DIVE) / DIVE, up = ease(u / 0.10) * (1 - ease((u - 0.56) / 0.14)), tip = ease((u - 0.46) / 0.12) * (1 - ease((u - 0.66) / 0.08)), O = [0, 0, 0], blow = clamp(Math.sin(Math.PI * clamp((u - 0.12) / 0.11, 0, 1)), 0, 1);
    var M = K.mMul(K.mPut(q.x + Math.sin(q.turn) * u * DIVE * 1.7, q.y - 3.4 * (1 - up * q.k) - 0.5 * tip, q.z - Math.cos(q.turn) * u * DIVE * 1.7, 1), K.mMul(K.mTurn([0, 1, 0], -q.turn, O), K.mTurn([1, 0, 0], -0.24 * tip, O))), L = up * q.k < 0.02 ? [] : [[P.whale, M], [P.fluke, K.mMul(M, K.mTurn([1, 0, 0], -1.05 * tip + 0.10 * Math.sin(q.t * 1.1), P.fluke.at))]];
    if (blow > 0.03 && L.length) L.push([P.spout, K.mMul(M, K.mPut(0, 0.8 - 0.8 * blow, -5.6 + 5.6 * (0.6 + 0.4 * blow), 0.6 + 0.4 * blow, blow, 0.6 + 0.4 * blow))]);
    return L;
  }
  function birdOf(K, P, q) {
    var c = BIRDS[q.kind], O = [0, 0, 0], M = K.mMul(K.mPut(q.x, q.y, q.z, c.k), K.mTurn([0, 1, 0], -q.turn, O));
    if (!q.air) return [[P[q.kind + "sit"], K.mMul(M, K.mTurn([1, 0, 0], -(q.bob || 0), [0, 0.12, 0]))]];
    M = K.mMul(M, K.mMul(K.mTurn([0, 0, 1], q.bank || 0, O), K.mTurn([1, 0, 0], q.pitch || 0, O)));
    return [[P[q.kind + "body"], M], [P[q.kind + "R"], K.mMul(M, K.mTurn([0, 0, 1], q.flap, P[q.kind + "R"].at))], [P[q.kind + "L"], K.mMul(M, K.mTurn([0, 0, 1], -q.flap, P[q.kind + "L"].at))]];
  }

  function sewer(m) {
    var P = {};
    return { parts: P,
      part: function (name, at, draw) { var from = m.n, was = m.tag, k = was >> 16 & 255; if (/(^|\.)head$/.test(name) && (!k || k === KIND.cloth)) m.tag = was & ~(255 << 16) | KIND.skin << 16; draw(); m.tag = was; P[name] = { first: from, n: m.n - from, at: at }; },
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
      rings: function (R, col, o) {
        o = o || {};
        var n = R[0].length, k, i, one = typeof col[0] === "number";
        function mid(r) { return r.reduce(function (c, p) { return [c[0] + p[0] / n, c[1] + p[1] / n, c[2] + p[2] / n]; }, [0, 0, 0]); }
        for (k = 0; k < R.length - 1; k++) {
          var c = mix(mid(R[k]), mid(R[k + 1]), 0.5), cl = one ? col : col[k];
          for (i = 0; i < n; i++) m.face([R[k][i], R[k][(i + 1) % n], R[k + 1][(i + 1) % n], R[k + 1][i]], o.alt && i % 2 ? tint(cl, 1 - o.alt) : cl, { out: c, thin: o.thin || 0.3, plain: !!o.plain });
        }
        if (o.low) m.face(R[0], one ? col : col[0], { out: mid(R[1]), plain: !!o.plain });
        if (o.high) m.face(R[R.length - 1], one ? col : col[col.length - 1], { out: mid(R[R.length - 2]), plain: !!o.plain });
      },
      bone: function (a, b, rows, n, col, o, k) {
        this.rings(rows.map(function (r) { var p = mix(a, b, r[0]); return oval_(p[1], r[1], r[2], r[3], r[4], n, p[0] + (r[5] || 0) * (k || 1), p[2] - (r[6] || 0)); }), col, o);
      },
      slab: function (x0, x1, y0, y1, z0, z1, col, o) {
        var c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], v = function (i) { return [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]; };
        [[0, 1, 3, 2], [4, 5, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5], [2, 3, 7, 6], [0, 1, 5, 4]].forEach(function (f, i) { m.face(f.map(v), tint(col, [0.95, 0.95, 0.88, 0.88, 1.05, 0.7][i]), Object.assign({ out: c, thin: 0.2 }, o)); });
      } };
  }
  var FEET = { walk: 1.4, run: 4.5, gain: 9, lose: 13, step: 0.5, jump: 1.6, pull: 16, hold: 0.25, reach: 0.32 };
  var LEGS = { you: { thigh: 0.39, shin: 0.45, toe: 0.10, heel: 0.06, more: 0.58, run: 1.9, long: 5.2 }, him: { thigh: 0.4185, shin: 0.465, toe: 0.14, heel: 0.08, more: 0.52, run: 2.6 } };
  function strideOf(v, L) { return 0.42 + L.more * Math.min(v, L.long || Infinity); }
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
  var SKINS = [["pale", "#f0dcc8"], ["light", "#dfb896"], ["olive", "#bf936d"], ["brown", "#8f6145"], ["deep", "#5f3f2f"]], HAIRS = [["black", "#2a2522"], ["dark brown", "#4b362a"], ["chestnut", "#75503a"], ["sandy", "#a88f6e"], ["grey", "#a19d95"]];
  function pick_(list, i, or) { return rgb((list[i] || list[or])[1]); }
  function ribbon_(m, P, w, col, o) { for (var i = 0; i < P.length - 1; i++) m.face([[P[i][0] - w, P[i][1], P[i][2]], [P[i][0] + w, P[i][1], P[i][2]], [P[i + 1][0] + w, P[i + 1][1], P[i + 1][2]], [P[i + 1][0] - w, P[i + 1][1], P[i + 1][2]]], col, o || {}); }
  function inHand(S, m) {
    var dark = rgb("#24272b");
    S.part("phone", [0.312, 0.69, -0.045], function () { S.slab(0.312 - 0.036, 0.312 + 0.036, 0.655, 0.667, -0.165, -0.010, dark); m.face([[0.281, 0.6685, -0.158], [0.343, 0.6685, -0.158], [0.343, 0.6685, -0.018], [0.281, 0.6685, -0.018]], rgb("#d6e6ea"), { out: [0.312, 0, -0.09], glow: 0.75 }); });
    S.part("cup", [-0.312, 0.69, -0.045], function () {
      function round_(y, r) { return ring(-0.312, y, -0.085, r, 6, 0.39); }
      [[0.640, 0.027, 0.672, 0.030, "#e9e3d5"], [0.672, 0.031, 0.742, 0.036, "#8a6e55"], [0.742, 0.040, 0.776, 0.037, "#3a3532"]].forEach(function (q) { var A = round_(q[0], q[1]), B = round_(q[2], q[3]); for (var i = 0; i < 6; i++) m.face([A[i], A[(i + 1) % 6], B[(i + 1) % 6], B[i]], tint(rgb(q[4]), i % 2 ? 0.9 : 1), { out: [-0.312, q[0], -0.085] }); });
      m.face(round_(0.776, 0.037), rgb("#4a4440"), { out: [-0.312, 0, -0.085] });
    });
    S.part("ring", [0, 0, 0], function () { waterRing(m); });
  }
  function rolled(S, x0, x1, y, z, r) {
    var m = S.mesh, cream = rgb(PAPER), band = rgb("#3f4d55"), i, a, b;
    function rim(x, k) { return ring(0, 0, 0, r * k, 6, 0.39).map(function (p) { return [x, y + p[0], z + p[2]]; }); }
    [[x0, x1, 1, cream], [x0 + (x1 - x0) * 0.18, x0 + (x1 - x0) * 0.27, 1.08, band], [x0 + (x1 - x0) * 0.73, x0 + (x1 - x0) * 0.82, 1.08, band]].forEach(function (q) { a = rim(q[0], q[2]); b = rim(q[1], q[2]); for (i = 0; i < 6; i++) m.face([a[i], a[(i + 1) % 6], b[(i + 1) % 6], b[i]], tint(q[3], i % 2 ? 0.9 : 1), { out: [(x0 + x1) / 2, y, z] }); });
    m.face(rim(x0, 1), tint(cream, 0.86), { out: [x1, y, z] }); m.face(rim(x1, 1), tint(cream, 0.86), { out: [x0, y, z] });
  }
  function oval_(y, w, f, b, p, n, x, z, half) {
    var out = [], e = 2 / (p || 2);
    for (var i = 0; i < n; i++) { var a = (i + (half ? 0.5 : 0)) / n * 6.28318, c = Math.cos(a), s = Math.sin(a); out.push([(x || 0) + w * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), e), y, (z || 0) + (s < 0 ? -f : b) * Math.pow(Math.abs(s), e)]); }
    return out;
  }
  function onFace(R, x, y, d) {
    var k = 0, t;
    while (k < R.length - 2 && R[k + 1][0][1] < y) k++;
    function at(r) { var z = 9, lo = Math.min.apply(null, r.map(function (p) { return p[0]; })), hi = Math.max.apply(null, r.map(function (p) { return p[0]; })), u = clamp(x, lo + 1e-6, hi - 1e-6); r.forEach(function (p, i) { var q = r[(i + 1) % r.length]; if ((p[0] - u) * (q[0] - u) <= 0 && p[0] !== q[0]) z = Math.min(z, p[2] + (q[2] - p[2]) * (u - p[0]) / (q[0] - p[0])); }); return z; }
    t = clamp((y - R[k][0][1]) / (R[k + 1][0][1] - R[k][0][1]), 0, 1);
    return [x, y, at(R[k]) + (at(R[k + 1]) - at(R[k])) * t - (d === undefined ? 0.002 : d)];
  }
  var BUILD = {
    he: { torso: [[0.76, 0.158, 0.100, 0.112, 2.3, 0.004], [0.86, 0.184, 0.112, 0.128, 2.4, 0.004], [0.945, 0.172, 0.110, 0.118, 2.4, 0], [1.03, 0.166, 0.113, 0.110, 2.4, 0], [1.24, 0.238, 0.150, 0.132, 2.6, -0.006], [1.32, 0.250, 0.134, 0.128, 2.8, 0], [1.385, 0.192, 0.104, 0.104, 2.4, 0.004], [1.425, 0.098, 0.076, 0.076, 2, 0.006]],
      thigh: [[0, 0.092, 0.090, 0.096, 2.2], [0.28, 0.090, 0.092, 0.088, 2.2], [0.62, 0.071, 0.073, 0.067, 2.2], [1, 0.056, 0.058, 0.054, 2.2]],
      shin: [[0, 0.056, 0.058, 0.056, 2.2], [0.17, 0.058, 0.056, 0.068, 2.2], [0.42, 0.052, 0.050, 0.063, 2.2], [0.72, 0.043, 0.043, 0.045, 2.2]],
      arm: [[0, 0.060, 0.062, 0.062, 2.2, -0.004], [0.2, 0.077, 0.074, 0.072, 2.3, 0.008], [0.52, 0.066, 0.072, 0.060, 2.2, 0.002], [0.93, 0.053, 0.056, 0.053, 2.2]],
      fore: [[0, 0.056, 0.057, 0.058, 2.2], [0.24, 0.057, 0.060, 0.058, 2.2], [0.56, 0.045, 0.047, 0.044, 2.2], [1, 0.032, 0.036, 0.031, 2.2]],
      head: [[1.476, 0.052, 0.030, 0.022, 2.6, -0.090], [1.500, 0.090, 0.044, 0.060, 3.2, -0.056], [1.536, 0.105, 0.062, 0.094, 3.0, -0.040], [1.582, 0.107, 0.076, 0.110, 2.4, -0.030, 1.07], [1.627, 0.108, 0.082, 0.118, 2.2, -0.026], [1.686, 0.104, 0.080, 0.118, 2.2, -0.020], [1.770, 0.052, 0.040, 0.060, 2, -0.014]] },
    she: { torso: [[0.76, 0.166, 0.100, 0.124, 2.3, 0.008], [0.87, 0.202, 0.112, 0.142, 2.4, 0.010], [0.96, 0.176, 0.104, 0.118, 2.4, 0.004], [1.04, 0.138, 0.098, 0.098, 2.4, 0], [1.215, 0.184, 0.150, 0.112, 2.2, -0.008], [1.305, 0.198, 0.114, 0.112, 2.5, 0], [1.38, 0.156, 0.092, 0.094, 2.3, 0.004], [1.42, 0.090, 0.070, 0.070, 2, 0.006]],
      thigh: [[0, 0.096, 0.092, 0.104, 2.2, 0.010], [0.26, 0.088, 0.088, 0.092, 2.2, 0.006], [0.62, 0.066, 0.068, 0.064, 2.2], [1, 0.050, 0.054, 0.050, 2.2]],
      shin: [[0, 0.050, 0.054, 0.050, 2.2], [0.2, 0.052, 0.050, 0.062, 2.2], [0.56, 0.044, 0.043, 0.051, 2.2], [1, 0.034, 0.036, 0.036, 2.2]],
      arm: [[0, 0.046, 0.050, 0.050, 2.1, -0.024], [0.2, 0.056, 0.058, 0.056, 2.1, -0.014], [0.52, 0.053, 0.057, 0.049, 2.1, -0.005], [0.93, 0.045, 0.047, 0.045, 2.1]],
      fore: [[0, 0.048, 0.049, 0.050, 2.2], [0.24, 0.049, 0.051, 0.050, 2.2], [0.56, 0.040, 0.041, 0.039, 2.2], [1, 0.029, 0.032, 0.028, 2.2]],
      head: [[1.482, 0.036, 0.026, 0.018, 2, -0.088], [1.502, 0.072, 0.040, 0.056, 2.5, -0.056], [1.537, 0.093, 0.060, 0.090, 2.4, -0.040], [1.584, 0.102, 0.076, 0.108, 2.3, -0.030, 1.06], [1.628, 0.104, 0.082, 0.116, 2.2, -0.026], [1.687, 0.101, 0.080, 0.116, 2.2, -0.020], [1.768, 0.050, 0.040, 0.058, 2, -0.014]] } };
  function ringsOf(rows, n, half) { return rows.map(function (r) { var R = oval_(r[0], r[1], r[2], r[3], r[4], n, 0, r[5], half); if (r[6]) R.forEach(function (p) { if (p[2] < r[5] - r[2] * 0.3 && Math.abs(p[0]) > r[1] * 0.3) { p[0] *= r[6]; p[2] -= 0.004; } }); return R; }); }
  function cutRows(rows, t) { var i = 0; while (i < rows.length - 2 && rows[i + 1][0] < t) i++; var a = rows[i], b = rows[i + 1], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return rows.filter(function (r) { return r[0] < t - 0.03; }).concat([a.map(function (v, j) { return j ? v + ((b[j] || 0) - v) * u : t; })]); }
  function figure_(m, S, o) {
    var B = BUILD[o.build], skin = o.skin, R = ringsOf(B.torso, 8), H = ringsOf(B.head, 10, true);
    [["R", 1], ["L", -1]].forEach(function (w) {
      var k = w[1];
      S.part("thigh" + w[0], [0.11 * k, 0.84, 0], function () { S.bone([0.100 * k, 0.88, 0.002], [0.115 * k, 0.455, -0.010], B.thigh, 6, o.legs[0], { plain: true }, k); });
      S.part("shin" + w[0], [0.115 * k, 0.45, -0.01], function () {
        var end = o.cuff, t = (0.465 - end) / 0.39, an = o.ankle || [skin, 0.030], E = cutRows(B.shin, t), e = E[E.length - 1];
        S.bone([0.115 * k, 0.465, -0.010], [0.115 * k, 0.075, 0.0], E, 6, o.legs[1], { plain: true }, k);
        if (o.turn !== false) S.rings([oval_(end + 0.024, e[1] + 0.008, e[2] + 0.008, e[3] + 0.008, 2.2, 6, 0.115 * k, -0.010 + 0.010 * t), oval_(end - 0.003, e[1] + 0.007, e[2] + 0.007, e[3] + 0.007, 2.2, 6, 0.115 * k, -0.010 + 0.010 * t)], tint(o.ankle ? an[0] : o.legs[1], 0.86), {});
        S.rings([oval_(end + 0.010, an[1], an[1] + 0.001, an[1], 2, 6, 0.115 * k, 0.002), oval_(0.045, an[1] + 0.004, an[1] + 0.006, an[1] + 0.004, 2, 6, 0.115 * k, 0.008)], an[0], { plain: !o.ankle });
        var sh = o.shoe, st = sh[2] ? [[0.070, 0.036, 0.062], [-0.060, 0.047, 0.060], [-0.230, 0.007, 0.018]] : [[0.068, 0.042, 0.072], [-0.070, 0.052, 0.076], [-0.212, 0.032, 0.032]];
        var rings = st.map(function (q) { var x = 0.115 * k, w = q[1], h = q[2]; return [[x - w, 0, q[0]], [x + w, 0, q[0]], [x + w * 1.02, h * 0.5, q[0]], [x + w * 0.55, h, q[0]], [x - w * 0.55, h, q[0]], [x - w * 1.02, h * 0.5, q[0]]]; });
        for (var i = 0; i < rings.length - 1; i++) for (var j = 0; j < 6; j++) m.face([rings[i][j], rings[i][(j + 1) % 6], rings[i + 1][(j + 1) % 6], rings[i + 1][j]], j === 0 ? sh[1] : j === 3 ? tint(sh[0], 1.12) : sh[0], { out: [0.115 * k, 0.03, (st[i][0] + st[i + 1][0]) / 2], thin: 0.2 });
        m.face(rings[0], tint(sh[0], 0.8), { out: [0.115 * k, 0.03, 0] }); m.face(rings[rings.length - 1], tint(sh[0], 0.9), { out: [0.115 * k, 0.02, -0.1] });
        if (sh[3]) m.face([[0.115 * k - 0.046, 0.064, -0.118], [0.115 * k + 0.046, 0.064, -0.118], [0.115 * k + 0.044, 0.072, -0.086], [0.115 * k - 0.044, 0.072, -0.086]], sh[3], { out: [0.115 * k, 0, -0.1] });
      });
      S.part("arm" + w[0], [0.24 * k, 1.29, 0], function () { S.bone([0.236 * k, 1.365, 0], [0.300 * k, 1.040, 0.010], B.arm, 6, o.sleeve[0], { plain: true }, k); });
      S.part("fore" + w[0], [0.30 * k, 1.03, 0.01], function () {
        var a = [0.300 * k, 1.075, 0.010], b = [0.310 * k, 0.790, -0.035], F = B.fore;
        if (o.roll) { S.bone(a, mix(a, b, 0.30), [[0, F[0][1] + 0.006, F[0][2] + 0.006, F[0][3] + 0.006, 2.3], [1, F[1][1] + 0.008, F[1][2] + 0.008, F[1][3] + 0.008, 2.3]], 6, tint(o.sleeve[1], 1.04), {}, k); S.bone(mix(a, b, 0.26), b, [[0, F[1][1] - 0.004, F[1][2] - 0.004, F[1][3] - 0.004, 2.2], [0.40, F[2][1] + 0.004, F[2][2] + 0.004, F[2][3], 2.2], [1, F[3][1], F[3][2], F[3][3], 2.2]], 6, skin, { plain: true }, k); }
        else { S.bone(a, b, [F[0], F[1], F[3]], 6, o.sleeve[1], { plain: true }, k); S.bone(mix(a, b, 0.93), mix(a, b, 1.02), [[0, F[3][1] + 0.005, F[3][2] + 0.005, F[3][3] + 0.005, 2.2], [1, F[3][1] + 0.004, F[3][2] + 0.004, F[3][3] + 0.004, 2.2]], 6, o.cuffs || tint(o.sleeve[1], 0.8), {}, k); }
        S.rings([oval_(0.792, 0.022, 0.036, 0.030, 2.2, 6, 0.310 * k, -0.036), oval_(0.735, 0.025, 0.046, 0.036, 2.4, 6, 0.312 * k, -0.046), oval_(0.676, 0.016, 0.036, 0.024, 2.2, 6, 0.313 * k, -0.052)], skin, { plain: true, low: true });
        m.face([[0.300 * k, 0.765, -0.066], [0.296 * k, 0.742, -0.078], [0.303 * k, 0.712, -0.082], [0.306 * k, 0.748, -0.060]], tint(skin, 0.94), { out: [0.32 * k, 0.75, -0.04], plain: true });
        if (o.wrist) o.wrist(k);
      });
    });
    S.part("coat", [0, 0.84, 0], function () { S.rings(R, o.torso, { plain: o.creases ? null : true, alt: 0.04 }); if (o.torsoMore) o.torsoMore(R); });
    S.part("head", [0, 1.44, 0], function () {
      S.rings([oval_(1.382, 0.058, 0.058, 0.058, 2, 6, 0, 0.004), oval_(1.505, 0.052, 0.048, 0.054, 2, 6, 0, -0.004)], tint(skin, 0.95), { plain: true });
      S.rings(H, skin, { plain: true });
      if (o.headMore) o.headMore(H);
    });
    return { torso: R, head: H };
  }
  function faceOf(m, S, skin, H, o) {
    var ink = rgb("#231e1c"), white = rgb("#f2eee6"), lips = o.lips || tint(skin, 0.80), out = [0, 1.6, 0.3];
    function on(P, col, d, more) { m.face(P.map(function (p) { return onFace(H, p[0], p[1], d); }), col, Object.assign({ out: out }, more || {})); }
    [1, -1].forEach(function (k) {
      function X(P) { return P.map(function (p) { return [p[0] * k, p[1]]; }); }
      on(X([[0.018, 1.6125], [0.030, 1.6235], [0.053, 1.6245], [0.067, 1.6160], [0.053, 1.6060], [0.030, 1.6055]]), white, 0.0015, { plain: true });
      on(X([[0.0332, 1.6150], [0.0420, 1.6242], [0.0508, 1.6150], [0.0420, 1.6058]]), o.eye || rgb("#4a3a30"), 0.0025, { plain: true });
      on(X([[0.0395, 1.6150], [0.042, 1.6195], [0.0445, 1.6150], [0.042, 1.6105]]), rgb("#15110f"), 0.0032, { plain: true });
      on(X([[0.0440, 1.6185], [0.0475, 1.6200], [0.0470, 1.6170], [0.0440, 1.6160]]), rgb("#fbf8f0"), 0.0040, { plain: true, glow: 0.7 });
      on(X([[0.0165, 1.6120], [0.040, 1.6262], [0.068, 1.6160], [o.she ? 0.076 : 0.071, o.she ? 1.6230 : 1.6185], [0.068, 1.6205], [0.040, 1.6300], [0.0165, 1.6152]]), ink, 0.0035, { plain: true });
      on(X(o.she ? [[0.014, 1.6405], [0.046, 1.6555], [0.077, 1.6470], [0.076, 1.6445], [0.046, 1.6515], [0.015, 1.6370]] : [[0.010, 1.6445], [0.048, 1.6540], [0.080, 1.6470], [0.079, 1.6415], [0.048, 1.6462], [0.011, 1.6355]]), o.brow, 0.0030, { plain: true });
      m.face([[0.106 * k, 1.628, -0.020], [0.114 * k, 1.632, 0.012], [0.113 * k, 1.578, 0.018], [0.104 * k, 1.566, -0.006]], tint(skin, 0.9), { out: [0, 1.6, 0], thin: 0.2 });
    });
    var tip = onFace(H, 0, 1.561, 0.024), l = onFace(H, -0.015, 1.553, 0.002), r = onFace(H, 0.015, 1.553, 0.002), top = onFace(H, 0, 1.630, 0.002);
    m.face([l, r, tip], tint(skin, 0.78), { out: [0, 1.7, 0] }); m.face([l, tip, top], skin, { out: [0.3, 1.58, 0], plain: true }); m.face([r, tip, top], tint(skin, 0.9), { out: [-0.3, 1.58, 0], plain: true });
    on([[-0.026, 1.5235], [-0.010, 1.5290], [0, 1.5268], [0.010, 1.5290], [0.026, 1.5235], [0, 1.5212]], tint(lips, 0.76), 0.0022, { plain: true });
    on([[-0.021, 1.5214], [0.021, 1.5214], [0.013, 1.5120], [-0.013, 1.5120]], lips, o.she ? 0.0042 : 0.0030, { plain: true });
    on([[-0.028, 1.5240], [-0.020, 1.5226], [-0.024, 1.5206]], tint(skin, 0.82), 0.0012, { plain: true }); on([[0.028, 1.5240], [0.020, 1.5226], [0.024, 1.5206]], tint(skin, 0.82), 0.0012, { plain: true });
  }
  function around(rows, a, y, out) {
    for (var k = 0; k < rows.length - 2 && rows[k + 1][0] < y; k++);
    var A = rows[k], B = rows[k + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), q = [0, 1, 2, 3, 4, 5].map(function (i) { return A[i] + (B[i] - A[i]) * t; }), c = Math.cos(a), s = Math.sin(a), d = s < 0 ? q[2] : q[3], p = q[4];
    var r = Math.pow(Math.pow(Math.abs(c) / q[1], p) + Math.pow(Math.abs(s) / d, p), -1 / p) + out;
    return [c * r, y, q[5] + s * r];
  }
  function hairCap(m, rows, hair, o) {
    var n = 10, G = [[], [], [], []], i;
    for (i = 0; i < n; i++) {
      var a = (i + 0.5) / n * 6.28318, s = Math.sin(a), fr = Math.max(0, -s), up = o.lift * Math.sqrt(fr), y0 = s < 0 ? o.side + (o.front - o.side) * Math.pow(fr, 0.8) : o.side - (o.side - o.back) * Math.pow(s, 1.2);
      G[0].push(around(rows, a, y0, 0.008)); G[1].push(around(rows, a, s > 0.3 ? 1.655 : Math.max(y0 + 0.03, 1.715 + up * 0.5), 0.016 + up * 0.5));
      G[2].push(around(rows, a, 1.760 + up, 0.016 + up * 0.35 + 0.022 * Math.max(0, s))); G[3].push(mix(around(rows, a, 1.79 + up * 0.7, 0), [0, 1.80 + up * 0.7, -0.012], 0.5));
    }
    G[3].forEach(function (p) { p[1] = Math.max(p[1], 1.805); });
    for (var k = 0; k < 3; k++) for (i = 0; i < n; i++) m.face([G[k][i], G[k][(i + 1) % n], G[k + 1][(i + 1) % n], G[k + 1][i]], tint(hair, [0.9, 1.0, 1.08][k] * (i % 2 ? 0.9 : 1.02)), { out: [0, 1.66, -0.01], thin: 0.15 });
    m.face(G[3], tint(hair, 1.1), { out: [0, 1.7, -0.01], thin: 0.15 });
    return G;
  }
  function over(G, i, k, out, dy) { var p = G[k][i], c = [0, 1.66, -0.02], d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return [p[0] + d[0] / l * out, p[1] + d[1] / l * out + (dy || 0), p[2] + d[2] / l * out]; }
  function lock_(m, P, w, col, o) {
    for (var i = 0; i < P.length - 1; i++) {
      var a = P[i], b = P[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.62, (a[2] + b[2]) / 2 + 0.02], s = [u[1] * c[2] - u[2] * c[1], u[2] * c[0] - u[0] * c[2], u[0] * c[1] - u[1] * c[0]], l = Math.hypot(s[0], s[1], s[2]) || 1, L = Math.hypot(c[0], c[1], c[2]) || 1;
      s = s.map(function (v) { return v / l; }); c = c.map(function (v) { return v / L; });
      var side = function (p, k, r) { return [p[0] + (s[0] * k - c[0] * 0.45) * r, p[1] + (s[1] * k - c[1] * 0.45) * r, p[2] + (s[2] * k - c[2] * 0.45) * r]; };
      m.face([side(a, -1, w[i]), a, b, side(b, -1, w[i + 1])], tint(col, 1.12), Object.assign({ thin: 0.2, out: [0, 1.62, -0.02] }, o || {}));
      m.face([a, side(a, 1, w[i]), side(b, 1, w[i + 1]), b], tint(col, 0.86), Object.assign({ thin: 0.2, out: [0, 1.62, -0.02] }, o || {}));
    }
  }
  function patch_(m, R, rows, col, d, o) {
    var G = rows.map(function (r) { var mid = r[1] < 0 && r[2] > 0 ? 0 : (r[1] + r[2]) / 2; return [r[1], mid, r[2]].map(function (x) { return onFace(R, x, r[0], d); }); });
    for (var i = 0; i < G.length - 1; i++) for (var j = 0; j < 2; j++) m.face([G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]], col, Object.assign({ out: [0, rows[i][0], 0.3] }, o || {}));
  }
  function lipsOf(skin, she) { return mix(skin, [152, 88, 92], she ? 0.34 : 0.16).map(Math.round); }
  function figure(m, q, who) {
    q = q || {};
    var S = sewer(m), he = who !== "blazer", skin = who === "straw" ? rgb("#efdcc0") : pick_(SKINS, q.skin, he ? 1 : 3), hair = who === "straw" ? rgb("#6b5340") : pick_(HAIRS, q.hair, he ? 1 : 0), dark = rgb("#33393e"), steel = rgb("#c9cdce"), L = CLOTHES[who];
    S.mesh = m;
    var F = figure_(m, S, { build: he ? "he" : "she", turn: L.turn, skin: skin, legs: L.legs, sleeve: L.sleeve, roll: L.roll, cuffs: L.cuffs, cuff: L.cuff, ankle: L.ankle, shoe: L.shoe, torso: L.torso, creases: L.creases, wrist: L.wrist && function (k) { L.wrist(S, m, k, dark); },
      torsoMore: function (R) {
        S.rings([oval_(L.belt[0], L.belt[1], L.belt[2], L.belt[3], 2.4, 8, 0, L.belt[4]), oval_(L.belt[0] + 0.032, L.belt[1] - 0.003, L.belt[2] - 0.002, L.belt[3] - 0.003, 2.4, 8, 0, L.belt[4])], rgb(L.belt[5]), {});
        patch_(m, R, [[L.belt[0] + 0.029, -0.019, 0.019], [L.belt[0] + 0.004, -0.019, 0.019]], steel, 0.016, {});
        L.more(S, m, R, skin, dark);
      },
      headMore: function (H) {
        faceOf(m, S, skin, H, { she: !he, brow: tint(hair, who === "straw" ? 1 : 0.82), lips: lipsOf(skin, !he), eye: rgb(he ? "#4a3a30" : "#43362f") });
        L.hair(S, m, hair, BUILD[he ? "he" : "she"].head, skin);
      } });
    if (L.after) L.after(S, m, hair, skin, F);
    if (who !== "straw") inHand(S, m); else S.part("ring", [0, 0, 0], function () { waterRing(m); });
    return S.parts;
  }
  function onBack(R, x, y, d) { var p = onFace(R.map(function (r) { return r.map(function (q) { return [q[0], q[1], -q[2]]; }); }), x, y, d); return [p[0], p[1], -p[2]]; }
  function badge(m, R, y) {
    [1, -1].forEach(function (k) { ribbon_(m, [[0.066 * k, 1.405, -0.066], onFace(R, 0.050 * k, 1.27, 0.008), onFace(R, 0.004 * k, y + 0.10, 0.010)], 0.0055, rgb("#3b4a45")); });
    patch_(m, R, [[y + 0.098, -0.033, 0.033], [y, -0.033, 0.033]], rgb("#ece7da"), 0.011, {}); m.face([onFace(R, -0.017, y + 0.085, 0.0135), onFace(R, 0.017, y + 0.085, 0.0135), onFace(R, 0.017, y + 0.050, 0.0135), onFace(R, -0.017, y + 0.050, 0.0135)], rgb("#77716a"), { out: [0, y, 0.3], plain: true });
  }
  function waterRing(m) { for (var i = 0; i < 12; i++) if (i % 4) { var a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832; m.face([[0.40 * Math.cos(a), 0, 0.40 * Math.sin(a)], [0.40 * Math.cos(b), 0, 0.40 * Math.sin(b)], [0.52 * Math.cos(b), 0, 0.52 * Math.sin(b)], [0.52 * Math.cos(a), 0, 0.52 * Math.sin(a)]], rgb("#e9ece6"), { out: [0, -1, 0] }); } }
  var CLOTHES = {
    fleece: { legs: ["#b9ab90", "#b9ab90"], sleeve: ["#c3d2da", "#c3d2da"], roll: true, cuff: 0.185, shoe: ["#563b30", "#2b2320", false, "#6f4f40"], torso: ["#b9ab90", "#b9ab90", "#5a6670", "#5a6670", "#5a6670", "#5a6670", "#5a6670"], creases: true,
      belt: [0.926, 0.181, 0.119, 0.127, 0.002, "#3b302a"],
      wrist: function (S, m, k, dark) { if (k < 0) { S.rings([oval_(0.800, 0.036, 0.039, 0.035, 2, 6, -0.3095, -0.031), oval_(0.826, 0.036, 0.039, 0.035, 2, 6, -0.309, -0.030)], dark, {}); m.face([[-0.3475, 0.792, -0.050], [-0.3475, 0.792, -0.012], [-0.3475, 0.834, -0.012], [-0.3475, 0.834, -0.050]], rgb("#c9cdce"), { out: [0, 0.8, -0.03] }); } },
      more: function (S, m, R, skin, dark) {
        var vest = rgb("#5a6670"), shirt = rgb("#c3d2da");
        patch_(m, R, [[1.412, -0.074, 0.074], [1.33, -0.054, 0.054], [1.24, -0.028, 0.028], [1.16, 0, 0]], shirt, 0.003, { plain: true });
        ribbon_(m, [onFace(R, 0, 1.16, 0.004), onFace(R, 0, 0.965, 0.005)], 0.0065, dark);
        [1, -1].forEach(function (k) { patch_(m, R, [[1.004, Math.min(0.080 * k, 0.158 * k), Math.max(0.080 * k, 0.158 * k)], [0.992, Math.min(0.080 * k, 0.158 * k), Math.max(0.080 * k, 0.158 * k)]], dark, 0.004, {}); });
        patch_(m, R, [[1.252, -0.150, -0.092], [1.212, -0.150, -0.092]], tint(vest, 1.3), 0.003, {});
        S.rings([oval_(1.398, 0.084, 0.082, 0.080, 2, 6, 0, 0.004), oval_(1.452, 0.070, 0.068, 0.068, 2, 6, 0, 0.004)], shirt, {});
        badge(m, R, 1.012);
      },
      hair: function (S, m, hair, rows) {
        var G = hairCap(m, rows, hair, { front: 1.708, side: 1.628, back: 1.552, lift: 0.040 });
        [[5, 1.10], [7, 1.14], [8, 0.90]].forEach(function (q) { var i = q[0]; lock_(m, [over(G, i, 0, 0.004, 0.004), over(G, i, 1, 0.016), over(G, i, 2, 0.016, 0.006), over(G, (i + 5) % 10, 3, 0.014)], [0.016, 0.026, 0.024, 0.010], tint(hair, q[1])); });
        m.face([[0.1165, 1.582, -0.012], [0.1165, 1.582, 0.004], [0.1165, 1.600, 0.004], [0.1165, 1.600, -0.012]], rgb("#f1ede3"), { out: [0, 1.59, 0] });
      },
      after: function (S, m, hair, skin) {
        var shirt = rgb("#c3d2da");
        S.part("lock", [0.030, 1.745, -0.110], function () { lock_(m, [[0.022, 1.752, -0.118], [0.040, 1.712, -0.130], [0.046, 1.676, -0.124], [0.034, 1.652, -0.114]], [0.014, 0.014, 0.010, 0.003], tint(hair, 1.12)); });
        S.part("neat", [0, 0.84, 0], function () { [1, -1].forEach(function (k) { m.face([[0.010 * k, 1.448, -0.072], [0.084 * k, 1.455, -0.046], [0.074 * k, 1.392, -0.108], [0.016 * k, 1.398, -0.100]], tint(shirt, 1.08), { out: [0, 1.42, 0.1] }); }); });
        S.part("loose", [0, 0.84, 0], function () {
          m.face([[-0.030, 1.420, -0.082], [0.030, 1.420, -0.082], [0, 1.300, -0.146]], skin, { out: [0, 1.35, 0] });
          m.face([[0.036, 1.440, -0.070], [0.104, 1.462, -0.040], [0.168, 1.380, -0.112], [0.070, 1.340, -0.146]], tint(shirt, 1.08), { out: [0, 1.4, 0.1] }); m.face([[-0.030, 1.440, -0.072], [-0.100, 1.450, -0.046], [-0.112, 1.510, -0.052], [-0.050, 1.476, -0.086]], tint(shirt, 1.08), { out: [0, 1.4, 0.1] });
        });
        S.part("mess", [0, 1.44, 0], function () { [[-0.050, -0.030, 1.640], [-0.010, 0.020, 1.625], [0.046, 0.072, 1.650]].forEach(function (x) { m.face([[x[0] - 0.011, 1.722, -0.119], [x[0] + 0.011, 1.722, -0.119], [x[1] + 0.004, x[2], -0.125], [x[1] - 0.003, x[2], -0.123]], tint(hair, 1.05), { out: [0, 1.66, 0], thin: 0.3 }); }); });
        S.part("pack", [0, 1.24, 0.15], function () {
          S.slab(-0.150, 0.150, 0.905, 1.290, 0.150, 0.275, rgb("#454a4f")); S.slab(-0.122, 0.122, 0.935, 1.105, 0.275, 0.305, rgb("#565c62")); S.slab(-0.155, 0.155, 1.262, 1.305, 0.145, 0.282, rgb("#3a3f44"));
          ribbon_(m, [[0, 1.255, 0.2765], [0, 1.115, 0.2765]], 0.006, rgb("#9aa0a4")); m.face([[-0.095, 1.055, 0.307], [0.095, 1.055, 0.307], [0.095, 1.063, 0.307], [-0.095, 1.063, 0.307]], rgb("#9aa0a4"), { out: [0, 1, 0] });
          [1, -1].forEach(function (k) { ribbon_(m, [[0.134 * k, 0.960, -0.126], [0.160 * k, 1.270, -0.150], [0.146 * k, 1.400, -0.040], [0.122 * k, 1.285, 0.150]], 0.018, rgb("#3a3f44")); });
          rolled(S, -0.235, 0.235, 0.845, 0.215, 0.054);
        });
      } },
    blazer: { legs: ["#4c4353", "#4c4353"], sleeve: ["#66546d", "#66546d"], cuffs: "#ece4d6", cuff: 0.102, turn: false, shoe: ["#3a3236", "#221e22", true, null], torso: ["#4c4353", "#66546d", "#66546d", "#66546d", "#66546d", "#66546d", "#66546d"], creases: true,
      belt: [0.940, 0.179, 0.107, 0.121, 0.004, "#2d2a30"],
      more: function (S, m, R, skin, dark) {
        var coat = rgb("#66546d"), silk = rgb("#ece4d6");
        S.rings([oval_(0.800, 0.206, 0.118, 0.150, 2.4, 8, 0, 0.012), oval_(0.872, 0.207, 0.116, 0.147, 2.4, 8, 0, 0.011)], coat, {});
        patch_(m, R, [[1.414, -0.066, 0.066], [1.32, -0.050, 0.050], [1.22, -0.030, 0.030], [1.065, 0, 0]], silk, 0.003, { plain: true });
        [1, -1].forEach(function (k) { var X = function (a, b) { return [Math.min(a * k, b * k), Math.max(a * k, b * k)]; }; patch_(m, R, [[1.410].concat(X(0.064, 0.118)), [1.27].concat(X(0.044, 0.128)), [1.07].concat(X(0.003, 0.022))], tint(coat, 1.2), 0.004, {});
          m.face([onFace(R, 0.088 * k, 0.930, 0.005), onFace(R, 0.170 * k, 0.930, 0.005), onFace(R, 0.170 * k, 0.908, 0.005), onFace(R, 0.088 * k, 0.908, 0.005)], tint(coat, 0.72), { out: [0, 0.92, 0.3] }); });
        m.face([onFace(R, -0.011, 1.056, 0.008), onFace(R, 0.011, 1.056, 0.008), onFace(R, 0.011, 1.036, 0.008), onFace(R, -0.011, 1.036, 0.008)], rgb("#c9bfae"), { out: [0, 1.05, 0.3] });
        ribbon_(m, [onBack(R, 0, 0.99, 0.003), onBack(R, 0, 0.88, 0.003)], 0.005, tint(coat, 0.6));
        badge(m, R, 1.000);
      },
      hair: function (S, m, hair, rows) {
        var G = hairCap(m, rows, hair, { front: 1.700, side: 1.600, back: 1.575, lift: 0.018 });
        lock_(m, [over(G, 5, 2, 0.010), over(G, 6, 1, 0.012, 0.006), over(G, 7, 1, 0.014, -0.004), over(G, 8, 1, 0.012, -0.016), over(G, 9, 0, 0.010, -0.010)], [0.020, 0.028, 0.030, 0.026, 0.012], tint(hair, 1.14));
        [[9, 0], [5, 4]].forEach(function (q, j) { lock_(m, [over(G, q[0], 1, 0.010), over(G, (q[0] + (j ? 9 : 1)) % 10, 0, 0.012, 0.03), [j ? -0.03 : 0.03, 1.600, 0.150]], [0.020, 0.024, 0.012], tint(hair, j ? 0.92 : 1.02)); });
        S.rings([oval_(1.560, 0.034, 0.028, 0.028, 2, 5, 0, 0.128), oval_(1.605, 0.062, 0.048, 0.050, 2, 5, 0, 0.150), oval_(1.655, 0.036, 0.030, 0.032, 2, 5, 0, 0.140)], tint(hair, 1.06), { thin: 0.15, low: true, high: true });
        [[-0.115, 1.659, 0.124, 0.115, 1.567, 0.180, "#3f4d55"], [0.094, 1.5754, 0.1751, 0.115, 1.567, 0.180, "#c9cdce"]].forEach(function (p) { m.face([[p[0], p[1] - 0.007, p[2]], [p[3], p[4] - 0.007, p[5]], [p[3], p[4] + 0.007, p[5]], [p[0], p[1] + 0.007, p[2]]], rgb(p[6]), {}); m.face([[p[0], p[1], p[2] - 0.007], [p[3], p[4], p[5] - 0.007], [p[3], p[4], p[5] + 0.007], [p[0], p[1], p[2] + 0.007]], rgb(p[6]), {}); });
        m.face([[0.1135, 1.582, -0.012], [0.1135, 1.582, 0.004], [0.1135, 1.600, 0.004], [0.1135, 1.600, -0.012]], rgb("#f1ede3"), { out: [0, 1.59, 0] });
      },
      after: function (S, m, hair, skin) {
        var silk = rgb("#ece4d6"), hide = rgb("#7d5640");
        S.part("lock", [0.096, 1.700, -0.080], function () { lock_(m, [[0.092, 1.702, -0.086], [0.118, 1.640, -0.080], [0.124, 1.572, -0.066], [0.112, 1.505, -0.046]], [0.016, 0.019, 0.016, 0.005], tint(hair, 1.08)); });
        S.part("neat", [0, 0.84, 0], function () {
          [1, -1].forEach(function (k) { m.face([[0.004 * k, 1.384, -0.094], [0.074 * k, 1.412, -0.098], [0.082 * k, 1.360, -0.112], [0.008 * k, 1.364, -0.104]], tint(silk, k > 0 ? 1.04 : 0.95), { out: [0, 1.38, 0] }); m.face([[0.004 * k, 1.366, -0.106], [0.024 * k, 1.366, -0.110], [0.050 * k, 1.240, -0.160], [0.020 * k, 1.232, -0.160]], tint(silk, 0.9), { out: [0, 1.3, 0] }); });
        });
        S.part("loose", [0, 0.84, 0], function () {
          m.face([[-0.034, 1.420, -0.078], [0.034, 1.420, -0.078], [0, 1.290, -0.140]], skin, { out: [0, 1.35, 0] });
          [[1, 1.080], [-1, 1.010]].forEach(function (k) { ribbon_(m, [[0.070 * k[0], 1.425, -0.062], [0.060 * k[0], 1.330, -0.140], [0.056 * k[0], 1.210, -0.162], [0.072 * k[0], k[1], -0.150]], 0.013, tint(silk, k[0] > 0 ? 1.04 : 0.92)); });
        });
        S.part("mess", [0, 1.44, 0], function () { [[-0.080, -0.104, 1.480, -0.084], [0.072, 0.100, 1.520, -0.080], [0.020, 0.044, 1.600, -0.122]].forEach(function (x) { m.face([[x[0] - 0.011, 1.712, -0.100], [x[0] + 0.011, 1.712, -0.100], [x[1] + 0.004, x[2], x[3]], [x[1] - 0.003, x[2], x[3]]], tint(hair, 1.15), { out: [0, 1.62, 0], thin: 0.3 }); }); });
        S.part("pack", [0, 1.24, 0.15], function () {
          S.slab(-0.330, 0.020, 0.770, 1.060, 0.168, 0.275, hide); S.slab(-0.336, 0.026, 1.040, 1.072, 0.162, 0.281, tint(hide, 1.25)); m.face([[-0.300, 0.800, 0.2765], [-0.010, 0.800, 0.2765], [-0.010, 1.015, 0.2765], [-0.300, 1.015, 0.2765]], tint(hide, 0.86), { out: [-0.15, 0.9, 0] });
          [[0.172, -0.012], [0.272, 0.024]].forEach(function (z, i) { ribbon_(m, i ? [[-0.270, 1.050, z[0]], [-0.205, 1.270, z[0] - 0.040], [-0.150, 1.412, z[1]]] : [[-0.050, 1.050, z[0]], [-0.110, 1.270, z[0] - 0.040], [-0.150, 1.412, z[1]]], 0.012, tint(hide, 1.3)); });
          var from = m.n; rolled(S, -0.225, 0.225, 0, 0, 0.050); for (var i = from; i < m.n; i++) { var x = m.f[i * 7], y = m.f[i * 7 + 1], b = i * 28, nx = m.s[b + 12], ny = m.s[b + 13]; m.f[i * 7] = -0.105 - y * 0.97 + x * 0.24; m.f[i * 7 + 1] = 1.075 + x * 0.97 + y * 0.24; m.f[i * 7 + 2] += 0.222; m.s[b + 12] = -ny * 0.97 + nx * 0.24; m.s[b + 13] = nx * 0.97 + ny * 0.24; }
        });
      } },
    straw: { legs: ["#cdbf9f", "#cdbf9f"], sleeve: ["#3f6f55", "#3f6f55"], cuffs: "#2c4d3d", cuff: 0.300, ankle: ["#5b4430", 0.052], shoe: ["#5b4430", "#3a2c20", false, null], torso: ["#3f6f55", "#3f6f55", "#3f6f55", "#3f6f55", "#3f6f55", "#3f6f55", "#3f6f55"], creases: true,
      belt: [0.930, 0.180, 0.119, 0.127, 0.002, "#5b4430"],
      more: function (S, m, R) {
        var coat = rgb("#3f6f55"), straw = rgb("#dcb866");
        S.rings([oval_(0.640, 0.224, 0.182, 0.166, 2.3, 8, 0, 0.008), oval_(0.760, 0.200, 0.152, 0.142, 2.3, 8, 0, 0.006), oval_(0.862, 0.190, 0.120, 0.134, 2.4, 8, 0, 0.004)], coat, { alt: 0.06 });
        ribbon_(m, [onFace(R, 0, 1.40, 0.004), onFace(R, 0, 1.20, 0.004), onFace(R, 0, 0.96, 0.004)], 0.004, tint(coat, 0.62));
        [1, -1].forEach(function (k) { patch_(m, R, [[1.260, Math.min(0.090 * k, 0.160 * k), Math.max(0.090 * k, 0.160 * k)], [1.185, Math.min(0.092 * k, 0.158 * k), Math.max(0.092 * k, 0.158 * k)]], tint(coat, 0.84), 0.004, {}); });
        S.rings([oval_(1.370, 0.150, 0.118, 0.116, 2, 8, 0, 0.004), oval_(1.470, 0.092, 0.084, 0.084, 2, 8, 0, 0.004)], straw, { alt: 0.08 });
      },
      hair: function (S, m, hair, rows) {
        var straw = rgb("#dcb866"), band = rgb("#2c4d3d"), i, j;
        [0, 1, 2, 3, 4, 5, 6, 7].forEach(function (i) { var a = (i + 0.5) / 8 * 6.28318, b = (i + 1.5) / 8 * 6.28318; if (Math.sin(a) + Math.sin(b) < -0.6) return; m.face([around(rows, a, 1.60, 0.006), around(rows, b, 1.60, 0.006), around(rows, b, 1.70, 0.012), around(rows, a, 1.70, 0.012)], tint(hair, i % 2 ? 0.92 : 1), { out: [0, 1.62, 0], thin: 0.15 }); });
        var A = ring(0, 1.655, 0, 0.44, 10, 0.31), B = ring(0, 1.715, 0, 0.185, 10, 0.31);
        for (i = 0; i < 10; i++) { j = (i + 1) % 10; m.face([A[i], A[j], B[j], B[i]], tint(straw, i % 2 ? 0.88 : 1.05), { out: [0, 1.4, 0], thin: 0.6 }); }
        S.tube([[1.70, 0.186, 0.186], [1.745, 0.182, 0.182]], band, 10, { open: true }); S.tube([[1.745, 0.178, 0.178], [1.83, 0.15, 0.15], [1.865, 0.08, 0.08]], straw, 10, { open: true, thin: 0.5 });
      },
      after: function (S, m) {
        var pack = rgb("#8a6a48"), band = rgb("#2c4d3d"), leaf = [rgb("#7fae54"), rgb("#9cc568")], cream = rgb(PAPER);
        S.part("pack", [0, 1.24, 0.15], function () {
          S.slab(-0.175, 0.175, 0.86, 1.25, 0.15, 0.335, pack); S.slab(-0.185, 0.185, 1.18, 1.275, 0.14, 0.35, tint(pack, 1.18));
          S.slab(-0.27, 0.27, 0.74, 0.845, 0.17, 0.285, cream); [-0.13, 0.13].forEach(function (x) { S.slab(x - 0.02, x + 0.02, 0.73, 0.86, 0.16, 0.295, band); });
          [1, -1].forEach(function (k) { ribbon_(m, [[0.140 * k, 0.960, -0.126], [0.156 * k, 1.120, -0.150], [0.160 * k, 1.290, -0.146], [0.150 * k, 1.392, -0.072], [0.138 * k, 1.404, 0.030], [0.128 * k, 1.270, 0.152]], 0.017, tint(pack, 0.8)); });
        });
        S.part("tree", [0.03, 1.27, 0.25], function () {
          S.limb([0.03, 1.27, 0.25], [0.045, 1.68, 0.26], 0.014, 0.008, rgb("#6b5138"));
          [[1.40, 0.4, 0.17], [1.47, 2.6, 0.19], [1.55, 4.5, 0.18], [1.60, 1.5, 0.16], [1.66, 3.5, 0.14]].forEach(function (q, i) {
            var c = Math.cos(q[1]), e = Math.sin(q[1]), l = q[2], b = [0.04, q[0], 0.256], t = [b[0] + c * l, q[0] + 0.09, b[2] + e * l], h = [b[0] + c * l * 0.5, q[0] + 0.09, b[2] + e * l * 0.5];
            [1, -1].forEach(function (k) { m.face([b, [h[0] - e * 0.052 * k, h[1] + 0.02, h[2] + c * 0.052 * k], t], leaf[(i + (k > 0 ? 1 : 0)) % 2], { thin: 0.8, glow: 0.04 }); });
          });
        });
      } } };
  Object.keys(CLOTHES).forEach(function (k) { var L = CLOTHES[k]; ["legs", "sleeve", "torso"].forEach(function (f) { L[f] = L[f].map(rgb); }); L.shoe = L.shoe.map(function (c) { return typeof c === "string" ? rgb(c) : c; }); if (L.cuffs) L.cuffs = rgb(L.cuffs); if (L.ankle) L.ankle = [rgb(L.ankle[0]), L.ankle[1]]; });
  function walker(m) { return figure(m, {}, "straw"); }
  function fleece(m, q) { return figure(m, q, "fleece"); }
  function blazer(m, q) { return figure(m, q, "blazer"); }
  var WEAR = [["fleece", "Fleece vest", fleece], ["blazer", "Blazer", blazer], ["straw", "Straw hat", walker]];
  function worn(q) {
    q = q && typeof q === "object" ? q : {};
    function n(v, list, or) { return typeof v === "number" && list[v] ? v : or; }
    function own(v, a, b) { v = v && typeof v === "object" ? v : []; return [n(v[0], SKINS, a), n(v[1], HAIRS, b)]; }
    return { who: WEAR.some(function (x) { return x[0] === q.who; }) ? q.who : WEAR[0][0], fleece: own(q.fleece, 1, 1), blazer: own(q.blazer, 3, 0) };
  }
  function sewYou(m, q, who) { q = worn(q); who = who || q.who; tag("cloth", [m]); var P = WEAR.filter(function (x) { return x[0] === who; })[0][2](m, { skin: (q[who] || [])[0], hair: (q[who] || [])[1] }); tag(null, [m]); return P; }
  function portrait(pix, w, h, m, L, turn) {
    var Z = new Float32Array(w * h), N = new Float32Array(w * h * 3), c = Math.cos(turn), s = Math.sin(turn), k = h / 2.0, thick = Math.max(1, Math.round(h / 330)), sun = [-0.46, 0.66, 0.59], i, x, y, j;
    for (i = 0; i < Z.length; i++) Z[i] = -1e9;
    L.forEach(function (q) {
      var M = q[1], f = m.f;
      function at(n) { var a = f[n * 7], b = f[n * 7 + 1], d = f[n * 7 + 2], X = M[0] * a + M[4] * b + M[8] * d + M[12], Y = M[1] * a + M[5] * b + M[9] * d + M[13], D = M[2] * a + M[6] * b + M[10] * d + M[14], u = X * c + D * s, v = -X * s + D * c; return [w / 2 - u * k, h - (Y * 0.990 + v * 0.139 + 0.07) * k, (Y * 0.139 - v * 0.990) * k]; }
      for (var n = q[0].first; n < q[0].first + q[0].n; n += 3) {
        var A = at(n), B = at(n + 1), C = at(n + 2), e = [B[0] - A[0], A[1] - B[1], B[2] - A[2]], g = [C[0] - A[0], A[1] - C[1], C[2] - A[2]], o = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(o[0], o[1], o[2]) || 1, area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        if (Math.abs(area) < 1e-6) continue;
        if (o[2] < 0) l = -l;
        o = o.map(function (v) { return v / l; });
        var lit = m.b[n * 28 + 19] / 255, tone = 0.36 + 0.64 * Math.max(0, o[0] * sun[0] + o[1] * sun[1] + o[2] * sun[2]), col = [0, 1, 2].map(function (i) { return m.b[n * 28 + 16 + i] * (lit + (1 - lit) * (0.66 + 0.42 * tone)); });
        for (y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))); y <= Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1]))); y++) for (x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))); x <= Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0]))); x++) {
          var a = ((B[0] - x) * (C[1] - y) - (B[1] - y) * (C[0] - x)) / area, b = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / area, d = 1 - a - b;
          if (a < -0.001 || b < -0.001 || d < -0.001) continue;
          var z = a * A[2] + b * B[2] + d * C[2]; i = y * w + x;
          if (z <= Z[i]) continue;
          Z[i] = z; N[i * 3] = o[0]; N[i * 3 + 1] = o[1]; N[i * 3 + 2] = o[2];
          var ink = lit < 0.5 && tone < 0.62 && (x + y * 2) % (thick * 7) < thick * (tone < 0.45 ? 2 : 1) ? 0.62 : 1;
          for (j = 0; j < 3; j++) pix[i * 4 + j] = col[j] * ink;
          pix[i * 4 + 3] = 255;
        }
      }
    });
    var P = new Uint8Array(w * h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x;
      [x + thick < w ? i + thick : -1, y + thick < h ? i + thick * w : -1].forEach(function (n) {
        if (n < 0 || (Z[i] < -1e8 && Z[n] < -1e8)) return;
        if (Math.abs(Z[i] - Z[n]) > 0.028 * k) P[i] = 255; else if (N[i * 3] * N[n * 3] + N[i * 3 + 1] * N[n * 3 + 1] + N[i * 3 + 2] * N[n * 3 + 2] < 0.80) P[i] = Math.max(P[i], 120);
      });
    }
    for (i = 0; i < P.length; i++) if (P[i]) { var q = P[i] / 255; if (!pix[i * 4 + 3]) { pix[i * 4] = pix[i * 4 + 1] = pix[i * 4 + 2] = 40; pix[i * 4 + 3] = P[i]; } else for (j = 0; j < 3; j++) pix[i * 4 + j] = pix[i * 4 + j] * (1 - q) + [36, 32, 34][j] * q; }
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
  var LIFT = { up: 0.5, y: 0.565, r: 0.46, z: [-1.10, 1.00], bar: [0.30, 1.225, -0.34], seat: [1.045, 0.32], steer: [0, 1.0, -0.62] };
  function spar(m, a, b, wa, wb, col, o) {
    var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), up = Math.abs(d[1]) > l * 0.95, q = up ? 1 : Math.hypot(d[0], d[2]), s = up ? [1, 0, 0] : [d[2] / q, 0, -d[0] / q], u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]].map(function (v) { return v / l; }), c = mix(a, b, 0.5), i;
    function box(p, w) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { return p.map(function (v, i) { return v + (s[i] * k[0] + u[i] * k[1]) * w; }); }); }
    var A = box(a, wa), B = box(b, wb);
    for (i = 0; i < 4; i++) m.face([A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]], tint(col, i % 2 ? 0.88 : 1), Object.assign({ out: c, thin: 0.2 }, o));
    m.face(A, col, { out: c }); m.face(B, col, { out: c });
  }
  function hoverbike(m) {
    var S = sewer(m), bone = rgb(PAPER), low = rgb("#d8ccb2"), ink = rgb("#33393c"), brass = rgb("#8f7a52"), hide = rgb("#5b4430"), lit = rgb("#ffd9a0"), pale = rgb("#ddd6f2"), sides = [1, -1];
    var L = [[-0.96, 0.03, 0.71, 0.045, 0.78, 0.03, 0.86], [-0.58, 0.07, 0.67, 0.135, 0.80, 0.09, 0.98], [-0.18, 0.09, 0.65, 0.160, 0.80, 0.115, 1.03], [0.10, 0.09, 0.65, 0.135, 0.78, 0.09, 0.96], [0.62, 0.07, 0.67, 0.125, 0.78, 0.09, 0.93], [1.04, 0.03, 0.75, 0.070, 0.85, 0.05, 1.00], [1.56, 0.004, 0.94, 0.014, 1.00, 0.010, 1.12]];
    S.part("frame", [0, 0, 0], function () {
      var i, q = L[0];
      for (i = 0; i < L.length - 1; i++) sides.forEach(function (k) {
        var A = L[i], B = L[i + 1], c = [0, 0.8, (A[0] + B[0]) / 2], v = function (q, j) { return [q[1 + j * 2] * k, q[2 + j * 2], q[0]]; };
        m.face([v(A, 0), v(B, 0), v(B, 1), v(A, 1)], low, { out: c, thin: 0.3 }); m.face([v(A, 1), v(B, 1), v(B, 2), v(A, 2)], bone, { out: c, thin: 0.3 });
        m.face([[0, A[2], A[0]], [0, B[2], B[0]], v(B, 0), v(A, 0)], tint(low, 0.8), { out: c }); m.face([[0, A[6] + 0.015, A[0]], [0, B[6] + 0.015, B[0]], v(B, 2), v(A, 2)], tint(bone, 1.03), { out: c });
      });
      m.face([[-q[1], q[2], q[0]], [q[1], q[2], q[0]], [q[3], q[4], q[0]], [q[5], q[6], q[0]], [-q[5], q[6], q[0]], [-q[3], q[4], q[0]]], low, { out: [0, 0.8, 0] });
      spar(m, [0, 0.605, -1.10], [0, 0.605, 1.02], 0.042, 0.042, ink);
      [[-0.46, 0.170, 0.62, 1.045], [-0.30, 0.182, 0.61, 1.065], [0.82, 0.128, 0.66, 1.005]].forEach(function (r) { sides.forEach(function (k) { var P = [[0.05 * k, r[2], r[0]], [r[1] * k, r[2] + 0.17, r[0]], [r[1] * 0.70 * k, r[3] - 0.07, r[0]], [0, r[3], r[0]]]; for (i = 0; i < 3; i++) spar(m, P[i], P[i + 1], 0.016, 0.016, brass); }); });
      m.face([[-0.095, 0.975, 0.07], [0.095, 0.975, 0.07], [0.115, 0.950, 0.60], [-0.115, 0.950, 0.60]], hide, { out: [0, 0, 0.3] }); m.face([[-0.115, 0.950, 0.60], [0.115, 0.950, 0.60], [0.085, 1.080, 0.77], [-0.085, 1.080, 0.77]], tint(hide, 1.2), { out: [0, 0, 1.6] });
      sides.forEach(function (k) { spar(m, [0.09 * k, 0.61, 0.10], [0.31 * k, 0.505, 0.13], 0.022, 0.020, ink); spar(m, [0.09 * k, 0.70, 0.60], [0.21 * k, 0.59, 0.98], 0.020, 0.018, brass); });
    });
    S.part("fork", LIFT.steer, function () {
      sides.forEach(function (k) {
        spar(m, [0.16 * k, 0.60, -1.10], [0.145 * k, 1.02, -0.74], 0.024, 0.026, brass); spar(m, [0.145 * k, 1.02, -0.74], [0.095 * k, 1.27, -0.52], 0.026, 0.024, brass); spar(m, [0.095 * k, 1.27, -0.52], [0, 1.44, -0.37], 0.024, 0.016, brass);
        spar(m, [0.04 * k, 1.23, -0.53], [LIFT.bar[0] * 0.80 * k, LIFT.bar[1] + 0.01, LIFT.bar[2] - 0.03], 0.016, 0.016, ink); spar(m, [LIFT.bar[0] * 0.80 * k, LIFT.bar[1] + 0.01, LIFT.bar[2] - 0.03], [LIFT.bar[0] * 1.16 * k, LIFT.bar[1], LIFT.bar[2] + 0.02], 0.022, 0.020, hide);
        m.face([[0.10 * k, 1.285, -0.60], [0, 0.80, -1.58], [0, 0.99, -0.90]], low, { out: [0.6 * -k, 1.5, -1], thin: 0.4 });
      });
      m.face([[-0.10, 1.285, -0.60], [0.10, 1.285, -0.60], [0, 0.80, -1.58]], bone, { out: [0, 0, 0], thin: 0.4 });
      m.face([[-0.005, 1.085, -1.0085], [0.005, 1.085, -1.0085], [0.004, 0.83, -1.522], [-0.004, 0.83, -1.522]], ink, { out: [0, 0, 0] });
      m.face([[-0.022, 1.108, -0.962], [0, 1.128, -0.922], [0.022, 1.108, -0.962], [0, 1.088, -1.002]], ink, { out: [0, 0, 0] });
      spar(m, [0, 1.36, -0.52], [0, 1.352, -0.60], 0.036, 0.046, lit, { glow: 0.9 });
    });
    S.part("lamp", [0, 1.06, 1.55], function () { spar(m, [0, 1.045, 1.535], [0, 1.115, 1.63], 0.034, 0.020, pale, { glow: 0.95 }); });
    S.part("ring", [0, 0, 0], function () {
      var n = 14, R = LIFT.r, r = R - 0.095, i, C = ring(0, 0, 0, 1, n, 0);
      for (i = 0; i < n; i++) {
        var a = C[i], b = C[(i + 1) % n], c = [(a[0] + b[0]) / 2 * (R - 0.05), 0, (a[2] + b[2]) / 2 * (R - 0.05)], col = i % 2 ? brass : tint(brass, 0.86), at = function (q, r, y) { return [q[0] * r, y, q[2] * r]; };
        m.face([at(a, R, -0.045), at(b, R, -0.045), at(b, R, 0.045), at(a, R, 0.045)], col, { out: c }); m.face([at(a, r, -0.045), at(b, r, -0.045), at(b, r, 0.045), at(a, r, 0.045)], tint(col, 0.8), { out: c });
        m.face([at(a, r, 0.045), at(b, r, 0.045), at(b, R, 0.045), at(a, R, 0.045)], tint(col, 1.12), { out: c }); m.face([at(a, r, -0.05), at(b, r, -0.05), at(b, R, -0.05), at(a, R, -0.05)], pale, { out: c, glow: 0.95 });
      }
      for (i = 0; i < 6; i++) { var t = i / 6 * 6.2832, u = t + 0.50; m.face([[0.06 * Math.cos(t), 0.012, 0.06 * Math.sin(t)], [0.06 * Math.cos(u), -0.012, 0.06 * Math.sin(u)], [r * Math.cos(u), -0.034, r * Math.sin(u)], [r * Math.cos(t), 0.034, r * Math.sin(t)]], i % 2 ? bone : low, { thin: 0.7 }); }
      m.column(0, 0, -0.05, 0.06, 0.07, ink, { n: 6 });
    });
    S.part("ripple", [0, 0, 0], function () { for (var i = 0; i < 14; i++) if (i % 4 !== 3) { var a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832; m.face([[0.62 * Math.cos(a), 0, 0.62 * Math.sin(a)], [0.62 * Math.cos(b), 0, 0.62 * Math.sin(b)], [0.70 * Math.cos(b), 0, 0.70 * Math.sin(b)], [0.70 * Math.cos(a), 0, 0.70 * Math.sin(a)]], rgb("#e9ece6"), { out: [0, -1, 0] }); } });
    return S.parts;
  }
  var WING = { span: 6.4, hang: [0, 2.0, -0.05], grip: [0.28, -0.48, 0.30], foot: [-0.50, -0.66], hub: [0, 0.22, 0.98], blade: 0.72, pack: [0, 0.40, 0.25], mid: 0.9, sit: 0.56, share: 0.33, low: 0.48, near: 11, far: 26, clear: 1.4, lead: 0.12 };
  function glider(m) {
    var S = sewer(m), bone = rgb(PAPER), low = rgb("#d8ccb2"), ink = rgb("#33393c"), rule = rgb("#7a7d79"), brass = rgb("#8f7a52"), hide = rgb("#5b4430"), wood = rgb(INKS.wood), sides = [1, -1], H = WING.hang, G = WING.grip, F = WING.foot, h = WING.hub;
    var R = [[0, -1.90, 2.07, 0.75, 2.01], [0.8, -1.52, 2.11, 1.00, 2.05], [1.6, -1.10, 2.17, 0.90, 2.11], [2.4, -0.60, 2.25, 0.70, 2.19], [3.2, 0.12, 2.37, 0.42, 2.33]];
    function at(q, f, k, up) { return [q[0] * k, q[2] + (q[4] - q[2]) * f + (up || 0), q[1] + (q[3] - q[1]) * f]; }
    S.part("wing", [0, 0, 0], function () {
      sides.forEach(function (k) {
        for (var i = 0; i < R.length - 1; i++) {
          var A = R[i], B = R[i + 1], cut = 0.24 * (1 - i * 0.2), mid = [(A[0] + B[0]) / 2 * k, (A[4] + B[4]) / 2 + 0.01, (A[3] + B[3]) / 2 - cut];
          m.face([at(A, 0, k), at(B, 0, k), at(B, 1, k), mid, at(A, 1, k)], i % 2 ? low : bone, { out: [0, 0, 0], thin: 0.35 });
          [0.24, 0.43, 0.62].forEach(function (f) { m.face([at(A, f - 0.012, k, 0.012), at(B, f - 0.012, k, 0.012), at(B, f + 0.012, k, 0.012), at(A, f + 0.012, k, 0.012)], rule, { out: [0, 0, 0], plain: true }); });
          spar(m, at(A, 0, k), at(B, 0, k), 0.034, 0.030, brass);
          var e0 = at(B, 0.02, k, 0.014), e1 = at(B, 1, k, 0.014);
          m.face([[e0[0] - 0.022, e0[1], e0[2]], [e0[0] + 0.022, e0[1], e0[2]], [e1[0] + 0.008, e1[1], e1[2]], [e1[0] - 0.008, e1[1], e1[2]]], ink, { out: [0, 0, 0], plain: true });
        }
        var T = R[R.length - 1];
        m.face([at(T, 0, k), at(T, 1, k), [(T[0] + 0.10) * k, T[2] + 0.32, (T[1] + T[3]) / 2 + 0.10]], low, { out: [0, 0, 0], thin: 0.5 });
      });
      spar(m, [0, R[0][2] + 0.01, R[0][1] - 0.02], [0, R[0][4], R[0][3]], 0.030, 0.026, ink);
    });
    S.part("frame", [0, 0, 0], function () {
      spar(m, [0, F[0] - 0.02, F[1] - 0.04], [0, -0.42, 0.62], 0.032, 0.030, brass);
      spar(m, [0, -0.42, 0.55], H, 0.036, 0.030, brass);
      sides.forEach(function (k) {
        spar(m, H, [0.50 * k, G[0], G[1]], 0.022, 0.020, ink);
        spar(m, [0.06 * k, -0.42, 0.48], [0.16 * k, -0.13, 0.10], 0.018, 0.016, brass); spar(m, [0.05 * k, -0.45, -0.12], [0.16 * k, -0.13, -0.20], 0.016, 0.014, brass);
      });
      spar(m, [-0.52, G[0], G[1]], [0.52, G[0], G[1]], 0.020, 0.020, ink);
      spar(m, [-0.30, F[0], F[1]], [0.30, F[0], F[1]], 0.020, 0.020, ink);
      S.slab(-0.20, 0.20, -0.16, -0.08, -0.24, 0.14, hide);
    });
    S.part("motor", [0, 0, 0], function () {
      var rows = [[0.44, 0.10], [0.50, 0.14], [0.64, 0.14], [0.70, 0.145], [0.80, 0.14], [0.90, 0.08]], n = 8, i, j;
      function ring_(q) { var P = []; for (var j = 0; j < n; j++) { var t = (j + 0.5) / n * 6.2832; P.push([q[1] * Math.cos(t), h[1] + q[1] * Math.sin(t), q[0]]); } return P; }
      var P = rows.map(ring_);
      for (i = 0; i < P.length - 1; i++) for (j = 0; j < n; j++) m.face([P[i][j], P[i][(j + 1) % n], P[i + 1][(j + 1) % n], P[i + 1][j]], i === 2 ? ink : tint(brass, j % 2 ? 0.88 : 1.04), { out: [0, h[1], (rows[i][0] + rows[i + 1][0]) / 2] });
      m.face(P[0], ink, { out: [0, h[1], 1] }); m.face(P[P.length - 1], tint(brass, 0.8), { out: [0, h[1], 0] });
    });
    S.part("prop", h, function () {
      for (var i = 0; i < 3; i++) {
        var t = i / 3 * 6.2832 + 0.3, c = Math.cos(t), s = Math.sin(t), L = WING.blade;
        var p = function (r, w, tw) { return [h[0] + c * r - s * w, h[1] + s * r + c * w, h[2] + tw]; };
        m.face([p(0.06, -0.03, 0.01), p(0.38, -0.075, 0.03), p(L - 0.10, -0.04, 0.008), p(L - 0.10, 0.045, -0.008), p(0.38, 0.065, -0.03), p(0.06, 0.03, -0.01)], wood, { thin: 0.6 });
        m.face([p(L - 0.10, -0.04, 0.008), p(L, -0.022, 0), p(L, 0.022, 0), p(L - 0.10, 0.045, -0.008)], ink, { thin: 0.6 });
      }
      for (var j = 0; j < 6; j++) { var a = j / 6 * 6.2832, b = (j + 1) / 6 * 6.2832; m.face([[h[0] + 0.07 * Math.cos(a), h[1] + 0.07 * Math.sin(a), h[2] - 0.02], [h[0] + 0.07 * Math.cos(b), h[1] + 0.07 * Math.sin(b), h[2] - 0.02], [h[0], h[1], h[2] + 0.15]], j % 2 ? ink : tint(ink, 1.3), { out: [h[0], h[1], h[2]] }); }
    });
    return S.parts;
  }

  var LIFE = { top: 40, belt: 5, sales: 10, sale: 2, twice: 4, spare: 2, drain: 6 };
  function doubled(p, paid) {
    var all = isNum(p.bank) ? p.bank : null;
    (p.belt || []).forEach(function (q) { var w = isNum(q.worth) ? q.worth : paid && isNum(q.paid) ? q.paid : null; all = all === null || w === null ? null : all + w; });
    return all === null ? null : all > 0 ? Math.max(0, Math.floor(LIFE.twice * Math.log2(all / (p.start > 0 ? p.start : 1000)) + 1e-9)) : 0;
  }
  function vital() { return { now: 1, most: 1, left: Infinity, sand: 0, up: null, pinch: 0 }; }
  function purse(H, p) {
    if (!p) return Object.assign(H, vital());
    var up = doubled(p);
    H.up = up !== null ? up : H.up !== null ? H.up : doubled(p, true) || 0;
    H.most = clamp(1 + Math.min((p.belt || []).length, LIFE.belt) + LIFE.sale * clamp(Math.floor(p.good) || 0, 0, LIFE.sales) + H.up, 1, LIFE.top);
    H.now = Math.max(1, Math.min(H.left, H.most));
    return H;
  }
  function mend(H, how) {
    var n = { pack: 1, loss: 1, gain: LIFE.top }[how];
    if (n) { H.left = H.now + n >= H.most ? Infinity : H.now + n; H.now = Math.min(H.left, H.most); H.sand = 0; }
    return H;
  }
  function smite(H) { H.left = H.now -= 1; H.sand = 0; return H.now < 1; }
  function rouse(H) { return Object.assign(H, vital()); }
  function trickle(H, dt, near) {
    H.sand = near ? H.sand + dt / LIFE.drain : Math.max(0, H.sand - dt * 1.5 / LIFE.drain);
    return H.sand >= 1;
  }
  var BEASTS = {
    shark: { n: 4, sees: 26, leaves: 42, v: 5.6, stroll: 1.3, near: 1.2, warns: 0.85, r: 0.8, name: "A Wall Street shark", hint: "Shark: jump as it comes, or get to the shallows", ridden: "Shark: speed up, or steer for the shallows", trick: "It keeps to deep water: circles you, then darts straight at where you are. Jump over it, step aside, or wade to where it's shallow. It bites on the hover bike too: speed away from it." },
    quant: { n: 3, sees: 19, leaves: 30, v: 13, stroll: 5, near: 0.85, warns: 0.75, r: 0.35, name: "A quant", hint: "Quant: it goes where you're heading, so turn", trick: "From a hedge fund. It works out where you'll be and gets there in one quick straight step, along the dots you see on the ground. Change direction." },
    seller: { n: 2, sees: 17, leaves: 25, v: 0.85, stroll: 0.45, near: 5, warns: 0, r: 0.55, name: "An option seller", hint: "Option seller: time runs out near it, so walk off", trick: "From an institution. Slow, and patient: inside the clock on the ground around it your health runs out by the second, as time eats an option. You walk faster than it does." },
    zombie: { n: 6, crowd: 3, sees: 15, leaves: 24, v: 1.15, stroll: 0.5, near: 0.85, warns: 0.75, r: 0.35, name: "A zombie fund", hint: "Zombie funds: they fall as they grab, so go round", trick: "It should have closed years ago. Slow, never alone, and it falls flat as it grabs at you. Walk round it while it's down: it always gets up again." },
    caller: { n: 1, sees: 99, leaves: 60, v: 2.7, stroll: 0, near: 1.3, warns: 0.7, r: 0.4, name: "The margin caller", hint: "Margin call: run till it hangs up", trick: "It rings before you see it, and comes when your health is low. Faster than you walk and slower than you run: keep going until it hangs up, or stand where it's safe." },
    algo: { n: 2, sees: 16, leaves: 30, v: 3.0, stroll: 0.9, near: 2.5, warns: 0.9, r: 0.75, gentle: true, name: "An algorithmic trader", hint: "Algo: it keeps to its rule, so get off its line", trick: "It walks the same loop among the buildings, and only when you cross its path ahead of it does it charge straight along that line, sweeping its long arm at the end: step off its line and it walks on.",
      mild: "It walks the same loop among the buildings, turning at the same corners, and tends the plants on one between rounds. It never hurts anybody." }
  };
  function menagerie(m, few) {
    var N = few ? 8 : 12, S = sewer(m), suit = rgb("#3d424b"), pin = rgb("#cbc6b6"), white = rgb("#f4eddc"), ink = rgb("#24211f"), tie = rgb("#665a78"), bone = rgb("#e2d9c3"), robe = rgb("#55505c"), sheet = rgb("#dfe0d6"), flesh = rgb("#c9c4ae"), rag = rgb("#837a69"), brown = rgb("#5e5144"), sand = rgb("#b79b6c"), i, j;
    function laid(draw) { var k = m.n, b, y; draw(); for (; k < m.n; k++) { y = m.f[k * 7 + 1]; m.f[k * 7 + 1] = m.f[k * 7 + 2]; m.f[k * 7 + 2] = -y; b = k * 28 + 12; y = m.s[b + 1]; m.s[b + 1] = m.s[b + 2]; m.s[b + 2] = -y; } }
    function aside(x, draw) { var k = m.n; draw(); for (; k < m.n; k++) m.f[k * 7] += x; }
    function flat(p, col, from) { m.face(p, col, { out: from || [0, 1, 0], thin: 0.4 }); }
    function disc(x, y, z, r, n, col) { var p = []; for (var k = 0; k < n; k++) { var a = k / n * 6.28318; p.push([x + r * Math.cos(a), y + r * Math.sin(a), z]); } m.face(p, col, { out: [x, y, 9], plain: r < 0.03 }); }
    function both(draw) { [["R", 1], ["L", -1]].forEach(function (q) { draw(q[0], q[1]); }); }
    tag("dull", [m]);
    S.part("shark.body", [0, 0, 0], function () {
      var R = [[-1.60, 0.05, 0.11, 0.03], [-0.80, 0.21, 0.27, 0], [0.15, 0.37, 0.39, -0.02], [0.95, 0.33, 0.30, 0], [1.45, 0.21, 0.17, 0.06], [1.82, 0.07, 0.05, 0.10]];
      laid(function () {
        S.tube(R, suit, few ? 8 : 10);
        (few ? [0.8, 2.34] : [0.55, 1.05, 2.09, 2.59]).forEach(function (a) { for (i = 0; i < R.length - 1; i++) flat([[a - 0.045, 0], [a + 0.045, 0], [a + 0.045, 1], [a - 0.045, 1]].map(function (q) { var r = R[i + q[1]]; return [1.02 * r[1] * Math.cos(q[0]), r[0], r[3] + 1.02 * r[2] * Math.sin(q[0])]; }), pin, [0, 0, -9]); });
      });
      both(function (s, k) {
        flat([[0, 0.34, -0.55], [0.085 * k, 0.34, 0.05], [0, 1.62, 0.62]], suit, [-9 * k, 1, 0]); flat([[0.085 * k, 0.34, 0.05], [0, 0.34, 0.52], [0, 0.80, 0.36], [0, 1.62, 0.62]], tint(suit, 1.15), [-9 * k, 1, 0]);
        [0.22, 0.45, 0.68].forEach(function (f) { var a = [0.10 * k * (1 - Math.abs(f - 0.5)), 0.42, -0.55 + 1.05 * f], b = [0.012 * k, 1.30 - 0.42 * f, 0.36 + 0.16 * f]; flat([a, [a[0], a[1], a[2] + 0.030], [b[0], b[1], b[2] + 0.018], b], pin, [-9 * k, 1, 0]); });
        flat([[0, 0.52, -0.50], [0.125 * k, 0.52, 0.02], [0.125 * k, 0.70, 0.02], [0, 0.70, -0.43]], white, [0, 0.6, 0.1]); flat([[0.125 * k, 0.52, 0.02], [0, 0.52, 0.50], [0, 0.70, 0.45], [0.125 * k, 0.70, 0.02]], tint(white, 0.9), [0, 0.6, -0.1]);
        m.face([[0.01 * k, 0.72, -0.46], [0.20 * k, 0.70, -0.16], [0.17 * k, 0.40, -0.46]], tint(white, 1.03), { thin: 0.3 });
        flat([[0.35 * k, -0.06, -0.45], [1.00 * k, -0.30, 0.22], [0.34 * k, -0.10, 0.12]], tint(suit, 0.85), [0, -9, 0]);
        disc(0.262 * k, 0.13, -1.235, 0.055, 7, white); disc(0.262 * k, 0.13, -1.240, 0.024, 6, ink);
        for (i = 0; i < 4; i++) { var z = -1.72 + 0.16 * i, x = (0.075 + 0.045 * i) * k; m.face([[x, 0.03, z], [x + 0.012 * k, 0.02, z + 0.12], [x * 0.94, -0.09, z + 0.06]], white, { thin: 0.2 }); }
      });
      S.slab(-0.045, 0.045, 0.50, 0.63, -0.56, -0.47, tie);
    });
    S.part("shark.jaw", [0, -0.04, -0.98], function () {
      flat([[-0.23, -0.10, -0.95], [0.23, -0.10, -0.95], [0.06, -0.05, -1.66], [-0.06, -0.05, -1.66]], tint(pin, 0.9), [0, 9, 0]); flat([[-0.23, -0.10, -0.95], [0.23, -0.10, -0.95], [0.05, -0.15, -1.60], [-0.05, -0.15, -1.60]], suit, [0, 9, 0]);
      both(function (s, k) { for (i = 0; i < 4; i++) { var z = -1.60 + 0.16 * i, x = (0.06 + 0.042 * i) * k; m.face([[x, -0.05 - 0.01 * i, z], [x, -0.05 - 0.01 * i, z + 0.11], [x * 0.95, 0.05, z + 0.05]], white, { thin: 0.2 }); } });
    });
    S.part("shark.tie", [0, 0.56, -0.52], function () { var L = [[0, 0.55, -0.54, 0.05], [0.24, 0.46, -0.34, 0.07], [0.46, 0.45, 0.10, 0.09], [0.60, 0.45, 0.58, 0.11]]; for (i = 0; i < 3; i++) flat([[L[i][0] - L[i][3], L[i][1], L[i][2]], [L[i][0] + L[i][3], L[i][1], L[i][2]], [L[i + 1][0] + L[i + 1][3], L[i + 1][1], L[i + 1][2]], [L[i + 1][0] - L[i + 1][3], L[i + 1][1], L[i + 1][2]]], tint(tie, i % 2 ? 0.8 : 1.1), [0, -9, 0]); flat([[0.49, 0.45, 0.58], [0.71, 0.45, 0.58], [0.64, 0.45, 0.76]], tie, [0, -9, 0]); });
    S.part("shark.tail", [0, 0.02, 1.5], function () { both(function (s, k) { flat([[0, 0.10, 1.45], [0.05 * k, 0.02, 1.62], [0, 0.86, 2.25]], suit, [-9 * k, 0, 0]); flat([[0, -0.05, 1.45], [0.05 * k, 0.02, 1.62], [0, -0.52, 2.08]], tint(suit, 0.85), [-9 * k, 0, 0]); }); });
    S.part("quant.body", [0, 1.16, 0], function () {
      S.tube([[1.08, 0.05, 0.05], [1.18, 0.07, 0.07]], bone, 8); S.tube([[1.18, 0.10, 0.08], [1.50, 0.145, 0.10], [1.76, 0.215, 0.115], [1.85, 0.07, 0.07]], robe, 8);
      flat([[-0.045, 1.26, -0.103], [0.045, 1.26, -0.103], [0.105, 1.76, -0.128], [-0.105, 1.76, -0.128]], sheet, [0, 1.5, 9]);
      for (i = 0; i < 5; i += few ? 2 : 1) { var y = 1.33 + 0.09 * i, w = 0.05 + 0.011 * i; flat([[-w, y, -0.110 - 0.004 * i], [w, y, -0.110 - 0.004 * i], [w, y + 0.010, -0.110 - 0.004 * i], [-w, y + 0.010, -0.110 - 0.004 * i]], tint(robe, 1.1), [0, 1.5, 9]); }
      [-0.045, 0, 0.045].forEach(function (x) { flat([[x * 0.5 - 0.004, 1.27, -0.108], [x * 0.5 + 0.004, 1.27, -0.108], [x + 0.004, 1.75, -0.132], [x - 0.004, 1.75, -0.132]], tint(robe, 1.1), [0, 1.5, 9]); });
    });
    S.part("quant.head", [0, 1.88, 0], function () {
      S.limb([0, 1.82, 0], [0, 1.99, 0], 0.030, 0.030, ink); S.slab(-0.14, 0.14, 1.97, 2.40, -0.12, 0.12, bone);
      disc(-0.058, 2.25, -0.123, 0.066, 10, ink); disc(-0.058, 2.25, -0.126, 0.020, 6, white); disc(0.072, 2.27, -0.123, 0.034, 8, ink); disc(0.072, 2.27, -0.126, 0.010, 5, white);
      flat([[-0.085, 2.075, -0.123], [0.085, 2.075, -0.123], [0.085, 2.10, -0.123], [-0.085, 2.10, -0.123]], ink, [0, 2, 9]);
      if (!few) both(function (s, k) { for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) if ((i * 3 + j * 5) % 4) flat([[0.143 * k, 2.06 + 0.085 * i, -0.075 + 0.055 * j], [0.143 * k, 2.06 + 0.085 * i, -0.045 + 0.055 * j], [0.143 * k, 2.105 + 0.085 * i, -0.045 + 0.055 * j], [0.143 * k, 2.105 + 0.085 * i, -0.075 + 0.055 * j]], ink, [0, 2.2, 0]); });
      S.slab(-0.15, 0.15, 2.40, 2.46, -0.13, 0.13, ink); m.face([[0, 2.465, -0.29], [0.29, 2.465, 0], [0, 2.465, 0.29], [-0.29, 2.465, 0]], tint(suit, 0.8), { out: [0, 0, 0] }); m.face([[0, 2.45, -0.29], [0.29, 2.45, 0], [0, 2.45, 0.29], [-0.29, 2.45, 0]], ink, { out: [0, 9, 0] });
      m.face([[0.27, 2.47, 0.01], [0.30, 2.47, -0.01], [0.305, 2.24, 0.0], [0.265, 2.24, 0.02]], tie, {});
    });
    S.part("quant.tape", [0, 2.08, -0.12], function () { var L = [[2.09, -0.125], [1.95, -0.20], [1.80, -0.165], [1.63, -0.235], [1.50, -0.20]]; for (i = 0; i < 4; i++) { m.face([[-0.034, L[i][0], L[i][1]], [0.034, L[i][0], L[i][1]], [0.034, L[i + 1][0], L[i + 1][1]], [-0.034, L[i + 1][0], L[i + 1][1]]], i % 2 ? tint(white, 0.93) : white, { thin: 0.6 }); var y = (L[i][0] + L[i + 1][0]) / 2, z = (L[i][1] + L[i + 1][1]) / 2 - 0.006; m.face([[-0.018, y, z], [0.012, y, z], [0.012, y + 0.016, z], [-0.018, y + 0.016, z]], ink, { plain: true }); } });
    both(function (s, k) {
      S.part("quant.leg" + s, [0, 1.13, 0], function () { S.limb([0.042 * k, 1.15, 0], [0.050 * k, 0.60, 0], 0.034, 0.024, bone); S.limb([0.050 * k, 0.62, 0], [0.050 * k, 0, 0], 0.022, 0.004, ink); });
      S.part("quant.arm" + s, [0.21 * k, 1.73, 0], function () { S.limb([0.215 * k, 1.75, 0], [0.30 * k, 1.36, 0.02], 0.034, 0.026, robe); });
      S.part("quant.fore" + s, [0.30 * k, 1.37, 0.02], function () { S.limb([0.30 * k, 1.38, 0.02], [0.31 * k, 0.98, 0], 0.024, 0.020, bone); S.limb([0.31 * k, 0.99, 0], [0.31 * k, 0.78, -0.01], 0.012, 0.003, ink); });
    });
    S.part("seller.body", [0, 0, 0], function () {
      S.tube([[0.16, 0.66, 0.60], [0.60, 0.50, 0.46], [1.22, 0.18, 0.17]], robe, N, { open: true }); S.tube([[1.22, 0.18, 0.17], [1.80, 0.33, 0.25, 0.03], [2.36, 0.52, 0.33, 0.07], [2.66, 0.38, 0.27, 0.03], [2.82, 0.14, 0.13, -0.04]], robe, N);
      for (i = 0; i < N; i++) { var a = (i + 0.5) / N * 6.28318, b = (i + 1.5) / N * 6.28318, c = (a + b) / 2; m.face([[0.66 * Math.cos(a), 0.17, 0.60 * Math.sin(a)], [0.66 * Math.cos(b), 0.17, 0.60 * Math.sin(b)], [0.72 * Math.cos(c), i % 3 ? 0.0 : 0.07, 0.66 * Math.sin(c)]], tint(robe, i % 2 ? 0.8 : 0.95), { out: [0, 0.3, 0], thin: 0.5 }); }
      [-0.30, -0.15, 0.15, 0.30].forEach(function (x) { flat([[x * 1.02 - 0.010, 0.62, -0.47 + 0.55 * x * x], [x * 1.02 + 0.010, 0.62, -0.47 + 0.55 * x * x], [x * 0.40 + 0.006, 1.22, -0.178 + 0.10 * Math.abs(x)], [x * 0.40 - 0.006, 1.22, -0.178 + 0.10 * Math.abs(x)]], pin, [0, 1, 9]); });
      both(function (s, k) {
        S.limb([0.44 * k, 2.52, 0.04], [0.56 * k, 1.98, -0.16], 0.115, 0.085, tint(robe, 1.1)); S.limb([0.56 * k, 2.02, -0.16], [0.27 * k, 1.66, -0.50], 0.085, 0.050, tint(robe, 1.1));
        for (i = 0; i < 4; i++) m.face([[0.27 * k, 1.68 - 0.035 * i, -0.50], [0.27 * k, 1.655 - 0.035 * i, -0.50], [(0.07 + 0.02 * (i % 2)) * k, 1.70 - 0.045 * i, -0.735]], flesh, { thin: 0.2 });
      });
    });
    S.part("seller.head", [0, 2.78, -0.02], function () {
      S.tube([[2.70, 0.06, 0.06, -0.05], [2.84, 0.10, 0.11, -0.12], [3.04, 0.125, 0.135, -0.14], [3.20, 0.10, 0.11, -0.11]], bone, 8);
      both(function (s, k) { flat([[0.022 * k, 3.035, -0.277], [0.085 * k, 3.065, -0.252], [0.080 * k, 3.095, -0.250], [0.022 * k, 3.055, -0.277]], ink, [0, 3, 9]); flat([[0, 3.05, -0.27], [0.026 * k, 2.95, -0.268], [0, 2.85, -0.44]], tint(bone, k > 0 ? 0.95 : 0.82), [-0.3 * k, 3, 0]); });
      flat([[-0.045, 2.862, -0.235], [0.045, 2.870, -0.235], [0.045, 2.878, -0.236], [-0.045, 2.872, -0.236]], ink, [0, 3, 9]);
      S.tube([[3.17, 0.27, 0.27, -0.09], [3.195, 0.27, 0.27, -0.09]], ink, N - 2); S.tube([[3.195, 0.155, 0.155, -0.09], [3.52, 0.14, 0.14, -0.03]], suit, N - 2, { open: true }); S.tube([[3.52, 0.14, 0.14, -0.03], [3.80, 0.165, 0.16, 0.10]], tint(suit, 0.9), N - 2, { open: true });
    });
    S.part("seller.glass", [0, 1.70, -0.62], function () {
      var z = -0.62; [[1.24, 1.285], [2.115, 2.16]].forEach(function (y) { S.tube([[y[0], 0.21, 0.21, z], [y[1], 0.21, 0.21, z]], brown, N - 4); });
      for (i = 0; i < 3; i++) { var a = i * 2.0944 + 0.52; S.limb([0.18 * Math.cos(a), 1.28, z + 0.18 * Math.sin(a)], [0.18 * Math.cos(a), 2.12, z + 0.18 * Math.sin(a)], 0.014, 0.014, brown); }
      S.tube([[1.285, 0.145, 0.145, z], [1.46, 0.135, 0.135, z], [1.68, 0.022, 0.022, z]], sheet, N - 4, { thin: 0.9, glow: 0.12 }); S.tube([[1.72, 0.022, 0.022, z], [1.94, 0.135, 0.135, z], [2.115, 0.145, 0.145, z]], sheet, N - 4, { thin: 0.9, glow: 0.12 });
      S.tube([[1.286, 0.152, 0.152, z], [1.40, 0.144, 0.144, z], [1.47, 0.03, 0.03, z]], sand, N - 4, { open: true });
    });
    S.part("zombie.body", [0, 0.82, 0.02], function () {
      S.tube([[0.72, 0.225, 0.18, 0.05], [1.04, 0.235, 0.185, 0.04], [1.34, 0.285, 0.22, 0.01], [1.49, 0.13, 0.12, -0.10]], rag, few ? 7 : 9); for (i = 0; i < 6; i += few ? 2 : 1) { var a = i / 6 * 6.28318 + 0.3; m.face([[0.225 * Math.cos(a), 0.74, 0.05 + 0.18 * Math.sin(a)], [0.225 * Math.cos(a + 0.8), 0.74, 0.05 + 0.18 * Math.sin(a + 0.8)], [0.24 * Math.cos(a + 0.35), 0.62 - 0.05 * (i % 3), 0.05 + 0.20 * Math.sin(a + 0.35)]], tint(rag, i % 2 ? 0.75 : 0.95), { thin: 0.6 }); }
      flat([[-0.03, 1.40, -0.205], [0.05, 1.40, -0.205], [0.10, 0.98, -0.175], [0.02, 0.94, -0.170]], tie, [0, 1, 9]); flat([[-0.20, 1.06, -0.115], [-0.08, 1.08, -0.170], [-0.09, 1.20, -0.185], [-0.21, 1.17, -0.130]], tint(rag, 1.35), [0, 1, 9]);
      flat([[0.02, 1.02, 0.232], [0.18, 1.05, 0.190], [0.17, 1.22, 0.205], [0.01, 1.20, 0.245]], bone, [0, 1, -9]);
    });
    S.part("zombie.head", [0, 1.45, -0.12], function () {
      S.tube([[1.36, 0.055, 0.06, -0.15], [1.44, 0.105, 0.12, -0.21], [1.60, 0.130, 0.145, -0.21], [1.73, 0.080, 0.09, -0.17]], flesh, few ? 7 : 8);
      m.face([[-0.095, 1.560, -0.343], [-0.030, 1.548, -0.356], [-0.022, 1.600, -0.356], [-0.055, 1.632, -0.350], [-0.098, 1.612, -0.340]], ink, { out: [0, 1.6, 9] }); m.face([[0.030, 1.565, -0.356], [0.080, 1.572, -0.346], [0.082, 1.612, -0.344], [0.036, 1.610, -0.355]], ink, { out: [0, 1.6, 9] });
      m.face([[-0.055, 1.470, -0.335], [0.045, 1.455, -0.338], [0.062, 1.495, -0.345], [-0.030, 1.505, -0.350]], ink, { out: [0, 1.5, 9] }); [-0.028, 0.012].forEach(function (x) { m.face([[x, 1.500, -0.353], [x + 0.022, 1.498, -0.353], [x + 0.011, 1.478, -0.352]], white, { out: [0, 1.5, 9], plain: true }); });
      for (i = 0; i < 5; i++) { var a = i * 1.35 + 0.4; m.face([[0.06 * Math.cos(a), 1.72, -0.17 + 0.06 * Math.sin(a)], [0.06 * Math.cos(a + 0.5), 1.72, -0.17 + 0.06 * Math.sin(a + 0.5)], [0.15 * Math.cos(a + 0.4), 1.80 - 0.03 * (i % 2), -0.15 + 0.15 * Math.sin(a + 0.4)]], brown, { thin: 0.6 }); }
    });
    both(function (s, k) {
      S.part("zombie.leg" + s, [0.11 * k, 0.80, 0.03], function () { S.limb([0.11 * k, 0.82, 0.03], [0.13 * k, k > 0 ? 0.22 : 0.30, 0.02], 0.095, 0.080, brown); S.limb([0.13 * k, 0.32, 0.02], [0.13 * k, 0.08, 0.01], 0.040, 0.034, flesh); S.slab(0.13 * k - 0.065, 0.13 * k + 0.065, 0, 0.10, -0.19, 0.08, ink); });
      S.part("zombie.arm" + s, [0.28 * k, 1.36, -0.02], function () { S.limb([0.285 * k, 1.40, -0.02], [0.315 * k, 1.05, -0.02], 0.080, 0.066, rag); });
      S.part("zombie.fore" + s, [0.315 * k, 1.06, -0.02], function () { S.limb([0.315 * k, 1.07, -0.02], [0.32 * k, 0.82, -0.02], 0.064, 0.060, tint(rag, 0.9)); S.limb([0.32 * k, 0.83, -0.02], [0.32 * k, 0.70, -0.02], 0.030, 0.034, flesh); for (i = -1; i < 2; i++) m.face([[0.32 * k + 0.022 * i - 0.012, 0.71, -0.02], [0.32 * k + 0.022 * i + 0.012, 0.71, -0.02], [0.32 * k + 0.036 * i, 0.55, -0.05]], flesh, { thin: 0.3 }); });
    });
    S.part("zombie.case", [-0.32, 0.72, -0.02], function () { S.slab(-0.37, -0.27, 0.36, 0.64, -0.24, 0.20, brown); S.slab(-0.335, -0.305, 0.64, 0.71, -0.07, 0.03, ink); m.face([[-0.32, 0.64, 0.02], [-0.30, 0.66, 0.18], [-0.26, 0.52, 0.34], [-0.29, 0.50, 0.20]], white, { thin: 0.7 }); });
    S.part("caller.body", [0, 1.02, 0], function () {
      S.tube([[0.46, 0.33, 0.27, 0.05], [1.00, 0.185, 0.155], [1.56, 0.265, 0.165], [1.71, 0.09, 0.09]], suit, few ? 7 : 9); flat([[-0.085, 1.67, -0.140], [0.085, 1.67, -0.140], [0.045, 1.42, -0.180], [0, 1.16, -0.182], [-0.045, 1.42, -0.180]], white, [0, 1, 9]); [1.28, 1.40, 1.52].forEach(function (y) { disc(0, y, -0.186, 0.012, 5, ink); });
    });
    S.part("caller.head", [0, 1.72, 0], function () {
      S.limb([0, 1.68, 0], [0, 1.90, 0], 0.045, 0.030, ink); laid(function () { S.tube([[-0.10, 0.215, 0.215, 2.06], [0.09, 0.185, 0.185, 2.06]], ink, N); }); disc(0, 2.06, -0.093, 0.165, N, bone); disc(0, 2.06, -0.098, 0.050, 8, ink);
      for (i = 0; i < 10; i++) { var a = i / 10 * 5.2 + 0.9; disc(0.112 * Math.cos(a), 2.06 + 0.112 * Math.sin(a), -0.098, 0.024, few ? 4 : 6, ink); }
      both(function (s, k) { S.limb([0.10 * k, 2.22, 0], [0.13 * k, 2.36, 0], 0.018, 0.016, ink); aside(0.35 * k, function () { S.tube([[2.24, 0.105, 0.105], [2.30, 0.095, 0.095], [2.44, 0.050, 0.050]], ink, 8); }); });
      S.slab(-0.35, 0.35, 2.36, 2.44, -0.045, 0.045, ink);
    });
    S.part("caller.cord", [-0.35, 2.24, 0], function () { for (i = 0; i < 9; i++) { var x = -0.35 + 0.02 * i, y = 2.24 - 0.115 * i, z = 0.05 + 0.012 * i, k = i % 2 ? 0.045 : -0.045; if (few) m.face([[x + k - 0.02, y, z], [x + k + 0.02, y, z], [x - k + 0.04, y - 0.115, z], [x - k, y - 0.115, z]], ink, { plain: true }); else S.limb([x + k, y, z], [x + 0.02 - k, y - 0.115, z + 0.01], 0.013, 0.013, ink); } });
    both(function (s, k) {
      S.part("caller.leg" + s, [0.09 * k, 1.02, 0], function () { S.limb([0.09 * k, 1.04, 0], [0.10 * k, 0.55, -0.01], 0.070, 0.050, ink); S.limb([0.10 * k, 0.56, -0.01], [0.10 * k, 0.08, 0], 0.050, 0.034, ink); m.face([[0.05 * k, 0.08, 0.07], [0.15 * k, 0.08, 0.07], [0.10 * k, 0.02, -0.33]], tint(suit, 0.8), { out: [0, -1, 0] }); });
      S.part("caller.arm" + s, [0.25 * k, 1.54, 0], function () { S.limb([0.255 * k, 1.57, 0], [0.31 * k, 1.18, 0.02], 0.066, 0.048, suit); });
      S.part("caller.fore" + s, [0.31 * k, 1.19, 0.02], function () { S.limb([0.31 * k, 1.20, 0.02], [0.32 * k, 0.86, 0], 0.048, 0.036, suit); S.limb([0.32 * k, 0.87, 0], [0.32 * k, 0.76, 0], 0.036, 0.034, white); for (i = -1; i < 2; i++) m.face([[0.32 * k + 0.02 * i - 0.011, 0.77, 0], [0.32 * k + 0.02 * i + 0.011, 0.77, 0], [0.32 * k + 0.03 * i, 0.60, -0.02]], white, { thin: 0.3 }); });
    });
    S.part("caller.ring", [0, 2.36, 0], function () { both(function (s, k) { [0.30, 0.46, 0.62].forEach(function (r) { for (i = -2; i < 2; i++) { var a = i * 0.30, b = (i + 1) * 0.30; m.face([[(0.36 + r * Math.cos(a)) * k, 2.36 + r * Math.sin(a), 0], [(0.36 + r * Math.cos(b)) * k, 2.36 + r * Math.sin(b), 0], [(0.36 + (r + 0.035) * Math.cos(b)) * k, 2.36 + (r + 0.035) * Math.sin(b), 0], [(0.36 + (r + 0.035) * Math.cos(a)) * k, 2.36 + (r + 0.035) * Math.sin(a), 0]], ink, { plain: true }); } }); }); });
    var stone = rgb("#8e8a7f"), iron = rgb("#323d36"), moss = rgb("#5e6e41"), ivy = rgb("#50693f"), grass = rgb("#6c8748"), bloom = rgb("#ebe5d6"), lilac = rgb("#b3a9c2"), twig = rgb("#6a5a46"), egg = rgb("#c4d0cc"), plume = rgb("#6e6659"), breast = rgb("#b9ab95"), verd = rgb("#5d8376"), glass = rgb("#dfe3dc"), G = few ? 6 : 8;
    function oct(y, w, d, k) { var p = []; for (var j = 0; j < G; j++) { var a = (j + 0.5) / G * 6.28318; p.push([w * k * Math.cos(a), y, d * k * Math.sin(a)]); } return p; }
    function leaf(p, tip, w, col) { var c_ = mix(p, tip, 0.45); m.face([p, [c_[0] + w[0], c_[1] + w[1], c_[2] + w[2]], tip], col, { thin: 0.5 }); m.face([p, tip, [c_[0] - w[0], c_[1] - w[1], c_[2] - w[2]]], tint(col, 0.86), { thin: 0.5 }); }
    function vine(a, b, n, k, face) {
      var i_, p, s, w;
      for (i_ = 0; i_ < n; i_++) {
        p = mix(a, b, (i_ + 0.5) / n); s = i_ % 2 ? 1 : -1; p = [p[0] + face[0], p[1] + face[1], p[2] + face[2]];
        w = [0.07 * s * k, 0, 0.04]; leaf(p, [p[0] + (0.17 * s + face[0] * 0.8) * k, p[1] - 0.20, p[2] + face[2] * 0.8 - 0.03 * s], w, tint(ivy, i_ % 3 ? 1 : 1.2));
      }
      blade(m, [a[0] + face[0], a[1], a[2] + face[2]], [b[0] + face[0], b[1], b[2] + face[2]], 0.012, 0.010, tint(ivy, 0.7), 0.5);
    }
    function flower(p, r, col, up) {
      var u = Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = [up[1] * u[2] - up[2] * u[1], up[2] * u[0] - up[0] * u[2], up[0] * u[1] - up[1] * u[0]], l = Math.hypot(s[0], s[1], s[2]), v, P = [], j;
      s = s.map(function (x) { return x / l; }); v = [up[1] * s[2] - up[2] * s[1], up[2] * s[0] - up[0] * s[2], up[0] * s[1] - up[1] * s[0]];
      for (j = 0; j < 5; j++) { var a = j / 5 * 6.28318; P.push([p[0] + r * (Math.cos(a) * s[0] + Math.sin(a) * v[0]), p[1] + r * (Math.cos(a) * s[1] + Math.sin(a) * v[1]), p[2] + r * (Math.cos(a) * s[2] + Math.sin(a) * v[2])]); }
      m.face(P, col, { thin: 0.6, plain: true });
      if (!few) m.face([mix(P[0], p, 0.75), mix(P[2], p, 0.75), mix(P[4], p, 0.75)].map(function (q) { return [q[0] + up[0] * 0.006, q[1] + up[1] * 0.006, q[2] + up[2] * 0.006]; }), ink, { plain: true });
    }
    S.part("algo.body", [0, 1.62, 0], function () {
      var R = [oct(1.40, 0.50, 0.36, 1), oct(2.00, 0.62, 0.42, 1), oct(2.10, 0.62, 0.42, 1.06), oct(2.98, 0.82, 0.46, 1), oct(3.10, 0.82, 0.46, 1.05), oct(3.34, 0.50, 0.32, 1)];
      S.rings(R, [stone, iron, tint(stone, 1.06), iron, tint(stone, 1.1)], { low: true, high: true, alt: 0.08 });
      flat([[-0.17, 2.43, -0.445], [0.17, 2.43, -0.445], [0.17, 2.52, -0.448], [-0.17, 2.52, -0.448]], ink, [0, 2.5, 9]);
      [-1, 1].forEach(function (f) {
        var z = f * 0.43, o = [0, 2.4, -9 * f];
        [1.70, 2.38, 2.66].forEach(function (y, i) { var w = y < 2 ? 0.50 : 0.62 + 0.11 * (y - 2.1); flat([[-w, y, z + f * 0.006], [w, y, z + f * 0.006], [w, y + 0.018, z + f * 0.006], [-w, y + 0.018, z + f * 0.006]], tint(stone, 0.55), o); if (!few || i === 1) { var x = [0.18, -0.24, 0.06][i]; flat([[x, y + 0.02, z + f * 0.006], [x + 0.018, y + 0.02, z + f * 0.006], [x + 0.018, y + 0.27, z + f * 0.006], [x, y + 0.27, z + f * 0.006]], tint(stone, 0.55), o); } });
        flat([[-0.50, 1.42, z * 0.95 + f * 0.012], [-0.08, 1.42, z * 0.95 + f * 0.012], [-0.18, 1.58, z + f * 0.010], [-0.46, 1.74, z + f * 0.010]], tint(moss, 0.92), o);
        flat([[0.22, 2.11, z + f * 0.03], [0.66, 2.11, z + f * 0.03], [0.58, 2.34, z + f * 0.012], [0.34, 2.24, z + f * 0.012]], moss, o);
      });
      both(function (s, k) {
        var A = R[4], B = R[5], j, n = 0;
        for (j = 0; j < G; j++) { var x = (A[j][0] + A[(j + 1) % G][0]) / 2; if (x * k < 0.3) continue; n++; m.face([A[j], A[(j + 1) % G], B[(j + 1) % G], B[j]].map(function (p) { return [p[0] * 1.03, p[1] + 0.025, p[2] * 1.03]; }), tint(moss, n % 2 ? 1 : 0.9), { out: [0, 2.6, 0], thin: 0.3 }); }
        S.slab(0.80 * k - 0.15, 0.80 * k + 0.15, 2.92, 3.18, -0.17, 0.17, tint(stone, 0.96));
        flat([[0.80 * k - 0.17, 3.195, -0.19], [0.80 * k + 0.17, 3.195, -0.19], [0.80 * k + 0.17, 3.20, 0.19], [0.80 * k - 0.17, 3.195, 0.19]], moss, [0.8 * k, 2, 0]);
        for (j = 0; j < (few ? 2 : 4); j++) { var z = -0.15 + 0.1 * j, x0 = 0.97 * k; m.face([[x0, 3.19, z - 0.04], [x0, 3.19, z + 0.04], [x0 + 0.02 * k, 3.02 - 0.05 * (j % 2), z]], tint(moss, 0.85), { thin: 0.4, plain: true }); }
        flower([0.74 * k, 3.215, -0.06], 0.075, k > 0 ? bloom : lilac, [0, 1, 0]);
      });
      flower([0.50, 3.29, -0.18], 0.06, bloom, [0.5, 0.86, -0.1]); flower([-0.30, 1.50, -0.455], 0.05, lilac, [0, 0.2, -0.98]);
      var nx = -0.58, ny = 3.25, nz = 0.10, j, a, b;
      for (j = 0; j < 7; j++) { a = j / 7 * 6.28318; b = (j + 1) / 7 * 6.28318; m.face([[nx + 0.12 * Math.cos(a), ny, nz + 0.11 * Math.sin(a)], [nx + 0.12 * Math.cos(b), ny, nz + 0.11 * Math.sin(b)], [nx + 0.17 * Math.cos(b), ny + 0.10, nz + 0.15 * Math.sin(b)], [nx + 0.17 * Math.cos(a), ny + 0.10, nz + 0.15 * Math.sin(a)]], tint(twig, j % 2 ? 0.85 : 1.05), { out: [nx, ny + 0.05, nz], thin: 0.5 }); }
      m.face(ring(nx, ny + 0.03, nz, 0.12, 7, 0), tint(twig, 0.6), { out: [nx, ny - 1, nz] });
      [[-0.04, 0.02], [0.05, -0.02]].forEach(function (e) { m.face([[nx + e[0] - 0.035, ny + 0.06, nz + e[1]], [nx + e[0], ny + 0.06, nz + e[1] - 0.028], [nx + e[0] + 0.035, ny + 0.065, nz + e[1]], [nx + e[0], ny + 0.11, nz + e[1] + 0.01]], egg, { plain: true, thin: 0.2 }); });
      var T = [[0, 2.47, -0.45], [0.02, 2.18, -0.55], [-0.03, 1.84, -0.51], [0.03, 1.46, -0.42], [0.01, 0.95, -0.24], [0, 0.42, -0.05], [0, 0.03, 0.16]];
      for (j = 0; j < T.length - 1; j++) {
        m.face([[T[j][0] - 0.045, T[j][1], T[j][2]], [T[j][0] + 0.045, T[j][1], T[j][2]], [T[j + 1][0] + 0.045, T[j + 1][1], T[j + 1][2]], [T[j + 1][0] - 0.045, T[j + 1][1], T[j + 1][2]]], tint(white, j % 2 ? 0.92 : 1), { thin: 0.7, out: [0, T[j][1], 9] });
        if (!few || j % 2) { var p = mix(T[j], T[j + 1], 0.5); m.face([[p[0] - 0.025, p[1], p[2] - 0.004], [p[0] + 0.015, p[1], p[2] - 0.004], [p[0] + 0.015, p[1] + 0.02, p[2] - 0.004], [p[0] - 0.025, p[1] + 0.02, p[2] - 0.004]], ink, { plain: true }); }
      }
    });
    S.part("algo.head", [0, 3.36, 0], function () {
      var j, a, n = few ? 5 : 7, U = [[0.46, 3.46], [0.46, 3.98], [0.41, 4.24]];
      S.tube([[3.30, 0.46, 0.46], [3.46, 0.50, 0.50]], verd, G, { open: true });
      S.slab(-0.20, 0.20, 3.46, 3.66, -0.14, 0.14, tint(verd, 0.8)); S.limb([0, 3.66, 0], [0, 3.80, 0], 0.04, 0.04, tint(verd, 0.7));
      disc(0, 3.93, -0.03, 0.14, few ? 6 : 8, bone); disc(0, 3.93, -0.035, 0.04, 5, ink); flat([[0.12, 3.69, -0.03], [0.17, 3.69, -0.03], [0.17, 3.48, -0.05], [0.12, 3.48, -0.05]], white, [0, 3.5, 9]);
      for (j = 0; j < n; j++) {
        a = (j + 0.25) / n * 6.28318;
        for (var i_ = 0; i_ < U.length - 1; i_++) m.face([U[i_], U[i_], U[i_ + 1], U[i_ + 1]].map(function (u, k) { var b = a + (k === 0 || k === 3 ? -0.07 : 0.07); return [u[0] * Math.cos(b), u[1], u[0] * Math.sin(b)]; }), glass, { thin: 0.9, glow: 0.12, out: [0, 3.8, 0] });
      }
      S.rings([oct(4.24, 0.41, 0.41, 1), oct(4.44, 0.28, 0.28, 1), oct(4.55, 0.09, 0.09, 1)], glass, { high: true, thin: 0.9 });
      m.face([[-0.04, 4.55, -0.04], [0.04, 4.55, -0.04], [0, 4.66, 0]], tint(verd, 0.8), { thin: 0.2 }); m.face([[0.04, 4.55, -0.04], [0.04, 4.55, 0.04], [0, 4.66, 0]], tint(verd, 0.65), { thin: 0.2 }); m.face([[0.04, 4.55, 0.04], [-0.04, 4.55, 0.04], [0, 4.66, 0]], tint(verd, 0.8), { thin: 0.2 }); m.face([[-0.04, 4.55, 0.04], [-0.04, 4.55, -0.04], [0, 4.66, 0]], tint(verd, 0.65), { thin: 0.2 });
    });
    S.part("algo.trail", [0, 0.03, 0.16], function () {
      var L = [[0, 0.16], [0.07, 0.85], [-0.05, 1.55], [0.09, 2.30], [-0.02, 3.05], [0.06, 3.70], [-0.04, 4.20]], j, p;
      for (j = 0; j < L.length - 1; j++) {
        m.face([[L[j][0] - 0.045, 0.03, L[j][1]], [L[j][0] + 0.045, 0.03, L[j][1]], [L[j + 1][0] + 0.045, 0.03, L[j + 1][1]], [L[j + 1][0] - 0.045, 0.03, L[j + 1][1]]], tint(white, j % 2 ? 0.9 : 0.97), { thin: 0.5, out: [0, -9, L[j][1]] });
        p = [(L[j][0] + L[j + 1][0]) / 2, 0.035, (L[j][1] + L[j + 1][1]) / 2];
        if (!few || j % 2) m.face([[p[0] - 0.025, p[1], p[2] - 0.01], [p[0] + 0.018, p[1], p[2] - 0.01], [p[0] + 0.018, p[1], p[2] + 0.012], [p[0] - 0.025, p[1], p[2] + 0.012]], ink, { plain: true });
        if (j) { blade(m, [L[j][0] + 0.01, 0.02, L[j][1]], [L[j][0] - 0.05, 0.22, L[j][1] - 0.05], 0.018, 0.004, tint(grass, 1.05), 0.6); if (!few) blade(m, [L[j][0] + 0.02, 0.02, L[j][1] + 0.03], [L[j][0] + 0.08, 0.17, L[j][1] + 0.06], 0.015, 0.004, tint(grass, 0.9), -0.6); }
      }
    });
    both(function (s, k) {
      S.part("algo.thigh" + s, [0.40 * k, 1.62, 0], function () { S.limb([0.40 * k, 1.66, 0], [0.40 * k, 0.86, 0], 0.17, 0.15, iron); });
      S.part("algo.shin" + s, [0.40 * k, 0.86, 0], function () { S.limb([0.40 * k, 0.90, 0], [0.40 * k, 0.18, 0], 0.15, 0.13, tint(iron, 1.12)); });
      S.part("algo.foot" + s, [0.40 * k, 0.18, 0], function () {
        S.slab(0.40 * k - 0.23, 0.40 * k + 0.23, 0, 0.22, -0.46, 0.26, stone);
        m.face([[0.40 * k - 0.20, 0.225, -0.42], [0.40 * k + 0.02, 0.225, -0.44], [0.40 * k - 0.06, 0.225, -0.18]], moss, { out: [0, 0, -0.1], thin: 0.3 });
      });
      S.part("algo.arm" + s, [0.80 * k, 3.02, 0], function () { S.limb([0.82 * k, 3.00, 0], [0.90 * k, 2.02, 0.02], 0.13, 0.11, iron); vine([0.84 * k, 2.95, 0.02], [0.90 * k, 2.08, 0.02], few ? 2 : 4, k, [0.04 * k, 0, -0.12]); });
      S.part("algo.fore" + s, [0.90 * k, 2.02, 0.02], function () {
        S.limb([0.90 * k, 2.06, 0.02], [0.92 * k, 1.02, -0.04], 0.11, 0.09, tint(iron, 1.1)); vine([0.91 * k, 1.98, -0.02], [0.92 * k, 1.20, -0.05], few ? 1 : 3, k, [0.05 * k, 0, -0.10]);
        S.slab(0.92 * k - 0.09, 0.92 * k + 0.09, 0.80, 1.04, -0.15, 0.05, tint(stone, 0.9));
        [-0.04, 0.06].forEach(function (z) { m.face([[0.92 * k - 0.07, 0.81, z - 0.03], [0.92 * k + 0.07, 0.81, z - 0.03], [0.92 * k + 0.05, 0.62, z - 0.05], [0.92 * k - 0.05, 0.62, z - 0.05]], tint(stone, 0.8), { out: [0.92 * k, 0.8, 9], thin: 0.2 }); });
        if (k > 0) flower([0.99, 1.62, -0.12], 0.055, lilac, [0.5, 0, -0.86]);
      });
    });
    S.part("algo.birds", [0, 3.7, 0], function () {
      [[-0.58, 3.37, 0.10, 0.4], [0.78, 3.205, 0.02, -1.2]].forEach(function (b) {
        var x = b[0], y = b[1], z = b[2], c_ = Math.cos(b[3]), s_ = Math.sin(b[3]);
        function at(u, v, w) { return [x + u * c_ - w * s_, y + v, z + u * s_ + w * c_]; }
        m.face([at(0, 0.02, -0.09), at(0.045, 0.07, 0), at(0, 0.11, 0.02), at(-0.045, 0.07, 0)], plume, { thin: 0.4 });
        m.face([at(0, 0.02, -0.09), at(0.04, 0.06, 0), at(0, 0.0, 0.05), at(-0.04, 0.06, 0)], breast, { thin: 0.4 });
        m.face([at(0, 0.09, -0.10), at(0.025, 0.12, -0.08), at(0, 0.145, -0.07), at(-0.025, 0.12, -0.08)], tint(plume, 0.9), { thin: 0.3 });
        m.face([at(0, 0.115, -0.13), at(0.008, 0.12, -0.10), at(-0.008, 0.12, -0.10)], ink, { plain: true });
        m.face([at(0, 0.09, 0.02), at(0.02, 0.08, 0.13), at(-0.02, 0.08, 0.13)], tint(plume, 0.8), { thin: 0.3 });
      });
    });
    tag(null, [m]);
    return S.parts;
  }
  function beastPose(k_, P, q) {
    var up = [0, 1, 0], X = [1, 0, 0], O = [0, 0, 1], t = q.t + q.hand * 3.1 + q.home[0], L = [], g = q.go, w = Math.sin(q.step * 6.28318), who = q.who, tall = Math.max(0.02, q.tall), wide = 0.3 + 0.7 * tall, y = q.y + q.soft, lie = q.lies, a = q.act, M, A, H, i;
    function put(name, m) { L.push([P[who + "." + name], m]); }
    function on(m, name, ax, r) { return k_.mMul(m, k_.mTurn(ax, r, P[who + "." + name].at)); }
    function base(up_, tip) { var B = k_.mMul(k_.mPut(q.x, y + up_, q.z, wide * q.size, tall * q.size, wide * q.size), k_.mTurn(up, -q.turn, [0, 0, 0])); return tip ? k_.mMul(B, k_.mTurn(X, tip, [0, 0, 0])) : B; }
    if (who === "shark") {
      M = k_.mMul(base(0.12 + 0.05 * Math.sin(t * 1.3) + 0.36 * a, 0.30 * a), k_.mTurn(O, 0.10 * Math.sin(t * 0.9) - q.lean * 0.5, [0, 0, 0]));
      put("body", M); put("jaw", on(M, "jaw", X, -0.10 - 0.62 * a)); put("tie", on(on(M, "tie", up, 0.16 * Math.sin(t * 2.3)), "tie", O, 0.05 * Math.sin(t * 3.1))); put("tail", on(M, "tail", up, (0.22 + 0.3 * a) * Math.sin(t * (3 + 9 * a) + q.step * 6)));
    } else if (who === "quant") {
      var ang = 0.09 + 0.60 * a, n = Math.floor(t * 0.9), tilt = (dice(n, 3, 5) - 0.5) * 0.9, way = q.hand;
      M = base(1.13 * (Math.cos(ang) - 1), 0); H = k_.mMul(M, k_.mTurn(X, -0.16 * a, P["quant.body"].at));
      put("body", H); A = on(on(H, "head", up, q.look), "head", O, tilt); put("head", A); put("tape", on(A, "tape", X, 0.12 * Math.sin(t * 2.7) + 0.35 * a));
      put("legR", on(M, "legR", X, ang * way)); put("legL", on(M, "legL", X, -ang * way));
      A = on(on(H, "armR", O, 0.12), "armR", X, 0.25 + 1.25 * q.aims); put("armR", A); put("foreR", on(A, "foreR", X, 1.35 - 1.25 * q.aims)); A = on(on(H, "armL", O, -0.12), "armL", X, 0.25 - 0.4 * a); put("armL", A); put("foreL", on(A, "foreL", X, 1.45));
    } else if (who === "seller") {
      M = k_.mMul(base(0.03 * Math.sin(t * 1.1), 0), k_.mTurn(O, 0.035 * Math.sin(t * 0.7) + 0.03 * w * g, [0, 0, 0]));
      put("body", M); put("head", on(on(on(M, "head", up, q.look), "head", X, -0.10 + 0.05 * Math.sin(t * 0.6)), "head", O, 0.10 * Math.sin(t * 0.43))); put("glass", on(M, "glass", O, 0.05 * Math.sin(t * 0.9)));
    } else if (who === "zombie") {
      M = k_.mMul(base(0.20 * lie, -1.50 * lie), k_.mTurn(O, 0.10 * w * g, [0, 0, 0])); H = on(M, "body", X, -0.12 + 0.03 * Math.sin(t * 1.2));
      put("body", H); put("head", on(on(on(H, "head", up, q.look * 0.6), "head", O, 0.34 * q.hand + 0.12 * Math.sin(t * 0.8)), "head", X, -0.20 * (1 - a) + 0.45 * lie));
      put("legR", on(M, "legR", X, 0.42 * w * g)); put("legL", on(M, "legL", X, -0.42 * w * g + 0.05));
      A = on(H, "armR", X, 0.80 + 0.12 * Math.sin(t * 1.9) + 0.9 * a * (1 - lie) + 2.2 * lie); put("armR", A); put("foreR", on(A, "foreR", X, (0.45 - 0.3 * a + 0.2 * Math.sin(t * 2.6)) * (1 - 0.8 * lie)));
      A = on(H, "armL", X, 0.10 + 0.10 * w * g + 1.3 * a * q.empty * (1 - lie) + 3.2 * lie); put("armL", A); A = on(A, "foreL", X, 0.10); put("foreL", A); if (!q.empty) put("case", on(A, "case", X, -0.15 - 0.10 * w * g));
    } else if (who === "algo") {
      var sp = (0.20 + 0.10 * q.rush) * w * g, cs = Math.cos(q.step * 6.28318), kn = [0.55 * g * Math.max(0, cs), 0.55 * g * Math.max(0, -cs)], T_ = q.tends, sw = ease(q.swing), fl = q.fly;
      M = base(-1.62 * (1 - Math.cos(sp)), 0); H = on(on(M, "body", X, -0.04 * g - 0.10 * q.rush + 0.12 * a), "body", O, 0.02 * w * g);
      put("body", H); put("head", on(on(H, "head", up, 0.12 * Math.sin(t * 0.37) * (1 - a) * (1 - T_)), "head", X, 0.05 * Math.sin(t * 0.8) - 0.10 * T_));
      ["R", "L"].forEach(function (s, j) { var an = j ? -sp : sp, T = on(M, "thigh" + s, X, an), S_ = on(T, "shin" + s, X, -kn[j]); put("thigh" + s, T); put("shin" + s, S_); put("foot" + s, on(S_, "foot" + s, X, kn[j] - an)); });
      A = on(on(on(H, "armR", up, 2.1 * sw), "armR", O, 1.25 * Math.max(a, sw)), "armR", X, -0.9 * sp - 0.35 * a * (1 - sw) + T_ * ((q.lift || 1.30) + 0.08 * Math.sin(t * 3.1)));
      put("armR", A); put("foreR", on(on(A, "foreR", up, 0.10 * T_ * Math.sin(t * 2.2)), "foreR", X, 0.14 + 0.55 * T_ * (q.lift > 2 ? 0.2 : 1) + (1.4 * clamp((2.8 - (q.room || 2.8)) / 1.5, 0, 1) - 0.12) * Math.max(a, sw)));
      A = on(on(H, "armL", O, -0.30 * a - 0.12 * sw), "armL", X, 0.9 * sp + 0.25 * T_); put("armL", A); put("foreL", on(A, "foreL", X, 0.16 + 0.20 * a));
      put("trail", on(base(0, 0), "trail", X, q.tilt || 0));
      put("birds", fl > 0.001 ? on(k_.mMul(H, k_.mPut(0, 1.3 * fl + 0.05 * Math.sin(t * 17) * fl, 0, 1)), "birds", up, q.orbit) : T_ > 0.5 ? k_.mMul(H, k_.mPut(0, 0.03 * Math.max(0, Math.sin(t * 7)), 0, 1)) : H);
    } else {
      M = base(0.02 * Math.abs(w) * g, 0); H = on(M, "body", X, -0.10 * g - 0.10 * a); i = q.rings ? 0.09 * Math.sin(t * 70) : 0;
      put("body", H); A = on(on(H, "head", up, q.look), "head", O, i); put("head", A); put("cord", on(A, "cord", X, 0.12 * Math.sin(t * 2.2) - 0.2 * g)); if (q.rings) put("ring", k_.mMul(A, k_.mPut(0, 0, 0, 1)));
      put("legR", on(M, "legR", X, 0.52 * w * g)); put("legL", on(M, "legL", X, -0.52 * w * g));
      A = on(H, "armR", X, 0.25 - 0.4 * w * g + 1.3 * a); put("armR", A); put("foreR", on(A, "foreR", X, 0.7 - 0.65 * a)); A = on(H, "armL", X, 0.15 + 0.4 * w * g); put("armL", A); put("foreL", on(A, "foreL", X, 0.5));
    }
    return L;
  }

  var HUNGER = { bites: 3, lasts: 1800, drain: 60, slow: 0.75, regrow: 1200, reach: 1.9, most: 2 };
  function hunger() { return { fed: HUNGER.bites, sand: 0 }; }
  function appetite(F, dt) { F.fed = Math.max(0, F.fed - dt * HUNGER.bites / HUNGER.lasts); if (F.fed < 1e-9) F.fed = 0; return F; }
  function starve(F, H, dt) {
    if (F.fed > 0 || H.now < 1) { F.sand = 0; return false; }
    F.sand += dt / HUNGER.drain;
    if (F.sand < 1) return false;
    F.sand = 0; H.left = H.now -= 1; H.pinch = (H.pinch || 0) + 1;
    return true;
  }
  function relieve(H) {
    var n = H.pinch || 0;
    H.pinch = 0;
    if (n) { H.left = H.now + n >= H.most ? Infinity : H.now + n; H.now = Math.min(H.left, H.most); }
    return H;
  }
  function bite(F, H) { F.fed = Math.min(HUNGER.bites, F.fed + 1); F.sand = 0; relieve(H); return F; }
  function sated(F) { return F.fed > HUNGER.bites - 0.02; }
  var PLANTS = {
    kelp: { name: "Kelp", low: 0.02, high: 0.32, coast: [0.4, 3.5], n: 2, size: 1.25, wide: 1.2, tall: 0.3, says: "Seaweed the tide threw up: long brown fronds on the sand. Kelp like it is dried and eaten, as kombu is." },
    samphire: { name: "Samphire", low: 0.04, high: 0.45, coast: [0.4, 4], n: 2, size: 1.8, wide: 0.6, tall: 0.65, says: "Glasswort: jointed green stems where the tide reaches. Salty and crisp, raw or steamed." },
    purslane: { name: "Sea purslane", low: 0.15, high: 1.1, coast: [1.5, 7], n: 2, size: 1.7, wide: 0.75, tall: 0.7, says: "A low silvery shrub of the salt marsh. Its thick leaves taste of the sea." },
    kale: { name: "Sea kale", low: 0.2, high: 1.2, coast: [1.5, 8], n: 2, size: 1.45, wide: 0.75, tall: 0.85, says: "Wide grey-blue leaves on the shingle. Its young shoots are eaten like asparagus." },
    buckthorn: { name: "Sea buckthorn", low: 0.35, high: 9, coast: [5, 99], n: 1, size: 1.15, wide: 0.9, tall: 1.8, bush: true, says: "A thorny bush of the dunes, with narrow silver leaves and sour orange berries." },
    plum: { name: "Beach plum", low: 0.35, high: 9, coast: [5, 99], n: 1, size: 1.15, wide: 0.9, tall: 1.5, bush: true, says: "A low, wiry bush of the dunes. Its small dusky plums ripen at the end of summer." }
  };
  function herb(m, kind, x, y, z, k, a, few, ground) {
    var P = PLANTS[kind], t = a * 6.2832, co = Math.cos(t), si = Math.sin(t), s = P.size * (P.bush ? 1 : 0.3 + 0.7 * k), rnd = seeded(Math.round(a * 1e6) + 5), down = [x, y - 1, z], i, j, q, r, h, g, p, w, n;
    function at(dx, dy, dz) { return [x + (dx * co - dz * si) * s, y + dy * s, z + (dx * si + dz * co) * s]; }
    function c_(hex, f) { return tint(rgb(hex), f || 1); }
    function leaf(b, tip, wide, col) {
      var dx = tip[0] - b[0], dz = tip[2] - b[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * wide, nz = dx / l * wide, mid = mix(b, tip, 0.45);
      m.face([b, [mid[0] + nx, mid[1] + wide * 0.25, mid[2] + nz], tip], col, { out: down, thin: 0.5 });
      m.face([b, tip, [mid[0] - nx, mid[1] + wide * 0.25, mid[2] - nz]], tint(col, 0.86), { out: down, thin: 0.5 });
    }
    function gem(c, rr, col) { m.face([[c[0] - rr, c[1], c[2]], [c[0], c[1] - rr, c[2] + rr * 0.4], [c[0] + rr, c[1], c[2]], [c[0], c[1] + rr, c[2] - rr * 0.4]], col, { plain: true, thin: 0.2 }); }
    if (kind === "kelp") {
      if (k < 1) return;
      var lay = function (px, pz) { return (ground ? Math.max(ground(px, pz), y - 0.3) : y) + 0.025; };
      m.face(ring(x, lay(x, z) + 0.01, z, 0.09 * s, 5, t), c_("#453d26"), { out: down });
      for (i = 0; i < (few ? 2 : 3); i++) {
        var was = [x, 0, z], wn = [0, 0], len = (0.8 + 0.6 * rnd()) * s;
        q = t + (i - 1) * 0.55 + 0.25 * (rnd() - 0.5); w = (0.07 + 0.03 * rnd()) * s; n = few ? 3 : 4;
        for (j = 1; j <= n; j++) {
          var f = j / n, d = q + 0.45 * Math.sin(f * 4.5 + i * 2.1), to = [was[0] + Math.cos(d) * len / n, 0, was[2] + Math.sin(d) * len / n], ww = w * (j === 1 ? 0.5 : 1.15 - 0.45 * f), nn = [-Math.sin(d) * ww, Math.cos(d) * ww];
          m.face([[was[0] + wn[0], lay(was[0], was[2]), was[2] + wn[1]], [to[0] + nn[0], lay(to[0], to[2]), to[2] + nn[1]], [to[0] - nn[0], lay(to[0], to[2]), to[2] - nn[1]], [was[0] - wn[0], lay(was[0], was[2]), was[2] - wn[1]]], c_(j % 2 ? "#4f4629" : "#5f5531"), { out: down, thin: 0.4 });
          if (j === 2 && !few) gem([to[0], lay(to[0], to[2]) + 0.04, to[2]], 0.045, c_("#6a5d35"));
          was = to; wn = nn;
        }
      }
      return;
    }
    if (kind === "samphire") {
      n = few ? 5 : 8;
      for (i = 0; i < n; i++) {
        q = i / n * 6.2832 + 0.6 * rnd(); r = 0.02 + 0.08 * rnd(); h = 0.18 + 0.14 * rnd(); w = 0.03 + 0.05 * rnd();
        var b0 = at(Math.cos(q) * r, 0, Math.sin(q) * r), b1 = at(Math.cos(q) * (r + w * 0.5), h * 0.55, Math.sin(q) * (r + w * 0.5)), b2 = at(Math.cos(q) * (r + w), h, Math.sin(q) * (r + w));
        blade(m, b0, b1, 0.018 * s, 0.016 * s, c_("#5c8738", 0.94 + 0.12 * rnd()), rnd() * 2 - 1);
        blade(m, b1, b2, 0.016 * s, 0.004, c_("#72993f"), rnd() * 2 - 1);
        if (!few || i % 2) { g = q + (rnd() < 0.5 ? 1.3 : -1.3); blade(m, b1, at(Math.cos(q) * r + Math.cos(g) * 0.07, h * 0.8, Math.sin(q) * r + Math.sin(g) * 0.07), 0.013 * s, 0.004, c_("#72993f", 1.06), rnd() * 2 - 1); }
      }
      return;
    }
    if (kind === "kale") {
      n = few ? 5 : 7;
      for (i = 0; i < n; i++) {
        q = i / n * 6.2832 + 0.4 * rnd(); r = 0.27 + 0.12 * rnd(); h = 0.08 + 0.13 * rnd(); w = 0.10 + 0.04 * rnd();
        leaf(at(0, 0.04, 0), at(Math.cos(q) * r, h, Math.sin(q) * r), w * s, c_("#6c8d89", 0.94 + 0.12 * rnd()));
        if (!few) leaf(at(Math.cos(q) * r * 0.55, h * 0.8 + 0.03, Math.sin(q) * r * 0.55), at(Math.cos(q + 0.3) * r * 1.05, h + 0.05, Math.sin(q + 0.3) * r * 1.05), w * 0.6 * s, c_("#84a29c"));
      }
      if (k >= 1) for (i = 0; i < (few ? 2 : 3); i++) {
        g = i * 2.1 + rnd(); p = at(Math.cos(g) * 0.07, 0.38 + 0.12 * rnd(), Math.sin(g) * 0.07);
        blade(m, at(0, 0.04, 0), p, 0.014 * s, 0.006, c_("#6e8b5a"), rnd() * 2 - 1);
        m.face(ring(p[0], p[1], p[2], 0.06 * s, 5, rnd() * 6), c_("#f0e9d5"), { out: down, thin: 0.3 });
      }
      return;
    }
    if (kind === "purslane") {
      for (i = 0; i < (few ? 8 : 14); i++) {
        q = i * 2.4 + rnd(); r = 0.03 + 0.22 * Math.sqrt(rnd()); h = 0.08 + 0.24 * (1 - r / 0.26) * (0.7 + 0.3 * rnd()); p = at(Math.cos(q) * r, h, Math.sin(q) * r);
        if (i % 3 === 0) blade(m, at(Math.cos(q) * r * 0.3, 0, Math.sin(q) * r * 0.3), p, 0.014 * s, 0.005, c_("#5f533f"), rnd() * 2 - 1);
        leaf(p, at(Math.cos(q) * (r + 0.1), h + 0.04, Math.sin(q) * (r + 0.1)), 0.05 * s, c_("#6f8257", 0.92 + 0.16 * rnd()));
      }
      return;
    }
    var plum = kind === "plum", wood = c_(plum ? "#4c3d31" : "#5a4836"), fruit = c_(plum ? "#4a3558" : "#c27532"), green = plum ? "#4f683d" : "#86967f";
    n = few ? 3 : 5;
    for (i = 0; i < n; i++) {
      q = i / n * 6.2832 + 0.7 * rnd(); h = (plum ? 0.75 : 0.95) + 0.4 * rnd(); w = 0.32 + 0.22 * rnd();
      var mid = at(Math.cos(q) * w * 0.35, h * 0.45, Math.sin(q) * w * 0.35), top = at(Math.cos(q) * w, h, Math.sin(q) * w);
      blade(m, at(0, -0.05, 0), mid, 0.04, 0.03, wood, rnd() * 2 - 1);
      blade(m, mid, top, 0.03, 0.006, wood, rnd() * 2 - 1);
      for (j = 0; j < (few ? 3 : 4); j++) {
        p = mix(mid, top, 0.05 + 0.27 * j); g = q + (j % 2 ? 1 : -1) * (0.7 + 0.5 * rnd());
        if (plum) leaf(p, [p[0] + Math.cos(g) * 0.2 * s, p[1] + 0.07, p[2] + Math.sin(g) * 0.2 * s], 0.065 * s, c_(green, 0.92 + 0.14 * rnd()));
        else [0.35, -0.35].forEach(function (o) { m.face([p, [p[0] + Math.cos(g + o) * 0.26 * s, p[1] + 0.11, p[2] + Math.sin(g + o) * 0.26 * s], [p[0] + Math.cos(g + o + 0.3) * 0.06, p[1] + 0.03, p[2] + Math.sin(g + o + 0.3) * 0.06]], c_(green, 0.9 + 0.16 * rnd()), { out: down, thin: 0.5 }); });
        if (k >= 1 && j % 2 === 1) [0, 1].forEach(function (e) { gem([p[0] + Math.cos(g + 2 + e) * 0.035, p[1] - 0.02 - 0.03 * e, p[2] + Math.sin(g + 2 + e) * 0.035], plum ? 0.045 : 0.032, fruit); });
      }
    }
  }

  var PITCH = { sees: 9, by: 2.4, room: 1.7, v: 1.3, stroll: 0.45, comes: 9, stays: 40, leaves: 7, rest: 25, r: 0.4 };
  var HAWKS = { nine: [1.16, 0.94, 0], hush: [0.96, 1.10, 1], all: [1.0, 1.0, 2], door: [1.08, 1.03, 3] };
  function peddlers(m, few) {
    var S = sewer(m), N = few ? 7 : 9, ink = rgb("#27231f"), bone = rgb("#e6ddca"), sackcloth = rgb("#968c7b"), rope = rgb("#6f6759"), skin = [rgb("#d9b89a"), rgb("#e6d2bd"), rgb("#8f6b52"), rgb("#c49a78")], i;
    var LOOK = { nine: ["#6d745f", "#544c42", "#3b342e"], hush: ["#474a55", "#33353d", "#24252b"], all: ["#6b5a70", "#50545a", "#3a3230"], door: ["#4f6668", "#5d5148", "#2f2a27"] };
    function flat(p, col, from) { m.face(p, col, { out: from || [0, 1, 9], thin: 0.4 }); }
    function eyes_(z, y, w) { [-1, 1].forEach(function (k) { flat([[0.045 * k - w, y, z], [0.045 * k + w, y, z], [0.045 * k + w * 0.8, y + w * 1.5, z], [0.045 * k - w * 0.8, y + w * 1.5, z]], ink); }); }
    function nose(c, l) { m.face([[-0.022, 1.545, -0.125], [0.022, 1.545, -0.125], [0, 1.535, -0.125 - l]], tint(c, 0.8), {}); m.face([[-0.022, 1.545, -0.125], [0, 1.535, -0.125 - l], [0, 1.61, -0.125]], c, { out: [0.2, 1.5, 0] }); m.face([[0.022, 1.545, -0.125], [0, 1.535, -0.125 - l], [0, 1.61, -0.125]], tint(c, 0.9), { out: [-0.2, 1.5, 0] }); }
    function hat(y, x, r, h_, col) { var A = ring(x, y, 0, r * 1.75, N, 0.3), B = ring(x, y + 0.012, 0, r, N, 0.3); for (var k = 0; k < N; k++) m.face([A[k], A[(k + 1) % N], B[(k + 1) % N], B[k]], tint(col, k % 2 ? 0.86 : 1.04), { out: [x, y - 1, 0], thin: 0.5 }); var from = m.n; S.tube([[y + 0.008, r, r], [y + h_, r * 0.86, r * 0.86]], col, N); for (; from < m.n; from++) m.f[from * 7] += x; }
    function person(who, face) {
      var L = LOOK[who].map(rgb), P = who + ".", c = skin[HAWKS[who][2]];
      [["R", 1], ["L", -1]].forEach(function (q) {
        var k = q[1];
        S.part(P + "thigh" + q[0], [0.11 * k, 0.84, 0], function () { S.limb([0.105 * k, 0.87, 0], [0.115 * k, 0.45, -0.01], 0.088, 0.070, L[1]); });
        S.part(P + "shin" + q[0], [0.115 * k, 0.45, -0.01], function () { S.limb([0.115 * k, 0.465, -0.01], [0.115 * k, 0.12, 0], 0.070, 0.056, L[1]); S.slab(0.115 * k - 0.066, 0.115 * k + 0.066, 0, 0.13, who === "hush" ? -0.26 : -0.19, 0.08, L[2]); });
        S.part(P + "arm" + q[0], [0.24 * k, 1.29, 0], function () { S.limb([0.238 * k, 1.335, 0], [0.30 * k, 1.03, 0.01], 0.074, 0.060, L[0]); });
        S.part(P + "fore" + q[0], [0.30 * k, 1.03, 0.01], function () { S.limb([0.30 * k, 1.055, 0.01], [0.31 * k, 0.80, -0.03], 0.062, 0.056, L[0]); S.limb([0.31 * k, 0.81, -0.03], [0.31 * k, 0.70, -0.05], 0.036, 0.032, c); [-1, 0, 1].forEach(function (f) { if (!few) m.face([[0.31 * k + 0.021 * f - 0.010, 0.71, -0.05], [0.31 * k + 0.021 * f + 0.010, 0.71, -0.05], [0.31 * k + 0.030 * f, 0.60, -0.085]], c, { thin: 0.3 }); }); });
      });
      S.part(P + "head", [0, 1.44, 0], function () { S.tube([[1.40, 0.060, 0.060], [1.47, 0.092, 0.100, -0.01], [1.60, 0.122, 0.130], [1.74, 0.088, 0.096]], c, N); face(c, L); });
      return L;
    }
    tag("cloth", [m]);
    var A = person("nine", function (c) { eyes_(-0.136, 1.585, 0.014); nose(c, 0.055); flat([[-0.045, 1.490, -0.112], [0.050, 1.500, -0.112], [0.044, 1.510, -0.114], [-0.040, 1.502, -0.114]], ink); hat(1.70, 0, 0.118, 0.10, rgb("#4d4640")); });
    S.part("nine.coat", [0, 0.84, 0], function () {
      S.tube([[0.52, 0.350, 0.300, 0.01], [0.86, 0.335, 0.290], [1.10, 0.300, 0.245], [1.32, 0.250, 0.170], [1.42, 0.110, 0.100]], A[0], N);
      [[-0.17, 0.62, "#87907a"], [0.02, 0.66, "#57606a"], [0.16, 0.80, "#7b6a72"], [-0.15, 0.90, "#5b5148"], [0.05, 0.98, "#8b8778"], [-0.10, 1.12, "#6a7a80"]].forEach(function (q) { var y = q[1], z = -0.318 + Math.max(0, y - 0.86) * 0.20 + Math.abs(q[0]) * 0.42; flat([[q[0] - 0.065, y, z], [q[0] + 0.065, y + 0.012, z], [q[0] + 0.060, y + 0.135, z + 0.022], [q[0] - 0.060, y + 0.125, z + 0.022]], rgb(q[2])); });
      [[-0.12, 0.70, "#7b6a72"], [0.10, 0.84, "#87907a"], [-0.04, 1.02, "#57606a"]].forEach(function (q) { var y = q[1], z = 0.322 - Math.max(0, y - 0.86) * 0.22 - Math.abs(q[0]) * 0.30; flat([[q[0] - 0.07, y, z], [q[0] + 0.07, y, z], [q[0] + 0.07, y + 0.13, z - 0.024], [q[0] - 0.07, y + 0.13, z - 0.024]], rgb(q[2]), [0, 1, -9]); });
    });
    ["#6d6f78", "#7a6a5c", "#59645a", "#71606f", "#4d565c", "#857d6f", "#5a4d45", "#66705f"].forEach(function (c, k) { S.part("nine.hat" + k, [0, 1.79 + 0.092 * k, 0], function () { hat(1.79 + 0.092 * k, 0, 0.112 - 0.004 * k, 0.084, rgb(c)); }); });
    var B = person("hush", function (c) { eyes_(-0.139, 1.632, 0.011); hat(1.655, 0, 0.135, 0.20, rgb("#31333b")); });
    S.part("hush.coat", [0, 0.84, 0], function () {
      S.tube([[0.20, 0.270, 0.230, 0.02], [0.84, 0.205, 0.165], [1.30, 0.262, 0.165], [1.42, 0.140, 0.120]], B[0], N); S.tube([[1.38, 0.150, 0.140], [1.610, 0.178, 0.172]], tint(B[0], 1.22), N, { open: true });
      [1, -1].forEach(function (k) {
        flat([[0.03 * k, 1.30, -0.172], [0.03 * k, 0.42, -0.232], [0.30 * k, 0.40, -0.300], [0.25 * k, 1.27, -0.205]], tint(B[0], 1.45));
        for (i = 0; i < (few ? 3 : 5); i++) { var y = 0.52 + i * (few ? 0.25 : 0.15), z = -0.262 + (y - 0.42) * 0.066; flat([[0.075 * k, y, z - 0.022], [0.225 * k, y + 0.01 * (i % 2), z - 0.050], [0.220 * k, y + 0.095, z - 0.044], [0.075 * k, y + 0.090, z - 0.018]], bone); flat([[0.130 * k, y + 0.032, z - 0.052], [0.165 * k, y + 0.032, z - 0.056], [0.150 * k, y + 0.062, z - 0.054]], rgb("#5b4a66")); }
      });
    });
    var C = person("all", function (c) { eyes_(-0.136, 1.590, 0.017); nose(c, 0.035); flat([[-0.070, 1.505, -0.110], [0, 1.480, -0.122], [0.070, 1.505, -0.110], [0.050, 1.525, -0.117], [-0.050, 1.525, -0.117]], ink); flat([[-0.045, 1.510, -0.124], [0.045, 1.510, -0.124], [0.040, 1.520, -0.124], [-0.040, 1.520, -0.124]], bone); S.tube([[1.665, 0.128, 0.134], [1.755, 0.100, 0.108], [1.80, 0.030, 0.032]], rgb("#4a4450"), N); });
    S.part("all.coat", [0, 0.84, 0], function () {
      S.tube([[0.58, 0.300, 0.235, 0.01], [0.96, 0.225, 0.180], [1.30, 0.255, 0.170], [1.42, 0.115, 0.100]], C[0], N);
      [-0.20, 0.20].forEach(function (x) { S.limb([x, 0.95, 0.21], [x * 2.6, 2.05, 0.30], 0.020, 0.018, rgb("#6b5f52")); }); S.limb([-0.70, 1.52, 0.27], [0.70, 1.52, 0.27], 0.020, 0.020, rgb("#6b5f52")); m.face([[-0.72, 1.50, 0.262], [0.72, 1.50, 0.262], [0.72, 1.545, 0.262], [-0.72, 1.545, 0.262]], rgb("#6b5f52"), {});
    });
    [[-0.62, 1.50, "#b7ab98"], [-0.31, 1.62, "#a39a8c"], [0.02, 1.82, "#c0b5a3"], [0.34, 1.60, "#a99f90"], [0.64, 1.52, "#b2a693"]].forEach(function (q, k) {
      S.part("all.pal" + k, [q[0], q[1], 0.27], function () {
        var x = q[0], y = q[1], z = 0.262, c = rgb(q[2]), O = ring(x, 0, 0, 0.115, 8, 0.39).map(function (p) { return [p[0], y + 0.40 + p[2] * 1.18, z]; });
        [0, 0.020].forEach(function (d) { m.face(O.map(function (p) { return [p[0], p[1], z + d]; }), d ? tint(c, 0.7) : c, { out: [x, y, d ? -9 : 9], thin: 0.2 }); m.face([[x - 0.18, y, z + d], [x + 0.18, y, z + d], [x + 0.13, y + 0.23, z + d], [x + 0.05, y + 0.29, z + d], [x - 0.05, y + 0.29, z + d], [x - 0.13, y + 0.23, z + d]], d ? tint(c, 0.7) : c, { out: [x, y, d ? -9 : 9], thin: 0.2 }); });
        [-1, 1].forEach(function (s) { flat([[x + 0.040 * s - 0.013, y + 0.410, z - 0.006], [x + 0.040 * s + 0.013, y + 0.410, z - 0.006], [x + 0.040 * s, y + 0.440, z - 0.006]], ink, [x, 1, 9]); }); flat([[x - 0.045, y + 0.355, z - 0.006], [x, y + 0.335, z - 0.006], [x + 0.045, y + 0.355, z - 0.006], [x, y + 0.350, z - 0.006]], ink, [x, 1, 9]);
      });
    });
    var D = person("door", function (c) { eyes_(-0.136, 1.590, 0.012); nose(c, 0.045); flat([[-0.075, 1.520, -0.124], [0, 1.538, -0.140], [0.075, 1.520, -0.124], [0.060, 1.508, -0.122], [0, 1.518, -0.134], [-0.060, 1.508, -0.122]], rgb("#4c443e")); S.tube([[1.680, 0.126, 0.132], [1.790, 0.120, 0.126]], rgb("#3f5254"), N); flat([[-0.10, 1.688, -0.120], [0.10, 1.688, -0.120], [0.07, 1.672, -0.205], [-0.07, 1.672, -0.205]], ink, [0, 1, 0]); });
    S.part("door.coat", [0, 0.84, 0], function () {
      S.tube([[0.48, 0.320, 0.250, 0.01], [0.92, 0.262, 0.205], [1.30, 0.285, 0.185], [1.42, 0.125, 0.105]], D[0], N);
      [-0.09, 0.09].forEach(function (x) { for (i = 0; i < 3; i++) flat([[x - 0.014, 0.92 + 0.13 * i, -0.214 + 0.012 * i], [x + 0.014, 0.92 + 0.13 * i, -0.214 + 0.012 * i], [x, 0.945 + 0.13 * i, -0.214 + 0.012 * i]], bone); });
      S.slab(-0.46, -0.38, 0.32, 2.24, 0.24, 0.32, rgb("#5e5449")); S.slab(0.38, 0.46, 0.32, 2.24, 0.24, 0.32, rgb("#5e5449")); S.slab(-0.50, 0.50, 2.24, 2.34, 0.22, 0.34, rgb("#5e5449")); S.slab(-0.46, 0.46, 0.26, 0.32, 0.24, 0.32, rgb("#5e5449"));
      [0.13, -0.13].forEach(function (x) { S.limb([x, 1.42, -0.06], [x * 1.3, 1.36, 0.25], 0.022, 0.022, rope); });
    });
    S.part("door.leaf", [-0.38, 1.0, 0.27], function () { S.slab(-0.38, 0.38, 0.33, 2.23, 0.255, 0.295, rgb("#8c8272")); [[0.46, 1.12], [1.28, 2.08]].forEach(function (y) { [-0.30, 0.04].forEach(function (x) { [0.250, 0.300].forEach(function (z) { m.face([[x, y[0], z], [x + 0.26, y[0], z], [x + 0.26, y[1], z], [x, y[1], z]], rgb("#6f675a"), { out: [0, 1, z > 0.27 ? -9 : 9], thin: 0.2 }); }); }); }); S.slab(0.29, 0.34, 1.16, 1.23, 0.20, 0.35, ink); });
    S.part("sack", [0.20, 0, 0.80], function () {
      var from = m.n; S.tube([[0.005, 0.255, 0.300], [0.13, 0.340, 0.390], [0.33, 0.300, 0.330], [0.47, 0.130, 0.140, -0.05], [0.53, 0.050, 0.052, -0.09], [0.60, 0.100, 0.100, -0.12]], sackcloth, N, { thin: 0.2 });
      S.tube([[0.505, 0.066, 0.068, -0.08], [0.545, 0.064, 0.066, -0.09]], rope, N, { open: true });
      for (; from < m.n; from++) { m.f[from * 7] += 0.20; m.f[from * 7 + 2] += 0.80; }
      [[0.02, 0.20, -0.12], [0.34, 0.14, 0.10]].forEach(function (q) { flat([[q[0], q[1], 0.80 + q[2] - 0.32], [q[0] + 0.11, q[1] + 0.01, 0.80 + q[2] - 0.32], [q[0] + 0.10, q[1] + 0.12, 0.80 + q[2] - 0.30], [q[0] + 0.01, q[1] + 0.11, 0.80 + q[2] - 0.30]], rgb("#7d7466"), [0, 0.2, 9]); });
    });
    S.part("rope", [0.31, 0.78, 0.26], function () { S.limb([0.20, 0.52, 0.71], [0.315, 0.79, 0.27], 0.014, 0.012, rope); });
    tag(null, [m]);
    return S.parts;
  }
  function peddlerPose(k_, P, q) {
    var L = [], up = [0, 1, 0], X = [1, 0, 0], O = [0, 0, 1], K = LEGS.you, tall = K.thigh + K.shin, G = gait(PITCH.v, q.step, K), g = q.go, hip = tall + (G.hip - tall) * g, S = HAWKS[q.who], t = q.t + S[2] * 2.7, w = q.who + ".", swing = clamp((G.feet[0].f - G.feet[1].f) / 0.8, -1.2, 1.2) * g, i, A, H, B, C;
    var ground = k_.mMul(k_.mPut(q.x, q.y + q.soft, q.z, S[0], S[1], S[0]), k_.mTurn(up, -q.turn, [0, 0, 0])), base = k_.mMul(ground, k_.mPut(0, hip - tall, 0, 1));
    function put(name, m) { L.push([P[name], k_.mMul(base, m)]); }
    function on(m, name, ax, r) { return k_.mMul(m, k_.mTurn(ax, r, P[name].at)); }
    C = k_.mTurn(X, -(0.07 + 0.07 * g + 0.05 * q.offer) + 0.012 * Math.sin(t * 1.5), P[w + "coat"].at);
    [["R", 1], ["L", -1]].forEach(function (s, n) {
      var F = G.feet[n], b = leg_(F.f * g, hip - F.y * g, K), T = k_.mTurn(X, b.hip, P[w + "thigh" + s[0]].at), a;
      put(w + "thigh" + s[0], T); put(w + "shin" + s[0], on(T, w + "shin" + s[0], X, -b.knee));
      a = n ? on(C, w + "armL", X, 0.10 + swing * 0.4 + q.offer * (0.95 + 0.06 * Math.sin(t * 2.3))) : on(C, w + "armR", X, -0.42);
      put(w + "arm" + s[0], a); put(w + "fore" + s[0], on(a, w + "fore" + s[0], X, n ? 0.25 + 0.75 * q.offer : 0.02));
    });
    put(w + "coat", C);
    H = on(on(C, w + "head", up, clamp(q.look, -0.9, 0.9)), w + "head", O, (0.05 + 0.07 * q.offer) * Math.sin(t * 0.9)); put(w + "head", H);
    if (q.who === "nine") for (i = 0, A = H; i < 8; i++) { A = on(A, "nine.hat" + i, O, 0.030 * Math.sin(t * 1.3 - i * 0.35) + 0.012 * (i % 3 - 1)); put("nine.hat" + i, A); }
    if (q.who === "all") for (i = 0; i < 5; i++) put("all.pal" + i, on(on(C, "all.pal" + i, X, (0.05 + 0.10 * q.offer) * Math.sin(t * (1.4 + 1.6 * q.offer) + i * 0.9)), "all.pal" + i, O, 0.05 * Math.sin(t * 0.8 + i * 2)));
    if (q.who === "door") put("door.leaf", on(C, "door.leaf", up, -0.10 - 0.55 * q.offer - 0.04 * Math.sin(t * 1.1)));
    B = k_.mMul(ground, k_.mTurn(O, 0.05 * Math.sin(q.step * 6.28318) * g, P.sack.at)); if (q.empty) B = k_.mMul(B, k_.mPut(0, 0, 0, 1, 0.28, 1));
    L.push([P.sack, B]); if (!q.empty) L.push([P.rope, ground]);
    return L;
  }

  var NAMED = 7, LEFT = 9.5, NEARER = 1.5, STANDS = /^(name|lamp|ship|road|balloon|farm|field|pit|find|mine|refinery|round|slag|furnace|studio|dam|canary|desk|side|point|island)$/;
  function gapTo(t, x, z) {
    if (t.b) return Math.hypot(Math.max(0, Math.abs(x - t.b.x) - t.b.a), Math.max(0, Math.abs(z - t.b.z) - t.b.c));
    if (t.box) return Math.hypot(Math.max(0, t.box[0] - x, x - t.box[1]), Math.max(0, t.box[4] - z, z - t.box[5]));
    return Math.max(0, Math.hypot(x - t.x, z - t.z) - (t.r || 0));
  }
  function stoodBefore(things, x, z, yaw, was) {
    var best = null, low = Infinity;
    things.forEach(function (t) {
      if (!STANDS.test(t.kind) || t.flat) return;
      var isle = t.kind === "island" || (t.kind === "farm" && !t.d && t.r > 10), gap = gapTo(t, x, z);
      if (gap > (isle ? 0 : t === was ? LEFT : NAMED)) return;
      var dx = t.x - x, dz = t.z - z, l = Math.hypot(dx, dz) || 1, off = Math.acos(clamp((dx * Math.sin(yaw) - dz * Math.cos(yaw)) / l, -1, 1));
      if (!isle && gap > 1.5 && off > (t === was ? 1.75 : 1.0)) return;
      var cost = isle ? 99 : gap * (1 + 0.6 * off) + off - (t === was ? NEARER : 0);
      if (cost < low) { low = cost; best = t; }
    });
    return best;
  }

  var PACKET = { w: 196, h: 276, top: 40, bits: 36, card: [164, 236], leak: { common: "#46566b", uncommon: "#a9c0cf", rare: "#8a6bea", rarest: "#e8a820" } };
  var SHAPES = {
    fence: [[[-1, 0], [-1, 0.7], [-0.8, 0.9], [-0.6, 0.7], [-0.6, 0]], [[-0.4, 0], [-0.4, 0.8], [-0.2, 1], [0, 0.8], [0, 0]], [[0.2, 0], [0.2, 0.7], [0.4, 0.9], [0.6, 0.7], [0.6, 0]]],
    tents: [[[-1, 0], [-0.4, 1.3], [0.2, 0]], [[0, 0], [0.55, 1], [1.05, 0]]], stakes: [-0.8, -0.4, 0, 0.4, 0.8].map(function (x, i) { return [[x - 0.13, 0], [x - 0.13, 1 + i % 2 * 0.3], [x, 1.4 + i % 2 * 0.3], [x + 0.13, 1 + i % 2 * 0.3], [x + 0.13, 0]]; }),
    ruin: [[[-1, 0], [-1, 1.5], [-0.7, 1.2], [-0.45, 1.35], [-0.2, 0.7], [0.1, 0.8], [0.35, 0.45], [0.6, 1.1], [1, 0.9], [1, 0]]], stones: [[[-0.9, 0], [-0.85, 1.2], [-0.5, 1.25], [-0.45, 0]], [[0.45, 0], [0.5, 1.25], [0.85, 1.2], [0.9, 0]], [[-1, 1.28], [-0.95, 1.55], [0.95, 1.55], [1, 1.28]]],
    arches: [[[-1, 0], [-1, 1.4], [1, 1.4], [1, 0], [0.72, 0], [0.7, 0.7], [0.5, 0.95], [0.3, 0.7], [0.28, 0], [-0.28, 0], [-0.3, 0.7], [-0.5, 0.95], [-0.7, 0.7], [-0.72, 0]]],
    keep: [[[-0.7, 0], [-0.7, 1.7], [-0.45, 1.7], [-0.45, 1.5], [-0.15, 1.5], [-0.15, 1.7], [0.15, 1.7], [0.15, 1.5], [0.45, 1.5], [0.45, 1.7], [0.7, 1.7], [0.7, 0]]],
    turrets: [[[-1, 0], [-1, 1.4], [-0.8, 1.9], [-0.6, 1.4], [-0.6, 1], [-0.25, 1], [-0.25, 1.6], [0, 2], [0.25, 1.6], [0.25, 1], [0.6, 1], [0.6, 1.4], [0.8, 1.9], [1, 1.4], [1, 0]]],
    fortress: [[[-1.2, 0], [-1.2, 1.3], [-1.05, 1.3], [-1.05, 1.15], [-0.9, 1.15], [-0.9, 1.3], [-0.7, 1.3], [-0.7, 0.9], [-0.4, 0.9], [-0.4, 1.9], [-0.2, 1.9], [-0.2, 1.7], [0.2, 1.7], [0.2, 1.9], [0.4, 1.9], [0.4, 0.9], [0.7, 0.9], [0.7, 1.3], [0.9, 1.3], [0.9, 1.15], [1.05, 1.15], [1.05, 1.3], [1.2, 1.3], [1.2, 0]]] };
  function packet(c, s) {
    var P = PACKET, w = P.w, h = P.h, y0 = -h / 2, tear = clamp(s.tear || 0, 0, 1), dir = s.dir < 0 ? -1 : 1, up = ease(s.up), out = clamp(s.out || 0, 0, 1), INK = "#23262b", BONE = "#efe7d6", rnd = seeded(41), i;
    function X(u) { return dir * (u - 0.5) * w; }
    function path(ps, open) { c.beginPath(); ps.forEach(function (p, k) { if (k) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); if (!open) c.closePath(); }
    function hatch(x0, x1, ya, yb, gap, a) { c.save(); c.clip(); c.globalAlpha = a; c.strokeStyle = INK; c.lineWidth = 0.8; for (var k = x0 - (yb - ya); k < x1; k += gap * (0.8 + 0.4 * rnd())) { c.beginPath(); c.moveTo(k, yb); c.lineTo(k + (yb - ya), ya); c.stroke(); } c.restore(); }
    function rag(u) { return y0 + P.top + 5 * Math.sin(u * 41) + 4 * dice(Math.round(u * 26), 7, 3) - 2; }
    c.lineJoin = "round"; c.lineCap = "round";
    if (tear > 0.02 && out < 1 || out > 0) leak(c, s, P, out);
    if (out > 0) { c.save(); c.translate(0, 26 - 26 * ease(out)); back(c, s, P); c.restore(); }
    c.save();
    c.translate(0, (1 - up) * 420 + 4 * Math.sin((s.t || 0) * 1.7) * up + 560 * Math.pow(clamp(out - 0.35, 0, 1) / 0.65, 2));
    c.rotate(0.03 * Math.sin((s.t || 0) * 1.1) * up);
    var top = [], n = 26;
    for (i = 0; i <= n; i++) { var u = i / n; top.push([X(u), u <= tear ? rag(u) : y0 + P.top]); }
    var body = top.concat([[X(1), h / 2 - 3], [X(0.5), h / 2 + 1], [X(0), h / 2 - 2]]);
    path(body); c.fillStyle = BONE; c.shadowColor = "rgba(0,0,0,0.45)"; c.shadowBlur = 22; c.shadowOffsetY = 10; c.fill(); c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetY = 0;
    path(body); var g = c.createLinearGradient(-w / 2, 0, w / 2, h / 3); g.addColorStop(0, "rgba(120,92,50,0.05)"); g.addColorStop(0.7, "rgba(120,92,50,0.12)"); g.addColorStop(1, "rgba(74,56,32,0.34)"); c.fillStyle = g; c.fill();
    path([[w / 2 - 40, y0 + P.top], [w / 2, y0 + P.top], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, h / 2 - 30], [w / 2 - 54, h / 2 - 44]]); hatch(-w / 2, w / 2, y0, h / 2, 5, 0.34);
    path(body); c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
    c.save(); c.globalAlpha = 0.5; c.lineWidth = 0.9; path([[-w / 2 + 9, y0 + P.top + 16], [w / 2 - 9, y0 + P.top + 16], [w / 2 - 9, h / 2 - 12], [-w / 2 + 9, h / 2 - 12]]); c.stroke(); c.restore();
    var S = SHAPES[s.look] || SHAPES.fence, k = 46;
    S.forEach(function (q) { path(q.map(function (p) { return [p[0] * k, 44 - p[1] * k]; })); c.fillStyle = "#d8cdb6"; c.fill(); hatch(-60, 60, -60, 46, 4, 0.4); path(q.map(function (p) { return [p[0] * k, 44 - p[1] * k]; })); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); });
    c.beginPath(); c.moveTo(-66, 45); c.lineTo(66, 45); c.lineWidth = 1.4; c.stroke();
    c.fillStyle = INK; c.textAlign = "center"; c.font = "600 26px Spectral, Georgia, serif"; c.fillText(s.name || "", 0, 80); c.font = "italic 400 13px Spectral, Georgia, serif"; c.globalAlpha = 0.75; c.fillText("one, drawn at random", 0, 100); c.globalAlpha = 1;
    if (tear < 0.995) {
      c.save(); c.translate(X(tear), y0 + P.top); c.rotate(-dir * 0.42 * tear); c.translate(-X(tear), -(y0 + P.top));
      var strip = [[X(tear), y0 + P.top], [X(tear), y0 + (tear > 0 ? 4 : 0)], [X(1), y0], [X(1), y0 + P.top]];
      path(strip); c.fillStyle = "#e4dac5"; c.fill(); c.save(); path(strip); c.clip(); c.globalAlpha = 0.45; c.lineWidth = 0.9;
      for (i = 0; i <= 38; i++) { c.beginPath(); c.moveTo(X(i / 38), y0 + 5); c.lineTo(X(i / 38), y0 + P.top - 9); c.stroke(); }
      c.restore(); path(strip); c.lineWidth = 2.2; c.stroke();
      if (!tear) { c.setLineDash([5, 5]); c.globalAlpha = 0.6; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-w / 2 + 4, y0 + P.top); c.lineTo(w / 2 - 4, y0 + P.top); c.stroke(); c.setLineDash([]); }
      c.restore();
    }
    seal(c, X(0.5), y0 + P.top + 1, tear);
    c.restore();
    (s.at || []).forEach(function (t0, k) {
      var a = (s.t || 0) - t0;
      if (t0 === null || a < 0 || a > 1.6) return;
      var vx = (dice(k, 1, 9) - 0.5) * 150, vy = -60 - 130 * dice(k, 2, 9), x = X(k / P.bits) + vx * a, y = y0 + P.top + vy * a + 210 * a * a, r = 2 + 5 * dice(k, 3, 9), q = a * (3 + 5 * dice(k, 4, 9));
      c.save(); c.globalAlpha = clamp(1.6 - a, 0, 1); c.translate(x, y); c.rotate(q); path([[-r, -r * 0.6], [r, -r * 0.3], [r * 0.5, r * 0.8]]); c.fillStyle = k % 3 ? BONE : "#d8cdb6"; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke(); c.restore();
    });
  }
  function seal(c, x, y, tear) {
    [-1, 1].forEach(function (q) {
      c.save(); c.translate(x + q * 16 * ease(clamp((tear - 0.45) * 4, 0, 1)), y + 10 * ease(clamp((tear - 0.45) * 4, 0, 1))); c.rotate(q * 0.5 * ease(clamp((tear - 0.45) * 4, 0, 1)));
      c.beginPath(); c.rect(q < 0 ? -30 : 0, -30, 30, 60); c.clip(); c.beginPath();
      for (var i = 0; i <= 22; i++) { var a = i / 22 * 6.2832, r = 19 + 2.6 * Math.sin(a * 5 + 1) + 1.4 * Math.sin(a * 9); c.lineTo(r * Math.cos(a), r * Math.sin(a)); }
      c.fillStyle = "#8d2a2c"; c.fill(); c.lineWidth = 1.8; c.strokeStyle = "#2a1214"; c.stroke(); c.beginPath(); c.arc(0, 0, 12.5, 0, 6.2832); c.lineWidth = 1.2; c.globalAlpha = 0.7; c.stroke(); c.globalAlpha = 1;
      c.fillStyle = "#c65a54"; c.beginPath(); c.moveTo(-3, -8); c.lineTo(3, -8); c.lineTo(3, -2); c.lineTo(8, 6); c.lineTo(-8, 6); c.lineTo(-3, -2); c.closePath(); c.fill(); c.restore();
    });
  }
  function leak(c, s, P, out) {
    var col = P.leak[s.tier] || P.leak.common, a = Math.max(0.25 * clamp(s.tear, 0, 1), 0.75 * ease(out)) * (s.tier === "common" ? 0.75 : 1), y = out > 0 ? 0 : -P.h / 2 + 30, r = 120 + 90 * ease(out), g = c.createRadialGradient(0, y, 20, 0, y, r), i, k;
    g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
    c.save(); c.globalAlpha = a * (0.88 + 0.12 * Math.sin((s.t || 0) * 1.3)); c.fillStyle = g; c.fillRect(-240, y - 240, 480, 480); c.restore();
    if (s.tier !== "rarest" || out < 0.3) return;
    c.save(); c.strokeStyle = "#ffd873"; c.lineWidth = 1.5;
    for (i = 0; i < 14; i++) {
      var q = i / 14 * 6.2832 + 0.2 * Math.sin((s.t || 0) * 0.5 + i), x0 = Math.cos(q) * 88, z0 = Math.sin(q) * 124, l = 26 + 26 * dice(i, 5, 2);
      c.globalAlpha = (out - 0.3) * (0.45 + 0.4 * Math.sin((s.t || 0) * 1.1 + i * 2.1)); c.beginPath(); c.moveTo(x0, z0);
      for (k = 1; k <= 4; k++) c.lineTo(x0 + Math.cos(q) * l * k / 4 + 7 * (dice(i, k, 11) - 0.5), z0 + Math.sin(q) * l * k / 4 + 7 * (dice(k, i, 12) - 0.5));
      c.stroke();
    }
    c.restore();
  }
  function back(c, s, P) {
    var w = P.card[0], h = P.card[1], k = Math.cos(Math.PI * clamp(s.turn || 0, 0, 0.5)), i;
    if (k < 0.02) return;
    c.save(); c.scale(k, 1); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.fillStyle = "#2c2f38"; c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 16; c.fill(); c.shadowColor = "transparent"; c.strokeStyle = "#efe7d6"; c.lineWidth = 2; c.strokeRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16);
    c.save(); c.beginPath(); c.rect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18); c.clip(); c.globalAlpha = 0.5; c.lineWidth = 0.8;
    for (i = 0; i < 18; i++) { c.beginPath(); c.arc(0, 8, 44 + i * 5, Math.PI * (1.08 + i * 0.012), Math.PI * (1.92 - i * 0.012)); c.stroke(); }
    c.restore(); c.fillStyle = "#2c2f38"; c.beginPath(); c.arc(0, 26, 40, 0, 6.2832); c.fill();
    c.beginPath(); c.moveTo(-9, -30); c.lineTo(-9, -4); c.bezierCurveTo(-12, 4, -34, 12, -34, 34); c.arc(0, 34, 34, Math.PI, 0, true); c.bezierCurveTo(34, 12, 12, 4, 9, -4); c.lineTo(9, -30); c.closePath(); c.fillStyle = "#3a3e4a"; c.fill(); c.lineWidth = 2; c.stroke();
    c.fillStyle = "#efe7d6"; c.fillRect(-13, -38, 26, 8); c.font = "600 34px Spectral, Georgia, serif"; c.textAlign = "center"; c.fillText("?", 0, 47); c.restore();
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
  var TEMPO = 88;
  var CHORDS = [[[38, 45, 53], [65, 69]], [[43, 50, 58], [67, 70]], [[45, 52, 55], [67, 73]], [[46, 53, 50], [65, 70]], [[40, 46, 55], [67, 70]], [[41, 48, 57], [69, 72]], [[48, 52, 58], [64, 70]], [[39, 46, 55], [67, 70]]];
  var TUNE = [
    [0, [[74, 2], [77, 1], [81, 1], [86, 2, 85]]], [0, [[85, 1], [86, 1], [88, 1], [89, 1], [88, 2]]], [1, [[86, 3], [82, 1], [79, 2]]], [2, [[81, 1], [79, 1], [77, 1], [76, 1], [73, 2]]],
    [0, [[74, 2], [81, 2], [89, 2, 88]]], [3, [[88, 1], [86, 1], [82, 2], [77, 2]]], [4, [[79, 1], [82, 1], [88, 3], [86, 1]]], [2, [[85, 4], [81, 2]]],
    [0, [[74, 2], [77, 1], [81, 1], [86, 2, 85]]], [0, [[85, 1], [86, 1], [89, 1], [93, 1], [91, 2]]], [1, [[89, 1], [88, 1], [86, 1], [82, 1], [79, 2]]], [2, [[76, 1], [79, 1], [85, 1], [88, 1], [91, 2]]],
    [3, [[89, 3], [86, 1], [82, 2]]], [1, [[81, 1], [82, 1], [79, 2], [76, 2]]], [2, [[76, 1], [77, 1], [79, 1], [81, 1], [85, 2]]], [0, [[86, 4], [81, 1], [84, 1]]],
    [5, [[89, 1, 88], [0, 1], [84, 1], [0, 1], [81, 2]]], [5, [[82, 1], [81, 1], [79, 1], [81, 1], [77, 2]]], [6, [[76, 1], [79, 1], [82, 1], [84, 1], [88, 2]]], [5, [[89, 2], [84, 2], [81, 2]]],
    [3, [[86, 1], [84, 1], [82, 1], [81, 1], [82, 2]]], [7, [[79, 1], [82, 1], [87, 2], [86, 2]]], [2, [[85, 1], [88, 1], [91, 2], [89, 1], [88, 1]]], [2, [[85, 2], [81, 1], [82, 1], [81, 2]]],
    [0, [[74, 2], [77, 1], [81, 1], [86, 2, 85]]], [0, [[85, 1], [86, 1], [88, 1], [89, 1], [88, 2]]], [1, [[86, 3], [82, 1], [79, 2]]], [2, [[81, 1], [79, 1], [77, 1], [76, 1], [73, 2]]],
    [3, [[74, 1], [77, 1], [82, 1], [86, 1], [89, 2]]], [1, [[88, 1], [86, 1], [82, 1], [79, 1], [76, 2]]], [2, [[73, 1], [76, 1], [79, 1], [82, 1], [81, 2]]], [0, [[74, 4], [69, 2]]]
  ];
  var TOLL = { 0: 50, 8: 45, 16: 53, 24: 50 };
  function noteHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function score() {
    var beat = 60 / TEMPO, e8 = beat / 2, bar = 3 * beat, out = [];
    TUNE.forEach(function (b, i) {
      var t = i * bar, ch = CHORDS[b[0]], k = 0.84 + 0.16 * Math.sin(Math.PI * (i % 8 + 0.5) / 8), j = i + 1;
      b[1].forEach(function (n) {
        if (n[0]) { if (n[2]) out.push([t - 0.05, 0, n[2], 0.06, 0.26 * k]); out.push([t, 0, n[0], n[1] * e8, (n[1] > 1 ? 0.6 : 0.5) * k]); }
        t += n[1] * e8;
      });
      ch[1].forEach(function (m) { out.push([i * bar + beat, 1, m, beat * 0.6, 0.12 * k], [i * bar + 2 * beat, 1, m, beat * 0.6, 0.10 * k]); });
      if (!i || TUNE[i - 1][0] !== b[0]) { while (j < TUNE.length && TUNE[j][0] === b[0]) j++; ch[0].forEach(function (m, n) { out.push([i * bar, 2, m, (j - i) * bar, [0.26, 0.17, 0.12][n] * k]); }); }
      if (TOLL[i]) out.push([i * bar, 3, TOLL[i], 6, 0.13]);
    });
    return out.sort(function (a, b) { return a[0] - b[0]; });
  }
  function tine(c, out, at, f, long, loud) {
    [[1, 1, 0.85], [2.003, 0.22, 0.24], [3.007, 0.06, 0.08]].forEach(function (p) {
      var o = c.createOscillator(), g = c.createGain(), fall = p[2] * Math.min(1.3, 0.45 + long) * (f > 1100 ? 0.75 : 1);
      o.type = "sine"; o.frequency.value = f * p[0];
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud * p[1], at + 0.004); g.gain.setTargetAtTime(0, at + 0.004, fall);
      o.connect(g); g.connect(out); o.start(at); o.stop(at + 0.004 + fall * 7);
    });
  }
  function bowed(c, out, at, f, long, loud) {
    var g = c.createGain(), lp = c.createBiquadFilter(), hold = Math.max(at + 0.5, at + long - 0.15);
    lp.type = "lowpass"; lp.frequency.value = Math.min(1500, 240 + 3.2 * f); lp.Q.value = 0.5;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + 0.5); g.gain.setValueAtTime(loud, hold); g.gain.setTargetAtTime(0, hold, 0.4);
    lp.connect(g); g.connect(out);
    [0.996, 1.004].forEach(function (k) { var o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f * k; o.connect(lp); o.start(at); o.stop(hold + 2.6); });
  }
  function tolled(c, out, at, f, long, loud) {
    [[1, 1, 1.9], [2.02, 0.45, 1.2], [2.76, 0.3, 0.8], [5.43, 0.1, 0.35]].forEach(function (p) {
      var o = c.createOscillator(), g = c.createGain(), fall = p[2] * long / 6;
      o.type = "sine"; o.frequency.value = f * p[0];
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud * p[1], at + 0.01); g.gain.setTargetAtTime(0, at + 0.01, fall);
      o.connect(g); g.connect(out); o.start(at); o.stop(at + 0.01 + fall * 7);
    });
  }
  var PLAYS = [tine, function (c, out, at, f, long, loud) { tine(c, out, at, f, 0.05, loud); }, bowed, tolled];
  function swish(E, at, o) {
    var c = E.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), up = o.up || 0.003, fall = o.fall || 0.05;
    s.buffer = E.noise; b.type = o.pass || "bandpass"; b.Q.value = o.q || 1;
    b.frequency.setValueAtTime(o.f, at); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, at + (o.slide || 0.2));
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(o.loud, at + up); g.gain.setTargetAtTime(0, at + up, fall);
    s.connect(b); b.connect(g); g.connect(E.out);
    s.start(at, (o.f * 0.0137 + at * 3.1) % 0.5); s.stop(at + up + fall * 7);
  }
  function tone(E, at, o) {
    var c = E.c, x = c.createOscillator(), g = c.createGain(), up = o.up || 0.003, fall = o.fall || 0.05, b = null;
    x.type = o.wave || "sine"; x.frequency.setValueAtTime(o.f, at); if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, at + (o.slide || 0.1));
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(o.loud, at + up); g.gain.setTargetAtTime(0, at + up, fall);
    if (o.band) { b = c.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = o.band; b.Q.value = 2.5; x.connect(b); b.connect(g); } else x.connect(g);
    g.connect(E.out); x.start(at); x.stop(at + up + fall * 7);
  }
  var TREAD = {
    grass: [[swish, { f: 900, q: 0.7, up: 0.006, fall: 0.045, loud: 0.20 }, 0], [swish, { f: 4200, pass: "highpass", fall: 0.03, loud: 0.05 }, 0.012]],
    sand: [[swish, { f: 2300, q: 0.6, up: 0.018, fall: 0.06, loud: 0.17 }, 0], [swish, { f: 5200, pass: "highpass", fall: 0.012, loud: 0.06 }, 0.02], [swish, { f: 5600, pass: "highpass", fall: 0.012, loud: 0.05 }, 0.045]],
    stone: [[swish, { f: 1900, q: 1.6, fall: 0.016, loud: 0.26 }, 0], [tone, { f: 160, to: 90, slide: 0.05, fall: 0.025, loud: 0.20 }, 0]],
    wood: [[tone, { f: 230, to: 185, slide: 0.08, wave: "triangle", fall: 0.04, loud: 0.30 }, 0], [tone, { f: 460, to: 380, slide: 0.06, fall: 0.02, loud: 0.07 }, 0], [swish, { f: 850, q: 2.5, fall: 0.014, loud: 0.12 }, 0]],
    water: [[swish, { f: 480, to: 1500, slide: 0.16, q: 1.3, up: 0.03, fall: 0.06, loud: 0.26 }, 0], [tone, { f: 900, to: 1700, slide: 0.035, fall: 0.012, loud: 0.06 }, 0.07]]
  };
  function stepOn(E, at, ground, k, v) {
    (TREAD[ground] || TREAD.grass).forEach(function (q) { var o = Object.assign({}, q[1]); o.loud *= k; o.f *= v; if (o.to) o.to *= v; q[0](E, at + q[2], o); });
  }
  function splash(E, at, k, rnd) {
    swish(E, at, { f: 1300, q: 0.8, fall: 0.03, loud: 0.30 * k });
    swish(E, at, { f: 3200, to: 380, slide: 0.45, pass: "lowpass", q: 0.7, up: 0.008, fall: 0.14, loud: 0.42 * k });
    for (var i = 0, n = k > 0.6 ? 6 : 2, f; i < n; i++) { f = 650 + 700 * rnd(); tone(E, at + 0.09 + 0.5 * rnd() * (i + 1) / n, { f: f, to: f * 1.9, slide: 0.03, fall: 0.012, loud: (0.05 + 0.05 * rnd()) * k }); }
  }
  var ATTACKS = {
    shark: function (E, at, k) { swish(E, at, { f: 500, to: 2400, slide: 0.22, q: 0.9, up: 0.12, fall: 0.05, loud: 0.22 * k }); [0.24, 0.30].forEach(function (d) { swish(E, at + d, { f: 2600, q: 3, fall: 0.008, loud: 0.38 * k }); }); tone(E, at + 0.24, { f: 120, to: 55, slide: 0.08, fall: 0.03, loud: 0.30 * k }); },
    quant: function (E, at, k) { for (var i = 0; i < 9; i++) swish(E, at + i * 0.028 + 0.004 * (i % 3), { f: 2800 + 2600 * ((i * 0.618) % 1), q: 5, fall: 0.005, loud: 0.20 * k }); tone(E, at + 0.26, { f: 1760, wave: "square", fall: 0.02, loud: 0.03 * k }); tone(E, at + 0.30, { f: 1320, wave: "square", fall: 0.02, loud: 0.03 * k }); },
    zombie: function (E, at, k) { [118, 121.5].forEach(function (f) { tone(E, at, { f: f, to: f * 0.58, slide: 0.55, wave: "sawtooth", band: 520, up: 0.08, fall: 0.18, loud: 0.16 * k }); }); swish(E, at + 0.38, { f: 220, pass: "lowpass", q: 0.7, fall: 0.06, loud: 0.42 * k }); tone(E, at + 0.38, { f: 85, to: 45, slide: 0.1, fall: 0.05, loud: 0.30 * k }); },
    caller: function (E, at, k) { [425, 446].forEach(function (f) { tone(E, at, { f: f, wave: "square", up: 0.01, fall: 0.09, loud: 0.05 * k }); }); swish(E, at + 0.32, { f: 700, pass: "lowpass", q: 0.8, fall: 0.03, loud: 0.45 * k }); tone(E, at + 0.32, { f: 140, to: 80, slide: 0.05, fall: 0.03, loud: 0.25 * k }); },
    algo: function (E, at, k) { for (var i = 0; i < 7; i++) swish(E, at + i * 0.055, { f: 3400 - 180 * i, q: 6, fall: 0.006, loud: 0.16 * k }); [523.25, 1050.7].forEach(function (f, i) { tone(E, at + 0.42, { f: f, fall: i ? 0.35 : 0.6, loud: (i ? 0.05 : 0.10) * k }); }); tone(E, at + 0.42, { f: 96, to: 62, slide: 0.5, wave: "sawtooth", band: 300, up: 0.05, fall: 0.2, loud: 0.12 * k }); }
  };
  function thump(E, at, k) { swish(E, at, { f: 160, pass: "lowpass", q: 0.7, fall: 0.05, loud: 0.34 * k }); tone(E, at, { f: 62, to: 38, slide: 0.12, fall: 0.06, loud: 0.30 * k }); }
  function ringing(E, at, loud) {
    var c = E.c, g = c.createGain(), i;
    g.connect(E.out); g.gain.setValueAtTime(0.0001, at);
    for (i = 0; i < 26; i++) g.gain.linearRampToValueAtTime(i % 2 ? loud * 0.2 : loud, at + 0.02 + i * 0.045);
    g.gain.linearRampToValueAtTime(0.0001, at + 1.35);
    [1245, 1480].forEach(function (f) { var o = c.createOscillator(); o.type = "triangle"; o.frequency.value = f; o.connect(g); o.start(at); o.stop(at + 1.4); });
  }
  function chimes(E, at) {
    [81, 88, 93, 97].forEach(function (m, i) { tine(E.c, E.out, at + i * 0.065, noteHz(m), i === 3 ? 0.9 : 0.25, i === 3 ? 0.30 : 0.22); });
    for (var i = 0; i < 6; i++) tone(E, at + 0.2 + i * 0.045, { f: 2600 + 380 * i, fall: 0.03, loud: 0.025 });
  }
  function munch(E, at, rnd) {
    for (var i = 0, t = at, f; i < 3; i++, t += 0.11 + 0.04 * rnd()) {
      f = 2100 + 1400 * rnd();
      swish(E, t, { f: f, q: 1.3, up: 0.002, fall: 0.022, loud: 0.21 - 0.04 * i });
      swish(E, t + 0.011, { f: 5200, pass: "highpass", fall: 0.007, loud: 0.06 });
      tone(E, t, { f: 150, to: 92, slide: 0.04, fall: 0.024, loud: 0.10 });
    }
  }
  function hummer(E) {
    var c = E.c, g = c.createGain(), lp = c.createBiquadFilter(), a = c.createOscillator(), b = c.createOscillator(), wob = c.createOscillator(), deep = c.createGain(), air = c.createBufferSource(), bp = c.createBiquadFilter(), ag = c.createGain(), now = c.currentTime;
    a.type = "triangle"; b.type = "sawtooth"; a.frequency.value = 38; b.frequency.value = 57;
    lp.type = "lowpass"; lp.frequency.value = 300; lp.Q.value = 0.8;
    wob.frequency.value = 5.5; deep.gain.value = 1.5; wob.connect(deep); deep.connect(a.frequency); deep.connect(b.frequency);
    g.gain.value = 0; a.connect(lp); b.connect(lp); lp.connect(g); g.connect(E.out);
    air.buffer = E.noise; air.loop = true; bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.6; ag.gain.value = 0; air.connect(bp); bp.connect(ag); ag.connect(E.out);
    [a, b, wob, air].forEach(function (o) { o.start(now); });
    return {
      set: function (v, wet) {
        var t = c.currentTime, s = Math.min(1, Math.abs(v) / 24), f = 58 + 5.4 * Math.min(Math.abs(v), 32);
        a.frequency.setTargetAtTime(f, t, 0.12); b.frequency.setTargetAtTime(f * 1.498, t, 0.12); lp.frequency.setTargetAtTime(260 + 900 * s, t, 0.12);
        g.gain.setTargetAtTime(0.07 + 0.08 * s, t, 0.15);
        bp.frequency.setTargetAtTime(wet ? 2600 : 800 + 600 * s, t, 0.2); ag.gain.setTargetAtTime((wet ? 0.10 : 0.05) * s, t, 0.15);
      },
      off: function () { var t = c.currentTime; g.gain.setTargetAtTime(0, t, 0.12); ag.gain.setTargetAtTime(0, t, 0.08); a.frequency.setTargetAtTime(30, t, 0.25); b.frequency.setTargetAtTime(45, t, 0.25); [a, b, wob, air].forEach(function (o) { o.stop(t + 0.9); }); }
    };
  }
  function buzzer(E) {
    var c = E.c, g = c.createGain(), lp = c.createBiquadFilter(), a = c.createOscillator(), b = c.createOscillator(), beat = c.createOscillator(), deep = c.createGain(), now = c.currentTime;
    a.type = "sawtooth"; b.type = "square"; a.frequency.value = 70; b.frequency.value = 35.2;
    lp.type = "lowpass"; lp.frequency.value = 700; lp.Q.value = 1.2;
    beat.frequency.value = 3.3; deep.gain.value = 0; beat.connect(deep); deep.connect(g.gain);
    g.gain.value = 0; a.connect(lp); b.connect(lp); lp.connect(g); g.connect(E.out);
    [a, b, beat].forEach(function (o) { o.start(now); });
    return {
      set: function (v, w) {
        var t = c.currentTime, s = Math.min(1, v / 60), f = 70 + 2.1 * Math.min(v, 60);
        a.frequency.setTargetAtTime(f, t, 0.15); b.frequency.setTargetAtTime(f * 0.503, t, 0.15); lp.frequency.setTargetAtTime(600 + 1400 * s, t, 0.15);
        beat.frequency.setTargetAtTime(3 * w / (2 * Math.PI), t, 0.15);
        g.gain.setTargetAtTime(0.035 + 0.04 * s, t, 0.2); deep.gain.setTargetAtTime(0.018 + 0.02 * s, t, 0.2);
      },
      off: function () { var t = c.currentTime; g.gain.setTargetAtTime(0, t, 0.15); deep.gain.setTargetAtTime(0, t, 0.1); a.frequency.setTargetAtTime(40, t, 0.3); [a, b, beat].forEach(function (o) { o.stop(t + 1.0); }); }
    };
  }
  function hisser(E) {
    var c = E.c, s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), depth = c.createGain(), now = c.currentTime;
    s.buffer = E.noise; s.loop = true; hp.type = "highpass"; hp.frequency.value = 3800; hp.Q.value = 0.7; g.gain.value = 0;
    lfo.frequency.value = 0.7; depth.gain.value = 0; lfo.connect(depth); depth.connect(g.gain);
    s.connect(hp); hp.connect(g); g.connect(E.out); s.start(now); lfo.start(now);
    return {
      set: function (k) { var t = c.currentTime; g.gain.setTargetAtTime(0.10 * k, t, 0.25); depth.gain.setTargetAtTime(0.05 * k, t, 0.25); },
      off: function () { var t = c.currentTime; g.gain.setTargetAtTime(0, t, 0.2); depth.gain.setTargetAtTime(0, t, 0.2); s.stop(t + 1.2); lfo.stop(t + 1.2); }
    };
  }
  var THUMBS = { dead: 0.2, rim: 0.95, pull: 0.12, turn: 2.6, tilt: 1.7, every: 70, shows: 15000 };
  var BUTTONS = [["Left stick", "walk", "Walk or steer, run at its rim. Pressed in: sprint until you let go"], ["Right stick", "look", "Look round, up and down"], ["A", "jump", "Jump. With a card open: press the button with the ring"], ["B", "close", "Close what's open"],
    ["X", "open", "Open what you stand before, or what's in the middle of the view. Beside the paper trader: what he has to say. With Survival on: eat what's within reach"], ["Y", "bike", "The hover bike, on or off"], ["LB, RB", "fly or walk", "Fly or Walk"], ["LT, RT", "", "Down and up in Fly"],
    ["View", "your eyes", "Your own eyes, or from behind"], ["Menu", "potions", "Your potions: at a building its pack, at the corn your plots"], ["D-pad", "pick a button", "From button to button, in what's open or over the world. A presses it"]];
  function thumbed(x, y) {
    var l = Math.hypot(x, y), k = clamp((l - THUMBS.dead) / (THUMBS.rim - THUMBS.dead), 0, 1);
    return k > 0 ? [x / l * k, y / l * k] : null;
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
        if (j === 1) W.grid.push([(a[0] + c[0]) / 2, (a[2] + c[2]) / 2, 0.5, 2.6, "sand"]);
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
      var here = ((eyes && eyes.names) || []).filter(function (e) { return W.d.names[e.key]; }), to = eyes && (eyes.names || []).map(function (e) { return [e, W.d.names[e.key]]; }).filter(function (e) { return e[1]; })[0], k = greed ? greed.value : null, was = [mid.n, fine.n], C = new Mesh(2048), L = LAMP;
      spire(m, mid, fine, k, !!to, W.phone); rat(C, W.phone);
      W.near.mid.push([L.x, L.z, was[0], mid.n - was[0]]); W.near.fine.push([L.x, L.z, was[1], fine.n - was[1]]);
      upload("rat", C);
      var b = { x: L.x, z: L.z, a: L.r, c: L.r, wide: L.wide + 0.5, y0: 0, y1: L.top, boxes: L.boxes.map(function (q) { return [L.x - q[0], L.x + q[0], q[1], q[2], L.z - q[0], L.z + q[0]]; }) };
      W.solid = [b];
      W.things.push({ kind: "lamp", eyes: eyes, on: to ? to[0].key : null, greed: greed || null, x: L.x, z: L.z, r: L.r, y0: 0, y1: b.y1, b: b });
      if (burn(k) > 0.12) W.dots.push([L.x, L.light, L.z, 4, 0.6, 1, 40 + 34 * burn(k), goldOf(k), 0.6 * burn(k)]);
      W.beam = to ? here.slice(0, 4).map(function (e) {
        var n = W.d.names[e.key], dx = n.x - L.x, dz = n.z - L.z, y = Math.max(groundOf(n), 0) + heightOf(n) * 0.6;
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
      var L = LAMP;
      return { yaw: yaw, lean: clamp(Math.atan2(L.turn - y, far) * L.lean[0], 0.02, L.lean[1]), to: [L.x + Math.sin(yaw) * far, y, L.z + Math.cos(yaw) * far], sure: sure };
    }
    function turned(a) { var L = LAMP; return mMul(kit.mPut(L.x, L.turn, L.z, 1), mMul(kit.mTurn([0, 1, 0], a.yaw, [0, 0, 0]), kit.mTurn([1, 0, 0], a.lean, [0, L.foot, 0]))); }
    function shine(common, only) {
      var a = W.aim, c = W.view, gl = W.gl, P = [];
      if (!a || !a.to || W.rise < 0.98) return;
      function one(p, v, ink) { P.push([p, v, ink]); }
      var s = [LAMP.x, LAMP.light, LAMP.z], d = vsub(a.to, s), side = vnorm(vcross(d, vsub([c.x, c.y, c.z], s))), day = W.d.penned ? 1 : 1 - W.night, f = basis(), i;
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
      var F = new Float32Array(P.length * 4), C = new Uint8Array(F.buffer), light = mix([255, 188, 72], [255, 226, 160], 1 - day);
      P.forEach(function (p, i) { F.set(p[0], i * 4); C.set((p[2] ? [44, 36, 42] : light).concat(p[1] * 255), i * 16 + 12); });
      common(W.prog.rays);
      if (W.d.penned) gl.uniform1f(W.prog.rays.u.u_night, 0);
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
      [1.2, 3.2, 5.0].forEach(function (s) { W.grid.push([gx, gz + s, 5.44, 1.3, "wood"]); });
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
      for (k = -1; k < 18; k++) { p = at(0.965 - k * 0.0515, -0.74, -HALF - 0.95); beam(m, [p[0] - 0.62, p[1], p[2]], [p[0] + 0.62, p[1], p[2]], 1.25, 0.12, tint(PLANK, k % 2 ? 0.86 : 0.94)); W.grid.push([p[0], p[2], p[1] + 0.12, 0.95, "wood"]); if (k % 3 === 0) m.column(p[0], p[2] - 0.55, -1.2, p[1], 0.1, WOOD, { n: 4 }); }
      for (k = 0; k < 5; k++) beam(m, [x0 + 14.6, 0.46, z0 + 0.1 + k * 1.2], [x0 + 25.2, 0.46, z0 + 0.1 + k * 1.2], 1.1, 0.14, tint(PLANK, k % 2 ? 0.9 : 1));
      for (i = 0; i < 6; i++) for (j = 0; j < 3; j++) { W.grid.push([x0 + 15.4 + i * 1.85, z0 + 0.4 + j * 2.1, 0.6, 1.5, "wood"]); if (i % 5 === 0 && j !== 1) m.column(x0 + 15.0 + i * 1.95, z0 + 0.1 + j * 2.4, -1.2, 0.46, 0.14, WOOD, { n: 4 }); }
      [[26.0, 2.5, 1.3, 2.2], [19.6, 6.5, 3.4, 1.3]].forEach(function (q) { beam(m, [x0 + q[0] - q[2] / 2, 0.16, z0 + q[1]], [x0 + q[0] + q[2] / 2, 0.16, z0 + q[1]], q[3], 0.14, tint(PLANK, 0.92)); for (i = -1; i <= 1; i++) W.grid.push([x0 + q[0] + i * Math.max(0, q[2] / 2 - 0.65), z0 + q[1] + i * Math.max(0, q[3] / 2 - 0.65), 0.3, 0.8, "wood"]); });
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
    function refinery(m, mid, d) {
      if (!d) return;
      var X = LANDS.refinery[0], Z = LANDS.refinery[1], S = WORKS, few = W.phone, lit = !!d.night, rnd = seeded(61), T = Math.PI / 8, was = mid.n, i, j, k, a, b, c, n, R, H;
      var STONE = rgb("#9c9382"), WOOD = rgb("#7b5a3c"), PLANK = rgb("#a98a62"), DARK = rgb("#4d3f33"), IRON = rgb("#5d6564"), SLATE = rgb("#53636b"), HOLE = rgb("#17130f"), PALE = rgb("#e9e0cd"), SLAG = rgb("#57514b"), SILVER = rgb("#e2e9eb"), ROUGH = rgb("#aab3b5"), HEAT = rgb("#eef3f2");
      function P(u, y, v) { return [X + u, y, Z + v]; }
      function box(M, u0, u1, y0, y1, v0, v1, col) { beam(M, P(u0, y0, (v0 + v1) / 2), P(u1, y0, (v0 + v1) / 2), v1 - v0, y1 - y0, col); }
      function bar(M, p, q, w, col, thin) { spar(M, P(p[0], p[1], p[2]), P(q[0], q[1], q[2]), w, thin || w, col, { shade: 0.95 }); }
      function post(u, v, y0, y1, r, col, o) { m.column(X + u, Z + v, y0, y1, r, col, o); }
      function chute(p, q) {
        beam(m, P(p[0], p[1], p[2]), P(q[0], q[1], q[2]), 0.66, 0.06, DARK);
        [-0.33, 0.33].forEach(function (s) { beam(m, P(p[0], p[1], p[2] + s), P(q[0], q[1], q[2] + s), 0.07, 0.26, tint(PLANK, s > 0 ? 1 : 0.9)); });
      }
      function roll(u, y, r, v0, v1) {
        var cap = [], n = few ? 9 : 14;
        for (i = 0; i < n; i++) { a = i / n * 6.2832; b = (i + 1) / n * 6.2832; cap.push(P(u + r * Math.cos(a), y + r * Math.sin(a), v1)); m.face([P(u + r * Math.cos(a), y + r * Math.sin(a), v0), P(u + r * Math.cos(b), y + r * Math.sin(b), v0), P(u + r * Math.cos(b), y + r * Math.sin(b), v1), P(u + r * Math.cos(a), y + r * Math.sin(a), v1)], tint(IRON, i % 2 ? 0.94 : 1.06), { out: P(u, y, (v0 + v1) / 2), shade: 0.9 }); }
        m.face(cap, tint(IRON, 1.22), { out: P(u, y, v0) });
        for (i = 0; i < 3; i++) { a = i * 1.0472 + u; bar(mid, [u - r * 0.8 * Math.cos(a), y - r * 0.8 * Math.sin(a), v1 + 0.05], [u + r * 0.8 * Math.cos(a), y + r * 0.8 * Math.sin(a), v1 + 0.05], 0.06, tint(IRON, 0.7)); }
      }
      function gem(p, r, how, turn) {
        var cut = how === "new" || how === "true", tall = how === "true" ? 2.7 : cut ? 1.5 : how === "rests" ? 0.45 : 1.0, w = how === "true" ? 0.66 : 1, col = cut ? SILVER : ROUGH, o = { n: few ? 5 : 6, turn: turn, foot: r * w * 0.72, open: true, glow: cut ? 0.16 : 0 };
        if (how === "false") { [-1, 1].forEach(function (s) { m.column(p[0] + s * r * 0.66, p[2] + s * r * 0.2, p[1], p[1] + r * (s > 0 ? 0.5 : 0.85), r * 0.34, tint(SLAG, s > 0 ? 1.05 : 0.9), { n: 5, turn: turn + s, foot: r * 0.62, tilt: [s * -0.28 * r, 0.1 * r] }); }); return; }
        m.column(p[0], p[2], p[1], p[1] + r * tall * 0.58, r * w, col, o);
        m.column(p[0], p[2], p[1] + r * tall * 0.58, p[1] + r * tall, r * w * 0.36, tint(col, 1.05), { n: o.n, turn: turn, foot: r * w, glow: o.glow, lidGlow: o.glow * 2 });
      }
      function near(u) { W.near.mid.push([X + u, Z - 0.5, was, mid.n - was]); was = mid.n; }
      function spot(t, u, v, b_) { W.things.push(Object.assign({ d: d, x: X + u, z: Z + v, r: 1.5, y0: 0, y1: b_[3], box: [X + b_[0], X + b_[1], b_[2], b_[3], Z + b_[4], Z + b_[5]] }, t)); }
      function piece(q, p, r, tall) { var t = { kind: "nugget", q: q, d: d, x: p[0], z: p[2], r: Math.max(r * 1.3, 0.2), y0: p[1] - 0.1, y1: p[1] + tall }; W.things.push(t); W.ore.push(t); }
      var D = S.deck, long = (D[1] - D[0]) / 3, wide = (D[3] - D[2]) / 4;
      for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) box(m, D[0] + j * long, D[0] + (j + 1) * long - 0.06, D[4] - 0.15, D[4], D[2] + i * wide, D[2] + (i + 1) * wide - 0.05, tint(PLANK, 0.88 + 0.16 * rnd()));
      for (i = 0; i <= 6; i++) [D[2] + 0.3, D[3] - 0.3].forEach(function (v) { post(D[0] + 0.3 + i * (D[1] - D[0] - 0.6) / 6, v, -1.2, D[4] - 0.14, 0.13, WOOD, { n: 4 }); });
      a = (D[3] - D[2]) / 2; for (i = 0; i < 5; i++) W.rocks.push({ x: X + D[0] + a + i * (D[1] - D[0] - 2 * a) / 4, z: Z + D[2] + a, n: 4, turn: Math.PI / 4, r: a * Math.SQRT2, foot: a * Math.SQRT2, y0: D[4], y1: D[4], tilt: [0, 0], of: "wood" });
      c = S.at[0];
      beam(m, P(-19.5, -0.15, -1), P(c - 1.0, 8.6, -1), 0.95, 0.10, DARK);
      [-0.55, 0.55].forEach(function (v) { bar(m, [-19.5, 0.05, v - 1], [c - 0.9, 8.85, v - 1], 0.09, WOOD); [0.42, 0.72].forEach(function (u) { a = mix([-19.5, 0], [c - 1.0, 8.6], u); bar(m, [a[0], a[1], v - 1], [a[0] + 0.25, D[4] - 0.1, v * 1.5 - 1], 0.08, WOOD); }); });
      for (i = 0; i < 9; i++) { a = mix([-19.1, 0.5], [c - 1.3, 8.5], (i + 0.3) / 9); box(mid, a[0] - 0.24, a[0] + 0.24, a[1] - 0.05, a[1] + 0.30, -1.34, -0.66, tint(IRON, i % 2 ? 1 : 0.88)); }
      near(-16.5);
      box(m, c - 2.25, c + 2.25, D[4], 1.05, -2.95, 0.90, tint(STONE, 0.88)); box(m, c - 1.95, c + 1.95, 1.05, 2.30, -2.70, 0.68, STONE);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { bar(m, [c + q[0] * 1.72, 2.3, q[1] * 1.3 - 1], [c + q[0] * 1.32, 7.6, q[1] * 0.95 - 1], 0.17, WOOD, 0.14); });
      [[4.9, 1.54, 1.13], [7.5, 1.34, 0.96]].forEach(function (q) { [-1, 1].forEach(function (s) { bar(m, [c - q[1], q[0], s * q[2] - 1], [c + q[1], q[0], s * q[2] - 1], 0.12, tint(WOOD, 0.9)); bar(mid, [c + s * q[1], q[0], -q[2] - 1], [c + s * q[1], q[0], q[2] - 1], 0.10, tint(WOOD, 0.9)); }); });
      box(m, c - 1.45, c + 1.45, 2.30, 3.00, -1.62, -0.38, DARK);
      [0.05, 1.25, 0.55, 1.75].forEach(function (up, i) { a = c - 0.99 + i * 0.66; bar(m, [a, 3.7 + up, -1], [a, 6.3 + up * 0.6, -1], 0.10, tint(WOOD, 1.15)); post(a, -1, 2.95 + up, 3.85 + up, 0.25, IRON, { n: 6, turn: i, foot: 0.29 }); });
      post(c, -1, 7.55, 8.95, 1.45, WOOD, { n: 4, turn: Math.PI / 4, foot: 0.55, lid: HOLE });
      near(c); chute([c + 1.5, 2.95, -1], [S.at[1] - 1.0, 2.62, -1]);
      c = S.at[1];
      roll(c - 0.97, 1.55, 0.94, -1.85, 0.10); roll(c + 0.97, 1.55, 0.94, -1.85, 0.10);
      [-2.0, 0.32].forEach(function (v) { [-1, 1].forEach(function (s) { bar(m, [c + s * 2.35, D[4], v], [c + s * 2.05, 3.05, v], 0.12, WOOD); }); bar(m, [c - 2.2, 3.05, v], [c + 2.2, 3.05, v], 0.13, WOOD); bar(mid, [c - 2.3, 0.62, v], [c + 2.3, 0.62, v], 0.11, tint(WOOD, 0.85)); });
      box(m, c + 1.9, c + 2.8, 3.1, 3.95, -1.5, -0.5, tint(PLANK, 0.95)); chute([c + 2.3, 3.0, -1], [c + 0.9, 2.66, -1]);
      near(c); chute([c + 1.5, 0.95, -1], [S.at[2] - 1.6, 0.78, -1]);
      c = S.at[2];
      [[D[4] - 0.1, 1.7, 1.72, 1.95, 0.94], [1.7, 3.3, 1.25, 1.72, 1.02], [3.3, 5.0, 0.54, 1.25, 0.92], [5.0, S.top - 0.45, 0.42, 0.54, 1]].forEach(function (q) { post(c, -1, q[0], q[1], q[2], tint(STONE, q[4]), { n: 8, turn: T, foot: q[3], open: true, dark: 0.6 }); });
      post(c, -1, S.top - 0.45, S.top, 0.60, tint(STONE, 0.84), { n: 8, turn: T, foot: 0.46, lid: HOLE });
      [[1.62, 1.82, 1.79], [3.22, 3.40, 1.33]].forEach(function (q) { mid.column(X + c, Z - 1, q[0], q[1], q[2], IRON, { n: 8, turn: T, foot: q[2] + 0.02 }); });
      a = [[-0.95, D[4]], [0.95, D[4]], [0.95, 1.55], [0, 2.5], [-0.95, 1.55]]; b = [[-0.52, D[4]], [0.52, D[4]], [0.52, 1.28], [0, 1.92], [-0.52, 1.28]];
      m.face(b.map(function (q) { return P(c + q[0], q[1], 0.97); }), lit ? HEAT : HOLE, { out: P(c, 1.2, -1), glow: lit ? 0.95 : 0, plain: true });
      m.face(a.map(function (q) { return P(c + q[0], q[1], 0.95); }), tint(STONE, 1.08), { out: P(c, 1.2, -1) });
      [[1, 2], [2, 3], [3, 4], [4, 0]].forEach(function (q) { var A = a[q[0]], B = a[q[1]]; m.face([P(c + A[0], A[1], 0.95), P(c + B[0], B[1], 0.95), P(c + B[0], B[1], -0.6), P(c + A[0], A[1], -0.6)], tint(STONE, 0.9), { out: P(c, 1.2, 0) }); });
      [-0.26, 0, 0.26].forEach(function (u) { bar(mid, [c + u, D[4], 1.0], [c + u, 1.92 - Math.abs(u) * 1.25, 1.0], 0.032, HOLE); }); bar(mid, [c - 0.52, 1.0, 1.0], [c + 0.52, 1.0, 1.0], 0.032, HOLE);
      if (lit) { W.dots.push([X + c, 1.1, Z + 1.25, 4, 0.3, 1, 2.6, rgb("#e3eced"), 0.30]); for (i = 0; i < (few ? 4 : 6); i++) W.dots.push([X + c, S.top, Z - 1, 3, rnd(), 0.8, 1.0, rgb("#8d8880"), 0.34]); }
      near(c); chute([c + 1.7, 0.92, -1], [S.at[3] - 0.9, 0.80, -1]);
      c = S.sign[0]; b = S.sign[1]; tag("bare", [m, mid]);
      [-1.1, 1.1].forEach(function (s) { bar(m, [c + s, D[4], b - 0.1], [c + s, 2.95, b - 0.1], 0.08, WOOD); });
      box(m, c - 1.32, c + 1.32, 1.45, 2.66, b - 0.05, b + 0.05, PALE); [-1, 1].forEach(function (s) { bar(m, [c + s * 1.5, 2.72, b], [c, 3.22, b], 0.07, tint(WOOD, 0.9)); });
      for (j = 0; j < 2; j++) for (i = 0, n = d.grade ? [d.grade.loop.n, d.grade.single.n][j] : 0, k = d.grade ? d.grade.early : 30; i < k; i++) { a = c - 1.18 + 2.36 * (i + 0.25) / k; mid.face([P(a, 2.16 - j * 0.5, b + 0.06), P(a + 1.18 / k, 2.16 - j * 0.5, b + 0.06), P(a + 1.18 / k, 2.50 - j * 0.5, b + 0.06), P(a, 2.50 - j * 0.5, b + 0.06)], i < n ? DARK : tint(PALE, 0.84), { out: P(a, 2, 0), plain: true }); }
      tag(null, [m, mid]); near(c);
      c = S.at[3];
      [-1, 1].forEach(function (s) { bar(m, [c + s * 1.25, D[4], -1], [c + s * 0.95, 5.1, -1], 0.15, WOOD, 0.12); bar(mid, [c + s * 1.9, D[4], -1], [c + s * 1.12, 2.7, -1], 0.08, tint(WOOD, 0.9)); });
      bar(m, [c - 1.25, 5.1, -1], [c + 1.25, 5.1, -1], 0.17, tint(WOOD, 0.9)); bar(mid, [c, 5.0, -1], [c, 3.4, -1], 0.035, HOLE);
      post(c, -1, 2.35, 3.45, 0.52, IRON, { n: 4, turn: Math.PI / 4, foot: 0.72 });
      post(c, -1, D[4], 1.02, 0.66, tint(IRON, 0.85), { n: 8, turn: T, foot: 0.98 }); post(c, -1, 1.02, 1.22, 0.86, tint(IRON, 1.1), { n: 8, turn: T });
      if (lit) [-1, 1].forEach(function (s) { mid.column(X + c + s * 0.26, Z - 1 + s * 0.06, 1.22, 1.46, 0.10, tint(SLAG, 1.15), { n: 5, turn: s, foot: 0.2 }); });
      near(c); chute([c + 1.0, 1.18, -0.8], [S.pan[0] - 1.1, 1.02, 0.0]);
      c = S.pan[0]; b = S.pan[1]; n = few ? 10 : 16;
      for (i = 0; i < 3; i++) { a = i * 2.0944 + 0.5; bar(m, [c + 0.95 * Math.cos(a), D[4], b + 0.95 * Math.sin(a)], [c + 0.6 * Math.cos(a), 0.86, b + 0.6 * Math.sin(a)], 0.08, WOOD); }
      post(c, b, 0.80, 1.14, 1.24, IRON, { n: n, foot: 0.86, open: true, dark: 0.7 }); m.column(X + c, Z + b, 0.84, 0.98, 0.98, tint(IRON, 1.05), { n: n, foot: 0.9, lid: tint(SLATE, 1.15) });
      a = ring(X + c, 1.14, Z + b, 1.24, n, 0); k = ring(X + c, 0.98, Z + b, 0.96, n, 0); for (i = 0; i < n; i++) { j = (i + 1) % n; m.face([a[i], a[j], k[j], k[i]], tint(IRON, 1.3), { shade: 0.9 }); }
      d.nuggets.forEach(function (q, i) {
        var t = 1.5708 + i * 2.0944, p = P(c + 0.52 * Math.cos(t), 0.98, b + 0.52 * Math.sin(t)), how = q.state === "true" || q.state === "false" || q.state === "rests" ? q.state : "new", r = 0.29;
        gem(p, r, how, t); piece(q, p, r, how === "true" ? r * 2.8 : r * 1.6);
        if (how !== "false" && how !== "rests") W.dots.push([p[0], p[1] + 0.25, p[2], 4, rnd(), 1, 1.5, rgb("#e6eef0"), 0.28]);
      });
      c = S.rack[0]; b = S.rack[1];
      for (i = 0; i < 3; i++) box(m, c - 2.25, c + 2.25, i ? 0.80 + i * 0.46 : D[4], 1.00 + i * 0.46, b - (i + 1) * 0.34, b - i * 0.34, tint(PLANK, 0.94 + 0.05 * i));
      [-2.17, 0, 2.17].forEach(function (u) { [[1, 1.26], [2, 1.72]].forEach(function (q) { bar(mid, [c + u, D[4], b - 0.17 - q[0] * 0.34], [c + u, q[1], b - 0.17 - q[0] * 0.34], 0.055, tint(WOOD, 0.9)); }); });
      for (i = 0; i < 6; i++) { a = c - 2.2 + i * 0.88; bar(m, [a, i % 5 ? 1.9 : D[4], b - 1.06], [a, 2.75, b - 1.06], 0.06, WOOD); if (i < 5) [[a, a + 0.44], [a + 0.88, a + 0.44]].forEach(function (q) { bar(mid, [q[0], 2.75, b - 1.06], [q[1], 3.42, b - 1.06], 0.05, WOOD); }); }
      d.rack.forEach(function (q) {
        var up = Math.floor(q.place / 10) % 3, r = 0.135, how = q.state === "true" || q.state === "false" || q.state === "rests" ? q.state : "open", p = P(c - 1.98 + 0.44 * (q.place % 10), 1.00 + up * 0.46, b - 0.17 - up * 0.34);
        gem(p, r, how, q.place * 2.4); piece(q, p, r, how === "true" ? r * 2.8 : r * 1.3);
      });
      near(c);
      beam(m, P(-10.4, 2.90, -3.75), P(13.4, 2.52, -3.75), 0.60, 0.07, DARK); [-0.3, 0.3].forEach(function (s) { beam(m, P(-10.4, 2.90, s - 3.75), P(13.4, 2.52, s - 3.75), 0.06, 0.28, tint(WOOD, 0.8)); });
      beam(m, P(13.2, 2.52, -3.6), P(S.heap[0] - 0.5, 2.36, S.heap[1] - 0.9), 0.60, 0.07, DARK);
      for (i = 0; i < 6; i++) bar(m, [-9.9 + i * 4.6, -1.2, -3.75], [-9.9 + i * 4.6, 2.9 - i * 0.073, -3.75], 0.10, WOOD);
      S.at.slice(0, 4).forEach(function (u, i) { bar(m, [u + 0.4, 3.25 - i * 0.08, -2.3], [u + 0.7, 3.0 - i * 0.08, -3.6], 0.16, DARK); });
      bar(m, [12.3, 1.55, -3.75], [-14.5, 1.75, -3.75], 0.085, SLATE); bar(m, [-14.5, 1.75, -3.75], [-13.3, 7.9, -1.7], 0.085, SLATE); bar(m, [12.3, 1.55, -3.75], [12.3, 1.2, -3.1], 0.085, SLATE);
      n = Math.min(d.slag.n || 0, S.most); R = Math.max(0.7, 0.26 * Math.sqrt(n)); H = n ? 0.20 + 0.52 * R : 0.15; a = S.heap;
      post(a[0], a[1], -1.3, 0.14, R + 0.30, tint(SLAG, 0.9), { n: 11, foot: R + 0.45 }); if (n) post(a[0], a[1], 0.1, H, 0.25, tint(SLAG, 0.82), { n: 9, foot: R * 0.98 });
      for (k = 0; k < n; k++) { var q_ = R * Math.sqrt((k + 0.5) / n), t_ = k * 2.39996, y_ = 0.06 + (H - 0.05) * (1 - q_ / R), s_ = 0.15 + 0.11 * rnd(); (k % 3 && !few ? mid : m).column(X + a[0] + q_ * Math.cos(t_), Z + a[1] + q_ * Math.sin(t_), y_, y_ + s_ * 1.25, s_ * 0.72, tint(SLAG, 0.84 + 0.42 * rnd()), { n: few ? 4 : 5, turn: k, foot: s_ * 1.1, tilt: [0.05 * Math.cos(k), 0.05 * Math.sin(k * 1.7)] }); }
      near(a[0]);
      spot({ kind: "refinery", first: true }, -17.0, -1, [-20.0, -14.1, 0, 5.2, -1.7, -0.3]);
      [[-14.1, -9.5, 0, 8.9, -2.95, 0.9], [-8.7, -3.3, 0, 3.9, -2.2, 0.5], [-2.9, 1.0, 0, 3.4, -3, 1], [3.6, 6.6, 0, 5.3, -1.9, 0], [8.7, 11.3, 0, 1.2, -0.8, 1.8]].forEach(function (b_, i) { spot({ kind: "round", q: d.rounds[i], up: [[5.6, 4.6], [4.4, 3.6], [6.6, 5.2], [5.9, 4.6], [4.1, 3.5]][i] }, S.at[i], i === 4 ? S.pan[1] : -1, b_); });
      spot({ kind: "round", q: d.rounds[4], flat: true }, c, b - 0.5, [c - 2.3, c + 2.3, 0, 3.4, b - 1.1, b]);
      spot({ kind: "furnace" }, S.sign[0], S.sign[1], [S.sign[0] - 1.35, S.sign[0] + 1.35, 1.2, 3.0, S.sign[1] - 0.1, S.sign[1] + 0.1]);
      W.things.push({ kind: "slag", d: d, x: X + a[0], z: Z + a[1], r: R + 0.2, y0: 0, y1: H + 0.35 });
      spot({ kind: "refinery", flat: true }, S.at[2], -1, [S.at[2] - 1.2, S.at[2] + 1.2, 3.4, S.top, -2.2, 0.2]); spot({ kind: "refinery", flat: true }, -2, 0, [D[0], D[1], 0, D[4] + 0.02, D[2], D[3]]);
    }
    var STUDIO = { mid: -0.75, a: 10.15, back: -4.6, front: 4.4, w: 7.2, low: 4.5, high: 12.6, door: 1.6, floor: 0.6, step: 0.28, top: 19.4, mast: 8.9, posts: [[-8.6, 12.6], [8.6, 12.6], [-11.4, 6.2], [11.2, 6.4]], barrel: [9.7, 5.4], ribs: [[-11.9, 0.95], [-13.2, 0.80], [-14.4, 0.60]], bow: [[10.35, 0.95, 2.5], [12.25, 0.95, 1.15]] };
    var HULK = [[-10.6, 2.7, 2.1, 3.10], [-7.6, 3.85, 3.3, 3.50], [-4.6, 4.12, 3.9, 3.56], [-1.95, 4.18, 4.05, 3.58], [1.95, 4.18, 4.05, 3.62], [5.0, 4.05, 3.7, 3.72], [8.0, 3.35, 2.6, 3.90], [10.7, 2.05, 1.05, 4.10], [12.9, 0.16, 0.10, 4.30]];
    var SCREEN_VS = "attribute vec3 a_pos; attribute vec2 a_uv; uniform mat4 u_vp; uniform float u_rise; varying vec3 v_w; varying vec2 v_uv; void main() { vec3 w = a_pos; float up = smoothstep(0.0, 1.0, u_rise * 3.4 - length(w.xz) * 0.0044); w.y = w.y * up - (1.0 - up) * 3.0; v_w = w; v_uv = a_uv; gl_Position = u_vp * vec4(w, 1.0); }";
    var SCREEN_FS = HEAD + "\nuniform sampler2D u_air; varying vec3 v_w; varying vec2 v_uv; void main() { vec3 d = v_w - u_eye; float t = length(d); vec3 c = texture2D(u_air, v_uv).rgb * mix(1.0, 0.90, u_night); gl_FragColor = vec4(mix(c, mist(), fogged(t) * 0.6) * paper().rgb, 1.0); }";
    function studio(m, mid) {
      var X = LANDS.studio[0], Z = LANDS.studio[1], S = STUDIO, few = W.phone, f = S.front, d = S.door, i, j, k, rnd = seeded(23), OAK = rgb("#7d6a52"), DARK = rgb("#56483a"), DECK = rgb("#9c8a6c"), HOLE = rgb("#1d1713"), ROPE = rgb("#3b332b"), CLOTH = rgb("#e4d9c2"), INK = rgb("#17383a"), FLAG = rgb("#54344e"), WARM = rgb("#ffd9a0");
      function P(x, y, z) { return [X + x, y, Z + z]; }
      function wood(M, a, b, wa, wb, col) { spar(M, P(a[0], a[1], a[2]), P(b[0], b[1], b[2]), wa, wb, col || DARK, { shade: 0.95 }); }
      var w = S.w + 0.42, lo = S.low - 0.42, hi = S.high + 0.42;
      m.face([P(-S.w, S.low, f + 0.04), P(S.w, S.low, f + 0.04), P(S.w, S.high, f + 0.04), P(-S.w, S.high, f + 0.04)], INK, { out: P(0, 8, 0), plain: true });
      [[-w, -S.w, lo, hi], [S.w, w, lo, hi], [-S.w, S.w, lo, S.low], [-S.w, S.w, S.high, hi]].forEach(function (q) { m.face([P(q[0], q[2], f + 0.18), P(q[1], q[2], f + 0.18), P(q[1], q[3], f + 0.18), P(q[0], q[3], f + 0.18)], INK, { out: P(0, 8, 0) }); });
      [[[-w, lo], [-w, hi]], [[-w, hi], [w, hi]], [[w, hi], [w, lo]], [[w, lo], [-w, lo]]].forEach(function (q) { m.face([P(q[0][0], q[0][1], f - 0.2), P(q[1][0], q[1][1], f - 0.2), P(q[1][0], q[1][1], f + 0.18), P(q[0][0], q[0][1], f + 0.18)], tint(INK, 0.8), { out: P(0, 8.5, f), shade: 0.8 }); });
      m.face([P(-w, lo, f - 0.2), P(w, lo, f - 0.2), P(w, hi, f - 0.2), P(-w, hi, f - 0.2)], tint(INK, 1.15), { out: P(0, 8, f), plain: true });
      for (j = -4; j <= 6; j++) for (i = -5; i <= 4; i++) {
        var px = (i + (Math.abs(j) % 2) / 2 + 0.25) * 3.12, pz = j * 2.7 + 0.8, court = i > -5 && i < 4 && j > -4 && j < 6, tone = 0.93 + 0.11 * rnd(), lot = rnd(), y = court && !(Math.abs(px) > 11 && (j === 5 || j === -3)) ? S.floor : S.step;
        if (!court && (Math.hypot(px / 15.4, (pz - 3.5) / 15) > 1 || lot < 0.16 && Math.abs(px) > 5)) continue;
        m.column(X + px, Z + pz, -1.4, y, 1.8, tint(rgb("#a1967e"), tone), { turn: Math.PI / 6, lid: tint(rgb("#ddd2ba"), tone), dark: 0.35 });
        W.grid.push([X + px, Z + pz, y, y === S.floor ? 2.0 : 1.8]);
      }
      var rows = few ? [0, 0.34, 0.67, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1], n = HULK.length;
      function at(s, k, side) { var q = HULK[s], b = q[2] + (q[1] - q[2]) * Math.pow(k, 0.8) + 0.15 * Math.sin(Math.PI * k) * Math.min(1, q[1]); return [q[0], 0.1 + (q[3] - 0.1) * k + 0.055 * side * b * k, side * b]; }
      function plank(s, r, side, gone) {
        var a = [at(s, rows[r], side), at(s + 1, rows[r], side), at(s + 1, rows[r + 1], side), at(s, rows[r + 1], side)].map(function (q) { return P(q[0], q[1], q[2]); }), last = r === rows.length - 2;
        m.face(a, gone ? HOLE : tint(last ? DARK : OAK, (last ? 1 : r % 2 ? 0.90 : 1.02) + 0.10 * (rnd() - 0.5)), { out: P((HULK[s][0] + HULK[s + 1][0]) / 2, 1.8, 0), shade: [0.62 + 0.3 * rows[r], 0.62 + 0.3 * rows[r], 0.62 + 0.3 * rows[r + 1], 0.62 + 0.3 * rows[r + 1]], plain: gone });
        if (gone) [0.3, 0.72].forEach(function (u) { var lo = mix(a[0], a[1], u), hi = mix(a[3], a[2], u); m.face([[-0.13, lo], [0.13, lo], [0.13, hi], [-0.13, hi]].map(function (q) { return [q[1][0] + q[0], q[1][1], q[1][2] + 0.03 * side]; }), tint(OAK, 0.8), { out: P(q0(s), 1.8, 0), shade: 0.7 }); });
      }
      function q0(s) { return (HULK[s][0] + HULK[s + 1][0]) / 2; }
      [1, -1].forEach(function (side) { for (i = 0; i < n - 1; i++) for (k = 0; k < rows.length - 1; k++) if (side < 0 || i !== 3) plank(i, k, side, side > 0 && (i === 1 && k === 1 || i === 5 && k === (few ? 1 : 2)) || side < 0 && i === 4 && k === 1); });
      for (i = 0; i < n - 1; i++) { var A = HULK[i], B = HULK[i + 1]; m.face([P(A[0], A[3] - 0.45 + 0.05 * A[1], A[1] - 0.1), P(B[0], B[3] - 0.45 + 0.05 * B[1], B[1] - 0.1), P(B[0], B[3] - 0.45 - 0.05 * B[1], 0.1 - B[1]), P(A[0], A[3] - 0.45 - 0.05 * A[1], 0.1 - A[1])], tint(DECK, i % 2 ? 0.94 : 1.02), { out: P(0, 0, 0), shade: 0.9 }); }
      m.face([P(3.0, 3.42, 1.0), P(5.4, 3.48, 1.0), P(5.3, 3.37, -1.5), P(3.1, 3.31, -1.5)], HOLE, { out: P(4, 0, 0), plain: true });
      m.face(rows.map(function (r) { var q = at(0, r, 1); return P(q[0] + 0.12, q[1], q[2]); }).concat(rows.slice().reverse().map(function (r) { var q = at(0, r, -1); return P(q[0] + 0.12, q[1], q[2]); })), HOLE, { out: P(0, 2, 0), plain: true });
      [1, -1].forEach(function (side) { for (k = 0; k < rows.length - 1; k++) { var a = at(0, rows[k], side), b = at(0, rows[k + 1], side), far = 0.4 + 1.3 * rnd(); m.face([P(a[0], a[1], a[2]), P(a[0] - far, (a[1] + b[1]) / 2 + 0.2 * (rnd() - 0.5), (a[2] + b[2]) / 2 * 0.97), P(b[0], b[1], b[2])], tint(OAK, 0.92 + 0.14 * rnd()), { out: P(a[0], 1.8, 0), shade: 0.85 }); } });
      wood(m, [-10.4, 0.42, 0], [-15.2, 0.52, 0.2], 0.20, 0.13);
      S.ribs.forEach(function (q) { [1, -1].forEach(function (s) {
        var L = [[0.2, 0.50, 0.16], [1.9, 0.70, 0.15], [2.75, 1.65, 0.13], [2.95, 3.0, 0.07]];
        for (k = few ? 1 : 0; k < 3; k++) wood(m, [q[0], 0.3 + L[k][1] * q[1], s * L[k][0] * q[1]], [q[0] - 0.06, 0.3 + L[k + 1][1] * q[1], s * L[k + 1][0] * q[1]], L[k][2], L[k + 1][2], OAK);
      }); });
      wood(m, [12.75, 0.1, 0], [13.1, 4.45, 0], 0.18, 0.15);
      wood(m, [10.2, 3.75, 0], [17.8, 8.1, 0.2], 0.20, 0.10);
      m.face([P(-1.95, 3.3, 4.2), P(1.95, 3.3, 4.2), P(1.95, 3.86, 4.18), P(-1.95, 3.82, 4.18)], DARK, { out: P(0, 2, 0) });
      m.face([P(-d, S.floor, f - 2.6), P(d, S.floor, f - 2.6), P(d, 3.1, f - 2.6), P(-d, 3.1, f - 2.6)], WARM, { out: P(0, 2, -6), glow: 0.75 });
      m.face([P(-d, 3.3, f - 0.1), P(d, 3.3, f - 0.1), P(d, 3.1, f - 2.6), P(-d, 3.1, f - 2.6)], DARK, { out: P(0, 6, 2), shade: 0.8, glow: 0.12 });
      [-d, d].forEach(function (x) { m.face([P(x, S.floor, f - 0.1), P(x, S.floor, f - 2.6), P(x, 3.1, f - 2.6), P(x, 3.3, f - 0.1)], tint(rgb("#c9a173"), 0.8), { shade: 0.8, glow: 0.18 }); });
      [[-2.42, 0.10], [-1.76, 0.02], [1.76, 0.04], [2.42, -0.06]].forEach(function (q) { wood(m, [q[0] + q[1], 0.3, f + 0.12], [q[0], 3.8, f + 0.02], 0.17, 0.15); });
      wood(m, [-2.7, 3.46, f + 0.05], [2.7, 3.40, f + 0.05], 0.16, 0.16);
      var one = [-S.mast - 0.28, 18.2, 3.66], two = [S.mast + 0.2, 14.6, 3.7];
      wood(m, [-S.mast, 0.2, 3.9], [-S.mast - 0.08, 9.6, 3.84], 0.38, 0.32); wood(m, [-S.mast - 0.08, 9.6, 3.84], one, 0.32, 0.19);
      wood(m, [S.mast, 0.2, 3.9], two, 0.38, 0.24);
      [[one, 0.19, 1.2], [two, 0.24, 1.5]].forEach(function (q) { [[-1, -1, 0.45], [1, -1, 0.8], [1, 1, 1], [-1, 1, 0.6]].forEach(function (c, i, C) { var e = C[(i + 1) % 4], t = q[0]; m.face([P(t[0] + c[0] * q[1], t[1], t[2] + c[1] * q[1]), P(t[0] + e[0] * q[1], t[1], t[2] + e[1] * q[1]), P(t[0] + (c[0] + e[0]) * q[1] * 0.4, t[1] + q[2] * c[2], t[2] + (c[1] + e[1]) * q[1] * 0.4)], i % 2 ? OAK : DARK, { out: P(t[0], t[1], t[2]), shade: 0.9 }); }); });
      wood(m, [-10.7, 13.66, 4.02], [10.6, 13.30, 4.02], 0.19, 0.15); wood(m, [-10.0, 3.98, 4.24], [9.9, 3.88, 4.24], 0.15, 0.13);
      var rags = few ? [0.1, 0.62, 0.3, 0.75, 0.2] : [0.05, 0.42, 0.16, 0.70, 0.30, 0.86, 0.48, 0.22, 0.60], cz = f - 0.66;
      rags.forEach(function (up, k) {
        var x0 = -w + 2 * w * k / rags.length, x1 = x0 + 2 * w / rags.length, z0 = cz + (k % 2 ? 0.12 : 0), z1 = cz + (k % 2 ? 0 : 0.12), y0 = lo + (hi - lo) * up, y1 = y0 + (k % 3 - 1) * 1.1, t0 = 13.44 - 0.017 * (x0 + w) - (k % 2 ? 0.16 : 0), t1 = 13.44 - 0.017 * (x1 + w) - (k % 2 ? 0 : 0.16);
        m.face([P(x0, t0, z0), P(x1, t1, z1), P(x1 - 0.1, y1, z1), P(x0 + (x1 - x0) * 0.55, Math.max(Math.min(y0, y1) - 0.9, lo), (z0 + z1) / 2), P(x0 + 0.08, y0, z0)], tint(CLOTH, k % 2 ? 0.94 : 1.01), { out: P(0, 8, 9), thin: 0.5 });
      });
      [[-1, [0.95, 0.42, 0.88, 0.60, 0.30, 0.74, 0.35]], [1, [0.90, 0.72, 0.34, 0.86, 0.55, 0.80, 0.28]]].forEach(function (q) { for (k = 0; k < 6; k++) { var a = 13.4 - 0.2 * (q[0] > 0) - k * 1.52, b = a - 1.52; m.face([P(q[0] * w, a, cz), P(q[0] * (w + q[1][k]), a, cz + 0.1), P(q[0] * (w + q[1][k + 1]), b, cz + 0.25), P(q[0] * w, b, cz)], tint(CLOTH, k % 2 ? 0.95 : 1), { out: P(0, 8, 9), thin: 0.5 }); } });
      [[lo + 1.4, 0.5], [hi - 1.6, -0.4]].forEach(function (q) { wood(m, [-w, q[0], f - 0.32], [w, q[0] + q[1], f - 0.32], 0.13, 0.13, OAK); });
      m.column(X + one[0] + 0.05, Z + 3.7, 15.0, 15.85, 0.95, OAK, { n: 6, foot: 0.66, open: true, dark: 0.6 }); m.column(X + one[0] + 0.05, Z + 3.7, 14.9, 15.04, 0.66, DARK, { n: 6 });
      m.face([P(one[0], 17.95, 3.68), P(-7.9, 17.72, 3.95), P(-7.9, 16.62, 3.95), P(one[0], 16.5, 3.68)], FLAG, { thin: 0.5 });
      [[[-7.9, 17.72], [-6.5, 17.86], [-7.0, 17.32]], [[-7.9, 17.72], [-7.0, 17.32], [-6.2, 17.05], [-7.1, 16.9]], [[-7.9, 17.72], [-7.1, 16.9], [-6.8, 16.5], [-7.9, 16.62]]].forEach(function (q, i) { m.face(q.map(function (p, j) { return P(p[0], p[1], j ? 3.62 : 3.95); }), tint(FLAG, i % 2 ? 0.86 : 1.08), { thin: 0.5 }); });
      function rope(M, a, b, sag, r) { var c = few ? 3 : 6, p = null; for (var i = 0; i <= c; i++) { var k = i / c, q = mix(a, b, k); q[1] -= sag * 4 * k * (1 - k); if (p) spar(M, P(p[0], p[1], p[2]), P(q[0], q[1], q[2]), r, r, ROPE, { thin: 0.3, plain: true }); p = q; } }
      var tip = [17.7, 8.05, 0.2], nest = [one[0], 15.1, 3.6];
      rope(m, [one[0], 17.4, 3.66], [two[0], 14.4, 3.7], 1.5, 0.06); rope(m, [two[0], 14.3, 3.7], tip, 1.1, 0.06);
      rope(mid, [one[0], 17.0, 3.66], [1.8, 13.55, 4.0], 0.8, 0.045); rope(mid, [S.mast + 0.1, 10.4, 3.8], tip, 1.4, 0.045); rope(mid, [two[0], 14.0, 3.7], [11.0, 3.95, 1.5], 0.7, 0.045);
      var feet = [[-10.3, 2.75, -2.4], [-9.2, 2.9, -2.9], [-8.0, 3.05, -3.3]];
      feet.forEach(function (q) { rope(mid, nest, q, 0.5, 0.045); });
      if (!few) [0.25, 0.4, 0.55, 0.7, 0.84].forEach(function (k) { var a = mix(nest, feet[0], k), b = mix(nest, feet[2], k); a[1] -= 2 * k * (1 - k); b[1] -= 2 * k * (1 - k); rope(mid, a, b, 0.08, 0.035); });
      rope(mid, [10.3, 13.2, 4.0], [10.6, 8.2, 4.3], 0, 0.045); mid.column(X + 10.6, Z + 4.3, 7.8, 8.25, 0.16, DARK, { n: 5 });
      [[-9.6, 8.6, 0.5, 2.6], [-6.9, 5.5, -0.25, 2.2], [7.6, 6.0, 0.15, 2.4]].forEach(function (q) { var c = Math.cos(q[2]) * q[3] / 2, s = Math.sin(q[2]) * q[3] / 2; wood(mid, [q[0] - c, S.floor + 0.06, q[1] - s], [q[0] + c, S.floor + 0.10, q[1] + s], 0.12, 0.10, OAK); });
      mid.column(X + S.barrel[0], Z + S.barrel[1], S.floor, S.floor + 0.95, 0.42, OAK, { n: 7, foot: 0.40, lid: DARK });
      S.posts.forEach(function (q) {
        mid.column(X + q[0], Z + q[1], S.floor, 3.1, 0.07, rgb("#4b4740"), { n: 4 }); mid.column(X + q[0], Z + q[1], 3.1, 3.95, 0.30, WARM, { n: 6, glow: 0.9, lidGlow: 1 }); mid.column(X + q[0], Z + q[1], 3.95, 4.2, 0.07, rgb("#4b4740"), { n: 6, foot: 0.38 });
        W.dots.push([X + q[0], 3.55, Z + q[1], 4, rnd(), 1, 4, WARM, 0.5]);
      });
      W.dots.push([X, 8.4, Z + f + 0.6, 4, 0.2, 1, 24, rgb("#cfe9e2"), 0.12]);
      var b = { t: "studio", x: X + S.mid, z: Z + (S.back + f) / 2, a: S.a, c: (f - S.back) / 2, y0: S.floor, y1: S.top, boxes: [[X - 10.9, X + 9.4, 0, 3.9, Z + S.back, Z + f + 0.2], [X - 9.4, X + 9.3, 3.9, 13.7, Z + 3.5, Z + f + 0.2]] };
      W.solid.push(b);
      S.bow.forEach(function (q) { W.solid.push({ t: "studio", x: X + q[0], z: Z, a: q[1], c: q[2], y0: S.floor, y1: 4.4, boxes: [[X + q[0] - q[1], X + q[0] + q[1], 0, 4.4, Z - q[2], Z + q[2]]] }); });
      W.things.push({ kind: "studio", x: X, z: Z, r: 9, y0: 0, y1: S.top, b: b, box: [X - 10.9, X + 13.2, 0, 13.7, Z + S.back, Z + f + 0.2] });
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
        var N = (Date.parse(d.asof) - Date.parse(q.day)) / 864e5 > 180 ? 3 : 4 + 2 * q.weight, line = [], W0 = [0, 0.13, 0.22, 0.36, 0.55][q.weight], way = r() < 0.5 ? 1 : -1, cx_ = (r() - 0.5) * w * 0.5, down = [0];
        for (i = 0; i < N; i++) down.push(down[i] + 0.35 + r());
        for (i = 0; i <= N; i++) {
          line.push([x + cx_, y + h_ / 2 - h_ * down[i] / down[N], W0 * Math.sin(Math.PI * Math.pow((i + 0.35) / (N + 0.7), 0.7)) * (0.7 + 0.6 * r())]);
          if (r() < 0.62 || Math.abs(cx_) > w * 0.36) way = cx_ > w * 0.30 ? -1 : cx_ < -w * 0.30 ? 1 : -way;
          cx_ = clamp(cx_ + way * w * (0.10 + 0.42 * r()), -w / 2, w / 2);
        }
        var ink = q.near ? NEW : OLD, tear = function (P_, more, off, col) { for (var i = 0; i < P_.length - 1; i++) { var a = P_[i], b = P_[i + 1]; m.face([onDam(a[0] - a[2] - more, a[1], off), onDam(a[0] + a[2] + more, a[1], off), onDam(b[0] + b[2] + more, b[1], off), onDam(b[0] - b[2] - more, b[1], off)], col, { out: in_ }); } };
        if (q.near) tear(line, 0.09, lift, TORN);
        tear(line, 0, lift + 0.03, ink);
        for (i = 1; i < q.weight && q.near; i++) {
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
    function nearby() {
      var c = W.cam, best = null;
      if (W.fly || W.go || !W.say || ![LANDS.mine, LANDS.refinery].some(function (q) { return Math.hypot(q[0] - c.x, q[1] - c.z) < 60; })) return null;
      W.ore.concat(W.things.filter(function (t) { return t.kind === "find"; })).forEach(function (t) {
        var dx = t.x - c.x, dz = t.z - c.z, l = Math.hypot(dx, dz) || 1, up = t.kind === "nugget" ? [Math.cos(c.pitch), (t.y0 + 0.15 - c.y) * Math.sin(c.pitch), Math.hypot(l, t.y0 + 0.15 - c.y)] : [1, 0, l];
        var off = Math.acos(clamp(((dx * Math.sin(c.yaw) - dz * Math.cos(c.yaw)) * up[0] + up[1]) / up[2], -1, 1)), far = l * (1 + 2 * off);
        if (l < (t.kind === "find" ? 5 : 3.3) && off < 0.75 && (!best || far < best.far)) best = { far: far, t: t };
      });
      return best && best.t;
    }
    function panned() {
      var t = nearby(), s = t && !(t.kind === "nugget" && W.reading && W.reading() === "card") && W.say(t);
      return s ? { near: true, low: true, x: t.x, y: t.y1 + 0.3, z: t.z, lead: s.title, text: (s.read ? s.read(W.phone) : s.texts.filter(Boolean).slice(0, 2)) } : null;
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
      tagPin(b, function () { var r = q.low && to ? p : project(q.x, q.y, q.z) || p; return [clamp(r[0] - wide / 2, 6, Math.max(6, to - wide - 6)), clamp(r[1] - tall - 10, top, Math.max(top, W.hh - tall - 8))]; }, [0, 0]);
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
        if (o < 1) { m.column(px, pz, -1.4, 0.9 + (1 - o) * 1.1 + rnd() * 0.2, 2.45, rgb("#6f8a55"), { turn: Math.PI / 6, lid: rgb("#93a56b"), dark: 0.35 }); W.grid.push([px, pz, 0.9 + (1 - o) * 1.1, 2.5, "grass"]); }
      }
      for (i = 0; i < 9; i++) { var pv = -11.2 + i * 1.45; m.column(x + 0.2 + 0.35 * Math.sin(i * 1.9), z + pv, lies(0, pv) - 0.3, lies(0, pv) + 0.24, 0.62, tint(STONE, 0.92), { n: 6, turn: i, lid: tint(STONE, 1.08 + 0.05 * (i % 2)) }); }
      [[-14.9, 0.42], [-13.5, 0.80]].forEach(function (q, n) { m.column(x + 0.2, z + q[0], -1.4, q[1], 1.0, tint(STONE, 0.9 + 0.06 * n), { n: 6, turn: n * 0.6, lid: tint(STONE, 1.1), dark: 0.4 }); W.grid.push([x + 0.2, z + q[0], q[1], 1.05]); });
      [[14.8, -1.8, 1.3], [4.8, -10.3, 1.2], [16.2, 3.0, 1.1], [-16.6, 3.0, 1.3], [-13.9, 9.0, 1.7], [5.4, 10.8, 1.2], [-7.6, 11.0, 1.1]].forEach(function (t) { var g = lies(t[0], t[1]); m.column(x + t[0], z + t[1], g - 0.2, 3.0 * t[2], 0.22, rgb("#6b4a30"), { n: 5 }); for (k = 0; k < 3; k++) m.column(x + t[0], z + t[1], (1.9 + k * 1.1) * t[2], (3.6 + k * 1.1) * t[2], 0.03, rgb("#2f7a5c"), { n: 7, foot: (1.5 - 0.34 * k) * t[2], thin: 0.5 }); });
      m.column(x + 1, z + 6.4, 1.4, 4.4, 2.85, PALE, { n: 4, turn: 0.785 });
      m.column(x + 1, z + 6.4, 4.4, 6.9, 0.05, rgb("#d9542b"), { n: 4, turn: 0.785, foot: 3.6 });
      box(m, 2.6, 3.0, 4.6, 6.9, 7.2, 7.6, STONE);
      box(m, -1.4, 3.4, 1.4, 2.05, 2.0, 4.5, WOOD); W.grid.push([x + 1, z + 3.1, 2.05, 1.8, "wood"]);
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
        W.grid.push([x + q[0] - 1.3, z + q[1], top, 1.9, "grass"], [x + q[0] + 1.3, z + q[1], top, 1.9, "grass"]);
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
    var FIELD = { at: [-12, -20.2], wide: 2.1, path: 0.35, deep: 3.0, top: 0.42 }, PIT = { floor: 8.2, rim: [6.1, 4.5], post: 7.35, y: 0.42, step: 0.84, top: 13.2 };
    function plotAt(i) { return LANDS.farm[0] + FIELD.at[0] + (i - 2) * (FIELD.wide + FIELD.path); }
    function field(m, mid) {
      var x = LANDS.farm[0] + FIELD.at[0], z = LANDS.farm[1] + FIELD.at[1], y = FIELD.top, a = 6.7, c = 2.45, i, j, k, STONE = rgb("#a59c88"), SOIL = rgb("#6d4c35"), WOOD = rgb("#8a6a48"), TURF = rgb("#93a56b"), COAT = rgb("#4a4238"), PALE = rgb("#efe7d6");
      function box(M, x0, x1, y0, y1, z0, z1, col) { beam(M, [x0, y0, (z0 + z1) / 2], [x1, y0, (z0 + z1) / 2], z1 - z0, y1 - y0, col); }
      var rim = cut(a, c, 0.9).map(function (p) { return [x + p[0], z + p[1]]; });
      m.face(rim.map(function (p) { return [p[0], y, p[1]]; }), TURF, { out: [x, -9, z] });
      rim.forEach(function (p, n) { var q = rim[(n + 1) % rim.length]; m.face([[p[0], -1.4, p[1]], [q[0], -1.4, q[1]], [q[0], y, q[1]], [p[0], y, p[1]]], STONE, { out: [x, 0, z], shade: [0.4, 0.4, 0.95, 0.95] }); });
      for (i = -2; i <= 2; i++) W.grid.push([x + i * 2.25, z, y, 2.6, "grass"]);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { W.grid.push([x + q[0] * 5.5, z + q[1] * 1.3, y, 1.25, "grass"]); });
      for (i = 0; i < 5; i++) {
        var u = plotAt(i), w = FIELD.wide / 2, d = FIELD.deep / 2;
        box(m, u - w, u + w, y - 0.1, y + 0.07, z - d, z + d, SOIL);
        for (j = 0; j < 4; j++) mid.face([[u - w + 0.12, y + 0.08, z - d + 0.42 + j * 0.72], [u + w - 0.12, y + 0.08, z - d + 0.42 + j * 0.72], [u + w - 0.12, y + 0.08, z - d + 0.58 + j * 0.72], [u - w + 0.12, y + 0.08, z - d + 0.58 + j * 0.72]], tint(SOIL, 0.66), { out: [u, 0, z] });
        box(mid, u - 0.05, u + 0.05, y, y + 0.62, z - d - 0.32, z - d - 0.22, WOOD);
        for (k = 0; k <= i; k++) box(mid, u - 0.14, u + 0.14, y + 0.56 - k * 0.1, y + 0.60 - k * 0.1, z - d - 0.35, z - d - 0.19, PALE);
      }
      u = x + a - 0.62; k = z + 0.5;
      m.column(u, k, y - 0.2, y + 2.3, 0.07, WOOD, { n: 5 }); beam(m, [u, y + 1.62, k - 0.95], [u, y + 1.70, k + 0.95], 0.09, 0.09, WOOD);
      m.column(u, k, y + 0.75, y + 1.78, 0.17, COAT, { n: 6, foot: 0.40, open: true, thin: 0.2 });
      [-1, 1].forEach(function (s) { mid.face([[u - 0.02, y + 1.76, k + s * 0.12], [u - 0.02, y + 1.72, k + s * 0.98], [u + 0.05, y + 1.18, k + s * 0.86], [u - 0.02, y + 1.40, k + s * 0.52], [u + 0.03, y + 1.02, k + s * 0.34]], COAT, { thin: 0.35 }); });
      m.column(u, k, y + 1.80, y + 2.12, 0.13, tint(PALE, 0.9), { n: 6, foot: 0.17 }); m.column(u, k, y + 2.10, y + 2.15, 0.36, COAT, { n: 7 }); m.column(u, k, y + 2.15, y + 2.50, 0.13, COAT, { n: 6, foot: 0.19, tilt: [0.04, 0.05] });
      W.things.push({ kind: "field", x: x, z: z, r: 5.2, y0: 0, y1: y + 2.4, box: [x - a, x + a, 0, y + 1.6, z - c, z + c] });
    }
    function maize(m, x, y, z, k, a, dead) {
      var tall = dead ? 1.15 + 0.3 * a : 0.12 + (1.55 + 0.3 * a) * k, n = k < 0.15 ? 2 : k < 0.5 ? 4 : 6, long = 0.14 + 0.46 * Math.min(1, k * 1.3), G = rgb(dead ? "#84694a" : k < 0.3 ? "#86a95c" : "#6f9b52"), lean = dead ? 0.35 : 0.06, i, t, h_, c, s;
      function on(up) { return [x + lean * up * Math.cos(a * 6.28), y + up * (dead ? 0.92 : 1), z + lean * up * Math.sin(a * 6.28)]; }
      if (k > 0.15 || dead) { var top = on(tall), w = 0.035; for (i = 0; i < 3; i++) { t = a * 6 + i * 2.094; c = Math.cos(t) * w; s = Math.sin(t) * w; m.face([[x - s, y, z + c], [x + s, y, z - c], [top[0], top[1], top[2]]], tint(G, 0.82 + 0.1 * i), { thin: 0.3 }); } }
      for (i = 0; i < n; i++) {
        t = a * 6.28 + i * 2.6; c = Math.cos(t); s = Math.sin(t); h_ = on(tall * (0.12 + 0.70 * i / n)); var e = long * (1 - 0.35 * i / n), up_ = dead ? -0.28 : 0.55;
        var q = [h_[0] + c * e * 0.55, h_[1] + e * up_, h_[2] + s * e * 0.55], f = [h_[0] + c * e, h_[1] + e * (dead ? -1.0 : 0.25), h_[2] + s * e];
        m.face([[h_[0] + s * 0.02, h_[1], h_[2] - c * 0.02], [q[0] - s * 0.055, q[1], q[2] + c * 0.055], f, [q[0] + s * 0.055, q[1], q[2] - c * 0.055]], tint(G, 0.88 + 0.06 * (i % 3)), { thin: 0.5 });
      }
      if (k > 0.72 && !dead) for (i = 0; i < 3; i++) { t = a * 6 + i * 2.1; h_ = on(tall - 0.02); m.face([[h_[0] - 0.012, h_[1], h_[2]], [h_[0] + 0.012, h_[1], h_[2]], [h_[0] + 0.12 * Math.cos(t), h_[1] + 0.24, h_[2] + 0.12 * Math.sin(t)]], rgb("#cdb98a"), { thin: 0.5 }); }
      if (k > 0.8 && !dead) { t = a * 6.28 + 1; h_ = on(tall * 0.52); c = 0.075 * Math.cos(t); s = 0.075 * Math.sin(t); m.column(h_[0] + c, h_[2] + s, h_[1] - 0.05, h_[1] + 0.25, 0.028, rgb(k < 1 ? "#a9b569" : "#d9a93c"), { n: 5, foot: 0.052 }); if (k >= 1) m.face([[h_[0] + c * 0.4, h_[1] - 0.07, h_[2] + s * 0.4], [h_[0] + c * 1.8 - s * 0.5, h_[1] + 0.05, h_[2] + s * 1.8 + c * 0.5], [h_[0] + c * 1.9, h_[1] + 0.14, h_[2] + s * 1.9]], tint(G, 1.1), { thin: 0.5 }); }
    }
    function corn_() {
      var L = W.crops || [], sign = W.phone + L.map(function (q) { return q.state + (q.state === "growing" ? Math.ceil(q.share * 20) : ""); }).join(), z = LANDS.farm[1] + FIELD.at[1], rows = W.phone ? 3 : 4, cols = W.phone ? 2 : 3;
      if (!W.gl || W.lost || W.corned === sign) return;
      W.corned = sign;
      var m = new Mesh(4096);
      tag("dull", [m]);
      L.slice(0, 5).forEach(function (q, i) {
        var rnd = seeded(77 + i), j, k;
        if (q.state === "empty") return;
        for (j = 0; j < rows; j++) for (k = 0; k < cols; k++) maize(m, plotAt(i) + (k - (cols - 1) / 2) * (1.7 / cols) + (rnd() - 0.5) * 0.12, FIELD.top + 0.07, z - FIELD.deep / 2 + 0.5 + j * (2.16 / (rows - 1 || 1)) + (rnd() - 0.5) * 0.1, q.state === "growing" ? Math.max(0.03, Math.ceil(q.share * 20) / 20 * 0.98) : 1, rnd(), q.state === "spoiled");
      });
      upload("corn", m);
      W.gl.bindBuffer(W.gl.ARRAY_BUFFER, null);
    }
    function pit(m, mid) {
      var x = LANDS.pit[0], z = LANDS.pit[1], T = Math.PI / 8, STONE = rgb("#a59c88"), WOOD = rgb("#8a6a48"), DARK = rgb("#4a382c"), SLATE = rgb("#53636b"), PALE = rgb("#efe7d6"), CORN = rgb("#d9b765"), BRASS = rgb("#9c8a5a"), i, k, a, b;
      function at(r, i, y) { var t = T + i * Math.PI / 4; return [x + r * Math.cos(t), y, z + r * Math.sin(t)]; }
      function high(q, y) { return [q[0], y, q[2]]; }
      m.column(x, z, -1.4, PIT.y, PIT.floor, STONE, { n: 8, turn: T, lid: tint(STONE, 1.08), dark: 0.4 }); W.grid.push([x, z, PIT.y, 7.9]);
      for (i = 0; i < 8; i++) {
        a = i; b = i + 1;
        m.face([at(PIT.rim[0], a, PIT.y), at(PIT.rim[0], b, PIT.y), at(PIT.rim[0], b, PIT.step), at(PIT.rim[0], a, PIT.step)], tint(WOOD, 0.95), { out: [x, PIT.y, z], shade: [0.6, 0.6, 0.95, 0.95] });
        m.face([at(PIT.rim[1], a, PIT.y), at(PIT.rim[1], b, PIT.y), at(PIT.rim[1], b, PIT.step), at(PIT.rim[1], a, PIT.step)], tint(WOOD, 0.8), { shade: [0.5, 0.5, 0.9, 0.9] });
        m.face([at(PIT.rim[0], a, PIT.step), at(PIT.rim[0], b, PIT.step), at(PIT.rim[1], b, PIT.step), at(PIT.rim[1], a, PIT.step)], tint(WOOD, 1.12), { out: [x, 0, z] });
        for (k = 0; k < 3; k++) { var g = mix(at(5.35, a, 0), at(5.35, b, 0), (1 + 2 * k) / 6); W.grid.push([g[0], g[2], PIT.step, 0.9]); }
        var p = at(PIT.post, i, 0);
        m.column(p[0], p[2], PIT.y, 5.7, 0.17, tint(WOOD, 0.9), { n: 6, foot: 0.24 }); mid.column(p[0], p[2], PIT.y, PIT.y + 0.42, 0.30, tint(STONE, 0.94), { n: 6 });
        var A = at(PIT.post, a, 0), B = at(PIT.post, b, 0), M_ = mix(A, B, 0.5);
        [[A, mix(A, B, 0.22)], [B, mix(B, A, 0.22)]].forEach(function (q) {
          m.face([high(q[0], 3.5), high(q[1], 4.55), high(q[1], 5.7), high(q[0], 5.7)], tint(PALE, 0.86), { out: [x, 4, z], thin: 0.2 });
          m.face([high(q[1], 4.55), high(M_, 5.35), high(M_, 5.7), high(q[1], 5.7)], tint(PALE, 0.86), { out: [x, 4, z], thin: 0.2 });
        });
        m.face([at(8.5, a, 5.5), at(8.5, b, 5.5), at(4.0, b, 7.7), at(4.0, a, 7.7)], tint(SLATE, i % 2 ? 1.06 : 0.96), { out: [x, 5, z], thin: 0.12 });
        m.face([at(4.0, a, 7.7), at(4.0, b, 7.7), [x, 12.3, z]], tint(SLATE, i % 2 ? 0.98 : 1.08), { out: [x, 6, z], thin: 0.12 });
        mid.face([at(4.0, a, 7.72), at(4.32, a, 7.62), [x, 12.5, z]], tint(SLATE, 0.7), {});
      }
      m.column(x, z, 12.2, 12.45, 0.16, BRASS, { n: 6 }); m.column(x, z, 12.45, 13.15, 0.07, CORN, { n: 7, foot: 0.17 });
      [0.4, 2.5, 4.6].forEach(function (t) { m.face([[x, 12.4, z], [x + 0.30 * Math.cos(t), 12.75, z + 0.30 * Math.sin(t)], [x + 0.22 * Math.cos(t + 0.5), 12.55, z + 0.22 * Math.sin(t + 0.5)]], rgb("#7fae6a"), { thin: 0.4 }); });
      m.column(x, z, PIT.y, PIT.y + 0.22, 0.55, STONE, { n: 8 }); m.column(x, z, PIT.y + 0.2, PIT.y + 2.35, 0.08, BRASS, { n: 6, foot: 0.16 });
      beam(m, [x - 1.25, PIT.y + 2.20, z], [x + 1.25, PIT.y + 2.32, z], 0.09, 0.09, BRASS);
      [[-1.2, 0.98, CORN], [1.2, 1.12, rgb("#c9a24a")]].forEach(function (q, n) {
        var y = PIT.y + q[1];
        mid.column(x + q[0], z, y, y + 0.09, 0.46, BRASS, { n: 9, foot: 0.30 });
        for (k = 0; k < 3; k++) { var t = k * 2.094 + 0.5; mid.face([[x + q[0] + 0.44 * Math.cos(t), y + 0.08, z + 0.44 * Math.sin(t)], [x + q[0] + 0.44 * Math.cos(t) + 0.02, y + 0.08, z + 0.44 * Math.sin(t)], [x + q[0], PIT.y + 2.22 + 0.05 * n, z]], DARK, {}); }
        if (n) for (k = 0; k < 4; k++) mid.column(x + q[0] + 0.16 * Math.cos(k * 1.7), z + 0.16 * Math.sin(k * 1.7), y + 0.08, y + 0.14 + 0.05 * k, 0.10, q[2], { n: 7 });
        else mid.column(x + q[0], z, y + 0.08, y + 0.42, 0.06, q[2], { n: 7, foot: 0.36 });
      });
      [[6.75, 0.62], [6.7, 1.5], [6.8, 2.55], [6.7, 3.4]].forEach(function (q, n) {
        var bx = x + q[0] * Math.cos(q[1]), bz = z + q[0] * Math.sin(q[1]);
        if (n % 2) { mid.column(bx, bz, PIT.y, PIT.y + 0.55, 0.20, tint(PALE, 0.82), { n: 6, foot: 0.30, turn: n }); mid.column(bx, bz, PIT.y + 0.55, PIT.y + 0.66, 0.15, tint(PALE, 0.95), { n: 5, foot: 0.08 }); }
        else { mid.column(bx, bz, PIT.y, PIT.y + 0.42, 0.36, WOOD, { n: 8, foot: 0.27 }); mid.column(bx, bz, PIT.y + 0.40, PIT.y + 0.66, 0.10, CORN, { n: 7, foot: 0.32 }); }
      });
      W.things.push({ kind: "pit", x: x, z: z, r: 8.0, y0: 0, y1: PIT.top });
    }
    function greens() {
      var L = LAMP, F = LANDS.farm, K = PIT, out = [], i;
      function bones(t, base, tall, walls, ledges, keep, hang) { var P = [].concat.apply([], walls.map(function (w) { return w.A; })), x = 0, z = 0; P.forEach(function (p) { x += p[0] / P.length; z += p[1] / P.length; }); out.push({ t: t, b: { walls: walls, ledges: ledges || [], keep: keep || [], hang: hang || [], base: base, top: base + tall, look: "own", x: x, z: z } }); }
      function wall(A, ya, yb, o) { o = o || {}; return { A: A, B: o.B || A, ya: ya, yb: yb, skip: o.skip || null, lid: !!o.lid }; }
      function from(x, z, P) { return P.map(function (p) { return [x + p[0], z + p[1]]; }); }
      var stair = wall(from(L.x, L.z, cut(2.63, 2.63, 2.63 * 0.586)), 0.45, 0.95, { lid: true }), low = wall(from(L.x, L.z, cut(2.72, 2.72, 2.72 * 0.586)), 0, 0.45, { lid: true });
      bones("the lamp", 0.95, 15, [0, 1, 2, 3].map(function (i) { var a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return wall([[2.2, -0.38], [2.74, -0.38], [2.74, 0.38], [2.2, 0.38]].map(function (q) { return [L.x + q[0] * c - q[1] * s, L.z + q[0] * s + q[1] * c]; }), 0.95, 5.2, { skip: [0, 0, 0, 1] }); }),
        [{ w: stair, I: null }, { w: low, I: null }], [[L.x - 4, L.x + 0.3, L.z - 0.3, L.z + 4]]);
      var hy = lies(1, 6.4), by = lies(10.6, 4.4), wy = lies(8.2, -6.4);
      bones("the farmhouse", hy, 10, [wall(from(F[0] + 1, F[1] + 6.4, rect(0, 0, 2.015, 2.015)), hy, 4.4)], [], [[F[0] - 1.7, F[0] + 3.7, F[1] + 1.7, F[1] + 4.7]]);
      bones("the barn", by, 10, [wall(from(F[0], F[1], [[7.6, 7.6], [13.6, 7.6], [13.6, 1.2], [7.6, 1.2]]), by, by + 3.1)], [], [[F[0] + 7.4, F[0] + 13.8, F[1] - 0.5, F[1] + 1.7]]);
      var well = wall(from(F[0] + 8.2, F[1] - 6.4, ring(0, 0, 0, 0.95, 8, 0).map(function (p) { return [p[0], p[2]]; })), wy, wy + 0.95, { lid: true });
      bones("the well", wy, 4, [well], [{ w: well, I: from(F[0] + 8.2, F[1] - 6.4, ring(0, 0, 0, 0.7, 8, 0).map(function (p) { return [p[0], p[2]]; })) }]);
      var posts = [], hang = [];
      for (i = 0; i < 8; i++) {
        var t = Math.PI / 8 + i * Math.PI / 4, px = LANDS.pit[0] + K.post * Math.cos(t), pz = LANDS.pit[1] + K.post * Math.sin(t), u = Math.PI / 8 + (i + 1) * Math.PI / 4, qx = LANDS.pit[0] + K.post * Math.cos(u), qz = LANDS.pit[1] + K.post * Math.sin(u);
        posts.push(wall(ring(px, 0, pz, 0.19, 6, 0).map(function (p) { return [p[0], p[2]]; }), K.y, 5.6));
        [0.15, 0.3, 0.7, 0.85].forEach(function (k) { var e = k < 0.5 ? k : 1 - k, y = e < 0.22 ? 3.5 + (4.55 - 3.5) * e / 0.22 : 4.55 + (5.35 - 4.55) * (e - 0.22) / 0.28; hang.push([px + (qx - px) * k, y - 0.05, pz + (qz - pz) * k, i]); });
      }
      bones("the Futures Market", K.y, 15, posts, [], [], hang);
      if (W.d.refinery) {
        var X = LANDS.refinery[0], Z = LANDS.refinery[1], c = WORKS.at[0], k = WORKS.at[2], D = WORKS.deck[4];
        bones("the refinery", D, 10, [wall(from(X, Z, [[c - 2.25, 0.9], [c + 2.25, 0.9], [c + 2.25, -2.95], [c - 2.25, -2.95]]), D, 1.05),
          wall(from(X + k, Z - 1, ring(0, 0, 0, 1.95, 8, Math.PI / 8).map(function (p) { return [p[0], p[2]]; })), D, 1.7, { B: from(X + k, Z - 1, ring(0, 0, 0, 1.72, 8, Math.PI / 8).map(function (p) { return [p[0], p[2]]; })) })], [], [[X + k - 1.3, X + k + 1.3, Z - 0.2, Z + 2.2]]);
      }
      return out;
    }
    function plotBy() {
      var c = W.cam, x = LANDS.farm[0] + FIELD.at[0], z = LANDS.farm[1] + FIELD.at[1], best = 0, i;
      if (W.fly || W.go || car.on || Math.abs(c.x - x) > 7.4 || Math.abs(c.z - z) > 3.6) return 0;
      for (i = 1; i < 5; i++) if (Math.abs(plotAt(i) - c.x) < Math.abs(plotAt(best) - c.x)) best = i;
      return best + 1;
    }
    function inPit() { return !W.fly && !W.go && !car.on && Math.hypot(LANDS.pit[0] - W.cam.x, LANDS.pit[1] - W.cam.z) < PIT.floor + 0.6; }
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
      dug = m.n;
      refinery(m, mid, d.refinery);
      if (d.refinery) [W.parts, W.pieces].forEach(function (q) { q.push([dug, m.n - dug, LANDS.refinery[0], LANDS.refinery[1], 21]); });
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
      field(m, mid);
      W.near.mid.push([LANDS.farm[0], LANDS.farm[1], set, mid.n - set]);
      set = mid.n;
      pit(m, mid);
      W.near.mid.push([LANDS.pit[0], LANDS.pit[1], set, mid.n - set]);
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
      overgrown();
      if (him.sewn) upload("him", him.mesh); else if (d.him && !him.asked) sew();
      if (!W.buf.you) { var y_ = new Mesh(2048), c_ = new Mesh(2048); you.part = sewYou(y_, you.worn); car.part = hoverbike(c_); upload("you", y_); upload("car", c_); }
      if (!W.buf.glider) { var g_ = new Mesh(1024); glide.part = glider(g_); upload("glider", g_); }
      if (!W.buf.zoo) { var z_ = new Mesh(8192), Z_; tag("beast", [z_]); zoo.parts = deer(z_); Z_ = sewer(z_); Object.keys(BIRDS).forEach(function (k) { bird_(z_, Z_, k); }); whale(z_, Z_); Object.assign(zoo.parts, Z_.parts); upload("zoo", z_); }
      if (d.canary && !W.buf.bird) { var f_ = new Mesh(2048); tag("bare", [f_]); bird.part = songbird(f_); upload("bird", f_); }
      var gl = W.gl, R = new Float32Array(rays.length * 4), C = new Uint8Array(R.buffer);
      rays.forEach(function (q, i) { R[i * 4] = q[0][0]; R[i * 4 + 1] = q[0][1]; R[i * 4 + 2] = q[0][2]; C[i * 16 + 12] = q[1][0]; C[i * 16 + 13] = q[1][1]; C[i * 16 + 14] = q[1][2]; C[i * 16 + 15] = clamp(q[2], 0, 1) * 255; });
      fill("rays", R, rays.length);
      var D = new Float32Array(W.dots.length * 8), E = new Uint8Array(D.buffer);
      W.dots.forEach(function (q, i) { D.set([q[0], q[1], q[2], q[3], q[4], q[5], q[6]], i * 8); E[i * 32 + 28] = q[7][0]; E[i * 32 + 29] = q[7][1]; E[i * 32 + 30] = q[7][2]; E[i * 32 + 31] = clamp(q[8], 0, 1) * 255; });
      fill("dots", D, W.dots.length);
      W.shaded = "";
      W.corned = null; corn_();
      W.foodSign = null; grown_();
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
    W.him = him; W.live = live; W.meet = meet; W.steer = steer; W.ground = groundAt; W.underfoot = underfoot; W.point = pickAt; W.nearby = nearby; W.draw = draw; W.frame = frame; W.flooded = flooded; W.hover = hover; W.isleAt = isleAt;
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
      W.grid.push([x - 2.5, z, y, 2.6, "grass"], [x + 0.5, z, y, 2.6, "grass"], [x + 3.4, z, y, 2.6, "grass"]);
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
    var you = { turn: 0, v: 0, flow: 0, pace: 0, way: [0, -1], y: 0, soft: 0, air: false, up: 0, top: 0, hard: 0, down: 9, hang: 0, gait: 0, step: 0, out: 0, near: 1, lift: 0, open: 0, path: null, slip: [0, 0, 0], looked: -9, told: "", rest: 0, worn: null }, car = { x: 7, z: 49, y: 0, turn: 2.6, way: 2.6, v: 0, on: false, open: 1, tip: 0, roll: 0, spin: 0, steer: 0, fall: 0, pull: 0, wet: false, went: 0 }, trail = [];
    var SEA = 17, LANDED = 14, FAST = 1.7, LEDGE = 2.4, HULL = 1.6;
    W.you = you; W.car = car; W.look = look; W.stopped = stopped; W.yard = YARD; W.yourPose = yourPose; W.carPose = carPose; W.route = route; W.jump = jump; W.stand = posts;
    function angle(a) { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; }
    function posts() {
      if (W.posts && W.postsOf === W.things) return W.posts;
      var P = W.posts = []; W.postsOf = W.things;
      W.things.forEach(function (t) {
        if (t.kind === "side") P.push([t.x, t.z, t.who === "site" ? 1.8 : 1.3]);
        else if (t.kind === "point") t.tops.forEach(function (q) { P.push([q[0], q[2], 0.6]); });
        else if (t.kind === "desk") P.push([t.x, t.z, 2.2]);
        else if (t.kind === "studio") { STUDIO.posts.forEach(function (q) { P.push([t.x + q[0], t.z + q[1], 0.4]); }); STUDIO.ribs.forEach(function (q) { P.push([t.x + q[0], t.z + 2.6 * q[1], 0.5], [t.x + q[0], t.z - 2.6 * q[1], 0.5]); }); P.push([t.x + STUDIO.barrel[0], t.z + STUDIO.barrel[1], 0.5]); }
        else if (t.kind === "pit") { P.push([t.x, t.z, 0.6], [t.x - 1.2, t.z, 0.4], [t.x + 1.2, t.z, 0.4]); for (var e_ = 0; e_ < 8; e_++) P.push([t.x + PIT.post * Math.cos((e_ + 0.5) * Math.PI / 4), t.z + PIT.post * Math.sin((e_ + 0.5) * Math.PI / 4), 0.24]); }
        else if (t.kind === "field") P.push([t.x + 6.08, t.z + 0.5, 0.3]);
        else if (t.kind === "balloon" && t.r < 5) P.push([t.x, t.z, 2.7]);
        else if (t.kind === "farm" && t.r > 10) [[1, 6.4, 2.6], [17, -6, 0.5], [10.6, 3.6, 3.3], [10.6, 5.6, 3.3], [8.2, -6.4, 1.1], [-5.4, 6.6, 1.3], [-13.4, 7.0, 0.8], [-11.8, 7.0, 0.8], [7.7, -0.85, 0.9], [-1.7, -12.4, 0.3], [1.7, -12.4, 0.3]].forEach(function (q) { P.push([t.x + q[0], t.z + q[1], q[2]]); });
        else if (t.kind === "road") for (var x = t.box[0] + 1.4; x < t.box[1] - 0.4; x += 9) P.push([x, t.z, 0.7]);
        else if (t.kind === "refinery" && t.first) WORKS.posts.forEach(function (q) { P.push([LANDS.refinery[0] + q[0], LANDS.refinery[1] + q[1], q[2]]); });
        else if (t.kind === "slag") P.push([t.x, t.z, t.r]);
        else if (t.kind === "mine" && t.box) for (var u = 0; u <= 1; u += 0.05) P.push([LANDS.mine[0] + SLUICE.from[0] + (SLUICE.to[0] - SLUICE.from[0]) * u, LANDS.mine[1] + SLUICE.from[2], HALF + 0.15]);
      });
      return P;
    }
    function bump(x, z, gap, was) {
      var at = keepOut(x, z, gap, was), some = posts();
      W.fleet.forEach(function (f) { var b = f.b, dx = at.x - b.x, dz = at.z - b.z, k = Math.hypot(dx / (b.a * 0.72 + gap), dz / (b.c * 0.72 + gap)); if (k < 1) { at.x = b.x + dx / (k || 1); at.z = b.z + dz / (k || 1); } });
      if (him.sewn && W.d.him && him.fade > 0) some = some.concat([[him.x, him.z, 0.7]]);
      if (!car.on && car.open > 0.5 && gap < 1) some = some.concat([[car.x, car.z, 1.30]]);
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
    function faced(x, z, dx, dz, h) {
      var a = Math.sin(car.turn), b = Math.cos(car.turn), X = 0, Z = 0, i, f, r, u, v, l;
      for (i = 0; i < 12; i++) {
        f = 1.45 * Math.cos(i * Math.PI / 6); r = 0.55 * Math.sin(i * Math.PI / 6); u = a * f + b * r; v = a * r - b * f;
        if ((u * dx + v * dz > 0.05 || (!dx && !dz)) && groundAt(x + u, z + v) - h > LEDGE) { l = Math.hypot(u, v); X += u / l; Z += v / l; }
      }
      l = Math.hypot(X, Z);
      return l > 0.01 ? [X / l, Z / l] : null;
    }
    function stride(dx, dz, far, gap) {
      var c = W.cam, n = Math.max(1, Math.ceil(far / 0.4)), s = far / n, got = 0, i, was, at, h = Math.max(groundAt(c.x, c.z), W.flood), up, mx, mz, q = faced(c.x, c.z, 0, 0, h), into;
      if (q) { at = bump(c.x - q[0] * Math.min(0.3, far), c.z - q[1] * Math.min(0.3, far), gap, { x: c.x, z: c.z }); if (Math.max(groundAt(at.x, at.z), W.flood) - h < LEDGE) { c.x = at.x; c.z = at.z; } }
      for (i = 0; i < n; i++) {
        was = { x: c.x, z: c.z }; mx = dx; mz = dz;
        if ((q = faced(was.x + mx * s, was.z + mz * s, mx, mz, h))) {
          into = mx * q[0] + mz * q[1];
          if (into > 0) { mx -= into * q[0]; mz -= into * q[1]; }
          if (faced(was.x + mx * s, was.z + mz * s, mx, mz, h)) break;
        }
        at = bump(clamp(c.x + mx * s, -330, 330), clamp(c.z + mz * s, -330, 330), gap, was); at = bump(at.x, at.z, gap, was);
        up = Math.max(groundAt(at.x, at.z), W.flood);
        if (up - h > LEDGE) break;
        h = up;
        got += Math.hypot(at.x - was.x, at.z - was.z);
        c.x = clamp(at.x, -330, 330); c.z = clamp(at.z, -330, 330);
      }
      return got;
    }
    function uphill(dx, dz) { var c = W.cam; return (Math.max(groundAt(c.x + dx * 1.6, c.z + dz * 1.6), W.flood) - Math.max(groundAt(c.x, c.z), W.flood)) / 1.6; }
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
        var T = P.to.look && !car.on ? [P.to.look[0] - c.x, P.to.look[1] - you.y - EYE, P.to.look[2] - c.z] : null;
        travel({ x: c.x, y: car.on ? c.y : you.y + EYE, z: c.z, yaw: T ? Math.atan2(T[0], -T[2]) + P.to.side : left < 6 ? P.to.yaw : c.yaw, pitch: T ? Math.atan2(T[1], Math.hypot(T[0], T[2])) : left < 6 ? P.to.pitch : c.pitch }, 0.6, P.done);
        return null;
      }
      return { yaw: Math.atan2(q.x - c.x, -(q.z - c.z)), left: left };
    }
    function drive(dt, moving, fwd, side, turn) {
      var c = W.cam, hurry = W.keys.shift || gp.fast ? FAST : 1, aim_ = null, was = car.v, q, d, dir, top, want, got;
      if (you.path) { you.path.stuck += dt; q = along(Math.abs(car.v) * 0.25 + 1.5); if (!q) { car.v = 0; return; } aim_ = q.yaw; fwd = clamp(q.left / 16, 0.2, 1); hurry = 1.4; }
      else if (W.stick) { fwd = Math.min(1, Math.hypot(W.stick[0], W.stick[1])); side = 0; if (fwd > 0.12) aim_ = c.yaw + Math.atan2(W.stick[0], -W.stick[1]); else fwd = 0; }
      if (aim_ !== null) { d = angle(aim_ - car.turn); car.steer += (clamp(d * 1.6, -1, 1) - car.steer) * Math.min(1, dt * 8); car.turn += clamp(d * 2.6, -2.3, 2.3) * dt; fwd *= clamp(1.15 - Math.abs(d) / 1.8, 0.25, 1); }
      else { d = clamp(side + turn, -1, 1); car.steer += (d - car.steer) * Math.min(1, dt * 7); car.turn += car.steer * dt * 1.9 * clamp(Math.abs(car.v) / 6, 0, 1) * (car.v < 0 ? -1 : 1); }
      car.way += clamp(angle(car.turn - car.way), -1.2, 1.2) * Math.min(1, dt * (you.path || Math.abs(car.v) < 4 ? 14 : 14 - 7.5 * clamp((Math.abs(car.v) - 4) / 14, 0, 1)));
      dir = car.v < 0 || (fwd < 0 && car.v < 0.5) ? -1 : 1;
      var fx = Math.sin(car.way), fz = -Math.cos(car.way);
      top = (car.wet ? SEA : LANDED) * hurry * W.weak * clamp(1.10 - uphill(fx * dir, fz * dir) * 0.70, 0.10, 1);
      want = clamp(fwd, -1, 1) * top * (fwd < 0 ? 0.4 : 1);
      car.v += (want - car.v) * Math.min(1, dt * (Math.abs(want) < Math.abs(car.v) ? 2.6 : 2.3));
      if (Math.abs(car.v) > top) car.v = Math.sign(car.v) * Math.max(top, Math.abs(car.v) - dt * 45);
      if (Math.abs(car.v) < 0.05 && !fwd) car.v = 0;
      if (!moving && !fwd) car.v = 0;
      got = car.v ? stride(fx * Math.sign(car.v), fz * Math.sign(car.v), Math.abs(car.v) * dt, HULL) : 0;
      if (car.v && dt && got < Math.abs(car.v) * dt * 0.6) car.v *= Math.max(0, 1 - dt * 7);
      if (dt) car.pull += (clamp((car.v - was) / dt, -30, 30) - car.pull) * (moving ? Math.min(1, dt * 7) : 1);
      car.x = c.x; car.z = c.z; car.spin += (3 + Math.abs(car.v) * 0.9) * dt; car.went += got;
      sit(dt, moving);
      c.y = car.y + 1.9;
      if (!W.drag && W.t - you.looked > 1.4 && Math.abs(car.v) > 1) { c.yaw += angle(car.turn - c.yaw) * Math.min(1, dt * 2.1); c.pitch += (-0.05 - c.pitch) * Math.min(1, dt * 0.8); }
      if (moving) churn();
    }
    function sit(dt, moving) {
      var a = Math.sin(car.turn), b = Math.cos(car.turn), l = 1.05, w = 0.42, k = moving ? Math.min(1, dt * 9) : 1;
      function under(f, r) { return Math.max(groundAt(car.x + a * f + b * r, car.z - b * f + a * r), W.flood); }
      var fr = under(l, w), fl = under(l, -w), br = under(-l, w), bl = under(-l, -w), mid = under(0, 0), nose = under(l + LIFT.r + Math.max(0, car.v) * 0.10, 0), tail = under(-l - LIFT.r, 0), y = Math.max((fr + fl + br + bl) / 4, mid, Math.max(br, bl, tail - mid > LEDGE ? mid : tail, fr, fl, nose - mid > LEDGE ? mid : nose) - 0.40);
      car.wet = mid < W.flood + 0.02;
      if (!car.on) { car.pull = 0; car.way = car.turn; if (moving) car.spin += dt * 1.5; }
      var to = car.y + (y - car.y) * k;
      if (to < car.y && moving) { car.fall = Math.min(26, car.fall + 17 * dt); to = Math.max(to, car.y - car.fall * dt); car.fall = Math.min(car.fall, (car.y - to) / (dt || 1) + 2); } else car.fall = 0;
      car.y = Math.max(to, mid - 0.35);
      car.tip += (Math.atan2((fr + fl - br - bl) / 2, 2 * l) + (moving && car.on ? clamp(car.pull * 0.011, -0.17, 0.17) + 0.003 * clamp(car.v, 0, 24) : 0) - car.tip) * k;
      car.roll += (Math.atan2((fr + br - fl - bl) / 2, 2 * w) * 0.7 - (moving && car.on ? car.steer * clamp(car.v / 14, -0.25, 1) * 0.42 : 0) - car.roll) * k;
    }
    function churn() {
      if (Math.abs(car.v) < 3) { car.went = 0; return; }
      while (car.went > 0.8) {
        car.went -= 0.8;
        [-1, 1].forEach(function (k) {
          var a = Math.sin(car.turn), b = Math.cos(car.turn), n = trail.length, seed = dice(n, Math.round(W.t * 60), 7), r = (car.wet ? 0.42 : 0.50) * k, f = car.wet ? -1.0 : 0.3 - 1.3 * seed, x = car.x + a * f + b * r, z = car.z - b * f + a * r;
          trail.push({ x: x, z: z, y: car.wet ? W.flood + 0.05 : Math.max(groundAt(x, z), W.flood), wet: car.wet, side: k, turn: car.turn, at: W.t, seed: seed, tuft: !car.wet && dice(n, Math.round(W.t * 60), 9) < 0.42 });
        });
      }
      if (trail.length > 72) trail.splice(0, trail.length - 72);
    }
    function strewn() {
      var m = you.scraps || (you.scraps = new Mesh(2048)), white = rgb("#e9ece6"), sand = rgb("#cfc4a8"), grass = [rgb("#7f8263"), rgb("#94957a")];
      m.n = 0;
      trail = trail.filter(function (q) { return W.t - q.at < (q.wet ? 1.7 : 0.9) && W.t >= q.at; });
      trail.forEach(function (q) {
        var a = Math.sin(q.turn), b = Math.cos(q.turn), k = (W.t - q.at) / (q.wet ? 1.7 : 0.9), r = q.side * k * (q.wet ? 1.7 : 0.8), x = q.x + b * r, z = q.z + a * r, i;
        function puff(h, y, col) { var P = [[h, 0], [-h * 0.6, h * 0.8], [-h * 0.6, -h * 0.8]].map(function (p) { return [x + p[0], y - h * 0.5, z + p[1]]; }); for (i = 0; i < 3; i++) m.face([P[i], P[(i + 1) % 3], [x, y + h, z]], col, { out: [x, y, z], thin: 0.5 }); }
        if (q.wet) {
          var l = 0.36, w = 0.10 * (1 - k) + 0.02, s2 = q.side * 0.10;
          m.face([[-w, -l], [w, -l], [w, l], [-w, l]].map(function (p) { var u = p[0] - p[1] * s2 * 0.5, v = p[1]; return [x + a * v + b * u, q.y, z - b * v + a * u]; }), white, { out: [x, -1, z] });
          if (q.seed < 0.5 && k < 0.42) puff(0.10 * (1 - k * 2.2) * (0.7 + q.seed), q.y + 0.1 + 2.6 * k * (0.44 - k) * 4 * (0.5 + q.seed), white);
        } else if (q.tuft) {
          var flat = 1 - ease(k * 1.15), h = 0.34 * (0.7 + 0.5 * q.seed) * Math.min(1, (1 - k) * 6), X = b * q.side, Z = a * q.side;
          [-0.10, 0, 0.11].forEach(function (o, i) { var u = q.x + a * o + X * 0.30, v = q.z - b * o + Z * 0.30, reach = h * (0.25 + 0.75 * flat) * (0.8 + 0.2 * i), up = h * (1 - 0.78 * flat); m.face([[u - a * 0.022, q.y - 0.02, v + b * 0.022], [u + a * 0.022, q.y - 0.02, v - b * 0.022], [u + X * reach, q.y + up, v + Z * reach]], grass[i % 2], { thin: 0.6 }); });
        } else puff(0.17 * (1 - k) * (0.7 + 0.7 * q.seed), q.y + 0.12 + k * (0.35 + 0.5 * q.seed), sand);
      });
      return m;
    }
    function pools(common, only) {
      if (!you.part || car.open < 0.6 || W.rise < 0.98 || Math.hypot(car.x - W.view.x, car.z - W.view.z) > 140) return;
      var gl = W.gl, F = new Float32Array(LIFT.z.length * 36 * 4), C = new Uint8Array(F.buffer), n = 0, col = mix([126, 114, 172], [206, 198, 240], W.night), much = 0.34 + 0.22 * W.night;
      LIFT.z.forEach(function (z) {
        var x = car.x - Math.sin(car.turn) * z, w = car.z + Math.cos(car.turn) * z, y = Math.max(groundAt(x, w), W.flood) + 0.07;
        for (var k = 0; k < 12; k++) [null, k, k + 1].forEach(function (i) { var a = i / 12 * 6.2832; F.set([x + (i === null ? 0 : Math.cos(a) * 0.95), y, w + (i === null ? 0 : Math.sin(a) * 0.95)], n * 4); C.set([col[0], col[1], col[2], i === null ? much * 255 : 0], n * 16 + 12); n++; });
      });
      common(W.prog.rays);
      fill("pools", F, n);
      only(2);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 12);
      gl.drawArrays(gl.TRIANGLES, 0, n);
    }
    function board(on) {
      var c = W.cam, was = [c.x, c.y, c.z], at;
      if (W.fly || W.go || on === car.on) return;
      you.path = null;
      if (on) {
        if (Math.hypot(car.x - c.x, car.z - c.z) > 5) { at = clear(c.x, c.z, HULL + 0.1); car.x = at.x; car.z = at.z; car.turn = c.yaw; car.open = moves() ? 0 : 1; }
        you.pace = you.v = you.flow = you.gait = 0; you.air = false;
        car.on = true; car.v = car.pull = 0; car.steer = 0; car.way = car.turn; c.x = car.x; c.z = car.z; sit(0, false); c.y = car.y + 1.9;
      } else {
        car.on = false; car.v = 0;
        at = bump(car.x - Math.cos(car.turn) * 1.9, car.z - Math.sin(car.turn) * 1.9, 0.5, { x: c.x, z: c.z });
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
    function atBack(yaw, pitch, up) {
      var on = car.on, l = (on ? 7.2 : 5.0) * (W.w < W.hh ? 1.15 : 1), w = on ? 0 : 0.75, p = clamp(clamp(pitch - (on ? 0.14 : 0.11), -1.25, 0.55) - up, -1.45, 0.55), s = Math.sin(yaw), c = Math.cos(yaw);
      return { way: [-s * Math.cos(p) * l + c * w, -Math.sin(p) * l + (on ? 0.9 : 0.45), c * Math.cos(p) * l + s * w], pitch: p };
    }
    function look(dt) {
      var c = W.cam, V = W.view, m = moves(), out = !W.eyes && (!!glide.lift || !W.fly && !(W.go && W.go.far > 3)), k;
      you.slip = you.slip.map(function (v) { return m ? v * Math.max(0, 1 - dt * 5) : 0; });
      you.out = m ? clamp(out ? 1 : 0, you.out - dt * 3.5, you.out + dt * 2.2) : out ? 1 : 0;
      V.x = c.x + you.slip[0]; V.y = c.y + you.slip[1]; V.z = c.z + you.slip[2]; V.yaw = c.yaw; V.pitch = c.pitch;
      if (car.on && !W.fly && !(W.go && W.go.far > 3)) { k = 0.9 * (1 - ease(you.out)); V.x -= Math.sin(c.yaw) * k; V.z += Math.cos(c.yaw) * k; V.y = Math.max(V.y - 0.17 * k, groundAt(V.x, V.z) + 0.45, W.flood + 0.4); }
      if (you.out < 0.001) return;
      var e = ease(you.out), head = [V.x, V.y - 0.05, V.z], best = null, p, d;
      function from(up) { var q = atBack(c.yaw, c.pitch, up); p = q.pitch; return q.way; }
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
    function idle_(dt, moving) { var on = !W.fly && !W.go && !car.on && !you.air && you.pace < 0.05 && you.gait < 0.1; you.rest = moving ? on ? Math.min(1, you.rest + dt * 1.5) : Math.max(-0.7, Math.min(you.rest, 1) - dt * 5) : on ? 1 : 0; }
    function hands_(t, me, ride) {
      var r = me.part.phone && !ride ? ease(me.rest || 0) * (1 - me.hang) : 0, a = (t * 0.071 + 0.46) % 1, b = (t * 0.047 + 0.10) % 1, read = r * ease(Math.min(a, 0.42 - a) * 14), sip = r * ease(Math.min(b, 0.10 - b) * 40);
      return { rest: r, read: read, sip: sip, R: [0.42 * read, 1.55 * read, 0.55 * read], L: [0.24 * r + 0.10 * sip, 1.22 * r + 0.62 * sip, 0.34 * r + 0.20 * sip] };
    }
    function worse() { var q = W.health; return !!q && isNum(q.now) && isNum(q.most) && q.most > 0 && q.now < q.most * 0.34; }
    function dress(q) {
      q = worn(q);
      if (you.worn && JSON.stringify(you.worn) === JSON.stringify(q)) return q;
      you.worn = q;
      if (W.gl && !W.lost && W.buf.you) { var m = new Mesh(2048); you.part = sewYou(m, q); upload("you", m); W.gl.bindBuffer(W.gl.ARRAY_BUFFER, null); }
      wake();
      return q;
    }
    function likeness(cv, q, who, turn) {
      var m = new Mesh(2048), me = { part: sewYou(m, q, who), gait: 0, hang: 0, open: 1, flow: 0, step: 0, y: 0, soft: 0, hard: 0, down: 9, turn: 0, rest: 1 }, ctx = cv.getContext("2d"), img;
      if (!ctx) return;
      img = ctx.createImageData(cv.width, cv.height);
      portrait(img.data, cv.width, cv.height, m, yourPose(37.5, me, { x: 0, z: 0, yaw: 0, pitch: 0 }), turn || 0);
      ctx.putImageData(img, 0, 0);
    }
    function wardrobe(kept, first) {
      var box = h("div", { class: "vz-wear" });
      function pick(q, e) { if (e && e.detail && W.stage) W.stage.focus({ preventScroll: true }); q = dress(q); draw(); kept(q); }
      function but(q, key, v) { q = worn(q); q[key] = v; return q; }
      function draw() {
        var q = worn(you.worn), at = box.contains(document.activeElement) ? document.activeElement.getAttribute("data-wear") : null, tones = q[q.who];
        function button(x, words) { return h("button", { type: "button", "data-wear": x[0], "aria-pressed": !first && q.who === x[0] ? "true" : "false", on: { click: function (e) { pick(but(q, "who", x[0]), e); } } }, words); }
        box.replaceChildren.apply(box, [h("div", { class: "vz-figs", role: "group", "aria-label": "What you wear" }, WEAR.slice(0, first ? 2 : 3).map(function (x, i) {
          var cv = h("canvas", { width: 210, height: 330, "aria-hidden": "true" });
          likeness(cv, q, x[0], i === 1 ? -0.38 : 0.38);
          return button(x, [cv, h("span", null, x[1])]);
        }))].concat(first ? [button(WEAR[2], WEAR[2][1] + ", as before")] : !tones ? [] : [["Skin", SKINS, 0], ["Hair", HAIRS, 1]].map(function (r) {
          return h("div", { class: "vz-tones", role: "group", "aria-label": r[0] }, h("span", null, r[0]), r[1].map(function (c, i) {
            var b = h("button", { type: "button", "data-wear": r[0] + i, "aria-label": r[0] + ": " + c[0], title: c[0], "aria-pressed": tones[r[2]] === i ? "true" : "false", on: { click: function (e) { var t = tones.slice(); t[r[2]] = i; pick(but(q, q.who, t), e); } } });
            b.style.background = c[1];
            return b;
          }));
        })));
        at = at && box.querySelector('[data-wear="' + at + '"]');
        if (at) at.focus();
      }
      draw();
      return box;
    }
    function yourPose(t, me, c) {
      me = me || you; c = c || W.cam;
      var P = me.part, up = [0, 1, 0], X = [1, 0, 0], g = me.gait, h = me.hang, k = ease(me.open), L = [], base, ride = me === you && car.on, air = me === you && aboard(), sat = ride || air, K = LEGS.you, tall = K.thigh + K.shin, G = gait(me.flow, me.step, K), run = G.run * g;
      var hip = sat ? tall : tall + (G.hip - tall) * g * (1 - h) - dip(me), swing = clamp((G.feet[0].f - G.feet[1].f) / 0.8, -1.2, 1.2) * g * (1 - h), H = hands_(t, me, sat), low = me === you && worse();
      function put(name, m) { L.push([P[name], mMul(base, m)]); }
      function bend(a, name) { return kit.mTurn(X, a, P[name].at); }
      var B_ = ride ? astride() : air ? perched() : null;
      if (ride) base = mMul(carBase(), kit.mPut(0, LIFT.seat[0] - 0.84, LIFT.seat[1], 1)); else if (air) base = mMul(wingBase(false), kit.mPut(0, -0.84, 0, 1)); else base = mMul(kit.mPut(c.x, me.y + me.soft + hip - tall, c.z, 0.45 + 0.55 * k, k, 0.45 + 0.55 * k), kit.mTurn(up, -me.turn, [0, 0, 0]));
      var stand = sat ? 0 : (1 - g) * (1 - h), roll = sat ? 0 : -0.045 * stand - 0.032 * g * (1 - h) * (1 - 0.6 * run) * Math.sin(6.28318 * (me.step - 0.02)), twist = sat ? 0 : -0.10 * swing * (1 - 0.5 * run);
      var tip = (sat ? B_.lean : -(0.05 + 0.13 * run) * g - 0.10 * h - dip(me)) - 0.012 * Math.sin(t * 1.15), lean = bend(tip, "coat"), head;
      if (roll || twist) lean = mMul(kit.mTurn([0, 0, 1], roll, P.coat.at), mMul(kit.mTurn(up, twist, P.coat.at), lean));
      [["R", 1], ["L", -1]].forEach(function (q, i) {
        var s = q[0], F = G.feet[i], free = i ? stand : 0, hung = i ? [-0.16, 0.20] : [0.20, 0.36], b = leg_((F.f * g) * (1 - h) + hung[0] * h + 0.065 * free, hip - F.y * g * (1 - h) - hung[1] * h - 0.022 * free, K), thigh = sat ? mMul(kit.mTurn([0, 0, 1], q[1] * B_.spread, P["thigh" + s].at), bend(B_.thigh, "thigh" + s)) : bend(b.hip, "thigh" + s), a = (sat ? B_[s][0] : -q[1] * swing * (0.48 + 0.42 * run) + 0.05 + 0.75 * h) + H[s][0], e = (sat ? B_[s][1] : 0.18 + (0.15 + 0.95 * run) * g + 0.5 * h) + H[s][1], arm = mMul(lean, bend(a, "arm" + s)), fore = mMul(arm, bend(e, "fore" + s));
        if (free) thigh = mMul(kit.mPut(0, -0.022 * free, 0, 1), mMul(kit.mTurn(up, 0.16 * free, P["thigh" + s].at), thigh));
        if (!sat && (roll || stand)) { arm = mMul(lean, mMul(kit.mTurn([0, 0, 1], -roll * 0.9 * (1 - H.rest) + q[1] * 0.045 * (1 - H.rest), P["arm" + s].at), bend(a, "arm" + s))); fore = mMul(arm, bend(e, "fore" + s)); }
        if (H[s][2]) fore = mMul(arm, mMul(kit.mTurn(up, q[1] * H[s][2], P["fore" + s].at), bend(e, "fore" + s)));
        put("thigh" + s, thigh); put("shin" + s, mMul(thigh, bend(sat ? B_.knee : -b.knee, "shin" + s)));
        put("arm" + s, arm); put("fore" + s, fore);
        if (!i && P.phone && !sat) put("phone", mMul(fore, bend(-1.57 + 0.67 * H.read, "phone")));
        if (i && P.cup && H.rest > 0.02) put("cup", mMul(fore, mMul(bend(0.55 * H.sip - tip - a - e, "cup"), kit.mPut(P.cup.at[0] * (1 - H.rest), P.cup.at[1] * (1 - H.rest), P.cup.at[2] * (1 - H.rest), H.rest))));
      });
      put("coat", lean);
      head = mMul(kit.mTurn(up, -clamp(angle(c.yaw - (sat ? B_.turn : me.turn)), -1.1, 1.1) * 0.75 * (1 - H.read) - 0.16 * H.read - twist * 0.7, P.head.at), kit.mTurn(X, (sat ? -B_.lean * 0.85 : 0) + (clamp(c.pitch, -0.5, 0.5) * 0.5 + 0.10 * run) * (1 - H.read) - (me === you ? 0.40 : 0.06) * H.read + 0.22 * H.sip, P.head.at));
      if (roll || stand) head = mMul(kit.mTurn([0, 0, 1], -roll * 0.75 + 0.03 * stand, P.head.at), head);
      put("head", head = mMul(lean, head));
      if (P.lock) put("lock", mMul(head, kit.mTurn(X, 0.03 * Math.sin(t * 1.3) + 0.16 * g * (1 - h) * Math.sin(12.566 * me.step) * (1 + run) - 0.30 * h, P.lock.at)));
      put("pack", lean); if (P.tree) put("tree", mMul(lean, mMul(kit.mTurn(X, 0.05 * Math.sin(t * 1.9) + (0.05 + 0.08 * run) * g * Math.sin(me.step * 12.566 + 1) - (sat ? 0.012 * B_.v : 0), P.tree.at), kit.mTurn([0, 0, 1], 0.05 * Math.sin(t * 1.3 + 2), P.tree.at))));
      if (P.neat) put(low ? "loose" : "neat", lean);
      if (P.mess && low) put("mess", head);
      if (me === you && !sat && !you.air && you.y < W.flood - 0.1) L.push([P.ring, kit.mPut(c.x, W.flood + 0.05, c.z, 1 + 0.10 * Math.sin(t * 2.7) + 0.15 * g, 1, 1 + 0.10 * Math.sin(t * 2.7) + 0.15 * g)]);
      return L;
    }
    function forked() { return -0.22 * car.steer; }
    function astride() {
      var lean = -0.40 - 0.16 * clamp(Math.abs(car.v) / 9, 0, 1) - clamp(car.pull * 0.004, -0.06, 0.06), y = LIFT.seat[0] + 0.45 * Math.cos(lean), z = LIFT.seat[1] + 0.45 * Math.sin(lean), t = forked(), out = { lean: lean, thigh: 1.22, spread: 0.21, knee: -1.55, turn: car.turn, v: car.v };
      [["R", 1], ["L", -1]].forEach(function (q) {
        var bx = LIFT.bar[0] * q[1], bz = LIFT.bar[2] - LIFT.steer[2], gz = LIFT.steer[2] - Math.sin(t) * bx + Math.cos(t) * bz, f = z - gz, d = y - LIFT.bar[1], A = 0.262, B = 0.315, l = clamp(Math.hypot(f, d), 0.12, A + B - 0.002), arm = Math.atan2(f, d) - Math.acos(clamp((A * A + l * l - B * B) / (2 * A * l), -1, 1));
        out[q[0]] = [arm - lean, Math.PI - Math.acos(clamp((A * A + B * B - l * l) / (2 * A * B), -1, 1)) - 0.17];
      });
      return out;
    }
    function carBase() {
      var k = ease(car.open), wide = 0.25 + 0.75 * k, bob = moves() ? 0.055 * (1 - 0.8 * Math.min(1, Math.abs(car.v) / 8)) : 0;
      return mMul(kit.mPut(car.x, car.y + bob * Math.sin(W.t * 1.9), car.z, wide, k, wide), mMul(kit.mTurn([0, 1, 0], -car.turn, [0, 0, 0]), mMul(kit.mTurn([1, 0, 0], car.tip + bob * 0.25 * Math.sin(W.t * 1.3), [0, LIFT.y, 0]), kit.mTurn([0, 0, 1], car.roll + bob * 0.5 * Math.sin(W.t * 1.05 + 1), [0, LIFT.y, 0]))));
    }
    function carPose(t) {
      var P = car.part, base = carBase(), L = [[P.frame, base], [P.lamp, base], [P.fork, mMul(base, kit.mTurn([0, 1, 0], forked(), P.fork.at))]], still = 1 - Math.min(1, Math.abs(car.v) / 4);
      LIFT.z.forEach(function (z, i) {
        L.push([P.ring, mMul(base, mMul(kit.mPut(0, LIFT.y, z, 1), mMul(kit.mTurn([0, 0, 1], i ? 0 : -car.steer * 0.13, [0, 0, 0]), kit.mTurn([0, 1, 0], i ? -car.spin : car.spin, [0, 0, 0]))))]);
        if (car.wet && still > 0.05 && car.open > 0.9) { var q = moves() ? (t * 0.55 + i * 0.5) % 1 : 0.3, k = 0.75 + 0.85 * q; L.push([P.ripple, kit.mPut(car.x - Math.sin(car.turn) * z, W.flood + 0.05 - 0.09 * q, car.z + Math.cos(car.turn) * z, k, 1, k)]); }
      });
      return L;
    }
    var glide = { part: null, on: false, open: 0, x: 0, y: 0, z: 0, turn: 0, bank: 0, tip: 0, spin: 0, v: 0, aim: null, was: null, vel: [0, 0, 0], yawed: 0, lift: null };
    W.glide = glide; W.soar = soar; W.gliderPose = gliderPose;
    function aboard() { return glide.on && !car.on; }
    function soar(dt, moving) {
      var V = W.view, L = glide.lift, k, q = 1, open = 1;
      if (L && W.go !== L.go) { if (L.down && !W.go) you.open = 1; L = glide.lift = null; }
      if (!(W.fly && !W.nobody) && !(L && L.down)) { glide.on = false; glide.open = 0; glide.was = glide.aim = null; return; }
      var was = glide.was, vel = [0, 0, 0], yr = 0;
      if (was && dt > 0 && moving) { vel = [(V.x - was[0]) / dt, (V.y - was[1]) / dt, (V.z - was[2]) / dt]; yr = angle(V.yaw - was[3]) / dt; if (Math.hypot(vel[0], vel[1], vel[2]) > 400) { vel = [0, 0, 0]; yr = 0; } }
      glide.was = [V.x, V.y, V.z, V.yaw];
      k = moving && was ? Math.min(1, dt * 5) : 1;
      glide.vel = glide.vel.map(function (v, i) { return v + (vel[i] - v) * k; }); glide.yawed += (clamp(yr, -3, 3) - glide.yawed) * k;
      var sy = Math.sin(V.yaw), cy = Math.cos(V.yaw), fwd = glide.vel[0] * sy - glide.vel[2] * cy, side = glide.vel[0] * cy + glide.vel[2] * sy, flat = Math.hypot(fwd, side);
      glide.v = Math.hypot(flat, glide.vel[1]);
      var far = clamp(WING.span / 2 / (WING.share * W.lens[0]), WING.near, WING.far) * (1 + 0.12 * clamp(fwd / 40, -1, 1)) * (1 + clamp((V.y - 30) / 80, 0, 0.5)), aim = [V.yaw + glide.yawed * WING.lead, clamp(V.pitch - Math.atan(WING.low * W.lens[1]), -1.45, 0.7), far];
      if (!glide.on || !glide.aim || !moving) glide.aim = aim; else { k = Math.min(1, dt * 6); glide.aim = [glide.aim[0] + angle(aim[0] - glide.aim[0]) * k, glide.aim[1] + (aim[1] - glide.aim[1]) * k, glide.aim[2] + (aim[2] - glide.aim[2]) * k]; }
      var A = glide.aim, x = V.x + Math.sin(A[0]) * Math.cos(A[1]) * A[2] + cy * side * 0.08, y = V.y + Math.sin(A[1]) * A[2] - WING.mid, z = V.z - Math.cos(A[0]) * Math.cos(A[1]) * A[2] + sy * side * 0.08;
      var head = V.yaw + glide.yawed * WING.lead + clamp(Math.atan2(side, Math.max(Math.abs(fwd), 6)) * 0.6, -0.5, 0.5);
      if (L) {
        q = ease(W.go.t);
        if (!L.down && !L.rel) L.rel = [L.from[0] - V.x, L.from[1] - V.y, L.from[2] - V.z];
        var a = L.down ? L.from : [V.x + L.rel[0], V.y + L.rel[1], V.z + L.rel[2]], b = L.down ? L.to : [x, y, z];
        x = a[0] + (b[0] - a[0]) * q; y = a[1] + (b[1] - a[1]) * q; z = a[2] + (b[2] - a[2]) * q;
        head = L.down ? glide.turn : L.turn + angle(head - L.turn) * q;
        open = L.down ? Math.min(L.open, 1 - ease((q - 0.72) / 0.28)) : Math.max(L.open, ease(q / 0.35));
      }
      y = Math.max(y, Math.max(groundAt(x, z), W.flood) + (L ? WING.sit + (WING.clear - WING.sit) * (L.down ? 1 - q : q) : WING.clear));
      glide.x = x; glide.y = y; glide.z = z;
      k = moving && glide.on ? Math.min(1, dt * 6) : 1;
      glide.turn = glide.on ? glide.turn + angle(head - glide.turn) * k : head;
      k = moving && glide.on ? Math.min(1, dt * 4) : 1;
      glide.bank += (clamp(-(glide.yawed * 0.5 + side * 0.012), -0.65, 0.65) - glide.bank) * k;
      glide.tip += (clamp(Math.atan2(glide.vel[1], Math.max(flat, 8)) * 0.85, -0.45, 0.4) - glide.tip) * k;
      if (moving) glide.spin += (7 + 0.55 * Math.min(glide.v, 60)) * dt;
      glide.open = L || !moving ? open : glide.on ? Math.min(1, glide.open + dt * 2.5) : 0;
      glide.on = true;
    }
    function wingBase(fold) {
      var b = moves() ? 1 : 0, P = WING.pack, e = ease(glide.open), M = mMul(kit.mPut(glide.x, glide.y + 0.10 * b * Math.sin(W.t * 1.1), glide.z, 1), mMul(kit.mTurn([0, 1, 0], -glide.turn, [0, 0, 0]), mMul(kit.mTurn([1, 0, 0], glide.tip + 0.015 * b * Math.sin(W.t * 0.9), [0, WING.mid, 0]), kit.mTurn([0, 0, 1], glide.bank + 0.02 * b * Math.sin(W.t * 0.7 + 1), [0, WING.mid, 0]))));
      return fold ? mMul(M, mMul(kit.mPut(P[0], P[1], P[2], 0.04 + 0.96 * e, 0.15 + 0.85 * e, 0.15 + 0.85 * e), kit.mPut(-P[0], -P[1], -P[2], 1))) : M;
    }
    function gliderPose(t) {
      var P = glide.part, base = wingBase(true);
      return [[P.wing, base], [P.frame, base], [P.motor, base], [P.prop, mMul(base, kit.mTurn([0, 0, 1], glide.spin, WING.hub))]];
    }
    function perched() {
      var lean = -0.10, y = 0.45 * Math.cos(lean), z = 0.45 * Math.sin(lean), f = z - WING.grip[1], d = y - WING.grip[0], A = 0.262, B = 0.315, l = clamp(Math.hypot(f, d), 0.12, A + B - 0.002);
      var arm = Math.atan2(f, d) - Math.acos(clamp((A * A + l * l - B * B) / (2 * A * l), -1, 1)), fore = Math.PI - Math.acos(clamp((A * A + B * B - l * l) / (2 * A * B), -1, 1)) - 0.17;
      return { lean: lean, R: [arm - lean, fore], L: [arm - lean, fore], thigh: 1.40, spread: 0.12, knee: -0.95, turn: glide.turn, v: glide.v * 0.25 };
    }
    function takeoff() {
      var c = W.cam, from = glide.on ? [glide.x, glide.y, glide.z] : [c.x, Math.max(groundAt(c.x, c.z), W.flood) + WING.sit, c.z];
      if (!glide.on) { glide.open = 0; you.open = 0; }
      glide.lift = W.go && !W.nobody ? { go: W.go, from: from, turn: glide.on ? glide.turn : c.yaw, open: glide.open, down: false } : null;
    }
    function descend() {
      if (!glide.on || W.nobody) return false;
      var c = W.cam, wet = groundAt(glide.x, glide.z) < W.flood + 0.05, at = wet ? dryNear(glide.x, glide.z) : null, y;
      at = clear(at ? at.x : glide.x, at ? at.z : glide.z, 1.2); y = groundAt(at.x, at.z);
      carry({ x: at.x, y: y + EYE, z: at.z, yaw: c.yaw, pitch: 0.02 }, 1.6);
      W.go.far = Math.max(W.go.far, 3.5);
      glide.lift = { go: W.go, from: [glide.x, glide.y, glide.z], to: [at.x, Math.max(y, W.flood) + WING.sit, at.z], open: glide.open, down: true };
      return true;
    }
    function dryNear(x, z) {
      for (var r = 1.5, d; r < 330; r += d) {
        d = Math.max(1, r * 0.03);
        for (var i = 0, n = Math.ceil(6.2832 * r / d); i < n; i++) {
          var a = i / n * 6.2832, px = x + Math.sin(a) * r, pz = z - Math.cos(a) * r, g = groundAt(px, pz);
          if (g > W.flood + 0.05 && Math.abs(px) < 320 && Math.abs(pz) < 320 && open(px, pz, 1.2) && [0, 1, 2, 3].every(function (j) { return Math.abs(groundAt(px + 0.7 * Math.cos(j * 1.5708), pz + 0.7 * Math.sin(j * 1.5708)) - g) < FEET.step; })) return { x: px, z: pz };
        }
      }
      return null;
    }
    var swag = { part: null, y: 0, at: null };
    function swagPose(t) {
      var up = [0, 1, 0], P = swag.part, k = 0.86 + 0.10 * W.swag, a = P.sack.at, size = kit.mPut(a[0] * (1 - k), 0, a[2] * (1 - k), k), ground;
      if (car.on) return [[P.sack, mMul(carBase(), mMul(kit.mPut(-0.20, 0.80, 0.02, 1), size))]];
      ground = mMul(kit.mPut(W.cam.x, you.y + you.soft, W.cam.z, 1), kit.mTurn(up, -you.turn, [0, 0, 0]));
      return [[P.sack, mMul(mMul(ground, kit.mPut(0, swag.y, 0, 1)), mMul(kit.mTurn([0, 0, 1], 0.05 * Math.sin(you.step * 6.28318) * you.gait, a), size))], [P.rope, mMul(ground, kit.mPut(0, swag.y * 0.5, 0, 1))]];
    }
    function tow(dt) {
      var s = Math.sin(you.turn), c_ = Math.cos(you.turn), x = W.cam.x + 0.20 * c_ - 0.80 * s, z = W.cam.z + 0.20 * s + 0.80 * c_, own = you.air ? you.y : Math.max(groundAt(x, z), W.flood - 0.18);
      swag.at = dt && swag.at !== null ? swag.at + (own - swag.at) * Math.min(1, dt * 12) : own;
      swag.y = clamp(swag.at - you.y - you.soft, -0.5, 0.5);
    }
    W.swagPose = swagPose;
    var mates = {}, MATE_WEAR = {}, myTalk = { x: 0, y: 0, z: 0 };
    function mateOf(o) {
      var q = mates[o.id];
      if (!q) q = mates[o.id] = { you: Object.assign({}, you, { part: null, worn: null, path: null, way: [0, -1], slip: [0, 0, 0], air: false, y: o.y, turn: o.r, v: 0, flow: 0, gait: 0, step: 0, hang: 0, open: 1, out: 1, soft: 0, down: 9, hard: 0, rest: 0, pace: 0 }),
        car: Object.assign({}, car, { on: false, open: 1, v: 0, steer: 0, tip: 0, roll: 0, spin: 0, fall: 0, pull: 0, wet: false, part: null }), glide: Object.assign({}, glide, { on: false, open: 1, v: 0, bank: 0, tip: 0, spin: 0, part: null }),
        tag: { x: o.x, y: o.y, z: o.z }, x: o.x, z: o.z };
      return q;
    }
    function mateStep(q, o, dt) {
      var y = q.you, got = Math.hypot(o.x - q.x, o.z - q.z), foot = o.m !== 1 && o.m !== 2, g = groundAt(o.x, o.z);
      q.x = o.x; q.z = o.z;
      if (got > 6) got = 0;
      y.v = dt ? got / dt : 0; y.flow += (y.v - y.flow) * Math.min(1, dt * 14); y.gait += ((foot && y.v > 0.12 ? 1 : 0) - y.gait) * Math.min(1, dt * 12);
      y.step = (y.step + got / strideOf(y.flow, LEGS.you)) % 1; y.turn = o.r; y.y = foot && Math.abs(o.y - g) < 1.2 ? g : o.y;
      q.car.on = o.m === 1; q.car.x = o.x; q.car.y = o.y; q.car.z = o.z; q.car.turn = q.car.way = o.r; q.car.v = q.car.on ? y.v : 0;
      q.glide.on = o.m === 2; q.glide.x = o.x; q.glide.y = o.y; q.glide.z = o.z; q.glide.turn = o.r; q.glide.v = q.glide.on ? y.v : 0; q.glide.spin += dt * 20;
      q.tag.x = o.x; q.tag.z = o.z; q.tag.y = (q.glide.on ? o.y - 1.1 : q.car.on ? o.y + 0.3 : y.y) - 0.4;
    }
    function mateWear(w) {
      var k = WEAR[w] ? w : 0, name = "o" + k;
      if ((!MATE_WEAR[k] || !W.buf[name]) && W.gl && !W.lost) { var m = new Mesh(2048); MATE_WEAR[k] = sewYou(m, worn({ who: WEAR[k][0] }), WEAR[k][0]); upload(name, m); }
      return MATE_WEAR[k] ? [name, MATE_WEAR[k]] : null;
    }
    function signposts() {
      var list = kit.others.signs(), key = JSON.stringify(list.map(function (q) { return [q.x, q.z]; }));
      if (key === W.signKey && W.buf.signs) return W.n.signs || 0;
      var m = new Mesh(Math.max(256, list.length * 120));
      list.forEach(function (q) {
        var y = groundAt(q.x, q.z), turn = code(q.t + q.nick) % 628 / 100, s = Math.sin(turn) * 0.55, c = Math.cos(turn) * 0.55, a = 1.35, b = 1.85;
        m.column(q.x, q.z, y - 0.2, y + b + 0.05, 0.06, rgb("#6b5a45"), { n: 5, dark: 0.5 });
        m.face([[q.x - c, y + a, q.z - s], [q.x + c, y + a, q.z + s], [q.x + c, y + b, q.z + s], [q.x - c, y + b, q.z - s]], rgb("#efe6d0"), { out: [q.x + s, y + 1.6, q.z - c], shade: 1, thin: 0.03 });
        m.face([[q.x - c, y + b, q.z - s], [q.x + c, y + b, q.z + s], [q.x + c, y + a, q.z + s], [q.x - c, y + a, q.z - s]], rgb("#e4d9bf"), { out: [q.x - s, y + 1.6, q.z + c], shade: 0.9, thin: 0.03 });
      });
      W.signKey = key;
      upload("signs", m); W.gl.bindBuffer(W.gl.ARRAY_BUFFER, null);
      return m.n;
    }
    function matesDraw(g, draw_) {
      if (!kit.others) return;
      var gl = W.gl, u = W.prog.main.u.u_m, list = kit.others.list(), keep = [you, car, glide, W.health], c = W.view, n = signposts();
      myTalk.x = aboard() ? glide.x : car.on ? car.x : W.cam.x; myTalk.z = aboard() ? glide.z : car.on ? car.z : W.cam.z; myTalk.y = (aboard() ? glide.y - 1.1 : car.on ? car.y + 0.3 : you.y) - 0.55;
      if (n) { g.bind("signs"); gl.uniformMatrix4fv(u, false, kit.mPut(0, 0, 0, 1)); gl.drawArrays(gl.TRIANGLES, 0, n); }
      Object.keys(mates).forEach(function (id) { if (!list.some(function (o) { return o.id === id; })) delete mates[id]; });
      if (!list.length || !you.part) return;
      W.health = null;
      try {
        list.forEach(function (o) {
          var q = mateOf(o), wear;
          if (g.dt || !g.moving) mateStep(q, o, g.dt);
          if (Math.hypot(o.x - c.x, o.z - c.z) > 180) return;
          wear = mateWear(o.w);
          if (!wear) return;
          you = q.you; car = q.car; glide = q.glide; you.part = wear[1];
          if (car.on) { car.part = keep[1].part; if (car.part) { g.bind("car"); draw_(carPose(W.t)); } }
          if (glide.on) { glide.part = keep[2].part; if (glide.part) { g.bind("glider"); draw_(gliderPose(W.t)); } }
          g.bind(wear[0]); draw_(yourPose(W.t, undefined, { x: o.x, z: o.z, yaw: o.r, pitch: 0 }));
          you = keep[0]; car = keep[1]; glide = keep[2];
        });
      } finally { you = keep[0]; car = keep[1]; glide = keep[2]; W.health = keep[3]; }
    }
    W.here = function () {
      var w = Math.max(0, WEAR.map(function (x) { return x[0]; }).indexOf(worn(you.worn).who));
      if (aboard()) return { x: glide.x, y: glide.y, z: glide.z, r: glide.turn, m: 2, w: w };
      if (car.on) return { x: car.x, y: car.y, z: car.z, r: car.turn, m: 1, w: w };
      if (W.fly || (W.go && W.go.far > 3)) return null;
      return { x: W.cam.x, y: you.y, z: W.cam.z, r: you.turn, m: 0, w: w, dry: !you.air && you.y > W.flood + 0.05 && isleAt(W.cam.x, W.cam.z) !== null };
    };
    W.self = function (g) {
      if (g.dt || !g.moving) soar(g.dt, g.moving);
      var gl = W.gl, u = W.prog.main.u.u_m, m, c = W.cam, foot = !W.fly && !(W.go && W.go.far > 3) && !aboard();
      if (!you.part) return;
      if (g.moving) { you.open = clamp(foot ? 1 : 0, you.open - g.dt * 5, you.open + g.dt * 2.4); car.open = Math.min(1, car.open + g.dt * 2.4); } else { you.open = foot ? 1 : 0; car.open = 1; }
      if (!car.on) sit(g.dt, g.moving);
      if (g.dt) idle_(g.dt, g.moving);
      function draw_(L) { L.forEach(function (q) { gl.uniformMatrix4fv(u, false, q[1]); gl.drawArrays(gl.TRIANGLES, q[0].first, q[0].n); }); }
      if (car.open > 0.02 && Math.hypot(car.x - W.view.x, car.z - W.view.z) < 260) { g.bind("car"); draw_(carPose(W.t)); }
      if (!aboard() && you.open > 0.02 && you.out > 0.15 && Math.hypot(W.view.x - c.x, W.view.y - c.y, W.view.z - c.z) > 1.1) { g.bind("you"); draw_(yourPose(W.t)); }
      if (aboard() && Math.hypot(W.view.x - glide.x, W.view.y - glide.y - WING.mid, W.view.z - glide.z) > 2.5) { if (glide.part && glide.open > 0.02) { g.bind("glider"); draw_(gliderPose(W.t)); } g.bind("you"); draw_(yourPose(W.t)); }
      matesDraw(g, draw_);
      if (W.swag && you.open > 0.5 && you.out > 0.15) {
        if (!W.buf.swag) { var all = new Mesh(8192), Q = peddlers(all, W.phone), own = new Mesh(1024); swag.part = {}; ["sack", "rope"].forEach(function (k) { swag.part[k] = { first: own.n, n: Q[k].n, at: Q[k].at }; own.copy(all, Q[k].first, Q[k].n); }); upload("swag", own); }
        if (g.dt || !g.moving) tow(g.moving ? g.dt : 0);
        g.bind("swag"); draw_(swagPose(W.t));
      }
      if (W.d.canary && bird.part && Math.hypot(LANDS.canary[0] - W.view.x, LANDS.canary[1] - W.view.z) < 300) { g.bind("bird"); draw_(birdPose(W.t)); if (g.moving && kit.sing && W.d.canary.state === "clear") kit.sing(Math.hypot(LANDS.canary[0] - W.view.x, LANDS.canary[1] - W.view.z)); }
      if (W.n.corn && Math.hypot(LANDS.farm[0] + FIELD.at[0] - W.view.x, LANDS.farm[1] + FIELD.at[1] - W.view.z) < 170) { g.bind("corn"); gl.uniformMatrix4fv(u, false, kit.mPut(0, 0, 0, 1)); gl.drawArrays(gl.TRIANGLES, 0, W.n.corn); }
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
      if (you.part && car.open > 0.6 && !car.wet) shade_(car.x, groundAt(car.x, car.z), car.z, 1.7, 0.36);
      (W.folk || []).forEach(function (q) { if (!q.gone && Math.hypot(q.x - c.x, q.z - c.z) < 60) shade_(q.x, q.y, q.z, 0.6, 0.5); });
      if (W.wild && W.beasts) W.beasts.forEach(function (q) { if (!q.gone && q.who !== "shark" && Math.hypot(q.x - c.x, q.z - c.z) < 60) shade_(q.x, q.y, q.z, q.who === "seller" ? 0.95 : 0.55, 0.5 * q.tall); });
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

    var HAVEN = [[LAMP.x, LAMP.z, 15], [LANDS.farm[0], LANDS.farm[1], 27], [LANDS.farm[0] + FIELD.at[0], LANDS.farm[1] + FIELD.at[1], 10], [LANDS.pit[0], LANDS.pit[1], 13]], SHALLOWS = 4.5, fate = seeded(90210);
    W.health = vital(); W.wild = false; W.calm = 0; W.prowl = prowl; W.safe = safe; W.deep = deep;
    function safe(x, z, gap) { return HAVEN.some(function (q) { return Math.hypot(x - q[0], z - q[1]) < q[2] + (gap || 0); }); }
    function deep(x, z, r) { for (var i = 0; i < 9; i++) if (high(i ? x + r * Math.cos(i * 0.7854) : x, i ? z + r * Math.sin(i * 0.7854) : z) > W.flood + 0.02) return false; return true; }
    function roomy(x, z) { return Math.max(Math.abs(x), Math.abs(z)) < 320 && deep(x, z, SHALLOWS) && open(x, z, 1.6) && !safe(x, z, 2) && W.fleet.every(function (f) { return Math.hypot(f.x - x, f.z - z) > 10; }) && !(him.sewn && W.d.him && Math.hypot(him.x - x, him.z - z) < 2.6); }
    function riding() { return !W.fly && car.on && !(W.go && W.go.far > 3); }
    function playing() {
      var r = W.reading ? W.reading() : "";
      return (onfoot() || riding()) && W.rise > 0.98 && !W.calmed && !W.pitch && !him.called && !(r && (r !== "looks" || you.v < 0.3)) && ((car.on ? Math.abs(car.v) > 1 : you.v > 0.1) || performance.now() - W.touched < 20000);
    }
    function poor() { return W.health.now <= Math.max(1, Math.floor(W.health.most / 3)); }
    function den() {
      var roll = seeded(4021), S = [], flood = W.flood, isles = W.shape.isles.filter(function (q, i) { return W.d.districts[i].key !== "book"; }), free = isles, x, z, y;
      function round_(r, ok) { for (var i = 0; i < 8; i++) if (!ok(groundAt(x + r * Math.cos(i * 0.7854), z + r * Math.sin(i * 0.7854)))) return false; return true; }
      function wet(g) { return g < 0; }
      function ample(x, z, most) {
        var seen = {}, S = [Math.round(x), Math.round(z)], n = 0, a, b, h, i, u, v, k, y; seen[(S[0] + 400) * 801 + S[1]] = 1;
        while (S.length && n < most) {
          b = S.pop(); a = S.pop(); n++; h = high(a, b);
          for (i = 0; i < 4; i++) { u = a + [1, -1, 0, 0][i]; v = b + [0, 0, 1, -1][i]; k = (u + 400) * 801 + v; if (seen[k]) continue; y = high(u, v); if (y > 0.15 && Math.abs(y - h) < FEET.step && open(u, v, 0.5)) { seen[k] = 1; S.push(u, v); } }
        }
        return n >= most;
      }
      function add(who, i, off) {
        var a = off ? i * 2.0944 : 0; x = S[S.length - 1][0] + off * Math.sin(a); z = S[S.length - 1][1] + off * Math.cos(a);
        W.beasts.push({ who: who, i: i, home: [x, z], x: x, z: z, y: who === "shark" ? FLOOR : groundAt(x, z), turn: roll() * 6.2832, hand: roll() < 0.5 ? -1 : 1, size: 0.95 + 0.12 * roll(), is: who === "caller" ? "away" : "idle", at: 0, since: 0, wait: who === "caller" ? 40 : 1 + 5 * roll(), to: null, vain: 0, round: 0, far: 999,
          go: 0, step: roll(), act: 0, aims: 0, lies: 0, look: 0, lean: 0, tall: who === "caller" ? 0 : 1, rings: false, empty: i ? 1 : 0, gone: who === "caller", air: false, up: 0, top: 0, soft: 0, hard: 0, down: 9, hang: 0 });
      }
      W.beasts = []; W.denOf = W.shape.key; W.flood = 0;
      ["shark", "quant", "seller", "zombie"].forEach(function (who) {
        for (var B = BEASTS[who], left = isles.length || who === "shark" ? B.n / (B.crowd || 1) : 0, tries = 0, i, k, r, isle, sea = who === "shark"; left && tries < 2400; tries++) {
          if (sea) { r = 48 + 62 * roll(); k = roll() * 6.2832; x = r * Math.cos(k); z = r * Math.sin(k); }
          else {
            if (tries % 60 === 0) isle = (tries < 1200 && free.length ? free : isles)[Math.floor(roll() * (tries < 1200 && free.length ? free : isles).length)];
            r = isle.r * Math.sqrt(roll()); k = roll() * 6.2832; x = isle.x + r * Math.cos(k); z = isle.z + r * Math.sin(k);
          }
          if (Math.hypot(x - LAMP.x, z - LAMP.z) < 46 || safe(x, z, 8) || !S.every(function (q) { return Math.hypot(q[0] - x, q[1] - z) > (q[2] !== who ? 12 : sea ? 45 : 20); }) || !Object.keys(LANDS).every(function (k) { return Math.hypot(LANDS[k][0] - x, LANDS[k][1] - z) > (sea ? 24 : 13); })) continue;
          y = groundAt(x, z);
          if (sea ? !wet(y) || !open(x, z, 7) || !W.fleet.every(function (f) { return Math.hypot(f.x - x, f.z - z) > 24; }) || ![4, 7, 10].every(function (r) { return round_(r, wet); })
            : y < 0.35 || !open(x, z, 1.7) || posts().some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.7; }) || ![0.7, 1.4].every(function (r) { return round_(r, function (g) { return g > 0.25 && Math.abs(g - y) < 0.45; }); }) || !ample(x, z, tries < 700 ? 130 : 45)) continue;
          S.push([x, z, who]); left--; if (!sea) { free = free.filter(function (q) { return q !== isle; }); tries = -1; }
          for (i = 0; i < (B.crowd || 1); i++) add(who, i, B.crowd ? 0.95 : 0);
        }
      });
      beats().forEach(function (b, i) { S.push([b.C[0][0], b.C[0][1], "algo"]); add("algo", i, 0); Object.assign(W.beasts[W.beasts.length - 1], { beat: b, turn: b.ways[0], leg: 0, tended: false, side: null, was: null, swing: 0, tends: 0, fly: 0, orbit: 0, rush: 0, tilt: 0 }); });
      S.push([0, 0, "caller"]); add("caller", 0, 0);
      W.flood = flood;
      function beats() {
        var K = BEASTS.algo, all = [], got = [], P_ = posts(), tries, b, pool, some;
        isles.forEach(function (isle) {
          var R = isle.r + 2, n = Math.ceil(2 * R / 0.5) + 1, x0 = isle.x - R, z0 = isle.z - R, ok = new Uint8Array(n * n), hy = new Float32Array(n * n), pts = [], found = [], T = W.towers.filter(function (t) { return t.t && Math.hypot(t.x - isle.x, t.z - isle.z) < isle.r + 6; }), i, j, k, px, pz, py;
          for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
            px = x0 + i * 0.5; pz = z0 + j * 0.5; py = groundAt(px, pz); hy[i * n + j] = py;
            ok[i * n + j] = py > 0.4 && Math.abs(py - (landAt(px, pz) || -9)) < 1e-6 && open(px, pz, K.r + 0.35) && !safe(px, pz, 4) && Math.hypot(px - LAMP.x, pz - LAMP.z) > 46 && P_.every(function (q) { return Math.hypot(q[0] - px, q[1] - pz) > q[2] + K.r + 0.35; })
              && Object.keys(LANDS).every(function (k_) { return Math.hypot(LANDS[k_][0] - px, LANDS[k_][1] - pz) > 18; }) && S.every(function (q) { return Math.hypot(q[0] - px, q[1] - pz) > 12; }) ? 1 : 0;
          }
          function cell(x, z) { var a = Math.round((x - x0) / 0.5), c = Math.round((z - z0) / 0.5); return a < 0 || c < 0 || a >= n || c >= n ? -1 : a * n + c; }
          function walks(a, c) {
            for (var l = Math.hypot(c[0] - a[0], c[1] - a[1]), m_ = Math.ceil(l / 0.3), last = null, e = 0, f, d; e <= m_; e++) {
              for (d = 0; d < 5; d++) { f = cell(a[0] + (c[0] - a[0]) * e / m_ + [0, 0.35, -0.35, 0, 0][d], a[1] + (c[1] - a[1]) * e / m_ + [0, 0, 0, 0.35, -0.35][d]); if (f < 0 || !ok[f]) return false; }
              f = cell(a[0] + (c[0] - a[0]) * e / m_, a[1] + (c[1] - a[1]) * e / m_); if (last !== null && Math.abs(hy[f] - last) > 0.15) return false; last = hy[f];
            }
            return true;
          }
          for (i = 2; i < n - 2; i += 2) for (j = 2; j < n - 2; j += 2) if (ok[i * n + j]) pts.push([x0 + i * 0.5, z0 + j * 0.5]);
          for (i = pts.length - 1; i > 0; i--) { k = Math.floor(roll() * (i + 1)); b = pts[i]; pts[i] = pts[k]; pts[k] = b; }
          function turn(a, c, e) { var u = [c[0] - a[0], c[1] - a[1]], v = [e[0] - c[0], e[1] - c[1]]; return Math.acos(clamp((u[0] * v[0] + u[1] * v[1]) / Math.hypot(u[0], u[1]) / Math.hypot(v[0], v[1]), -1, 1)); }
          for (i = 0; i < pts.length && found.length < 24; i++) for (j = 0; j < pts.length && found.length < 24; j++) {
            var A = pts[i], B = pts[j], ab = Math.hypot(B[0] - A[0], B[1] - A[1]);
            if (ab < 5 || ab > 15 || !walks(A, B)) continue;
            for (k = 0; k < pts.length && found.length < 24; k++) {
              var C = pts[k], bc = Math.hypot(C[0] - B[0], C[1] - B[1]), ca = Math.hypot(A[0] - C[0], A[1] - C[1]);
              if (bc < 5 || bc > 15 || ca < 5 || ca > 15 || turn(A, B, C) < 1.2 || turn(B, C, A) < 1.2 || turn(C, A, B) < 1.2 || !walks(B, C) || !walks(C, A)) continue;
              var wall = null, L = [A, B, C];
              L.forEach(function (p, e) { var q = L[(e + 1) % 3]; for (var f = 0.15; f < 0.86; f += 0.05) { var x = p[0] + (q[0] - p[0]) * f, z = p[1] + (q[1] - p[1]) * f; T.forEach(function (t) { var dx = Math.max(Math.abs(x - t.x) - t.a, 0), dz = Math.max(Math.abs(z - t.z) - t.c, 0), l = Math.hypot(dx, dz); if (l < 5.5 && (!wall || l < wall.l)) wall = { l: l, e: e, f: f, t: t, x: x, z: z }; }); } });
              if (wall) found.push({ C: L, wall: wall, isle: isle, len: ab + bc + ca, mid: [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3] });
            }
          }
          all = all.concat(found);
        });
        for (tries = 0; got.length < K.n && all.length && tries < 9; tries++) {
          pool = all.slice().sort(function (p, q) { return q.len - p.len; }).slice(0, 4);
          some = pool.filter(function (o) { return free.indexOf(o.isle) >= 0; }); if (some.length) pool = some;
          b = pool[Math.floor(roll() * pool.length)]; got.push(shape(b));
          all = all.filter(function (o) { return o.isle !== b.isle && Math.hypot(o.mid[0] - b.mid[0], o.mid[1] - b.mid[1]) > 30; });
        }
        return got;
      }
      function shape(b) {
        var w = b.wall, C = b.C.slice(w.e).concat(b.C.slice(0, w.e)), t = w.t, P, Q, l, u, tx, tz;
        if (roll() < 0.5) C = [C[1], C[0], C[2]];
        P = C[0]; Q = C[1]; l = Math.hypot(Q[0] - P[0], Q[1] - P[1]); u = [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l];
        tx = clamp(w.x, t.x - t.a, t.x + t.a); tz = clamp(w.z, t.z - t.c, t.z + t.c);
        return { C: C, ways: C.map(function (p, i) { var q = C[(i + 1) % C.length]; return Math.atan2(q[0] - p[0], -(q[1] - p[1])); }), tend: clamp((w.x - P[0]) * u[0] + (w.z - P[1]) * u[1], 1, l - 1), face: Math.atan2(tx - w.x, -(tz - w.z)), wall: [tx, tz], gap: w.l, at: t.t,
          mid: b.mid, r: Math.max.apply(null, C.map(function (p) { return Math.hypot(p[0] - b.mid[0], p[1] - b.mid[1]); })) };
      }
    }
    function set_(q, is) { q.is = is; q.at = 0; }
    function heading(q, a, dt, rate) { q.turn += clamp(angle(a - q.turn), -rate * dt, rate * dt); }
    function fence(x, z, gap, was) {
      var at = bump(x, z, gap, was), y = groundAt(at.x, at.z);
      return y < W.flood + 0.1 || y < groundAt(was.x, was.z) - FEET.step || safe(at.x, at.z, 0.5) ? was : at;
    }
    function pace(q, a, far, r) {
      for (var i = 0, got = 0, b; i < 6 && got < far * 0.4; i++) { b = a + q.hand * [0, 0.5, -0.5, 1.1, -1.1, 1.7][i]; got = tread(q, q, Math.sin(b), -Math.cos(b), far, r, fence, far); }
      return got;
    }
    function amble(q, v, dt, r) {
      if (!q.to) { if ((q.wait -= dt) > 0) return 0; var b = fate() * 6.2832, k = 0.5 + 3.5 * fate(); q.to = [q.home[0] + k * Math.sin(b), q.home[1] + k * Math.cos(b)]; q.at = 0; }
      var dx = q.to[0] - q.x, dz = q.to[1] - q.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, -dz);
      if (l < 0.3 || q.at > 5 + l / v * 1.5) { q.to = null; q.wait = 1.5 + 5 * fate(); return 0; }
      heading(q, a, dt, 2.2);
      return pace(q, a, Math.min(v * dt, l), r);
    }
    function swim(q, a, v, dt, turn) {
      var was = q.turn, i, b, x, z;
      heading(q, a, dt, turn);
      for (i = 0; i < 9; i++) {
        b = q.turn + q.hand * [0, 0.4, -0.4, 0.9, -0.9, 1.5, -1.5, 2.3, -2.3][i]; x = q.x + Math.sin(b) * v * dt; z = q.z - Math.cos(b) * v * dt;
        if (!roomy(x, z)) continue;
        q.x = x; q.z = z; if (i) heading(q, b, dt, 5);
        q.lean += (clamp(angle(q.turn - was) / (dt || 1) * 0.3, -0.8, 0.8) - q.lean) * Math.min(1, dt * 4);
        return v * dt;
      }
      return 0;
    }
    function reaches(q, x, z, far) { var c = W.cam; return Math.hypot(c.x - x, c.z - z) < far && Math.abs(you.y - q.y) < 0.9 && !safe(c.x, c.z) && !between(q.x, q.z, c.x, c.z, 0); }
    function hit(q) {
      var c = W.cam, dx = c.x - q.x, dz = c.z - q.z, l = Math.hypot(dx, dz);
      if (W.t < W.calm || !W.may) return false;
      if (l < 0.05) { dx = Math.sin(q.turn); dz = -Math.cos(q.turn); l = 1; }
      W.calm = W.struck = W.t; W.calm += LIFE.spare;
      you.shove = { x: dx / l, z: dz / l, left: 3.4 }; you.path = null; you.pace = 0; you.hard = 0.13; you.down = 0;
      if (smite(W.health)) felled();
      return true;
    }
    function wakeAt(x0, z0) {
      for (var tries = 0, i, k, r, x, z, y, isle, S = W.shape.isles; S.length && tries < 4000; tries++) {
        isle = S[Math.floor(fate() * S.length)]; r = isle.r * Math.sqrt(fate()); k = fate() * 6.2832; x = isle.x + r * Math.cos(k); z = isle.z + r * Math.sin(k); if (Math.hypot(x - x0, z - z0) < 30 || (W.beasts || []).some(function (q) { return q.who !== "caller" && (q.beat ? Math.hypot(q.beat.mid[0] - x, q.beat.mid[1] - z) - q.beat.r : Math.hypot(q.home[0] - x, q.home[1] - z)) < BEASTS[q.who].sees + 8; })) continue;
        y = groundAt(x, z);
        if (y < W.flood + 0.35 || !open(x, z, 1.6) || posts().some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.6; })) continue;
        for (i = 0; i < 16; i++) { r = i < 8 ? 1 : 2.2; if (Math.abs(groundAt(x + r * Math.cos(i * 0.7854), z + r * Math.sin(i * 0.7854)) - y) > 0.45) break; }
        if (i === 16) return { x: x, z: z };
      }
      return clear(LAMP.x + 0.4, LAMP.z + 7, 1);
    }
    function felled(why) {
      var c = W.cam, at = wakeAt(c.x, c.z), rode = car.on;
      car.on = false; car.v = car.pull = 0; W.rides = false;
      rouse(W.health);
      Object.assign(you, { shove: null, path: null, pace: 0, flow: 0, v: 0, gait: 0, soft: 0, air: false, open: 0, near: 1, lift: 0, slip: [0, 0, 0], y: groundAt(at.x, at.z), at: [at.x, at.z], turn: Math.atan2(LAMP.x - at.x, -(LAMP.z - at.z)) });
      Object.assign(c, { x: at.x, y: you.y + EYE, z: at.z, yaw: you.turn, pitch: 0.10 });
      W.go = null; W.calm = W.t + 3; W.woke = true;
      (W.beasts || []).forEach(homed);
      if (rode) feet();
      Object.assign(W.hunger, hunger()); W.nigh = null; W.fedSaid = null; digest(0);
      if (W.onfell) W.onfell(why);
    }
    function homed(q) {
      Object.assign(q, { x: q.home[0], z: q.home[1], to: null, vain: 0, round: 0, act: 0, aims: 0, lies: 0, go: 0, air: false, soft: 0, look: 0 }); set_(q, q.who === "caller" ? "away" : "idle"); q.wait = q.who === "caller" ? Math.max(q.wait, 60) : 2;
      if (q.who === "caller") { q.gone = true; q.tall = 0; q.rings = false; } else q.y = q.who === "shark" ? FLOOR + W.flood : groundAt(q.x, q.z);
      if (q.beat) Object.assign(q, { turn: q.beat.ways[0], leg: 0, tended: false, side: null, was: null, swing: 0, tends: 0, fly: 0, orbit: 0, rush: 0, prey: false });
    }
    function ambush(q) {
      var c = W.cam, best = null, i, j, a, r, x, z, y, h_, last, wet, bad;
      for (i = 0; i < 40; i++) {
        a = fate() * 6.2832; r = 13 + 17 * fate(); x = c.x + Math.sin(a) * r; z = c.z - Math.cos(a) * r; y = groundAt(x, z);
        if (y < W.flood + 0.2 || Math.abs(y - you.y) > 3 || !open(x, z, 0.8) || safe(x, z, 2) || Math.abs(groundAt(x + 0.6, z) - y) > 0.3 || Math.abs(groundAt(x, z + 0.6) - y) > 0.3) continue;
        for (j = 1, bad = wet = 0, last = y; j < 8; j++) { h_ = groundAt(x + (c.x - x) * j / 8, z + (c.z - z) * j / 8); if (h_ < W.flood + 0.1) wet++; if (Math.abs(h_ - last) > 0.9) bad += 2; last = h_; }
        if (wet > 1) continue;
        bad += wet * 3 + (between(x, z, c.x, c.z, 0.4) ? 2 : Math.abs(angle(a - c.yaw)) < 0.7 ? 4 : 0) - r * 0.1;
        if (!best || bad < best[2]) best = [x, z, bad];
      }
      if (best) { q.x = best[0]; q.z = best[1]; q.y = groundAt(q.x, q.z); }
      return !!best;
    }
    function after(q) { return !q.gone && (/^(hunt|ring)$/.test(q.is) || (q.is === "wind" && q.who !== "quant") || (/^(wind|dash)$/.test(q.is) && !!q.prey) || (q.who === "algo" && q.is === "sweep")); }
    function act(q, dt) {
      var c = W.cam, K = BEASTS[q.who], dx = c.x - q.x, dz = c.z - q.z, far = Math.hypot(dx, dz), to = Math.atan2(dx, -dz), got = 0, calm = W.t < W.calm, may = W.may, sea = q.who === "shark", want = 0, i, n, a, x, z;
      if (q.who === "algo") return keeps(q, dt);
      if (sea) may = (may || W.rides) && deep(c.x, c.z, 3.5);
      q.at += dt; q.far = far;
      if (after(q) && q.who !== "caller" && q.is !== "dash" && (!may || far > K.leaves || q.vain > 5 || safe(c.x, c.z))) { q.lost = (q.lost || 0) + dt; if (!sea || q.lost > 1.5) { set_(q, "idle"); q.to = null; q.wait = 1; q.lost = 0; } } else q.lost = 0;
      if (q.is === "idle" && may && !calm && far < K.sees && !safe(c.x, c.z) && Math.abs(you.y - q.y) < 5 && !between(q.x, q.z, c.x, c.z, 0)) { set_(q, "hunt"); q.since = W.t; q.vain = q.round = 0; }
      var ready = may && !calm && W.t - q.since > 2, level = Math.abs(you.y - q.y) < 1.5;
      if (sea) {
        q.y = FLOOR + W.flood;
        if (q.is === "hunt") {
          a = Math.atan2(-dx, dz) + q.hand * 0.8; x = c.x + 6.4 * Math.sin(a); z = c.z - 6.4 * Math.cos(a);
          got = swim(q, Math.atan2(x - q.x, -(z - q.z)), far > 11 ? 7 : K.v, dt, 3.4); want = K.v * dt; q.act = Math.max(0, q.act - dt);
          if (far < 9.5) q.round += dt;
          if (q.round > 3.2 && far < 9 && ready && W.t - q.since > 4) set_(q, "wind");
        } else if (q.is === "wind") {
          heading(q, to, dt, 5); q.act = Math.min(0.45, q.act + dt); swim(q, to, 0.6, dt, 5);
          if (q.at > K.warns) { q.turn = Math.atan2(dx + you.way[0] * you.v * 0.15, -(dz + you.way[1] * you.v * 0.15)); q.left = far + 5; set_(q, "lunge"); }
        } else if (q.is === "lunge") {
          for (n = Math.ceil(10.5 * dt / 0.25), i = 0; i < n && q.is === "lunge"; i++) {
            x = q.x + Math.sin(q.turn) * 10.5 * dt / n; z = q.z - Math.cos(q.turn) * 10.5 * dt / n; q.left -= 10.5 * dt / n;
            if (!roomy(x, z) || q.left < 0) { set_(q, "rest"); break; }
            q.x = x; q.z = z;
            if (Math.hypot(c.x - x, c.z - z) < K.near + (W.rides ? 0.9 : 0)) { if (W.rides) { if (bitten(q) && q.is === "lunge") set_(q, "rest"); } else if (reaches(q, x, z, K.near) && hit(q) && q.is === "lunge") set_(q, "rest"); }
          }
          q.act = Math.min(1, q.act + dt * 6);
        } else if (q.is === "rest") { swim(q, q.turn, 4, dt, 1); q.act = Math.max(0, q.act - dt * 1.5); if (q.at > 2.4) { q.round = 1; set_(q, may ? "hunt" : "idle"); } }
        else { a = Math.atan2(q.x - q.home[0], -(q.z - q.home[1])) + q.hand * 0.5; x = q.home[0] + 5 * Math.sin(a); z = q.home[1] - 5 * Math.cos(a); swim(q, Math.atan2(x - q.x, -(z - q.z)), Math.hypot(q.x - q.home[0], q.z - q.home[1]) > 12 ? 3 : K.stroll, dt, 1.6); q.act = Math.max(0, q.act - dt); }
      } else if (q.who === "quant") {
        if (q.is === "idle") { if ((q.wait -= dt) <= 0) { a = fate() * 6.2832; q.prey = false; q.aim = [q.home[0] + 3 * Math.sin(a), q.home[1] + 3 * Math.cos(a)]; q.wait = 2 + 4 * fate(); set_(q, "wind"); } }
        else if (q.is === "hunt") {
          if (q.at > 0.35 && ready) { n = K.warns + Math.min(far, 4.4) / K.v; q.aim = [c.x + you.way[0] * you.v * n, c.z + you.way[1] * you.v * n]; q.prey = true; q.vain += 1; set_(q, "wind"); }
          else heading(q, to, dt, 3);
        }
        if (q.is === "wind") {
          if (q.at <= dt) { dx = q.aim[0] - q.x; dz = q.aim[1] - q.z; far = Math.hypot(dx, dz); a = Math.atan2(dx, -dz); if (far > 5 && q.prey) a = Math.round(a / 0.7854) * 0.7854; if (q.prey && q.held) a += q.hand * (0.8 + 0.45 * (q.held % 3)); q.left = Math.min(far + (q.prey ? 0.4 : 0), q.held ? 3 : 4.4); q.way = a; q.aim = [q.x + Math.sin(a) * q.left, q.z - Math.cos(a) * q.left]; q.hand = -q.hand; }
          heading(q, q.way, dt, 9); q.aims = Math.min(1, q.aims + dt * 5);
          if (q.at > K.warns * (q.prey ? 1 : 1.4)) set_(q, "dash");
        } else if (q.is === "dash") {
          for (n = Math.max(1, Math.ceil(K.v * dt / 0.2)), i = 0; i < n && q.is === "dash"; i++) {
            x = Math.min(K.v * dt / n, q.left); a = tread(q, q, Math.sin(q.way), -Math.cos(q.way), x, K.r, fence, x); weigh(q, q, 0.0001); q.left -= x;
            if (a > 0) q.vain = Math.max(0, q.vain - a * 0.6);
            if (q.prey && reaches(q, q.x, q.z, K.near) && hit(q)) { if (q.is === "dash") set_(q, "rest"); } else if (q.left < 0.01 || a < x * 0.2) { q.held = q.left > 0.8 ? (q.held || 0) + 1 : 0; set_(q, q.prey ? "hunt" : "idle"); }
          }
          q.act = 1;
        } else if (q.is === "rest" && q.at > 2.6) set_(q, may ? "hunt" : "idle");
        if (q.is !== "dash") q.act = Math.max(0, q.act - dt * 7);
        if (q.is !== "wind") q.aims = Math.max(0, q.aims - dt * 4);
      } else if (q.who === "seller") {
        if (q.is === "hunt") { heading(q, to, dt, 1.3); if (far > 1.7) { got = pace(q, to, K.v * dt, K.r); want = K.v * dt; } if (far < K.near && may && !calm && W.t - q.since > 1.2 && Math.abs(you.y - q.y) < 2.5 && !between(q.x, q.z, c.x, c.z, 0)) W.eaten = q; }
        else got = amble(q, K.stroll, dt, K.r);
      } else if (q.who === "zombie") {
        if (q.is === "hunt") {
          a = to + (q.i - 1) * 0.9 * clamp((far - 2) / 6, 0, 1); heading(q, a, dt, 2.2);
          if (far > 0.9) { got = pace(q, a, K.v * (0.86 + 0.14 * q.i) * dt, K.r); want = K.v * dt; }
          W.beasts.forEach(function (o) { var l = o !== q && o.who === "zombie" ? Math.hypot(o.x - q.x, o.z - q.z) : 9; if (l < 0.9 && l > 0.01) tread(q, q, (q.x - o.x) / l, (q.z - o.z) / l, 0.5 * dt, K.r, fence, 0.5 * dt); });
          if (far < 1.75 && ready && level) set_(q, "wind");
        } else if (q.is === "wind") { if (q.at < K.warns * 0.6) heading(q, to, dt, 3); q.act = Math.min(1, q.act + dt * 3); if (q.at > K.warns) set_(q, "lunge"); }
        else if (q.is === "lunge") {
          pace(q, q.turn, 1.6 * dt, K.r); q.lies = ease(q.at / 0.36);
          if (q.at > 0.36) { q.lies = 1; for (i = 0; i < 4; i++) if (reaches(q, q.x + Math.sin(q.turn) * 0.45 * i, q.z - Math.cos(q.turn) * 0.45 * i, 0.62)) { hit(q); break; } if (q.is === "lunge") set_(q, "flat"); }
        } else if (q.is === "flat") { q.act = Math.max(0.2, q.act - dt); if (q.at > 2.5) set_(q, "rise"); }
        else if (q.is === "rise") { q.lies = 1 - ease(q.at / 1.6) + 0.10 * Math.sin(q.at * 4) * (q.at < 1.4 ? 1 : 0); if (q.at > 1.6) { q.lies = 0; set_(q, may ? "hunt" : "idle"); } }
        else { got = amble(q, K.stroll, dt, K.r); q.act = Math.max(0, q.act - dt); q.lies = 0; }
      } else {
        if (q.is === "away") { if (may && !calm && poor() && !safe(c.x, c.z, 4) && (q.wait -= dt) <= 0) { if (ambush(q)) { set_(q, "ring"); q.gone = false; q.tall = 0; q.act = 0; q.vain = 0; q.turn = Math.atan2(c.x - q.x, -(c.z - q.z)); } else q.wait = 6; } return; }
        n = q.is !== "hang" && (W.t % 2.6) < 1.5; if (n && !q.rings && !rung(far) && W.ring) W.ring(far); q.rings = n; heading(q, to, dt, 4); q.tall = clamp(q.tall + dt * (q.is === "hang" ? -1.2 : 1.6), 0, 1);
        if (q.is === "ring") { if (q.at > 3.4) { set_(q, "hunt"); q.since = W.t - 1; } }
        else if (q.is === "hunt") { if (far > 1.1) { got = pace(q, to, K.v * dt, K.r); want = K.v * dt; } if (far < 1.5 && ready && level) set_(q, "wind"); }
        else if (q.is === "wind") { q.act = Math.min(1, q.act + dt * 2.2); if (q.at > K.warns) { n = reaches(q, q.x, q.z, K.near) && hit(q); if (!q.gone) set_(q, n ? "hang" : "rest"); } }
        else if (q.is === "rest") { q.act = Math.max(0, q.act - dt * 2); if (q.at > 1.4) set_(q, "hunt"); }
        else if (q.at > 1) { q.gone = true; q.rings = false; set_(q, "away"); q.wait = 100 + 80 * fate(); return; }
        q.lost = may && !safe(c.x, c.z) ? 0 : (q.lost || 0) + dt; q.rung = q.is === "ring" ? 0 : (q.rung || 0) + dt;
        if (q.is !== "hang" && (q.lost > 1.5 || q.rung > 24 || q.vain > 4 || far > K.leaves)) set_(q, "hang");
      }
      if (want) q.vain = got > want * 0.3 ? 0 : q.vain + dt;
      if (sea) { q.go = 1; q.step = (q.step + dt * (q.is === "lunge" ? 2.4 : 0.7)) % 1; return; }
      if (him.sewn && W.d.him && !q.lies && (n = Math.hypot(q.x - him.x, q.z - him.z)) < 1.4 && n > 0.01) pace(q, Math.atan2(q.x - him.x, -(q.z - him.z)), 2.2 * dt, K.r);
      weigh(q, q, dt);
      if (!q.air && q.who !== "quant") { q.step = (q.step + got / (q.who === "caller" ? 1.7 : 0.8)) % 1; }
      q.go += ((dt && got / dt > 0.15 ? 1 : 0) - q.go) * Math.min(1, dt * 7);
      q.look += (clamp(far < K.sees && !W.fly ? angle(to - q.turn) : 0.5 * Math.sin(W.t * 0.5 + q.home[0]), -0.9, 0.9) - q.look) * Math.min(1, dt * 3);
    }
    function keeps(q, dt) {
      var c = W.cam, K = BEASTS.algo, B = q.beat, got = 0, i, n, x, a, P, Q, l, ux, uz, along, left, ahead, side;
      q.at += dt; q.far = Math.hypot(c.x - q.x, c.z - q.z);
      if (!B) return;
      P = B.C[q.leg]; Q = B.C[(q.leg + 1) % B.C.length]; l = Math.hypot(Q[0] - P[0], Q[1] - P[1]); ux = (Q[0] - P[0]) / l; uz = (Q[1] - P[1]) / l;
      along = (q.x - P[0]) * ux + (q.z - P[1]) * uz; left = l - along;
      if (!/^(idle|walk|turn|tend|wind|dash|sweep|rest)$/.test(q.is) || along < -1 || left < -1 || Math.abs((q.x - P[0]) * uz - (q.z - P[1]) * ux) > 3) { homed(q); return; }
      function you_() { var dx = c.x - q.x, dz = c.z - q.z; ahead = dx * ux + dz * uz; side = dx * uz - dz * ux; }
      you_();
      if (q.is === "idle") { if ((q.wait -= dt) <= 0) set_(q, "turn"); }
      else if (q.is === "turn") { a = B.ways[q.leg]; x = Math.abs(angle(a - q.turn)); heading(q, a, dt, 0.8); got = (x - Math.abs(angle(a - q.turn))) * 0.5; if (Math.abs(angle(a - q.turn)) < 0.004) { q.turn = a; set_(q, "walk"); } }
      else if (q.is === "tend") { heading(q, q.at < 6.2 ? B.face : B.ways[q.leg], dt, 0.8); if (q.at > 7.6) set_(q, "turn"); }
      else if (q.is === "walk") {
        if (!q.leg && !q.tended && along >= B.tend - 0.03) { q.tended = true; set_(q, "tend"); }
        else if (left < 0.05) { q.x = Q[0]; q.z = Q[1]; q.leg = (q.leg + 1) % B.C.length; if (!q.leg) q.tended = false; set_(q, "turn"); }
        else if (!barring(q, ux, uz)) { x = P[0] + ux * Math.min(l, along + 2); n = P[1] + uz * Math.min(l, along + 2); a = Math.atan2(x - q.x, -(n - q.z)); heading(q, a, dt, 1.5); x = Math.min(K.stroll * dt, left); got = tread(q, q, Math.sin(a), -Math.cos(a), x, K.r, fence, x); }
        if (q.is === "walk" && !K.gentle && W.may && W.t >= W.calm && q.side !== null && q.was && Math.hypot(c.x - q.was[0], c.z - q.was[1]) < 1.5 && side * q.side < 0 && Math.abs(side) < 2.5 && Math.abs(q.side) < 2.5 && ahead > 3 && ahead < Math.min(K.sees, left + 1)
          && Math.abs(you.y - q.y) < 1.5 && !safe(c.x, c.z) && !between(q.x, q.z, c.x, c.z, 0)) { set_(q, "wind"); q.prey = true; q.since = W.t; q.left = Math.min(ahead + 1.6, left); q.way = B.ways[q.leg]; q.room = sweepRoom(q); }
      }
      else if (q.is === "wind") { heading(q, q.way, dt, 3); if (q.at > K.warns) set_(q, "dash"); }
      else if (q.is === "dash") {
        for (n = Math.max(1, Math.ceil(K.v * dt / 0.2)), i = 0; i < n && q.is === "dash"; i++) {
          x = Math.min(K.v * dt / n, q.left); a = tread(q, q, Math.sin(q.way), -Math.cos(q.way), x, K.r, fence, x); weigh(q, q, 0.0001); q.left -= x; got += a; you_();
          if (q.left < 0.01 || a < x * 0.2 || (ahead > 0 && ahead < 1.5 && Math.abs(side) < 1.2)) { set_(q, "sweep"); q.room = sweepRoom(q); }
        }
        if (!q.leg && (q.x - P[0]) * ux + (q.z - P[1]) * uz > B.tend) q.tended = true;
      }
      else if (q.is === "sweep") { q.swing = Math.min(1, q.at / 0.55); if (q.at >= 0.55) { you_(); if (q.prey && reaches(q, q.x, q.z, K.near) && ahead > -0.6) hit(q); q.prey = false; set_(q, "rest"); } }
      else if (q.at > 1.8) set_(q, "walk");
      if (q.is === "rest") q.swing = Math.max(0, q.swing - dt * 1.6); else if (q.is !== "sweep") q.swing = 0;
      if (q.is === "walk") { if (Math.abs(side) > 1e-9) q.side = side; } else q.side = null;
      q.was = [c.x, c.z];
      q.act = q.is === "wind" ? Math.min(1, q.act + dt / K.warns) : /^(dash|sweep)$/.test(q.is) ? q.act : Math.max(0, q.act - dt * 1.5);
      q.rush += ((q.is === "dash" ? 1 : 0) - q.rush) * Math.min(1, dt * 6);
      q.tends += ((q.is === "tend" && q.at < 6.2 && Math.abs(angle(B.face - q.turn)) < 0.15 ? 1 : 0) - q.tends) * Math.min(1, dt * 2);
      a = /^(wind|dash|sweep)$/.test(q.is); x = angle(q.orbit);
      if (a) q.fly = Math.min(1, q.fly + dt * 1.6); else if (q.fly > 0 && Math.abs(x) < 0.5) { q.fly = Math.max(0, q.fly - dt * 0.6); q.orbit -= x * Math.min(1, dt * 3); }
      if (q.fly > 0 && (a || Math.abs(x) >= 0.5)) q.orbit += dt * 2.6; if (!q.fly) q.orbit = 0;
      weigh(q, q, dt);
      q.step = (q.step + got / (4 * 1.62 * Math.sin(0.20 + 0.10 * q.rush))) % 1;
      q.go += ((dt && got / dt > 0.15 ? 1 : 0) - q.go) * Math.min(1, dt * 4);
      x = q.x - Math.sin(q.turn) * 3; n = q.z + Math.cos(q.turn) * 3; q.tilt = clamp(-Math.atan2(groundAt(x, n) - q.y, 3), -0.3, 0.3);
      q.look = 0; q.lift = B.gap < 2.5 ? Math.PI - Math.asin(clamp((B.gap - 0.35) / 2.2, 0, 1)) : 1.30;
    }
    function sweepRoom(q) {
      for (var r = 2.8, i, a, ok; r > 1.25; r -= 0.5) { for (ok = true, i = 0; i <= 6 && ok; i++) { a = q.way - 0.55 + i * 0.354; ok = open(q.x + Math.sin(a) * r, q.z - Math.cos(a) * r, 0.1); } if (ok) return r; }
      return 1.3;
    }
    function barring(q, ux, uz) {
      var c = W.cam;
      function on_(x, z) { var dx = x - q.x, dz = z - q.z, d = dx * ux + dz * uz; return d > 0 && d < 2.6 && Math.abs(dx * uz - dz * ux) < 1.3; }
      return (onfoot() && Math.abs(you.y - q.y) < 2 && on_(c.x, c.z)) || !!(him.sewn && W.d.him && on_(him.x, him.z));
    }
    function bitten(q) {
      if (W.t < W.calm || !W.rides) return false;
      car.v *= 0.5; if (isNum(car.roll)) car.roll += 0.20 * q.hand; if (isNum(car.tip)) car.tip += 0.08;
      W.calm = W.struck = W.t; W.calm += LIFE.spare;
      if (smite(W.health)) felled();
      return true;
    }
    function shoved(dt) {
      var p = you.shove, c = W.cam, far = Math.min(p.left, 12 * dt), n = Math.max(1, Math.ceil(far / 0.2)), i;
      for (i = 0; i < n; i++) tread(you, c, p.x, p.z, far / n, 0.5, bump, far / n);
      weigh(you, c, 0); you.at = [c.x, c.z]; p.left -= far;
      if (p.left < 0.01 || !onfoot()) you.shove = null;
    }
    function prowl(dt, moving) {
      var c = W.cam, n = Math.max(1, Math.ceil(dt * 30 - 1e-6)), H = W.health, landed;
      if (!W.wild) { if (W.game) tell(); return; }
      if (!W.beasts || W.denOf !== W.shape.key) den();
      if (!moving) { if (!W.stood) W.beasts.forEach(homed); W.stood = true; W.may = false; you.shove = null; tell(); return; }
      W.stood = false;
      if (W.paused) { W.may = W.rides = false; W.eaten = null; W.calm = Math.max(W.calm, W.t + 2.5); you.shove = null; tell(); return; }
      landed = W.aloft && !W.fly && !W.go; W.aloft = W.fly || !!(W.go && W.go.far > 3);
      W.rides = riding() && playing(); W.may = !W.rides && playing(); W.eaten = null;
      if (!W.may && !W.rides) W.calm = Math.max(W.calm, W.t + 2.5);
      if (you.shove) shoved(dt);
      W.beasts.forEach(function (q) {
        var far = Math.hypot(q.x - c.x, q.z - c.z), dry = q.who === "shark" ? deep(q.x, q.z, 3) : q.who === "caller" || groundAt(q.home[0], q.home[1]) > W.flood + 0.1;
        if (q.who !== "caller") { if (!dry || (far > 80 && (q.is !== "idle" || Math.hypot(q.x - q.home[0], q.z - q.home[1]) > 9))) homed(q); q.gone = !dry; }
        q.far = far;
        if (q.gone && q.who !== "caller") return;
        if (far > 80 && q.who !== "caller") return;
        if (landed && far < 14 && q.who !== "caller" && Math.hypot(q.home[0] - c.x, q.home[1] - c.z) > 16) homed(q);
        for (var i = 0; i < n; i++) act(q, dt / n);
        eased(q, dt, true);
      });
      if (trickle(H, dt, !!W.eaten)) { if (smite(H)) felled(); }
      tell();
    }
    function tell() {
      var H = W.health, c = W.cam, q = null, low = Infinity, d, side = "", say;
      if (W.wild && W.beasts && (W.may || W.rides)) W.beasts.forEach(function (o) { if (W.rides && o.who !== "shark") return; var l = o.far - (o.is === "wind" ? 30 : 0) - (o === W.eaten ? 40 : 0) - (o.is === "ring" ? 20 : 0); if (after(o) && l < low) { low = l; q = o; } });
      if (q) { d = angle(Math.atan2(q.x - c.x, -(q.z - c.z)) - c.yaw); side = Math.abs(d) < 0.55 ? "ahead" : Math.abs(d) > 2.4 ? "behind" : d > 0 ? "right" : "left"; }
      say = [H.now, H.most, Math.round(H.sand * 12), q ? q.who : "", side, W.fly, W.wild, !!W.game, !!W.woke, !!W.rides].join();
      if (say === W.lifeSaid) return;
      W.lifeSaid = say;
      if (W.onlife) W.onlife({ now: H.now, most: H.most, sand: H.sand, who: q ? q.who : null, hint: q ? W.rides && BEASTS[q.who].ridden || BEASTS[q.who].hint : null, side: side, show: !W.fly && (W.wild || !!W.game), woke: !!W.woke, ring: !!(q && q.who === "caller") });
      W.woke = false;
    }
    function omen() {
      var m = W.omens || (W.omens = new Mesh(2048)), c = W.cam, ink = rgb("#2a2622"), white = rgb("#e9ece6"), i, a, b, k, x, y, z, w;
      m.n = 0;
      function quad(x, z, y, a, wide, long, col) { var s = Math.sin(a), o = Math.cos(a); m.face([[-wide, -long], [wide, -long], [wide, long], [-wide, long]].map(function (p) { return [x + o * p[0] - s * p[1], y, z + s * p[0] + o * p[1]]; }), col, { out: [x, -99, z], plain: true }); }
      W.beasts.forEach(function (q) {
        if (q.gone || q.far > 60) return;
        if (q.who === "quant" && q.is === "wind") { for (k = 0.5; k < q.left; k += 0.55) { x = q.x + Math.sin(q.way) * k; z = q.z - Math.cos(q.way) * k; quad(x, z, groundAt(x, z) + 0.07, q.way, 0.07, 0.17, ink); } for (i = 0; i < 2; i++) quad(q.aim[0], q.aim[1], groundAt(q.aim[0], q.aim[1]) + 0.08, q.way + 0.785 + i * 1.571, 0.07, 0.40, ink); }
        if (q.who === "seller" && (q.is === "hunt" || q === W.eaten)) for (i = 0; i < 24; i++) { a = i * 0.2618; b = i % 2 === 0; if (q === W.eaten && i / 24 < W.health.sand) continue; x = q.x + Math.sin(a) * 5; z = q.z - Math.cos(a) * 5; k = groundAt(x, z); if (Math.abs(k - q.y) < 1.2) quad(x, z, Math.max(k, W.flood) + 0.07, a, b ? 0.10 : 0.05, b ? 0.42 : 0.18, ink); }
        if (q.who === "algo" && q.tends > 0.6 && q.beat) {
          x = q.x + Math.sin(q.turn) * 2.0; z = q.z - Math.cos(q.turn) * 2.0; k = q.y + 2.6; a = q.beat.wall[0] - x; b = q.beat.wall[1] - z;
          for (i = 0; i < 7; i++) { w = (i / 7 + W.t * 0.7) % 1; y = k + (q.y + 0.9 - k) * w + 1.1 * 4 * w * (1 - w); m.face([[x + a * w - 0.035, y, z + b * w], [x + a * w + 0.035, y, z + b * w], [x + a * w, y - 0.09, z + b * w + 0.01]], white, { plain: true }); }
        }
        if (q.who === "algo" && (q.is === "wind" || q.is === "dash")) {
          x = q.x + Math.sin(q.way) * q.left; z = q.z - Math.cos(q.way) * q.left;
          for (k = 0.35; k < q.left - 0.6; k += 0.7) { w = x - Math.sin(q.way) * k; y = z + Math.cos(q.way) * k; quad(w, y, groundAt(w, y) + 0.07, q.way, 0.07, 0.24, white); }
          for (i = 0; i <= 8; i++) { a = q.way - 1.75 + i * 0.4375; w = x + Math.sin(a) * BEASTS.algo.near; y = z - Math.cos(a) * BEASTS.algo.near; quad(w, y, groundAt(w, y) + 0.08, a + 1.5708, 0.05, 0.19, ink); }
        }
        if (q.who === "shark" && q.is !== "idle") { b = q.is === "lunge" ? 2 : 1; [-1, 1].forEach(function (s) { for (i = 0; i < 3; i++) { a = q.turn - s * 0.42; k = 0.5 + i * 0.75 * b; quad(q.x - Math.sin(a) * k, q.z + Math.cos(a) * k, W.flood + 0.05, a, 0.07 * b - 0.015 * i, 0.26 * b, white); } }); if (q.is === "wind") for (i = 0; i < 3; i++) quad(q.x + Math.sin(q.turn) * (2.6 + i * 0.9), q.z - Math.cos(q.turn) * (2.6 + i * 0.9), W.flood + 0.05, q.turn, 0.06, 0.24, white); }
      });
      if (isNum(W.struck) && W.t - W.struck < LIFE.spare && W.t >= W.struck) {
        k = W.t - W.struck; for (i = 0; i < 10; i++) { a = i * 0.6283 + W.t * 1.6; quad(c.x + 0.72 * Math.cos(a), c.z + 0.72 * Math.sin(a), Math.max(you.y, W.flood) + 0.07, a, 0.10, 0.05, white); }
        if (k < 0.8) for (i = 0; i < 12; i++) { a = i * 0.5236 + dice(i, 1, 9); b = 0.4 + k * (1.6 + 1.4 * dice(i, 2, 9)); x = c.x + b * Math.cos(a); z = c.z + b * Math.sin(a); y = you.y + 1.1 + k * 3.2 * (0.5 + dice(i, 3, 9)) - 5 * k * k; w = 0.09 * (1 - k) + 0.03; m.face([[x - w, y, z], [x + w, y + w * Math.sin(k * 20 + i), z + w], [x, y + w * 1.4, z - w]], white, { plain: true }); }
      }
      return m;
    }
    function drawWild(bind) {
      var gl = W.gl, u = W.prog.main.u.u_m, V = W.view, fx = Math.sin(V.yaw), fz = -Math.cos(V.yaw), most = W.phone ? 70 : 130, m;
      if (!W.wild || !W.beasts) return;
      if (!W.buf.beasts) { m = new Mesh(8192); W.beastPart = menagerie(m, W.phone); upload("beasts", m); }
      bind("beasts");
      W.beasts.forEach(function (q) {
        var dx = q.x - V.x, dz = q.z - V.z, l = Math.hypot(dx, dz);
        if (q.gone || l > most || (Math.abs(V.pitch) < 0.9 && l > 4 && dx * fx + dz * fz < -2)) return;
        q.t = W.t;
        beastPose(kit, W.beastPart, q).forEach(function (p) { gl.uniformMatrix4fv(u, false, p[1]); gl.drawArrays(gl.TRIANGLES, p[0].first, p[0].n); });
      });
      if (!moves()) return;
      m = omen();
      if (m.n) { upload("omens", m); bind("omens"); gl.uniformMatrix4fv(u, false, kit.mPut(0, 0, 0, 1)); gl.drawArrays(gl.TRIANGLES, 0, m.n); }
    }
    function beastAt(o, d, reach) {
      return !W.wild || !W.beasts ? null : W.beasts.reduce(function (best, q) { var s = q.gone ? Infinity : hitCyl(o, d, { x: q.x, z: q.z, r: W.fly ? 1.6 : q.who === "shark" ? 1.3 : q.who === "algo" ? 1.0 : 0.7, y0: q.y - 0.3, y1: q.y + { shark: 2.0, quant: 2.5, seller: 3.8, zombie: 1.8, caller: 2.5, algo: 4.7 }[q.who] }); return s < reach && (!best || s < best.s) ? { s: s, t: { kind: "creature", who: q.who, name: BEASTS[q.who].name, trick: BEASTS[q.who].gentle ? BEASTS[q.who].mild : BEASTS[q.who].trick } } : best; }, null);
    }

    W.hunger = hunger(); W.survival = true; W.paused = false; W.weak = 1; W.food = null; W.nigh = null; W.digest = digest; W.forage = forage; W.larder = larder; W.nearFood = nearFood; W.eatHere = eatHere; W.stomach = stomach;
    var meal = { at: 0, timer: 0 };
    function stomach() {
      var now = performance.now(), dt = meal.at ? clamp((now - meal.at) / 1000, 0, HUNGER.most) : 0;
      meal.at = now;
      if (W.stage && W.stage.isConnected && !W.shut && W.gl && !W.failed) digest(dt);
    }
    function digest(dt) {
      var F = W.hunger, H = W.health, run = W.survival && !W.paused && !(typeof document !== "undefined" && document.hidden) && !(kit.away && kit.away());
      if (run && dt > 0) { appetite(F, dt); if (!(H.now <= 1 && spared()) && starve(F, H, dt)) { if (H.now < 1) felled("hunger"); tell(); } }
      W.weak = W.survival && !W.paused && F.fed <= 0 ? HUNGER.slow : 1;
      grown_();
      fedTell();
    }
    function spared() {
      var c = W.cam, r = W.reading ? W.reading() : "";
      return !(onfoot() || riding()) || W.rise < 0.98 || !moves() || safe(c.x, c.z) || !!W.calmed || !!W.pitch || !!him.called || !!(r && r !== "looks") || !(W.food || []).some(edible);
    }
    function fedTell() {
      var F = W.hunger, last = W.survival && !W.paused && F.fed <= 0 && W.health.now <= 1, left = last ? Math.max(1, Math.ceil((1 - F.sand) * HUNGER.drain / 10 - 1e-6)) * 10 : null, waits = last && spared();
      var q = W.nigh, corn = cornHere(), f = F.fed < 1 && !q && !corn && W.survival && (onfoot() || (last && riding())) ? seek() : null, say = [W.survival, W.paused, Math.ceil(F.fed * 30 - 1e-9), q ? q.key : "", corn, W.health.pinch || 0, f ? f.name + f.far + f.side : "", left, waits, !!W.game].join();
      if (say === W.fedSaid) return;
      W.fedSaid = say;
      if (W.onfed) W.onfed({ on: W.survival, paused: W.paused, fed: F.fed, bites: HUNGER.bites, empty: F.fed <= 0, full: sated(F), near: q ? PLANTS[q.kind].name : null, corn: corn, took: W.health.pinch || 0, seek: f, left: left, waits: waits, stake: !!W.game });
    }
    function seek() {
      var c = W.cam, best = null, far = 400, i, q, l, d;
      for (i = 0; W.food && i < W.food.length; i++) { q = W.food[i]; l = Math.hypot(q.x - c.x, q.z - c.z); if (l < far && edible(q)) { far = l; best = q; } }
      if (!best) return null;
      d = angle(Math.atan2(best.x - c.x, -(best.z - c.z)) - c.yaw);
      return { name: PLANTS[best.kind].name, far: Math.max(5, Math.round(far / 5) * 5), side: Math.abs(d) < 0.55 ? "ahead" : Math.abs(d) > 2.4 ? "behind" : d > 0 ? "right" : "left" };
    }
    function cornHere() { var n = W.survival ? plotBy() : 0, q = n && (W.crops || [])[n - 1]; return q && q.state === "ripe" ? n : 0; }
    function grownOf(q) { return q.eaten ? clamp((Date.now() - q.eaten) / (HUNGER.regrow * 1000), 0, 1) : 1; }
    function edible(q) { return grownOf(q) >= 1 && q.y > W.flood + 0.05; }
    function larder() {
      if (!W.shape) return null;
      if (W.food && W.foodOf === W.shape.key) return W.food;
      var S = W.shape, was = {}, out = [], flood = W.flood;
      (W.food || []).forEach(function (q) { if (q.eaten) was[q.key] = q.eaten; });
      W.foodOf = S.key; W.flood = 0;
      S.isles.forEach(function (I, k) {
        var roll = seeded(code(W.d.districts[k].key) + 4417);
        Object.keys(PLANTS).forEach(function (kind) {
          var P = PLANTS[kind], want = P.n * (I.r > 32 ? 2 : 1), got = 0, tries, r, a, x, z, y, turn, edge, room, key;
          for (tries = 0; tries < 120 && got < want; tries++) {
            r = I.r * Math.sqrt(roll()); a = roll() * 6.2832; x = I.x + r * Math.cos(a); z = I.z + r * Math.sin(a); turn = roll();
            edge = rimOf(I, x, z) - Math.hypot(x - I.x, z - I.z); room = I.feet.reduce(function (g, f) { return Math.min(g, Math.hypot(Math.max(0, Math.abs(x - f[0]) - f[2]), Math.max(0, Math.abs(z - f[1]) - f[3]))); }, 99);
            if (edge < P.coast[0] || edge > P.coast[1] || room < 3.5 || safe(x, z, 1.5) || shut(x, z) || !open(x, z, 1)) continue;
            if (!Object.keys(LANDS).every(function (c) { return Math.hypot(LANDS[c][0] - x, LANDS[c][1] - z) > (KEEP[c] === undefined ? 20 : KEEP[c]) * 0.6; }) || posts().some(function (o) { return Math.hypot(o[0] - x, o[1] - z) < o[2] + 1; })) continue;
            if (out.some(function (o) { return Math.hypot(o.x - x, o.z - z) < 3; })) continue;
            y = groundAt(x, z);
            if (y < P.low || y > P.high || !level_(x, z, y, P.bush ? 0.9 : 0.45)) continue;
            key = kind + ":" + Math.round(x * 10) + ":" + Math.round(z * 10);
            out.push({ kind: kind, x: x, y: y, z: z, a: turn, key: key, eaten: was[key] || 0, first: 0, n: 0 });
            got++;
          }
        });
      });
      W.flood = flood; W.foodSign = null;
      return W.food = out;
    }
    function level_(x, z, y, r) { for (var i = 0; i < 6; i++) if (Math.abs(groundAt(x + r * Math.cos(i * 1.0472), z + r * Math.sin(i * 1.0472)) - y) > 0.3) return false; return true; }
    function grown_() {
      if (!W.survival || !larder() || !W.gl || W.lost) return;
      var sign = W.phone + ":" + W.food.map(function (q) { return Math.floor(grownOf(q) * 5 + 1e-9); }).join("");
      if (W.foodSign === sign && W.buf.food) return;
      W.foodSign = sign;
      var m = new Mesh(16384);
      tag("dull", [m]);
      W.food.forEach(function (q) { q.first = m.n; herb(m, q.kind, q.x, q.y, q.z, Math.floor(grownOf(q) * 5 + 1e-9) / 5, q.a, W.phone, groundAt); q.n = m.n - q.first; });
      upload("food", m);
      W.gl.bindBuffer(W.gl.ARRAY_BUFFER, null);
      wake();
    }
    function nearFood() {
      var c = W.cam, best = null, far = HUNGER.reach, i, q, l;
      for (i = 0; W.food && i < W.food.length; i++) { q = W.food[i]; l = Math.hypot(q.x - c.x, q.z - c.z); if (l < far && Math.abs(q.y - you.y) < 1.2 && edible(q)) { far = l; best = q; } }
      return best;
    }
    function scout() { W.nigh = W.survival && onfoot() ? nearFood() : null; fedTell(); }
    function forage(q) {
      if (!W.survival || !q || !onfoot() || !edible(q)) return "";
      if (Math.hypot(q.x - W.cam.x, q.z - W.cam.z) > HUNGER.reach + 0.3 || Math.abs(q.y - you.y) > 1.2) { visit(q.x, q.z, q.y + 0.4, 1.1); return "walk"; }
      if (sated(W.hunger)) { if (W.onate) W.onate("full", PLANTS[q.kind].name); return "full"; }
      q.eaten = Date.now();
      bite(W.hunger, W.health); crunch();
      W.nigh = null; tell(); grown_(); fedTell(); wake();
      if (W.onate) W.onate("ate", PLANTS[q.kind].name);
      return "ate";
    }
    function eatHere() {
      var q = W.survival && onfoot() ? nearFood() : null, n = cornHere();
      if (q) return !!forage(q);
      if (!n || !onfoot() || !W.oneat) return false;
      if (sated(W.hunger)) { if (W.onate) W.onate("full", "corn"); } else W.oneat(n);
      return true;
    }
    function halt(on) { W.paused = !!on; W.fedSaid = null; digest(0); wake(); }
    function foodAt(o, d, reach) {
      if (!W.survival || !W.food) return null;
      return W.food.reduce(function (best, q) {
        var P = PLANTS[q.kind], s = q.y < W.flood + 0.05 || Math.hypot(q.x - o[0], q.z - o[2]) > 40 ? Infinity : hitCyl(o, d, { x: q.x, z: q.z, r: P.wide, y0: q.y - 0.1, y1: q.y + P.tall });
        return s < reach && (!best || s < best.s) ? { s: s, t: { kind: "food", name: P.name, says: P.says, back: edible(q) ? 0 : Math.max(1, Math.ceil((1 - grownOf(q)) * HUNGER.regrow / 60)), plant: q } } : best;
      }, null);
    }
    function overgrown() {
      var iv = new Mesh(1 << 15), lf = new Mesh(1 << 15);
      W.ivyRuns = []; W.overgrown = [];
      function grow(t, b, own) { var at = iv.n, near = lf.n; tag("dull", [iv, lf], own); var spots = overgrow(iv, b, t, W.phone, lf); W.ivyRuns.push([b.x, b.z, at, iv.n - at, near, lf.n - near]); if (spots.length) W.overgrown.push({ t: t, x: b.x, z: b.z, at: spots }); }
      W.towers.forEach(function (b) { if (b.t && b.bones) grow(b.t, b.bones, b.t); });
      greens().forEach(function (q) { grow(q.t, q.b, null); });
      tag(null, [iv, lf]);
      upload("ivy", iv); upload("ivyleaves", lf);
    }
    function drawIvy(bind) {
      var gl = W.gl, V = W.view, sin = Math.sin(V.yaw), cos = Math.cos(V.yaw), flat = Math.cos(V.pitch), down = Math.abs(Math.sin(V.pitch)) * Math.abs(V.y), wide = Math.hypot(W.lens[0], 1);
      if (!W.ivyRuns) return;
      [["ivy", 2, W.phone ? 240 : 420], ["ivyleaves", 4, W.phone ? 45 : 110]].forEach(function (k) {
        var from = -1, to = 0, c = k[1];
        if (!W.n[k[0]] || V.y > k[2]) return;
        bind(k[0]);
        gl.uniformMatrix4fv(W.prog.main.u.u_m, false, kit.mPut(0, 0, 0, 1));
        W.ivyRuns.forEach(function (q) {
          var dx = q[0] - V.x, dz = q[1] - V.z, deep = dx * sin - dz * cos, ok = q[c + 1] > 0 && Math.hypot(dx, dz, V.y) < k[2] && !(Math.abs(V.pitch) < 0.9 && (deep < -12 || Math.abs(dx * cos + dz * sin) - (Math.max(deep, 0) * flat + down) * W.lens[0] > 12 * wide));
          if (from >= 0 && (!ok || q[c] !== to)) { gl.drawArrays(gl.TRIANGLES, from, to - from); from = -1; }
          if (!ok) return;
          if (from < 0) from = q[c];
          to = q[c] + q[c + 1];
        });
        if (from >= 0) gl.drawArrays(gl.TRIANGLES, from, to - from);
      });
    }
    function drawFood(bind) {
      var gl = W.gl, V = W.view, most = W.phone ? 46 : 64, fx = Math.sin(V.yaw), fz = -Math.cos(V.yaw), from = -1, to = 0;
      if (!W.survival || !W.food || !W.n.food || V.y > 70) return;
      bind("food");
      gl.uniformMatrix4fv(W.prog.main.u.u_m, false, kit.mPut(0, 0, 0, 1));
      W.food.forEach(function (q) {
        var dx = q.x - V.x, dz = q.z - V.z, l = Math.hypot(dx, dz), ok = q.n > 0 && q.y > W.flood + 0.05 && l < most && !(Math.abs(V.pitch) < 0.9 && l > 4 && dx * fx + dz * fz < -2);
        if (from >= 0 && (!ok || q.first !== to)) { gl.drawArrays(gl.TRIANGLES, from, to - from); from = -1; }
        if (!ok) return;
        if (from < 0) from = q.first;
        to = q.first + q.n;
      });
      if (from >= 0) gl.drawArrays(gl.TRIANGLES, from, to - from);
    }

    W.hawk = hawk; W.pitched = pitches;
    function hushed() {
      var red = W.alarm ? W.alarm() : (W.d.marks || []).some(function (q) { return q.kind === "out"; });
      return red || !onfoot() || W.rise < 0.98 || !!W.calmed || !!W.paused || !!him.called || !!(W.reading && W.reading());
    }
    function pitches() {
      var roll = seeded(7310), flood = W.flood, isles = W.shape.isles.filter(function (q, i) { return W.d.districts[i].key !== "book"; }), wild_ = (W.beasts || []).filter(function (q) { return q.who !== "caller"; }), S = [];
      W.folk = []; W.folkOf = W.shape.key; W.flood = 0;
      if (isles.length) W.d.bags.people.forEach(function (p, i) {
        for (var tries = 0, isle, a, r, x, z, y, need; tries < 4000; tries++) {
          isle = isles[(HAWKS[p.key][2] * 2 + 1 + Math.floor(tries / 60)) % isles.length]; need = tries < 1600 ? 30 : 12;
          r = isle.r * Math.sqrt(roll()); a = roll() * 6.2832; x = isle.x + r * Math.cos(a); z = isle.z + r * Math.sin(a); y = groundAt(x, z);
          if (y < 0.35 || !open(x, z, 1.5) || safe(x, z, 6) || S.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < need; }) || wild_.some(function (q) { return Math.hypot(q.home[0] - x, q.home[1] - z) < 14; }) || posts().some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < q[2] + 1.7; }) ||
            !(tries < 1000 ? [0.7, 1.5, 2.3] : [0.7, 1.4]).every(function (k) { for (var j = 0; j < 8; j++) { var g = groundAt(x + k * Math.cos(j * 0.7854), z + k * Math.sin(j * 0.7854)); if (g < 0.25 || Math.abs(g - y) > 0.45) return false; } return true; })) continue;
          S.push([x, z]);
          W.folk.push({ who: p.key, i: i, home: [x, z], x: x, z: z, y: y, turn: Math.atan2(x - isle.x, -(z - isle.z)), hand: i % 2 ? 1 : -1, is: "home", at: 0, wait: 2 + 4 * roll(), to: null, told: false, far: 999, vain: 0, go: 0, step: roll(), look: 0, offer: 0, empty: !p.t, gone: false, air: false, up: 0, top: 0, soft: 0, hard: 0, down: 9, hang: 0 });
          break;
        }
      });
      W.flood = flood;
    }
    function sent(q) { Object.assign(q, { x: q.home[0], z: q.home[1], to: null, vain: 0, go: 0, offer: 0, air: false, soft: 0, look: 0, wait: 2 }); q.y = groundAt(q.x, q.z); set_(q, "home"); }
    function spoken(q) {
      if ((W.pitch || null) === (q || null)) return;
      W.pitch = q || null; W.still_ = W.t + PITCH.rest;
      if (W.onpitch) W.onpitch(q ? W.d.bags.people.filter(function (p) { return p.key === q.who; })[0] || null : null);
    }
    function hawk(dt, moving) {
      var c = W.cam, n = Math.max(1, Math.ceil(dt * 30 - 1e-6)), hush, busy;
      if (!W.wild || !W.d.bags) { if (W.folk) { spoken(null); W.folk = null; } return; }
      if (!W.folk || W.folkOf !== W.shape.key) { spoken(null); pitches(); }
      W.folk.forEach(function (q) { var p = W.d.bags.people.filter(function (p) { return p.key === q.who; })[0]; q.empty = !p || !p.t; if (W.pitch === q && (!p || p.line !== q.line)) shoo(); });
      if (!moving) { W.folk.forEach(sent); spoken(null); return; }
      hush = hushed(); busy = W.folk.some(function (q) { return q.is === "comes" || q.is === "talks"; });
      W.folk.forEach(function (q) {
        q.gone = groundAt(q.home[0], q.home[1]) < W.flood + 0.1;
        q.far = Math.hypot(c.x - q.x, c.z - q.z);
        if (q.gone || q.far > 90) { if (W.pitch === q) spoken(null); if (q.is !== "home" || q.gone) sent(q); return; }
        if (q.is === "home" && !hush && !busy && !q.told && !W.pitch && !(W.t < W.still_ || W.t < W.calm) && q.far < PITCH.sees && Math.abs(you.y - q.y) < 1.5 && !safe(c.x, c.z) && !between(q.x, q.z, c.x, c.z, 0)) { set_(q, "comes"); busy = true; }
        for (var i = 0; i < n; i++) step_(q, dt / n, hush);
        eased(q, dt, true);
      });
    }
    function step_(q, dt, hush) {
      var c = W.cam, dx = c.x - q.x, dz = c.z - q.z, far = Math.hypot(dx, dz), to = Math.atan2(dx, -dz), got = 0, near = q.is === "comes" || q.is === "talks", side, x, z, l;
      q.at += dt;
      if (near && (hush || far > (q.is === "talks" ? PITCH.leaves : 14) || (q.is === "comes" && q.at > PITCH.comes) || (q.is === "talks" && q.at > PITCH.stays))) { if (W.pitch === q) spoken(null); set_(q, "goes"); near = false; }
      if (near && far < PITCH.room && far > 0.01) got = pace(q, to + Math.PI + 0.5 * q.hand, Math.min(2.6 * dt, PITCH.room + 0.1 - far), PITCH.r);
      if (q.is === "comes") {
        side = Math.sin(to - you.turn) > 0 ? -1 : 1; x = c.x + Math.cos(you.turn) * PITCH.by * side; z = c.z + Math.sin(you.turn) * PITCH.by * side; l = Math.hypot(x - q.x, z - q.z);
        if (far > PITCH.by + 0.5 && l > 0.4) { heading(q, Math.atan2(x - q.x, -(z - q.z)), dt, 4); got = pace(q, Math.atan2(x - q.x, -(z - q.z)), Math.min(PITCH.v * dt, l), PITCH.r); q.vain = got > PITCH.v * dt * 0.3 ? 0 : q.vain + dt; if (q.vain > 1.5) set_(q, "goes"); }
        else if (Math.abs(you.y - q.y) < 1.5 && !between(q.x, q.z, c.x, c.z, 0)) { q.told = true; q.line = W.d.bags.people.filter(function (p) { return p.key === q.who; })[0].line; set_(q, "talks"); spoken(q); }
      } else if (q.is === "goes") {
        x = q.home[0] - q.x; z = q.home[1] - q.z; l = Math.hypot(x, z);
        if (l < 0.6 || q.at > 40) { set_(q, "home"); q.wait = 3; q.to = null; } else { heading(q, Math.atan2(x, -z), dt, 3); got = pace(q, Math.atan2(x, -z), Math.min(PITCH.v * dt, l), PITCH.r); }
      } else if (q.is === "home") got = amble(q, PITCH.stroll, dt, PITCH.r);
      if (q.is === "talks") heading(q, to, dt, 4);
      if (him.sewn && W.d.him && (l = Math.hypot(q.x - him.x, q.z - him.z)) < 1.4 && l > 0.01) pace(q, Math.atan2(q.x - him.x, -(q.z - him.z)), 2.2 * dt, PITCH.r);
      weigh(q, q, dt);
      q.step = (q.step + got / strideOf(PITCH.v, LEGS.you)) % 1;
      q.go += ((dt && got / dt > 0.15 ? 1 : 0) - q.go) * Math.min(1, dt * 7);
      q.offer += ((q.is === "talks" ? 1 : 0) - q.offer) * Math.min(1, dt * 4);
      q.look += (clamp(far < 14 ? angle(to - q.turn) : 0.5 * Math.sin(W.t * 0.4 + q.i), -0.9, 0.9) - q.look) * Math.min(1, dt * 3);
    }
    function shoo() { var q = W.pitch; if (q) { spoken(null); set_(q, "goes"); } }
    function drawFolk(bind) {
      var gl = W.gl, u = W.prog.main.u.u_m, V = W.view, fx = Math.sin(V.yaw), fz = -Math.cos(V.yaw), m;
      if (!W.folk || !W.folk.length) return;
      if (!W.buf.folk) { m = new Mesh(8192); W.folkPart = peddlers(m, W.phone); upload("folk", m); }
      bind("folk");
      W.folk.forEach(function (q) {
        var dx = q.x - V.x, dz = q.z - V.z, l = Math.hypot(dx, dz);
        if (q.gone || l > (W.phone ? 70 : 130) || (Math.abs(V.pitch) < 0.9 && l > 4 && dx * fx + dz * fz < -2)) return;
        q.t = W.t;
        peddlerPose(kit, W.folkPart, q).forEach(function (p) { gl.uniformMatrix4fv(u, false, p[1]); gl.drawArrays(gl.TRIANGLES, p[0].first, p[0].n); });
      });
    }
    function folkAt(o, d, reach) {
      return (W.folk || []).reduce(function (best, q) { var s = q.gone ? Infinity : hitCyl(o, d, { x: q.x, z: q.z, r: W.fly ? 1.6 : 0.7, y0: q.y - 0.3, y1: q.y + 2.5 }); return s < reach && (!best || s < best.s) ? { s: s, t: { kind: "bag", who: q.who, name: (W.d.bags.people.filter(function (p) { return p.key === q.who; })[0] || {}).name } } : best; }, null);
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
          rays: program(RAY_VS, RAY_FS, ["a_pos", "a_col"]), screen: program(SCREEN_VS, SCREEN_FS, ["a_pos", "a_uv"]), deep: program(DEEP_VS, DEEP_FS, four), drops: program(DROP_VS, DROP_FS, ["a_drop"]), stain: program(SKY_VS, STAIN_FS, ["a_pos"]), flow: program(FLOW_VS, FLOW_FS, ["a_pos", "a_way", "a_col"]) };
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

    function chopOf(q) {
      var v = q && isNum(q.value) ? q.value : 18, jolt = q && isNum(q.prev) ? clamp((v - q.prev - 1) / 3, 0, 1) : 0;
      return [0.16 + 0.62 * clamp((v - 12) / 24, 0, 1) + 0.2 * jolt, jolt];
    }
    function light() {
      var mk = W.d.market || {}, he = mk.health ? mk.health.score : 50, gloom = clamp((68 - he) / 48, 0, 1), n = W.night, s = gloom, up = 0.07 + 0.55 * clamp((he - 15) / 60, 0, 1), a = 0.62;
      var big = W.d.wave || {}, v = mk.vix ? mk.vix.value : 18, sea = chopOf(mk.vix || mk.sea), stood = function (x) { return isNum(x) ? Math.sin((SMALL + (HUGE - SMALL) * clamp(x, 0, 1)) * Math.PI / 180) : 0; };
      var warm = mix([3.0, 2.72, 2.2], [2.3, 0.92, 0.42], clamp((50 - he) / 25, 0, 1));
      return { sun: vnorm([Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up)]), gloom: gloom, wave: [stood(big.high), stood((big.pace || {}).high), -0.78], chop: sea[0], jolt: sea[1], air: airOf(mk.weather, gloom, v),
        sunC: mix(mix(warm, warm.map(function (x) { return x * 0.42; }), s), mix([0.34, 0.42, 0.62], [0.30, 0.17, 0.15], s), n),
        skyC: mix(mix([0.74, 0.80, 0.86], [0.50, 0.53, 0.56], s), mix([0.100, 0.125, 0.190], [0.090, 0.098, 0.125], s), n),
        gndC: mix(mix([0.42, 0.38, 0.32], [0.25, 0.245, 0.24], s), [0.050, 0.050, 0.064], n),
        low: mix(mix([0.93, 0.80, 0.60], [0.50, 0.44, 0.37], s), mix([0.065, 0.090, 0.150], [0.060, 0.050, 0.055], s), n),
        high: mix(mix([0.33, 0.50, 0.58], [0.135, 0.155, 0.175], s), mix([0.010, 0.016, 0.038], [0.010, 0.012, 0.018], s), n) };
    }
    function airs(L, dt, moving) {
      var a = W.skies, to = L.air, key = to.join();
      if (!a || !moving || W.rise < 1) return W.skies = { from: to, to: to, key: key, k: 1, now: to };
      if (a.key !== key) { a.from = a.now; a.to = to; a.key = key; a.k = 0; }
      a.k = Math.min(1, a.k + dt / TURNS);
      a.now = a.k < 1 ? mix(a.from, a.to, ease(a.k)) : a.to;
      return a;
    }
    W.happens = happens; W.airs = airs;
    function happens(dt, moving, now) {
      var ms = now || Date.now(), e = W.ev, q;
      if (e && e.held) return e;
      if (!e || (ms / 1000 / SLOT | 0) !== e.lot.n) { q = lot(ms); if (!e || e.k <= 0) e = W.ev = { lot: q, kind: null, k: 0, t: 0, to: 0 }; }
      if (!moving || W.quiet || W.rise < 1) { e.k = 0; return e; }
      q = { ms: ms, night: W.night > 0.5, weather: (W.d.market || {}).weather, banner: (W.d.marks || []).some(function (m) { return m.kind === "out"; }) };
      if (!e.kind && ms >= e.lot.from) {
        e.kind = e.lot.order.filter(function (k) { return canBe(k, q); })[0] || "none";
        if (HAPPENS[e.kind]) { e.to = e.lot.from + 1000 * (HAPPENS[e.kind][0] + e.lot.long * (HAPPENS[e.kind][1] - HAPPENS[e.kind][0])); e.t = (ms - e.lot.from) / 1000; }
      }
      var on = HAPPENS[e.kind] && ms < e.to && canBe(e.kind, q);
      if (e.k > 0 || on) e.t += dt;
      e.k = clamp(e.k + (on ? dt : -dt) / (e.kind === "leaves" ? 5 : 22), 0, 1);
      return e;
    }
    function shooting(e) {
      var STAR = 5, n = Math.floor(e.t / STAR), q = (e.t - n * STAR - 2.4 * dice(n, e.lot.seed % 977, 74)) / 1.5, a, y, w, l;
      if (q < 0 || q > 1) return null;
      a = 6.28318 * dice(n, e.lot.seed % 977, 75); y = 0.34 + 0.34 * dice(n, e.lot.seed % 977, 76); w = dice(n, e.lot.seed % 977, 77) < 0.5 ? 1 : -1; l = 0.30 + 0.16 * dice(n, e.lot.seed % 977, 78);
      var at = function (k) { return [a + w * l * k, y - 0.62 * l * k]; }, h_ = at(ease(q) * 0.75 + 0.25 * q), t = at(Math.max(0, ease(q) * 0.75 + 0.25 * q - 0.42));
      return [h_[0], h_[1], t[0], t[1], Math.sin(Math.PI * q)];
    }
    function sown_() {
      var rnd = seeded(611), many = W.phone ? 1100 : 2300, few = W.phone ? 60 : 110, F = [], i;
      function put(k, n) { var x = rnd(), y = rnd(), z = rnd(), own = (n + 0.5) / k.of * 0.8; k.c.forEach(function (c) { F.push(x, y, z, c + own); }); }
      for (i = 0; i < many; i++) put({ of: many, c: [0, 1, 2] }, i);
      W.n.strokes = many * 3;
      for (i = 0; i < few; i++) put({ of: few, c: [3, 4, 5, 3, 4, 6] }, i);
      fill("drops", new Float32Array(F), F.length / 4);
    }
    function falls(common, only, L) {
      var gl = W.gl, P = W.prog.drops, a = W.skies.now, e = W.ev, blown = e && e.kind === "leaves" ? ease(e.k) : 0;
      if (a[4] < 0.01 && blown < 0.01) return;
      if (!W.buf.drops) sown_();
      common(P);
      gl.uniform3f(P.u.u_wet, a[4], a[5], blown);
      gl.bindBuffer(gl.ARRAY_BUFFER, W.buf.drops);
      only(1);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
      if (a[4] >= 0.01) gl.drawArrays(gl.TRIANGLES, 0, W.n.strokes);
      if (blown >= 0.01) gl.drawArrays(gl.TRIANGLES, W.n.strokes, W.n.drops - W.n.strokes);
    }
    var SHY = { deer: 6.5, run: 19, look: 17, bird: 6.5, flush: 16 }, TROT = { walk: 0.75, run: 8.4, turn: 7 }, HERDS = 3, FLOCKS = [["gull", 4, true], ["gull", 4], ["crow", 6], ["crow", 5], ["wren", 7], ["wren", 6]], zoo = { groups: [], land: null, parts: null };
    W.zoo = zoo; W.graze = graze;
    function dry(x, z) { var y = groundAt(x, z); return y > W.flood + 0.3 && y < W.flood + 17 ? y : null; }
    function ours(x, z, gap) {
      return W.d.districts.some(function (q) { return Math.hypot(x - q.x, z - q.z) < q.r + gap; }) || Object.keys(LANDS).some(function (k) { return k !== "road" && Math.hypot(x - LANDS[k][0], z - LANDS[k][1]) < (KEEP[k] || 12) + gap; }) || (Math.abs(z - LANDS.road[1]) < 14 + gap && Math.abs(x - LANDS.road[0] - 60) < 80);
    }
    function treads(x, z, y0) { var y = dry(x, z); return y === null || (y0 !== undefined && Math.abs(y - y0) > 0.42) || ours(x, z, 1.5) || !open(x, z, 1) ? null : y; }
    function meadow(x, z, most, room_) {
      for (var r = 0; r <= most; r += 1.1) for (var i = 0, n = Math.max(1, Math.round(r * 3)); i < n; i++) {
        var a = 6.2832 * i / n, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = treads(px, pz);
        if (y !== null && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(function (q) { var v = treads(px + q[0] * room_, pz + q[1] * room_); return v !== null && Math.abs(v - y) < room_ * 0.55; })) return { x: px, y: y, z: pz };
      }
      return null;
    }
    function round_(rnd, x, z, r0, r1) { var a = rnd() * 6.2832, r = r0 + (r1 - r0) * Math.sqrt(rnd()); return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }
    function tree(x, z) {
      var best = null;
      W.land.pines.forEach(function (p) { var l = Math.hypot(p[0] - x, p[2] - z); if (!shut(p[0], p[2]) && !ours(p[0], p[2], 0) && (!best || l < best.l)) best = { l: l, p: p }; });
      if (!best) return null;
      var p = best.p, key = p[0] + "," + p[2], had = (W.land.tops || (W.land.tops = {}))[key], m, a, b, i;
      if (!had) {
        m = new Mesh(1024); snag(m, p, W.phone || Math.hypot(p[0], p[2]) > BAY - 4);
        for (i = 0; i < m.n; i++) { var v = [m.f[i * 7], m.f[i * 7 + 1], m.f[i * 7 + 2]]; if (!a || v[1] > a[1]) a = v; }
        for (i = 0; i < m.n; i++) { v = [m.f[i * 7], m.f[i * 7 + 1], m.f[i * 7 + 2]]; if (Math.hypot(v[0] - a[0], v[2] - a[2]) > 0.7 && (!b || v[1] > b[1])) b = v; }
        had = W.land.tops[key] = { x: p[0], y: p[1], z: p[2], tops: b ? [a, b] : [a] };
      }
      return had;
    }
    function lots(n, i) { var r = seeded((n * 48271 + i * 7919 + 101) % 2147483629), k; for (k = 0; k < 6; k++) r(); return r; }
    function group(i, n) {
      var q, p_, rnd = lots(n, i), g = { i: i, hour: n, x: 0, z: 0, list: [], wait: 20 + 60 * rnd(), rnd: rnd }, hills = (W.d.land || {}).hills || [], at, k, many, a;
      if (i < HERDS) {
        g.kind = "deer"; a = rnd();
        if (i === 1) { a = (a < 0.72 ? 18 + a / 0.72 * 150 : -178 + (a - 0.72) / 0.28 * 50) * Math.PI / 180; at = meadow(Math.sin(a) * 220, -Math.cos(a) * 220, 26, 2.2); }
        else if (i === 0) for (k = 0; k < 7 && !at; k++) at = meadow(LANDS.farm[0] + 44 * Math.sin(a * 6.2832 + k * 0.9), LANDS.farm[1] + 14 + 28 * Math.cos(a * 6.2832 + k * 0.9), 16, 2.2);
        else for (k = 0; k < hills.length && !at; k++) { q = hills[(Math.floor(a * hills.length) + k) % hills.length]; at = meadow(q[0], q[1], 14, 1.6); }
        if (!at) return g;
        g.x = at.x; g.z = at.z; g.tree = tree(at.x, at.z); many = 3 + Math.floor(rnd() * 3);
        for (k = 0; k < many + 5 && g.list.length < many; k++) {
          p_ = round_(rnd, at.x, at.z, 2, 8); q = k ? meadow(p_[0], p_[1], 5, 0.8) : at;
          if (!q || g.list.some(function (o) { return Math.hypot(o.x - q.x, o.z - q.z) < 1.8; })) continue;
          var h_ = g.list.length, kind = !h_ && i !== 1 ? "stag" : h_ === 3 ? "fawn" : "doe";
          g.list.push({ kind: kind, k: DEER.scale[kind] * (0.95 + 0.1 * rnd()), stag: kind === "stag", x: q.x, y: q.y, z: q.z, turn: rnd() * 6.2832, way: 0, v: 0, step: rnd() * 6, up: h_ % 3 === 1 ? 1 : 0, to: h_ % 3 === 1 ? 1 : 0, aside: 0, lie: 0, goal: null, wait: 2 + 9 * rnd(), own: rnd() - 0.5, watch: h_ % 3 === 1 });
        }
        return g;
      }
      var F = FLOCKS[i - HERDS]; g.kind = F[0]; g.soar = !!F[2]; many = F[1];
      if (g.soar) {
        for (k = 0; k < 40 && !g.list.length; k++) {
          a = rnd() * 6.2832; var r = 60 + 90 * rnd(), x = Math.cos(a) * r, z = Math.sin(a) * r, R = 12 + 7 * rnd(), Y = 11 + 5 * rnd(), ok = groundAt(x, z) < W.flood;
          for (var j = 0; ok && j < 40; j++) ok = airy(x + Math.cos(j * 0.157) * R, Y, z + Math.sin(j * 0.157) * R, 4);
          if (ok) { g.x = x; g.z = z; g.r = R; g.y = Y; for (j = 0; j < many; j++) g.list.push({ a: j / many * 6.2832 + rnd(), r: R + 5 * (rnd() - 0.5), h: 3 * rnd(), s: 0.8 + 0.3 * rnd(), own: rnd() }); }
        }
        return g;
      }
      g.roost = roost(g, rnd, null);
      if (g.roost) { g.x = g.roost.x; g.z = g.roost.z; for (k = 0; k < Math.min(many, g.roost.seats.length); k++) g.list.push({ own: rnd(), turn: rnd() * 6.2832, x: g.roost.seats[k][0], y: g.roost.seats[k][1], z: g.roost.seats[k][2] }); }
      return g;
    }
    var LOFTY = { balloon: [9, 120], farm: [23, 16], desk: [9, 9], views: [21, 9], mine: [26, 14], canary: [5, 10], pit: [9, 14], refinery: [20, 11] };
    function airy(x, y, z, gap) {
      return !W.towers.concat(W.solid).some(function (b) { return Math.abs(x - b.x) < b.a + gap && Math.abs(z - b.z) < b.c + gap && y < b.y1 + gap; }) && y > groundAt(x, z) + 0.4 && !Object.keys(LOFTY).some(function (k) { return y < LOFTY[k][1] + gap && Math.hypot(x - LANDS[k][0], z - LANDS[k][1]) < LOFTY[k][0] + gap; })
        && !(W.fleet || []).some(function (f) { return y < 18 + gap && Math.hypot(x - f.x, z - f.z) < 8 + gap; }) && !(Math.abs(z - LANDS.road[1]) < 8 + gap && Math.abs(x - LANDS.road[0] - 60) < 76);
    }
    function roost(g, rnd, from) {
      var hills = (W.d.land || {}).hills || [], n = FLOCKS[g.i - HERDS][1], k, i, at, T, seats, a, y;
      for (k = 0; k < 14; k++) {
        a = rnd(); at = rnd() < 0.7 && hills.length ? hills[Math.floor(a * hills.length)] : [Math.sin(0.35 + a * 2.6) * 218, -Math.cos(0.35 + a * 2.6) * 218]; T = null; seats = [];
        if (zoo.groups.some(function (o) { return o && o !== g && o.roost && o.i !== g.i && Math.hypot(o.x - at[0], o.z - at[1]) < 22; })) continue;
        if (from && (Math.hypot(at[0] - g.x, at[1] - g.z) > 150 || Math.hypot(at[0] - from.x, at[1] - from.z) < 34)) continue;
        if (g.kind !== "gull") { T = tree(at[0] + 16 * (rnd() - 0.5), at[1] + 16 * (rnd() - 0.5)); if (!T || (from && Math.hypot(T.x - from.x, T.z - from.z) < 30)) continue; seats = T.tops.map(function (p) { return [p[0], p[1] - 0.02, p[2]]; }); at = [T.x, T.z]; }
        for (i = 0; i < 60 && seats.length < n; i++) {
          a = rnd() * 6.2832; var r = (T ? 1.2 : 4) + (T ? 3.8 : 16) * rnd(), x = at[0] + Math.cos(a) * r, z = at[1] + Math.sin(a) * r;
          y = dry(x, z);
          if (y === null || (!T && y > W.flood + 2.2) || ours(x, z, 1) || !open(x, z, 0.6) || seats.some(function (q) { return Math.hypot(q[0] - x, q[2] - z) < 0.55; })) continue;
          if (!T && !seats.length) at = [x, z];
          if (!T && Math.hypot(x - at[0], z - at[1]) > 5) continue;
          seats.push([x, y, z]);
        }
        if (seats.length > 2) return { x: at[0], z: at[1], seats: seats };
      }
      return null;
    }
    function aloft(b, s) { var u = Math.sin(Math.PI * s), k = b.fly; return [k.a[0] + (k.b[0] - k.a[0]) * ease(s) + k.side[0] * u * u, k.a[1] + (k.b[1] - k.a[1]) * ease(s) + k.high * Math.pow(u, 0.8), k.a[2] + (k.b[2] - k.a[2]) * ease(s) + k.side[1] * u * u]; }
    function goUp(g, from) {
      for (var k = 0; k < 6; k++) {
        var R = roost(g, g.rnd, from || { x: g.x, z: g.z }), ok = !!R, far;
        if (!R) continue;
        far = Math.hypot(R.x - g.x, R.z - g.z);
        g.list.forEach(function (b, i) {
          var e = R.seats[i % R.seats.length], l = Math.hypot(e[0] - b.x, e[2] - b.z) || 1, bow = (g.rnd() - 0.5) * 0.35 * l;
          b.next = { a: [b.x, b.y, b.z], b: e, high: clamp(far * 0.20, 6, 20) * (0.9 + 0.2 * b.own), side: [-(e[2] - b.z) / l * bow, (e[0] - b.x) / l * bow], late: 0.12 * i + 0.4 * b.own, secs: l / (g.kind === "wren" ? 8 : 9.5) + 1.2 };
          b.fly = b.next;
          for (var s = 0.05; ok && s < 0.96; s += 0.03) { var p = aloft(b, s); ok = airy(p[0], p[1], p[2], 1); }
        });
        if (ok) { g.up = 0; g.roost = R; g.x = R.x; g.z = R.z; return true; }
        g.list.forEach(function (b) { b.fly = null; });
      }
      g.wait = 6;
      return false;
    }
    function hooves(q, want, dt, v) {
      var left = v * dt, y = q.y, tries = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2, 2.7, -2.7], moved = 0;
      while (left > 1e-4) {
        var step = Math.min(left, 0.25), got = false;
        for (var i = 0; i < tries.length && !got; i++) {
          var a = want + tries[i] * (q.own < 0 ? -1 : 1), nx = q.x + Math.sin(a) * step, nz = q.z - Math.cos(a) * step, ny = treads(nx, nz, y);
          if (ny === null || treads(q.x + Math.sin(a) * 0.7, q.z - Math.cos(a) * 0.7, y) === null) continue;
          q.x = nx; q.z = nz; q.y = y = ny; q.way = a; got = true; moved += step;
        }
        if (!got) break;
        left -= step;
      }
      q.step += moved;
      q.turn += clamp(angle(q.way - q.turn), -TROT.turn * dt, TROT.turn * dt);
      return moved;
    }
    function people() {
      var out = [];
      if (!W.fly && W.cam) out.push({ x: W.cam.x, z: W.cam.z, v: car.on ? Math.abs(car.v) : you.pace, me: true });
      if (him.sewn && W.d.him) out.push({ x: him.x, z: him.z, v: 0 });
      return out;
    }
    function herd(g, dt, who, wet, dark) {
      var near = 1e9, from = null, afraid;
      who.forEach(function (w) { g.list.forEach(function (q) { var l = Math.hypot(q.x - w.x, q.z - w.z); if (l < near) { near = l; from = w; } }); });
      if (from && near < (from.me ? from.v > 3.4 ? SHY.run : SHY.deer : 3)) g.flee = 2.2; else if (g.flee > 0) g.flee -= dt;
      afraid = g.flee > 0 && from;
      if (afraid && g.list.length) { g.x = g.z = 0; g.list.forEach(function (q) { g.x += q.x / g.list.length; g.z += q.z / g.list.length; }); }
      g.list.forEach(function (q, i) {
        var v = 0, want = q.turn, seen = from && from.me && near < SHY.look, l;
        q.lie = clamp(q.lie + (dark && !wet && !afraid && !seen && !q.watch && !q.goal ? dt * 0.4 : -dt * 2.5), 0, 1);
        if (afraid) { if (q.lie < 0.4) { v = TROT.run; want = Math.atan2(q.x - from.x, -(q.z - from.z)) + 0.7 * q.own; } q.goal = null; q.to = 1; q.wait = 1 + 3 * (q.own + 0.5); }
        else if (seen) { q.goal = null; q.to = 1; q.aside = clamp(angle(Math.atan2(from.x - q.x, -(from.z - q.z)) - q.turn), -1.2, 1.2); q.wait = 1.5 + 2 * (q.own + 0.5); }
        else {
          q.aside *= Math.max(0, 1 - dt * 2);
          q.wait -= dt;
          if (q.goal) { l = Math.hypot(q.goal.x - q.x, q.goal.z - q.z); if (l < 0.4 || q.wait < -25) { q.goal = null; q.wait = 4 + 12 * g.rnd(); } else { v = TROT.walk * (wet ? 1.8 : 1); want = Math.atan2(q.goal.x - q.x, -(q.goal.z - q.z)); } }
          else if (q.wait < 0 && q.lie === 0) {
            var c = wet && g.tree ? g.tree : g, r = wet && g.tree ? 4 : 8, d = g.rnd();
            if (wet && g.tree && Math.hypot(q.x - c.x, q.z - c.z) < 4.5) { q.to = d < 0.7 ? 1 : 0; q.wait = 5 + 9 * g.rnd(); }
            else if (dark && !q.watch) q.wait = 5;
            else if (d < 0.45) { d = round_(g.rnd, c.x, c.z, 1.2, r); q.goal = meadow(d[0], d[1], 3, 0.6); q.to = 0.35; q.wait = 0; } else { q.to = d < 0.62 ? 1 : 0; q.wait = 3 + 10 * g.rnd(); if (q.to) q.aside = (g.rnd() - 0.5) * 1.6; }
          }
        }
        q.v += (v - q.v) * Math.min(1, dt * (v > q.v ? 5 : 4)); if (!v && q.v < 0.05) q.v = 0;
        if (q.v > 0.05 && hooves(q, v ? want : q.way, dt, q.v) < q.v * dt * 0.5) { q.v *= 0.5; if (q.goal) { q.goal = null; q.wait = 3; } }
        q.up += clamp((q.goal || afraid ? Math.max(q.to, 0.35) : q.to) - q.up, -dt * 1.1, dt * 2.4);
      });
    }
    function flock(g, dt, who, wet, dark) {
      if (g.soar) { g.list.forEach(function (b) { b.a += b.s * 7.2 / b.r * dt; }); return; }
      if (g.up !== undefined && g.up !== null) {
        g.up += dt; var all = true;
        g.list.forEach(function (b) {
          var k = b.fly, s_ = k ? clamp((g.up - k.late) / k.secs, 0, 1) : 1, p;
          if (!k) return;
          if (s_ >= 1) { b.x = k.b[0]; b.y = k.b[1]; b.z = k.b[2]; b.fly = null; b.air = false; return; }
          all = false; if (s_ <= 0) return;
          p = aloft(b, s_); if (Math.hypot(p[0] - b.x, p[2] - b.z) > 1e-3) b.turn = Math.atan2(p[0] - b.x, -(p[2] - b.z));
          b.climb = clamp((p[1] - b.y) / (dt * 9 || 1), -0.5, 0.7); b.x = p[0]; b.y = p[1]; b.z = p[2]; b.air = true; b.s = s_;
        });
        if (all) { g.up = null; g.wait = 50 + 130 * g.rnd(); }
        return;
      }
      var from = null;
      who.forEach(function (w) { g.list.forEach(function (b) { if (Math.hypot(b.x - w.x, b.z - w.z) < (w.me ? w.v > 3.4 ? SHY.flush : SHY.bird : 2.5)) from = w; }); });
      if (!wet && !dark) g.wait -= dt;
      g.hush = Math.max(0, (g.hush || 0) - dt);
      if ((from || g.wait < 0) && !g.hush && g.list.length) { if (!goUp(g, from)) g.hush = 4; }
    }
    function graze(dt, moving, now) {
      var n = Math.floor((now || Date.now()) / 36e5), c = W.view || W.cam, i, a = (W.skies || {}).now, wet = !!a && a[4] > 0.2, dark = W.night > 0.5, who = people();
      if (zoo.land !== W.land) { zoo.land = W.land; zoo.groups = []; }
      for (i = 0; i < HERDS + FLOCKS.length; i++) {
        var g = zoo.groups[i];
        if (!g || (g.hour !== n && (!g.list.length || !moving || Math.hypot(g.x - c.x, g.z - c.z) > 150 || (g.x - c.x) * Math.sin(c.yaw) - (g.z - c.z) * Math.cos(c.yaw) < -30))) g = zoo.groups[i] = group(i, n);
        if (dt && moving) (g.kind === "deer" ? herd : flock)(g, dt, who, wet, dark);
      }
      return zoo.groups;
    }
    function passing(e, i) {
      var a = (dice(e.lot.n, 1, 81) < 0.5 ? 1 : -1) * Math.PI / 2 + (dice(e.lot.n, 2, 82) - 0.5) * 0.7, far = -330 + 9.5 * e.t + 9 * (dice(i, e.lot.n, 83) - 0.5), off = 24 + 44 * dice(e.lot.n, 3, 84) + 15 * (dice(i, e.lot.n, 85) - 0.5) + 6 * Math.sin(far * 0.02);
      return { kind: FLOCKS[2][0], air: true, x: Math.sin(a) * far, y: 32 + 5 * dice(i, e.lot.n, 86) + Math.max(0, Math.abs(far) - 165) * 0.36, z: off - Math.cos(a) * far, turn: a };
    }
    function whaling(e) {
      var az = (dice(e.lot.n, 4, 87) < 0.6 ? -30 + 15 * dice(e.lot.n, 5, 88) : -84 + 9 * dice(e.lot.n, 5, 88)) * Math.PI / 180;
      return { x: Math.sin(az) * 225, y: W.flood, z: -Math.cos(az) * 225, turn: az + 1.9, t: e.t, k: ease(e.k) };
    }
    W.passing = passing; W.whaling = whaling;
    function roam(bind, dt, moving) {
      if (W.quiet || !W.land || W.rise < 0.98 || !kit.mMul) return;
      var gl = W.gl, u = W.prog.main.u.u_m, c = W.view, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), t = W.t, on = false, dark = W.night > 0.5, wide = Math.hypot(W.lens[0], 1);
      if (dt || !zoo.groups.length || !moving) graze(dt, moving);
      function seen(x, y, z, far) { var dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz, y - c.y), deep = dx * sn - dz * cs; return l < far && (Math.abs(c.pitch) > 0.9 || (deep > -3 && Math.abs(dx * cs + dz * sn) - Math.max(deep, 0) * W.lens[0] < 3 * wide)); }
      function put(L) { if (!on) { bind("zoo"); on = true; } L.forEach(function (q) { gl.uniformMatrix4fv(u, false, q[1]); gl.drawArrays(gl.TRIANGLES, q[0].first, q[0].n); }); }
      var e = W.ev;
      if (e && e.k > 0 && e.kind === "crows") for (var j = 0; j < (W.phone ? 11 : 17); j++) { var q = passing(e, j); if (seen(q.x, q.y, q.z, 210)) { q.flap = 0.10 + 0.7 * Math.sin(t * 8.5 + j * 2.3); put(birdOf(kit, zoo.parts, q)); } }
      if (e && e.k > 0 && e.kind === "whale") { q = whaling(e); if (seen(q.x, 0, q.z, 460)) put(whaleAt(kit, zoo.parts, q)); }
      zoo.groups.forEach(function (g) {
        if (W.flood > 0.5 && !g.soar) return;
        g.list.forEach(function (b, i) {
          if (g.kind === "deer") { if (seen(b.x, b.y, b.z, W.phone ? 140 : 190)) { b.afar = Math.hypot(b.x - c.x, b.z - c.z) > 60; put(deerPose(kit, zoo.parts, b)); } return; }
          if (g.soar) { if (dark) return; var x = g.x + Math.cos(b.a) * b.r, z = g.z + Math.sin(b.a) * b.r, y = g.y + b.h + 0.8 * Math.sin(t * 0.3 + b.own * 6); if (seen(x, y, z, 150)) put(birdOf(kit, zoo.parts, { kind: g.kind, x: x, y: y, z: z, turn: b.a + Math.PI, air: true, bank: -0.30, flap: 0.12 + (Math.sin(t * 0.5 + b.own * 9) > 0.55 ? 0.5 * Math.sin(t * 6.5 + b.own * 9) : 0.05 * Math.sin(t * 2 + i)) })); return; }
          if (!seen(b.x, b.y, b.z, (g.kind === "wren" ? 60 : 120) * (W.phone ? 0.75 : 1))) return;
          var peck = b.own > 0.75 ? 0 : Math.max(0, Math.sin(t * 0.9 + b.own * 40) - 0.72) * 2.6;
          put(birdOf(kit, zoo.parts, b.air ? { kind: g.kind, x: b.x, y: b.y + 0.15, z: b.z, turn: b.turn, air: true, pitch: b.climb, flap: b.s > 0.86 ? 0.5 : 0.10 + 0.75 * Math.sin(t * (g.kind === "wren" ? 21 : 10) + b.own * 30) } : { kind: g.kind, x: b.x, y: b.y, z: b.z, turn: b.turn, bob: dark || !moving ? 0 : peck }));
        });
      });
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
      if (W.night > 0.5 && W.flood < 2) STUDIO.posts.forEach(function (q) { L.push([LANDS.studio[0] + q[0], 3.5, LANDS.studio[1] + q[1], 8]); });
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

    var ears = { c: null, E: null, music: false, sounds: true, vol: 1, loud: null, blip: 0, pressed: false, box: null, round: null, t0: 0, next: 0, loop: 0, timer: 0, step: 0, air: false, wet: false, hum: null, motor: null, hiss: null, tick: 0, tock: false, dice: seeded(31) };
    function wantsSound() { return (ears.music || ears.sounds) && ears.vol > 0; }
    function noted(what, how) { if (W.onheard) W.onheard(what, how); }
    function audible() { return !!(ears.c && ears.c.state === "running"); }
    function lend() {
      if (ears.c || !ears.pressed || !wantsSound()) return ears.c;
      var AC = window.AudioContext || window.webkitAudioContext, c, buf, d, i, all, fx;
      if (!AC) return null;
      try { c = new AC(); } catch (e) { return null; }
      buf = c.createBuffer(1, c.sampleRate, c.sampleRate); d = buf.getChannelData(0);
      for (i = 0; i < d.length; i++) d[i] = ears.dice() * 2 - 1;
      ears.loud = c.createGain(); ears.loud.gain.value = ears.vol * ears.vol; ears.loud.connect(c.destination);
      all = c.createDynamicsCompressor(); all.threshold.value = -14; all.ratio.value = 3; all.connect(ears.loud);
      ears.box = c.createGain(); ears.box.gain.value = 0; ears.box.connect(all);
      fx = c.createGain(); fx.gain.value = 0.9; fx.connect(all);
      ears.c = c; ears.E = { c: c, out: fx, noise: buf };
      return c;
    }
    function tend() {
      var c = ears.c, on, p;
      if (!c) return;
      on = wantsSound() && !document.hidden && !!(W.stage && W.stage.isConnected);
      if (on && c.state !== "running" && c.state !== "closed") { p = c.resume(); if (p && p.catch) p.catch(function () {  }); }
      else if (!on && c.state === "running") { quiet(); c.suspend(); }
      if (c.state === "running") playOn();
    }
    function heed() {
      lend(); tend();
      if (ears.c && wantsSound() && !ears.timer) ears.timer = setInterval(tend, 120);
      if (ears.timer && !wantsSound()) { clearInterval(ears.timer); ears.timer = 0; }
    }
    function quiet() { ["hum", "motor", "hiss"].forEach(function (k) { if (ears[k]) { ears[k].off(); ears[k] = null; } }); }
    function fade() { if (!ears.t0) return; var c = ears.c, g = ears.box.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.6); ears.t0 = 0; }
    function playOn() {
      if (!ears.music) return;
      var c = ears.c, R = ears.round || (ears.round = score()), L = TUNE.length * 180 / TEMPO, now = c.currentTime, g = ears.box.gain, ev, at, n;
      if (!ears.t0) { ears.t0 = now + 0.15; ears.next = 0; ears.loop = 0; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0.34, now + 1.2); }
      for (n = 0; n < 80; n++) {
        ev = R[ears.next]; at = ears.t0 + ears.loop * L + ev[0];
        if (at > now + 0.5) break;
        if (at > now - 0.04) PLAYS[ev[1]](c, ears.box, Math.max(at, now), noteHz(ev[2]), ev[3], ev[4]);
        if (++ears.next >= R.length) { ears.next = 0; ears.loop++; }
      }
    }
    function underfoot(x, z) {
      var y = FLOOR + W.flood, k = "water", r, R, u, near, i, g, dx, dz;
      for (r = 0; r < W.rocks.length; r++) { R = W.rocks[r]; if (Math.abs(x - R.x) < R.foot && Math.abs(z - R.z) < R.foot && (u = rockAt(R, x, z)) > y) { y = u; k = R.of || "stone"; } }
      W.towers.forEach(function (b) { if (Math.abs(x - b.x) < b.a + LIP && Math.abs(z - b.z) < b.c + LIP && b.y0 > y) { y = b.y0; k = "stone"; } });
      for (near = padsBy(x, z), i = 0; near && i < near.length; i++) { g = near[i]; dx = x - g[0]; dz = z - g[1]; if (dx * dx + dz * dz < g[3] * g[3] && g[2] > y) { y = g[2]; k = g[4] || "stone"; } }
      u = landAt(x, z);
      if (u !== null && u > y) { y = u; k = u < W.flood + 0.4 ? "sand" : "grass"; }
      return { y: y, k: W.flood - y > 0.12 ? "water" : k };
    }
    function hear(dt, moving) {
      var E = ears.E, play = !!(E && ears.sounds && moving && audible()), at = play ? ears.c.currentTime + 0.01 : 0, c = W.cam, foot = onfoot(), s = you.step, was = ears.step, g;
      if (play && car.on && !W.fly) { if (!ears.hum) { ears.hum = hummer(E); noted("hum"); } ears.hum.set(car.v, car.wet); } else if (ears.hum) { ears.hum.off(); ears.hum = null; }
      if (play && car.on && car.wet && !ears.wet && Math.abs(car.v) > 2.5) { splash(E, at, 0.35, ears.dice); noted("edge"); }
      if (play && W.fly && glide.on) { if (!ears.motor) { ears.motor = buzzer(E); noted("motor"); } ears.motor.set(glide.v, 7 + 0.55 * Math.min(glide.v, 60)); } else if (ears.motor) { ears.motor.off(); ears.motor = null; }
      if (play && foot && !you.air && you.gait > 0.4 && you.v > 0.3 && (s < was || (was < 0.5 && s >= 0.5))) { g = underfoot(c.x, c.z).k; stepOn(E, at, g, you.v > FEET.run * 1.2 ? 1.3 : you.v > 2 ? 1 : 0.7, 0.92 + 0.16 * ears.dice()); noted("step", g); }
      if (play && foot && ears.air && !you.air && you.down < 0.15) { g = underfoot(c.x, c.z); if (g.k === "water") splash(E, at, 1, ears.dice); else stepOn(E, at, g.k, 1.7, 0.85); noted(g.k === "water" ? "splash" : "land", g.k); }
      ears.step = s; ears.air = foot && you.air; ears.wet = car.wet;
      (W.wild && W.beasts || []).forEach(function (q) {
        var had = q.sang, paced = q.paced; q.sang = q.is;
        if (q.who === "algo") { q.paced = q.step; if (play && !q.gone && q.far < 40 && q.go > 0.5 && paced !== undefined && (q.step < paced || (paced < 0.5 && q.step >= 0.5))) { thump(E, at, Math.pow(1 - q.far / 40, 1.5) * (q.rush > 0.5 ? 1.4 : 1)); noted("thud", q.far); } }
        if (!play || q.gone || had === q.is || q.far > 48) return;
        if (q.who === "shark" || q.who === "zombie" ? q.is === "lunge" : q.who === "quant" ? q.is === "dash" && q.prey : (q.who === "caller" || q.who === "algo") && q.is === "wind") { ATTACKS[q.who](E, at, Math.pow(1 - q.far / 48, 1.4)); noted(q.who, q.far); }
      });
      if (play && W.eaten) {
        if (!ears.hiss) { ears.hiss = hisser(E); noted("seller", W.eaten.far); }
        ears.hiss.set(1);
        if (W.t - ears.tick > 0.5 || W.t < ears.tick) { ears.tick = W.t; tone(E, at, { f: ears.tock ? 1650 : 2100, fall: 0.006, loud: 0.07 }); ears.tock = !ears.tock; }
      } else if (ears.hiss) { ears.hiss.off(); ears.hiss = null; }
    }
    function rung(far) {
      if (!ears.E || !ears.sounds || !audible() || far > 60) return false;
      ringing(ears.E, ears.c.currentTime + 0.03, 0.06 * Math.pow(1 - far / 60, 1.3)); noted("ring", far);
      return true;
    }
    function chime() { if (ears.E && ears.sounds && audible()) { chimes(ears.E, ears.c.currentTime + 0.02); noted("chime"); } }
    function crunch() { if (ears.E && ears.sounds && audible()) { munch(ears.E, ears.c.currentTime + 0.02, ears.dice); noted("munch"); } }

    function draw(now) {
      var gl = W.gl, P = W.prog, moving = moves(), dt = isNaN(now - W.last) ? 0.03 : clamp((now - W.last) / 1000, 0, 0.1), dark = kit.isDark() ? 1 : 0;
      W.last = now;
      if (moving) { W.t += dt; W.night += (dark - W.night) * Math.min(1, dt * 3); if (Math.abs(dark - W.night) < 0.004) W.night = dark; W.rise = Math.min(1, W.rise + dt / 2.6); }
      else { W.t = 37.5; W.night = dark; W.rise = 1; }
      W.flood = flooded(moving, dt);
      steer(dt, moving);
      prowl(dt, moving);
      hear(dt, moving);
      hawk(dt, moving);
      scout();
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
      var air = airs(L, dt, moving).now, ev = happens(dt, moving), fog = ev.kind === "fog" && ev.k > 0, star = ev.kind === "stars" && ev.k > 0 ? shooting(ev) : null, glow_ = air[5] > 0.5 && moving ? bolt(W.t) : [0, 0];
      if (glow_[1] > 0 && kit.rumble && !W.rolled) { W.rolled = true; kit.rumble(glow_[2]); } else if (!glow_[1]) W.rolled = false;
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
        [["u_time", W.t % 1800], ["u_night", W.night], ["u_gloom", L.gloom], ["u_lit", lit], ["u_shadows", W.size && W.rise > 0.98 ? 1 : 0], ["u_chop", L.chop], ["u_jolt", L.jolt], ["u_rise", W.rise], ["u_flood", W.flood], ["u_px", clamp(Math.min(W.cw, W.ch * 1.7) / 1350, W.phone ? 0.8 : 0.55, 2.4)], ["u_turn", Math.round(c.yaw / q90) * q90], ["u_went", ((W.went + 0.3 * W.t) % 1024 + 1024) % 1024]].forEach(function (x) { if (u[x[0]]) gl.uniform1f(u[x[0]], x[1]); });
        if (u.u_lamps) gl.uniform4fv(u.u_lamps, W.lamps);
        if (u.u_sky) gl.uniform4f(u.u_sky, air[0], air[1], air[2], air[3]);
        if (u.u_fog) gl.uniform2f(u.u_fog, fog ? 0.95 * ease(ev.k) : 0, fog ? -230 + 520 * ease(ev.t / 75) : 0);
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
      roam(bind, step, moving);
      hover(bind, step, moving);
      drawWild(bind);
      drawFolk(bind);
      drawFood(bind);
      drawIvy(bind);
      if (!again) onAir(common, only, now);
      step = 0;
      }
      common(P.sky);
      gl.uniform3fv(P.sky.u.u_right, b.r); gl.uniform3fv(P.sky.u.u_up, b.u); gl.uniform3fv(P.sky.u.u_fwd, b.f); gl.uniform2fv(P.sky.u.u_lens, W.lens);
      gl.uniform1f(P.sky.u.u_puff, air[6]); gl.uniform2f(P.sky.u.u_bolt, glow_[0], 0.42 * glow_[1] * (air[5] - 0.5) * 2); gl.uniform3f(P.sky.u.u_ev, ev.kind === "bow" ? 0.85 * ease(ev.k) : 0, ev.kind === "lights" ? ease(ev.k) * (W.night > 0.5 ? 1 : 0) : 0, star ? star[4] * ease(ev.k) : 0); gl.uniform4f(P.sky.u.u_met, star ? star[0] : 0, star ? star[1] : 0, star ? star[2] : 0, star ? star[3] : 0);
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
      pools(common, only);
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
      falls(common, only, L);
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
    var pads = { of: null, n: 0, cells: null }, PAD = 8;
    function padsBy(x, z) {
      if (pads.of !== W.grid || pads.n !== W.grid.length) {
        pads.of = W.grid; pads.n = W.grid.length; pads.cells = {};
        W.grid.forEach(function (g) {
          for (var a = Math.floor((g[0] - g[3]) / PAD); a <= Math.floor((g[0] + g[3]) / PAD); a++) for (var b = Math.floor((g[1] - g[3]) / PAD); b <= Math.floor((g[1] + g[3]) / PAD); b++) (pads.cells[a * 4096 + b] = pads.cells[a * 4096 + b] || []).push(g);
        });
      }
      return pads.cells[Math.floor(x / PAD) * 4096 + Math.floor(z / PAD)];
    }
    function groundAt(x, z) {
      var y = FLOOR + W.flood;
      for (var r = 0; r < W.rocks.length; r++) { var R = W.rocks[r]; if (Math.abs(x - R.x) < R.foot && Math.abs(z - R.z) < R.foot) y = Math.max(y, rockAt(R, x, z)); }
      W.towers.forEach(function (b) { if (Math.abs(x - b.x) < b.a + LIP && Math.abs(z - b.z) < b.c + LIP) y = Math.max(y, b.y0); });
      for (var near = padsBy(x, z), i = 0; near && i < near.length; i++) { var g = near[i], dx = x - g[0], dz = z - g[1]; if (dx * dx + dz * dz < g[3] * g[3] && g[2] > y) y = g[2]; }
      var up = landAt(x, z);
      return up !== null && up > y ? up : y;
    }
    function steer(dt, moving) {
      var c = W.cam, k = W.keys, g = W.go;
      if (gp.turn && !g) {
        var near_ = Math.hypot(gp.turn[0], gp.turn[1]);
        you.looked = W.t; c.yaw += gp.turn[0] * near_ * THUMBS.turn * dt; c.pitch = clamp(c.pitch - gp.turn[1] * near_ * THUMBS.tilt * (gp.upside ? -1 : 1) * dt, -1.45, 1.2);
      }
      if (g) {
        g.t = moving ? g.t + dt / g.secs : 1;
        var q = ease(g.t), arc = g.arc * 4 * q * (1 - q);
        c.x = g.a.x + (g.b.x - g.a.x) * q; c.z = g.a.z + (g.b.z - g.a.z) * q; c.y = g.a.y + (g.b.y - g.a.y) * q + arc;
        c.yaw = g.a.yaw + g.turn * q; c.pitch = g.a.pitch + (g.b.pitch - g.a.pitch) * q;
        c.y = Math.max(c.y, groundAt(c.x, c.z) + 1.2);
        if (!W.fly && g.far > 3) { you.y = c.y - EYE; you.air = false; you.pace = you.flow = you.gait = you.soft = 0; you.turn = c.yaw; if (car.on) { car.x = c.x; car.z = c.z; car.turn = car.way = c.yaw; car.open = 0; } }
        else if (!W.fly && !car.on) { weigh(you, c, moving ? dt : 0); if (!moving) { you.y = groundAt(c.x, c.z); you.air = false; } eased(you, dt, moving); you.gait *= moving ? Math.max(0, 1 - dt * 12) : 0; }
        if (g.t >= 1) { W.go = null; c.yaw = g.b.yaw; W.dirty = true; if (g.done) g.done(); }
        return;
      }
      var fwd = (k.w ? 1 : 0) - (k.s ? 1 : 0), side = (k.d ? 1 : 0) - (k.a ? 1 : 0), turn = (k.right ? 1 : 0) - (k.left ? 1 : 0), up = (k.r ? 1 : 0) - (k.f ? 1 : 0) + gp.up;
      if (W.stick) { side += W.stick[0]; fwd -= W.stick[1]; }
      var v = clamp(c.y * 0.75, 9, 60) * (k.shift || gp.fast ? 2.6 : 1), sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), l = Math.hypot(fwd, side), m = Math.min(1, l), way = l ? [(sy * fwd + cy * side) / l, (-cy * fwd + sy * side) / l] : null, want = 0;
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
      } else if (way) want = W.stick ? (FEET.walk * Math.min(1, m / 0.7) + (FEET.run - FEET.walk) * clamp((m - 0.75) / 0.25, 0, 1)) * (gp.fast ? FAST : 1) : FEET.run * (k.shift ? FAST : 1);
      afoot(dt, moving, way, want * W.weak);
      if (way && W.onwatch && atTheDoor(c.x, c.z, c.yaw)) { W.wasIn = true; you.path = null; W.keys = {}; W.stick = null; W.onwatch(); }
      c.y += (you.y + EYE - dip(you) * 1.3 - c.y) * (moving ? Math.min(1, dt * 11) : 1);
      c.y = Math.max(c.y, groundAt(c.x, c.z) + 1);
    }
    function busy() { var k = W.keys; return !!(W.go || W.stick || k.w || k.s || k.a || k.d || k.left || k.right || k.r || k.f || gp.turn || gp.up || you.path || you.air || you.pace > 0.01 || car.v || (him.sewn && W.d.him && him.fade < 1)); }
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
      var on = W.stage.parentNode, q = on.querySelector(".vz-panel:not(.hidden)"), top = W.phone ? 122 : 84, low = q && q.offsetWidth > W.w * 0.6 ? q.offsetTop : W.hh;
      [".vz-menu", ".vz-reads"].forEach(function (k) { var e = on.querySelector(k); if (e) top = Math.max(top, e.getBoundingClientRect().bottom - on.getBoundingClientRect().top + 6); });
      return low - top > 90 ? [top, low - 8] : [top, W.hh - 8];
    }
    function level(y, far) { var q = room(); return clamp(Math.atan2(y - W.cam.y, far) - Math.atan((1 - (q[0] + q[1]) / W.hh) * W.lens[1]), -1.35, 1.1); }
    function face(b) {
      var c = W.cam, q = room(), tall = b.y1 - Math.max(b.y0, 0), part = (q[1] - q[0]) / W.hh * 0.86, need = Math.max(((b.wide || b.a) + 0.9) / W.lens[0] + b.c, (tall + 1.5) / (2 * W.lens[1] * part)), from = b.wide && W.beam[0] ? W.beam[0].yaw + 0.7 : Math.atan2(c.x - b.x, c.z - b.z), best = null, up_ = 0.33;
      if (b.wide && !W.fly) need = Math.max(need, (tall + 1) / Math.tan(up_ - 0.11 + Math.atan((1 - 2 * q[0] / W.hh) * W.lens[1])) - 4);
      need = W.fly ? clamp(need * 1.12, 19, b.wide ? 110 : 74) : clamp(need, 10, b.wide ? 104 : W.phone ? 26 : 21);
      (W.fly ? [1, 1.15] : b.wide ? [1, 1.08] : [1, 0.86, 0.72, 0.6]).forEach(function (k, j) {
        for (var i = 0; i < 24; i++) {
          var a = i * Math.PI / 12, far = Math.max(need * k, b.a + 3.5), x = b.x + Math.sin(a) * far, z = b.z + Math.cos(a) * far, y = W.fly ? Math.max(Math.max(b.y0, 0) + tall * 0.5 + far * 0.40, groundAt(x, z) + 4) : groundAt(x, z) + EYE;
          var turn = Math.abs(Math.atan2(Math.sin(a - from), Math.cos(a - from))), south = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), bad = W.fly ? 0 : open(x, z, 0.9) ? 0 : 50;
          if (b.wide && !W.fly && freely([x, y - 0.05, z], atBack(-a, up_, 0).way.map(function (v) { return v * 1.35; })) < 0.98) bad += 3;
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
      if (b.wide && !W.fly && !W.eyes) pitch = Math.min(pitch, up_);
      c.y = was;
      travel({ x: best.x, y: best.y, z: best.z, yaw: Math.atan2(b.x - best.x, -(b.z - best.z)), pitch: pitch });
    }
    function reveal(t) {
      var b = t && (t.kind === "name" || t.kind === "ship") && t.b, p = b && !W.go && project(b.x, b.y1, b.z), d = b && project(b.x, Math.max(b.y0, 0), b.z), q = room();
      if (p && d && (d[1] > q[1] || p[1] > q[1])) { var c = W.cam; travel({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: level((b.y1 + Math.max(b.y0, 0)) / 2, Math.hypot(b.x - c.x, b.z - c.z)) }, 0.7); }
    }
    function aside() { var q = W.stage.parentNode.querySelector(".vz-panel:not(.hidden)"); return q && q.offsetLeft > W.w * 0.4 ? Math.atan((1 - q.offsetLeft / W.w) * W.lens[0]) : 0; }
    function stare(from, to, side, small) {
      var dx = to[0] - from[0], dz = to[2] - from[2];
      travel({ x: from[0], y: from[1], z: from[2], yaw: Math.atan2(dx, -dz) + (side || 0), pitch: clamp(Math.atan2(to[1] - from[1], Math.hypot(dx, dz)), -1.2, 0.9), look: small ? to : null, side: side || 0 });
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
      if (fly) { travel({ x: c.x - b.f[0] * 12, y: 34, z: c.z - b.f[2] * 12, yaw: c.yaw, pitch: -0.4 }, 1.4); takeoff(); }
      else if (!descend()) {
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
        if (t.kind === "fleck" || t.kind === "idea" || t.kind === "nugget") q -= 3;
        if (q < (t.kind === "ship" ? 700 : reach) && (!best || q < best.s)) best = { s: q, t: t, at: t.at };
      });
      if (him.sewn && W.d.him) { var hq = hitCyl(o, d, { x: him.x, z: him.z, r: W.fly ? 2.2 : 0.95, y0: him.y - 0.3, y1: him.y + 2.7 }); if (hq < reach && (!best || hq < best.s)) best = { s: hq, t: { kind: "him", x: him.x, z: him.z, r: 1, y0: 0, y1: 2.6 } }; }
      if (kit.others) kit.others.list().forEach(function (p) { var q = mates[p.id], mq = q && hitCyl(o, d, { x: p.x, z: p.z, r: W.fly ? 2.2 : 0.95, y0: q.tag.y - 0.3, y1: q.tag.y + 2.7 }); if (q && mq < reach && (!best || mq < best.s)) best = { s: mq, t: { kind: "mate", id: p.id, nick: p.nick, x: p.x, z: p.z, r: 1, y0: 0, y1: 2.6 } }; });
      if (!car.on && car.open > 0.5) { var bq = hitCyl(o, d, { x: car.x, z: car.z, r: W.fly ? 2.4 : 1.7, y0: car.y, y1: car.y + 2 }); if (bq < reach && (!best || bq < best.s)) best = { s: bq, t: { kind: "car", x: car.x, z: car.z, r: 1.6, y0: car.y, y1: car.y + 2 } }; }
      best = beastAt(o, d, best ? best.s : reach) || best;
      best = folkAt(o, d, best ? best.s : reach) || best;
      best = foodAt(o, d, best ? best.s : reach) || best;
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
      var a = Math.atan2(d[0], -d[2]), el = Math.asin(clamp(d[1], -1, 1)), L = light(), off = a - L.wave[2], H = Math.asin(Math.max(L.wave[0], L.wave[1]) * Math.exp(-FADES * Math.pow(off, 4)));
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
        : t.kind === "round" ? [t.q.name, t.q.say, "vz-l-mark", W.fly ? t.up[0] : Math.hypot(t.x - W.cam.x, t.z - W.cam.z) > 13 ? t.up[1] : 3.6] : t.kind === "refinery" ? ["The refinery", t.d.say, "vz-l-mark", 6.2] : t.kind === "slag" ? ["The slag heap", t.d.slag.say, "vz-l-mark", t.y1 + 0.8] : t.kind === "furnace" ? ["The furnace's sign", t.d.sign.word, "vz-l-mark", 3.6]
        : [{ lamp: "The lamp", balloon: "ANT's balloon", farm: "The farm", field: "The corn field", pit: "The Futures Market", find: "The riverbed", mine: "The mine", studio: "The newsroom", dam: "The dam", canary: "The canary", desk: "His desk" }[t.kind], t.kind === "pit" ? W.pays || "" : "", "vz-l-mark", Math.min(t.y1 || 5, 9) + 1];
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
      if (t !== s.t) { s.k -= dt / 0.25; if (s.k <= 0 || !s.t) { s.t = t; s.k = s.up = 0; } } else if (t) s.k = Math.min(1, s.k + dt / 0.35);
      if (!s.t) { if (el) el.className = "hidden"; return; }
      if (!el || !el.isConnected) el = s.el = W.tagBox.appendChild(h("span", null, h("b"), h("i")));
      var n = nameOf(s.t), size = sized({ cls: "vz-l-near " + n[2], text: n[0], sub: n[1] }), wd = size[0] + 2, low = W.phone ? 146 : 112, near = s.t, up = 0;
      function at() { var p = project(near.x, n[3], near.z) || [W.w / 2, 0]; return [clamp(p[0], wd / 2 + 6, W.w - wd / 2 - 6), clamp(p[1], low, W.hh - 12) + up]; }
      var x = at()[0], y = at()[1];
      [s.up || 0, 0, 21, 42, -21, 63, 84].some(function (d) {
        var b = [x - wd / 2, y + d - size[1], x + wd / 2, y + d];
        if (b[1] < low - size[1] - 2 || b[3] > W.hh - 4 || used.some(function (u) { return b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]; })) return false;
        up = s.up = d;
        return true;
      });
      el.className = "vz-l vz-l-near " + n[2];
      if (el.firstChild.textContent !== n[0]) el.firstChild.textContent = n[0];
      if (el.lastChild.textContent !== n[1]) el.lastChild.textContent = n[1];
      el.style.opacity = s.k.toFixed(2);
      tagPin(el, at, [-50, -100]);
    }
    function wanted() {
      var out = [], c = W.cam, d = W.d, high = c.y > 22, works = !high && Math.hypot(Math.max(0, Math.abs(c.x - LANDS.refinery[0]) - 16), c.z - LANDS.refinery[1]) < (W.fly ? (W.phone ? 20 : 45) : W.phone ? 9 : 24);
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
        else if (t.kind === "field") { if (far < 90 && far > 9) put(3.61, t.x, t.y1 + 0.8, t.z, "The corn field", "vz-l-mark", t); else if (far <= 9) (W.crops || []).forEach(function (q, i) { if (q.say) put(3.54 + Math.abs(plotAt(i) - c.x) / 1000, plotAt(i), FIELD.top + 0.9 + 1.4 * (q.state === "empty" ? 0 : q.state === "spoiled" ? 0.6 : q.share || 0), t.z, q.say, "vz-l-name", null, "", !W.fly && plotBy() === i + 1); }); }
        else if (t.kind === "pit") put(3.14, t.x, far < 26 && !high ? 4.6 : t.y1 + 0.7, t.z, "The Futures Market", "vz-l-mark", t, W.pays || "");
        else if (t.kind === "find" && t === W.firstFind) put(3.7, LANDS.river[0], 5, LANDS.river[1], "The riverbed", "vz-l-mark", t);
        else if (t.kind === "mine" && t.first) put(3.15, t.x, 14.5, t.z, "The mine", "vz-l-mark", t, t.d.n.today ? t.d.n.today + (t.d.n.today === 1 ? " find" : " finds") + " today" : "");
        else if (t.kind === "refinery" && t.first) { if (!works) put(3.16, LANDS.refinery[0] + WORKS.at[2], W.fly ? WORKS.top + 1.2 : 5.2, LANDS.refinery[1] - 1, "The refinery", "vz-l-mark", t, t.d.say); }
        else if (/^(round|slag|furnace)$/.test(t.kind) && !t.flat) { if (works) { var q_ = nameOf(t); put((far < 10 ? 2.85 : 3.3) + far / 1000, t.x, q_[3], t.z + (t.kind === "round" ? 1 : 0), q_[0], q_[2], t, q_[1]); } }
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
      if (him.sewn && d.him && !him.near && him.fade > 0.5) { put(0.5, him.x, him.y + 2.75, him.z, "The paper trader", "vz-l-him", null, him.to ? "off to " + him.to.t : him.at ? (him.at === DEB || him.at === MINE ? "at " : "by ") + him.at : ""); out[out.length - 1].walks = him; }
      W.looks.forEach(function (m, i) { put(0.4 + i / 100, m.x, m.y + 9, m.z, m.say, m.out ? "vz-l-look vz-l-out" : "vz-l-look", m.t, m.more ? "+" + m.more : "", m.out); });
      if (Math.hypot(LANDS.farm[0] - c.x, LANDS.farm[1] - c.z) < 42) W.plots.forEach(function (q) { put(3.58, q[0], q[1], q[2], q[3], "vz-l-name", null, q[4]); });
      if (him.point) put(0.3, him.point.x, him.point.y + 2.5, him.point.z, him.point.name, "vz-l-look", null, "he means this", true);
      if (W.more) W.more(put);
      if (kit.others) {
        kit.others.list().forEach(function (o) {
          var q = mates[o.id], far = Math.hypot(o.x - c.x, o.z - c.z), says = o.said && far < 60;
          if (q && far <= 160) out.push({ rank: (says ? 0.2 : 0.3) + far / 1000, x: o.x, y: q.tag.y, z: o.z, text: says ? o.said : o.nick, cls: says ? "vz-l-said" : "vz-l-name vz-l-mate", t: null, sub: says ? o.nick : o.muted ? "muted" : "", keep: true, walks: q.tag });
        });
        var mine = kit.others.mine(); if (mine) out.push({ rank: 0.44, x: myTalk.x, y: myTalk.y, z: myTalk.z, text: mine, cls: "vz-l-said", t: null, sub: "", keep: true, walks: myTalk });
        kit.others.signs().forEach(function (q) { var far = Math.hypot(q.x - c.x, q.z - c.z); if (far < 70) put(3.5 + far / 1000, q.x, groundAt(q.x, q.z) + 2.2, q.z, q.t, "vz-l-name vz-l-sign", null, q.nick); });
      }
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
      function aside(p) { return 0.62 * W.hh / (2 * W.lens[1] * p[2]) + 16; }
      var wide = W.phone ? 190 : 250, left = p[0] + aside(p) + wide > (edge() || W.w) - (b.vzLeft ? 28 : 8);
      b.vzLeft = left;
      b.classList.toggle("vz-left", left);
      var text = mind || hisSay();
      b.classList.toggle("vz-mind", !!mind);
      if (b.vzText !== text) { b.firstChild.textContent = text; b.vzText = text; }
      b.lastChild.classList.toggle("hidden", him.called || !!mind);
      tagPin(b, function () { var q = project(him.x, him.y + 2.15, him.z) || p; return [left ? Math.max(4, q[0] - aside(q) - wide) : q[0] + aside(q), clamp(q[1], W.phone ? 150 : 120, W.hh - 60)]; }, [0, -50], true);
    }
    function sized(q) {
      var k = q.cls + "|" + q.text + "|" + (q.sub || ""), r = W.ruler;
      if (!r) { r = W.ruler = W.tagBox.appendChild(h("span", null, h("b"), h("i"))); W.sizes = {}; }
      if (!W.sizes[k]) { r.className = "vz-l vz-ruler " + q.cls; r.firstChild.textContent = q.text; r.lastChild.textContent = q.sub || ""; W.sizes[k] = [r.offsetWidth, r.offsetHeight]; }
      return W.sizes[k];
    }
    function tagPin(el, where, by, walks) {
      function put() { var p = where(), k = W.rests && !(walks && him.v > 0) ? 1 : 100; el.style.transform = "translate(" + Math.round(p[0] * k) / k + "px," + Math.round(p[1] * k) / k + "px) translate(" + by[0] + "%," + by[1] + "%)"; }
      W.pins.push(put); put();
    }
    function tagSpot(q) {
      if (q.walks) { q.x = q.walks.x; q.y = q.walks.y + 2.75; q.z = q.walks.z; }
      var by_ = sway(q.t && q.t.kind === "name" ? q.t.t : "", q.t && q.t.y1), p = project(q.x + by_[0], q.y, q.z + by_[1]);
      if (p && !W.fly && p[1] < 112 && q.t && (q.t.kind === "name" || q.t.kind === "ship") && p[2] < 34) p[1] = q.rank < 1 ? 138 : 112;
      return p;
    }
    var TAG_STAY = 420, TAG_SURE = 90;
    function tags(now) {
      var was = W.seenFrom, from = W.seenFrom = [W.view.x, W.view.y, W.view.z, 9 * W.view.yaw, 9 * W.view.pitch];
      W.rests = !moves() || !!was && was.every(function (v, i) { return Math.abs(v - from[i]) < 2e-4; });
      if (moves() && now - (W.tagged || 0) < 45 && !W.go) { W.pins.forEach(function (put) { put(); }); return; }
      W.tagged = now; W.pins = [];
      if (!moves() || now - (W.taken ? W.taken.at : -1e9) > 400) {
        var o = W.stage.getBoundingClientRect();
        W.taken = [].map.call(document.querySelectorAll(".vz-menu > *, .vz-read, .vz-say, .vz-panel:not(.hidden), .vz-bubble:not(.hidden), .vz-words:not(.hidden), .vz-pad, .vz-point > *, .vz-stick, .vz-jump, .vz-foot > *, .vz-who:not(.hidden), .vz-life:not(.hidden), .vz-wildbox, .tr-btn, .tr-box:not(.hidden)"), function (e) { var q = e.getBoundingClientRect(); return [q.left - o.left - 4, q.top - o.top - 4, q.right - o.left + 4, q.bottom - o.top + 4]; });
        W.taken.at = now;
      }
      var used = W.taken.slice(), L_ = LAMP, mid = W.solid.length && project(L_.x, (L_.deck + L_.top) / 2, L_.z), big = mid && W.hh / (2 * W.lens[1] * mid[2]), up_ = big * (L_.top - L_.deck) / 2;
      if (mid && up_ > 5 && up_ < W.hh * 0.6) used.push([mid[0] - big * L_.wide, mid[1] - up_, mid[0] + big * L_.wide, mid[1] + up_]);
      var list = [], most = W.phone ? 16 : 34, calm = moves() && !W.go, kept = W.tagKept, next = W.tagKept = {};
      (W.rise < 0.7 ? [] : wanted()).map(function (q) {
        var key = (q.walks ? "" : Math.round(q.x) + " " + Math.round(q.z) + " ") + q.text;
        while (next[key]) key += "'";
        var z = q.z_ = next[key] = kept[key] || { on: false, at: -1e9, clear: null, was: null, up: 0 };
        q.key = key; q.order = q.rank - (!z.on ? 0 : calm && now - z.at < TAG_STAY ? 100 : 0.006);
        return q;
      }).sort(function (a, b) { return a.order - b.order; }).forEach(function (q) {
        var z = q.z_, p = tagSpot(q), size = p && p[0] > 4 && p[0] < W.w - 4 && p[1] >= 24 && p[1] <= W.hh - 6 && sized(q), wd = size && size[0] + 2, young = calm && now - z.at < TAG_STAY, box = null;
        function inside(x, y) { return x - wd / 2 >= 2 && x + wd / 2 <= W.w - 2 && y >= 24 && y <= W.hh - 6; }
        if (!size || !inside(p[0], p[1])) { if (z.on) { z.on = false; z.at = -1e9; } z.clear = z.was = null; return; }
        var ago = z.was && now - z.was[2], goes = ago > 0 && ago < 400 && !inside(p[0] + (p[0] - z.was[0]) / ago * TAG_STAY, p[1] + (p[1] - z.was[1]) / ago * TAG_STAY);
        z.was = [p[0], p[1], now];
        if (list.length >= most) { if (z.on) { z.on = false; z.at = now; } return; }
        if (!W.fly && hidden(q)) z.clear = null; else if (z.clear === null) z.clear = now;
        if (calm && (z.on ? z.clear === null && !young : z.clear === null || young || goes || (z.at > -1e9 || W.named) && now - z.clear < TAG_SURE) || !calm && z.clear === null) { if (z.on) { z.on = false; z.at = now; } return; }
        var near = z.on ? -4 : 3;
        [z.on ? z.up : 0].concat(q.cls === "vz-l-held" || q.rank < 1 || (q.t && q.t.kind === "ship") ? [0, -19, -38, 19, -57] : []).some(function (up, i) {
          var y = p[1] + up, b = [p[0] - wd / 2, y - size[1], p[0] + wd / 2, y], n = i ? 3 : near;
          if (y < 20 || used.some(function (u) { return b[0] - n < u[2] && b[2] + n > u[0] && b[1] - n < u[3] && b[3] + n > u[1]; })) return false;
          z.up = up; box = b;
          return true;
        });
        if (!box) { if (z.on) { z.on = false; z.at = now; } return; }
        if (!z.on) { z.on = true; z.at = now; }
        used.push(box); list.push(q);
      });
      W.named = true;
      var by = {}, free = W.labels.slice();
      W.labels.forEach(function (el) { if (el.vzKey) by[el.vzKey] = el; });
      list.forEach(function (q) { q.el = by[q.key]; if (q.el) { by[q.key] = null; free.splice(free.indexOf(q.el), 1); } });
      list.forEach(function (q) {
        var el = q.el || free.pop() || W.labels[W.labels.push(W.tagBox.appendChild(h("span", { class: "vz-l" }, h("b"), h("i")))) - 1], cls = "vz-l " + q.cls + (q.cls === "vz-l-held" ? " " + q.sub : ""), up = q.z_.up;
        el.vzKey = q.key;
        if (el.vzText !== q.text + q.sub) { el.firstChild.textContent = q.text; el.lastChild.textContent = q.sub || ""; el.vzText = q.text + q.sub; }
        if (el.className !== cls) el.className = cls;
        tagPin(el, function () { var p = tagSpot(q); return p ? [p[0], p[1] + up] : [-999, -999]; }, [-50, -100], q.walks);
      });
      free.forEach(function (el) { if (el.className !== "hidden") el.className = "hidden"; el.vzKey = el.vzText = null; });
      standing(now, used);
      bubble();
      words();
    }

    function frame(now) {
      cancelAnimationFrame(W.raf); W.raf = 0;
      if (!W.gl || W.lost || document.hidden || !W.canvas.isConnected || kit.away()) return;
      if (gp.on) gpRead();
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
        if (!here() || typing(e) || e.ctrlKey || e.metaKey || e.altKey || e.repeat || !/^Key[EP]$/.test(e.code)) return;
        if (e.code === "KeyP") { e.preventDefault(); halt(!W.paused); } else if (!him.near && !W.fly && eatHere()) e.preventDefault();
      });
      window.addEventListener("keydown", function (e) {
        if (!here() || W.fly || e.repeat || typing(e) || e.ctrlKey || e.metaKey || e.altKey || !/^Key[QV]$/.test(e.code)) return;
        e.preventDefault();
        if (e.code === "KeyQ") board(!car.on); else eyes(!W.eyes);
      });
      function spaced(e) { return here() && !W.fly && e.code === "Space" && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.closest && e.target.closest(".tr-box, .vz-wear, dialog, [role=dialog]")); }
      window.addEventListener("keydown", function (e) { if (!spaced(e)) return; e.preventDefault(); kit.hideTip(); if (!e.repeat) jump(); });
      window.addEventListener("keyup", function (e) { if (spaced(e)) e.preventDefault(); });
      window.addEventListener("keyup", function (e) { if (KEYS[e.code]) { W.keys[KEYS[e.code]] = false; W.dirty = true; } });
      window.addEventListener("blur", function () { W.keys = {}; W.stick = null; gpDrop(); });
      ["gamepadconnected", "gamepaddisconnected"].forEach(function (k) { window.addEventListener(k, function () { if (here()) gpRead(); }); });
      ["keydown", "pointerdown"].forEach(function (k) { window.addEventListener(k, function () { gpUse(false); }, true); });
      document.addEventListener("visibilitychange", gpTend);
      document.addEventListener("visibilitychange", function () { if (!document.hidden && here()) { cancelAnimationFrame(W.raf); W.raf = 0; wake(); } });
      ["keydown", "mousedown", "pointerdown", "pointerup", "touchend"].forEach(function (k) { window.addEventListener(k, function (e) { if (k === "keydown" && /^Esc/.test(e.key)) return; ears.pressed = true; if (wantsSound() && !audible()) heed(); }, true); });
      document.addEventListener("visibilitychange", heed);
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
      c.addEventListener("pointerleave", function () { kit.hideTip(); });
      c.addEventListener("dblclick", function (e) { var q = pickAt.apply(null, at(e).concat(true)); if (q) go(q); });
      c.addEventListener("wheel", function (e) { e.preventDefault(); zoom(-clamp(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160) / 260); }, { passive: false });
    }
    var gp = { on: false, odd: false, who: -1, was: null, holds: false, rests: false, turn: null, up: 0, fast: false, used: false, among: false, upside: false, timer: 0, at: -1e9, line: null, until: 0, hide: 0, aims: false, rep: null };
    W.gp = gp; W.look1 = gpRead;
    function gpFind() {
      var all = [], known;
      try { all = typeof navigator !== "undefined" && navigator.getGamepads ? [].filter.call(navigator.getGamepads(), function (p) { return p && p.connected !== false; }) : []; } catch (e) { return null; }
      known = all.filter(function (p) { return p.mapping === "standard"; });
      return known.filter(function (p) { return [].some.call(p.buttons, gpDown); })[0] || known.filter(function (p) { return p.index === gp.who; })[0] || known[0] || all[0] || null;
    }
    function gpDown(b) { return typeof b === "object" ? !!b.pressed || b.value > 0.5 : b > 0.5; }
    function gpPull(b) { var v = b ? typeof b === "object" ? b.value : b : 0; return clamp((v - THUMBS.pull) / (1 - THUMBS.pull), 0, 1); }
    function gpBox() { var q = W.stage && W.stage.parentNode; return q && q.querySelector ? q : null; }
    function gpScene() { var q = gpBox(); q = q && q.querySelector(".po-scene"); return q && q.byPad ? q : null; }
    function gpHere() { return !!(W.stage && W.stage.isConnected) && !document.hidden && (!document.hasFocus || document.hasFocus()) && (!kit.away() || !!gpScene()); }
    function gpTypes() { var a = document.activeElement; return a && (a.isContentEditable || a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range)$/.test(a.type))) ? a : null; }
    function gpRead() {
      var p = gpFind(), was = gp.was, field, down, L, R, up, i, chat;
      gp.at = performance.now();
      if (!p) { if (gp.on) gpFound(null); return; }
      if (!gp.on || gp.odd !== (p.mapping !== "standard")) gpFound(p); else if (gp.who !== p.index) gp.was = was = gp.was && gp.was.map(function () { return false; });
      gp.who = p.index;
      if (gp.odd) return;
      field = gpTypes(); chat = field && !field.value && field.closest && field.closest(".tr-box");
      if (!gpHere() || (field && !chat)) { gpDrop(); return; }
      down = gp.was = [].map.call(p.buttons, gpDown);
      if (chat) { gpDrop(); gp.was = down; if (was && down[1] && !was[1]) { gpUse(true); gpShut(chat); } return; }
      i = gpScene();
      L = i ? null : thumbed(p.axes[0], p.axes[1]); R = i ? null : thumbed(p.axes[2], p.axes[3]); up = i || !W.fly ? 0 : gpPull(p.buttons[7]) - gpPull(p.buttons[6]);
      if (up && !gp.up) W.go = null;
      gp.turn = R; gp.up = up;
      if (!L) { gp.rests = gp.fast = false; if (gp.holds) { gp.holds = false; W.stick = null; W.dirty = true; } }
      else if (gp.holds && !W.stick) { gp.holds = gp.fast = false; gp.rests = true; }
      else if (!gp.rests) { if (!gp.holds) { you.path = null; W.go = null; gpBack(); } gp.holds = true; W.stick = L; }
      if (gp.holds || R || up) { gpUse(true); W.touched = gp.at; W.dirty = true; kit.hideTip(); }
      if (was) down.forEach(function (d, k) { if (d && !was[k]) { gpUse(true); gpPress(k); } });
      if (gp.rep && (!down[gp.rep.k] || document.activeElement !== gp.rep.on)) gp.rep = null;
      else if (gp.rep && gp.at >= gp.rep.at) { gp.rep.at = gp.at + 80; gpSlide(gpLayer(), gp.rep.k === 15); }
      gpAim();
    }
    function gpLook() {
      if (performance.now() - gp.at < THUMBS.every - 15) return;
      gpRead();
      if (gp.holds || gp.turn || gp.up) kick();
    }
    function gpTend() {
      var on = gp.on && !gp.odd && !document.hidden && !!(W.stage && W.stage.isConnected);
      if (on && !gp.timer) gp.timer = setInterval(function () { if (W.stage && W.stage.isConnected) gpLook(); else gpTend(); }, THUMBS.every);
      if (!on && gp.timer) { clearInterval(gp.timer); gp.timer = 0; }
      if (!on) gpDrop();
    }
    function gpDrop() {
      var held = gp.holds || gp.turn || gp.up;
      if (gp.holds) W.stick = null;
      gp.was = gp.turn = gp.rep = null; gp.up = 0; gp.holds = gp.rests = gp.fast = false;
      if (held) { W.dirty = true; kick(); }
    }
    function gpFound(p) {
      gpDrop();
      gp.on = !!p; gp.odd = !!p && p.mapping !== "standard"; gp.until = gp.at + THUMBS.shows;
      if (!p) gpUse(false);
      gpSay(); gpTend();
    }
    function gpUse(on) {
      var root = document.documentElement, a = document.activeElement;
      if (gp.used === on) return;
      gp.used = on; gp.among = false;
      if (root && root.classList) root.classList.toggle("by-pad", on);
      if (on && gpKnobs(null).indexOf(a) >= 0) gpStage();
      gpAim();
    }
    function gpAim() {
      var box = gpBox(), on = gp.used && W.fly && !W.go && !gpLayer();
      if (on !== gp.aims && box && box.classList) { gp.aims = on; box.classList.toggle("vz-aims", on); }
    }
    function gpSay() {
      var box = gpBox(), left = gp.until - performance.now();
      clearTimeout(gp.hide);
      if (gp.line) { gp.line.remove(); gp.line = null; }
      if (!gp.on || left <= 0 || !box || !box.appendChild) return;
      gp.line = box.appendChild(h("p", { class: "vz-pad", role: "status" }, gp.odd ? "The browser doesn't know this controller's layout, so it does nothing here. The keys and the mouse work as before." : [h("b", null, "Controller: "), BUTTONS.filter(function (q) { return q[1]; }).map(function (q) { return h("span", null, h("kbd", null, q[0]), " " + q[1]); })]));
      gp.hide = setTimeout(function () { gp.until = 0; gpSay(); }, left);
    }
    function gpShown(e) { return e.checkVisibility ? e.checkVisibility() : e.offsetWidth > 0; }
    function gpLayer() {
      var box = gpBox(), all = [], a = document.activeElement, chat = document.querySelector && document.querySelector(".tr-box:not(.hidden)");
      if (gpScene()) return gpScene();
      if (box) [".vz-who:not(.hidden)", ".vz-panel:not(.hidden)", ".vz-pitch"].forEach(function (s) { var q = box.querySelector(s); if (q) all.push(q); });
      if (chat) all.push(chat);
      all = all.filter(gpShown);
      return all.filter(function (q) { return q.contains(a); })[0] || all[0] || null;
    }
    function gpKnobs(el) {
      var box = el || gpBox(), own = !el && kit.knobs ? [].concat(kit.knobs() || []) : [];
      return !box || !box.querySelectorAll ? [] : own.concat([].slice.call(box.querySelectorAll(el ? "button, a[href], summary, input[type=checkbox], input[type=range], select" : ".vz-menu button:not(.chip-btn), .vz-menu input[type=range], .vz-reads button, .vz-point button, .po-shop button, .vz-foot button, .vz-wildbox button, .vz-fed button"))).filter(function (e) { return e && !e.disabled && gpShown(e); });
    }
    function gpSlide(el, up) {
      var a = document.activeElement, i;
      if (!a || !(a.tagName === "INPUT" && a.type === "range" || a.tagName === "SELECT") || gpKnobs(el).indexOf(a) < 0) return false;
      if (a.tagName === "SELECT") { i = Math.max(0, Math.min(a.options.length - 1, a.selectedIndex + (up ? 1 : -1))); if (i === a.selectedIndex) return true; a.selectedIndex = i; }
      else if (up) a.stepUp(); else a.stepDown();
      a.dispatchEvent(new Event("input", { bubbles: true })); a.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    function gpStage() { var box = gpBox(); gp.among = false; if (box && box.focus) box.focus({ preventScroll: true }); }
    function gpBack() { if (gp.among) gpStage(); }
    function gpSeen(e, el) { var a = e.getBoundingClientRect(), b = el.getBoundingClientRect(); return a.bottom > Math.max(b.top, 0) + 4 && a.top < Math.min(b.bottom, window.innerHeight) - 4; }
    function gpHold(e, stay) { if (!e) return; e.focus({ preventScroll: true }); if (!stay && e.scrollIntoView) e.scrollIntoView({ block: "nearest" }); }
    function gpFirst(el) { var all = gpKnobs(el); return all.filter(function (e) { return !/^Close/.test(e.getAttribute("aria-label") || ""); })[0] || all[0]; }
    function gpStep(el, by) {
      var all = gpKnobs(el), at = all.indexOf(document.activeElement), to = all[at + by], b;
      if (!el) { gpHold(at < 0 ? all[by > 0 ? 0 : all.length - 1] : all[(at + by + all.length) % all.length]); gp.among = all.length > 0; return; }
      if (at < 0) to = gpFirst(el);
      b = el.getBoundingClientRect();
      if (at >= 0 && !gpSeen(all[at], el) && (all[at].getBoundingClientRect().top - b.top) * by > 0) to = all[at];
      if (to && (Math.abs(to.getBoundingClientRect().top - (by > 0 ? b.bottom : b.top)) < b.height * 0.6 || gpSeen(to, el))) gpHold(to); else el.scrollTop += by * b.height * 0.6;
    }
    function gpTap(el) {
      var a = document.activeElement;
      if (gpKnobs(el).indexOf(a) < 0) gpHold(gpFirst(el)); else if (!gpSeen(a, el)) gpHold(a); else { a.click(); gpEnter(); }
    }
    function gpEnter() { var el = gpLayer(); if (el && !el.byPad && !el.contains(document.activeElement)) gpHold(gpFirst(el), true); }
    function gpShut(el) { var x = gpKnobs(el), q = x.filter(function (e) { return /^Close/.test(e.getAttribute("aria-label") || ""); })[0] || x[0]; if (q) q.click(); if (!gpLayer()) gpStage(); }
    function gpOpen() {
      var c = W.cam, t = W.fly ? null : stoodBefore(W.things, c.x, c.z, c.yaw, W.close && W.close.t);
      var bit = !W.fly && nearby();
      if (him.near && !W.fly && W.onnear) W.onnear(); else if (!W.fly && !sated(W.hunger) && eatHere()) {  } else if (bit && bit.kind === "nugget" && W.onpick) W.onpick({ t: bit, at: null }); else if (t && t.kind !== "island" && W.onpick) W.onpick({ t: t, at: null }); else press([W.w / 2, W.hh / 2]);
      gpEnter();
    }
    function gpPress(k) {
      var el = gpLayer(), ok = typeof navigator === "undefined" || !navigator.userActivation || navigator.userActivation.hasBeenActive;
      if (ok) { ears.pressed = true; if (wantsSound() && !audible()) heed(); }
      if (el && el.byPad) { if (k < 2) el.byPad(k === 1); return; }
      if (k === 0) { if (el) gpTap(el); else if (gp.among && gpKnobs(null).indexOf(document.activeElement) >= 0) document.activeElement.click(); else jump(); }
      else if (k === 1) { if (el) gpShut(el); else gpBack(); }
      else if ((k === 14 || k === 15) && gpSlide(el, k === 15)) gp.rep = document.activeElement.tagName === "SELECT" ? { k: k, at: gp.at + 450, on: document.activeElement } : null;
      else if (k > 11 && k < 16) gpStep(el, k % 2 ? 1 : -1);
      else if (k === 2) gpOpen();
      else if (k === 3) { if (!W.fly) board(!car.on); }
      else if (k === 4 || k === 5) mode(!W.fly);
      else if (k === 8) { if (!W.fly) eyes(!W.eyes); }
      else if (k === 9) { if (W.onbelt) W.onbelt(); }
      else if (k === 10) gp.fast = gp.holds && !gp.fast;
    }
    function controller(kept) {
      var b = h("button", { type: "button", class: "vz-upside", "aria-pressed": gp.upside ? "true" : "false", on: { click: function () { gp.upside = !gp.upside; b.setAttribute("aria-pressed", gp.upside ? "true" : "false"); kept(gp.upside); } } }, "Invert looking up and down");
      gp.until = 0; gpSay();
      return h("section", { class: "vz-pads" }, h("h3", null, "With a controller"), h("p", { class: "small" }, "Plug in an Xbox controller, or pair it by Bluetooth, and press a button: the browser sees it only then."), h("dl", null, BUTTONS.map(function (q) { return [h("dt", null, h("kbd", null, q[0])), h("dd", null, q[2])]; })), b);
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
      if (q && q.t.kind === "food" && forage(q.t.plant)) return;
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
      } else if (/^(refinery|round|slag|furnace)$/.test(t.kind)) {
        var rx = LANDS.refinery[0], rz = LANDS.refinery[1], all_ = t.kind === "refinery", off_r = all_ ? clamp(21 * W.w / (edge() || W.w) / W.lens[0], 27, 62) : clamp(5.6 / W.lens[0], 9, 17), sx_ = clamp(t.x, rx + WORKS.deck[0] + 1, rx + WORKS.deck[1] - 0.6);
        if (W.fly) stare(all_ ? [rx, 4 + off_r * 0.30, rz + off_r] : [t.x, 4.2 + off_r * 0.22, t.z + off_r], all_ ? [rx, 3.4, rz - 1] : [t.x, Math.min(2.6, t.y1 * 0.5), t.z], aside());
        else if (all_) stare([rx + WORKS.deck[0] + 0.9, WORKS.deck[4] + EYE, rz + 2.3], [rx + WORKS.at[3], 2.3, rz - 0.6]); else stare([sx_, WORKS.deck[4] + EYE, rz + 2.4], [t.x, Math.min(2.4, 0.9 + t.y1 * 0.35), t.z], aside());
      } else if (t.kind === "nugget") {
        var on_pan = t.z > LANDS.refinery[1] - 1.5;
        stare(W.fly ? [t.x + 1.4, t.y1 + 2.4, t.z + 4.0] : on_pan ? [t.x, WORKS.deck[4] + EYE, LANDS.refinery[1] + 2.35] : [t.x, WORKS.deck[4] + EYE, LANDS.refinery[1] - 1.5], [t.x, t.y0 + 0.15, t.z], aside(), true);
      } else if (t.kind === "studio") {
        var sx = LANDS.studio[0], sz = LANDS.studio[1] + STUDIO.front, back = clamp(8.6 / W.lens[0], 14, 34);
        if (W.fly) stare([sx, 12 + back * 0.12, sz + Math.max(back * 1.25, 24.5)], [sx, 4.7, sz]); else stare([sx, groundAt(sx, sz + back) + EYE, sz + back], [sx, 7.6, sz]);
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
        W.stage = stage; W.say = o.say; W.onpick = o.pick; W.onmode = o.mode; W.onfail = o.fail; W.ontalk = o.talk; W.onwatch = o.watch; W.onfoot = o.foot; W.oneyes = o.eyes; W.onplace = o.place; W.onnear = o.near || o.talk; W.onbelt = o.belt; W.read = null; you.told = ""; W.bubble = o.bubble; W.words = o.words; W.tagBox = o.tags; W.labels = []; W.pins = []; W.tagKept = {}; W.named = false; W.seenFrom = null; W.tagged = 0;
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
        if (!meal.timer) { meal.timer = setInterval(stomach, 1000); if (meal.timer.unref) meal.timer.unref(); }
        if (typeof navigator !== "undefined" && navigator.userActivation && navigator.userActivation.hasBeenActive) ears.pressed = true;
        heed();
        gp.aims = false; if (stage.parentNode && stage.parentNode.classList) stage.parentNode.classList.remove("vz-aims"); gpTend(); gpRead(); gpSay();
        wake();
        return true;
      },
      update: function (d) { W.d = d; if (W.gl && !W.lost) { try { build(); } catch (e) { fail(e.message); return; } wake(); } },
      again: function (t) {
        function who(q) { return q.t || (q.d && q.d.key) || (q.s && q.s.key) || (q.f && q.f.name) || (q.step && q.step[0]) || q.who || (q.p && q.p.id) || (q.q && String(q.q.id || q.q.bucket)) || (q.k && q.k.id) || ""; }
        return W.things.filter(function (q) { return q.kind === t.kind && who(q) === who(t); })[0] || (/^(name|strikes|island|point|fleck|idea|nugget)$/.test(t.kind) ? null : t);
      },
      resize: resize, wake: wake, overview: overview, mode: mode, go: go, reveal: reveal, zoom: zoom,
      find: function (kind, key) { return W.things.filter(function (t) { return t.kind === kind && (kind === "name" ? t.t === key : kind === "island" ? t.d.key === key : kind === "point" ? t.p.id === key : kind === "side" ? t.who === key : kind === "ship" && key ? t.s.key === key : kind === "farm" && key ? !!t.d && t.d.key === key : (kind === "round" || kind === "nugget") && key ? t.q.id === key : true); })[0]; },
      stick: function (v) { W.stick = v; if (v) { you.path = null; W.go = null; } wake(); },
      dress: dress, wardrobe: wardrobe, likeness: likeness,
      controller: controller, upside: function (on) { gp.upside = !!on; },
      ride: board, beside: beside_, eyes: eyes, jump: jump,
      bare: function (on) { W.bare = on; W.close = null; W.taken = null; kit.hideTip(); [].forEach.call(W.tagBox ? W.tagBox.querySelectorAll(".vz-l-near") : [], function (e) { e.remove(); }); wake(); }, moves: moves,
      events: function (on) { W.quiet = !on; wake(); },
      music: function (on) { on = !!on; if (on !== ears.music) { ears.music = on; if (!on) fade(); } heed(); },
      sounds: function (on) { on = !!on; if (on !== ears.sounds) { ears.sounds = on; if (!on) quiet(); } heed(); },
      volume: function (v, hear) {
        v = isNum(+v) ? clamp(Math.round(+v * 100) / 100, 0, 1) : 1;
        if (v !== ears.vol) { ears.vol = v; if (!v) quiet(); if (ears.loud) { var t = ears.c.currentTime; ears.loud.gain.cancelScheduledValues(t); ears.loud.gain.setTargetAtTime(v * v, t, 0.03); } }
        heed();
        if (hear && v > 0 && ears.sounds && audible() && (performance.now() - ears.blip > 100 || performance.now() < ears.blip)) { ears.blip = performance.now(); tone(ears.E, ears.c.currentTime + 0.01, { f: 1320, fall: 0.025, loud: 0.16 }); noted("blip"); }
      },
      heard: function () { return { music: ears.music, sounds: ears.sounds, volume: ears.vol, card: ears.c ? ears.c.state : "none" }; },
      wild: function (on) { on = !!on; if (on !== W.wild) { W.wild = on; W.beasts = null; you.shove = null; W.stood = false; } W.lifeSaid = null; tell(); wake(); },
      purse: function (p) { W.game = !!p; purse(W.health, p); tell(); wake(); },
      crops: function (list, pays) { W.crops = list; W.pays = pays || ""; corn_(); wake(); }, plot: plotBy, inPit: inPit,
      mended: function (how) { mend(W.health, how); tell(); wake(); if (how === "pack") chime(); }, calm: function (on) { W.calmed = !!on; }, shoo: shoo,
      survival: function (on) { on = !!on; if (on !== W.survival) { W.survival = on; if (!on) { relieve(W.health); tell(); } W.foodSign = null; } W.fedSaid = null; digest(0); wake(); },
      pause: halt, fed: function (q) { if (q && isNum(q.fed)) { W.hunger.fed = clamp(q.fed, 0, HUNGER.bites); W.hunger.sand = 0; } W.fedSaid = null; digest(0); },
      bite: function () { bite(W.hunger, W.health); crunch(); tell(); W.fedSaid = null; digest(0); wake(); }, eat: eatHere,
      carry: function (n) { n = clamp(n | 0, 0, 4); if (n === (W.swag || 0)) return; if (!W.swag) swag.at = null; W.swag = n; wake(); },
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
  window.SystemViz.sound = { TEMPO: TEMPO, TUNE: TUNE, CHORDS: CHORDS, TOLL: TOLL, score: score, noteHz: noteHz, TREAD: TREAD, ATTACKS: ATTACKS, munch: munch };
  window.SystemViz.packet = packet;
  window.SystemViz.flight = { glider: glider, WING: WING };
  window.SystemViz.labels = { stoodBefore: stoodBefore, gapTo: gapTo, NAMED: NAMED, LEFT: LEFT };
  window.SystemViz.air = { AIRS: AIRS, airOf: airOf, TURNS: TURNS, BOLT: BOLT, bolt: bolt, HAPPENS: HAPPENS, SLOT: SLOT, lot: lot, canBe: canBe };
  window.SystemViz.land = { relief: relief, landform: landform, rimOf: rimOf, TERRACE: TERRACE, BLUFF: BLUFF, CRAGS: CRAGS, SKIRT: SKIRT, RANGE: RANGE, BAY: BAY, EYES: EYES, KEEP: KEEP, LANDS: LANDS };
  window.SystemViz.built = { deer: deer, bird_: bird_, BIRDS: BIRDS, DEER: DEER, sewer: sewer, etch: etch, sway: sway, songbird: songbird, songPose: songPose, CAGE: CAGE, walker: walker, fleece: fleece, blazer: blazer, WEAR: WEAR, SKINS: SKINS, HAIRS: HAIRS, worn: worn, sewYou: sewYou, portrait: portrait, hoverbike: hoverbike, LIFT: LIFT, FOOT: FOOT, LIP: LIP, FEET: FEET, LEGS: LEGS, strideOf: strideOf, gait: gait, leg: leg_, Mesh: Mesh, raise: raise, pad: pad, shortCol: shortCol, wallCol: wallCol, ship: ship, berth: berth, lane: lane, LANE: LANE, BEACH: BEACH, SIDE: SIDE, BUOYS: BUOYS, rigOf: rigOf, BULK: BULK, LAMP: LAMP, spire: spire, rat: rat, goldOf: goldOf, burn: burn, SHIELD: SHIELD, shell: shell, window_: window_, archOf: archOf };
  Object.assign(window.SystemViz.built, { HUNGER: HUNGER, hunger: hunger, appetite: appetite, starve: starve, relieve: relieve, bite: bite, sated: sated, PLANTS: PLANTS, herb: herb });
  Object.assign(window.SystemViz.built, { IVY: IVY, GREENS: GREENS, ivyLot: ivyLot, overgrow: overgrow, KIND: KIND, code: code });
  Object.assign(window.SystemViz.built, { LIFE: LIFE, BEASTS: BEASTS, vital: vital, purse: purse, mend: mend, smite: smite, rouse: rouse, trickle: trickle, menagerie: menagerie, beastPose: beastPose, PITCH: PITCH, HAWKS: HAWKS, peddlers: peddlers, peddlerPose: peddlerPose });
})();
