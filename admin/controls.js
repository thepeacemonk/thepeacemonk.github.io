// Motion adapted from DesignBookmark's Rubber Dock, Spring Dropdown and Jelly Slider.
// https://designbookmark.com/motion/{rubber-dock,spring-dropdown,jelly-slider}
const controls = (() => {
  const paths = {
    library: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm4 0v16',
    collapse: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm4 0v16m7-11-3 3 3 3',
    back: 'M19 12H5m6-6-6 6 6 6',
    plus: 'M12 5v14M5 12h14',
    close: 'm6 6 12 12M18 6 6 18',
    search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21',
    saved: 'M7 18H6a4.5 4.5 0 0 1-.4-9A6.5 6.5 0 0 1 18 8a5 5 0 0 1 0 10h-1M9 15l2 2 4-4',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    upload: 'M12 15V3m-5 5 5-5 5 5M4 14v4q0 2 2 2h12q2 0 2-2v-4',
    more: 'M5 11.8v.4m7-.4v.4m7-.4v.4',
    import: 'M4 14v4q0 2 2 2h12q2 0 2-2v-4M12 3v12m-5-5 5 5 5-5',
    download: 'M6 3h8l5 5v11q0 2-2 2H6q-2 0-2-2V5q0-2 2-2ZM13 3v6h6M11 11v6m-3-3 3 3 3-3',
    reload: 'M4 10a8.2 8.2 0 1 1 .5 6M4 4v6h6',
    copy: 'M5 15H4q-2 0-2-2V4q0-2 2-2h9q2 0 2 2v1M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2Z',
    github: 'M7 8v8m10-8v1q0 4-5 4t-5 3m3-11a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm10 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM10 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    theme: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
    lock: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm6 4v3',
    pin: 'M11 15a6.5 6.5 0 1 0-2-2l-7 7v2h5v-3h3v-3ZM17 7v.5',
    archive: 'M4 9v10q0 2 2 2h12q2 0 2-2V9M3 4h18v5H3Zm7 9h4',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
    write: 'M15 5l4 4M4 20l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L5 15Zm9 0h8',
    covers: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 5-6 4 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
    photos: 'M3 4h18M3 9h9m-9 5h6m-6 5h6m4-10h8v11h-8Zm0 8 3-3 5 5',
    style: 'M2 19 8 5l6 14M4 14h8m10 5v-5a3.5 3.5 0 0 0-6-2m6 2h-3a2.5 2.5 0 1 0 0 5q3 0 3-3',
    down: 'm6 9 6 6 6-6',
    check: 'm5 12 5 5L20 7',
    categoryId: 'M3 7q0-2 2-2h5l2 3h7q2 0 2 2v8q0 2-2 2H5q-2 0-2-2Z',
    type: 'M3 4h10l9 9-9 9L3 12Zm5 5h.1',
  };

  function icon(key) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('icon', 'icon-' + key);
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', paths[key]);
    svg.append(path);
    return svg;
  }
  document.querySelectorAll('[data-icon]').forEach(el => el.prepend(icon(el.dataset.icon)));

  const dock = document.querySelector('.dock');
  const tabs = dock.querySelector('.dock-tabs');
  const buttons = [...tabs.querySelectorAll('button')];
  const closeButton = dock.querySelector('.close-panel');
  const review = document.querySelector('#review');
  let current = 0;
  const panels = dock.querySelector('.panels');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let expansion;

  // Both strips use the same elastic edges. A second, clipped row keeps
  // text and icons legible even when the pill is halfway between controls.
  function rubberStrip(strip, onDrop) {
    const items = [...strip.querySelectorAll('button, a')];
    const indicator = strip.querySelector('.indicator');
    indicator.setAttribute('aria-hidden', 'true');
    const ink = document.createElement('span');
    ink.className = 'dock-ink';
    items.forEach(item => {
      const copy = document.createElement('span');
      copy.append(...[...item.childNodes].map(node => node.cloneNode(true)));
      ink.append(copy);
    });
    indicator.append(ink);
    let position = 0;
    let drag;
    function move(index) {
      strip.classList.toggle('backward', index < position);
      strip.style.setProperty('--left', 100 * index / items.length + '%');
      strip.style.setProperty('--right', 100 * (items.length - 1 - index) / items.length + '%');
      position = index;
    }
    strip.addEventListener('pointerdown', event => {
      const item = event.target.closest('button, a');
      if (!item || !event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, start: position, rect: strip.getBoundingClientRect() };
      item.setPointerCapture(event.pointerId);
    });
    strip.addEventListener('dragstart', event => event.preventDefault());
    strip.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      if (!drag.live && Math.abs(event.clientX - drag.x) < 5) return;
      drag.live = true;
      strip.setPointerCapture(event.pointerId);
      strip.classList.add('dragging');
      const x = (event.clientX - drag.rect.left) / drag.rect.width;
      move(Math.max(0, Math.min(items.length - 1, x * items.length - .5)));
    });
    function release(event) {
      if (drag?.id !== event.pointerId) return;
      if (drag.live) {
        strip.classList.remove('dragging');
        onDrop(Math.round(event.type === 'pointercancel' ? drag.start : position));
      }
      drag = null;
    }
    strip.addEventListener('pointerup', release);
    strip.addEventListener('pointercancel', release);
    return move;
  }

  const move = rubberStrip(tabs, index => show(buttons[index].dataset.tool));
  const topDock = document.querySelector('.top-dock');
  const topTabs = topDock.querySelector('.dock-tabs');
  const actions = [...topTabs.querySelectorAll('button, a')];
  const more = topDock.querySelector('.more-menu');
  const moreToggle = topDock.querySelector('.more-toggle');
  const moveTop = rubberStrip(topTabs, index => {
    // Sliding highlights an action, but publishing or navigating requires a click.
    actions[index].focus({ preventScroll: true });
    moveTop(index);
  });
  function restTop() {
    moveTop(more.inert ? 0 : actions.indexOf(moreToggle));
  }
  function setMore(open) {
    more.inert = !open;
    moreToggle.setAttribute('aria-expanded', String(open));
    topDock.classList.toggle('expanded', open);
    restTop();
  }
  actions.forEach((action, index) => {
    action.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !topTabs.classList.contains('dragging')) moveTop(index);
    });
    action.addEventListener('focus', () => moveTop(index));
    action.addEventListener('keydown', event => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      actions[(index + step + actions.length) % actions.length].focus();
    });
  });
  topTabs.addEventListener('pointerleave', () => {
    if (!topTabs.classList.contains('dragging')) restTop();
  });
  topDock.addEventListener('focusout', event => {
    if (event.relatedTarget && !topDock.contains(event.relatedTarget)) setMore(false);
  });
  topDock.addEventListener('click', event => {
    if (moreToggle.contains(event.target)) setMore(more.inert);
    else if (event.target.closest('button, a')) setMore(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!topDock.contains(event.target) && !more.inert) setMore(false);
  });

  function show(tool, focus = false) {
    const index = buttons.findIndex(button => button.dataset.tool === tool);
    const animate = current !== index && !reduceMotion.matches;
    const from = animate ? panels.offsetHeight : 0;
    expansion?.cancel();
    move(index);
    current = index;
    buttons.forEach((button, i) => {
      button.setAttribute(i ? 'aria-expanded' : 'aria-pressed', String(i === index));
    });
    dock.querySelectorAll('.panel').forEach(panel => { panel.hidden = panel.id !== tool; });
    dock.classList.toggle('expanded', index !== 0);
    closeButton.hidden = !index;
    if (animate) {
      expansion = panels.animate([{ height: from + 'px' }, { height: panels.offsetHeight + 'px' }], {
        duration: index ? 380 : 240,
        easing: index ? 'cubic-bezier(.23,1.13,.38,1)' : 'cubic-bezier(.3,.8,.3,1)',
      });
    }
    if (focus) {
      const target = index ? dock.querySelector('.panel:not([hidden]) :is(button:enabled,input)') : review;
      target.focus({ preventScroll: true });
    }
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', event => {
      const tool = current === index ? 'write' : button.dataset.tool;
      show(tool, !event.detail || tool === 'write');
    });
    button.addEventListener('keydown', event => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = buttons[(index + step + buttons.length) % buttons.length];
      next.focus();
      show(next.dataset.tool);
    });
  });
  closeButton.addEventListener('click', () => show('write', true));

  document.addEventListener('pointerdown', event => {
    if (current && !dock.contains(event.target)) show('write');
  });

  // Native ranges handle keyboard, touch and accessibility. The overlay follows
  // their real thumb position, including the inset at each end of the track.
  const sliders = [...dock.querySelectorAll('input[type=range]')].map(input => {
    const rail = input.parentElement;
    const output = rail.parentElement.querySelector('output');
    const key = 'peace-editor-' + input.dataset.key;
    const size = input.dataset.key === 'size';
    rail.insertAdjacentHTML('beforeend', '<span class="track"></span><span class="goo"><i></i><b></b></span><span class="bubble"></span>');
    const bubble = rail.querySelector('.bubble');
    input.value = localStorage.getItem(key) || input.defaultValue;
    let last = input.valueAsNumber;
    let timer;
    function sync() {
      const value = input.valueAsNumber;
      const ratio = (value - input.min) / (input.max - input.min);
      rail.style.setProperty('--pos', 'calc(12px + (100% - 24px) * ' + ratio + ')');
      rail.style.setProperty('--stretch', 1 + Math.min(.4, Math.abs(value - last) / (Number(input.step) || 1) * .14));
      clearTimeout(timer);
      timer = setTimeout(() => rail.style.setProperty('--stretch', 1), 90);
      last = value;
      bubble.textContent = input.value;
      output.value = input.value + (size ? ' px' : '×');
      input.setAttribute('aria-valuetext', output.value);
      if (size) review.style.fontSize = value + 'px';
      else review.style.lineHeight = value;
    }
    input.addEventListener('input', () => {
      sync();
      localStorage.setItem(key, input.value);
    });
    sync();
    return () => {
      localStorage.removeItem(key);
      input.value = input.defaultValue;
      sync();
    };
  });
  dock.querySelector('.reset-style').addEventListener('click', () => sliders.forEach(reset => reset()));

  let closePicker;
  function makePicker(select) {
    const root = select.parentElement;
    const trigger = document.createElement('button');
    const label = document.createElement('span');
    const menu = document.createElement('div');
    const name = select.getAttribute('aria-label');
    trigger.type = 'button';
    trigger.className = 'trigger';
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-label', name);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.append(icon(select.name), label, icon('down'));
    menu.id = select.name + '-options';
    menu.className = 'options';
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', name);
    trigger.setAttribute('aria-controls', menu.id);
    menu.hidden = select.hidden = true;
    root.append(trigger, menu);
    let active = -1;
    let prefix = '';
    let timeout;
    function sync() {
      const value = select.selectedOptions[0]?.textContent || name;
      if (label.textContent === value) return;
      label.textContent = value;
      trigger.title = name + ' · ' + value;
      if (!reduceMotion.matches) {
        label.animate([{ opacity: 0, transform: 'translateY(80%)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      }
    }
    function close() {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-activedescendant');
      closePicker = null;
      prefix = '';
    }
    function highlight(index) {
      menu.children[active]?.classList.remove('pointed');
      active = Math.max(0, Math.min(menu.childElementCount - 1, index));
      const item = menu.children[active];
      item.classList.add('pointed');
      trigger.setAttribute('aria-activedescendant', item.id);
      if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
      else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight) {
        menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight;
      }
    }
    function choose(index) {
      close();
      select.selectedIndex = index;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      sync();
      trigger.focus({ preventScroll: true });
    }
    function open() {
      if (!select.length) return;
      closePicker?.();
      closePicker = close;
      menu.replaceChildren();
      [...select.options].forEach((option, i) => {
        const item = document.createElement('div');
        item.id = menu.id + '-' + i;
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', option.selected);
        item.style.setProperty('--i', Math.min(i, 7));
        item.append(option.textContent, icon('check'));
        item.addEventListener('pointermove', () => { if (active !== i) highlight(i); });
        item.addEventListener('click', () => choose(i));
        menu.append(item);
      });
      trigger.focus({ preventScroll: true });
      trigger.setAttribute('aria-expanded', 'true');
      menu.hidden = false;
      const rect = trigger.getBoundingClientRect();
      menu.style.left = Math.min(0, innerWidth - rect.left - menu.offsetWidth - 12) + 'px';
      const bottom = root.closest('.editor').getBoundingClientRect().bottom;
      menu.style.maxHeight = Math.max(85, Math.min(360, bottom - rect.bottom - 16)) + 'px';
      highlight(select.selectedIndex);
    }
    trigger.addEventListener('click', () => menu.hidden ? open() : close());
    menu.addEventListener('mousedown', event => event.preventDefault());
    trigger.addEventListener('blur', () => { if (!menu.hidden) close(); });
    trigger.addEventListener('keydown', event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        if (menu.hidden) open();
        else choose(active);
      } else if (['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
        event.preventDefault();
        if (!select.length) return;
        if (menu.hidden) open();
        highlight({ Home: 0, End: select.length - 1, ArrowUp: active - 1, ArrowDown: active + 1 }[event.key]);
      } else if (event.key.length === 1) {
        event.preventDefault();
        if (menu.hidden) open();
        prefix += event.key.toLowerCase();
        clearTimeout(timeout);
        timeout = setTimeout(() => { prefix = ''; }, 600);
        const match = [...select.options].findIndex(option => option.textContent.toLowerCase().startsWith(prefix));
        if (match >= 0) highlight(match);
      }
    });
    return sync;
  }
  const pickers = [...document.querySelectorAll('.picker select')].map(makePicker);
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.picker')) closePicker?.();
  });
  window.addEventListener('resize', () => closePicker?.());
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!more.inert) {
      setMore(false);
      moreToggle.focus();
    } else if (closePicker) closePicker();
    else if (current) {
      const previous = buttons[current];
      show('write');
      previous.focus();
    }
  });
  return { icon, show, sync: () => pickers.forEach(sync => sync()) };
})();
