import { useEffect, useRef } from 'react';
import { useGameState } from './GameState';

function chirp(context: AudioContext, frequency = 760, duration = 0.14, volume = 0.025) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.18, context.currentTime + duration);
  gain.gain.setValueAtTime(volume, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration);
}

export function AudioDirector() {
  const { state } = useGameState();
  const context = useRef<AudioContext | null>(null);
  const priorStatus = useRef(state.status);

  useEffect(() => {
    const activate = () => {
      context.current ??= new AudioContext();
      void context.current.resume();
    };
    window.addEventListener('keydown', activate, { once: true });
    window.addEventListener('pointerdown', activate, { once: true });
    return () => {
      window.removeEventListener('keydown', activate);
      window.removeEventListener('pointerdown', activate);
      void context.current?.close();
    };
  }, []);

  useEffect(() => {
    if (!context.current || state.settings.muted || state.status === priorStatus.current) return;
    chirp(context.current, state.lastUnlock ? 1040 : 760, 0.12, 0.02);
    priorStatus.current = state.status;
  }, [state.lastUnlock, state.settings.muted, state.status]);

  useEffect(() => {
    if (state.settings.muted) return;
    const timer = window.setInterval(() => {
      if (!context.current) return;
      chirp(context.current, 980 + Math.random() * 220, 0.09, 0.012);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [state.settings.muted]);

  return null;
}
