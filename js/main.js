(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Nav background on scroll
  var nav = document.getElementById('nav');
  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Scroll reveal
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(function (el, i) {
    el.style.transitionDelay = ((i % 4) * 70) + 'ms';
    io.observe(el);
  });

  // Count-up numbers
  var co = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, to = +el.dataset.count, n = 0;
      co.unobserve(el);
      if (reduce) { el.textContent = to; return; }
      var t = setInterval(function () {
        n++; el.textContent = n;
        if (n >= to) clearInterval(t);
      }, 260);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach(function (el) { co.observe(el); });

  // Active nav link
  var links = {};
  document.querySelectorAll('.nav ul a').forEach(function (a) { links[a.getAttribute('href')] = a; });
  var so = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        Object.keys(links).forEach(function (k) { links[k].classList.remove('act'); });
        var l = links['#' + e.target.id]; if (l) l.classList.add('act');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(function (s) { so.observe(s); });

  // ClusterMesh illustration (conceptual, not measured data)
  var svg = document.getElementById('mesh');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var cx = 320, cy = 190, rx = 235, ry = 130, COUNT = 6, PER = 6;
  var names = ['cluster-a', 'cluster-b', 'cluster-c', 'cluster-d', 'cluster-e', 'cluster-f'];
  // Which namespaces are opted in under the per-namespace model (illustrative)
  var optIn = [[0], [0, 3], [0], [0, 4], [0], [0, 2]];
  var pos = [];
  for (var i = 0; i < COUNT; i++) {
    var ang = (i / COUNT) * Math.PI * 2 - Math.PI / 2;
    pos.push({ x: cx + rx * Math.cos(ang), y: cy + ry * Math.sin(ang) });
  }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(n); return n;
  }
  var linkEls = [];
  for (var a = 0; a < COUNT; a++) for (var b = a + 1; b < COUNT; b++) {
    linkEls.push({ a: a, b: b, node: el('line', { class: 'link', x1: pos[a].x, y1: pos[a].y, x2: pos[b].x, y2: pos[b].y }) });
  }
  var cells = [];
  pos.forEach(function (p, i) {
    var g = el('g', { transform: 'translate(' + (p.x - 44) + ',' + (p.y - 30) + ')' });
    el('rect', { class: 'node', width: 88, height: 60, rx: 12 }, g);
    cells[i] = [];
    for (var s = 0; s < PER; s++) {
      var r = el('rect', { class: 'ns', x: 12 + (s % 3) * 24, y: 10 + Math.floor(s / 3) * 20, width: 16, height: 14, rx: 3 }, g);
      cells[i].push(r);
    }
    var t = el('text', { x: 44, y: 76 }, g); t.textContent = names[i];
  });

  var countEl = document.getElementById('exp-count');
  function render(mode) {
    var on = [];
    var total = 0;
    for (var i = 0; i < COUNT; i++) {
      on[i] = 0;
      for (var s = 0; s < PER; s++) {
        var lit = mode === 'all' || optIn[i].indexOf(s) > -1;
        cells[i][s].classList.toggle('on', lit);
        if (lit) { on[i]++; total++; }
      }
    }
    linkEls.forEach(function (l) {
      var strength = (on[l.a] + on[l.b]) / (2 * PER);
      l.node.setAttribute('stroke-width', (0.8 + strength * 3.2).toFixed(2));
      l.node.setAttribute('stroke-opacity', (0.1 + strength * 0.6).toFixed(2));
    });
    countEl.textContent = total;
  }
  render('all');
  document.querySelectorAll('.seg button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.seg button').forEach(function (b) { b.classList.remove('on'); });
      btn.classList.add('on');
      render(btn.dataset.mode);
    });
  });
})();
