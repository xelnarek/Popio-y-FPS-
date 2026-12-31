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
