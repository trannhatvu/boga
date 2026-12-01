import { CircleHelp, LogOut, Trophy } from 'lucide-react';
import type { PlayerView } from '../../shared/redact';
import { HAND_SIZE } from '../../shared/cards';
import { useI18n } from '../i18n';
import { Bulls } from './Card';
import { RoomCode, TopBar as SharedTopBar, TurnPill } from '@boga/game-ui';

export function TopBar({
  view,
  code,
  status,
  myScore,
  onScores,
  onHelp,
  onLeave,
  language,
  onToggleLanguage,
  paused,
  isHost,
  onResume,
  onEnd,
}: {
  view: PlayerView;
  code: string;
  status: string;
  myScore: number;
  onScores: () => void;
  onHelp: () => void;
  onLeave: () => void;
  language: 'en' | 'vi';
  onToggleLanguage: () => void;
  paused?: boolean;
  isHost?: boolean;
  onResume?: () => void;
  onEnd?: () => void;
}) {
  const { t } = useI18n();

  return (
    <SharedTopBar
      title={<h1 className="brand">Sixnimmt</h1>}
      room={
        <RoomCode>
          {t('room')} {code} · {t('deal')} {view.deal} · {t('turn')} {view.turn}/{HAND_SIZE}
        </RoomCode>
      }
      status={<TurnPill mine={false}>{status}</TurnPill>}
      compactMenuLabel={t('menu')}
      compactMenuItems={[
        ...(paused && isHost
          ? [
              { label: t('resumePaused'), onClick: () => onResume?.() },
              { label: t('endPaused'), onClick: () => onEnd?.() },
            ]
          : []),
        { label: `${t('scores')} · ${myScore}`, onClick: onScores },
        { label: t('howToPlay'), onClick: onHelp },
        { label: language === 'en' ? 'VI' : 'EN', onClick: onToggleLanguage },
        { label: t('leaveMenu'), onClick: onLeave },
      ]}
    >
      {paused && isHost && (
        <>
          <button type="button" className="chip-btn tap-target" onClick={onResume}>
            {t('resumePaused')}
          </button>
          <button type="button" className="chip-btn tap-target" onClick={onEnd}>
            {t('endPaused')}
          </button>
        </>
      )}
      <button type="button" className="chip-btn tap-target" onClick={onScores} aria-label={t('scores')}>
        <Trophy size={15} aria-hidden />
        <Bulls n={myScore} />
      </button>
      <button type="button" className="chip-btn tap-target" onClick={onHelp} aria-label={t('howToPlay')}>
        <CircleHelp size={15} aria-hidden />
        <span className="label">{t('howToPlay')}</span>
      </button>
      <button
        type="button"
        className="chip-btn tap-target"
        onClick={onToggleLanguage}
        aria-label={language === 'en' ? t('switchToVi') : t('switchToEn')}
      >
        <span className="label">{language === 'en' ? 'VI' : 'EN'}</span>
      </button>
      <button type="button" className="chip-btn tap-target" onClick={onLeave} aria-label={t('leaveMenu')}>
        <LogOut size={15} aria-hidden />
        <span className="label">{t('menu')}</span>
      </button>
    </SharedTopBar>
  );
}
