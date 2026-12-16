import { discover } from '../data/discoveries';
import { paused } from '../controls';
import { isTouchDevice } from './Gamepad';

/** Who's talking: the name above the text and the sprite beside the box. */
export type Speaker = { name: string; portrait: string };

/** Portraits are front-facing sprites cropped by `npm run sprites`. */
export const SPEAKERS = {
  hannah: { name: 'Hannah', portrait: '/assets/sprites/sakura/host-portrait.png' },
  mitchy: { name: 'Mitchy', portrait: '/assets/sprites/sakura/mitchy-portrait.png' },
  yuumi: { name: 'Yuumi', portrait: '/assets/pages/yuumi.png' },
} satisfies Record<string, Speaker>;

// Fetched with the game so the first line never waits on one, and exported so they stay in memory.
export const portraits = Object.values(SPEAKERS).map(({ portrait }) => Object.assign(new Image(), { src: portrait }));

/**
 * DialogueSystem
 * Manages the Pokemon-style dialogue box rendered as an HTML overlay
 * (positioned over the Phaser canvas). Styled with Tailwind CSS.
 */
export class DialogueSystem {
  private wrapper: HTMLElement | null = null;
  private textEl: HTMLElement | null = null;
  private nameEl: HTMLElement | null = null;
  private portraitEl: HTMLImageElement | null = null;
  private currentText = '';
  private typingInterval: ReturnType<typeof setInterval> | null = null;
  private _isTyping = false;

  show(text: string, speaker: Speaker = SPEAKERS.hannah) {
    if (!this.wrapper) this.createBox();
    this.clearTyping();
    if (this.nameEl) this.nameEl.textContent = speaker.name;
    if (this.portraitEl && !this.portraitEl.src.endsWith(speaker.portrait)) {
      this.portraitEl.alt = speaker.name;
      this.portraitEl.src = speaker.portrait;
    }

    this.currentText = text;
    this._isTyping = true;
    if (this.textEl) this.textEl.textContent = '';

    this.wrapper!.querySelector('[role=status]')!.textContent = speaker.name + '. ' + text;
    if (paused()) return this.skipTyping();
    let i = 0;
    this.typingInterval = setInterval(() => {
      if (!this.textEl || document.hidden) return;
      if (paused()) return this.skipTyping();
      this.textEl.textContent += text[i];
      i++;
      if (i >= text.length) {
        this._isTyping = false;
        this.clearTyping();
      }
    }, 28);
  }

  skipTyping() {
    if (!this._isTyping) return;
    this.clearTyping();
    if (this.textEl) this.textEl.textContent = this.currentText;
    this._isTyping = false;
  }

  hide() {
    this.clearTyping();
    this.wrapper?.remove();
    this.wrapper = null;
    this.textEl = null;
    this.nameEl = null;
    this.portraitEl = null;
  }

  isTyping(): boolean {
    return this._isTyping;
  }

  // ── Private ──────────────────────────────────────────────────────────────────

  private createBox() {
    // Inside #screen: on phones the CSS docks it to the bottom of the game
    // screen; on desktop it stays fixed to the bottom of the window.
    const app = document.getElementById('screen') ?? document.getElementById('app');
    if (!app) return;

    this.wrapper = document.createElement('div');
    this.wrapper.id = 'dialogue-box';
    this.wrapper.className = 'speech ink l';
    this.wrapper.innerHTML = `<div class="l"><img width="105" height="114" alt=""><div>
      <strong></strong><p aria-hidden="true"></p><span class="sr-only" role="status"></span>
      <small>${isTouchDevice() ? '▼ A to continue · B to leave' : '▼ SPACE to continue · ESC to leave'}</small></div></div>`;
    this.nameEl = this.wrapper.querySelector('strong');
    this.textEl = this.wrapper.querySelector('p');
    this.portraitEl = this.wrapper.querySelector('img');
    if (document.body.classList.contains('in-room') && discover('').complete) {
      const progress = document.createElement('small');
      progress.className = 'completion';
      progress.textContent = '9 of 9 found';
      this.wrapper.querySelector('.l>div')!.append(progress);
    }
    app.appendChild(this.wrapper);
  }

  private clearTyping() {
    if (this.typingInterval !== null) {
      clearInterval(this.typingInterval);
      this.typingInterval = null;
    }
  }
}
