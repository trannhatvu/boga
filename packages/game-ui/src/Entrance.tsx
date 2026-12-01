import type { CSSProperties, ReactNode } from 'react';
import { BOGA_PLAYER_COLORS } from '@boga/game-core';
import { ArrowLeft } from 'lucide-react';

export const ENTRANCE_SCREEN_CLASS =
  'entrance grid min-h-dvh place-items-center px-4 py-8 bg-[radial-gradient(1200px_700px_at_50%_-10%,var(--entrance-glow)_0%,transparent_60%),linear-gradient(180deg,var(--sea-deep),var(--sea-abyss))]';
export const ENTRANCE_CARD_CLASS =
  'w-[min(430px,100%)] rounded-[14px] border border-(--panel-line) [background:var(--wood)] px-8 pt-9 pb-8 shadow-[0_30px_70px_-30px_#000]';
export const ENTRANCE_PRIMARY_BUTTON_CLASS =
  'boga-btn boga-btn-primary w-full px-4 py-2.5 disabled:cursor-not-allowed disabled:opacity-40';
export const ENTRANCE_SECONDARY_BUTTON_CLASS =
  'boga-btn boga-btn-secondary w-full px-4 py-2.5 disabled:cursor-not-allowed disabled:opacity-40';
export const ENTRANCE_COMPACT_BUTTON_CLASS =
  'boga-btn boga-btn-secondary px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40';
export const ENTRANCE_FIELD_CLASS = 'mb-3.5 block';
export const ENTRANCE_FIELD_LABEL_CLASS = 'mb-1.5 block text-[13px] text-(--text-dim)';
export const ENTRANCE_NAME_INPUT_CLASS =
  'w-full rounded-md border border-(--panel-line) bg-(--panel-well) px-[13px] py-[11px] text-(--text) placeholder:text-(--text-faint) focus:border-(--brass) focus:outline-none';
export const ENTRANCE_ROOM_CODE_INPUT_CLASS =
  'w-full rounded-md border border-(--panel-line) bg-(--panel-well) px-[13px] py-[11px] text-center font-display text-xl uppercase tracking-[0.22em] text-(--text) placeholder:text-(--text-faint) focus:border-(--brass) focus:outline-none';
export const ENTRANCE_DIVIDER_CLASS =
  'my-[22px] flex items-center gap-3 text-xs text-(--text-faint) before:h-px before:flex-1 before:bg-(--panel-line) after:h-px after:flex-1 after:bg-(--panel-line)';
export const ENTRANCE_ROOM_LIMIT_NOTICE_CLASS =
  'mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200';
export const ENTRANCE_CONNECTION_NOTICE_CLASS =
  'notice !border-(--panel-line) !bg-(--sea-abyss) !text-(--text-dim)';
export const ENTRANCE_ERROR_NOTICE_CLASS =
  'mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200';

export interface EntranceClassNames {
  screen: string;
  card: string;
  lede: string;
  field: string;
  fieldLabel: string;
  nameInput: string;
  roomCodeInput: string;
  primaryButton: string;
  secondaryButton: string;
  compactButton: string;
  divider: string;
  roomLimitNotice: string;
  connectionNotice: string;
  errorNotice: string;
  resumeList: string;
  resumeRow: string;
  resumeName: string;
  resumeCode: string;
  resumeStatus: string;
}

export interface LobbyClassNames {
  screen: string;
  card: string;
  wordmark: string;
  roomCode: string;
  shareText: string;
  playerList: string;
  playerRow: string;
  playerName: string;
  playerTag: string;
  emptyPlayerRow: string;
  emptyPlayerName: string;
  waitingNotice: string;
  startButton: string;
  leaveButton: string;
  errorNotice: string;
}

export const DEFAULT_ENTRANCE_CLASSES: EntranceClassNames = {
  screen: ENTRANCE_SCREEN_CLASS,
  card: ENTRANCE_CARD_CLASS,
  lede: 'mb-7 max-w-[34ch] text-[15px] leading-normal text-(--text-dim)',
  field: ENTRANCE_FIELD_CLASS,
  fieldLabel: ENTRANCE_FIELD_LABEL_CLASS,
  nameInput: ENTRANCE_NAME_INPUT_CLASS,
  roomCodeInput: ENTRANCE_ROOM_CODE_INPUT_CLASS,
  primaryButton: ENTRANCE_PRIMARY_BUTTON_CLASS,
  secondaryButton: ENTRANCE_SECONDARY_BUTTON_CLASS,
  compactButton: ENTRANCE_COMPACT_BUTTON_CLASS,
  divider: ENTRANCE_DIVIDER_CLASS,
  roomLimitNotice: ENTRANCE_ROOM_LIMIT_NOTICE_CLASS,
  connectionNotice: ENTRANCE_CONNECTION_NOTICE_CLASS,
  errorNotice: ENTRANCE_ERROR_NOTICE_CLASS,
  resumeList: 'grid gap-2',
  resumeRow: 'flex items-center gap-2.5 rounded-md border-l-[3px] border-(--panel-line) bg-(--panel-well) px-3 py-2.5',
  resumeName: 'flex-1 font-medium',
  resumeCode: 'font-display tracking-[0.16em]',
  resumeStatus: 'text-xs text-(--text-faint)',
};

export const DEFAULT_LOBBY_CLASSES: LobbyClassNames = {
  screen: ENTRANCE_SCREEN_CLASS,
  card: ENTRANCE_CARD_CLASS,
  wordmark: 'wordmark text-[30px]',
  roomCode: 'pt-3.5 pb-1.5 text-center font-display text-[44px] font-extrabold tracking-[0.16em] text-(--brass-lit)',
  shareText: 'mb-[22px] text-center text-[13px] text-(--text-dim)',
  playerList: 'mb-[22px] grid gap-2',
  playerRow: 'seat flex items-center gap-2.5 rounded-md border-l-[3px] border-(--seat-color,var(--panel-line)) bg-(--panel-well) px-3 py-2.5',
  playerName: 'flex-1 font-medium',
  playerTag: 'text-xs text-(--text-faint)',
  emptyPlayerRow: 'seat flex items-center gap-2.5 rounded-md border-l-[3px] border-(--panel-line) bg-(--panel-well) px-3 py-2.5 opacity-40',
  emptyPlayerName: 'flex-1 font-medium text-(--text-faint)',
  waitingNotice: 'notice !border-(--panel-line) !bg-(--sea-abyss) !text-(--text-dim)',
  startButton: ENTRANCE_PRIMARY_BUTTON_CLASS,
  leaveButton: `${ENTRANCE_SECONDARY_BUTTON_CLASS} mt-2.5`,
  errorNotice: 'mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200',
};

export interface LobbyScreenPlayer {
  id: string;
  name: string;
  connected: boolean;
}

export interface EntranceResumeRoom {
  code: string;
  status?: ReactNode;
}

export function EntranceField({
  label,
  children,
  className,
  labelClassName,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <label className={className ?? ENTRANCE_FIELD_CLASS}>
      <span className={labelClassName ?? ENTRANCE_FIELD_LABEL_CLASS}>{label}</span>
      {children}
    </label>
  );
}

export function EntranceNameField({
  label,
  value,
  placeholder,
  onChange,
  fieldClassName,
  labelClassName,
  inputClassName,
}: {
  label: ReactNode;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  fieldClassName?: string;
  labelClassName?: string;
  inputClassName?: string;
}) {
  return (
    <EntranceField label={label} className={fieldClassName} labelClassName={labelClassName}>
      <input
        className={inputClassName ?? ENTRANCE_NAME_INPUT_CLASS}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={16}
        autoComplete="nickname"
      />
    </EntranceField>
  );
}

export function EntranceRoomCodeField({
  label,
  value,
  placeholder = 'XKPQ',
  onChange,
  fieldClassName,
  labelClassName,
  inputClassName,
}: {
  label: ReactNode;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  fieldClassName?: string;
  labelClassName?: string;
  inputClassName?: string;
}) {
  return (
    <EntranceField label={label} className={fieldClassName} labelClassName={labelClassName}>
      <input
        className={inputClassName ?? ENTRANCE_ROOM_CODE_INPUT_CLASS}
        value={value}
        onChange={(event) => onChange(event.target.value.toUpperCase().slice(0, 4))}
        placeholder={placeholder}
        maxLength={4}
        autoCapitalize="characters"
        spellCheck={false}
        aria-label={typeof label === 'string' ? label : 'Room code'}
      />
    </EntranceField>
  );
}

export function EntranceRoomLimitNotice({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <EntranceNotice className={ENTRANCE_ROOM_LIMIT_NOTICE_CLASS} role="status">
      {children}
    </EntranceNotice>
  );
}

export function EntranceConnectionNotice({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <EntranceNotice className={ENTRANCE_CONNECTION_NOTICE_CLASS}>
      {children}
    </EntranceNotice>
  );
}

export function EntranceErrorNotice({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <EntranceNotice className={ENTRANCE_ERROR_NOTICE_CLASS} role="alert">
      {children}
    </EntranceNotice>
  );
}

export function EntranceResumeRow({
  room,
  resumeLabel,
  busy,
  connected,
  onResume,
  rowClassName,
  nameClassName,
  codeClassName,
  statusClassName,
  buttonClassName,
}: {
  room: EntranceResumeRoom;
  resumeLabel: ReactNode;
  busy: boolean;
  connected: boolean;
  onResume: (roomCode: string) => void;
  rowClassName?: string;
  nameClassName?: string;
  codeClassName?: string;
  statusClassName?: string;
  buttonClassName?: string;
}) {
  return (
    <LobbyPlayerRow className={rowClassName ?? DEFAULT_ENTRANCE_CLASSES.resumeRow}>
      <span className={nameClassName ?? DEFAULT_ENTRANCE_CLASSES.resumeName}>
        <span className={codeClassName ?? DEFAULT_ENTRANCE_CLASSES.resumeCode}>{room.code}</span>
      </span>
      {room.status && <span className={statusClassName ?? DEFAULT_ENTRANCE_CLASSES.resumeStatus}>{room.status}</span>}
      <button
        className={buttonClassName ?? DEFAULT_ENTRANCE_CLASSES.compactButton}
        disabled={busy || !connected}
        onClick={() => onResume(room.code)}
      >
        {resumeLabel}
      </button>
    </LobbyPlayerRow>
  );
}

export function SharedEntranceScreen({
  header,
  lede,
  homeLabel,
  homeUrl,
  atRoomLimit,
  roomLimitText,
  nameLabel,
  namePlaceholder,
  name,
  onNameChange,
  startLabel,
  onCreate,
  codeLabel,
  code,
  onCodeChange,
  joinLabel,
  joinDividerLabel,
  onJoin,
  resumeLabel,
  resumeSectionLabel,
  resumeRooms,
  onResume,
  busy,
  connected,
  connectingText,
  errorText,
  classNames,
}: {
  header: ReactNode;
  lede: ReactNode;
  homeLabel?: ReactNode;
  homeUrl?: string;
  atRoomLimit: boolean;
  roomLimitText: ReactNode;
  nameLabel: ReactNode;
  namePlaceholder: string;
  name: string;
  onNameChange: (value: string) => void;
  startLabel: ReactNode;
  onCreate: () => void;
  codeLabel: ReactNode;
  code: string;
  onCodeChange: (value: string) => void;
  joinLabel: ReactNode;
  joinDividerLabel: ReactNode;
  onJoin: () => void;
  resumeLabel: ReactNode;
  resumeSectionLabel: ReactNode;
  resumeRooms: EntranceResumeRoom[];
  onResume: (roomCode: string) => void;
  busy: boolean;
  connected: boolean;
  connectingText: ReactNode;
  errorText: ReactNode | null;
  classNames?: Partial<EntranceClassNames>;
}) {
  const classes = { ...DEFAULT_ENTRANCE_CLASSES, ...classNames };

  return (
    <EntranceScreen className={classes.screen}>
      <EntranceCard className={classes.card}>
        {header}
        {lede && (
          <p className={classes.lede}>
            {lede}
          </p>
        )}
        {atRoomLimit && (
          <EntranceNotice className={classes.roomLimitNotice} role="status">
            {roomLimitText}
          </EntranceNotice>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onCreate();
          }}
          className="space-y-3"
        >
          <EntranceNameField
            label={nameLabel}
            value={name}
            placeholder={namePlaceholder}
            onChange={onNameChange}
            fieldClassName={classes.field}
            labelClassName={classes.fieldLabel}
            inputClassName={classes.nameInput}
          />
          <button
            className={classes.primaryButton}
            type="submit"
            disabled={busy || !connected || atRoomLimit}
          >
            {startLabel}
          </button>
        </form>

        <EntranceDivider className={classes.divider}>
          {joinDividerLabel}
        </EntranceDivider>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onJoin();
          }}
          className="space-y-3"
        >
          <EntranceRoomCodeField
            label={codeLabel}
            value={code}
            onChange={onCodeChange}
            fieldClassName={classes.field}
            labelClassName={classes.fieldLabel}
            inputClassName={classes.roomCodeInput}
          />
          <button
            className={classes.secondaryButton}
            type="submit"
            disabled={busy || !connected || atRoomLimit}
          >
            {joinLabel}
          </button>
        </form>

        {resumeRooms.length > 0 && (
          <>
            <EntranceDivider className={classes.divider}>
              {resumeSectionLabel}
            </EntranceDivider>
            <LobbyPlayerList className={classes.resumeList}>
              {resumeRooms.map((room) => (
                <EntranceResumeRow
                  key={room.code}
                  room={room}
                  resumeLabel={resumeLabel}
                  busy={busy}
                  connected={connected}
                  onResume={onResume}
                  rowClassName={classes.resumeRow}
                  nameClassName={classes.resumeName}
                  codeClassName={classes.resumeCode}
                  statusClassName={classes.resumeStatus}
                  buttonClassName={classes.compactButton}
                />
              ))}
            </LobbyPlayerList>
          </>
        )}

        {!connected && (
          <EntranceNotice className={classes.connectionNotice}>
            {connectingText}
          </EntranceNotice>
        )}
        {errorText && (
          <EntranceNotice className={classes.errorNotice} role="alert">
            {errorText}
          </EntranceNotice>
        )}
        {homeLabel && (
          <a
            className="boga-btn boga-btn-secondary mx-auto mt-2.5 grid h-10 w-10 place-items-center p-0"
            href={homeUrl ?? '/'}
            title={typeof homeLabel === 'string' ? homeLabel : 'Back to homepage'}
            aria-label={typeof homeLabel === 'string' ? homeLabel : 'Back to homepage'}
          >
            <ArrowLeft size={18} strokeWidth={1.8} aria-hidden />
          </a>
        )}
      </EntranceCard>
    </EntranceScreen>
  );
}

export function LobbyScreen({
  wordmark,
  roomCode,
  roomCodeLabel = 'Room code',
  shareText,
  players,
  playerColors,
  hostId,
  myId,
  maxPlayers,
  hostLabel,
  youLabel,
  offlineLabel,
  emptyLabel,
  isHost,
  enough,
  startLabel,
  waitingLabel,
  leaveLabel,
  onStart,
  onLeave,
  extra,
  error,
  showEmptySeats = true,
  classNames,
}: {
  wordmark: ReactNode;
  roomCode: string;
  roomCodeLabel?: string;
  shareText: string;
  players: LobbyScreenPlayer[];
  playerColors?: readonly string[];
  hostId: string;
  myId: string | null;
  maxPlayers: number;
  hostLabel: string;
  youLabel: string;
  offlineLabel: string;
  emptyLabel: string;
  isHost: boolean;
  enough: boolean;
  startLabel: string;
  waitingLabel: string;
  leaveLabel: string;
  onStart: () => void;
  onLeave: () => void;
  extra?: ReactNode;
  error?: string | null;
  showEmptySeats?: boolean;
  classNames?: Partial<LobbyClassNames>;
}) {
  const classes = { ...DEFAULT_LOBBY_CLASSES, ...classNames };
  const colors = playerColors ?? BOGA_PLAYER_COLORS;

  return (
    <EntranceScreen className={classes.screen}>
      <EntranceCard className={classes.card}>
        <h1 className={classes.wordmark}>{wordmark}</h1>
        <div
          className={classes.roomCode}
          aria-label={`${roomCodeLabel} ${roomCode}`}
        >
          {roomCode}
        </div>
        <p className={classes.shareText}>
          {shareText}
        </p>

        <LobbyPlayerList className={classes.playerList}>
          {players.map((player, index) => (
            <LobbyPlayerRow
              key={player.id}
              className={classes.playerRow}
              style={{ ['--seat-color' as string]: colors[index] ?? 'var(--panel-line)' }}
            >
              <span className={classes.playerName}>{player.name}</span>
              {player.id === hostId && <span className={classes.playerTag}>{hostLabel}</span>}
              {player.id === myId && <span className={classes.playerTag}>{youLabel}</span>}
              {!player.connected && <span className={classes.playerTag}>{offlineLabel}</span>}
            </LobbyPlayerRow>
          ))}
          {showEmptySeats && Array.from({ length: Math.max(0, maxPlayers - players.length) }, (_, index) => (
            <LobbyPlayerRow
              key={`empty-${index}`}
              className={classes.emptyPlayerRow}
            >
              <span className={classes.emptyPlayerName}>{emptyLabel}</span>
            </LobbyPlayerRow>
          ))}
        </LobbyPlayerList>

        {extra}

        {isHost ? (
          <button
            className={classes.startButton}
            disabled={!enough}
            onClick={onStart}
          >
            {startLabel}
          </button>
        ) : (
          <EntranceNotice className={classes.waitingNotice}>
            {waitingLabel}
          </EntranceNotice>
        )}
        <button className={classes.leaveButton} onClick={onLeave}>
          {leaveLabel}
        </button>
        {error && (
          <EntranceNotice className={classes.errorNotice} role="alert">
            {error}
          </EntranceNotice>
        )}
      </EntranceCard>
    </EntranceScreen>
  );
}

export function EntranceScreen({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <main className={className}>
      {children}
    </main>
  );
}

export function EntranceCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {children}
    </div>
  );
}

export function EntranceDivider({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {children}
    </div>
  );
}

export function EntranceNotice({
  children,
  className = '',
  role,
}: {
  children: ReactNode;
  className?: string;
  role?: 'status' | 'alert';
}) {
  return (
    <div className={className} role={role}>
      {children}
    </div>
  );
}

export function LobbyPlayerList({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <ul className={className}>
      {children}
    </ul>
  );
}

export function LobbyPlayerRow({
  children,
  className = '',
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <li className={className} style={style}>
      {children}
    </li>
  );
}
