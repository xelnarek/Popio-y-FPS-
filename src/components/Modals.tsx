import React from 'react';
import { Bell, Crosshair, Droplets, Eye, Flame, Shield, Skull, Sparkles, Sword } from 'lucide-react';
import { BESTIARY, DIFFICULTIES, META_UPGRADES, metaUpgradeCost, PACTS, sumPerkModifiers, URN_CHOICES } from '../game/rules';
import { GameSettings, MetaProgress, MetaUpgradeId, PactId, PerkDef, QualityPreset, ResonanceDef, RunSummary, UrnChoice } from '../game/types';

interface PauseModalProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenBestiary?: () => void;
  onTitle: () => void;
}

const QUALITY_OPTIONS: { id: QualityPreset; label: string }[] = [
  { id: 'niski', label: 'Niski' },
  { id: 'sredni', label: 'Średni' },
  { id: 'wysoki', label: 'Wysoki' },
];

const TOUCH_OPTIONS: { id: NonNullable<GameSettings['touchControls']>; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'on', label: 'Włącz' },
  { id: 'off', label: 'Wyłącz' },
];

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onOpenBestiary,
  onTitle,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060409]/76 p-3 sm:p-4">
    <div className="anim-modal-enter gothic-panel w-full max-w-[440px] p-5 sm:p-7 text-center max-h-[92dvh] overflow-y-auto">
      <h2 className="font-display text-2xl tracking-[0.22em] text-[#e6dac3]">PAUZA</h2>
      <p className="text-xs text-[#b5a68c] mt-1 mb-5">Cisza przed kolejnym uderzeniem Dzwonu.</p>

      {/* Settings: Graphics preset, Comfort, Audio, Sensitivity */}
      <div className="text-left border-y border-[#e6dac3]/15 py-4 mb-5 flex flex-col gap-3.5">
        <div>
          <div className="font-display text-[10px] tracking-[0.2em] text-[#b5a68c] uppercase mb-1.5">
            Jakość Grafiki (Cienie · Skala · Popiół)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {QUALITY_OPTIONS.map((q) => {
              const active = settings.quality === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onUpdateSettings({ quality: q.id })}
                  className={`font-display text-[10.5px] tracking-[0.14em] py-1.5 border uppercase cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#2a1728] border-[#e07a38] text-[#f3ead8]'
                      : 'bg-[#0e0a12] border-[#e6dac3]/20 text-[#9b8e78] hover:border-[#e6dac3]/45'
                  }`}
                >
                  {q.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
          <span className="font-display text-[10px] tracking-[0.16em] text-[#e6dac3] uppercase">
            Ogranicz błyski i wstrząsy
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.reduceFlash}
            onClick={() => onUpdateSettings({ reduceFlash: !settings.reduceFlash })}
            className={`px-3 py-1 border font-display text-[10px] tracking-[0.14em] uppercase cursor-pointer transition-colors ${
              settings.reduceFlash
                ? 'bg-[#2a1728] border-[#5da8a3] text-[#7ae0d9]'
                : 'bg-[#0e0a12] border-[#e6dac3]/22 text-[#8d7f6a]'
            }`}
          >
            {settings.reduceFlash ? 'Wł.' : 'Wył.'}
          </button>
        </label>

        <div>
          <div className="flex justify-between font-display text-[10px] tracking-[0.16em] text-[#b5a68c] uppercase mb-1">
            <span>Głośność dźwięku</span>
            <span className="text-[#e6dac3] tabular-nums">{settings.masterVolume}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.masterVolume}
            onChange={(e) => onUpdateSettings({ masterVolume: Number(e.target.value) })}
            className="w-full accent-[#e07a38] cursor-pointer"
          />
        </div>

        <div>
          <div className="font-display text-[10px] tracking-[0.2em] text-[#b5a68c] uppercase mb-1.5">
            Sterowanie dotykowe (Telefon / Tablet)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {TOUCH_OPTIONS.map((opt) => {
              const active = (settings.touchControls ?? 'auto') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ touchControls: opt.id })}
                  className={`font-display text-[10.5px] tracking-[0.14em] py-1.5 border uppercase cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#2a1728] border-[#5da8a3] text-[#f3ead8]'
                      : 'bg-[#0e0a12] border-[#e6dac3]/20 text-[#9b8e78] hover:border-[#e6dac3]/45'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex justify-between font-display text-[10px] tracking-[0.16em] text-[#b5a68c] uppercase mb-1">
            <span>Czułość obrotu (Mysz / Dotyk)</span>
            <span className="text-[#e6dac3] tabular-nums">{settings.mouseSensitivity.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.0}
            step={0.1}
            value={settings.mouseSensitivity}
            onChange={(e) => onUpdateSettings({ mouseSensitivity: Number(e.target.value) })}
            className="w-full accent-[#e07a38] cursor-pointer"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <button type="button" onClick={onResume} className="gothic-btn-primary cursor-pointer font-display text-xs tracking-[0.2em] py-3">
          Wznów
        </button>
        {onOpenBestiary && (
          <button type="button" onClick={onOpenBestiary} className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.2em] py-2.5">
            Bestiariusz
          </button>
        )}
        <button type="button" onClick={onRestart} className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.2em] py-2.5">
          Restart
        </button>
        <button type="button" onClick={onTitle} className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.2em] py-2.5">
          Menu Główne
        </button>
      </div>
    </div>
  </div>
);

interface PerkSelectModalProps {
  stage: number;
  choices: PerkDef[];
  ownedPerks?: PerkDef[];
  currentMaxHp?: number;
  currentCritPct?: number;
  rerollsLeft: number;
  pendingPactId?: PactId;
  onSelectPact?: (pactId: PactId) => void;
  onPick: (perkId: string) => void;
  onReroll: () => void;
}

const RARITY_LABEL: Record<PerkDef['rarity'], string> = {
  zwykly: 'Zwykły',
  relikt: 'Relikt',
  przeklety: 'Przeklęty',
};

const RARITY_COLOR: Record<PerkDef['rarity'], string> = {
  zwykly: '#b5a68c',
  relikt: '#e07a38',
  przeklety: '#9c5ce6',
};

function getPerkIcon(perk: PerkDef): React.ReactNode {
  const cls = 'w-4 h-4 shrink-0';
  if (perk.burnDmgBonus) return <Flame className={cls} />;
  if (perk.darkDmgBonus) return <Eye className={cls} />;
  if (perk.bellGainMult || perk.shieldOnBell) return <Bell className={cls} />;
  if (perk.lifestealOnKill) return <Droplets className={cls} />;
  if (perk.critBonus && perk.speedMult) return <Sparkles className={cls} />;
  if (perk.markBonus) return <Crosshair className={cls} />;
  if (perk.lightDrainMult && perk.lightDrainMult < 0) return <Shield className={cls} />;
  if (perk.rarity === 'przeklety') return <Skull className={cls} />;
  return <Sword className={cls} />;
}

function describePerkMeta(
  perk: PerkDef,
  ownedPerks: PerkDef[],
  currentMaxHp: number,
  currentCritPct: number,
): { beforeAfter: string; condition: string; risk: string } {
  const mods = sumPerkModifiers(ownedPerks);
  const parts: string[] = [];

  if (perk.dmgMult) {
    const cur = Math.round(mods.dmgMult * 100);
    const next = Math.round((mods.dmgMult + perk.dmgMult) * 100);
    parts.push(`Obrażenia: ${cur}% → ${next}%`);
  }
  if (perk.critBonus) {
    const next = Math.min(95, Math.round(currentCritPct + perk.critBonus * 100));
    parts.push(`Kryt: ${currentCritPct}% → ${next}%`);
  }
  if (perk.maxHpBonus) {
    parts.push(`Maks. PŻ: ${currentMaxHp} → ${Math.max(40, currentMaxHp + perk.maxHpBonus)}`);
  }
  if (perk.bellGainMult) {
    const cur = Math.round(mods.bellGainMult * 100);
    const next = Math.round((mods.bellGainMult + perk.bellGainMult) * 100);
    parts.push(`Dzwon: ${cur}% → ${next}%`);
  }
  if (perk.transmuteMult && !perk.critBonus) {
    const cur = Math.round(mods.transmuteMult * 100);
    const next = Math.round((mods.transmuteMult + perk.transmuteMult) * 100);
    parts.push(`Transmutacja: ${cur}% → ${next}%`);
  }
  if (perk.lifestealOnKill) {
    parts.push(`Kradzież PŻ: +${mods.lifestealOnKill} → +${mods.lifestealOnKill + perk.lifestealOnKill}`);
  }
  if (perk.markBonus) {
    const cur = 35 + Math.round(mods.markBonus * 100);
    const next = 35 + Math.round((mods.markBonus + perk.markBonus) * 100);
    parts.push(`Piętno: +${cur}% → +${next}%`);
  }
  if (perk.burnDmgBonus) {
    const cur = Math.round(mods.burnDmgBonus * 100);
    const next = Math.round((mods.burnDmgBonus + perk.burnDmgBonus) * 100);
    parts.push(`Podpalenie: ${cur}% → ${next}%`);
  }
  if (perk.darkDmgBonus) {
    const cur = Math.round(mods.darkDmgBonus * 100);
    const next = Math.round((mods.darkDmgBonus + perk.darkDmgBonus) * 100);
    parts.push(`Bonus mroku: +${cur}% → +${next}%`);
  }
  if (perk.lightDrainMult) {
    const cur = Math.round(mods.lightDrainMult * 100);
    const next = Math.max(30, Math.round((mods.lightDrainMult + perk.lightDrainMult) * 100));
    parts.push(`Utrata Światła: ${cur}% → ${next}%`);
  }

  let condition = 'Stały efekt w bieżącym podejściu';
  if (perk.darkDmgBonus) condition = 'Aktywne przy Świetle < 50%';
  else if (perk.markBonus) condition = 'Aktywne przeciw wrogom z Piętnem (Mark)';
  else if (perk.burnDmgBonus) condition = 'Wzmacnia każde Podpalenie (Burn)';
  else if (perk.shieldOnBell) condition = 'Aktywuje się po uderzeniu Dzwonu [Q]';
  else if (perk.lifestealOnKill) condition = 'Po zabójstwie lub trafieniu krytycznym';

  let risk = 'Brak kary';
  if (perk.maxHpBonus && perk.maxHpBonus < 0) risk = `Cena: ${perk.maxHpBonus} maks. PŻ`;
  else if (perk.dmgTakenMult) risk = `Ryzyko: +${Math.round(perk.dmgTakenMult * 100)}% otrzymywanych obrażeń`;
  else if (perk.sanityDrainMult && perk.sanityDrainMult > 0) risk = `Ryzyko: +${Math.round(perk.sanityDrainMult * 100)}% utraty Poczytalności`;

  return {
    beforeAfter: parts.slice(0, 2).join(' · ') || 'Pasywna modyfikacja walki',
    condition,
    risk,
  };
}

export const PerkSelectModal: React.FC<PerkSelectModalProps> = ({
  stage,
  choices,
  ownedPerks = [],
  currentMaxHp = 100,
  currentCritPct = 15,
  rerollsLeft,
  pendingPactId = 'none',
  onSelectPact,
  onPick,
  onReroll,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060409]/78 p-3 sm:p-4">
    <div className="anim-modal-enter gothic-panel w-full max-w-[780px] p-5 sm:p-7 max-h-[92dvh] overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="font-display text-xs tracking-[0.22em] text-[#e07a38]">
            ETAP {stage} UKOŃCZONY
          </div>
          <h2 className="font-display text-2xl tracking-[0.18em] text-[#e6dac3] mt-0.5">
            Wybierz Relikt
          </h2>
        </div>
        {rerollsLeft > 0 && (
          <button
            type="button"
            onClick={onReroll}
            className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.14em] px-4 py-2"
          >
            Przerzut ({rerollsLeft})
          </button>
        )}
      </div>

      {onSelectPact && (
        <div className="mb-4 pb-3 border-b border-[#e6dac3]/15">
          <div className="font-display text-[10px] tracking-[0.2em] text-[#b5a68c] uppercase mb-2">
            Opcjonalny Pakt na Etap {stage + 1} (Reset po etapie)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PACTS.map((p) => {
              const active = pendingPactId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPact(p.id)}
                  className={`text-left p-2.5 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#221226] text-[#f3ead8]'
                      : 'bg-[#0e0a12] border-[#e6dac3]/18 text-[#b5a68c] hover:border-[#e6dac3]/45'
                  }`}
                  style={active ? { borderColor: p.accent } : undefined}
                >
                  <div className="font-display text-[10.5px] tracking-[0.1em]" style={{ color: p.accent }}>
                    {p.name}
                  </div>
                  <div className="text-[10px] text-[#e6dac3]/90 leading-snug mt-0.5">{p.benefit}</div>
                  <div className="text-[9.5px] text-[#c8726a] leading-snug mt-0.5">{p.curse}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {choices.map((perk) => {
          const metaInfo = describePerkMeta(perk, ownedPerks, currentMaxHp, currentCritPct);
          return (
            <button
              key={perk.id}
              type="button"
              onClick={() => onPick(perk.id)}
              className="text-left p-5 bg-[#120d17] border border-[#e6dac3]/25 hover:border-[#e07a38] transition-colors cursor-pointer flex flex-col justify-between min-h-[214px]"
              style={{ borderTopWidth: '3px', borderTopColor: RARITY_COLOR[perk.rarity] }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="font-display text-[11px] tracking-[0.18em] uppercase"
                    style={{ color: RARITY_COLOR[perk.rarity] }}
                  >
                    {RARITY_LABEL[perk.rarity]}
                  </div>
                  <span style={{ color: RARITY_COLOR[perk.rarity] }}>{getPerkIcon(perk)}</span>
                </div>
                <div className="font-display text-lg text-[#e6dac3] mt-2 leading-snug">
                  {perk.name}
                </div>
                <p className="text-sm text-[#d8cab4] mt-1.5 leading-relaxed">{perk.effect}</p>
                <div className="mt-2.5 px-2.5 py-1.5 bg-[#0b0810] border border-[#e6dac3]/15 text-[11px] font-display tracking-[0.04em] text-[#e6dac3] tabular-nums">
                  {metaInfo.beforeAfter}
                </div>
                <div className="text-[10.5px] text-[#7ae0d9]/90 mt-2">{metaInfo.condition}</div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#e6dac3]/12 flex items-center justify-between gap-2">
                <span className={`text-[10px] tracking-[0.04em] ${perk.rarity === 'przeklety' || (perk.maxHpBonus && perk.maxHpBonus < 0) ? 'text-[#e88a82]' : 'text-[#9d8f79]'}`}>
                  {metaInfo.risk}
                </span>
                <span className="font-display text-[11px] tracking-[0.16em] text-[#e07a38] shrink-0">
                  Przyjmij
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

interface UrnChoiceModalProps {
  onPickUrn: (urnId: UrnChoice['id']) => void;
}

export const UrnChoiceModal: React.FC<UrnChoiceModalProps> = ({ onPickUrn }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060409]/82 p-3 sm:p-4">
    <div className="anim-modal-enter gothic-panel w-full max-w-[780px] p-5 sm:p-7 max-h-[92dvh] overflow-y-auto">
      <div className="text-center mb-6">
        <div className="font-display text-xs tracking-[0.26em] text-[#e07a38]">
          RZEŹNIK-INKWIZYTOR POKONANY
        </div>
        <h2 className="font-display text-2xl sm:text-3xl tracking-[0.18em] text-[#e6dac3] mt-1">
          SKRZYNIA ZAĆMIENIA
        </h2>
        <p className="text-sm text-[#b5a68c] mt-1">Wybierz jedną z trzech urn. Pozostałe rozsypią się w popiół.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {URN_CHOICES.map((urn) => (
          <button
            key={urn.id}
            type="button"
            onClick={() => onPickUrn(urn.id)}
            className="text-left p-5 bg-[#120d17] border border-[#e6dac3]/28 hover:border-[#e6dac3] transition-colors cursor-pointer flex flex-col justify-between min-h-[175px]"
          >
            <div>
              <div
                className="font-display text-lg tracking-[0.12em]"
                style={{ color: urn.accent }}
              >
                {urn.name}
              </div>
              <p className="text-sm text-[#e6dac3] mt-2.5 leading-relaxed">{urn.subtitle}</p>
            </div>
            <div className="text-xs text-[#b5a68c] mt-4 pt-3 border-t border-[#e6dac3]/15">
              {urn.risk}
            </div>
          </button>
        ))}
      </div>
    </div>
  </div>
);

interface PerksInspectModalProps {
  perks: PerkDef[];
  resonances: ResonanceDef[];
  onClose: () => void;
}

export const PerksInspectModal: React.FC<PerksInspectModalProps> = ({ perks, resonances, onClose }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060409]/72 p-3 sm:p-4">
    <div className="anim-modal-enter gothic-panel w-full max-w-[540px] p-5 sm:p-6 max-h-[92dvh] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg tracking-[0.18em] text-[#e6dac3]">
          PERKI / RELIKTY ({perks.length})
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.14em] px-3 py-1.5"
        >
          Zamknij
        </button>
      </div>

      {resonances.length > 0 && (
        <div className="mb-4 pb-3 border-b border-[#e07a38]/35">
          <div className="font-display text-[11px] tracking-[0.18em] text-[#e07a38] mb-2">
            AKTYWNE REZONANSE
          </div>
          {resonances.map((r) => (
            <div key={r.id} className="mb-2">
              <div className="font-display text-sm text-[#f3ead8]">{r.name}</div>
              <div className="text-xs text-[#b5a68c]">{r.effect}</div>
            </div>
          ))}
        </div>
      )}

      {perks.length === 0 ? (
        <p className="text-sm text-[#b5a68c] italic">Nie zdobyto jeszcze żadnych reliktów w tym runie.</p>
      ) : (
        <div className="flex flex-col divide-y divide-[#e6dac3]/15 max-h-[50vh] overflow-y-auto">
          {perks.map((p) => (
            <div key={p.id} className="py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display text-sm text-[#e6dac3]">{p.name}</span>
                <span
                  className="font-display text-[10px] tracking-[0.16em] uppercase"
                  style={{ color: RARITY_COLOR[p.rarity] }}
                >
                  {RARITY_LABEL[p.rarity]}
                </span>
              </div>
              <p className="text-sm text-[#b5a68c] mt-0.5">{p.effect}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
);

interface GameOverModalProps {
  summary: RunSummary;
  onRetry: () => void;
  onTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({ summary, onRetry, onTitle }) => {
  const mins = Math.floor(summary.elapsedTime / 60);
  const secs = Math.floor(summary.elapsedTime % 60);
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060409]/82 p-3 sm:p-4">
      <div className="anim-modal-enter gothic-panel w-full max-w-[480px] p-5 sm:p-7 text-center max-h-[92dvh] overflow-y-auto">
        <div
          className="font-display text-xs tracking-[0.26em] uppercase"
          style={{ color: summary.victory ? '#e07a38' : '#c83228' }}
        >
          {summary.victory ? 'Zwycięstwo nad Zaćmieniem' : 'Pochłonęła Cię Pustka'}
        </div>
        <h2 className="font-display text-3xl tracking-[0.18em] text-[#e6dac3] mt-1.5 mb-5">
          {summary.victory ? 'APOTEOZA' : 'KONIEC PRÓBY'}
        </h2>

        <div className="grid grid-cols-3 gap-4 border-y border-[#e6dac3]/20 py-4 mb-4 tabular-nums">
          <div>
            <div className="font-display text-[10px] tracking-[0.18em] text-[#b5a68c]">WYNIK</div>
            <div className="font-display text-xl text-[#e6dac3] mt-1">{summary.score}</div>
          </div>
          <div>
            <div className="font-display text-[10px] tracking-[0.18em] text-[#b5a68c]">REKORD</div>
            <div className="font-display text-xl text-[#e07a38] mt-1">{summary.bestScore}</div>
          </div>
          <div>
            <div className="font-display text-[10px] tracking-[0.18em] text-[#b5a68c]">CZAS</div>
            <div className="font-display text-xl text-[#e6dac3] mt-1">{timeStr}</div>
          </div>
        </div>

        <div className="text-sm text-[#b5a68c] mb-3 tabular-nums">
          {DIFFICULTIES[summary.difficulty].name} · Etap {summary.stage}/5 · Pokonani: {summary.kills} · Max Kombo: ×{summary.maxCombo} · Pieczęcie: {summary.sealsBroken}
        </div>

        <div className="text-xs font-display tracking-[0.14em] text-[#e07a38] mb-6 tabular-nums">
          +{summary.ashesEarned} POPIOŁU · +{summary.xpEarned} PD
          {summary.leveledUp && (
            <span className="ml-2 text-[#f3ead8]">· AWANS POZ. {summary.newLevel}!</span>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onRetry}
            className="gothic-btn-primary cursor-pointer font-display text-xs tracking-[0.22em] py-3.5 uppercase"
          >
            {summary.victory ? 'Zagraj Ponownie' : 'Spróbuj Ponownie'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.2em] py-2.5 uppercase"
          >
            Menu Główne
          </button>
        </div>
      </div>
    </div>
  );
};

interface AshAltarModalProps {
  meta: MetaProgress;
  onBuy: (id: MetaUpgradeId) => void;
  onClose: () => void;
}

export const AshAltarModal: React.FC<AshAltarModalProps> = ({ meta, onBuy, onClose }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060409]/84 p-3 sm:p-4">
    <div className="anim-modal-enter gothic-panel w-full max-w-[660px] p-5 sm:p-7 max-h-[92dvh] overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#e6dac3]/20">
        <div>
          <div className="font-display text-[11px] tracking-[0.22em] text-[#e07a38]">
            TRWAŁE ULEPSZENIA
          </div>
          <h2 className="font-display text-2xl tracking-[0.18em] text-[#e6dac3] mt-0.5">
            Ołtarz Popiołów
          </h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="font-display text-sm tracking-[0.14em] text-[#e07a38] tabular-nums">
            {meta.ashes} POPIOŁU
          </div>
          <button
            type="button"
            onClick={onClose}
            className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.14em] px-3.5 py-1.5"
          >
            Zamknij
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {META_UPGRADES.map((u) => {
          const rank = meta.upgrades?.[u.id] || 0;
          const maxed = rank >= u.maxRank;
          const cost = maxed ? 0 : metaUpgradeCost(u.id, rank);
          const canAfford = !maxed && meta.ashes >= cost;
          return (
            <div
              key={u.id}
              className="p-4 bg-[#120d17] border border-[#e6dac3]/24 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm tracking-[0.1em] text-[#e6dac3]">
                    {u.name}
                  </span>
                  <span className="text-[11px] text-[#b5a68c] tabular-nums">
                    {rank}/{u.maxRank}
                  </span>
                </div>
                <p className="text-xs text-[#b5a68c] mt-1">{u.perRankLabel}</p>
                <div className="flex items-center gap-1.5 mt-2.5">
                  {Array.from({ length: u.maxRank }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 flex-1 border ${
                        idx < rank
                          ? 'bg-[#e07a38] border-[#e07a38]'
                          : 'bg-transparent border-[#e6dac3]/22'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => onBuy(u.id)}
                className={`font-display text-xs tracking-[0.16em] py-2 border uppercase transition-colors ${
                  maxed
                    ? 'border-[#e6dac3]/15 text-[#7c6f5b] cursor-default'
                    : canAfford
                      ? 'bg-[#2a151c] border-[#e07a38] text-[#f3ead8] hover:bg-[#3a1d24] cursor-pointer'
                      : 'border-[#e6dac3]/18 text-[#665c4d] cursor-not-allowed'
                }`}
              >
                {maxed ? 'Maksimum' : `Poświęć ${cost}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);

interface BestiaryModalProps {
  onClose: () => void;
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({ onClose }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060409]/84 p-3 sm:p-4">
    <div className="anim-modal-enter gothic-panel w-full max-w-[880px] p-5 sm:p-7 flex flex-col max-h-[90dvh]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-[#e6dac3]/20 shrink-0">
        <div>
          <div className="font-display text-[11px] tracking-[0.22em] text-[#e07a38]">
            KRONIKA ZAGROŻEŃ ({BESTIARY.length})
          </div>
          <h2 className="font-display text-2xl tracking-[0.18em] text-[#e6dac3] mt-0.5">
            Bestiariusz Katedry
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="gothic-btn-secondary cursor-pointer font-display text-xs tracking-[0.14em] px-4 py-1.5"
        >
          Zamknij
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
        {BESTIARY.map((entry) => (
          <div
            key={entry.kind}
            className="p-4 bg-[#120d17] border border-[#e6dac3]/20 flex flex-col justify-between gap-2"
            style={{ borderLeftWidth: '3px', borderLeftColor: entry.accent }}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base tracking-[0.1em] text-[#f3ead8] leading-snug">
                    {entry.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-display tracking-[0.12em] text-[#b5a68c] mt-0.5 uppercase">
                    <span className="whitespace-nowrap" style={{ color: entry.accent }}>{entry.role}</span>
                    <span className="text-[#665c4d]">·</span>
                    <span className="whitespace-nowrap">Od etapu {entry.fromStage}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 pt-1 shrink-0" aria-label={`Zagrożenie ${entry.threat} na 5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span
                      key={i}
                      className="w-2 h-2 rotate-45 border"
                      style={{
                        backgroundColor: i < entry.threat ? entry.accent : 'transparent',
                        borderColor: i < entry.threat ? entry.accent : 'rgba(230,218,195,0.22)',
                      }}
                    />
                  ))}
                </div>
              </div>
              <p className="text-xs text-[#d6cbb6]/85 mt-2 leading-relaxed italic">{entry.lore}</p>
            </div>
            <div className="text-xs text-[#b5a68c] pt-2 border-t border-[#e6dac3]/12">
              <span className="font-display text-[10px] tracking-[0.16em] text-[#5da8a3] uppercase mr-1.5">
                Kontra:
              </span>
              {entry.counter}
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

