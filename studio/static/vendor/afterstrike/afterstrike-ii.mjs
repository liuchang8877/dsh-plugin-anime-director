import * as T from "three";
import { Vector3 } from "three";

// source/fx/catalog.mjs
const attack = (id, title, type, color, peak, events, surface = 0) => {
	const hits = events.map(([f, x, z, radius, kind]) => ({
		at: f / 24,
		x,
		z,
		radius,
		kind
	}));
	return {
		id,
		title,
		type,
		color,
		peak,
		hit: hits.at(-1).at,
		hits,
		surface
	};
};
const catalog = [
	attack("silk-reaver", "Silk Reaver", "Blade", [
		1,
		.062,
		.026
	], .285, [
		[
			7,
			0,
			0,
			4.35,
			"sweep"
		],
		[
			38,
			0,
			0,
			3.65,
			"return"
		],
		[
			68,
			0,
			0,
			4.8,
			"cleave"
		]
	]),
	attack("choir-rail", "Choir Rail", "Arc cannon", [
		.13,
		.54,
		1.25
	], 1.72, [
		[
			36,
			-3.38,
			2.32,
			1.78,
			"ignite"
		],
		[
			44,
			0,
			0,
			1.78,
			"link"
		],
		[
			52,
			3.38,
			-2.32,
			1.78,
			"exit"
		],
		[
			61,
			3.38,
			-2.32,
			2.9,
			"detonate"
		]
	], 1),
	attack("paper-tempest", "Paper Tempest", "Volley", [
		.65,
		.15,
		1.22
	], .68, [
		[
			38,
			0,
			0,
			1,
			"pierce"
		],
		[
			45,
			0,
			0,
			1,
			"pierce"
		],
		[
			52,
			0,
			0,
			1,
			"pierce"
		],
		[
			59,
			0,
			0,
			1,
			"pierce"
		],
		[
			65,
			0,
			0,
			1,
			"pierce"
		],
		[
			71,
			0,
			0,
			1,
			"pierce"
		],
		[
			76,
			0,
			0,
			4.1,
			"burst"
		]
	], 2),
	attack("fault-engine", "Fault Engine", "Gravity", [
		1,
		.197,
		.012
	], 1.09, [[
		60,
		0,
		0,
		3.8,
		"slam"
	]], 3),
	attack("thorn-rush", "Thorn Rush", "Snare", [
		.46,
		.91,
		.055
	], 2.92, [
		[
			18,
			3.95,
			-.9,
			1.27,
			"stab"
		],
		[
			30,
			2.07,
			1.16,
			1.36,
			"stab"
		],
		[
			40,
			2.66,
			-.39,
			1.45,
			"stab"
		],
		[
			80,
			2.66,
			-.39,
			3.2,
			"scatter"
		]
	], 4),
	attack("star-manta", "Star Manta", "Tidal surge", [
		.036,
		.46,
		1.07
	], .25, [[
		55,
		0,
		0,
		2.2,
		"dive"
	], [
		66,
		0,
		0,
		5.4,
		"breaker"
	]], 5)
];

// source/fx/shaders.mjs
var shaders_default = {
	"basalt.frag": "varying vec3 Q, P;\nvarying vec4 args;\nvoid main() {\n  vec3 n = safeNorm(cross(dFdx(P), dFdy(P)));\n  vec2 st = Q.xz + Q.y * vec2(.43, .62);\n  float mottled = fbm(st * 8.42);\n  float fleck = noise2(st * 24.87);\n  float glint = pow(sat(dot(n, normalize(vec3(-.48, .88, -.19)))), 8.);\n  float l = sat(dot(n, keyLight()));\n  float grit = pow(max(.01, .88 * mottled + fleck * .51), 2.67);\n  vec3 c = (vec3(.06, .072, .088) * (.084 + .92 * l) + vec3(.043, .056, .077) * glint) * grit;\n  float noiseMix = fbm(st * 7.83 + uTime * .22);\n  float edge = abs(noiseMix - .483);\n  float fissure = (1. - smoothstep(.005, .038, edge)) * smoothstep(.41, .75, mottled);\n  float heat = args.x;\n  float back = sat(-args.y * .81 + .29);\n  float base = sat(-n.y + .07);\n  float fire = (.009 + .58 * fissure + back * back * (.33 + 1.02 * fleck) + .81 * pow(base, 3.)) * heat;\n  if (args.z < .5) {\n    float seam = smoothstep(.72, 1.019, args.w + .33 * (noiseMix - .51));\n    float flame = smoothstep(.31, .86, noiseMix + .214 * fleck);\n    fire += heat * (.34 + flame * 1.34) * seam * (.43 + .57 * back);\n    c += vec3(.09, .013, .004) * heat * heat * seam;\n  }\n  if (args.z > 1.5)\n    fire = (.093 + 1.72 * smoothstep(.48, .926, -args.y) + .58 * fissure) * args.x * inv(.072, .88, P.y);\n  if (args.z > .5 && args.z < 1.5)\n    fire *= .39;\n  c += gold(fire * 1.03) * vec3(1., .62, .33) * (.14 + .91 * noiseMix);\n  gl_FragColor = vec4(glow(c), 1.);\n}\n",
	"basalt.vert": "#include \"forge\"\nattribute vec4 block, seed;\nvarying vec3 Q, P;\nvarying vec4 args;\nvoid main() {\n  float t = uTime, h = t - uHit, dt = max(.0, h), co = min(uHit, t);\n  float lift = splitting(co), sep = 1.149 + lift * .218 - .231 * smoothstep(1.31, 1.664, co);\n  vec3 q = erode(position, seed);\n  Q = q + seed.xyz * 23.;\n  vec3 C = block.xyz;\n  vec3 axis = normalize(seed.xyz * 2. - 1.);\n  vec3 a = forge(C * sep + (seed.xyz - .5) * (.132 + .165 * lift), co);\n  float air = .0, rad = .472 + .064 * seed.z;\n  vec3 center = a + vec3(0., ballY(co), 0.);\n  float heat = .67 + lift * .71 - .44 * smoothstep(1.31, 1.67, t);\n  float inward = dot(normalize(C), q);\n  if (block.w > .5) {\n    float ang = block.x + t * .617;\n    float d = block.z + lift * .35;\n    center = vec3(cos(ang) * d, block.y + .27 * sin(t * 3.8 + seed.x * 47.), sin(ang) * d);\n    rad = .052 + seed.w * seed.w * .274;\n    heat = .22;\n    inward = 0.;\n    air = co;\n    center.y -= 1.33 * smoothstep(1.596, 2.07, t);\n    rad *= inv(1.51, 2.09, t);\n  }\n  if (h > 0.) {\n    vec2 direction = normalize(a.xz + seed.yw - .5);\n    float speed = 2.28 + seed.z * 6.4;\n    float vy = 3.28 + seed.y * 5.14;\n    float d = (1. - exp(-1.31 * dt)) * .763;\n    float touch = (vy + sqrt(max(0., vy * vy + 34. * (center.y - .18)))) / 17.;\n    center.xz += direction * speed * d;\n    float age = max(.0, h - touch);\n    center.y = max(.15, center.y + dt * vy - 8.5 * dt * dt) + max(.0, age * (2.3 - 8.51 * age));\n    heat = .92 * inv(.29, 1.54, h);\n    air = min(dt, touch) + .36 * age;\n    rad *= inv(1.28 + seed.y * .29, 2.09 + seed.x * .36, h);\n  }\n  q = around(q, axis, air * (4. + 2.1 * seed.w) + (.21 + lift * .38) * (seed.x - .5));\n  P = center + forge(q * rad, co);\n  vec3 aQ = abs(position);\n  float bevel = min(max(aQ.x, aQ.y), min(max(aQ.y, aQ.z), max(aQ.x, aQ.z)));\n  args = vec4(heat, inward, block.w, bevel);\n  if (rad < .002) {\n    gl_Position = vec4(2., 2., 2., 1.);\n    return;\n  }\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"breaker.frag": "varying vec3 zone, W;\nvoid main() {\n  vec2 p = vec2(zone.x * 136., zone.y * 4. - uTime * 3.61);\n  float n = fbm(p + .68 * fbm(p * 1.89));\n  float f = bell((zone.y + .1 + .27 * (n - .52)) * 2.42);\n  float foam = smoothstep(.41, .92, n + .46 * f);\n  float shine = pow(abs(dot(normalize(cross(dFdx(W), dFdy(W))), normalize(cameraPosition - W))), 3.);\n  vec3 c = mix(vec3(.014, .172, .352), vec3(.45, 1.05, 1.57), foam * (n + .14));\n  c += vec3(.22, .57, .831) * shine * pow(n, 2.);\n  gl_FragColor = vec4(glow(c), sat((.26 + 1.23 * foam) * zone.z * sqrt(f)));\n}\n",
	"breaker.vert": "attribute float ribbon;\nvarying vec3 zone;\nvarying vec3 W;\nvoid main() {\n  float h = uTime - uHit;\n  float s = uv.x, v = uv.y * 2. - 1., a = TAU * s;\n  vec2 D = vec2(cos(a), sin(a));\n  float n = fbm(D * 23. + v * .38 + h * .82);\n  float rough = fbm(D * 72. + v * 3.1);\n  float u = sat(h / 1.76);\n  float radius = 1.69 + 5.47 * (1. - pow(1. - u, 2.14)) + .51 * (n - .5) + v * .91;\n  float fade = gate(-.17, .041, .22, 1.99, h);\n  float cap = bell(2.72 * (v + .13));\n  float height = (.26 + n * .76 + .64 * rough) * cap * fade;\n  vec3 P = vec3(D.x * radius, .033 + height, D.y * radius);\n  W = (modelMatrix * vec4(P, 1.)).xyz;\n  zone = vec3(s, v, fade);\n  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);\n}\n",
	"brush.frag": "varying vec4 detail;\nvarying vec2 p;\nuniform float layer, part;\nvoid main() {\n  float s = p.x, z = p.y, t = uTime, d = detail.x;\n  if (d < .001)\n    discard;\n  float edge = inv(.0, 1., abs(z));\n  vec2 q = p * vec2(9., 4.) + vec2(-t * 8., .14 * t);\n  float n = fbm(q * vec2(1.15, 1.62) + .91 * noise2(q));\n  float wave = sin(z * 42. + 6.4 * n + 6.1 * s - 3.8 * t);\n  float blade = bell((s - .993) * 138.) * edge;\n  float a = 1.;\n  vec3 c;\n  if (layer == 0.) {\n    float f = n + .079 * wave + .21 * sin(PI * s);\n    float vel = pow(max(0., f), 4.) * .6 + .044;\n    c = vec3(1.24, .001, .011) * vel + vec3(.66, .012, .009) * pow(max(0., f + .51 * abs(z)), 5.) * .29;\n    c += vec3(1., .293, .079) * (3.68 * blade + 2.47 * bell((z - .87) * 12.) * detail.w);\n    a = d * inv(.85, 1., abs(z)) * smoothstep(.14, .76, n + detail.w * .72) * detail.w * 1.23;\n    if (part > 1.5) {\n      c += vec3(1., .3, .126) * 4.84 * edge * edge * detail.w * d * d;\n    }\n  } else {\n    float e = edge * detail.y * d * detail.w * (.16 + .95 * smoothstep(.21, .66, n + .17 * wave));\n    c = (vec3(1., .009, .005) * e * 1.71 + vec3(1., .37, .16) * pow(e, 3.) * 1.46);\n    if (part > 1.5)\n      c *= 1.07;\n  }\n  gl_FragColor = vec4(glow(c), sat(a));\n}\n",
	"brush.vert": "attribute vec4 seed;\nattribute float ribbon;\nvarying vec4 detail;\nvarying vec2 p;\nuniform float part, layer;\nvoid main() {\n  float t = uTime, h = t - uHit, s = uv.x, w = uv.y * 2. - 1.;\n  float offset = 0., thickness = .93, offsetY = 0., lag = 0., intensity = 1.;\n  if (layer > 0.) {\n    float k = seed.x * 7. + seed.z * 22.;\n    offset = (seed.y - .5) * 2.25 + .51 * sin(s * 9. + k + 4. * t) + .17 * cos(s * 14. + t * 3. + k);\n    offsetY = (seed.z - .5) * 1.56 + .16 * cos(s * 6. + k * .94 + 2. * t);\n    lag = .83 * sin(k * .8 + s * 4.7 + 2.4 * t) * (1. - s);\n    thickness = .009 + seed.w * seed.w * .047;\n    intensity = .22 + .81 * seed.y;\n    if (ribbon < 1.5) {\n      offset = (.83 - ribbon * 1.55);\n      lag = 0.;\n      offsetY = 0.;\n      thickness = ribbon < .5 ? .073 : .024;\n      intensity = 1.38;\n    }\n  }\n  vec3 P;\n  float a = -.59 + 10.4 * t - 4.92 * (1. - s + lag * .33), radius = 4.43;\n  float tail = pow(max(0., s), .68) * (.76 + .45 * sin(s * PI));\n  float fade = inv(.62, .91, t);\n  if (part == 1.) {\n    fade = gate(1.37, 1.47, 2.013, 2.26, t);\n    float d = max(.0, t - 1.385);\n    a = -.47 + d * 7.84 - min(d * 8.1, 4.8) * (1. - s + lag * .19);\n    radius = 4.16 * (1. - .79 * smoothstep(1.65, 2.36, t - .19 * (1. - s)));\n  }\n  if (part < 1.5) {\n    float wa = (w * thickness + offset) * tail;\n    float rad = radius + wa + .33 * sin(2. * a + .98) - .26 * cos(3. * a - 1.3) + .17 * sin(6. * s + 3. * t);\n    P = vec3(cos(a) * rad, 1.23 - .71 * sin(a) + offsetY * tail + .35 * wa, sin(a) * .9 * rad);\n    if (part > .5)\n      P += vec3(-1.32, 1.71, -.12) * smoothstep(1.74, 2.24, t);\n    P.y = max(.069, P.y);\n    float tip = pow(s, 24.);\n    P.xz -= vec2(cos(a), sin(a)) * (.29 + .6 * (1. - w)) * tip;\n    P.y += .19 * sin(a * 3. - .9) + tip * .18;\n  } else {\n    fade = gate(-.125, -.057, .059, .29, h);\n    float x = mix(-8., 8., s);\n    tail = pow(max(.0, sin(PI * s)), .64);\n    float wa = (w * thickness + offset) * tail * (.74 + .24 * sin(13. * h));\n    P = vec3(x - .57 * wa, .47 + .3 * wa + .38 * offsetY * tail + .047 * sin(2. * x), x * .757 + .74 * wa);\n    fade *= 1. - smoothstep(-.08, .0, s - (h + .124) * 7.36);\n  }\n  p = vec2(s, w);\n  detail = vec4(fade, intensity, seed.w, tail);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"conduit.vert": "attribute vec4 seed;\nattribute float ribbon;\nuniform float stage;\nvarying vec4 charge;\nvec2 fuzz(float u, float k) {\n  vec2 v = vec2(u, k);\n  return vec2(fbm(v), fbm(v + 17.9)) - .5;\n}\nvoid main() {\n  float t = uTime, s = uv.x, w = uv.y * 2. - 1., h = t - uHit;\n  float k = floor(t * 26.) * .39 + seed.w * 62.52;\n  float rad = .027, l = 1., intensity = 1.;\n  vec3 A = vec3(3.38, .0, -2.32), B = vec3(.5658, 0., .8245), P = vec3(0.);\n  vec2 n = fuzz(s * 6., k) + fuzz(s * 31., k) * .29;\n  float a = seed.x * TAU + sin(t * 4.6 + seed.w * 3.) * .58;\n  if (stage == 0.) {\n    float side = mod(ribbon, 2.);\n    a = (mod(floor(ribbon * .5), 2.) - .5) * 3.14 + sin(t * 3.32 + floor(ribbon * .5) * .019) * .51 + 1.56;\n    float minor = floor(ribbon * .25);\n    P = (side - 1. + s) * A + B * 2.14 * sin(a) + vec3(.0, 2.62 + 2.14 * cos(a), .0);\n    vec2 scatter = n * sin(s * PI) * (.69 + .145 * minor);\n    P += B * scatter.x + vec3(.0, scatter.y, .0);\n    l = inv(1.47 + .24 * side, 1.61 + .33 * side, t);\n    intensity = (minor < 1. ? 2.1 : .58) * (.68 + .39 * sin(seed.x * 34. + t * 37.));\n    rad = minor < 1. ? .054 : .013;\n  } else if (stage == 1.) {\n    float u = mix(-3.72, 3.72, s);\n    vec2 off = n * (ribbon < 1. ? .014 : .35 + .6 * seed.x) * (.31 + .77 * smoothstep(2.35, 2.93, t));\n    P = u * A + B * off.x + vec3(0., 2.62 + off.y, .0);\n    float farEnd = 1. - smoothstep(.0, .097, u - (t - 1.5) * 3. + 1. - smoothstep(2.14, 2.47, t) * 2.11);\n    float back = smoothstep(-.21, .04, u + (t - 1.5) * 6. + 1.15);\n    l = farEnd * back * gate(1.478, 1.54, 2.44, 2.65 + seed.x * .47, t);\n    if (ribbon < .5) {\n      rad = .116 + .019 * sin(52. * t);\n      intensity = 2.71;\n    } else if (ribbon < 1.5) {\n      rad = .53;\n      intensity = .39;\n    } else {\n      rad = .022 + .018 * seed.x;\n      intensity = .67 * seed.z + .45;\n    }\n  } else if (stage == 2.) {\n    float dt = h - .29 * seed.w, q = sin(s * PI);\n    a = ribbon * 2.4 + seed.x * .51;\n    vec3 D = vec3(cos(a), 0., sin(a));\n    float d = ease(dt * 4.41) * s * (2.23 + seed.z * 4.29);\n    vec2 off = n * (1.1 + seed.z) * q;\n    P = A + D * d +\n        vec3(-D.z * off.x, abs(off.y) + mix(2.61, .14, smoothstep(.0, .31, h + s * .09)), D.x * off.x);\n    if (ribbon < 10.)\n      P.y += s * (1. + seed.w * 5.57);\n    l = gate(-.064, .001, .18, .37 + .43 * seed.z, dt) * inv(.081, .94, s);\n    rad = .011 + seed.x * .052;\n    intensity = 1.36 + seed.w * 1.73;\n  } else {\n    a = seed.w * TAU + t * 4.5 + 5.74 * s;\n    float extent = .3 + 1.21 * s;\n    P = vec3(.0, 2.62, .0) - A + extent * (sin(a) * B + vec3(0., cos(a), .0));\n    P += (s - .5) * A * .73;\n    l = inv(1.46, 1.61, t) * sin(PI * s) * .73;\n    rad = .041;\n  }\n  vec4 mv = modelViewMatrix * vec4(P, 1.);\n  float ang = stage == 2. ? a + .8 : stage == 3. ? a : .42;\n  mv.xy += vec2(-sin(ang), cos(ang)) * w * rad * sizeOf(modelMatrix);\n  gl_Position = projectionMatrix * mv;\n  charge = vec4(w, l, intensity, s);\n}\n",
	"crane.frag": "varying vec3 B, pos, W;\nvarying float face;\nvoid main() {\n  vec3 n = safeNorm(cross(dFdx(W), dFdy(W)));\n  float f = dot(n, keyLight());\n  vec3 width = max(fwidth(B), vec3(.00001));\n  vec3 line = B / width;\n  float edge = 1. - smoothstep(.06, .89, min(min(line.x, line.y), line.z));\n  float k = face * (.93 + .13 * fbm(pos.xy * 54. + pos.z * 17.));\n  vec3 c = mix(vec3(.056, .031, .103), vec3(.96, .856, .761), sat(.36 + .62 * f)) * k * k * k *\n           (.73 + .22 * abs(n.y));\n  c += vec3(.133, .048, .134) * pow(sat(1. - abs(dot(n, normalize(cameraPosition - W)))), 2.);\n  c = mix(c, vec3(1.49, .523, .082) * (.52 + k * .46), edge * .76);\n  gl_FragColor = vec4(glow(c), 1.);\n}\n",
	"crane.vert": "#include \"foldpath\"\nattribute float which, wing, paper;\nattribute vec3 bary;\nattribute vec4 seed;\nvarying vec3 B, pos, W;\nvarying float face;\nvoid main() {\n  float d = uTime - landing(which), t = min(uTime, landing(which) - .007);\n  vec3 center = glide(which, t);\n  vec3 F = safeNorm(glide(which, t + .006) - glide(which, t - .006));\n  vec3 side = safeNorm(cross(F, vec3(0., 1., 0.)));\n  vec3 up = cross(side, F);\n  float bank =\n      .14 * sin(5. * t + seed.y * 3.) - .58 * gate(.32, .87, -.34 + landing(which), landing(which) + .03, t);\n  up = around(up, F, bank);\n  side = around(side, F, bank);\n  vec3 q = position;\n  if (wing > .5) {\n    float s = sign(q.z);\n    q.yz -= vec2(.045, .128 * s);\n    float flap = .53 * sin(t * 12. + which * .81 + .58 * q.x) - .14 + .49 * smoothstep(-.57, -.26, d);\n    q.yz = turn(-s * flap) * q.yz;\n    q.yz += vec2(.045, .128 * s);\n  }\n  float scale = (which == 0. ? 1.19 : .791 + .13 * seed.z) * (1. - smoothstep(-.21, .009, d));\n  vec3 p = center + scale * (F * q.x + side * q.z + up * q.y);\n  B = bary;\n  pos = q;\n  face = paper;\n  W = (modelMatrix * vec4(p, 1.)).xyz;\n  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);\n}\n",
	"crater.frag": "varying vec2 vP;\nvoid main() {\n  vec2 p = vec2(vP.x, -vP.y);\n  float r = length(p), h = uTime - uHit;\n  vec2 dir = p / (r + .001);\n  float n = fbm(p * 3.1), grit = fbm(p * 11. + n);\n  float edge = 3.71 + .73 * (n - .51);\n  float ring = bell(8.6 * (r - 3.04 + .29 * (n - .5)));\n  float leading = gate(-2.6, -2.49, -.21, .04, h);\n  float impact = smoothstep(-.016, .073, h);\n  float speed = inv(7.68 * ease((h + .016) * 2.4), 7.68 * ease((h + .016) * 2.4) + .62, r);\n  float ang = atan(p.y, p.x);\n  float bend = sin(ang * 4.) * .71 + cos(ang * 6.) * .62;\n  float dist = abs(sin(10. * ang + bend + n * 1.45 + grit * .67));\n  float cracks = bell(dist * 16.) + .12 * bell(3.57 * dist);\n  float inside = abs(n - .45);\n  float heat =\n      (cracks * 2.36 + (bell(inside * 32.) + .31) * grit * inv(.56, 2.41, r)) * impact * inv(.34, 2.33, h);\n  heat *= speed * (.67 + 1.22 * grit);\n  vec3 c = gold(heat) + vec3(.016, .011, .012) * grit;\n  c += gold(ring * leading * (.21 + grit)) * .92;\n  float alpha = impact * speed * inv(edge, edge + .39, r) * inv(1.68, 2.48, h);\n  gl_FragColor = vec4(glow(c), sat(leading * (ring + .64 * inv(1.1, 3.41, r)) + alpha));\n}\n",
	"dust.frag": "varying vec3 vGlow;\nvarying vec2 coord;\nvoid main() {\n  gl_FragColor = vec4(vGlow * inv(.0, .97, length(coord)), 1.);\n}\n",
	"facing.vert": "varying vec2 vP;\nvoid main() {\n  vP = position.xy;\n  vec4 pos = modelViewMatrix * vec4(0, 0, 0, 1);\n  pos.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));\n  gl_Position = projectionMatrix * pos;\n}\n",
	"flight.frag": "varying vec4 trail;\nvoid main() {\n  float s = trail.x, w = trail.y, k = trail.w;\n  float f = inv(.02, 1., abs(w)) * trail.z * pow(s, .73);\n  float n = fbm(vec2(7. * s - uTime * 6., w * 2.3));\n  vec3 c = mix(vec3(1.63, .72, .152), vec3(.36, .037, 1.42), step(.5, k));\n  if (k < .5)\n    f *= .96 + .54 * n;\n  if (k > 2.5)\n    f *= .18 + .82 * n;\n  gl_FragColor = vec4(glow(c * f + vec3(1., .84, .62) * f * f * .25), 1.);\n}\n",
	"flight.vert": "#include \"foldpath\"\nattribute vec4 seed;\nattribute float ribbon;\nvarying vec4 trail;\nvoid main() {\n  float i = floor(ribbon / 8.), j = mod(ribbon, 8.);\n  float s = uv.x, w = 2. * uv.y - 1., h = landing(i), t = uTime - (1. - s) * (.29 + .171 * seed.w);\n  vec3 P = glide(i, t), D = glide(i, t + .006) - glide(i, t - .006);\n  float a = seed.z * TAU + s * 5.5 + t * 4.7;\n  if (j > .1)\n    P += vec3(.43 * cos(a), .42 * sin(a + .34), .46 * sin(a));\n  vec4 mv = modelViewMatrix * vec4(P, 1.);\n  vec2 f = normalize((modelViewMatrix * vec4(D, .0)).xy + .0001);\n  float radius = j < .5 ? .136 : j < 2.5 ? .059 : .013 + .017 * seed.x;\n  mv.xy += vec2(-f.y, f.x) * radius * w * sizeOf(modelMatrix) * (.4 + .6 * s);\n  trail = vec4(s, w, inv(h - .034, h + .014, t) * inv(h + .057, h + .36, uTime), j);\n  gl_Position = projectionMatrix * mv;\n}\n",
	"flower.frag": "varying vec3 P, pig;\nvarying vec2 face;\nvoid main() {\n  float s = face.x, w = face.y;\n  float n = fbm(vec2(s * 3., w * 8.21 + pig.y));\n  float stripe = .5 + .5 * cos(w * 26. + n * 6. + s);\n  vec3 N = safeNorm(cross(dFdx(P), dFdy(P)));\n  float light = .43 + .72 * sat(dot(N, keyLight()));\n  vec3 c = mix(vec3(1.62, .212, .031), vec3(1.14, .039, .027), smoothstep(.0, .49, s));\n  c += vec3(.38, .167, .151) * (smoothstep(.74, 1., s) + .44 * stripe * n + .56 * pow(abs(w), 6.));\n  c *= light * (.54 + .44 * pig.y + .21 * stripe) * (.64 + .36 * s);\n  if (pig.z > 20.5)\n    c = vec3(2.89, .97, .062) * (.6 + .62 * n);\n  gl_FragColor = vec4(glow(c), 1.);\n}\n",
	"flower.vert": "#include \"vine\"\nattribute vec4 seed, corolla;\nattribute vec2 ids;\nattribute float phase;\nvarying vec3 P, pig;\nvarying vec2 face;\nvoid main() {\n  float j = ids.y, s = uv.x, w = 2. * uv.y - 1.;\n  float t = uTime, opening = smoothstep(2.27 + ids.x * .036, 2.67 + ids.x * .037, t);\n  float life = opening * inv(3.26 + .013 * ids.x, 3.44 + .012 * ids.x, t);\n  vec3 center = corolla.xyz;\n  if (ids.x > 7.5) {\n    float u = .16 + .048 * (ids.x - 8.);\n    vec3 F, U, V;\n    frameAt(u, center, F, U, V);\n    float ang = twist(u) + seed.x * .1 + floor(phase) * 1.2566;\n    center += diameter(u) * (.31 * U + .42 * V + .21 * vec3(.0, 1., .0));\n    opening = .82 + .18 * sin(t * 4. + phase);\n    life = inv(3.07, 3.46, t);\n  }\n  float radius = corolla.w * life;\n  vec3 view = normalize(vec3(.62 * sin(phase), .746 + .41 * cos(phase * 1.37), .73 + .39 * cos(phase)));\n  vec3 right = safeNorm(cross(view, vec3(0., 1., 0.)));\n  vec3 up = cross(view, right);\n  float a = j * .897598 + phase + floor(j / 7.) * .451 + .09 * sin(t * 3. + phase);\n  vec3 N = cos(a) * right + sin(a) * up, S = cross(view, N);\n  float tier = floor(j / 7.);\n  float v = sqrt(max(0., sin(PI * s))) * (.184 + .28 * s) * w;\n  float d = mix(.34, 1., opening) * s * (.84 + .31 * seed.y);\n  float ripples = .044 * cos(13. * w + phase) * s * s;\n  vec3 petal =\n      N * (d - .046 * w * w * s) + S * v +\n      view * (s * .49 - .57 * s * s + .36 * w * w * s + .29 * s * tier + ripples + .47 * s * (1. - opening));\n  P = center + radius * petal * (1. - .239 * tier);\n  if (j > 20.5)\n    P = center +\n        radius * (view * (.28 + .081 * sin(s * PI)) + s * .152 * (up * cos(w * PI) + right * sin(w * PI)));\n  face = vec2(s, w);\n  pig = vec3(tier, seed.w, j);\n  if (life < .001) {\n    gl_Position = vec4(2., 2., 2., 1.);\n    return;\n  }\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"foldpath": "float landing(float i) {\n  if (i < 3.5)\n    return (38. + i * 7.) / 24.;\n  return i < 4.5 ? 65. / 24. : i < 5.5 ? 71. / 24. : 76. / 24.;\n}\nvec3 opening(float i) {\n  if (i < .5)\n    return vec3(-3.14, 2., 2.25);\n  if (i < 1.5)\n    return vec3(-1.62, 1.61, -.74);\n  if (i < 2.5)\n    return vec3(.38, 1.83, -2.2);\n  if (i < 3.5)\n    return vec3(2.98, 1.71, -3.68);\n  if (i < 4.5)\n    return vec3(4.13, 1.73, -.21);\n  if (i < 5.5)\n    return vec3(3.82, 1.68, 2.83);\n  return vec3(1.04, 1.78, 3.01);\n}\nvec3 glide(float i, float s) {\n  float h = landing(i), dive = smoothstep(h - .58, h, s);\n  float a = 1.47 + .899 * i - 3.84 * (s - .91) - dive * .89;\n  float dist = (4.69 - .65 * max(.0, s - .93)) * (1. - dive);\n  vec3 arc = vec3(cos(a) * dist, (1.54 + .31 * sin(2.32 * s + .91 * i) + .52 * dive) * (1. - dive) + .11,\n                  sin(a) * dist);\n  vec3 start = opening(i);\n  vec3 end = vec3(cos(1.47 + .899 * i) * 4.69, 1.65, sin(1.47 + .899 * i) * 4.69);\n  vec3 ctrl = start + vec3(-3.27, .81, 2.21);\n  if (i > 3.5)\n    ctrl = start + vec3(-1.43, .39, 1.47);\n  vec3 back = end + vec3(-sin(1.47 + .899 * i) * 2.3, .17, cos(1.47 + .899 * i) * 2.3);\n  float b = s / .91, c = 1. - b;\n  vec3 first = start * c * c * c + 3. * ctrl * b * c * c + 3. * back * b * b * c + end * b * b * b;\n  vec3 approach = start + vec3(-6.63, .33, 4.26) * s;\n  first = mix(approach, first, smoothstep(-.07, .13, s));\n  return mix(first, arc, smoothstep(.754, 1.03, s));\n}\n",
	"forge": "float splitting(float t) {\n  return gate(.18, 1.03, 1.31, 1.665, t);\n}\nfloat ballY(float t) {\n  return 3.06 + .105 * sin(t * 3.16) + .27 * splitting(t) - 1.69 * pow(smoothstep(2.193, 2.55, t), 2.);\n}\nvec3 forge(vec3 q, float t) {\n  q.xy = turn(.046 + .074 * sin(t * 1.86)) * q.xy;\n  q.zy = turn(.089 * sin(t * 2.71)) * q.zy;\n  q.xz = turn(.548 + .132 * t + .056 * splitting(t)) * q.xz;\n  return q;\n}\nvec3 erode(vec3 q, vec4 rnd) {\n  vec3 b = clamp(q, -.632, .632);\n  vec3 d = q - b;\n  float rough = (hash(floor(q.xy * 3.94 + q.z * 2.22) + rnd.xy * 65.3) - .5);\n  vec3 p = b + safeNorm(d) * (.415 + .182 * rough);\n  return p * (.952 + .105 * noise2(q.zy * 3.11 + q.x * 2.9 + rnd.zw * 11.));\n}\n",
	"furnace.frag": "#include \"forge\"\nvarying vec3 point;\nvoid main() {\n  float n = fbm(point.xy * 5. + point.z * 2.31 + uTime * 1.62);\n  float f = 1.31 + 3.28 * n + 1.34 * splitting(uTime);\n  gl_FragColor = vec4(glow(vec3(1., .058, .006) * f + vec3(.71, .11, .008) * f * f * .48), 1.);\n}\n",
	"furnace.vert": "#include \"forge\"\nvarying vec3 point;\nvoid main() {\n  float t = uTime, h = t - uHit;\n  float s = 1.752 + splitting(t) * .31 - .26 * smoothstep(1.31, 1.664, t);\n  point = position;\n  vec3 P = forge(point * s * inv(.0, .34, h), t) + vec3(.0, ballY(t), .0);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"gate.frag": "varying vec3 P, paint, worldPos;\nvarying float energy;\nvoid main() {\n  vec3 q = worldPos;\n  vec3 n = safeNorm(cross(dFdx(q), dFdy(q)));\n  vec3 e = normalize(cameraPosition - q), v = reflect(-e, n);\n  vec3 sky = vec3(.16, .32, .58) * smoothstep(.1, .78, v.y);\n  float k = pow(max(0., dot(v, normalize(vec3(-.43, .8, -.14)))), 14.);\n  float occl = .51 + .55 * max(0., dot(n, keyLight()));\n  float scratch = fbm(P.xy * 31. + P.z * 15.);\n  vec3 metal = mix(vec3(.042, .061, .084), vec3(.43, .222, .058), smoothstep(.45, 1., paint.x));\n  vec3 c = metal * (sky * .47 + .078 + 3.8 * k + .042 * abs(n.z)) * occl * (.27 + .99 * scratch);\n  c += vec3(.006, .032, .051) * energy * (.25 + .71 * abs(n.y)) * .51;\n  c += vec3(.148, .25, .451) * pow(1. - abs(dot(n, e)), 3.);\n  if (paint.x > 1.5)\n    c = vec3(.046, .43, 1.1) * energy * (.77 + .29 * cos(13. * paint.y + uTime * 14.));\n  gl_FragColor = vec4(glow(c), 1.);\n}\n",
	"gate.vert": "attribute vec4 seed;\nattribute float part;\nattribute vec3 finishID;\nvarying vec3 P, paint, worldPos;\nvarying float energy;\nvoid main() {\n  float t = uTime, i = floor(part / 8.), j = mod(part, 8.);\n  float dt = t - 1.5 - i / 3., h = max(.0, dt);\n  float angle =\n      .785398 * j + (.14 + i * .475) + (i == 1. ? -1. : 1.) * (t * .74 + min(t, 1.65) * min(t, 1.65) * 1.65);\n  float locked = .785398 * j + (.14 + i * .475) +\n                 (i == 1. ? -1. : 1.) * ((t - h) * .74 + pow(min(t - h, 1.65), 2.) * 1.65);\n  angle = mix(angle, locked, smoothstep(0., .16, h));\n  vec3 base = vec3(3.38, 0., -2.32) * (i - 1.) + vec3(.0, 2.62, .0);\n  vec3 N = vec3(0., cos(angle + .3927), sin(angle + .3927));\n  vec3 C = N * 2.235;\n  vec3 q = position;\n  q.yz = turn(angle) * q.yz;\n  vec3 axis = normalize((seed.xyz - .5) + vec3(.25, .0, .0));\n  vec3 local = around(q - C, axis, h * (seed.x - .54) * 6.);\n  float life = inv(1.03 + seed.w * .34, 1.81 + seed.y * .5, h);\n  vec3 B = C + N * (2.1 + seed.x * 2.48) * h +\n           vec3((seed.z - .31) * 6. * h, (1.1 + seed.w * 2.81) * h - 5.79 * h * h, 0.);\n  B.y = -2.41 + abs(B.y + 2.41) * (B.y < -2.41 ? .174 : 1.);\n  vec3 D = local * pow(life, .45) + B;\n  D.xz = turn(-.60155) * D.xz;\n  P = D + base;\n  paint = finishID;\n  worldPos = (modelMatrix * vec4(P, 1.)).xyz;\n  energy = .73 + .21 * sin(t * 11. + i) + 3.22 * bell(dt * 6.) + 1.2 * smoothstep(.38, 1.55, t);\n  energy *= inv(.31, 1.7, dt);\n  if (life < .001) {\n    gl_Position = vec4(2., 2., 2., 1.);\n    return;\n  }\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"geyser.frag": "varying vec3 accent;\nvoid main() {\n  float s = accent.x, w = accent.y;\n  float v = fbm(vec2(w * 2., s * 8. - 5. * uTime) + fbm(accent.xy * 5.31 - uTime));\n  float e = pow(max(.0, v + .087), 2.8) * accent.z * inv(.41, 1., abs(w)) * inv(.18, 1., s);\n  gl_FragColor = vec4(glow(gold(e * 3.6)), 1.);\n}\n",
	"geyser.vert": "attribute vec4 seed;\nattribute float ribbon;\nvarying vec3 accent;\nvoid main() {\n  float dt = uTime - uHit - seed.z * .31, a = ribbon * 2.44 + seed.x, s = uv.x, w = 2. * uv.y - 1.;\n  float life = gate(-.042, .041, .13, .47 + .61 * seed.w, dt);\n  float k = ease(dt * 2.16);\n  float r = .16 + seed.z + .74 * seed.w + s * k * (.12 + 3.79 * seed.x);\n  float y = .07 + s * (2.57 + 3.73 * seed.y) * k - s * dt * dt * 6.4;\n  vec3 q = vec3(cos(a) * r, y, sin(a) * r);\n  vec4 mv = modelViewMatrix * vec4(q, 1.);\n  mv.x += w * (.14 + .71 * seed.z) * sizeOf(modelMatrix) * (1. - .83 * s);\n  accent = vec3(s, w, life);\n  gl_Position = projectionMatrix * mv;\n}\n",
	"lobes.frag": "varying vec3 P;\nvarying vec2 data;\nvoid main() {\n  if (P.y < .02)\n    discard;\n  float x = pow(abs(cos(data.y * TAU)), 8.);\n  gl_FragColor = vec4(glow(vec3(.009, .21, .81) * (.29 + 1.3 * pow(abs(sin(data.y * TAU)), 2.)) +\n                           vec3(.71, 1.64, 2.56) * (x + pow(data.x, 7.))),\n                      .89);\n}\n",
	"lobes.vert": "#include \"swim\"\nattribute float ribbon;\nvarying vec3 P;\nvarying vec2 data;\nvoid main() {\n  float s = uv.x, a = uv.y * TAU, k = 2. * ribbon - 1.;\n  float d = 1.46 + 1.43 * s - .33 * s * s;\n  float w = .291 * (1. - .74 * s);\n  float x = k * (.469 + .381 * sin(s * 3.34) + .529 * pow(s, 5.));\n  P = along(d, x + w * cos(a), .19 + .235 * sin(3.31 * s) + w * sin(a) * .66);\n  data = vec2(s, uv.y);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"mantle.frag": "varying vec3 P, W;\nvarying vec2 coord;\nvec2 atlas(vec2 p) {\n  return vec2(hash(p), hash(p + 37.));\n}\nfloat constellations(vec2 c) {\n  vec2 cell = floor(c), st = fract(c);\n  float s = .0;\n  for (int i = -1; i <= 1; i++)\n    for (int j = -1; j <= 1; j++) {\n      vec2 off = vec2(float(i), float(j)), uv = cell + off;\n      vec2 A = off + .18 + .64 * atlas(uv), a = st - A;\n      float w = hash(uv * 2.1);\n      float twinkle = .61 + .39 * cos(w * TAU + uTime * 4.2);\n      float r = length(a);\n      float starlight = bell(r * 46.) + twinkle * bell(r * 11.) * .62;\n      starlight += twinkle * .73 * exp(-abs(a.x) * 127. - abs(a.y) * 13.) +\n                   twinkle * .59 * exp(-abs(a.y) * 136. - abs(a.x) * 14.);\n      s += w * starlight * 4.1;\n      if (w > .39) {\n        vec2 neighbor = w > .72 ? vec2(1, 0) : vec2(0, 1);\n        vec2 D = off + neighbor + .18 + .64 * atlas(uv + neighbor) - A;\n        float b = length(a - sat(dot(a, D) / dot(D, D)) * D);\n        s += .27 * bell(b * 72.) * (.43 + .48 * twinkle);\n      }\n    }\n  return s;\n}\nvoid main() {\n  if (P.y < .02)\n    discard;\n  vec3 N = safeNorm(cross(dFdx(W), dFdy(W)));\n  float fres = pow(1. - abs(dot(N, normalize(cameraPosition - W))), 2.);\n  float x = abs(coord.x), f = coord.y, t = uTime;\n  vec2 u = vec2(coord.x * 5.34, f * (4.5 - 3.39 * x) + x * 2.65);\n  vec2 warp = vec2(fbm(u * .84 + .21 * t), fbm(u * 1.63 - .37 * t));\n  float n = fbm(u * 2.13 + warp * 1.91 - vec2(.19, t * .53));\n  float caustic = pow(ridges(u * 3.36 + warp * 3.7 - vec2(t * .21, t * .72)), 7.);\n  float st = constellations(u * 1.22);\n  float dust = hash(floor(u * 26.78));\n  vec2 d = fract(u * 26.78) - .5;\n  st += step(.958, dust) * inv(.0, .48, length(d)) * 1.62;\n  vec3 deep = vec3(.001, .009, .106), blue = vec3(.008, .172, .702), pearl = vec3(.59, 1.76, 2.4);\n  float bands = min(f, 1. - f) * max(.13, 1. - .94 * x);\n  float rim = 1.47 * exp(-124. * bands) + .47 * exp(-34. * bands);\n  float muscle = sin(x * 24. + f * 2.1 + n) * .34 + .59;\n  float seam = x - (.128 + .072 * sin(3.1 * f) + .053 * f);\n  float vein = bell(seam * 133.) + .15 * bell(seam * 61.);\n  float foil = bell((seam - .026) * 244.);\n  float quill = fract(17. * pow(x, 1.14) + sin(x * 2.14 - f * 1.09) * .81);\n  float rays = exp(-min(quill, 1. - quill) * 13.) * smoothstep(.28, .98, x) * smoothstep(.042, .85, f);\n  float center = bell(x * 8.);\n  vec3 c = mix(deep, blue, smoothstep(.3, .91, n) * (.49 + .39 * muscle));\n  c += blue * (caustic * .33 + .27 * center * muscle);\n  c += pearl * (.086 * fres + rim + st * .78 + .22 * rays);\n  c += vec3(2.7, 1.26, .136) * (vein + .54 * foil) * (.33 + .79 * sin(PI * f));\n  c += vec3(.88, 1.89, 2.24) * bell((P.y - .086) * 7.);\n  gl_FragColor = vec4(glow(c), sat(.78 + .31 * rim + .11 * n + .21 * fres));\n}\n",
	"mantle.vert": "#include \"swim\"\nvarying vec3 P, W;\nvarying vec2 coord;\nvoid main() {\n  float x = 2. * uv.x - 1., s = uv.y;\n  P = wingPos(x, s);\n  W = (modelMatrix * vec4(P, 1.)).xyz;\n  coord = vec2(x, s);\n  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);\n}\n",
	"motion.frag": "varying vec2 uvP;\nvarying vec3 vCol, vLocal;\nvarying vec4 vData;\nuniform float mode;\nvoid main() {\n  vec2 p = uvP;\n  float d = length(p), age = vData.z, alpha = 1.;\n  vec3 c = vCol;\n  if (mode == 2.) {\n    float n = fbm(p * 1.5 + vData.xy * 71. + vec2(-age * .58, age * .94));\n    float w = inv(.05, .89, d + .59 * (n - .5));\n    alpha = pow(w, 1.4) * (.13 + .3 * n) * vData.w * inv(.06, .97, age) * min(1., uGain);\n    c *= .43 + 1.1 * n;\n  } else if (mode == 3.) {\n    vec3 n = safeNorm(cross(dFdx(vLocal), dFdy(vLocal)));\n    float tint = fbm(p * 3. + vData.xy * 6.);\n    float a = max(.0, dot(n, keyLight()));\n    c = (vec3(.017, .021, .031) + c * (.021 + .45 * inv(.02, .5, age))) * (.51 + a * 1.81) *\n        (.3 + 1.28 * tint);\n    c += vCol * pow(max(.0, dot(n, normalize(vec3(-.65, -.65, .05)))), 3.) * .76;\n    c *= uGain * vData.w;\n  } else if (mode == 4. || mode == 5.) {\n    vec3 n = safeNorm(cross(dFdx(vLocal), dFdy(vLocal)));\n    if (mode == 4.) {\n      if (length(vec2(p.x, p.y * .91 + .06 * (1. - p.x * p.x))) > 1.)\n        discard;\n      c *= .48 + .79 * smoothstep(-.82, .97, p.y) + .16 * sin(p.x * 9.);\n    }\n    c *= (.46 + .58 * abs(dot(n, keyLight())) + .39 * abs(n.z)) * vData.w;\n    c += vCol * .51 * inv(.21, .53, age);\n  } else if (mode == 1.)\n    c *= inv(.0, .97, abs(p.x)) * inv(.25, 1., abs(p.y)) * 2.63;\n  else if (mode == 6.)\n    c *= (.45 * inv(.58, .95, d) + 2.61 * inv(.03, .65, length(p + vec2(.16, -.25))));\n  else if (mode == 7.) {\n    c *= exp(-4. * d) + 1.49 * exp(-abs(p.x) * 39. - 4.7 * abs(p.y)) +\n         1.1 * exp(-abs(p.y) * 44. - 4. * abs(p.x));\n  } else\n    c *= inv(.04, .92, d) * 1.9;\n  gl_FragColor = vec4(c, alpha);\n}\n",
	"motion.vert": "attribute vec4 seed, birth, drift, physics;\nattribute vec3 pigment;\nuniform float mode;\nvarying vec2 uvP;\nvarying vec3 vCol, vLocal;\nvarying vec4 vData;\nvoid main() {\n  float t = uTime - birth.w, age = t / physics.x;\n  if (t < 0. || age >= 1.) {\n    gl_Position = vec4(2., 2., 2., 1.);\n    return;\n  }\n  float rad = drift.w, drag = physics.z, g = physics.y, fade = inv(.58, 1., age) * smoothstep(0., .009, t);\n  vec3 vel = drift.xyz;\n  float d = drag > .001 ? (1. - exp(-drag * t)) / drag : t;\n  vec3 p = birth.xyz + vel * d;\n  p.y = birth.y + vel.y * t - .5 * g * t * t;\n  vel.xz *= exp(-drag * t);\n  vel.y -= g * t;\n  if (g > 0. && p.y < rad * .44) {\n    float contact = (drift.y + sqrt(max(.0, drift.y * drift.y + 2. * g * max(.0, birth.y - rad * .44)))) / g;\n    float dt = max(0., t - contact), rebound = (g * contact - drift.y) * (.16 + .23 * seed.w);\n    float floorTravel = drag > .001 ? (1. - exp(-drag * contact)) / drag : contact;\n    p.xz -= drift.xz * max(0., d - floorTravel) * .65;\n    p.y = rad * .44 + max(0., dt * (rebound - .5 * dt * g));\n    vel.y = max(0., rebound - g * dt);\n    if (mode == 6.)\n      fade *= inv(.0, .08, dt);\n  }\n  vec3 c = pigment;\n  vec3 dir = normalize(seed.xyz * 2. - 1. + .0001);\n  vec4 mv;\n  uvP = position.xy;\n  if (mode == 3.) {\n    vec3 q = position * (.74 + .44 * hash(position.xy + position.z + seed.wx));\n    q *= vec3(1.06, .41 + seed.w * .72, .83 + seed.x * .45);\n    q = around(q, dir, seed.y * TAU + d * (3. + seed.x * 9.));\n    p += q * rad * pow(fade, .4);\n    uvP = vec2(position.x + position.y * .71, position.z + position.y * .36);\n    mv = modelViewMatrix * vec4(p, 1.);\n  } else if (mode == 4. || mode == 5.) {\n    p.xz += vec2(sin(6. * t + seed.x * 23.), cos(7.6 * t + seed.z * 24.)) * .22 * smoothstep(.0, .28, t);\n    vec3 q = position;\n    if (mode == 4.) {\n      q.x *= mix(.36, .79, sqrt(max(0., 1. - q.y * q.y)));\n      q.z += q.x * q.x * .64 - .32 * q.y * q.y + .1 * sin(t * 9. + seed.y * 33.) * q.y;\n    } else\n      q.z = abs(q.x * .64 + q.y * .24) * .42;\n    q *= vec3(.82 + seed.y * .33, 1., 1.);\n    q = around(q, dir, seed.x * TAU + t * (3.2 + seed.w * 7.2));\n    p += q * rad * sqrt(fade);\n    mv = modelViewMatrix * vec4(p, 1.);\n  } else {\n    mv = modelViewMatrix * vec4(p, 1.);\n    vec2 f = normalize((modelViewMatrix * vec4(vel, 0.)).xy + .0001);\n    vec2 side = vec2(-f.y, f.x);\n    float streak = 1.;\n    if (mode == 1. || mode == 6.)\n      streak += min(24., length(vel) * physics.w) * inv(.08, .8, age);\n    if (mode == 2.) {\n      rad *= .18 + 1.25 * sqrt(age);\n      fade *= smoothstep(0., .14, age);\n      f = vec2(0, 1);\n      side = vec2(1, 0);\n    }\n    if (mode == 7.) {\n      f = vec2(0, 1);\n      side = vec2(1, 0);\n    }\n    mv.xy += (side * position.x + f * position.y * streak) * rad * sizeOf(modelMatrix);\n    c *= mode == 2. ? 1. : fade * (.78 + .32 * sin(t * 33. + seed.y * 45.));\n  }\n  vCol = glow(c);\n  vLocal = p;\n  vData = vec4(seed.x, seed.z, age, fade);\n  gl_Position = projectionMatrix * mv;\n}\n",
	"needle.frag": "varying vec3 burst;\nvoid main() {\n  float k = burst.z * inv(.0, 1., abs(burst.y)) * inv(.05, .97, burst.x);\n  gl_FragColor = vec4(glow(vec3(.64, 1.31, .11) * k), 1.);\n}\n",
	"needle.vert": "attribute vec4 seed;\nuniform vec3 from;\nuniform float start;\nvarying vec3 burst;\nvoid main() {\n  float s = uv.x, w = 2. * uv.y - 1., h = uTime - start;\n  float a = seed.z * TAU;\n  float r = (.61 + seed.x * 1.41) * ease(h * 7.) * s;\n  vec3 P = from + vec3(r * cos(a), s * (2.3 + seed.y * 5.76) * ease((h + .031) * 10.), r * sin(a));\n  vec4 mv = modelViewMatrix * vec4(P, 1.);\n  mv.x += w * (.08 + .41 * seed.y) * (1. - s * .93) * sizeOf(modelMatrix);\n  burst = vec3(s, w, gate(-.03, .014, .061, .234 + seed.x * .06, h));\n  gl_Position = projectionMatrix * mv;\n}\n",
	"noise": "float hash(vec2 p) {\n  uvec2 k = uvec2(ivec2(floor(p * 4096.0)));\n  uint h = k.x * 0xf2b31569u + k.y * 0x83d7b945u + 0x8fa37421u;\n  h = (h ^ (h >> 13u)) * 0xd4c1a2c7u;\n  h = (h ^ (h >> 17u)) * 0x97eb652du;\n  return float((h ^ (h >> 16u)) & 0xffffffu) / 16777216.0;\n}\n\nfloat noise2(vec2 p) {\n  vec2 i = floor(p);\n  vec2 f = smoothstep(0.0, 1.0, fract(p));\n  float a = mix(hash(i), hash(i + vec2(1, 0)), f.x);\n  float b = mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x);\n  return mix(a, b, f.y);\n}\n\nfloat fbm(vec2 p) {\n  const mat2 twist = mat2(1.62, 1.24, -1.24, 1.62);\n  float v = 0.52 * noise2(p);\n  p = twist * p + 15.4;\n  v += 0.26 * noise2(p);\n  p = twist * p + 19.3;\n  v += 0.14 * noise2(p);\n  return v + 0.08 * noise2(twist * p + 75.4);\n}\n",
	"plane.vert": "varying vec2 vP;\nvoid main() {\n  vP = position.xy;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);\n}\n",
	"plasma.frag": "varying vec4 charge;\nuniform float stage;\nvoid main() {\n  float f = inv(.03, 1., abs(charge.x)) * (.8 + 1.65 * bell(charge.x * 4.2));\n  float v = charge.y * charge.z * f;\n  vec3 c = stage < .5 ? vec3(.11, .34, 1.47) : vec3(.056, .46, 1.37);\n  gl_FragColor = vec4(glow(v * (c + v * .117)), 1.);\n}\n",
	"plume.frag": "varying vec2 p;\nvarying float weight;\nvoid main() {\n  float f = fbm(p * vec2(2.2, 1.94) - vec2(uTime * 4.6, .0));\n  float e = inv(.1, 1., abs(p.y)) * weight * pow(f, 2.) * inv(.2, 1., p.x);\n  gl_FragColor = vec4(glow(vec3(.92, .187, 1.69) * e * 2.63), 1.);\n}\n",
	"plume.vert": "attribute vec4 seed;\nattribute float ribbon;\nvarying vec2 p;\nvarying float weight;\nvoid main() {\n  float s = uv.x, w = 2. * uv.y - 1., dt = uTime - uHit - .073 * seed.z;\n  float r = ease(dt * 2.8), a = seed.w * TAU + s * 1.91 + dt * 1.27;\n  float width = (.241 + .67 * seed.x) * (1. - s) * (.43 + .64 * r);\n  float extent = .21 + seed.y * (.52 + 2.8 * s) * r;\n  vec3 pt =\n      vec3(cos(a) * extent, s * max(.0, 5.1 - 3.8 * max(.0, dt)) * r * (.21 + seed.x * 1.1), sin(a) * extent);\n  pt += vec3(-sin(a), .14, cos(a)) * width * w;\n  weight = gate(-.09, .041, .14, .63 + .41 * seed.z, dt);\n  p = vec2(s, w);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(pt, 1.);\n}\n",
	"pool.frag": "varying vec2 vP;\nvoid main() {\n  float t = uTime, h = t - uHit, r = length(vP);\n  vec2 p = vec2(vP.x, -vP.y);\n  float n = fbm(2.04 * p - t * .69);\n  float ripples = fbm(p * 6.81 + 4. * n - t);\n  float a = r + .54 * (n - .5);\n  float pre = gate(-.41, .0, .63, 1.74, t);\n  float entering = gate(-.42, -.19, .67, 1.99, h);\n  float outer = 1.69 + 5.47 * (1. - pow(1. - sat(h / 1.76), 2.14));\n  float ring = a - outer;\n  float crest = bell(2.9 * (ring + .31));\n  float froth = smoothstep(.39, .82, ripples + .18 * n);\n  float pool = entering * inv(.0, .38, ring);\n  float lobe = pow(.5 + .5 * cos(11. * a - 13. * t + 3. * n), 3.);\n  vec3 c = vec3(.003, .044, .19) * pool * (.22 + .79 * pow(ripples, 2.));\n  c += vec3(.037, .26, .86) * (pool * .41 + .06 * pre * inv(3.1, 6.7, r)) * froth * (.3 + .71 * lobe);\n  c += vec3(.23, .82, 1.49) * froth * crest * entering;\n  float back = length(p - vec2(-.67, .71)) + n * .31;\n  float early = bell((back - 3.36 - 1.16 * t) * 2.39) + .37 * bell((back - 2.73 - 1.3 * t) * 4.);\n  c += vec3(.37, .76, 1.21) * pre * early * pow(n + .6 * ripples, 4.) * .67;\n  c += vec3(.004, .1, .76) * inv(.0, 3.03, r) * gate(-.49, -.276, .11, 1.24, h) * (.69 + n);\n  gl_FragColor = vec4(glow(c), 1.);\n}\n",
	"pressure.frag": "varying vec2 vP;\nuniform float at, size, duration, style, amp;\nuniform vec3 paint;\nvoid main() {\n  float t = (uTime - at) / duration;\n  if (t < 0. || t >= 1.)\n    discard;\n  vec2 p = vP / size;\n  float r = length(p), k = 1. - pow(1. - t, 2.27);\n  vec2 dir = p / (r + .001);\n  float n = fbm(5. * p + dir * 1.5 - .52 * uTime);\n  float q = fbm(p * 18. + vec2(t, 3.4 * t) + 3.4 * n);\n  float z = r - k + .145 * (n - .54) * (.3 + .7 * k) + .047 * (q - .5);\n  float fade = smoothstep(0., .041, t) * inv(.09, 1., t);\n  float lace = pow(max(.001, q * .71 + n * .88), 2.6);\n  float edge = bell(z * 57.) + bell((z + .053) * 126.) * .46;\n  float body = bell((z + .044) * 12.) * .54 + .19 * bell((z + .12) * 5.);\n  float light = (edge * .72 + body) * lace * fade;\n  if (style == 1.)\n    light = fade * (edge * .57 + body + .51 * bell((z + .14) * 24.)) *\n            smoothstep(.29, .76, n * .53 + .71 * q) * mix(.41, 2.06, lace);\n  if (style == 2.)\n    light = fade * (bell((z + .02) * 12.) * lace + edge * .32) * .54;\n  gl_FragColor = vec4(glow((paint + .41 * light) * light * amp), 1.);\n}\n",
	"rift.vert": "#include \"forge\"\nattribute vec4 seed;\nattribute float indexNo;\nvarying vec3 Q, P;\nvarying vec4 args;\nvoid main() {\n  float h = uTime - uHit, dt = max(0., h);\n  float row = floor(indexNo / 20.);\n  float show = ease((h - .095 * seed.x) / .29) * inv(1.67, 2.42, h);\n  vec3 q = erode(position, seed);\n  Q = q + seed.xyz * 16.4;\n  float a = TAU * .05 * (indexNo + .27 * row + .104 * seed.x) + q.x * .154;\n  float r = 2.73 + row * 1.29 + q.z * (.643 + .276 * seed.y) + .21 * seed.z;\n  float y = (.42 + .33 * q.y + .42 * (q.z * .76 + .02) + .51 * seed.z - .38 * row);\n  y += .7 * bell((h - .3 - .087 * seed.x) * 4.);\n  P = vec3(cos(a) * r, y * show - .57, sin(a) * r);\n  args = vec4((1. - row * .7) * inv(.5, 2.47, h), q.z, 2., seed.w);\n  if (show < .001) {\n    gl_Position = vec4(2., 2., 2., 1.);\n    return;\n  }\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"scar.frag": "varying vec2 vP;\nvoid main() {\n  float t = uTime - uHit;\n  vec2 a = turn(-.648) * vec2(vP.x, -vP.y);\n  float n = fbm(vec2(a.x, 1.3) * 5.22);\n  float d = abs(a.y + .38 * (n - .5) + .046 * sin(a.x * 18.3));\n  float f = gate(-.056, .023, .32, 1.72, t) * inv(3.61, 7.21, abs(a.x));\n  float e = bell(d * 16.) * 1.73 + bell(d * 4.) * .35 + .0;\n  float hot = inv(.27, 1.57, t);\n  vec3 c = (vec3(1., .054, .016) * e + vec3(1., .4, .06) * e * e * n) * hot * hot;\n  gl_FragColor = vec4(glow(c), f * inv(.08, .83, d));\n}\n",
	"shared": "uniform float uTime, uGain, uHit;\nuniform vec3 uTint;\nconst float TAU = 6.28318530718;\nconst float PI = 3.14159265359;\nfloat sat(float x) {\n  return clamp(x, 0., 1.);\n}\nfloat inv(float a, float b, float x) {\n  return 1. - smoothstep(a, b, x);\n}\nfloat gate(float a, float b, float c, float d, float t) {\n  return smoothstep(a, b, t) * inv(c, d, t);\n}\nfloat bell(float x) {\n  return exp(-x * x);\n}\n#include \"noise\"\nmat2 turn(float a) {\n  float c = cos(a), s = sin(a);\n  return mat2(c, s, -s, c);\n}\nvec3 glow(vec3 c) {\n  return c * uGain * uTint;\n}\nvec3 gold(float e) {\n  return vec3(1., .126, .009) * e + vec3(1., .73, .32) * e * e * .21;\n}\n\nfloat ridges(vec2 p) {\n  return 1. - abs(fbm(p) * 2. - 1.);\n}\nfloat ease(float x) {\n  return 1. - pow(1. - sat(x), 3.);\n}\nvec3 safeNorm(vec3 d) {\n  return d * inversesqrt(max(dot(d, d), 1.e-8));\n}\nvec3 around(vec3 v, vec3 axis, float a) {\n  float co = cos(a);\n  return v * co + cross(axis, v) * sin(a) + axis * dot(axis, v) * (1. - co);\n}\nvec3 keyLight() {\n  return normalize(vec3(-.55, .78, -.33));\n}\nfloat sizeOf(mat4 m) {\n  return length(m[0].xyz);\n}\n",
	"slip.vert": "#include \"foldpath\"\nattribute vec4 seed;\nattribute float ribbon;\nvarying vec2 coord;\nvarying vec3 vGlow;\nvoid main() {\n  float i = floor(ribbon / 117.), phase = fract(uTime * 1.47 + seed.x), t = uTime - phase * .68;\n  vec3 P = glide(i, t);\n  P += (seed.yzw - .5) * (.27 + phase * 1.01);\n  P.y -= .72 * phase * phase;\n  float w = sin(PI * phase) * inv(.0, .47, uTime - landing(i));\n  vec4 mv = modelViewMatrix * vec4(P, 1.);\n  mv.xy += position.xy * (.018 + .071 * pow(seed.z, 4.)) * sizeOf(modelMatrix);\n  coord = position.xy * 2.;\n  vGlow = glow(w * vec3(2.84, 1.63, .46));\n  gl_Position = projectionMatrix * mv;\n}\n",
	"sparkle.frag": "varying vec2 vP;\nuniform float power, spike, angle;\nuniform vec3 hue;\nvoid main() {\n  vec2 p = turn(angle) * vP;\n  float d = length(p), f = .33 * exp(-5.5 * d) + 1.44 * exp(-18. * d) + 7. * exp(-83. * d);\n  vec2 q = turn(1.16) * p, r = turn(-.49) * p;\n  f += spike * (exp(-abs(p.y) * 246. - 5. * abs(p.x)) * 1.64 + .53 * exp(-abs(q.y) * 211. - 10. * abs(q.x)) +\n                .39 * exp(-abs(r.y) * 190. - 9. * abs(r.x)));\n  gl_FragColor = vec4(glow((hue + .11 * f) * f * power * inv(.64, 1., d)), 1.);\n}\n",
	"splash.frag": "varying vec4 coord;\nvarying vec3 W;\nvoid main() {\n  float s = coord.x, t = coord.y, h = coord.z;\n  if (coord.w <= 0.)\n    discard;\n  vec2 uv = vec2(s * 79., t * 5.6 - h * 7.);\n  float n = fbm(uv + 2.7 * fbm(uv * .82));\n  float z = fbm(uv * 3.82 + 1.76 * n);\n  float air = 1. - smoothstep(.83, 1.26, t + .63 * (.61 - n));\n  vec3 N = safeNorm(cross(dFdx(W), dFdy(W)));\n  float fres = pow(1. - abs(dot(normalize(cameraPosition - W), N)), 2.);\n  float opacity = smoothstep(.16, .673, n + .16 * z - .62 * t * t) * air;\n  float cap = smoothstep(.37, .89, n * .63 + t * .33 + .39 * z - .093);\n  float glint = smoothstep(.71, .91, n + .31 * z);\n  vec3 c = vec3(.001, .039, .31) * (.41 + n) + vec3(.023, .44, 1.18) * (.47 * fres + .84 * cap);\n  c += vec3(.49, 1.23, 1.85) * (glint + pow(t, 4.) * n + .22 * cap * z);\n  gl_FragColor = vec4(glow(c), opacity * coord.w);\n}\n",
	"splash.vert": "attribute float ribbon;\nattribute vec4 seed;\nvarying vec4 coord;\nvarying vec3 W;\nvoid main() {\n  float j = ribbon, dt = uTime - 2.293 - j * .086;\n  float s = uv.x, t = uv.y, a = s * TAU + .86 * j;\n  vec2 D = vec2(cos(a), sin(a));\n  float surge = gate(.0, .337, .378, .873, dt);\n  float n = fbm(D * 5.71 + j * 7.3), detail = fbm(D * 23.2 + j * 4.3 + t * 1.03);\n  float fins = pow(max(.0, sin(8. * a + 6.46 * n)), 4.);\n  float top = (.34 + .86 * n + 1.39 * fins + 1.48 * detail * detail) * (.85 + .21 * j);\n  float e = ease(dt * .987);\n  float radius = (.36 + j * .15 + e * (3.83 - .98 * j)) * t + e * 1.36;\n  radius += surge * (.22 * n + .69 * detail) + .21 * sin(9. * t - 4. * dt) * t;\n  float H = max(0., (2.47 * t - .98 * t * t) * top * surge + .46 * surge * (detail - .33) - .3 * dt);\n  vec3 p = vec3(D.x * radius, .025 + H, D.y * radius);\n  W = (modelMatrix * vec4(p, 1.)).xyz;\n  coord = vec4(s, t, dt, surge);\n  gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.);\n}\n",
	"stem.frag": "varying vec3 P, skin;\nvarying float role;\nvoid main() {\n  vec3 n = safeNorm(cross(dFdx(P), dFdy(P)));\n  float lighting = sat(dot(n, keyLight()));\n  float spec = pow(sat(dot(n, normalize(vec3(-.297, .926, .248)))), 17.);\n  vec2 uv = skin.xy;\n  float line = sin(uv.y * TAU * 8. + 4.1 * fbm(uv * 19. + skin.z));\n  float grain = fbm(uv * vec2(53., 21.) + skin.z);\n  float dull = .59 + .42 * line + .86 * grain;\n  vec3 c = mix(vec3(.009, .015, .004), vec3(.094, .241, .022), lighting) * dull;\n  c += vec3(.341, .453, .199) * spec * (.48 + .59 * grain);\n  c += vec3(.27, .824, .006) * smoothstep(.798, .966, grain + .18 * line) * .61;\n  if (role > .5) {\n    float l = pow(uv.x, 1.4);\n    c = mix(c, vec3(.39, .713, .051) * (.49 + lighting * .67) + vec3(1.24, 1.93, .39) * l,\n            smoothstep(.0, .62, uv.x));\n  }\n  gl_FragColor = vec4(glow(c), 1.);\n}\n",
	"stem.vert": "#include \"vine\"\nattribute vec4 seed;\nuniform vec3 blooms[8];\nattribute float ribbon;\nvarying vec3 P, skin;\nvarying float role;\nvoid main() {\n  float s = uv.x, angle = uv.y * TAU, j = ribbon;\n  vec3 center, F, U, V;\n  frameAt(s, center, F, U, V);\n  float d = diameter(s) * retreat(s);\n  float a = twist(s) + j * 1.256637;\n  float k = .296 * d;\n  float coil = .43 * d;\n  vec3 dir = cos(angle) * U + sin(angle) * V;\n  float activity = regrow(), a1 = (j - 5.) * .785398;\n  if (j >= 5. && j < 13.) {\n    float growth = smoothstep(.58, 1., s);\n    k = .136 * d + .089 * growth * activity;\n    coil = .72 * d * (1. - growth);\n    a = -a + s * 12.21 + seed.y * TAU;\n    vec3 target = blooms[int(j) - 5] - tip;\n    center += activity * growth *\n              (target + vec3(.4 * sin(s * 21. + a1), .12 * cos(s * 24. + a1), .14 * sin(s * 13. + a1)) *\n                            (1. - growth));\n  } else if (j >= 13.) {\n    float q = s;\n    s = .053 + .116 * (j - 13.) + .224 * q;\n    frameAt(s, center, F, U, V);\n    float w = seed.x * TAU;\n    d = diameter(s) * retreat(s);\n    k = .062 * d * (1. - q * q);\n    coil = .43 * d;\n    a = w + 2.4 * q;\n    float theta = 2.19 * PI * q;\n    center += d * ((U * cos(w) + V * sin(w)) * (1.24 * q + .72 * sin(theta)) - .63 * (1. - cos(theta)) * F);\n    dir = cos(angle) * U + sin(angle) * V;\n  }\n  float corrugate = 1. + .071 * sin(angle * 5. + s * 21.) + .063 * cos(angle * 2. + s * 43.);\n  P = center + coil * (cos(a) * U + sin(a) * V) + dir * k * corrugate;\n  skin = vec3(s, angle / TAU, seed.y);\n  role = 0.;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"stream.frag": "varying vec3 data;\nvarying float depth;\nvoid main() {\n  if (depth < .02)\n    discard;\n  float w = abs(data.y), s = data.x;\n  vec3 c = vec3(.029, .346, .967) + vec3(.59, 1.52, 1.76) * pow(w, 5.);\n  float alpha = .91;\n  if (data.z > .5) {\n    if (data.z < 2.5)\n      c = vec3(3.01, 1.63, .393);\n    else\n      c = vec3(.34, 1.64, 3.81);\n    alpha = inv(.0, 1., w) * inv(.53, 1., s) * smoothstep(.0, .069, s);\n  }\n  gl_FragColor = vec4(glow(c), alpha);\n}\n",
	"stream.vert": "#include \"swim\"\nattribute float ribbon;\nattribute vec4 seed;\nvarying vec3 data;\nvarying float depth;\nvoid main() {\n  float s = uv.x, w = 2. * uv.y - 1., j = ribbon;\n  float d = -1.71 - 6.87 * s;\n  float width = (.43 * exp(-6. * s) + .092) * (1. - .91 * s);\n  float x = 0., y = .11 + sin(7. * s + uTime * 7.3) * .069;\n  if (j > .5) {\n    float side = mod(j, 2.) < 1. ? 1. : -1.;\n    bool goldThread = j < 2.5;\n    float reach = goldThread ? 5.78 : 4.21 + seed.y * 2.89;\n    d = .88 - s * reach;\n    width = (goldThread ? .043 : .021) * (1. - s * s);\n    x = side * (.97 + .42 * s + .18 * sin(s * 5.41 + uTime * 3.6 + seed.y)) * (goldThread ? 1. : .19);\n    y = goldThread ? .34 + .54 * sin(uTime * 4.31 - 3. * s) * s : .34 * sin(s * 4.21 + seed.x + uTime * 3.77);\n  }\n  vec3 pt = along(d, x + width * w, y + .059 * (1. - w * w) * (1. - s));\n  depth = pt.y;\n  data = vec3(s, w, j);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(pt, 1.);\n}\n",
	"swim": "uniform vec3 centers[65], sides[65], ups[65];\nvec3 along(float d, float x, float y) {\n  float q = clamp(16. - d / .1875, 0., 63.999);\n  int i = int(q);\n  vec3 c = mix(centers[i], centers[i + 1], fract(q));\n  vec3 right = mix(sides[i], sides[i + 1], fract(q));\n  vec3 up = mix(ups[i], ups[i + 1], fract(q));\n  return c + x * right + y * up;\n}\nfloat shoulder(float x) {\n  return 2.04 - 3.48 * pow(x, 1.27) - .22 * smoothstep(.72, .98, x);\n}\nfloat edge(float x) {\n  return shoulder(x) - max(.059, 4.49 - 1.96 * sqrt(x) - 2.53 * pow(x, .91));\n}\nfloat beat(float x, float d) {\n  float phase = 5.17 * uTime - 2.34 * x + d * .66 + 1.99;\n  float rise = 1.93 * pow(x, 1.67) * sin(phase) + .26 * x * cos(phase * 2.34 - d);\n  return mix(rise, 2.43 * x * x, smoothstep(1.964, 2.44, uTime));\n}\nvec3 wingPos(float sx, float f) {\n  float x = abs(sx), d = mix(shoulder(x), edge(x), f);\n  float belly = .69 * exp(-x * 4.73) * pow(max(.0, sin(PI * f)), .73);\n  float y = beat(x, d) + belly + .171 * (1. - x) * sin(PI * f);\n  return along(d, 5.34 * sx, y);\n}\n",
	"thorn.vert": "#include \"vine\"\nattribute vec4 seed;\nattribute float ribbon;\nvarying vec3 P, skin;\nvarying float role;\nvoid main() {\n  float s = .019 + .955 * (ribbon + seed.y) / 152., q = uv.x, w = uv.y * TAU;\n  vec3 center, F, U, V;\n  frameAt(s, center, F, U, V);\n  float d = diameter(s) * retreat(s), a = floor(seed.z * 5.) * 1.256637 + twist(s);\n  vec3 normalD = cos(a) * U + sin(a) * V, side = cross(normalD, F);\n  float size = .29 + .76 * seed.x * seed.x;\n  float len = size * d;\n  float radius = .272 * len * (1. - q) * (1. - .26 * sin(PI * q));\n  P = center + normalD * (.61 * d + len * (q - .175 * q * q)) + F * len * q * q * .55;\n  P += radius * (F * cos(w) + side * sin(w));\n  skin = vec3(q, w / TAU, seed.x);\n  role = 1.;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"thread.frag": "varying vec3 phase;\nvoid main() {\n  float n = fbm(phase.xy * vec2(9., 4.) - 2.34 * uTime);\n  float f = abs(phase.y);\n  vec3 c = vec3(1., .006, .021) * (.089 + .64 * n * n + .71 * pow(f, 4.));\n  c += vec3(.67, .012, .005) * bell((f - .85) * 21.) +\n       .19 * vec3(1., .07, .009) * bell((f - .34 + .13 * n) * 42.);\n  gl_FragColor = vec4(glow(c), phase.z * inv(.7, 1., f) * smoothstep(.19, .44, n) * sin(phase.x * PI));\n}\n",
	"thread.vert": "attribute vec4 seed;\nattribute float ribbon;\nvarying vec3 phase;\nvoid main() {\n  float t = uTime - uHit - seed.x * .074, s = uv.x, w = uv.y * 2. - 1.,\n        a = floor(ribbon / 3.) * .69813 + seed.z * .27;\n  float l = ease((t + .015) / (.65 + seed.z * .44));\n  float rad = l * (.36 + s * (5.2 + 4.1 * seed.w));\n  float b = sin(4.84 * rad / 3. - t * 2. + seed.x * TAU);\n  float theta = a + b * .062 + .1 * cos(seed.z * 5. + t);\n  float width = (.036 + seed.y * .233) * sin(s * PI) * w;\n  vec3 P = vec3(cos(theta) * rad, .19 + .43 * s + abs(sin(rad * 1.23 + seed.w * 4. - t)) * (.23 + 1.42 * s),\n                sin(theta) * rad);\n  P += width * vec3(-sin(theta), sin(t * 5.6 + rad * 2.1), cos(theta));\n  phase = vec3(s, w, gate(-.035, .13, .48 + seed.x * .2, 1.14 + seed.z * .67, t));\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"veil.frag": "varying vec2 coord;\nvarying float height;\nvoid main() {\n  if (height < .01)\n    discard;\n  float n = fbm(coord * vec2(26., 4.) - vec2(.0, uTime * 6.73));\n  float mask = smoothstep(.491, .84, n) * inv(.1, .97, coord.y) * sin(PI * coord.x);\n  gl_FragColor = vec4(glow(vec3(.43, .88, 1.26) * mask), 1.);\n}\n",
	"veil.vert": "#include \"swim\"\nattribute float ribbon;\nvarying vec2 coord;\nvarying float height;\nvoid main() {\n  float s = uv.x, t = uv.y, dt = uTime;\n  vec3 P = wingPos((.65 + .344 * s) * (ribbon * 2. - 1.), .83);\n  P.x += (ribbon * 2. - 1.) * (.37 + .5 * sin(s * 9. + dt * 4.)) * t;\n  P.y -= (.26 + .74 * s) * 2.49 * t;\n  P.z += t * (.41 + .61 * s);\n  height = P.y;\n  coord = vec2(s, t);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.);\n}\n",
	"vine": "uniform vec3 base, tip, hump, bend, lift, elbow;\nvec3 spine(float s) {\n  if (s < .5) {\n    float t = 2. * s, q = 1. - t;\n    return base * q * q * q + lift * 3. * t * q * q + hump * 3. * t * t * q + bend * t * t * t;\n  }\n  float t = 2. * s - 1., q = 1. - t;\n  vec3 bridge = bend + (bend - hump) * .53;\n  vec3 control = elbow + smoothstep(1.71, 2.43, uTime) * vec3(2.41, .01, .0);\n  return bend * q * q * q + bridge * 3. * t * q * q + control * 3. * t * t * q + tip * t * t * t;\n}\nvoid frameAt(float s, out vec3 P, out vec3 F, out vec3 U, out vec3 V) {\n  P = spine(s);\n  F = safeNorm(spine(s + .002) - spine(s - .002));\n  U = safeNorm(cross(vec3(.0, .0, 1.), F));\n  V = cross(F, U);\n}\nfloat twist(float s) {\n  return s * 18.51 - uTime * 4.24 + sin(5.16 * s + uTime * 3.28) * .7;\n}\nfloat diameter(float s) {\n  return (.91 - .49 * s) * (1. - .84 * smoothstep(.81, 1., s));\n}\nfloat regrow() {\n  return gate(1.76, 2.39, 3.32, 4.21, uTime);\n}\nfloat retreat(float s) {\n  return 1. - smoothstep(1.1, 1.37, s + 1.51 * smoothstep(3.35, 4.75, uTime));\n}\n",
	"whorl.frag": "varying vec2 p;\nvarying float strength;\nvoid main() {\n  float f = sin(PI * p.x) * strength * inv(.0, 1., abs(p.y));\n  float n = fbm(4.3 * p + uTime);\n  gl_FragColor = vec4(glow(vec3(.78, .283, .087) * pow(n, 2.) * f), 1.);\n}\n",
	"whorl.vert": "attribute vec4 seed;\nattribute float ribbon;\nvarying vec2 p;\nvarying float strength;\nvoid main() {\n  float t = uTime, s = uv.x, w = 2. * uv.y - 1.,\n        a = seed.x * TAU + t * (.6 + seed.z * .7) + s * (.61 + seed.w * 2.);\n  float r = 2.77 + .7 * seed.w + .16 * sin(a * 5. + seed.z) + w * (.056 + .21 * seed.z);\n  vec3 q = vec3(cos(a) * r, .072 + .34 * seed.y + pow(s, 2.) * seed.z, sin(a) * r);\n  q.y += sin(PI * s) * w * .18;\n  p = vec2(s, w);\n  strength = (.41 + .56 * seed.x) * inv(1.625, 1.9 + seed.x * .54, t);\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.);\n}\n",
	"wind.frag": "varying vec3 values;\nvoid main() {\n  float s = values.x, w = values.y;\n  float n = fbm(values.xy * vec2(11., 2.1) - uTime * 4.);\n  gl_FragColor =\n      vec4(glow(vec3(.49, .862, .036) * n * n * sin(PI * s) * values.z * inv(.08, 1., abs(w))), 1.);\n}\n",
	"wind.vert": "#include \"vine\"\nattribute vec4 seed;\nattribute float ribbon;\nvarying vec3 values;\nvoid main() {\n  float s = uv.x, w = 2. * uv.y - 1., t = uTime;\n  vec3 P, F, U, V;\n  frameAt(s, P, F, U, V);\n  float ang = 3. * s + seed.w * TAU + t * 3.41;\n  float h = min(min(abs(t - .75), abs(t - 1.25)), abs(t - 1.667));\n  float d = .34 + .43 * s + .61 * seed.z;\n  P += d * (U * cos(ang) + V * sin(ang));\n  P.y += bell((h - .121) * 4.) * s * 1.2;\n  vec4 mv = modelViewMatrix * vec4(P, 1.);\n  mv.xy += vec2(.14, 1.) * (.022 + seed.x * .093) * sizeOf(modelMatrix) * w;\n  values = vec3(s, w, retreat(s) * (.103 + .52 * bell(h * 6.)));\n  gl_Position = projectionMatrix * mv;\n}\n"
};

// source/fx/core.mjs
const tau = Math.PI * 2;
const clamp = (x) => Math.min(1, Math.max(0, x));
const step = (a, b, x) => {
	const f = clamp((x - a) / (b - a));
	return f * f * (3 - 2 * f);
};
const env = (a, b, c, d, x) => step(a, b, x) * (1 - step(c, d, x));
const pulse = (t, w) => Math.exp(-(t * t) / (w * w));
function random(seed) {
	let s = seed | 0;
	return () => {
		s = Math.imul(1664525, s) + 0x3c6ef35f >>> 0;
		return s / 4294967296;
	};
}
const v = (...a) => new T.Vector3(...a);
function attribute(geo, name, arr, n = 3, instanced = false) {
	geo.setAttribute(name, new (instanced ? T.InstancedBufferAttribute : T.BufferAttribute)(new Float32Array(arr), n));
}
function instances(base, count, rng) {
	const geo = new T.InstancedBufferGeometry();
	geo.index = base.index;
	for (const [name, attr] of Object.entries(base.attributes)) geo.setAttribute(name, attr);
	geo.instanceCount = count;
	attribute(geo, "seed", Array.from({ length: count * 4 }, rng), 4, true);
	return geo;
}
const include = (source) => source.replace(/#include "([\w.-]+)"/g, (_, key) => include(shaders_default[key]));
const shared = include(shaders_default.shared) + "\n";
const shader = (name) => shared + include(shaders_default[name]);
function kit(name, opt, spec) {
	const root = new T.Group(), rng = random(opt.seed ?? 42), trash = /* @__PURE__ */ new Set();
	root.name = name;
	let time = 0;
	const uniform = (value) => ({ value });
	const uni = {
		uTime: uniform(0),
		uHit: uniform(spec.hit),
		uGain: uniform(opt.intensity ?? 1),
		uTint: uniform(new T.Color(opt.tint ?? 0xffffff)),
		uHue: uniform(v(...spec.color))
	};
	function draw(geo, vert, frag, extras = {}, mode = "add", order = 0, parent = root) {
		const uniforms = { ...uni };
		for (const key in extras) uniforms[key] = uniform(extras[key]);
		const mat = new T.ShaderMaterial({
			vertexShader: shader(vert),
			fragmentShader: shader(frag),
			uniforms,
			side: T.DoubleSide,
			transparent: mode !== "solid",
			depthWrite: mode === "solid" || mode === "glass",
			blending: mode === "add" ? T.AdditiveBlending : T.NormalBlending,
			forceSinglePass: true,
			toneMapped: false
		});
		mat.name = name + " " + frag;
		const obj = new T.Mesh(geo, mat);
		obj.frustumCulled = false;
		obj.renderOrder = order;
		obj.name = mat.name;
		obj.u = uniforms;
		parent.add(obj);
		trash.add(mat);
		trash.add(geo);
		return obj;
	}
	const lights = Array.from({ length: 6 }, () => ({
		p: new T.Vector4(),
		c: v()
	}));
	const lamp = (i, x, y, z, r, c, amp = 1) => {
		const a = lights[i];
		a.p.set(x, y, z, r);
		if (Array.isArray(c)) a.c.set(...c);
		else a.c.copy(c ?? uni.uHue.value);
		const tint = uni.uTint.value;
		a.c.multiplyScalar(amp * uni.uGain.value);
		a.c.x *= tint.r;
		a.c.y *= tint.g;
		a.c.z *= tint.b;
	};
	const flash = (hue = [
		1,
		.78,
		.39
	], spike = 1, angle = 0, parent = root) => {
		const m = draw(new T.PlaneGeometry(2, 2), "facing.vert", "sparkle.frag", {
			power: 0,
			spike,
			angle,
			hue: v(...hue)
		}, "add", 18, parent);
		m.material.depthTest = false;
		return (x, y, z, amplitude, radius) => {
			m.visible = amplitude > 1e-4;
			if (m.visible) {
				m.position.set(x, y, z);
				m.scale.setScalar(radius);
				m.u.power.value = amplitude;
			}
		};
	};
	const fx = {
		root,
		uni,
		draw,
		flash,
		lights,
		lamp,
		rng,
		spec,
		light: 0,
		get time() {
			return time;
		},
		seek(t) {
			time = Math.min(5, Math.max(0, t));
			uni.uTime.value = time;
			root.visible = time > 0 && time < 5;
			for (const light of lights) light.c.setScalar(0);
			fx.light = fx.animate(time, time - spec.hit) * uni.uGain.value;
			return fx;
		},
		update(dt) {
			return fx.seek(time + dt);
		},
		dispose() {
			root.removeFromParent();
			trash.forEach((o) => o.dispose());
			root.clear();
			trash.clear();
		}
	};
	root.scale.setScalar(opt.scale ?? 1);
	return fx;
}

// source/fx/emitter.mjs
function particles(fx) {
	const batches = {}, rand = fx.rng;
	function emit(style, t, point, velocity, rad, life, color, gravity = 13, drag = .68, stretch = 1) {
		const b = batches[style] ??= {
			birth: [],
			drift: [],
			physics: [],
			pigment: []
		};
		b.birth.push(...point, t);
		b.drift.push(...velocity, rad);
		b.physics.push(life, gravity, drag, stretch);
		b.pigment.push(...color);
	}
	function fan(t, p, style, count, opts = {}) {
		const { speed = 6, height = 6, life = 1, delay = .16, r = .026, color = fx.spec.color, gravity = 13, drag = .85, aim = 0, spread = tau, stretch = 1, lift = 0, rim = 0, alternate = null, bias = [
			0,
			0,
			0
		] } = opts;
		for (let i = 0; i < count; i++) {
			const a = aim + (rand() - .5) * spread, s = (.22 + .83 * rand()) * speed, q = rand(), k = rand();
			const c = (alternate && rand() > .5 ? alternate : color).map((x) => x * (.52 + .98 * rand()));
			const d = rim * (.82 + .35 * rand());
			emit(style, t + rand() * delay, [
				p[0] + Math.cos(a) * d,
				p[1] + lift * rand(),
				p[2] + Math.sin(a) * d
			], [
				Math.cos(a) * s + bias[0],
				(.14 + q * .95) * height + bias[1],
				Math.sin(a) * s + bias[2]
			], r * (.24 + .91 * k * k), life * (.44 + .72 * rand()), c, gravity, drag, stretch);
		}
	}
	function finish() {
		for (const [style, b] of Object.entries(batches)) {
			const geom = style === "rock" ? new T.DodecahedronGeometry(1, 0) : style === "petal" || style === "paper" ? new T.PlaneGeometry(2, 2, 5, 4) : new T.PlaneGeometry(2, 2);
			const geo = instances(geom, b.birth.length / 4, rand);
			for (const [name, arr] of Object.entries(b)) attribute(geo, name, arr, name === "pigment" ? 3 : 4, true);
			const type = [
				"star",
				"spark",
				"mist",
				"rock",
				"petal",
				"paper",
				"foam",
				"glitter"
			].indexOf(style);
			if (type < 0) throw Error("Unknown particle type " + style);
			fx.draw(geo, "motion.vert", "motion.frag", { mode: type }, type === 2 ? "alpha" : type >= 3 && type <= 5 ? "glass" : "add", type === 2 ? 3 : type >= 3 && type <= 5 ? 6 : 13);
		}
	}
	return {
		emit,
		fan,
		finish
	};
}
function strips(fx, count, slices, rows, vert, frag, extras = {}, mode = "add", layer = 10) {
	const g = instances(new T.PlaneGeometry(1, 1, slices, rows), count, fx.rng);
	attribute(g, "ribbon", Array.from({ length: count }, (_, i) => i), 1, true);
	return fx.draw(g, vert, frag, extras, mode, layer);
}
function decal(fx, size, x, z, frag, values = {}, mode = "add", order = -3, height = .035) {
	const m = fx.draw(new T.PlaneGeometry(size, size), "plane.vert", frag, values, mode, order);
	m.rotation.x = -Math.PI * .5;
	m.position.set(x, height, z);
	return m;
}
function pressure(fx, x, z, at, size, duration, hue, style = 0, amp = 1) {
	return decal(fx, size * 2.8, x, z, "pressure.frag", {
		at,
		size,
		duration,
		paint: v(...hue),
		style,
		amp
	}, "add", 1, .058);
}

// source/fx/silk.mjs
function silk(fx) {
	const { rng: r, flash, lamp } = fx, h = fx.spec.hit;
	const { fan, emit, finish } = particles(fx);
	const red = [
		1,
		.063,
		.014
	], ember = [
		2.83,
		.39,
		.035
	], peach = [
		4,
		2,
		.64
	];
	for (let i = 0; i < 3; i++) {
		strips(fx, 1, 186, 14, "brush.vert", "brush.frag", {
			part: i,
			layer: 0
		}, "alpha", 4);
		strips(fx, 23, 159, 2, "brush.vert", "brush.frag", {
			part: i,
			layer: 1
		}, "add", 9);
	}
	strips(fx, 27, 96, 4, "thread.vert", "thread.frag", {}, "alpha", 9);
	decal(fx, 20, 0, 0, "scar.frag", {}, "alpha", -2);
	const edge = flash([
		1,
		.2,
		.046
	], .46, -.46), swish = flash([
		1,
		.29,
		.068
	], .45, .32);
	const strike = flash([
		1,
		.113,
		.022
	], 1.12, .58);
	for (let pass = 0; pass < 2; pass++) {
		const t0 = pass ? 1.385 : -.29;
		for (let i = 0; i < 890; i++) {
			const t = t0 + r() * (pass ? .72 : 1.04), a = pass ? -.47 + (t - 1.385) * 7.84 : -.59 + 10.4 * t;
			const d = pass ? 4.16 * (1 - .79 * step(1.65, 2.36, t)) : 4.43;
			const x = Math.cos(a), z = Math.sin(a), rad = d * (.88 + .16 * r());
			const y = Math.max(.16, 1.14 - z * .76 + 1.19 * (r() - .5));
			const speed = .64 + r() * 2.23, k = 1 + 2.6 * r();
			const center = [
				x * rad - (pass ? step(1.74, 2.24, t) * 1.32 : 0),
				y,
				rad * z * .9
			];
			emit("spark", t, center, [
				x * k - z * speed,
				r() * 2.9 - .75,
				z * k + x * speed
			], .007 + .021 * r() ** 2, .23 + r() * .46, r() > .34 ? ember : peach, 8, .97, 1.29);
			if (i % 22 === 0) emit("mist", t, center, [
				x * .9,
				.67,
				z * .9
			], .67 + r() * .76, .58 + r() * .57, [
				.193,
				.106,
				.084
			], -.14, .61);
		}
		fan(pass ? 1.61 : .31, [
			pass ? -2.8 : -2.9,
			1.22,
			pass ? 1.7 : 1.43
		], "spark", 136, {
			color: ember,
			speed: 5,
			height: 3,
			life: .62,
			r: .031,
			stretch: 1.62,
			aim: 3,
			spread: 2.76
		});
	}
	for (let i = 0; i < 925; i++) {
		const u = (r() - .5) * 11.28, t = h + u * .015 + r() * .115, p = [
			u,
			.09,
			.757 * u
		];
		const spd = (r() > .5 ? -1 : 1) * (1.31 + 6 * r());
		emit("spark", t, p, [
			-.65 * spd + 2 * r(),
			.37 + r() * 6.1,
			spd
		], .008 + .027 * r() ** 3, .28 + r() * 1.29, r() > .47 ? peach : ember, 13, 1.81, 1.28);
		if (i % 5 === 0) emit("rock", t, p, [
			-.53 * spd,
			2.31 + 5.54 * r(),
			.74 * spd
		], .034 + .187 * r() ** 3, .78 + r() * .9, [
			.253,
			.052,
			.015
		], 17, 1.53);
		if (i % 15 === 0) emit("mist", t, p, [
			-.39 * spd,
			1.71,
			.43 * spd
		], 1.09 + r(), 1.22 + r() * .87, [
			.223,
			.096,
			.072
		], .31, .78);
	}
	for (let k = 0; k < 4; k++) {
		const t0 = k < 2 ? .683 : 2.038, life = k < 2 ? .77 : .701;
		for (let j = 0; j < 222; j++) {
			const s = r(), t = t0 + s * life, p = step(0, 1, s);
			const a = (k < 2 ? -2.58 : -2.12) + k * Math.PI + 1.74 * p;
			const d = (k < 2 ? 4.16 : 2.14) * (1 - .81 * p ** 1.71);
			const x = Math.cos(a) * d, z = Math.sin(a) * d * .84;
			const w = .12 + .41 * (1 - s), height = .51 + .51 * Math.sin(Math.PI * s);
			const center = [
				x + (r() - .5) * w,
				height + (r() - .5) * w,
				z + (r() - .5) * w
			];
			emit("spark", t, center, [
				-1.77 * z - x * 1.19,
				r() * .64 - .21,
				1.12 * x - z * 1.31
			], .008 + r() ** 3 * .021, .29 + r() * .18, j % 8 === 0 ? [
				2.4,
				.49,
				.073
			] : [
				1.39,
				.015,
				.014
			], 6.7, 3.06, 1.71);
			if (j % 9 === 0) emit("mist", t, center, [
				-z * .54,
				.77,
				x * .71
			], .73 + r() * .36, .41 + r() * .21, [
				.331,
				.009,
				.018
			], .77, 1.65);
		}
	}
	finish();
	fx.animate = (t, dt) => {
		const a = -.59 + t * 10.4, b = -.47 + (t - 1.385) * 7.84;
		const p = env(-.5, -.01, .68, .94, t), q = env(1.37, 1.51, 1.92, 2.25, t);
		const x = 3.73 * Math.cos(a), z = 3.45 * Math.sin(a), rr = 4.16 * (1 - .79 * step(1.65, 2.36, t)), X = rr * Math.cos(b) - 1.32 * step(1.74, 2.24, t), Z = rr * .9 * Math.sin(b);
		edge(x, 1.23 - .71 * Math.sin(a), z, p * .59, 2.56);
		swish(X, 1.23 - .71 * Math.sin(b) + 1.71 * step(1.71, 2.21, t), Z, q * 1.37, 2.94);
		const release = pulse(dt - .013, .084), coals = env(-.066, .041, .18, 1.52, dt);
		strike(0, .36, 0, release * 2.36 + coals * .39, 7.84);
		lamp(0, x, 1.03, z, 2, red, p * 1.44);
		lamp(1, X, 1, Z, 2, red, q * 1.33);
		for (let i = 0; i < 4; i++) {
			const f = -3.99 + i * 2.66;
			lamp(i + 2, f, .68, f * .757, 1.95, red, release * 2.94 + coals * .88);
		}
		const wait = env(.63, .83, 1.28, 1.52, t) + env(1.99, 2.14, 2.59, 2.77, t);
		if (wait > 0) {
			const early = t < 1.92, s = step(0, 1, early ? (t - .683) / .77 : (t - 2.038) / .701);
			const a = (early ? -2.58 : -2.12) + 1.74 * s, d = (early ? 4.16 : 2.14) * (1 - .81 * s ** 1.71);
			for (let j = 0; j < 2; j++) {
				const sign = j ? 1 : -1;
				lamp(2 + j, sign * Math.cos(a) * d, .39, sign * Math.sin(a) * d * .84, 1.62, [
					1,
					.013,
					.018
				], .93 * wait);
			}
		}
		return .13 + .22 * wait + .71 * p + .73 * q + 4.6 * release + coals * .94;
	};
}

// source/fx/rail.mjs
function machined(fx) {
	const pos = [], idx = [], surface = [], arc = tau / 8;
	function rail(section, start, end, material, samples = 21) {
		const offset = pos.length / 3;
		for (let s = 0; s <= samples; s++) {
			const w = s / samples, a = arc * (start + (end - start) * w);
			for (let i = 0; i < section.length; i++) {
				const [radius, axis, m] = section[i];
				pos.push(axis, radius * Math.cos(a), radius * Math.sin(a));
				surface.push(m ?? material, w, a);
				if (!s || !i) continue;
				const p = offset + s * section.length + i, b = p - section.length;
				idx.push(b - 1, p - 1, p, b - 1, p, b);
			}
		}
		for (const s of [0, samples]) {
			const n = offset + s * section.length;
			for (let j = 1; j < section.length - 2; j++) idx.push(n, n + j, n + j + 1);
		}
	}
	function band(r, d, x, w, mat, from = .01, to = .99, num = 21) {
		const a = r - d / 2, b = r + d / 2, f = x - w / 2, u = x + w / 2, t = Math.min(.023, d * .24, w * .2);
		rail([
			[a, f + t],
			[a, u - t],
			[a + t, u],
			[b - t, u],
			[b, u - t],
			[b, f + t],
			[b - t, f],
			[a + t, f],
			[a, f + t]
		], from, to, mat, num);
	}
	band(2.22, .33, 0, .343, 0);
	band(2.01, .054, 0, .23, 0);
	band(1.98, .02, 0, .041, 2);
	band(2.434, .095, 0, .258, 0);
	band(2.481, .026, 0, .043, 1);
	band(2.55, .049, 0, .11, 1, .18, .82);
	for (const s of [-1, 1]) {
		band(2.125, .032, s * .178, .047, 1);
		band(2.25, .05, s * .184, .032, 2, .069, .926);
		band(2.356, .036, s * .183, .061, 1);
		for (let j = 0; j < 7; j++) {
			const n = j / 7 + .039;
			band(2.175, .042, s * .188, .04, 1, n, n + .034, 1);
		}
	}
	band(2.24, .617, 0, .474, 1, .01, .123, 4);
	band(2.32, .362, 0, .52, 0, .018, .108, 3);
	band(2.225, .204, 0, .526, 2, .047, .079, 1);
	band(2.251, .373, 0, .412, 0, .42, .58, 4);
	band(2.25, .144, 0, .435, 1, .46, .54, 3);
	const geo = new T.BufferGeometry();
	attribute(geo, "position", pos);
	attribute(geo, "finishID", surface);
	geo.setIndex(idx);
	const inst = instances(geo, 24, fx.rng);
	attribute(inst, "part", Array.from({ length: 24 }, (_, i) => i), 1, true);
	fx.draw(inst, "gate.vert", "gate.frag", {}, "solid");
}
function rail(fx) {
	machined(fx);
	const { fan, emit, finish } = particles(fx), r = fx.rng, h = fx.spec.hit;
	const azure = [
		.127,
		.52,
		1.36
	], hot = [
		.53,
		1.74,
		3.95
	], cold = [
		.027,
		.282,
		1.46
	];
	const stars = [
		0,
		1,
		2
	].map(() => fx.flash(azure, 1, .439));
	const pulseStar = fx.flash([
		.35,
		.75,
		1.36
	], 1.04, .437), detonate = fx.flash(azure, 1.16, -.56);
	strips(fx, 29, 112, 1, "conduit.vert", "plasma.frag", { stage: 0 });
	strips(fx, 21, 151, 1, "conduit.vert", "plasma.frag", { stage: 1 });
	strips(fx, 42, 98, 1, "conduit.vert", "plasma.frag", { stage: 2 });
	strips(fx, 9, 86, 1, "conduit.vert", "plasma.frag", { stage: 3 });
	for (let i = 0; i < 3; i++) {
		const x = 3.38 * (i - 1), z = -2.32 * (i - 1), at = 1.5 + i / 3;
		fan(at, [
			x,
			2.54,
			z
		], "spark", 346, {
			r: .037,
			color: hot,
			alternate: [
				.81,
				.361,
				.105
			],
			speed: 7.6,
			height: 4.7,
			life: 1.22,
			delay: .11,
			stretch: 1.73,
			gravity: 16.5
		});
		fan(at, [
			x,
			2.62,
			z
		], "mist", 19, {
			color: [
				.141,
				.214,
				.27
			],
			speed: 5,
			height: 1.34,
			r: 1.34,
			life: 1.47,
			gravity: .5
		});
		for (let k = 0; k < 306; k++) {
			const a = r() * tau, b = 2.06 + r() * .47, y = 2.62 + Math.cos(a) * b, d = Math.sin(a) * b;
			emit("star", r() * at - .27, [
				x + .565 * d,
				y,
				z + .824 * d
			], [
				1.36 * r(),
				.8 * r(),
				-r()
			], .01 + .025 * r(), .17 + r() * .24, hot, -.39, .38);
		}
	}
	const P = [
		3.38,
		.32,
		-2.32
	];
	fan(h, P, "spark", 710, {
		r: .049,
		color: hot,
		alternate: cold,
		speed: 9.31,
		height: 8.63,
		stretch: 1.49,
		delay: .26,
		life: 1.69
	});
	fan(h, P, "rock", 131, {
		r: .18,
		color: azure,
		speed: 7,
		height: 6.74,
		delay: .16,
		life: 1.55
	});
	fan(h, P, "mist", 49, {
		r: 1.46,
		color: [
			.088,
			.135,
			.206
		],
		speed: 4.53,
		height: 2.11,
		life: 1.52,
		gravity: .96
	});
	pressure(fx, P[0], P[2], h, 3.92, .782, azure, 0, .79);
	finish();
	fx.animate = (t, dt) => {
		const active = env(1.426, 1.55, 2.46, 2.73, t), core = env(-.16, 0, 1.46, 1.84, t), after = env(2.46, 2.58, 2.94, 3.9, t);
		for (let i = 0; i < 3; i++) {
			const x = 3.38 * (i - 1), z = -2.32 * (i - 1), u = t - (1.5 + i / 3);
			const f = pulse(u - .034, .133) * 1.77 + (i === 0 ? core * (.77 + .53 * t * t) : 0) + active * .29;
			const charge = (.56 - .2 * i) * (1 - step(-.03, .61, u));
			stars[i](x, 2.62, z, f, 4.51);
			fx.lamp(i, x, 1.26, z, 2.32, azure, charge + .8 * f);
		}
		const q = step(1.49, 2.21, t) * 2 - 1;
		pulseStar(3.38 * q, 2.62, -2.32 * q, active * 1.54, 3.61);
		const impact = pulse(dt - .055, .151) * 1.91;
		detonate(3.38, 1.4, -2.32, impact + after * .42, 5.48);
		fx.lamp(3, 3.38, .61, -2.32, 2.6, azure, impact * 1.58 + .73 * after);
		return .12 + .26 * core + active * .96 + 1.61 * impact + after * .67;
	};
}

// source/fx/paper.mjs
function flock(fx) {
	const p = [], b = [], colors = [], wings = [];
	function fold(a, c, d, tone = 1, wing = 0) {
		p.push(...a, ...c, ...d);
		b.push(1, 0, 0, 0, 1, 0, 0, 0, 1);
		colors.push(tone, tone, tone);
		wings.push(wing, wing, wing);
	}
	const neck = [
		.55,
		.05,
		0
	], head = [
		1.01,
		.83,
		0
	], tail = [
		-1.31,
		1.08,
		0
	];
	const keel = [
		-.14,
		-.15,
		0
	], peak = [
		-.05,
		.44,
		0
	];
	for (const side of [-1, 1]) {
		const v = (x, y, z) => [
			x,
			y,
			z * side
		], f = v(.45, 0, .08), u = v(-.42, .035, .081);
		const n = v(.13, .025, .17), m = v(-.2, .025, .22);
		fold(keel, f, n, .84);
		fold(keel, n, m, .61);
		fold(keel, m, u, .79);
		fold(f, n, peak, 1.11);
		fold(peak, m, n, .87);
		fold(peak, m, u, 1.03);
		fold(u, keel, tail, .66);
		fold(u, peak, tail, 1.05);
		fold([
			-.22,
			.323,
			0
		], u, tail, 1.16);
		fold(f, neck, keel, .64);
		fold(f, head, neck, .95);
		fold(n, head, f, 1.11);
		fold([
			.22,
			0,
			0
		], n, head, .73);
		const beak = [
			1.47,
			.46,
			0
		], jaw = v(.984, .62, .049);
		fold(jaw, head, beak, .92);
		fold(v(.873, .73, 0), head, jaw, 1.18);
		const A = v(.56, .144, .109), B = v(-.54, .161, .15), C = v(-.39, .11, .67), D = v(.31, .086, .69);
		const T = v(-.27, .646, 1.67), F = v(.02, .257, .581);
		fold(n, A, m, .73, 1);
		fold(m, B, A, .98, 1);
		fold(A, F, B, 1.12, 1);
		fold(A, D, F, .96, 1);
		fold(B, F, C, .76, 1);
		fold(T, F, C, 1.04, 1);
		fold(T, D, F, .84, 1);
	}
	const g = new T.BufferGeometry();
	attribute(g, "position", p);
	attribute(g, "bary", b);
	attribute(g, "paper", colors, 1);
	attribute(g, "wing", wings, 1);
	const geo = instances(g, 7, fx.rng);
	attribute(geo, "which", [
		0,
		1,
		2,
		3,
		4,
		5,
		6
	], 1, true);
	fx.draw(geo, "crane.vert", "crane.frag", {}, "solid");
}
function paper(fx) {
	flock(fx);
	strips(fx, 56, 94, 1, "flight.vert", "flight.frag");
	const { fan, finish } = particles(fx), h = fx.spec.hit;
	const lilac = [
		.784,
		.156,
		1.44
	], warm = [
		2.21,
		1.17,
		.38
	];
	const stars = fx.spec.hits.map((ev, i) => {
		if (i !== 6) {
			fan(ev.at, [
				0,
				.29,
				0
			], "spark", 53, {
				r: .035,
				color: lilac,
				alternate: warm,
				life: .47,
				delay: .057,
				stretch: 1.52,
				height: 4.9,
				speed: 3.73
			});
			pressure(fx, 0, 0, ev.at, 1.3, .35, lilac, 0, .82);
		}
		return fx.flash(i === 6 ? [
			.88,
			.16,
			1.28
		] : lilac, 1.12, (i - 3) * .41);
	});
	fan(h, [
		0,
		.54,
		0
	], "paper", 251, {
		color: [
			.89,
			.714,
			.581
		],
		alternate: [
			.78,
			.681,
			1.03
		],
		height: 9.94,
		speed: 8.84,
		r: .179,
		life: 2.35,
		drag: 1.45,
		gravity: 10.63,
		delay: .13
	});
	fan(h, [
		0,
		.37,
		0
	], "glitter", 241, {
		color: [
			1.73,
			.79,
			1.96
		],
		height: 7.61,
		speed: 9.26,
		r: .141,
		life: 1.78,
		drag: 1.07,
		gravity: 8.9
	});
	fan(h, [
		0,
		.28,
		0
	], "mist", 77, {
		color: [
			.37,
			.084,
			.56
		],
		height: 2.85,
		speed: 7.04,
		r: 1.64,
		life: 1.55,
		drag: 1.29,
		gravity: 1.38
	});
	fan(h, [
		0,
		.28,
		0
	], "spark", 424, {
		color: lilac,
		alternate: warm,
		height: 11.68,
		speed: 8.48,
		r: .036,
		life: 1.2,
		drag: .91,
		gravity: 15.78,
		stretch: 1.33
	});
	pressure(fx, 0, 0, h, 5.71, .891, lilac, 1, 1.35);
	pressure(fx, 0, 0, h + .12, 4.21, .73, [
		.76,
		.345,
		1.31
	], 2, .53);
	strips(fx, 19, 45, 3, "plume.vert", "plume.frag");
	strips(fx, 819, 1, 1, "slip.vert", "dust.frag");
	finish();
	fx.animate = (t, d) => {
		let amount = 0;
		fx.spec.hits.forEach(({ at }, i) => {
			const main = i === 6, q = pulse(t - at - .008, main ? .161 : .065), a = main ? env(-.01, .07, .29, 1.34, d) : 0;
			stars[i](0, .49, 0, (main ? 3.61 : 1.09) * q + .67 * a, main ? 5.39 : 2.1);
			amount += q * (main ? 2.33 : .42) + a * .73;
		});
		const k = 1 - step(2.21, 3.21, t);
		for (let i = 0; i < 5; i++) {
			const a = i * tau / 5 - t * 3.8, r = 4.19 - 1.1 * step(1.1, 2.9, t);
			fx.lamp(i, r * Math.cos(a), 1.24, r * Math.sin(a), 1.83, lilac, k * (.33 + .17 * Math.sin(i * 1.6 + t * 4.2)));
		}
		fx.lamp(5, 0, .77, 0, 2.11, lilac, amount * 1.55);
		return amount * 1.06 + .32 * k;
	};
}

// source/fx/fault.mjs
function fault(fx) {
	const h = fx.spec.hit, r = fx.rng, { fan, emit, finish } = particles(fx);
	const lava = [
		1.85,
		.12,
		.009
	], amber = [
		3.8,
		.91,
		.189
	], slag = [
		.15,
		.053,
		.023
	];
	const blocks = [];
	for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) if (Math.max(Math.abs(x - 1.5), Math.abs(y - 1.5), Math.abs(z - 1.5)) > 1) blocks.push([
		x - 1.5,
		y - 1.5,
		z - 1.5,
		0
	]);
	for (let i = 0; i < 74; i++) blocks.push([
		r() * tau,
		1.33 + 3.38 * r(),
		2.88 + 1.43 * r(),
		1
	]);
	const g = instances(new T.BoxGeometry(2, 2, 2, 9, 9, 9), blocks.length, r);
	attribute(g, "block", blocks.flat(), 4, true);
	fx.draw(g, "basalt.vert", "basalt.frag", {}, "solid");
	fx.draw(new T.BoxGeometry(2, 2, 2, 7, 7, 7), "furnace.vert", "furnace.frag", {}, "solid");
	const plates = instances(new T.BoxGeometry(2, 2, 2, 7, 6, 7), 40, r);
	attribute(plates, "indexNo", Array.from({ length: 40 }, (_, i) => i), 1, true);
	fx.draw(plates, "rift.vert", "basalt.frag", {}, "solid");
	decal(fx, 15.6, 0, 0, "crater.frag", {}, "alpha", -5, .03);
	strips(fx, 24, 111, 1, "whorl.vert", "whorl.frag");
	strips(fx, 53, 48, 4, "geyser.vert", "geyser.frag", {}, "add", 3);
	pressure(fx, 0, 0, h, 8.63, .851, [
		1,
		.293,
		.072
	], 2, 1.57);
	pressure(fx, 0, 0, h + .043, 5.01, .563, lava, 1, 1.78);
	const glow = fx.flash([
		1,
		.144,
		.023
	], 0, 0);
	const boom = fx.flash([
		1,
		.143,
		.01
	], .17, .61);
	for (let i = 0; i < 1050; i++) {
		const t = r() * 2.61 - .64, a = tau * r(), d = r() ** .72 * 3.93;
		const x = Math.cos(a), z = Math.sin(a);
		emit("spark", t, [
			d * x,
			.06,
			d * z
		], [
			-z * 1.61,
			1.56 + r() * 4.68,
			x * 1.61
		], .008 + r() ** 2 * .041, .29 + r() * .68, r() > .7 ? lava : amber, 2.1, .66, .81);
		if (i % 13 === 0) emit("mist", t, [
			d * x,
			.06,
			d * z
		], [
			-z * 1.48,
			.54 + 1.81 * r(),
			x * 1.48
		], .7 + r() * 1.15, .72 + r() * .85, [
			.123,
			.083,
			.056
		], .366, .89);
	}
	fan(1.641, [
		0,
		.65,
		0
	], "spark", 155, {
		r: .034,
		color: lava,
		alternate: amber,
		height: 5.1,
		speed: 4.5,
		rim: 1.78,
		life: .53
	});
	fan(h, [
		0,
		.83,
		0
	], "spark", 1304, {
		r: .034,
		color: lava,
		alternate: amber,
		height: 10.06,
		speed: 13.8,
		rim: .61,
		delay: .28,
		life: 2.1,
		drag: 1.04,
		gravity: 15,
		stretch: .76
	});
	fan(h + .08, [
		0,
		.28,
		0
	], "rock", 395, {
		r: .304,
		color: slag,
		alternate: [
			.712,
			.145,
			.04
		],
		height: 10.88,
		speed: 12.1,
		rim: 1.94,
		life: 2.17,
		drag: 1.51,
		gravity: 14.65
	});
	fan(h + .046, [
		0,
		.17,
		0
	], "mist", 122, {
		r: 2.05,
		color: [
			.224,
			.137,
			.089
		],
		height: 1.98,
		speed: 10.6,
		rim: 1.9,
		life: 1.43,
		gravity: .18,
		drag: 1.21
	});
	fan(h + .176, [
		0,
		1.21,
		0
	], "mist", 74, {
		r: 2.21,
		color: [
			.111,
			.082,
			.071
		],
		height: 3.9,
		speed: 4.91,
		rim: 1.71,
		life: 2.39,
		gravity: -.13,
		drag: 1.48,
		delay: .62
	});
	fan(h + .537, [
		0,
		.22,
		0
	], "star", 334, {
		r: .038,
		color: lava,
		height: 3.36,
		speed: 2.11,
		rim: 2.87,
		life: 1.62,
		gravity: .12,
		drag: .68,
		delay: .87
	});
	finish();
	fx.animate = (t, d) => {
		const potency = (.55 + 1.3 * env(.18, 1.03, 1.31, 1.665, t) + .63 * pulse(t - 1.65, .09)) * (1 - step(-.12, 0, d));
		const strike = pulse(d - .056, .136), fire = env(-.06, .05, .327, 1.87, d);
		const residual = env(.23, .63, 1.32, 2.4, d);
		glow(0, .65, 0, potency * .034, 5.7);
		boom(0, .97, 0, 1.71 * strike + .19 * fire, 8.61);
		fx.lamp(0, 0, 1.55, 0, 3.64, lava, potency + strike + fire);
		for (let i = 0; i < 5; i++) {
			const a = i * tau / 5 + t * .32, k = 2.78 + .081 * Math.sin(7 * t + i);
			fx.lamp(i + 1, k * Math.cos(a), .48, k * Math.sin(a), 1.66, lava, fire * .9 + residual * .18 + potency * .12);
		}
		return potency * .54 + strike * 3.2 + fire * 1.58 + residual * .36;
	};
}

// source/fx/thorn.mjs
function thorns(fx) {
	const h = fx.spec.hit, r = fx.rng;
	const vine = [
		.47,
		.92,
		.083
	], light = [
		1.31,
		2.38,
		.196
	], rose = [
		1.71,
		.112,
		.081
	];
	const { emit, fan, finish } = particles(fx);
	const tip = v(), hump = v(), bend = v(), lift = v(), elbow = v(), base = v(-5.34, .03, 2.15);
	const cage = {
		tip,
		hump,
		bend,
		lift,
		elbow,
		base,
		blooms: []
	};
	strips(fx, 19, 183, 11, "stem.vert", "stem.frag", cage, "solid");
	strips(fx, 152, 17, 8, "thorn.vert", "stem.frag", cage, "solid");
	strips(fx, 21, 92, 1, "wind.vert", "wind.frag", cage, "add", 8);
	const groups = [
		[
			2.83,
			3.86,
			-.06,
			1.24
		],
		[
			1.38,
			3.26,
			.14,
			.83
		],
		[
			4.04,
			3.19,
			-.45,
			.87
		],
		[
			1.84,
			4.38,
			-1.06,
			.76
		],
		[
			3.84,
			4.21,
			-1.05,
			.65
		],
		[
			2.96,
			2.47,
			.47,
			.69
		],
		[
			1.46,
			2.18,
			.52,
			.52
		],
		[
			4.63,
			2.49,
			-.22,
			.54
		]
	];
	cage.blooms.push(...groups.map((a) => v(...a.slice(0, 3))));
	for (let i = 0; i < 13; i++) groups.push([
		-10 - i,
		0,
		0,
		.144 + r() * .165
	]);
	const anchors = [], indices = [], seeds = [];
	groups.forEach((g, i) => {
		const phase = r() * tau;
		for (let j = 0; j < 22; j++) {
			anchors.push(...g);
			indices.push(i, j);
			seeds.push(phase);
		}
		if (i < 8) {
			const p = g.slice(0, 3);
			const a = h + .029 * Math.sin(i * 12);
			fan(a, p, "petal", 56, {
				color: [
					1.19,
					.093,
					.065
				],
				alternate: [
					.86,
					.031,
					.054
				],
				r: .174,
				height: 5.4,
				speed: 7.1,
				drag: 1.33,
				gravity: 9.85,
				delay: .12,
				life: 1.7
			});
			fan(a, p, "glitter", 24, {
				color: [
					2,
					1.24,
					.29
				],
				r: .126,
				height: 4.65,
				speed: 6,
				drag: 1.21,
				gravity: 8.85,
				delay: .067,
				life: 1.44
			});
			fan(2.46 + i * .017, p, "star", 32, {
				color: rose,
				r: .046,
				speed: 1.34,
				height: 1.41,
				gravity: -.57,
				life: .69,
				delay: .33
			});
		}
	});
	const flower = instances(new T.PlaneGeometry(1, 1, 13, 8), indices.length / 2, r);
	attribute(flower, "corolla", anchors, 4, true);
	attribute(flower, "ids", indices, 2, true);
	attribute(flower, "phase", seeds, 1, true);
	fx.draw(flower, "flower.vert", "flower.frag", cage, "solid");
	const blasts = fx.spec.hits.slice(0, 3).map(({ at, x, z }, i) => {
		const p = [
			x,
			.14,
			z
		];
		fan(at, p, "rock", 74, {
			r: .221,
			speed: 5.8,
			height: 6.8,
			color: [
				.136,
				.213,
				.057
			],
			life: 1.44,
			gravity: 18.2
		});
		fan(at, p, "spark", 208, {
			r: .037,
			speed: 7.6,
			height: 8.6,
			color: light,
			alternate: [
				.42,
				1.76,
				.047
			],
			gravity: 16.3,
			life: .78,
			stretch: 1.54
		});
		fan(at, p, "mist", 29, {
			r: 1.41,
			speed: 4.66,
			height: 1.78,
			gravity: 1.21,
			life: 1.2,
			color: [
				.145,
				.219,
				.055
			]
		});
		pressure(fx, x, z, at, 2.63, .49, light, 0, .843);
		strips(fx, 13, 46, 2, "needle.vert", "needle.frag", {
			from: v(...p),
			start: at
		});
		return fx.flash(light, .54, 1.4 - i * .33);
	});
	fan(0, base.toArray(), "rock", 67, {
		r: .223,
		speed: 5.12,
		height: 5.54,
		color: [
			.16,
			.31,
			.04
		],
		life: 1.32,
		drag: 1.21
	});
	fan(1.67, [
		2.67,
		.204,
		-.38
	], "petal", 131, {
		r: .113,
		speed: 4.32,
		height: 7,
		color: [
			.42,
			.87,
			.054
		],
		life: 1.52,
		drag: 1.21
	});
	for (let j = 0; j < 1293; j++) {
		const t = -.95 + 4.77 * r(), u = r(), x = -5.21 + u * 8.87, z = 1.86 - 2.3 * u;
		emit("star", t, [
			x + .8 * (r() - .5),
			r() * 2.65,
			z + 1.9 * (r() - .5)
		], [
			.9 - r() * 1.78,
			.71 + r() * 1.46,
			r() * 1.54 - .77
		], .01 + .042 * r() ** 2, .42 + r() * .88, light, -.25, .31);
		if (j % 5 === 1) emit("petal", h + r() * .41, [
			x,
			1.31 + .66 * Math.sin(t * 5),
			z
		], [
			(r() - .5) * 7.5,
			r() * 4.43,
			(r() - .5) * 8.29
		], .05 + .092 * r(), .66 + r() * .79, r() > .57 ? rose : [
			.475,
			.74,
			.05
		], 9.1, 1.07);
	}
	finish();
	const bloom = fx.flash([
		1.35,
		.118,
		.051
	], .43, .13);
	const a = fx.spec.hits;
	fx.animate = (t, d) => {
		const live = 1 - step(3.39, 4.67, t);
		const release = env(1.7, 2.39, 3.36, 4.18, t), bouquet = env(2.31, 2.87, 3.26, 3.59, t);
		const first = step(.21, .67, t), second = step(.87, 1.24, t), third = step(1.31, 1.66, t);
		let hit = 0, anticip = 0;
		for (let i = 0; i < 3; i++) {
			const { at, x, z } = a[i], dt = t - at, glint = pulse(dt - .02, .067);
			hit += pulse(dt, .137);
			anticip += pulse(dt + .192, .163);
			blasts[i](x, .28, z, glint * 1.81, 3.78);
			fx.lamp(i, x, .34, z, 1.67, light, glint * 2.41 + pulse(dt - .08, .24) * .49);
		}
		const y = (1 - release) * Math.max(.08, 2.31 + anticip * 1.92 - hit * 3.67) + release * 2.83;
		tip.set(6 - 2.05 * first - 1.88 * second + .59 * third, y, -1.78 + .88 * first + 2.06 * second - 1.55 * third);
		hump.set(-4.08 + .44 * Math.sin(4.8 * t), 3.77 + 1.39 * anticip - .94 * hit - .97 * release, .31 + .69 * Math.sin(t * 5.4));
		bend.set(-.83 - .46 * first + .49 * Math.sin(3.3 * t), 1.9 + 1.38 * anticip - .66 * hit - .78 * release, .41 + .68 * Math.sin(t * 7.61));
		lift.set(-4.98 + .77 * Math.cos(t * 4.4), 2.5 + .36 * Math.cos(t * 5.4), 1.25);
		elbow.set(2.5 - first * 1.58 - .41 * release, 1.03 + 3.37 * anticip + hit * 1.64 - .71 * release, tip.z - .47 * Math.sin(t * 6.22));
		bloom(2.66, 3.08, -.39, bouquet * .12 + 1.21 * pulse(d, .093), 4.33);
		fx.lamp(3, base.x, .69, base.z, 1.61, vine, .85 * live);
		fx.lamp(4, tip.x, .67, tip.z, 2.09, bouquet > .1 ? rose : vine, .68 * live + bouquet * .82);
		fx.lamp(5, -1.77, 1.27, .18, 2.92, vine, .51 * live);
		return .46 * live + hit * 1.27 + .31 * release;
	};
}

// source/fx/manta.mjs
const path = new T.CatmullRomCurve3([
	[
		-4.8,
		1.06,
		5.2
	],
	[
		-3.6,
		1.49,
		3.91
	],
	[
		-2.6,
		1.7,
		2.92
	],
	[
		-1.52,
		2.02,
		1.76
	],
	[
		0,
		2.31,
		.1
	],
	[
		1.38,
		2.84,
		-1.18
	],
	[
		1,
		3.21,
		-1.74
	],
	[
		-.87,
		3.45,
		-1.54
	],
	[
		-2.07,
		3.64,
		-.31
	],
	[
		-1.55,
		2.79,
		.83
	],
	[
		-.12,
		.59,
		.16
	],
	[
		.42,
		-3.99,
		-.41
	],
	[
		.79,
		-9,
		-.89
	],
	[
		.96,
		-14,
		-1.28
	],
	[
		1.25,
		-19,
		-1.61
	]
].map((p) => v(...p)), false, "catmullrom", .56);
const unit = (t) => clamp((t / .392 + 4) / 14);
const point = (t, to) => path.getPoint(unit(t), to);
const direction = (t, out) => path.getTangent(unit(t), out);
const up = v(0, 1, 0);
function spine() {
	const frames = 65;
	const centers = Array.from({ length: frames }, () => v()), sides = centers.map(() => v()), ups = centers.map(() => v());
	const heading = v(), side = v(), prev = v(), work = v(), start = v(), axis = v();
	const coords = {
		centers,
		sides,
		ups
	};
	function fill(t) {
		point(t, start);
		const ft = Math.min(t, 2.72);
		for (let i = 0; i < frames; i++) {
			const dist = (16 - i) * .1875;
			const u = ft - Math.max(0, -dist) * .072;
			direction(u, heading);
			const bank = -.05 - .72 * env(.416, .945, 1.21, 1.651, u) + .55 * env(1.353, 1.868, 2.04, 2.4, u);
			const sway = .36 * step(2.1, 7.85, -dist) * Math.sin(6.34 * u + dist * .77);
			side.crossVectors(heading, up).normalize();
			heading.addScaledVector(side, sway).normalize();
			if (u > 2.255) {
				axis.set(.62, -2.03, -.41).normalize();
				heading.lerp(axis, step(2.255, 2.54, u)).normalize();
			}
			side.crossVectors(heading, up).normalize();
			side.applyAxisAngle(heading, bank);
			sides[i].copy(side);
			ups[i].crossVectors(side, heading).normalize();
			if (i <= 16) centers[i].copy(start).addScaledVector(heading, dist);
			else centers[i].copy(centers[i - 1]).addScaledVector(work.addVectors(prev, heading).normalize(), -.1875);
			prev.copy(heading);
		}
	}
	function at(d, x, y) {
		const q = 16 - d / .1875, i = Math.floor(q);
		return v().lerpVectors(centers[i], centers[i + 1], q - i).addScaledVector(sides[i], x).addScaledVector(ups[i], y);
	}
	return {
		fill,
		coords,
		at
	};
}
function manta(fx) {
	const { fan, emit, finish } = particles(fx), r = fx.rng, h = fx.spec.hit, enter = fx.spec.hits[0].at;
	const azure = [
		.017,
		.319,
		1.51
	], ice = [
		.547,
		1.29,
		1.93
	], spray = [
		.108,
		.446,
		.89
	];
	const { fill, coords, at } = spine();
	const wings = fx.draw(new T.PlaneGeometry(1, 1, 155, 58), "mantle.vert", "mantle.frag", coords, "glass", 6);
	const filaments = strips(fx, 11, 114, 7, "stream.vert", "stream.frag", coords, "glass", 7);
	const curl = strips(fx, 2, 48, 15, "lobes.vert", "lobes.frag", coords, "glass", 7);
	const sheet = strips(fx, 2, 84, 10, "veil.vert", "veil.frag", coords, "add", 8);
	const splash = strips(fx, 3, 298, 34, "splash.vert", "splash.frag", {}, "alpha", 9);
	const breaker = strips(fx, 1, 270, 43, "breaker.vert", "breaker.frag", {}, "alpha", 8);
	decal(fx, 22, 0, 0, "pool.frag", {}, "add", -1);
	pressure(fx, 0, 0, enter, 3.72, .78, azure, 1, .68);
	pressure(fx, 0, 0, h + .116, 6.57, 1.61, spray, 1, .94);
	pressure(fx, 0, 0, h + .28, 5.33, 1.58, azure, 0, .4);
	const flash = fx.flash(azure, .28, .15), wake = fx.flash(azure, .22, .23);
	const white = [
		.753,
		1.71,
		2.67
	];
	for (let j = 0; j < 99; j++) {
		const t = j * .025 - .27;
		fill(t);
		for (const s of [-1, 1]) {
			for (let i = 0; i < 8; i++) {
				const x = .62 + .376 * r(), d = -1.31 + .72 * (1 - x) + .32 * (r() - .5);
				const p = at(d, x * 5.34 * s, 2.02 * x ** 1.67 * Math.sin(5.17 * t - 2.34 * x + d * .66 + 1.99));
				if (p.y > .01) emit("foam", t, p.toArray(), [
					s * (.21 + r() * .61),
					-r() * 1.47,
					(r() - .5) * 1.74
				], .006 + r() ** 2 * .036, .47 + r() * .64, spray, 9.6, .92, 1.05);
			}
			emit("glitter", t, at(-.98 - r() * 5.65, s * .16, .05).toArray(), [
				s * (.11 + r() * .8),
				.42 + r() * .65,
				1.01 * r()
			], .027 + .127 * r() ** 2, .64, white, 5.61, .67);
		}
	}
	fan(enter, [
		0,
		.18,
		0
	], "foam", 806, {
		r: .049,
		color: spray,
		alternate: ice,
		speed: 5.7,
		height: 9.86,
		delay: .28,
		life: 1.28,
		gravity: 17.1,
		stretch: .54
	});
	fan(enter, [
		0,
		.04,
		0
	], "mist", 52, {
		r: 1.57,
		color: [
			.057,
			.291,
			.442
		],
		speed: 5.17,
		height: 3.31,
		rim: .26,
		gravity: 1.71,
		delay: .34,
		life: 1.61
	});
	fan(h - .138, [
		0,
		.16,
		0
	], "foam", 1181, {
		r: .052,
		color: ice,
		alternate: azure,
		height: 11.24,
		speed: 10.3,
		life: 1.33,
		delay: .31,
		gravity: 17.6,
		stretch: .67
	});
	fan(h - .051, [
		0,
		.37,
		0
	], "glitter", 628, {
		r: .125,
		color: azure,
		alternate: ice,
		life: 1.91,
		height: 6.74,
		speed: 7.53,
		gravity: 10.73,
		drag: .942
	});
	for (let j = 0; j < 2486; j++) {
		const a = tau * r(), u = r(), height = 1 - u;
		const d = 1.69 + 5.47 * (1 - (1 - u) ** 2.14) + .63 * (r() - .51);
		const v = 1.73 + r() * 2.74;
		emit("foam", h - .034 + u * 1.76, [
			d * Math.cos(a),
			.071 + height * .36,
			d * Math.sin(a)
		], [
			Math.cos(a) * v,
			height * 4.61 * r() + .35,
			Math.sin(a) * v
		], .014 + .069 * r() ** 2, .29 + .41 * height, ice.map((c) => c * (.105 + .71 * height)), 14.6, .68, .32);
	}
	finish();
	fx.animate = (t, d) => {
		fill(Math.min(3.45, t));
		const swim = 1 - step(2.13, 2.62, t), strike = pulse(t - enter - .044, .14), plume = pulse(d - .091, .262);
		const waves = env(-.086, .2, .61, 1.89, d);
		const p = coords.centers[16];
		fx.lamp(0, p.x, 1.33, p.z, 3.29, azure, swim * 1.01);
		fx.lamp(1, 0, .65, 0, 2.71, azure, strike + 1.83 * plume + .69 * waves);
		for (let i = 0; i < 4; i++) {
			const a = i * 1.570796, distance = 2.06 + 4.8 * step(0, 1.53, d);
			fx.lamp(i + 2, Math.cos(a) * distance, .31, Math.sin(a) * distance, 1.33, azure, .206 * waves);
		}
		wake(p.x, Math.max(.02, p.y + .12), p.z, .091 * swim, 4.3);
		flash(0, .42, 0, strike * .58 + .56 * plume + .036 * waves, 5.3);
		for (const m of [
			wings,
			filaments,
			curl,
			sheet
		]) m.visible = t < 3.51;
		splash.visible = t > 2.24 && t < 3.97;
		breaker.visible = t > 2.58 && t < 4.89;
		return .51 * swim + 1.16 * strike + plume + waves * .47;
	};
}

// source/fx/index.mjs
const attacks = {
	"silk-reaver": silk,
	"choir-rail": rail,
	"paper-tempest": paper,
	"fault-engine": fault,
	"thorn-rush": thorns,
	"star-manta": manta
};
function createAttack(id, options = {}) {
	const spec = catalog.find((effect) => effect.id === id);
	if (!spec) throw new RangeError("Unknown attack " + id);
	const fx = kit(id, options, spec);
	attacks[id](fx);
	return fx.seek(0);
}

// source/fx/synth.mjs
function synth(spec, sampleRate = 48e3, seed = 2620921) {
	const rate = sampleRate, N = 5 * rate, L = new Float32Array(N), R = new Float32Array(N);
	const TAU = Math.PI * 2, { exp, sin, cos, sqrt, log, max, min, tanh } = Math;
	const rnd = () => (seed = Math.imul(seed, 1664525) + 0x3c6ef35f >>> 0) / 4294967296;
	const bipolar = () => 2 * rnd() - 1, sat = (x) => min(1, max(0, x)), rndpan = () => bipolar() * .91;
	const g = (t, d, a, k) => sat(t / a) * exp(-k * t / d) * sat((d - t) / min(.039, d * .24));
	const h = spec.hit;
	function voice(at, d, pan, vol, gen) {
		const first = Math.round(at * rate), last = min(Math.round(d * rate), N - first);
		const l = vol * sqrt((1 - pan) * .5), r = vol * sqrt((1 + pan) * .5);
		for (let j = max(-first, 0); j < last; j++) {
			const t = j / rate, s = gen(t, t / d);
			L[first + j] += s * l;
			R[first + j] += s * r;
		}
	}
	function air(at, d, f0, f1, amp, pan = 0, q = 1.1, attack = .012, k = 3, shape = 1) {
		let low = 0, band = 0, repeat = 0, f, div, gain;
		const r = 1 / q, ratio = log(f1 / f0);
		voice(at, d, pan, amp, (t, x) => {
			if (--repeat <= 0) {
				repeat = 32;
				f = Math.tan(Math.PI * min(.4 * rate, f0 * exp(ratio * Math.pow(x, shape))) / rate);
				div = 1 / (1 + f * (f + r));
				gain = sqrt(r / (f + .001));
			}
			const a = (band + f * (bipolar() - low)) * div;
			low = low + a * f + f * a;
			band = 2 * a - band;
			return a * gain * g(t, d, attack, k);
		});
	}
	function tone(at, d, from, to, amp, pan = 0, attack = .006, decay = 3, drop = 0, bend = 0) {
		let phase = 0;
		voice(at, d, pan, amp, (t, x) => {
			const freq = drop ? to + (from - to) * exp(-drop * t) : from * Math.pow(to / from, x);
			phase += TAU * freq / rate;
			return sin(phase + bend * sin(phase * 1.501) * exp(-7 * t)) * g(t, d, attack, decay);
		});
	}
	const kick = (at, s = .8, pitch = 1) => {
		tone(at, 1.68, 164 * pitch, 38 * pitch, s, 0, .004, 4.6, 20, 1.43);
		tone(at + .012, 1.29, 107 * pitch, 73 * pitch, s * .33, -.035, .013, 3.7, 7, .83);
		air(at, .61, 961, 72, s * .64, .04, .91, .002, 4, .4);
		air(at, 1.58, 152, 31, s * .7, 0, .77, .017, 3.6);
		air(at, .14, 3241, 456, s * .32, .14, .87, .002, 6);
	};
	const chime = (at, f, d, amp, pan) => {
		for (const [m, k] of [
			[1, 1],
			[2.713, .31],
			[4.14, .115],
			[5.43, .061]
		]) if (m * f < 13600) tone(at, d / Math.pow(m, .57), f * m * 1.005, f * m, amp * k, pan, .0017, 4.1, 75, .064);
	};
	const rubble = (at, count, depth = 1) => {
		for (let i = 0; i < count; i++) {
			const n = rnd(), t = at + 1.31 * n, r = .38 + .62 * rnd(), pan = rndpan();
			const f = (144 + 620 * rnd()) * depth;
			air(t, .1 + .16 * rnd(), f * 1.41, f * .43, .22 * r * (1 - .68 * n), pan, 1.45, .0011, 6);
			tone(t, .111, f, f * .53, .153 * r * (1 - .51 * n), pan, .001, 5.2, 29, .84);
			air(t + .003, .046, 3124 * r, 1900 * r, .072 * r, pan, 1, 9e-4, 6);
		}
	};
	function pass(at, span, amp, pitch, pan, dir) {
		const d = span * .56;
		for (let i = 0; i < 7; i++) {
			const x = i / 6;
			const s = sin(x * 3.141593);
			const p = max(-.96, min(.96, pan + dir * (x - .5)));
			air(at + span * (x - .58), d, (640 + 1560 * s) * pitch, (121 + 277 * x) * pitch, amp * (.12 + .43 * s), p, .89, .23 * d, 3.7, .54);
			air(at + span * (x - .55), d * .47, (145 + 241 * s) * pitch, 90 * pitch, amp * (.14 + .45 * s), p, 1, .09 * d, 3.1);
		}
		tone(at - span * .43, span * .8, 556 * pitch, 97 * pitch, amp * .3, pan, .34 * span, 1.9, 0, 1.96);
	}
	function ring(at, f, amp, pan, hold = 1.4, ratios = [
		1,
		1.477,
		2.76,
		4.14,
		5.21,
		6.88
	]) {
		for (let i = 0; i < ratios.length; i++) {
			const scale = ratios[i], fq = f * scale;
			if (fq > 14e3) continue;
			tone(at + rnd() * .0016, hold / (.86 + scale * .19), fq * (1.014 + .013 * rnd()), fq, amp / (1 + i * .94), pan, .0015, 3.9, 95, .2);
		}
	}
	function flurry(at, count, d, amp, base, kind) {
		for (let i = 0; i < count; i++) {
			const k = rnd(), t = at + d * k ** 1.4, f = base * (.53 + 1.7 * rnd()), a = amp * (1 - .7 * k) * (.23 + .76 * rnd()), p = rndpan();
			if (kind === 0) {
				air(t, .047, 1.48 * f, .8 * f, a, p, 1.52, 3e-4, 5);
				if (i % 3 === 1) tone(t, .18, 1.33 * f, .63 * f, .48 * a, p, 8e-4, 7, 63, .3);
			} else if (kind === 1) {
				const n = 2 + Math.floor(5 * rnd()), spacing = .002 + rnd() * .01;
				for (let j = 0; j < n; j++) air(t + j * spacing, .02 * j / n + .013, (.4 + 1.1 * rnd()) * f, .54 * f, .61 * a, p, 1.54, 5e-4, 2.9);
				air(t + .005, .055, f * .42, f * .141, .55 * a, p, 1.45, .006, 3.1);
			} else {
				tone(t, .095, f * .86, f * 1.72, .53 * a, p, .001, 5, 28, .13);
				air(t, .063, 1.55 * f, f * .63, a, p, .92, .001, 4);
			}
		}
	}
	const knocks = spec.hits.map((x) => x.at);
	if (spec.id === "silk-reaver") {
		for (const [i, at] of knocks.entries()) {
			const direction = [
				-1,
				1,
				-1
			][i], pow = [
				.71,
				.84,
				1.21
			][i], pace = [
				1.1,
				.89,
				.68
			][i];
			pass(at - .021, i === 2 ? .22 : .47, pow * .52, pace, 0, direction * -1.32);
			tone(at - .105, .199, 1351 * pace, 278 * pace, .18 * pow, .26 * direction, .075, .83, 0, .15);
			kick(at, pow * (i === 2 ? .94 : .47), i === 0 ? 1.97 : i === 1 ? 1.56 : .91);
			tone(at, .141, 1302 * pace, 103 * pace, .29 * pow, .28 * direction, 77e-5, 4.16, 59, 2.91);
			ring(at + .012, 1131 * pace, .245 * pow, .52 * direction, 1.03, [
				1,
				1.87,
				3.17,
				3.88,
				6.7
			]);
			air(at, .156, 8516, 640, .5 * pow, .1 * direction, .87, 8e-4, 5);
			ring(at + .001, 758 * pace, .259 * pow, .16 * direction, i === 2 ? 1.7 : .83);
			ring(at + .036, 574 * pace, .131 * pow, -.4 * direction, .49);
			pass(at + .139, .32, .205 * pow, .44, .11 * direction, direction);
			flurry(at + .019, 34, .58, .132 * pow, 3123, 0);
		}
		air(2.18, .48, 131, 3144, .147, 0, 1.6, .425, .19);
		tone(2.28, .42, 76, 141, .13, 0, .32, .3);
		tone(h + .02, 1.21, 98, 47, .35, 0, .016, 3, 6, .52);
		for (const s of [-1, 1]) air(h + .08, 1.32, 981, 153, .31, .67 * s, 1.31, .135, 3.9);
		rubble(h + .16, 31, 1.54);
	} else if (spec.id === "choir-rail") {
		for (let i = 0; i < 3; i++) {
			const at = knocks[i], p = (i - 1) * .62, f = [
				123.47,
				184.998,
				246.94
			][i];
			ring(.022 + .135 * i, f * 1.5, .126, p, 1.22);
			air(.01 + i * .086, at - .11, 142, 3304, .18, p, 2.6, .81, .27, 2);
			tone(.12, at - .14, f * .53, f * 2, .115, p, .9, .42, 0, 1.14);
			tone(.24, at - .235, f * 4.03, f * 8, .041, p, 1, .41);
			for (let j = 0; j < 14; j++) {
				const t = at * (1 - (1 - j / 14) ** 1.8);
				air(t + .013, .049, 1872, 731, .068 + j * .003, p, 1, .002, 4.2);
				tone(t, .049, f * 2.41, f + .2, .08, p, .001, 4, 38, 2.3);
			}
			kick(at, .46, 1.65 - i * .19);
			ring(at + .003, f * 2, .29, p, 1.38, [
				1,
				2.04,
				4.3,
				6.3,
				11.21
			]);
			air(at, .22, 7102, 107, .42, p, .73, 8e-4, 4.1, .37);
			tone(at, .51, 3270, f * .96, .43, p, .0021, 4, 22, 2.5);
			flurry(at + .017, 32, .26, .111, 3779, 0);
		}
		for (let i = 0; i < 44; i++) {
			const t = 1.465 + i * .025, p = -.7 + i * .031;
			air(t, .072, 1047 + 308 * rnd(), 286, .16, p, .77, .003, 2.6);
			tone(t, .081, 446 + 866 * rnd(), 44, .094, p, .002, 3.2, 26, 3.2);
		}
		pass(h - .147, .39, .361, .62, .29, .8);
		kick(h, 1.24, .98);
		air(h, .78, 4730, 174, .41, .44, .75, .003, 3.4, .39);
		for (let i = 0; i < 28; i++) {
			const x = rnd(), p = rndpan(), f = 623 + 3222 * rnd();
			tone(h + .13 + .75 * x, .02 + .09 * rnd(), f * 1.1, f * .055, .15 * (1 - x * .65), p, .002, 5, 46, 4);
			air(h + .15 + .77 * x, .031, 4570, 741, .12, p, .77, .001, 3);
		}
		rubble(h + .23, 23, 1.79);
		[
			415,
			622,
			930
		].forEach((f, i) => ring(h + .25 + i * .13, f, .059, .44 - i * .18, 1.63));
	} else if (spec.id === "paper-tempest") {
		flurry(.01, 21, .61, .102, 3534, 1);
		for (let j = 0; j < 9; j++) {
			const at = .026 + j * .259, p = Math.sin(j * 2.1) * .63;
			flurry(at, 8, .194, .118, 3433, 1);
			pass(at + .121, .235, .155, .83, p, p * -.94);
			air(at, .19, 1750, 253, .185, p, 2, .012, 4.01);
			if (j % 2 === 0) ring(at, [
				554,
				659,
				830,
				987,
				1108
			][j / 2], .055, p, 1.3);
		}
		for (const s of [-1, 1]) {
			air(.08, 2.93, 360, 2260, .162, s * .63, 2.9, 1.09, .97, 1.44);
			tone(.12, 2.8, 72.7 + s * 1.8, 221 + s * 2, .105, s * .33, 1.66, .48, 0, .91);
		}
		for (let i = 0; i < 7; i++) {
			const at = knocks[i], p = .54 * cos(i * 2.3), f = [
				880,
				783.99,
				659.26,
				554.36,
				493.88,
				440,
				329.63
			][i];
			air(at - .17, .209, 932, 6591, .18, p, 2.7, .139, .54);
			tone(at - .102, .156, f * 2.17, f * .62, .097, p, .049, 1.53);
			air(at, .16, 4463, 272, .31, p, 1.8, 7e-4, 4.3);
			tone(at, .26, 313, 61, .35, p, .001, 5, 48, 1.7);
			chime(at + .006, f, .91, .145, p);
		}
		kick(h, .97, 1.31);
		air(h + .009, 1.4, 4850, 241, .49, 0, .85, .004, 4.4, .56);
		flurry(h + .02, 170, 1.74, .115, 3146, 1);
		for (let i = 0; i < 12; i++) chime(h + .046 + i * .091, [
			554,
			830,
			1108,
			1318,
			1661,
			2217
		][i % 6] * (i >= 6 ? .75 : 1), .96, .074 * (1 - i * .048), rndpan());
	} else if (spec.id === "fault-engine") {
		kick(.019, .49, .98);
		for (const s of [-1, 1]) {
			air(.007, 1.72, 67, 431, .25, s * .63, 1.21, .81, .25);
			tone(.03, 1.681, 44 + s, 81 + s * .5, .225, s * .3, 1.06, .18, 0, 1.18);
			air(.11, 1.58, 560, 2900, .113, s * .73, .82, 1.26, .34);
		}
		for (let i = 0; i < 27; i++) {
			const t = .14 + 1.43 * rnd(), f = 147 + 133 * rnd(), p = rndpan();
			air(t, .133, 479, 112, .18, p, .8, .0019, 4.6);
			tone(t, .14, f, f * .37, .133, p, .0016, 4.1, 31, 2.4);
			flurry(t, 3, .074, .084, 1451, 1);
		}
		pass(1.572, .34, .249, .57, 0, -1.21);
		kick(1.646, .99, .84);
		for (const t of [
			1.626,
			1.654,
			1.677
		]) air(t, .33, 1861, 144, .35, rndpan() * .44, .73, .001, 4.6);
		ring(1.672, 99, .16, .04, 1.14, [
			1,
			2.22,
			2.42,
			4.01,
			6.13
		]);
		tone(2.076, .411, 158, 43, .261, 0, .21, .42, 0, 1.7);
		air(2.08, .366, 2102, 126, .41, .06, .79, .27, .14);
		kick(h, 1.21, .84);
		air(h, .86, 3710, 70, .46, 0, .71, .001, 4.6, .43);
		tone(h + .03, 2.2, 93, 30, .47, .03, .015, 3.8, 6, .37);
		for (const s of [-1, 1]) {
			air(h + .037, 2.3, 179, 40, .61, .43 * s, .77, .064, 3.95);
			air(h + .127, 1.93, 750, 129, .42, .73 * s, .81, .069, 3.22);
		}
		rubble(h + .067, 122, .71);
		rubble(h + .79, 52, 1.34);
		for (let j = 0; j < 10; j++) {
			const x = j / 10, p = rndpan() * .72;
			air(h + .102 + x ** 1.52, .39, 322, 61, .42 - .31 * x, p, .66, .004, 5.22);
			tone(h + .162 + x ** 1.52, .54, 127 + 71 * rnd(), 45, .28 - .19 * x, p, .005, 4.2, 20, 2);
		}
		flurry(h + .17, 154, 2.14, .09, 2678, 0);
	} else if (spec.id === "thorn-rush") {
		for (let i = 0; i < 3; i++) {
			const at = knocks[i], p = .57 - .17 * i;
			pass(at - .14, .433, .317, 1.23 + i * .14, 0, 1.37);
			air(at - .103, .121, 875, 6956, .37, p * .86, 1.89, .103, .11);
			tone(at - .111, .131, 433, 1788, .125, p, .072, 1.44);
			kick(at, .43, 1.57 - i * .15);
			ring(at + .005, [
				319,
				433,
				357
			][i], .26, p, .26, [
				1,
				1.577,
				1.928,
				3.91
			]);
			air(at, .27, 631, 174, .33, p, 3.41, .003, 5);
			tone(at + .011, .36, 196, 103, .37, -.12, .009, 4, 27, .21);
			air(at, .18, 8810, 723, .48, p, 1.01, 4e-4, 6);
			for (let j = 0; j < 8; j++) {
				const t = at + .012 + .18 * rnd() ** 2, f = 336 + 421 * rnd();
				air(t, .079, 1.9 * f, f * .61, .25, p, 1.8, .001, 5.8);
				tone(t, .103, f, f * .54, .13, p, .001, 6.9, 47, .65);
			}
			flurry(at + .061, 24, .592, .12, 3176, 1);
		}
		for (let i = 0; i < 14; i++) {
			const t = 1.84 + i * .086, f = [
				392,
				493.88,
				587.33,
				739.99,
				880,
				987.77,
				1174.66
			][i % 7];
			const p = rndpan() * .54 + .24;
			air(t, .244, 633, 195, .22, p, 2.86, .005, 4.68);
			tone(t, .102, 169, 412, .164, p, .003, 3.14, 42, 1.01);
			chime(t + .052, f * (i > 6 ? 1.5 : 1), .98, .115, p);
		}
		air(2.017, 1.29, 190, 2710, .179, .19, 1.52, .98, .41);
		tone(2.31, .96, 96, 192, .142, .06, .633, .31, 0, 1.41);
		kick(h, .59, 1.64);
		air(h, .86, 3667, 640, .438, .28, .93, .002, 3.1);
		pass(h + .272, .71, .243, 1.62, .046, -1.21);
		flurry(h + .005, 177, 1.54, .122, 2813, 1);
		for (let j = 0; j < 18; j++) chime(h + .11 + rnd() ** 2 * 1.2, [
			988,
			1174,
			1479,
			1760,
			2349
		][j % 5], .88, .049, rndpan());
	} else if (spec.id === "star-manta") {
		for (let i = 1; i <= 6; i++) {
			let phase = 0;
			voice(0, 2.39, i % 2 ? .37 : -.37, .145 / i, (t, x) => {
				const hz = 77.78 * (1 + .652 * sin(x * 3.81 - .13) + .019 * sin(t * 15.7 + i * .34)) * (i + .014 * (i % 2));
				phase += hz * TAU / rate;
				return sin(phase + .58 * sin(phase * 2.001)) * sin(Math.PI * x) ** .83;
			});
		}
		for (const s of [-1, 1]) {
			air(.01, 1.73, 1654, 206, .19, s * .76, .63, .04, 3);
			air(.005, 2.21, 259, 941, .144, s * .47, .66, .42, 1.36);
			tone(.25, 1.78, 257 + s * 1.9, 513 + s * 2.01, .069, s * .67, .74, .77);
		}
		flurry(.03, 97, 1.34, .079, 1562, 2);
		for (let i = 0; i < 3; i++) {
			const t = [
				.27,
				.863,
				1.539
			][i];
			pass(t, .63, .261, .521, (i - 1) * -.37, i === 1 ? -1 : 1);
			air(t, .53, 152, 63, .34, .17, .97, .048, 3.21);
			chime(t + .14, [
				622,
				932,
				1244
			][i], 1.38, .077, i === 0 ? .62 : -.62);
		}
		pass(2.19, .44, .396, .66, 0, 1.29);
		const dive = knocks[0];
		tone(dive, .56, 101, 43, .6, 0, .031, 3.9, 12, .58);
		air(dive, 1.39, 266, 986, .41, .12, .68, .03, 2.17);
		for (const s of [-1, 1]) {
			air(dive + .06, 1.46, 3023, 1020, .24, .62 * s, .86, .182, 2.56);
			air(h + .02, 1.86, 386, 68, .54, .52 * s, .73, .041, 3.27);
			air(h + .051, 2.09, 2316, 491, .29, .78 * s, .81, .117, 2.53);
			air(h + .64, 1.24, 2147, 614, .18, .78 * s, .83, .389, 2.1);
		}
		tone(h + .022, 1.75, 123, 31, .55, 0, .011, 3.6, 9, .55);
		air(h, .676, 141, 73, .635, 0, .77, .062, 3.3);
		flurry(dive, 377, 2.456, .119, 1464, 2);
		flurry(h + .396, 116, 1.494, .126, 521, 2);
		for (let i = 0; i < 36; i++) {
			const x = rnd();
			air(h + x ** 1.24 * 1.22, .12 + .28 * rnd(), 855, 146, .172 * (1 - .5 * x), rndpan(), .72, .019, 3.1);
		}
		for (let j = 0; j < 10; j++) chime(h + .074 + .121 * j, [
			622,
			932,
			1396,
			1864,
			2489
		][j % 5], 1.22, .054 - j * .003, rndpan());
	} else throw new RangeError("Unknown attack " + spec.id);
	const delay = [
		.0373,
		.04253,
		.04991,
		.05771,
		.0664,
		.0723,
		.0862,
		.0915
	].map((d) => new Float32Array(Math.round(d * rate)));
	const stage = new Float64Array(delay.length);
	let leftDC = 0, rightDC = 0, energy = 0;
	for (let i = 0; i < N; i++) {
		let sum = 0, a = 0, b = 0;
		for (let j = 0; j < 8; j++) {
			const line = delay[j];
			stage[j] += .54 * (line[i % line.length] - stage[j]);
			sum += stage[j];
			a += (j & 1 ? 1 : -1) * stage[j];
			b += (j & 2 ? 1 : -1) * stage[j];
		}
		for (let j = 0; j < 8; j++) {
			const line = delay[j];
			line[i % line.length] = (j & 1 ? L[i] : R[i]) * (j & 4 ? .276 : -.276) + .73 * (stage[j] - sum * .25);
		}
		leftDC += .0029 * (L[i] - leftDC);
		rightDC += .0029 * (R[i] - rightDC);
		const taper = sat((N - i - 1) / (.13 * rate));
		L[i] = tanh((L[i] - leftDC + a * .29) * .94) * taper;
		R[i] = tanh((R[i] - rightDC + b * .29) * .94) * taper;
		energy += L[i] * L[i] + R[i] * R[i];
	}
	const level = min(1.81, .144 / sqrt(energy / (N * 2)));
	for (const ch of [L, R]) for (let i = 0; i < N; i++) ch[i] = .86 * tanh(ch[i] * level * 1.21);
	return [L, R];
}

// source/fx/player.mjs
function createPlayer(parent, { audioContext = null, destination = audioContext?.destination, voices = 4, seed = 42 } = {}) {
	if (!Number.isInteger(voices) || voices < 1) throw new RangeError("Use at least one voice");
	const bank = /* @__PURE__ */ new Map(), sounds = /* @__PURE__ */ new Map(), active = [];
	function allocate(id) {
		if (!catalog.some((s) => s.id === id)) throw new RangeError("Unknown attack " + id);
		const existing = bank.get(id) ?? [];
		if (!bank.has(id)) bank.set(id, existing);
		let slot = existing.find((s) => !s.playing);
		if (!slot) {
			const effect = createAttack(id, { seed: seed + existing.length });
			parent.add(effect.root);
			slot = {
				effect,
				playing: false,
				serial: 0
			};
			existing.push(slot);
		}
		return slot;
	}
	function warm(id) {
		if (!bank.has(id)) allocate(id);
		if (audioContext && !sounds.has(id)) {
			const pcm = synth(catalog.find((s) => s.id === id));
			const buf = audioContext.createBuffer(2, pcm[0].length, 48e3);
			pcm.forEach((a, c) => buf.copyToChannel(a, c));
			sounds.set(id, buf);
		}
	}
	function stop(slot) {
		if (!slot.playing) return;
		slot.playing = false;
		slot.effect.seek(0);
		active.splice(active.indexOf(slot), 1);
		if (slot.audio) {
			const t = audioContext.currentTime;
			slot.gain.gain.setTargetAtTime(0, t, .006);
			slot.audio.stop(t + .04);
			slot.audio = null;
		}
		slot.callback = slot.strike = null;
		slot.gain = null;
	}
	function cast(id, position = new Vector3(), { duration = 5, scale = 1, intensity = 1, tint = 0xffffff, yaw = 0, volume = .75, onImpact, onStrike } = {}) {
		if (![
			duration,
			5 / duration,
			scale,
			yaw,
			volume,
			intensity,
			position.x,
			position.y,
			position.z
		].every(Number.isFinite) || duration <= 0 || scale <= 0 || intensity < 0 || volume < 0) throw new RangeError("Use finite coordinates, positive duration and scale, and nonnegative intensity and volume");
		for (const fn of [onStrike, onImpact]) if (fn != null && typeof fn !== "function") throw new TypeError("Expected an event callback");
		warm(id);
		if (active.length >= voices) stop(active[0]);
		const slot = allocate(id), fx = slot.effect, serial = ++slot.serial;
		slot.playing = true;
		slot.rate = 5 / duration;
		slot.callback = onImpact;
		slot.strike = onStrike;
		slot.cursor = 0;
		fx.root.position.copy(position);
		fx.root.rotation.set(0, yaw, 0);
		fx.root.scale.setScalar(scale);
		fx.uni.uGain.value = intensity;
		fx.uni.uTint.value.set(tint);
		fx.seek(0);
		if (audioContext && volume > 0) {
			const node = audioContext.createBufferSource(), gain = audioContext.createGain();
			node.buffer = sounds.get(id);
			node.playbackRate.value = slot.rate;
			gain.gain.value = volume;
			node.connect(gain);
			gain.connect(destination);
			node.onended = () => {
				node.disconnect();
				gain.disconnect();
			};
			node.start();
			slot.audio = node;
			slot.gain = gain;
		}
		active.push(slot);
		return {
			impactAfter: fx.spec.hit / slot.rate,
			get playing() {
				return slot.playing && slot.serial === serial;
			},
			stop: () => {
				if (slot.serial === serial) stop(slot);
			}
		};
	}
	function update(seconds) {
		if (seconds < 0 || !Number.isFinite(seconds)) throw new RangeError("Expected delta seconds");
		for (const [slot, serial] of active.map((s) => [s, s.serial])) {
			if (!slot.playing || serial !== slot.serial) continue;
			const f = slot.effect, { id, hits } = f.spec;
			f.update(seconds * slot.rate);
			while (slot.playing && serial === slot.serial && slot.cursor < hits.length) {
				const index = slot.cursor, hit = hits[index];
				if (f.time + 1e-9 < hit.at) break;
				slot.cursor++;
				const final = slot.cursor === hits.length;
				if (!slot.strike && !(final && slot.callback)) continue;
				const root = f.root, scale = root.scale.x;
				const position = new Vector3(hit.x, 0, hit.z).multiplyScalar(scale).applyQuaternion(root.quaternion).add(root.position);
				if (slot.strike) slot.strike({
					id,
					index,
					final,
					kind: hit.kind,
					time: hit.at / slot.rate,
					position: position.clone(),
					radius: hit.radius * scale
				});
				if (final && slot.playing && serial === slot.serial && slot.callback) slot.callback(position, id);
			}
			if (serial === slot.serial && f.time >= 5 - 1e-9) stop(slot);
		}
	}
	function dispose() {
		for (const s of [...active]) stop(s);
		for (const list of bank.values()) for (const s of list) s.effect.dispose();
		bank.clear();
		sounds.clear();
	}
	return {
		cast,
		update,
		warm,
		dispose,
		get count() {
			return active.length;
		}
	};
}

export { catalog, createAttack, createPlayer, synth };