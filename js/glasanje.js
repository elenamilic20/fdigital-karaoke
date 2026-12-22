import { app, db, collection, doc, getDoc, setDoc, onSnapshot } from "./db.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { el, toast, greska } from "./common.js";
import { konfete } from "./effects.js";

const $ = (s) => document.querySelector(s);
let timovi = [], otvoreno = false, moj = null, uid = null;

function crtaj() {
  $("#poruka").textContent = moj ? "Hvala, tvoj glas je zabeležen! 💖"
    : otvoreno ? "Dodirni tim za koji glasaš. Imaš samo jedan glas!"
    : "Glasanje još nije otvoreno. Sačekaj voditelja 🎤";
  $("#glasovi").replaceChildren(...timovi.map((t) => {
    const b = el("button", "glas" + (moj === t.id ? " on" : ""), `${t.emoji} ${t.name}`);
    b.disabled = !otvoreno || !!moj;
    b.onclick = () => glasaj(t);
    return b;
  }));
}

async function glasaj(t) {
  if (!confirm(`Glasaš za "${t.name}"? Glas ne može da se promeni.`)) return;
  try {
    await setDoc(doc(db, "votes", uid), { teamId: t.id });
    moj = t.id;
    konfete();
    crtaj();
  } catch (err) { greska(err); }
}

try {
  const auth = getAuth(app);
  await auth.authStateReady();
  // svaki telefon dobija anonimni nalog = jedan glas
  uid = (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
  const glas = await getDoc(doc(db, "votes", uid));
  moj = glas.exists() ? glas.data().teamId : null;
  onSnapshot(collection(db, "teams"), (s) => {
    timovi = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.name.localeCompare(b.name, "sr"));
    crtaj();
  }, greska);
  onSnapshot(collection(db, "config"), (s) => {
    otvoreno = !!s.docs.find((d) => d.id === "glasanje")?.data().open;
    crtaj();
  }, greska);
} catch (err) {
  toast("Glasanje trenutno ne radi. Javi organizatoru.", true);
  console.error(err);
}
