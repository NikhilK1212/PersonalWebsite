/* Pencil laser: click and drag on empty page space to draw a glowing red
   line from the pencil tip that fades away behind it, like Excalidraw's
   laser pointer. Mouse only (touch keeps scrolling), never starts on
   links, buttons or form fields, and is off under reduced motion. */
(function () {
  'use strict';

  if (!window.matchMedia) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(pointer: fine)').matches) return;

  var DECAY = 850;        // ms a point stays visible
  var MAX_W = 5;          // line width at the pencil tip
  var MIN_W = 0.5;        // width just before a point disappears
  var SKIP = 'a, button, input, textarea, select, label, summary, [contenteditable]';

  var color = getComputedStyle(document.documentElement).getPropertyValue('--accent-line').trim() || '#e2483a';
  var cv = document.createElement('canvas');
  cv.className = 'laser-canvas';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');

  var dpr = 1, w = 0, h = 0;
  function resize() {
    dpr = window.devicePixelRatio || 1;
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  var pts = [], stroke = 0, drawing = false, raf = 0;

  function add(e) {
    var list = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
    if (!list.length) list = [e];
    var now = performance.now();
    for (var i = 0; i < list.length; i++) {
      pts.push({ x: list[i].clientX, y: list[i].clientY, t: now, s: stroke });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }

  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest && e.target.closest(SKIP)) return;
    drawing = true;
    stroke++;
    add(e);
  });
  window.addEventListener('pointermove', function (e) { if (drawing) add(e); });
  function stop() { drawing = false; }
  window.addEventListener('pointerup', stop);
  window.addEventListener('pointercancel', stop);
  window.addEventListener('blur', stop);
  // While drawing, a drag should not select text or drag images around.
  document.addEventListener('selectstart', function (e) { if (drawing) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (drawing) e.preventDefault(); });

  function frame() {
    raf = 0;
    var now = performance.now();
    while (pts.length && now - pts[0].t > DECAY) pts.shift();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      if (a.s !== b.s) continue;
      var life = 1 - (now - b.t) / DECAY;
      ctx.lineWidth = MIN_W + (MAX_W - MIN_W) * life;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    if (pts.length || drawing) raf = requestAnimationFrame(frame);
  }
})();
