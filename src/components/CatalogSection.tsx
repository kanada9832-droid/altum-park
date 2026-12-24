import React, { useEffect, useMemo, useState } from 'react';
import { Box, Compass, RotateCcw, X } from 'lucide-react';
import type { Lang, ResidenceLot, TowerKey } from '../types';
import { getCopy } from '../i18n/translations';

interface CatalogSectionProps {
  lang: Lang;
  lots: ResidenceLot[];
  onOpen3D: (floor: 23 | 35 | 65) => void;
  onBookLot: (lot: ResidenceLot) => void;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  lang,
  lots,
  onOpen3D,
  onBookLot,
}) => {
  const copy = getCopy(lang);

  const [towerFilter, setTowerFilter] = useState<'ALL' | TowerKey>('ALL');
  const [roomsFilter, setRoomsFilter] = useState<'ALL' | number>('ALL');
  const [minFloor, setMinFloor] = useState<number>(23);
  const [maxArea, setMaxArea] = useState<number>(210);
  const [only3d, setOnly3d] = useState<boolean>(false);
  const [activeLot, setActiveLot] = useState<ResidenceLot | null>(null);

  const filteredLots = useMemo(() => {
    return lots.filter((item) => {
      if (towerFilter !== 'ALL' && item.tower !== towerFilter) return false;
      if (roomsFilter !== 'ALL' && item.rooms !== roomsFilter) return false;
      if (item.floor < minFloor) return false;
      if (item.area > maxArea) return false;
      if (only3d && !item.has3dTour) return false;
      return true;
    });
  }, [lots, towerFilter, roomsFilter, minFloor, maxArea, only3d]);

  const resetFilters = () => {
    setTowerFilter('ALL');
    setRoomsFilter('ALL');
    setMinFloor(23);
    setMaxArea(210);
    setOnly3d(false);
  };

  useEffect(() => {
    if (!activeLot) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveLot(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [activeLot]);

  const formatArea = (val: number) =>
    lang === 'ru' ? val.toFixed(1).replace('.', ',') : val.toFixed(1);

  return (
    <section
      id="catalog"
      className="w-full border-t border-[#E0D9CE] bg-[#FAF8F4] py-16 text-[#16181A] sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-[600px]">
            <h2 className="font-display text-[34px] leading-[1.08] font-normal tracking-[-0.02em] sm:text-[44px]">
              {copy.catalog.title}
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#52575E]">
              {copy.catalog.subtitle}
            </p>
          </div>
          <div className="font-mono-num text-sm text-[#52575E]">
            {copy.catalog.foundCount}:{' '}
            <span className="font-semibold text-[#16181A]">{filteredLots.length}</span> / {lots.length}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-8 grid grid-cols-1 gap-4 rounded-2xl border border-[#DDD7CD] bg-[#F4F1EC] p-4 sm:p-5 lg:grid-cols-12 lg:items-end">
          {/* Tower filter */}
          <div className="lg:col-span-3">
            <span className="mb-2 block text-xs font-medium text-[#52575E]">
              {copy.catalog.filterTower}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'Park', 'River', 'City'] as const).map((tw) => {
                const active = towerFilter === tw;
                return (
                  <button
                    key={tw}
                    type="button"
                    onClick={() => setTowerFilter(tw)}
                    aria-pressed={active}
                    className={`min-h-[36px] rounded-full border px-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#16181A] bg-[#16181A] text-[#F4F1EC]'
                        : 'border-[#D4CDC2] bg-[#FAF8F4] text-[#3E434A] hover:border-[#C9A46A]'
                    }`}
                  >
                    {tw === 'ALL' ? copy.catalog.allTowers : tw}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rooms filter */}
          <div className="lg:col-span-3">
            <span className="mb-2 block text-xs font-medium text-[#52575E]">
              {copy.catalog.filterRooms}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 1, 2, 3, 4] as const).map((rm) => {
                const active = roomsFilter === rm;
                return (
                  <button
                    key={String(rm)}
                    type="button"
                    onClick={() => setRoomsFilter(rm)}
                    aria-pressed={active}
                    className={`min-h-[36px] min-w-[38px] rounded-full border px-3 font-mono-num text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#16181A] bg-[#16181A] text-[#F4F1EC]'
                        : 'border-[#D4CDC2] bg-[#FAF8F4] text-[#3E434A] hover:border-[#C9A46A]'
                    }`}
                  >
                    {rm === 'ALL' ? copy.catalog.allRooms : rm === 4 ? '4+' : rm}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Min Floor range */}
          <div className="lg:col-span-2">
            <label htmlFor="filter-floor" className="mb-2 flex justify-between text-xs font-medium text-[#52575E]">
              <span>{copy.catalog.filterFloor}</span>
              <span className="font-mono-num text-[#16181A]">{minFloor}–65</span>
            </label>
            <input
              id="filter-floor"
              type="range"
              min={23}
              max={65}
              value={minFloor}
              onChange={(e) => setMinFloor(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#16181A]"
            />
          </div>

          {/* Max Area range */}
          <div className="lg:col-span-2">
            <label htmlFor="filter-area" className="mb-2 flex justify-between text-xs font-medium text-[#52575E]">
              <span>{copy.catalog.filterArea}</span>
              <span className="font-mono-num text-[#16181A]">{maxArea} {copy.hero.areaUnit}</span>
            </label>
            <input
              id="filter-area"
              type="range"
              min={51}
              max={210}
              value={maxArea}
              onChange={(e) => setMaxArea(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-[#16181A]"
            />
          </div>

          {/* 3D Tour toggle & Reset */}
          <div className="flex items-center justify-between gap-2 lg:col-span-2 lg:justify-end">
            <button
              type="button"
              onClick={() => setOnly3d((v) => !v)}
              aria-pressed={only3d}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                only3d
                  ? 'border-[#C9A46A] bg-[#16181A] text-[#F4F1EC]'
                  : 'border-[#D4CDC2] bg-[#FAF8F4] text-[#3E434A] hover:border-[#C9A46A]'
              }`}
            >
              <Box className="h-3.5 w-3.5 text-[#C9A46A]" aria-hidden="true" />
              <span>3D</span>
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D4CDC2] bg-[#FAF8F4] px-3 text-xs font-medium text-[#52575E] transition-colors hover:border-[#16181A] hover:text-[#16181A]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.catalog.reset}</span>
            </button>
          </div>
        </div>

        {/* 25 Residences Architectural Cards Grid */}
        {filteredLots.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#DDD7CD] bg-[#F4F1EC] p-10 text-center">
            <p className="text-sm text-[#52575E]">{copy.catalog.emptyState}</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-full border border-[#16181A] px-5 text-xs font-semibold text-[#16181A] hover:bg-[#16181A] hover:text-[#F4F1EC]"
            >
              {copy.catalog.reset}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredLots.map((lot) => {
              const isAvailable = lot.status === 'available';
              return (
                <article
                  key={lot.id}
                  className="group flex flex-col justify-between rounded-2xl border border-[#E2DBD0] bg-white p-5 transition-colors duration-200 hover:border-[#C9A46A]"
                >
                  <div>
                    {/* Top row: Lot ID, Tower & Status */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-semibold text-[#16181A]">
                        № {lot.lot} · {lot.tower}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {lot.has3dTour && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#C9A46A] bg-[#C9A46A]/12 px-2 py-0.5 text-[10px] font-semibold text-[#7A5D2E]">
                            <Box className="h-3 w-3" aria-hidden="true" />
                            {copy.hero.tourBadge}
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            isAvailable
                              ? 'bg-[#EEF3EE] text-[#2B5933]'
                              : 'bg-[#F2ECE3] text-[#7A5D2E]'
                          }`}
                        >
                          {isAvailable ? copy.hero.statusAvailable : copy.hero.statusReserved}
                        </span>
                      </div>
                    </div>

                    {/* Real Architectural SVG Blueprint */}
                    <button
                      type="button"
                      onClick={() => setActiveLot(lot)}
                      aria-label={`${copy.catalog.openDetails} ${lot.lot}`}
                      className="mt-4 flex h-[178px] w-full items-center justify-center rounded-xl bg-[#F8F6F2] p-3.5 transition-colors group-hover:bg-[#F3EFE8]"
                    >
                      <img
                        src={`./${lot.planSvg}`}
                        alt={
                          lang === 'ru'
                            ? `Архитектурный чертёж лота ${lot.lot}, ${lot.floor} этаж, ${lot.area} м²`
                            : `Architectural plan for lot ${lot.lot}, floor ${lot.floor}, ${lot.area} m²`
                        }
                        loading="lazy"
                        width={240}
                        height={150}
                        className="floorplan-svg-img h-full w-full object-contain"
                      />
                    </button>

                    {/* Key Metrics */}
                    <div className="mt-4 flex items-baseline justify-between">
                      <div className="font-mono-num text-[22px] font-semibold text-[#16181A]">
                        {formatArea(lot.area)} <span className="text-sm font-normal text-[#52575E]">{copy.hero.areaUnit}</span>
                      </div>
                      <div className="font-mono-num text-xs text-[#52575E]">
                        {lot.floor} {copy.hero.floorShort} · {lot.rooms} {copy.hero.roomsShort}
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs text-[#52575E]">
                      {lang === 'ru' ? lot.priceGuideRu : lot.priceGuideEn}
                    </p>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-4 flex items-center gap-2 border-t border-[#EEE8DE] pt-3.5">
                    <button
                      type="button"
                      onClick={() => setActiveLot(lot)}
                      className="flex min-h-[38px] flex-1 items-center justify-center rounded-full border border-[#D4CDC2] px-3 text-xs font-medium text-[#16181A] transition-colors hover:border-[#16181A] hover:bg-[#16181A] hover:text-[#F4F1EC]"
                    >
                      {copy.catalog.openDetails}
                    </button>
                    {lot.has3dTour && (
                      <button
                        type="button"
                        onClick={() => onOpen3D(lot.floor as 23 | 35 | 65)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full border border-[#C9A46A] bg-[#16181A] px-3.5 text-xs font-medium text-[#F4F1EC] transition-colors hover:bg-[#2A2D32]"
                      >
                        <Box className="h-3.5 w-3.5 text-[#C9A46A]" aria-hidden="true" />
                        <span>3D</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Detailed Lot Blueprint + Room Schedule + Floorplate Modal */}
      {activeLot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lot-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1112]/78 p-4 backdrop-blur-sm sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveLot(null);
          }}
        >
          <div className="relative max-h-[92svh] w-full max-w-[1040px] overflow-y-auto rounded-2xl border border-[#DDD7CD] bg-[#FAF8F4] p-5 text-[#16181A] shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-[#E2DBD0] pb-4">
              <div>
                <h3
                  id="lot-modal-title"
                  className="font-display text-[30px] leading-tight font-normal sm:text-[36px]"
                >
                  {copy.dollhouse.lotLabel} {activeLot.lot} ·{' '}
                  {lang === 'ru' ? activeLot.towerRu : activeLot.towerEn}
                </h3>
                <p className="mt-1 font-mono-num text-xs text-[#52575E]">
                  {activeLot.floor} {copy.hero.floorShort} · {formatArea(activeLot.area)} {copy.hero.areaUnit} · {activeLot.rooms} {copy.hero.roomsShort} · {copy.catalog.modal.ceiling} {activeLot.ceiling.toFixed(2).replace('.', lang === 'ru' ? ',' : '.')} {lang === 'ru' ? 'м' : 'm'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLot(null)}
                aria-label={copy.catalog.modal.close}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D4CDC2] bg-white text-[#16181A] hover:border-[#16181A]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
              {/* Left: High-res Architectural Blueprint + Room Explication */}
              <div className="space-y-5">
                <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-[#E5DFD5] bg-white p-5 sm:min-h-[340px]">
                  <img
                    src={`./${activeLot.planSvg}`}
                    alt={`${activeLot.lot} floorplan`}
                    className="floorplan-svg-img max-h-[320px] w-full object-contain"
                  />
                </div>

                <div className="rounded-xl border border-[#E5DFD5] bg-white p-4">
                  <h4 className="text-xs font-semibold tracking-[0.06em] text-[#52575E] uppercase">
                    {copy.catalog.modal.explicationTitle}
                  </h4>
                  <dl className="mt-3 divide-y divide-[#F0EBE3] text-sm">
                    {activeLot.explication.map((rm) => (
                      <div key={rm.en} className="flex items-center justify-between py-2">
                        <dt className="text-[#3E434A]">{lang === 'ru' ? rm.ru : rm.en}</dt>
                        <dd className="font-mono-num font-medium text-[#16181A]">
                          {formatArea(rm.area)} {copy.hero.areaUnit}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              {/* Right: Real Window View + Floorplate Position SVG + CTAs */}
              <div className="flex flex-col justify-between gap-5">
                <div className="space-y-5">
                  {/* Real Window Elevation View */}
                  <div>
                    <h4 className="mb-2 text-xs font-semibold tracking-[0.06em] text-[#52575E] uppercase">
                      {copy.catalog.modal.viewTitle}
                    </h4>
                    <div className="overflow-hidden rounded-xl border border-[#E5DFD5]">
                      <img
                        src={`./${activeLot.viewImage}`}
                        alt={lang === 'ru' ? activeLot.orientationRu : activeLot.orientationEn}
                        className="aspect-[16/9] w-full object-cover"
                      />
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-[#52575E]">
                      <Compass className="h-3.5 w-3.5 shrink-0 text-[#C9A46A]" aria-hidden="true" />
                      <span>{lang === 'ru' ? activeLot.orientationRu : activeLot.orientationEn}</span>
                    </p>
                  </div>

                  {/* Floorplate SVG Placement Schematic */}
                  <div className="rounded-xl border border-[#E5DFD5] bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold tracking-[0.06em] text-[#52575E] uppercase">
                        {copy.catalog.modal.floorplateTitle}
                      </h4>
                      <span className="font-mono-num text-[11px] text-[#8C6D3B]">
                        {lang === 'ru' ? activeLot.towerRu : activeLot.towerEn}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-4">
                      {/* Faceted Park/River/City tower floorplate outline */}
                      <svg viewBox="0 0 180 96" className="h-[88px] w-full max-w-[220px]">
                        <polygon
                          points="14,6 164,6 174,48 164,90 14,90 24,48"
                          fill="#F4F1EC"
                          stroke="#2B2E33"
                          strokeWidth="1.5"
                        />
                        {/* Central monolithic elevator core */}
                        <rect x="64" y="34" width="52" height="28" fill="#DDD7CD" stroke="#8F8A82" strokeWidth="1" />
                        {/* Highlighted lot zone */}
                        <rect
                          x={14 + (activeLot.floorplatePos.x / 100) * 140}
                          y={6 + (activeLot.floorplatePos.y / 100) * 76}
                          width={Math.min(72, (activeLot.floorplatePos.w / 100) * 140)}
                          height={Math.min(44, (activeLot.floorplatePos.h / 100) * 76)}
                          fill="rgba(201, 164, 106, 0.42)"
                          stroke="#C9A46A"
                          strokeWidth="1.8"
                          rx="2"
                        />
                      </svg>

                      {/* Architectural Compass Rose */}
                      <div className="flex flex-col items-center">
                        <svg viewBox="0 0 48 48" className="h-12 w-12">
                          <circle cx="24" cy="24" r="20" fill="none" stroke="#DDD7CD" strokeWidth="1" />
                          <text x="24" y="10" textAnchor="middle" fontSize="7" fill="#52575E" fontFamily="JetBrains Mono">N</text>
                          <g transform={`rotate(${activeLot.compassDeg}, 24, 24)`}>
                            <polygon points="24,8 27,24 24,20 21,24" fill="#C9A46A" />
                            <polygon points="24,40 27,24 24,28 21,24" fill="#A8A39B" />
                          </g>
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Price guide + Modal CTA buttons */}
                <div className="space-y-3 border-t border-[#E5DFD5] pt-4">
                  <div className="text-sm font-medium text-[#16181A]">
                    {lang === 'ru' ? activeLot.priceGuideRu : activeLot.priceGuideEn}
                  </div>
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    {activeLot.has3dTour && (
                      <button
                        type="button"
                        onClick={() => {
                          const fl = activeLot.floor as 23 | 35 | 65;
                          setActiveLot(null);
                          onOpen3D(fl);
                        }}
                        className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full border border-[#C9A46A] bg-[#16181A] px-4 text-sm font-semibold text-[#F4F1EC] hover:bg-[#2A2D32]"
                      >
                        <Box className="h-4 w-4 text-[#C9A46A]" aria-hidden="true" />
                        <span>{copy.catalog.modal.open3d}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const lotToBook = activeLot;
                        setActiveLot(null);
                        onBookLot(lotToBook);
                      }}
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full border border-[#16181A] bg-[#FAF8F4] px-4 text-sm font-semibold text-[#16181A] hover:bg-[#16181A] hover:text-[#F4F1EC]"
                    >
                      {copy.catalog.modal.bookViewing}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
