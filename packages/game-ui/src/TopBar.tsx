import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Ellipsis } from 'lucide-react';

export type TopBarMenuItem = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  icon?: ReactNode;
};

/**
 * The one bar across the top of a game screen: title, room, players, the turn pill and then the
 * buttons. The game passes each as a slot; wrapping and shrinking on small screens lives here.
 */
export function TopBar({
  title,
  room,
  players,
  status,
  children,
  compactPrimaryActions,
  compactMenuLabel = 'More',
  compactMenuItems = [],
  className = '',
}: {
  title: ReactNode;
  room?: ReactNode;
  players?: ReactNode;
  status?: ReactNode;
  /** The buttons, in order. */
  children?: ReactNode;
  /** Required controls that stay outside the compact overflow menu. */
  compactPrimaryActions?: ReactNode;
  compactMenuLabel?: string;
  compactMenuItems?: TopBarMenuItem[];
  className?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header
      className={`boga-topbar relative flex shrink-0 flex-wrap items-center gap-3 border-b-2 border-(--brass-dark) [background:var(--wood)] px-[18px] py-2 compact:gap-2 compact:px-2.5 compact:py-1.5 ${className}`}
    >
      <div className="boga-topbar-identity flex min-w-0 items-center gap-3 compact:gap-1.5">
        {title}
        {room}
      </div>
      {players && <div className="boga-topbar-players min-w-0">{players}</div>}
      {status && <div className="boga-topbar-status min-w-0">{status}</div>}
      {compactPrimaryActions && (
        <div className="boga-topbar-primary hidden compact:flex compact:items-center compact:gap-1">
          {compactPrimaryActions}
        </div>
      )}
      {children && (
        <div className="boga-topbar-actions flex items-center gap-2 compact:hidden">
          {children}
        </div>
      )}
      {compactMenuItems.length > 0 && (
        <div ref={menuRef} className="boga-topbar-menu relative hidden compact:block">
          <button
            ref={menuButtonRef}
            type="button"
            className="pill-btn grid h-8 w-9 place-items-center p-1.5"
            title={compactMenuLabel}
            aria-label={compactMenuLabel}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls="boga-topbar-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Ellipsis size={18} strokeWidth={1.8} aria-hidden />
          </button>
          {menuOpen && (
            <div
              id="boga-topbar-menu"
              role="menu"
              className="absolute right-0 top-[calc(100%+0.35rem)] z-50 min-w-52 overflow-hidden rounded-lg border border-(--panel-line) bg-(--panel-raised) p-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.48)]"
            >
              {compactMenuItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-(--text) hover:bg-(--panel-hover) disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => {
                    setMenuOpen(false);
                    item.onClick();
                    menuButtonRef.current?.focus();
                  }}
                >
                  {item.icon && <span className="grid size-5 shrink-0 place-items-center">{item.icon}</span>}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
}

/** The room code (or any small caption) next to the title. */
export function RoomCode({ children }: { children: ReactNode }) {
  return <span className="font-display text-sm tracking-[0.18em] whitespace-nowrap text-(--text-dim)">{children}</span>;
}

/** Who is to move. It glows brass on your turn; `color` adds the active player's colour dot. */
export function TurnPill({ mine, color, children }: { mine: boolean; color?: string; children: ReactNode }) {
  return (
    <div
      role="status"
      data-mine={mine}
      className="ml-auto flex min-w-0 items-center gap-[9px] rounded-full border border-(--panel-line) bg-(--panel-well) px-3.5 py-1.5 text-sm font-semibold transition-[border-color,box-shadow] duration-300 data-[mine=true]:border-(--brass) data-[mine=true]:shadow-[0_0_0_1px_var(--brass),0_0_18px_-2px_rgba(227,194,122,0.55)] compact:ml-0 compact:max-w-36 compact:px-2.5 compact:py-1 compact:text-[13px]"
    >
      {color && <span className="size-[9px] shrink-0 rounded-full" style={{ background: color }} />}
      <span className="truncate">{children}</span>
    </div>
  );
}
