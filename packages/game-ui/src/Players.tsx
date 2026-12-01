import { useEffect, useRef } from 'react';
import { WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';

export type PlayerStat = {
  value: number | string;
  /** A word after the value, like "cards". Leave it out when there is an icon. */
  label?: string;
  icon?: ReactNode;
  title?: string;
};

export type PlayerChipData = {
  id: string;
  name: string;
  color: string;
  score: number | string;
  active: boolean;
  offline: boolean;
  /** "you" in the viewer's language, on the viewer's own chip. */
  youLabel?: string;
  /** Small badges after the name, like Longest Road. */
  badges?: string[];
  stats?: PlayerStat[];
  /** Anything else for the stats line, like a pending discard. */
  extra?: ReactNode;
  /** "offline" in the viewer's language. */
  offlineLabel?: string;
};

/** One chip per player: avatar token in their colour, name, score and a line of small stats. */
export function PlayerChip({ player, showStatsOnCompact }: { player: PlayerChipData; showStatsOnCompact: boolean }) {
  const { id, name, color, score, active, offline, youLabel, badges = [], stats = [], extra, offlineLabel } = player;
  return (
    <div
      className="player-card group grid flex-none grid-cols-[auto_1fr_auto] items-center gap-x-2.5 gap-y-0.5 rounded-md bg-(--panel-well) px-2.5 py-1 transition-colors duration-300 data-[active=true]:bg-(--panel-raised) data-[active=true]:shadow-[inset_0_0_0_1px_var(--panel-line)] data-[offline=true]:opacity-50 compact:w-[118px] compact:snap-start compact:gap-x-2 compact:gap-y-0 compact:px-2 max-[700px]:flex-[1_0_118px]"
      data-player={id}
      data-active={active}
      data-offline={offline}
      aria-current={active ? 'true' : undefined}
      style={{ ['--player-color' as string]: color }}
    >
      <span
        className="row-span-2 grid size-7 place-items-center rounded-full bg-(--player-color) font-display text-sm font-extrabold text-white [text-shadow:0_1px_1px_rgba(0,0,0,0.45)] shadow-[inset_0_2px_0_rgba(255,255,255,0.3),inset_0_-3px_0_rgba(0,0,0,0.25),0_0_0_2px_var(--panel-line)] group-data-[active=true]:animate-[boga-turn-glow_1.8s_ease-in-out_infinite] motion-reduce:animate-none compact:row-auto compact:size-6 compact:text-[13px]"
        aria-hidden="true"
      >
        {name.slice(0, 1).toUpperCase()}
      </span>
      <div className="flex items-center gap-1.5 text-sm font-semibold compact:text-[13px]">
        <span className="max-w-28 truncate">{name}</span>
        {youLabel && <Badge>{youLabel}</Badge>}
        {badges.map((badge) => (
          <Badge key={badge}>{badge}</Badge>
        ))}
        {offline && offlineLabel && (
          <span title={offlineLabel} aria-label={offlineLabel} className="shrink-0">
            <WifiOff size={13} strokeWidth={1.8} className="text-red-400" aria-hidden />
          </span>
        )}
      </div>
      <div key={String(score)} className="animate-[boga-pop_0.35s_cubic-bezier(0.34,1.8,0.64,1)] motion-reduce:animate-none font-display text-[17px] font-bold text-(--paper) compact:text-base">
        {score}
      </div>
      <div
        className={`col-[2/-1] flex items-center gap-2.5 text-[11px] text-(--text-dim) ${showStatsOnCompact ? '' : 'compact:hidden'}`}
      >
        {stats.map((stat, i) => (
          <span key={i} className="flex items-center gap-1" title={stat.title}>
            {stat.icon}
            <b className="font-semibold text-(--text)">{stat.value}</b>
            {stat.label && <span>{stat.label}</span>}
          </span>
        ))}
        {extra}
      </div>
    </div>
  );
}

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="animate-[boga-award-in_0.5s_cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:animate-none rounded-full bg-(--panel-line) px-[7px] py-px text-[11px] font-normal text-(--text) compact:hidden">
      {children}
    </span>
  );
}

/**
 * The row of player chips in the top bar. On small screens it scrolls sideways, and under 700px
 * wraps onto its own row of the bar. `showStatsOnCompact` keeps the stats line on phones.
 */
export function PlayerStrip({
  players,
  label,
  showStatsOnCompact = false,
}: {
  players: PlayerChipData[];
  label: string;
  showStatsOnCompact?: boolean;
}) {
  const stripRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const active = strip.querySelector<HTMLElement>('[data-active="true"]');
    if (!active) return;
    const stripRect = strip.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    if (activeRect.left < stripRect.left) {
      strip.scrollLeft -= stripRect.left - activeRect.left + 8;
    } else if (activeRect.right > stripRect.right) {
      strip.scrollLeft += activeRect.right - stripRect.right + 8;
    }
  }, [players]);

  return (
    <section
      ref={stripRef}
      aria-label={label}
      tabIndex={0}
      className="players flex min-w-0 flex-[0_1_auto] gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden compact:gap-1.5 compact:snap-x compact:snap-mandatory max-[700px]:w-full max-[700px]:flex-[1_0_100%]"
    >
      {players.map((player) => (
        <PlayerChip key={player.id} player={player} showStatsOnCompact={showStatsOnCompact} />
      ))}
    </section>
  );
}
