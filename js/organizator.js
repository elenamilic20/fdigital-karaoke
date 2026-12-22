import { app, db, collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch, serverTimestamp } from "./db.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { KRITERIJUMI } from "./firebase-config.js";
import { RUNDE, NAZIVI, el, toast, greska } from "./common.js";
import { konfete } from "./effects.js";
import { pokreni, postaviTimove } from "./nagrade-admin.js";

const auth = getAuth(app);
const $ = (s) => document.querySelector(s);

let timovi = [];
let ocene = [];        // sve ocene svih sudija
let rezultati = {};    // završene runde
let runda = null;      // izabrana runda
let ucitano = { teams: false, scores: false, results: false };
const nacrt = {};      // ocene koje još nisu sačuvane
let odjave = [];

$("#login").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await signInWithEmailAndPassword(auth, $("#email").value.trim(), $("#lozinka").value);
  } catch (err) {
    console.error(err);
    toast("Pogrešan email ili lozinka.", true);
  }
});
$("#odjava").onclick = () => signOut(auth);

onAuthStateChanged(auth, (prijavljen) => {
  // anonimni nalozi su glasači, ne organizatori
  const user = prijavljen && !prijavljen.isAnonymous ? prijavljen : null;
  pokreni(user);
  odjave.forEach((f) => f());
  odjave = [];
  ucitano = { teams: false, scores: false, results: false };
  runda = null;
  $("#prijavaBox").hidden = !!user;
  $("#panel").hidden = !user;
  if (!user) return;
  $("#ko").textContent = user.email;

  const nema = (err) => {
    console.error(err);
    toast("Ovaj nalog nema pristup. Proveri email u Firestore pravilima.", true);
  };
  odjave = [
    onSnapshot(collection(db, "teams"), (s) => {
      timovi = s.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => a.name.localeCompare(b.name, "sr"));
      ucitano.teams = true; crtaj(); postaviTimove(timovi);
    }, nema),
    onSnapshot(collection(db, "scores"), (s) => {
      ocene = s.docs.map((d) => d.data());
      ucitano.scores = true; crtaj();
    }, nema),
    onSnapshot(collection(db, "results"), (s) => {
      rezultati = Object.fromEntries(s.docs.map((d) => [d.id, d.data()]));
      ucitano.results = true; crtaj();
    }, nema)
  ];
});

$("#pretraga").addEventListener("input", crtaj);

const zbir = (vrednosti) => KRITERIJUMI.reduce((a, k) => a + (vrednosti[k.id] ?? 0), 0);

function ocenaTima(teamId, r) {
  const sve = ocene.filter((o) => o.teamId === teamId && o.round === r);
  const prosek = sve.length ? sve.reduce((a, o) => a + zbir(o.values), 0) / sve.length : 0;
  return { broj: sve.length, prosek: Math.round(prosek * 100) / 100 };
}

function crtaj() {
  if (!ucitano.teams || !ucitano.scores || !ucitano.results) return;
  runda ??= RUNDE.find((r) => !rezultati["r" + r]) ?? RUNDE.at(-1);
  const zavrsena = !!rezultati["r" + runda];

  $("#runde").replaceChildren(...RUNDE.map((r) => {
    const b = el("button", "tab" + (r === runda ? " on" : ""), `Runda ${r}${rezultati["r" + r] ? " ✓" : ""}`);
    b.onclick = () => { runda = r; crtaj(); };
    return b;
  }));

  const ocenjeno = timovi.filter((t) => ocenaTima(t.id, runda).broj > 0).length;
  $("#status").textContent = zavrsena
    ? `Runda ${runda} je završena i objavljena na rang listi.`
    : `Ocenjeno ${ocenjeno} od ${timovi.length} timova.`;
  $("#zavrsi").hidden = zavrsena;
  $("#zavrsi").textContent = `Završi rundu ${runda} i objavi rang`;
  $("#otkljucaj").hidden = !zavrsena;

  $("#nazivRunde").textContent = NAZIVI[runda - 1];

  const trazi = $("#pretraga").value.trim().toLowerCase();
  const prikaz = timovi.filter((t) => t.name.toLowerCase().includes(trazi));
  $("#kartice").replaceChildren(...prikaz.map((t) => kartica(t, zavrsena)));
  if (!prikaz.length) $("#kartice").append(el("p", "muted", timovi.length ? "Nema tima sa tim imenom." : "Još nema prijavljenih timova."));
}

function kartica(t, zavrsena) {
  const uid = auth.currentUser.uid;
  const kljuc = `${t.id}__r${runda}__${uid}`;
  const moja = ocene.find((o) => o.teamId === t.id && o.round === runda && o.uid === uid);
  const vrednosti = { ...(nacrt[kljuc] ?? moja?.values ?? Object.fromEntries(KRITERIJUMI.map((k) => [k.id, 5]))) };
  const s = ocenaTima(t.id, runda);

  const k = el("article", "card team" + (moja ? " done" : ""));
  const glava = el("div", "row");
  glava.append(el("h3", "", `${t.emoji} ${t.name}`), el("span", "badge", s.broj ? `${s.prosek} (sudija: ${s.broj})` : "bez ocene"));
  k.append(glava);

  const ukupno = el("strong", "", String(zbir(vrednosti)));
  for (const c of KRITERIJUMI) {
    const red = el("label", "slider");
    const izlaz = el("output", "", String(vrednosti[c.id] ?? 5));
    const r = el("input");
    r.type = "range"; r.min = 1; r.max = 10; r.step = 1;
    r.value = vrednosti[c.id] ?? 5;
    r.disabled = zavrsena;
    vrednosti[c.id] = Number(r.value);
    r.oninput = () => {
      vrednosti[c.id] = Number(r.value);
      izlaz.textContent = r.value;
      ukupno.textContent = zbir(vrednosti);
      nacrt[kljuc] = { ...vrednosti };
    };
    red.append(el("span", "", c.naziv), r, izlaz);
    k.append(red);
  }
  ukupno.textContent = zbir(vrednosti);

  const dno = el("div", "row");
  const tekst = el("span", "muted", "Tvoj zbir: ");
  tekst.append(ukupno);
  const sacuvaj = el("button", "btn small", moja ? "Izmeni ocenu" : "Sačuvaj ocenu");
  sacuvaj.disabled = zavrsena;
  const r = runda;
  sacuvaj.onclick = async () => {
    try {
      await setDoc(doc(db, "scores", kljuc), { teamId: t.id, round: r, uid, values: { ...vrednosti } });
      delete nacrt[kljuc];
      toast(`Sačuvano: ${t.name}`);
    } catch (err) { greska(err); }
  };
  const brisi = el("button", "link", "obriši tim");
  brisi.onclick = async () => {
    if (!confirm(`Obrisati tim "${t.name}" i sve njegove ocene?`)) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, "teams", t.id));
      ocene.filter((o) => o.teamId === t.id)
        .forEach((o) => batch.delete(doc(db, "scores", `${o.teamId}__r${o.round}__${o.uid}`)));
      await batch.commit();
    } catch (err) { greska(err); }
  };
  dno.append(tekst, brisi, sacuvaj);
  k.append(dno);
  return k;
}

$("#zavrsi").onclick = async () => {
  const r = runda;
  if (!timovi.length) return toast("Nema timova.", true);
  const bez = timovi.filter((t) => !ocenaTima(t.id, r).broj).map((t) => t.name);
  const poruka = bez.length
    ? `Ovi timovi nemaju ocenu i dobiće 0: ${bez.join(", ")}. Ipak završiti rundu ${r}?`
    : `Završiti rundu ${r} i objaviti rang listu?`;
  if (!confirm(poruka)) return;
  try {
    await setDoc(doc(db, "results", "r" + r), {
      round: r,
      finishedAt: serverTimestamp(),
      rows: timovi.map((t) => ({ teamId: t.id, name: t.name, emoji: t.emoji, points: ocenaTima(t.id, r).prosek }))
    });
    konfete();
    toast(`Runda ${r} je objavljena!`);
  } catch (err) { greska(err); }
};

$("#otkljucaj").onclick = async () => {
  if (!confirm(`Otključati rundu ${runda}? Rang te runde nestaje dok je ponovo ne završiš.`)) return;
  try { await deleteDoc(doc(db, "results", "r" + runda)); } catch (err) { greska(err); }
};
