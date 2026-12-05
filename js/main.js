/* ==========================================================================
   Kattabek — terminal behaviours
     1. theme + CRT toggles (remembered per browser)
     2. a short typed intro on the home page
     3. the live prompt: real commands, history, tab-completion

   Everything here is progressive enhancement. With JavaScript off the site
   is still a complete, readable, crawlable set of pages.
   ========================================================================== */

(function () {
  'use strict';

  var root = document.documentElement;

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- 1. toggles ------------------------------------------------------- */

  function syncTools() {
    var themeBtn = document.querySelector('[data-toggle="theme"]');
    var crtBtn = document.querySelector('[data-toggle="crt"]');
    if (themeBtn) {
      var green = root.dataset.theme === 'green';
      themeBtn.textContent = green ? 'green' : 'amber';
      themeBtn.setAttribute('aria-label', 'Phosphor colour: ' + (green ? 'green' : 'amber') + '. Click to switch.');
    }
    if (crtBtn) {
      crtBtn.setAttribute('aria-pressed', root.dataset.crt === 'on' ? 'true' : 'false');
    }
  }

  function setTheme(name) {
    root.dataset.theme = name === 'green' ? 'green' : 'amber';
    store.set('kb2:theme', root.dataset.theme);
    syncTools();
    return 'phosphor set to ' + root.dataset.theme + '.';
  }

  function setCrt(on) {
    root.dataset.crt = on ? 'on' : 'off';
    store.set('kb2:crt', root.dataset.crt);
    syncTools();
    return 'scanlines ' + (on ? 'on' : 'off') + '.';
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-toggle]');
    if (!btn) return;
    if (btn.dataset.toggle === 'theme') setTheme(root.dataset.theme === 'green' ? 'amber' : 'green');
    if (btn.dataset.toggle === 'crt') setCrt(root.dataset.crt !== 'on');
  });

  syncTools();

  /* --- 2. typed intro --------------------------------------------------- */
  /* Types only the command lines, then reveals their output. Runs once per
     browser tab, skips on any keypress or click, and never runs for people
     who have asked for reduced motion. */

  function typeIntro() {
    var lines = Array.prototype.slice.call(document.querySelectorAll('[data-type]'));
    if (!lines.length) return;

    var seen = false;
    try { seen = sessionStorage.getItem('kb:typed') === '1'; } catch (e) { /* ignore */ }
    if (seen || reduced) return;

    var cancelled = false;
    var pending = lines.map(function (el) {
      var block = el.closest('.blk');
      var out = block ? block.querySelector('.blk__out') : null;
      var text = el.textContent;
      el.textContent = '';
      if (out) out.style.visibility = 'hidden';
      return { el: el, out: out, text: text };
    });

    function finish() {
      if (cancelled) return;
      cancelled = true;
      pending.forEach(function (p) {
        p.el.textContent = p.text;
        if (p.out) p.out.style.visibility = '';
      });
      try { sessionStorage.setItem('kb:typed', '1'); } catch (e) { /* ignore */ }
      window.removeEventListener('keydown', finish);
      window.removeEventListener('pointerdown', finish);
    }

    window.addEventListener('keydown', finish);
    window.addEventListener('pointerdown', finish);

    var i = 0;
    function nextLine() {
      if (cancelled) return;
      if (i >= pending.length) { finish(); return; }
      var p = pending[i];
      var c = 0;
      (function tick() {
        if (cancelled) return;
        p.el.textContent = p.text.slice(0, ++c);
        if (c < p.text.length) {
          setTimeout(tick, 26);
        } else {
          if (p.out) p.out.style.visibility = '';
          i++;
          setTimeout(nextLine, 190);
        }
      })();
    }
    setTimeout(nextLine, 160);
  }

  typeIntro();

  /* --- 2b. the mailbox on the home page ---------------------------------- */
  /* Three highlights, laid out like a mail client. Each one is marked N until
     you open it, so there's a small reason to click all three. The "last
     login" line is your previous visit, kept only in your own browser. */

  function initMail() {
    var list = document.querySelector('.mail__list');
    if (!list) return null;

    var items = Array.prototype.slice.call(list.querySelectorAll('li[data-msg]'));
    var read = [];
    try { read = JSON.parse(localStorage.getItem('kb2:read') || '[]'); } catch (e) { read = []; }

    function paint() {
      var unread = 0;
      items.forEach(function (li) {
        var isRead = read.indexOf(li.dataset.msg) > -1;
        li.classList.toggle('is-read', isRead);
        if (!isRead) unread++;
      });
      var count = document.getElementById('mail-count');
      if (count) {
        count.textContent = unread
          ? 'You have ' + unread + ' new message' + (unread === 1 ? '' : 's') + '.'
          : 'No new messages. You read all of them, respect.';
      }
    }

    function markRead(id) {
      if (read.indexOf(id) === -1) read.push(id);
      store.set('kb2:read', JSON.stringify(read));
      paint();
    }

    items.forEach(function (li) {
      var a = li.querySelector('a');
      if (a) a.addEventListener('click', function () { markRead(li.dataset.msg); });
    });

    /* one "last login" per session, so a reload doesn't say "a second ago" */
    var login = document.getElementById('mail-login');
    if (login) {
      var line = null;
      try {
        line = sessionStorage.getItem('kb2:login');
        if (line === null) {
          var last = localStorage.getItem('kb2:lastvisit');
          line = last
            ? 'Last login: ' + new Date(last).toLocaleString('en-GB', {
                weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
              })
            : 'First login. Welcome.';
          sessionStorage.setItem('kb2:login', line);
          localStorage.setItem('kb2:lastvisit', new Date().toISOString());
        }
      } catch (e) { line = 'Welcome.'; }
      login.textContent = line;
    }

    paint();

    return {
      count: items.length,
      open: function (n) {
        var li = items[n - 1];
        if (!li) return false;
        markRead(li.dataset.msg);
        location.href = li.querySelector('a').getAttribute('href');
        return true;
      },
      scrollTo: function () {
        var box = document.getElementById('mail');
        if (box) box.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
      }
    };
  }

  var mailbox = initMail();

  /* Landing on page.html#something: the smooth-scroll animation aims at where
     the target was before the web font swapped in, the text above reflows, and
     the target ends up off screen. Re-align instantly once fonts and the page
     are ready, unless the visitor has already started scrolling themselves. */
  if (location.hash.length > 1) {
    var touched = false;
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
      window.addEventListener(ev, function () { touched = true; }, { once: true, passive: true });
    });
    var realign = function () {
      if (touched) return;
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(realign);
    window.addEventListener('load', realign);
  }

  /* --- 3. the live prompt ----------------------------------------------- */

  var form = document.querySelector('.prompt');
  var input = document.querySelector('.prompt__input');
  var stream = document.querySelector('.stream');
  if (!form || !input || !stream) return;

  /* The pages the shell knows how to open. */
  var PAGES = {
    home:     { path: 'index.html',    blurb: 'back to the start' },
    about:    { path: 'about.html',    blurb: 'the long version' },
    projects: { path: 'projects.html', blurb: 'things I have built' },
    writing:  { path: 'writing.html',  blurb: 'essays and notes' },
    now:      { path: 'now.html',      blurb: 'what I am doing right now' }
  };

  /* Contact links are read out of the footer, so the markup stays the one
     place you edit them. */
  function contactLinks() {
    return Array.prototype.slice.call(document.querySelectorAll('#links a'));
  }

  var prefix = location.pathname.indexOf('/writing/') > -1 ? '../' : '';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function print(node) {
    stream.appendChild(node);
    node.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }

  function say(text, kind) {
    print(el('p', 'out' + (kind ? ' out--' + kind : ''), text));
  }

  function sayList(rows) {
    var ul = el('ul', 'dir');
    rows.forEach(function (row) {
      var li = el('li');
      var a = el('a', null, row.label);
      a.href = row.href;
      /* Off-site links open in a new tab, same as the ones in the markup. */
      if (a.protocol.indexOf('http') === 0 && a.host !== location.host) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      li.appendChild(a);
      li.appendChild(el('span', null, row.note));
      ul.appendChild(li);
    });
    print(ul);
  }

  function go(page) {
    var target = PAGES[page];
    say('opening ' + page + '/ ...', 'dim');
    setTimeout(function () { location.href = prefix + target.path; }, 260);
  }

  var LOGO = [
    '    ┌───────────────────┐',
    '    │                   │',
    '    │   > kattabek_     │',
    '    │                   │',
    '    └───┬───────────┬───┘',
    '        └───────────┘'
  ].join('\n');

  var COMMANDS = {
    help: function () {
      say('available commands:');
      sayList([
        { label: 'about',    href: prefix + 'about.html',    note: 'the long version' },
        { label: 'projects', href: prefix + 'projects.html', note: 'things I have built' },
        { label: 'writing',  href: prefix + 'writing.html',  note: 'essays and notes' },
        { label: 'now',      href: prefix + 'now.html',      note: 'what I am up to' },
        { label: 'home',     href: prefix + 'index.html',    note: 'back to the start' }
      ]);
      say('also: mail, book, paper, whoami, contact, ls, theme, crt, date, neofetch, clear', 'dim');
      say('tab completes, up/down walks your history. a few commands are not listed.', 'dim');
    },

    ls: function () {
      sayList(Object.keys(PAGES).filter(function (k) { return k !== 'home'; }).map(function (k) {
        return { label: k + '/', href: prefix + PAGES[k].path, note: PAGES[k].blurb };
      }));
    },

    whoami: function () {
      say('kattabek norbaev');
      say('co-founder & lead engineer @ tomaris.ai, cto @ oqoo.ai, teaching sat @ satashkent.', 'dim');
      say('first author of uzblimp (arxiv). gap year in tashkent. type `about` for the rest.', 'dim');
    },

    contact: function () {
      var links = contactLinks();
      if (!links.length) { say('no contact links found in the footer.', 'dim'); return; }
      sayList(links.map(function (a) {
        return { label: a.textContent.trim(), href: a.href, note: '' };
      }));
    },

    theme: function (arg) {
      if (arg === 'amber' || arg === 'green') { say(setTheme(arg)); return; }
      say(setTheme(root.dataset.theme === 'green' ? 'amber' : 'green'));
    },

    crt: function (arg) {
      if (arg === 'on' || arg === 'off') { say(setCrt(arg === 'on')); return; }
      say(setCrt(root.dataset.crt !== 'on'));
    },

    clear: function () { stream.replaceChildren(); },

    date: function () { say(new Date().toString()); },

    pwd: function () { say('/home/kattabek' + location.pathname.replace(/\.html$/, '').replace(/\/index$/, '')); },

    uname: function () { say('kattabek-web 1.0.0 plain-html x86_64 GNU/Curiosity'); },

    echo: function (arg, rest) { say(rest || ''); },

    neofetch: function () {
      print(el('pre', null, LOGO));
      say('host: cs-ai', 'dim');
      say('location: tashkent, uzbekistan', 'dim');
      say('shell: plain html, css and one js file', 'dim');
      say('uptime: since ' + (document.body.dataset.since || '2026'), 'dim');
      say('packages: 0 (no framework, no build step, no trackers)', 'dim');
    },

    book: function () {
      say('fifteen minutes, whenever suits you:');
      sayList([
        { label: 'cal.com', href: 'https://cal.com/kattabek-norbaev/15min', note: 'intro, a role, a project, funding' }
      ]);
    },

    paper: function () {
      say('UzBLiMP: A Benchmark of Linguistic Minimal Pairs for Uzbek in Three Alphabets');
      say('kattabek norbaev, javohir matniyozov · arXiv 2612.01807 · 2026', 'dim');
      sayList([
        { label: 'arxiv', href: 'https://arxiv.org/abs/2612.01807', note: 'the paper' },
        { label: 'code', href: 'https://github.com/kattabeknorbaev/uzblimp', note: 'code and data' }
      ]);
    },

    mail: function () {
      if (!mailbox) {
        say('the mailbox is on the home page.', 'dim');
        go('home');
        return;
      }
      mailbox.scrollTo();
      say('scrolled up to it. type 1, 2 or 3 to open one.', 'dim');
    },

    /* --- easter eggs --- */

    hello: function (arg) {
      if (arg === 'friend') {
        say('hello, friend.');
        say('(mr. robot, s01e01 - still the best cold open on television)', 'dim');
        return;
      }
      say('hello. type `help` if you are lost.');
    },

    arch: function () { say('no. i run linux, but not arch. i have things to ship.'); },

    football: function () {
      say('side midfielder, presidential school samarkand.');
      say('team leader, three interschool titles. still play whenever there are enough of us.', 'dim');
    },

    interstellar: function () { say('favourite film. the docking scene. every single time.'); },

    cs2: function () { say('my rank is not a public API. try `book` instead.'); },

    weather: function () {
      say('ideal: rain, cloud, low light, just enough wind to notice.');
      say('everything gets done in that.', 'dim');
    },

    play: function () {
      say('wrapped 2026: 18,046 minutes. top genre pop rap.');
      sayList([
        { label: '1', href: 'https://open.spotify.com/search/Fever', note: 'fever' },
        { label: '2', href: 'https://open.spotify.com/search/We%20Are%20The%20People', note: 'we are the people' },
        { label: '3', href: 'https://open.spotify.com/search/Let%20Down%20%2B%20Choir', note: 'let down + choir' },
        { label: '4', href: 'https://open.spotify.com/search/Phantom', note: 'phantom' },
        { label: '5', href: 'https://open.spotify.com/search/Sailor%20Song', note: 'sailor song' }
      ]);
      say('top artists: esdeekid, elliot sutton, buckshot, udiennx, empire of the sun.', 'dim');
    },


    sudo: function () { say('nice try. this machine has exactly one user.', 'err'); },

    exit: function () { say('there is no exit. that is rather the point.', 'dim'); },

    coffee: function () { say('brewing... error 418: this terminal is a teapot.', 'err'); }
  };

  /* Aliases that all mean "go somewhere". */
  Object.keys(PAGES).forEach(function (page) {
    COMMANDS[page] = function () { go(page); };
  });
  COMMANDS.cd = COMMANDS.open = function (arg) {
    var name = (arg || '').replace(/\/$/, '');
    if (PAGES[name]) { go(name); return; }
    if (!name || name === '~' || name === '/') { go('home'); return; }
    say('cd: no such directory: ' + name, 'err');
  };
  COMMANDS.cat = function (arg) {
    var name = (arg || '').replace(/\.(md|txt)$/, '');
    if (PAGES[name]) { go(name); return; }
    say('cat: ' + (arg || '') + ': no such file. try `ls`.', 'err');
  };
  COMMANDS.man = COMMANDS['?'] = COMMANDS.help;
  COMMANDS.dir = COMMANDS.ls;
  COMMANDS.email = COMMANDS.links = COMMANDS.social = COMMANDS.contact;
  COMMANDS.cls = COMMANDS.clear;
  COMMANDS.quit = COMMANDS.exit;
  COMMANDS.cal = COMMANDS.meet = COMMANDS.call = COMMANDS.schedule = COMMANDS.book;
  COMMANDS.hi = COMMANDS.hey = COMMANDS.hello;
  COMMANDS.music = COMMANDS.song = COMMANDS.wrapped = COMMANDS.spotify = COMMANDS.play;
  COMMANDS.arxiv = COMMANDS.uzblimp = COMMANDS.research = COMMANDS.paper;
  COMMANDS.inbox = COMMANDS.mail;
  ['1', '2', '3'].forEach(function (n) {
    COMMANDS[n] = function () {
      if (mailbox && mailbox.open(Number(n))) { say('opening message ' + n + ' ...', 'dim'); return; }
      say('no message ' + n + ' here. the mailbox is on the home page, type `home`.', 'err');
    };
  });

  var NAMES = Object.keys(COMMANDS).sort();

  /* --- running a line --------------------------------------------------- */

  var history = [];
  var cursor = -1;

  function run(line) {
    var trimmed = line.trim();

    var echo = el('p', 'echo');
    echo.appendChild(el('span', 'sig', '$'));
    echo.appendChild(document.createTextNode(' '));
    echo.appendChild(el('b', null, trimmed));
    print(echo);

    if (!trimmed) return;

    var parts = trimmed.split(/\s+/);
    var name = parts[0].toLowerCase();
    var arg = (parts[1] || '').toLowerCase();
    var rest = trimmed.slice(parts[0].length).trim();

    if (COMMANDS[name]) {
      COMMANDS[name](arg, rest);
    } else {
      say('command not found: ' + name, 'err');
      say('type `help` to see what this shell knows.', 'dim');
    }
  }

  function submitLine() {
    var line = input.value;
    if (line.trim()) {
      history.push(line.trim());
      cursor = history.length;
    }
    input.value = '';
    run(line);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    submitLine();
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      /* Don't rely on the form's implicit submission - some browsers skip it
         when there's no submit button. */
      e.preventDefault();
      submitLine();
    } else if (e.key === 'ArrowUp') {
      if (!history.length) return;
      e.preventDefault();
      cursor = Math.max(0, cursor - 1);
      input.value = history[cursor];
    } else if (e.key === 'ArrowDown') {
      if (!history.length) return;
      e.preventDefault();
      cursor = Math.min(history.length, cursor + 1);
      input.value = history[cursor] || '';
    } else if (e.key === 'Tab') {
      var stub = input.value.trim().toLowerCase();
      if (!stub || stub.indexOf(' ') > -1) return;
      var hits = NAMES.filter(function (n) { return n.indexOf(stub) === 0; });
      e.preventDefault();
      if (hits.length === 1) {
        input.value = hits[0];
      } else if (hits.length > 1) {
        say(hits.join('   '), 'dim');
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      stream.replaceChildren();
    }
  });

  /* Start typing anywhere on the page and the prompt takes over. */
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.activeElement === input) return;
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === '/' || (e.key.length === 1 && /\S/.test(e.key))) {
      input.focus();
      if (e.key === '/') e.preventDefault();
    }
  });

  /* Clicking the empty space below the content focuses the prompt too. */
  var shell = document.querySelector('.shell');
  if (shell) {
    shell.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      input.focus();
    });
  }
})();
