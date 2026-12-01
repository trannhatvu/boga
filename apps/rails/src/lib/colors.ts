import type { CardColor, RouteColor, TrainColor } from '../../shared/types';
import type { Language } from './i18n';

type CardStyle = { label: string; labelVi: string; bg: string; fg: string; glyph: string };

export const CARD_ASSET_FILES: Record<CardColor, string> = {
  red: 'red.svg',
  blue: 'blue.svg',
  yellow: 'yellow.svg',
  green: 'green.svg',
  orange: 'orange.svg',
  pink: 'pink.svg',
  black: 'black.svg',
  white: 'white.svg',
  locomotive: 'locomotive.svg',
};

/** How each card looks. The glyph tells colors apart without relying on hue alone. */
export const CARD_STYLE: Record<CardColor, CardStyle> = {
  red: { label: 'Red', labelVi: 'Đỏ', bg: '#9c1f1a', fg: '#fff', glyph: '♥' },
  blue: { label: 'Blue', labelVi: 'Xanh dương', bg: '#17508a', fg: '#fff', glyph: '♠' },
  yellow: { label: 'Yellow', labelVi: 'Vàng', bg: '#d18f0a', fg: '#3a2410', glyph: '★' },
  green: { label: 'Green', labelVi: 'Xanh lá', bg: '#17692f', fg: '#fff', glyph: '♣' },
  orange: { label: 'Orange', labelVi: 'Cam', bg: '#c45a0f', fg: '#3a1a08', glyph: '◆' },
  pink: { label: 'Pink', labelVi: 'Hồng', bg: '#b13a68', fg: '#fff', glyph: '✿' },
  black: { label: 'Black', labelVi: 'Đen', bg: '#2b2118', fg: '#efe3c6', glyph: '●' },
  white: { label: 'White', labelVi: 'Trắng', bg: '#efe3c6', fg: '#2b2118', glyph: '○' },
  locomotive: { label: 'Locomotive', labelVi: 'Đầu máy', bg: 'linear-gradient(135deg,#6e4a8e,#17508a 50%,#17692f)', fg: '#fff', glyph: '🚂' },
};

/** Fill of an unclaimed route. */
export const ROUTE_FILL: Record<RouteColor, string> = {
  red: '#9c1f1a',
  blue: '#17508a',
  yellow: '#d18f0a',
  green: '#17692f',
  orange: '#c45a0f',
  pink: '#b13a68',
  black: '#2b2118',
  white: '#f4ecd4',
  gray: '#5a606c',
};

export const cardLabel = (color: CardColor | RouteColor | null, language: Language = 'en'): string => {
  if (color === null) return language === 'vi' ? 'đầu máy' : 'locomotive';
  if (color === 'gray') return language === 'vi' ? 'Xám' : 'Gray';
  return language === 'vi' ? CARD_STYLE[color as CardColor].labelVi : CARD_STYLE[color as CardColor].label;
};

export const TRAIN_COLOR_LIST: readonly TrainColor[] = ['red', 'blue', 'yellow', 'green', 'orange', 'pink', 'black', 'white'];
