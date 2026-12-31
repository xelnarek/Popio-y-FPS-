import React from 'react';
import { BELL_ORDER, BELL_TYPES, CLASSES, DIFFICULTIES, DIFFICULTY_ORDER } from '../game/rules';
import { BellType, ClassId, DifficultyId, MetaProgress } from '../game/types';

interface TitleOverlayProps {
  selectedClass: ClassId;
  difficulty: DifficultyId;
  bellType: BellType;
  meta: MetaProgress;
  bestScore: number;
  onSelectClass: (classId: ClassId) => void;
  onSelectDifficulty: (diff: DifficultyId) => void;
  onSelectBell: (bellType: BellType) => void;
  onOpenAltar: () => void;
  onOpenBestiary: () => void;
  onStart: () => void;
}

const CLASS_ORDER: ClassId[] = ['lowca', 'inkwizytor', 'okultysta'];

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  selectedClass,
  difficulty,
  bellType,
  meta,
  bestScore,
  onSelectClass,
  onSelectDifficulty,
  onSelectBell,
  onOpenAltar,
  onOpenBestiary,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto pointer-events-none">
      {/* Subtle dark vignette scrim keeping the live cathedral Eye & Eclipse bright at center-top */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 34%, rgba(9,6,12,0.08) 0%, rgba(9,6,12,0.52) 62%, rgba(9,6,12,0.88) 100%)',
        }}
      />

      {/* Top safe margin: Księga Popiołów meta progress, Ołtarz button & record */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-8 pt-2.5 sm:pt-4 [@media(max-height:480px)]:pt-1.5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 pointer-events-auto">
          <div className="font-display text-[11px] sm:text-xs tracking-[0.18em] text-[#b5a68c] text-stroke-dark tabular-nums">
            POZ. <span className="text-[#e6dac3]">{meta.level}</span>
            <span className="mx-1.5 text-[#7c6f5b]">·</span>
            POPIÓŁ <span className="text-[#e07a38]">{meta.ashes}</span>
          </div>
          <button
            type="button"
            onClick={onOpenAltar}
            className="gothic-btn-secondary cursor-pointer font-display text-[10px] sm:text-[10.5px] tracking-[0.14em] px-2.5 py-1 uppercase"
          >
            Ołtarz Popiołów
          </button>
          <button
            type="button"
            onClick={onOpenBestiary}
            className="gothic-btn-secondary cursor-pointer font-display text-[10px] sm:text-[10.5px] tracking-[0.14em] px-2.5 py-1 uppercase"
          >
            Bestiariusz
          </button>
        </div>
        {bestScore > 0 && (
          <div className="font-display text-[11px] sm:text-xs tracking-[0.2em] text-[#b5a68c] text-stroke-dark tabular-nums">
            REKORD · <span className="text-[#e6dac3]">{bestScore}</span>
          </div>
        )}
      </div>

      {/* Lower-center title lockup & primary CTA — scales compactly on short landscape phones */}
      <div className="relative z-10 flex flex-col items-center px-3 sm:px-4 pb-2.5 sm:pb-4 [@media(max-height:480px)]:pb-1.5 mt-auto">
        {/* Bespoke inline SVG crest & gothic wordmark */}
        <svg
          viewBox="0 0 640 165"
          className="w-full max-w-[395px] [@media(max-height:560px)]:max-w-[240px] [@media(max-height:470px)]:max-w-[180px] [@media(max-height:370px)]:max-w-[148px] h-auto mb-0.5 sm:mb-1 [@media(max-height:480px)]:mb-0.5 drop-shadow-[0_6px_18px_rgba(0,0,0,0.92)]"
          aria-label="Gwiazda Popiołu"
          role="img"
        >
          <g transform="translate(320 42)">
            <line x1="-130" y1="0" x2="-34" y2="0" stroke="#e6dac3" strokeOpacity="0.45" strokeWidth="1" />
            <line x1="34" y1="0" x2="130" y2="0" stroke="#e6dac3" strokeOpacity="0.45" strokeWidth="1" />
            <circle
              cx="0"
              cy="0"
              r="30"
              fill="none"
              stroke="#e07a38"
              strokeOpacity="0.38"
              strokeWidth="0.9"
              strokeDasharray="3 5"
              className="anim-rune-spin"
              style={{ transformOrigin: 'center', transformBox: 'fill-box' }}
            />
            <polygon
              points="0,-29 6,-9 25,-12 10,0 25,12 6,9 0,29 -6,9 -25,12 -10,0 -25,-12 -6,-9"
              fill="#e07a38"
              fillOpacity="0.9"
              stroke="#e6dac3"
              strokeWidth="1.2"
            />
            <circle cx="0" cy="0" r="10.5" fill="#09060c" stroke="#e6dac3" strokeWidth="1.6" />
            <ellipse cx="0" cy="0" rx="2.6" ry="7.2" fill="#c83228" />
          </g>

          <text
            x="320"
            y="112"
            textAnchor="middle"
            fill="#e6dac3"
            fontFamily="Cinzel, Georgia, serif"
            fontWeight="700"
            fontSize="50"
            letterSpacing="7"
            stroke="#09060c"
            strokeWidth="4"
            paintOrder="stroke fill"
          >
            GWIAZDA POPIOŁU
          </text>

          <line x1="168" y1="130" x2="472" y2="130" stroke="#e6dac3" strokeOpacity="0.4" strokeWidth="1" />
          <polygon points="320,126 325,130 320,134 315,130" fill="#c83228" />

          <text
            x="320"
            y="153"
            textAnchor="middle"
            fill="#b5a68c"
            fontFamily="Cinzel, Georgia, serif"
            fontWeight="500"
            fontSize="12.5"
            letterSpacing="5.5"
          >
            KATEDRA ZAĆMIENIA · ROGUELIKE FPS
          </text>
        </svg>

        {/* Compact class selection segmented buttons */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mb-1.5 sm:mb-2.5 [@media(max-height:480px)]:mb-1">
          {CLASS_ORDER.map((cid) => {
            const cls = CLASSES[cid];
            const active = selectedClass === cid;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => onSelectClass(cid)}
                className={`px-2.5 sm:px-3.5 py-1 sm:py-2 [@media(max-height:480px)]:py-1 text-left cursor-pointer border transition-colors ${
                  active
                    ? 'bg-[#2a151c]/95 border-[#e6dac3] text-[#f3ead8]'
                    : 'bg-[#0e0a12]/84 border-[#e6dac3]/25 text-[#b5a68c] hover:border-[#e6dac3]/55 hover:text-[#e6dac3]'
                }`}
              >
                <div className="font-display text-[11px] sm:text-xs tracking-[0.12em] whitespace-nowrap">{cls.name}</div>
                <div className="text-[10px] sm:text-[11px] text-[#b5a68c] whitespace-nowrap mt-0.5 [@media(max-height:470px)]:hidden">{cls.passiveLabel}</div>
              </button>
            );
          })}
        </div>

        {/* Compact Bell type & Difficulty tier row */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mb-2 sm:mb-3 [@media(max-height:480px)]:mb-1.5">
          {BELL_ORDER.map((bid) => {
            const b = BELL_TYPES[bid];
            const locked = meta.level < b.unlockLevel;
            const active = bellType === bid;
            return (
              <button
                key={bid}
                type="button"
                disabled={locked}
                onClick={() => onSelectBell(bid)}
                title={b.effect}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[10.5px] font-display tracking-[0.1em] border transition-colors ${
                  locked
                    ? 'bg-[#0a070d]/70 border-[#e6dac3]/15 text-[#665c4d] cursor-not-allowed'
                    : active
                      ? 'bg-[#1f1328]/95 text-[#f3ead8] cursor-pointer'
                      : 'bg-[#0e0a12]/82 border-[#e6dac3]/22 text-[#b5a68c] hover:border-[#e6dac3]/55 cursor-pointer'
                }`}
                style={active && !locked ? { borderColor: b.accent } : undefined}
              >
                {b.name} {locked ? `(Poz. ${b.unlockLevel})` : ''}
              </button>
            );
          })}
          <span className="text-[#7c6f5b] mx-0.5 hidden sm:inline">·</span>
          {DIFFICULTY_ORDER.map((did) => {
            const d = DIFFICULTIES[did];
            const active = difficulty === did;
            return (
              <button
                key={did}
                type="button"
                onClick={() => onSelectDifficulty(did)}
                title={d.desc}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[10.5px] font-display tracking-[0.1em] border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2a1216]/95 text-[#f3ead8]'
                    : 'bg-[#0e0a12]/82 border-[#e6dac3]/22 text-[#b5a68c] hover:border-[#e6dac3]/55'
                }`}
                style={active ? { borderColor: d.accent } : undefined}
              >
                {d.name}
              </button>
            );
          })}
        </div>

        {/* Primary Start CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="pointer-events-auto gothic-btn-primary cursor-pointer font-display text-xs sm:text-sm font-semibold tracking-[0.24em] px-9 sm:px-12 py-2 sm:py-3 [@media(max-height:480px)]:py-1.5 uppercase whitespace-nowrap"
        >
          Nowy Run
        </button>

        {/* Flat borderless control hint line */}
        <div className="mt-1.5 sm:mt-2.5 text-[10px] sm:text-[11px] tracking-[0.05em] text-[#b5a68c] text-stroke-dark text-center [@media(max-height:470px)]:hidden">
          WASD Ruch · Spacja Skok · Shift Unik/Riposta · LPM Strzał · PPM Alt · ŚPM/F Specjal · Q Dzwon · E Ult · R Kapliczka · 1–7 / Rolka Broń
        </div>
      </div>
    </div>
  );
};
