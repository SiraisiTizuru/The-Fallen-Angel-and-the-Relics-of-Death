(function () {
  var box = document.getElementById('plainSwitch');
  var btn = document.getElementById('plainBtn');
  var tip = document.getElementById('plainTip');

  var UI = {
    sync: function () {
      var on = window.PLAIN && PLAIN.isEnabled();
      box.classList.toggle('flat-mode', !!on);
      UI.say(on ? '纯色模式：贴图已移除，管线保留' : 'PBR 模式：原始贴图');
    },
    say: function (msg) {
      tip.textContent = msg;
      tip.classList.add('show');
      clearTimeout(UI._t);
      UI._t = setTimeout(function () { tip.classList.remove('show'); }, 2200);
    }
  };
  window.__PLAIN_UI = UI;

  btn.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (window.PLAIN) PLAIN.toggle();
    else UI.say('开关未加载');
  });

  // 键盘 M 也能切
  window.addEventListener('keydown', function (e) {
    if (e.target && /input|textarea/i.test(e.target.tagName)) return;
    if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (window.PLAIN) PLAIN.toggle();
    }
  });

  // 等世界建起来再同步一次状态
  setTimeout(UI.sync, 1200);
  UI.sync();
})();
