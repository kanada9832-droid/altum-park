import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  PerformanceMonitor,
  useGLTF,
} from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import type { ApartmentTourSpec, Lang, TimeOfDay, TourCameraMode } from '../types';

// Local Draco WASM decoder (zero external CDN latency/failures)
useGLTF.setDecoderPath('./draco/');

declare global {
  interface Window {
    __ALTUM_PERF__?: {
      dollhouseFrames: number;
      anatomyFrames: number;
      lastFrameMs: number;
      maxFrameMs: number;
      dpr: number;
      drawCalls: number;
      triangles: number;
    };
  }
}

export interface LiveCameraPose {
  x: number;
  z: number;
  yaw: number;
}

interface DollhouseSceneProps {
  tour: ApartmentTourSpec;
  modelUrl: string;
  panoramaUrl: string;
  lang: Lang;
  cameraMode: TourCameraMode;
  activeStopIndex: number;
  timeOfDay: TimeOfDay;
  reducedMotion: boolean;
  overlayPortal: React.RefObject<HTMLDivElement | null>;
  onSelectRoom: (index: number) => void;
  onCameraPoseChange?: (pose: LiveCameraPose) => void;
  onReady?: () => void;
}

const RenderTelemetry: React.FC<{ channel: 'dollhouse' | 'anatomy'; dpr: number }> = ({
  channel,
  dpr,
}) => {
  const prevRef = useRef<number>(0);

  useFrame((state) => {
    const now = performance.now();
    if (!window.__ALTUM_PERF__) {
      window.__ALTUM_PERF__ = {
        dollhouseFrames: 0,
        anatomyFrames: 0,
        lastFrameMs: 0,
        maxFrameMs: 0,
        dpr,
        drawCalls: 0,
        triangles: 0,
      };
    }
    if (channel === 'dollhouse') {
      window.__ALTUM_PERF__.dollhouseFrames += 1;
    } else {
      window.__ALTUM_PERF__.anatomyFrames += 1;
    }
    if (prevRef.current > 0) {
      const dt = now - prevRef.current;
      if (dt < 120) {
        window.__ALTUM_PERF__.lastFrameMs = dt;
        window.__ALTUM_PERF__.maxFrameMs = Math.max(window.__ALTUM_PERF__.maxFrameMs, dt);
      }
    }
    window.__ALTUM_PERF__.dpr = dpr;
    window.__ALTUM_PERF__.drawCalls = state.gl.info.render.calls;
    window.__ALTUM_PERF__.triangles = state.gl.info.render.triangles;
    prevRef.current = now;
  });

  return null;
};

const PanoramaCylinder: React.FC<{
  url: string;
  rotationY: number;
  visible: boolean;
  timeOfDay: TimeOfDay;
}> = ({ url, rotationY, visible, timeOfDay }) => {
  const invalidate = useThree((s) => s.invalidate);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    let loadedTex: THREE.Texture | null = null;
    loader.load(
      url,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        loadedTex = tex;
        setTexture((prev) => {
          if (prev && prev !== tex) prev.dispose();
          return tex;
        });
        invalidate();
      },
      undefined,
      (err) => {
        console.warn('[PanoramaCylinder] failed to load', url, err);
      }
    );

    return () => {
      active = false;
      if (loadedTex) {
        loadedTex.dispose();
      }
    };
  }, [url, invalidate]);

  useEffect(() => {
    invalidate();
  }, [visible, rotationY, timeOfDay, invalidate]);

  if (!visible) return null;

  const zenithColor = timeOfDay === 'sunset' ? '#36445C' : '#9EBCE0';
  const nadirColor = timeOfDay === 'sunset' ? '#252624' : '#4E584E';

  return (
    <group rotation={[0, rotationY, 0]}>
      {/* Photorealistic 360-degree seamless Moscow horizon cylinder aligned precisely to window eye level */}
      {texture && (
        <mesh position={[0, 1.5, 0]} frustumCulled={false}>
          <cylinderGeometry args={[52, 52, 46, 56, 1, true]} />
          <meshBasicMaterial
            map={texture}
            side={THREE.BackSide}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      )}
      {/* Sky dome cap above cylinder */}
      <mesh position={[0, 24.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[52.5, 32]} />
        <meshBasicMaterial color={zenithColor} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* Distant ground disc beneath cylinder */}
      <mesh position={[0, -21.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[52.5, 32]} />
        <meshBasicMaterial color={nadirColor} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
};

const ApartmentModel: React.FC<{
  url: string;
  onLoaded?: () => void;
}> = ({ url, onLoaded }) => {
  const gltf = useGLTF(url);
  const invalidate = useThree((s) => s.invalidate);

  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && 'envMapIntensity' in m) {
            (m as THREE.MeshStandardMaterial).envMapIntensity = 0.72;
          }
        });
      }
    });
    return clone;
  }, [gltf.scene]);

  useEffect(() => {
    invalidate();
    onLoaded?.();
    return () => {
      clonedScene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };
  }, [clonedScene, invalidate, onLoaded]);

  return <primitive object={clonedScene} />;
};

const CameraRig: React.FC<{
  tour: ApartmentTourSpec;
  cameraMode: TourCameraMode;
  activeStopIndex: number;
  reducedMotion: boolean;
  onCameraPoseChange?: (pose: LiveCameraPose) => void;
}> = ({ tour, cameraMode, activeStopIndex, reducedMotion, onCameraPoseChange }) => {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);

  const emitPose = () => {
    if (!onCameraPoseChange) return;
    camera.getWorldDirection(tmpDir);
    const yaw = Math.atan2(tmpDir.x, -tmpDir.z);
    onCameraPoseChange({ x: camera.position.x, z: camera.position.z, yaw });
  };

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    tweenRef.current?.kill();

    const stop = tour.stops[activeStopIndex] || tour.stops[0];
    const targetPos = cameraMode === 'dollhouse' ? tour.dollhousePos : stop.pos;
    const targetLook = cameraMode === 'dollhouse' ? tour.dollhouseTarget : stop.target;

    const persp = camera as THREE.PerspectiveCamera;
    const desiredFov = cameraMode === 'dollhouse' ? 38 : 54;

    if (reducedMotion) {
      camera.position.set(targetPos[0], targetPos[1], targetPos[2]);
      controls.target.set(targetLook[0], targetLook[1], targetLook[2]);
      persp.fov = desiredFov;
      persp.updateProjectionMatrix();
      controls.update();
      emitPose();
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
      fov: persp.fov,
    };

    tweenRef.current = gsap.to(proxy, {
      px: targetPos[0],
      py: targetPos[1],
      pz: targetPos[2],
      tx: targetLook[0],
      ty: targetLook[1],
      tz: targetLook[2],
      fov: desiredFov,
      duration: 1.15,
      ease: 'power3.inOut',
      onUpdate: () => {
        camera.position.set(proxy.px, proxy.py, proxy.pz);
        controls.target.set(proxy.tx, proxy.ty, proxy.tz);
        persp.fov = proxy.fov;
        persp.updateProjectionMatrix();
        controls.update();
        emitPose();
        invalidate();
      },
      onComplete: () => {
        emitPose();
        invalidate();
      },
    });

    return () => {
      tweenRef.current?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour.id, cameraMode, activeStopIndex, reducedMotion]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={cameraMode === 'dollhouse'}
      minDistance={cameraMode === 'dollhouse' ? 5.5 : 0.4}
      maxDistance={cameraMode === 'dollhouse' ? 28 : 5.5}
      minPolarAngle={cameraMode === 'dollhouse' ? 0.25 : 0.65}
      maxPolarAngle={cameraMode === 'dollhouse' ? Math.PI * 0.47 : Math.PI * 0.62}
      onChange={() => {
        emitPose();
        invalidate();
      }}
    />
  );
};

const StudioShadowPlane: React.FC<{ visible: boolean }> = ({ visible }) => {
  const tex = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.48);
      grad.addColorStop(0, 'rgba(34, 30, 24, 0.24)');
      grad.addColorStop(0.55, 'rgba(34, 30, 24, 0.09)');
      grad.addColorStop(1, 'rgba(34, 30, 24, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useEffect(() => {
    return () => tex.dispose();
  }, [tex]);

  if (!visible) return null;

  return (
    <mesh position={[0, -0.245, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <planeGeometry args={[28, 22]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

export const DollhouseScene: React.FC<DollhouseSceneProps> = ({
  tour,
  modelUrl,
  panoramaUrl,
  lang,
  cameraMode,
  activeStopIndex,
  timeOfDay,
  reducedMotion,
  overlayPortal,
  onSelectRoom,
  onCameraPoseChange,
  onReady,
}) => {
  const [dpr, setDpr] = useState<number | [number, number]>([1, 1.5]);

  const isSunset = timeOfDay === 'sunset';
  const studioBg = isSunset ? '#EFECE6' : '#F3F2EE';
  const sunColor = isSunset ? '#FFD09C' : '#FFF1DC';
  const sunIntensity = isSunset ? 2.15 : 2.35;
  const sunPos: [number, number, number] = isSunset ? [14, 11, 12] : [-12, 13, 14];
  const hemiSky = isSunset ? '#F8E7D2' : '#DCEAF8';
  const hemiGround = isSunset ? '#8A7A68' : '#9A938A';

  return (
    <Canvas
      frameloop="demand"
      dpr={dpr}
      camera={{
        position: tour.dollhousePos,
        fov: 38,
        near: 0.1,
        far: 180,
      }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      }}
    >
      <color attach="background" args={[studioBg]} />

      <PerformanceMonitor
        onDecline={() => setDpr(1)}
        onIncline={() => setDpr([1, 1.5])}
        flipflops={2}
        onFallback={() => setDpr(1)}
      />

      <RenderTelemetry channel="dollhouse" dpr={Array.isArray(dpr) ? dpr[1] : dpr} />

      {/* Clean demand-friendly architectural lighting (zero runtime shadow-map overhead per frame) */}
      <hemisphereLight args={[hemiSky, hemiGround, isSunset ? 1.05 : 1.25]} />
      <directionalLight position={sunPos} intensity={sunIntensity} color={sunColor} />
      <directionalLight position={[-10, 9, -10]} intensity={0.65} color={isSunset ? '#BBD0EC' : '#F7E9D7'} />

      {/* Static baked reflection cards (frames={1} -> baked once, zero per-frame GPU cost) */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={isSunset ? 1.8 : 2.1}
          color={isSunset ? '#FFE0B8' : '#F2F7FF'}
          position={[0, 8, 6]}
          scale={[16, 6, 1]}
          rotation={[Math.PI / 3, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#FFFFFF"
          position={[-8, 5, -6]}
          scale={[10, 4, 1]}
          rotation={[0, Math.PI / 4, 0]}
        />
        <Lightformer
          form="ring"
          intensity={0.65}
          color="#EAD9C2"
          position={[8, 4, -4]}
          scale={5}
        />
      </Environment>

      {/* Seamless 360-degree photorealistic Moscow skyline outside windows in walkthrough mode */}
      <PanoramaCylinder
        url={panoramaUrl}
        rotationY={tour.panoramaRotationY}
        visible={cameraMode === 'walkthrough'}
        timeOfDay={timeOfDay}
      />

      {/* Seamless radial studio grounding shadow beneath Dollhouse plinth (zero box border, zero extra render pass) */}
      <StudioShadowPlane visible={cameraMode === 'dollhouse'} />

      <Suspense fallback={null}>
        <ApartmentModel url={modelUrl} onLoaded={onReady} />
      </Suspense>

      {/* Clickable room pins in Dollhouse mode */}
      {cameraMode === 'dollhouse' &&
        tour.stops.map((stop, idx) => (
          <Html
            key={stop.id}
            portal={overlayPortal as React.RefObject<HTMLElement>}
            position={[stop.pos[0], 2.95, stop.pos[2]]}
            center
          >
            <button
              type="button"
              onClick={() => onSelectRoom(idx)}
              className="pointer-events-auto group flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#16181A]/15 bg-[#FAF8F4]/92 px-2.5 py-1 text-[11px] font-medium text-[#16181A] shadow-sm backdrop-blur-sm transition-colors duration-200 hover:border-[#C9A46A] hover:bg-[#16181A] hover:text-[#F4F1EC]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#C9A46A]" />
              <span>{lang === 'ru' ? stop.nameRu : stop.nameEn}</span>
            </button>
          </Html>
        ))}

      <CameraRig
        tour={tour}
        cameraMode={cameraMode}
        activeStopIndex={activeStopIndex}
        reducedMotion={reducedMotion}
        onCameraPoseChange={onCameraPoseChange}
      />
    </Canvas>
  );
};
