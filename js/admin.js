// ===== 1. IMPORT =====
import { db, auth, esc, safeUrl, price, STATUS, SPEC_FIELDS } from "./firebase.js";
import { signInWithEmailAndPassword, onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { collection, doc, addDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

// Chhoto helper: $("f-name") = document.getElementById("f-name")
const $ = id => document.getElementById(id);

let images = [];      // form ma thapeka photo ka link
let editingId = null; // edit gardai chha bhane tyo watch ko id
let all = [];         // database ka sabai watch
let stopList = null;  // list ko live connection band garne function

// ===== 2. SPEC KA BOX AFAI BANAUNE =====
$("specFields").innerHTML = SPEC_FIELDS.map(([key, label]) =>
  `<div><label for="s-${key}">${esc(label)}</label><input id="s-${key}"></div>`
).join("");

// ===== 3. LOGIN CHHA KI CHHAINA HERNE =====
onAuthStateChanged(auth, user => {
  $("loginBox").hidden = !!user;
  $("app").hidden = !user;
  $("logout").hidden = !user;
  if (user) startList();
  else if (stopList) { stopList(); stopList = null; }
});

// Login form pathauda
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  $("loginErr").textContent = "";
  try {
    await signInWithEmailAndPassword(auth, $("email").value.trim(), $("pass").value);
    $("pass").value = "";
  } catch (err) {
    console.error(err);
    $("loginErr").textContent = "Email or password is wrong.";
  }
});

// Log out
$("logout").addEventListener("click", e => {
  e.preventDefault();
  signOut(auth);
});

// ===== 4. SABAI WATCH KO LIST (LIVE) =====
function startList() {
  if (stopList) return;
  stopList = onSnapshot(collection(db, "watches"), snap => {
    all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    all.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    drawList();
  }, err => {
    console.error(err);
    $("list").innerHTML = '<p class="err">Permission denied — Firestore rules ma email check garnus.</p>';
  });
}

function drawList() {
  if (all.length === 0) {
    $("list").innerHTML = "<p>No watches yet. Add the first one above.</p>";
    return;
  }
  $("list").innerHTML = all.map(w => {
    const img = safeUrl(w.images?.[0]);
    return `<div class="item">
      ${img ? `<img src="${esc(img)}" alt="">` : '<div class="noimg"></div>'}
      <div>
        <b>${esc(w.name)}</b><br>
        <small>${esc(w.collection)} · ${esc(price(w.price) || "No price")} · ${esc(STATUS[w.status] || "")} · ${w.published ? "On homepage" : "Hidden"}</small>
      </div>
      <div class="acts">
        <button class="btn ghost" data-edit="${esc(w.id)}">Edit</button>
        <button class="btn ghost" data-toggle="${esc(w.id)}">${w.published ? "Hide" : "Show"}</button>
        <button class="btn danger" data-del="${esc(w.id)}">Delete</button>
      </div>
    </div>`;
  }).join("");
}

// List ka button thichda
$("list").addEventListener("click", async e => {
  const b = e.target.closest("button");
  if (!b) return;
  const id = b.dataset.edit || b.dataset.toggle || b.dataset.del;
  const w = all.find(x => x.id === id);
  if (!w) return;

  if (b.dataset.edit) fillForm(w);

  if (b.dataset.toggle) {
    await updateDoc(doc(db, "watches", w.id), { published: !w.published });
  }

  if (b.dataset.del && confirm(`Delete "${w.name}"? This cannot be undone.`)) {
    await deleteDoc(doc(db, "watches", w.id));
    if (editingId === w.id) resetForm();
  }
});

// ===== 5. EDIT: FORM MA PURANO DATA BHARNE =====
function fillForm(w) {
  editingId = w.id;
  $("formTitle").textContent = "Edit: " + w.name;
  $("f-name").value = w.name || "";
  $("f-collection").value = w.collection || "";
  $("f-edition").value = w.edition || "";
  $("f-price").value = w.price || "";
  $("f-status").value = w.status || "available";
  $("f-published").checked = !!w.published;
  $("f-story").value = w.story || "";
  SPEC_FIELDS.forEach(([key]) => { $("s-" + key).value = w.specs?.[key] || ""; });
  $("f-extra").value = (w.extraSpecs || []).map(s => `${s.label}: ${s.value}`).join("\n");
  images = [...(w.images || [])];
  drawImgs();
  $("saveBtn").textContent = "Update watch";
  $("cancelBtn").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  editingId = null;
  $("watchForm").reset();
  images = [];
  drawImgs();
  $("formTitle").textContent = "Add new watch";
  $("saveBtn").textContent = "Save watch";
  $("cancelBtn").hidden = true;
}
$("cancelBtn").addEventListener("click", resetForm);

// ===== 6. PHOTO =====
function drawImgs() {
  $("imgs").innerHTML = images.map((url, i) =>
    `<div><img src="${esc(safeUrl(url))}" alt=""><button type="button" data-i="${i}">×</button></div>`
  ).join("");
}

$("addUrl").addEventListener("click", () => {
  const url = $("f-url").value.trim();
  if (!safeUrl(url)) {
    $("saveMsg").textContent = "Photo link https:// bata suru hunu parchha.";
    return;
  }
  images.push(url);
  $("f-url").value = "";
  drawImgs();
});

$("imgs").addEventListener("click", e => {
  const i = e.target.dataset.i;
  if (i !== undefined) {
    images.splice(Number(i), 1);
    drawImgs();
  }
});

// ===== 7. SAVE =====
$("watchForm").addEventListener("submit", async e => {
  e.preventDefault();

  const specs = {};
  SPEC_FIELDS.forEach(([key]) => {
    const v = $("s-" + key).value.trim();
    if (v) specs[key] = v;
  });

  const extraSpecs = $("f-extra").value.split("\n").map(line => {
    const i = line.indexOf(":");
    if (i <= 0) return null;
    return { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() };
  }).filter(s => s && s.label && s.value);

  const data = {
    name: $("f-name").value.trim(),
    collection: $("f-collection").value.trim(),
    edition: $("f-edition").value.trim(),
    price: $("f-price").value ? Number($("f-price").value) : null,
    status: $("f-status").value,
    published: $("f-published").checked,
    story: $("f-story").value.trim(),
    specs,
    extraSpecs,
    images,
    updatedAt: serverTimestamp()
  };

  $("saveBtn").disabled = true;
  try {
    if (editingId) {
      await updateDoc(doc(db, "watches", editingId), data);
    } else {
      await addDoc(collection(db, "watches"), { ...data, createdAt: serverTimestamp() });
    }
    $("saveMsg").textContent = `"${data.name}" saved.`;
    resetForm();
  } catch (err) {
    console.error(err);
    $("saveMsg").textContent = "Save bhayena — Firestore rules ma email check garnus.";
  } finally {
    $("saveBtn").disabled = false;
  }
});