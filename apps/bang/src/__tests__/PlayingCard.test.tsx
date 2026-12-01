import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CharacterCard, PlayingCard, RoleCard } from '../ui/PlayingCard';

describe('Bang semantic card faces', () => {
  it('renders the localized title, rank, suit and range', () => {
    const markup = renderToStaticMarkup(
      <PlayingCard
        card={{
          id: 'card-1',
          name: 'Schofield',
          type: 'Equipment',
          effect: 'weapon',
          suit: 'clubs',
          value: 11,
          range: 2,
        }}
        language="vi"
        size="choice"
      />,
    );

    expect(markup).toContain('Schofield');
    expect(markup).toContain('J');
    expect(markup).toContain('♣');
    expect(markup).toContain('2');
    expect(markup).toContain('J♣');
  });

  it('renders character HP, including the Sheriff bonus', () => {
    const markup = renderToStaticMarkup(
      <CharacterCard
        name="Paul Regret"
        hpMod={-1}
        sheriffBonus={1}
        language="en"
        size="draft"
      />,
    );

    expect(markup).toContain('Paul Regret');
    expect(markup).toContain('4 HP');
  });

  it('renders compact seat and full inspection character variants', () => {
    const seat = renderToStaticMarkup(
      <CharacterCard
        name="Bart Cassidy"
        hpMod={0}
        language="en"
        size="seat"
      />,
    );
    const inspection = renderToStaticMarkup(
      <CharacterCard
        name="Bart Cassidy"
        hpMod={0}
        language="en"
        size="inspect"
      />,
    );

    expect(seat).toContain('size-seat');
    expect(inspection).toContain('size-inspect');
    expect(inspection).toContain('Draw a card when hit.');
  });

  it('marks a card as a legal response highlight', () => {
    const markup = renderToStaticMarkup(
      <PlayingCard
        card={{
          id: 'missed-1',
          name: 'Missed!',
          type: 'Action',
          effect: 'missed',
          suit: 'spades',
          value: 2,
        }}
        language="en"
        highlighted
      />,
    );

    expect(markup).toContain('is-highlighted');
  });

  it('renders a localized role objective', () => {
    const markup = renderToStaticMarkup(
      <RoleCard role="Renegade" language="vi" />,
    );

    expect(markup).toContain('Kẻ phản bội');
    expect(markup).toContain('Trở thành người sống sót cuối cùng');
  });
});
