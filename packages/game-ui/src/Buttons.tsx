import { CircleHelp, LogOut, Music, ScrollText, Volume2, VolumeX } from 'lucide-react';
import type { ReactNode } from 'react';

type ButtonProps = {
  /** Used as the tooltip and the accessible name. */
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
};

const ICON = { size: 18, strokeWidth: 1.8, 'aria-hidden': true } as const;

/** A round button around one icon. */
export function IconButton({ label, onClick, disabled, pressed, children }: ButtonProps & { children: ReactNode }) {
  return (
    <button
      type="button"
      className="pill-btn grid h-8 w-9 place-items-center p-1.5"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** A round button with a short word, like 2D / 3D or EN / VI. */
export function TextButton({ label, onClick, disabled, children }: ButtonProps & { children: ReactNode }) {
  return (
    <button
      type="button"
      className="pill-btn grid h-8 min-w-9 place-items-center px-2.5 py-0 text-xs font-bold"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** `on` is whether it is playing now; the label should say what a click does. */
export function SoundButton({ on, ...props }: ButtonProps & { on: boolean }) {
  return (
    <IconButton {...props} pressed={!on}>
      {on ? <Volume2 {...ICON} /> : <VolumeX {...ICON} />}
    </IconButton>
  );
}

export function MusicButton({ on, ...props }: ButtonProps & { on: boolean }) {
  return (
    <IconButton {...props} pressed={!on}>
      <span className="relative grid place-items-center">
        <Music {...ICON} />
        {!on && <span className="absolute h-0.5 w-[22px] rotate-45 rounded bg-current" aria-hidden />}
      </span>
    </IconButton>
  );
}

export function LogButton(props: ButtonProps) {
  return (
    <IconButton {...props}>
      <ScrollText {...ICON} />
    </IconButton>
  );
}

export function HelpButton(props: ButtonProps) {
  return (
    <IconButton {...props}>
      <CircleHelp {...ICON} />
    </IconButton>
  );
}

export function ExitButton(props: ButtonProps) {
  return (
    <IconButton {...props}>
      <LogOut {...ICON} />
    </IconButton>
  );
}
