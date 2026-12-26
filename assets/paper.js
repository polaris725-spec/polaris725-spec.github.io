/* 논문 요약 페이지의 그림 두 장.
   그림 1: 초록에 나온 설계 개념 여덟 가지를 한 장면에 그리고, 네 단계로 강조를 바꾼다.
   그림 2: 논문의 의의. 지침 항목이 공간 계획 요소로 옮겨진 것을 작은 그림으로 보인다.
   장면은 키워드를 설명하려고 그린 것이며 논문이나 당선작의 도판이 아니다. */
(function () {
  'use strict';
  if (typeof Axo === 'undefined') { return; }

  var K = 0.8660254;
  function f(n) { return n.toFixed(1); }

  /* ---------- 공통 요소 ---------- */
  function tree(a, x, y, z, r) {
    var b = a.P(x, y, z), m = a.P(x, y, z + 2.4), c = a.P(x, y, z + 2.4 + r * 0.8);
    a.raw('<line class="trunk" x1="' + f(b[0]) + '" y1="' + f(b[1]) + '" x2="' + f(m[0]) + '" y2="' + f(m[1]) + '"/>');
    a.raw('<circle class="crown" cx="' + f(c[0]) + '" cy="' + f(c[1]) + '" r="' + f(r * a.S * 0.8) + '"/>');
  }
  function person(a, x, y, z, ring) {
    var g = a.P(x, y, z), h = a.P(x, y, z + 1.6);
    if (ring) {
      a.raw('<ellipse class="ring" cx="' + f(g[0]) + '" cy="' + f(g[1]) + '" rx="' + f(ring * a.S * 1.2247) + '" ry="' + f(ring * a.S * 0.7071) + '"/>');
    }
    a.raw('<line class="body" x1="' + f(g[0]) + '" y1="' + f(g[1]) + '" x2="' + f(h[0]) + '" y2="' + f(h[1]) + '"/>' +
      '<circle class="head" cx="' + f(h[0]) + '" cy="' + f(h[1]) + '" r="' + f(0.45 * a.S) + '"/>');
  }
  /* 벽이 트인 방과 움직이는 칸막이 */
  function flexRoom(a, x0, y0, x1, y1, h, xs, moving) {
    var i, x, d = 2.4;
    function panel(px, cls) { a.poly([[px, y0 + 1, 0.3], [px, y1 - 1, 0.3], [px, y1 - 1, h - 1], [px, y0 + 1, h - 1]], cls); }
    a.poly([[x0, y0, 0.3], [x1, y0, 0.3], [x1, y1, 0.3], [x0, y1, 0.3]], 'solid');
    a.line([x0, y0, 0.3], [x0, y0, h], 'post');
    a.line([x1, y0, 0.3], [x1, y0, h], 'post');
    a.line([x0, y1, 0.3], [x0, y1, h], 'post');
    for (i = 0; i < xs.length; i++) {
      x = xs[i];
      if (i === moving) {
        panel(x - d, 'ghost');
        panel(x + d, 'ghost');
        a.raw('<g class="mv slide" style="--dx:' + f(d * K * a.S) + 'px;--dy:' + f(d * 0.5 * a.S) + 'px">');
        panel(x, 'panel');
        a.raw('</g>');
      } else {
        panel(x, 'panel');
      }
    }
    a.line([x1, y1, 0.3], [x1, y1, h], 'post');
    a.poly([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], 'rim');
  }
  /* 신호를 내는 기둥 */
  function smartPole(a, x, y, h) {
    var b = a.P(x, y, 0), t = a.P(x, y, h);
    a.raw('<line class="post" x1="' + f(b[0]) + '" y1="' + f(b[1]) + '" x2="' + f(t[0]) + '" y2="' + f(t[1]) + '"/>');
    a.raw('<circle class="head" cx="' + f(t[0]) + '" cy="' + f(t[1]) + '" r="' + f(0.4 * a.S) + '"/>');
    [1.6, 2.8].forEach(function (r) {
      var R = r * a.S;
      a.raw('<path class="wave" d="M' + f(t[0] + R * 0.5) + ' ' + f(t[1] - R * 0.87) + 'A' + f(R) + ' ' + f(R) + ' 0 0 1 ' + f(t[0] + R * 0.5) + ' ' + f(t[1] + R * 0.87) + '"/>');
    });
  }

  /* ================================================================
     그림 1: 장면과 네 단계
     ================================================================ */
  (function () {
    var svg = document.getElementById('anim');
    if (!svg) { return; }

    var small = svg.getBoundingClientRect().width < 480;
    if (small) { svg.setAttribute('class', svg.getAttribute('class') + ' small'); }
    var titleEl = svg.querySelector('title');
    var titleText = titleEl ? titleEl.textContent : '';

    var a = Axo.make(4, 278, 150);
    function el(id, fn) { a.raw('<g class="el" data-el="' + id + '">'); fn(); a.raw('</g>'); }
    var i, j;

    /* 당선작 102점: 17 × 6 */
    a.raw('<g class="boards">');
    for (i = 0; i < 102; i++) {
      var bx = 101 + (i % 17) * 26, by = 142 + Math.floor(i / 17) * 26;
      a.raw('<rect class="board" x="' + bx + '" y="' + by + '" width="13" height="17"/>' +
        '<rect class="plate" x="' + (bx + 2.5) + '" y="' + (by + 2.5) + '" width="8" height="6"/>' +
        '<line class="rule" x1="' + (bx + 2.5) + '" y1="' + (by + 11.5) + '" x2="' + (bx + 10.5) + '" y2="' + (by + 11.5) + '"/>' +
        '<line class="rule" x1="' + (bx + 2.5) + '" y1="' + (by + 14) + '" x2="' + (bx + 8) + '" y2="' + (by + 14) + '"/>');
    }
    a.raw('</g>');

    a.raw('<g class="scene">');

    /* 땅 */
    a.box(0, 0, -1, 80, 56, 0, 'solid');

    /* 5 공용공간: 광장 */
    el('CS', function () {
      a.poly([[22, 24, 0], [58, 24, 0], [58, 46, 0], [22, 46, 0]], 'tile');
      for (i = 30.5; i < 58; i += 8.5) { a.line([i, 24, 0], [i, 46, 0], 'grid'); }
      for (i = 31.5; i < 46; i += 6.5) { a.line([22, i, 0], [58, i, 0], 'grid'); }
    });

    /* 1 녹색 인프라(땅): 공원 */
    el('GI', function () {
      a.poly([[3, 26, 0], [15, 26, 0], [15, 52, 0], [3, 52, 0]], 'tile');
    });

    /* 건물 두 채와 그 사이의 3 입체 동선 */
    a.box(6, 4, 0, 30, 18, 34, 'solid');
    a.bands(6, 4, 0, 30, 18, 34, 8);
    el('GI', function () {
      [[10, 7], [16, 7], [22, 7], [27, 8], [10, 13], [16, 14], [23, 14]].forEach(function (p) { tree(a, p[0], p[1], 34, 1.5); });
    });
    el('EC', function () {
      var d = 12;
      a.box(30, 9, 14, 46, 13, 16, 'solid');
      a.raw('<g class="mv walk" style="--dx:' + f(d * K * 4) + 'px;--dy:' + f(d * 0.5 * 4) + 'px">');
      person(a, 32, 10.2, 16, 0);
      a.raw('</g>');
      a.raw('<g class="mv walk back" style="--dx:' + f(d * K * 4) + 'px;--dy:' + f(d * 0.5 * 4) + 'px">');
      person(a, 32, 11.8, 16, 0);
      a.raw('</g>');
      a.line([30, 13, 17.4], [46, 13, 17.4], 'post');
      for (i = 30; i <= 46; i += 4) { a.line([i, 13, 16], [i, 13, 17.4], 'post'); }
    });
    a.box(46, 4, 0, 74, 18, 26, 'solid');
    a.bands(46, 4, 0, 74, 18, 26, 6);
    el('GI', function () {
      [[50, 7], [57, 7], [64, 8], [70, 7], [53, 13], [61, 14], [68, 14]].forEach(function (p) { tree(a, p[0], p[1], 26, 1.5); });
    });

    /* 8 스마트 앱 */
    el('SA', function () { smartPole(a, 4, 21, 11); });

    /* 1 녹색 인프라(땅): 나무 */
    el('GI', function () {
      [[6, 30], [11, 33], [6, 38], [11, 42], [7, 47]].forEach(function (p) { tree(a, p[0], p[1], 0, 1.7); });
    });

    /* 4 사회적 밀도 조절: 간격을 둔 사람들 */
    el('SD', function () {
      for (j = 28.3; j < 44; j += 6.5) {
        for (i = 26.3; i < 56; i += 8.5) {
          if (i > 50 && j > 40) { continue; }   /* 5번 번호표가 놓일 자리 */
          person(a, i, j, 0, 2.7);
        }
      }
    });

    /* 2 공간 가변성: 움직이는 칸막이 */
    el('SF', function () { flexRoom(a, 61, 26, 77, 40, 8, [65, 69, 73], 1); });

    /* 6 임시 건축물 */
    el('TB', function () {
      a.gable(24, 48, 30, 53, 2.6, 4.6, 'solid temp');
      a.gable(34, 48, 40, 53, 2.6, 4.6, 'solid temp');
      a.gable(44, 48, 50, 53, 2.6, 4.6, 'solid temp');
    });

    /* 7 모빌리티 허브 */
    el('MH', function () {
      a.line([62, 46, 0], [62, 46, 5], 'post');
      a.line([76, 46, 0], [76, 46, 5], 'post');
      [[64, 47.2], [67.4, 47.2], [70.8, 47.2], [74.2, 47.2]].forEach(function (p) { a.box(p[0], p[1], 0, p[0] + 1.6, p[1] + 3.4, 1.7, 'solid'); });
      a.line([62, 52, 0], [62, 52, 5], 'post');
      a.line([76, 52, 0], [76, 52, 5], 'post');
      a.box(61, 45, 5, 77, 53, 5.7, 'solid');
    });

    a.raw('</g>');

    /* 3단계의 연결선(설명용) */
    var ANCHOR = { GI: [16, 10, 39], SF: [69, 33, 8], EC: [38, 11, 17.4], SD: [43.3, 34.8, 1.6], CS: [51.8, 41.3, 0], TB: [37, 50.5, 4.6], MH: [69, 49, 5.7], SA: [4, 21, 11] };
    a.raw('<g class="links">');
    [['SD', 'GI'], ['SD', 'CS'], ['SD', 'TB'], ['SD', 'MH'], ['SD', 'SF'], ['GI', 'SF'], ['GI', 'EC'], ['GI', 'MH'], ['GI', 'SA']].forEach(function (pair) {
      a.line(ANCHOR[pair[0]], ANCHOR[pair[1]], 'link');
    });
    a.raw('</g>');

    /* 번호: [요소, 숫자, 가리키는 점, 가로 이동, 세로 이동] */
    var KEYS = [
      ['GI', 1, [16, 10, 39], -62, -6], ['SF', 2, [77, 26, 8], 44, -14], ['EC', 3, [38, 11, 17.4], -4, -40],
      ['SD', 4, [26.3, 41.3, 1.6], -86, 16], ['CS', 5, [51.8, 41.3, 0], 0, 0], ['TB', 6, [27, 50.5, 4.6], -58, 30],
      ['MH', 7, [77, 49, 5.7], 46, 8], ['SA', 8, [4, 21, 11], -44, -16]
    ];
    var kr = small ? 15 : 8.5;
    a.raw('<g class="keys">');
    KEYS.forEach(function (k) {
      var p = a.P(k[2][0], k[2][1], k[2][2]), q = [p[0] + k[3], p[1] + k[4]];
      var len = Math.sqrt(k[3] * k[3] + k[4] * k[4]);
      var lead = '';
      if (len > 1) {   /* 번호표가 가리키는 점에서 떨어져 있을 때만 지시선을 긋는다 */
        var e = [q[0] - k[3] / len * kr, q[1] - k[4] / len * kr];
        lead = '<line class="lead" x1="' + f(p[0]) + '" y1="' + f(p[1]) + '" x2="' + f(e[0]) + '" y2="' + f(e[1]) + '"/>' +
          '<circle class="dot" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="1.8"/>';
      }
      a.raw('<g class="kn" data-el="' + k[0] + '">' + lead +
        '<circle class="knc" cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" r="' + kr + '"/>' +
        '<text x="' + f(q[0]) + '" y="' + f(q[1] + (small ? 6 : 3.4)) + '">' + k[1] + '</text></g>');
    });
    a.raw('</g>');

    svg.innerHTML = '<title id="anim-title">' + titleText + '</title>' + a.html();

    /* 단계별 강조 */
    var STATE = [
      { scene: false, hi: [], dim: [], links: false },
      { scene: true, hi: ['GI', 'SF', 'EC', 'SD'], dim: ['CS', 'TB', 'MH', 'SA'], links: false },
      { scene: true, hi: ['GI', 'SD'], dim: [], links: true },
      { scene: true, hi: ['SD', 'CS', 'GI', 'TB', 'MH'], dim: ['SF', 'EC', 'SA'], links: false }
    ];
    var marked = Array.prototype.slice.call(svg.querySelectorAll('[data-el]'))
      .concat(Array.prototype.slice.call(document.querySelectorAll('.anim-key [data-el]')));
    var stepButtons = Array.prototype.slice.call(document.querySelectorAll('.steps [data-step]'));
    var captions = Array.prototype.slice.call(document.querySelectorAll('[data-cap]'));
    var playButton = document.getElementById('playpause');
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var current = 0, timer = null, playing = !still;

    function go(step) {
      var st = STATE[step];
      current = step;
      svg.classList.toggle('show-scene', st.scene);
      svg.classList.toggle('show-links', st.links);
      marked.forEach(function (m) {
        var id = m.getAttribute('data-el');
        m.classList.toggle('hi', st.hi.indexOf(id) >= 0);
        m.classList.toggle('dim', st.dim.indexOf(id) >= 0);
      });
      stepButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-step')) === step)); });
      captions.forEach(function (c) { c.hidden = Number(c.getAttribute('data-cap')) !== step; });
    }

    function schedule() {
      window.clearTimeout(timer);
      if (!playing) { return; }
      timer = window.setTimeout(function () { go((current + 1) % STATE.length); schedule(); }, 4200);
    }

    function setPlaying(on) {
      playing = on;
      svg.classList.toggle('paused', !on);
      if (playButton) {
        playButton.setAttribute('aria-pressed', String(on));
        playButton.textContent = on ? 'Pause' : 'Play';
      }
      schedule();
    }

    stepButtons.forEach(function (b) {
      b.addEventListener('click', function () { setPlaying(false); go(Number(b.getAttribute('data-step'))); });
    });
    if (playButton) { playButton.addEventListener('click', function () { setPlaying(!playing); }); }

    go(0);
    setPlaying(playing);
  })();

  /* ================================================================
     그림 2: 의의. 작은 그림 다섯 개
     ================================================================ */
  (function () {
    var vigs = Array.prototype.slice.call(document.querySelectorAll('svg[data-vig]'));
    if (!vigs.length) { return; }

    var DRAW = {
      /* 지침 문서 */
      sheet: function () {
        return '<path class="solid" d="M36 8H78L90 20V84H36Z"/><path class="solid" d="M78 8V20H90"/>' +
          '<line class="rule2" x1="44" y1="32" x2="82" y2="32"/><line class="rule2" x1="44" y1="41" x2="82" y2="41"/>' +
          '<line class="rule2" x1="44" y1="50" x2="68" y2="50"/><line class="rule2" x1="44" y1="64" x2="82" y2="64"/>' +
          '<line class="rule2" x1="44" y1="73" x2="62" y2="73"/>';
      },
      /* 공용공간의 밀도 조절 */
      plaza: function () {
        var a = Axo.make(3.2, 58, 24), i, j;
        a.box(0, 0, -0.8, 20, 16, 0, 'solid');
        for (j = 4; j < 16; j += 6.5) { for (i = 4; i < 20; i += 6.5) { person(a, i, j, 0, 2.4); } }
        return a.html();
      },
      /* 가변적 공간 계획 */
      flex: function () {
        var a = Axo.make(3.2, 56, 36);
        flexRoom(a, 0, 0, 18, 14, 8, [5, 9.5, 14], 1);
        return a.html();
      },
      /* 외부공간 녹화 */
      green: function () {
        var a = Axo.make(3.2, 58, 30);
        a.box(0, 0, -0.8, 20, 16, 0, 'solid');
        [[4, 3], [11, 3], [17, 5], [5, 9], [12, 10], [17, 12], [7, 14]].forEach(function (p) { tree(a, p[0], p[1], 0, 1.6); });
        return a.html();
      },
      /* 스마트 앱 */
      smart: function () {
        var a = Axo.make(3.2, 58, 54);
        a.box(0, 0, -0.8, 12, 10, 0, 'solid');
        smartPole(a, 6, 5, 10);
        return a.html();
      }
    };

    vigs.forEach(function (v) {
      var draw = DRAW[v.getAttribute('data-vig')];
      if (draw) { v.innerHTML = draw(); }
    });

    /* 화면에 들어오면 차례로 나타난다 */
    var fig = document.querySelector('.sig');
    if (!fig) { return; }
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !('IntersectionObserver' in window)) { fig.classList.add('in'); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { io.disconnect(); fig.classList.add('in'); }
    }, { threshold: 0.3 });
    io.observe(fig);
  })();
})();
