/**
 * High-fidelity GLSL shaders for the Mandelbulb GPU Volume Shader BM.
 * Recreates the vibrant emerald/lime interior canyons, burnt-orange terraced ledges,
 * electric magenta-violet protruding fins, and cobalt-teal outer bulbous tufts
 * suspended in a pure black void, matching the user's reference image.
 */

export const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

const vec2 QUAD[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);

void main() {
  gl_Position = vec4(QUAD[gl_VertexID], 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;

out vec4 fragColor;

uniform vec2 uResolution;
uniform mat3 uRotation;
uniform float uZoom;
uniform float uPower;
uniform float uTime;
uniform int uMaxSteps;
uniform int uIterations;
uniform int uVolumeSamples;
uniform int uShadowSteps;
uniform int uAoSteps;

const float BAILOUT = 3.6;
const float BOUND_RADIUS = 1.42;

// High-saturation jewel-tone Mandelbulb palette matched directly to the reference image:
// deep emerald/lime recessed valleys -> fiery burnt-orange/amber shelves -> magenta/royal-violet fins -> cobalt/teal/emerald crown tips
vec3 fractalPalette(float t, float radial, float ridge, float fold) {
  float h = clamp(t, 0.0, 1.0);

  vec3 cEmeraldDeep = vec3(0.02, 0.24, 0.08);
  vec3 cLime        = vec3(0.18, 0.62, 0.04);
  vec3 cChartreuse  = vec3(0.50, 0.68, 0.02);
  vec3 cOrange      = vec3(0.76, 0.25, 0.01);
  vec3 cCrimson     = vec3(0.68, 0.03, 0.24);
  vec3 cMagenta     = vec3(0.56, 0.03, 0.50);
  vec3 cViolet      = vec3(0.22, 0.04, 0.62);
  vec3 cCobalt      = vec3(0.03, 0.16, 0.64);
  vec3 cTeal        = vec3(0.02, 0.42, 0.36);
  vec3 cTipGreen    = vec3(0.05, 0.56, 0.18);

  vec3 col;
  if (h < 0.14) {
    col = mix(cEmeraldDeep, cLime, h / 0.14);
  } else if (h < 0.28) {
    col = mix(cLime, cChartreuse, (h - 0.14) / 0.14);
  } else if (h < 0.46) {
    col = mix(cChartreuse, cOrange, (h - 0.28) / 0.18);
  } else if (h < 0.60) {
    col = mix(cOrange, cCrimson, (h - 0.46) / 0.14);
  } else if (h < 0.72) {
    col = mix(cCrimson, cMagenta, (h - 0.60) / 0.12);
  } else if (h < 0.83) {
    col = mix(cMagenta, cViolet, (h - 0.72) / 0.11);
  } else if (h < 0.91) {
    col = mix(cViolet, cCobalt, (h - 0.83) / 0.08);
  } else if (h < 0.96) {
    col = mix(cCobalt, cTeal, (h - 0.91) / 0.05);
  } else {
    col = mix(cTeal, cTipGreen, (h - 0.96) / 0.04);
  }

  // Outer bulbous tufts shift unmistakably into rich royal blue -> teal -> bright emerald tips
  float outerCrown = smoothstep(0.88, 1.18, radial);
  vec3 crownTint = mix(cCobalt, mix(cTeal, cTipGreen, smoothstep(0.96, 1.18, radial)), clamp(ridge * 0.85 + 0.15, 0.0, 1.0));
  col = mix(col, crownTint, outerCrown * 0.72);

  // Sharp protruding fins and central vertical crest take on vivid magenta-violet tones
  float finMask = smoothstep(0.45, 0.88, fold) * (1.0 - outerCrown * 0.55);
  col = mix(col, mix(cMagenta, cViolet, 0.52), finMask * 0.55);

  return col;
}

// Smooth volumetric Mandelbulb distance estimator with multi-trap capture.
// Renders rich sculpted coral lobes matching the reference across the full 3.0 -> 8.0 power range.
vec4 mapFractal(vec3 p) {
  vec3 z = p;
  float dr = 1.0;
  float r = 0.0;

  float trapRadial = 100.0;
  float trapPlane = 100.0;
  float trapRidge = 0.0;
  float trapCore = 100.0;
  float trapIter = 0.0;

  float uNorm = clamp((uPower - 3.0) / 5.0, 0.0, 1.0);
  // Keep dramatic multi-lobed coral silhouette even at 3.0 while genuinely mutating upward to true 8.0
  float blendP = mix(6.5, 8.0, uNorm);
  float phaseOffset = mix(0.24, 0.0, uNorm);

  for (int i = 0; i < 20; i++) {
    if (i >= uIterations) break;
    r = length(z);
    if (r > BAILOUT) break;

    float safeR = max(r, 0.0001);
    float theta = acos(clamp(z.z / safeR, -1.0, 1.0));
    float phi = atan(z.y, z.x);

    float powR = pow(safeR, blendP - 1.0);
    dr = powR * blendP * dr + 1.0;

    float zr = powR * safeR;
    theta = theta * blendP + phaseOffset * sin(phi * 2.0);
    phi = phi * blendP;

    float sinT = sin(theta);
    z = zr * vec3(sinT * cos(phi), sin(phi) * sinT, cos(theta));

    // Subtle ridge crest asymmetry echoing the central slicing fin in the reference
    float crest = mix(0.032, 0.012, uNorm);
    z.x += crest * sin(z.y * 2.1) / (float(i) + 1.8);
    z += p;

    trapRadial = min(trapRadial, r);
    trapCore = min(trapCore, length(z));
    trapPlane = min(trapPlane, abs(z.y * 0.55 + z.x * 0.35));
    trapRidge = max(trapRidge, abs(sin(theta * 1.4 + phi)));
    trapIter = float(i + 1);
  }

  float dist = 0.5 * log(max(r, 0.0001)) * r / max(dr, 0.0001);
  float iterNorm = trapIter / max(float(uIterations), 1.0);
  return vec4(dist, trapRadial, trapPlane, mix(iterNorm, trapRidge, 0.45));
}

float mapDE(vec3 p) {
  return mapFractal(p).x;
}

vec3 calcNormal(vec3 p, float eps) {
  vec2 e = vec2(eps, -eps);
  return normalize(
    e.xyy * mapDE(p + e.xyy) +
    e.yyx * mapDE(p + e.yyx) +
    e.yxy * mapDE(p + e.yxy) +
    e.xxx * mapDE(p + e.xxx)
  );
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 6; i++) {
    if (i >= uAoSteps) break;
    float h = 0.014 + 0.058 * float(i);
    float d = mapDE(pos + h * nor);
    occ += (h - d) * sca;
    sca *= 0.70;
  }
  return clamp(1.0 - 2.6 * occ, 0.02, 1.0);
}

float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 64; i++) {
    if (i >= uShadowSteps) break;
    float h = mapDE(ro + rd * t);
    if (h < 0.001) return 0.12;
    res = min(res, 9.0 * h / t);
    t += clamp(h * 0.85, 0.01, 0.12);
    if (t > maxt) break;
  }
  return clamp(res, 0.12, 1.0);
}

vec2 intersectSphere(vec3 ro, vec3 rd, float radius) {
  float b = dot(ro, rd);
  float c = dot(ro, ro) - radius * radius;
  float h = b * b - c;
  if (h < 0.0) return vec2(1.0, -1.0);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}

void main() {
  // Shift fractal center upward so it floats cleanly above the bottom mode selector on pure black
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / min(uResolution.x, uResolution.y);
  uv.y -= 0.095;

  vec3 ro = vec3(0.0, 0.0, uZoom);
  vec3 rd = normalize(vec3(uv, -1.62));

  mat3 invRot = transpose(uRotation);
  ro = invRot * ro;
  rd = normalize(invRot * rd);

  vec2 hit = intersectSphere(ro, rd, BOUND_RADIUS);
  if (hit.x > hit.y) {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float t = max(hit.x, 0.0);
  float tEnd = hit.y;
  vec4 lastMap = vec4(1.0);
  bool found = false;
  vec3 volAccum = vec3(0.0);
  float epsBase = 0.00085 * (uZoom / 4.35);

  for (int i = 0; i < 360; i++) {
    if (i >= uMaxSteps) break;
    vec3 p = ro + rd * t;
    vec4 m = mapFractal(p);
    float d = m.x;

    // Subtle deep jewel-tone volumetric scatter near silhouettes (never hazy/pastel)
    if (i < uVolumeSamples * 3 && d < 0.045) {
      float density = exp(-d * 48.0) * 0.005;
      float vt = clamp((length(p) - 0.56) / 0.72, 0.0, 1.0);
      volAccum += fractalPalette(vt, length(p), m.w, 0.35) * density;
    }

    float hitEps = epsBase * max(0.85, t * 0.42);
    if (d < hitEps) {
      lastMap = m;
      found = true;
      break;
    }

    // Conservative step factor eliminates black void crack/speckle artifacts on thin coral fronds
    t += max(d * 0.52, hitEps * 0.65);
    if (t > tEnd) break;
  }

  if (!found) {
    fragColor = vec4(clamp(volAccum * 0.20, 0.0, 0.05), 1.0);
    return;
  }

  vec3 pos = ro + rd * t;
  float normEps = epsBase * max(1.4, t * 0.62);
  vec3 nor = calcNormal(pos, normEps);

  float ao = calcAO(pos, nor);

  // Calibrated spatial + orbit-trap hue mapping matching reference image proportions:
  // ~40% luminous emerald/lime inner valleys, ~20% warm burnt-orange coral ledges,
  // ~22% deep magenta-violet vertical fins, ~18% cobalt-teal-emerald outer crown tips.
  float radial = length(pos);
  float rNorm = clamp((radial - 0.64) / 0.56, 0.0, 1.0);
  float trapNorm = clamp((lastMap.y - 0.42) / 0.58, 0.0, 1.0);
  float planeWave = 0.5 + 0.5 * sin(pos.x * 2.8 - pos.y * 2.0 + lastMap.z * 2.2);

  float colorIndex = clamp(
    0.44 * rNorm +
    0.34 * trapNorm +
    0.14 * planeWave -
    0.12 * (1.0 - ao),
    0.0,
    1.0
  );

  // Highlight sharp ridges facing perpendicular to radial vector as magenta/violet fins
  float foldAmount = 1.0 - clamp(abs(dot(nor, normalize(pos + 0.0001))), 0.0, 1.0);
  vec3 albedo = fractalPalette(colorIndex, radial, lastMap.w, foldAmount);

  // Sculptural recessed canyons glow rich emerald/lime-chartreuse like the reference core
  vec3 canyonGreen = mix(vec3(0.05, 0.48, 0.14), vec3(0.32, 0.72, 0.06), smoothstep(0.60, 0.90, radial));
  float canyonMask = smoothstep(0.95, 0.72, radial) * smoothstep(0.28, 0.78, colorIndex < 0.7 ? 1.0 - foldAmount : 0.2);
  albedo = mix(albedo, canyonGreen, canyonMask * 0.62);

  // Mid-terrace shelves carry rich burnt orange / golden amber warmth
  float orangeShelf = smoothstep(0.76, 0.88, radial) * smoothstep(1.02, 0.88, radial) * smoothstep(0.30, 0.65, abs(nor.y));
  albedo = mix(albedo, vec3(0.78, 0.28, 0.02), orangeShelf * 0.48);

  // Sculptural three-point lighting travelling with camera orientation
  vec3 keyDir = normalize(invRot * normalize(vec3(0.38, 0.72, 0.58)));
  vec3 fillDir = normalize(invRot * normalize(vec3(-0.76, -0.22, 0.42)));
  vec3 rimDir = normalize(invRot * normalize(vec3(-0.18, 0.52, -0.82)));

  float shadow = calcSoftShadow(pos + nor * normEps * 2.2, keyDir, 0.014, 0.68);

  float diffKey = max(dot(nor, keyDir), 0.0);
  float diffFill = max(dot(nor, fillDir), 0.0);
  float fresnel = pow(clamp(1.0 - max(dot(nor, -rd), 0.0), 0.0, 1.0), 3.0);
  float rimLight = max(dot(nor, rimDir), 0.0) * 0.35 + fresnel * 0.65;

  // Controlled velvet specular (no white blowout)
  vec3 halfVec = normalize(keyDir - rd);
  float spec = pow(max(dot(nor, halfVec), 0.0), 26.0) * 0.14;

  // Luminous emerald/orange core bounce lighting inside deep canyons
  float coreBounce = smoothstep(0.95, 0.48, radial) * (0.35 + 0.65 * ao);

  vec3 col = vec3(0.0);
  col += albedo * (0.24 + 1.08 * diffKey * shadow) * vec3(1.03, 0.99, 0.95);
  col += albedo * 0.34 * diffFill;
  col += albedo * 0.16 * ao;
  col += albedo * coreBounce * 0.38;
  col += albedo * rimLight * 0.30;
  col += mix(albedo, vec3(1.0), 0.25) * spec * shadow;
  col += volAccum * 0.22 * ao;

  // Deep crevice occlusion creates unmistakable reference sculptural depth
  col *= mix(0.18, 1.18, ao);

  // Rich ACES-style curve + saturation boost with restrained gamma (prevents pastel washout)
  col = max(col, vec3(0.0));
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, 1.28);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 1.38));

  fragColor = vec4(col, 1.0);
}
`;

/**
 * Software WebGL detector so headless Chromium / SwiftShader remains responsive
 * while real GPUs run the full extreme Volume Shader BM workload.
 */
export function detectSoftwareWebGL(gl: WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|mesa offscreen|virtualbox/i.test(renderer)) {
        return true;
      }
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    if (/swiftshader|llvmpipe|software|mesa offscreen/i.test(baseRenderer)) {
      return true;
    }
  } catch {
    // Ignore extension query errors
  }
  return false;
}
