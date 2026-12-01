import { Component, Suspense, lazy, useState, type ReactNode } from 'react';
import { Board, type BoardProps } from '../board/Board';

const Board3D = lazy(() => import('./Board3D'));

const PREF_KEY = 'rails.board';

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/** 2D is the default; 3D only when the player has chosen it. */
function loadPref(): '2d' | '3d' {
  try {
    return localStorage.getItem(PREF_KEY) === '3d' ? '3d' : '2d';
  } catch {
    return '2d';
  }
}

/** If the 3D board throws (lost context, driver bug), show the 2D one instead of a blank stage. */
class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Whether to show the 3D board, and a way to switch. */
export function useBoardMode() {
  const [webgl] = useState(hasWebGL);
  const [mode, setMode] = useState(loadPref);
  const toggle = () => {
    const next = mode === '3d' ? '2d' : '3d';
    setMode(next);
    try {
      localStorage.setItem(PREF_KEY, next);
    } catch {
      // Storage refused; the choice just won't survive a reload.
    }
  };
  return { is3d: webgl && mode === '3d', canToggle: webgl, toggle };
}

export function BoardView({ is3d, ...props }: BoardProps & { is3d: boolean }) {
  const flat = <Board {...props} />;
  if (!is3d) return flat;
  return (
    <Fallback fallback={flat}>
      <Suspense fallback={flat}>
        <Board3D {...props} />
      </Suspense>
    </Fallback>
  );
}
