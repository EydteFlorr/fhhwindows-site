/* FHHWindows public website — browser-only interactions. No server or external API required. */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const translations = {
    en: {
      announcement:'FHH LABS / PUBLIC PREVIEW 01 IS NOW OPEN',announcementLink:'Explore the lab',navProducts:'Products',navLab:'FHH Lab',navDownloads:'Downloads',navCompany:'Company',navUpdates:'Updates',navTry:'Try a demo',heroEyebrow:'INDEPENDENT SOFTWARE COMPANY · SHANGHAI',heroTitle:'Software should feel<br><em>considered.</em>',heroLead:'We build useful software, explore new operating system ideas, and make technology feel a little more human.',exploreProducts:'Explore our work',openLab:'Open FHH Lab',basedIn:'BASED IN',focus:'OUR FOCUS',focusValue:'Software · Systems · Tools',status:'CURRENT STATUS',building:'Building in public',productsTitle:'A small portfolio.<br><em>A wide field of view.</em>',downloadsTitle:'Meet your new desktop.<br><em>Built by FHHWindows.</em>',downloadsLead:'Download FHH OS Desktop for Windows. The desktop environment brings the built-in FHH tools together in one application.',downloadInDev:'IN DEVELOPMENT',downloadOsText:'A focused Windows productivity workspace with a daily overview, local search across tasks, notes and files, focus sessions, task planning and a unified control center.',comingSoon:'Coming soon',releaseNotes:'GitHub Releases',notesComing:'Included in FHH OS Desktop',calcComing:'Not a separate product',terminalComing:'Not a separate product',downloadFootnote:'Installer and portable builds are published through GitHub Releases. Download links become available after the first public release is published.',productsLead:'We work across the layers of computing — from everyday utilities to the interface between people and machines.',concept:'CONCEPT',preview:'EARLY PREVIEW',research:'RESEARCH',osDescription:'A desktop environment concept exploring calm workflows, useful defaults, and a more coherent computing experience.',experienceDemo:'Experience the demo',notesDescription:'A lightweight planning space to capture priorities, track progress and finish meaningful work.',tryInBrowser:'Try in browser',toolsDescription:'A calm focus timer for deep work and intentional breaks, built into the desktop workspace.',openToolbox:'Open the toolbox',labTitle:'The lab is <em>open.</em>',labLead:'Not a product tour. A place to click around, test ideas, and see what we’re exploring. These demos run locally in your browser.',desktopSubtitle:'A tiny operating system concept',notesSubtitle:'A lightweight writing pad',calcSubtitle:'A clean everyday calculator',terminalSubtitle:'A safe command-line sandbox',demoNotice:'EXPERIMENTAL SOFTWARE · NO INSTALLATION REQUIRED',labFootnote:'These are experimental previews, not released products. Your notes stay in your browser. Terminal commands are simulated and cannot access your device.',companyTitle:'Built with curiosity.<br><em>Grounded in craft.</em>',companyStatement:'FHHWindows is an independent software and systems studio based in Shanghai. We believe good technology is not just powerful — it should be understandable, dependable, and quietly delightful to use.',factOne:'Small teams, clear thinking',factOneText:'We value focused work over unnecessary complexity.',factTwo:'Open experiments',factTwoText:'We share early ideas and learn from real use.',factThree:'Useful by design',factThreeText:'Every detail should earn its place.',updatesTitle:'Notes from<br><em>the workbench.</em>',updateTitle:'FHH Lab opens its doors',updateText:'The first public preview is live. Explore a desktop concept, try a few utilities, and tell us what deserves to exist next.',visitLab:'Visit the lab',contactTitle:'Have a good<br><em>question?</em>',contactLead:'Ideas, feedback, collaboration, or a bug you spotted in the lab — we’d like to hear about it.',emailNote:'Contact FHHWindows by email.',footerLine:'Independent software & systems · Shanghai, China'
    },
    zh: {
      announcement:'FHH 实验室 / 第一版公开预览现已开放',announcementLink:'进入实验室',navProducts:'产品',navLab:'FHH 实验室',navDownloads:'下载中心',navCompany:'关于我们',navUpdates:'动态',navTry:'体验演示',heroEyebrow:'独立软件公司 · 中国上海',heroTitle:'让软件体验<br><em>更有分寸。</em>',heroLead:'我们打造实用软件，探索操作系统的新方向，让技术变得更自然、更贴近人的使用习惯。',exploreProducts:'探索我们的产品',openLab:'打开 FHH 实验室',basedIn:'公司所在地',focus:'关注领域',focusValue:'软件 · 系统 · 工具',status:'当前状态',building:'公开开发中',productsTitle:'产品不必繁多，<br><em>但值得认真打磨。</em>',downloadsTitle:'认识你的新桌面。<br><em>由 FHHWindows 打造。</em>',downloadsLead:'下载适用于 Windows 的 FHH OS Desktop。桌面环境将 FHH 内置工具整合在一个应用程序中。',downloadInDev:'开发中',downloadOsText:'面向 Windows 的生产力工作区，整合每日工作总览、本地任务与笔记搜索、专注计时、任务计划和统一控制中心。',comingSoon:'即将推出',releaseNotes:'GitHub Releases',notesComing:'已整合在 FHH OS Desktop 中',calcComing:'不作为独立产品发布',terminalComing:'不作为独立产品发布',downloadFootnote:'安装版和便携版通过 GitHub Releases 发布。首次公开版本发布后即可通过上方链接下载。',productsLead:'从日常工具到人与机器之间的交互界面，我们关注计算体验的不同层次。',concept:'概念产品',preview:'早期预览',research:'研究项目',osDescription:'一个桌面环境概念，探索更从容的工作流、合理的默认设置，以及更连贯的计算体验。',experienceDemo:'体验演示',notesDescription:'轻量任务规划空间，用来记录优先事项、追踪进度并完成真正重要的工作。',tryInBrowser:'在浏览器中试用',toolsDescription:'为深度工作和主动休息设计的专注计时器，直接集成在桌面工作区中。',openToolbox:'打开工具箱',labTitle:'实验室现已<em>开放。</em>',labLead:'这里不是产品宣传片，而是一个可以亲自操作、测试想法、了解我们正在探索什么的地方。所有演示都在你的浏览器本地运行。',desktopSubtitle:'一个迷你操作系统概念',notesSubtitle:'轻量文本编辑器',calcSubtitle:'简洁的日常计算器',terminalSubtitle:'安全的命令行模拟环境',demoNotice:'实验性软件 · 无需安装',labFootnote:'这些是实验预览，并非正式发布的产品。笔记保存在你的浏览器中。终端命令仅为模拟，不会访问你的设备。',companyTitle:'始于好奇心，<br><em>落于专业与细节。</em>',companyStatement:'FHHWindows 是一家位于上海的独立软件与系统工作室。我们相信，好的技术不应只有强大功能，还应当易于理解、值得信赖，并在细节中带来愉悦。',factOne:'小团队，清晰思考',factOneText:'专注解决问题，而不是制造不必要的复杂度。',factTwo:'开放式实验',factTwoText:'分享早期想法，从真实使用中持续学习。',factThree:'以实用为出发点',factThreeText:'每个细节都应该有存在的理由。',updatesTitle:'来自工作台的<br><em>最新记录。</em>',updateTitle:'FHH 实验室正式开放',updateText:'第一版公开预览现已上线。你可以体验桌面概念、试用几款工具，也欢迎告诉我们下一步值得做什么。',visitLab:'前往实验室',contactTitle:'有想法，<br><em>想聊聊吗？</em>',contactLead:'无论是想法、反馈、合作，还是你在实验室里发现的程序问题，我们都愿意听听。',emailNote:'通过电子邮件联系 FHHWindows。',footerLine:'独立软件与系统工作室 · 中国上海'
    }
  };
  let language = 'en';
  const languageButton = $('#languageToggle');
  function setLanguage(next) {
    language = next;
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
    $$('[data-i18n]').forEach(node => {
      const value = translations[next][node.dataset.i18n];
      if (value) node.innerHTML = value;
    });
    languageButton.textContent = next === 'en' ? '中文' : 'EN';
    try { localStorage.setItem('fhh-language', next); } catch (_) { /* storage may be disabled */ }
  }
  languageButton.addEventListener('click', () => setLanguage(language === 'en' ? 'zh' : 'en'));
  try { if (localStorage.getItem('fhh-language') === 'zh') setLanguage('zh'); } catch (_) {}

  // Mobile navigation.
  const mobileMenu = $('#mobileMenu');
  const mainNav = $('#mainNav');
  mobileMenu.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    mobileMenu.setAttribute('aria-expanded', String(open));
    mobileMenu.textContent = open ? '×' : '☰';
  });
  $$('#mainNav a').forEach(link => link.addEventListener('click', () => {
    mainNav.classList.remove('open'); mobileMenu.setAttribute('aria-expanded', 'false'); mobileMenu.textContent = '☰';
  }));
  $('#year').textContent = new Date().getFullYear();

  // Lab demo switcher.
  const demoNames = { desktop:'FHH DESKTOP / PREVIEW BUILD', notes:'FHH NOTES / LOCAL DRAFT', calculator:'FHH CALC / STANDARD', terminal:'FHH TERMINAL / SAFE SANDBOX' };
  const demoTabs = $$('.lab-tab');
  const demoViews = { desktop:$('#desktopDemo'), notes:$('#notesDemo'), calculator:$('#calculatorDemo'), terminal:$('.terminal-demo') };
  function showDemo(name) {
    demoTabs.forEach(tab => {
      const active = tab.dataset.demo === name;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    Object.entries(demoViews).forEach(([key, view]) => view.classList.toggle('hidden', key !== name));
    $('#demoTitle').textContent = demoNames[name];
  }
  demoTabs.forEach(tab => tab.addEventListener('click', () => showDemo(tab.dataset.demo)));

  // FHH Desktop: windows are illustrative browser panels, not operating-system windows.
  const desktopWindow = $('#desktopWindow');
  const desktopWindowTitle = $('#desktopWindowTitle');
  const desktopWindowContent = $('#desktopWindowContent');
  const startMenu = $('#startMenu');
  const desktopContent = {
    files: { title:'File explorer', html:'<div class="window-welcome-icon">▣</div><h3>Your workspace</h3><p>A sample folder view. This preview does not read files from your computer.</p><div class="file-list"><span>▤ &nbsp; Project brief.fhh</span><span>▧ &nbsp; Design references</span><span>▣ &nbsp; Shared workspace</span></div>' },
    notes: { title:'Quick notes', html:'<div class="window-welcome-icon">▤</div><h3>Keep a thought close.</h3><p>Open FHH Notes from the lab menu to write and keep a local draft in this browser.</p>' },
    about: { title:'About this build', html:'<div class="window-welcome-icon">F</div><h3>FHH OS · Preview 0.1.24</h3><p>A user-interface experiment by FHHWindows, Shanghai. This is a simulated desktop running inside a web page — not an installable operating system.</p>' }
  };
  function openDesktopWindow(name) {
    const item = desktopContent[name]; if (!item) return;
    desktopWindowTitle.textContent = item.title;
    desktopWindowContent.innerHTML = item.html;
    desktopWindow.classList.add('open'); startMenu.classList.remove('open');
  }
  $$('[data-open-window]').forEach(button => button.addEventListener('click', () => openDesktopWindow(button.dataset.openWindow)));
  $('#closeDesktopWindow').addEventListener('click', () => desktopWindow.classList.remove('open'));
  $('#startButton').addEventListener('click', () => startMenu.classList.toggle('open'));
  document.addEventListener('click', event => {
    if (!event.target.closest('#startButton') && !event.target.closest('#startMenu')) startMenu.classList.remove('open');
  });
  function updateClock() { $('#desktopClock').textContent = new Intl.DateTimeFormat(undefined, { hour:'2-digit', minute:'2-digit' }).format(new Date()); }
  updateClock(); window.setInterval(updateClock, 30000);

  // FHH Notes stores only this demo's text in local browser storage.
  const noteEditor = $('#noteEditor');
  const noteCount = $('#noteCount');
  try { noteEditor.value = localStorage.getItem('fhh-notes-draft') || ''; } catch (_) {}
  function updateNote() {
    noteCount.textContent = `${noteEditor.value.length} ${language === 'zh' ? '个字符' : 'characters'}`;
    try { localStorage.setItem('fhh-notes-draft', noteEditor.value); } catch (_) {}
  }
  noteEditor.addEventListener('input', updateNote);
  $('#clearNote').addEventListener('click', () => { noteEditor.value = ''; updateNote(); noteEditor.focus(); });
  updateNote();

  // Calculator: arithmetic is evaluated with explicit numeric operations, never eval().
  const calcDisplay = $('#calcDisplay');
  let calcCurrent = '0', calcStored = null, calcOperator = null, calcFresh = false;
  function renderCalc() { calcDisplay.textContent = calcCurrent.length > 13 ? Number(calcCurrent).toPrecision(8) : calcCurrent; }
  function calculate(a, b, op) {
    if (op === '+') return a + b;
    if (op === '−') return a - b;
    if (op === '×') return a * b;
    if (op === '÷') return b === 0 ? null : a / b;
    return b;
  }
  function calcPress(key) {
    if (/^\d$/.test(key)) {
      if (calcFresh || calcCurrent === '0') calcCurrent = key; else if (calcCurrent.length < 14) calcCurrent += key;
      calcFresh = false;
    } else if (key === '.') {
      if (calcFresh) { calcCurrent = '0.'; calcFresh = false; } else if (!calcCurrent.includes('.')) calcCurrent += '.';
    } else if (key === 'clear') { calcCurrent = '0'; calcStored = null; calcOperator = null; calcFresh = false; }
    else if (key === 'sign') { calcCurrent = String(Number(calcCurrent) * -1); }
    else if (key === 'percent') { calcCurrent = String(Number(calcCurrent) / 100); }
    else if (['+','−','×','÷'].includes(key)) {
      if (calcOperator && !calcFresh && calcStored !== null) {
        const result = calculate(calcStored, Number(calcCurrent), calcOperator);
        calcCurrent = result === null ? 'Error' : String(Number(result.toPrecision(10)));
      }
      calcStored = Number(calcCurrent); calcOperator = key; calcFresh = true;
    } else if (key === '=') {
      if (calcOperator && calcStored !== null) {
        const result = calculate(calcStored, Number(calcCurrent), calcOperator);
        calcCurrent = result === null ? 'Cannot divide by zero' : String(Number(result.toPrecision(10)));
        calcStored = null; calcOperator = null; calcFresh = true;
      }
    }
    renderCalc();
  }
  $$('.calc-grid button').forEach(button => button.addEventListener('click', () => calcPress(button.dataset.calc)));

  // Safe terminal simulator: deliberately supports a small fixed command allow-list.
  const terminalOutput = $('#terminalOutput');
  const terminalForm = $('#terminalForm');
  const terminalInput = $('#terminalInput');
  const terminalCommands = {
    help: () => ['Available commands:', '  help       Show this command list', '  about      About this preview', '  date       Show the current date', '  whoami     Show the demo user', '  ls         List sample workspace items', '  clear      Clear the terminal', '  echo TEXT  Print text back to you', '  status     Show simulated system status'],
    about: () => ['FHH Terminal 0.1.24', 'A safe, browser-only command-line interaction demo.'],
    date: () => [new Date().toString()],
    whoami: () => ['guest — public preview session'],
    ls: () => ['Applications/', 'Documents/', 'Readme.fhh', 'Workspace/'],
    status: () => ['FHH Core ............ ready', 'Workspace ........... active', 'Network ............. browser-managed', 'Device access ....... not available'],
    clear: () => '__CLEAR__'
  };
  function appendTerminalLine(text, className = '') {
    const p = document.createElement('p'); p.textContent = text; if (className) p.className = className; terminalOutput.appendChild(p);
  }
  terminalForm.addEventListener('submit', event => {
    event.preventDefault();
    const raw = terminalInput.value.trim(); if (!raw) return;
    appendTerminalLine(`guest@fhh:~$ ${raw}`);
    const [command, ...rest] = raw.split(/\s+/); const argument = rest.join(' ');
    if (command === 'clear') terminalOutput.innerHTML = '';
    else if (command === 'echo') appendTerminalLine(argument);
    else if (terminalCommands[command]) {
      const result = terminalCommands[command]();
      if (result === '__CLEAR__') terminalOutput.innerHTML = '';
      else result.forEach(line => appendTerminalLine(line));
    } else appendTerminalLine(`Command not found: ${command}. Type "help" for available commands.`);
    terminalInput.value = ''; terminalOutput.scrollTop = terminalOutput.scrollHeight;
  });

  // Keep demo controls usable when users return to the tab.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateClock(); });  // Hero artwork: subtle pointer parallax + reactive glow (progressive enhancement).
  const heroArt = $('.hero-art');
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');

  if (heroArt && !reduceMotion.matches && finePointer.matches) {
    let rafId = 0;
    let targetX = 0, targetY = 0, currentX = 0, currentY = 0;

    function applyHeroVars() {
      rafId = 0;
      heroArt.style.setProperty('--mx', currentX.toFixed(4));
      heroArt.style.setProperty('--my', currentY.toFixed(4));
      heroArt.style.setProperty('--hero-glow-x', `${(50 + currentX * 28).toFixed(2)}%`);
      heroArt.style.setProperty('--hero-glow-y', `${(50 + currentY * 28).toFixed(2)}%`);
    }

    function animateHeroVars() {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      applyHeroVars();
      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = requestAnimationFrame(animateHeroVars);
      }
    }

    function queueHeroVars() {
      if (!rafId) rafId = requestAnimationFrame(animateHeroVars);
    }

    heroArt.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const rect = heroArt.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
      queueHeroVars();
    });

    heroArt.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      queueHeroVars();
    });

    const heroCore = $('.hero-core', heroArt);
    if (heroCore) {
      heroCore.addEventListener('click', () => {
        heroCore.classList.remove('is-pulsing');
        void heroCore.offsetWidth;
        heroCore.classList.add('is-pulsing');
      });
      heroCore.addEventListener('animationend', event => {
        if (event.animationName === 'corePulse') {
          heroCore.classList.remove('is-pulsing');
        }
      });
    }
  }  // Scroll reveal for major sections (progressive enhancement).
  const revealTargets = $$('.section-heading, .product-card, .download-feature, .download-mini, .lab-layout, .company-right, .update-card, .contact-right');
  if (revealTargets.length && 'IntersectionObserver' in window && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    revealTargets.forEach(el => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(18px)';
      el.style.transition = 'opacity .7s ease, transform .7s cubic-bezier(.2,.7,.2,1)';
    });
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          el.style.opacity = '1';
          el.style.transform = 'none';
          revealObserver.unobserve(el);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    revealTargets.forEach(el => revealObserver.observe(el));
  }
})();


// FHHWindows 1.0.5: restrained reveal and pointer-light interactions.
(() => {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    const revealItems = document.querySelectorAll('.product-card, .download-feature, .included-suite, .section-heading');
    revealItems.forEach((item, index) => { item.classList.add('fhh-reveal'); item.style.setProperty('--reveal-delay', `${Math.min(index % 3, 2) * 70}ms`); });
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach(item => observer.observe(item));
  }
  const fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && !reduce) document.querySelectorAll('.product-card, .included-grid article').forEach(card => {
    card.addEventListener('pointermove', event => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--pointer-x', `${event.clientX - r.left}px`);
      card.style.setProperty('--pointer-y', `${event.clientY - r.top}px`);
    }, { passive: true });
  });
})();
