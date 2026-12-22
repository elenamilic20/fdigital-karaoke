import { db, collection, doc, setDoc, deleteDoc, onSnapshot, serverTimestamp } from "./db.js";
import { NAGRADE } from "./nagrade.js";
import { el, toast, greska } from "./common.js";

const $ = (s) => document.querySelector(s);
let timovi = [], izbori = {}, glasovi = [], otvoreno = false, objavljeno = false, uid = null, odjave = [];
const nacrt = {};

export function postaviTimove(t) { timovi = t; crtaj(); }

export function pokreni(user) {
  odjave.forEach((f) => f());
  odjave = [];
  uid = user?.uid ?? null;
  if (!uid) return;
  odjave = [
    onSnapshot(collection(db, "picks"), (s) => {
      izbori = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); crtaj();
    }, greska),
    onSnapshot(collection(db, "votes"), (s) => { glasovi = s.docs.map((d) => d.data()); crtaj(); }, greska),
    onSnapshot(collection(db, "config"), (s) => {
      otvoreno = !!s.docs.find((d) => d.id === "glasanje")?.data().open; crtaj();
    }, greska),
    onSnapshot(collection(db, "awards"), (s) => { objavljeno = s.size > 0; crtaj(); }, greska)
  ];
}

// Tim (ili timovi, ako je nerešeno) sa najviše glasova
function pobednici(idjevi) {
  const broj = {};
  for (const id of idjevi) if (timovi.some((t) => t.id === id)) broj[id] = (broj[id] ?? 0) + 1;
  const max = Math.max(0, ...Object.values(broj));
  return { glasova: max, timovi: timovi.filter((t) => max && broj[t.id] === max).map((t) => ({ name: t.name, emoji: t.emoji })) };
}

function crtaj() {
  if (!uid) return;
  $("#glasStatus").textContent = `Glasanje publike je ${otvoreno ? "OTVORENO" : "zatvoreno"} · glasova: ${glasovi.length}`;
  $("#glasanjeDugme").textContent = otvoreno ? "Zatvori glasanje" : "Otvori glasanje publike";
  $("#sakrij").hidden = !objavljeno;

  $("#izbor").replaceChildren(...NAGRADE.map((n) => {
    const red = el("label", "izbor", `${n.ikona} ${n.naziv}`);
    const s = el("select");
    s.append(new Option("— izaberi tim —", ""), ...timovi.map((t) => new Option(`${t.emoji} ${t.name}`, t.id)));
    s.value = nacrt[n.id] ?? izbori[uid]?.values[n.id] ?? "";
    s.onchange = () => { nacrt[n.id] = s.value; };
    red.append(s);
    return red;
  }));
}

$("#sacuvajIzbor").onclick = async () => {
  const values = { ...(izbori[uid]?.values ?? {}), ...nacrt };
  try {
    await setDoc(doc(db, "picks", uid), { uid, values });
    toast("Tvoj izbor je sačuvan.");
  } catch (err) { greska(err); }
};

$("#glasanjeDugme").onclick = async () => {
  try { await setDoc(doc(db, "config", "glasanje"), { open: !otvoreno }); } catch (err) { greska(err); }
};

$("#objavi").onclick = async () => {
  const stavke = NAGRADE.map((n) => ({ naziv: n.naziv, ikona: n.ikona, ...pobednici(Object.values(izbori).map((i) => i.values[n.id])) }));
  const publika = pobednici(glasovi.map((g) => g.teamId));
  const prazne = stavke.filter((s) => !s.timovi.length).map((s) => s.naziv);
  if (!publika.timovi.length) prazne.push("Nagrada publike");
  const poruka = prazne.length
    ? `Bez pobednika su: ${prazne.join(", ")}. Ipak objaviti?`
    : "Objaviti nagrade? Glasanje publike se zatvara.";
  if (!confirm(poruka)) return;
  try {
    await setDoc(doc(db, "config", "glasanje"), { open: false });
    await setDoc(doc(db, "awards", "nagrade"), { publika, stavke, at: serverTimestamp() });
    toast("Nagrade su na rang listi!");
  } catch (err) { greska(err); }
};

$("#sakrij").onclick = async () => {
  try { await deleteDoc(doc(db, "awards", "nagrade")); } catch (err) { greska(err); }
};
