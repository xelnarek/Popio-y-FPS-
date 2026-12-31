import * as THREE from 'three';

export function createVoidSkyShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMadness: { value: 0 },
      uLight: { value: 1 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uMadness;
      uniform float uLight;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.07;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float y = d.y;

        // Abyssal base palette: purple-obsidian zenith, crimson-plum horizon, dark void nadir
        vec3 zenith = vec3(0.035, 0.018, 0.065);
        vec3 horizon = mix(vec3(0.18, 0.045, 0.09), vec3(0.28, 0.08, 0.06), uMadness * 0.6);
        vec3 nadir = vec3(0.04, 0.01, 0.045);

        vec3 col = y >= 0.0
          ? mix(horizon, zenith, pow(clamp(y, 0.0, 1.0), 0.58))
          : mix(horizon, nadir, pow(clamp(-y, 0.0, 1.0), 0.65));

        // Swirling nebula clouds
        vec2 uv = vec2(atan(d.x, d.z) * 1.4, y * 2.5);
        float n1 = fbm(uv + vec2(uTime * 0.018, -uTime * 0.008));
        float n2 = fbm(uv * 2.1 - vec2(uTime * 0.024, uTime * 0.012) + n1 * 0.8);
        float cloud = smoothstep(0.32, 0.88, n2);

        vec3 nebulaViolet = vec3(0.24, 0.08, 0.34);
        vec3 nebulaCrimson = vec3(0.46, 0.08, 0.09);
        vec3 cloudCol = mix(nebulaViolet, nebulaCrimson, smoothstep(-0.2, 0.4, n1) + uMadness * 0.3);
        col += cloudCol * cloud * (0.28 + 0.25 * (1.0 - abs(y)));

        // Faint horizon ash rim glow & north eclipse atmospheric scattering
        float band = exp(-abs(y - 0.02) * 6.8);
        col += vec3(0.46, 0.14, 0.09) * band * (0.34 + 0.38 * uLight);

        // Subtle north eclipse volumetric haze behind the Black Sun
        float northGlow = max(0.0, dot(normalize(d.xz + vec2(0.0001)), vec2(0.0, -1.0)));
        float sunHaze = pow(northGlow, 5.0) * exp(-abs(y - 0.28) * 3.8);
        col += mix(vec3(0.58, 0.2, 0.08), vec3(0.46, 0.14, 0.62), uMadness * 0.45) * sunHaze * 0.48;

        // Faint occult arc ring high in the sky
        float zenithDist = abs(y - 0.62);
        float halo = exp(-zenithDist * zenithDist * 380.0) * (0.28 + 0.22 * sin(atan(d.x, d.z) * 12.0 + uTime * 0.18));
        col += vec3(0.75, 0.56, 0.42) * halo * 0.28;

        // Crisp tiny circular distant stars high in sky
        vec2 starGrid = uv * 58.0;
        vec2 starCell = floor(starGrid);
        vec2 starLocal = fract(starGrid) - 0.5;
        float st = hash(starCell);
        if (st > 0.983 && y > 0.12) {
          float dotMask = smoothstep(0.16, 0.03, length(starLocal));
          float twinkle = 0.5 + 0.5 * sin(uTime * 2.4 + st * 90.0);
          vec3 stCol = st > 0.994 ? vec3(1.0, 0.72, 0.55) : vec3(0.95, 0.88, 0.78);
          col += stCol * dotMask * twinkle * 0.82;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createBlackSunShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uMadness: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uMadness;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.2, 289.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);

        // Gravitational lensing warp
        float warp = 1.0 / (max(r, 0.22) * 2.2);
        float swirl = noise(vec2(a * 3.0 + uTime * 0.35 + warp * 1.4, r * 6.0 - uTime * 0.25));
        float swirl2 = noise(vec2(a * 6.0 - uTime * 0.55, r * 10.0 + uTime * 0.4));

        // Black event horizon disc
        float coreMask = smoothstep(0.32, 0.35, r);
        float ring = exp(-pow((r - 0.365) * 14.5, 2.0));
        float corona = exp(-max(0.0, r - 0.34) * 3.6) * (0.55 + 0.5 * swirl);

        // Horizontal bent accretion disk flare
        float diskDist = abs(p.y / (0.14 + r * 0.05));
        float diskMask = exp(-diskDist * diskDist * 1.2) * exp(-max(0.0, r - 0.33) * 2.1) * smoothstep(0.28, 0.37, r);

        // Fine radial plasma rays behind eclipse corona
        float rays = pow(0.5 + 0.5 * sin(a * 14.0 + swirl * 3.2 - uTime * 0.32), 4.0) * exp(-max(0.0, r - 0.35) * 2.8);

        vec3 ember = mix(vec3(0.92, 0.38, 0.10), vec3(0.84, 0.10, 0.11), uMadness * 0.55 + swirl2 * 0.38);
        vec3 voidViolet = vec3(0.46, 0.16, 0.72);
        vec3 boneHot = vec3(0.96, 0.78, 0.52);

        vec3 col = vec3(0.0);
        col += mix(voidViolet, ember, smoothstep(0.22, 0.85, swirl)) * corona * 1.15;
        col += mix(ember, boneHot, 0.28) * rays * 0.65;
        col += mix(ember, boneHot, 0.42) * ring * 1.38;
        col += mix(ember, boneHot, 0.32 * swirl2) * diskMask * 1.15;

        // Sharp pure black center inside event horizon
        float innerBlack = 1.0 - coreMask;
        col = mix(col, vec3(0.008, 0.003, 0.014), innerBlack * 0.99);

        float alpha = clamp(max(innerBlack, max(ring * 1.1, max(corona * 0.85, max(diskMask * 0.92, rays * 0.62)))), 0.0, 1.0);
        alpha *= smoothstep(1.0, 0.78, r);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function createGiantEyeShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPupilSize: { value: 0.22 },
      uMadness: { value: 0 },
      uLight: { value: 1 },
      uAlert: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPupilSize;
      uniform float uMadness;
      uniform float uLight;
      uniform float uAlert;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // Sphere UV mapped with front centered at (0.5, 0.5)
        vec2 p = (vUv - vec2(0.5, 0.5)) * vec2(2.0, 2.0);
        float r = length(p);
        float a = atan(p.y, p.x);

        // Sclera with eldritch red veins
        float veinNoise = noise(vec2(a * 6.0, r * 5.0 + sin(a * 9.0) * 0.4));
        float vein = pow(smoothstep(0.56, 0.92, veinNoise), 2.5) * smoothstep(0.2, 0.65, r);
        vec3 sclera = mix(vec3(0.84, 0.78, 0.68), vec3(0.58, 0.14, 0.12), vein * (0.65 + uMadness * 0.35));

        // Iris with radial fibers and pulsing inner rune halo
        float fiber = noise(vec2(a * 22.0 + uTime * 0.14, r * 16.0));
        float irisRing = exp(-pow((r - 0.21) * 28.0, 2.0)) * (0.5 + 0.5 * sin(uTime * 3.0 + a * 8.0));
        float irisEdge = smoothstep(0.39, 0.32, r);
        vec3 irisInner = mix(vec3(0.98, 0.58, 0.14), vec3(1.0, 0.18, 0.12), uMadness * 0.55 + uAlert * 0.45);
        vec3 irisOuter = mix(vec3(0.46, 0.12, 0.28), vec3(0.76, 0.07, 0.07), uMadness * 0.6);
        vec3 irisCol = mix(irisInner, irisOuter, smoothstep(0.12, 0.36, r)) * (0.76 + 0.62 * fiber);
        irisCol += vec3(1.0, 0.82, 0.42) * irisRing * (0.28 + uAlert * 0.35);

        // Vertical slit pupil dilates with low light & madness + tiny tremor
        float tremor = uMadness > 0.3 ? sin(uTime * 27.0) * 0.008 * uMadness : 0.0;
        float slitWidth = mix(0.042, 0.165, clamp(uPupilSize, 0.0, 1.0));
        float slitDist = length(vec2((p.x + tremor) / slitWidth, p.y / 0.29));
        float pupil = smoothstep(1.0, 0.7, slitDist);

        // Dark limbal ring around iris
        float limbus = exp(-pow((r - 0.358) * 26.0, 2.0));

        vec3 col = mix(sclera, irisCol, irisEdge);
        col = mix(col, vec3(0.03, 0.01, 0.025), limbus * 0.9);
        col = mix(col, vec3(0.01, 0.004, 0.015), pupil);

        // Wet cornea specular glint + eerie rim
        vec3 n = normalize(vNormal);
        vec3 vd = normalize(vViewPos);
        vec3 lightDir = normalize(vec3(0.35, 0.55, 0.75));
        vec3 h = normalize(lightDir + vd);
        float spec = pow(max(dot(n, h), 0.0), 64.0) * 0.85;
        float rim = pow(1.0 - max(dot(n, vd), 0.0), 3.0);

        col += vec3(1.0, 0.92, 0.78) * spec;
        col += mix(vec3(0.62, 0.28, 0.9), vec3(0.95, 0.25, 0.16), uMadness) * rim * (0.65 + 0.45 * uAlert);

        // Self-lit eerie glow
        gl_FragColor = vec4(col * (0.9 + 0.25 * uAlert), 1.0);
      }
    `,
  });
}

export function createShockwaveShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(0x9c5ce6) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPos))), 2.2);
        float fade = pow(1.0 - uProgress, 1.6);
        vec3 col = mix(uColor, vec3(0.98, 0.88, 0.7), fresnel * 0.5);
        gl_FragColor = vec4(col * 1.4, fresnel * fade * 0.85);
      }
    `,
  });
}

export function createEyeBeaconShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uActive: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uActive;
      varying vec2 vUv;
      void main() {
        float bands = 0.6 + 0.4 * sin(vUv.y * 28.0 - uTime * 5.0 + sin(vUv.x * 16.0 + uTime * 2.0));
        float vertFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        vec3 col = mix(vec3(0.62, 0.34, 0.94), vec3(0.94, 0.64, 0.32), bands * 0.45);
        float alpha = bands * vertFade * 0.52 * uActive;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function createVortexShader(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float spiral = sin(a * 5.0 + 9.0 / max(r, 0.18) - uTime * 8.0);
        float bands = smoothstep(-0.15, 0.85, spiral);
        float ring = exp(-pow((r - 0.42) * 5.2, 2.0));
        vec3 col = mix(vec3(0.46, 0.14, 0.88), vec3(0.95, 0.56, 0.24), ring * 0.65);
        float alpha = clamp((bands * 0.6 + ring * 0.8) * smoothstep(1.0, 0.12, r) * uIntensity, 0.0, 1.0);
        gl_FragColor = vec4(col * 1.4, alpha);
      }
    `,
  });
}

export function createFloorSigilShader(map: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: map },
      uTime: { value: 0 },
      uBell: { value: 0 },
      uColor: { value: new THREE.Color(0xc87a4a) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uBell;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float pulse = 0.72 + 0.28 * sin(uTime * 2.0 + length(vUv - 0.5) * 14.0);
        vec3 col = mix(uColor, vec3(0.98, 0.84, 0.58), uBell * 0.55);
        float alpha = tex.a * (0.24 + uBell * 0.42) * pulse;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export interface GothicAtmosphereUniforms {
  uAtmTime: { value: number };
  uAtmMadness: { value: number };
  uAtmLight: { value: number };
  uAtmKeyLightDir: { value: THREE.Vector3 };
  uAtmPlayerPos: { value: THREE.Vector3 };
  uAtmFogColor: { value: THREE.Color };
  uAtmShadowContrast: { value: number };
  uAtmMistOpacity: { value: number };
  uAtmShaftIntensity: { value: number };
}

export function createGothicAtmosphereUniforms(): GothicAtmosphereUniforms {
  return {
    uAtmTime: { value: 0 },
    uAtmMadness: { value: 0 },
    uAtmLight: { value: 0.88 },
    uAtmKeyLightDir: { value: new THREE.Vector3(16, 26, 18).normalize() },
    uAtmPlayerPos: { value: new THREE.Vector3(0, 0, 19.5) },
    uAtmFogColor: { value: new THREE.Color(0x1b0e20) },
    uAtmShadowContrast: { value: 0.45 },
    uAtmMistOpacity: { value: 0.2 },
    uAtmShaftIntensity: { value: 1.0 },
  };
}

export function enhanceMaterialWithGothicAtmosphere(
  material: THREE.MeshStandardMaterial,
  uniforms: GothicAtmosphereUniforms,
  options?: { heightFogScale?: number; shadowWeight?: number },
): THREE.MeshStandardMaterial {
  const heightFogScale = options?.heightFogScale ?? 1.0;
  const shadowWeight = options?.shadowWeight ?? 1.0;

  material.customProgramCacheKey = () => `gothic_atm_${heightFogScale.toFixed(2)}_${shadowWeight.toFixed(2)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uAtmTime = uniforms.uAtmTime;
    shader.uniforms.uAtmMadness = uniforms.uAtmMadness;
    shader.uniforms.uAtmLight = uniforms.uAtmLight;
    shader.uniforms.uAtmKeyLightDir = uniforms.uAtmKeyLightDir;
    shader.uniforms.uAtmPlayerPos = uniforms.uAtmPlayerPos;
    shader.uniforms.uAtmFogColor = uniforms.uAtmFogColor;
    shader.uniforms.uAtmShadowContrast = uniforms.uAtmShadowContrast;
    shader.uniforms.uAtmHeightFogScale = { value: heightFogScale };
    shader.uniforms.uAtmShadowWeight = { value: shadowWeight };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vAtmWorldPos;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vAtmWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uAtmTime;
        uniform float uAtmMadness;
        uniform float uAtmLight;
        uniform vec3 uAtmKeyLightDir;
        uniform vec3 uAtmPlayerPos;
        uniform vec3 uAtmFogColor;
        uniform float uAtmShadowContrast;
        uniform float uAtmHeightFogScale;
        uniform float uAtmShadowWeight;
        varying vec3 vAtmWorldPos;

        float atmHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float atmNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(atmHash(i), atmHash(i + vec2(1.0, 0.0)), u.x),
            mix(atmHash(i + vec2(0.0, 1.0)), atmHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float atmFbm(vec2 p) {
          float s = 0.0;
          float a = 0.5;
          for (int i = 0; i < 2; i++) {
            s += a * atmNoise(p);
            p = p * 2.08 + vec2(11.3, 7.1);
            a *= 0.5;
          }
          return s;
        }`,
      )
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        // 1. Dynamic volumetric light shafts & cathedral pillar shadow projection
        vec3 sunDir = normalize(uAtmKeyLightDir);
        vec2 shadowProj = vAtmWorldPos.xz - sunDir.xz * (max(0.0, vAtmWorldPos.y + 1.2) / max(0.32, sunDir.y));
        float radialAngle = atan(shadowProj.y, shadowProj.x);
        float radialDist = length(shadowProj);
        float pillarShadowWave = pow(0.5 + 0.5 * cos(radialAngle * 10.0 + sin(radialDist * 0.14) * 0.35), 1.8);
        float ringMask = smoothstep(5.5, 22.0, radialDist);
        float drift = atmFbm(shadowProj * 0.095 + vec2(uAtmTime * 0.06, -uAtmTime * 0.045));
        float volumetricShade = clamp(mix(1.0, 0.42 + 0.58 * (1.0 - pillarShadowWave * 0.72), ringMask * uAtmShadowWeight), 0.25, 1.0);
        float shaftLit = smoothstep(0.46, 0.88, (1.0 - pillarShadowWave) * 0.75 + drift * 0.48) * ringMask * uAtmShadowWeight;

        // Apply chiaroscuro volumetric shadow falloff & warm/violet eclipse god-ray sheen
        float shadeStrength = mix(1.0, volumetricShade, uAtmShadowContrast);
        gl_FragColor.rgb *= shadeStrength;
        vec3 shaftGlowCol = mix(vec3(0.42, 0.20, 0.09), vec3(0.34, 0.10, 0.46), uAtmMadness * 0.82);
        gl_FragColor.rgb += shaftGlowCol * shaftLit * (0.14 + 0.12 * uAtmLight) * smoothstep(38.0, 4.0, length(vAtmWorldPos.xz));

        // 2. Sanity-reactive creeping gothic height fog & swirling abyssal mist
        float camDist = length(vAtmWorldPos - uAtmPlayerPos);
        float closeClarity = smoothstep(1.8, 10.5, camDist);
        float heightFalloff = mix(0.34, 0.15, uAtmMadness);
        float lowMist = exp(-max(0.0, vAtmWorldPos.y + 0.35) * heightFalloff);
        float mistTurbulence = atmFbm(vAtmWorldPos.xz * 0.09 + vec2(uAtmTime * 0.09, -uAtmTime * 0.065) * (1.0 + uAtmMadness * 1.4));
        float mistDensity = clamp(lowMist * (0.14 + 0.44 * uAtmMadness + 0.12 * (1.0 - uAtmLight)) * (0.55 + 0.85 * mistTurbulence) * closeClarity * uAtmHeightFogScale, 0.0, 0.78);

        vec3 sanityMistCol = mix(uAtmFogColor, vec3(0.28, 0.06, 0.34), uAtmMadness * 0.65);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, sanityMistCol, mistDensity);
        `,
      );
  };
  return material;
}

export function createVolumetricShaftShader(
  uniforms: GothicAtmosphereUniforms,
  tintHex: number,
  baseOpacity: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uAtmTime: uniforms.uAtmTime,
      uAtmMadness: uniforms.uAtmMadness,
      uAtmLight: uniforms.uAtmLight,
      uAtmShaftIntensity: uniforms.uAtmShaftIntensity,
      uTint: { value: new THREE.Color(tintHex) },
      uBaseOpacity: { value: baseOpacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uAtmTime;
      uniform float uAtmMadness;
      uniform float uAtmLight;
      uniform float uAtmShaftIntensity;
      uniform vec3 uTint;
      uniform float uBaseOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.2, 289.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float latFade = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265);
        latFade = pow(max(0.0, latFade), 1.65);
        float vertFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 0.85);

        // Animated sweeping volumetric dust motes & dark pillar occlusion ribs
        float ribs = 0.62 + 0.38 * sin(vUv.x * 16.0 + uAtmTime * 0.45 + vUv.y * 2.5);
        float dust = noise(vec2(vUv.x * 6.0 + uAtmTime * 0.08, vUv.y * 8.0 - uAtmTime * 0.22));
        float shadowBand = smoothstep(0.22, 0.78, noise(vec2(vUv.x * 3.2 - uAtmTime * 0.07, vUv.y * 2.0)));

        vec3 madnessTint = mix(uTint, vec3(0.56, 0.18, 0.86), uAtmMadness * 0.62);
        float alpha = latFade * vertFade * (0.45 + 0.55 * fresnel) * (0.55 + 0.45 * dust) * mix(1.0, shadowBand, 0.45 + uAtmMadness * 0.35);
        alpha *= uBaseOpacity * uAtmShaftIntensity * (0.65 + 0.35 * ribs);

        gl_FragColor = vec4(madnessTint * (0.85 + 0.3 * uAtmLight), clamp(alpha, 0.0, 0.5));
      }
    `,
  });
}

export function createSanityMistShader(uniforms: GothicAtmosphereUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uAtmTime: uniforms.uAtmTime,
      uAtmMadness: uniforms.uAtmMadness,
      uAtmLight: uniforms.uAtmLight,
      uAtmMistOpacity: uniforms.uAtmMistOpacity,
      uAtmFogColor: uniforms.uAtmFogColor,
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uAtmTime;
      uniform float uAtmMadness;
      uniform float uAtmLight;
      uniform float uAtmMistOpacity;
      uniform vec3 uAtmFogColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        float dist = length(vWorldPos.xz);
        // Leave inner dais clearer, thicken around columns & perimeter
        float ringMask = smoothstep(5.0, 16.5, dist) * smoothstep(37.5, 29.0, dist);
        float speed = 0.14 + uAtmMadness * 0.24;
        float n1 = noise(vWorldPos.xz * 0.11 + vec2(uAtmTime * speed, -uAtmTime * speed * 0.65));
        float n2 = noise(vWorldPos.xz * 0.23 - vec2(uAtmTime * speed * 0.8, uAtmTime * speed * 0.5) + n1);
        float wisps = smoothstep(0.28 - uAtmMadness * 0.14, 0.84, n1 * 0.55 + n2 * 0.45);

        vec3 baseCol = mix(uAtmFogColor * 1.15, vec3(0.32, 0.08, 0.42), uAtmMadness * 0.55);
        vec3 emberHighlight = vec3(0.45, 0.16, 0.12) * (1.0 - uAtmMadness) * 0.35;
        float alpha = ringMask * wisps * uAtmMistOpacity * (0.8 + 0.25 * (1.0 - uAtmLight));
        gl_FragColor = vec4(baseCol + emberHighlight, clamp(alpha, 0.0, 0.55));
      }
    `,
  });
}

