import { CONFIG } from "./config.js";
import * as S from "./store.js";

const $ = id => document.getElementById(id);
const F = (form, name) => form.elements.namedItem(name);
const money = n => `${CONFIG.currency} ${Math.round(n || 0).toLocaleString("en-US")}`;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let me = null;
let donations = [];
let summary = null;
let editingId = null;
let signupMode = false;
let started = false;

function toast(msg, bad) {
  const el = $("toast");
  el.textContent = msg; el.hidden = false; el.classList.toggle("bad", !!bad);
  clearTimeout(toast._t); toast._t = setTimeout(() => (el.hidden = true), 2400);
}
function view(id) {
  ["vLoading", "vLogin", "vNoAccess", "vDash"].forEach(v => ($(v).hidden = v !== id));
}
async function busy(btn, fn) {
  btn.disabled = true;
  try { await fn(); } catch (e) { console.error(e); toast(S.errText(e), true); } finally { btn.disabled = false; }
}

// ---------------- auth
$("demoBanner").hidden = !S.DEMO;
S.onAuth(user => {
  me = user;
  if (!user) return view("vLogin");
  if (!user.isAdmin) { $("naEmail").textContent = user.email; return view("vNoAccess"); }
  $("who").textContent = user.email;
  view("vDash");
  startDashboard();
});

$("toggleMode").addEventListener("click", () => {
  signupMode = !signupMode;
  $("authTitle").textContent = signupMode ? "Create admin account" : "Admin login";
  $("authBtn").textContent = signupMode ? "Create account" : "Login";
  $("toggleMode").textContent = signupMode ? "Have an account? Login" : "First time? Create account";
  $("signupHelp").hidden = !signupMode;
  $("pw").autocomplete = signupMode ? "new-password" : "current-password";
  $("authErr").textContent = "";
});

$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  $("authErr").textContent = "";
  const btn = $("authBtn");
  btn.disabled = true;
  try {
    if (signupMode) await S.signup($("email").value, $("pw").value);
    else await S.login($("email").value, $("pw").value);
  } catch (err) { $("authErr").textContent = S.errText(err); }
  finally { btn.disabled = false; }
});

$("forgot").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) { $("authErr").textContent = "Type your email first, then click Forgot password."; return; }
  try { await S.resetPassword(email); $("authErr").textContent = "Password reset email sent. Check your inbox."; }
  catch (err) { $("authErr").textContent = S.errText(err); }
});

document.querySelectorAll("[data-logout]").forEach(b => b.addEventListener("click", () => S.logout()));

// ---------------- dashboard
function startDashboard() {
  if (started) return;
  started = true;
  document.querySelector("#addForm [name=date]").value = S.todayISO();

  S.subscribeSummary(s => {
    summary = s;
    const pct = s.target ? Math.min(100, (s.total / s.target) * 100) : 0;
    $("kTotal").textContent = money(s.total);
    $("kPct").textContent = pct.toFixed(1) + "%";
    $("kBar").style.width = pct + "%";
    $("kCount").textContent = s.count;
    $("kTarget").textContent = money(s.target);
    const tIn = document.querySelector("#targetForm [name=target]");
    if (document.activeElement !== tIn) tIn.value = s.target;
  }, e => toast(S.errText(e), true));

  S.subscribeDonations(0, list => { donations = list; renderRows(); }, e => toast(S.errText(e), true));

  S.subscribeAdmins(list => {
    $("adminList").innerHTML = list.map(a => `<li>
      <div><b>${esc(a.name || "—")}</b><small>${esc(a.email)}</small></div>
      ${a.email === me?.email ? `<span class="tag">You</span>` : `<button class="btn ghost sm" data-remove="${esc(a.email)}">Remove</button>`}
    </li>`).join("") || `<li class="muted">No admins.</li>`;
  }, e => toast(S.errText(e), true));
}

// tabs
$("tabs").addEventListener("click", e => {
  const tab = e.target.closest("button")?.dataset.tab;
  if (!tab) return;
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  document.querySelectorAll(".tab").forEach(p => (p.hidden = p.dataset.panel !== tab));
});

// add donation
$("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  busy(form.querySelector("button"), async () => {
    await S.addDonation(data);
    toast(`Added ${money(data.amount)}`);
    F(form,"amount").value = ""; F(form,"name").value = ""; F(form,"amount").focus();
  });
});

// list
function filtered() {
  const q = $("search").value.trim().toLowerCase();
  if (!q) return donations;
  return donations.filter(d =>
    (d.name || "anonymous").toLowerCase().includes(q) || String(d.amount).includes(q) ||
    (d.date || "").includes(q) || (d.method || "").toLowerCase().includes(q));
}
function renderRows() {
  const list = filtered();
  $("rows").innerHTML = list.map(d => `<tr>
    <td>${esc(d.date)}</td><td>${esc(d.name || "Anonymous")}</td><td>${esc(d.method)}</td>
    <td class="r">${money(d.amount)}</td>
    <td class="r nowrap"><button class="btn ghost sm" data-edit="${d.id}">Edit</button>
      <button class="btn danger sm" data-del="${d.id}">Delete</button></td></tr>`).join("")
    || `<tr><td colspan="5" class="muted">No donations.</td></tr>`;
  const sum = list.reduce((t, d) => t + d.amount, 0);
  $("listInfo").textContent = `${list.length} donation(s) · ${money(sum)}`;
}
$("search").addEventListener("input", renderRows);

$("rows").addEventListener("click", async e => {
  const editId = e.target.dataset.edit, delId = e.target.dataset.del;
  if (editId) {
    const d = donations.find(x => x.id === editId);
    if (!d) return;
    editingId = editId;
    const f = $("editForm");
    F(f,"amount").value = d.amount; F(f,"date").value = d.date; F(f,"name").value = d.name || ""; F(f,"method").value = d.method || "Bank";
    $("editDlg").showModal();
  }
  if (delId) {
    const d = donations.find(x => x.id === delId);
    if (!d || !confirm(`Delete ${money(d.amount)} from ${d.name || "Anonymous"} (${d.date})?`)) return;
    busy(e.target, async () => { await S.deleteDonation(delId); toast("Deleted"); });
  }
});

$("editCancel").addEventListener("click", () => $("editDlg").close());
$("editForm").addEventListener("submit", e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  busy(e.target.querySelector("[type=submit]"), async () => {
    await S.updateDonation(editingId, data);
    $("editDlg").close();
    toast("Saved");
  });
});

// CSV (with BOM so Excel shows Sinhala/Tamil names correctly)
$("csvBtn").addEventListener("click", () => {
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [["Date", "Name", "Method", "Amount"].join(",")]
    .concat(donations.map(d => [d.date, d.name || "Anonymous", d.method, d.amount].map(q).join(",")));
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `donations_${S.todayISO()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

// admins
$("adminForm").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target;
  busy(form.querySelector("button"), async () => {
    await S.addAdmin(F(form,"email").value, F(form,"name").value);
    toast("Admin added"); form.reset();
  });
});
$("adminList").addEventListener("click", e => {
  const email = e.target.dataset.remove;
  if (!email || !confirm(`Remove admin ${email}?`)) return;
  busy(e.target, async () => { await S.removeAdmin(email); toast("Removed"); });
});

// settings
$("targetForm").addEventListener("submit", e => {
  e.preventDefault();
  busy(e.target.querySelector("button"), async () => { await S.setTarget(F(e.target,"target").value); toast("Target saved"); });
});
$("recountBtn").addEventListener("click", e => busy(e.target, async () => {
  const r = await S.recount();
  toast(r ? `Re-counted: ${money(r.total)} from ${r.count} donations` : "Re-counted");
}));
