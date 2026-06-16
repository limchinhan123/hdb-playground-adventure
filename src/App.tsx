import { lazy, Suspense } from 'react';
import { GameProvider } from './game/GameState';
import { Hud } from './game/Hud';

const PlaygroundGame = lazy(() => import('./game/PlaygroundGame'));

export function App() {
  return (
    <GameProvider>
      <main className="game-shell">
        <Suspense fallback={<div className="game-loading">Opening the playground...</div>}>
          <PlaygroundGame />
        </Suspense>
        <Hud />
      </main>
    </GameProvider>
  );
}
