// VAJRA — Firebase connection
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBvI5xOBUKqV7Zjw54solwVgLoE6ZdHF8U",
  authDomain: "vajra-watches.firebaseapp.com",
  projectId: "vajra-watches",
  storageBucket: "vajra-watches.firebasestorage.app",
  messagingSenderId: "315615216289",
  appId: "1:315615216289:web:cffa3f30e7459695cca6e0",
  measurementId: "G-X1MJPJZCRB"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export const CLOUDINARY = { cloudName: "", uploadPreset: "" };

export const SPEC_FIELDS = [
  ["movement", "Movement"],
  ["caseSize", "Case size"],
  ["caseMaterial", "Case material"],
  ["thickness", "Thickness"],
  ["dial", "Dial"],
  ["glass", "Glass"],
  ["strap", "Strap"],
  ["waterResistance", "Water resistance"],
  ["powerReserve", "Power reserve"],
  ["warranty", "Warranty"]
];

export const STATUS = { available: "Available", coming: "Coming soon", sold: "Sold out" };

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const safeUrl = u => (typeof u === "string" && /^https:\/\//.test(u)) ? u : "";

export const price = p => p ? "Rs. " + Number(p).toLocaleString("en-IN") : "";