import { useGame } from './net/useGame';
import { Entrance } from './ui/Entrance';
import { Game } from './ui/Game';
import { Lobby } from './ui/Lobby';

export default function App() {
  const api = useGame();

  if (!api.room) return <Entrance api={api} />;
  if (!api.room.started || !api.view) return <Lobby api={api} />;
  return <Game api={api} />;
}
