import { useEffect, useMemo, useState, type PointerEvent } from 'react';
import { BUILD_ORDER, BUILD_PIECES, CHARACTER_SPECS, resetRuntimeCharacters } from './runtime';
import { CONTROL_LABELS, QUEST_LABELS, formatKey, useGameState } from './GameState';
import type { BuildPieceId, ControlSlot } from './types';

const activityQuests = ['slide', 'net', 'builder'] as const;
const stickerTotal = 80;

const pieceUnlocks: Record<BuildPieceId, string> = {
  cube: 'Jump, then collect Slide Star for more cubes.',
  ramp: 'Climb the wall to unlock ramps.',
  bridge: 'Climb the tower ladder to unlock bridges.',
  fence: 'Collect Swing Star to unlock fences.',
  arch: 'Climb the rope net to unlock Arch.',
  flower: 'Crawl the tunnel or collect Garden Star.',
  star: 'Play on the slide to unlock stars.',
  flag: 'Play the swing or collect Walkway Star.',
};

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className="side-button" type="button" aria-label={label} onClick={onClick}>
      <span>{children}</span>
      <strong>{label}</strong>
    </button>
  );
}

function ParentSettings() {
  const { state, dispatch } = useGameState();
  const [capturing, setCapturing] = useState<ControlSlot | null>(null);

  const resetAdventure = () => {
    resetRuntimeCharacters();
    dispatch({ type: 'reset-trail' });
  };

  useEffect(() => {
    if (!capturing) return;
    const capture = (event: KeyboardEvent) => {
      event.preventDefault();
      if (event.code === 'Escape') {
        setCapturing(null);
        return;
      }
      dispatch({ type: 'remap', slot: capturing, key: event.code });
      setCapturing(null);
    };
    window.addEventListener('keydown', capture, { capture: true });
    return () => window.removeEventListener('keydown', capture, { capture: true });
  }, [capturing, dispatch]);

  if (!state.panelOpen) return null;
  return (
    <div className="settings-backdrop">
      <section className="settings-panel" aria-label="Parent settings">
        <button className="settings-close" type="button" aria-label="Close parent settings" onClick={() => dispatch({ type: 'toggle-panel', open: false })}>x</button>
        <h2>Parent Settings</h2>
        <p>Choose keys that are easy for little hands. The game stays playable with only move, turn, action, and switch.</p>
        <div className="settings-shortcuts">
          <button className="text-button danger" type="button" onClick={resetAdventure}>Reset adventure</button>
          <span>Clears stickers, quests, stars, builds, and rewards. Controls stay saved.</span>
        </div>
        <div className="binding-list">
          {(Object.keys(CONTROL_LABELS) as ControlSlot[]).map((slot) => (
            <button
              key={slot}
              className={`binding-row ${capturing === slot ? 'capturing' : ''}`}
              type="button"
              onClick={() => setCapturing(slot)}
            >
              <span>{CONTROL_LABELS[slot]}</span>
              <kbd>{capturing === slot ? 'PRESS A KEY' : formatKey(state.settings.controls[slot])}</kbd>
            </button>
          ))}
        </div>
        <div className="setting-toggles">
          <label>
            <input type="checkbox" checked={!state.settings.muted} onChange={(event) => dispatch({ type: 'set-muted', muted: !event.target.checked })} />
            Music and sound effects
          </label>
          <label>
            <input type="checkbox" checked={state.settings.comfortCamera} onChange={(event) => dispatch({ type: 'set-comfort', enabled: event.target.checked })} />
            Gentle camera
          </label>
        </div>
        <div className="settings-actions">
          <button className="text-button" type="button" onClick={() => dispatch({ type: 'reset-bindings' })}>Reset controls</button>
          <button className="done-button" type="button" onClick={() => dispatch({ type: 'toggle-panel', open: false })}>Done</button>
        </div>
      </section>
    </div>
  );
}

function pieceIcon(pieceId: BuildPieceId) {
  switch (pieceId) {
    case 'cube':
      return '■';
    case 'ramp':
      return '▲';
    case 'bridge':
      return '▰';
    case 'fence':
      return '∏';
    case 'arch':
      return '∩';
    case 'flower':
      return '✿';
    case 'star':
      return '★';
    case 'flag':
      return '⚑';
    default:
      return '■';
  }
}

export function Hud() {
  const { state, dispatch } = useGameState();
  const [mapOpen, setMapOpen] = useState(false);
  const [stickersOpen, setStickersOpen] = useState(false);
  const [questsOpen, setQuestsOpen] = useState(false);
  const active = CHARACTER_SPECS[state.activeCharacterId];
  const activityCount = state.collected.filter((id) => id in QUEST_LABELS && id !== 'builder' && id !== 'collectStars').length;
  const placedBuilds = Object.values(state.placedBuilds).filter(Boolean);
  const uniquePieces = new Set(placedBuilds.map((build) => build?.pieceId).filter(Boolean)).size;
  const stickerProgress = Math.min(stickerTotal, activityCount + state.collectedStars.length + placedBuilds.length + uniquePieces + (state.collected.includes('builder') ? 1 : 0));
  const friendshipCount = state.friendship.completed.length;
  const petHeartCount = Object.values(state.friendship.petHearts).reduce((total, hearts) => total + hearts, 0);
  const totalStickerProgress = Math.min(stickerTotal, stickerProgress + friendshipCount + petHeartCount);
  const shoppingDone = state.friendship.completed.includes('pick-groceries') && state.friendship.completed.includes('pay-cashier');
  const foodDone = state.friendship.completed.includes('order-udon') && state.friendship.completed.includes('order-chicken-rice');
  const trayDone = state.friendship.completed.includes('clear-tray');
  const schoolDone = state.friendship.completed.includes('school-check-in') && state.friendship.completed.includes('classroom-story');
  const hollandDone = state.friendship.completed.includes('holland-sign');
  const gymnasticsProgress = Number(state.friendship.completed.includes('gym-warmup'))
    + Number(state.collected.includes('balanceBeam'))
    + Number(state.collected.includes('tumbleMat'))
    + Number(state.collected.includes('miniTrampoline'));
  const gymnasticsDone = gymnasticsProgress >= 4;
  const busProgress = Number(state.friendship.completed.includes('bus-safety')) + Number(state.collected.includes('busRide'));
  const busDone = busProgress >= 2;
  const greatWorldProgress = Number(state.friendship.completed.includes('great-world-welcome')) + Number(state.collected.includes('mallTrain'));
  const greatWorldDone = greatWorldProgress >= 2;
  const zooProgress = Number(state.friendship.completed.includes('meet-zoo-ranger'))
    + Number(state.friendship.completed.includes('watch-panda'))
    + Number(state.collected.includes('zooTrail'))
    + Number(state.collected.includes('tigerRide'));
  const zooDone = zooProgress >= 4;
  const poolProgress = Number(state.friendship.completed.includes('pool-rules')) + Number(state.collected.includes('swimPool'));
  const poolDone = poolProgress >= 2;
  const legoDone = state.friendship.completed.includes('lego-build');
  const stickerBreakdown = [
    { label: 'Play activities', count: activityCount, total: 15 },
    { label: 'Collect floating stars', count: state.collectedStars.length, total: 17 },
    { label: 'Place toy builds', count: placedBuilds.length, total: 17 },
    { label: 'Use different block types', count: uniquePieces, total: 8 },
    { label: 'First build badge', count: state.collected.includes('builder') ? 1 : 0, total: 1 },
    { label: 'Friendship errands', count: friendshipCount, total: 20 },
    { label: 'Pet hearts', count: petHeartCount, total: 2 },
  ];

  const questRows = useMemo(() => activityQuests.map((quest) => {
    if (quest === 'builder') {
      return {
        id: quest,
        icon: '▦',
        label: 'Build something fun',
        done: state.collected.includes('builder'),
      };
    }
    return {
      id: quest,
      icon: quest === 'slide' ? '▾' : '△',
      label: quest === 'slide' ? 'Play on the slide' : 'Climb the rope net',
      done: state.collected.includes(quest),
    };
  }), [state.collected]);
  const friendshipQuestDone = state.friendship.completed.length > 0;
  const allQuestRows = [
    ...questRows.map((row) => ({ ...row, total: 1, progress: row.done ? 1 : 0 })),
    { id: 'friendship', icon: '♡', label: 'Make a neighborhood friend', done: friendshipQuestDone, progress: friendshipQuestDone ? 1 : 0, total: 1 },
    {
      id: 'shopping',
      icon: '▣',
      label: 'Shop at Sheng Xiong',
      done: shoppingDone,
      progress: Number(state.friendship.completed.includes('pick-groceries')) + Number(state.friendship.completed.includes('pay-cashier')),
      total: 2,
    },
    {
      id: 'food',
      icon: '♨',
      label: "Eat Rae's favourites",
      done: foodDone,
      progress: Number(state.friendship.completed.includes('order-udon')) + Number(state.friendship.completed.includes('order-chicken-rice')),
      total: 2,
    },
    { id: 'tray', icon: '✓', label: 'Return the tray', done: trayDone, progress: trayDone ? 1 : 0, total: 1 },
    {
      id: 'school',
      icon: '✦',
      label: 'Visit Sparkle Tots',
      done: schoolDone,
      progress: Number(state.friendship.completed.includes('school-check-in')) + Number(state.friendship.completed.includes('classroom-story')),
      total: 2,
    },
    { id: 'holland', icon: '◆', label: 'Find Holland Village', done: hollandDone, progress: hollandDone ? 1 : 0, total: 1 },
    { id: 'gymnastics', icon: '★', label: 'Try gymnastics class', done: gymnasticsDone, progress: gymnasticsProgress, total: 4 },
    { id: 'bus', icon: '▰', label: 'Ride the moving bus', done: busDone, progress: busProgress, total: 2 },
    { id: 'great-world', icon: '○', label: 'Ride Great World train', done: greatWorldDone, progress: greatWorldProgress, total: 2 },
    { id: 'zoo', icon: '✿', label: 'Visit the zoo', done: zooDone, progress: zooProgress, total: 4 },
    { id: 'pool', icon: '≈', label: 'Swim at the pool', done: poolDone, progress: poolProgress, total: 2 },
    { id: 'lego', icon: '▧', label: 'Visit Lego shop', done: legoDone, progress: legoDone ? 1 : 0, total: 1 },
  ];
  const completedQuestRows = allQuestRows.filter((row) => row.done).length;
  const nextQuest = allQuestRows.find((row) => !row.done) ?? allQuestRows[0];

  const triggerAction = () => {
    window.dispatchEvent(new Event('hdb-playground:use-action'));
  };

  const pressControl = (code: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  };

  const releaseControl = (code: string) => {
    window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  };

  const holdControl = (code: string) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      pressControl(code);
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      releaseControl(code);
    },
    onPointerCancel: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      releaseControl(code);
    },
    onLostPointerCapture: () => releaseControl(code),
  });

  const selectBuildPiece = (pieceId: BuildPieceId) => {
    const piece = BUILD_PIECES[pieceId];
    if (state.inventory[pieceId] <= 0) {
      dispatch({ type: 'set-status', status: pieceUnlocks[pieceId] });
      return;
    }
    dispatch({ type: 'select-piece', pieceId });
    dispatch({ type: 'set-status', status: `${piece.label} selected. Go to a glowing pad, then press the pink star.` });
  };

  return (
    <div className="hud">
      <button className="profile-card" type="button" aria-label="Open Sticker Book" onClick={() => setStickersOpen((open) => !open)}>
        <div className={`profile-avatar ${state.activeCharacterId}`}>{state.activeCharacterId === 'rae' ? 'R' : 'Z'}</div>
        <div className="profile-copy">
          <div>
            <strong>{active.displayName}</strong>
            <span className="heart">♥</span>
          </div>
          <div className="sticker-row">
            <span>Stickers</span>
            <strong>{totalStickerProgress} / {stickerTotal}</strong>
          </div>
          <div className="sticker-track"><i style={{ width: `${(totalStickerProgress / stickerTotal) * 100}%` }} /></div>
        </div>
      </button>

      <button className="menu-pill" type="button" aria-label="Open parent settings" onClick={() => dispatch({ type: 'toggle-panel', open: true })}>☰</button>

      <section className={`quest-card ${questsOpen ? 'open' : 'compact'}`} aria-label="Today's quests">
        <button className="quest-toggle" type="button" onClick={() => setQuestsOpen((open) => !open)}>
          <span>TODAY</span>
          <strong>{completedQuestRows} / {allQuestRows.length}</strong>
          <em>{questsOpen ? 'Hide' : nextQuest ? `Next: ${nextQuest.label}` : 'All done'}</em>
        </button>
        {questsOpen ? allQuestRows.map((quest) => (
          <div key={quest.id} className={`quest-row ${quest.done ? 'done' : ''}`}>
            <span>{quest.icon}</span>
            <p>{quest.label}</p>
            <strong>{quest.progress}/{quest.total}</strong>
          </div>
        )) : null}
      </section>

      <div className="side-stack">
        <IconButton label="BAG" onClick={() => dispatch({ type: 'cycle-piece' })}>▣</IconButton>
        <IconButton label="FRIENDS" onClick={() => dispatch({ type: 'switch-character' })}>☻</IconButton>
        <IconButton label="MAP" onClick={() => setMapOpen((open) => !open)}>⌖</IconButton>
      </div>

      {mapOpen ? (
        <section className="map-panel" aria-label="Adventure map">
          <button className="map-close" type="button" aria-label="Close map" onClick={() => setMapOpen(false)}>x</button>
          <h2>Adventure Map</h2>
          <p><strong>Pink star button</strong> = jump / use / interact. It does the same thing as <kbd>SPACE</kbd>.</p>
          <div className="map-progress">
            <span className={state.collected.includes('slide') ? 'done' : ''}>Slide</span>
            <span className={state.collected.includes('net') ? 'done' : ''}>Rope net unlocks Arch</span>
            <span className={state.collected.includes('builder') ? 'done' : ''}>Build on glowing pad</span>
            <span className={state.friendship.completed.length > 0 ? 'done' : ''}>Neighborhood Loop</span>
            <span className={shoppingDone ? 'done' : ''}>Sheng Xiong Mart</span>
            <span className={foodDone ? 'done' : ''}>Koufu Food Court</span>
            <span className={schoolDone ? 'done' : ''}>Sparkle Tots School</span>
            <span className={hollandDone ? 'done' : ''}>Holland Village</span>
            <span className={gymnasticsDone ? 'done' : ''}>Gymnastics School</span>
            <span className={busDone ? 'done' : ''}>Moving Bus</span>
            <span className={greatWorldDone ? 'done' : ''}>Great World Train</span>
            <span className={zooDone ? 'done' : ''}>Zoo</span>
            <span className={poolDone ? 'done' : ''}>Swimming Pool</span>
            <span className={legoDone ? 'done' : ''}>Lego Shop</span>
          </div>
          <ol>
            <li>Go to the rope net and press the pink star to unlock Arch.</li>
            <li>Tap the purple Arch block in the bottom bar when its count is above 0.</li>
            <li>Stand on a glowing build pad and press the pink star again to place it.</li>
            <li>Walk past the welcome path to meet neighbors and pets in the garden loop.</li>
            <li>Follow the widened path to Sheng Xiong, check the shopping list, then pay Cashier Lin.</li>
            <li>Go to Koufu for Rae's udon and chicken rice, then return the tray.</li>
            <li>Continue north to Rae's big Sparkle Tots school, check in with Teacher Siti, and join story time.</li>
            <li>Walk along the same path to Holland Village and find the landmark sign.</li>
            <li>Visit the gymnastics school next door: warm up, balance, tumble, and bounce safely.</li>
            <li>Follow the east road to the bus stop, ask the Bus Captain, then press the pink star to ride the moving bus.</li>
            <li>At Great World, find the mall train station and ride the train around its big circle.</li>
            <li>Keep walking to the zoo, meet the ranger, watch the panda, try the safari walk, and ride the safe tiger safari.</li>
            <li>At the swimming pool, listen to Pool Coach, then press the pink star to swim.</li>
            <li>Visit the Lego shop and build a colorful set with Lego Helper.</li>
          </ol>
          <button className="map-route-button" type="button" onClick={() => dispatch({ type: 'toggle-trail' })}>
            {state.trailEnabled ? 'Hide glowing guide rings' : 'Show glowing guide rings'}
          </button>
        </section>
      ) : null}

      {stickersOpen ? (
        <section className="sticker-panel" aria-label="Sticker book progress">
          <button className="map-close" type="button" aria-label="Close stickers" onClick={() => setStickersOpen(false)}>x</button>
          <h2>Sticker Book</h2>
          <p>Stickers are earned by doing activities, collecting floating stars, building on glowing pads, helping neighbors, and caring for pets.</p>
          <div className="sticker-breakdown">
            {stickerBreakdown.map((row) => (
              <div key={row.label}>
                <span>{row.label}</span>
                <strong>{Math.min(row.count, row.total)} / {row.total}</strong>
              </div>
            ))}
          </div>
          <button className="map-route-button" type="button" onClick={() => dispatch({ type: 'toggle-trail' })}>
            {state.trailEnabled ? 'Hide glowing guide rings' : 'Show glowing guide rings'}
          </button>
        </section>
      ) : null}

      <div className="virtual-stick" aria-label="Touch movement controls">
        <button className="stick-up" type="button" aria-label="Move forward" {...holdControl(state.settings.controls.forward)}>▲</button>
        <button className="stick-left" type="button" aria-label="Turn left" {...holdControl(state.settings.controls.turnLeft)}>◀</button>
        <span className="stick-center" aria-hidden="true" />
        <button className="stick-right" type="button" aria-label="Turn right" {...holdControl(state.settings.controls.turnRight)}>▶</button>
        <button className="stick-down" type="button" aria-label="Move backward" {...holdControl(state.settings.controls.backward)}>▼</button>
      </div>

      <div className="action-stack">
        <button className="jump-button" type="button" aria-label="Use action" onClick={triggerAction}>★</button>
        <button className="switch-button" type="button" aria-label="Switch Rae and Zoe" onClick={() => dispatch({ type: 'switch-character' })}>☻</button>
      </div>

      <div className="build-bar" aria-label="Build inventory">
        {BUILD_ORDER.map((pieceId) => {
          const piece = BUILD_PIECES[pieceId];
          return (
            <button
              key={pieceId}
              className={`build-slot ${state.selectedPiece === pieceId ? 'selected' : ''} ${state.inventory[pieceId] <= 0 ? 'locked' : ''}`}
              type="button"
              title={state.inventory[pieceId] > 0 ? piece.label : pieceUnlocks[pieceId]}
              onClick={() => selectBuildPiece(pieceId)}
            >
              <span style={{ background: piece.color }}>{pieceIcon(pieceId)}</span>
              <strong>{state.inventory[pieceId]}</strong>
            </button>
          );
        })}
      </div>

      <div className="interaction-prompt">
        <strong>{state.prompt}</strong>
        <span>{state.status}</span>
      </div>

      {state.lastUnlock ? <div className="unlock-toast">{state.lastUnlock}</div> : null}

      {totalStickerProgress >= stickerTotal ? (
        <div className="trail-complete">
          <strong>Playground complete!</strong>
          <span>All sticker goals are done.</span>
          <div>
            <button type="button" onClick={() => dispatch({ type: 'reset-trail' })}>Play again</button>
            <button type="button" onClick={() => dispatch({ type: 'toggle-trail' })}>Keep exploring</button>
          </div>
        </div>
      ) : null}

      <ParentSettings />
    </div>
  );
}
