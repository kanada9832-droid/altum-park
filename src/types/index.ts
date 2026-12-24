export type Lang = 'ru' | 'en';
export type TimeOfDay = 'sunset' | 'dawn';
export type TowerKey = 'Park' | 'River' | 'City';
export type TourCameraMode = 'dollhouse' | 'walkthrough';
export type AnatomyZone = 'podium' | 'residential' | 'crown';

export interface ExplicationRoom {
  ru: string;
  en: string;
  area: number;
}

export interface FloorplatePos {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ResidenceLot {
  id: string;
  lot: string;
  tower: TowerKey;
  towerRu: string;
  towerEn: string;
  floor: number;
  rooms: number;
  roomsOriginal: number;
  area: number;
  ceiling: number;
  status: 'available' | 'reserved';
  priceGuideRu: string;
  priceGuideEn: string;
  orientationRu: string;
  orientationEn: string;
  compassDeg: number;
  planSvg: string;
  viewImage: string;
  panoramaKey: string;
  floorplatePos: FloorplatePos;
  has3dTour: boolean;
  modelId: 'apt-23' | 'apt-35' | 'apt-65' | null;
  modelFile: string | null;
  explication: ExplicationRoom[];
}

export interface TourStop {
  id: string;
  nameRu: string;
  nameEn: string;
  materialsRu: string;
  materialsEn: string;
  area: number;
  pos: [number, number, number];
  target: [number, number, number];
  mapPos: [number, number];
  mapTarget: [number, number];
}

export interface ApartmentTourSpec {
  id: 'apt-23' | 'apt-35' | 'apt-65';
  lot: string;
  floor: number;
  panoramaRotationY: number;
  dollhousePos: [number, number, number];
  dollhouseTarget: [number, number, number];
  aspect: number;
  walls2d: [[number, number], [number, number]][];
  glass2d: [[number, number], [number, number]][];
  stops: TourStop[];
}

export interface SiteConfig {
  brand: {
    name: string;
    taglineRu: string;
    taglineEn: string;
    locationRu: string;
    locationEn: string;
    disclaimerRu: string;
    disclaimerEn: string;
  };
  metrics: {
    floors: number;
    heightMeters: number;
    lotsCount: number;
    ceilingMaxMeters: number;
    ceilingRange: string;
    ceilingRangeEn: string;
    parkingLevels: number;
    elevatorSpeedMs: number;
  };
  contacts: {
    phoneDisplay: string;
    phoneHref: string;
    email: string;
    telegramHandle: string;
    telegramUrl: string;
    whatsappDisplay: string;
    whatsappUrl: string;
    salesGalleryRu: string;
    salesGalleryEn: string;
  };
  legal: {
    companyNameRu: string;
    companyNameEn: string;
    inn: string;
    ogrn: string;
    addressRu: string;
    addressEn: string;
  };
  integrations: {
    webhookUrl: string;
    telegramProxyUrl: string;
    yandexMetrikaId: string;
    demoMode: boolean;
  };
}
