import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import FloralIntroduction from './components/FloralIntroduction';
import ExperienceChrome from './components/ExperienceChrome';
import RoomHud from './components/RoomHud';
import MemoryGallery from './components/MemoryGallery';
import LetterModal from './components/LetterModal';
import BookExperience from './components/BookExperience';
import MessageModal from './components/MessageModal';
import JournalModal from './components/JournalModal';
import FinaleModal from './components/FinaleModal';
import giftConfig from './data/giftConfig';
import { ZONE_ORDER } from './data/roomLayout';
import { useRoomExperience } from './hooks/useRoomExperience';

const BedroomScene = lazy(() => import('./components/BedroomScene'));

function askedToEnterRoom() {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('masuk');
}

export default function App() {
  const { gift, room, roomState, actions, isFinaleReady } = useRoomExperience();
  const [hasEnteredRoom, setHasEnteredRoom] = useState(askedToEnterRoom);

  const enterRoom = useCallback(() => {
    setHasEnteredRoom(true);
    gift.startExperience();
  }, [gift.startExperience]);

  const handleRestart = useCallback(() => {
    setHasEnteredRoom(false);
    room.resetRoom();
    gift.restartExperience();
  }, [gift.restartExperience, room.resetRoom]);

  const bookPhotos = giftConfig.book.photoPages.length ? giftConfig.book.photoPages : giftConfig.gallery.photos;

  const { closeModal, stepZone, resetView, enterZone, openDoor } = actions;

  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if (!hasEnteredRoom || gift.activeModal) return;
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
  }, [gift.activeModal, hasEnteredRoom, closeModal, stepZone, resetView, enterZone]);

  return (
    <main className="app-shell" style={{ backgroundColor: giftConfig.theme.background }}>
      {hasEnteredRoom && (
        <div className="scene-frame scene-frame--visible">
          <Suspense fallback={<div className="scene-loading" role="status">Ruangan sedang disiapkan…</div>}>
            <BedroomScene
              entered={hasEnteredRoom}
              bookFocused={gift.activeModal === 'book'}
              lampOn={gift.isLampOn}
              started={gift.isExperienceStarted}
              photos={bookPhotos}
              cassettes={giftConfig.book.cassettes}
              activeCassette={gift.activeCassette}
              tvPlaybackState={gift.tvPlaybackState}
              zone={room.zone}
              roomState={roomState}
              viewResetToken={room.viewResetToken}
              onToggleLamp={actions.toggleLamp}
              onOpenGallery={actions.openGallery}
              onOpenPhoto={actions.openFrame}
              onOpenLetter={actions.openLetter}
              onOpenSurprise={actions.openCake}
              onOpenNote={actions.openNote}
              onOpenBook={actions.openBook}
              onDropCassette={actions.spinCassette}
              onStopCassette={actions.stopCassette}
              onToggleCurtain={actions.toggleCurtain}
              onToggleSky={actions.toggleSky}
              onWaterPlant={actions.waterPlant}
              onOpenDrawer={actions.openDrawer}
              onReadDrawerLetter={actions.readDrawerLetter}
              onWindMusicBox={actions.windMusicBox}
              onToggleRadio={actions.toggleRadio}
              onToggleBedLamp={actions.toggleBedLamp}
              onOpenGift={actions.openGift}
              onOpenDoor={actions.openDoor}
              onTakeKeys={actions.takeKeys}
              onLookMirror={actions.lookMirror}
            />
          </Suspense>
        </div>
      )}

      {hasEnteredRoom && (
        <RoomHud
          zone={room.zone}
          visited={room.visited}
          discovered={room.discovered}
          totalMoments={room.totalMoments}
          toast={room.toast}
          actions={actions}
          onEnterZone={actions.enterZone}
          onStepZone={actions.stepZone}
          onDismissToast={room.dismissToast}
        />
      )}

      {hasEnteredRoom && (
        <ExperienceChrome
          started={gift.isExperienceStarted}
          audioPlaying={gift.isAudioPlaying}
          audioError={gift.audioError}
          currentTime={gift.currentTime}
          duration={gift.duration}
          volume={gift.volume}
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
          {gift.activeModal === 'finale' && (
            <FinaleModal
              discoveredCount={room.discovered.length}
              visitedCount={room.visited.length}
              isFinaleReady={isFinaleReady}
              onReplay={actions.replayRoom}
              onClose={actions.closeModal}
            />
          )}
        </>
      )}

      {!hasEnteredRoom && <FloralIntroduction onPrimeAudio={gift.startExperience} onComplete={enterRoom} />}
    </main>
  );
}
