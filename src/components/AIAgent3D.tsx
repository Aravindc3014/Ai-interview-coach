import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { AgentState } from '../types';

interface AIAgent3DProps {
  state: AgentState;
  compact?: boolean;
  className?: string;
}

const STATE_PALETTE: Record<
  AgentState,
  { core: string; emissive: string; ring: string; label: string }
> = {
  idle: {
    core: '#8B5CF6',
    emissive: '#4C1D95',
    ring: '#22D3EE',
    label: 'Standby',
  },
  listening: {
    core: '#22D3EE',
    emissive: '#0E7490',
    ring: '#38BDF8',
    label: 'Listening...',
  },
  thinking: {
    core: '#A855F7',
    emissive: '#6B21A8',
    ring: '#E879F9',
    label: 'Analyzing...',
  },
  speaking: {
    core: '#06B6D4',
    emissive: '#7C3AED',
    ring: '#22D3EE',
    label: 'Speaking',
  },
  success: {
    core: '#10B981',
    emissive: '#047857',
    ring: '#34D399',
    label: 'Evaluation Ready',
  },
  error: {
    core: '#F43F5E',
    emissive: '#9F1239',
    ring: '#FB7185',
    label: 'Attention Needed',
  },
};

function HologramCore({ state }: { state: AgentState }) {
  const coreRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  const palette = STATE_PALETTE[state];
  const targetColor = useMemo(() => new THREE.Color(palette.core), [palette.core]);
  const targetEmissive = useMemo(() => new THREE.Color(palette.emissive), [palette.emissive]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const speed =
      state === 'thinking' ? 2.4 : state === 'speaking' ? 1.7 : state === 'listening' ? 1.3 : 0.6;

    if (coreRef.current) {
      coreRef.current.rotation.y += delta * speed * 0.7;
      coreRef.current.rotation.x = Math.sin(t * 0.8) * 0.25;

      let pulse = 1 + Math.sin(t * 2) * 0.04;
      if (state === 'speaking') {
        pulse = 1 + Math.sin(t * 11) * 0.1 + Math.cos(t * 6) * 0.05;
      } else if (state === 'listening') {
        pulse = 1.05 + Math.sin(t * 5) * 0.06;
      } else if (state === 'thinking') {
        pulse = 0.96 + Math.sin(t * 8) * 0.07;
      } else if (state === 'success') {
        pulse = 1.08 + Math.sin(t * 4) * 0.04;
      } else if (state === 'error') {
        coreRef.current.position.x = Math.sin(t * 28) * 0.04;
      }
      if (state !== 'error') {
        coreRef.current.position.x = THREE.MathUtils.lerp(coreRef.current.position.x, 0, 0.15);
      }
      coreRef.current.scale.setScalar(THREE.MathUtils.lerp(coreRef.current.scale.x, pulse, 0.2));

      const mat = coreRef.current.material as THREE.MeshStandardMaterial;
      mat.color.lerp(targetColor, 0.1);
      mat.emissive.lerp(targetEmissive, 0.1);
    }

    if (wireRef.current) {
      wireRef.current.rotation.y -= delta * speed * 0.45;
      wireRef.current.rotation.z += delta * speed * 0.25;
    }

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * speed * 0.9;
      ring1Ref.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.7) * 0.2;
    }

    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * speed * 0.75;
      ring2Ref.current.rotation.y = Math.PI / 4 + Math.cos(t * 0.6) * 0.2;
    }
  });

  return (
    <Float speed={state === 'thinking' ? 3 : 1.6} rotationIntensity={0.25} floatIntensity={0.45}>
      <group>
        {/* Inner Neural Core */}
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[0.95, 2]} />
          <meshStandardMaterial
            color={palette.core}
            emissive={palette.emissive}
            emissiveIntensity={1.4}
            roughness={0.2}
            metalness={0.75}
          />
        </mesh>

        {/* Holographic Wireframe Shell */}
        <mesh ref={wireRef} scale={1.18}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial color={palette.ring} wireframe transparent opacity={0.45} />
        </mesh>

        {/* Orbiting Ring 1 */}
        <mesh ref={ring1Ref}>
          <torusGeometry args={[1.55, 0.025, 12, 64]} />
          <meshBasicMaterial color={palette.ring} transparent opacity={0.75} />
        </mesh>

        {/* Orbiting Ring 2 */}
        <mesh ref={ring2Ref}>
          <torusGeometry args={[1.82, 0.018, 12, 64]} />
          <meshBasicMaterial color={palette.core} transparent opacity={0.55} />
        </mesh>

        <Sparkles
          count={28}
          scale={4.2}
          size={2.2}
          speed={state === 'thinking' ? 1.5 : 0.45}
          color={palette.ring}
        />
      </group>
    </Float>
  );
}

export const AIAgent3D: React.FC<AIAgent3DProps> = ({
  state,
  compact = false,
  className = '',
}) => {
  const [isMobileOrLowPower, setIsMobileOrLowPower] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      setIsMobileOrLowPower(window.innerWidth < 640);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const palette = STATE_PALETTE[state];

  // Lightweight CSS hologram for mobile devices to preserve battery & FPS
  if (isMobileOrLowPower) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center rounded-2xl bg-obsidian-900/80 border border-violet-500/25 p-6 ${className}`}
      >
        <div
          className="w-28 h-28 rounded-full flex items-center justify-center animate-pulse-ring"
          style={{
            background: `radial-gradient(circle, ${palette.core}55 0%, ${palette.emissive}22 65%, transparent 100%)`,
            boxShadow: `0 0 36px ${palette.core}66`,
            border: `2px solid ${palette.ring}`,
          }}
        >
          <div
            className="w-14 h-14 rounded-full"
            style={{
              background: `linear-gradient(135deg, ${palette.core}, ${palette.ring})`,
            }}
          />
        </div>
        <span className="mt-3 text-xs font-mono uppercase tracking-widest text-cyan-bright">
          ARIA • {palette.label}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${compact ? 'h-56' : 'h-80 md:h-96'} ${className}`}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <ambientLight intensity={0.6} />
        <pointLight position={[4, 4, 4]} intensity={2.2} color="#22D3EE" />
        <pointLight position={[-4, -3, 2]} intensity={1.8} color="#A855F7" />
        <HologramCore state={state} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1 rounded-full bg-navy-950/80 border border-white/10 backdrop-blur-md">
        <span
          className="h-2 w-2 rounded-full animate-pulse"
          style={{ backgroundColor: palette.ring }}
        />
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-200">
          ARIA • {palette.label}
        </span>
      </div>
    </div>
  );
};
