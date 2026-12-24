# ALTUM PARK — High-Altitude Residences Interactive Showcase

Bilingual (**RU / EN**) luxury residential real estate web experience built on real architectural floorplans, proportions, and Moscow location next to Krasnaya Presnya Park, Moskva River, and Moscow-City.

**Live Demo:** https://kanada9832-droid.github.io/altum-park/

## Key Features
- **Interactive Facade Floor Picker:** Photorealistic twilight tower with SVG perspective floor highlight (`23 / 35 / 65`) and elevation preview card.
- **3D Dollhouse Cutaway & Room-by-Room Flight:** Three real apartments (`50.7 m²`, `105.8 m²`, `195.1 m²`) modeled in Blender 5.3, compressed via `gltf-transform` (Draco + WebP `< 1 MB` each), with seamless GSAP camera flights, live 2D floorplan radar, Sunrise/Sunset toggle, and real 360° Moscow elevation panoramas.
- **25 Real Residences Catalog:** Interactive filters, vector SVG floorplans, room schedules, floorplate placement schematics, and direct lot transfer into the private viewing form.
- **Tower Anatomy 3D & District Map:** Interactive 3-tower ensemble (`tower-anatomy.glb`, `28 KB`) with structural zone switching (`01–04`, `05–64`, `65–70`).
- **120+ FPS / 0% Idle GPU Engineering:** `frameloop="demand"`, single active WebGL context via `IntersectionObserver`, adaptive DPR (`PerformanceMonitor`), idle-sleeping Lenis scroll, and `prefers-reduced-motion` support.

## Local Development
```bash
npm install
npm run dev
npm run build
npm run preview
```

> Portfolio concept project based on open architectural floorplans. Fictional brand, not a public offer.
