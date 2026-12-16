import type { Project } from '../data/content-loader';
import { paused } from '../controls';

export function command(text: string) {
  switch (text.trim().toLowerCase()) {
    case 'yuumi':
      return '=^._.^=';
    case 'sudo':
      return 'Yuumi has root. You do not.';
    default:
      return '';
  }
}

export class ComputerPanel {
  private panel?: HTMLDialogElement;
  private timers: number[] = [];
  private onClose?: () => void;
  private projects: Project[] = [];
  get isOpen() {
    return !!this.panel;
  }

  show(projects: Project[], onClose?: () => void) {
    if (this.panel) return;
    this.onClose = onClose;
    this.projects = projects;
    const panel = (this.panel = document.createElement('dialog'));
    panel.id = 'computer-panel';
    panel.setAttribute('aria-label', 'Project terminal');
    panel.innerHTML = `<div class="window ink l"><div class="l">
      <header class="bar">zerosicx_terminal<button type="button" aria-label="Close">×</button></header>
      <div id="terminal-body"></div>
      <form><label>&gt; <input aria-label="Terminal command" autocomplete="off" spellcheck="false"></label><output></output></form>
    </div></div>`;
    document.getElementById('app')!.append(panel);
    const input = panel.querySelector('input')!;
    const output = panel.querySelector('output')!;
    panel.querySelector('form')!.onsubmit = (e) => {
      e.preventDefault();
      output.textContent = command(input.value);
      input.value = '';
    };
    input.oninput = () => {
      output.textContent = command(input.value);
    };
    panel.querySelector('button')!.onclick = () => this.hide();
    panel.onclick = (e) => {
      if (e.target === panel) this.hide();
    };
    panel.oncancel = (e) => {
      e.preventDefault();
      this.hide();
    };
    panel.onkeydown = (e) => {
      if (['Escape', 'b', 'B', 'x', 'X'].includes(e.key)) {
        e.preventDefault();
        this.hide();
      }
    };
    panel.showModal();
    if (!matchMedia('(pointer: coarse)').matches) input.focus();
    this.list();
  }

  hide() {
    this.cancel();
    this.panel?.close();
    this.panel?.remove();
    this.panel = undefined;
    this.onClose?.();
    this.onClose = undefined;
  }

  private cancel() {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
  }
  private list() {
    const body = this.panel!.querySelector('#terminal-body')!;
    body.replaceChildren();
    const lines: (string | Project)[] = [
      '> loading zerosicx...',
      '> projects directory found.',
      `> ${this.projects.length} project${this.projects.length === 1 ? '' : 's'} loaded.`,
      ...this.projects,
      '> press Esc or click outside to close.',
    ];
    lines.forEach((line, i) => {
      const draw = () => {
        if (typeof line === 'string') {
          const p = document.createElement('p');
          p.textContent = line;
          body.append(p);
        } else {
          const btn = document.createElement('button');
          btn.className = 'project-btn';
          btn.textContent = `[${line.slug}] — ${line.description.slice(0, 60)}${line.description.length > 60 ? '...' : ''} (${line.status})`;
          btn.onclick = () => this.detail(line);
          body.append(btn);
        }
      };
      if (paused()) draw();
      else this.timers.push(window.setTimeout(draw, (i + 1) * 120));
    });
  }

  private detail(project: Project) {
    this.cancel();
    const body = this.panel!.querySelector('#terminal-body')!;
    body.innerHTML = '<button type="button">← back</button><h3></h3><p></p><article></article>';
    const back = body.querySelector('button')!;
    back.onclick = () => this.list();
    body.querySelector('h3')!.textContent = project.title;
    body.querySelector('p')!.textContent =
      `${project.dateStart} — ${project.dateEnd}  ${project.tags.map((t) => '#' + t).join(' ')}`;
    body.querySelector('article')!.innerHTML = project.body;
    back.focus();
  }
}
