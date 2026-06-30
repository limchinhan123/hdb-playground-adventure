import { useEffect, useRef } from 'react';
import { useGameState } from './GameState';

const MELODY = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46];
const BASS = [261.63, 329.63, 392, 329.63];

function makeContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  return new AudioContextClass();
}

function tone(
  context: AudioContext,
  frequency: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
  when = context.currentTime,
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(volume, when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(when);
  oscillator.stop(when + duration + 0.04);
}

function bell(context: AudioContext, frequency = 880) {
  tone(context, frequency, 0.16, 0.025, 'sine');
  tone(context, frequency * 1.5, 0.12, 0.012, 'triangle', context.currentTime + 0.025);
}

function sparkle(context: AudioContext) {
  bell(context, 880);
  bell(context, 1174.66);
  tone(context, 1567.98, 0.18, 0.01, 'sine', context.currentTime + 0.08);
}

function softStep(context: AudioContext) {
  tone(context, 220, 0.055, 0.01, 'triangle');
}

function jump(context: AudioContext) {
  tone(context, 392, 0.08, 0.018, 'triangle');
  tone(context, 659.25, 0.13, 0.018, 'sine', context.currentTime + 0.04);
}

function whoosh(context: AudioContext) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = 'sawtooth';
  oscillator.frequency.setValueAtTime(540, now);
  oscillator.frequency.exponentialRampToValueAtTime(180, now + 0.35);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.018, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.42);
}

function fanfare(context: AudioContext) {
  [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
    tone(context, note, 0.14, 0.018, 'triangle', context.currentTime + index * 0.075);
  });
}

function soundForStatus(status: string, hasUnlock: boolean) {
  const normalized = status.toLowerCase();
  if (hasUnlock || normalized.includes('collected') || normalized.includes('found')) return 'sparkle';
  if (normalized.includes('jump')) return 'jump';
  if (normalized.includes('slide') || normalized.includes('ride') || normalized.includes('swim')) return 'whoosh';
  if (normalized.includes('placed') || normalized.includes('decorated') || normalized.includes('rotated')) return 'build';
  if (normalized.includes('playing as')) return 'switch';
  if (normalized.includes('finished') || normalized.includes('ready') || normalized.includes('welcomed')) return 'fanfare';
  return 'step';
}

function playCue(context: AudioContext, cue: ReturnType<typeof soundForStatus>) {
  switch (cue) {
    case 'sparkle':
      sparkle(context);
      break;
    case 'jump':
      jump(context);
      break;
    case 'whoosh':
      whoosh(context);
      break;
    case 'build':
      bell(context, 698.46);
      tone(context, 523.25, 0.1, 0.012, 'triangle', context.currentTime + 0.07);
      break;
    case 'switch':
      bell(context, 659.25);
      bell(context, 783.99);
      break;
    case 'fanfare':
      fanfare(context);
      break;
    default:
      softStep(context);
  }
}

export function AudioDirector() {
  const { state } = useGameState();
  const context = useRef<AudioContext | null>(null);
  const melodyStep = useRef(0);
  const priorStatus = useRef(state.status);

  useEffect(() => {
    const activate = () => {
      context.current ??= makeContext();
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
    playCue(context.current, soundForStatus(state.status, Boolean(state.lastUnlock)));
    priorStatus.current = state.status;
  }, [state.lastUnlock, state.settings.muted, state.status]);

  useEffect(() => {
    const activeContext = context.current;
    if (!activeContext || state.settings.muted) return;

    const playMelodyStep = () => {
      const currentContext = context.current;
      if (!currentContext || state.settings.muted) return;
      const step = melodyStep.current;
      const note = MELODY[step % MELODY.length];
      const bass = BASS[Math.floor(step / 2) % BASS.length];
      tone(currentContext, note, 0.42, 0.007, 'sine');
      tone(currentContext, bass, 0.5, 0.004, 'triangle');
      melodyStep.current = step + 1;
    };

    playMelodyStep();
    const timer = window.setInterval(playMelodyStep, 1850);
    return () => window.clearInterval(timer);
  }, [state.settings.muted]);

  return null;
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
