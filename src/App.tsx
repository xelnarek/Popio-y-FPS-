/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { HudOverlay } from './components/HudOverlay';
import {
  AshAltarModal,
  BestiaryModal,
  GameOverModal,
  PauseModal,
  PerkSelectModal,
  PerksInspectModal,
  UrnChoiceModal,
} from './components/Modals';
import { TitleOverlay } from './components/TitleOverlay';
import { EldritchGameEngine } from './game/engine';
import { BellType, ClassId, DifficultyId, GameSettings, HudSnapshot, RunSummary } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EldritchGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [showPerks, setShowPerks] = useState(false);
  const [showAltar, setShowAltar] = useState(false);
  const [showBestiary, setShowBestiary] = useState(false);
  const [settings, setSettings] = useState<GameSettings>({
    quality: 'wysoki',
    reduceFlash: false,
    masterVolume: 70,
    mouseSensitivity: 1.0,
    touchControls: 'auto',
  });
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [dismissRotatePrompt, setDismissRotatePrompt] = useState(false);

  useEffect(() => {
    const checkViewportAndInput = () => {
      setIsPortraitMobile(window.innerHeight > window.innerWidth && window.innerWidth < 760);
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsTouchDevice(coarse || hasTouch);
    };
    checkViewportAndInput();
    window.addEventListener('resize', checkViewportAndInput);
    window.addEventListener('orientationchange', checkViewportAndInput);
    window.visualViewport?.addEventListener('resize', checkViewportAndInput);
    return () => {
      window.removeEventListener('resize', checkViewportAndInput);
      window.removeEventListener('orientationchange', checkViewportAndInput);
      window.visualViewport?.removeEventListener('resize', checkViewportAndInput);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new EldritchGameEngine(container, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onGameOver: (runSummary) => setSummary(runSummary),
    });
    engineRef.current = engine;
    setSettings(engine.getSettings());

    const onTabToggle = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        setShowPerks((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onTabToggle);

    return () => {
      window.removeEventListener('keydown', onTabToggle);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = () => {
    setSummary(null);
    setShowPerks(false);
    engineRef.current?.startRun();
  };

  const handleSelectClass = (cid: ClassId) => {
    engineRef.current?.setClass(cid);
  };

  const handleSelectBell = (bid: BellType) => {
    engineRef.current?.setBellType(bid);
  };

  const handleSelectDifficulty = (did: DifficultyId) => {
    engineRef.current?.setDifficulty(did);
  };

  const phase = hud?.phase ?? 'title';
  const showTouchControls =
    settings.touchControls === 'on' || (settings.touchControls !== 'off' && isTouchDevice);

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-[#09060c]">
      {/* Isolated WebGL canvas mount — React HUD state updates never tear down the 3D scene */}
      <div
        ref={mountRef}
        data-testid="game-canvas-mount"
        className="absolute inset-0 w-full h-full touch-none"
      />

      {hud && phase === 'title' && (
        <TitleOverlay
          selectedClass={hud.selectedClass}
          difficulty={hud.difficulty}
          bellType={hud.bellType}
          meta={hud.meta}
          bestScore={hud.bestScore}
          onSelectClass={handleSelectClass}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectBell={handleSelectBell}
          onOpenAltar={() => setShowAltar(true)}
          onOpenBestiary={() => setShowBestiary(true)}
          onStart={() => {
            setShowAltar(false);
            setShowBestiary(false);
            handleStart();
          }}
        />
      )}

      {hud && phase === 'title' && showAltar && (
        <AshAltarModal
          meta={hud.meta}
          onBuy={(id) => engineRef.current?.buyUpgrade(id)}
          onClose={() => setShowAltar(false)}
        />
      )}

      {hud && (phase === 'playing' || phase === 'paused' || phase === 'perk-select' || phase === 'urn-select') && (
        <HudOverlay
          hud={hud}
          showTouchControls={showTouchControls}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.pauseGame()}
          onRestart={handleStart}
          onTogglePerks={() => setShowPerks((v) => !v)}
          onSwitchWeapon={(wid) => engineRef.current?.switchWeaponPublic(wid)}
          onCycleWeapon={(delta) => engineRef.current?.cycleWeaponPublic(delta)}
          onTriggerBell={() => engineRef.current?.triggerBellPublic()}
          onTriggerUlt={() => engineRef.current?.triggerUltPublic()}
          onTriggerAlt={() => engineRef.current?.triggerAltPublic()}
          onTriggerSpecial={() => engineRef.current?.triggerSpecialPublic()}
          onTriggerJump={(pressed) => engineRef.current?.triggerJumpPublic(pressed)}
          onTriggerDodge={() => engineRef.current?.triggerDodgePublic()}
          onTriggerShrine={() => engineRef.current?.triggerShrinePublic()}
          onTouchMove={(nx, ny) => engineRef.current?.setTouchMove(nx, ny)}
          onTouchFire={(held) => engineRef.current?.setTouchFire(held)}
          onTouchLookDelta={(dx, dy) => engineRef.current?.feedTouchLookDelta(dx, dy)}
        />
      )}

      {hud && phase === 'playing' && (
        <CutsceneOverlay
          cutscene={hud.cutscene}
          onSkip={() => engineRef.current?.skipCutscene()}
        />
      )}

      {hud && phase === 'playing' && showPerks && (
        <PerksInspectModal
          perks={hud.perks}
          resonances={hud.resonances}
          onClose={() => setShowPerks(false)}
        />
      )}

      {hud && phase === 'perk-select' && (
        <PerkSelectModal
          stage={hud.stage}
          choices={hud.perkChoices}
          ownedPerks={hud.perks}
          currentMaxHp={hud.maxHp}
          currentCritPct={hud.critChance}
          rerollsLeft={hud.rerollsLeft}
          pendingPactId={hud.pendingPactId}
          onSelectPact={(id) => engineRef.current?.setPendingPact(id)}
          onPick={(perkId) => engineRef.current?.choosePerk(perkId)}
          onReroll={() => engineRef.current?.rerollPerks()}
        />
      )}

      {phase === 'urn-select' && (
        <UrnChoiceModal onPickUrn={(urnId) => engineRef.current?.chooseUrn(urnId)} />
      )}

      {phase === 'paused' && (
        <PauseModal
          settings={settings}
          onUpdateSettings={(patch) => {
            engineRef.current?.updateSettings(patch);
            if (engineRef.current) setSettings(engineRef.current.getSettings());
          }}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={handleStart}
          onOpenBestiary={() => setShowBestiary(true)}
          onTitle={() => {
            setShowPerks(false);
            setShowBestiary(false);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {showBestiary && (
        <BestiaryModal onClose={() => setShowBestiary(false)} />
      )}

      {phase === 'gameover' && summary && (
        <GameOverModal
          summary={summary}
          onRetry={handleStart}
          onTitle={() => {
            setSummary(null);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {/* Portrait-to-landscape orientation prompt for mobile/narrow viewports */}
      {isPortraitMobile && !dismissRotatePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060409]/95 p-6 text-center">
          <div className="gothic-panel max-w-[340px] p-7 flex flex-col items-center">
            <RotateCw className="w-10 h-10 text-[#e07a38] mb-4" />
            <h2 className="font-display text-lg tracking-[0.18em] text-[#e6dac3]">
              OBRÓĆ EKRAN
            </h2>
            <p className="text-sm text-[#b5a68c] mt-2 mb-6 leading-relaxed">
              Ta gra FPS została zaprojektowana do widoku poziomego (landscape). Obróć urządzenie, aby uzyskać pełne pole widzenia.
            </p>
            <button
              type="button"
              onClick={() => setDismissRotatePrompt(true)}
              className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.16em] px-5 py-2.5"
            >
              Kontynuuj mimo to
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
