const mirno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Lebdeće note u pozadini
if (!mirno) {
  const sloj = document.createElement("div");
  sloj.className = "notes";
  sloj.setAttribute("aria-hidden", "true");
  const znaci = ["♪", "♫", "♬", "♩", "★"];
  for (let i = 0; i < 18; i++) {
    const n = document.createElement("span");
    n.textContent = znaci[i % znaci.length];
    n.style.left = Math.random() * 100 + "%";
    n.style.fontSize = 14 + Math.random() * 26 + "px";
    n.style.animationDuration = 9 + Math.random() * 12 + "s";
    n.style.animationDelay = -Math.random() * 20 + "s";
    sloj.append(n);
  }
  document.body.prepend(sloj);
}

export function konfete(kolicina = 180) {
  if (mirno) return;
  const c = document.createElement("canvas");
  c.className = "confetti";
  c.width = innerWidth;
  c.height = innerHeight;
  document.body.append(c);
  const x = c.getContext("2d");
  const boje = ["#ff3d9a", "#35e0ff", "#ffd24a", "#9b6bff", "#4dffa0"];
  const p = Array.from({ length: kolicina }, () => ({
    x: Math.random() * c.width,
    y: -Math.random() * c.height,
    vx: (Math.random() - 0.5) * 3,
    vy: 2 + Math.random() * 4,
    w: 6 + Math.random() * 7,
    r: Math.random() * 6,
    boja: boje[Math.floor(Math.random() * boje.length)]
  }));
  const kraj = performance.now() + 5000;
  (function crtaj(t) {
    x.clearRect(0, 0, c.width, c.height);
    for (const k of p) {
      k.x += k.vx; k.y += k.vy; k.r += 0.12;
      x.save();
      x.translate(k.x, k.y);
      x.rotate(k.r);
      x.fillStyle = k.boja;
      x.fillRect(-k.w / 2, -k.w / 4, k.w, (k.w / 2) * Math.abs(Math.cos(k.r)) + 1);
      x.restore();
    }
    if (t < kraj) requestAnimationFrame(crtaj);
    else c.remove();
  })(performance.now());
}
