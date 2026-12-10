/**
 * 游戏导航浮层：每个游戏页面右上角渲染 "🎲 NEXT GAME" 按钮
 * 点击后跳到另一个游戏（优先本会话未玩过的，形成游戏间闭环，提升访问深度）
 *
 * 依赖：/reviews/games.json（游戏清单，唯一登记入口）
 * 注入方式：各游戏 HTML 的 </body> 前加
 *   <script src="/reviews/game-nav.js" defer></script>
 */
(function () {
  'use strict';

  var BAG_KEY = 'gameNavBag';
  var MANIFEST_URL = '/reviews/games.json';

  // ---------- 工具 ----------
  function storageGet(key) {
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { sessionStorage.setItem(key, value); } catch (e) { /* 隐私模式忽略 */ }
  }
  function normalizePath(p) {
    p = String(p).split('?')[0].split('#')[0];
    if (p.length > 1 && p.charAt(p.length - 1) === '/') p = p.slice(0, -1);
    if (p.slice(-11) === '/index.html') p = p.slice(0, -10);
    if (p.slice(-5) === '.html') p = p.slice(0, -5);
    return p;
  }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // ---------- 选下一个游戏（优先未玩过的） ----------
  function pickNext(games, currentPath) {
    var current = normalizePath(currentPath);
    var others = games.filter(function (g) { return normalizePath(g.path) !== current; });
    if (!others.length) return null;

    var validPaths = others.map(function (g) { return normalizePath(g.path); });

    // 会话内"摸奖袋"：优先从没玩过的游戏里选
    var bag = [];
    try { bag = JSON.parse(storageGet(BAG_KEY) || '[]'); } catch (e) { bag = []; }
    if (!Array.isArray(bag)) bag = [];
    bag = bag.filter(function (p) { return validPaths.indexOf(p) !== -1; });
    if (!bag.length) bag = shuffle(validPaths.slice());

    var nextPath = bag.shift();
    storageSet(BAG_KEY, JSON.stringify(bag));

    var match = null;
    for (var i = 0; i < others.length; i++) {
      if (normalizePath(others[i].path) === nextPath) { match = others[i]; break; }
    }
    return match || others[Math.floor(Math.random() * others.length)];
  }

  // ---------- 渲染按钮 ----------
  function render(games) {
    if (document.getElementById('game-nav-next')) return;

    var button = document.createElement('button');
    button.id = 'game-nav-next';
    button.type = 'button';
    button.innerHTML = '&#127922; NEXT GAME';
    button.title = 'Play a different game';

    var s = button.style;
    s.position = 'fixed';
    s.top = '10px';
    s.right = '10px';
    s.zIndex = '2147483647';
    s.padding = '9px 16px';
    s.border = '1px solid rgba(255,255,255,0.25)';
    s.borderRadius = '999px';
    s.background = 'rgba(15,23,42,0.82)';
    s.color = '#fff';
    s.font = '700 12px/1 "Segoe UI",system-ui,-apple-system,sans-serif';
    s.letterSpacing = '1.5px';
    s.cursor = 'pointer';
    s.outline = 'none';
    s.backdropFilter = 'blur(6px)';
    s.webkitBackdropFilter = 'blur(6px)';
    s.boxShadow = '0 4px 16px rgba(0,0,0,0.35)';
    s.opacity = '0.55';
    s.transition = 'opacity .2s ease, transform .15s ease';
    s.touchAction = 'manipulation';
    s.pointerEvents = 'auto';
    s.userSelect = 'none';
    s.webkitUserSelect = 'none';

    button.addEventListener('mouseenter', function () { s.opacity = '1'; });
    button.addEventListener('mouseleave', function () { s.opacity = '0.55'; });
    button.addEventListener('focus', function () { s.opacity = '1'; });
    button.addEventListener('blur', function () { s.opacity = '0.55'; });

    // 阻断事件冒泡，避免点击按钮时触发游戏的跳跃/发射等全屏操作
    ['pointerdown', 'mousedown', 'touchstart', 'touchend', 'click'].forEach(function (ev) {
      button.addEventListener(ev, function (e) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }, { passive: false });
    });

    button.addEventListener('click', function () {
      var next = pickNext(games, location.pathname);
      if (next) window.location.href = next.path;
    });

    (document.body || document.documentElement).appendChild(button);
  }

  // ---------- 启动 ----------
  function boot() {
    if (!window.fetch) return;
    fetch(MANIFEST_URL)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (games) {
        if (Array.isArray(games) && games.length >= 2) render(games);
      })
      .catch(function () { /* 清单加载失败则不渲染，不影响游戏 */ });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
