"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uMouseStrength;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aRandom;
  varying float vElevation;
  varying float vMouse;
  varying float vDepth;

  void main() {
    vec3 p = position;
    float t = uTime;
    float e = sin(p.x * 0.32 + t * 0.7) * 0.45
            + sin(p.z * 0.45 + t * 0.55) * 0.35
            + sin((p.x + p.z) * 0.22 + t * 0.35) * 0.45;

    float d = distance(p.xz, uMouse);
    float ripple = exp(-d * d * 0.06) * uMouseStrength;
    e += ripple * (sin(d * 1.4 - t * 3.2) * 0.55 + 1.1);
    p.y += e;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (1.0 + ripple * 1.4 + aRandom * 0.5) / -mv.z;

    vElevation = e;
    vMouse = ripple;
    vDepth = -mv.z;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying float vElevation;
  varying float vMouse;
  varying float vDepth;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float alpha = smoothstep(0.5, 0.05, r);

    vec3 color = mix(uColorA, uColorB, smoothstep(-0.9, 1.3, vElevation));
    color = mix(color, uColorC, clamp(vMouse, 0.0, 1.0));

    float fade = smoothstep(42.0, 10.0, vDepth) * smoothstep(2.0, 6.0, vDepth);
    float glow = 0.28 + smoothstep(-1.0, 1.6, vElevation) * 0.45 + vMouse * 0.6;
    gl_FragColor = vec4(color, alpha * glow * fade);
  }
`;

function Wave({ cols, rows, reduced }: { cols: number; rows: number; reduced: boolean }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const { camera, gl, invalidate } = useThree();
  const pointer = useRef(new THREE.Vector2(0, 0));
  const target = useRef(new THREE.Vector2(0, -4));
  const strength = useRef(0);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);

  const { positions, randoms } = useMemo(() => {
    const width = 44;
    const depth = 30;
    const positions = new Float32Array(cols * rows * 3);
    const randoms = new Float32Array(cols * rows);
    let i = 0;
    for (let z = 0; z < rows; z++) {
      for (let x = 0; x < cols; x++) {
        positions[i * 3] = (x / (cols - 1) - 0.5) * width;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = (z / (rows - 1) - 0.75) * depth;
        randoms[i] = Math.random();
        i++;
      }
    }
    return { positions, randoms };
  }, [cols, rows]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 4 },
      uMouse: { value: new THREE.Vector2(0, -4) },
      uMouseStrength: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uSize: { value: 52 },
      uColorA: { value: new THREE.Color("#1D4ED8") },
      uColorB: { value: new THREE.Color("#60A5FA") },
      uColorC: { value: new THREE.Color("#F8FAFC") },
    }),
    [gl],
  );

  useEffect(() => {
    camera.lookAt(0, -0.5, -4);
    const onMove = (e: PointerEvent) => {
      pointer.current.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      strength.current = 1;
      if (reduced) invalidate();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [camera, invalidate, reduced]);

  useFrame((state, delta) => {
    const m = material.current;
    if (!m) return;
    if (!reduced) m.uniforms.uTime.value += Math.min(delta, 0.05);

    raycaster.setFromCamera(pointer.current, camera);
    if (raycaster.ray.intersectPlane(plane, hit)) target.current.set(hit.x, hit.z);
    const u = m.uniforms.uMouse.value as THREE.Vector2;
    u.lerp(target.current, reduced ? 1 : 0.06);
    m.uniforms.uMouseStrength.value += (strength.current - m.uniforms.uMouseStrength.value) * 0.04;

    // Légère dérive de caméra selon la souris (parallaxe)
    state.camera.position.x += (pointer.current.x * 1.2 - state.camera.position.x) * 0.03;
    state.camera.lookAt(0, -0.5, -4);
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aRandom" args={[randoms, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/**
 * Fond 3D du hero : grille de particules en vague, ondulant autour du curseur.
 * Chargé dynamiquement (ssr: false), mis en pause hors écran.
 */
export default function HeroCanvas() {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [config] = useState(() => {
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return { cols: mobile ? 90 : 170, rows: mobile ? 60 : 100, reduced, dpr: (mobile ? [1, 1.5] : [1, 1.75]) as [number, number] };
  });

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    const onVis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        dpr={config.dpr}
        frameloop={config.reduced ? "demand" : visible ? "always" : "never"}
        camera={{ position: [0, 4.2, 11], fov: 55, near: 0.1, far: 80 }}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        style={{ pointerEvents: "none" }}
      >
        <Wave cols={config.cols} rows={config.rows} reduced={config.reduced} />
      </Canvas>
    </div>
  );
}
