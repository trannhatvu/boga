import {
  ENTRANCE_SCREEN_CLASS,
  type EntranceClassNames,
  type LobbyClassNames,
} from '@boga/game-ui';

export const SIXNIMMT_ENTRANCE_CLASSES: Partial<EntranceClassNames> = {
  screen: ENTRANCE_SCREEN_CLASS,
  card:
    'w-[min(420px,100%)] rounded-[20px] border border-(--line) bg-(--panel-solid) p-6 shadow-[0_20px_60px_rgba(0,0,0,0.45)]',
  lede: 'mt-2 mb-5 text-center text-[14px] leading-normal text-(--dim)',
  field: 'mb-3 block',
  fieldLabel: 'mb-1.5 block text-xs text-(--dim)',
  nameInput:
    'w-full rounded-[10px] border border-(--line) bg-[#0b1224] px-3 py-2.5 text-(--text) placeholder:text-(--faint) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--gold)',
  roomCodeInput:
    'w-full rounded-[10px] border border-(--line) bg-[#0b1224] px-3 py-2.5 text-center text-[16px] font-bold uppercase tracking-[0.4em] text-(--text) placeholder:text-(--faint) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--gold)',
  primaryButton: 'btn btn-primary wide !text-[#020617] font-bold',
  secondaryButton: 'btn wide',
  compactButton: 'btn',
  divider:
    'my-[18px] flex items-center gap-[10px] text-xs uppercase tracking-[0.08em] text-(--dim) before:h-px before:flex-1 before:bg-(--line) after:h-px after:flex-1 after:bg-(--line)',
  roomLimitNotice:
    'mt-3.5 rounded-[10px] border border-[rgba(220,38,38,0.4)] bg-[rgba(220,38,38,0.15)] px-3 py-2.5 text-[13px] text-[#fecaca]',
  connectionNotice:
    'mt-3.5 rounded-[10px] border border-(--line) bg-[#0b1224] px-3 py-2.5 text-[13px] text-(--dim)',
  errorNotice:
    'mt-3.5 rounded-[10px] border border-[rgba(220,38,38,0.4)] bg-[rgba(220,38,38,0.15)] px-3 py-2.5 text-[13px] text-[#fecaca]',
  resumeList: 'm-0 grid list-none gap-2 p-0',
  resumeRow:
    'flex items-center gap-2 rounded-[10px] border border-(--line) bg-[#0b1224] px-3 py-2',
  resumeName: 'min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-semibold',
  resumeCode: 'font-extrabold tracking-[0.15em]',
  resumeStatus:
    'rounded-full bg-(--raised) px-2 py-0.5 text-[11px] text-(--dim)',
};

export const SIXNIMMT_LOBBY_CLASSES: Partial<LobbyClassNames> = {
  screen: SIXNIMMT_ENTRANCE_CLASSES.screen,
  card: SIXNIMMT_ENTRANCE_CLASSES.card,
  wordmark: 'wordmark small !text-white',
  roomCode:
    'mt-3.5 mb-1 text-center text-[44px] font-extrabold leading-none tracking-[0.3em] pl-[0.3em]',
  shareText: 'mb-4 text-center text-[13px] text-(--dim)',
  playerList: 'mb-4 grid list-none gap-2 p-0',
  playerRow:
    'flex items-center gap-2 rounded-[10px] border border-(--line) border-l-[3px] [border-left-color:var(--seat-color,var(--line))] bg-[#0b1224] px-3 py-2',
  playerName: 'min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-semibold',
  playerTag:
    'rounded-full bg-(--raised) px-2 py-0.5 text-[11px] text-(--dim)',
  emptyPlayerRow:
    'flex items-center gap-2 rounded-[10px] border border-(--line) bg-[#0b1224] px-3 py-2 opacity-40',
  emptyPlayerName: 'flex-1 font-semibold text-(--dim)',
  waitingNotice:
    'mt-3.5 rounded-[10px] border border-(--line) bg-[#0b1224] px-3 py-2.5 text-[13px] text-(--dim)',
  startButton: 'btn btn-primary wide',
  leaveButton: 'btn wide mt-[10px]',
  errorNotice:
    'mt-3.5 rounded-[10px] border border-[rgba(220,38,38,0.4)] bg-[rgba(220,38,38,0.15)] px-3 py-2.5 text-[13px] text-[#fecaca]',
};
