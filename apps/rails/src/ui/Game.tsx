import { ExitButton, HelpButton, LogButton, PlayerStrip, RoomCode, SoundButton, TextButton, TopBar, TurnPill } from '@boga/game-ui';
import { Ticket, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ROUTE_BY_ID, TICKET_BY_ID } from '../../shared/graph';
import { routePoints } from '../../shared/rules';
import type { PlayerId } from '../../shared/types';
import { BoardView, useBoardMode } from '../board3d/BoardView';
import { BOGA_PLAYER_COLORS } from '@boga/game-core';
import { useGameSounds, useMuted, useMusic } from '../lib/sound';
import { routeName, statusText } from '../lib/text';
import type { GameApi } from '../net/useGame';
import { EventLog } from './EventLog';
import { Hand } from './Hand';
import { Help } from './Help';
import { Market } from './Market';
import { Modal } from './Modal';
import { PaymentDialog } from './PaymentDialog';
import { playerChips } from './Players';
import { Results } from './Results';
import { TicketChoice, Tickets } from './Tickets';
import { TunnelDialog, TunnelReveal } from './TunnelDialog';
import { CardFlights } from './CardFlights';
import { useI18n } from '../lib/i18n';

const panelButton =
  'flex w-full items-center justify-center gap-2 btn-wood rounded-xl px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40';

export function Game({ api }: { api: GameApi }) {
  const { language, toggleLanguage, t } = useI18n();
  const view = api.view!;
  const room = api.room!;
  const me = api.me;
  const { legal } = view;
  const mine = view.active === me;

  const [pickedRoute, setPickedRoute] = useState<string | null>(null);
  const [stationMode, setStationMode] = useState(false);
  const [pickedCity, setPickedCity] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [hoverTicket, setHoverTicket] = useState<string | null>(null);
  const [resultsOpen, setResultsOpen] = useState(true);

  const [muted, toggleMuted] = useMuted();
  const boardMode = useBoardMode();
  useGameSounds(view.log, mine, muted);
  useMusic(muted);

  const colorOf = useMemo(() => {
    const seats = new Map(view.players.map((p) => [p.id, p.seat]));
    return (id: PlayerId) => BOGA_PLAYER_COLORS[(seats.get(id) ?? 0) % BOGA_PLAYER_COLORS.length];
  }, [view.players]);

  const claimable = useMemo(() => new Set(Object.keys(legal.claims)), [legal.claims]);
  const stationCities = useMemo(() => (stationMode ? new Set(legal.stations.cities) : null), [stationMode, legal.stations.cities]);
  const highlightCities = useMemo(() => {
    const ticket = hoverTicket ? TICKET_BY_ID[hoverTicket] : null;
    return new Set(ticket ? [ticket.from, ticket.to] : []);
  }, [hoverTicket]);
  const highlightTicket = useMemo(
    () => (hoverTicket ? TICKET_BY_ID[hoverTicket] : null),
    [hoverTicket],
  );

  // Leave any half-made choice behind when it stops being the player's turn.
  useEffect(() => {
    if (view.phase !== 'turn' || !mine) {
      setPickedRoute(null);
      setStationMode(false);
      setPickedCity(null);
    }
  }, [view.phase, mine]);

  const { error, dismissError } = api;
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(dismissError, 4000);
    return () => clearTimeout(timer);
  }, [error, dismissError]);

  const lastClaim = useMemo(() => {
    for (let i = view.log.length - 1; i >= 0; i--) {
      const entry = view.log[i];
      if (entry.kind === 'claim') return entry.routeId;
    }
    return null;
  }, [view.log]);

  const route = pickedRoute ? ROUTE_BY_ID[pickedRoute] : null;
  const myScore = view.players.find((p) => p.id === me)?.points ?? 0;
  const offer = view.you?.offer ?? null;

  let hint = '';
  if (view.phase === 'turn' && mine) hint = t('takeTwoCardsHint');
  else if (view.phase === 'drawSecond' && mine) hint = t('takeSecondCardHint');

  return (
    <div className="flex h-dvh flex-col">
      <TopBar
        title={<span className="font-display text-[22px] font-extrabold uppercase tracking-[0.18em] text-amber-300 compact:text-[19px]">Rails</span>}
        room={<RoomCode>{room.code}</RoomCode>}
        players={<PlayerStrip label={t('players')} players={playerChips(view, me, colorOf, language)} />}
        status={<TurnPill mine={mine && view.phase !== 'finished'}>{statusText(view, me, language)}</TurnPill>}
        compactMenuLabel={t('actions')}
        compactMenuItems={[
          ...(room.paused && room.hostId === me
            ? [
                { label: t('resumePaused'), onClick: () => api.emit('game:resume') },
                { label: t('endPaused'), onClick: () => api.emit('game:end') },
              ]
            : []),
          { label: muted ? t('turnSoundOn') : t('turnSoundOff'), onClick: toggleMuted },
          ...(view.phase === 'finished'
            ? [{ label: language === 'vi' ? 'Điểm' : 'Scores', onClick: () => setResultsOpen(true) }]
            : []),
          { label: language === 'en' ? t('switchToVi') : t('switchToEn'), onClick: toggleLanguage },
          ...(boardMode.canToggle
            ? [{ label: boardMode.is3d ? '2D' : '3D', onClick: boardMode.toggle }]
            : []),
          { label: t('eventLog'), onClick: () => setLogOpen(true) },
          { label: t('howToPlay'), onClick: () => setHelpOpen(true) },
          { label: t('leaveMenu'), onClick: api.leave },
        ]}
      >
        {room.paused && room.hostId === me && (
          <>
            <TextButton label={t('resumePaused')} onClick={() => api.emit('game:resume')}>{t('resumePaused')}</TextButton>
            <TextButton label={t('endPaused')} onClick={() => api.emit('game:end')}>{t('endPaused')}</TextButton>
          </>
        )}
        {view.lastRoundTurns !== null && view.phase !== 'finished' && (
          <span className="shrink-0 rounded-full bg-red-500/20 px-2 py-0.5 text-xs font-semibold text-red-300">{t('lastRound')}</span>
        )}
        {view.phase === 'finished' && (
          <button type="button" onClick={() => setResultsOpen(true)} className="pill-btn flex h-8 items-center gap-1.5 px-3 py-0">
            <Trophy size={15} aria-hidden /> {language === 'vi' ? 'Điểm' : 'Scores'}
          </button>
        )}
        <span className="flex h-8 items-center gap-1 rounded-full border border-(--panel-line) bg-(--panel-well) px-2.5 text-sm tabular-nums" title={t('pointsFromRoutes')}>
          <Ticket size={15} aria-hidden /> {myScore}
        </span>
        <SoundButton on={!muted} label={muted ? t('turnSoundOn') : t('turnSoundOff')} onClick={toggleMuted} />
        <TextButton label={language === 'en' ? t('switchToVi') : t('switchToEn')} onClick={toggleLanguage}>
          {language === 'en' ? 'VI' : 'EN'}
        </TextButton>
        {boardMode.canToggle && (
          <TextButton label={boardMode.is3d ? t('show2d') : t('show3d')} onClick={boardMode.toggle}>
            {boardMode.is3d ? '2D' : '3D'}
          </TextButton>
        )}
        <LogButton label={t('eventLog')} onClick={() => setLogOpen(true)} />
        <HelpButton label={t('howToPlay')} onClick={() => setHelpOpen(true)} />
        <ExitButton label={t('leaveMenu')} onClick={api.leave} />
      </TopBar>

      <main className="game-grid min-h-0 flex-1 p-2">
        <section className="game-board relative">
          <BoardView
            is3d={boardMode.is3d}
            view={view}
            claimable={mine && view.phase === 'turn' ? claimable : new Set()}
            stationCities={stationCities}
            highlightCities={highlightCities}
            highlightTicket={highlightTicket}
            lastClaim={lastClaim}
            colorOf={colorOf}
            onRoute={setPickedRoute}
            onCity={(city) => {
              setPickedCity(city);
              setStationMode(false);
            }}
          />
          {view.tunnel && (
            <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-3 rounded-xl border border-amber-400/60 bg-slate-950/90 px-3 py-2 text-sm">
              <span>
                {view.tunnel.playerId === me
                  ? `${t('youFacingTunnel')} `
                  : `${view.players.find((p) => p.id === view.tunnel!.playerId)?.name} ${t('facingTunnel')} `}
                <strong>{routeName(view.tunnel.routeId)}</strong> ({view.tunnel.extra} {t('extra')})
              </span>
              <TunnelReveal tunnel={view.tunnel} />
            </div>
          )}
        </section>

        <aside className="game-rail">
          <div className="slot-market">
            <Market view={view} onDraw={(from) => api.send({ type: 'drawCard', from })} />
          </div>
          {view.you && (
            <div className="slot-hand">
              <Hand cards={view.you.hand} />
            </div>
          )}
          <section aria-label={t('actions')} className="slot-actions panel p-3">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{t('actions')}</h2>
            {hint && <p className="mb-2 text-[13px] text-slate-300">{hint}</p>}
            <div className="grid gap-2">
              <button type="button" className={panelButton} disabled={!legal.drawTickets} onClick={() => api.send({ type: 'drawTickets' })}>
                {t('drawTickets')} <span className="text-xs font-normal text-slate-400">({view.ticketDeckCount} {t('left')})</span>
              </button>
              <button
                type="button"
                className={`${panelButton} ${stationMode ? 'border-amber-400 bg-amber-400/10' : ''}`}
                disabled={legal.stations.cities.length === 0}
                aria-pressed={stationMode}
                onClick={() => setStationMode((on) => !on)}
              >
                {stationMode ? t('pickCity') : t('buildStation')}
                {legal.stations.cost > 0 && (
                  <span className="text-xs font-normal text-slate-400">
                    ({legal.stations.cost} {legal.stations.cost === 1 ? t('card') : t('cards')})
                  </span>
                )}
              </button>
              {legal.pass && (
                <button type="button" className={panelButton} onClick={() => api.send({ type: 'pass' })}>
                  {t('pass')} ({t('noMovePossible')})
                </button>
              )}
            </div>
          </section>
          {view.you && (
            <div className="slot-tickets">
              <Tickets ids={view.you.tickets} status={view.you.ticketStatus} onHover={setHoverTicket} />
            </div>
          )}
        </aside>
      </main>

      <CardFlights log={view.log} me={me} />

      {offer && <TicketChoice offer={offer} starting={view.phase === 'setup'} onKeep={(ids) => api.send({ type: 'keepTickets', ids })} />}

      {view.phase === 'setup' && !offer && (
        <div className="pointer-events-none fixed inset-x-0 top-14 z-30 flex justify-center px-3">
          <p className="rounded-full border border-slate-700 bg-slate-900/95 px-4 py-2 text-sm shadow-lg">          {statusText(view, me, language)}</p>
        </div>
      )}

      {route && legal.claims[route.id] && view.you && (
        <PaymentDialog
          title={`${t('claim')} ${routeName(route.id)}`}
          detail={
            language === 'vi'
              ? `${route.length} ô, trị giá ${routePoints(route.length)} điểm${route.kind === 'tunnel' ? '. Đường hầm: có thể cần thẻ bổ sung.' : route.kind === 'ferry' ? `. Phà: cần ít nhất ${route.ferry} đầu máy.` : '.'}`
              : `${route.length} spaces, worth ${routePoints(route.length)} points${route.kind === 'tunnel' ? '. A tunnel: extra cards may be needed.' : route.kind === 'ferry' ? `. A ferry: it needs at least ${route.ferry} locomotive${route.ferry === 1 ? '' : 's'}.` : '.'}`
          }
          length={route.length}
          options={legal.claims[route.id]}
          hand={view.you.hand}
          confirmLabel={t('claimRoute')}
          onCancel={() => setPickedRoute(null)}
          onConfirm={(payment) => {
            api.send({ type: 'claim', routeId: route.id, ...payment });
            setPickedRoute(null);
          }}
        />
      )}

      {pickedCity && view.you && (
        <PaymentDialog
          title={`${t('buildStationLower')} ${language === 'vi' ? 'tại' : 'in'} ${pickedCity}`}
          detail={
            language === 'vi'
              ? `${t('routeCost')} ${legal.stations.cost} thẻ cùng một màu. ${t('stationDetail')}`
              : `It costs ${legal.stations.cost} card${legal.stations.cost === 1 ? '' : 's'} of one color. A station lets you borrow one route there at the end of the game.`
          }
          length={legal.stations.cost}
          options={legal.stations.pay}
          hand={view.you.hand}
          confirmLabel={t('buildStationLower')}
          onCancel={() => setPickedCity(null)}
          onConfirm={(payment) => {
            api.send({ type: 'station', city: pickedCity, ...payment });
            setPickedCity(null);
          }}
        />
      )}

      {view.tunnel && legal.tunnel && (
        <TunnelDialog
          tunnel={view.tunnel}
          legal={legal.tunnel}
          onPay={(locomotives) => api.send({ type: 'tunnel', pay: true, locomotives })}
          onGiveUp={() => api.send({ type: 'tunnel', pay: false })}
        />
      )}

      {helpOpen && <Help onClose={() => setHelpOpen(false)} />}
      {logOpen && (
        <Modal title={t('events')} onClose={() => setLogOpen(false)}>
          <EventLog view={view} me={me} />
        </Modal>
      )}
      {view.phase === 'finished' && resultsOpen && <Results view={view} me={me} colorOf={colorOf} onClose={() => setResultsOpen(false)} onLeave={api.leave} />}

      {error && (
        <div className="fixed bottom-4 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 cursor-pointer rounded-xl bg-red-900 px-4 py-2.5 text-sm text-red-100 shadow-xl" role="alert" onClick={dismissError}>
          {error}
        </div>
      )}
    </div>
  );
}
