export function mountResources(signal: AbortSignal) {
  const desk = document.querySelector<HTMLElement>('.desk');
  if (!desk) return;
  const tabs = [...desk.querySelectorAll<HTMLButtonElement>('.tab')];
  const slots = [...desk.querySelectorAll<HTMLAnchorElement>('.slot')];
  if (!slots.length) return;
  const hollows = [...desk.querySelectorAll<HTMLElement>('.hollow')];
  const details = [...desk.querySelectorAll<HTMLElement>('.detail')];
  const inspector = desk.querySelector<HTMLElement>('.inspector')!;
  const dialog = desk.querySelector('dialog')!;
  const phone = matchMedia('(max-width:767px)');
  const cat = desk.querySelector('.yuumi')!;
  const status = desk.querySelector<HTMLElement>('[role=status]')!;
  let selected = slots.findIndex((a) => a.getAttribute('aria-current') === 'true');

  function choose(index: number, sheet: boolean, share = true) {
    selected = index;
    const slot = slots[index];
    slots.forEach((a, i) => {
      a.tabIndex = i === index ? 0 : -1;
      a.setAttribute('aria-current', String(i === index));
      details[i].hidden = i !== index;
    });
    if (share) {
      history.replaceState(history.state, '', slot.href);
      document.title = slot.querySelector('.caption')!.firstChild!.textContent + ' · zerosicx';
    }
    if (sheet && phone.matches) {
      dialog.append(inspector);
      dialog.setAttribute('aria-labelledby', details[index].querySelector('h2')!.id);
      dialog.showModal();
    }
  }
  function filter(tab: HTMLButtonElement, initial = false) {
    tabs.forEach((t) => {
      t.tabIndex = tab === t ? 0 : -1;
      t.setAttribute('aria-pressed', String(tab === t));
    });
    let count = 0;
    for (const slot of slots) {
      slot.hidden = !!tab.dataset.kind && slot.dataset.kind !== tab.dataset.kind;
      if (!slot.hidden) {
        count++;
        if (!initial && !document.documentElement.classList.contains('paused'))
          slot.animate?.(
            [
              { transform: 'translateY(-21px)', opacity: 0 },
              { transform: 'translateY(3px)', offset: 0.76 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 260, delay: (count - 1) * 40, easing: 'steps(6)', fill: 'backwards' },
          );
      }
    }
    hollows.forEach((h, i) => (h.hidden = count + i >= 8));
    status.textContent = count + (count === 1 ? ' resource' : ' resources');
    desk!.querySelector('.kind')!.textContent = tab.title;
    desk!.querySelector('.hint')!.textContent = tab.dataset.hint || '';
    choose(initial ? selected : slots.findIndex((a) => !a.hidden), false, !initial);
  }
  function arrows(els: HTMLElement[], action: (index: number) => void) {
    els.forEach(
      (el) =>
        (el.onkeydown = (e) => {
          const list = els.filter((item) => !item.hidden);
          const columns =
            phone.matches || els === tabs
              ? 1
              : getComputedStyle(el.parentElement!).gridTemplateColumns.split(' ').length;
          const offset: Record<string, number> = {
            ArrowLeft: -1,
            ArrowRight: 1,
            ArrowUp: -columns,
            ArrowDown: columns,
          };
          if (!(e.key in offset)) return;
          e.preventDefault();
          const next = list[(list.indexOf(el) + offset[e.key] + list.length * columns) % list.length];
          action(els.indexOf(next));
          next.focus();
        }),
    );
  }
  tabs.forEach((tab) => (tab.onclick = () => filter(tab)));
  slots.forEach((slot, i) => {
    slot.onclick = (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (phone.matches && !dialog.showModal))
        return;
      e.preventDefault();
      choose(i, true);
    };
    slot.onpointerenter = () =>
      cat.classList.toggle('right', slot.getBoundingClientRect().left > cat.getBoundingClientRect().left);
    details[i].querySelector('button')!.onclick = () => dialog.close();
  });
  arrows(tabs, (i) => filter(tabs[i]));
  arrows(slots, (i) => choose(i, false, !phone.matches));
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  dialog.onclose = () => {
    desk.querySelector('.bag-body>.l')!.append(inspector);
    slots[selected].focus({ preventScroll: true });
  };
  phone.addEventListener(
    'change',
    () => {
      if (dialog.open) dialog.close();
    },
    { signal },
  );
  if (tabs.length) {
    tabs[0].parentElement!.hidden = false;
    filter(tabs[0], true);
  } else {
    choose(selected, false, false);
    status.textContent = slots.length + (slots.length === 1 ? ' resource' : ' resources');
  }
  if (typeof dialog.showModal === 'function') {
    desk.classList.add('interactive');
    if (slots.length > 1 && desk.hasAttribute('data-shared') && phone.matches) choose(selected, true, false);
  }
}
