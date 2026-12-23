/* ═══════════════════════════════════════════════════════════════
   Aila Vishnu Vardhan — portfolio

   Three behaviours:
     1. sections reveal as they enter the viewport, once each
     2. every number counts up the first time it is seen
     3. the sticky header gains a hairline once the page has moved

   Everything animated lives in CSS. JS only adds a class or writes
   a string, and every path is a no-op when the document opts out
   of motion.
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ── 1 · reveal on scroll ─────────────────────────────────
     Staggered by position within the section, so a row of cards
     arrives in sequence rather than all at once.               */
  function reveals() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    if (reduce || !hasIO) {
      Array.prototype.forEach.call(items, function (el) { el.classList.add('in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;

        // position among its reveal siblings drives the delay
        var sibs = el.parentElement
          ? Array.prototype.filter.call(el.parentElement.children, function (n) {
              return n.hasAttribute && n.hasAttribute('data-reveal');
            })
          : [];
        var i = sibs.indexOf(el);
        el.style.transitionDelay = (i > 0 ? Math.min(i, 5) * 70 : 0) + 'ms';

        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });

    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  }

  /* ── 2 · count up, once ───────────────────────────────────
     Reads data-count, and optional data-prefix / data-suffix.
     Decimals in the target are preserved (7.5 counts to 7.5).  */
  function counters() {
    var nodes = document.querySelectorAll('[data-count]');
    if (!nodes.length) return;

    function render(el, value, dp) {
      el.textContent = (el.getAttribute('data-prefix') || '') +
        value.toFixed(dp) +
        (el.getAttribute('data-suffix') || '');
    }

    function run(el) {
      var raw = el.getAttribute('data-count');
      var target = parseFloat(raw);
      if (isNaN(target)) return;
      var dp = (raw.split('.')[1] || '').length;

      if (reduce) { render(el, target, dp); return; }

      var start = null;
      var dur = 1100;

      function frame(now) {
        if (start === null) start = now;
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        render(el, target * eased, dp);
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    if (!hasIO) {
      Array.prototype.forEach.call(nodes, run);
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        run(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.5 });

    Array.prototype.forEach.call(nodes, function (el) { io.observe(el); });
  }

  /* ── 3 · nav backdrop ─────────────────────────────────────
     The bar is always present and always focusable; only its
     backdrop appears, once there is something behind it.       */
  function nav() {
    var el = document.querySelector('.top');
    if (!el) return;

    var queued = false;
    var up = false;

    function update() {
      queued = false;
      var next = window.scrollY > 12;
      if (next === up) return;
      up = next;
      el.classList.toggle('up', up);
    }

    window.addEventListener('scroll', function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }, { passive: true });

    update();
  }

  /* ── 4 · case-study rail ──────────────────────────────────
     Marks which of the six blocks the reader is in. Decorative
     wayfinding — the rail is aria-hidden and the blocks carry
     their own headings, so nothing depends on it.            */
  function rail() {
    var items = document.querySelectorAll('[data-rail]');
    if (!items.length || !hasIO) return;

    var map = {};
    Array.prototype.forEach.call(items, function (li) {
      map[li.getAttribute('data-rail')] = li;
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var li = map[entry.target.id];
        if (!li) return;
        li.classList.toggle('on', entry.isIntersecting);
      });
    }, { rootMargin: '-45% 0px -45% 0px' });

    Object.keys(map).forEach(function (id) {
      var block = document.getElementById(id);
      if (block) io.observe(block);
    });
  }


  /* ── 5 · 3D point cloud (dark build only) ─────────────────
     A sphere of points, rotated in 3D and projected with a real
     perspective divide, drawn on a 2D canvas. No WebGL and no
     library: a portfolio a recruiter opens on a phone should not
     carry a 3D dependency to draw 300 dots.

     Points sit on a Fibonacci sphere rather than at random polar
     coordinates, which would band visibly at the poles. Depth
     drives radius and alpha, so the far side of the shell reads
     as further away rather than merely dimmer.                  */
  function field() {
    var c = document.getElementById('dots');
    if (!c) return;
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var N = 300, pts = [], w = 0, h = 0;
    var rx = 0, ry = 0, tx = 0, ty = 0;
    var GOLDEN = Math.PI * (1 + Math.sqrt(5));

    for (var i = 0; i < N; i++) {
      var t = (i + 0.5) / N;
      var phi = Math.acos(1 - 2 * t);
      var th = GOLDEN * i;
      pts.push([
        Math.sin(phi) * Math.cos(th),
        Math.sin(phi) * Math.sin(th),
        Math.cos(phi),
        i % 12 === 0            // every twelfth point carries the accent
      ]);
    }

    function size() {
      w = c.clientWidth; h = c.clientHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function paint(now) {
      ctx.clearRect(0, 0, w, h);
      // ease toward the pointer rather than snapping to it
      ry += (tx - ry) * 0.045;
      rx += (ty - rx) * 0.045;

      var yaw = now / 16000 + ry * 0.9;
      var pitch = rx * 0.5;
      var cy_ = Math.cos(yaw), sy_ = Math.sin(yaw);
      var cp = Math.cos(pitch), sp = Math.sin(pitch);
      var R = Math.min(w, h) * 0.38;
      var ox = w / 2, oy = h / 2;

      for (var i = 0; i < N; i++) {
        var p = pts[i];
        var x = p[0] * cy_ - p[2] * sy_;
        var z = p[0] * sy_ + p[2] * cy_;
        var y = p[1] * cp - z * sp;
        z = p[1] * sp + z * cp;

        var d = 2.8 / (2.8 + z);          // perspective divide
        var a = (d - 0.62) * 1.5;
        if (a <= 0.012) continue;
        if (a > 1) a = 1;

        ctx.beginPath();
        ctx.arc(ox + x * R * d, oy + y * R * d, 1.6 * d, 0, 6.283);
        ctx.fillStyle = p[3]
          ? 'rgba(255,92,56,' + (a * 0.85).toFixed(3) + ')'
          : 'rgba(237,237,234,' + (a * 0.42).toFixed(3) + ')';
        ctx.fill();
      }
    }

    size();
    if (reduce) { paint(0); return; }   // one static frame, no loop

    var raf = requestAnimationFrame(function loop(now) {
      paint(now);
      raf = requestAnimationFrame(loop);
    });

    window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 1.2;
      ty = (e.clientY / window.innerHeight - 0.5) * 0.8;
    }, { passive: true });

    document.addEventListener('visibilitychange', function () {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        raf = requestAnimationFrame(function loop(now) {
          paint(now);
          raf = requestAnimationFrame(loop);
        });
      }
    });
  }

  /* ── 7 · pointer tilt ─────────────────────────────────────
     Cards lean toward the cursor. The transform is written to the
     element itself, never to a custom property on a parent — a
     variable on the parent restyles every child on every frame.
     A CSS transition interpolates it, so a fast cursor retargets
     the motion instead of restarting it.

     Skipped entirely on touch, where :hover fires falsely on tap,
     and under reduced motion.                                    */
  function tilt() {
    if (reduce) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var MAX = 5.5;   // degrees; past about 8 it stops reading as a lean
    var REST = 'perspective(700px) rotateX(0deg) rotateY(0deg) translate3d(0,0,0)';

    var cards = document.querySelectorAll('.nbox, .jump a, .loop > li');
    Array.prototype.forEach.call(cards, function (el) {
      el.classList.add('tilt');
      var gated = el.hasAttribute('data-reveal');

      el.addEventListener('pointermove', function (e) {
        // never fight the reveal for control of the same transform
        if (gated && !el.classList.contains('in')) return;
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.classList.remove('is-off');
        el.style.transform =
          'perspective(700px) rotateX(' + (-py * MAX).toFixed(2) +
          'deg) rotateY(' + (px * MAX).toFixed(2) + 'deg) translate3d(0,-4px,0)';
      }, { passive: true });

      el.addEventListener('pointerleave', function () {
        el.classList.add('is-off');
        el.style.transform = REST;      // same function list, so it eases home
      });
    });
  }

  /* ── 6 · canvas chrome (v4 only) ───────────────────────
     The ruler's ticks are drawn in CSS so the bar survives without JS;
     only its numbers need measuring, because how many fit depends on
     the viewport. The clock is information rather than decoration, so
     it keeps running under reduced motion.                          */
  function canvas() {
    var nums = document.getElementById('ruleNums');
    if (nums) {
      var draw = function () {
        var w = window.innerWidth, out = '';
        for (var x = 0; x <= w; x += 100) {
          out += '<span style="left:' + x + 'px">' + x + '</span>';
        }
        nums.innerHTML = out;
      };
      draw();
      var queued = false;
      window.addEventListener('resize', function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; draw(); });
      });
    }

    var clock = document.getElementById('clock');
    if (clock) {
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var tick = function () {
        var d = new Date();
        clock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      };
      tick();
      setInterval(tick, 1000);
    }
  }

  /* -- 7 . the "you" cursor (v4 only) ------------------------------
     Trails the real pointer with a little lag so it reads as a second
     presence rather than a sticker glued to the arrow. Only ever runs
     on a real mouse, and never under reduced motion.               */
  function you() {
    var el = document.getElementById('you');
    if (!el || reduce) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var x = -200, y = -200, tx = -200, ty = -200, raf = null, live = false;

    function step() {
      raf = null;
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      if (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) raf = requestAnimationFrame(step);
    }

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!live) { live = true; x = tx; y = ty; el.classList.add('is-on'); }
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });

    document.documentElement.addEventListener('mouseleave', function () {
      el.classList.remove('is-on');
    });
    document.documentElement.addEventListener('mouseenter', function () {
      if (live) el.classList.add('is-on');
    });
  }

  /* -- 8 . split display headings into characters (v4 only) --------
     The heading keeps its whole string as an aria-label and the pieces
     are hidden from assistive tech, so this stays one word to a screen
     reader. Line breaks in the source are preserved.               */
  function letters() {
    var hs = document.querySelectorAll('[data-letters]');
    if (!hs.length || reduce) return;

    Array.prototype.forEach.call(hs, function (h) {
      // a <br> carries no character, so textContent would run the two
      // words together ("Selectedworks") in the label a screen reader reads
      var label = Array.prototype.map.call(h.childNodes, function (n) {
        return (n.nodeType === 1 && n.tagName === 'BR') ? ' ' : n.textContent;
      }).join('').replace(/\s+/g, ' ').trim();
      var i = 0;
      var frag = document.createDocumentFragment();

      Array.prototype.forEach.call(h.childNodes, function (node) {
        if (node.nodeType === 1 && node.tagName === 'BR') {
          frag.appendChild(node.cloneNode());
          return;
        }
        if (node.nodeType !== 3) { frag.appendChild(node.cloneNode(true)); return; }
        node.textContent.split('').forEach(function (ch) {
          if (ch === ' ' || ch === '\n') { frag.appendChild(document.createTextNode(' ')); return; }
          var sp = document.createElement('span');
          sp.textContent = ch;
          sp.style.setProperty('--i', i++);
          frag.appendChild(sp);
        });
      });

      h.textContent = '';
      h.appendChild(frag);
      h.setAttribute('aria-label', label);
      var kids = h.querySelectorAll('span');
      Array.prototype.forEach.call(kids, function (k) { k.setAttribute('aria-hidden', 'true'); });
    });
  }


  /* ── 8 · cover depth ──────────────────────────────────────
     Three planes trailing the pointer. The transforms are written
     to each element directly rather than to a custom property on
     .cover — a variable on the parent restyles every child on
     every frame. Each plane's CSS transition duration differs, so
     the far one lags the near one and the lag reads as depth; no
     animation loop runs at all.

     The delight budget lives here because a visitor meets the
     cover once. Nothing below the fold moves for style.        */
  function depth() {
    if (reduce) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var cover = document.querySelector('.cover');
    if (!cover) return;

    // [element, px of travel, degrees of turn]
    var planes = [];
    var add = function (sel, px, deg) {
      var found = cover.querySelectorAll(sel);
      for (var i = 0; i < found.length; i++) {
        // never fight another system for the same transform
        if (!found[i].style.transform) planes.push([found[i], px, deg]);
      }
    };
    // the editorial covers
    add('.cover__lead', 10, 1.1);
    add('.cover__stats', 20, 1.7);
    add('.cover__photo', 26, 2.0);
    // the canvas cover has no lead/photo columns; its depth lives in the
    // selection box, the sticky notes and the collaborator chips
    add('.cover__sel', 8, 0.9);
    add('.note--a, .note--b', 30, 2.4);
    add('.cur--a, .cur--b', 44, 3.2);
    if (!planes.length) return;

    var queued = false, mx = 0, my = 0;

    function write() {
      queued = false;
      for (var i = 0; i < planes.length; i++) {
        var el = planes[i][0], px = planes[i][1], dg = planes[i][2];
        /* rotate(var(--rot)) preserves a base rotation the stylesheet
           already set — the canvas notes sit at an angle, and writing a
           bare transform here would silently straighten them */
        el.style.transform =
          'translate3d(' + (mx * px).toFixed(2) + 'px,' + (my * px * 0.5).toFixed(2) +
          'px,0) rotateY(' + (mx * dg).toFixed(2) + 'deg) rotateX(' + (-my * dg * 0.7).toFixed(2) +
          'deg) rotate(var(--rot, 0deg))';
      }
    }

    cover.addEventListener('pointermove', function (e) {
      var r = cover.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5;
      my = (e.clientY - r.top) / r.height - 0.5;
      if (queued) return;
      queued = true;
      requestAnimationFrame(write);
    }, { passive: true });

    cover.addEventListener('pointerleave', function () {
      mx = 0; my = 0;
      if (!queued) { queued = true; requestAnimationFrame(write); }
    });

    /* the primary call to action is magnetic: it leans toward the
       cursor while the cursor is near it, and lets go on leave */
    var btn = cover.querySelector('.cover__cta .btn--dark');
    if (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var bx = (e.clientX - r.left) / r.width - 0.5;
        var by = (e.clientY - r.top) / r.height - 0.5;
        btn.style.transform =
          'translate3d(' + (bx * 9).toFixed(1) + 'px,' + (by * 5).toFixed(1) +
          'px,0) rotateY(' + (bx * 7).toFixed(1) + 'deg) rotateX(' + (-by * 7).toFixed(1) + 'deg)';
      }, { passive: true });
      btn.addEventListener('pointerleave', function () {
        btn.style.transform = 'translate3d(0,0,0) rotateY(0deg) rotateX(0deg)';
      });
    }
  }

  function init() {
    letters();
    reveals();
    counters();
    nav();
    rail();
    field();
    canvas();
    you();
    tilt();
    depth();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* ── journey: rotating hats in the cover ─────────────────────── */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var rot = document.querySelector('.j-rot');
  if (!rot) return;
  var hats = rot.children, i = 0;
  rot.classList.add('is-live');
  hats[0].classList.add('is-on');
  setInterval(function () {
    var prev = hats[i];
    i = (i + 1) % hats.length;
    prev.classList.remove('is-on'); prev.classList.add('is-off');
    hats[i].classList.remove('is-off'); hats[i].classList.add('is-on');
    /* park the following hat back below the line while it is invisible */
    hats[(i + 1) % hats.length].classList.remove('is-off');
  }, 1900);
})();

/* ── journey: the sideways ride ─────────────────────────────────
   The section grows tall enough to scroll through; its inner pane
   is sticky, and scroll progress becomes a horizontal translate.
   The white line is the same path as the dotted one, revealed by
   dash offset up to the reading point (55% across the view).     */
(function () {
  'use strict';
  var sec = document.querySelector('.j-ride');
  if (!sec) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pin = sec.querySelector('.j-ride__pin');
  var view = sec.querySelector('.j-ride__view');
  var track = sec.querySelector('.j-ride__track');
  var svg = sec.querySelector('.j-ride__svg');
  var ghost = sec.querySelector('.j-ride__ghost');
  var ink = sec.querySelector('.j-ride__ink');
  var bar = sec.querySelector('.j-ride__bar');
  var items = [].slice.call(sec.querySelectorAll('.j-line > li'));
  var stops = items.filter(function (li) { return li.hasAttribute('data-stop'); });
  var READ = 0.55;
  var st = null, raf = 0;

  stops.forEach(function (li, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = li.getAttribute('data-stop');
    b.addEventListener('click', function () { go(i); });
    bar.appendChild(b);
  });
  var btns = [].slice.call(bar.children);

  function smooth(p) {
    /* Catmull-Rom through the points, as cubic Bézier segments [x0,y0, x1,y1, x2,y2, x3,y3] */
    var s = [];
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      s.push([b[0], b[1], b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6,
              c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]]);
    }
    return s;
  }
  function toPath(s) {
    function f(n) { return n.toFixed(1); }
    return 'M' + f(s[0][0]) + ',' + f(s[0][1]) + s.map(function (q) {
      return ' C' + f(q[2]) + ',' + f(q[3]) + ' ' + f(q[4]) + ',' + f(q[5]) + ' ' + f(q[6]) + ',' + f(q[7]);
    }).join('');
  }
  /* how far the curve has bent away from stop i by the edge of its words.
     segs[i] arrives at stop i, segs[i + 1] leaves it. */
  function bend(segs, i, half) {
    var x = segs[i][6], y = segs[i][7], far = 0;
    [segs[i], segs[i + 1]].forEach(function (q) {
      for (var n = 0; n <= 60; n++) {
        var t = n / 60, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
        if (Math.abs(a * q[0] + b * q[2] + c * q[4] + d * q[6] - x) > half) continue;
        far = Math.max(far, Math.abs(a * q[1] + b * q[3] + c * q[5] + d * q[7] - y));
      }
    });
    return far;
  }

  function off() {
    sec.classList.remove('is-ride', 'is-moving', 'is-short', 'is-tiny');
    document.body.classList.remove('j-pinned');
    sec.style.height = '';
    track.style.cssText = '';
    view.scrollLeft = 0;
    items.forEach(function (li) {
      ['left', 'top', '--half', '--clear'].forEach(function (k) { li.style.removeProperty(k); }); /* keep the reveal's own delay */
      li.classList.remove('is-above', 'is-below', 'is-reached', 'is-here');
    });
    sec.style.removeProperty('--snap-h');
    st = null;
  }

  function layout() {
    if (window.innerWidth < 860 || reduce.matches) { off(); return; }
    sec.style.height = sec.offsetHeight + 'px'; /* hold the page still while measuring, or a short window (a phone on its side) jumps */
    sec.classList.add('is-ride');
    items.forEach(function (li) { li.classList.add('in'); });
    /* judged by the pinned pane, not the window: it keeps its height when a tablet's browser bar slides away */
    var pane = pin.clientHeight;
    sec.classList.toggle('is-short', pane <= 780);
    sec.classList.toggle('is-tiny', pane <= 680);
    var vw = view.clientWidth, vh = track.clientHeight;
    var gap = Math.max(340, Math.min(430, vw * 0.3));
    /* photo snaps are sized from the view height so they always fit */
    sec.style.setProperty('--snap-h', Math.round(Math.max(150, Math.min(230, vh * 0.4))) + 'px');
    var box = items.map(function (li) {
      var s = li.querySelector('.j-stop');
      return { w: s.offsetWidth, h: s.offsetHeight, photo: li.classList.contains('j-ph') };
    });
    /* every stop is centred on its dot: words sit inside the arch, never under the line.
       wide words get a wider arch, so the line bends around them and not into them */
    function arch(b) { return b.photo ? 0 : (b.w / 2 + 8) / 0.42; }
    var xs = [], x = vw * READ + 40;
    box.forEach(function (b, i) {
      var a = box[i - 1];
      if (a) x += Math.max(gap, (a.w + b.w) / 2 + 64, arch(a), arch(b));
      xs.push(x);
    });
    var tw = x + vw * (1 - READ) + 40;
    function wave(top, tall) {
      return smooth([[0, top + tall * 0.6]].concat(
        xs.map(function (px, i) { return [px, i % 2 ? top + tall : top]; }), [[tw, top + tall * 0.45]]));
    }
    /* the bend grows with the wave, so measure it once on a wave one unit tall */
    var unit = wave(0, 1), AIR = 14, NOTE = 54, fit = null;
    var bends = box.map(function (b, i) { return b.photo ? 0 : bend(unit, i, b.w / 2 + 8); });
    function clear(i, tall) { return box[i].photo ? 28 : Math.round(bends[i] * tall + AIR); }
    /* tallest wave that leaves room for every stop and every handwritten note; in a
       tight window, the one with the most room to spare */
    for (var tall = 240; tall >= 80; tall -= 4) {
      var lo = NOTE, hi = vh - NOTE - tall;
      for (var n = 0; n < box.length; n++) {
        var need = clear(n, tall) + box[n].h + 8;
        if (n % 2) lo = Math.max(lo, need - tall); else hi = Math.min(hi, vh - need);
      }
      var spare = hi - lo;
      if (spare < 0 || (fit && spare <= fit.spare)) continue;
      fit = { tall: tall, spare: spare, top: Math.min(hi, Math.max(lo, (vh - tall) / 2)) };
      if (spare >= 24) break;
    }
    if (!fit) { off(); return; } /* too short a window to ride: read it top to bottom instead */
    items.forEach(function (li, i) {
      var up = i % 2 === 0;
      li.classList.toggle('is-below', up);
      li.classList.toggle('is-above', !up);
      li.style.left = xs[i] + 'px';
      li.style.top = (up ? fit.top : fit.top + fit.tall) + 'px';
      li.style.setProperty('--half', Math.round(box[i].w / 2) + 'px');
      li.style.setProperty('--clear', clear(i, fit.tall) + 'px');
    });
    track.style.width = tw + 'px';
    svg.setAttribute('viewBox', '0 0 ' + tw + ' ' + vh);
    var d = toPath(wave(fit.top, fit.tall));
    ghost.setAttribute('d', d);
    ink.setAttribute('d', d);
    var len = ink.getTotalLength();
    /* x → length lookup, so the ink stops exactly at the reading point */
    var map = [];
    for (var k = 0; k <= 240; k++) { var l = len * k / 240; map.push([ink.getPointAtLength(l).x, l]); }
    ink.style.strokeDasharray = len + ' ' + len;
    var travel = tw - vw;
    sec.style.height = (window.innerHeight + travel * 0.7) + 'px'; /* 30% less scrolling than the track is long */
    /* the view rests scrolled this far, so the browser can push it left as well as right: see below */
    var home = Math.floor(travel);
    st = { vw: vw, tw: tw, travel: travel, home: home, xs: xs, len: len, map: map, sx: stops.map(function (li) { return xs[items.indexOf(li)]; }) };
    update();
    view.scrollLeft = home;
  }

  function lenAt(x) {
    var m = st.map;
    for (var i = 1; i < m.length; i++) {
      if (m[i][0] >= x) {
        var t = (x - m[i - 1][0]) / ((m[i][0] - m[i - 1][0]) || 1);
        return m[i - 1][1] + t * (m[i][1] - m[i - 1][1]);
      }
    }
    return st.len;
  }

  function update() {
    raf = 0;
    if (!st) return;
    var dist = sec.offsetHeight - window.innerHeight;
    var p = Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / (dist || 1)));
    var tx = st.tx = p * st.travel;
    track.style.transform = 'translate3d(' + (st.home - tx).toFixed(1) + 'px,0,0)';
    var head = tx + st.vw * READ;
    ink.style.strokeDashoffset = (st.len - lenAt(head)).toFixed(1);
    sec.classList.toggle('is-moving', p > 0.01);
    var r = sec.getBoundingClientRect();
    document.body.classList.toggle('j-pinned', r.top <= 1 && r.bottom >= window.innerHeight - 1);
    var here = -1;
    st.xs.forEach(function (x, i) { items[i].classList.toggle('is-reached', x <= head + 2); });
    st.sx.forEach(function (x, i) { if (x <= head + 2) here = i; });
    stops.forEach(function (li, i) { li.classList.toggle('is-here', i === here); });
    btns.forEach(function (b, i) { b.classList.toggle('is-here', i === here); });
    var on = btns[here];
    if (on && bar.scrollWidth > bar.clientWidth) {
      var want = on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2;
      if (Math.abs(bar.scrollLeft - want) > 40) bar.scrollLeft = want;
    }
  }

  /* scroll the page until the track has moved tx */
  function slide(tx, behavior) {
    var top = sec.getBoundingClientRect().top + window.scrollY;
    var dist = sec.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + Math.min(1, Math.max(0, tx / (st.travel || 1))) * dist, behavior: behavior });
  }
  /* scroll the page until track position x is at the reading point */
  function ride(x, behavior) { slide(x - st.vw * READ + 4, behavior); }
  function go(i) {
    if (!st) { stops[i].scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    goal = i;
    ride(st.sx[i], 'smooth');
  }

  /* Another window size spreads the stops differently, and turning a tablet swaps the ride for
     the list. So whenever the page comes to rest, remember where the reader is (how far along the
     journey, or else which words are at reading height), and return there after a new layout. */
  var LINE = 0.42; /* reading height, as a share of the window */
  var blocks = [].filter.call(document.querySelectorAll('main p, main li, main h1, main h2, main h3, main dl, .j-book__stage, .j-deck__table, .j-deck__card, .j-foot p'),
    function (el) { return !el.closest('.j-line'); });
  var place = null, kept = -1, goal = -1, moved = -1e4, rest = 0;

  function shape() { return document.documentElement.clientWidth + (st ? st.xs.join() : 'list'); }
  /* where every stop is, sideways or top to bottom, and where the last one ends */
  function marks() {
    if (st) return st.xs.concat(st.tw);
    var r = items.map(function (li) { return li.getBoundingClientRect(); });
    return r.map(function (q) { return q.top + q.height / 2; }).concat(r[r.length - 1].bottom);
  }
  function note() {
    if (place && place.shape === shape() && Math.abs(window.scrollY - kept) < 2) return; /* not moved since the last turn: turning back ends on the very same spot */
    place = null;
    if (window.scrollY < 2) return;
    var h = window.innerHeight, y = h * LINE, r = sec.getBoundingClientRect(), list = sec.querySelector('.j-line').getBoundingClientRect();
    if (st ? st.tx > 0 && st.tx < st.travel : list.top <= y && list.bottom >= y) {
      var m = marks(), v = st ? st.tx + st.vw * READ : y, i = 0;
      while (i < items.length - 1 && m[i + 1] <= v + 2) i++;
      place = { i: i, on: (v - m[i]) / (m[i + 1] - m[i]) };
    } else if (st && r.top <= y && r.bottom >= y) { /* at rest on the first or the last view of the ride */
      place = st.tx ? { el: sec, f: 1, y: 1, d: r.bottom - h } : { el: sec, f: 0, y: 0, d: r.top };
    } else {
      var best = 1e9;
      blocks.forEach(function (el) {
        var q = el.getBoundingClientRect();
        if (!q.height) return;
        var off = Math.max(q.top - y, y - q.bottom, 0) * 50 + q.height;
        if (off >= best) return;
        var f = Math.min(1, Math.max(0, (y - q.top) / q.height));
        best = off; place = { el: el, f: f, y: LINE, d: q.top + f * q.height - y };
      });
    }
    if (place) place.shape = shape();
  }
  function back(p) {
    if (!p || p.shape === shape()) return; /* nothing moved, as when a phone's browser bar slides away */
    if (p.el) {
      var q = p.el.getBoundingClientRect();
      if (q.height) window.scrollTo({ top: window.scrollY + q.top + p.f * q.height - p.y * window.innerHeight - p.d, behavior: 'instant' });
    } else {
      var m = marks(), v = m[p.i] + p.on * (m[p.i + 1] - m[p.i]);
      if (st) ride(v - 4, 'instant');
      else window.scrollTo({ top: window.scrollY + v - window.innerHeight * LINE, behavior: 'instant' });
    }
    update();
  }
  function settle(p) {
    if (!p) { note(); return; }
    back(p);
    place = p; place.shape = shape(); kept = window.scrollY;
  }

  /* When a Tab press, a page search or a link to a word lands on something off to the side, the
     browser pushes the view sideways to show it. Put the view back and ride there instead. */
  var tab = false;
  window.addEventListener('keydown', function (e) { tab = e.key === 'Tab'; });
  window.addEventListener('keyup', function () { tab = false; });
  track.addEventListener('focusin', function (e) {
    if (!st || !tab) return;
    view.scrollLeft = st.home;
    var r = e.target.getBoundingClientRect();
    if (r.left >= 0 && r.right <= st.vw) return;
    ride(st.xs[items.indexOf(e.target.closest('.j-line > li'))], 'instant');
    update();
  });
  view.addEventListener('scroll', function () {
    if (!st) return;
    var dx = view.scrollLeft - st.home;
    view.scrollTop = 0;
    if (Math.abs(dx) < 1) return;
    view.scrollLeft = st.home;
    slide(st.tx + dx, 'instant'); /* a set place, not a step: a link to words arrives here from the top of the page */
    update();
  });

  window.addEventListener('scroll', function () {
    if (!raf) raf = requestAnimationFrame(update);
    if (Math.abs(window.scrollY - kept) >= 2) moved = performance.now(); /* our own step back after a turn is no movement */
    clearTimeout(rest);
    rest = setTimeout(function () { goal = -1; note(); }, 120);
  }, { passive: true });
  var rt = 0, at = null;
  window.addEventListener('resize', function () {
    /* still gliding to a stop? then that stop is the place. Any other movement is left to finish by itself */
    if (!rt) at = performance.now() - moved > 120 ? place : goal < 0 ? null : { i: items.indexOf(stops[goal]), on: 0, shape: shape() };
    clearTimeout(rt);
    rt = setTimeout(function () { rt = 0; layout(); settle(at); at = null; }, 150);
  });
  /* the reader moves on while the window is still changing: follow them, don't pull them back */
  ['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach(function (t) {
    window.addEventListener(t, function (e) {
      if (t === 'keydown' && !/^(Arrow|Page|Home|End|Tab| )/.test(e.key)) return;
      at = null; goal = -1;
    }, { passive: true });
  });
  if (reduce.addEventListener) reduce.addEventListener('change', function () { var p = place; layout(); settle(p); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  layout();
})();

/* ── journey: the reading shelf (spines flip to covers) ─────────── */
(function () {
  'use strict';
  var row = document.querySelector('.j-rq__row');
  if (!row) return;
  var info = document.querySelector('.j-rq__info');
  var books = row.querySelectorAll('.j-bk');
  function q(c) { return info.querySelector(c); }
  function show(b) {
    [].forEach.call(books, function (x) { x.classList.toggle('is-on', x === b && !x.classList.contains('j-bk--next')); });
    q('.j-rq__n').textContent = b.getAttribute('data-n');
    q('.j-rq__cat').textContent = b.getAttribute('data-cat');
    q('.j-rq__t').textContent = b.getAttribute('data-title');
    var by = b.getAttribute('data-by');
    q('.j-rq__by').textContent = by ? '\u2014 ' + by : '';
  }
  [].forEach.call(books, function (b) {
    b.addEventListener('mouseenter', function () { show(b); });
    b.addEventListener('focus', function () { show(b); });
    if (b.tagName === 'BUTTON') b.addEventListener('click', function () { show(b); });
  });
  show(books[0]);
  if (window.innerWidth <= 700) books[0].classList.remove('is-on');
})();

/* ── journey: draggable stickers on the cover ─────────────────── */
(function () {
  'use strict';
  [].forEach.call(document.querySelectorAll('.j-st'), function (el) {
    var sx = 0, sy = 0, dx = 0, dy = 0, id = null;
    el.addEventListener('pointerdown', function (e) {
      id = e.pointerId; el.setPointerCapture(id);
      sx = e.clientX - dx; sy = e.clientY - dy;
      el.classList.add('is-drag');
    });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      dx = e.clientX - sx; dy = e.clientY - sy;
      el.style.setProperty('--dx', dx + 'px');
      el.style.setProperty('--dy', dy + 'px');
    });
    function end(e) { if (e.pointerId !== id) return; id = null; el.classList.remove('is-drag'); }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  });
})();

/* ── journey: the behind-the-scenes clip plays only while visible ── */
(function () {
  'use strict';
  var v = document.querySelector('.j-snap--clip video');
  if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { v.pause(); }
    });
  }, { threshold: 0.3 }).observe(v);
})();

/* ── photo book: turn leaves ─────────────────────────────────── */
(function () {
  var book = document.querySelector('.j-book');
  if (!book) return;
  var leaves = [].slice.call(book.querySelectorAll('.j-book__leaf'));
  var count = book.querySelector('.j-book__count');
  var prev = book.querySelector('[data-dir="-1"]');
  var next = book.querySelector('[data-dir="1"]');
  var at = 0; // number of leaves turned
  var last = leaves.length - 1; // the final leaf never turns: its back is blank
  function paint() {
    leaves.forEach(function (l, i) {
      var turned = i < at;
      l.classList.toggle('is-turned', turned);
      // turned leaves stack on the left (last turned on top); unturned on the right (first on top)
      l.style.zIndex = turned ? (i + 1) : (leaves.length - i);
    });
    book.classList.toggle('is-open', at > 0);
    /* a button must not keep focus while disabled, or the arrow keys go dead */
    if (at === 0 && document.activeElement === prev) next.focus();
    if (at === last && document.activeElement === next) prev.focus();
    prev.disabled = at === 0;
    next.disabled = at === last;
    count.textContent = at === 0 ? 'cover' : at === last ? 'page ' + (at * 2 - 1) : 'pages ' + (at * 2 - 1) + '–' + (at * 2);
  }
  function go(d) { at = Math.max(0, Math.min(last, at + d)); paint(); }
  prev.addEventListener('click', function () { go(-1); });
  next.addEventListener('click', function () { go(1); });
  /* which half of the book was clicked decides the direction, so quick clicks
     mid-turn read as "next, next" rather than flipping the same page back */
  var stage = book.querySelector('.j-book__stage');
  stage.addEventListener('click', function (e) {
    if (window.innerWidth < 700 || e.target.closest('button')) return;
    if (!e.target.closest('.j-book__leaf')) return;
    var r = stage.getBoundingClientRect();
    go(e.clientX >= r.left + r.width / 2 ? 1 : -1);
  });
  book.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
  });
  paint();
})();

/* ── scribbles draw themselves when seen ─────────────────────── */
(function () {
  var marks = document.querySelectorAll('.j-mark, .j-hint');
  if (!('IntersectionObserver' in window)) { [].forEach.call(marks, function (m) { m.classList.add('is-drawn'); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-drawn'); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  [].forEach.call(marks, function (m) { io.observe(m); });
})();

/* ── night-owl switch ────────────────────────────────────────── */
(function () {
  var root = document.documentElement, btns = document.querySelectorAll('[data-night]');
  function set(on) {
    root.classList.toggle('is-night', on);
    [].forEach.call(btns, function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    try { localStorage.setItem('vv-night', on ? '1' : '0'); } catch (e) {}
  }
  var saved = null; try { saved = localStorage.getItem('vv-night'); } catch (e) {}
  set(saved === '1');
  [].forEach.call(btns, function (b) { b.addEventListener('click', function () { set(!root.classList.contains('is-night')); }); });
})();

/* ── easter egg: type "fix" ──────────────────────────────────── */
(function () {
  var buf = '', busy = false;
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key.length !== 1) return;
    buf = (buf + e.key.toLowerCase()).slice(-3);
    if (buf === 'fix' && !busy) {
      busy = true; buf = '';
      var d = document.createElement('div');
      d.className = 'j-fixed'; d.setAttribute('role', 'status');
      d.textContent = '\uD83D\uDD27 fixed it. told you.';
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); busy = false; }, 2500);
    }
  });
})();

/* ── say hi: copy email ──────────────────────────────────────── */
(function () {
  var b = document.querySelector('.j-say__copy');
  if (!b) return;
  b.addEventListener('click', function () {
    var v = b.getAttribute('data-copy');
    function done() { b.textContent = 'copied \u2713'; b.classList.add('is-done'); setTimeout(function () { b.textContent = 'copy email'; b.classList.remove('is-done'); }, 1800); }
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () { location.href = 'mailto:' + v; });
    else location.href = 'mailto:' + v;
  });
})();

/* ── soundtrack: in-page player (YouTube IFrame API, loaded on first play) ── */
(function () {
  var deck = document.querySelector('.j-deck');
  if (!deck) return;
  var TRACKS = [
    { id: 'AlvUuGJccKs', s: 12, t: 'Tere Liye', by: 'Atif Aslam & Shreya Ghoshal', tag: 'HINDI', lbl: 'var(--t-red)' },
    { id: '-s27asxWaTc', s: 2, t: 'Munbe Vaa', by: 'Lofi mix · A.R. Rahman', tag: 'TAMIL LOFI', lbl: 'var(--t-pop)' },
    { id: 'pjdXcEDF6Ag', s: 3, t: 'Zara Zara', by: 'DJ Aftab lofi · Bombay Jayashri', tag: 'HINDI LOFI', lbl: '#F3E9D2' },
    { id: 't2VaF0ZX65w', s: 2, t: 'Judaai', by: 'Rekha Bhardwaj & Arijit Singh', tag: 'HINDI', lbl: 'var(--t-red-d)' },
    { id: 'GWKF5w0LO3U', s: 1, t: 'Kannazhaga', by: 'Keerthana Vijay', tag: 'TAMIL', lbl: 'var(--t-pop)' },
    { id: 'BCh51xK8u4o', s: 1, t: 'Pookal Pookum', by: 'Keerthana Vijay', tag: 'TAMIL', lbl: 'var(--t-red)' }
  ];
  var cur = 0, player = null, ready = false, apiAsked = false, seeking = false, errs = 0;
  function el(id) { return document.getElementById(id); }
  var cds = [].slice.call(document.querySelectorAll('.j-tunes__list .j-cd'));
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function paint(i) {
    var tr = TRACKS[i];
    el('deck-eyebrow').textContent = 'TRACK 0' + (i + 1) + ' / 06 · ' + tr.tag;
    el('deck-title').textContent = tr.t;
    el('deck-by').textContent = tr.by;
    el('deck-label').style.background = tr.lbl;
    el('deck-yt').href = 'https://www.youtube.com/watch?v=' + tr.id;
    el('deck-bar').value = 0; el('deck-cur').textContent = '0:00'; el('deck-dur').textContent = '–:––';
    cds.forEach(function (c, j) { c.classList.toggle('is-on', j === i); });
  }
  function setPlaying(on) {
    deck.classList.toggle('is-playing', on);
    el('deck-play').setAttribute('aria-label', on ? 'Pause' : 'Play');
    el('deck-play-ic').setAttribute('d', on ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z');
  }
  function tick() {
    if (!ready || !player.getDuration) return;
    var o = TRACKS[cur].s || 0;
    var d = (player.getDuration() || 0) - o, c = (player.getCurrentTime() || 0) - o;
    if (c < -0.75 && player.seekTo) { player.seekTo(o, true); c = 0; }
    if (c < 0) c = 0;
    if (d > 0 && !seeking) {
      el('deck-dur').textContent = fmt(d);
      el('deck-bar').value = Math.round(c / d * 100);
      el('deck-cur').textContent = fmt(c);
    }
  }
  function play(i) {
    cur = (i + TRACKS.length) % TRACKS.length;
    paint(cur);
    if (ready) { player.loadVideoById({ videoId: TRACKS[cur].id, startSeconds: TRACKS[cur].s || 0 }); return; }
    if (apiAsked) return;
    apiAsked = true;
    window.onYouTubeIframeAPIReady = function () {
      player = new YT.Player('yt-slot', {
        host: 'https://www.youtube-nocookie.com',
        width: '100%', height: '100%',
        videoId: TRACKS[cur].id,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: TRACKS[cur].s || 0 },
        events: {
          onReady: function () { ready = true; setInterval(tick, 500); },
          onStateChange: function (e) {
            if (e.data === YT.PlayerState.PLAYING) { setPlaying(true); errs = 0; }
            else if (e.data === YT.PlayerState.PAUSED) setPlaying(false);
            else if (e.data === YT.PlayerState.ENDED) { setPlaying(false); play(cur + 1); }
          },
          onError: function () { errs += 1; if (errs < TRACKS.length) play(cur + 1); }
        }
      });
    };
    var sc = document.createElement('script');
    sc.src = 'https://www.youtube.com/iframe_api';
    sc.onerror = function () { apiAsked = false; window.open('https://www.youtube.com/watch?v=' + TRACKS[cur].id, '_blank', 'noopener'); };
    document.head.appendChild(sc);
  }
  el('deck-play').addEventListener('click', function () {
    if (!ready) { play(cur); return; }
    if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo(); else player.playVideo();
  });
  var ss = el('deck-ss');
  if (ss) ss.addEventListener('click', function () { el('deck-play').click(); });
  el('deck-prev').addEventListener('click', function () { play(cur - 1); });
  el('deck-next').addEventListener('click', function () { play(cur + 1); });
  el('deck-bar').addEventListener('input', function () {
    seeking = true;
    if (ready && player.getDuration()) {
      var o = TRACKS[cur].s || 0;
      el('deck-cur').textContent = fmt((player.getDuration() - o) * this.value / 100);
    }
  });
  el('deck-bar').addEventListener('change', function () {
    seeking = false;
    if (ready && player.getDuration()) {
      var o = TRACKS[cur].s || 0;
      player.seekTo(o + (player.getDuration() - o) * this.value / 100, true);
    }
  });
  cds.forEach(function (c, j) { c.addEventListener('click', function () { play(j); }); });
  paint(0);
})();
