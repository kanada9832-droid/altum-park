import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import { MapPin, ShieldCheck, Trees, Waves, Building2 } from 'lucide-react';
import type { AnatomyZone, Lang } from '../types';
import { getCopy } from '../i18n/translations';

useGLTF.setDecoderPath('./draco/');

interface AnatomySectionProps {
  lang: Lang;
  isCanvasActive: boolean;
  webglSupported: boolean;
  reducedMotion: boolean;
  sectionRef: React.RefObject<HTMLElement | null>;
}

const ZONE_CAMERAS: Record<AnatomyZone, { pos: [number, number, number]; target: [number, number, number] }> = {
  podium: { pos: [11.5, 4.2, 13.5], target: [0, 1.2, 0] },
  residential: { pos: [14.5, 9.5, 17.5], target: [0, 6.8, 0] },
  crown: { pos: [10.5, 14.8, 12.8], target: [0, 12.6, 0] },
};

const AnatomyTelemetry: React.FC = () => {
  useFrame(() => {
    if (!window.__ALTUM_PERF__) {
      window.__ALTUM_PERF__ = {
        dollhouseFrames: 0,
        anatomyFrames: 0,
        lastFrameMs: 0,
        maxFrameMs: 0,
        dpr: 1,
        drawCalls: 0,
        triangles: 0,
      };
    }
    window.__ALTUM_PERF__.anatomyFrames += 1;
  });
  return null;
};

const TowerModel: React.FC<{ activeZone: AnatomyZone }> = ({ activeZone }) => {
  const gltf = useGLTF('./models/tower-anatomy.glb');
  const invalidate = useThree((s) => s.invalidate);

  const cloned = useMemo(() => {
    const c = gltf.scene.clone(true);
    c.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.material) {
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map((m) => m.clone())
            : mesh.material.clone();
        }
      }
    });
    return c;
  }, [gltf.scene]);

  useEffect(() => {
    const highlightColor = new THREE.Color('#C9A46A');
    const darkColor = new THREE.Color('#000000');

    cloned.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const name = (mesh.name || '').toLowerCase();
      const parentName = (mesh.parent?.name || '').toLowerCase();
      const tag = `${parentName} ${name}`;

      const isPodium = tag.includes('podium');
      const isCrown = tag.includes('crown');
      const isResidential =
        tag.includes('park_tower') ||
        tag.includes('river_tower') ||
        tag.includes('city_tower');

      const highlighted =
        (activeZone === 'podium' && isPodium) ||
        (activeZone === 'residential' && isResidential) ||
        (activeZone === 'crown' && isCrown);

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!(m instanceof THREE.MeshStandardMaterial)) return;
        const isLitWindow = m.name.toLowerCase().includes('warm');
        if (isLitWindow) {
          m.emissiveIntensity = highlighted ? 2.4 : 0.9;
        } else {
          m.emissive.copy(highlighted ? highlightColor : darkColor);
          m.emissiveIntensity = highlighted ? 0.28 : 0.0;
        }
      });
    });

    invalidate();
  }, [cloned, activeZone, invalidate]);

  useEffect(() => {
    return () => {
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };
  }, [cloned]);

  return <primitive object={cloned} />;
};

const TowerCameraRig: React.FC<{ activeZone: AnatomyZone; reducedMotion: boolean }> = ({
  activeZone,
  reducedMotion,
}) => {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    tweenRef.current?.kill();

    const preset = ZONE_CAMERAS[activeZone];
    if (reducedMotion) {
      camera.position.set(...preset.pos);
      controls.target.set(...preset.target);
      controls.update();
      invalidate();
      return;
    }

    const proxy = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls.target.x,
      ty: controls.target.y,
      tz: controls.target.z,
    };

    tweenRef.current = gsap.to(proxy, {
      px: preset.pos[0],
      py: preset.pos[1],
      pz: preset.pos[2],
      tx: preset.target[0],
      ty: preset.target[1],
      tz: preset.target[2],
      duration: 1.0,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.set(proxy.px, proxy.py, proxy.pz);
        controls.target.set(proxy.tx, proxy.ty, proxy.tz);
        controls.update();
        invalidate();
      },
    });

    return () => {
      tweenRef.current?.kill();
    };
  }, [activeZone, reducedMotion, camera, invalidate]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={10}
      maxDistance={28}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI * 0.49}
      onChange={() => invalidate()}
    />
  );
};

export const AnatomySection: React.FC<AnatomySectionProps> = ({
  lang,
  isCanvasActive,
  webglSupported,
  reducedMotion,
  sectionRef,
}) => {
  const copy = getCopy(lang);
  const [activeZone, setActiveZone] = useState<AnatomyZone>('residential');
  const [activeLandmark, setActiveLandmark] = useState<number>(0);

  const zoneInfo = copy.anatomy.zones[activeZone];
  const landmarkIcons = [Trees, Waves, Building2];

  return (
    <section
      id="anatomy"
      ref={sectionRef}
      className="w-full bg-[#0F1112] py-16 text-[#F4F1EC] sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        {/* Top Row: Tower Anatomy 2-Column Split (OLNAVERRE editorial aesthetic) */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1.08fr] lg:gap-12">
          <div>
            <h2 className="font-display text-[34px] leading-[1.08] font-normal tracking-[-0.02em] sm:text-[44px]">
              {copy.anatomy.title}
            </h2>
            <p className="mt-3 max-w-[540px] text-[15px] leading-relaxed text-[#B6B4AE]">
              {copy.anatomy.subtitle}
            </p>

            {/* 3 Structural Zone Switchers */}
            <div
              role="tablist"
              aria-label={lang === 'ru' ? 'Уровни башни' : 'Tower structural levels'}
              className="mt-7 flex flex-wrap gap-2"
            >
              {(['podium', 'residential', 'crown'] as const).map((zone) => {
                const active = activeZone === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveZone(zone)}
                    className={`min-h-[42px] rounded-full border px-4 text-xs font-medium transition-colors duration-200 ${
                      active
                        ? 'border-[#C9A46A] bg-[#C9A46A]/18 text-[#F4F1EC]'
                        : 'border-white/15 bg-white/[0.03] text-[#B6B4AE] hover:border-white/35 hover:text-[#F4F1EC]'
                    }`}
                  >
                    {copy.anatomy.zones[zone].label}
                  </button>
                );
              })}
            </div>

            {/* Active Structural Zone Readout */}
            <div className="mt-6 rounded-2xl border border-white/12 bg-[#16191C] p-6">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-display text-[26px] leading-snug font-normal text-[#F4F1EC]">
                  {zoneInfo.title}
                </h3>
                <span className="shrink-0 font-mono-num text-xs text-[#C9A46A]">
                  {zoneInfo.height}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#C4C1BA]">
                {zoneInfo.text}
              </p>
            </div>

            {/* 4 Honest Engineering Checkpoints */}
            <dl className="mt-7 grid grid-cols-1 gap-4 border-t border-white/12 pt-6 sm:grid-cols-2">
              {copy.anatomy.specs.map((spec) => (
                <div key={spec.value} className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A46A]" aria-hidden="true" />
                  <div>
                    <dt className="font-mono-num text-sm font-medium text-[#F4F1EC]">
                      {spec.value}
                    </dt>
                    <dd className="mt-0.5 text-xs leading-relaxed text-[#A5A39D]">
                      {spec.label}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Column: Interactive 3D Tower Ensemble Maquette (demand-driven, max 1 WebGL context) */}
          <div className="relative h-[440px] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#131619] sm:h-[520px] lg:h-[580px]">
            {isCanvasActive && webglSupported ? (
              <Canvas
                frameloop="demand"
                dpr={[1, 1.5]}
                camera={{ position: [14.5, 9.5, 17.5], fov: 36, near: 0.2, far: 120 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
              >
                <color attach="background" args={['#131619']} />
                <AnatomyTelemetry />
                <hemisphereLight args={['#B8CCE6', '#2A2520', 0.9]} />
                <directionalLight position={[14, 20, 12]} intensity={2.4} color="#FFE4C2" />
                <directionalLight position={[-12, 10, -10]} intensity={1.0} color="#7DA0CC" />
                <Environment resolution={128} frames={1}>
                  <Lightformer form="rect" intensity={2.0} color="#FFD8A8" position={[10, 14, 10]} scale={[12, 8, 1]} />
                  <Lightformer form="rect" intensity={1.2} color="#8AB0DC" position={[-10, 8, -8]} scale={[12, 8, 1]} />
                </Environment>
                <Suspense fallback={null}>
                  <TowerModel activeZone={activeZone} />
                </Suspense>
                <TowerCameraRig activeZone={activeZone} reducedMotion={reducedMotion} />
              </Canvas>
            ) : (
              <img
                src="./images/hero-tower.webp"
                alt="ALTUM PARK"
                className="h-full w-full object-cover opacity-85"
              />
            )}

            {/* Subtle elevation indicator badge */}
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#0F1112]/80 px-4 py-2.5 text-xs backdrop-blur-sm">
              <span className="font-mono-num text-[#DFC394]">
                {copy.anatomy.zones[activeZone].label}
              </span>
              <span className="text-[#A8A6A0]">
                {lang === 'ru' ? 'Park · River · City · 295 м' : 'Park · River · City · 295 m'}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Row: Compact Location & Interactive District Architectural Schematic */}
        <div className="mt-16 border-t border-white/12 pt-14">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <h3 className="font-display text-[30px] leading-tight font-normal sm:text-[36px]">
                {copy.anatomy.locationTitle}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#B6B4AE]">
                {copy.anatomy.locationLead}
              </p>

              <div className="mt-6 space-y-3">
                {copy.anatomy.landmarks.map((lm, idx) => {
                  const Icon = landmarkIcons[idx] || MapPin;
                  const active = activeLandmark === idx;
                  return (
                    <button
                      key={lm.name}
                      type="button"
                      onClick={() => setActiveLandmark(idx)}
                      className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition-colors duration-200 ${
                        active
                          ? 'border-[#C9A46A] bg-[#181C20]'
                          : 'border-white/10 bg-[#14171A] hover:border-white/25'
                      }`}
                    >
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#C9A46A]/35 bg-[#C9A46A]/10 text-[#C9A46A]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F4F1EC]">{lm.name}</span>
                          <span className="font-mono-num text-xs text-[#C9A46A]">
                            {lm.time} · {lm.dist}
                          </span>
                        </span>
                        <span className="mt-1 block text-xs leading-relaxed text-[#A8A6A0]">
                          {lm.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Vector Architectural District Map (Krasnaya Presnya Park, Moskva River, Moscow-City) */}
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#14171A] p-4 sm:p-5">
              <svg
                viewBox="0 0 640 380"
                className="h-auto w-full"
                role="img"
                aria-label={
                  lang === 'ru'
                    ? 'Интерактивная схема расположения ALTUM PARK у парка «Красная Пресня», Москвы-реки и Москва-Сити'
                    : 'Interactive location map of ALTUM PARK beside Krasnaya Presnya Park, Moskva River, and Moscow-City'
                }
              >
                {/* Urban architectural grid backdrop */}
                <rect x="0" y="0" width="640" height="380" fill="#131619" rx="12" />
                {[80, 160, 240, 320, 400, 480, 560].map((x) => (
                  <line key={`gx-${x}`} x1={x} y1="0" x2={x} y2="380" stroke="#1E2328" strokeWidth="1" />
                ))}
                {[76, 152, 228, 304].map((y) => (
                  <line key={`gy-${y}`} x1="0" y1={y} x2="640" y2={y} stroke="#1E2328" strokeWidth="1" />
                ))}

                {/* Moskva River sweeping S-bend */}
                <path
                  d="M-10,335 C120,315 245,320 355,280 C460,242 540,262 650,235 L650,312 C540,336 455,318 350,352 C240,388 115,384 -10,395 Z"
                  fill="#182736"
                  stroke="#2B4660"
                  strokeWidth="1.5"
                />
                <text x="488" y="294" fill="#6F94B8" fontFamily="Manrope, sans-serif" fontSize="11" letterSpacing="2">
                  {lang === 'ru' ? 'МОСКВА-РЕКА' : 'MOSKVA RIVER'}
                </text>

                {/* Krasnaya Presnya Park & historic ponds */}
                <path
                  d="M270,92 L472,72 L525,212 L345,256 L262,232 Z"
                  fill={activeLandmark === 0 ? '#1C3526' : '#16291E'}
                  stroke={activeLandmark === 0 ? '#C9A46A' : '#2C4F3A'}
                  strokeWidth={activeLandmark === 0 ? '2' : '1.2'}
                  style={{ transition: 'all 250ms ease' }}
                />
                {/* Park ponds */}
                <ellipse cx="388" cy="166" rx="34" ry="15" fill="#182D3B" opacity="0.85" />
                <ellipse cx="448" cy="148" rx="22" ry="11" fill="#182D3B" opacity="0.85" />
                <text x="338" y="122" fill="#89B596" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="500">
                  {lang === 'ru' ? 'Парк «Красная Пресня»' : 'Krasnaya Presnya Park'}
                </text>

                {/* Moscow-City skyscraper cluster (West) */}
                <g
                  fill={activeLandmark === 2 ? '#2B3138' : '#1F242A'}
                  stroke={activeLandmark === 2 ? '#C9A46A' : '#3A424D'}
                  strokeWidth={activeLandmark === 2 ? '1.8' : '1'}
                >
                  <rect x="64" y="106" width="34" height="58" rx="4" />
                  <rect x="106" y="84" width="38" height="72" rx="4" />
                  <rect x="150" y="114" width="32" height="52" rx="4" />
                  <rect x="92" y="168" width="44" height="44" rx="4" />
                </g>
                <text x="64" y="72" fill="#C9C5BD" fontFamily="Manrope, sans-serif" fontSize="11" fontWeight="500">
                  {lang === 'ru' ? 'Москва-Сити' : 'Moscow-City'}
                </text>

                {/* Krasnopresnenskaya Embankment road line */}
                <path
                  d="M20,295 C150,280 265,274 368,242 C465,212 555,218 630,200"
                  fill="none"
                  stroke={activeLandmark === 1 ? '#C9A46A' : '#4C525A'}
                  strokeWidth={activeLandmark === 1 ? '3' : '1.8'}
                  strokeDasharray="6 4"
                />

                {/* Walking radius arcs from ALTUM PARK */}
                <circle cx="242" cy="186" r="64" fill="none" stroke="rgba(201,164,106,0.22)" strokeDasharray="3 4" />
                <circle cx="242" cy="186" r="126" fill="none" stroke="rgba(201,164,106,0.12)" strokeDasharray="3 4" />

                {/* ALTUM PARK 3-tower marker */}
                <g transform="translate(242, 186)">
                  <circle r="22" fill="rgba(201,164,106,0.16)" stroke="#C9A46A" strokeWidth="1.4" />
                  <rect x="-13" y="-6" width="7" height="12" fill="#F4F1EC" rx="1" />
                  <rect x="-3.5" y="-9" width="7" height="15" fill="#C9A46A" rx="1" />
                  <rect x="6" y="-6" width="7" height="12" fill="#F4F1EC" rx="1" />
                </g>
                <text x="242" y="154" textAnchor="middle" fill="#F4F1EC" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="500">
                  ALTUM PARK
                </text>

                {/* Interactive Landmark Pins */}
                {[
                  { x: 356, y: 176, label: '2 min' },
                  { x: 274, y: 266, label: '3 min' },
                  { x: 124, y: 146, label: '5 min' },
                ].map((pin, idx) => (
                  <g
                    key={pin.label}
                    className="cursor-pointer"
                    onClick={() => setActiveLandmark(idx)}
                  >
                    <circle
                      cx={pin.x}
                      cy={pin.y}
                      r={activeLandmark === idx ? 12 : 9}
                      fill={activeLandmark === idx ? '#C9A46A' : '#252A30'}
                      stroke="#F4F1EC"
                      strokeWidth="1.5"
                    />
                    <text
                      x={pin.x}
                      y={pin.y + 3.5}
                      textAnchor="middle"
                      fill={activeLandmark === idx ? '#0F1112' : '#F4F1EC'}
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="8.5"
                      fontWeight="600"
                    >
                      {idx + 1}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
