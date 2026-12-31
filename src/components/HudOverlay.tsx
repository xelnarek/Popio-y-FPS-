import React, { useEffect, useRef } from 'react';
import { Volume2, VolumeX, Pause, RotateCcw } from 'lucide-react';
import { BELL_TYPES, WEAPON_ORDER, WEAPONS } from '../game/rules';
import { HudSnapshot, StatusType, WeaponId } from '../game/types';

const STATUS_TAG: Partial<Record<StatusType, { ch: string; color: string }>> = {
  mark: { ch: 'N', color: '#c285ff' },
  burn: { ch: 'P', color: '#ff8d2c' },
  bleed: { ch: 'K', color: '#e04238' },
  stagger: { ch: 'O', color: '#e6dac3' },
};

interface HudOverlayProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onTogglePerks: () => void;
  onSwitchWeapon: (wid: WeaponId) => void;
  onTriggerBell: () => void;
  onTriggerUlt: () => void;
  onTriggerSpecial: () => void;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  onToggleMute,
  onPause,
  onRestart,
  onTogglePerks,
  onSwitchWeapon,
  onTriggerBell,
  onTriggerUlt,
  onTriggerSpecial,
}) => {
  const radarRef = useRef<HTMLCanvasElement | null>(null);

  // Draw live 2D arena radar showing real pillars, seals, eye rift, pickups & enemies
  useEffect(() => {
    const canvas = radarRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = (w * 0.44) / 24;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(10, 7, 14, 0.86)';
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(230, 218, 195, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(230, 218, 195, 0.14)';
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.22, 0, Math.PI * 2);
    ctx.stroke();

    const cosY = Math.cos(hud.radarPlayerYaw);
    const sinY = Math.sin(hud.radarPlayerYaw);

    const project = (wx: number, wz: number) => {
      const dx = wx - hud.radarPlayerX;
      const dz = wz - hud.radarPlayerZ;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      return [cx + rx * scale, cy + rz * scale];
    };

    for (const ent of hud.radarEntities) {
      const [px, py] = project(ent.x, ent.z);
      if (Math.hypot(px - cx, py - cy) > w * 0.44) continue;
      if (ent.kind === 'pillar') {
        ctx.fillStyle = 'rgba(181, 166, 140, 0.38)';
        ctx.fillRect(px - 2, py - 2, 4, 4);
      } else if (ent.kind === 'seal') {
        ctx.fillStyle = '#9c5ce6';
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'eye') {
        ctx.strokeStyle = '#e07a38';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ent.kind === 'pickup') {
        ctx.fillStyle = '#5da8a3';
        ctx.fillRect(px - 2, py - 2, 4, 4);
      } else if (ent.kind === 'hazard') {
        ctx.strokeStyle = '#ff7034';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ent.kind === 'boss') {
        ctx.fillStyle = '#ff3b24';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#c83228';
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#e6dac3';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 4.5);
    ctx.lineTo(cx - 3.5, cy + 3.5);
    ctx.lineTo(cx + 3.5, cy + 3.5);
    ctx.closePath();
    ctx.fill();
  }, [hud.radarEntities, hud.radarPlayerX, hud.radarPlayerZ, hud.radarPlayerYaw]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const hpGhostPct = Math.max(hpPct, Math.min(100, (hud.hpGhost / Math.max(1, hud.maxHp)) * 100));
  const sanityPct = Math.max(0, Math.min(100, (hud.sanity / Math.max(1, hud.maxSanity)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.powerXp / Math.max(1, hud.powerXpNext)) * 100));
  const bellReady = hud.bell >= 100;
  const bellDef = BELL_TYPES[hud.bellType];
  const ultReady = hud.ult >= 100;
  const altUnlocked = hud.powerLevel >= 2;
  const altReady = altUnlocked && hud.altCooldown <= 0;
  const specialReady = hud.specialCooldown <= 0;
  const activeWeaponDef = WEAPONS[hud.activeWeapon];
  const activeWeaponEvolved = hud.evolvedWeapons.includes(hud.activeWeapon);

  const damageEdgeOpacity = Math.min(
    hud.reduceFlash ? 0.28 : 0.72,
    (hud.damageFlash * 0.55 + hud.lowHpVignette * 0.42) * (hud.reduceFlash ? 0.45 : 1),
  );
  const madnessEdgeOpacity = Math.min(
    hud.reduceFlash ? 0.22 : 0.62,
    hud.madnessIntensity * (hud.reduceFlash ? 0.28 : 0.55),
  );

  if (hud.cutscene) return null;

  return (
    <div
      className={`fixed inset-0 z-10 pointer-events-none select-none overflow-hidden ${
        hud.lastBreathActive ? 'ring-4 ring-inset ring-[#c83228]/85' : ''
      }`}
    >
      {/* Peripheral madness vignette (no backdrop-filter) */}
      {madnessEdgeOpacity > 0.04 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: madnessEdgeOpacity,
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(44,12,56,0.78) 100%)',
          }}
        />
      )}

      {/* Damage & low HP blood vignette */}
      {damageEdgeOpacity > 0.02 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: damageEdgeOpacity,
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0) 46%, rgba(168,24,20,0.82) 100%)',
          }}
        />
      )}

      {/* Bell shockwave golden-violet flash */}
      {!hud.reduceFlash && hud.bellFlash > 0.02 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: hud.bellFlash * 0.24,
            background:
              'radial-gradient(ellipse at center, rgba(230,218,195,0.5) 0%, rgba(156,92,230,0.28) 65%, rgba(0,0,0,0) 100%)',
          }}
        />
      )}

      {/* Subtle top and bottom contrast scrims so parchment text stays razor-sharp over lit stone */}
      <div
        className="absolute inset-x-0 bottom-0 h-[26vh] pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(9,6,12,0.86) 0%, rgba(9,6,12,0.48) 46%, rgba(9,6,12,0) 100%)',
        }}
      />
      <div
        className="absolute top-0 left-0 w-[340px] h-[140px] pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at top left, rgba(9,6,12,0.68) 0%, rgba(9,6,12,0) 72%)',
        }}
      />

      {/* World-space enemy HP bars projected cleanly above alive enemies */}
      {hud.worldBars.map((bar) => (
        <div
          key={bar.id}
          className="fixed -translate-x-1/2 -translate-y-full pointer-events-none flex flex-col items-center"
          style={{ left: `${bar.x}%`, top: `${bar.y}%` }}
        >
          <div className="flex items-center gap-1 mb-0.5 text-[9.5px] font-display tracking-[0.1em] text-stroke-dark whitespace-nowrap">
            {bar.telegraphing && <span className="text-[#ff5938] font-bold">!</span>}
            {bar.shielded && <span className="text-[#e6dac3] font-bold">T</span>}
            <span className={bar.buffed ? 'text-[#79e696]' : 'text-[#e6dac3]/90'}>{bar.name}</span>
            {bar.statuses.map((st) => {
              const tag = STATUS_TAG[st];
              return tag ? (
                <span key={st} style={{ color: tag.color }} className="font-bold">
                  {tag.ch}
                </span>
              ) : null;
            })}
          </div>
          <div
            className={`w-[54px] h-[4px] bg-[#0a060e]/92 border overflow-hidden ${
              bar.buffed ? 'border-[#79e696]/80' : 'border-[#e6dac3]/28'
            }`}
          >
            <div
              className="h-full origin-left"
              style={{
                width: '100%',
                transform: `scaleX(${bar.hpPct / 100})`,
                backgroundColor: bar.telegraphing ? '#ff7034' : '#c83228',
              }}
            />
          </div>
        </div>
      ))}

      {/* Projected floating 3D damage numbers */}
      {hud.damageNumbers.map((dn) => (
        <div
          key={dn.id}
          className={`fixed -translate-x-1/2 -translate-y-1/2 pointer-events-none font-display font-bold text-stroke-dark tabular-nums whitespace-nowrap ${
            dn.isCrit ? 'text-lg tracking-[0.06em]' : 'text-xs'
          }`}
          style={{
            left: `${dn.x}%`,
            top: `${dn.y}%`,
            color: dn.color,
            opacity: dn.opacity,
          }}
        >
          {dn.text}
        </div>
      ))}

      {/* TOP-LEFT: Compact Radar + Stage / Seals / Active Resonances */}
      <div className="absolute top-4 left-5 flex items-start gap-3.5">
        <canvas
          ref={radarRef}
          width={92}
          height={92}
          className="shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
        />
        <div className="pt-1 text-stroke-dark">
          <div className="font-display text-xs tracking-[0.2em] text-[#e6dac3]">
            ETAP <span className="tabular-nums">{hud.stage}/{hud.totalStages}</span>
            <span className="text-[#b5a68c] mx-2">·</span>
            <span>FALA <span className="tabular-nums">{hud.wave}</span></span>
          </div>
          {hud.eventMode === 'boss' ? (
            <div className="text-sm text-[#e07a38] font-medium mt-0.5">
              Pokonaj Przeora Zgnilizny
            </div>
          ) : hud.eventMode === 'miniboss' ? (
            <div className="text-sm text-[#e07a38] font-medium mt-0.5">
              Pokonaj Rzeźnika-Inkwizytora
            </div>
          ) : hud.eventMode === 'seal' ? (
            <div className="text-sm text-[#e6dac3] mt-0.5 tabular-nums">
              PIECZĘĆ {hud.sealsTotal - hud.sealsRemaining}/{hud.sealsTotal} · {hud.eventTimeLeft}s
            </div>
          ) : (
            <div className="text-sm text-[#e6dac3] mt-0.5 tabular-nums">
              Przetrwaj {hud.eventTimeLeft}s · {hud.kills}/{hud.targetKills} celów
            </div>
          )}
          <div className="text-xs text-[#b5a68c] mt-1 tabular-nums">
            Światło {hud.light}% · Kryt {hud.critChance}%
          </div>
          {hud.activePact.id !== 'none' && (
            <div
              className="text-[10.5px] font-display tracking-[0.12em] mt-1 uppercase"
              style={{ color: hud.activePact.accent }}
            >
              {hud.activePact.name}
            </div>
          )}
          {hud.resonances.length > 0 && (
            <div className="text-[11px] font-display tracking-[0.1em] text-[#e07a38] mt-1">
              {hud.resonances.map((r) => r.name).join(' · ')}
            </div>
          )}
        </div>
      </div>

      {/* TOP-CENTER: Clock + Record (plus Boss bar when active) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center">
        <div className="flex items-baseline gap-4 text-stroke-dark">
          <span className="font-display text-2xl font-semibold tracking-[0.12em] text-[#e6dac3] tabular-nums">
            {formatClock(hud.elapsedTime)}
          </span>
          <span className="font-display text-xs tracking-[0.16em] text-[#b5a68c] tabular-nums">
            PKT <span className="text-[#e6dac3]">{hud.score}</span>
          </span>
          <span className="font-display text-xs tracking-[0.16em] text-[#b5a68c] tabular-nums">
            REKORD <span className="text-[#e07a38]">{hud.bestScore}</span>
          </span>
        </div>

        {hud.combo >= 2 && (
          <div className="mt-1.5 flex flex-col items-center">
            {hud.comboLabel && (
              <span
                key={hud.comboLabel}
                className="anim-combo-pop font-display text-[10px] font-bold tracking-[0.26em] text-[#ffd27a] text-stroke-dark mb-0.5"
              >
                {hud.comboLabel}
              </span>
            )}
            <span className="font-display text-xs tracking-[0.2em] text-[#e07a38] text-stroke-dark tabular-nums">
              KOMBO ×{hud.combo}
            </span>
            <div className="w-20 h-[2px] bg-[#0c070e]/90 mt-0.5 overflow-hidden">
              <div
                className="h-full bg-[#e07a38] origin-left"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, hud.comboTimer / 4.2))})` }}
              />
            </div>
            {hud.bloodlustActive && (
              <span className="mt-1 font-display text-[9.5px] font-semibold tracking-[0.18em] text-[#ffd27a] text-stroke-dark whitespace-nowrap">
                SZAŁ POPIOŁU · +10% RUCH · +15% OGIEŃ
              </span>
            )}
          </div>
        )}

        {hud.bossActive && (
          <div className="mt-2.5 w-[320px] max-w-[70vw]">
            <div className="flex justify-between font-display text-[11px] tracking-[0.18em] text-[#e6dac3] text-stroke-dark mb-1">
              <span>
                {hud.bossName.toUpperCase()}
                {hud.bossPhase > 1 && (
                  <span className="ml-2 text-[#ff5938]">FAZA {hud.bossPhase}</span>
                )}
              </span>
              <span className="tabular-nums">{hud.bossHp}</span>
            </div>
            <div className="h-2.5 bg-[#0c070e]/90 border border-[#e6dac3]/35 overflow-hidden">
              <div
                className="h-full bg-[#c83228] transition-transform duration-100 origin-left"
                style={{ transform: `scaleX(${Math.max(0, hud.bossHp / Math.max(1, hud.bossMaxHp))})` }}
              />
            </div>
          </div>
        )}

        {/* Narrator line (only when speaking) */}
        {hud.narratorLine && (
          <div
            className={`mt-3 px-4 py-1 text-center text-[13px] italic tracking-[0.03em] text-stroke-dark max-w-[440px] ${
              hud.narratorTone === 'danger' || hud.narratorTone === 'affliction'
                ? 'text-[#f09b8f]'
                : hud.narratorTone === 'virtue'
                  ? 'text-[#f2d49b]'
                  : 'text-[#e6dac3]'
            }`}
          >
            {hud.narratorLine}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Compact square utility controls */}
      <div className="absolute top-4 right-5 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          tabIndex={-1}
          aria-label={hud.muted ? 'Włącz dźwięk' : 'Wycisz dźwięk'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="gothic-btn-secondary w-9 h-9 flex items-center justify-center cursor-pointer"
        >
          {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Restart runu"
          onClick={(e) => {
            e.currentTarget.blur();
            onRestart();
          }}
          className="gothic-btn-secondary w-9 h-9 flex items-center justify-center cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Pauza"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="gothic-btn-secondary w-9 h-9 flex items-center justify-center cursor-pointer"
        >
          <Pause className="w-4 h-4" />
        </button>
      </div>

      {/* CENTER: Crisp custom SVG crosshair + directional damage arc + compact cues */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
        {hud.damageArcAlpha > 0.04 && (
          <svg
            viewBox="0 0 120 120"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[112px] h-[112px] pointer-events-none"
            style={{
              opacity: hud.damageArcAlpha * 0.9,
              transform: `translate(-50%, -50%) rotate(${hud.damageArcAngle}rad)`,
            }}
          >
            <path d="M 38 18 A 48 48 0 0 1 82 18" fill="none" stroke="#c83228" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
        )}
        {(() => {
          const transmuteRatio = hud.transmuteActive ? 1 : Math.max(0, Math.min(1, hud.transmute / 100));
          const transmuteCirc = 2 * Math.PI * 24;
          const altRatio = altUnlocked ? Math.max(0, Math.min(1, hud.altChargeRatio)) : 0;
          const altCirc = 2 * Math.PI * 19;
          const heatOpacity = Math.max(0, Math.min(0.65, hud.weaponHeat * 0.65));
          return (
            <svg viewBox="0 0 64 64" className="w-16 h-16">
              {/* Weapon heat subtle inner halo */}
              {heatOpacity > 0.05 && (
                <circle
                  cx="32"
                  cy="32"
                  r={10 + hud.weaponHeat * 4}
                  fill="none"
                  stroke={hud.transmuteActive ? '#ffd27a' : '#e07a38'}
                  strokeWidth="1.2"
                  strokeOpacity={heatOpacity}
                />
              )}
              {/* Outer Transmutation diegetic arc */}
              {transmuteRatio > 0.02 && (
                <circle
                  cx="32"
                  cy="32"
                  r="24"
                  fill="none"
                  stroke={hud.transmuteActive ? '#ffd27a' : '#9c5ce6'}
                  strokeWidth={hud.transmuteActive ? 2.2 : 1.5}
                  strokeOpacity={hud.transmuteActive ? 0.9 : 0.6}
                  strokeDasharray={transmuteCirc}
                  strokeDashoffset={transmuteCirc * (1 - transmuteRatio)}
                  strokeLinecap="round"
                  transform="rotate(-90 32 32)"
                />
              )}
              {/* Inner ALT fire cooldown arc (visible once unlocked) */}
              {altUnlocked && (
                <>
                  <circle
                    cx="32"
                    cy="32"
                    r="19"
                    fill="none"
                    stroke="#e6dac3"
                    strokeOpacity="0.14"
                    strokeWidth="1.1"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="19"
                    fill="none"
                    stroke={altRatio >= 0.99 ? '#5da8a3' : '#b5a68c'}
                    strokeWidth="1.4"
                    strokeOpacity={altRatio >= 0.99 ? 0.85 : 0.48}
                    strokeDasharray={altCirc}
                    strokeDashoffset={altCirc * (1 - altRatio)}
                    strokeLinecap="round"
                    transform="rotate(-90 32 32)"
                  />
                </>
              )}
              {/* Outer gothic reticle ticks */}
              <line x1="32" y1="17" x2="32" y2="24" stroke="#e6dac3" strokeOpacity="0.9" strokeWidth="1.6" />
              <line x1="32" y1="40" x2="32" y2="47" stroke="#e6dac3" strokeOpacity="0.9" strokeWidth="1.6" />
              <line x1="17" y1="32" x2="24" y2="32" stroke="#e6dac3" strokeOpacity="0.9" strokeWidth="1.6" />
              <line x1="40" y1="32" x2="47" y2="32" stroke="#e6dac3" strokeOpacity="0.9" strokeWidth="1.6" />
              <circle cx="32" cy="32" r="1.9" fill={hud.transmuteActive ? '#ffd27a' : '#e6dac3'} />
              {/* Hit marker flash */}
              {hud.hitFlash > 0.08 && (
                <g opacity={hud.hitFlash}>
                  <line x1="24" y1="24" x2="28" y2="28" stroke="#c83228" strokeWidth="2.2" />
                  <line x1="40" y1="24" x2="36" y2="28" stroke="#c83228" strokeWidth="2.2" />
                  <line x1="24" y1="40" x2="28" y2="36" stroke="#c83228" strokeWidth="2.2" />
                  <line x1="40" y1="40" x2="36" y2="36" stroke="#c83228" strokeWidth="2.2" />
                </g>
              )}
            </svg>
          );
        })()}

        {hud.riposteActive && (
          <div className="font-display text-xs font-bold tracking-[0.22em] text-[#ffd27a] text-stroke-dark mt-0.5 tabular-nums">
            RIPOSTA · {hud.riposteTimer.toFixed(1)}s
          </div>
        )}

        {hud.weakspotBanner && !hud.riposteActive && (
          <div className="font-display text-[10.5px] tracking-[0.22em] text-[#ffda8a] text-stroke-dark mt-0.5">
            {hud.weakspotBanner}
          </div>
        )}

        {hud.critBanner && (
          <div className="font-display text-xs tracking-[0.2em] text-[#e07a38] text-stroke-dark -mt-0.5">
            {hud.critBanner}
          </div>
        )}

        {hud.lastBreathActive && (
          <div className="mt-2 font-display text-xs tracking-[0.2em] text-[#ff5938] text-stroke-dark tabular-nums">
            OSTATNIE TCHNIENIE · {hud.lastBreathTimer.toFixed(1)}s
          </div>
        )}

        {hud.ashRainActive && !hud.lastBreathActive && (
          <div className="mt-2 font-display text-[11px] tracking-[0.2em] text-[#ff7034] text-stroke-dark">
            DESZCZ POPIOŁU
          </div>
        )}

        {hud.inEyeGaze && !hud.lastBreathActive && (
          <div className="mt-1 font-display text-xs tracking-[0.2em] text-[#ffd27a] text-stroke-dark">
            SPOJRZENIE OKA · 100% KRYT
          </div>
        )}

        {hud.eyeActive && (
          <div className="mt-3 flex flex-col items-center">
            <div className="font-display text-xs tracking-[0.2em] text-[#e6dac3] text-stroke-dark">
              {hud.inEyeBeam ? 'TRANSMUTACJA PRZYSPIESZA' : `WEJDŹ W OKO · ${hud.eyeTimeLeft}s`}
            </div>
            {!hud.inEyeBeam && (
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 mt-0.5 text-[#9c5ce6]"
                style={{ transform: `rotate(${hud.eyeDirAngle}rad)` }}
              >
                <path d="M12 2 L19 16 L12 12.5 L5 16 Z" fill="currentColor" stroke="#09060c" strokeWidth="1" />
              </svg>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM-LEFT: HP (+ trailing ghost bar & rally shield), Sanity, Dodge & Transmutation */}
      <div className="absolute bottom-5 left-5 w-[248px] max-w-[44vw] flex flex-col gap-2 text-stroke-dark">
        {/* Vitality bar */}
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="font-display text-[11px] tracking-[0.18em] text-[#b5a68c]">PŻ</span>
            <span className="font-display text-base font-semibold text-[#e6dac3] tabular-nums">
              {hud.hp}
              <span className="text-xs text-[#b5a68c]">/{hud.maxHp}</span>
              {hud.shield > 0 && <span className="ml-2 text-xs text-[#5da8a3]">+{hud.shield}</span>}
            </span>
          </div>
          <div className="relative h-2.5 bg-[#0c070e]/92 border border-[#e6dac3]/32 overflow-hidden">
            {/* Trailing damage ghost bar */}
            <div
              className="absolute inset-y-0 left-0 bg-[#e07a38]/55 transition-transform duration-150 origin-left"
              style={{ width: '100%', transform: `scaleX(${hpGhostPct / 100})` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-[#c83228] origin-left"
              style={{ width: '100%', transform: `scaleX(${hpPct / 100})` }}
            />
          </div>
        </div>

        {/* Sanity / Poczytalność bar */}
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="font-display text-[11px] tracking-[0.16em] text-[#b5a68c]">
              POCZYTALNOŚĆ
            </span>
            <span className="font-display text-xs text-[#e6dac3] tabular-nums">
              {hud.sanity}% ·{' '}
              <span
                className={
                  hud.resolve.kind === 'virtue'
                    ? 'text-[#e07a38]'
                    : hud.resolve.kind === 'affliction'
                      ? 'text-[#c83228]'
                      : 'text-[#9c5ce6]'
                }
              >
                {hud.resolve.name}
              </span>
            </span>
          </div>
          <div className="h-2 bg-[#0c070e]/92 border border-[#e6dac3]/25 overflow-hidden">
            <div
              className="h-full bg-[#9c5ce6] origin-left"
              style={{ width: '100%', transform: `scaleX(${sanityPct / 100})` }}
            />
          </div>
        </div>

        {/* Compact Dodge & Transmutation row */}
        <div className="flex items-center gap-4 text-[11px] tracking-[0.12em] font-display mt-0.5 tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className={hud.dodgeCooldown <= 0 ? 'text-[#5da8a3]' : 'text-[#7c6f5b]'}>
              UNIK [SHIFT]
            </span>
            <span className="text-[#e6dac3]">
              {hud.dodgeCooldown <= 0 ? 'GOT.' : `${hud.dodgeCooldown.toFixed(1)}s`}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={hud.transmuteActive ? 'text-[#e07a38]' : 'text-[#9c5ce6]'}>
              TRANSM.
            </span>
            <span className="text-[#e6dac3]">
              {hud.transmuteActive ? `${Math.ceil(hud.transmuteTimeLeft)}s` : `${hud.transmute}%`}
            </span>
          </div>
        </div>
      </div>

      {/* BOTTOM-CENTER: Interactive Shrine Prompt + Thin MOC 1/4 bar + Perks button */}
      {hud.shrinePrompt && (
        <div className="absolute bottom-[74px] left-1/2 -translate-x-1/2 px-4 py-1.5 bg-[#0c070e]/92 border border-[#e07a38]/65 font-display text-xs tracking-[0.14em] text-[#ffd27a] text-stroke-dark whitespace-nowrap">
          {hud.shrinePrompt}
        </div>
      )}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-1.5 w-[210px]">
        <div className="w-full flex items-center justify-between font-display text-[10.5px] tracking-[0.18em] text-[#b5a68c] text-stroke-dark">
          <span>
            MOC <span className="text-[#e6dac3] tabular-nums">{hud.powerLevel}/4</span>
          </span>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePerks();
            }}
            className="pointer-events-auto cursor-pointer hover:text-[#e6dac3] transition-colors tabular-nums"
          >
            PERKI {hud.perks.length} [TAB]
          </button>
        </div>
        <div className="w-full h-1.5 bg-[#0c070e]/92 border border-[#e6dac3]/25 overflow-hidden">
          <div
            className="h-full bg-[#e07a38] origin-left"
            style={{ width: '100%', transform: `scaleX(${hud.powerLevel >= 4 ? 1 : xpPct / 100})` }}
          />
        </div>
      </div>

      {/* BOTTOM-RIGHT: Clickable medallions DZWON (Q), ULT (E), ALT (PPM) + active weapon */}
      <div className="absolute bottom-5 right-5 flex flex-col items-end gap-2">
        <div className="flex items-center gap-2 pointer-events-auto">
          <Medallion
            label={bellDef.name.replace('Dzwon ', '').toUpperCase()}
            keyBind="Q"
            value={bellReady ? 'GOT.' : `${hud.bell}%`}
            ready={bellReady}
            accent={bellDef.accent}
            onClick={onTriggerBell}
          />
          <Medallion
            label="ULT"
            keyBind="E"
            value={ultReady ? 'GOT.' : `${hud.ult}%`}
            ready={ultReady}
            accent="#e07a38"
            onClick={onTriggerUlt}
          />
          <Medallion
            label="ALT"
            keyBind="PPM"
            value={!altUnlocked ? 'POZ.2' : altReady ? 'GOT.' : `${hud.altCooldown.toFixed(1)}s`}
            ready={altReady}
            accent="#5da8a3"
          />
          <Medallion
            label={activeWeaponDef.specialName}
            keyBind="ŚPM/F"
            value={specialReady ? 'GOT.' : `${hud.specialCooldown.toFixed(1)}s`}
            ready={specialReady}
            accent="#9c5ce6"
            onClick={onTriggerSpecial}
          />
        </div>

        {/* Active weapon name (with Apoteoza evolution highlight) + clickable slot selector */}
        <div className="text-right text-stroke-dark">
          <div
            className="font-display text-sm tracking-[0.14em]"
            style={{ color: activeWeaponEvolved ? '#ffd27a' : '#e6dac3' }}
          >
            {activeWeaponEvolved ? activeWeaponDef.evolvedName : activeWeaponDef.name}
          </div>
          <div className="max-w-[330px] flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5 text-[10.5px] text-[#b5a68c] mt-0.5 tabular-nums pointer-events-auto">
            {WEAPON_ORDER.map((wid, idx) => (
              <button
                key={wid}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSwitchWeapon(wid);
                }}
                className={`cursor-pointer hover:text-[#f3ead8] transition-colors whitespace-nowrap ${
                  wid === hud.activeWeapon
                    ? hud.evolvedWeapons.includes(wid)
                      ? 'text-[#ffd27a] font-medium'
                      : 'text-[#e07a38] font-medium'
                    : 'text-[#7c6f5b]'
                }`}
              >
                {idx + 1}·{(hud.evolvedWeapons.includes(wid) ? WEAPONS[wid].evolvedName : WEAPONS[wid].name).split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

interface MedallionProps {
  label: string;
  keyBind: string;
  value: string;
  ready: boolean;
  accent: string;
  onClick?: () => void;
}

const Medallion: React.FC<MedallionProps> = ({ label, keyBind, value, ready, accent, onClick }) => {
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick?.();
      }}
      className={`w-[62px] h-[62px] px-1 flex flex-col items-center justify-center rounded-full border text-center tabular-nums ${
        onClick ? 'cursor-pointer' : 'cursor-default'
      }`}
      style={{
        background: ready ? 'rgba(26, 18, 32, 0.94)' : 'rgba(12, 8, 16, 0.88)',
        borderColor: ready ? accent : 'rgba(230, 218, 195, 0.24)',
        boxShadow: ready ? `0 0 14px ${accent}55` : '0 4px 12px rgba(0,0,0,0.6)',
      }}
    >
      <span className="font-display text-[8.5px] tracking-[0.1em] text-[#b5a68c] leading-none">
        {keyBind}
      </span>
      <span
        className="font-display text-[11px] font-semibold mt-0.5 leading-tight"
        style={{ color: ready ? '#f3ead8' : '#b5a68c' }}
      >
        {value}
      </span>
      <span className="text-[7.5px] tracking-[0.02em] text-[#8d7f6a] leading-none mt-0.5 max-w-full truncate">
        {label}
      </span>
    </button>
  );
};
