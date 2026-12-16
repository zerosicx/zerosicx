import { compose } from './theme';

export function preference(key: string, value?: string) {
  try {
    if (value !== undefined) localStorage.setItem('zerosicx_' + key, value);
    return localStorage.getItem('zerosicx_' + key);
  } catch {
    return null;
  }
}

// Start and end frequency, duration in seconds, gain before the master fader.
const cues = {
  select: [740, 985, 0.06, 0.019],
  press: [360, 240, 0.075, 0.032],
  page: [280, 610, 0.125, 0.018],
  letter: [525, 1050, 0.16, 0.024],
  door: [247, 370, 0.18, 0.027],
  step: [113, 80, 0.05, 0.022],
  purr: [66, 49, 0.52, 0.043],
  bell: [1244, 1244, 0.29, 0.03],
};
type Cue = keyof typeof cues;
let play: ((cue: Cue) => void) | undefined;
export function sound(cue: Cue) {
  play?.(cue);
}

let rebind: (() => void) | undefined;
export function mountMusic() {
  if (rebind) return rebind();
  let button = document.querySelector<HTMLButtonElement>('[data-music]')!;
  let enabled = preference('music') === 'on';
  let context: AudioContext | undefined;
  let gain: GainNode;
  let source: AudioBufferSourceNode;
  let startedAt = 0;
  let suspendTimer = 0;
  let away = false;
  const wanted = () => enabled && !document.hidden && !away;

  let until = 0;
  play = (cue) => {
    if (!wanted() || context?.state !== 'running' || !context.createOscillator) return;
    const now = context.currentTime;
    if (now < until && (cue === 'select' || cue === 'step')) return;
    const [start, end, length, level] = cues[cue];
    until = now + Math.max(0.125, length);
    const wave = context.createOscillator(),
      envelope = context.createGain();
    wave.type = cue === 'bell' ? 'sine' : 'triangle';
    wave.frequency.setValueAtTime(start, now);
    wave.frequency.linearRampToValueAtTime(end, now + length);
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(level, now + 0.009);
    if (cue === 'purr')
      for (let i = 1; i <= 18; i++)
        envelope.gain.linearRampToValueAtTime(i % 2 ? level * 0.25 : level, now + i * 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + length);
    wave.connect(envelope).connect(gain);
    wave.start(now);
    wave.stop(now + length);
  };

  function render() {
    const playing = wanted() && context?.state === 'running';
    button.setAttribute('aria-pressed', String(playing));
    button.querySelector('.face span')!.textContent = playing ? 'Music on' : 'Music off';
    button.title = enabled && !playing ? 'Tap to resume music' : '';
  }

  function start() {
    if (!wanted() || !window.AudioContext) return;
    clearTimeout(suspendTimer);
    if (!context) {
      context = new AudioContext();
      context.onstatechange = render;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1450;
      filter.Q.value = 0.45;
      gain = context.createGain();
      gain.gain.value = 0;
      source = context.createBufferSource();
      source.buffer = compose(context);
      source.loop = true;
      source.connect(filter).connect(gain).connect(context.destination);
      const offset = Math.max(0, Number(preference('position')) || 0) % source.buffer.duration;
      startedAt = context.currentTime - offset;
      source.start(0, offset);
    }
    gain.gain.setTargetAtTime(0.36, context.currentTime, 0.065);
    // Autoplay may leave resume() pending until a trusted input event.
    void context.resume().then(render, render);
    render();
  }

  function pause() {
    if (context && source) {
      preference('position', String((context.currentTime - startedAt) % source.buffer!.duration));
      gain.gain.setTargetAtTime(0, context.currentTime, 0.015);
      clearTimeout(suspendTimer);
      suspendTimer = window.setTimeout(() => {
        if (!wanted()) void context?.suspend();
      }, 95);
    }
    render();
  }

  function retry(event: Event) {
    if (!button.contains(event.target as Node) && wanted() && context?.state !== 'running') start();
  }
  rebind = () => {
    button = document.querySelector<HTMLButtonElement>('[data-music]')!;
    button.addEventListener('pointerdown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      enabled = button.getAttribute('aria-pressed') !== 'true';
      preference('music', enabled ? 'on' : 'off');
      if (enabled) start();
      else pause();
    });
    render();
  };
  rebind();
  document.addEventListener('pointerdown', retry, true);
  document.addEventListener('pointerup', retry, true);
  document.addEventListener('keydown', retry, true);
  document.addEventListener('visibilitychange', () => (wanted() ? start() : pause()));
  window.addEventListener('pagehide', () => {
    away = true;
    pause();
    // A cached document can return after the visitor has heard another verse.
    // End this source on the audio clock and reload the latest offset on return.
    if (context) {
      const previous = context;
      clearTimeout(suspendTimer);
      previous.onstatechange = null;
      source.onended = () => {
        void previous.close();
      };
      if (previous.state === 'running') source.stop(previous.currentTime + 0.095);
      else void previous.close();
      context = undefined;
    }
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    away = false;
    enabled = preference('music') === 'on';
    if (wanted()) start();
    else pause();
  });
  if (!window.AudioContext) {
    button.disabled = true;
    button.querySelector('.face span')!.textContent = 'Audio unavailable';
  }
  start();
}
