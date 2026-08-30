/* ==========================================================================
   Ceylon.business — site script
   Handles: sector-card scroll reveal, and the Colombo trade-lane map
   (fetches trade-map.svg, inlines it so CSS/JS can animate it, wires each
   shipment dot to travel along its lane's exact curve, and only starts
   animating once the map is in view). Respects prefers-reduced-motion
   throughout.
   ========================================================================== */

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- sector card reveal ---------------- */
(function () {
  const cards = document.querySelectorAll('.card');
  if (!cards.length) return;

  if (prefersReduced) {
    cards.forEach((c) => c.classList.add('in'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  cards.forEach((c, i) => {
    c.style.transitionDelay = (i % 2) * 0.08 + 's';
    io.observe(c);
  });
})();

/* ---------------- trade-lane map ---------------- */
(function () {
  const frame = document.getElementById('tmFrame');
  if (!frame) return;

  const src = frame.getAttribute('data-tm-src') || 'trade-map.svg';
  frame.classList.add('tm-loading');

  fetch(src)
    .then((res) => {
      if (!res.ok) throw new Error('trade-map: failed to load ' + src);
      return res.text();
    })
    .then((markup) => {
      frame.innerHTML = markup;
      const svg = frame.querySelector('#ceylonTradeMap');
      if (!svg) return;
      wireShipments(svg);
      revealWhenVisible(frame);
    })
    .catch((err) => {
      console.error(err);
    });

  function wireShipments(svg) {
    if (prefersReduced) return; // CSS already hides shipments/pulses in this mode

    const lanes = svg.querySelectorAll('.tm-lane');
    svg.querySelectorAll('.tm-shipment').forEach((dot) => {
      const laneIndex = parseInt(dot.getAttribute('data-lane'), 10);
      const lane = lanes[laneIndex];
      if (!lane) return;

      const d = lane.getAttribute('d');
      const speed = lane.getAttribute('data-speed') || 'medium';
      const duration = { slow: '7s', medium: '4.5s', fast: '2.6s' }[speed] || '4.5s';

      // Use the lane's own curve as the motion path so the dot travels
      // exactly along the trade lane instead of a straight line.
      dot.style.offsetPath = `path('${d}')`;
      dot.style.animationDuration = duration;
      dot.style.animationDelay = `${(laneIndex * 0.6).toFixed(1)}s`;
    });
  }

  function revealWhenVisible(el) {
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      el.classList.remove('tm-loading');
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.classList.remove('tm-loading');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    io.observe(el);
  }
})();
