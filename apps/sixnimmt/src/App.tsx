import { useGame } from './net/useGame';
import { useLayoutMode, useNeedsRotate } from './layout';
import { Entrance } from './ui/Entrance';
import { Game } from './ui/Game';
import { Lobby } from './ui/Lobby';
import { RotateGate } from './ui/RotateGate';

export default function App() {
  const api = useGame();
  useLayoutMode();
  const needsRotate = useNeedsRotate();

  let screen;
  if (!api.room) screen = <Entrance api={api} />;
  else if (!api.room.started || !api.view) screen = <Lobby api={api} />;
  else screen = <Game api={api} />;

  return (
    <>
      {screen}
      {needsRotate && api.room?.started && <RotateGate />}
    </>
  );
}
