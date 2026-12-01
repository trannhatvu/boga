import { useGame } from './net/useGame';
import { LanguageProvider } from './i18n';
import { Entrance } from './ui/Entrance';
import { Lobby } from './ui/Lobby';
import { Game } from './ui/Game';

function BangApp() {
  const api = useGame();
  if (!api.room) return <Entrance api={api} />;
  if (!api.room.started || !api.view) return <Lobby api={api} />;
  return <Game api={api} />;
}

export default function App() {
  return (
    <LanguageProvider>
      <BangApp />
    </LanguageProvider>
  );
}
