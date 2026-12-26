(function () {
  'use strict';

  var root = document.documentElement;

  /* 본문 언어. 메뉴와 제목은 항상 영어다. */
  var langButtons = Array.prototype.slice.call(document.querySelectorAll('[data-set-lang]'));

  function setLang(lang, remember) {
    root.setAttribute('data-lang', lang);
    root.lang = lang;
    langButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set-lang') === lang));
    });
    if (remember) {
      try { localStorage.setItem('site-lang', lang); } catch (e) { /* 저장이 막힌 환경에서는 그대로 둔다 */ }
    }
  }

  langButtons.forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-set-lang'), true); });
  });
  setLang(root.getAttribute('data-lang') === 'ko' ? 'ko' : 'en', false);

  /* 보고 있는 섹션을 메뉴에 표시 (첫 페이지에서만) */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabs a[href^="#"]'));
  var sections = tabs
    .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
    .filter(Boolean);
  var ticking = false;

  function markCurrent() {
    ticking = false;
    var line = window.innerHeight * 0.35;
    var current = null;
    sections.forEach(function (s) {
      if (s.getBoundingClientRect().top <= line) { current = s.id; }
    });
    var atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 4;
    if (atBottom && sections.length) { current = sections[sections.length - 1].id; }
    tabs.forEach(function (a) {
      if (a.getAttribute('href') === '#' + current) { a.setAttribute('aria-current', 'true'); }
      else { a.removeAttribute('aria-current'); }
    });
  }

  if (sections.length) {
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(markCurrent); }
    }, { passive: true });
    window.addEventListener('resize', markCurrent);
    markCurrent();
  }

  /* 부분 글꼴(NM Site)에 없는 한글에 대비해, 화면을 다 그린 뒤 Google의 나눔명조 목록을 불러 둔다.
     글꼴 파일은 부분 글꼴에 없는 글자가 화면에 있을 때만 받는다. */
  window.addEventListener('load', function () {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Nanum+Myeongjo&display=swap';
    document.head.appendChild(link);
  });
})();

/* ------------------------------------------------------------------
   축측 투상도 그리기 도구
   등각 투상에서는 위에 있는 것과 앞에 있는 것이 뒤의 것을 가리므로,
   뒤에서 앞으로, 아래에서 위로 차례로 그리면 가려지는 선이 정리된다.
   ------------------------------------------------------------------ */
var Axo = (function () {
  'use strict';
  var K = 0.8660254;   /* cos 30° */

  function make(S, CX, GY) {
    var out = [];
    function f(n) { return n.toFixed(1); }
    function P(x, y, z) { return [CX + (x - y) * K * S, GY + (x + y) * 0.5 * S - z * S]; }
    function pts(a) {
      return a.map(function (p) { var q = P(p[0], p[1], p[2]); return f(q[0]) + ',' + f(q[1]); }).join(' ');
    }
    function attr(o) { return (o === undefined || o >= 0.999) ? '' : ' opacity="' + o.toFixed(2) + '"'; }
    function poly(a, cls, o) { out.push('<polygon class="' + cls + '"' + attr(o) + ' points="' + pts(a) + '"/>'); }
    function line(a, b, cls, o) {
      var p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]);
      out.push('<line class="' + cls + '"' + attr(o) + ' x1="' + f(p[0]) + '" y1="' + f(p[1]) + '" x2="' + f(q[0]) + '" y2="' + f(q[1]) + '"/>');
    }
    /* 직육면체에서 보이는 세 면: 윗면, +x 면, +y 면 */
    function box(x0, y0, z0, x1, y1, z1, cls) {
      poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], cls);
      poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], cls);
      poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], cls);
    }
    /* 두 옆면의 층 선 */
    function bands(x0, y0, z0, x1, y1, z1, n) {
      for (var i = 1; i < n; i++) {
        var z = z0 + (z1 - z0) * i / n;
        line([x1, y0, z], [x1, y1, z], 'band');
        line([x0, y1, z], [x1, y1, z], 'band');
      }
    }
    /* 박공지붕 집: 처마 높이 ze, 용마루 높이 zr. 용마루는 긴 변을 따른다. */
    function gable(x0, y0, x1, y1, ze, zr, cls) {
      poly([[x1, y0, 0], [x1, y1, 0], [x1, y1, ze], [x1, y0, ze]], cls);
      poly([[x0, y1, 0], [x1, y1, 0], [x1, y1, ze], [x0, y1, ze]], cls);
      if (x1 - x0 >= y1 - y0) {
        var ym = (y0 + y1) / 2;
        poly([[x0, y0, ze], [x1, y0, ze], [x1, ym, zr], [x0, ym, zr]], cls);
        poly([[x0, ym, zr], [x1, ym, zr], [x1, y1, ze], [x0, y1, ze]], cls);
        poly([[x1, y0, ze], [x1, y1, ze], [x1, ym, zr]], cls);
      } else {
        var xm = (x0 + x1) / 2;
        poly([[x0, y0, ze], [xm, y0, zr], [xm, y1, zr], [x0, y1, ze]], cls);
        poly([[xm, y0, zr], [x1, y0, ze], [x1, y1, ze], [xm, y1, zr]], cls);
        poly([[x0, y1, ze], [x1, y1, ze], [xm, y1, zr]], cls);
      }
    }
    /* 번호와 지시선. endX가 점보다 왼쪽이면 번호를 왼쪽에 둔다. */
    function key(n, p, endX) {
      var q = P(p[0], p[1], p[2]);
      var left = endX < q[0];
      out.push('<circle class="dot" cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" r="1.7"/>');
      out.push('<line class="lead" x1="' + f(q[0]) + '" y1="' + f(q[1]) + '" x2="' + f(endX) + '" y2="' + f(q[1]) + '"/>');
      out.push('<text x="' + f(endX + (left ? -6 : 7)) + '" y="' + f(q[1] + 4.3) + '"' + (left ? ' text-anchor="end"' : '') + '>' + n + '</text>');
    }
    function raw(s) { out.push(s); }
    function html() { var h = out.join(''); out = []; return h; }
    return { S: S, P: P, f: f, pts: pts, poly: poly, line: line, box: box, bands: bands, gable: gable, key: key, raw: raw, html: html };
  }

  /* 처음 한 번 0에서 목표값까지 움직인다. when이 'load'면 바로, 'view'면 화면에 들어올 때. */
  function play(svg, slider, render, when) {
    var frame = null;
    var target = slider ? Number(slider.value) / 100 : 1;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function fromSlider() {
      if (frame) { window.cancelAnimationFrame(frame); frame = null; }
      render(Number(slider.value) / 100);
    }
    if (slider) {
      slider.addEventListener('input', fromSlider);
      slider.addEventListener('change', fromSlider);
    }

    function run() {
      var start = null;
      var step = function (now) {
        if (start === null) { start = now; }
        var k = Math.min((now - start) / 2200, 1);
        var eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        render(target * eased);
        frame = k < 1 ? window.requestAnimationFrame(step) : null;
      };
      frame = window.requestAnimationFrame(step);
    }

    if (still) { render(target); return; }
    render(0);
    if (when === 'view' && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { io.disconnect(); run(); }
      }, { threshold: 0.35 });
      io.observe(svg);
    } else {
      window.setTimeout(run, 400);
    }
  }

  return { make: make, play: play };
})();

/* ------------------------------------------------------------------
   그림 1 (첫 화면): 세 블록. 가로, 필지, 건축 유형, 필지 합병을 한 장에 보인다.
   가운데 블록이 조작 막대에 따라 작은 필지의 집들에서 한 필지의 고층 건물로 바뀐다.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  var svg = document.getElementById('axo');
  if (!svg) { return; }
  var slider = document.getElementById('merge');
  var a = Axo.make(2.2, 150, 146);

  var items = [];      /* 건물: {x0, y0, x1, y1, z0, h, kind, block, n} */

  /* 필지 한 줄. xs는 필지 경계, hs는 높이(음수면 박공지붕 집의 처마 높이, 0이면 빈 필지). */
  function row(block, y0, y1, xs, hs) {
    for (var i = 0; i < hs.length; i++) {
      if (!hs[i]) { continue; }
      items.push({
        x0: xs[i] + 0.8, y0: y0 + 0.8, x1: xs[i + 1] - 0.8, y1: y1 - 0.8, z0: 0,
        h: Math.abs(hs[i]), kind: hs[i] < 0 ? 'gable' : 'flat', block: block, n: 0
      });
    }
  }

  /* 왼쪽 블록: 작은 필지와 골목 */
  var A_ROWS = [
    [0, 12, [0, 7, 12, 19, 24, 30], [-3.2, -3.2, 6.5, -3.2, -3.4]],
    [12, 24, [0, 5, 11, 18, 23, 30], [-3.2, 6.5, -3.4, -3.2, 6.5]],
    [26.5, 39, [0, 6, 14], [-3.2, -3.4]],
    [26.5, 39, [16, 22, 30], [6.5, -3.2]],
    [39, 52, [0, 8, 14], [9, 7]],
    [39, 52, [16, 23, 30], [10, 7.5]]
  ];
  /* 가운데 블록의 정비 전 필지 */
  var B_ROWS = [
    [0, 12, [36, 43, 49, 56, 62, 72], [-3.2, 6.5, -3.2, -3.4, -3.2]],
    [12, 24, [36, 42, 50, 55, 63, 72], [6.5, -3.2, -3.2, 6.5, -3.4]],
    [26.5, 39, [36, 44, 53], [-3.2, -3.4]],
    [26.5, 39, [55, 62, 72], [-3.2, 6.5]],
    [39, 52, [36, 45, 53], [8, 10]],
    [39, 52, [55, 64, 72], [7, 9]]
  ];
  A_ROWS.forEach(function (r) { row('A', r[0], r[1], r[2], r[3]); });
  B_ROWS.forEach(function (r) { row('B', r[0], r[1], r[2], r[3]); });

  /* 가운데 블록의 정비 후 건물 */
  var podium = { x0: 40, y0: 8, x1: 68, y1: 44, z0: 0, h: 9, kind: 'flat', block: 'P', n: 2 };
  var tower = { x0: 44, y0: 14, x1: 64, y1: 38, z0: 9, h: 58, kind: 'flat', block: 'T', n: 13 };
  items.push(podium, tower);

  /* 오른쪽 블록: 판상형 아파트 두 동과 가로변 건물 세 채 */
  items.push(
    { x0: 80, y0: 4, x1: 98, y1: 11, z0: 0, h: 40, kind: 'flat', block: 'C', n: 14 },
    { x0: 80, y0: 20, x1: 98, y1: 27, z0: 0, h: 40, kind: 'flat', block: 'C', n: 14 },
    { x0: 79, y0: 40, x1: 86, y1: 51, z0: 0, h: 22, kind: 'flat', block: 'C', n: 5 },
    { x0: 87, y0: 40, x1: 93, y1: 51, z0: 0, h: 16, kind: 'flat', block: 'C', n: 4 },
    { x0: 94, y0: 40, x1: 99.5, y1: 51, z0: 0, h: 26, kind: 'flat', block: 'C', n: 6 }
  );

  /* 그리는 순서: 평면에서 뒤에 있는 건물을 먼저. 서로 뒤·앞이 정해지는 쌍을 따라 위상 정렬한다. */
  function behind(p, q) { return p.x1 <= q.x0 + 0.001 || p.y1 <= q.y0 + 0.001; }
  var order = (function () {
    var n = items.length, indeg = [], next = [], i, j, done = [], queue = [];
    for (i = 0; i < n; i++) { indeg.push(0); next.push([]); }
    for (i = 0; i < n; i++) {
      for (j = 0; j < n; j++) {
        if (i === j) { continue; }
        var edge = (items[i] === podium && items[j] === tower) ||
          (behind(items[i], items[j]) && !behind(items[j], items[i]));
        if (edge) { next[i].push(j); indeg[j] += 1; }
      }
    }
    for (i = 0; i < n; i++) { if (!indeg[i]) { queue.push(i); } }
    while (queue.length) {
      queue.sort(function (p, q) { return (items[p].x0 + items[p].y0) - (items[q].x0 + items[q].y0); });
      i = queue.shift();
      done.push(i);
      for (j = 0; j < next[i].length; j++) { indeg[next[i][j]] -= 1; if (!indeg[next[i][j]]) { queue.push(next[i][j]); } }
    }
    for (i = 0; i < n; i++) { if (done.indexOf(i) < 0) { done.push(i); } }
    return done;
  })();

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function span(t, from, to) { return clamp((t - from) / (to - from)); }

  /* 필지선. 줄마다 앞뒤 경계와 필지 사이 경계를 긋는다. */
  function lotLines(rows, o) {
    rows.forEach(function (r) {
      var xs = r[2], x0 = xs[0], x1 = xs[xs.length - 1];
      a.line([x0, r[0], 0], [x1, r[0], 0], 'lot', o);
      a.line([x0, r[1], 0], [x1, r[1], 0], 'lot', o);
      for (var i = 0; i < xs.length; i++) { a.line([xs[i], r[0], 0], [xs[i], r[1], 0], 'lot', o); }
    });
  }

  function render(t) {
    var i, it, h;
    var houses = 1 - span(t, 0, 0.4);        /* 작은 집들이 낮아진다 */
    var oldLots = 1 - span(t, 0.3, 0.55);    /* 옛 필지선이 사라진다 */
    var newLot = span(t, 0.4, 0.6);          /* 합쳐진 필지 경계가 나타난다 */
    var pod = span(t, 0.5, 0.7);             /* 저층부가 올라온다 */
    var tow = span(t, 0.6, 1);               /* 고층부가 올라온다 */
    var limit = span(t, 0.55, 0.7);          /* 높이 한도가 나타난다 */

    /* 지표면과 가로 */
    a.box(0, 0, -1, 100, 64, 0, 'solid');
    a.poly([[0, 0, 0], [30, 0, 0], [30, 52, 0], [0, 52, 0]], 'curb');
    a.poly([[36, 0, 0], [72, 0, 0], [72, 52, 0], [36, 52, 0]], 'curb');
    a.poly([[78, 0, 0], [100, 0, 0], [100, 52, 0], [78, 52, 0]], 'curb');
    a.line([0, 58, 0], [100, 58, 0], 'guide');
    a.line([33, 0, 0], [33, 52, 0], 'guide');
    a.line([75, 0, 0], [75, 52, 0], 'guide');

    /* 필지선 */
    lotLines(A_ROWS);
    if (oldLots > 0.01) { lotLines(B_ROWS, oldLots); }
    if (newLot > 0.01) {
      a.poly([[36, 0, 0], [72, 0, 0], [72, 52, 0], [36, 52, 0]], 'site', newLot);
      a.poly([[40, 8, 0], [68, 8, 0], [68, 44, 0], [40, 44, 0]], 'foot', newLot);
    }
    a.line([78, 15.5, 0], [100, 15.5, 0], 'lot');
    a.line([78, 33, 0], [100, 33, 0], 'lot');
    a.line([86.5, 33, 0], [86.5, 52, 0], 'lot');
    a.line([93.5, 33, 0], [93.5, 52, 0], 'lot');

    /* 건물 */
    for (i = 0; i < order.length; i++) {
      it = items[order[i]];
      h = it.h * (it.block === 'B' ? houses : it.block === 'P' ? pod : it.block === 'T' ? tow : 1);
      if (h < 0.2) { continue; }
      if (it.kind === 'gable') {
        a.gable(it.x0, it.y0, it.x1, it.y1, h, h + 2 * (h / it.h), 'solid');
      } else {
        a.box(it.x0, it.y0, it.z0, it.x1, it.y1, it.z0 + h, 'solid');
        if (it.n) { a.bands(it.x0, it.y0, it.z0, it.x1, it.y1, it.z0 + h, Math.max(1, Math.round(it.n * h / it.h))); }
      }
    }

    /* 높이 한도 */
    if (limit > 0.01) { a.poly([[36, 0, 78], [72, 0, 78], [72, 52, 78], [36, 52, 78]], 'dash', limit); }

    a.key(1, [100, 58, 0], 356);
    a.key(2, [0, 39, 0], 30);
    a.key(3, [98, 4, 40], 356);
    if (limit > 0.6) { a.key(4, [72, 0, 78], 356); }

    svg.innerHTML = a.html();
  }

  Axo.play(svg, slider, render, 'load');
})();

/* ------------------------------------------------------------------
   그림 2 (Research): 정비사업 부지 한 곳. 건물, 지표면, 지하 유구전시관을 층별로 띄운다.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  var svg = document.getElementById('axo2');
  if (!svg) { return; }
  var slider = document.getElementById('lift');
  var a = Axo.make(2.8, 150, 283);

  var W = 56, D = 40;                              /* 정비사업 대지 */
  var GX0 = -10, GY0 = -8, GX1 = 66, GY1 = 48;     /* 주변 블록까지 포함한 지표면 */
  var LIMIT = 78;                                  /* 높이 한도 */

  /* 주변 블록의 저층 건물. 폭과 높이를 차례로 주면 필지마다 한 채씩 놓는다(높이 0은 길). */
  var FAR = [], NEAR = [];
  function rowX(target, y0, y1, x, widths, heights) {
    for (var i = 0; i < widths.length; i++) {
      if (heights[i]) { target.push([x + 0.5, y0 + 0.5, x + widths[i] - 0.5, y1 - 0.5, heights[i]]); }
      x += widths[i];
    }
  }
  function rowY(target, x0, x1, y, widths, heights) {
    for (var i = 0; i < widths.length; i++) {
      if (heights[i]) { target.push([x0 + 0.5, y + 0.5, x1 - 0.5, y + widths[i] - 0.5, heights[i]]); }
      y += widths[i];
    }
  }
  rowX(FAR, -8, -2, -10, [7, 3, 7, 5, 8, 6, 9, 5, 7, 9, 3, 7], [8, 0, 6, 9, 5, 11, 7, 5, 9, 6, 0, 7]);   /* 뒤쪽 줄 */
  rowY(FAR, -10, -3, 0, [6, 8, 5, 7, 6, 8], [7, 5, 10, 6, 8, 5]);                                        /* 왼쪽 줄 */
  rowY(NEAR, 59, 66, 0, [7, 6, 9, 5, 6, 7], [5, 8, 6, 9, 5, 7]);                                         /* 오른쪽 줄 */
  rowX(NEAR, 43, 48, -10, [7, 3, 8, 6, 7, 9, 5, 8, 6, 7, 3, 7], [6, 0, 6, 5, 8, 5, 7, 6, 9, 5, 0, 8]);   /* 앞쪽 줄 */
  function byDepth(p, q) { return (p[0] + p[1]) - (q[0] + q[1]); }
  FAR.sort(byDepth);
  NEAR.sort(byDepth);

  /* 전시관 바닥의 유구: [x0, y0, x1, y1, 높이, 종류] */
  var REMAINS = [
    /* 건물지 A: 기단 네 변과 초석 */
    [10, 9, 26, 10, 0.9, 'rem'], [10, 9, 11, 20, 0.9, 'rem'], [25, 9, 26, 20, 0.9, 'rem'], [10, 19, 26, 20, 0.9, 'rem'],
    [13.2, 11.6, 14.7, 13.1, 0.8, 'stone'], [17.3, 11.6, 18.8, 13.1, 0.8, 'stone'], [21.4, 11.6, 22.9, 13.1, 0.8, 'stone'],
    [13.2, 15.9, 14.7, 17.4, 0.8, 'stone'], [17.3, 15.9, 18.8, 17.4, 0.8, 'stone'], [21.4, 15.9, 22.9, 17.4, 0.8, 'stone'],
    /* 건물지 B: ㄱ자 기단과 초석 */
    [31, 9, 46, 10, 0.9, 'rem'], [45, 9, 46, 20, 0.9, 'rem'],
    [34, 12.6, 35.5, 14.1, 0.8, 'stone'], [38.6, 12.6, 40.1, 14.1, 0.8, 'stone'],
    [34, 16.6, 35.5, 18.1, 0.8, 'stone'], [38.6, 16.6, 40.1, 18.1, 0.8, 'stone'],
    /* 길 양쪽의 배수로 */
    [8, 23.4, 48, 24.1, 0.5, 'rem'], [8, 27.6, 48, 28.3, 0.5, 'rem'],
    /* 건물지 C: 앞쪽 벽에 잘린 기단 */
    [12, 31, 30, 32, 0.9, 'rem'], [12, 31, 13, 34.2, 0.9, 'rem'], [29, 31, 30, 34.2, 0.9, 'rem'],
    [16.5, 32.6, 18, 34.1, 0.8, 'stone'], [23, 32.6, 24.5, 34.1, 0.8, 'stone']
  ].sort(byDepth);

  /* 정비사업으로 합쳐지기 전의 필지선(대지 안) */
  var OLD_LOTS_X = [8, 15, 21, 30, 37, 45, 51];

  function render(e) {
    var L = e * 16;                    /* 건물이 올라가는 높이 */
    var drop = e * 56;                 /* 전시관이 내려가는 깊이 */
    var zt = -1 - drop, zf = zt - 5.5; /* 전시관 윗면과 바닥 */
    var x0 = 6, y0 = 5, x1 = 50, y1 = 35, t = 0.8;
    var S = a.S, f = a.f;
    var i, r, q;

    /* 4 전시관과 유구 */
    a.poly([[x0 + t, y0 + t, zf], [x1 - t, y0 + t, zf], [x1 - t, y1 - t, zf], [x0 + t, y1 - t, zf]], 'floor');
    for (i = 2; i < 20; i += 1) { a.line([8 + i * 2, 24.1, zf], [8 + i * 2, 27.6, zf], 'grid'); }   /* 길의 박석 */
    a.poly([[x0 + t, y0 + t, zf], [x0 + t, y1 - t, zf], [x0 + t, y1 - t, zt], [x0 + t, y0 + t, zt]], 'inner');
    a.poly([[x0 + t, y0 + t, zf], [x1 - t, y0 + t, zf], [x1 - t, y0 + t, zt], [x0 + t, y0 + t, zt]], 'inner');
    for (i = 0; i < REMAINS.length; i += 1) {
      r = REMAINS[i];
      a.box(r[0], r[1], zf, r[2], r[3], zf + r[4], r[5]);
    }
    q = a.P(40, 31.4, zf);                                                                          /* 우물 */
    a.raw('<ellipse class="rem" cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" rx="' + f(1.9 * S * 1.2247) + '" ry="' + f(1.9 * S * 0.7071) + '"/>');
    a.raw('<ellipse class="well" cx="' + f(q[0]) + '" cy="' + f(q[1]) + '" rx="' + f(1.1 * S * 1.2247) + '" ry="' + f(1.1 * S * 0.7071) + '"/>');
    a.poly([[x1, y0, zf], [x1, y1, zf], [x1, y1, zt], [x1, y0, zt]], 'solid');
    a.poly([[x0, y1, zf], [x1, y1, zf], [x1, y1, zt], [x0, y1, zt]], 'solid');
    a.raw('<path class="solid" fill-rule="evenodd" d="M' +
      a.pts([[x0, y0, zt], [x1, y0, zt], [x1, y1, zt], [x0, y1, zt]]).split(' ').join('L') + 'ZM' +
      a.pts([[x0 + t, y0 + t, zt], [x1 - t, y0 + t, zt], [x1 - t, y1 - t, zt], [x0 + t, y1 - t, zt]]).split(' ').join('L') + 'Z"/>');

    if (drop > 0.4) {
      a.line([x1, y0, zt], [x1, y0, -1], 'guide');
      a.line([x1, y1, zt], [x1, y1, -1], 'guide');
      a.line([x0, y1, zt], [x0, y1, -1], 'guide');
    }

    /* 3 지표면: 주변 블록, 대지 경계, 예전 필지선 */
    a.box(GX0, GY0, -1, GX1, GY1, 0, 'solid');
    for (i = 0; i < OLD_LOTS_X.length; i += 1) {
      a.line([OLD_LOTS_X[i], 0, 0], [OLD_LOTS_X[i], 18, 0], 'grid');
      a.line([OLD_LOTS_X[i] + 2, 22, 0], [OLD_LOTS_X[i] + 2, D, 0], 'grid');
    }
    a.line([0, 18, 0], [W, 18, 0], 'grid');
    a.line([0, 22, 0], [W, 22, 0], 'grid');
    a.poly([[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]], 'site');
    a.poly([[10, 8, 0], [46, 8, 0], [46, 34, 0], [10, 34, 0]], 'foot');

    /* 주변 블록 가운데 건물 뒤에 놓이는 줄 */
    for (i = 0; i < FAR.length; i += 1) { r = FAR[i]; a.box(r[0], r[1], 0, r[2], r[3], r[4], 'solid'); }

    /* 1 높이 한도의 기둥. 뒤쪽 기둥은 건물에 가려지고, 양옆 기둥은 건물과 겹치지 않는다. */
    a.line([0, 0, L], [0, 0, LIMIT + L], 'dash');
    a.line([W, 0, L], [W, 0, LIMIT + L], 'dash');
    a.line([0, D, L], [0, D, LIMIT + L], 'dash');

    if (L > 0.4) {
      a.line([46, 8, 0], [46, 8, L], 'guide');
      a.line([46, 34, 0], [46, 34, L], 'guide');
      a.line([10, 34, 0], [10, 34, L], 'guide');
    }

    /* 2 건물: 저층부와 고층부 */
    a.box(10, 8, L, 46, 34, L + 9, 'solid');
    a.bands(10, 8, L, 46, 34, L + 9, 2);
    a.box(16, 12, L + 9, 40, 30, L + 67, 'solid');
    a.bands(16, 12, L + 9, 40, 30, L + 67, 13);

    /* 주변 블록 가운데 건물 앞에 놓이는 줄 */
    for (i = 0; i < NEAR.length; i += 1) { r = NEAR[i]; a.box(r[0], r[1], 0, r[2], r[3], r[4], 'solid'); }

    /* 1 높이 한도 */
    a.poly([[0, 0, LIMIT + L], [W, 0, LIMIT + L], [W, D, LIMIT + L], [0, D, LIMIT + L]], 'dash');

    a.key(1, [W, 0, LIMIT + L], 352);
    a.key(2, [40, 16, L + 42], 352);
    a.key(3, [GX1, GY0, 0], 352);
    if (drop > 14) { a.key(4, [x1, 20, zt - 2.75], 352); }   /* 전시관이 지표면 아래로 드러난 뒤에만 번호를 붙인다 */

    svg.innerHTML = a.html();
  }

  Axo.play(svg, slider, render, 'view');
})();
