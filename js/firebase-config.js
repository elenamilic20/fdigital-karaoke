// 1) Ovde nalepi podatke iz Firebase konzole (Project settings -> Your apps -> Web app)
export const firebaseConfig = {
  apiKey: "AIzaSyAkqOIUXpvy5QJ78in2WA0m5kqPzWWVVEI",
  authDomain: "fdig-karaoke.firebaseapp.com",
  projectId: "fdig-karaoke",
  storageBucket: "fdig-karaoke.firebasestorage.app",
  messagingSenderId: "475195245222",
  appId: "1:475195245222:web:855159a5f247c9064dea67"
};

// 2) Kriterijumi ocenjivanja (svaki se ocenjuje od 1 do 10)
export const KRITERIJUMI = [
  { id: "glas", naziv: "Glas" },
  { id: "nastup", naziv: "Nastup" },
  { id: "atmosfera", naziv: "Atmosfera" }
];
