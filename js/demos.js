(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n); return n;
  }

  /* ---------- Hybrid routing illustration ---------- */
  var svg = document.getElementById('hnet');
  if (svg) {
    var pods = { a1: [90, 110], a2: [200, 200], b1: [440, 110], b2: [550, 200] };
    el('rect', { class: 'cl', x: 20, y: 40, width: 270, height: 220, rx: 18 }, svg);
    el('rect', { class: 'cl', x: 350, y: 40, width: 270, height: 220, rx: 18 }, svg);
    var t1 = el('text', { x: 155, y: 62 }, svg); t1.textContent = 'cluster A';
    var t2 = el('text', { x: 485, y: 62 }, svg); t2.textContent = 'cluster B';
    el('rect', { class: 'gap', x: 296, y: 90, width: 48, height: 40, rx: 8 }, svg);
    var tg = el('text', { x: 320, y: 150 }, svg); tg.textContent = 'inter-cluster';
    var flows = [
      { from: 'a1', to: 'a2', cross: false, t: 0.0 },
      { from: 'a1', to: 'b1', cross: true, t: 0.35 },
      { from: 'b1', to: 'b2', cross: false, t: 0.7 }
    ];
    flows.forEach(function (f) {
      var a = pods[f.from], b = pods[f.to];
      el('line', { class: 'edge', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, svg);
    });
    Object.keys(pods).forEach(function (k) {
      el('circle', { class: 'pod', cx: pods[k][0], cy: pods[k][1], r: 13 }, svg);
    });
    flows.forEach(function (f) {
      f.ring = el('circle', { r: 13, fill: 'none', stroke: '#a78bfa', 'stroke-width': 2, opacity: 0 }, svg);
      f.dot = el('circle', { r: 5, fill: '#5eead4' }, svg);
    });

    var mode = 'hybrid';
    var reads = {
      native: 'Within a cluster: native · Between clusters: native',
      tunnel: 'Within a cluster: encapsulated · Between clusters: encapsulated',
      hybrid: 'Within a cluster: native · Between clusters: encapsulated'
    };
    function encap(f) { return mode === 'tunnel' || (mode === 'hybrid' && f.cross); }
    var hread = document.getElementById('h-read');
    function applyMode(m) {
      mode = m; hread.textContent = reads[m];
      flows.forEach(function (f) {
        var e = encap(f);
        f.ring.setAttribute('opacity', e ? 1 : 0);
        f.dot.setAttribute('fill', e ? '#a78bfa' : '#5eead4');
      });
    }
    document.querySelectorAll('[data-hmode]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-hmode]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); applyMode(b.dataset.hmode);
      });
    });
    applyMode('hybrid');

    var vis = true;
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis && !reduce) loop(); }).observe(svg);
    function draw() {
      flows.forEach(function (f) {
        var a = pods[f.from], b = pods[f.to];
        var x = a[0] + (b[0] - a[0]) * f.t, y = a[1] + (b[1] - a[1]) * f.t;
        f.dot.setAttribute('cx', x); f.dot.setAttribute('cy', y);
        f.ring.setAttribute('cx', x); f.ring.setAttribute('cy', y);
      });
    }
    function loop() {
      if (!vis) return;
      flows.forEach(function (f) { f.t += 0.008; if (f.t > 1) f.t = 0; });
      draw(); requestAnimationFrame(loop);
    }
    draw();
    if (!reduce) loop();
  }

  /* ---------- Cortex client-identity limits illustration ---------- */
  var box = document.getElementById('cbars');
  if (box) {
    var CAP = 100;               // tenant quota, arbitrary units
    var CLIENT_CAP = 40;         // per-client limit, arbitrary units
    var clients = [
      { name: 'batch-exporter', note: 'sends far more than its share', ask: 140 },
      { name: 'dashboard-service', note: 'steady, modest load', ask: 30 },
      { name: 'alert-evaluator', note: 'steady, modest load', ask: 25 }
    ];
    var rows = clients.map(function (c) {
      var r = document.createElement('div'); r.className = 'crow';
      r.innerHTML = '<div class="nm">' + c.name + '<small>' + c.note + '</small></div>' +
        '<div class="ctrack"><div class="ask"></div><div class="ok"></div><div class="cap"></div></div>' +
        '<div class="st"></div>';
      box.appendChild(r);
      return { c: c, ask: r.querySelector('.ask'), ok: r.querySelector('.ok'), cap: r.querySelector('.cap'), st: r.querySelector('.st') };
    });
    var scale = 160; // units that fill the track
    var cread = document.getElementById('c-read');
    function render(m) {
      var accepted;
      if (m === 'tenant') {
        // Illustrative first-come sharing: the noisy client's volume crowds out the others
        accepted = [78, 12, 10];
      } else {
        accepted = clients.map(function (c) { return Math.min(c.ask, CLIENT_CAP); });
      }
      rows.forEach(function (r, i) {
        var c = r.c;
        r.ask.style.width = (c.ask / scale * 100) + '%';
        r.ok.style.width = (accepted[i] / scale * 100) + '%';
        r.cap.style.left = (CLIENT_CAP / scale * 100) + '%';
        r.cap.style.opacity = m === 'client' ? 1 : 0;
        var rejected = c.ask - accepted[i];
        r.st.className = 'st ' + (i > 0 ? (rejected > 0 ? 'bad' : 'good') : '');
        r.st.textContent = rejected > 0 ? (i > 0 ? 'some requests rejected' : 'limited') : 'all accepted';
      });
      cread.textContent = m === 'tenant'
        ? 'One shared quota: the noisy client crowds out the others'
        : 'Per-client limits sit under the tenant quota: well-behaved clients are unaffected';
    }
    render('tenant');
    document.querySelectorAll('[data-cmode]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-cmode]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); render(b.dataset.cmode);
      });
    });
  }
})();
