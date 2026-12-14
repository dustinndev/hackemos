(() => {
  const LESSON_RE = /^\/(?:(?:(?:grammar|verb|vocabulary)\/(?:homework|quiz|flashcard|multiplechoice|talkometer)|assignment)\/\d+|tube\/accents\/\d+\/\d+\/(?:quiz|transcript(?:\/\d+)?))$/;
  const GAME_RE = /^\/(?:verb|vocabulary)\/(?:blockburst|dropgame|splatman2|chess|tank|tictactoe|battleship|connect4|tug|crossword|memory|splatman|wordsearch)\/\d+$/;
  const isGame = GAME_RE.test(location.pathname);
  const isGradebook = location.pathname === '/student/grades';
  if (!(isGame || isGradebook || LESSON_RE.test(location.pathname)) || window.__hackemosOverlay) return;
  window.__hackemosOverlay = true;
  const MAX_ATTEMPTS = 1000;
  const MAX_MINUTES = 99;
  const GRADEBOOK_URL = 'https://conjuguemos.com/student/grades';
  const SUBMITTED_KEY = 'submittedResult';
  const SUBMITTED_MAX_AGE = 2 * 60 * 1000;
  const SIGN_IN_URL = 'https://conjuguemos.com/auth/login';
  const DISCORD_URL = 'https://hackemos.com/discord';
  const UNREACHABLE = "Couldn't reach Hackemos. Check your connection and try again.";
  const LOGO_H = "M377.988 341.65c4.163-.007 7.834.106 11.494-.05 5.987-.255 7.73-2.397 8.221-8.336.864-10.417 1.807-20.843 3.23-31.194.886-6.451 4.296-11.835 9.368-16.056 18.696-15.56 37.38-31.132 56.082-46.683 10.89-9.054 21.807-18.073 32.708-27.113 1.92-1.593 3.779-3.205 6.285-3.94 6.57-1.929 10.059.455 9.938 7.286-.311 17.614-1.498 35.176-3.29 52.705-1.689 16.537-2.932 33.12-4.732 49.643-1.963 18.014-2.732 36.118-4.621 54.148a1420 1420 0 0 0-4.031 45.188c-1.571 21.65-4.466 43.178-5.475 64.878-.382 8.224-4.894 14.72-10.86 20.176-20.529 18.775-41.07 37.537-61.606 56.303-9.454 8.64-18.92 17.267-28.356 25.926-4.009 3.678-8.311 7.807-14.042 5.019-5.963-2.9-4.545-8.827-3.99-14.202 1.555-15.036 2.866-30.098 4.384-45.139 1.484-14.705 3.146-29.391 4.65-44.094 1.166-11.4 1.946-22.845 3.386-34.209 1.294-10.216 3.417-20.323 2.94-30.713-.245-5.375-2.17-7.727-7.518-7.745-28.662-.098-57.323-.097-85.984-.061-4.212.005-6.64 1.845-7.048 6.565-1 11.584-2.934 23.103-3.552 34.699-.534 9.997-5.18 17.377-12.216 23.66-29.57 26.408-59.204 52.743-88.83 79.087-3.818 3.394-8.102 6.988-13.33 4.039-5.321-3.002-4.513-8.597-3.963-13.886 1.6-15.363 2.983-30.748 4.445-46.126 1.571-16.541 3.17-33.08 4.693-49.627 1.478-16.052 3.144-32.093 4.238-48.172 1.218-17.92 3.535-35.708 5.502-53.54 1.548-14.034 3.055-28.073 4.546-42.113 1.438-13.547 2.683-27.116 4.303-40.64.959-8.008 5.32-14.182 11.571-19.168 30.606-24.41 61.174-48.867 91.768-73.292 1.298-1.037 2.654-2.033 4.092-2.859 7.389-4.245 13.038-1.142 12.926 7.253-.17 12.67-3.133 25.038-4.32 37.614-1.53 16.202-3.69 32.346-5.66 48.505-2.09 17.15-4.321 34.284-6.398 51.436-.698 5.769-1.288 11.562-1.608 17.362-.328 5.958 1.208 7.446 7.177 7.453 24.329.029 48.657.013 73.483.014";

  async function api(method, path, body) {
    if (!chrome.runtime?.id) return { status: 0, stale: true, body: { success: false, message: 'Hackemos was updated. Reload this page.' } };
    let reply;
    try {
      reply = await chrome.runtime.sendMessage({ type: 'api', method, path, body });
    } catch {
      return { status: 0, lost: true, body: { success: false, message: UNREACHABLE } };
    }
    if (!reply || reply.status === 0) return { status: 0, body: { success: false, message: reply?.error || UNREACHABLE } };
    if (reply.body?.code === 'ACCOUNT_DELETED') { unmount(); return { status: 0, body: { success: false, message: reply.body.message } }; }
    return reply;
  }

  const storage = {
    get: keys => chrome.storage.local.get(keys).catch(() => ({})),
    set: items => chrome.storage.local.set(items).catch(() => {}),
    remove: keys => chrome.storage.local.remove(keys).catch(() => {}),
  };
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      if (key === 'class') el.className = value;
      else if (key === 'text') el.textContent = value;
      else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
      else el.setAttribute(key, value === true ? '' : value);
    }
    el.append(...children.flat().filter(c => c != null && c !== false));
    return el;
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svg(viewBox, paths, cls) {
    const el = document.createElementNS(SVG_NS, 'svg');
    el.setAttribute('viewBox', viewBox);
    el.setAttribute('aria-hidden', 'true');
    if (cls) el.setAttribute('class', cls);
    for (const d of paths) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      el.append(p);
    }
    return el;
  }
  const ICONS = {
    chevron: ['M201.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L224 338.7 54.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z'],
    check: ['M256 512a256 256 0 1 0 0-512 256 256 0 1 0 0 512zm113-303L241 337c-9.4 9.4-24.6 9.4-33.9 0l-64-64c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l47 47L335 175c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9z'],
    cross: ['M256 512a256 256 0 1 0 0-512 256 256 0 1 0 0 512zm-81-337c9.4-9.4 24.6-9.4 33.9 0l47 47 47-47c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9l-47 47 47 47c9.4 9.4 9.4 24.6 0 33.9s-24.6 9.4-33.9 0l-47-47-47 47c-9.4 9.4-24.6 9.4-33.9 0s-9.4-24.6 0-33.9l47-47-47-47c-9.4-9.4-9.4-24.6 0-33.9z'],
    warn: ['M256 32c14.2 0 27.3 7.5 34.5 19.8l216 368c7.3 12.4 7.3 27.7.2 40.1S486.3 480 472 480H40c-14.3 0-27.6-7.7-34.7-20.1s-7-27.8.2-40.1l216-368C228.7 39.5 241.8 32 256 32zm0 128c-13.3 0-24 10.7-24 24v112c0 13.3 10.7 24 24 24s24-10.7 24-24V184c0-13.3-10.7-24-24-24zm32 224a32 32 0 1 0-64 0 32 32 0 1 0 64 0z'],
  };
  const FA_ICONS = {
    clock: ['0 0 512 512', 'M464 256A208 208 0 1 1 48 256a208 208 0 1 1 416 0zM0 256a256 256 0 1 0 512 0A256 256 0 1 0 0 256zM232 120V256c0 8 4 15.5 10.7 20l96 64c11 7.4 25.9 4.4 33.3-6.7s4.4-25.9-6.7-33.3L280 243.2V120c0-13.3-10.7-24-24-24s-24 10.7-24 24z'],
    hash: ['0 0 448 512', 'M181.3 32.4c17.4 2.9 29.2 19.4 26.3 36.8L197.8 128h95.1l11.5-69.3c2.9-17.4 19.4-29.2 36.8-26.3s29.2 19.4 26.3 36.8L357.8 128H416c17.7 0 32 14.3 32 32s-14.3 32-32 32H347.1L325.8 320H384c17.7 0 32 14.3 32 32s-14.3 32-32 32H315.1l-11.5 69.3c-2.9 17.4-19.4 29.2-36.8 26.3s-29.2-19.4-26.3-36.8l9.8-58.7H155.1l-11.5 69.3c-2.9 17.4-19.4 29.2-36.8 26.3s-29.2-19.4-26.3-36.8L90.2 384H32c-17.7 0-32-14.3-32-32s14.3-32 32-32h68.9l21.3-128H64c-17.7 0-32-14.3-32-32s14.3-32 32-32h68.9l11.5-69.3c2.9-17.4 19.4-29.2 36.8-26.3zM187.1 192L165.8 320h95.1l21.3-128H187.1z'],
    tick: ['0 0 448 512', 'M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z'],
    expand: ['0 0 512 512', 'M344 0H488c13.3 0 24 10.7 24 24V168c0 9.7-5.8 18.5-14.8 22.2s-19.3 1.7-26.2-5.2l-39-39-87 87c-9.4 9.4-24.6 9.4-33.9 0l-32-32c-9.4-9.4-9.4-24.6 0-33.9l87-87L327 41c-6.9-6.9-8.9-17.2-5.2-26.2S334.3 0 344 0zM168 512H24c-13.3 0-24-10.7-24-24V344c0-9.7 5.8-18.5 14.8-22.2s19.3-1.7 26.2 5.2l39 39 87-87c9.4-9.4 24.6-9.4 33.9 0l32 32c9.4 9.4 9.4 24.6 0 33.9l-87 87 39 39c6.9 6.9 8.9 17.2 5.2 26.2s-12.5 14.8-22.2 14.8z'],
    minimize: ['0 0 512 512', 'M439 7c9.4-9.4 24.6-9.4 33.9 0l32 32c9.4 9.4 9.4 24.6 0 33.9l-87 87 39 39c6.9 6.9 8.9 17.2 5.2 26.2s-12.5 14.8-22.2 14.8H296c-13.3 0-24-10.7-24-24V72c0-9.7 5.8-18.5 14.8-22.2s19.3-1.7 26.2 5.2l39 39L439 7zM72 272H216c13.3 0 24 10.7 24 24V440c0 9.7-5.8 18.5-14.8 22.2s-19.3 1.7-26.2-5.2l-39-39L73 505c-9.4 9.4-24.6 9.4-33.9 0L7 473c-9.4-9.4-9.4-24.6 0-33.9l87-87L55 313c-6.9-6.9-8.9-17.2-5.2-26.2s12.5-14.8 22.2-14.8z'],
  };
  const icon = (name, cls) => FA_ICONS[name] ? svg(FA_ICONS[name][0], [FA_ICONS[name][1]], cls) : svg('0 0 512 512', ICONS[name], cls);
  const logo = cls => svg('166 170 350 421', [LOGO_H], cls);
  const spinner = cls => h('span', { class: `spinner ${cls || ''}`, 'aria-hidden': 'true' });
  function fmtDuration(secs) {
    const hrs = Math.floor(secs / 3600), m = Math.floor(secs % 3600 / 60), s = secs % 60;
    if (hrs) return m ? `${hrs}h ${m}m` : `${hrs}h`;
    if (m) return s ? `${m}m ${s}s` : `${m}m`;
    return `${s}s`;
  }

  function submitMessage(gradebook) {
    const pct = gradebook?.percent;
    const secs = gradebook?.durationSecs;
    const took = secs != null ? ` (${fmtDuration(secs)})` : '';
    return pct != null ? `Posted to your gradebook with ${pct}% accuracy${took}.` : `Posted to your gradebook${took}.`;
  }

  function resultPill(b) {
    const r = b.recent || {};
    const pct = r.percent ?? b.gradebook?.percent;
    const secs = r.secs ?? b.gradebook?.durationSecs;
    const parts = [
      pct != null && h('span', { class: 'result-pct', style: `color:${accuracyColor(Number(pct))}`, text: `${pct}%` }),
      r.total != null && `${Number(r.right) || 0}/${Number(r.total)} correct`,
      secs != null && fmtDuration(Number(secs)),
    ].filter(Boolean);
    if (!parts.length) return null;
    return h('p', { class: 'result-pill' }, parts.flatMap((p, i) => i ? [' · ', p] : [p]));
  }

  function stripTime(str) {
    const val = str.replace(/[^0-9:]/g, '');
    const colon = val.indexOf(':');
    return colon === -1 ? val : val.slice(0, colon + 1) + val.slice(colon + 1).replace(/:/g, '');
  }
  const cleanTime = str => { const val = stripTime(str); return !val || val.includes(':') ? val : `${val}:`; };
  function normalizeTime(str) {
    const [m, s] = cleanTime(str).split(':');
    const pad = n => String(n).padStart(2, '0');
    return `${pad(Math.min(Number(m) || 0, MAX_MINUTES))}:${pad(Math.min(Number(s) || 0, 59))}`;
  }
  function formatTime(minutes) {
    const total = Math.round((Number(minutes) || 0) * 60);
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }
  function clampInt(str, max) {
    const digits = str.replace(/\D/g, '').slice(0, 4);
    return digits ? String(Math.min(Number(digits), max)) : '';
  }
  function accuracyColor(pct) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    return p < 50
      ? `color-mix(in oklab, var(--warning) ${Math.round(p * 2)}%, var(--danger))`
      : `color-mix(in oklab, var(--success) ${Math.round((p - 50) * 2)}%, var(--warning))`;
  }

  function backAround(iso) {
    const at = iso ? new Date(iso) : null;
    if (!at || Number.isNaN(at.getTime())) return '';
    return `Back around ${at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`;
  }

  function addFont() {
    if (document.getElementById('hackemos-font')) return;
    const style = document.createElement('style');
    style.id = 'hackemos-font';
    style.textContent = `@font-face { font-family: "Hackemos Space Grotesk"; font-weight: 300 700; font-display: swap;
      src: url("${chrome.runtime.getURL('fonts/SpaceGrotesk-latin.woff2')}") format("woff2"); }`;
    (document.head || document.documentElement).append(style);
  }

  let host = null, root = null, body = null, headEl = null, headerTitle = null, sizer = null;
  let me = null;
  let config = null;
  let magic = null;
  let view = 'idle';
  let busy = false;     
  let submitting = false;
  let generation = 0;
  let listeners = null;

  const outOfSubmits = () => me && me.account.plan !== 'paid' && me.account.freeSubmitLimit != null
    && me.account.freeSubmitsUsed >= me.account.freeSubmitLimit;
  const analyzeEnabled = () => me?.prefs?.analyzeSubmissions !== false;
  const isAssignment = () => location.pathname.startsWith('/assignment/');

  function mount() {
    if (host) return;
    addFont();
    listeners = new AbortController();
    const { signal } = listeners;
    window.addEventListener('resize', () => { fitWidth(); placeTab(); fitReqs(); }, { signal });
    sizer = new ResizeObserver(fitPanel);
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || !isOpen()) return;
      if (flagTipOpen()) return setFlagTip(false);
      close();
    }, { signal });
    document.addEventListener('pointerdown', e => {
      if (flagTipOpen() && host && !e.composedPath().includes(host)) setFlagTip(false);
    }, { capture: true, signal });
    host = document.createElement('hackemos-overlay');
    host.popover = 'manual';
    for (const [prop, value] of Object.entries({
      position: 'fixed', inset: 'auto', top: '0', right: '0', width: '0', height: '0', margin: '0', padding: '0',
      border: '0', background: 'transparent', overflow: 'visible', 'z-index': '2147483647', display: 'block',
    })) host.style.setProperty(prop, value, 'important');

    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.append(h('style', { text: STYLES }));
    root = h('div', { class: 'root' });
    root.addEventListener('pointerdown', e => {
      if (flagTipOpen() && !flagEl.contains(e.target) && !flagTip.contains(e.target)) setFlagTip(false);
    });
    const tab = h('button', { class: 'tab', type: 'button', 'aria-label': 'Open Hackemos', onclick: onTabClick },
      logo('tab-logo'), icon('expand', 'tab-icon'));
    headerTitle = h('div', { class: 'title' });
    body = h('div', { class: 'body', 'aria-live': 'polite' });
    const panel = h('section', { class: 'panel', 'aria-label': 'Hackemos' },
      headEl = h('header', { class: 'head' },
        logo('head-logo'),
        h('div', { class: 'head-text' }, headerTitle),
        h('button', { class: 'close', type: 'button', 'aria-label': 'Minimize Hackemos', onclick: close }, icon('minimize', 'close-icon'))),
      body);
    root.append(tab, h('div', { class: 'panel-wrap' }, panel));
    wireDrag(tab, tab);
    wireDrag(headEl, tab);
    shadow.append(root);
    document.body.append(host);
    host.showPopover?.();
    fitWidth();
    placeTab();
    sizer.observe(headEl);
  }

  function unmount() {
    generation++;
    listeners?.abort();
    listeners = null;
    host?.remove();
    sizer?.disconnect();
    sizer = null;
    host = root = body = headEl = null;
    view = 'idle';
    config = me = null;
    fields = flagEl = flagTip = null;
    flagSeq++;
    flagTimerStop();
    clearTimeout(typingTimer);
  }

  function fitWidth() {
    root?.classList.toggle('compact', window.innerWidth < 560);
  }
  const TAB_HEIGHT = 86, TAB_MARGIN = 8, DRAG_START = 4;
  let tabFrac = null;        
  let tabDown = false;
  let dragged = false;       

  const tabRoom = () => Math.max(0, window.innerHeight - TAB_HEIGHT - 2 * TAB_MARGIN);
  const defaultTabTop = () => Math.max(16, window.innerHeight * 0.18);

  function placeTab(top) {
    if (!root) return;
    if (top == null) top = tabFrac == null ? defaultTabTop() : TAB_MARGIN + tabFrac * tabRoom();
    top = Math.min(Math.max(top, TAB_MARGIN), TAB_MARGIN + tabRoom());
    root.style.setProperty('--top', top + 'px');
    root.style.setProperty('--bottom', window.innerHeight - top - TAB_HEIGHT + 'px');
    root.classList.toggle('up', !tabDown && top + TAB_HEIGHT / 2 > window.innerHeight / 2);
    fitPanel();
    return top;
  }

  const PANEL_MARGIN = 10;
  function fitPanel() {
    if (!root || !body || !headEl) return;
    const up = root.classList.contains('up');
    const anchor = parseFloat(root.style.getPropertyValue(up ? '--bottom' : '--top')) || 0;
    const need = headEl.offsetHeight + body.scrollHeight + 2;
    const room = window.innerHeight - anchor - PANEL_MARGIN;
    const shift = Math.max(0, Math.min(need - room, anchor - PANEL_MARGIN));
    root.style.setProperty('--shift', `${Math.round(shift)}px`);
  }
  function saveTab(top) {
    const room = tabRoom();
    tabFrac = room ? (top - TAB_MARGIN) / room : 0;
    storage.set({ tabTop: tabFrac, tabDown });
  }

  function placePanel(top) {
    const height = root.querySelector('.panel-wrap').offsetHeight;
    tabDown = true;
    placeTab(Math.min(Math.max(top, PANEL_MARGIN), Math.max(PANEL_MARGIN, window.innerHeight - height - PANEL_MARGIN)));
  }

  function wireDrag(handle, tab) {
    let startY = 0, startTop = 0, pointer = null, moving = false;
    handle.addEventListener('pointerdown', e => {
      if (e.button !== 0 || (handle !== tab && e.target.closest('button'))) return;
      pointer = e.pointerId;
      startY = e.clientY;
      startTop = (handle === tab ? tab : root.querySelector('.panel-wrap')).getBoundingClientRect().top;
      moving = false;
      if (handle !== tab) e.preventDefault();
      try { handle.setPointerCapture(pointer); } catch {}
    });
    handle.addEventListener('pointermove', e => {
      if (e.pointerId !== pointer) return;
      const dy = e.clientY - startY;
      if (!moving && Math.abs(dy) < DRAG_START) return;
      if (!moving) {
        moving = true;
        root.classList.add('dragging');
        if (handle === tab) tabDown = false;
      }
      if (handle === tab) placeTab(startTop + dy);
      else placePanel(startTop + dy);
    });
    const end = e => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      if (!moving) return;
      if (handle === tab) dragged = true;
      root.classList.remove('dragging');
      saveTab(tab.getBoundingClientRect().top);
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    if (handle !== tab) return;
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      tabDown = false;
      saveTab(placeTab(tab.getBoundingClientRect().top + (e.key === 'ArrowUp' ? -24 : 24)));
    });
  }

  function onTabClick() {
    if (dragged) { dragged = false; return; }
    open();
  }

  const isOpen = () => root?.classList.contains('open');

  function open() {
    if (!root) return;
    root.classList.add('open');
    if (busy || view === 'result' || (config && view === 'form')) return;
    me = null;
    load();
  }

  function close() {
    if (!root) return;
    root.classList.remove('open');
    setFlagTip(false);
  }

  function setHeader(title) {
    headerTitle.textContent = title;
  }

  function show(name, ...content) {
    if (!body) return;
    view = name;
    setFlagTip(false);
    flagTimerStop();
    body.replaceChildren(...content);
    for (const el of content) if (el?.nodeType === 1) sizer?.observe(el);
    fitPanel();
  }

  function supportLine() {
    if (!me?.account) return null;
    return h('p', { class: 'support' },
      'Still not working? Ask in the ', h('a', { href: DISCORD_URL, target: '_blank', rel: 'noopener', text: 'Discord' }),
      ` with your Hackemos ID #${me.account.id}.`);
  }

  function showLoading() {
    setHeader(isAssignment() ? 'Assignment' : 'Activity');
    const path = location.pathname;
    const label = h('span', { text: /^\/grammar\/quiz\//.test(path) ? 'AI is generating answers (key unavailable)…' : isAssignment() ? 'Loading assignment…' : 'Loading activity…' });
    show('loading', h('div', { class: 'loading' }, spinner(), label));
    if (/^\/(grammar|assignment)\//.test(path)) {
      setTimeout(() => { if (view === 'loading' && label.isConnected) label.textContent = 'AI is generating answers (key unavailable)…'; }, 4000);
    }
  }

  function showMessage({ name = 'gate', kind = 'info', title, text, extra, actions = [], support = false }) {
    show(name, h('div', { class: `message ${kind}` },
      kind !== 'info' && icon(kind === 'ok' ? 'check' : kind === 'error' ? 'cross' : 'warn', 'message-icon'),
      title && h('h2', { text: title }),
      text && h('p', { text }),
      extra,
      actions.length ? h('div', { class: 'actions' }, actions) : null,
      support && supportLine()));
  }

  const button = (label, onclick, cls = 'primary') => h('button', { class: `btn ${cls}`, type: 'button', onclick, text: label });
  const linkButton = (label, href, cls = 'secondary') => h('a', { class: `btn ${cls}`, href, target: '_blank', rel: 'noopener', text: label });

  function showGate(reply) {
    const b = reply.body || {};
    if (['PAUSED', 'EXT_OUTDATED', 'CJ_NOT_STUDENT'].includes(b.code)) setHeader('Hackemos');
    switch (b.code) {
      case 'PAUSED':
        showMessage({ kind: 'warn', title: 'Hackemos is down', text: b.message, extra: b.until && h('p', { class: 'muted', text: backAround(b.until) }) });
        return true;
      case 'EXT_OUTDATED':
        showMessage({
          kind: 'warn', title: 'Update Hackemos',
          text: 'This version of Hackemos is out of date. Chrome updates extensions on its own within about a day.',
          extra: h('p', { class: 'muted', text: 'To update now: open chrome://extensions, turn on Developer mode, then click Update.' }),
        });
        return true;
      case 'CJ_SESSION_MISSING':
      case 'CJ_SIGNED_OUT':
        setHeader('Hackemos');
        showMessage({
          title: 'Sign in to Conjuguemos to use Hackemos',
          text: "Hackemos uses the Conjuguemos account you're signed in to. There's nothing else to sign up for.",
          actions: [linkButton('Sign in to Conjuguemos', SIGN_IN_URL, 'primary')],
        });
        return true;
      case 'CJ_NOT_STUDENT':
        showMessage({ title: 'Student accounts only', text: b.message || 'Hackemos works with student accounts.' });
        return true;
      case 'LIMIT_REACHED':
        if (me) me.account.freeSubmitsUsed = Math.max(me.account.freeSubmitsUsed, me.account.freeSubmitLimit ?? 0);
        showUpgrade();
        return true;
    }
    return false;
  }

  function showFailure(reply, retry) {
    if (showGate(reply)) return;
    showMessage({
      kind: 'error',
      text: reply.body?.message || 'Something went wrong. Try again in a moment.',
      actions: retry ? [button('Try again', retry)] : [],
      support: true,
    });
  }

  const openApp = path => chrome.runtime.sendMessage({ type: 'openApp', path }).catch(() => {});
  const unlimitedButton = () => button('Get unlimited', () => openApp('/?upgrade=1'));
  const packRow = pack => h('button', { class: 'pack', type: 'button', onclick: () => openApp('/?upgrade=pack') },
    h('span', { text: `+${pack.submits} credits` }), h('span', { class: 'pack-price', text: pack.label }));

  function showUpgrade(note) {
    setHeader('Hackemos');
    const price = me?.price;
    show('upgrade', h('div', { class: 'message upgrade' },
      note,
      h('h2', { text: 'Thanks for trying Hackemos!' }),
      h('p', { class: 'sub', text: "You've used all your free credits." }),
      h('div', { class: 'plan-card' },
        h('div', { class: 'plan-head' }, h('span', { class: 'plan-name', text: 'Unlimited' }),
          price && h('div', { class: 'price' }, h('span', { class: 'amount', text: price.label }), h('span', { class: 'once', text: 'one-time' }))),
        unlimitedButton()),
      me?.pack && packRow(me.pack)));
  }

  async function load(keep) {
    if (busy) return;
    busy = true;
    const gen = generation;
    if (!keep) showLoading();
    try {
      if (!me) {
        const reply = await api('GET', '/api/ext/me');
        if (gen !== generation) return;
        if (!reply.body?.success) return showFailure(reply, () => load());
        me = reply.body;
        if (me.features?.overlay === false || me.account.deletionAt) return unmount();
      }
      if (outOfSubmits()) return showUpgrade();

      const title = isGame ? `&title=${encodeURIComponent(document.title)}` : '';
      const reply = await api('GET', `/api/ext/loadActivity?path=${encodeURIComponent(location.pathname)}${title}`);
      if (gen !== generation) return;
      if (!reply.body?.success) {
        setHeader(isAssignment() ? 'Assignment' : 'Activity');
        return showFailure(reply, () => load());
      }
      config = reply.body.config;
      magic = reply.body.magic;
      writtenStatus = {};
      showForm(keep);
    } finally {
      busy = false;
    }
  }
  let fields = null;
  let reqs = [], reqBox = null, accuracyEl = null, submitBtn = null, cancelBtn = null, actionsEl = null;
  let flagEl = null, flagTip = null, flagLabel = null, confirmEl = null, formError = null;

  function field(label, id, iconName, attrs) {
    const input = h('input', { id, type: 'text', inputmode: 'numeric', autocomplete: 'off', spellcheck: 'false', ...attrs });
    return {
      input,
      el: h('label', { class: 'field', for: id },
        h('span', { class: 'label' }, label),
        h('span', { class: 'input' }, icon(iconName, 'input-icon'), input)),
    };
  }

  function showForm(keep) {
    const before = keep && fields ? readFields() : null;
    setHeader(config.title);

    reqs = [];
    const minTime = Number(config.minTime) || 0, minAttempts = Number(config.minAttempts) || 0, minScore = Number(config.minScore) || 0;
    if (minTime > 0) reqs.push({ key: 'time', value: formatTime(minTime), unit: 'time', met: f => f.mins + 1e-6 >= minTime });
    if (minAttempts > 0) reqs.push({ key: 'attempts', value: minAttempts, unit: 'attempts', met: f => f.total >= minAttempts });
    if (minScore > 0) reqs.push({ key: 'score', value: `${minScore}%`, unit: 'score', met: f => f.score + 1e-6 >= minScore });
    const timeLimit = Number(config.timeLimit) || 0;
    if (timeLimit > 0) reqs.push({ key: 'limit', value: formatTime(timeLimit), unit: 'max', met: f => f.mins <= timeLimit + 1e-6 });
    reqBox = reqs.length ? h('div', { class: 'reqs' }, h('span', { class: 'reqs-label', text: 'Required' }),
      h('div', { class: 'chips' }, reqs.map(r => h('span', { class: 'chip unmet', 'data-req': r.key, title: `${r.value} ${r.unit}` },
        icon('cross', 'chip-state'), h('span', {}, `${r.value} `, h('span', { class: 'unit', text: r.unit })))))) : null;

    const time = field('Time spent', 'hk-mins', 'clock', { placeholder: 'mm:ss' });
    accuracyEl = h('span', { class: 'accuracy', hidden: true });
    const right = field(h('span', {}, 'Correct', accuracyEl), 'hk-right', 'tick', { placeholder: '0', disabled: config.rightLocked });
    const total = field('Total', 'hk-total', 'hash', { placeholder: '0', disabled: config.fixedAttempts });
    fields = { mins: time.input, total: total.input, right: right.input };
    wireFields();

    flagLabel = h('span', { class: 'flag-label' });
    flagTip = h('div', { class: 'flag-tip', role: 'tooltip' });
    const flagInfo = h('button', { class: 'flag-info', type: 'button', 'aria-expanded': 'false', onclick: () => setFlagTip(!flagTipOpen()) },
      icon('warn', 'flag-icon'), flagLabel, h('span', { class: 'flag-why' }, 'Why?', icon('chevron', 'flag-caret')));
    flagEl = h('div', { class: 'flag', hidden: true }, flagInfo, flagTip);
    confirmEl = h('div', { class: 'confirm', role: 'alert', hidden: true });
    cancelBtn = h('button', { class: 'btn secondary edit', type: 'button', hidden: true, onclick: () => { closeConfirm(); fields.mins.focus(); } }, 'Edit');
    submitBtn = h('button', { class: 'btn primary submit', type: 'button', onclick: onSubmitClick });
    setSubmitLabel('Submit');
    actionsEl = h('div', { class: 'form-actions' }, flagEl, confirmEl, cancelBtn, submitBtn);
    formError = h('p', { class: 'inline-error', hidden: true });

    show('form', h('div', { class: 'form' },
      reqBox,
      h('div', { class: 'grid' },
        h('div', { class: 'full' }, time.el),
        right.el, total.el),
      writtenRow(),
      formError,
      actionsEl));
    flagKey = null; flagReasons = [];
    fitReqs();
    setFields(before || magic || (minTime > 0 || minAttempts > 0 || config.fixedAttempts
      ? { mins: config.minTime, total: config.minAttempts, right: config.minAttempts }
      : null));
    commitFields();
  }

  let writtenStatus = {};
  const WRITTEN_LABELS = { ai: 'AI answer', key: 'Matches key word for word', edited: 'Edited', reworded: 'Reworded', teacher: 'From answer key' };

  function writtenRow() {
    const list = config.written;
    if (!list?.length) return null;
    return h('div', { class: 'written-row' },
      h('div', { class: 'written-row-text' },
        h('span', { class: 'written-row-title', text: `${list.length} unchecked answer${list.length === 1 ? '' : 's'}` }),
        h('span', { class: 'written-row-sub', text: 'Your teacher may grade these by hand' })),
      button('Review', showWritten, 'secondary'));
  }

  function writtenState(position) {
    const state = writtenStatus[position] || 'ai';
    return h('span', { class: 'written-state' }, state === 'key' && icon('warn', 'written-state-icon'), h('span', { text: WRITTEN_LABELS[state] }));
  }

  function showWritten() {
    const items = config.written.map(w => {
      writtenStatus[w.position] ??= w.paraphrase ? 'key' : w.from === 'reworded' ? 'reworded' : w.from === 'key' ? 'teacher' : 'ai';
      const text = h('textarea', { class: 'written-text', rows: 3, maxlength: 500, 'aria-label': 'Answer' });
      text.value = w.text;
      const state = h('span', {}, writtenState(w.position));
      const setState = key => { writtenStatus[w.position] = key; state.replaceChildren(writtenState(w.position)); };
      const error = h('p', { class: 'inline-error', role: 'alert', hidden: true });
      const setError = message => { error.textContent = message || ''; error.hidden = !message; text.classList.toggle('invalid', !!message); };
      const el = h('div', { class: `written-item${w.paraphrase ? ' is-flagged' : ''}` },
        h('p', { class: 'written-q', text: w.question || `Question ${w.position + 1}` }),
        text, error, state);
      const fit = () => { text.style.height = 'auto'; text.style.height = `${text.scrollHeight + 2}px`; };
      let pending = null;
      const post = async value => {
        const reply = await api('POST', '/api/ext/written', { lessonId: config.lessonId, position: w.position, text: value });
        if (!reply.body?.success) { if (!showGate(reply)) setError(reply.body?.message || "Couldn't save that answer."); return false; }
        setError('');
        config.written = reply.body.written;
        config.maxRight = Number.isInteger(reply.body.maxRight) ? reply.body.maxRight : null;
        if (config.maxRight !== null && Number(fields.right.value) > config.maxRight) fields.right.value = config.maxRight;
        updateAccuracy();
        return true;
      };
      const save = () => {
        const value = text.value.trim();
        if (pending?.value === value) return pending.done;
        const saved = config.written.find(x => x.position === w.position);
        if (!value || saved?.text === value) return Promise.resolve(true);
        pending = { value, done: post(value).finally(() => { pending = null; }) };
        return pending.done;
      };
      text.addEventListener('input', () => { setState('edited'); setError(''); fit(); });
      text.addEventListener('blur', save);
      const setText = value => { text.value = value; setError(''); setState('reworded'); el.classList.remove('is-flagged'); fit(); };
      return { save, fit, setText, setError, position: w.position, el };
    });
    const done = button('Done', async () => {
      done.disabled = true;
      const saved = await Promise.all(items.map(i => i.save()));
      done.disabled = false;
      if (saved.every(Boolean)) showForm(true);
    });
    const rewordError = h('p', { class: 'inline-error', role: 'alert', hidden: true });
    const actions = [done];
    if (config.written.some(w => w.paraphrase)) {
      const reword = button('Paraphrase', async () => {
        const flagged = new Set(config.written.filter(w => w.paraphrase).map(w => w.position));
        reword.disabled = true;
        rewordError.hidden = true;
        const reply = await api('POST', '/api/ext/paraphrase', { lessonId: config.lessonId });
        reword.disabled = false;
        if (!reply.body?.success) {
          if (!showGate(reply)) { rewordError.textContent = reply.body?.message || "Couldn't reword the answers."; rewordError.hidden = false; }
          return;
        }
        config.written = reply.body.written;
        // Reworded answers no longer match the key, so fewer can be correct.
        config.maxRight = Number.isInteger(reply.body.maxRight) ? reply.body.maxRight : null;
        if (config.maxRight !== null && Number(fields.right.value) > config.maxRight) fields.right.value = config.maxRight;
        updateAccuracy();
        for (const w of reply.body.written) {
          if (!flagged.has(w.position)) continue;
          const item = items.find(i => i.position === w.position);
          if (w.paraphrase) item?.setError("Couldn't reword this one. Try again.");
          else item?.setText(w.text);
        }
        if (!reply.body.written.some(w => w.paraphrase)) reword.remove();
      }, 'secondary');
      actions.unshift(reword);
    }
    setHeader('Unchecked answers');
    show('written', h('div', { class: 'form written' },
      ...items.map(i => i.el),
      rewordError,
      h('div', { class: 'form-actions' }, ...actions)));
    items.forEach(i => i.fit());
  }

  function fitReqs() {
    const row = reqBox?.querySelector('.chips');
    if (!row) return;
    reqBox.classList.remove('tight', 'no-units');
    if (!row.clientWidth) return;
    for (const cls of ['tight', 'no-units']) {
      if (row.scrollWidth <= row.clientWidth) break;
      reqBox.classList.add(cls);
    }
  }

  function readFields() {
    const [m, s] = normalizeTime(fields.mins.value).split(':').map(Number);
    const total = Number(fields.total.value) || 0;
    const right = Math.min(Number(fields.right.value) || 0, total, Number.isInteger(config.maxRight) ? config.maxRight : Infinity);
    return { mins: m + s / 60, total, right, score: total > 0 ? right / total * 100 : 0 };
  }

  function setFields(values) {
    if (!values) {
      for (const input of Object.values(fields)) input.value = '';
      updateAccuracy();
      return;
    }
    const { mins = 0, total = 0, right = 0 } = values;
    fields.mins.value = mins > 0 ? formatTime(mins) : '';
    fields.total.value = config.fixedAttempts ? Number(config.minAttempts) : total;
    fields.right.value = config.rightLocked ? fields.total.value
      : Math.min(right, Number(fields.total.value), Number.isInteger(config.maxRight) ? config.maxRight : Infinity);
    updateAccuracy();
  }

  const maxAttempts = () => config.fixedAttempts ? Number(config.minAttempts) : Number(config.maxAttempts) || MAX_ATTEMPTS;

  function updateAccuracy() {
    const { total, right } = readFields();
    accuracyEl.hidden = total <= 0;
    if (accuracyEl.hidden) return;
    const pct = right / total * 100;
    accuracyEl.textContent = `${Math.round(pct)}%`;
    accuracyEl.style.color = accuracyColor(pct);
  }

  function wireFields() {
    for (const input of Object.values(fields)) {
      input.addEventListener('beforeinput', e => {
        if (e.inputType === 'insertText' && /[^\d:]/.test(e.data)) e.preventDefault();
        if (input !== fields.mins && e.inputType === 'insertText' && e.data?.includes(':')) e.preventDefault();
      });
      input.addEventListener('blur', commitFields);
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { commitFields(); if (!submitBtn.disabled) submitBtn.click(); } });
    }
    const { mins, total, right } = fields;
    mins.addEventListener('keydown', e => {
      const colon = mins.value.indexOf(':');
      if (mins.selectionStart !== mins.selectionEnd) return;
      if (e.key === 'Backspace' && mins.selectionStart === colon + 1) e.preventDefault();
      if (e.key === 'Delete' && mins.selectionStart === colon) e.preventDefault();
    });
    mins.addEventListener('input', () => {
      const cleaned = cleanTime(mins.value);
      if (cleaned !== mins.value) {
        const pos = stripTime(mins.value.slice(0, mins.selectionStart)).length;
        mins.value = cleaned;
        mins.setSelectionRange(pos, pos);
      }
      changed();
    });
    total.addEventListener('input', () => {
      total.value = clampInt(total.value, maxAttempts());
      if (config.rightLocked) right.value = total.value;
      updateAccuracy();
      changed();
    });
    right.addEventListener('input', () => { right.value = clampInt(right.value, Math.min(Number(total.value) || maxAttempts(), Number.isInteger(config.maxRight) ? config.maxRight : Infinity)); updateAccuracy(); changed(); });
  }
  let typingTimer = null;
  function changed() {
    formError.hidden = true;
    updateRequirements(false);
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => updateFlag(readFields()), 500);
  }

  function commitFields() {
    if (!fields || submitting) return;
    if (fields.mins.value) fields.mins.value = normalizeTime(fields.mins.value);
    if (config.rightLocked) fields.right.value = fields.total.value;
    else if (fields.total.value && fields.right.value) fields.right.value = Math.min(Number(fields.right.value) || 0, Number(fields.total.value));
    updateAccuracy();
    clearTimeout(typingTimer);
    updateRequirements(true);
  }

  const canSubmit = f => !submitting && f.mins * 60 >= 1 - 1e-6 && (f.total >= 1 || config.mode === 'game') && reqs.every(r => r.met(f));

  function updateRequirements(flag) {
    const f = readFields();
    for (const r of reqs) {
      const met = r.met(f);
      const chip = reqBox.querySelector(`[data-req="${r.key}"]`);
      chip.classList.toggle('met', met);
      chip.classList.toggle('unmet', !met);
      chip.firstChild.replaceWith(icon(met ? 'check' : 'cross', 'chip-state'));
    }
    submitBtn.disabled = !canSubmit(f);
    if (flag) updateFlag(f);
  }

  let flagKey = null, flagSeq = 0, flagReasons = [], flagLevel = null, flagShown = [], flagTimer = null;
  const fieldsKey = ({ mins, total, right }) => `${mins}|${total}|${right}`;
  const flagTimerStop = () => clearTimeout(flagTimer);

  function updateFlag(f) {
    const key = fieldsKey(f);
    if (key === flagKey) return;
    flagKey = key;
    closeConfirm();
    flagTimerStop();
    checkFlag(f);
  }

  async function checkFlag({ mins, total, right }) {
    if (!analyzeEnabled() || !config) return;
    const seq = ++flagSeq;
    const reply = await api('POST', '/api/ext/assess', { lessonId: config.lessonId, mins, total, right });
    if (seq !== flagSeq || view !== 'form') return;
    if (!reply.body?.success) { flagKey = null; return; }
    const at = Date.now();
    flagReasons = (reply.body.reasons || []).map(r => r.countdown
      ? { ...r, lastAt: at - r.countdown.agoMs, clearsAt: at + r.countdown.clearsInMs }
      : r);
    tickFlag();
  }

  function tickFlag() {
    flagTimerStop();
    const now = Date.now();
    flagReasons = flagReasons.filter(r => !r.clearsAt || r.clearsAt > now);
    renderFlag(flagReasons.map(r => r.clearsAt ? { ...r, text: countdownText(r, now) } : r));
    const next = Math.min(...flagReasons.filter(r => r.clearsAt).map(r => r.clearsAt));
    if (Number.isFinite(next)) flagTimer = setTimeout(tickFlag, (next - now) % 1000 || 1000);
  }

  function countdownText(r, now) {
    const gapSecs = (now - r.lastAt) / 1000;
    const ago = gapSecs < 60 ? 'under a minute' : `${Math.floor(gapSecs / 60)} min`;
    return r.text.replace('{ago}', ago).replace('{wait}', fmtDuration(Math.ceil((r.clearsAt - now) / 1000)));
  }

  function renderFlag(reasons) {
    flagShown = reasons;
    flagEl.hidden = !reasons.length;
    flagLevel = !reasons.length ? null : reasons.some(r => r.level === 'suspicious') ? 'suspicious' : 'unusual';
    if (flagLevel !== 'suspicious') closeConfirm();
    else if (confirming()) renderConfirm();
    if (!reasons.length) return setFlagTip(false);
    const label = flagLevel === 'suspicious' ? 'Suspicious' : 'Unusual';
    flagEl.classList.toggle('suspicious', flagLevel === 'suspicious');
    flagLabel.textContent = label;
    flagTip.replaceChildren(h('ul', {}, reasons.map(r => h('li', { text: r.text }))));
  }

  const flagTipOpen = () => !!flagEl?.classList.contains('open');
  function setFlagTip(open) {
    if (!flagEl) return;
    flagEl.classList.toggle('open', open);
    flagEl.querySelector('.flag-info')?.setAttribute('aria-expanded', String(open));
  }
  const confirming = () => actionsEl?.classList.contains('confirming');
  function renderConfirm() {
    confirmEl.replaceChildren(h('div', { class: 'confirm-box' }, icon('warn', 'confirm-icon'),
      h('ul', {}, flagShown.filter(r => r.level === 'suspicious').map(r => h('li', { text: r.text })))));
  }
  function openConfirm() {
    setFlagTip(false);
    renderConfirm();
    actionsEl.classList.add('confirming');
    confirmEl.hidden = false;
    cancelBtn.hidden = false;
    submitBtn.classList.add('anyway');
    setSubmitLabel('Submit anyway');
    cancelBtn.focus();
  }
  function closeConfirm() {
    if (!confirming()) return;
    actionsEl.classList.remove('confirming');
    confirmEl.hidden = true;
    cancelBtn.hidden = true;
    submitBtn.classList.remove('anyway');
    setSubmitLabel('Submit');
  }

  const creditsLeft = () => (me && me.account.plan !== 'paid' && me.account.freeSubmitLimit != null
    ? Math.max(0, me.account.freeSubmitLimit - (me.account.freeSubmitsUsed || 0)) : null);

  function setSubmitLabel(text, loading) {
    const left = !loading && text === 'Submit' ? creditsLeft() : null;
    submitBtn.replaceChildren(loading ? spinner('sm') : '', text,
      left != null ? h('span', { class: 'credits-left', text: `${left} ${left === 1 ? 'credit' : 'credits'} left` }) : '');
  }

  let reloadedExpired = false;

  function onSubmitClick() {
    commitFields();
    if (submitBtn.disabled) return;
    if (flagLevel === 'suspicious' && !confirming()) return openConfirm();
    closeConfirm();
    submit();
  }

  function setLocked(locked) {
    for (const [name, input] of Object.entries(fields)) {
      input.disabled = locked
        || (name === 'total' && config.fixedAttempts)
        || (name === 'right' && config.rightLocked);
    }
  }
  function keepAlive() {
    let port = null, timer = null;
    try {
      port = chrome.runtime.connect({ name: 'submit' });
      timer = setInterval(() => { try { port.postMessage({ type: 'keepalive' }); } catch {} }, 20000);
    } catch {}
    return () => { clearInterval(timer); try { port?.disconnect(); } catch {} };
  }

  async function submit() {
    if (submitting) return;
    const { mins, total, right } = readFields();
    const gen = generation;
    submitting = true;
    busy = true;
    setLocked(true);
    setFlagTip(false);
    formError.hidden = true;
    actionsEl.classList.add('submitting');
    submitBtn.disabled = true;
    setSubmitLabel('Submitting…', true);

    const stop = keepAlive();
    let reply;
    try {
      reply = await api('POST', '/api/ext/submit', { lessonId: config.lessonId, mins, total, right });
    } finally {
      stop();
      submitting = false;
      busy = false;
    }
    if (gen !== generation) return;
    const b = reply.body || {};

    if (b.success) {
      config = null;
      reloadedExpired = false;
      if (me && b.account?.freeSubmitsUsed != null) me.account.freeSubmitsUsed = b.account.freeSubmitsUsed;
      return showResult(b);
    }
    if (reply.lost || (reply.status === 0 && !reply.stale)) {
      config = null;
      return showMessage({
        name: 'result', kind: 'warn', title: 'We lost track of this submit',
        text: 'It may still have gone through. Check your gradebook before trying again.',
        actions: [linkButton('View gradebook', GRADEBOOK_URL, 'primary'), button('Done', () => load(), 'secondary')],
      });
    }
    if (b.code === 'UNCONFIRMED') {
      config = null;
      return showMessage({
        name: 'result', kind: 'error', title: "Couldn't confirm your submit", text: b.message,
        actions: [linkButton('View gradebook', GRADEBOOK_URL, 'primary'), button('Done', () => load(), 'secondary')],
        support: true,
      });
    }
    if (b.code === 'LESSON_EXPIRED' && !reloadedExpired) {
      reloadedExpired = true;
      config = null;
      await load(true);
      if (view === 'form') showFormError('This activity timed out, so it was loaded again. Check the fields and submit.', true);
      return;
    }
    if (showGate(reply)) return;
    actionsEl.classList.remove('submitting');
    setLocked(false);
    setSubmitLabel('Submit');
    updateRequirements(false);
    flagKey = null;
    showFormError(b.message || 'Something went wrong while submitting. Try again in a moment.');
  }

  function showFormError(text, info) {
    formError.textContent = text;
    formError.classList.toggle('info', !!info);
    formError.hidden = false;
  }

  async function showResult(b) {
    await storage.set({
      [SUBMITTED_KEY]: {
        title: headerTitle.textContent,
        recent: b.recent || null,
        gradebook: b.gradebook ? {
          percent: b.gradebook.percent, durationSecs: b.gradebook.durationSecs,
          gradeId: b.gradebook.gradeId, title: b.gradebook.title, score: b.gradebook.score, date: b.gradebook.date,
        } : null,
        used: !!outOfSubmits(),
        at: Date.now(),
      },
    });
    location.assign(GRADEBOOK_URL);
  }

  function showSubmitted(s) {
    setHeader(s.title || 'Hackemos');
    const pill = resultPill(s);
    showMessage({
      name: 'result',
      kind: 'ok',
      title: 'Submitted',
      text: pill ? null : submitMessage(s.gradebook),
      actions: s.used ? [unlimitedButton()] : [],
      extra: [pill, s.used && h('p', { class: 'muted', text: 'That was your last free credit.' })],
    });
  }

  const STYLES = `
    :host { all: initial; }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    [hidden] { display: none !important; }

    .root {
      --primary: #00BFFF; --button: #fff; --on-button: #0a0a0b; --primary-tint: rgba(0,191,255,0.1); --on-primary: #04121a;
      --success: #34d399; --warning: #f5a524; --danger: #e24b4a;
      --text: #EEEEF2; --text-muted: #a9a9bb; --text-faint: #75758a;
      --well: #050506; --shell: #0e0e10; --nested: rgba(255,255,255,0.035); --hover: rgba(255,255,255,0.06);
      --line: rgba(255,255,255,0.08); --line-strong: rgba(255,255,255,0.14);
      --control-border: rgba(255,255,255,0.22); --control-border-hover: rgba(255,255,255,0.32); --control-border-focus: rgba(255,255,255,0.6);
      --focus-ring: rgba(0,191,255,0.5);
      --radius-sm: 6px; --radius: 8px; --radius-lg: 12px; --radius-xl: 14px;
      --width: 392px;
      --top: max(16px, 18vh); --bottom: 0px; --shift: 0px;
      font-family: "Hackemos Space Grotesk", system-ui, sans-serif;
      font-size: 14px; line-height: 1.5; color: var(--text);
      -webkit-font-smoothing: antialiased;
      user-select: none; -webkit-user-select: none;
    }
    input { user-select: text; -webkit-user-select: text; }
    .root.compact { --width: 352px; }
    svg { display: block; fill: currentColor; flex-shrink: 0; }
    a { color: var(--primary); text-decoration: none; }
    a:hover { text-decoration: underline; }
    button { font: inherit; color: inherit; }
    :focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
    .root { --in: .36s; --out: .26s; --ease-in: cubic-bezier(.35,.15,.15,1); --ease-out: cubic-bezier(.4,0,.6,1); }
    .tab {
      position: fixed; right: 0; top: var(--top); z-index: 1;
      width: 34px; height: 86px;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9px;
      background: var(--shell); border: 1px solid var(--line-strong); border-right: 0;
      border-radius: var(--radius-xl) 0 0 var(--radius-xl); cursor: pointer; touch-action: none;
      box-shadow: 0 8px 22px rgba(0,0,0,0.3);
      transition: opacity .14s ease calc(var(--out) - .14s), background .15s;
    }
    .tab-logo { width: 15px; height: 18px; color: var(--primary); }
    .tab-icon { width: 11px; height: 11px; color: var(--text-muted); }
    .tab:hover .tab-icon { color: var(--text); }
    .open .tab { opacity: 0; pointer-events: none; transition: opacity .1s ease, background .15s; }
    .dragging .tab, .dragging .head { cursor: grabbing; }

    .panel-wrap {
      position: fixed; top: calc(var(--top) - var(--shift)); right: 0;
      width: min(var(--width), calc(100vw - 20px));
      filter: drop-shadow(0 8px 11px rgba(0,0,0,0.3));
      visibility: hidden; transition: filter var(--out) var(--ease-out), visibility 0s linear var(--out);
    }
    .open .panel-wrap { filter: drop-shadow(0 18px 16px rgba(0,0,0,0.45)); visibility: visible; transition: filter var(--in) var(--ease-in); }
    .up .panel-wrap { top: auto; bottom: calc(var(--bottom) - var(--shift)); }
    .panel {
      display: flex; flex-direction: column; max-height: calc(100vh - var(--top) + var(--shift) - 10px);
      background: var(--shell); border: 1px solid var(--line-strong); border-right: 0; border-radius: var(--radius-xl) 0 0 var(--radius-xl);
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.05);
      clip-path: inset(var(--shift) 0 calc(100% - 86px - var(--shift)) calc(100% - 34px) round 14px 0 0 14px);
      transition: clip-path var(--out) var(--ease-out);
      position: relative;
    }
    .up .panel { max-height: calc(100vh - var(--bottom) + var(--shift) - 10px); clip-path: inset(calc(100% - 86px - var(--shift)) 0 var(--shift) calc(100% - 34px) round 14px 0 0 14px); }
    .open .panel { clip-path: inset(0 0 0 0 round 14px 0 0 14px); transition: clip-path var(--in) var(--ease-in); }
    .panel > * { opacity: 0; transition: opacity .1s ease; }
    .open .panel > * { opacity: 1; transition: opacity .22s ease .1s; }
    @media (prefers-reduced-motion: reduce) {
      .tab, .open .tab, .panel-wrap, .panel, .open .panel, .panel > *, .open .panel > * { transition: none; }
    }

    .head { display: flex; align-items: center; gap: 14px; cursor: grab; touch-action: none; padding: clamp(12px, 2.2vh, 16px) 12px clamp(11px, 1.9vh, 14px) 18px; border-bottom: 1px solid var(--line); }
    .head-logo { width: 22px; height: 26px; color: var(--primary); }
    .close {
      width: 30px; height: 30px; margin: -4px 0 -4px auto; flex-shrink: 0; display: flex; align-items: center; justify-content: center;
      background: none; border: 0; border-radius: var(--radius); color: var(--text-muted); cursor: pointer;
      transition: color .15s;
    }
    .close:hover { color: var(--text); }
    .close-icon { width: 12px; height: 12px; }
    .head-text { flex: 1; min-width: 0; align-self: center; }
    .title { font-size: 16.5px; font-weight: 700; letter-spacing: -0.01em; line-height: 1.3; overflow-wrap: anywhere; }

    .body { padding: clamp(12px, 1.8vh, 14px) 18px clamp(14px, 2.4vh, 18px); overflow-y: auto; display: flex; flex-direction: column; gap: clamp(12px, 2.2vh, 16px); }

    .written-row { display: flex; align-items: center; gap: 12px; padding: 11px 12px; background: var(--well); border: 1px solid var(--line); border-radius: var(--radius); }
    .written-row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .written-row-title { font-size: 13px; font-weight: 600; color: var(--text); }
    .written-row-sub { font-size: 11.5px; color: var(--text-muted); }
    .written-row .btn { min-height: 32px; padding: 6px 14px; font-size: 12px; }
    .written-item { display: flex; flex-direction: column; gap: 8px; padding: 12px; background: var(--well); border: 1px solid var(--line); border-radius: var(--radius); }
    .written-q { margin: 0; font-size: 12.5px; line-height: 1.5; color: var(--text); }
    .written-text {
      width: 100%; box-sizing: border-box; min-height: 60px; resize: vertical; padding: 8px 10px;
      font: inherit; font-size: 12.5px; line-height: 1.5; color: var(--text);
      background: var(--shell); border: 1px solid var(--control-border); border-radius: var(--radius); outline: none;
    }
    .written-text:hover { border-color: var(--control-border-hover); }
    .written-text:focus { border-color: var(--control-border-focus); }
    .written-text.invalid { border-color: color-mix(in srgb, var(--danger) 45%, transparent); }
    .written-state { font-size: 11.5px; color: var(--text-muted); }
    .written-state { display: inline-flex; align-items: center; gap: 6px; }
    .written-state-icon { width: 11px; height: 11px; color: var(--warning); }
    .written .form-actions .btn { flex: 1 1 0; }
    .loading { min-height: 170px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; color: var(--text-muted); font-size: 13px; }
    .spinner {
      display: inline-block; width: 26px; height: 26px; border-radius: 50%;
      border: 2.5px solid var(--line); border-top-color: var(--primary);
      animation: spin .7s linear infinite;
    }
    .spinner.sm { width: 13px; height: 13px; border-width: 2px; border-top-color: currentColor; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .reqs { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; background: var(--well); border: 1px solid var(--line); border-radius: var(--radius); }
    .reqs-label { font-size: 10.5px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--text-muted); }
    .chips { display: flex; flex-wrap: nowrap; gap: 6px; min-width: 0; overflow: hidden; }
    .reqs.tight .chips { gap: 4px; }
    .reqs.tight .chip { padding: 3px 8px; gap: 5px; }
    .reqs.no-units .unit { display: none; }
    .chip {
      display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px;
      font-size: 12px; font-weight: 500; white-space: nowrap;
      color: var(--text); background: var(--nested); border: 1px solid var(--line);
    }
    .chip-state { width: 11px; height: 11px; }
    .chip.met .chip-state { color: var(--primary); }
    .chip.unmet .chip-state { color: var(--danger); }
    .form { display: flex; flex-direction: column; gap: clamp(13px, 2.4vh, 18px); }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(11px, 2vh, 14px) 10px; }
    .full { grid-column: 1 / -1; }
    .field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .label { font-size: 10.5px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--text-muted); }
    .accuracy { margin-left: 6px; font-variant-numeric: tabular-nums; transition: color .2s; }
    .input {
      display: flex; align-items: center; background: var(--well); border: 1px solid var(--control-border); border-radius: var(--radius);
      transition: border-color .15s;
    }
    .input-icon { width: 12px; height: 12px; margin-left: 12px; color: var(--text-faint); pointer-events: none; }
    .input:hover { border-color: var(--control-border-hover); }
    .input:focus-within { border-color: var(--control-border-focus); }
    input:focus, input:focus-visible { outline: none; }
    input {
      width: 100%; min-width: 0; padding: clamp(7px, 1.2vh, 9px) 12px clamp(7px, 1.2vh, 9px) 10px; background: transparent; border: 0; outline: none;
      font: inherit; font-size: 14px; color: var(--text); font-variant-numeric: tabular-nums; letter-spacing: .02em;
    }
    input::placeholder { color: var(--text-faint); }
    input:disabled { color: var(--text-muted); cursor: not-allowed; }
    .actions, .form-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .form-actions { padding-top: clamp(12px, 2.1vh, 16px); border-top: 1px solid var(--line); row-gap: 12px; }
    .form-actions:has(.flag:not([hidden])) { padding-top: 0; border-top: 0; }
    .form-actions .flag, .form-actions .confirm { order: 0; }
    .form-actions .edit { order: 1; flex: 1 1 0; }
    .form-actions .submit { order: 2; flex: 1 1 0; }

    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      padding: 9px 18px; min-height: 38px; border-radius: var(--radius); cursor: pointer;
      font-size: 13px; font-weight: 700; letter-spacing: .01em; white-space: nowrap; text-decoration: none !important;
      border: 1px solid; transition: background .15s, border-color .15s, color .15s;
    }
    .btn.primary { background: var(--button); border-color: var(--button); color: var(--on-button); }
    .btn.primary:hover:not(:disabled) { background: var(--primary); border-color: var(--primary); color: var(--on-primary); }
    .btn.secondary { background: transparent; border-color: var(--control-border); color: var(--text); }
    .btn.secondary:hover:not(:disabled) { background: var(--hover); border-color: var(--control-border-focus); color: var(--text); }
    .btn:disabled { background: var(--nested); border-color: var(--line); color: var(--text-muted); opacity: .7; cursor: not-allowed; }
    .btn:active:not(:disabled) { filter: brightness(0.86); }
    .btn.anyway:hover:not(:disabled) { background: var(--danger); border-color: var(--danger); color: var(--text); }
    .submit { min-width: 96px; }
    .credits-left { padding: 2px 8px; border-radius: 999px; background: rgba(4,18,26,0.14); font-size: 11.5px; font-weight: 600; }
    .btn:disabled .credits-left { background: var(--line); }

    .flag { --flag: var(--warning); flex: 1 1 100%; margin-bottom: 8px; border-radius: var(--radius); background: var(--well); border: 1px solid var(--line); overflow: hidden; }
    .flag.suspicious { --flag: var(--danger); }
    .flag-info {
      display: flex; align-items: center; gap: 9px; width: 100%; min-height: 44px; padding: 10px 14px;
      background: none; border: 0; cursor: pointer; font-size: 13px; font-weight: 500; color: var(--text); text-align: left;
    }
    .flag-info:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--focus-ring); }
    .flag-icon { width: 12px; height: 12px; color: var(--flag); }
    .flag-label { font-weight: 600; }
    .flag-why { display: inline-flex; align-items: center; gap: 5px; margin-left: auto; font-size: 12px; font-weight: 400; color: var(--text-faint); transition: color .15s; }
    .flag.open .flag-why, .flag-info:hover .flag-why { color: var(--text-muted); }
    .flag-caret { width: 9px; height: 9px; transition: transform .15s; }
    .flag.open .flag-caret { transform: rotate(180deg); }
    .flag-tip { display: none; padding: 0 14px 14px; font-size: 12.5px; line-height: 1.5; color: var(--text-muted); }
    .flag.open .flag-tip { display: block; }
    .flag-tip ul { padding-left: 16px; display: flex; flex-direction: column; gap: 5px; }
    .flag-tip li::marker { color: var(--text-faint); }
    .confirm { flex: 1 1 100%; font-size: 13px; color: var(--text); animation: confirmIn .18s ease; }
    .confirm-box { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 6px; padding: 11px 14px; background: var(--well); border: 1px solid var(--line); border-radius: var(--radius); }
    .confirm-box ul { list-style: none; display: flex; flex-direction: column; gap: 8px; }
    .confirm-icon { width: 12px; height: 12px; margin-top: 4px; color: var(--danger); }
    .confirming .flag, .submitting .flag { display: none; }
    @keyframes confirmIn { from { opacity: 0; transform: translateY(-3px); } }
    @media (prefers-reduced-motion: reduce) { .confirm { animation: none; } }

    .inline-error { font-size: 13px; color: var(--text); }
    .inline-error.info { color: var(--text-muted); }
    .message { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 12px 6px 4px; }
    .message h2 { font-size: 16px; font-weight: 700; letter-spacing: -0.01em; }
    .message p { font-size: 13px; color: var(--text-muted); max-width: 320px; }
    .message .actions { justify-content: center; margin-top: 8px; }
    .message-icon { width: 24px; height: 24px; color: var(--text-muted); }
    .message.ok .message-icon { color: var(--primary); }
    .message.error .message-icon { color: var(--danger); }
    .message.warn .message-icon { color: var(--warning); }
    .message .result-pill {
      padding: 5px 13px; border-radius: 999px; background: var(--nested); border: 1px solid var(--line);
      font-size: 13px; color: var(--text-muted); font-variant-numeric: tabular-nums; white-space: nowrap;
    }
    .result-pct { font-weight: 600; }
    .muted { color: var(--text-faint) !important; font-size: 12px !important; }
    .support { font-size: 12px !important; margin-top: 4px; }

    .upgrade { gap: 16px; padding-top: 6px; }
    .upgrade .sub { margin-top: -8px; }
    .plan-card {
      width: 100%; display: flex; flex-direction: column; gap: 16px; padding: 18px; text-align: left;
      border-radius: var(--radius-xl); border: 1.5px solid var(--primary); background: var(--shell);
    }
    .plan-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .plan-name { font-size: 15px; font-weight: 700; }
    .price { display: flex; align-items: baseline; gap: 6px; }
    .amount { font-size: 26px; font-weight: 700; line-height: 1; color: var(--text); }
    .once { font-size: 12px; color: var(--text-muted); white-space: nowrap; }
    .plan-card .btn { width: 100%; padding-top: 11px; padding-bottom: 11px; }
    .pack {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px;
      margin-top: -4px; padding: 12px 16px; border-radius: var(--radius-lg); cursor: pointer;
      background: var(--nested); border: 1px solid var(--line);
      font-size: 13px; color: var(--text-muted); transition: border-color .15s, color .15s;
    }
    .pack:hover { border-color: var(--line-strong); color: var(--text); }
    .pack-price { font-weight: 600; color: var(--text); }
  `;

  async function start() {
    const { injectEnabled, injectLocked, features, tabTop, tabDown: down, account, accountAt } = await storage.get(
      ['injectEnabled', 'injectLocked', 'features', 'tabTop', 'tabDown', 'account', 'accountAt']);
    tabDown = down === true;
    tabFrac = typeof tabTop === 'number' && tabTop >= 0 && tabTop <= 1 ? tabTop : null;
    if (!accountAt || Date.now() - accountAt > 10 * 60 * 1000) void api('GET', '/api/ext/me');
    if (account?.deletionAt) return;
    if (isGradebook) return startGradebook(injectEnabled === false || features?.overlay === false);
    if (injectEnabled === false || features?.overlay === false) return;
    if (injectLocked) return void api('GET', '/api/ext/me');
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount, { once: true });
  }

  async function startGradebook(off) {
    const { [SUBMITTED_KEY]: submitted } = await storage.get(SUBMITTED_KEY);
    if (!submitted) return;
    await storage.remove(SUBMITTED_KEY);
    if (off || !(Date.now() - submitted.at < SUBMITTED_MAX_AGE)) return;
    mount();
    root.classList.add('open');
    showSubmitted(submitted);
    markSubmittedRow(submitted.gradebook);
  }

  function submittedRow(g) {
    if (!g) return null;
    const rows = [...document.querySelectorAll('.grades__container table tbody tr')];
    if (g.gradeId) {
      const re = new RegExp(`/print_grade_for_student/${Number(g.gradeId)}(?:/|$)`);
      const row = rows.find(r => [...r.querySelectorAll('a[href*="print_grade_for_student/"]')].some(a => re.test(a.getAttribute('href'))));
      if (row) return row;
    }
    if (!g.title || !g.score || !g.date) return null;
    const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
    const matches = rows.filter(r => {
      const cells = r.querySelectorAll('td');
      if (cells.length < 5) return false;
      const title = cells[0].cloneNode(true);
      title.querySelectorAll('span').forEach(s => s.remove());
      return clean(title.textContent) === clean(g.title) && clean(cells[1].textContent) === clean(g.score)
        && clean(cells[3].textContent) === clean(g.date);
    });
    return matches.length === 1 ? matches[0] : null;
  }

  function markSubmittedRow(g) {
    const row = submittedRow(g);
    const box = row?.closest('table')?.parentElement;
    if (!box) return;
    row.classList.add('hackemos-submitted');
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    const STROKE = 1.5, RADIUS = 10, INSET_Y = 4;
    const ring = svg('0 0 0 0', [], null);
    ring.removeAttribute('viewBox');
    ring.setAttribute('class', 'hackemos-submitted-ring');
    ring.style.cssText = 'position:absolute;z-index:1;pointer-events:none;overflow:visible;';
    const rect = document.createElementNS(SVG_NS, 'rect');
    Object.entries({ x: STROKE / 2, y: STROKE / 2, rx: RADIUS, fill: 'none', stroke: '#00BFFF', 'stroke-width': STROKE })
      .forEach(([k, v]) => rect.setAttribute(k, v));
    ring.append(rect);
    box.append(ring);
    const place = () => {
      const b = box.getBoundingClientRect(), r = row.getBoundingClientRect();
      const width = Math.round(r.width), height = Math.round(r.height) - INSET_Y * 2;
      Object.assign(ring.style, {
        top: `${Math.round(r.top - b.top + box.scrollTop) + INSET_Y}px`, left: `${Math.round(r.left - b.left + box.scrollLeft)}px`,
        width: `${width}px`, height: `${height}px`,
      });
      rect.setAttribute('width', width - STROKE);
      rect.setAttribute('height', height - STROKE);
    };
    place();
    new ResizeObserver(place).observe(box);
    row.scrollIntoView({ block: 'nearest' });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const account = changes.account?.newValue;
    if (isGradebook) {
      if (changes.features?.newValue?.overlay === false || changes.injectEnabled?.newValue === false || account?.deletionAt) unmount();
      return;
    }
    if (account?.deletionAt) return unmount();
    if (account && changes.account.oldValue?.deletionAt && !host) return start();
    if (me && account?.id === me.account.id) {
      Object.assign(me.account, { plan: account.plan, freeSubmitLimit: account.freeSubmitLimit, freeSubmitsUsed: account.freeSubmitsUsed });
    }
    if (changes.features?.newValue?.overlay === false) return unmount();
    if (changes.injectEnabled?.newValue === false) return unmount();
    const overlayBack = changes.features?.oldValue?.overlay === false && changes.features.newValue?.overlay !== false;
    if ((changes.injectEnabled || changes.injectLocked?.newValue === false || overlayBack) && !host) start();
  });

  start();
})();
