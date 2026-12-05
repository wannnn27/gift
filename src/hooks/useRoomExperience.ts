import { useCallback, useEffect, useRef } from 'react';
import giftConfig, { type MemoryCassette } from '../data/giftConfig';
import type { MomentId, RoomVisualState } from '../data/roomLayout';
import { useGiftExperience } from './useGiftExperience';
import { useRoomExplorer } from './useRoomExplorer';
import {
  playDoorChime,
  playMusicBox,
  playRetroChime,
  playSoftTick,
  playWaterDrops,
} from '../utils/playChime';

/**
 * Composes the audio/modal experience with the room explorer and turns
 * every physical interaction into one of the recorded little moments.
 */
export function useRoomExperience() {
  const gift = useGiftExperience();
  const room = useRoomExplorer();
  const finaleTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (finaleTimer.current !== null) window.clearTimeout(finaleTimer.current);
    },
    []
  );

  const { discover, resetRoom, enterZone } = room;
  const { openModal, openPhoto, playCassette, stopCassette, setIsLampOn, setLetterPlaybackState, toggleAudio } = gift;

  const award = useCallback(
    (id: MomentId) => {
      if (giftConfig.soundEffects.synth) playSoftTick();
      discover(id);
    },
    [discover]
  );

  const openGallery = useCallback(() => {
    award('desk-gallery');
    openModal('gallery');
  }, [award, openModal]);

  const openBook = useCallback(() => {
    award('desk-book');
    openModal('book');
  }, [award, openModal]);

  const openLetter = useCallback(() => {
    award('desk-letter');
    openModal('letter');
  }, [award, openModal]);

  const openNote = useCallback(() => {
    award('desk-note');
    openModal('note');
  }, [award, openModal]);

  const openCake = useCallback(() => {
    award('desk-cake');
    openModal('surprise');
  }, [award, openModal]);

  const openTea = useCallback(() => {
    room.triggerTea();
    award('desk-tea');
    openModal('tea');
  }, [room, award, openModal]);

  const openHandheld = useCallback(() => {
    room.triggerHandheld();
    if (giftConfig.soundEffects.synth) playRetroChime();
    award('desk-handheld');
    openModal('handheld');
  }, [room, award, openModal]);

  const openFrame = useCallback(
    (index: number) => {
      award('desk-gallery');
      openPhoto(index);
    },
    [award, openPhoto]
  );

  const toggleLamp = useCallback(() => {
    award('desk-lamp');
    setIsLampOn((value) => !value);
  }, [award, setIsLampOn]);

  const spinCassette = useCallback(
    (cassette: MemoryCassette) => {
      if (room.zone !== 'meja') enterZone('meja');
      award('desk-cassette');
      playCassette(cassette);
    },
    [room.zone, enterZone, award, playCassette]
  );

  const {
    toggleCurtain,
    cycleSky,
    waterPlant,
    openDrawer,
    windMusicBox,
    toggleBedLamp,
    openGift,
    openDoor,
    takeKeys,
    openTerrace,
    closeTerrace,
  } = room;

  const pullDrawer = useCallback(() => {
    openDrawer();
    award('shelf-drawer');
  }, [openDrawer, award]);

  const readDrawerLetter = useCallback(() => {
    award('shelf-letter');
    openModal('hidden');
  }, [award, openModal]);

  const windMusicBoxAction = useCallback(() => {
    if (!room.musicBoxOpen) {
      windMusicBox();
      award('shelf-musicbox');
    }
    if (giftConfig.soundEffects.synth) playMusicBox();
  }, [room.musicBoxOpen, windMusicBox, award]);

  const toggleRadio = useCallback(() => {
    if (!gift.isAudioPlaying) award('shelf-radio');
    toggleAudio();
  }, [award, gift.isAudioPlaying, toggleAudio]);

  const spinGlobeAction = useCallback(() => {
    room.spinGlobe();
    award('shelf-globe');
    openModal('globe');
  }, [room, award, openModal]);

  const switchBedLamp = useCallback(() => {
    if (!room.bedLampOn) award('bed-lamp');
    toggleBedLamp();
  }, [award, room.bedLampOn, toggleBedLamp]);

  const openGiftBox = useCallback(() => {
    if (room.giftOpen) {
      openModal('gift');
      return;
    }
    openGift();
    award('bed-gift');
    openModal('gift');
  }, [room.giftOpen, openGift, award, openModal]);

  const touchBunny = useCallback(() => {
    room.hopBunny();
    award('bed-bunny');
    openModal('bunny');
  }, [room, award, openModal]);

  const openFrontDoor = useCallback(() => {
    if (room.zone !== 'pintu') enterZone('pintu');
    if (room.doorOpen) {
      openTerrace();
      return;
    }
    openDoor();
    award('door-farewell');
    if (giftConfig.soundEffects.synth) playDoorChime();
    if (finaleTimer.current !== null) window.clearTimeout(finaleTimer.current);
    finaleTimer.current = window.setTimeout(() => {
      openTerrace();
      finaleTimer.current = null;
    }, 1150);
  }, [room.zone, room.doorOpen, enterZone, openDoor, award, openTerrace]);

  const pickUpKeys = useCallback(() => {
    if (room.keysTaken) return;
    takeKeys();
    award('door-keys');
  }, [room.keysTaken, takeKeys, award]);

  const lookInMirror = useCallback(() => {
    award('door-mirror');
    openModal('mirror');
  }, [award, openModal]);

  const toggleCurtainAction = useCallback(() => {
    award('window-curtain');
    toggleCurtain();
  }, [award, toggleCurtain]);

  const switchSky = useCallback(() => {
    award('window-sky');
    cycleSky();
  }, [award, cycleSky]);

  const waterSillPlant = useCallback(() => {
    if (room.plantWatered) return;
    if (giftConfig.soundEffects.synth) playWaterDrops();
    award('window-plant');
    waterPlant();
  }, [room.plantWatered, award, waterPlant]);

  const restWindowSeat = useCallback(() => {
    award('window-seat');
    openModal('windowSeat');
  }, [award, openModal]);

  const openJournal = useCallback(() => openModal('journal'), [openModal]);
  const closeModal = useCallback(() => openModal(null), [openModal]);

  const replayRoom = useCallback(() => {
    if (finaleTimer.current !== null) {
      window.clearTimeout(finaleTimer.current);
      finaleTimer.current = null;
    }
    stopCassette();
    setIsLampOn(giftConfig.room.lampEnabled);
    setLetterPlaybackState('idle');
    resetRoom();
    openModal(null);
  }, [stopCassette, setIsLampOn, setLetterPlaybackState, resetRoom, openModal]);

  const restartEverything = useCallback(() => {
    if (finaleTimer.current !== null) {
      window.clearTimeout(finaleTimer.current);
      finaleTimer.current = null;
    }
    resetRoom();
    gift.restartExperience();
  }, [resetRoom, gift]);

  const roomState: RoomVisualState = {
    curtainOpen: room.curtainOpen,
    skyMode: room.skyMode,
    windowNight: room.windowNight,
    plantWatered: room.plantWatered,
    drawerOpen: room.drawerOpen,
    musicBoxOpen: room.musicBoxOpen,
    bedLampOn: room.bedLampOn,
    giftOpen: room.giftOpen,
    doorOpen: room.doorOpen,
    keysTaken: room.keysTaken,
    radioOn: gift.isAudioPlaying,
    lampOn: gift.isLampOn,
    teaSteaming: room.teaSteaming,
    handheldLit: room.handheldLit,
    globeSpinToken: room.globeSpinToken,
    bunnyHopToken: room.bunnyHopToken,
  };

  const actions = {
    openGallery,
    openBook,
    openLetter,
    openNote,
    openCake,
    openTea,
    openHandheld,
    openFrame,
    toggleLamp,
    spinCassette,
    stopCassette: gift.stopCassette,
    toggleCurtain: toggleCurtainAction,
    toggleSky: switchSky,
    waterPlant: waterSillPlant,
    restWindowSeat,
    openDrawer: pullDrawer,
    readDrawerLetter,
    windMusicBox: windMusicBoxAction,
    toggleRadio,
    spinGlobe: spinGlobeAction,
    toggleBedLamp: switchBedLamp,
    openGift: openGiftBox,
    touchBunny,
    openDoor: openFrontDoor,
    takeKeys: pickUpKeys,
    lookMirror: lookInMirror,
    openTerrace,
    closeTerrace,
    openJournal,
    closeModal,
    replayRoom,
    restartEverything,
    selectPhoto: gift.selectPhoto,
    previousPhoto: gift.previousPhoto,
    nextPhoto: gift.nextPhoto,
    openPhoto: gift.openPhoto,
    openModal,
    resetView: room.resetView,
    enterZone: room.enterZone,
    stepZone: room.stepZone,
  };

  return {
    gift,
    room,
    roomState,
    actions,
    isFinaleReady: room.discovered.length >= room.totalMoments,
  };
}

export type RoomExperience = ReturnType<typeof useRoomExperience>;
export type RoomActions = RoomExperience['actions'];
