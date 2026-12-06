import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import FloralIntroduction from './components/FloralIntroduction';
import ExperienceChrome from './components/ExperienceChrome';
import RoomHud from './components/RoomHud';
import MemoryGallery from './components/MemoryGallery';
import LetterModal from './components/LetterModal';
import BookExperience from './components/BookExperience';
import MessageModal from './components/MessageModal';
import JournalModal from './components/JournalModal';
import NightTerraceFinale from './components/NightTerraceFinale';
import BuddyChat from './components/BuddyChat';
import giftConfig, { type BuddyAction } from './data/giftConfig';
import { ZONE_ORDER } from './data/roomLayout';
import WalkControls from './walk/WalkControls';
import { buddyBus } from './walk/walkStore';
import { useRoomExperience } from './hooks/useRoomExperience';

const BedroomScene = lazy(() => import('./components/BedroomScene'));

function askedToEnterRoom() {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('masuk');
}

export default function App() {
  const { gift, room, roomState, actions, isFinaleReady } = useRoomExperience();
  const [hasEnteredRoom, setHasEnteredRoom] = useState(askedToEnterRoom);
  const [shouldPreloadRoom, setShouldPreloadRoom] = useState(askedToEnterRoom);
  const [introMounted, setIntroMounted] = useState(() => !askedToEnterRoom());

  const [walking, setWalking] = useState(false);
  const [buddyOpen, setBuddyOpen] = useState(false);
  const [buddyFollowing, setBuddyFollowing] = useState(false);
  const paused = Boolean(gift.activeModal) || room.terraceOpen || buddyOpen;

  const enterRoom = useCallback(() => {
    setShouldPreloadRoom(true);
    setHasEnteredRoom(true);
    gift.startExperience();
  }, [gift.startExperience]);

  // The prologue stays above the room while it fades, so there is no hard cut.
  useEffect(() => {
    if (!hasEnteredRoom) return;
    const timer = window.setTimeout(() => setIntroMounted(false), 1800);
    return () => window.clearTimeout(timer);
  }, [hasEnteredRoom]);

  const handleRestart = useCallback(() => {
    setHasEnteredRoom(false);
    setIntroMounted(true);
    setShouldPreloadRoom(false);
    room.resetRoom();
    gift.restartExperience();
  }, [gift.restartExperience, room.resetRoom]);

  const bookPhotos = giftConfig.book.photoPages.length ? giftConfig.book.photoPages : giftConfig.gallery.photos;

  const talkToBuddy = useCallback(() => {
    if (!gift.activeModal && !room.terraceOpen) setBuddyOpen(true);
  }, [gift.activeModal, room.terraceOpen]);
  const closeBuddy = useCallback(() => setBuddyOpen(false), []);

  const handleBuddyAction = useCallback(
    (action: BuddyAction) => {
      switch (action) {
        case 'playCassette':
          actions.spinCassette(giftConfig.book.cassettes[0]);
          setBuddyOpen(false);
          break;
        case 'toggleLamp':
          actions.toggleLamp();
          break;
        case 'openBook':
          setBuddyOpen(false);
          actions.openBook();
          break;
        case 'openTea':
          setBuddyOpen(false);
          actions.openTea();
          break;
        case 'openLetter':
          setBuddyOpen(false);
          actions.openLetter();
          break;
        case 'follow':
        case 'stopFollow':
          buddyBus.follow = action === 'follow';
          setBuddyFollowing(buddyBus.follow);
          if (action === 'follow') setBuddyOpen(false);
          break;
        case 'highFive':
          buddyBus.highFive += 1;
          break;
      }
    },
    [actions]
  );

  const { closeModal, stepZone, resetView, enterZone, closeTerrace, openDoor } = actions;

  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (gift.activeModal) {
          closeModal();
          return;
        }
        if (room.terraceOpen) {
          closeTerrace();
          return;
        }
      }
      if (!hasEnteredRoom || gift.activeModal || room.terraceOpen || buddyOpen) return;
      // While walking, letters and arrows steer the character instead.
      if (walking && !/^[1-5]$/.test(event.key)) return;
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        event.preventDefault();
        stepZone(-1);
      } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        event.preventDefault();
        stepZone(1);
      } else if (event.key === 'r' || event.key === 'R') {
        resetView();
      } else if (/^[1-5]$/.test(event.key)) {
        enterZone(ZONE_ORDER[Number(event.key) - 1]);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [walking, buddyOpen, gift.activeModal, hasEnteredRoom, room.terraceOpen, closeModal, closeTerrace, stepZone, resetView, enterZone]);

  return (
    <main className={`app-shell ${walking ? 'is-walking' : ''}`} style={{ backgroundColor: giftConfig.theme.background }}>
      {(shouldPreloadRoom || hasEnteredRoom) && (
        <div className={`scene-frame ${hasEnteredRoom ? 'scene-frame--visible' : 'scene-frame--waiting'}`}>
          <Suspense fallback={<div className="scene-loading" role="status">Ruangan sedang disiapkan…</div>}>
            <BedroomScene
              entered={hasEnteredRoom}
              walking={walking}
              paused={paused}
              onWalkZone={actions.enterZone}
              bookFocused={gift.activeModal === 'book'}
              lampOn={gift.isLampOn}
              started={gift.isExperienceStarted}
              photos={bookPhotos}
              cassettes={giftConfig.book.cassettes}
              activeCassette={gift.activeCassette}
              tvPlaybackState={gift.tvPlaybackState}
              zone={room.zone}
              roomState={roomState}
              discovered={room.discovered}
              viewResetToken={room.viewResetToken}
              onToggleLamp={actions.toggleLamp}
              onOpenGallery={actions.openGallery}
              onOpenPhoto={actions.openFrame}
              onOpenLetter={actions.openLetter}
              onOpenSurprise={actions.openCake}
              onOpenNote={actions.openNote}
              onOpenBook={actions.openBook}
              onOpenTea={actions.openTea}
              onOpenHandheld={actions.openHandheld}
              onDropCassette={actions.spinCassette}
              onStopCassette={actions.stopCassette}
              onToggleCurtain={actions.toggleCurtain}
              onToggleSky={actions.toggleSky}
              onWaterPlant={actions.waterPlant}
              onRestWindowSeat={actions.restWindowSeat}
              onOpenDrawer={actions.openDrawer}
              onReadDrawerLetter={actions.readDrawerLetter}
              onWindMusicBox={actions.windMusicBox}
              onToggleRadio={actions.toggleRadio}
              onSpinGlobe={actions.spinGlobe}
              onToggleBedLamp={actions.toggleBedLamp}
              onOpenGift={actions.openGift}
              onTouchBunny={actions.touchBunny}
              onOpenDoor={actions.openDoor}
              onTakeKeys={actions.takeKeys}
              onLookMirror={actions.lookMirror}
              onTalkBuddy={talkToBuddy}
            />
          </Suspense>
        </div>
      )}

      {hasEnteredRoom && !paused && (
        <WalkControls walking={walking} onToggle={() => setWalking((value) => !value)} />
      )}

      {hasEnteredRoom && !room.terraceOpen && (
        <RoomHud
          zone={room.zone}
          visited={room.visited}
          discovered={room.discovered}
          totalMoments={room.totalMoments}
          state={roomState}
          toast={room.toast}
          actions={actions}
          onEnterZone={actions.enterZone}
          onStepZone={actions.stepZone}
          onDismissToast={room.dismissToast}
        />
      )}

      {hasEnteredRoom && !room.terraceOpen && (
        <ExperienceChrome
          started={gift.isExperienceStarted}
          audioPlaying={gift.isAudioPlaying}
          audioError={gift.audioError}
          volume={gift.volume}
          currentTime={gift.currentTime}
          duration={gift.duration}
          hasActiveCassette={Boolean(gift.activeCassette)}
          onStart={gift.startExperience}
          onToggleAudio={gift.toggleAudio}
          onRestartAudio={gift.restartAudio}
          onSeek={gift.seekAudio}
          onVolumeChange={gift.setVolume}
          onStopCassette={gift.stopCassette}
          onRestart={handleRestart}
          onResetView={actions.resetView}
          lampOn={gift.isLampOn}
          onToggleLamp={actions.toggleLamp}
        />
      )}

      {hasEnteredRoom && room.terraceOpen && (
        <NightTerraceFinale
          discoveredCount={room.discovered.length}
          visitedCount={room.visited.length}
          isFinaleReady={isFinaleReady}
          onBackToRoom={actions.closeTerrace}
          onReplayRoom={() => {
            actions.closeTerrace();
            actions.replayRoom();
          }}
          onRestartAll={handleRestart}
        />
      )}

      {hasEnteredRoom && buddyOpen && !gift.activeModal && (
        <BuddyChat walking={walking} following={buddyFollowing} onAction={handleBuddyAction} onClose={closeBuddy} />
      )}

      {hasEnteredRoom && (
        <>
          {gift.activeModal === 'gallery' && (
            <MemoryGallery
              photos={bookPhotos}
              currentIndex={gift.currentPhotoIndex}
              autoPlay={gift.isGalleryAutoPlay}
              onToggleAuto={gift.setIsGalleryAutoPlay}
              onSelectPhoto={gift.selectPhoto}
              onPrevious={gift.previousPhoto}
              onNext={gift.nextPhoto}
              onClose={actions.closeModal}
            />
          )}
          {gift.activeModal === 'letter' && (
            <LetterModal
              playbackState={gift.letterPlaybackState}
              onToggle={gift.toggleLetter}
              onRestart={gift.restartLetter}
              onFinish={gift.finishLetter}
              onClose={actions.closeModal}
            />
          )}
          {gift.activeModal === 'book' && (
            <BookExperience
              photos={bookPhotos}
              cassettes={giftConfig.book.cassettes}
              onOpenPhoto={gift.openPhoto}
              onPlayCassette={actions.spinCassette}
              onClose={actions.closeModal}
            />
          )}
          {gift.activeModal === 'surprise' && (
            <MessageModal kind="surprise" message={giftConfig.surpriseMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'note' && (
            <MessageModal kind="note" message={giftConfig.stickyNoteMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'gift' && (
            <MessageModal kind="gift" message={giftConfig.room.giftMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'hidden' && (
            <MessageModal kind="hidden" message={giftConfig.room.hiddenNote} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'mirror' && (
            <MessageModal kind="mirror" message={giftConfig.room.mirrorMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'tea' && (
            <MessageModal kind="tea" message={giftConfig.room.teaMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'handheld' && (
            <MessageModal kind="handheld" message={giftConfig.room.handheldMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'windowSeat' && (
            <MessageModal kind="windowSeat" message={giftConfig.room.windowSeatMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'globe' && (
            <MessageModal kind="globe" message={giftConfig.room.globeMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'bunny' && (
            <MessageModal kind="bunny" message={giftConfig.room.bunnyMessage} onClose={actions.closeModal} />
          )}
          {gift.activeModal === 'journal' && (
            <JournalModal
              discovered={room.discovered}
              totalMoments={room.totalMoments}
              isFinaleReady={isFinaleReady}
              onOpenDoor={() => {
                closeModal();
                openDoor();
              }}
              onReplay={() => {
                actions.enterZone('meja');
                closeModal();
              }}
              onClose={actions.closeModal}
            />
          )}
        </>
      )}

      {introMounted && (
        <FloralIntroduction
          leaving={hasEnteredRoom}
          onPrimeAudio={gift.startExperience}
          onPreloadRoom={() => setShouldPreloadRoom(true)}
          onComplete={enterRoom}
        />
      )}
    </main>
  );
}
