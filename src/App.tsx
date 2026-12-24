import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type {
  ApartmentTourSpec,
  Lang,
  ResidenceLot,
  SiteConfig,
  TimeOfDay,
  TourCameraMode,
} from './types';
import { useReducedMotion, useSectionInView, useWebGLSupport } from './hooks/useViewport';
import { Header } from './components/Header';
import { HeroFacade } from './components/HeroFacade';
import { DollhouseSection } from './components/DollhouseSection';
import { CatalogSection } from './components/CatalogSection';
import { AnatomySection } from './components/AnatomySection';
import { ViewingSection } from './components/ViewingSection';
import { Footer } from './components/Footer';
import { PrivacyModal } from './components/PrivacyModal';
import { CookieBanner } from './components/CookieBanner';

gsap.registerPlugin(ScrollTrigger);

const LANG_KEY = 'altum_park_lang_v1';

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'ru') return saved;
    } catch {
      // default RU
    }
    return 'ru';
  });

  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [lots, setLots] = useState<ResidenceLot[]>([]);
  const [tours, setTours] = useState<Record<string, ApartmentTourSpec>>({});

  const [activeFloor, setActiveFloor] = useState<23 | 35 | 65>(65);
  const [cameraMode, setCameraMode] = useState<TourCameraMode>('dollhouse');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('sunset');
  const [selectedViewingLot, setSelectedViewingLot] = useState<ResidenceLot | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const reducedMotion = useReducedMotion();
  const webglSupported = useWebGLSupport();

  const dollhouseRef = useRef<HTMLElement | null>(null);
  const anatomyRef = useRef<HTMLElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const wakeLenisRef = useRef<(() => void) | null>(null);

  // IntersectionObserver ensures at most ONE active WebGL context on the page at any time!
  const dollhouseInView = useSectionInView(dollhouseRef, '200px 0px');
  const anatomyInView = useSectionInView(anatomyRef, '180px 0px');
  const activeCanvas: 'dollhouse' | 'anatomy' | 'none' = dollhouseInView
    ? 'dollhouse'
    : anatomyInView
      ? 'anatomy'
      : 'none';

  // Load site-config.json, 25 real residences, and Blender-generated camera waypoints
  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetch('./site-config.json').then((r) => r.json()),
      fetch('./data/residences.json').then((r) => r.json()),
      fetch('./data/tour-waypoints.json').then((r) => r.json()),
    ])
      .then(([cfg, resData, tourData]) => {
        if (!mounted) return;
        setConfig(cfg);
        const items: ResidenceLot[] = resData.items || [];
        setLots(items);
        setTours(tourData || {});
        const defaultLot =
          items.find((l) => l.floor === 65 && l.has3dTour) || items[0] || null;
        setSelectedViewingLot(defaultLot);
      })
      .catch((err) => {
        console.error('[ALTUM PARK] Failed to load data:', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Sync <html lang> & localStorage
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Lightweight Lenis smooth scroll synced cleanly with GSAP ScrollTrigger (zero hijack on touch/reduced motion, idle sleep!)
  useEffect(() => {
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (reducedMotion || isCoarsePointer) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      autoRaf: false,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      // Keep running only while Lenis is actually animating scroll velocity -> 0% idle CPU/GPU!
      if (lenis.isScrolling) {
        rafId = window.requestAnimationFrame(raf);
      } else {
        rafId = 0;
      }
    };

    const wake = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(raf);
      }
    };
    wakeLenisRef.current = wake;

    lenis.on('scroll', ScrollTrigger.update);
    window.addEventListener('wheel', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });
    window.addEventListener('scroll', wake, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      wakeLenisRef.current = null;
      window.removeEventListener('wheel', wake);
      window.removeEventListener('keydown', wake);
      window.removeEventListener('scroll', wake);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const flagships = useMemo(
    () => lots.filter((l) => l.has3dTour).sort((a, b) => a.floor - b.floor),
    [lots]
  );

  const scrollToSection = useCallback(
    (id: string) => {
      const target = document.getElementById(id);
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY - 64;
      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(top, { duration: 0.9 });
        wakeLenisRef.current?.();
      } else {
        window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion]
  );

  const handleEnter3D = useCallback(
    (floor: 23 | 35 | 65) => {
      setActiveFloor(floor);
      setCameraMode('dollhouse');
      const matched = lots.find((l) => l.floor === floor && l.has3dTour);
      if (matched) setSelectedViewingLot(matched);
      scrollToSection('dollhouse');
    },
    [lots, scrollToSection]
  );

  const handleBookLot = useCallback(
    (lot: ResidenceLot) => {
      setSelectedViewingLot(lot);
      scrollToSection('viewing');
    },
    [scrollToSection]
  );

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#0F1112] text-[#F4F1EC]">
      <Header lang={lang} onToggleLang={setLang} onNavigate={scrollToSection} />

      <main id="main-content">
        <HeroFacade
          lang={lang}
          flagships={flagships}
          selectedFloor={activeFloor}
          onSelectFloor={setActiveFloor}
          onEnter3D={handleEnter3D}
          onGoCatalog={() => scrollToSection('catalog')}
        />

        <DollhouseSection
          lang={lang}
          flagships={flagships}
          tours={tours}
          activeFloor={activeFloor}
          cameraMode={cameraMode}
          timeOfDay={timeOfDay}
          isCanvasActive={activeCanvas === 'dollhouse'}
          webglSupported={webglSupported}
          reducedMotion={reducedMotion}
          sectionRef={dollhouseRef}
          onSelectFloor={(fl) => {
            setActiveFloor(fl);
            const matched = lots.find((l) => l.floor === fl && l.has3dTour);
            if (matched) setSelectedViewingLot(matched);
          }}
          onChangeMode={setCameraMode}
          onChangeTimeOfDay={setTimeOfDay}
          onBookLot={handleBookLot}
        />

        <CatalogSection
          lang={lang}
          lots={lots}
          onOpen3D={handleEnter3D}
          onBookLot={handleBookLot}
        />

        <AnatomySection
          lang={lang}
          isCanvasActive={activeCanvas === 'anatomy'}
          webglSupported={webglSupported}
          reducedMotion={reducedMotion}
          sectionRef={anatomyRef}
        />

        <ViewingSection
          lang={lang}
          config={config}
          lots={lots}
          selectedLot={selectedViewingLot}
          onSelectLot={setSelectedViewingLot}
          onOpenPrivacy={() => setPrivacyOpen(true)}
        />
      </main>

      <Footer lang={lang} config={config} onOpenPrivacy={() => setPrivacyOpen(true)} />

      <PrivacyModal open={privacyOpen} lang={lang} onClose={() => setPrivacyOpen(false)} />
      <CookieBanner lang={lang} onOpenPrivacy={() => setPrivacyOpen(true)} />
    </div>
  );
}
