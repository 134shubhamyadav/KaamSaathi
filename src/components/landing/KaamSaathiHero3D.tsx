import React, { Component, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { useWorkspace } from "../../context/WorkspaceContext";
import { UI_COPY } from "../../lib/i18n";
import { HeroVisualFallback } from "./HeroVisualFallback";

function detectSoftwareWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ||
      (canvas.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer)) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const StudioEnvironment: React.FC<{ isSoftwareGL: boolean }> = ({ isSoftwareGL }) => {
  const { gl, scene } = useThree();

  useEffect(() => {
    if (isSoftwareGL) return;
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const renderTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = renderTarget.texture;
    scene.environmentIntensity = 0.9;

    return () => {
      scene.environment = null;
      renderTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, isSoftwareGL]);

  return null;
};

/**
 * Light frosted alabaster 2D CanvasTexture for floating 3D fintech slates
 */
function createSlateTexture(variant: "bars" | "gauge"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 240;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 384, 240);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    grad.addColorStop(1, "rgba(238, 243, 248, 0.98)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 384, 240);

    ctx.strokeStyle = "rgba(37, 99, 235, 0.25)";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 376, 232);

    ctx.fillStyle = "#0099D6";
    ctx.fillRect(28, 28, 72, 8);
    ctx.fillStyle = "rgba(21, 38, 61, 0.16)";
    ctx.fillRect(112, 28, 120, 8);

    if (variant === "bars") {
      const heights = [54, 88, 66, 114, 96, 132, 118];
      heights.forEach((h, idx) => {
        const x = 34 + idx * 46;
        const y = 204 - h;
        const barGrad = ctx.createLinearGradient(0, y, 0, 204);
        if (idx >= 5) {
          barGrad.addColorStop(0, "#14B8A6");
          barGrad.addColorStop(1, "rgba(20, 184, 166, 0.35)");
        } else {
          barGrad.addColorStop(0, "#2563EB");
          barGrad.addColorStop(1, "rgba(0, 153, 214, 0.35)");
        }
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(x, y, 28, h, 6);
        ctx.fill();
      });
    } else {
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#DFE7F1";
      ctx.beginPath();
      ctx.arc(110, 152, 56, Math.PI, 0);
      ctx.stroke();

      const arcGrad = ctx.createLinearGradient(54, 152, 166, 152);
      arcGrad.addColorStop(0, "#2563EB");
      arcGrad.addColorStop(0.5, "#0099D6");
      arcGrad.addColorStop(1, "#14B8A6");
      ctx.strokeStyle = arcGrad;
      ctx.beginPath();
      ctx.arc(110, 152, 56, Math.PI, Math.PI * 1.82);
      ctx.stroke();

      [78, 116, 154].forEach((y, i) => {
        ctx.fillStyle = "#DFE7F1";
        ctx.fillRect(198, y, 150, 12);
        ctx.fillStyle = i === 0 ? "#14B8A6" : i === 1 ? "#0099D6" : "#15263D";
        ctx.fillRect(198, y, [122, 98, 134][i], 12);
      });
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const IncomeStreamTrail: React.FC<{
  points: [number, number, number][];
  color: string;
  speed?: number;
  phaseOffset?: number;
}> = ({ points, color, speed = 0.28, phaseOffset = 0 }) => {
  const pulseRef = useRef<THREE.Mesh>(null);
  const pulse2Ref = useRef<THREE.Mesh>(null);

  const { curve, tubeGeo } = useMemo(() => {
    const vecs = points.map((p) => new THREE.Vector3(...p));
    const c = new THREE.CatmullRomCurve3(vecs);
    const geo = new THREE.TubeGeometry(c, 52, 0.017, 10, false);
    return { curve: c, tubeGeo: geo };
  }, [points]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (pulseRef.current) {
      const u = (t * speed + phaseOffset) % 1;
      curve.getPointAt(u, pulseRef.current.position);
    }
    if (pulse2Ref.current) {
      const u2 = (t * speed + phaseOffset + 0.5) % 1;
      curve.getPointAt(u2, pulse2Ref.current.position);
    }
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.22}
          transparent
          opacity={0.48}
          roughness={0.25}
        />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.056, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.95}
          roughness={0.12}
        />
      </mesh>
      <mesh ref={pulse2Ref}>
        <sphereGeometry args={[0.04, 14, 14]} />
        <meshStandardMaterial
          color="#15263D"
          emissive={color}
          emissiveIntensity={0.75}
          roughness={0.14}
        />
      </mesh>
    </group>
  );
};

const FinancialEcosystemRig: React.FC<{ isSoftwareGL: boolean }> = ({ isSoftwareGL }) => {
  const masterRef = useRef<THREE.Group>(null);
  const coreSpinRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const shieldRef = useRef<THREE.Group>(null);
  const tokensRef = useRef<THREE.Group>(null);

  const { barsTexture, gaugeTexture } = useMemo(() => {
    return {
      barsTexture: createSlateTexture("bars"),
      gaugeTexture: createSlateTexture("gauge"),
    };
  }, []);

  useEffect(() => {
    return () => {
      barsTexture.dispose();
      gaugeTexture.dispose();
    };
  }, [barsTexture, gaugeTexture]);

  const particlePositions = useMemo(() => {
    const count = 88;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 6;
      const radius = 2.0 + ((i * 19) % 100) / 42;
      arr[i * 3] = Math.cos(angle) * radius;
      arr[i * 3 + 1] = (((i * 31) % 100) / 100 - 0.5) * 3.1;
      arr[i * 3 + 2] = Math.sin(angle) * radius * 0.65 - 0.35;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    if (masterRef.current) {
      const targetRx = state.pointer.y * 0.14;
      const targetRy = state.pointer.x * 0.22;
      masterRef.current.rotation.x = THREE.MathUtils.damp(
        masterRef.current.rotation.x,
        targetRx,
        4.2,
        delta
      );
      masterRef.current.rotation.y = THREE.MathUtils.damp(
        masterRef.current.rotation.y,
        targetRy - 0.08,
        4.2,
        delta
      );
    }

    if (coreSpinRef.current) {
      coreSpinRef.current.rotation.y = t * 0.32;
      coreSpinRef.current.rotation.z = Math.sin(t * 0.45) * 0.07;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = -t * 0.22;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.x = Math.PI * 0.38 + Math.sin(t * 0.38) * 0.1;
      innerRingRef.current.rotation.z = t * 0.28;
    }
    if (shieldRef.current) {
      shieldRef.current.position.y = Math.sin(t * 0.85) * 0.05 - 0.14;
    }
    if (tokensRef.current) {
      tokensRef.current.rotation.y = t * 0.2;
    }
  });

  return (
    <group ref={masterRef} position={[0, 0.02, 0]}>
      {/* Central Architectural Financial Intelligence Core */}
      <group ref={coreSpinRef}>
        <mesh>
          <octahedronGeometry args={[0.72, 0]} />
          <meshPhysicalMaterial
            color="#2563EB"
            emissive="#0099D6"
            emissiveIntensity={0.14}
            roughness={0.1}
            metalness={0.48}
            clearcoat={isSoftwareGL ? 0.25 : 0.95}
            clearcoatRoughness={0.08}
          />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.36, 1]} />
          <meshStandardMaterial
            color="#00BAF2"
            emissive="#0099D6"
            emissiveIntensity={0.65}
            roughness={0.15}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.88, 0.024, 16, 64]} />
          <meshStandardMaterial color="#15263D" metalness={0.82} roughness={0.18} />
        </mesh>
      </group>

      {/* Dual Brushed Orbital Gimbals */}
      <mesh ref={outerRingRef} rotation={[Math.PI * 0.42, 0.28, 0]}>
        <torusGeometry args={[1.34, 0.024, 16, 84]} />
        <meshStandardMaterial
          color="#2563EB"
          emissive="#2563EB"
          emissiveIntensity={0.15}
          metalness={0.74}
          roughness={0.22}
        />
      </mesh>
      <mesh ref={innerRingRef} rotation={[Math.PI * 0.36, -0.44, 0]}>
        <torusGeometry args={[1.1, 0.018, 16, 76]} />
        <meshStandardMaterial
          color="#14B8A6"
          emissive="#14B8A6"
          emissiveIntensity={0.2}
          metalness={0.72}
          roughness={0.22}
        />
      </mesh>

      {/* Frosted Alabaster 3D Interface Slates */}
      <Float speed={1.5} floatIntensity={0.14} rotationIntensity={0.08}>
        <group position={[-1.42, 0.72, -0.45]} rotation={[0.08, 0.38, -0.06]}>
          <mesh>
            <boxGeometry args={[1.05, 0.66, 0.032]} />
            <meshPhysicalMaterial
              color="#FFFFFF"
              metalness={0.15}
              roughness={0.15}
              clearcoat={isSoftwareGL ? 0.2 : 0.85}
              transparent
              opacity={0.95}
            />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <planeGeometry args={[1.0, 0.62]} />
            <meshBasicMaterial map={gaugeTexture} transparent opacity={0.98} />
          </mesh>
        </group>
      </Float>

      <Float speed={1.7} floatIntensity={0.16} rotationIntensity={0.08}>
        <group position={[1.45, -0.62, -0.32]} rotation={[-0.08, -0.42, 0.06]}>
          <mesh>
            <boxGeometry args={[1.08, 0.68, 0.032]} />
            <meshPhysicalMaterial
              color="#FFFFFF"
              metalness={0.15}
              roughness={0.15}
              clearcoat={isSoftwareGL ? 0.2 : 0.85}
              transparent
              opacity={0.95}
            />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <planeGeometry args={[1.02, 0.64]} />
            <meshBasicMaterial map={barsTexture} transparent opacity={0.98} />
          </mesh>
        </group>
      </Float>

      {/* Protective Safety Arc */}
      <group ref={shieldRef} position={[0, -0.14, -0.95]}>
        <mesh rotation={[0.14, 0, Math.PI * 0.14]}>
          <torusGeometry args={[1.68, 0.034, 16, 72, Math.PI * 1.1]} />
          <meshStandardMaterial
            color="#14B8A6"
            emissive="#0D9488"
            emissiveIntensity={0.22}
            metalness={0.68}
            roughness={0.22}
          />
        </mesh>
        <mesh position={[0, -1.58, 0.22]}>
          <cylinderGeometry args={[0.14, 0.14, 0.07, 24]} />
          <meshStandardMaterial
            color="#14B8A6"
            emissive="#14B8A6"
            emissiveIntensity={0.25}
            metalness={0.68}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* Orbiting Metallic Savings Tokens */}
      <group ref={tokensRef}>
        {[
          {
            pos: [-1.76, -0.68, 0.34] as [number, number, number],
            color: "#14B8A6",
            rot: [0.35, 0.2, 0.25] as [number, number, number],
          },
          {
            pos: [1.66, 0.56, 0.36] as [number, number, number],
            color: "#D97706",
            rot: [0.4, -0.25, 0.3] as [number, number, number],
          },
          {
            pos: [0.06, 1.54, -0.35] as [number, number, number],
            color: "#0099D6",
            rot: [0.25, 0.4, -0.2] as [number, number, number],
          },
        ].map((token, idx) => (
          <Float key={idx} speed={2.0 + idx * 0.25} floatIntensity={0.18}>
            <group position={token.pos} rotation={token.rot}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.16, 0.16, 0.052, 28]} />
                <meshStandardMaterial
                  color={token.color}
                  emissive={token.color}
                  emissiveIntensity={0.18}
                  metalness={0.78}
                  roughness={0.18}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.03]}>
                <torusGeometry args={[0.105, 0.012, 12, 24]} />
                <meshStandardMaterial color="#FFFFFF" metalness={0.85} roughness={0.18} />
              </mesh>
            </group>
          </Float>
        ))}
      </group>

      {/* Animated Cash-Flow Spline Streams */}
      <IncomeStreamTrail
        points={[
          [-2.6, -1.05, -0.65],
          [-1.4, -0.52, 0.12],
          [-0.6, -0.15, 0.08],
          [0, 0, 0],
        ]}
        color="#0099D6"
        speed={0.28}
        phaseOffset={0.1}
      />
      <IncomeStreamTrail
        points={[
          [2.5, 0.55, -0.7],
          [1.45, 0.28, 0.12],
          [0.68, 0.1, 0.06],
          [0, 0, 0],
        ]}
        color="#14B8A6"
        speed={0.25}
        phaseOffset={0.55}
      />
      <IncomeStreamTrail
        points={[
          [-2.1, 1.15, -0.7],
          [-1.05, 0.58, 0.18],
          [-0.45, 0.2, 0.04],
          [0, 0, 0],
        ]}
        color="#2563EB"
        speed={0.22}
        phaseOffset={0.32}
      />

      {/* Subtle Ambient Dust Nodes */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#2563EB"
          size={0.036}
          transparent
          opacity={0.32}
          sizeAttenuation
        />
      </points>
    </group>
  );
};

export const KaamSaathiHero3D: React.FC = () => {
  const { language } = useWorkspace();
  const hud = UI_COPY[language].heroHud;

  const [fallbackActive, setFallbackActive] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isSoftwareGL, setIsSoftwareGL] = useState(false);

  useEffect(() => {
    const check = () => {
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      const smallScreen = window.innerWidth < 640;
      setIsMobile(smallScreen);
      if (reduced) {
        setFallbackActive(true);
        return;
      }
      setIsSoftwareGL(detectSoftwareWebGL());
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (fallbackActive || isMobile) {
    return <HeroVisualFallback compact={isMobile} />;
  }

  return (
    <CanvasErrorBoundary fallback={<HeroVisualFallback />}>
      <div className="relative w-full h-[450px] lg:h-[530px] rounded-3xl overflow-hidden bg-gradient-to-br from-[#FFFFFF] via-[#F5F8FC] to-[#E6EFFA] border border-[#DFE7F1] shadow-[0_28px_72px_-24px_rgba(21,38,61,0.16)]">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(0, 186, 242, 0.14) 0%, rgba(37, 99, 235, 0.06) 44%, transparent 74%)",
          }}
        />

        <Canvas
          dpr={isSoftwareGL ? [1, 1] : [1, 2]}
          camera={{ position: [0, 0.14, 5.75], fov: 38 }}
          gl={{
            antialias: !isSoftwareGL,
            alpha: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            const canvas = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setFallbackActive(true);
            };
            canvas.addEventListener("webglcontextlost", handleLost, false);
          }}
        >
          <ambientLight intensity={1.15} />
          <directionalLight position={[5, 6, 5]} intensity={1.65} color="#FFFFFF" />
          <directionalLight position={[-5, -3, 4]} intensity={0.95} color="#00BAF2" />
          <pointLight position={[0, -2.5, 2]} intensity={1.0} color="#14B8A6" />

          <StudioEnvironment isSoftwareGL={isSoftwareGL} />
          <FinancialEcosystemRig isSoftwareGL={isSoftwareGL} />
        </Canvas>

        {/* Crisp Light Editorial HUD Cards anchored cleanly in corners */}
        <div className="pointer-events-none absolute top-4 left-4 z-10 w-[198px] rounded-2xl bg-white/95 border border-[#DFE7F1] px-3.5 py-3 shadow-[0_14px_32px_-12px_rgba(21,38,61,0.14)]">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-[#2563EB] flex items-center gap-1">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              {hud.scoreLabel}
            </span>
            <span className="text-[#0D9488]">{hud.scoreStatus}</span>
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-[#15263D] tabular-nums">
            784 <span className="text-xs font-normal text-[#607188]">/ 1000</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#EEF3F8] overflow-hidden">
            <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-[#2563EB] via-[#0099D6] to-[#14B8A6]" />
          </div>
        </div>

        <div className="pointer-events-none absolute top-4 right-4 z-10 w-[205px] rounded-2xl bg-white/95 border border-[#DFE7F1] px-3.5 py-3 shadow-[0_14px_32px_-12px_rgba(21,38,61,0.14)]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D97706]">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{hud.runwayLabel}</span>
          </div>
          <div className="mt-1 font-mono text-base font-bold text-[#15263D] tabular-nums">
            {hud.runwayValue}
          </div>
          <div className="mt-0.5 text-[11px] text-[#607188] tabular-nums">{hud.runwaySub}</div>
        </div>

        <div className="pointer-events-none absolute bottom-11 right-4 z-10 w-[238px] rounded-2xl bg-white/95 border border-[#DFE7F1] px-3.5 py-3 shadow-[0_14px_32px_-12px_rgba(21,38,61,0.14)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0D9488]">
              <TrendingUp className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{hud.safeLabel}</span>
            </div>
            <div className="mt-1 font-mono text-base font-bold text-[#15263D] tabular-nums whitespace-nowrap">
              ₹1,840 <span className="text-[11px] font-normal text-[#607188]">{hud.safeUnit}</span>
            </div>
          </div>
          <div className="flex items-end gap-1 h-9 shrink-0" aria-hidden="true">
            {[12, 19, 15, 25, 22, 32].map((h, i) => (
              <span
                key={i}
                className={`w-1.5 rounded-t-xs ${i >= 4 ? "bg-[#14B8A6]" : "bg-[#2563EB]/85"}`}
                style={{ height: `${h}px` }}
              />
            ))}
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-3.5 left-5 right-5 z-10 flex items-center justify-between text-[11px] text-[#607188]">
          <span className="font-medium tracking-wide">{hud.bottomCaption}</span>
          <span className="font-mono text-[#2563EB]">{hud.inspectHint}</span>
        </div>
      </div>
    </CanvasErrorBoundary>
  );
};

export default KaamSaathiHero3D;
