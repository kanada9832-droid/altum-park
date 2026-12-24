import React from 'react';
import { ArrowRight, Compass, Layers } from 'lucide-react';
import type { Lang, ResidenceLot } from '../types';
import { getCopy } from '../i18n/translations';

interface HeroFacadeProps {
  lang: Lang;
  flagships: ResidenceLot[];
  selectedFloor: 23 | 35 | 65;
  onSelectFloor: (floor: 23 | 35 | 65) => void;
  onEnter3D: (floor: 23 | 35 | 65) => void;
  onGoCatalog: () => void;
}

// Calibrated vertically to hero-tower.webp (tower spans y=6%..88% of 16:9 image, x=45.4%..54.7%, crease at x=48.1%)
const FLOOR_BANDS: { floor: 23 | 35 | 65; yPct: number; label: string }[] = [
  { floor: 65, yPct: 16.5, label: '65' },
  { floor: 35, yPct: 48.0, label: '35' },
  { floor: 23, yPct: 62.5, label: '23' },
];

export const HeroFacade: React.FC<HeroFacadeProps> = ({
  lang,
  flagships,
  selectedFloor,
  onSelectFloor,
  onEnter3D,
  onGoCatalog,
}) => {
  const copy = getCopy(lang);

  const activeLot =
    flagships.find((f) => f.floor === selectedFloor) || flagships[0];

  const activeBand =
    FLOOR_BANDS.find((b) => b.floor === selectedFloor) || FLOOR_BANDS[0];

  const formatArea = (area: number) =>
    lang === 'ru' ? area.toFixed(1).replace('.', ',') : area.toFixed(1);

  return (
    <section
      id="hero"
      className="relative flex min-h-[760px] w-full items-center overflow-hidden bg-[#0F1112] pt-16 lg:h-[min(100svh,900px)] lg:min-h-[760px]"
    >
      {/* Full-bleed photorealistic sunset tower photography (LCP hero, eager high priority) */}
      <div className="pointer-events-none absolute inset-0">
        <img
          src="./images/hero-tower.webp"
          alt={
            lang === 'ru'
              ? 'Небоскрёб ALTUM PARK на закате у парка «Красная Пресня», Москвы-реки и Москва-Сити'
              : 'ALTUM PARK platinum-glass skyscraper at sunset beside Krasnaya Presnya Park, Moskva River, and Moscow-City'
          }
          width={1920}
          height={1080}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        {/* Sculpted architectural edge vignettes so left typography and right card stay crisp while the center tower shines */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(15,17,18,0.92) 0%, rgba(15,17,18,0.72) 28%, rgba(15,17,18,0.14) 47%, rgba(15,17,18,0.14) 55%, rgba(15,17,18,0.74) 76%, rgba(15,17,18,0.92) 100%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(15,17,18,0.48) 0%, rgba(15,17,18,0.0) 24%, rgba(15,17,18,0.0) 72%, rgba(15,17,18,0.94) 100%)',
          }}
        />
      </div>

      {/* Interactive SVG Facade Floor Selector aligned directly over the center tower (desktop) */}
      <div
        className="pointer-events-none absolute inset-0 z-10 hidden lg:block"
        aria-label={copy.hero.selectFloorHint}
      >
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id="facadeGlow" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#C9A46A" stopOpacity="0.45" />
              <stop offset="32%" stopColor="#F5D9A6" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#C9A46A" stopOpacity="0.62" />
            </linearGradient>
            <filter id="softGlow" x="-40%" y="-80%" width="180%" height="260%">
              <feGaussianBlur stdDeviation="7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle architectural tower outline guide ticks */}
          {FLOOR_BANDS.map((band) => {
            const y = (band.yPct / 100) * 900;
            const isSelected = band.floor === selectedFloor;
            // Tower perspective crease: left face x=726..770, right face x=770..874
            return (
              <g
                key={band.floor}
                className="pointer-events-auto cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${copy.hero.floorShort} ${band.floor}`}
                onClick={() => onSelectFloor(band.floor)}
                onMouseEnter={() => onSelectFloor(band.floor)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectFloor(band.floor);
                  }
                }}
              >
                {/* Generous invisible hit area across facade */}
                <rect x="705" y={y - 34} width="195" height="68" fill="transparent" />

                {/* Subtle hairline floor marker on non-active levels */}
                <polygon
                  points={`728,${y - 4} 770,${y - 8} 872,${y - 2} 872,${y + 7} 770,${y + 1} 728,${y + 5}`}
                  fill={isSelected ? 'url(#facadeGlow)' : 'rgba(244, 241, 236, 0.14)'}
                  stroke={isSelected ? '#F5D9A6' : 'rgba(201, 164, 106, 0.45)'}
                  strokeWidth={isSelected ? 1.5 : 0.75}
                  filter={isSelected ? 'url(#softGlow)' : undefined}
                  style={{ transition: 'fill 260ms ease, stroke 260ms ease' }}
                />

                {/* Elevation callout pill right of the tower */}
                <line
                  x1="874"
                  y1={y + 2}
                  x2={isSelected ? '938' : '904'}
                  y2={y + 2}
                  stroke={isSelected ? '#C9A46A' : 'rgba(244,241,236,0.35)'}
                  strokeWidth={isSelected ? 1.2 : 0.8}
                  style={{ transition: 'all 260ms ease' }}
                />
                <circle
                  cx={isSelected ? '942' : '908'}
                  cy={y + 2}
                  r={isSelected ? 4 : 2.5}
                  fill={isSelected ? '#C9A46A' : '#F4F1EC'}
                />
                <text
                  x={isSelected ? '954' : '918'}
                  y={y + 6}
                  fill={isSelected ? '#F4F1EC' : 'rgba(244,241,236,0.72)'}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={isSelected ? '13' : '11'}
                  fontWeight={isSelected ? '500' : '400'}
                >
                  {band.label}F
                </text>
              </g>
            );
          })}

          {/* Sliding golden elevation highlight beam tracking active floor */}
          <g
            style={{
              transform: `translateY(${(activeBand.yPct / 100) * 900}px)`,
              transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <polygon
              points="726,-7 770,-11 874,-5 874,10 770,4 726,8"
              fill="url(#facadeGlow)"
              opacity="0.65"
              filter="url(#softGlow)"
            />
          </g>
        </svg>
      </div>

      {/* Main 3-column Hero Content Layout (Left: Editorial Copy | Center: Open Tower | Right: Floor Card) */}
      <div className="relative z-20 mx-auto grid w-full max-w-[1400px] grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,440px)_1fr_minmax(0,356px)] lg:gap-6 lg:px-10 lg:py-0">
        {/* LEFT COLUMN: Title, Lead, 2 CTAs, 4 Real Architectural Figures */}
        <div className="max-w-[460px]">
          <p className="mb-3 inline-flex items-center gap-2 font-mono-num text-[11px] tracking-[0.16em] text-[#DFC394] uppercase">
            <Compass className="h-3.5 w-3.5 text-[#C9A46A]" aria-hidden="true" />
            <span>{copy.hero.location}</span>
          </p>

          <h1 className="font-display text-[42px] leading-[1.02] font-normal tracking-[-0.02em] text-[#F4F1EC] sm:text-[54px] lg:text-[60px]">
            <span className="block">{copy.hero.headlineLine1}</span>
            <span className="block text-[#E5D3B3]">{copy.hero.headlineLine2}</span>
          </h1>

          <p className="mt-4 max-w-[400px] text-[15px] leading-[1.6] text-[#D2CFC9]">
            {copy.hero.lead}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGoCatalog}
              className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#F4F1EC] px-6 text-[14px] font-semibold text-[#0F1112] transition-colors duration-200 hover:bg-[#E7E0D4]"
            >
              {copy.hero.ctaCatalog}
            </button>
            <button
              type="button"
              onClick={() => onEnter3D(selectedFloor)}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-5 text-[14px] font-medium text-[#F4F1EC] backdrop-blur-sm transition-colors duration-200 hover:border-[#C9A46A] hover:bg-[#C9A46A]/15"
            >
              <Layers className="h-4 w-4 text-[#C9A46A]" aria-hidden="true" />
              <span>{copy.hero.ctaTour}</span>
            </button>
          </div>

          {/* 4 Real Architectural Numbers */}
          <dl className="mt-8 grid grid-cols-4 gap-3 border-t border-white/15 pt-5">
            {copy.hero.metrics.map((m) => (
              <div key={m.label}>
                <dt className="text-[11px] text-[#A8A6A0]">{m.label}</dt>
                <dd className="mt-0.5 font-mono-num text-[17px] font-medium text-[#F4F1EC] sm:text-[19px]">
                  {m.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* CENTER SPACER (Tower stands unobstructed here on desktop; on mobile show clean interactive floor strip) */}
        <div className="hidden lg:flex lg:h-full lg:items-end lg:justify-center lg:pb-6">
          <p className="rounded-full border border-white/12 bg-[#0F1112]/70 px-3.5 py-1.5 text-[11px] text-[#CFCBC4] backdrop-blur-sm">
            {copy.hero.selectFloorHint}
          </p>
        </div>

        {/* RIGHT COLUMN: AURUM-Style Interactive Floor Elevation Card */}
        {activeLot && (
          <aside
            aria-label={lang === 'ru' ? 'Карточка выбранного этажа' : 'Selected floor card'}
            className="rounded-2xl border border-white/14 bg-[#14171A]/88 p-5 text-[#F4F1EC] shadow-2xl backdrop-blur-md sm:p-6"
          >
            {/* Quick Floor Elevation Selector (23 / 35 / 65) */}
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
              <span className="font-mono-num text-[11px] tracking-[0.14em] text-[#C9A46A] uppercase">
                {copy.hero.floorLabel}
              </span>
              <div className="flex items-center gap-1.5" role="tablist" aria-label={copy.hero.floorLabel}>
                {([23, 35, 65] as const).map((fl) => {
                  const active = fl === selectedFloor;
                  return (
                    <button
                      key={fl}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectFloor(fl)}
                      className={`min-h-[32px] min-w-[42px] rounded-full border font-mono-num text-xs font-medium transition-colors duration-200 ${
                        active
                          ? 'border-[#C9A46A] bg-[#C9A46A]/20 text-[#F4F1EC]'
                          : 'border-white/15 bg-white/[0.03] text-[#A8A6A0] hover:border-white/35 hover:text-[#F4F1EC]'
                      }`}
                    >
                      {fl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Large Floor Number + Key Lot Specs */}
            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <div className="font-display text-[64px] leading-[0.86] font-normal text-[#F4F1EC]">
                  {activeLot.floor}
                </div>
                <div className="mt-1.5 font-mono-num text-xs text-[#C9A46A]">
                  {lang === 'ru' ? activeLot.towerRu : activeLot.towerEn} · № {activeLot.lot}
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono-num text-[22px] font-medium text-[#F4F1EC]">
                  {formatArea(activeLot.area)} {copy.hero.areaUnit}
                </div>
                <div className="text-xs text-[#B5B2AB]">
                  {activeLot.rooms} {copy.hero.roomsShort} · {activeLot.ceiling.toFixed(2).replace('.', lang === 'ru' ? ',' : '.')} {lang === 'ru' ? 'м' : 'm'}
                </div>
              </div>
            </div>

            {/* Orientation / Horizon View */}
            <p className="mt-3 text-xs leading-relaxed text-[#C4C0B8]">
              {lang === 'ru' ? activeLot.orientationRu : activeLot.orientationEn}
            </p>

            {/* Real Architectural Mini-Plan Preview */}
            <div className="mt-4 flex h-[132px] items-center justify-center rounded-xl border border-white/10 bg-[#F4F1EC] p-2.5">
              <img
                src={`./${activeLot.planSvg}`}
                alt={
                  lang === 'ru'
                    ? `Планировка лота ${activeLot.lot}, ${activeLot.floor} этаж`
                    : `Floorplan of lot ${activeLot.lot}, floor ${activeLot.floor}`
                }
                width={260}
                height={120}
                className="floorplan-svg-img h-full w-full object-contain"
              />
            </div>

            {/* Primary Action: Enter 3D Cutaway */}
            <button
              type="button"
              onClick={() => onEnter3D(selectedFloor)}
              className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#C9A46A] bg-[#C9A46A]/18 px-5 text-[14px] font-semibold text-[#F4F1EC] transition-colors duration-200 hover:bg-[#C9A46A]/30"
            >
              <span>{copy.hero.enter3d}</span>
              <ArrowRight className="h-4 w-4 text-[#DFC394]" aria-hidden="true" />
            </button>
          </aside>
        )}
      </div>
    </section>
  );
};
