// 1. Chahine kura import garne
import { db, esc, safeUrl, price, STATUS } from "./firebase.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

// 2. HTML ka khali dibba samatne
const grid = document.getElementById("grid");
const filters = document.getElementById("filters");

let watches = [];     // database bata aayeka sabai watch
let current = "All";  // ahile kun collection chhaniyeko chha

// 3. Database bata watch lyaune
async function load() {
  try {
    const q = query(collection(db, "watches"), where("published", "==", true));
    const snap = await getDocs(q);
    watches = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    watches.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    drawFilters();
    draw();
  } catch (e) {
    console.error(e);
    grid.innerHTML = '<p class="msg">Could not load watches. Please try again later.</p>';
  }
}

// 4. Collection ka button banaune (All, Rai, Chhetri...)
function drawFilters() {
  const cols = ["All", ...new Set(watches.map(w => w.collection).filter(Boolean))];
  filters.innerHTML = cols.map(c =>
    `<button class="chip ${c === current ? "on" : ""}" data-c="${esc(c)}">${esc(c)}</button>`
  ).join("");
}

// 5. Watch ka card banaune
function draw() {
  const list = current === "All" ? watches : watches.filter(w => w.collection === current);

  if (list.length === 0) {
    grid.innerHTML = '<p class="msg">New watches coming soon.</p>';
    return;
  }

  grid.innerHTML = list.map(w => {
    const img = safeUrl(w.images?.[0]);
    return `<a class="card" href="watch.html?id=${encodeURIComponent(w.id)}">
      <div class="ph">${img ? `<img src="${esc(img)}" alt="${esc(w.name)}">` : "No photo"}</div>
      <div class="bd">
        <div class="col">${esc(w.collection)}</div>
        <h3>${esc(w.name)}</h3>
        <div class="row">
          <span>${esc(price(w.price))}</span>
          <span class="tag ${esc(w.status)}">${esc(STATUS[w.status] || "")}</span>
        </div>
      </div>
    </a>`;
  }).join("");
}

// 6. Collection button thichda
filters.addEventListener("click", e => {
  const b = e.target.closest(".chip");
  if (!b) return;
  current = b.dataset.c;
  drawFilters();
  draw();
});

// 7. Page khulne bittikai suru garne
load();