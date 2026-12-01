/** The list of rows that show each player's answer, in the hand bar and in dialogs. */
export const RESPONSES = 'responses mb-4 grid gap-2 compact:m-0 compact:flex compact:basis-full compact:flex-wrap compact:gap-1';
export const RESPONSE =
  'response flex items-center gap-2.5 rounded-md bg-(--sea-abyss) px-3 py-[9px] text-sm compact:px-2 compact:py-[3px] compact:text-xs';
export const RESPONSE_STATE =
  'response-state ml-auto text-xs text-(--text-dim) data-[state=accept]:text-(--good) data-[state=reject]:text-(--text-faint)';

/** Entrance and lobby form pieces. The shared page and card classes live in game-ui. */
export const FIELD = 'mb-3.5 block';
export const FIELD_LABEL = 'mb-1.5 block text-[13px] text-(--text-dim)';
export const INPUT =
  'w-full rounded-md border border-(--panel-line) bg-(--panel-well) px-[13px] py-[11px] text-(--text) placeholder:text-(--text-faint) focus:border-(--brass) focus:outline-none';
export const DIVIDER =
  'my-[22px] flex items-center gap-3 text-xs text-(--text-faint) before:h-px before:flex-1 before:bg-(--panel-line) after:h-px after:flex-1 after:bg-(--panel-line)';
export const SEAT_LIST = 'mb-[22px] grid gap-2';
export const SEAT = 'seat flex items-center gap-2.5 rounded-md border-l-[3px] border-(--seat-color,var(--panel-line)) bg-(--panel-well) px-3 py-2.5';
export const SEAT_TAG = 'text-xs text-(--text-faint)';
/** A settings line under the card: a label and its control, split by a rule. */
export const SETTINGS_ROW = 'flex items-center justify-between border-t border-(--panel-line) pt-3 text-[13px] text-(--text-dim)';

/** Dialog pieces (the parchment sheet itself stays `.modal` in the CSS). */
export const LEDE = 'mb-5 text-sm text-(--text-dim)';
export const ACTIONS = 'flex justify-end gap-2.5';
export const PICKER = 'mb-[18px] grid grid-cols-5 gap-2';
export const PICKER_CELL =
  'picker-cell grid justify-items-center gap-1.5 rounded-md border border-transparent bg-(--sea-abyss) px-1 py-2.5 data-[selected=true]:border-(--brass-dark) data-[selected=true]:shadow-[inset_0_0_0_1px_var(--brass-dark)] [&_svg]:size-[26px]';
export const STEP_BUTTON =
  'grid size-6 place-items-center rounded-[5px] border border-(--panel-line) bg-(--panel-raised) leading-none font-bold';
/** Two five-resource pickers never fit side by side at modal width, so give and want stack. */
export const TRADE_SIDES = 'mb-[18px] grid gap-2.5';
export const TRADE_SIDE_TITLE = 'mb-2 font-sans text-[13px] font-semibold text-(--text-dim)';
