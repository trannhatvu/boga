import { useEffect, useState } from 'react';
import type { Card } from '../../shared/cards';
import type { GameApi } from '../net/useGame';
import { useReplay } from '../replay';
import { nameFor, statusText } from '../status';
import { PlayedStrip, PlayersBar } from './PlayersBar';
import { RowChoice } from './RowChoice';
import { HelpSheet, ScoresSheet } from './Sheets';
import { Hand } from './Hand';
import { Table, type TakeFx } from './Table';
import { TopBar } from './TopBar';
import { translateServerMessage, useI18n } from '../i18n';

const isTouch = () => window.matchMedia('(hover: none)').matches;

export function NextDealButton({ label, onNextDeal }: { label: string; onNextDeal: () => void }) {
  return (
    <button type="button" className="btn btn-primary deal-next-btn" onClick={onNextDeal}>
      {label}
    </button>
  );
}

export function Game({ api }: { api: GameApi }) {
  const { language, toggleLanguage, t } = useI18n();
  const view = api.view!;
  const room = api.room!;
  const me = api.me;
  const replay = useReplay(view);
  // Tied to the deal: a card that is dealt to the same player again must not come back pre-selected.
  const [selection, setSelection] = useState<{ deal: number; card: Card } | null>(null);
  const [sheet, setSheet] = useState<'scores' | 'help' | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);

  const hand = view.you?.hand ?? [];
  const pick = selection && selection.deal === view.deal && hand.includes(selection.card) ? selection.card : null;
  const locked = view.you?.chosen ?? null;
  const canChoose = !replay.busy && view.legal.cards.length > 0;
  const status = statusText(view, me, replay.busy, language);
  const mine = view.players.find((p) => p.id === me);

  const endKey = `${view.deal}-${view.phase}`;
  const dealEnded = view.phase === 'dealOver' || view.phase === 'finished';
  const showScores = sheet === 'scores' || (!replay.busy && dealEnded && dismissed !== endKey);
  const closeScores = () => {
    setSheet(null);
    setDismissed(endKey);
  };

  const { error, dismissError } = api;
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(dismissError, 4000);
    return () => clearTimeout(timer);
  }, [error, dismissError]);

  const take: TakeFx | null =
    replay.last?.event.kind === 'take'
      ? { key: replay.last.key, row: replay.last.event.row, bulls: replay.last.event.bulls, playerId: replay.last.event.playerId }
      : null;

  function play() {
    if (pick !== null && canChoose && pick !== locked) api.send({ type: 'choose', card: pick });
  }

  function select(card: Card) {
    if (card === pick && isTouch()) play();
    else setSelection({ deal: view.deal, card });
  }

  let playLabel = t('pickCard');
  if (!canChoose) playLabel = replay.busy ? t('revealing') : t('wait');
  else if (pick === null) playLabel = locked === null ? t('pickCard') : `${t('played')} ✓`;
  else if (pick === locked) playLabel = `${t('played')} ✓`;
  else playLabel = locked === null ? `${t('playCard')} ${pick}` : `${t('changeCard')} ${pick}`;

  const needsRow = !replay.busy && view.phase === 'pickRow' && view.picking === me ? view.pending : null;

  return (
    <div className="game">
      <TopBar
        view={view}
        code={room.code}
        status={status}
        myScore={mine?.score ?? 0}
        onScores={() => setSheet('scores')}
        onHelp={() => setSheet('help')}
        onLeave={api.leave}
        language={language}
        onToggleLanguage={toggleLanguage}
        paused={room.paused}
        isHost={room.hostId === me}
        onResume={() => api.emit('game:resume')}
        onEnd={() => api.emit('game:end')}
      />
      <main className="game-main">
        <PlayersBar view={view} me={me} busy={replay.busy} />
        <div className="status-line" role="status">
          {status}
        </div>
        {view.legal.nextDeal && (
          <NextDealButton label={t('startNextDeal')} onNextDeal={() => api.send({ type: 'nextDeal' })} />
        )}
        <Table rows={replay.rows} take={take} nameOf={(id) => nameFor(view, id, me, language)} />
        <PlayedStrip view={view} shown={replay.shown} me={me} active={(replay.busy || view.phase === 'pickRow') && view.revealed.length > 0} />
        <div className="hand-area">
          <Hand cards={hand} selected={pick} locked={locked} onSelect={select} disabled={!canChoose} />
          <div className="play-col">
            <button type="button" className="btn btn-primary play-btn" onClick={play} disabled={!canChoose || pick === null || pick === locked}>
              {playLabel}
            </button>
          </div>
        </div>
      </main>

      {needsRow && <RowChoice rows={replay.rows} card={needsRow.card} onPick={(row) => api.send({ type: 'pickRow', row })} />}
      {showScores && (
        <ScoresSheet
          view={view}
          me={me}
          onClose={closeScores}
          onNextDeal={() => api.send({ type: 'nextDeal' })}
          onLeave={api.leave}
        />
      )}
      {sheet === 'help' && <HelpSheet onClose={() => setSheet(null)} />}
      {error && (
        <div className="toast" role="alert" onClick={dismissError}>
          {translateServerMessage(error, language)}
        </div>
      )}
    </div>
  );
}
