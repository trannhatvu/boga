import { useEffect, useState } from 'react';
import {
  ExitButton,
  HelpButton,
  LogButton,
  MusicButton,
  PlayerStrip,
  RoomCode,
  SoundButton,
  TextButton,
  TopBar,
  TurnPill,
  type PlayerChipData,
} from '@boga/game-ui';
import { BOGA_PLAYER_COLORS } from '@boga/game-core';
import type { Card, CharacterName } from '../../shared/types';
import type { GameApi } from '../net/useGame';
import { cardName, roleName, translateServerMessage, useI18n } from '../i18n';
import { useGameSounds, useMusic, useSoundEnabled } from '../sound';
import { BangIcon, CardBack } from './CardArt';
import { Dialog } from './Dialog';
import { CharacterCard, PlayingCard, RoleCard } from './PlayingCard';

export function Game({ api }: { api: GameApi }) {
  const { language, toggleLanguage, t } = useI18n();
  const view = api.view!;
  const room = api.room!;
  const me = api.me;
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [targetCardId, setTargetCardId] = useState<string | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterName | null>(null);
  const [inspectedPlayerId, setInspectedPlayerId] = useState<string | null>(null);
  const [soundEnabled, toggleSound] = useSoundEnabled();
  const [musicEnabled, toggleMusic] = useMusic();

  useEffect(() => {
    if (selectedCard && !view.legal.playCards.includes(selectedCard) && !view.legal.discardCards.includes(selectedCard)) {
      setSelectedCard(null);
    }
  }, [view, selectedCard]);

  useEffect(() => {
    if (view.phase === 'finished') setShowResult(true);
  }, [view.phase]);

  useEffect(() => {
    if (selectedCharacter && !view.legal.chooseCharacter.includes(selectedCharacter)) {
      setSelectedCharacter(null);
    }
  }, [view.legal.chooseCharacter, selectedCharacter]);

  const active = view.players[view.turnIndex];
  const mine = view.players.find((player) => player.id === me);
  const myTurn = active?.id === me;
  useGameSounds(view.eventLog, me, myTurn, soundEnabled);
  const status = view.phase === 'finished'
    ? t('gameOver')
    : myTurn
      ? t('yourTurn')
      : t('playerTurn', { name: active?.name ?? t('playerFallback') });

  const chips: PlayerChipData[] = view.players.map((player) => ({
    id: player.id,
    name: player.name,
    color: BOGA_PLAYER_COLORS[player.seat % BOGA_PLAYER_COLORS.length],
    active: player.id === active?.id,
    offline: !player.connected,
    youLabel: player.id === me ? t('you') : undefined,
    score: `${player.hp}/${player.maxHp}`,
    badges: player.isDead
      ? [t('dead')]
      : player.role
        ? [roleName(player.role, language)]
        : [],
    stats: [{ value: player.handCount, label: t('deck'), title: t('hand') }],
  }));

  function playCard(cardId: string): void {
    const option = view.legal.targets.find((candidate) => candidate.cardId === cardId);
    if (option?.playerIds.length) {
      setTargetCardId(cardId);
    } else {
      api.send({ type: 'playCard', cardId });
    }
  }

  function chooseCharacter(character: CharacterName): void {
    api.send({ type: 'chooseCharacter', character });
  }

  const hand = view.you?.hand ?? [];
  const draft = view.legal.chooseCharacter;
  const pendingSource = view.pendingAction
    ? view.players.find((player) => player.id === view.pendingAction?.sourceId)
    : undefined;
  const pendingTarget = view.pendingAction
    ? view.players.find((player) => player.id === view.pendingAction?.targetId)
    : undefined;
  const targetCard = targetCardId
    ? hand.find((card) => card.id === targetCardId)
    : undefined;
  const responding = view.legal.respond.length > 0;

  function responseForCard(card: Card): 'missed' | 'barrel' | 'bang' | null {
    if (!responding) return null;
    if (view.legal.respond.includes('missed') && card.effect === 'missed') return 'missed';
    if (view.legal.respond.includes('bang') && card.effect === 'bang') return 'bang';
    if (mine?.character === 'Calamity Janet') {
      if (view.legal.respond.includes('missed') && card.effect === 'bang') return 'missed';
      if (view.legal.respond.includes('bang') && card.effect === 'missed') return 'bang';
    }
    return null;
  }

  const responseCards = responding
    ? hand.filter((card) => responseForCard(card) !== null)
    : [];

  const phasePrompt = responding
    ? t('respondPrompt')
    : view.legal.chooseDraw.length > 0
      ? t('drawPrompt')
      : view.legal.discardCards.length > 0
        ? t('discardPrompt')
        : view.legal.chooseKit.length > 0
          || view.legal.chooseDrawCheck.length > 0
          || view.legal.draftCards.length > 0
          ? t('choicePrompt')
          : view.legal.startTurn
            ? t('startTurn')
            : view.legal.endTurn
              ? t('endTurn')
              : view.legal.playCards.length > 0
                ? t('playPrompt')
                : t('noLegalMove');
  const inspectedPlayer = inspectedPlayerId
    ? view.players.find((player) => player.id === inspectedPlayerId)
    : undefined;

  return (
    <div className="bang-shell">
      <TopBar
        title={<h1 className="bang-wordmark">Bang!</h1>}
        room={<><RoomCode>{room.code}</RoomCode>{!api.connected && <RoomCode>{t('reconnecting')}</RoomCode>}</>}
        players={<PlayerStrip label={t('players')} players={chips} />}
        status={<TurnPill mine={myTurn} color={active ? BOGA_PLAYER_COLORS[active.seat % BOGA_PLAYER_COLORS.length] : undefined}>{status}</TurnPill>}
        compactMenuLabel={t('actions')}
        compactMenuItems={[
          ...(room.paused && room.hostId === me
            ? [
                { label: t('resumePaused'), onClick: () => api.emit('game:resume') },
                { label: t('endPaused'), onClick: () => api.emit('game:end') },
              ]
            : []),
          { label: soundEnabled ? t('soundOff') : t('soundOn'), onClick: toggleSound },
          { label: musicEnabled ? t('musicOff') : t('musicOn'), onClick: toggleMusic },
          { label: t('eventLog'), onClick: () => setShowLog(true) },
          { label: t('help'), onClick: () => setShowHelp(true) },
          { label: language === 'en' ? 'VI' : 'EN', onClick: toggleLanguage },
          { label: t('leaveMenu'), onClick: api.leave },
        ]}
      >
        {room.paused && room.hostId === me && (
          <>
            <TextButton label={t('resumePaused')} onClick={() => api.emit('game:resume')}>{t('resumePaused')}</TextButton>
            <TextButton label={t('endPaused')} onClick={() => api.emit('game:end')}>{t('endPaused')}</TextButton>
          </>
        )}
        <SoundButton on={soundEnabled} label={soundEnabled ? t('soundOff') : t('soundOn')} onClick={toggleSound} />
        <MusicButton on={musicEnabled} label={musicEnabled ? t('musicOff') : t('musicOn')} onClick={toggleMusic} />
        <LogButton label={t('eventLog')} onClick={() => setShowLog(true)} />
        {view.phase === 'finished' && (
          <TextButton label={t('result')} onClick={() => setShowResult(true)}>{t('result')}</TextButton>
        )}
        <HelpButton label={t('help')} onClick={() => setShowHelp(true)} />
        <TextButton label={language === 'en' ? 'VI' : 'EN'} onClick={toggleLanguage}>{language === 'en' ? 'VI' : 'EN'}</TextButton>
        <ExitButton label={t('leaveMenu')} onClick={api.leave} />
      </TopBar>

      <main className={`bang-grid ${draft.length > 0 ? 'is-drafting' : ''} ${responding ? 'is-responding' : ''}`}>
        <section className="bang-board panel" aria-label={t('table')}>
          {draft.length > 0 ? (
            <section className="bang-draft-stage" aria-label={t('chooseCharacter')}>
              <div className="bang-draft-options">
                {draft.map((character) => (
                  <CharacterCard
                    key={character}
                    name={character}
                    hpMod={character === 'Paul Regret' || character === 'El Gringo' ? -1 : 0}
                    sheriffBonus={mine?.role === 'Sheriff' ? 1 : 0}
                    language={language}
                    selected={selectedCharacter === character}
                    onClick={() => setSelectedCharacter(character)}
                  />
                ))}
              </div>
              <button
                type="button"
                className="btn-brass bang-draft-confirm"
                disabled={!selectedCharacter}
                onClick={() => selectedCharacter && chooseCharacter(selectedCharacter)}
              >
                {selectedCharacter ? t('confirmCharacter') : t('chooseCharacter')}
              </button>
            </section>
          ) : (
            <>
              {view.pendingAction && (
                <div className="bang-pending-attack" role="status">
                  <BangIcon name="attack" label={t('pendingAttack')} />
                  <span>
                    {pendingTarget?.id === me
                      ? t('incomingAttackFrom', { name: pendingSource?.name ?? t('playerFallback') })
                      : t('attackBetween', {
                          source: pendingSource?.name ?? t('playerFallback'),
                          target: pendingTarget?.name ?? t('playerFallback'),
                        })}
                  </span>
                </div>
              )}
              <div className="bang-opponents">
                {view.players.filter((player) => player.id !== me).map((player) => {
                  const distance = view.distances[player.id] ?? 999;
                  const weaponRange = tableWeaponRange(player.table);
                  const scopeModifier = tableScopeModifier(player);
                  return (
                    <article
                      className="bang-seat"
                      key={player.id}
                      data-dead={player.isDead}
                      data-attacker={responding && player.id === view.pendingAction?.sourceId}
                      data-target={responding && player.id === view.pendingAction?.targetId}
                    >
                      <div className="bang-seat-heading">
                        <strong>{player.name}</strong>
                        {player.role && (
                          <span className="bang-role-badge" title={roleName(player.role, language)}>
                            {player.role === 'Sheriff' && <BangIcon name="sheriff_star" label="" />}
                            <span>{roleName(player.role, language)}</span>
                          </span>
                        )}
                      </div>
                      {player.character && (
                        <CharacterCard
                          name={player.character}
                          hpMod={player.character === 'Paul Regret' || player.character === 'El Gringo' ? -1 : 0}
                          sheriffBonus={player.role === 'Sheriff' ? 1 : 0}
                          language={language}
                          size="seat"
                          onClick={() => setInspectedPlayerId(player.id)}
                        />
                      )}
                      <div className="bang-seat-vitals">
                        <span>{t('hp')}: {player.hp}/{player.maxHp}</span>
                        <span>{player.handCount} {t('cardsCount')}</span>
                      </div>
                      <div className="bang-seat-stats" aria-label={t('distance')}>
                        <span title={t('weaponRange')} aria-label={`${t('weaponRange')}: ${weaponRange}`}>
                          <BangIcon name="gun" label="" />
                          <b>{weaponRange}</b>
                        </span>
                        {distance < 999 && (
                          <span title={`${t('distance')}: ${distance}`} aria-label={`${t('distance')}: ${distance}`}>
                            <BangIcon name="vision" label="" />
                            <b>{distance}</b>
                          </span>
                        )}
                        {scopeModifier > 0 && (
                          <span title={t('distanceModifier')} aria-label={`${t('distanceModifier')}: -${scopeModifier}`}>
                            <BangIcon name="scope" label="" />
                            <b>-{scopeModifier}</b>
                          </span>
                        )}
                      </div>
                      {player.table.length > 0 && (
                        <div className="bang-table-cards">
                          {player.table.map((card) => (
                            <TableCardBadge key={card.id} card={card} language={language} />
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
              <div className="bang-piles">
                <div className="bang-pile bang-pile-back">
                  <CardBack alt={t('deck')} />
                  <b>{view.deckCount}</b>
                  <span>{t('deck')}</span>
                </div>
                <div className="bang-pile bang-discard-pile">
                  {view.topDiscard
                    ? <PlayingCard card={view.topDiscard} language={language} size="table" />
                    : <span className="bang-pile-empty">—</span>}
                  <b>{view.discardCount}</b>
                  <span>{t('discard')}</span>
                </div>
              </div>
              {mine && (
                <article
                  className="bang-seat bang-seat-mine"
                  data-dead={mine.isDead}
                  data-target={responding && mine.id === view.pendingAction?.targetId}
                >
                  <div className="bang-seat-heading">
                    <strong>{mine.name} · {t('you')}</strong>
                    {mine.role && (
                      <span className="bang-role-badge" title={roleName(mine.role, language)}>
                        {mine.role === 'Sheriff' && <BangIcon name="sheriff_star" label="" />}
                        <span>{roleName(mine.role, language)}</span>
                      </span>
                    )}
                  </div>
                  {mine.character && (
                    <CharacterCard
                      name={mine.character}
                      hpMod={mine.character === 'Paul Regret' || mine.character === 'El Gringo' ? -1 : 0}
                      sheriffBonus={mine.role === 'Sheriff' ? 1 : 0}
                      language={language}
                      size="seat"
                      onClick={() => setInspectedPlayerId(mine.id)}
                    />
                  )}
                  <div className="bang-seat-vitals">
                    <span>{t('hp')}: {mine.hp}/{mine.maxHp}</span>
                    <span>{hand.length} {t('cardsCount')}</span>
                  </div>
                  <div className="bang-seat-stats" aria-label={t('weaponRange')}>
                    <span title={t('weaponRange')} aria-label={`${t('weaponRange')}: ${tableWeaponRange(mine.table)}`}>
                      <BangIcon name="gun" label="" />
                      <b>{tableWeaponRange(mine.table)}</b>
                    </span>
                    {tableScopeModifier(mine) > 0 && (
                      <span title={t('distanceModifier')} aria-label={`${t('distanceModifier')}: -${tableScopeModifier(mine)}`}>
                        <BangIcon name="scope" label="" />
                        <b>-{tableScopeModifier(mine)}</b>
                      </span>
                    )}
                  </div>
                  {mine.table.length > 0 && (
                    <div className="bang-table-cards">
                      {mine.table.map((card) => (
                        <TableCardBadge key={card.id} card={card} language={language} />
                      ))}
                    </div>
                  )}
                </article>
              )}
            </>
          )}
        </section>

        {draft.length === 0 && <aside className="bang-rail">
          {responding && (
            <section className="bang-response-dock" aria-label={t('respondPrompt')}>
              <div className="bang-response-context" role="status">
                <BangIcon name="attack" label={t('pendingAttack')} />
                <div>
                  <strong>{t('respondPrompt')}</strong>
                  <span>
                    {pendingTarget?.id === me
                      ? t('incomingAttackFrom', { name: pendingSource?.name ?? t('playerFallback') })
                      : t('attackBetween', {
                          source: pendingSource?.name ?? t('playerFallback'),
                          target: pendingTarget?.name ?? t('playerFallback'),
                        })}
                  </span>
                </div>
              </div>

              {responseCards.length > 0 ? (
                <div className="bang-response-card-grid" aria-label={t('respond')}>
                  {responseCards.map((card) => (
                    <PlayingCard
                      key={card.id}
                      card={card}
                      language={language}
                      size="hand"
                      highlighted
                      onClick={() => {
                        const response = responseForCard(card);
                        if (response) api.send({ type: 'respond', response, cardId: card.id });
                      }}
                    />
                  ))}
                </div>
              ) : (
                <p className="bang-response-empty">{t('noDefenseCard')}</p>
              )}

              <div className="bang-response-actions">
                {view.legal.respond.includes('barrel') && (
                  <button
                    type="button"
                    className="btn-brass"
                    onClick={() => api.send({ type: 'respond', response: 'barrel' })}
                  >
                    {t('barrel')}
                  </button>
                )}
                {view.legal.respond.includes('takeHit') && (
                  <button
                    type="button"
                    className="bang-response-damage"
                    onClick={() => api.send({ type: 'respond', response: 'takeHit' })}
                  >
                    {t('takeDamage')}
                  </button>
                )}
              </div>
            </section>
          )}
          {!responding && (
            <section className="bang-phase-context" role="status">
              {phasePrompt}
            </section>
          )}
          <section className="panel rail-panel bang-hand-panel">
            <h2>{t('hand')}</h2>
            <div className="bang-hand">
              {hand.map((card: Card) => {
                const response = responseForCard(card);
                const normalLegal = view.legal.playCards.includes(card.id) || view.legal.discardCards.includes(card.id);
                return (
                  <PlayingCard
                    key={card.id}
                    card={card}
                    language={language}
                    size="hand"
                    selected={selectedCard === card.id}
                    highlighted={response !== null}
                    disabled={responding ? response === null : !normalLegal}
                    onClick={() => {
                      if (response) {
                        api.send({ type: 'respond', response, cardId: card.id });
                      } else {
                        setSelectedCard(card.id);
                      }
                    }}
                  />
                );
              })}
            </div>
          </section>
          <section className="panel rail-panel bang-actions-panel">
            <h2>{t('actions')}</h2>
            {view.legal.chooseDraw.length > 0 && (
              <div className="bang-target-grid">
                {view.legal.chooseDraw.map((source) => (
                  <button
                    key={source}
                    type="button"
                    className="btn-wood"
                    onClick={() => {
                      if (source === 'player') {
                        setTargetCardId('__jesse_player__');
                      } else {
                        api.send({ type: 'chooseDraw', source });
                      }
                    }}
                  >
                    {source === 'deck' && <BangIcon name="cards" label="" />}
                    {source === 'deck' ? t('draw') : source === 'discard' ? t('discard') : t('chooseTarget')}
                  </button>
                ))}
              </div>
            )}
            {view.legal.chooseDrawCheck.length > 0 && (
              <div className="bang-choice-grid">
                {view.drawChoiceCards.map((card) => (
                  <PlayingCard
                    key={card.id}
                    card={card}
                    language={language}
                    size="choice"
                    onClick={() => api.send({ type: 'chooseDrawCheck', cardId: card.id })}
                  />
                ))}
              </div>
            )}
            {view.legal.chooseKit.length > 0 && (
              <div className="bang-choice-grid">
                {view.legal.chooseKit.map((cardId) => {
                  const card = view.kitCarlsonCards.find((candidate) => candidate.id === cardId);
                  return card ? (
                    <PlayingCard
                      key={cardId}
                      card={card}
                      language={language}
                      size="choice"
                      onClick={() => api.send({ type: 'chooseKit', cardId })}
                    />
                  ) : null;
                })}
              </div>
            )}
            {view.legal.draftCards.length > 0 && (
              <div className="bang-choice-grid">
                {view.legal.draftCards.map((cardId) => {
                  const card = view.generalStoreCards.find((candidate) => candidate.id === cardId);
                  return card ? (
                    <PlayingCard
                      key={cardId}
                      card={card}
                      language={language}
                      size="choice"
                      onClick={() => api.send({ type: 'draftCard', cardId })}
                    />
                  ) : null;
                })}
              </div>
            )}
            {view.legal.useAbility && (
              <button type="button" className="btn-wood w-full" onClick={() => api.send({ type: 'useAbility' })}>
                {t('useAbility')}
              </button>
            )}
            {view.legal.startTurn && (
              <button type="button" className="btn-brass w-full" onClick={() => api.send({ type: 'startTurn' })}>{t('startTurn')}</button>
            )}
            {view.legal.endTurn && (
              <button type="button" className="btn-wood w-full" onClick={() => api.send({ type: 'endTurn' })}>{t('endTurn')}</button>
            )}
            {selectedCard && (view.legal.playCards.includes(selectedCard) || view.legal.discardCards.includes(selectedCard)) && (
              <button
                type="button"
                className="btn-brass w-full"
                onClick={() => view.legal.discardCards.includes(selectedCard)
                  ? api.send({ type: 'discardCard', cardId: selectedCard })
                  : playCard(selectedCard)}
              >
                {view.legal.discardCards.includes(selectedCard) ? t('chooseCard') : t('playCard')}
              </button>
            )}
            {view.legal.respond.length > 0 && (
              <div className="bang-response">
                {[...view.legal.respond].sort((a, b) => a === 'takeHit' ? 1 : b === 'takeHit' ? -1 : 0).map((response) => (
                  <button
                    key={response}
                    type="button"
                    className={`btn-wood ${response === 'takeHit' ? 'bang-response-secondary' : 'bang-response-primary'}`}
                    onClick={() => {
                      if (response === 'takeHit') api.send({ type: 'respond', response });
                      else {
                        const effect = response === 'missed' ? 'missed' : 'bang';
                        const card = hand.find((entry) => entry.effect === effect);
                        api.send({ type: 'respond', response, cardId: card?.id });
                      }
                    }}
                  >
                    {response === 'missed' || response === 'barrel'
                      ? <BangIcon name="shield" label={response === 'missed' ? t('defenseMissed') : t('defenseBarrel')} />
                      : response === 'bang'
                        ? <BangIcon name="attack" label={t('pendingAttack')} />
                        : null}
                    {response === 'missed' ? t('missed') : response === 'barrel' ? t('barrel') : response === 'bang' ? t('bang') : t('takeHit')}
                  </button>
                ))}
              </div>
            )}
          </section>
        </aside>}
      </main>

      {inspectedPlayer?.character && (
        <Dialog title={inspectedPlayer.name} onClose={() => setInspectedPlayerId(null)}>
          <div className="bang-player-inspection">
            <CharacterCard
              name={inspectedPlayer.character}
              hpMod={inspectedPlayer.character === 'Paul Regret' || inspectedPlayer.character === 'El Gringo' ? -1 : 0}
              sheriffBonus={inspectedPlayer.role === 'Sheriff' ? 1 : 0}
              language={language}
              size="inspect"
            />
            {inspectedPlayer.role && <RoleCard role={inspectedPlayer.role} language={language} />}
            <button type="button" className="btn-wood" onClick={() => setInspectedPlayerId(null)}>{t('close')}</button>
          </div>
        </Dialog>
      )}

      {targetCardId && (
        <Dialog title={t('chooseTarget')} onClose={() => setTargetCardId(null)}>
          <div>
            {targetCardId !== '__jesse_player__' && (
              <div className="bang-target-context" role="status">
                <BangIcon name="attack" label={t('chooseTarget')} />
                <span>
                  {t('attackTargetContext', {
                    card: targetCard ? cardName(targetCard.name, language) : t('chooseCard'),
                  })}
                </span>
              </div>
            )}
            <div className="bang-target-grid">
              {targetCardId === '__jesse_player__'
                ? view.players
                    .filter((player) => view.legal.chooseDrawPlayerIds.includes(player.id))
                    .map((player) => (
                      <button
                        key={player.id}
                        type="button"
                        className="btn-wood"
                        onClick={() => {
                          api.send({ type: 'chooseDraw', source: 'player', targetId: player.id });
                          setTargetCardId(null);
                        }}
                      >
                        <BangIcon name="vision" label="" />
                        {player.name}
                      </button>
                    ))
                : view.legal.targets.find((option) => option.cardId === targetCardId)?.playerIds.map((playerId) => {
                    const player = view.players.find((candidate) => candidate.id === playerId);
                    return (
                      <button
                        key={playerId}
                        type="button"
                        className="btn-wood"
                        onClick={() => {
                          api.send({ type: 'playCard', cardId: targetCardId, targetId: playerId });
                          setTargetCardId(null);
                        }}
                      >
                        <BangIcon name="vision" label="" />
                        {player?.name ?? t('playerFallback')}
                        {player && (view.distances[player.id] ?? 999) < 999 && (
                          <small>{t('distance')}: {view.distances[player.id]}</small>
                        )}
                      </button>
                    );
                  })}
            </div>
            <button type="button" className="btn-wood" onClick={() => setTargetCardId(null)}>{t('cancel')}</button>
          </div>
        </Dialog>
      )}

      {showResult && view.phase === 'finished' && (
        <Dialog title={t('result')} onClose={() => setShowResult(false)}>
          <div>
            <p>{t('winningSide')}: {view.winners.map((playerId) => view.players.find((player) => player.id === playerId)?.name).filter(Boolean).join(', ')}</p>
            <button type="button" className="btn-wood" onClick={() => setShowResult(false)}>{t('close')}</button>
          </div>
        </Dialog>
      )}

      {api.error && (
        <div className="bang-error" role="alert">
          <span>{translateServerMessage(api.error, language)}</span>
          <button type="button" onClick={api.dismissError} aria-label={t('close')}>{t('close')}</button>
        </div>
      )}

      {(showLog || showHelp) && (
        <div className="bang-dialog-backdrop" role="presentation" onClick={() => { setShowLog(false); setShowHelp(false); }}>
          <section className="bang-dialog panel" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <h2>{showLog ? t('eventLog') : t('help')}</h2>
            {showLog
              ? view.eventLog.length
                ? <ol>{[...view.eventLog].reverse().map((event, index) => <li key={index}>{event.kind} · turn {event.turn}</li>)}</ol>
                : <p>{t('noEvents')}</p>
              : <p>{t('helpText')}</p>}
            <button type="button" className="btn-wood" onClick={() => { setShowLog(false); setShowHelp(false); }}>{t('close')}</button>
          </section>
        </div>
      )}
    </div>
  );
}

function tableWeaponRange(cards: Card[]): number {
  const ranges = cards
    .filter((card) => card.effect === 'weapon')
    .map((card) => card.range ?? 1);
  return Math.max(1, ...ranges);
}

function tableScopeModifier(player: { character: CharacterName | null; table: Card[] }): number {
  return player.table.filter((card) => card.effect === 'scope').length
    + (player.character === 'Rose Doolan' ? 1 : 0);
}

function TableCardBadge({
  card,
  language,
}: {
  card: Card;
  language: 'en' | 'vi';
}) {
  return <PlayingCard card={card} language={language} size="table" />;
}
