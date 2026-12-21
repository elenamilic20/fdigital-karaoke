import { db, collection, doc, getDoc, setDoc, onSnapshot, query, orderBy, serverTimestamp } from "./db.js";
import { el, slug, toast, greska } from "./common.js";
import { konfete } from "./effects.js";

const forma = document.querySelector("#forma");
const polje = document.querySelector("#ime");
const dugme = forma.querySelector("button[type=submit]");
const emojiBox = document.querySelector("#emoji");
const uspeh = document.querySelector("#uspeh");

let emoji = "🎤";
for (const z of ["🎤", "🎸", "🥁", "🎷", "🦄", "🔥", "👑", "🚀"]) {
  const b = el("button", "emoji" + (z === emoji ? " on" : ""), z);
  b.type = "button";
  b.setAttribute("aria-pressed", z === emoji);
  b.onclick = () => {
    emoji = z;
    for (const d of emojiBox.children) {
      d.classList.toggle("on", d === b);
      d.setAttribute("aria-pressed", d === b);
    }
  };
  emojiBox.append(b);
}

forma.addEventListener("submit", async (e) => {
  e.preventDefault();
  const ime = polje.value.trim().replace(/\s+/g, " ");
  const id = slug(ime);
  if (ime.length < 2 || !id) return toast("Upiši ime tima (bar 2 slova).", true);
  dugme.disabled = true;
  try {
    const ref = doc(db, "teams", id);
    if ((await getDoc(ref)).exists()) return toast("To ime je već zauzeto, probajte drugo!", true);
    await setDoc(ref, { name: ime, emoji, createdAt: serverTimestamp() });
    uspeh.textContent = `${emoji} ${ime}, na spisku ste! Zagrevajte glasne žice.`;
    uspeh.hidden = false;
    forma.reset();
    konfete();
  } catch (err) {
    greska(err);
  } finally {
    dugme.disabled = false;
  }
});

const lista = document.querySelector("#timovi");
const broj = document.querySelector("#broj");
const vidjeni = new Set();

onSnapshot(query(collection(db, "teams"), orderBy("createdAt")), (snap) => {
  broj.textContent = snap.size;
  lista.replaceChildren(...snap.docs.map((d) => {
    const t = d.data();
    const li = el("li", vidjeni.has(d.id) ? "chip" : "chip new", `${t.emoji} ${t.name}`);
    vidjeni.add(d.id);
    return li;
  }));
}, greska);
