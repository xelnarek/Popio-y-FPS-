import React from 'react';
import { CutsceneState } from '../game/types';

interface CutsceneOverlayProps {
  cutscene: CutsceneState | null;
  onSkip: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({ cutscene, onSkip }) => {
  if (!cutscene) return null;

  const isBoss = cutscene.kind === 'boss';
  const clampedProgress = Math.max(0, Math.min(1, cutscene.progress));

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Pomiń przerywnik"
      onClick={onSkip}
      onKeyDown={(e) => {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
          e.preventDefault();
          onSkip();
        }
      }}
      className="fixed inset-0 z-20 flex flex-col justify-between cursor-pointer select-none overflow-hidden"
    >
      {/* Subtle atmospheric framing vignette + lower gradient scrim for crisp subtitle legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(6,4,9,0.02) 0%, rgba(6,4,9,0.3) 65%, rgba(6,4,9,0.74) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[44vh] pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(6,4,9,0.88) 0%, rgba(6,4,9,0.58) 48%, rgba(6,4,9,0) 100%)',
        }}
      />

      {/* Top cinema letterbox bar */}
      <div className="anim-letterbox-top relative z-10 h-[10dvh] min-h-[42px] [@media(max-height:480px)]:min-h-[32px] [@media(max-height:480px)]:h-[8dvh] max-h-[104px] bg-[#060409] border-b border-[#e6dac3]/20 flex items-center justify-center px-6">
        <div
          className="font-display text-[10px] sm:text-[11px] tracking-[0.38em] uppercase opacity-80"
          style={{ color: cutscene.accent }}
        >
          {cutscene.eyebrow}
        </div>
      </div>

      {/* Centered crest & dramatic chapter title */}
      <div
        key={cutscene.kind}
        className="anim-crest-reveal relative z-10 flex flex-col items-center justify-end text-center px-6 pb-5 sm:pb-8 [@media(max-height:480px)]:pb-3 mt-auto pointer-events-none"
      >
        <svg
          viewBox="0 0 120 120"
          className={`${isBoss ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-14 h-14 sm:w-16 sm:h-16'} [@media(max-height:480px)]:w-11 [@media(max-height:480px)]:h-11 mb-1.5 sm:mb-2 drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]`}
          aria-hidden="true"
        >
          <g transform="translate(60 60)" className="anim-rune-spin" style={{ transformOrigin: 'center' }}>
            <circle cx="0" cy="0" r="46" fill="none" stroke={cutscene.accent} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="0" cy="0" r="36" fill="none" stroke="#e6dac3" strokeOpacity="0.32" strokeWidth="0.9" />
          </g>
          <g transform="translate(60 60)">
            <polygon
              points="0,-28 6,-9 24,-12 10,0 24,12 6,9 0,28 -6,9 -24,12 -10,0 -24,-12 -6,-9"
              fill={cutscene.accent}
              fillOpacity="0.88"
              stroke="#e6dac3"
              strokeWidth="1.2"
            />
            <circle cx="0" cy="0" r="9" fill="#09060c" stroke="#e6dac3" strokeWidth="1.4" />
            <ellipse cx="0" cy="0" rx="2.3" ry="6.2" fill={isBoss ? '#ff3b24' : '#c83228'} />
          </g>
        </svg>

        <h2
          className="font-display text-2xl sm:text-5xl [@media(max-height:480px)]:text-2xl font-bold tracking-[0.2em] text-[#f3ead8] text-stroke-dark leading-tight"
          style={{ textShadow: `0 4px 28px ${cutscene.accent}55, 0 2px 6px rgba(0,0,0,0.95)` }}
        >
          {cutscene.title}
        </h2>

        <div className="w-48 sm:w-80 h-[2px] bg-[#e6dac3]/18 my-2 sm:my-3 overflow-hidden">
          <div
            className="h-full origin-left"
            style={{
              backgroundColor: cutscene.accent,
              transform: `scaleX(${clampedProgress})`,
            }}
          />
        </div>

        <p className="text-xs sm:text-base italic tracking-[0.04em] text-[#e6dac3]/90 text-stroke-dark max-w-[540px]">
          {cutscene.subtitle}
        </p>
      </div>

      {/* Bottom cinema letterbox bar with skip cue */}
      <div className="anim-letterbox-bottom relative z-10 h-[10dvh] min-h-[42px] [@media(max-height:480px)]:min-h-[32px] [@media(max-height:480px)]:h-[8dvh] max-h-[104px] bg-[#060409] border-t border-[#e6dac3]/20 flex items-center justify-between px-6 sm:px-10">
        <span className="font-display text-[10px] tracking-[0.26em] text-[#7c6f5b] uppercase hidden sm:inline">
          Katedra Zaćmienia
        </span>
        <span className="font-display text-[10.5px] tracking-[0.22em] text-[#b5a68c] uppercase ml-auto">
          Spacja / Dotknij — Pomiń
        </span>
      </div>
    </div>
  );
};
