(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const layer = $('#windowLayer');
  const menu = $('#startMenu');
  const dockInner = $('#dockInner');
  const openWindows = new Map();
  const appKeyHandlers = new Map();
  const minimizedByShowDesktop = new Set();
  const notifications = [];

  let zIndex = 11;
  let activeWindowId = null;
  let cascadeIndex = 0;
  let toastTimer = null;
  let contextMenu = null;
  let metaDown = false;
  let dockMagnifyEnabled = true;

  let calcValue = '0';
  let calcStored = null;
  let calcOp = null;
  let calcFresh = false;

  const CHANGELOG_KEY = 'fhh-os-changelog-1.0.2';
  const WALLPAPER_KEY = 'fhh-os-wallpaper';
  const WALLPAPER_PRESETS = {
    default: '',
    aurora: 'radial-gradient(ellipse at 75% 25%,#234a52 0,transparent 42%),radial-gradient(ellipse at 18% 85%,#213249 0,transparent 45%),linear-gradient(135deg,#0b1119,#101b28)',
    sunset: 'radial-gradient(ellipse at 70% 20%,#5a3040 0,transparent 42%),radial-gradient(ellipse at 20% 90%,#2b3350 0,transparent 45%),linear-gradient(135deg,#120f17,#201420)',
    forest: 'radial-gradient(ellipse at 65% 30%,#244a36 0,transparent 42%),radial-gradient(ellipse at 20% 85%,#182f2a 0,transparent 45%),linear-gradient(135deg,#08110d,#101c18)',
    midnight: 'radial-gradient(ellipse at 70% 25%,#1d3557 0,transparent 42%),linear-gradient(135deg,#070b12,#0e1624)',
    mono: 'linear-gradient(135deg,#101317,#1b2028)'
  };

  const symbols = {files:'▧',notes:'▤',calc:'＋',terminal:'⌘',settings:'⚙',about:'F',changelog:'✦',browser:'◎'};
  const names = {files:'File Manager',notes:'FHH Notes',calc:'FHH Calc',terminal:'FHH Terminal',settings:'Settings',about:'About FHH OS',changelog:'更新日志',browser:'Browser'};

  const escapeHTML = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function isTypingTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function isLocked() {
    const ls = $('#lockScreen');
    return !!(ls && ls.classList.contains('show'));
  }

  function pushNotification(message) {
    const time = new Intl.DateTimeFormat(undefined, {hour:'2-digit', minute:'2-digit'}).format(new Date());
    notifications.push({message: String(message), time});
    if (notifications.length > 20) notifications.shift();
    renderQuickPanelIfOpen();
  }

  const toast = (message) => {
    const el = $('#toast');
    if (el) {
      el.textContent = message;
      el.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
    }
    pushNotification(message);
  };

  function applyTheme(light) {
    document.documentElement.classList.toggle('light-mode', !!light);
    try { localStorage.setItem('fhh-os-theme', light ? 'light' : 'dark'); } catch (_) {}
    const themeSwitch = $('#themeSwitch');
    if (themeSwitch) themeSwitch.checked = !!light;
    const qt = $('#quickThemeToggle');
    if (qt) {
      qt.classList.toggle('active', !!light);
      const b = qt.querySelector('b');
      if (b) b.textContent = light ? 'Dark theme' : 'Light theme';
    }
    renderQuickPanelIfOpen();
  }

  function applyWallpaper(value) {
    const desktop = $('#desktop');
    if (!desktop) return;
    if (!value) desktop.style.background = '';
    else if (value.startsWith('url(')) desktop.style.background = `${value} center/cover no-repeat`;
    else desktop.style.background = value;
  }

  function appContent(id) {
    if (id === 'notes') {
      return `<h2>Your thoughts, in one place.</h2>
        <p>Notes are saved automatically on this computer.</p>
        <div class="app-toolbar"><span class="muted" id="noteCount">0 characters</span><button class="small-button" id="clearNotes">Clear note</button></div>
        <textarea class="notes-editor" id="notesEditor" placeholder="Start writing..."></textarea>
        <div class="note-status" id="noteStatus">Saved locally</div>`;
    }
    if (id === 'calc') {
      return `<div class="calc-shell"><div class="calc-display" id="calcDisplay">0</div><div class="calc-grid">${[
        ['C','clear'],['±','sign'],['%','percent'],['÷','÷'],
        ['7','7'],['8','8'],['9','9'],['×','×'],
        ['4','4'],['5','5'],['6','6'],['−','−'],
        ['1','1'],['2','2'],['3','3'],['+','+'],
        ['0','0'],['.','.'],['⌫','back'],['=','=']
      ].map(([label,key]) => `<button class="${['÷','×','−','+'].includes(key)?'operator':''} ${key==='='?'equals':''}" data-key="${key}">${label}</button>`).join('')}</div></div>`;
    }
    if (id === 'terminal') {
      return `<h2>Command workspace</h2>
        <p>This is a safe built-in command simulator. It does not execute Windows commands or access system files.</p>
        <div class="terminal-box" id="terminalOutput"><div>FHH Terminal 1.0.2</div><div>Type <b>help</b> to see available commands.</div></div>
        <form class="terminal-form" id="terminalForm"><input class="field" id="terminalInput" autocomplete="off" placeholder="Enter a command..."><button class="small-button">Run</button></form>`;
    }
    if (id === 'browser') {
      return `<div class="browser-shell">
        <div class="browser-bar">
          <button class="browser-btn" id="browserBack" type="button">◀</button>
          <button class="browser-btn" id="browserForward" type="button">▶</button>
          <button class="browser-btn" id="browserReload" type="button">↻</button>
          <button class="browser-btn" id="browserHome" type="button">⌂</button>
          <input id="browserUrl" type="text" placeholder="输入网址或搜索..." autocomplete="off">
          <button class="browser-btn" id="browserGo" type="button">Go</button>
        </div>
        <div class="browser-view-wrap">
          <webview id="browserView" src="https://www.bing.com" allowpopups></webview>
        </div>
        <div class="note-status" id="browserStatus">Ready</div>
      </div>`;
    }
    if (id === 'files') {
      return `<h2>Your workspace</h2>
        <p>A simple workspace index for FHH OS. These are app areas, not a browser into your private Windows files.</p>
        <div class="file-list">
          <div class="file-item"><i>▤</i><b>Documents</b><small>Personal workspace</small></div>
          <div class="file-item"><i>▧</i><b>Projects</b><small>Work in progress</small></div>
          <div class="file-item"><i>✧</i><b>FHH Apps</b><small>Built-in tools</small></div>
          <div class="file-item"><i>◷</i><b>Recent</b><small>Recent activity</small></div>
          <div class="file-item"><i>☆</i><b>Favorites</b><small>Quick access</small></div>
          <div class="file-item"><i>⌁</i><b>Cloud</b><small>Not connected</small></div>
        </div>`;
    }
    if (id === 'changelog') {
      return `<div class="changelog-head">
          <div class="changelog-badge">✦</div>
          <div>
            <h2>FHH OS Desktop 1.0.2 更新日志</h2>
            <p>本次更新重点：macOS 风格 Dock、菜单栏、Launchpad、窗口交通灯与更完整的桌面体验。</p>
          </div>
        </div>
        <ul class="changelog-list">
          <li><b>Dock 动画</b><span>macOS 风格 Dock：悬停放大、邻近图标联动缩放、上浮、运行指示点与点击弹跳</span></li>
          <li><b>顶部菜单栏</b><span>文件 / 编辑 / 视图 / 窗口 / 帮助 菜单，右侧快速设置与时钟</span></li>
          <li><b>窗口</b><span>红黄绿交通灯控制，最大化/还原、双击标题栏、最小化、层叠窗口</span></li>
          <li><b>Launchpad</b><span>全屏启动台，搜索应用并回车打开</span></li>
          <li><b>壁纸</b><span>设置中可选择预设桌面背景或上传本地图片</span></li>
          <li><b>Browser</b><span>内置浏览器，支持网址/搜索、前进、后退、刷新、主页</span></li>
          <li><b>快捷键</b><span>Ctrl + Esc / Win 键打开启动台；Ctrl + Alt + T/N/C/F/B 快速打开应用；Ctrl + L 锁屏</span></li>
          <li><b>右键菜单</b><span>桌面空白、图标、Dock、窗口标题栏、菜单栏右侧均可右键</span></li>
          <li><b>快速设置</b><span>点击菜单栏时钟或右上角图标打开快速设置、窗口列表与通知</span></li>
          <li><b>锁屏</b><span>锁屏按钮 / Ctrl + L 锁定，Enter 或点击解锁</span></li>
          <li><b>计算器</b><span>支持键盘输入数字、运算符、Enter、Backspace、Escape</span></li>
          <li><b>终端</b><span>help、open notes、theme light、history、exit 等命令</span></li>
        </ul>
        <div class="changelog-foot">
          <span class="muted">Version 1.0.2 · FHHWindows</span>
          <button class="small-button" id="markChangelogRead" type="button">知道了</button>
        </div>`;
    }
    if (id === 'settings') {
      return `<h2>Make it yours.</h2>
        <p>Personalize your FHH OS desktop environment.</p>
        <div class="settings-row"><div><b>Light appearance</b><small>Switch between dark and light desktop themes.</small></div><input class="switch" type="checkbox" id="themeSwitch"></div>
        <div class="settings-row" style="display:block">
          <div><b>Desktop wallpaper</b><small>Choose a preset background or upload a local image.</small></div>
          <div class="wallpaper-grid">
            <button class="wallpaper-option" data-wallpaper="default" type="button">Default</button>
            <button class="wallpaper-option" data-wallpaper="aurora" type="button">Aurora</button>
            <button class="wallpaper-option" data-wallpaper="sunset" type="button">Sunset</button>
            <button class="wallpaper-option" data-wallpaper="forest" type="button">Forest</button>
            <button class="wallpaper-option" data-wallpaper="midnight" type="button">Midnight</button>
            <button class="wallpaper-option" data-wallpaper="mono" type="button">Mono</button>
          </div>
          <div class="wallpaper-actions">
            <input class="wallpaper-file" id="wallpaperFile" type="file" accept="image/*">
            <button class="small-button" id="wallpaperReset" type="button">Reset</button>
          </div>
        </div>
        <div class="settings-row"><div><b>更新日志</b><small>查看 FHH OS Desktop 1.0.2 新增功能与快捷键。</small></div><button class="small-button" id="settingsChangelog" type="button">查看更新日志</button></div>
        <div class="settings-row"><div><b>Session</b><small>Lock the desktop or reset local demo data.</small></div><div class="settings-actions"><button class="small-button" id="settingsLock" type="button">Lock now</button><button class="small-button" id="resetData" type="button">Reset data</button></div></div>
        <div class="settings-row"><div><b>Desktop information</b><small>FHH OS Desktop · Version 1.0.2</small></div><span>● Ready</span></div>
        <div class="settings-row"><div><b>Data storage</b><small>Notes and preferences are stored locally in this app.</small></div><span>Local</span></div>`;
    }
    if (id === 'about') {
      return `<div class="about-mark">F</div>
        <h2>FHH OS Desktop</h2>
        <p>A unified desktop workspace by FHHWindows. Explore a focused desktop with a launcher, app windows, Notes, Calc, Terminal, Browser, File Manager and Settings.</p>
        <div class="settings-row"><span>Version</span><b>1.0.2</b></div>
        <div class="settings-row"><span>Runtime</span><b>Electron desktop app</b></div>
        <div class="settings-row"><span>Environment</span><b>${escapeHTML(window.fhhDesktop?.platform || 'desktop')}</b></div>
        <div class="settings-row"><span>更新日志</span><button class="small-button" id="aboutChangelog" type="button">查看 1.0.2</button></div>
        <p class="muted">This is a desktop environment application, not a replacement for Windows and not a bootable operating system.</p>`;
    }
    return '';
  }

  function getWindowId(win) {
    if (!win) return null;
    for (const [id, value] of openWindows) if (value === win) return id;
    return null;
  }

  function bringToFront(win) { win.style.zIndex = String(++zIndex); }

  function pickTopVisibleId() {
    let bestId = null, bestZ = -1;
    openWindows.forEach((win, id) => {
      if (win.classList.contains('minimized')) return;
      const z = Number(win.style.zIndex || 0);
      if (z >= bestZ) { bestZ = z; bestId = id; }
    });
    return bestId;
  }

  function updateDockState() {
    if (!dockInner) return;
    $$('.dock-item[data-app]', dockInner).forEach(item => {
      const id = item.dataset.app;
      item.classList.toggle('running', openWindows.has(id));
      item.classList.toggle('active', activeWindowId === id);
    });
  }

  function updateActiveWindow(id) {
    if (id && openWindows.has(id)) {
      const win = openWindows.get(id);
      if (win.classList.contains('minimized')) id = null;
    } else id = null;

    activeWindowId = id;
    openWindows.forEach((win, key) => win.classList.toggle('active-window', key === id));
    const appName = $('#menubarAppName');
    if (appName) appName.textContent = id ? names[id] : 'FHH OS';
    updateDockState();
    renderQuickPanelIfOpen();
  }

  function activateWindow(id) {
    const win = openWindows.get(id);
    if (!win) return;
    win.classList.remove('minimized');
    minimizedByShowDesktop.delete(id);
    bringToFront(win);
    updateActiveWindow(id);
  }

  function restoreApp(id) { activateWindow(id); }

  function minimizeApp(id) {
    const win = openWindows.get(id);
    if (!win) return;
    win.classList.add('minimized');
    minimizedByShowDesktop.delete(id);
    if (activeWindowId === id) {
      const next = pickTopVisibleId();
      if (next) activateWindow(next);
      else updateActiveWindow(null);
    }
    updateDockState();
    renderQuickPanelIfOpen();
  }

  function toggleTaskbarApp(id) {
    const win = openWindows.get(id);
    if (!win) return;
    if (win.classList.contains('minimized')) restoreApp(id);
    else if (activeWindowId === id) minimizeApp(id);
    else activateWindow(id);
  }

  function closeApp(id) {
    const win = openWindows.get(id);
    if (win) {
      win.remove();
      openWindows.delete(id);
      minimizedByShowDesktop.delete(id);
      appKeyHandlers.delete(id);
    }
    if (activeWindowId === id) {
      const next = pickTopVisibleId();
      if (next) updateActiveWindow(next);
      else updateActiveWindow(null);
    }
    updateDockState();
    renderQuickPanelIfOpen();
  }

  function minimizeAll() {
    openWindows.forEach((win, id) => {
      if (!win.classList.contains('minimized')) {
        minimizedByShowDesktop.add(id);
        win.classList.add('minimized');
      }
    });
    updateActiveWindow(null);
    renderQuickPanelIfOpen();
  }

  function toggleShowDesktop() {
    const anyVisible = [...openWindows.values()].some(win => !win.classList.contains('minimized'));
    if (anyVisible) {
      minimizeAll();
      toast('Show desktop');
      return;
    }
    let restored = false;
    minimizedByShowDesktop.forEach(id => {
      const win = openWindows.get(id);
      if (win && win.classList.contains('minimized')) {
        win.classList.remove('minimized');
        bringToFront(win);
        restored = true;
      }
    });
    minimizedByShowDesktop.clear();
    if (restored) {
      const next = pickTopVisibleId();
      if (next) updateActiveWindow(next);
      toast('Windows restored');
      renderQuickPanelIfOpen();
      return;
    }
    openWindows.forEach((win, id) => {
      if (win.classList.contains('minimized')) {
        win.classList.remove('minimized');
        bringToFront(win);
        restored = true;
      }
    });
    if (restored) {
      const firstId = openWindows.keys().next().value;
      if (firstId) updateActiveWindow(firstId);
      renderQuickPanelIfOpen();
    } else toast('No windows open');
  }

  function cascadeWindows() {
    let idx = 0;
    const list = [...openWindows.entries()].sort((a, b) => Number(a[1].style.zIndex || 0) - Number(b[1].style.zIndex || 0));
    list.forEach(([id, win]) => {
      if (win.classList.contains('maximized') || win.classList.contains('minimized')) return;
      const w = win.offsetWidth || (win.classList.contains('wide') ? 760 : 560);
      const step = 30;
      const maxLeft = Math.max(16, window.innerWidth - w - 16);
      const left = Math.max(16, Math.min(maxLeft, 40 + idx * step));
      const top = Math.max(48, Math.min(window.innerHeight - 180, 60 + idx * step));
      win.style.left = left + 'px';
      win.style.top = top + 'px';
      idx++;
    });
    if (openWindows.size) toast('Windows cascaded');
  }

  function updateMaxButton(win, maximized) {
    const btn = $('.mac-max', win);
    if (!btn) return;
    btn.title = maximized ? 'Restore' : 'Maximize';
  }

  function toggleMaximize(id) {
    const win = openWindows.get(id);
    if (!win) return;
    const isMax = win.classList.contains('maximized');
    if (!isMax) {
      win.dataset.prevLeft = win.style.left || '';
      win.dataset.prevTop = win.style.top || '';
      win.dataset.prevWidth = win.style.width || '';
      win.dataset.prevHeight = win.style.height || '';
      win.classList.add('maximized');
      updateMaxButton(win, true);
    } else {
      win.classList.remove('maximized');
      win.style.left = win.dataset.prevLeft || '';
      win.style.top = win.dataset.prevTop || '';
      win.style.width = win.dataset.prevWidth || '';
      win.style.height = win.dataset.prevHeight || '';
      if (!win.dataset.prevLeft) win.style.removeProperty('left');
      if (!win.dataset.prevTop) win.style.removeProperty('top');
      if (!win.dataset.prevWidth) win.style.removeProperty('width');
      if (!win.dataset.prevHeight) win.style.removeProperty('height');
      updateMaxButton(win, false);
    }
    bringToFront(win);
    updateActiveWindow(id);
    renderQuickPanelIfOpen();
  }

  function makeDraggable(win, bar) {
    let startX = 0, startY = 0, left = 0, top = 0, drag = false;
    bar.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button')) return;
      if (win.classList.contains('maximized')) return;
      drag = true;
      startX = e.clientX; startY = e.clientY;
      left = win.offsetLeft; top = win.offsetTop;
      if (bar.setPointerCapture) { try { bar.setPointerCapture(e.pointerId); } catch (_) {} }
    });
    bar.addEventListener('pointermove', e => {
      if (!drag) return;
      const maxX = Math.max(0, window.innerWidth - win.offsetWidth);
      const maxY = Math.max(40, window.innerHeight - 140);
      const x = Math.max(0, Math.min(maxX, left + e.clientX - startX));
      const y = Math.max(40, Math.min(maxY, top + e.clientY - startY));
      win.style.left = x + 'px';
      win.style.top = y + 'px';
    });
    const endDrag = () => { drag = false; };
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);
  }

  function initNotes(win) {
    const editor = $('#notesEditor', win);
    const status = $('#noteStatus', win);
    const count = $('#noteCount', win);
    try { editor.value = localStorage.getItem('fhh-os-notes') || ''; } catch (_) {}
    const update = () => {
      count.textContent = `${editor.value.length} characters`;
      try {
        localStorage.setItem('fhh-os-notes', editor.value);
        const t = new Intl.DateTimeFormat(undefined, {hour:'2-digit', minute:'2-digit', second:'2-digit'}).format(new Date());
        status.textContent = `Saved locally · ${t}`;
      } catch (_) { status.textContent = 'Storage unavailable'; }
    };
    editor.addEventListener('input', update);
    $('#clearNotes', win).addEventListener('click', () => { editor.value = ''; update(); editor.focus(); });
    update();
  }

  function doMath(a, b, o) {
    return o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : o === '÷' ? (b === 0 ? null : a / b) : b;
  }

  function initCalc(win) {
    const display = $('#calcDisplay', win);
    const render = () => {
      const n = Number(calcValue);
      display.textContent = calcValue.length > 14 && Number.isFinite(n) ? n.toPrecision(9) : calcValue;
    };
    const press = k => {
      if (/^\d$/.test(k)) {
        if (calcFresh || calcValue === '0') calcValue = k;
        else if (calcValue.length < 15) calcValue += k;
        calcFresh = false;
      } else if (k === '.') {
        if (calcFresh) { calcValue = '0.'; calcFresh = false; }
        else if (!calcValue.includes('.')) calcValue += '.';
      } else if (k === 'clear') { calcValue = '0'; calcStored = null; calcOp = null; calcFresh = false; }
      else if (k === 'back') { calcValue = calcValue.length > 1 ? calcValue.slice(0, -1) : '0'; }
      else if (k === 'sign') { calcValue = String(Number(calcValue) * -1); }
      else if (k === 'percent') { calcValue = String(Number(calcValue) / 100); }
      else if (['+','−','×','÷'].includes(k)) {
        if (calcOp && !calcFresh && calcStored !== null) {
          const v = doMath(calcStored, Number(calcValue), calcOp);
          calcValue = v === null ? 'Error' : String(Number(v.toPrecision(11)));
        }
        calcStored = Number(calcValue); calcOp = k; calcFresh = true;
      } else if (k === '=') {
        if (calcOp && calcStored !== null) {
          const v = doMath(calcStored, Number(calcValue), calcOp);
          calcValue = v === null ? 'Cannot divide by zero' : String(Number(v.toPrecision(11)));
          calcStored = null; calcOp = null; calcFresh = true;
        }
      }
      render();
    };
    $$('[data-key]', win).forEach(b => b.addEventListener('click', () => press(b.dataset.key)));
    appKeyHandlers.set('calc', press);
    render();
  }

  function initTerminal(win) {
    const out = $('#terminalOutput', win);
    const form = $('#terminalForm', win);
    const input = $('#terminalInput', win);
    const history = [];
    let histIndex = -1;

    const add = (s, cls = '') => {
      const d = document.createElement('div');
      d.textContent = s;
      if (cls) d.className = cls;
      out.appendChild(d);
      out.scrollTop = out.scrollHeight;
    };

    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') {
        if (!history.length) return;
        e.preventDefault();
        if (histIndex === -1 || histIndex >= history.length) histIndex = history.length - 1;
        else histIndex = Math.max(0, histIndex - 1);
        input.value = history[histIndex] || '';
      } else if (e.key === 'ArrowDown') {
        if (!history.length) return;
        e.preventDefault();
        if (histIndex === -1) return;
        histIndex++;
        if (histIndex >= history.length) { histIndex = -1; input.value = ''; }
        else input.value = history[histIndex] || '';
      }
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      const raw = input.value.trim();
      if (!raw) return;
      add(`guest@fhh:~$ ${raw}`, 'prompt');
      history.push(raw);
      histIndex = history.length;

      const [cmd, ...rest] = raw.split(/\s+/);
      const arg = rest.join(' ');

      const commands = {
        help: () => [
          'Available commands:',
          '  help              list commands',
          '  about             about this terminal',
          '  changelog         open update log',
          '  date              current date',
          '  whoami            demo user',
          '  ls                list sample workspace',
          '  status            simulated system status',
          '  version           app version',
          '  history           command history',
          '  echo TEXT         print text',
          '  open APP          open files/notes/calc/terminal/browser/settings/about/changelog',
          '  theme light|dark  switch desktop theme',
          '  minimize          minimize all windows',
          '  lock              lock session',
          '  clear             clear output',
          '  exit              close terminal'
        ],
        about: () => ['FHH Terminal 1.0.2', 'Safe command simulator; no shell access.'],
        changelog: () => { openApp('changelog'); return ['Opening update log...']; },
        date: () => [new Date().toString()],
        whoami: () => ['guest — local FHH OS session'],
        ls: () => ['Applications/', 'Documents/', 'Projects/', 'Readme.fhh'],
        status: () => ['Desktop ........ ready', 'Workspace ...... local', 'System access .. restricted'],
        version: () => ['FHH OS Desktop 1.0.2'],
        history: () => history.map((c, i) => `${String(i + 1).padStart(2, ' ')}  ${c}`),
        clear: () => '__CLEAR__',
        exit: () => '__CLOSE__',
        lock: () => { setTimeout(lockSession, 180); return ['Locking session...']; },
        minimize: () => { minimizeAll(); return ['Windows minimized.']; },
        open: () => {
          const app = arg.trim().toLowerCase();
          if (names[app]) { openApp(app); return [`Opening ${names[app]}...`]; }
          return [`Unknown app: ${arg || '(none)'}. Try: files, notes, calc, terminal, browser, settings, about, changelog`];
        },
        theme: () => {
          const t = arg.trim().toLowerCase();
          if (t === 'light' || t === 'dark') { applyTheme(t === 'light'); return [`Theme switched to ${t}.`]; }
          return ['Usage: theme light | dark'];
        }
      };

      if (cmd === 'clear') out.innerHTML = '';
      else if (cmd === 'echo') add(arg);
      else if (commands[cmd]) {
        const result = commands[cmd]();
        if (result === '__CLEAR__') out.innerHTML = '';
        else if (result === '__CLOSE__') closeApp('terminal');
        else result.forEach(line => add(line));
      } else add(`Command not found: ${cmd}. Type help.`);
      input.value = '';
    });
  }

  function normalizeBrowserUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return 'https://www.bing.com';
    if (/^https?:\/\//i.test(s)) return s;
    if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) return 'https://' + s;
    return 'https://www.bing.com/search?q=' + encodeURIComponent(s);
  }

  function initBrowser(win) {
    const view = $('#browserView', win);
    const urlInput = $('#browserUrl', win);
    const status = $('#browserStatus', win);
    if (!view || !urlInput) return;
    const setStatus = text => { if (status) status.textContent = text; };
    const go = target => {
      const url = normalizeBrowserUrl(target);
      setStatus('Loading…');
      view.src = url;
    };

    $('#browserGo', win)?.addEventListener('click', () => go(urlInput.value));
    urlInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); go(urlInput.value); }
    });
    $('#browserBack', win)?.addEventListener('click', () => {
      if (typeof view.canGoBack === 'function' && view.canGoBack()) view.goBack();
    });
    $('#browserForward', win)?.addEventListener('click', () => {
      if (typeof view.canGoForward === 'function' && view.canGoForward()) view.goForward();
    });
    $('#browserReload', win)?.addEventListener('click', () => view.reload());
    $('#browserHome', win)?.addEventListener('click', () => go('https://www.bing.com'));

    view.addEventListener('did-start-loading', () => setStatus('Loading…'));
    view.addEventListener('did-stop-loading', () => setStatus('Done'));
    view.addEventListener('did-navigate', e => { urlInput.value = e.url || ''; setStatus(e.url || 'Loaded'); });
    view.addEventListener('did-navigate-in-page', e => { urlInput.value = e.url || ''; });
    view.addEventListener('did-fail-load', e => { if (e.errorCode !== -3) setStatus(`Load failed (${e.errorCode})`); });

    urlInput.value = view.src || 'https://www.bing.com';
  }

  function initChangelog(win) {
    $('#markChangelogRead', win)?.addEventListener('click', () => closeApp('changelog'));
    try { localStorage.setItem(CHANGELOG_KEY, 'seen'); } catch (_) {}
  }

  function initAbout(win) {
    $('#aboutChangelog', win)?.addEventListener('click', () => openApp('changelog'));
  }

  function initSettings(win) {
    const toggle = $('#themeSwitch', win);
    if (toggle) {
      toggle.checked = document.documentElement.classList.contains('light-mode');
      toggle.addEventListener('change', () => applyTheme(toggle.checked));
    }

    const fileInput = $('#wallpaperFile', win);
    const wallpaperButtons = $$('[data-wallpaper]', win);
    const setActiveWallpaperBtn = key => {
      wallpaperButtons.forEach(b => b.classList.toggle('active', b.dataset.wallpaper === key));
    };

    wallpaperButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.wallpaper;
        applyWallpaper(WALLPAPER_PRESETS[key] || '');
        try { localStorage.setItem(WALLPAPER_KEY, JSON.stringify({type:'preset', value:key})); } catch (_) {}
        setActiveWallpaperBtn(key);
      });
    });

    fileInput?.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('Please choose an image file'); return; }
      if (file.size > 2.5 * 1024 * 1024) { toast('Image too large (max 2.5MB)'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        if (!dataUrl.startsWith('data:image/')) return;
        applyWallpaper(`url("${dataUrl}")`);
        try { localStorage.setItem(WALLPAPER_KEY, JSON.stringify({type:'custom', value:dataUrl})); }
        catch (_) { toast('Image too large to save'); }
        setActiveWallpaperBtn('');
      };
      reader.readAsDataURL(file);
    });

    $('#wallpaperReset', win)?.addEventListener('click', () => {
      applyWallpaper('');
      try { localStorage.removeItem(WALLPAPER_KEY); } catch (_) {}
      setActiveWallpaperBtn('default');
      if (fileInput) fileInput.value = '';
    });

    try {
      const saved = JSON.parse(localStorage.getItem(WALLPAPER_KEY) || 'null');
      if (saved && saved.type === 'preset') setActiveWallpaperBtn(saved.value || 'default');
      else setActiveWallpaperBtn(saved && saved.type === 'custom' ? '' : 'default');
    } catch (_) {}

    $('#settingsChangelog', win)?.addEventListener('click', () => openApp('changelog'));
    $('#settingsLock', win)?.addEventListener('click', () => lockSession());

    $('#resetData', win)?.addEventListener('click', () => {
      try {
        localStorage.removeItem('fhh-os-notes');
        localStorage.removeItem('fhh-os-theme');
        localStorage.removeItem(CHANGELOG_KEY);
        localStorage.removeItem(WALLPAPER_KEY);
      } catch (_) {}
      applyTheme(false);
      applyWallpaper('');
      const ed = $('#notesEditor');
      if (ed) { ed.value = ''; ed.dispatchEvent(new Event('input', {bubbles:true})); }
      if (fileInput) fileInput.value = '';
      setActiveWallpaperBtn('default');
      toast('Local data cleared');
    });
  }

  function openApp(id) {
    if (!names[id]) return;
    hideContextMenu();
    closeStartMenu();
    closeQuickPanel();

    if (openWindows.has(id)) { activateWindow(id); return; }

    const win = document.createElement('section');
    win.className = 'app-window' +
      (['files','settings','changelog','browser'].includes(id) ? ' wide' : '') +
      (id === 'browser' ? ' browser-window' : '');
    win.style.zIndex = String(++zIndex);
    win.innerHTML = `<div class="window-titlebar">
        <div class="mac-controls">
          <button class="mac-control mac-close" title="Close"></button>
          <button class="mac-control mac-min" title="Minimize"></button>
          <button class="mac-control mac-max" title="Maximize"></button>
        </div>
        <span class="window-app-icon">${symbols[id]}</span>
        <span class="window-title">${names[id]}</span>
      </div>
      <div class="window-content">${appContent(id)}</div>`;

    layer.appendChild(win);
    openWindows.set(id, win);

    if (window.innerWidth > 820) {
      const w = win.classList.contains('wide') ? 760 : 560;
      if (window.innerWidth > w + 80) {
        const baseLeft = (window.innerWidth - w) / 2;
        const step = (cascadeIndex % 6) * 26;
        cascadeIndex++;
        const left = Math.max(16, Math.min(window.innerWidth - w - 16, baseLeft + step - 60));
        const top = Math.max(42, Math.min(window.innerHeight - 180, 56 + step));
        win.style.left = left + 'px';
        win.style.top = top + 'px';
      }
    }

    const titlebar = $('.window-titlebar', win);
    makeDraggable(win, titlebar);

    win.addEventListener('pointerdown', () => {
      if (isLocked()) return;
      bringToFront(win);
      updateActiveWindow(id);
    });

    $('.mac-close', win).addEventListener('click', e => { e.stopPropagation(); closeApp(id); });
    $('.mac-min', win).addEventListener('click', e => { e.stopPropagation(); minimizeApp(id); });
    $('.mac-max', win).addEventListener('click', e => { e.stopPropagation(); toggleMaximize(id); });

    titlebar.addEventListener('dblclick', e => {
      if (e.target.closest('button')) return;
      toggleMaximize(id);
    });

    if (id === 'notes') initNotes(win);
    if (id === 'calc') initCalc(win);
    if (id === 'terminal') initTerminal(win);
    if (id === 'browser') initBrowser(win);
    if (id === 'settings') initSettings(win);
    if (id === 'about') initAbout(win);
    if (id === 'changelog') initChangelog(win);
    if (id === 'files') {
      $$('.file-item', win).forEach(item => {
        item.addEventListener('click', () => {
          const name = item.querySelector('b')?.textContent || 'Workspace';
          const desc = item.querySelector('small')?.textContent || '';
          toast(`${name} · ${desc}`);
        });
      });
    }

    activateWindow(id);
  }

  /* Launchpad / start menu */
  function filterStartApps(query) {
    const q = String(query || '').trim().toLowerCase();
    let visible = 0;
    $$('#startApps button').forEach(btn => {
      const hay = `${btn.dataset.app || ''} ${btn.textContent || ''}`.toLowerCase();
      const match = !q || hay.includes(q);
      btn.hidden = !match;
      if (match) visible++;
    });
    const no = $('#startNoResult');
    if (no) no.hidden = visible > 0;
  }

  function openStartMenu() {
    if (isLocked()) return;
    closeQuickPanel();
    hideContextMenu();
    menu.classList.add('open');
    const search = $('#startSearch');
    if (search) {
      search.value = '';
      filterStartApps('');
      setTimeout(() => { try { search.focus(); } catch (_) {} }, 30);
    }
  }
  function closeStartMenu() { menu.classList.remove('open'); }
  function toggleStartMenu() {
    if (menu.classList.contains('open')) closeStartMenu();
    else openStartMenu();
  }

  /* Quick panel */
  function renderQuickPanel() {
    const qp = $('#quickPanel');
    if (!qp) return;

    const qw = $('#quickWindows');
    if (qw) {
      if (!openWindows.size) qw.innerHTML = '<div class="quick-empty">No open windows</div>';
      else {
        qw.innerHTML = '';
        openWindows.forEach((win, id) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'quick-window-row';
          const minimized = win.classList.contains('minimized');
          const isActive = activeWindowId === id;
          const icon = document.createElement('span'); icon.className = 'quick-win-icon'; icon.textContent = symbols[id] || '▢';
          const name = document.createElement('span'); name.className = 'quick-win-name'; name.textContent = names[id] || id;
          const state = document.createElement('span'); state.className = 'quick-win-state'; state.textContent = minimized ? 'Min' : (isActive ? 'Active' : 'Open');
          btn.appendChild(icon); btn.appendChild(name); btn.appendChild(state);
          btn.addEventListener('click', () => { if (minimized) restoreApp(id); else activateWindow(id); closeQuickPanel(); });
          qw.appendChild(btn);
        });
      }
    }

    const qn = $('#quickNotifications');
    if (qn) {
      if (!notifications.length) qn.innerHTML = '<div class="quick-empty">No notifications</div>';
      else {
        qn.innerHTML = '';
        notifications.slice().reverse().slice(0, 6).forEach(n => {
          const row = document.createElement('div'); row.className = 'quick-notice';
          const msg = document.createElement('span'); msg.textContent = n.message;
          const time = document.createElement('small'); time.textContent = n.time;
          row.appendChild(msg); row.appendChild(time); qn.appendChild(row);
        });
      }
    }

    const qt = $('#quickThemeToggle');
    if (qt) {
      const light = document.documentElement.classList.contains('light-mode');
      qt.classList.toggle('active', light);
      const b = qt.querySelector('b');
      if (b) b.textContent = light ? 'Dark theme' : 'Light theme';
    }
  }
  function renderQuickPanelIfOpen() {
    const qp = $('#quickPanel');
    if (qp && qp.classList.contains('open')) renderQuickPanel();
  }
  function openQuickPanel() {
    const qp = $('#quickPanel');
    if (!qp) return;
    closeStartMenu(); hideContextMenu(); updateClock();
    qp.classList.add('open'); qp.setAttribute('aria-hidden', 'false');
    renderQuickPanel();
  }
  function closeQuickPanel() {
    const qp = $('#quickPanel');
    if (!qp) return;
    qp.classList.remove('open'); qp.setAttribute('aria-hidden', 'true');
  }
  function toggleQuickPanel() {
    const qp = $('#quickPanel');
    if (!qp) return;
    if (qp.classList.contains('open')) closeQuickPanel(); else openQuickPanel();
  }

  /* Lock */
  function lockSession() {
    const ls = $('#lockScreen');
    if (!ls || ls.classList.contains('show')) return;
    hideContextMenu(); closeStartMenu(); closeQuickPanel(); updateClock();
    ls.classList.add('show'); ls.setAttribute('aria-hidden', 'false');
    setTimeout(() => { try { $('#unlockButton')?.focus(); } catch (_) {} }, 50);
  }
  function unlockSession() {
    const ls = $('#lockScreen');
    if (!ls || !ls.classList.contains('show')) return;
    ls.classList.remove('show'); ls.setAttribute('aria-hidden', 'true');
    toast('Session unlocked');
  }

  /* Context menu */
  function hideContextMenu() {
    if (contextMenu) { contextMenu.remove(); contextMenu = null; }
  }

  function showContextMenu(x, y, items) {
    hideContextMenu();
    const el = document.createElement('div');
    el.className = 'context-menu';
    el.setAttribute('role', 'menu');

    items.forEach(item => {
      if (item.divider) {
        const d = document.createElement('div'); d.className = 'context-menu-divider'; el.appendChild(d); return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'context-menu-item' + (item.danger ? ' danger' : '') + (item.disabled ? ' disabled' : '');
      btn.setAttribute('role', 'menuitem');
      if (item.disabled) btn.disabled = true;

      const icon = document.createElement('span'); icon.className = 'context-menu-icon'; icon.textContent = item.icon || '';
      const label = document.createElement('span'); label.className = 'context-menu-label'; label.textContent = item.label;
      btn.appendChild(icon); btn.appendChild(label);

      if (item.shortcut) {
        const sc = document.createElement('span'); sc.className = 'context-menu-shortcut'; sc.textContent = item.shortcut; btn.appendChild(sc);
      }
      btn.addEventListener('click', ev => {
        ev.stopPropagation(); hideContextMenu();
        if (typeof item.action === 'function') item.action();
      });
      el.appendChild(btn);
    });

    el.style.left = '0px'; el.style.top = '0px'; el.style.visibility = 'hidden';
    document.body.appendChild(el); contextMenu = el;

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    let left = x, top = y;
    if (left + rect.width > vw - 8) left = Math.max(8, vw - rect.width - 8);
    if (top + rect.height > vh - 8) top = Math.max(8, vh - rect.height - 8);
    el.style.left = left + 'px'; el.style.top = top + 'px'; el.style.visibility = 'visible';
  }

  function copyFieldSelection(field, cut) {
    const start = field.selectionStart, end = field.selectionEnd;
    const text = field.value.slice(start, end);
    if (!text) return;
    const remove = () => {
      if (!cut) return;
      field.value = field.value.slice(0, start) + field.value.slice(end);
      field.selectionStart = field.selectionEnd = start;
      field.dispatchEvent(new Event('input', {bubbles:true}));
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(remove).catch(() => {
        if (!document.execCommand(cut ? 'cut' : 'copy')) toast('Clipboard unavailable');
      });
    } else if (!document.execCommand(cut ? 'cut' : 'copy')) toast('Clipboard unavailable');
  }

  function pasteIntoField(field) {
    const insert = text => {
      const start = field.selectionStart ?? field.value.length;
      const end = field.selectionEnd ?? field.value.length;
      field.value = field.value.slice(0, start) + text + field.value.slice(end);
      const pos = start + text.length;
      field.selectionStart = field.selectionEnd = pos;
      field.dispatchEvent(new Event('input', {bubbles:true}));
    };
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(insert).catch(() => {
        if (!document.execCommand('paste')) toast('Paste unavailable in this environment');
      });
    } else if (!document.execCommand('paste')) toast('Paste unavailable in this environment');
  }

  function buildEditMenu(field) {
    const hasSel = field.selectionStart !== field.selectionEnd;
    return [
      {label:'Cut', icon:'✂', disabled:!hasSel || field.readOnly || field.disabled, action:() => copyFieldSelection(field, true)},
      {label:'Copy', icon:'⧉', disabled:!hasSel, action:() => copyFieldSelection(field, false)},
      {label:'Paste', icon:'▤', action:() => pasteIntoField(field)},
      {divider:true},
      {label:'Select all', icon:'▦', action:() => { field.focus(); field.select(); }}
    ];
  }

  function desktopMenu() {
    const light = document.documentElement.classList.contains('light-mode');
    return [
      {label:'New note', icon:'▤', action:() => openApp('notes')},
      {label:'Open terminal', icon:'⌘', shortcut:'Ctrl+Alt+T', action:() => openApp('terminal')},
      {label:'Open browser', icon:'◎', action:() => openApp('browser')},
      {label:'Update log', icon:'✦', action:() => openApp('changelog')},
      {divider:true},
      {label:'Show desktop', icon:'▢', shortcut:'Ctrl+Shift+D', action: toggleShowDesktop},
      {label:'Cascade windows', icon:'❐', action: cascadeWindows},
      {label:'Minimize all', icon:'—', action: minimizeAll},
      {divider:true},
      {label: light ? 'Switch to dark theme' : 'Switch to light theme', icon:'◐', action:() => applyTheme(!light)},
      {label:'Open settings', icon:'⚙', action:() => openApp('settings')},
      {label:'About FHH OS', icon:'F', action:() => openApp('about')},
      {divider:true},
      {label:'Lock session', icon:'⚿', action: lockSession},
      {label:'Refresh desktop', icon:'↻', action:() => { updateClock(); toast('Desktop refreshed'); }}
    ];
  }

  function desktopIconMenu(id) {
    return [
      {label:`Open ${names[id] || id}`, icon: symbols[id] || '▢', action:() => openApp(id)},
      {label:'Minimize all windows', icon:'—', action: minimizeAll},
      {label:'Cascade windows', icon:'❐', action: cascadeWindows},
      {divider:true},
      {label:'Refresh desktop', icon:'↻', action:() => { updateClock(); toast('Desktop refreshed'); }}
    ];
  }

  function taskbarAppMenu(id) {
    const win = openWindows.get(id);
    if (!win) return [];
    const minimized = win.classList.contains('minimized');
    return [
      {label: minimized ? 'Restore' : (activeWindowId === id ? 'Minimize' : 'Activate'), icon: minimized ? '▢' : '—', action:() => {
        if (minimized) restoreApp(id);
        else if (activeWindowId === id) minimizeApp(id);
        else activateWindow(id);
      }},
      {label: win.classList.contains('maximized') ? 'Restore size' : 'Maximize', icon:'▢', action:() => toggleMaximize(id)},
      {divider:true},
      {label:'Close window', icon:'×', danger:true, action:() => closeApp(id)},
      {label:'Close other windows', icon:'⌫', danger:true, disabled: openWindows.size <= 1, action:() => {
        [...openWindows.keys()].forEach(k => { if (k !== id) closeApp(k); });
      }}
    ];
  }

  function windowMenu(id) {
    const win = openWindows.get(id);
    if (!win) return [];
    return [
      {label:'Minimize', icon:'—', action:() => minimizeApp(id)},
      {label: win.classList.contains('maximized') ? 'Restore' : 'Maximize', icon:'▢', action:() => toggleMaximize(id)},
      {divider:true},
      {label:'Close', icon:'×', danger:true, action:() => closeApp(id)}
    ];
  }

  function trayMenu() {
    return [
      {label:'Quick settings', icon:'⚙', action: openQuickPanel},
      {label:'Show desktop', icon:'▢', action: toggleShowDesktop},
      {label:'Switch theme', icon:'◐', action:() => applyTheme(!document.documentElement.classList.contains('light-mode'))},
      {divider:true},
      {label:'Lock session', icon:'⚿', action: lockSession}
    ];
  }

  function menubarMenuItems(key) {
    const light = document.documentElement.classList.contains('light-mode');
    if (key === 'file') return [
      {label:'New Note', icon:'▤', action:()=>openApp('notes')},
      {label:'New Terminal', icon:'⌘', action:()=>openApp('terminal')},
      {label:'New Browser', icon:'◎', action:()=>openApp('browser')},
      {divider:true},
      {label:'Close Active Window', icon:'×', danger:true, disabled:!activeWindowId, action:()=>{ if(activeWindowId) closeApp(activeWindowId); }}
    ];
    if (key === 'edit') return [
      {label:'Select All (Notes)', icon:'▦', action:()=>{ const ed=$('#notesEditor'); if(ed){ ed.focus(); ed.select(); } else toast('Open Notes first'); }},
      {label:'Clear Notifications', icon:'⌫', action:()=>{ notifications.length=0; renderQuickPanelIfOpen(); toast('Notifications cleared'); }},
      {divider:true},
      {label:'Minimize All', icon:'—', action:minimizeAll},
      {label:'Show Desktop', icon:'▢', action:toggleShowDesktop}
    ];
    if (key === 'view') return [
      {label: light ? 'Switch to Dark' : 'Switch to Light', icon:'◐', action:()=>applyTheme(!light)},
      {label:'Wallpaper Settings', icon:'▣', action:()=>openApp('settings')},
      {label:'Toggle Dock Magnification', icon:'◎', action:()=>{ dockMagnifyEnabled=!dockMagnifyEnabled; if(!dockMagnifyEnabled) resetDockMagnify(); toast('Dock magnification '+(dockMagnifyEnabled?'on':'off')); }}
    ];
    if (key === 'window') return [
      {label:'Cascade Windows', icon:'❐', action:cascadeWindows},
      {label:'Minimize All', icon:'—', action:minimizeAll},
      {label:'Close All Windows', icon:'×', danger:true, action:()=>{ [...openWindows.keys()].forEach(k=>closeApp(k)); }}
    ];
    return [
      {label:'更新日志 1.0.2', icon:'✦', action:()=>openApp('changelog')},
      {label:'About FHH OS', icon:'F', action:()=>openApp('about')},
      {label:'Lock Session', icon:'⚿', action:lockSession}
    ];
  }

  function updateClock() {
    const now = new Date();
    const timeStr = new Intl.DateTimeFormat(undefined, {hour:'2-digit', minute:'2-digit'}).format(now);
    const dateStr = new Intl.DateTimeFormat(undefined, {day:'2-digit', month:'2-digit', year:'numeric'}).format(now);
    const longDate = new Intl.DateTimeFormat(undefined, {weekday:'long', day:'numeric', month:'long', year:'numeric'}).format(now);
    const mc = $('#menubarClock'); if (mc) { mc.textContent = timeStr; mc.title = longDate; }
    const qc = $('#quickClock'); if (qc) qc.textContent = timeStr;
    const qd = $('#quickDate'); if (qd) qd.textContent = longDate;
    const lc = $('#lockClock'); if (lc) lc.textContent = timeStr;
    const ld = $('#lockDate'); if (ld) ld.textContent = longDate;
  }

  function resetDockMagnify() {
    if (!dockInner) return;
    $$('.dock-item', dockInner).forEach(item => {
      item.style.setProperty('--scale', '1');
      item.style.setProperty('--ty', '0px');
    });
  }

  function bindDock() {
    if (!dockInner) return;
    $$('.dock-item', dockInner).forEach(item => {
      item.addEventListener('click', () => {
        item.classList.remove('bounce'); void item.offsetWidth; item.classList.add('bounce');
        if (item.dataset.action === 'start') toggleStartMenu();
        else if (item.dataset.app) openApp(item.dataset.app);
      });
      item.addEventListener('animationend', () => item.classList.remove('bounce'));
    });

    dockInner.addEventListener('pointermove', e => {
      if (!dockMagnifyEnabled) return;
      const rect = dockInner.getBoundingClientRect();
      const x = e.clientX - rect.left;
      $$('.dock-item', dockInner).forEach(item => {
        const center = item.offsetLeft + item.offsetWidth / 2;
        const dist = Math.abs(x - center);
        const influence = Math.max(0, 1 - dist / 130);
        const scale = 1 + influence * 0.38;
        const ty = -influence * 20;
        item.style.setProperty('--scale', scale.toFixed(3));
        item.style.setProperty('--ty', ty.toFixed(1) + 'px');
      });
    });
    dockInner.addEventListener('pointerleave', resetDockMagnify);
  }

  /* Bindings */
  $$('[data-app]').forEach(button => {
    button.addEventListener('click', () => openApp(button.dataset.app));
  });

  $('#widgetChangelogBtn')?.addEventListener('click', () => openApp('changelog'));

  $('#menubarLogo')?.addEventListener('click', e => { e.stopPropagation(); toggleStartMenu(); });
  $('#menubarQuick')?.addEventListener('click', e => { e.stopPropagation(); toggleQuickPanel(); });
  $('#menubarClock')?.addEventListener('click', e => { e.stopPropagation(); toggleQuickPanel(); });
  $('#menubarWifi')?.addEventListener('click', () => toast('Network: local session'));

  $$('.menubar-item').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const rect = btn.getBoundingClientRect();
      showContextMenu(rect.left, rect.bottom + 4, menubarMenuItems(btn.dataset.menu));
    });
  });

  $('#startSearchBox')?.addEventListener('click', () => $('#startSearch')?.focus());
  const startSearch = $('#startSearch');
  startSearch?.addEventListener('input', () => filterStartApps(startSearch.value));
  startSearch?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const first = $$('#startApps button').find(btn => !btn.hidden);
      if (first) first.click();
    } else if (e.key === 'Escape') {
      e.preventDefault(); closeStartMenu(); $('#menubarLogo')?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const first = $$('#startApps button').find(btn => !btn.hidden);
      if (first) first.focus();
    }
  });
  menu?.addEventListener('click', e => { if (e.target === menu) closeStartMenu(); });

  $('#lockButton')?.addEventListener('click', lockSession);
  $('#unlockButton')?.addEventListener('click', e => { e.stopPropagation(); unlockSession(); });
  $('#lockScreen')?.addEventListener('click', unlockSession);

  $('#quickClose')?.addEventListener('click', closeQuickPanel);
  $('#quickThemeToggle')?.addEventListener('click', () => {
    applyTheme(!document.documentElement.classList.contains('light-mode'));
    renderQuickPanel();
  });
  $('#quickShowDesktop')?.addEventListener('click', () => { toggleShowDesktop(); closeQuickPanel(); });
  $('#quickOpenTerminal')?.addEventListener('click', () => { openApp('terminal'); closeQuickPanel(); });
  $('#quickLock')?.addEventListener('click', () => { closeQuickPanel(); lockSession(); });

  document.addEventListener('pointerdown', e => {
    const t = e.target;
    if (!(t instanceof Element)) return;

    if (!t.closest('.context-menu')) hideContextMenu();
    if (!t.closest('#startMenu') && !t.closest('#menubarLogo') && !t.closest('[data-action="start"]')) closeStartMenu();
    if (!t.closest('#quickPanel') && !t.closest('#menubarQuick') && !t.closest('#menubarClock')) closeQuickPanel();

    if (
      !t.closest('.app-window') &&
      !t.closest('.menubar') &&
      !t.closest('.dock') &&
      !t.closest('.start-menu') &&
      !t.closest('.quick-panel') &&
      !t.closest('.context-menu') &&
      !t.closest('#lockScreen')
    ) {
      updateActiveWindow(null);
    }
  });

  document.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (isLocked()) return;
    const target = e.target;
    if (!(target instanceof Element)) return;

    const field = target.closest('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]');
    if (field) { showContextMenu(e.clientX, e.clientY, buildEditMenu(field)); return; }

    const startApp = target.closest('#startMenu [data-app]');
    if (startApp) {
      const id = startApp.dataset.app;
      showContextMenu(e.clientX, e.clientY, [
        {label:`Open ${names[id] || id}`, icon: symbols[id] || '▢', action:() => openApp(id)},
        {label:'Lock session', icon:'⚿', action: lockSession}
      ]);
      return;
    }

    const dockApp = target.closest('.dock-item[data-app]');
    if (dockApp) {
      const id = dockApp.dataset.app;
      if (openWindows.has(id)) showContextMenu(e.clientX, e.clientY, taskbarAppMenu(id));
      else showContextMenu(e.clientX, e.clientY, desktopIconMenu(id));
      return;
    }

    const titlebar = target.closest('.window-titlebar');
    if (titlebar) {
      const win = titlebar.closest('.app-window');
      const id = getWindowId(win);
      if (id) { showContextMenu(e.clientX, e.clientY, windowMenu(id)); return; }
    }

    const appWindow = target.closest('.app-window');
    if (appWindow) {
      const id = getWindowId(appWindow);
      if (id) { showContextMenu(e.clientX, e.clientY, windowMenu(id)); return; }
    }

    const icon = target.closest('.desktop-icon');
    if (icon) { showContextMenu(e.clientX, e.clientY, desktopIconMenu(icon.dataset.app)); return; }

    const menubar = target.closest('.menubar');
    if (menubar) { showContextMenu(e.clientX, e.clientY, trayMenu()); return; }

    const dock = target.closest('.dock');
    if (dock) { showContextMenu(e.clientX, e.clientY, [
      {label:'Cascade Windows', icon:'❐', action:cascadeWindows},
      {label:'Minimize All', icon:'—', action:minimizeAll},
      {label:'Open Settings', icon:'⚙', action:()=>openApp('settings')},
      {divider:true},
      {label:'Lock session', icon:'⚿', action:lockSession}
    ]); return; }

    showContextMenu(e.clientX, e.clientY, desktopMenu());
  });

  document.addEventListener('keydown', e => {
    if (isLocked()) {
      if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
        e.preventDefault(); unlockSession();
      }
      return;
    }

    if (e.key === 'Escape') {
      hideContextMenu(); closeQuickPanel();
      if (!e.target.closest?.('#startSearch')) closeStartMenu();
    }

    const isMeta = e.key === 'Meta' || e.key === 'OS';
    if (isMeta) { metaDown = true; e.preventDefault(); return; }
    if (metaDown) metaDown = false;

    if (e.ctrlKey && e.key === 'Escape') { e.preventDefault(); toggleStartMenu(); return; }
    if (isTypingTarget(e.target)) return;

    const key = (e.key || '').toLowerCase();
    if (e.ctrlKey && e.altKey && key === 't') { e.preventDefault(); openApp('terminal'); return; }
    if (e.ctrlKey && e.altKey && key === 'n') { e.preventDefault(); openApp('notes'); return; }
    if (e.ctrlKey && e.altKey && key === 'c') { e.preventDefault(); openApp('calc'); return; }
    if (e.ctrlKey && e.altKey && key === 'f') { e.preventDefault(); openApp('files'); return; }
    if (e.ctrlKey && e.altKey && key === 'b') { e.preventDefault(); openApp('browser'); return; }
    if (e.ctrlKey && e.shiftKey && key === 'd') { e.preventDefault(); toggleShowDesktop(); return; }
    if (e.ctrlKey && e.shiftKey && key === 'w') { e.preventDefault(); if (activeWindowId) closeApp(activeWindowId); else toast('No active window'); return; }
    if (e.ctrlKey && e.shiftKey && key === 'm') { e.preventDefault(); if (activeWindowId) minimizeApp(activeWindowId); else toast('No active window'); return; }
    if (e.ctrlKey && !e.altKey && !e.shiftKey && key === 'l') { e.preventDefault(); lockSession(); return; }

    if (activeWindowId === 'calc' && appKeyHandlers.has('calc')) {
      let mapped = null;
      if (/^\d$/.test(e.key) || e.key === '.' || e.key === '%') mapped = e.key;
      else if (e.key === '+') mapped = '+';
      else if (e.key === '-') mapped = '−';
      else if (e.key === '*' || key === 'x') mapped = '×';
      else if (e.key === '/') mapped = '÷';
      else if (e.key === 'Enter' || e.key === '=') mapped = '=';
      else if (e.key === 'Backspace') mapped = 'back';
      else if (e.key === 'Escape') mapped = 'clear';
      if (mapped) { e.preventDefault(); appKeyHandlers.get('calc')(mapped); return; }
    }

    if (e.key === 'Escape') {
      hideContextMenu(); closeQuickPanel();
      if (menu.classList.contains('open')) closeStartMenu();
    }
  });

  document.addEventListener('keyup', e => {
    if (isLocked()) return;
    if (e.key === 'Meta' || e.key === 'OS') {
      if (metaDown) { metaDown = false; e.preventDefault(); toggleStartMenu(); }
    }
  });

  window.addEventListener('blur', () => { metaDown = false; hideContextMenu(); });
  window.addEventListener('resize', () => { hideContextMenu(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateClock(); });

  /* Init */
  try { if (localStorage.getItem('fhh-os-theme') === 'light') document.documentElement.classList.add('light-mode'); } catch (_) {}

  try {
    const savedWall = JSON.parse(localStorage.getItem(WALLPAPER_KEY) || 'null');
    if (savedWall) {
      if (savedWall.type === 'preset') applyWallpaper(WALLPAPER_PRESETS[savedWall.value] || '');
      else if (savedWall.type === 'custom' && savedWall.value) applyWallpaper(`url("${savedWall.value}")`);
    }
  } catch (_) {}

  const buildVersion = $('#buildVersion');
  if (buildVersion) buildVersion.textContent = window.fhhDesktop?.version || '1.0.2';

  bindDock();
  updateDockState();
  updateClock();
  setInterval(updateClock, 30000);
  renderQuickPanel();

  try {
    if (!localStorage.getItem(CHANGELOG_KEY)) {
      setTimeout(() => {
        if (!openWindows.size && !isLocked()) openApp('changelog');
      }, 450);
    }
  } catch (_) {}
})();