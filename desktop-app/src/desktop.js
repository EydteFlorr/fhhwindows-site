(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const escapeHTML = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => 'id-' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

  const CHANGELOG_KEY = 'fhh-os-changelog-1.0.2-r2';
  const WALLPAPER_KEY = 'fhh-os-wallpaper';
  const VFS_KEY = 'fhh-os-vfs-v1';
  const SETTINGS_KEY = 'fhh-os-settings-v1';

  const WALLPAPER_PRESETS = {
    default: '',
    aurora: 'radial-gradient(ellipse at 75% 25%,#234a52 0,transparent 42%),radial-gradient(ellipse at 18% 85%,#213249 0,transparent 45%),linear-gradient(135deg,#0b1119,#101b28)',
    sunset: 'radial-gradient(ellipse at 70% 20%,#5a3040 0,transparent 42%),radial-gradient(ellipse at 20% 90%,#2b3350 0,transparent 45%),linear-gradient(135deg,#120f17,#201420)',
    forest: 'radial-gradient(ellipse at 65% 30%,#244a36 0,transparent 42%),radial-gradient(ellipse at 20% 85%,#182f2a 0,transparent 45%),linear-gradient(135deg,#08110d,#101c18)',
    midnight: 'radial-gradient(ellipse at 70% 25%,#1d3557 0,transparent 42%),linear-gradient(135deg,#070b12,#0e1624)',
    mono: 'linear-gradient(135deg,#101317,#1b2028)'
  };

  const symbols = { files:'▧', notes:'▤', calc:'＋', terminal:'⌘', browser:'◎', settings:'⚙', changelog:'✦', about:'F', fileeditor:'✎' };
  const names = { files:'文件管理器', notes:'FHH 笔记', calc:'计算器', terminal:'终端', browser:'浏览器', settings:'设置', changelog:'更新日志', about:'关于 FHH OS', fileeditor:'文本编辑器' };
  const iconClass = { files:'icon-files', notes:'icon-notes', calc:'icon-calc', terminal:'icon-terminal', browser:'icon-browser', settings:'icon-settings', changelog:'icon-changelog', about:'icon-about', fileeditor:'icon-fileeditor' };
  const PINNED = ['files','notes','calc','terminal','browser','settings','changelog','about'];

  const openWindows = new Map();
  const appKeyHandlers = new Map();
  const minimizedByShowDesktop = new Set();
  const notifications = [];

  let zIndex = 20;
  let activeWindowId = null;
  let cascadeIndex = 0;
  let toastTimer = null;
  let contextMenu = null;
  let modalState = null;
  let metaDown = false;

  let calcValue = '0';
  let calcStored = null;
  let calcOp = null;
  let calcFresh = false;

  let settingsState = { dockMagnify: true, showEmblem: true };
  let vfs = null;
  let filesState = { folderId: 'desktop', selectedId: null };
  let currentEditorNodeId = null;

  const layer = $('#windowLayer');
  const menu = $('#startMenu');
  const taskbarApps = $('#taskbarApps');

  /* ========== 基础工具 ========== */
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
    const time = new Intl.DateTimeFormat(undefined, { hour:'2-digit', minute:'2-digit' }).format(new Date());
    notifications.push({ message: String(message), time });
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

  /* ========== 设置 ========== */
  function loadSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        settingsState = {
          dockMagnify: raw.dockMagnify !== false,
          showEmblem: raw.showEmblem !== false
        };
      }
    } catch (_) {}
  }

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settingsState)); } catch (_) {}
  }

  function applySettings() {
    const emblem = $('#desktopEmblem');
    if (emblem) emblem.classList.toggle('hidden', !settingsState.showEmblem);
    const dockSwitch = $('#dockMagnifySwitch');
    if (dockSwitch) dockSwitch.checked = !!settingsState.dockMagnify;
    const emblemSwitch = $('#emblemSwitch');
    if (emblemSwitch) emblemSwitch.checked = !!settingsState.showEmblem;
    const qd = $('#quickDockToggle');
    if (qd) qd.classList.toggle('active', !!settingsState.dockMagnify);
    if (!settingsState.dockMagnify) resetTaskbarMagnify();
  }

  function applyTheme(light) {
    document.documentElement.classList.toggle('light-mode', !!light);
    try { localStorage.setItem('fhh-os-theme', light ? 'light' : 'dark'); } catch (_) {}
    const themeSwitch = $('#themeSwitch');
    if (themeSwitch) themeSwitch.checked = !!light;
    const qt = $('#quickThemeToggle');
    if (qt) {
      qt.classList.toggle('active', !!light);
      const b = qt.querySelector('b');
      if (b) b.textContent = light ? '深色主题' : '浅色主题';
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

  /* ========== 虚拟文件系统 ========== */
  function defaultVFS() {
    return {
      id: 'root',
      name: 'FHH 工作区',
      type: 'folder',
      children: [
        {
          id: 'desktop',
          name: '桌面',
          type: 'folder',
          children: [
            {
              id: uid(),
              name: '欢迎使用 FHH OS.txt',
              type: 'file',
              content: '欢迎使用 FHH OS Desktop 1.0.2!\n\n· 在桌面空白处右键可以新建文件夹或 TXT 文档\n· 双击 TXT 文件打开文本编辑器并自动保存\n· 底部任务栏图标支持 Dock 式联动放大\n· 文件管理器可管理这个虚拟工作区\n'
            }
          ]
        },
        {
          id: 'documents',
          name: '文档',
          type: 'folder',
          children: [
            { id: uid(), name: '说明.txt', type: 'file', content: '这里是虚拟文件系统中的“文档”目录。\n所有内容都只保存在本地存储中，不会访问真实的 Windows 文件。' }
          ]
        },
        { id: 'projects', name: '项目', type: 'folder', children: [] }
      ]
    };
  }

  function loadVFS() {
    let loaded = null;
    try { loaded = JSON.parse(localStorage.getItem(VFS_KEY) || 'null'); } catch (_) {}
    if (!loaded || loaded.type !== 'folder' || !Array.isArray(loaded.children)) {
      loaded = defaultVFS();
    }
    let desktopNode = loaded.children.find(c => c.id === 'desktop');
    if (!desktopNode) {
      desktopNode = { id: 'desktop', name: '桌面', type: 'folder', children: [] };
      loaded.children.unshift(desktopNode);
    }
    if (!Array.isArray(desktopNode.children)) desktopNode.children = [];
    if (!loaded.children.find(c => c.id === 'documents')) {
      loaded.children.push({ id: 'documents', name: '文档', type: 'folder', children: [] });
    }
    if (!loaded.children.find(c => c.id === 'projects')) {
      loaded.children.push({ id: 'projects', name: '项目', type: 'folder', children: [] });
    }
    vfs = loaded;
  }

  function saveVFS() {
    try { localStorage.setItem(VFS_KEY, JSON.stringify(vfs)); } catch (_) {}
  }

  function findNode(node, id) {
    if (!node) return null;
    if (node.id === id) return node;
    if (Array.isArray(node.children)) {
      for (const c of node.children) {
        const hit = findNode(c, id);
        if (hit) return hit;
      }
    }
    return null;
  }

  function findParent(node, id, parent = null) {
    if (!node) return null;
    if (node.id === id) return parent;
    if (Array.isArray(node.children)) {
      for (const c of node.children) {
        const hit = findParent(c, id, node);
        if (hit) return hit;
      }
    }
    return null;
  }

  function getPath(id) {
    const path = [];
    function dfs(node) {
      path.push(node);
      if (node.id === id) return true;
      if (Array.isArray(node.children)) {
        for (const c of node.children) {
          if (dfs(c)) return true;
        }
      }
      path.pop();
      return false;
    }
    dfs(vfs);
    return path;
  }

  function createNode(parentId, type, rawName, content = '') {
    const parent = findNode(vfs, parentId);
    if (!parent || parent.type !== 'folder') return null;
    let name = String(rawName || '').trim();
    if (!name) { toast('名称不能为空'); return null; }
    if (type === 'file' && !/\.[a-z0-9]+$/i.test(name)) name += '.txt';
    if (!Array.isArray(parent.children)) parent.children = [];
    if (parent.children.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      toast('已存在同名项目');
      return null;
    }
    const node = { id: uid(), name, type, content: type === 'file' ? content : undefined };
    if (type === 'folder') node.children = [];
    parent.children.push(node);
    saveVFS();
    refreshAllVFSViews();
    toast(type === 'folder' ? `已创建文件夹：${name}` : `已创建文件：${name}`);
    return node;
  }

  function renameNode(id, rawName) {
    const node = findNode(vfs, id);
    if (!node) return;
    const parent = findParent(vfs, id);
    let name = String(rawName || '').trim();
    if (!name) { toast('名称不能为空'); return; }
    if (node.type === 'file' && !/\.[a-z0-9]+$/i.test(name)) name += '.txt';
    if (parent && Array.isArray(parent.children)) {
      if (parent.children.some(c => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
        toast('已存在同名项目');
        return;
      }
    }
    node.name = name;
    saveVFS();
    refreshAllVFSViews();
    toast('已重命名');
  }

  function deleteNode(id) {
    if (['root','desktop','documents','projects'].includes(id)) {
      toast('系统文件夹不可删除');
      return;
    }
    const parent = findParent(vfs, id);
    if (!parent || !Array.isArray(parent.children)) return;
    const node = findNode(vfs, id);
    if (!node) return;
    parent.children = parent.children.filter(c => c.id !== id);
    saveVFS();
    if (currentEditorNodeId === id) {
      currentEditorNodeId = null;
      if (openWindows.has('fileeditor')) closeApp('fileeditor');
    }
    refreshAllVFSViews();
    toast(`已删除：${node.name}`);
  }

  function renderDesktopItems() {
    const cont = $('#desktopItems');
    if (!cont) return;
    const desktop = findNode(vfs, 'desktop');
    cont.innerHTML = '';
    if (!desktop || !Array.isArray(desktop.children)) return;
    desktop.children.forEach(node => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'desktop-item';
      btn.dataset.nodeId = node.id;
      btn.innerHTML = `<span class="desktop-item-icon ${node.type === 'folder' ? 'folder' : 'file'}">${node.type === 'folder' ? '▧' : '▤'}</span><span class="desktop-item-name">${escapeHTML(node.name)}</span>`;
      btn.addEventListener('click', e => {
        e.stopPropagation();
        $$('.desktop-item.selected').forEach(el => el.classList.remove('selected'));
        btn.classList.add('selected');
      });
      btn.addEventListener('dblclick', e => {
        e.stopPropagation();
        openDesktopNode(node.id);
      });
      btn.addEventListener('keydown', e => {
        if (e.key === 'Enter') openDesktopNode(node.id);
        if (e.key === 'F2') openRenameDialog(node.id);
        if (e.key === 'Delete') deleteNode(node.id);
      });
      cont.appendChild(btn);
    });
  }

  function openDesktopNode(id) {
    const node = findNode(vfs, id);
    if (!node) return;
    if (node.type === 'folder') {
      filesState.folderId = node.id;
      filesState.selectedId = null;
      openApp('files');
    } else {
      openFileEditor(node.id);
    }
  }

  function refreshAllVFSViews() {
    renderDesktopItems();
    if (openWindows.has('files')) {
      const win = openWindows.get('files');
      const cur = findNode(vfs, filesState.folderId);
      if (!cur || cur.type !== 'folder') filesState.folderId = 'desktop';
      renderFilesContent(win);
    }
    if (openWindows.has('fileeditor')) {
      if (!currentEditorNodeId || !findNode(vfs, currentEditorNodeId)) {
        closeApp('fileeditor');
      } else {
        updateEditorContent();
      }
    }
  }

  /* ========== 窗口管理 ========== */
  function getWindowId(win) {
    if (!win) return null;
    for (const [id, v] of openWindows) if (v === win) return id;
    return null;
  }

  function bringToFront(win) {
    win.style.zIndex = String(++zIndex);
  }

  function pickTopVisibleId() {
    let bestId = null, bestZ = -1;
    openWindows.forEach((win, id) => {
      if (win.classList.contains('minimized')) return;
      const z = Number(win.style.zIndex || 0);
      if (z >= bestZ) { bestZ = z; bestId = id; }
    });
    return bestId;
  }

  function updateTaskbarState() {
    if (!taskbarApps) return;
    $$('.taskbar-app', taskbarApps).forEach(btn => {
      const id = btn.dataset.task;
      btn.classList.toggle('running', openWindows.has(id));
      btn.classList.toggle('active', activeWindowId === id);
    });
  }

  function updateActiveWindow(id) {
    if (id && openWindows.has(id)) {
      const win = openWindows.get(id);
      if (win.classList.contains('minimized')) id = null;
    } else id = null;
    activeWindowId = id;
    openWindows.forEach((win, key) => win.classList.toggle('active-window', key === id));
    updateTaskbarState();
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

  function minimizeApp(id) {
    const win = openWindows.get(id);
    if (!win) return;
    win.classList.add('minimized');
    minimizedByShowDesktop.delete(id);
    if (activeWindowId === id) {
      const next = pickTopVisibleId();
      if (next) updateActiveWindow(next);
      else updateActiveWindow(null);
    }
    updateTaskbarState();
    renderQuickPanelIfOpen();
  }

  function closeApp(id) {
    const win = openWindows.get(id);
    if (win) {
      win.remove();
      openWindows.delete(id);
      minimizedByShowDesktop.delete(id);
      appKeyHandlers.delete(id);
    }
    if (id === 'fileeditor') currentEditorNodeId = null;
    if (!PINNED.includes(id)) {
      const btn = taskbarApps?.querySelector(`[data-task="${id}"]`);
      if (btn) btn.remove();
    }
    if (activeWindowId === id) {
      const next = pickTopVisibleId();
      if (next) updateActiveWindow(next);
      else updateActiveWindow(null);
    }
    updateTaskbarState();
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
      toast('已显示桌面');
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
      toast('已恢复窗口');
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
    } else toast('没有打开的窗口');
  }

  function cascadeWindows() {
    let idx = 0;
    const list = [...openWindows.entries()].sort((a, b) => Number(a[1].style.zIndex || 0) - Number(b[1].style.zIndex || 0));
    list.forEach(([id, win]) => {
      if (win.classList.contains('maximized') || win.classList.contains('minimized')) return;
      const w = win.offsetWidth || (win.classList.contains('wide') ? 780 : 580);
      const maxLeft = Math.max(12, window.innerWidth - w - 12);
      const left = Math.max(12, Math.min(maxLeft, 34 + idx * 28));
      const top = Math.max(18, Math.min(window.innerHeight - 180, 44 + idx * 26));
      win.style.left = left + 'px';
      win.style.top = top + 'px';
      idx++;
    });
    if (openWindows.size) toast('窗口已层叠');
  }

  function toggleMaximize(id) {
    const win = openWindows.get(id);
    if (!win) return;
    win.classList.toggle('maximized');
    const btn = $('.win-max', win);
    if (btn) btn.textContent = win.classList.contains('maximized') ? '❐' : '□';
    bringToFront(win);
    updateActiveWindow(id);
    renderQuickPanelIfOpen();
  }

  function toggleTaskbarApp(id) {
    const win = openWindows.get(id);
    if (!win) { openApp(id); return; }
    if (win.classList.contains('minimized')) activateWindow(id);
    else if (activeWindowId === id) minimizeApp(id);
    else activateWindow(id);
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
      const maxY = Math.max(0, window.innerHeight - 100 - win.offsetHeight);
      const x = Math.max(0, Math.min(maxX, left + e.clientX - startX));
      const y = Math.max(0, Math.min(maxY, top + e.clientY - startY));
      win.style.left = x + 'px';
      win.style.top = y + 'px';
    });
    const end = () => { drag = false; };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  }

  /* ========== 任务栏与 Dock 放大 ========== */
  function createTaskbarButton(id) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'taskbar-app';
    btn.dataset.task = id;
    btn.dataset.tip = names[id] || id;
    btn.innerHTML = `<span class="taskbar-icon ${iconClass[id] || ''}">${symbols[id] || '▢'}</span><span class="taskbar-indicator"></span>`;
    btn.addEventListener('click', () => toggleTaskbarApp(id));
    btn.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      const win = openWindows.get(id);
      if (win) showContextMenu(e.clientX, e.clientY, taskbarAppMenu(id));
      else showContextMenu(e.clientX, e.clientY, desktopIconMenu(id));
    });
    taskbarApps.appendChild(btn);
  }

  function initTaskbarButtons() {
    if (!taskbarApps) return;
    taskbarApps.innerHTML = '';
    PINNED.forEach(createTaskbarButton);
    updateTaskbarState();
  }

  function resetTaskbarMagnify() {
    if (!taskbarApps) return;
    $$('.taskbar-app', taskbarApps).forEach(btn => {
      btn.style.setProperty('--scale', '1');
      btn.style.setProperty('--ty', '0px');
    });
  }

  function bindTaskbarMagnify() {
    if (!taskbarApps) return;
    taskbarApps.addEventListener('pointermove', e => {
      if (!settingsState.dockMagnify) { resetTaskbarMagnify(); return; }
      const x = e.clientX;
      $$('.taskbar-app', taskbarApps).forEach(btn => {
        const r = btn.getBoundingClientRect();
        const center = r.left + r.width / 2;
        const dist = Math.abs(x - center);
        const influence = Math.max(0, 1 - dist / 135);
        const scale = 1 + influence * 0.40;
        const ty = -influence * 17;
        btn.style.setProperty('--scale', scale.toFixed(3));
        btn.style.setProperty('--ty', ty.toFixed(1) + 'px');
      });
    });
    taskbarApps.addEventListener('pointerleave', resetTaskbarMagnify);
  }

  /* ========== 应用内容 ========== */
  function appContent(id) {
    if (id === 'notes') {
      return `<h2>记录你的想法。</h2>
        <p>笔记会自动保存在本机。</p>
        <div class="app-toolbar"><span class="muted" id="noteCount">0 字</span><button class="small-button" id="clearNotes">清空笔记</button></div>
        <textarea class="notes-editor" id="notesEditor" placeholder="开始写作..."></textarea>
        <div class="note-status" id="noteStatus">已保存到本地</div>`;
    }
    if (id === 'calc') {
      const keys = [
        ['C','clear'],['±','sign'],['%','percent'],['÷','÷'],
        ['7','7'],['8','8'],['9','9'],['×','×'],
        ['4','4'],['5','5'],['6','6'],['−','−'],
        ['1','1'],['2','2'],['3','3'],['+','+'],
        ['0','0'],['.','.'],['⌫','back'],['=','=']
      ];
      return `<div class="calc-shell"><div class="calc-display" id="calcDisplay">0</div><div class="calc-grid">${keys.map(([label,key]) => `<button class="${['÷','×','−','+'].includes(key) ? 'operator' : ''} ${key === '=' ? 'equals' : ''}" data-key="${key}">${label}</button>`).join('')}</div></div>`;
    }
    if (id === 'terminal') {
      return `<h2>命令工作区</h2>
        <p>安全的内置命令模拟器，不会执行真实的 Windows 命令。支持虚拟文件系统命令。</p>
        <div class="terminal-box" id="terminalOutput"><div>FHH Terminal 1.0.2</div><div>输入 <b>help</b> 查看可用命令。</div></div>
        <form class="terminal-form" id="terminalForm"><input class="field" id="terminalInput" autocomplete="off" placeholder="输入命令..."><button class="small-button">运行</button></form>`;
    }
    if (id === 'browser') {
      return `<div class="browser-shell">
        <div class="browser-bar">
          <button class="browser-btn" id="browserBack" type="button">◀</button>
          <button class="browser-btn" id="browserForward" type="button">▶</button>
          <button class="browser-btn" id="browserReload" type="button">↻</button>
          <button class="browser-btn" id="browserHome" type="button">⌂</button>
          <input id="browserUrl" type="text" placeholder="输入网址或搜索..." autocomplete="off">
          <button class="browser-btn" id="browserGo" type="button">前往</button>
        </div>
        <div class="browser-view-wrap">
          <webview id="browserView" src="https://www.bing.com" allowpopups></webview>
        </div>
        <div class="note-status" id="browserStatus">就绪</div>
      </div>`;
    }
    if (id === 'files') {
      return `<div class="files-layout">
        <aside class="files-sidebar" id="filesSidebar">
          <button class="files-side-btn" data-goto="desktop">▣ 桌面</button>
          <button class="files-side-btn" data-goto="documents">▤ 文档</button>
          <button class="files-side-btn" data-goto="projects">▧ 项目</button>
          <button class="files-side-btn" data-goto="root">⌂ 工作区根目录</button>
        </aside>
        <div class="files-main-pane">
          <div class="files-toolbar">
            <button class="small-button" id="filesUp" type="button">↑ 上一级</button>
            <div class="files-breadcrumb" id="filesBreadcrumb"></div>
          </div>
          <div class="files-toolbar">
            <button class="small-button" id="filesNewFolder" type="button">＋ 新建文件夹</button>
            <button class="small-button" id="filesNewFile" type="button">＋ 新建 TXT</button>
            <button class="small-button" id="filesRenameSelected" type="button">重命名</button>
            <button class="small-button" id="filesDeleteSelected" type="button">删除</button>
          </div>
          <div class="files-grid" id="filesMain"></div>
        </div>
      </div>`;
    }
    if (id === 'fileeditor') {
      return `<div class="editor-shell">
        <div class="editor-head">
          <span class="editor-file-name" id="editorFileName">未选择文件</span>
          <div class="settings-actions">
            <button class="small-button" id="editorShowInFiles" type="button">在文件管理器中显示</button>
          </div>
        </div>
        <textarea class="editor-textarea" id="editorTextarea" placeholder="在此编辑 TXT 文件内容..."></textarea>
        <div class="editor-foot"><span id="editorStatus">就绪</span><span class="muted">自动保存到虚拟文件系统</span></div>
      </div>`;
    }
    if (id === 'changelog') {
      return `<div class="changelog-head">
          <div class="changelog-badge">✦</div>
          <div>
            <h2>FHH OS Desktop 1.0.2 更新日志</h2>
            <p>本次更新重点：Windows 任务栏 Dock 式图标放大、桌面清理与 Arch 风格 FHH 徽标、桌面右键新建、完善 Files、窗口动态表现。</p>
          </div>
        </div>
        <ul class="changelog-list">
          <li><b>任务栏 Dock 放大</b><span>保留 Windows 风格底部任务栏；鼠标划过图标时图标像 macOS Dock 一样邻近联动放大、上浮并显示提示</span></li>
          <li><b>Arch 风格 FHH 徽标</b><span>桌面中心加入几何拱形 FHH 徽标，带渐变发光、旋转轨道与呼吸光晕；单击打开开始菜单，双击打开关于</span></li>
          <li><b>桌面清理</b><span>移除杂乱的欢迎文案与多余组件，只保留干净的桌面、FHH 徽标与桌面文件区</span></li>
          <li><b>桌面右键新建</b><span>右键桌面空白可新建文件夹、新建 TXT 文档、更换壁纸、切换主题、整理图标、显示桌面、锁屏</span></li>
          <li><b>完善 Files</b><span>文件管理器接入虚拟文件系统：侧边栏、面包屑导航、新建文件夹/TXT、重命名、删除、双击 TXT 打开编辑器</span></li>
          <li><b>文本编辑器</b><span>双击桌面或 Files 中的 TXT 文件打开文本编辑器，内容自动保存到虚拟文件系统</span></li>
          <li><b>窗口动态表现</b><span>窗口打开缩放淡入、最小化向任务栏方向缩小、最大化/还原平滑过渡、双击标题栏最大化</span></li>
          <li><b>终端联动文件系统</b><span>终端新增 ls、mkdir、touch、cat 命令操作桌面虚拟文件</span></li>
          <li><b>设置增强</b><span>新增任务栏图标放大开关、桌面 FHH 徽标显示开关、壁纸预设/本地图片、主题、重置数据</span></li>
          <li><b>保留原有功能</b><span>开始菜单搜索、快速设置、锁屏、内置浏览器、计算器键盘输入、笔记自动保存、右键菜单</span></li>
        </ul>
        <div class="changelog-foot">
          <span class="muted">Version 1.0.2 · FHHWindows</span>
          <button class="small-button" id="markChangelogRead" type="button">知道了</button>
        </div>`;
    }
    if (id === 'settings') {
      return `<h2>个性化与适配</h2>
        <p>调整 FHH OS 桌面环境的外观、交互与本地数据。</p>
        <div class="settings-row"><div><b>浅色外观</b><small>在深色与浅色桌面主题之间切换。</small></div><input class="switch" type="checkbox" id="themeSwitch"></div>
        <div class="settings-row"><div><b>任务栏图标放大</b><small>鼠标划过底部任务栏图标时，触发 Dock 式邻近联动放大动画。</small></div><input class="switch" type="checkbox" id="dockMagnifySwitch"></div>
        <div class="settings-row"><div><b>显示桌面 FHH 徽标</b><small>显示或隐藏 Arch 风格 FHH 桌面徽标。</small></div><input class="switch" type="checkbox" id="emblemSwitch"></div>
        <div class="settings-row" style="display:block">
          <div><b>桌面壁纸</b><small>选择预设背景或上传本地图片（最大 2.5MB）。</small></div>
          <div class="wallpaper-grid">
            <button class="wallpaper-option" data-wallpaper="default" type="button">默认</button>
            <button class="wallpaper-option" data-wallpaper="aurora" type="button">极光</button>
            <button class="wallpaper-option" data-wallpaper="sunset" type="button">日落</button>
            <button class="wallpaper-option" data-wallpaper="forest" type="button">森林</button>
            <button class="wallpaper-option" data-wallpaper="midnight" type="button">午夜</button>
            <button class="wallpaper-option" data-wallpaper="mono" type="button">单色</button>
          </div>
          <div class="wallpaper-actions">
            <input class="wallpaper-file" id="wallpaperFile" type="file" accept="image/*">
            <button class="small-button" id="wallpaperReset" type="button">重置壁纸</button>
          </div>
        </div>
        <div class="settings-row"><div><b>更新日志</b><small>查看 FHH OS Desktop 1.0.2 新增功能与快捷键。</small></div><button class="small-button" id="settingsChangelog" type="button">查看更新日志</button></div>
        <div class="settings-row"><div><b>会话与数据</b><small>锁定桌面或重置本地虚拟文件系统、设置、壁纸和笔记。</small></div><div class="settings-actions"><button class="small-button" id="settingsLock" type="button">立即锁屏</button><button class="small-button" id="resetData" type="button">重置本地数据</button></div></div>
        <div class="settings-row"><div><b>桌面信息</b><small>FHH OS Desktop · Version 1.0.2</small></div><span>● 就绪</span></div>
        <div class="settings-row"><div><b>数据存储</b><small>笔记、虚拟文件、壁纸与偏好保存在本地应用存储中。</small></div><span>Local</span></div>`;
    }
    if (id === 'about') {
      return `<div class="about-mark">F</div>
        <h2>FHH OS Desktop</h2>
        <p>由 FHHWindows 打造的统合桌面工作区。包含文件管理器、笔记、计算器、终端、浏览器、文本编辑器与设置。</p>
        <div class="settings-row"><span>版本</span><b>1.0.2</b></div>
        <div class="settings-row"><span>运行时</span><b>Electron desktop app</b></div>
        <div class="settings-row"><span>环境</span><b>${escapeHTML(window.fhhDesktop?.platform || 'desktop')}</b></div>
        <div class="settings-row"><span>更新日志</span><button class="small-button" id="aboutChangelog" type="button">查看 1.0.2</button></div>
        <p class="muted">这是一个运行在 Windows 上的桌面环境应用程序，不是 Windows 的替代品，也不是可启动操作系统。</p>`;
    }
    return '';
  }

  function openApp(id) {
    if (!names[id]) return;
    hideContextMenu();
    closeStartMenu();
    closeQuickPanel();

    if (openWindows.has(id)) {
      activateWindow(id);
      if (id === 'fileeditor') updateEditorContent();
      return;
    }

    const win = document.createElement('section');
    win.className = 'app-window' + (['files','settings','changelog','browser','fileeditor'].includes(id) ? ' wide' : '') + (id === 'browser' ? ' browser-window' : '');
    win.classList.add('window-enter');
    win.addEventListener('animationend', () => win.classList.remove('window-enter'), { once: true });
    win.style.zIndex = String(++zIndex);
    win.innerHTML = `<div class="window-titlebar">
        <span class="window-app-icon">${symbols[id]}</span>
        <span class="window-title">${names[id]}</span>
        <div class="window-controls">
          <button class="win-min" title="最小化">—</button>
          <button class="win-max" title="最大化">□</button>
          <button class="win-close" title="关闭">×</button>
        </div>
      </div>
      <div class="window-content">${appContent(id)}</div>`;

    layer.appendChild(win);
    openWindows.set(id, win);

    if (!PINNED.includes(id) && !taskbarApps.querySelector(`[data-task="${id}"]`)) {
      createTaskbarButton(id);
    }

    if (window.innerWidth > 860) {
      const w = win.classList.contains('wide') ? 780 : 580;
      if (window.innerWidth > w + 60) {
        const baseLeft = (window.innerWidth - w) / 2;
        const step = (cascadeIndex % 6) * 26;
        cascadeIndex++;
        const left = Math.max(12, Math.min(window.innerWidth - w - 12, baseLeft + step - 50));
        const top = Math.max(18, Math.min(window.innerHeight - 150, 44 + step));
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

    $('.win-close', win).addEventListener('click', e => { e.stopPropagation(); closeApp(id); });
    $('.win-min', win).addEventListener('click', e => { e.stopPropagation(); minimizeApp(id); });
    $('.win-max', win).addEventListener('click', e => { e.stopPropagation(); toggleMaximize(id); });

    titlebar.addEventListener('dblclick', e => {
      if (e.target.closest('button')) return;
      toggleMaximize(id);
    });

    if (id === 'notes') initNotes(win);
    if (id === 'calc') initCalc(win);
    if (id === 'terminal') initTerminal(win);
    if (id === 'browser') initBrowser(win);
    if (id === 'files') initFiles(win);
    if (id === 'fileeditor') initFileEditor(win);
    if (id === 'settings') initSettings(win);
    if (id === 'about') {
      $('#aboutChangelog', win)?.addEventListener('click', () => openApp('changelog'));
    }
    if (id === 'changelog') {
      $('#markChangelogRead', win)?.addEventListener('click', () => {
        try { localStorage.setItem(CHANGELOG_KEY, 'seen'); } catch (_) {}
        closeApp('changelog');
      });
      try { localStorage.setItem(CHANGELOG_KEY, 'seen'); } catch (_) {}
    }

    activateWindow(id);
  }

  /* ========== 各应用初始化 ========== */
  function initNotes(win) {
    const editor = $('#notesEditor', win);
    const status = $('#noteStatus', win);
    const count = $('#noteCount', win);
    try { editor.value = localStorage.getItem('fhh-os-notes') || ''; } catch (_) {}
    const update = () => {
      count.textContent = `${editor.value.length} 字`;
      try {
        localStorage.setItem('fhh-os-notes', editor.value);
        const t = new Intl.DateTimeFormat(undefined, { hour:'2-digit', minute:'2-digit', second:'2-digit' }).format(new Date());
        status.textContent = `已保存到本地 · ${t}`;
      } catch (_) {
        status.textContent = '存储不可用';
      }
    };
    editor.addEventListener('input', update);
    $('#clearNotes', win).addEventListener('click', () => {
      editor.value = '';
      update();
      editor.focus();
    });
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
      } else if (k === 'clear') {
        calcValue = '0'; calcStored = null; calcOp = null; calcFresh = false;
      } else if (k === 'back') {
        calcValue = calcValue.length > 1 ? calcValue.slice(0, -1) : '0';
      } else if (k === 'sign') {
        calcValue = String(Number(calcValue) * -1);
      } else if (k === 'percent') {
        calcValue = String(Number(calcValue) / 100);
      } else if (['+','−','×','÷'].includes(k)) {
        if (calcOp && !calcFresh && calcStored !== null) {
          const v = doMath(calcStored, Number(calcValue), calcOp);
          calcValue = v === null ? 'Error' : String(Number(v.toPrecision(11)));
        }
        calcStored = Number(calcValue);
        calcOp = k;
        calcFresh = true;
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
      const arg = rest.join(' ').trim();
      const desktop = findNode(vfs, 'desktop');
      const desktopChildren = desktop?.children || [];

      const commands = {
        help: () => [
          '可用命令：',
          '  help              显示命令列表',
          '  about             关于终端',
          '  changelog         打开 1.0.2 更新日志',
          '  ls                列出桌面虚拟文件',
          '  mkdir NAME        在桌面新建文件夹',
          '  touch NAME        在桌面新建 TXT 文件',
          '  cat NAME          查看桌面 TXT 文件内容',
          '  open APP          打开应用：files/notes/calc/terminal/browser/settings/changelog/about',
          '  theme light|dark  切换主题',
          '  date              当前日期时间',
          '  whoami            当前用户',
          '  version           版本信息',
          '  history           命令历史',
          '  echo TEXT         输出文本',
          '  lock              锁定会话',
          '  minimize          最小化所有窗口',
          '  clear             清空输出',
          '  exit              关闭终端'
        ],
        about: () => ['FHH Terminal 1.0.2', '安全命令模拟器；支持虚拟文件系统。'],
        changelog: () => { openApp('changelog'); return ['正在打开更新日志...']; },
        date: () => [new Date().toString()],
        whoami: () => ['guest — 本地 FHH OS 会话'],
        status: () => ['Desktop ........ 就绪', 'Workspace ...... 本地', 'System access .. 受限'],
        version: () => ['FHH OS Desktop 1.0.2'],
        history: () => history.map((c, i) => `${String(i + 1).padStart(2, ' ')}  ${c}`),
        ls: () => desktopChildren.length
          ? desktopChildren.map(n => `${n.type === 'folder' ? '[DIR] ' : '[FILE]'} ${n.name}`)
          : ['桌面没有文件'],
        mkdir: () => {
          if (!arg) return ['用法：mkdir NAME'];
          const created = createNode('desktop', 'folder', arg);
          return created ? [`已创建文件夹：${created.name}`] : ['创建失败'];
        },
        touch: () => {
          if (!arg) return ['用法：touch NAME.txt'];
          const created = createNode('desktop', 'file', arg, '');
          return created ? [`已创建文件：${created.name}`] : ['创建失败'];
        },
        cat: () => {
          if (!arg) return ['用法：cat NAME.txt'];
          let target = desktopChildren.find(n => n.type === 'file' && n.name.toLowerCase() === arg.toLowerCase());
          if (!target && !/\.[a-z0-9]+$/i.test(arg)) {
            target = desktopChildren.find(n => n.type === 'file' && n.name.toLowerCase() === (arg + '.txt').toLowerCase());
          }
          if (!target) return [`找不到文件：${arg}`];
          return String(target.content || '').split('\n');
        },
        clear: () => '__CLEAR__',
        exit: () => '__CLOSE__',
        lock: () => { setTimeout(lockSession, 180); return ['正在锁定会话...']; },
        minimize: () => { minimizeAll(); return ['已最小化所有窗口']; },
        open: () => {
          const app = arg.toLowerCase();
          if (names[app]) { openApp(app); return [`正在打开：${names[app]}`]; }
          return [`未知应用：${arg || '(空)'}。可选：files, notes, calc, terminal, browser, settings, about, changelog`];
        },
        theme: () => {
          const t = arg.toLowerCase();
          if (t === 'light' || t === 'dark') { applyTheme(t === 'light'); return [`主题已切换为 ${t}`]; }
          return ['用法：theme light | dark'];
        }
      };

      if (cmd === 'clear') {
        out.innerHTML = '';
      } else if (cmd === 'echo') {
        add(arg);
      } else if (commands[cmd]) {
        const result = commands[cmd]();
        if (result === '__CLEAR__') out.innerHTML = '';
        else if (result === '__CLOSE__') closeApp('terminal');
        else result.forEach(line => add(line));
      } else {
        add(`找不到命令：${cmd}。输入 help 查看帮助。`);
      }
      input.value = '';
      if (cmd !== 'exit') input.focus();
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
      setStatus('加载中…');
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

    view.addEventListener('did-start-loading', () => setStatus('加载中…'));
    view.addEventListener('did-stop-loading', () => setStatus('完成'));
    view.addEventListener('did-navigate', e => { urlInput.value = e.url || ''; setStatus(e.url || '已加载'); });
    view.addEventListener('did-navigate-in-page', e => { urlInput.value = e.url || ''; });
    view.addEventListener('did-fail-load', e => { if (e.errorCode !== -3) setStatus(`加载失败 (${e.errorCode})`); });
    urlInput.value = view.src || 'https://www.bing.com';
  }

  function initFiles(win) {
    const sidebar = $('#filesSidebar', win);
    sidebar?.addEventListener('click', e => {
      const btn = e.target.closest('[data-goto]');
      if (!btn) return;
      filesState.folderId = btn.dataset.goto === 'root' ? 'root' : btn.dataset.goto;
      filesState.selectedId = null;
      renderFilesContent(win);
    });

    $('#filesUp', win)?.addEventListener('click', () => {
      if (filesState.folderId === 'root') return;
      const parent = findParent(vfs, filesState.folderId);
      if (parent) {
        filesState.folderId = parent.id;
        filesState.selectedId = null;
        renderFilesContent(win);
      }
    });

    $('#filesNewFolder', win)?.addEventListener('click', () => {
      showInputDialog({
        title: '新建文件夹',
        desc: `位置：${findNode(vfs, filesState.folderId)?.name || '工作区'}`,
        value: '新建文件夹',
        onConfirm: name => {
          createNode(filesState.folderId, 'folder', name);
        }
      });
    });

    $('#filesNewFile', win)?.addEventListener('click', () => {
      showInputDialog({
        title: '新建文本文档',
        desc: '会自动添加 .txt 后缀',
        value: '新建文本文档.txt',
        onConfirm: name => {
          createNode(filesState.folderId, 'file', name, '');
        }
      });
    });

    $('#filesRenameSelected', win)?.addEventListener('click', () => {
      if (!filesState.selectedId) { toast('请先选择一个文件或文件夹'); return; }
      const node = findNode(vfs, filesState.selectedId);
      if (!node) return;
      openRenameDialog(node.id);
    });

    $('#filesDeleteSelected', win)?.addEventListener('click', () => {
      if (!filesState.selectedId) { toast('请先选择一个文件或文件夹'); return; }
      const node = findNode(vfs, filesState.selectedId);
      if (!node) return;
      confirmDeleteNode(node.id, node.name);
    });

    renderFilesContent(win);
  }

  function renderFilesContent(win) {
    if (!win) return;
    const grid = $('#filesMain', win);
    const crumb = $('#filesBreadcrumb', win);
    const sidebar = $('#filesSidebar', win);
    if (!grid || !crumb) return;

    let folder = findNode(vfs, filesState.folderId);
    if (!folder || folder.type !== 'folder') {
      filesState.folderId = 'desktop';
      folder = findNode(vfs, 'desktop');
    }
    if (!folder) return;

    $$('.files-side-btn', sidebar).forEach(btn => {
      btn.classList.toggle('active', btn.dataset.goto === folder.id);
    });

    const path = getPath(folder.id);
    crumb.innerHTML = '';
    path.forEach((node, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = node.name;
      btn.addEventListener('click', () => {
        filesState.folderId = node.id;
        filesState.selectedId = null;
        renderFilesContent(win);
      });
      crumb.appendChild(btn);
      if (idx < path.length - 1) {
        const sep = document.createElement('span');
        sep.className = 'sep';
        sep.textContent = '/';
        crumb.appendChild(sep);
      }
    });

    grid.innerHTML = '';
    const children = Array.isArray(folder.children) ? folder.children : [];
    if (!children.length) {
      grid.innerHTML = '<div class="files-empty">这个文件夹是空的。你可以使用上方按钮新建文件夹或 TXT 文档。</div>';
    } else {
      children.forEach(node => {
        const card = document.createElement('div');
        card.className = 'file-card' + (filesState.selectedId === node.id ? ' selected' : '');
        card.dataset.nodeId = node.id;
        card.innerHTML = `<div class="file-card-icon ${node.type === 'folder' ? 'folder' : 'file'}">${node.type === 'folder' ? '▧' : '▤'}</div><b>${escapeHTML(node.name)}</b><small>${node.type === 'folder' ? `${(node.children || []).length} 个项目` : 'TXT 文档'}</small>`;
        card.addEventListener('click', e => {
          e.stopPropagation();
          filesState.selectedId = node.id;
          $$('.file-card.selected', grid).forEach(el => el.classList.remove('selected'));
          card.classList.add('selected');
        });
        card.addEventListener('dblclick', e => {
          e.stopPropagation();
          if (node.type === 'folder') {
            filesState.folderId = node.id;
            filesState.selectedId = null;
            renderFilesContent(win);
          } else {
            openFileEditor(node.id);
          }
        });
        grid.appendChild(card);
      });
    }
  }

  function openRenameDialog(nodeId) {
    const node = findNode(vfs, nodeId);
    if (!node) return;
    showInputDialog({
      title: '重命名',
      value: node.name,
      onConfirm: name => renameNode(nodeId, name)
    });
  }

  function confirmDeleteNode(id, name) {
    showConfirmDialog({
      title: '删除确认',
      desc: `确定要删除“${name}”吗？此操作不可撤销。`,
      onConfirm: () => deleteNode(id)
    });
  }

  function openFileEditor(nodeId) {
    const node = findNode(vfs, nodeId);
    if (!node) return;
    if (node.type === 'folder') {
      filesState.folderId = node.id;
      openApp('files');
      return;
    }
    currentEditorNodeId = nodeId;
    if (openWindows.has('fileeditor')) {
      updateEditorContent();
      activateWindow('fileeditor');
    } else {
      openApp('fileeditor');
    }
  }

  function updateEditorContent() {
    const win = openWindows.get('fileeditor');
    if (!win) return;
    const node = currentEditorNodeId ? findNode(vfs, currentEditorNodeId) : null;
    const nameEl = $('#editorFileName', win);
    const ta = $('#editorTextarea', win);
    const status = $('#editorStatus', win);
    if (!node) {
      if (nameEl) nameEl.textContent = '未选择文件';
      if (ta) ta.value = '';
      if (status) status.textContent = '没有可编辑的文件';
      return;
    }
    if (nameEl) nameEl.textContent = node.name;
    if (ta) ta.value = node.content || '';
    if (status) status.textContent = '就绪 · 自动保存';
  }

  function initFileEditor(win) {
    const ta = $('#editorTextarea', win);
    const status = $('#editorStatus', win);
    const nameEl = $('#editorFileName', win);

    updateEditorContent();

    let saveTimer = null;
    const save = () => {
      if (!currentEditorNodeId) return;
      const node = findNode(vfs, currentEditorNodeId);
      if (!node) return;
      node.content = ta.value;
      saveVFS();
      const t = new Intl.DateTimeFormat(undefined, { hour:'2-digit', minute:'2-digit', second:'2-digit' }).format(new Date());
      if (status) status.textContent = `已自动保存 · ${t}`;
    };

    ta.addEventListener('input', () => {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(save, 200);
    });

    $('#editorShowInFiles', win)?.addEventListener('click', () => {
      if (!currentEditorNodeId) return;
      const parent = findParent(vfs, currentEditorNodeId);
      if (parent) {
        filesState.folderId = parent.id;
        filesState.selectedId = currentEditorNodeId;
        openApp('files');
      }
    });
  }

  function initSettings(win) {
    const themeSwitch = $('#themeSwitch', win);
    if (themeSwitch) {
      themeSwitch.checked = document.documentElement.classList.contains('light-mode');
      themeSwitch.addEventListener('change', () => applyTheme(themeSwitch.checked));
    }

    const dockSwitch = $('#dockMagnifySwitch', win);
    if (dockSwitch) {
      dockSwitch.checked = !!settingsState.dockMagnify;
      dockSwitch.addEventListener('change', () => {
        settingsState.dockMagnify = !!dockSwitch.checked;
        saveSettings(); applySettings();
        toast('任务栏图标放大已' + (settingsState.dockMagnify ? '开启' : '关闭'));
      });
    }

    const emblemSwitch = $('#emblemSwitch', win);
    if (emblemSwitch) {
      emblemSwitch.checked = !!settingsState.showEmblem;
      emblemSwitch.addEventListener('change', () => {
        settingsState.showEmblem = !!emblemSwitch.checked;
        saveSettings(); applySettings();
        toast('桌面 FHH 徽标已' + (settingsState.showEmblem ? '显示' : '隐藏'));
      });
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
        try { localStorage.setItem(WALLPAPER_KEY, JSON.stringify({ type:'preset', value:key })); } catch (_) {}
        setActiveWallpaperBtn(key);
      });
    });

    fileInput?.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('请选择图片文件'); return; }
      if (file.size > 2.5 * 1024 * 1024) { toast('图片过大（最大 2.5MB）'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        if (!dataUrl.startsWith('data:image/')) return;
        applyWallpaper(`url("${dataUrl}")`);
        try { localStorage.setItem(WALLPAPER_KEY, JSON.stringify({ type:'custom', value:dataUrl })); }
        catch (_) { toast('图片过大，无法保存'); }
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
      showConfirmDialog({
        title: '重置本地数据',
        desc: '将清空笔记、虚拟文件、壁纸、主题与设置，并恢复默认状态。',
        onConfirm: () => {
          try {
            ['fhh-os-notes', 'fhh-os-theme', CHANGELOG_KEY, WALLPAPER_KEY, VFS_KEY, SETTINGS_KEY]
              .forEach(k => localStorage.removeItem(k));
          } catch (_) {}
          settingsState = { dockMagnify: true, showEmblem: true };
          saveSettings();
          vfs = defaultVFS();
          saveVFS();
          filesState = { folderId: 'desktop', selectedId: null };
          currentEditorNodeId = null;
          applyTheme(false);
          applyWallpaper('');
          applySettings();
          refreshAllVFSViews();
          toast('本地数据已重置');
        }
      });
    });
  }

  /* ========== 开始菜单 ========== */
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

  function closeStartMenu() {
    menu?.classList.remove('open');
  }

  function toggleStartMenu() {
    if (menu?.classList.contains('open')) closeStartMenu();
    else openStartMenu();
  }

  /* ========== 快速设置 ========== */
  function renderQuickPanel() {
    const qp = $('#quickPanel');
    if (!qp) return;

    const qw = $('#quickWindows');
    if (qw) {
      if (!openWindows.size) {
        qw.innerHTML = '<div class="quick-empty">没有打开的窗口</div>';
      } else {
        qw.innerHTML = '';
        openWindows.forEach((win, id) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'quick-window-row';
          const minimized = win.classList.contains('minimized');
          const isActive = activeWindowId === id;
          btn.innerHTML = `<span class="quick-win-icon">${symbols[id] || '▢'}</span><span class="quick-win-name">${escapeHTML(names[id] || id)}</span><span class="quick-win-state">${minimized ? '已最小化' : (isActive ? '活动' : '打开')}</span>`;
          btn.addEventListener('click', () => {
            if (minimized) activateWindow(id);
            else activateWindow(id);
            closeQuickPanel();
          });
          qw.appendChild(btn);
        });
      }
    }

    const qn = $('#quickNotifications');
    if (qn) {
      if (!notifications.length) {
        qn.innerHTML = '<div class="quick-empty">暂无通知</div>';
      } else {
        qn.innerHTML = '';
        notifications.slice().reverse().slice(0, 6).forEach(n => {
          const row = document.createElement('div');
          row.className = 'quick-notice';
          row.innerHTML = `<span>${escapeHTML(n.message)}</span><small>${escapeHTML(n.time)}</small>`;
          qn.appendChild(row);
        });
      }
    }

    const qt = $('#quickThemeToggle');
    if (qt) {
      const light = document.documentElement.classList.contains('light-mode');
      qt.classList.toggle('active', light);
      const b = qt.querySelector('b');
      if (b) b.textContent = light ? '深色主题' : '浅色主题';
    }
    const qd = $('#quickDockToggle');
    if (qd) {
      qd.classList.toggle('active', !!settingsState.dockMagnify);
      const b = qd.querySelector('b');
      if (b) b.textContent = settingsState.dockMagnify ? '图标放大：开' : '图标放大：关';
    }
  }

  function renderQuickPanelIfOpen() {
    const qp = $('#quickPanel');
    if (qp && qp.classList.contains('open')) renderQuickPanel();
  }

  function openQuickPanel() {
    const qp = $('#quickPanel');
    if (!qp) return;
    closeStartMenu();
    hideContextMenu();
    updateClock();
    qp.classList.add('open');
    qp.setAttribute('aria-hidden', 'false');
    renderQuickPanel();
  }

  function closeQuickPanel() {
    const qp = $('#quickPanel');
    if (!qp) return;
    qp.classList.remove('open');
    qp.setAttribute('aria-hidden', 'true');
  }

  function toggleQuickPanel() {
    const qp = $('#quickPanel');
    if (!qp) return;
    if (qp.classList.contains('open')) closeQuickPanel();
    else openQuickPanel();
  }

  /* ========== 锁屏 ========== */
  function lockSession() {
    const ls = $('#lockScreen');
    if (!ls || ls.classList.contains('show')) return;
    hideContextMenu();
    closeStartMenu();
    closeQuickPanel();
    updateClock();
    ls.classList.add('show');
    ls.setAttribute('aria-hidden', 'false');
    setTimeout(() => { try { $('#unlockButton')?.focus(); } catch (_) {} }, 60);
  }

  function unlockSession() {
    const ls = $('#lockScreen');
    if (!ls || !ls.classList.contains('show')) return;
    ls.classList.remove('show');
    ls.setAttribute('aria-hidden', 'true');
    toast('会话已解锁');
  }

  /* ========== 右键菜单 ========== */
  function hideContextMenu() {
    if (contextMenu) {
      contextMenu.remove();
      contextMenu = null;
    }
  }

  function showContextMenu(x, y, items) {
    hideContextMenu();
    const el = document.createElement('div');
    el.className = 'context-menu';
    el.setAttribute('role', 'menu');

    items.forEach(item => {
      if (item.divider) {
        const d = document.createElement('div');
        d.className = 'context-menu-divider';
        el.appendChild(d);
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'context-menu-item' + (item.danger ? ' danger' : '') + (item.disabled ? ' disabled' : '');
      btn.setAttribute('role', 'menuitem');
      if (item.disabled) btn.disabled = true;

      const icon = document.createElement('span');
      icon.className = 'context-menu-icon';
      icon.textContent = item.icon || '';
      const label = document.createElement('span');
      label.className = 'context-menu-label';
      label.textContent = item.label;
      btn.appendChild(icon);
      btn.appendChild(label);

      if (item.shortcut) {
        const sc = document.createElement('span');
        sc.className = 'context-menu-shortcut';
        sc.textContent = item.shortcut;
        btn.appendChild(sc);
      }

      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        hideContextMenu();
        if (typeof item.action === 'function') item.action();
      });
      el.appendChild(btn);
    });

    el.style.left = '0px';
    el.style.top = '0px';
    el.style.visibility = 'hidden';
    document.body.appendChild(el);
    contextMenu = el;

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    let left = x, top = y;
    if (left + rect.width > vw - 8) left = Math.max(8, vw - rect.width - 8);
    if (top + rect.height > vh - 8) top = Math.max(8, vh - rect.height - 8);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.style.visibility = 'visible';
  }

  function copyFieldSelection(field, cut) {
    const start = field.selectionStart, end = field.selectionEnd;
    const text = field.value.slice(start, end);
    if (!text) return;
    const remove = () => {
      if (!cut) return;
      field.value = field.value.slice(0, start) + field.value.slice(end);
      field.selectionStart = field.selectionEnd = start;
      field.dispatchEvent(new Event('input', { bubbles:true }));
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(remove).catch(() => {
        if (!document.execCommand(cut ? 'cut' : 'copy')) toast('剪贴板不可用');
      });
    } else if (!document.execCommand(cut ? 'cut' : 'copy')) toast('剪贴板不可用');
  }

  function pasteIntoField(field) {
    const insert = text => {
      const start = field.selectionStart ?? field.value.length;
      const end = field.selectionEnd ?? field.value.length;
      field.value = field.value.slice(0, start) + text + field.value.slice(end);
      const pos = start + text.length;
      field.selectionStart = field.selectionEnd = pos;
      field.dispatchEvent(new Event('input', { bubbles:true }));
    };
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(insert).catch(() => {
        if (!document.execCommand('paste')) toast('当前环境无法粘贴');
      });
    } else if (!document.execCommand('paste')) toast('当前环境无法粘贴');
  }

  function buildEditMenu(field) {
    const hasSel = field.selectionStart !== field.selectionEnd;
    return [
      { label:'剪切', icon:'✂', disabled:!hasSel || field.readOnly || field.disabled, action:() => copyFieldSelection(field, true) },
      { label:'复制', icon:'⧉', disabled:!hasSel, action:() => copyFieldSelection(field, false) },
      { label:'粘贴', icon:'▤', action:() => pasteIntoField(field) },
      { divider:true },
      { label:'全选', icon:'▦', action:() => { field.focus(); field.select(); } }
    ];
  }

  function desktopMenu() {
    const light = document.documentElement.classList.contains('light-mode');
    return [
      { label:'新建文件夹', icon:'▧', action:() => showInputDialog({
          title:'新建文件夹', value:'新建文件夹',
          onConfirm:name => createNode('desktop', 'folder', name)
        }) },
      { label:'新建文本文档 (.txt)', icon:'▤', action:() => showInputDialog({
          title:'新建文本文档', value:'新建文本文档.txt', desc:'会自动添加 .txt 后缀',
          onConfirm:name => createNode('desktop', 'file', name, '')
        }) },
      { divider:true },
      { label:'打开文件管理器', icon:'▧', action:() => { filesState.folderId = 'desktop'; openApp('files'); } },
      { label:'打开终端', icon:'⌘', shortcut:'Ctrl+Alt+T', action:() => openApp('terminal') },
      { label:'整理桌面图标', icon:'▦', action:() => { $$('.desktop-item.selected').forEach(e => e.classList.remove('selected')); toast('桌面图标已整理'); } },
      { divider:true },
      { label:'显示桌面', icon:'▢', shortcut:'Ctrl+Shift+D', action: toggleShowDesktop },
      { label:'层叠窗口', icon:'❐', action: cascadeWindows },
      { label:'最小化全部窗口', icon:'—', action: minimizeAll },
      { divider:true },
      { label: light ? '切换到深色主题' : '切换到浅色主题', icon:'◐', action:() => applyTheme(!light) },
      { label:'更换壁纸 / 打开设置', icon:'▣', action:() => openApp('settings') },
      { label:'更新日志 1.0.2', icon:'✦', action:() => openApp('changelog') },
      { label:'关于 FHH OS', icon:'F', action:() => openApp('about') },
      { divider:true },
      { label:'锁定会话', icon:'⚿', action: lockSession },
      { label:'刷新桌面', icon:'↻', action:() => { updateClock(); toast('桌面已刷新'); } }
    ];
  }

  function desktopIconMenu(id) {
    return [
      { label:`打开 ${names[id] || id}`, icon: symbols[id] || '▢', action:() => openApp(id) },
      { label:'最小化全部窗口', icon:'—', action: minimizeAll },
      { label:'层叠窗口', icon:'❐', action: cascadeWindows },
      { divider:true },
      { label:'刷新桌面', icon:'↻', action:() => { updateClock(); toast('桌面已刷新'); } }
    ];
  }

  function desktopFileMenu(nodeId) {
    const node = findNode(vfs, nodeId);
    if (!node) return [];
    return [
      { label: node.type === 'folder' ? '打开文件夹' : '打开文件', icon: node.type === 'folder' ? '▧' : '▤', action:() => openDesktopNode(nodeId) },
      { label:'重命名', icon:'✎', action:() => openRenameDialog(nodeId) },
      { label:'删除', icon:'×', danger:true, action:() => confirmDeleteNode(nodeId, node.name) }
    ];
  }

  function taskbarAppMenu(id) {
    const win = openWindows.get(id);
    if (!win) return [];
    const minimized = win.classList.contains('minimized');
    return [
      { label: minimized ? '恢复窗口' : (activeWindowId === id ? '最小化窗口' : '激活窗口'), icon: minimized ? '▢' : '—', action:() => toggleTaskbarApp(id) },
      { label: win.classList.contains('maximized') ? '还原大小' : '最大化', icon:'▢', action:() => toggleMaximize(id) },
      { divider:true },
      { label:'关闭窗口', icon:'×', danger:true, action:() => closeApp(id) },
      { label:'关闭其他窗口', icon:'⌫', danger:true, disabled: openWindows.size <= 1, action:() => {
        [...openWindows.keys()].forEach(k => { if (k !== id) closeApp(k); });
      } }
    ];
  }

  function windowMenu(id) {
    const win = openWindows.get(id);
    if (!win) return [];
    return [
      { label:'最小化', icon:'—', action:() => minimizeApp(id) },
      { label: win.classList.contains('maximized') ? '还原' : '最大化', icon:'▢', action:() => toggleMaximize(id) },
      { divider:true },
      { label:'关闭', icon:'×', danger:true, action:() => closeApp(id) }
    ];
  }

  function fileCardMenu(nodeId) {
    const node = findNode(vfs, nodeId);
    if (!node) return [];
    return [
      { label: node.type === 'folder' ? '打开文件夹' : '用文本编辑器打开', icon: node.type === 'folder' ? '▧' : '▤', action:() => {
          if (node.type === 'folder') {
            filesState.folderId = node.id;
            filesState.selectedId = null;
            const win = openWindows.get('files');
            if (win) renderFilesContent(win);
          } else openFileEditor(node.id);
        } },
      { label:'重命名', icon:'✎', action:() => openRenameDialog(nodeId) },
      { label:'删除', icon:'×', danger:true, action:() => confirmDeleteNode(nodeId, node.name) }
    ];
  }

  function trayMenu() {
    return [
      { label:'快速设置', icon:'⚙', action: openQuickPanel },
      { label:'显示桌面', icon:'▢', action: toggleShowDesktop },
      { label: settingsState.dockMagnify ? '关闭任务栏图标放大' : '开启任务栏图标放大', icon:'◎', action:() => {
          settingsState.dockMagnify = !settingsState.dockMagnify;
          saveSettings(); applySettings();
          toast('任务栏图标放大已' + (settingsState.dockMagnify ? '开启' : '关闭'));
        } },
      { label:'切换主题', icon:'◐', action:() => applyTheme(!document.documentElement.classList.contains('light-mode')) },
      { divider:true },
      { label:'锁定会话', icon:'⚿', action: lockSession }
    ];
  }

  function taskbarBlankMenu() {
    return [
      { label:'层叠窗口', icon:'❐', action: cascadeWindows },
      { label:'显示桌面', icon:'▢', action: toggleShowDesktop },
      { label:'打开终端', icon:'⌘', action:() => openApp('terminal') },
      { divider:true },
      { label:'锁定会话', icon:'⚿', action: lockSession }
    ];
  }

  /* ========== 时钟 ========== */
  function updateClock() {
    const now = new Date();
    const timeStr = new Intl.DateTimeFormat(undefined, { hour:'2-digit', minute:'2-digit' }).format(now);
    const dateStr = new Intl.DateTimeFormat(undefined, { day:'2-digit', month:'2-digit', year:'numeric' }).format(now);
    const longDate = new Intl.DateTimeFormat(undefined, { weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(now);

    const clock = $('#clock'); if (clock) clock.textContent = timeStr;
    const date = $('#date'); if (date) date.textContent = dateStr;
    const qc = $('#quickClock'); if (qc) qc.textContent = timeStr;
    const qd = $('#quickDate'); if (qd) qd.textContent = longDate;
    const lc = $('#lockClock'); if (lc) lc.textContent = timeStr;
    const ld = $('#lockDate'); if (ld) ld.textContent = longDate;
  }

  /* ========== 自定义对话框 ========== */
  function showInputDialog({ title, desc = '', value = '', confirmText = '确定', onConfirm }) {
    const mask = $('#inputModal');
    if (!mask) return;
    $('#inputModalTitle').textContent = title;
    const descEl = $('#inputModalDesc');
    if (descEl) { descEl.textContent = desc; descEl.hidden = !desc; }
    const input = $('#inputModalField');
    input.value = value;
    $('#inputModalOk').textContent = confirmText;
    mask.hidden = false;
    modalState = { type:'input', onConfirm, input, mask };
    setTimeout(() => { try { input.focus(); input.select(); } catch (_) {} }, 20);
  }

  function showConfirmDialog({ title, desc = '', confirmText = '确定', onConfirm }) {
    const mask = $('#inputModal');
    if (!mask) return;
    $('#inputModalTitle').textContent = title;
    const descEl = $('#inputModalDesc');
    if (descEl) { descEl.textContent = desc; descEl.hidden = !desc; }
    const input = $('#inputModalField');
    input.hidden = true;
    $('#inputModalOk').textContent = confirmText;
    mask.hidden = false;
    modalState = { type:'confirm', onConfirm, mask, input };
    setTimeout(() => { try { $('#inputModalOk')?.focus(); } catch (_) {} }, 20);
  }

  function closeInputDialog(confirmed) {
    const mask = $('#inputModal');
    if (!mask) return;
    const state = modalState;
    const input = $('#inputModalField');
    mask.hidden = true;
    if (input) input.hidden = false;
    modalState = null;
    if (!state) return;
    if (!confirmed) return;
    if (state.type === 'input') {
      const value = String(input?.value || '').trim();
      if (!value) { toast('名称不能为空'); return; }
      state.onConfirm?.(value);
    } else if (state.type === 'confirm') {
      state.onConfirm?.();
    }
  }

  /* ========== 全局事件绑定 ========== */
  function bindGlobalEvents() {
    $$('[data-app]').forEach(button => {
      button.addEventListener('click', () => openApp(button.dataset.app));
    });

    $('#startButton')?.addEventListener('click', e => {
      e.stopPropagation();
      toggleStartMenu();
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
        e.preventDefault();
        closeStartMenu();
        $('#startButton')?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const first = $$('#startApps button').find(btn => !btn.hidden);
        if (first) first.focus();
      }
    });
    menu?.addEventListener('click', e => { if (e.target === menu) closeStartMenu(); });

    $('#desktopEmblem')?.addEventListener('click', e => {
      e.stopPropagation();
      toggleStartMenu();
    });
    $('#desktopEmblem')?.addEventListener('dblclick', e => {
      e.stopPropagation();
      openApp('about');
    });

    $('#lockButton')?.addEventListener('click', lockSession);
    $('#unlockButton')?.addEventListener('click', e => { e.stopPropagation(); unlockSession(); });
    $('#lockScreen')?.addEventListener('click', unlockSession);

    $('#tray')?.addEventListener('click', e => { e.stopPropagation(); toggleQuickPanel(); });
    $('#tray')?.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleQuickPanel(); }
    });

    $('#quickClose')?.addEventListener('click', closeQuickPanel);
    $('#quickThemeToggle')?.addEventListener('click', () => {
      applyTheme(!document.documentElement.classList.contains('light-mode'));
      renderQuickPanel();
    });
    $('#quickShowDesktop')?.addEventListener('click', () => { toggleShowDesktop(); closeQuickPanel(); });
    $('#quickDockToggle')?.addEventListener('click', () => {
      settingsState.dockMagnify = !settingsState.dockMagnify;
      saveSettings(); applySettings(); renderQuickPanel();
      toast('任务栏图标放大已' + (settingsState.dockMagnify ? '开启' : '关闭'));
    });
    $('#quickLock')?.addEventListener('click', () => { closeQuickPanel(); lockSession(); });

    $('#taskbarSpacer')?.addEventListener('dblclick', toggleShowDesktop);

    $('#inputModalOk')?.addEventListener('click', () => closeInputDialog(true));
    $('#inputModalCancel')?.addEventListener('click', () => closeInputDialog(false));
    $('#inputModalField')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); closeInputDialog(true); }
      if (e.key === 'Escape') { e.preventDefault(); closeInputDialog(false); }
    });
    $('#inputModal')?.addEventListener('click', e => {
      if (e.target === $('#inputModal')) closeInputDialog(false);
    });

    document.addEventListener('pointerdown', e => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (modalState) return;
      if (!t.closest('.context-menu')) hideContextMenu();
      if (!t.closest('#startMenu') && !t.closest('#startButton') && !t.closest('#desktopEmblem')) closeStartMenu();
      if (!t.closest('#quickPanel') && !t.closest('#tray')) closeQuickPanel();

      if (!t.closest('.desktop-item')) {
        $$('.desktop-item.selected').forEach(el => el.classList.remove('selected'));
      }
      if (!t.closest('.file-card') && openWindows.has('files')) {
        filesState.selectedId = null;
        const filesWin = openWindows.get('files');
        $$('.file-card.selected', filesWin).forEach(el => el.classList.remove('selected'));
      }
      if (
        !t.closest('.app-window') &&
        !t.closest('.taskbar') &&
        !t.closest('.start-menu') &&
        !t.closest('.quick-panel') &&
        !t.closest('.context-menu') &&
        !t.closest('#lockScreen') &&
        !t.closest('.desktop-emblem') &&
        !t.closest('.desktop-item')
      ) {
        updateActiveWindow(null);
      }
    });

    document.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (isLocked() || modalState) return;
      const target = e.target;
      if (!(target instanceof Element)) return;

      const field = target.closest('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]');
      if (field) { showContextMenu(e.clientX, e.clientY, buildEditMenu(field)); return; }

      const fileCard = target.closest('.file-card');
      if (fileCard) {
        const nodeId = fileCard.dataset.nodeId;
        filesState.selectedId = nodeId;
        showContextMenu(e.clientX, e.clientY, fileCardMenu(nodeId));
        return;
      }

      const desktopFile = target.closest('.desktop-item');
      if (desktopFile) {
        showContextMenu(e.clientX, e.clientY, desktopFileMenu(desktopFile.dataset.nodeId));
        return;
      }

      const emblem = target.closest('#desktopEmblem');
      if (emblem) {
        showContextMenu(e.clientX, e.clientY, [
          { label:'打开开始菜单', icon:'F', action: openStartMenu },
          { label:'更新日志 1.0.2', icon:'✦', action:() => openApp('changelog') },
          { label:'设置', icon:'⚙', action:() => openApp('settings') },
          { label:'关于 FHH OS', icon:'F', action:() => openApp('about') },
          { divider:true },
          { label:'隐藏桌面徽标', icon:'◌', action:() => {
              settingsState.showEmblem = false;
              saveSettings(); applySettings();
              toast('已隐藏桌面 FHH 徽标，可在设置中恢复');
            } }
        ]);
        return;
      }

      const taskApp = target.closest('.taskbar-app');
      if (taskApp) { showContextMenu(e.clientX, e.clientY, taskbarAppMenu(taskApp.dataset.task)); return; }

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

      const startApp = target.closest('#startMenu [data-app]');
      if (startApp) {
        const id = startApp.dataset.app;
        showContextMenu(e.clientX, e.clientY, [
          { label:`打开 ${names[id] || id}`, icon: symbols[id] || '▢', action:() => openApp(id) },
          { label:'锁定会话', icon:'⚿', action: lockSession }
        ]);
        return;
      }

      const tray = target.closest('#tray');
      if (tray) { showContextMenu(e.clientX, e.clientY, trayMenu()); return; }

      const taskbar = target.closest('.taskbar');
      if (taskbar) { showContextMenu(e.clientX, e.clientY, taskbarBlankMenu()); return; }

      showContextMenu(e.clientX, e.clientY, desktopMenu());
    });

    document.addEventListener('keydown', e => {
      if (modalState) {
        if (e.key === 'Escape') { e.preventDefault(); closeInputDialog(false); }
        return;
      }
      if (isLocked()) {
        if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
          e.preventDefault(); unlockSession();
        }
        return;
      }

      if (e.key === 'Escape') {
        hideContextMenu();
        closeQuickPanel();
        if (menu?.classList.contains('open')) closeStartMenu();
      }

      const isMeta = e.key === 'Meta' || e.key === 'OS';
      if (isMeta) { metaDown = true; e.preventDefault(); return; }
      if (metaDown) metaDown = false;

      if (e.ctrlKey && e.key === 'Escape') {
        e.preventDefault();
        toggleStartMenu();
        return;
      }

      if (isTypingTarget(e.target)) return;

      const key = (e.key || '').toLowerCase();
      if (e.ctrlKey && e.altKey && key === 't') { e.preventDefault(); openApp('terminal'); return; }
      if (e.ctrlKey && e.altKey && key === 'n') { e.preventDefault(); openApp('notes'); return; }
      if (e.ctrlKey && e.altKey && key === 'c') { e.preventDefault(); openApp('calc'); return; }
      if (e.ctrlKey && e.altKey && key === 'f') { e.preventDefault(); openApp('files'); return; }
      if (e.ctrlKey && e.altKey && key === 'b') { e.preventDefault(); openApp('browser'); return; }
      if (e.ctrlKey && e.shiftKey && key === 'd') { e.preventDefault(); toggleShowDesktop(); return; }
      if (e.ctrlKey && e.shiftKey && key === 'w') {
        e.preventDefault();
        if (activeWindowId) closeApp(activeWindowId);
        else toast('没有活动窗口');
        return;
      }
      if (e.ctrlKey && e.shiftKey && key === 'm') {
        e.preventDefault();
        if (activeWindowId) minimizeApp(activeWindowId);
        else toast('没有活动窗口');
        return;
      }
      if (e.ctrlKey && !e.altKey && !e.shiftKey && key === 'l') {
        e.preventDefault();
        lockSession();
        return;
      }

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
        if (mapped) {
          e.preventDefault();
          appKeyHandlers.get('calc')(mapped);
          return;
        }
      }
    });

    document.addEventListener('keyup', e => {
      if (isLocked() || modalState) return;
      if (e.key === 'Meta' || e.key === 'OS') {
        if (metaDown) { metaDown = false; e.preventDefault(); toggleStartMenu(); }
      }
    });

    window.addEventListener('blur', () => { metaDown = false; hideContextMenu(); });
    window.addEventListener('resize', () => hideContextMenu());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) updateClock(); });
  }

  /* ========== 初始化 ========== */
  loadSettings();
  loadVFS();
  initTaskbarButtons();
  bindTaskbarMagnify();
  bindGlobalEvents();

  try {
    if (localStorage.getItem('fhh-os-theme') === 'light') {
      document.documentElement.classList.add('light-mode');
    }
  } catch (_) {}

  try {
    const savedWall = JSON.parse(localStorage.getItem(WALLPAPER_KEY) || 'null');
    if (savedWall) {
      if (savedWall.type === 'preset') applyWallpaper(WALLPAPER_PRESETS[savedWall.value] || '');
      else if (savedWall.type === 'custom' && savedWall.value) applyWallpaper(`url("${savedWall.value}")`);
    }
  } catch (_) {}

  applySettings();
  renderDesktopItems();

  const buildVersion = $('#buildVersion');
  if (buildVersion) buildVersion.textContent = window.fhhDesktop?.version || '1.0.2';

  updateClock();
  setInterval(updateClock, 30000);
  renderQuickPanel();

  try {
    if (!localStorage.getItem(CHANGELOG_KEY)) {
      setTimeout(() => {
        if (!openWindows.size && !isLocked() && !modalState) openApp('changelog');
      }, 500);
    }
  } catch (_) {}
})();