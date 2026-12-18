(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Scroll progress ---------- */
  var bar = document.createElement('div');
  bar.className = 'progress';
  document.body.appendChild(bar);
  function prog() {
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')';
  }
  addEventListener('scroll', prog, { passive: true }); prog();

  /* ---------- Headline scramble ---------- */
  var g = $('.hero .grad');
  if (g && !reduce) {
    var finalText = g.textContent, chars = '01{}[]<>/\\=+*#%&$';
    g.style.minWidth = g.offsetWidth + 'px';
    var frame = 0, total = 38;
    var timer = setInterval(function () {
      frame++;
      var reveal = Math.floor((frame / total) * finalText.length);
      var out = '';
      for (var i = 0; i < finalText.length; i++) {
        var c = finalText[i];
        out += (i < reveal || c === ' ') ? c : chars[(Math.random() * chars.length) | 0];
      }
      g.textContent = out;
      if (frame >= total) { clearInterval(timer); g.textContent = finalText; g.style.minWidth = ''; }
    }, 38);
  }

  if (fine && !reduce) {
    /* ---------- Cursor spotlight ---------- */
    var spot = document.createElement('div');
    spot.className = 'spot';
    document.body.appendChild(spot);
    var tx = innerWidth / 2, ty = innerHeight / 3, sx = tx, sy = ty;
    addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() {
      sx += (tx - sx) * 0.12; sy += (ty - sy) * 0.12;
      spot.style.transform = 'translate(' + (sx - 300) + 'px,' + (sy - 300) + 'px)';
      requestAnimationFrame(loop);
    })();

    /* ---------- Card glow + 3D tilt ---------- */
    $$('.tile, .card, .case').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        el.style.setProperty('--mx', x + 'px');
        el.style.setProperty('--my', y + 'px');
        if (el.classList.contains('card') && el.classList.contains('in')) {
          var rx = ((y / r.height) - 0.5) * -7, ry = ((x / r.width) - 0.5) * 9;
          el.style.transition = 'transform .12s, border-color .3s';
          el.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-4px)';
        }
      });
      el.addEventListener('pointerleave', function () {
        if (el.classList.contains('card')) {
          el.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1), border-color .3s';
          el.style.transform = '';
        }
      });
    });

    /* ---------- Magnetic buttons ---------- */
    $$('.btn, .nav .cta').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.28;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.38;
        b.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });

    /* ---------- Photo parallax tilt ---------- */
    var photo = $('.hero-photo');
    if (photo) {
      addEventListener('pointermove', function (e) {
        var x = (e.clientX / innerWidth - 0.5), y = (e.clientY / innerHeight - 0.5);
        photo.style.setProperty('--px', (x * 18).toFixed(1) + 'px');
        photo.style.setProperty('--py', (y * 14).toFixed(1) + 'px');
      }, { passive: true });
    }
  }

  /* ---------- Living ClusterMesh network (hero canvas) ---------- */
  var cv = $('#net');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  var W, H, DPR = Math.min(devicePixelRatio || 1, 2);
  var nodes = [], packets = [], mouse = { x: -9999, y: -9999 };
  var running = true;

  function size() {
    var r = cv.parentElement.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var n = Math.max(28, Math.min(70, Math.floor(W * H / 16000)));
    nodes = [];
    for (var i = 0; i < n; i++) {
      nodes.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .22, vy: (Math.random() - .5) * .22,
        r: 1.4 + Math.random() * 1.8, hub: Math.random() < 0.12
      });
    }
  }
  size();
  addEventListener('resize', size);
  cv.parentElement.addEventListener('pointermove', function (e) {
    var r = cv.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  cv.parentElement.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
  new IntersectionObserver(function (en) { running = en[0].isIntersecting; if (running) tick(); }).observe(cv.parentElement);

  var LINK = 150;
  function spawn(a, b) { packets.push({ a: a, b: b, t: 0, s: .008 + Math.random() * .014 }); }

  function tick() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    var i, j, a, b;
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      if (!reduce) {
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1;
        if (a.y < 0 || a.y > H) a.vy *= -1;
        var dx = a.x - mouse.x, dy = a.y - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 130) { a.x += dx / d * 1.1; a.y += dy / d * 1.1; }
      }
    }
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      for (j = i + 1; j < nodes.length; j++) {
        b = nodes[j];
        var ex = a.x - b.x, ey = a.y - b.y, dist = Math.sqrt(ex * ex + ey * ey);
        if (dist < LINK) {
          var al = (1 - dist / LINK) * .35;
          ctx.strokeStyle = 'rgba(94,234,212,' + al + ')';
          ctx.lineWidth = (a.hub || b.hub) ? 1.2 : .7;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (!reduce && Math.random() < 0.0009 && packets.length < 26) spawn(a, b);
        }
      }
      var mx = a.x - mouse.x, my = a.y - mouse.y, md = Math.sqrt(mx * mx + my * my);
      if (md < 190) {
        ctx.strokeStyle = 'rgba(96,165,250,' + (1 - md / 190) * .6 + ')';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
    }
    for (i = 0; i < nodes.length; i++) {
      a = nodes[i];
      ctx.beginPath();
      ctx.fillStyle = a.hub ? 'rgba(167,139,250,.95)' : 'rgba(94,234,212,.85)';
      ctx.shadowColor = a.hub ? '#a78bfa' : '#5eead4';
      ctx.shadowBlur = a.hub ? 14 : 8;
      ctx.arc(a.x, a.y, a.hub ? a.r + 1.6 : a.r, 0, 6.2832); ctx.fill();
    }
    ctx.shadowBlur = 0;
    for (i = packets.length - 1; i >= 0; i--) {
      var p = packets[i]; p.t += p.s;
      if (p.t >= 1) { packets.splice(i, 1); continue; }
      var px = p.a.x + (p.b.x - p.a.x) * p.t, py = p.a.y + (p.b.y - p.a.y) * p.t;
      var grd = ctx.createRadialGradient(px, py, 0, px, py, 9);
      grd.addColorStop(0, 'rgba(255,255,255,.95)'); grd.addColorStop(1, 'rgba(96,165,250,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(px, py, 9, 0, 6.2832); ctx.fill();
    }
    if (!reduce) requestAnimationFrame(tick);
  }
  tick();
})();
