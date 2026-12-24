import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Compass,
  Footprints,
  Sun,
  Sunrise,
} from 'lucide-react';
import type {
  ApartmentTourSpec,
  Lang,
  ResidenceLot,
  TimeOfDay,
  TourCameraMode,
} from '../types';
import { getCopy } from '../i18n/translations';
import { DollhouseScene, type LiveCameraPose } from './DollhouseScene';

class SceneErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface DollhouseSectionProps {
  lang: Lang;
  flagships: ResidenceLot[];
  tours: Record<string, ApartmentTourSpec>;
  activeFloor: 23 | 35 | 65;
  cameraMode: TourCameraMode;
  timeOfDay: TimeOfDay;
  isCanvasActive: boolean;
  webglSupported: boolean;
  reducedMotion: boolean;
  sectionRef: React.RefObject<HTMLElement | null>;
  onSelectFloor: (floor: 23 | 35 | 65) => void;
  onChangeMode: (mode: TourCameraMode) => void;
  onChangeTimeOfDay: (t: TimeOfDay) => void;
  onBookLot: (lot: ResidenceLot) => void;
}

const FLOOR_MODEL_MAP: Record<23 | 35 | 65, 'apt-23' | 'apt-35' | 'apt-65'> = {
  23: 'apt-23',
  35: 'apt-35',
  65: 'apt-65',
};

const FLOOR_BOUNDS: Record<'apt-23' | 'apt-35' | 'apt-65', [number, number, number, number]> = {
  'apt-23': [-4.8, 4.8, -2.6, 5.1],
  'apt-35': [-7.2, 7.2, -5.2, 4.4],
  'apt-65': [-10.0, 10.0, -5.7, 5.7],
};

export const DollhouseSection: React.FC<DollhouseSectionProps> = ({
  lang,
  flagships,
  tours,
  activeFloor,
  cameraMode,
  timeOfDay,
  isCanvasActive,
  webglSupported,
  reducedMotion,
  sectionRef,
  onSelectFloor,
  onChangeMode,
  onChangeTimeOfDay,
  onBookLot,
}) => {
  const copy = getCopy(lang);
  const modelKey = FLOOR_MODEL_MAP[activeFloor];
  const tour = tours[modelKey];
  const activeLot =
    flagships.find((f) => f.floor === activeFloor) || flagships[0];

  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [modelLoadedKey, setModelLoadedKey] = useState<string>('');
  const overlayPortalRef = useRef<HTMLDivElement | null>(null);
  const radarGroupRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    setActiveStopIndex(0);
  }, [activeFloor]);

  const handleModelReady = useCallback(() => {
    setModelLoadedKey(modelKey);
  }, [modelKey]);

  // Imperative 120Hz SVG mini-plan radar cone update — ZERO React state updates per frame!
  const handleCameraPose = useCallback(
    (pose: LiveCameraPose) => {
      const g = radarGroupRef.current;
      if (!g) return;
      const [x0, x1, y0, y1] = FLOOR_BOUNDS[modelKey];
      // Three.js (x, z) -> Blender (x, -z) -> normalized SVG [0..220, 0..150]
      const bx = pose.x;
      const by = -pose.z;
      const u = Math.max(0.03, Math.min(0.97, (bx - x0) / (x1 - x0)));
      const v = Math.max(0.03, Math.min(0.97, 1 - (by - y0) / (y1 - y0)));
      const deg = (pose.yaw * 180) / Math.PI;
      g.setAttribute('transform', `translate(${(u * 220).toFixed(1)}, ${(v * 150).toFixed(1)}) rotate(${deg.toFixed(1)})`);
    },
    [modelKey]
  );

  const handleRoomSelect = (idx: number) => {
    setActiveStopIndex(idx);
    if (cameraMode !== 'walkthrough') {
      onChangeMode('walkthrough');
    }
  };

  const handlePrevRoom = () => {
    if (!tour) return;
    const nextIdx = (activeStopIndex - 1 + tour.stops.length) % tour.stops.length;
    handleRoomSelect(nextIdx);
  };

  const handleNextRoom = () => {
    if (!tour) return;
    const nextIdx = (activeStopIndex + 1) % tour.stops.length;
    handleRoomSelect(nextIdx);
  };

  const currentStop = tour?.stops[activeStopIndex] || tour?.stops[0];
  const panoramaUrl = `./panoramas/view-${activeFloor}-${timeOfDay}.webp`;
  const modelUrl = `./models/${modelKey}.glb`;
  const isModelLoading = isCanvasActive && webglSupported && modelLoadedKey !== modelKey;

  const formatNum = (val: number) =>
    lang === 'ru' ? val.toFixed(1).replace('.', ',') : val.toFixed(1);

  const fallbackView = activeLot && (
    <div className="grid h-full w-full grid-cols-1 items-center gap-6 bg-[#EFECE6] p-6 lg:grid-cols-2 lg:p-10">
      <div className="flex h-full max-h-[420px] items-center justify-center rounded-2xl border border-[#DDD7CD] bg-white p-6">
        <img
          src={`./${activeLot.planSvg}`}
          alt={activeLot.lot}
          className="h-full w-full object-contain"
        />
      </div>
      <div className="space-y-4">
        <img
          src={`./images/view-${activeFloor}-${timeOfDay}-card.webp`}
          alt={lang === 'ru' ? activeLot.orientationRu : activeLot.orientationEn}
          className="aspect-[16/9] w-full rounded-2xl object-cover"
        />
        <p className="text-sm text-[#52575E]">{copy.dollhouse.webglFallback}</p>
      </div>
    </div>
  );

  return (
    <section
      id="dollhouse"
      ref={sectionRef}
      className="relative w-full bg-[#F4F1EC] py-10 text-[#16181A] sm:py-12 lg:py-14"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        {/* Section Heading & 1-Click 3-Apartment Switcher */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#DDD7CD] pb-4 lg:flex-row lg:items-end">
          <div className="max-w-[580px]">
            <h2 className="font-display text-[30px] leading-[1.06] font-normal tracking-[-0.02em] text-[#16181A] sm:text-[38px]">
              {copy.dollhouse.title}
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#52575E]">
              {copy.dollhouse.subtitle}
            </p>
          </div>

          {/* 1-Click Apartment Tabs (23 / 35 / 65) */}
          <div
            role="tablist"
            aria-label={lang === 'ru' ? 'Выбор 3D-квартиры' : 'Choose 3D residence'}
            className="flex flex-wrap gap-2"
          >
            {([23, 35, 65] as const).map((fl) => {
              const lot = flagships.find((f) => f.floor === fl);
              if (!lot) return null;
              const isSelected = fl === activeFloor;
              return (
                <button
                  key={fl}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectFloor(fl)}
                  className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-4 py-2 text-left transition-colors duration-200 ${
                    isSelected
                      ? 'border-[#16181A] bg-[#16181A] text-[#F4F1EC]'
                      : 'border-[#D4CDC2] bg-[#FAF8F4] text-[#16181A] hover:border-[#C9A46A]'
                  }`}
                >
                  <span className="font-display text-[26px] leading-none">{fl}</span>
                  <span className="leading-tight">
                    <span className="block font-mono-num text-[12px] font-medium">
                      {formatNum(lot.area)} {copy.hero.areaUnit}
                    </span>
                    <span
                      className={`block text-[11px] ${
                        isSelected ? 'text-[#C9A46A]' : 'text-[#52575E]'
                      }`}
                    >
                      {copy.dollhouse.lotLabel} {lot.lot} · {lot.tower}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Controls Bar: Camera Mode (Dollhouse <-> Room Walk) + Time of Day (Sunset <-> Dawn) */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label={lang === 'ru' ? 'Режим камеры' : 'Camera mode'}
            className="inline-flex rounded-full border border-[#D4CDC2] bg-[#FAF8F4] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeMode('dollhouse')}
              aria-pressed={cameraMode === 'dollhouse'}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors duration-200 ${
                cameraMode === 'dollhouse'
                  ? 'bg-[#16181A] text-[#F4F1EC]'
                  : 'text-[#52575E] hover:text-[#16181A]'
              }`}
            >
              <Box className="h-4 w-4 text-[#C9A46A]" aria-hidden="true" />
              <span>{copy.dollhouse.modeDollhouse}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('walkthrough')}
              aria-pressed={cameraMode === 'walkthrough'}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors duration-200 ${
                cameraMode === 'walkthrough'
                  ? 'bg-[#16181A] text-[#F4F1EC]'
                  : 'text-[#52575E] hover:text-[#16181A]'
              }`}
            >
              <Footprints className="h-4 w-4 text-[#C9A46A]" aria-hidden="true" />
              <span>{copy.dollhouse.modeWalk}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <p className="hidden text-xs text-[#52575E] xl:block">
              {cameraMode === 'dollhouse' ? copy.dollhouse.orbitHint : copy.dollhouse.walkHint}
            </p>

            {/* Sunset / Dawn Lighting & 360 Skyline Switcher */}
            <div
              role="group"
              aria-label={lang === 'ru' ? 'Время суток' : 'Time of day'}
              className="inline-flex rounded-full border border-[#D4CDC2] bg-[#FAF8F4] p-1"
            >
              <button
                type="button"
                onClick={() => onChangeTimeOfDay('dawn')}
                aria-pressed={timeOfDay === 'dawn'}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors duration-200 ${
                  timeOfDay === 'dawn'
                    ? 'bg-[#16181A] text-[#F4F1EC]'
                    : 'text-[#52575E] hover:text-[#16181A]'
                }`}
              >
                <Sunrise className="h-3.5 w-3.5 text-[#C9A46A]" aria-hidden="true" />
                <span>{copy.dollhouse.timeDawn}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTimeOfDay('sunset')}
                aria-pressed={timeOfDay === 'sunset'}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors duration-200 ${
                  timeOfDay === 'sunset'
                    ? 'bg-[#16181A] text-[#F4F1EC]'
                    : 'text-[#52575E] hover:text-[#16181A]'
                }`}
              >
                <Sun className="h-3.5 w-3.5 text-[#C9A46A]" aria-hidden="true" />
                <span>{copy.dollhouse.timeSunset}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main 3D Dollhouse & Walkthrough Viewport Stage */}
        <div className="relative mt-3.5 h-[500px] w-full overflow-hidden rounded-2xl border border-[#D4CDC2] bg-[#EFECE6] sm:h-[550px] lg:h-[575px]">
          {tour && isCanvasActive && webglSupported ? (
            <SceneErrorBoundary fallback={fallbackView}>
              <DollhouseScene
                tour={tour}
                modelUrl={modelUrl}
                panoramaUrl={panoramaUrl}
                lang={lang}
                cameraMode={cameraMode}
                activeStopIndex={activeStopIndex}
                timeOfDay={timeOfDay}
                reducedMotion={reducedMotion}
                overlayPortal={overlayPortalRef}
                onSelectRoom={handleRoomSelect}
                onCameraPoseChange={handleCameraPose}
                onReady={handleModelReady}
              />
            </SceneErrorBoundary>
          ) : (
            fallbackView
          )}

          {/* Fixed portal layer for Drei Html room markers */}
          <div
            ref={overlayPortalRef}
            className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
          />

          {/* Top-left subtle lot badge inside canvas */}
          {activeLot && (
            <div className="pointer-events-none absolute left-4 top-4 z-20 flex items-center gap-2.5 rounded-full border border-[#16181A]/12 bg-[#FAF8F4]/90 px-3.5 py-1.5 text-xs text-[#16181A] backdrop-blur-sm">
              <span className="font-mono-num font-semibold">
                {activeLot.floor}F · {activeLot.lot}
              </span>
              <span className="h-3 w-px bg-[#D4CDC2]" />
              <span>{lang === 'ru' ? activeLot.towerRu : activeLot.towerEn}</span>
              <span className="hidden h-3 w-px bg-[#D4CDC2] sm:inline-block" />
              <span className="hidden font-mono-num text-[#52575E] sm:inline">
                {copy.dollhouse.ceilingLabel} {activeLot.ceiling.toFixed(2).replace('.', lang === 'ru' ? ',' : '.')} {lang === 'ru' ? 'м' : 'm'}
              </span>
            </div>
          )}

          {/* Lazy-load Preloader Overlay */}
          {isModelLoading && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#EFECE6]/92 backdrop-blur-sm">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C9A46A] border-t-transparent" />
              <p className="mt-3 font-medium text-[#16181A]">{copy.dollhouse.loading3d}</p>
              <p className="mt-1 text-xs text-[#52575E]">{copy.dollhouse.loadingSubtitle}</p>
            </div>
          )}

          {/* BOTTOM-LEFT: Active Room Editorial Card (materials, area, Prev/Next) */}
          {currentStop && (
            <div className="absolute bottom-4 left-4 z-20 w-[calc(100%-2rem)] max-w-[330px] rounded-xl border border-[#16181A]/12 bg-[#FAF8F4]/94 p-4 text-[#16181A] shadow-lg backdrop-blur-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-[22px] leading-tight font-medium text-[#16181A]">
                    {lang === 'ru' ? currentStop.nameRu : currentStop.nameEn}
                  </h3>
                  <p className="mt-1 text-xs leading-snug text-[#52575E]">
                    {lang === 'ru' ? currentStop.materialsRu : currentStop.materialsEn}
                  </p>
                </div>
                <span className="shrink-0 rounded-md bg-[#EFECE6] px-2 py-1 font-mono-num text-xs font-medium text-[#16181A]">
                  {formatNum(currentStop.area)} {copy.hero.areaUnit}
                </span>
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#E5DFD5] pt-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrevRoom}
                    aria-label={copy.dollhouse.prevRoom}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#D4CDC2] bg-white px-3 text-xs font-medium text-[#16181A] transition-colors hover:border-[#C9A46A]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.dollhouse.prevRoom}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextRoom}
                    aria-label={copy.dollhouse.nextRoom}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#16181A] bg-[#16181A] px-3 text-xs font-medium text-[#F4F1EC] transition-colors hover:bg-[#2A2D32]"
                  >
                    <span>{copy.dollhouse.nextRoom}</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {activeLot && (
                  <button
                    type="button"
                    onClick={() => onBookLot(activeLot)}
                    className="text-xs font-medium text-[#8C6D3B] underline decoration-[#C9A46A]/60 underline-offset-4 transition-colors hover:text-[#16181A]"
                  >
                    {lang === 'ru' ? 'Показ' : 'Book'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* BOTTOM-RIGHT: Interactive 2D Mini-Plan with Live Camera Dot & FOV Cone */}
          {tour && (
            <div className="absolute bottom-4 right-4 z-20 hidden w-[236px] rounded-xl border border-[#16181A]/12 bg-[#FAF8F4]/94 p-3 shadow-lg backdrop-blur-md md:block">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#52575E]">
                <span className="inline-flex items-center gap-1">
                  <Compass className="h-3 w-3 text-[#C9A46A]" aria-hidden="true" />
                  {copy.dollhouse.miniPlanLabel}
                </span>
                <span className="font-mono-num text-[10px]">
                  {activeStopIndex + 1}/{tour.stops.length}
                </span>
              </div>

              <svg
                viewBox="0 0 220 150"
                className="h-[132px] w-full rounded-lg bg-[#F2EFE9]"
                aria-label={copy.dollhouse.miniPlanLabel}
              >
                {/* Solid architectural walls */}
                {tour.walls2d.map((seg, i) => (
                  <line
                    key={`w-${i}`}
                    x1={seg[0][0] * 220}
                    y1={seg[0][1] * 150}
                    x2={seg[1][0] * 220}
                    y2={seg[1][1] * 150}
                    stroke="#2B2E33"
                    strokeWidth="2.2"
                    strokeLinecap="square"
                  />
                ))}
                {/* Panoramic floor-to-ceiling glazing lines highlighted in brass-blue */}
                {tour.glass2d.map((seg, i) => (
                  <line
                    key={`g-${i}`}
                    x1={seg[0][0] * 220}
                    y1={seg[0][1] * 150}
                    x2={seg[1][0] * 220}
                    y2={seg[1][1] * 150}
                    stroke="#C9A46A"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                ))}

                {/* Interactive room markers */}
                {tour.stops.map((s, idx) => {
                  const cx = s.mapPos[0] * 220;
                  const cy = s.mapPos[1] * 150;
                  const active = idx === activeStopIndex;
                  return (
                    <g
                      key={s.id}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={lang === 'ru' ? s.nameRu : s.nameEn}
                      onClick={() => handleRoomSelect(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleRoomSelect(idx);
                        }
                      }}
                    >
                      <circle cx={cx} cy={cy} r="10" fill="transparent" />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={active ? 4.5 : 3}
                        fill={active ? '#C9A46A' : '#7D7A74'}
                        stroke="#FAF8F4"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}

                {/* Live Camera Position Dot & FOV Radar Cone */}
                {currentStop && (
                  <g
                    ref={radarGroupRef}
                    transform={`translate(${(currentStop.mapPos[0] * 220).toFixed(1)}, ${(currentStop.mapPos[1] * 150).toFixed(1)}) rotate(0)`}
                  >
                    <path
                      d="M0,0 L-16,-28 A32,32 0 0,1 16,-28 Z"
                      fill="rgba(201, 164, 106, 0.34)"
                      stroke="rgba(201, 164, 106, 0.8)"
                      strokeWidth="0.8"
                    />
                    <circle cx="0" cy="0" r="4.5" fill="#16181A" stroke="#C9A46A" strokeWidth="2" />
                  </g>
                )}
              </svg>
            </div>
          )}
        </div>

        {/* BOTTOM ROOM PILLS BAR (Centered cleanly beneath viewport — accessible on desktop AND mobile) */}
        {tour && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label={lang === 'ru' ? 'Навигация по комнатам' : 'Room navigation'}
              className="flex flex-wrap items-center gap-1.5"
            >
              {tour.stops.map((stop, idx) => {
                const isActive = idx === activeStopIndex && cameraMode === 'walkthrough';
                return (
                  <button
                    key={stop.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleRoomSelect(idx)}
                    className={`min-h-[38px] rounded-full border px-3.5 text-xs font-medium transition-colors duration-200 ${
                      isActive
                        ? 'border-[#16181A] bg-[#16181A] text-[#F4F1EC]'
                        : 'border-[#D4CDC2] bg-[#FAF8F4] text-[#3E434A] hover:border-[#C9A46A] hover:text-[#16181A]'
                    }`}
                  >
                    {lang === 'ru' ? stop.nameRu : stop.nameEn}
                  </button>
                );
              })}
            </div>

            {activeLot && (
              <button
                type="button"
                onClick={() => onBookLot(activeLot)}
                className="inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#16181A] bg-transparent px-5 text-xs font-semibold text-[#16181A] transition-colors duration-200 hover:bg-[#16181A] hover:text-[#F4F1EC]"
              >
                {copy.dollhouse.bookThisLot}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
