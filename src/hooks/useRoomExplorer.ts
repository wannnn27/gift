import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MOMENTS,
  getMoment,
  zoneByOffset,
  type Moment,
  type MomentId,
  type RoomZoneId,
  type SkyMode,
} from '../data/roomLayout';

export type RoomToast = { moment: Moment; key: number };

const SKY_CYCLE: SkyMode[] = ['dusk', 'night', 'dawn'];

/**
 * Owns everything that changes while wandering through the flat: where the
 * visitor stands, which little moments they already found, and the physical
 * state of the interactive props (curtain, sky, drawer, lamps, door, terrace...).
 */
export function useRoomExplorer() {
  const [zone, setZone] = useState<RoomZoneId>('meja');
  const [visited, setVisited] = useState<RoomZoneId[]>(['meja']);
  const [discovered, setDiscovered] = useState<MomentId[]>([]);
  const [toast, setToast] = useState<RoomToast | null>(null);

  const [curtainOpen, setCurtainOpen] = useState(false);
  const [skyMode, setSkyMode] = useState<SkyMode>('dusk');
  const [plantWatered, setPlantWatered] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [musicBoxOpen, setMusicBoxOpen] = useState(false);
  const [bedLampOn, setBedLampOn] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [doorOpen, setDoorOpen] = useState(false);
  const [keysTaken, setKeysTaken] = useState(false);
  const [teaSteaming, setTeaSteaming] = useState(false);
  const [handheldLit, setHandheldLit] = useState(false);
  const [globeSpinToken, setGlobeSpinToken] = useState(0);
  const [bunnyHopToken, setBunnyHopToken] = useState(0);
  const [terraceOpen, setTerraceOpen] = useState(false);
  const [viewResetToken, setViewResetToken] = useState(0);

  const zoneRef = useRef<RoomZoneId>('meja');
  const visitedRef = useRef<RoomZoneId[]>(['meja']);
  const discoveredRef = useRef<MomentId[]>([]);

  const enterZone = useCallback((id: RoomZoneId) => {
    if (zoneRef.current === id) {
      setViewResetToken((token) => token + 1);
      return;
    }
    zoneRef.current = id;
    setZone(id);
    if (!visitedRef.current.includes(id)) {
      visitedRef.current = [...visitedRef.current, id];
      setVisited(visitedRef.current);
    }
  }, []);

  const stepZone = useCallback(
    (offset: number) => {
      enterZone(zoneByOffset(zoneRef.current, offset));
    },
    [enterZone]
  );

  const discover = useCallback((id: MomentId) => {
    if (discoveredRef.current.includes(id)) return;
    discoveredRef.current = [...discoveredRef.current, id];
    setDiscovered(discoveredRef.current);
    const moment = getMoment(id);
    if (moment) setToast({ moment, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const resetView = useCallback(() => setViewResetToken((token) => token + 1), []);

  const toggleCurtain = useCallback(() => setCurtainOpen((value) => !value), []);
  const cycleSky = useCallback(
    () =>
      setSkyMode((current) => {
        const idx = SKY_CYCLE.indexOf(current);
        return SKY_CYCLE[(idx + 1) % SKY_CYCLE.length];
      }),
    []
  );
  const waterPlant = useCallback(() => setPlantWatered(true), []);
  const openDrawer = useCallback(() => setDrawerOpen((value) => !value), []);
  const windMusicBox = useCallback(() => setMusicBoxOpen(true), []);
  const toggleBedLamp = useCallback(() => setBedLampOn((value) => !value), []);
  const openGift = useCallback(() => setGiftOpen(true), []);
  const openDoor = useCallback(() => setDoorOpen(true), []);
  const takeKeys = useCallback(() => setKeysTaken(true), []);
  const triggerTea = useCallback(() => setTeaSteaming(true), []);
  const triggerHandheld = useCallback(() => setHandheldLit(true), []);
  const spinGlobe = useCallback(() => setGlobeSpinToken((t) => t + 1), []);
  const hopBunny = useCallback(() => setBunnyHopToken((t) => t + 1), []);
  const openTerrace = useCallback(() => setTerraceOpen(true), []);
  const closeTerrace = useCallback(() => setTerraceOpen(false), []);

  const resetRoom = useCallback(() => {
    zoneRef.current = 'meja';
    visitedRef.current = ['meja'];
    discoveredRef.current = [];
    setZone('meja');
    setVisited(['meja']);
    setDiscovered([]);
    setToast(null);
    setCurtainOpen(false);
    setSkyMode('dusk');
    setPlantWatered(false);
    setDrawerOpen(false);
    setMusicBoxOpen(false);
    setBedLampOn(false);
    setGiftOpen(false);
    setDoorOpen(false);
    setKeysTaken(false);
    setTeaSteaming(false);
    setHandheldLit(false);
    setGlobeSpinToken(0);
    setBunnyHopToken(0);
    setTerraceOpen(false);
    setViewResetToken(0);
  }, []);

  return {
    zone,
    visited,
    discovered,
    toast,
    totalMoments: MOMENTS.length,
    curtainOpen,
    skyMode,
    windowNight: skyMode === 'night',
    plantWatered,
    drawerOpen,
    musicBoxOpen,
    bedLampOn,
    giftOpen,
    doorOpen,
    keysTaken,
    teaSteaming,
    handheldLit,
    globeSpinToken,
    bunnyHopToken,
    terraceOpen,
    viewResetToken,
    enterZone,
    stepZone,
    discover,
    resetView,
    toggleCurtain,
    cycleSky,
    waterPlant,
    openDrawer,
    windMusicBox,
    toggleBedLamp,
    openGift,
    openDoor,
    takeKeys,
    triggerTea,
    triggerHandheld,
    spinGlobe,
    hopBunny,
    openTerrace,
    closeTerrace,
    resetRoom,
    dismissToast: () => setToast(null),
  };
}

export type RoomExplorer = ReturnType<typeof useRoomExplorer>;
