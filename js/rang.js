import { db, collection, onSnapshot } from "./db.js";
import { RUNDE, el, greska } from "./common.js";
import { konfete } from "./effects.js";

const $ = (s) => document.querySelector(s);
let rezultati = {};
let prikaz = "ukupno";
let prethodno = null; // koliko je rundi bilo objavljeno

function redovi() {
  const izvori = prikaz === "ukupno" ? Object.values(rezultati) : [rezultati[prikaz]].filter(Boolean);
  const mapa = new Map();
  for (const res of izvori) {
    for (const x of res.rows) {
      const t = mapa.get(x.teamId) ?? { name: x.name, emoji: x.emoji, points: 0 };
      t.points = Math.round((t.points + x.points) * 100) / 100;
      mapa.set(x.teamId, t);
    }
  }
  const lista = [...mapa.values()].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, "sr"));
  // Isti broj poena = isto mesto
  lista.forEach((t, i) => { t.mesto = i && t.points === lista[i - 1].points ? lista[i - 1].mesto : i + 1; });
  return lista;
}

function brojac(node, cilj) {
  const start = performance.now();
  (function korak(t) {
    const p = Math.min((t - start) / 1200, 1);
    node.textContent = p === 1 ? cilj : (cilj * p).toFixed(1);
    if (p < 1) requestAnimationFrame(korak);
  })(start);
}

function crtaj() {
  $("#tabovi").replaceChildren(...[...RUNDE.map((r) => ["r" + r, "Runda " + r]), ["ukupno", "Ukupno"]].map(([id, naziv]) => {
    const b = el("button", "tab" + (id === prikaz ? " on" : ""), naziv);
    b.disabled = id !== "ukupno" && !rezultati[id];
    b.onclick = () => { prikaz = id; crtaj(); };
    return b;
  }));

  const lista = redovi();
  const sve = RUNDE.every((r) => rezultati["r" + r]);
  $("#naslov").textContent = prikaz === "ukupno"
    ? (sve ? "Konačan poredak 🏆" : "Trenutni poredak")
    : `Rezultati: runda ${prikaz.slice(1)}`;
  $("#cekanje").hidden = lista.length > 0;

  const podium = $("#podium");
  podium.replaceChildren(...lista.slice(0, 3).map((t, i) => {
    const s = el("div", `step p${i + 1}`);
    const poeni = el("strong", "pts");
    s.append(el("div", "big", t.emoji), el("div", "name", t.name), poeni, el("div", "block", String(t.mesto)));
    brojac(poeni, t.points);
    return s;
  }));

  const max = lista[0]?.points || 1;
  $("#ostali").replaceChildren(...lista.slice(3).map((t, i) => {
    const li = el("li", "rank");
    li.style.animationDelay = i * 0.08 + "s";
    li.style.setProperty("--w", (t.points / max) * 100 + "%");
    li.append(el("b", "", t.mesto + "."), el("span", "name", `${t.emoji} ${t.name}`), el("strong", "pts", String(t.points)));
    return li;
  }));
}

onSnapshot(collection(db, "results"), (snap) => {
  rezultati = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
  const n = snap.size;
  if (prikaz !== "ukupno" && !rezultati[prikaz]) prikaz = "ukupno";
  if (prethodno !== null && n > prethodno) {
    // nova runda: prvo pokaži nju, uz konfete
    const poslednja = RUNDE.filter((r) => rezultati["r" + r]).pop();
    prikaz = n === RUNDE.length ? "ukupno" : "r" + poslednja;
    konfete(n === RUNDE.length ? 450 : 200);
  }
  prethodno = n;
  crtaj();
}, greska);

$("#ceo").onclick = () => document.fullscreenElement
  ? document.exitFullscreen()
  : document.documentElement.requestFullscreen?.();
