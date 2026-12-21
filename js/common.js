export const RUNDE = [1, 2, 3];

// Pravi element; tekst se uvek ubacuje bezbedno (bez innerHTML)
export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// "Zlatni Glasovi!" -> "zlatni-glasovi" (isto ime = isti tim)
export function slug(name) {
  return name.toLowerCase()
    .replace(/đ/g, "dj")
    .normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

export function toast(msg, bad = false) {
  const t = el("div", "toast" + (bad ? " bad" : ""), msg);
  t.setAttribute("role", "status");
  document.body.append(t);
  setTimeout(() => t.remove(), 3500);
}

export function greska(err) {
  console.error(err);
  toast("Nešto nije uspelo. Proveri internet i Firebase podešavanja.", true);
}
