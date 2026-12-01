import { useGame } from './net/useGame';
import { LanguageProvider } from './i18n';
import { Entrance } from './ui/Entrance';
import { Game } from './ui/Game';
import { Lobby } from './ui/Lobby';

function LoveLetterApp() {
  const api = useGame();
  if (!api.room) return <Entrance api={api} />;
  if (!api.room.started || !api.view) return <Lobby api={api} />;
  return <Game api={api} />;
}

export default function App() {
  return (
    <LanguageProvider>
      <LoveLetterApp />
    </LanguageProvider>
  );
}
