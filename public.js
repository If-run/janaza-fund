import { CONFIG } from "./config.js";
import { DEMO, subscribeSummary, subscribeDonations } from "./store.js";
import { LANGS, t, pick, getLang, setLang, applyI18n } from "./i18n.js";

const $ = id => document.getElementById(id);
const money = n => `${CONFIG.currency} ${Math.round(n || 0).toLocaleString("en-US")}`;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let summary = null;
let recent = null;
let shown = 0; // animated total

function toast(msg) {
  const el = $("toast");
  el.textContent = msg; el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (el.hidden = true), 1800);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch {}
    ta.remove();
  }
  toast(t("copied"));
}

function renderStatic() {
  applyI18n();
  $("orgName").textContent = pick(CONFIG.org.name);
  $("fundTitle").textContent = pick(CONFIG.org.fundTitle);
  $("footerText").textContent = CONFIG.org.footer;
  document.title = `${pick(CONFIG.org.fundTitle)} – ${pick(CONFIG.org.name)}`;

  $("langs").innerHTML = LANGS.map(l =>
    `<button type="button" data-lang="${l.code}" class="${l.code === getLang() ? "on" : ""}">${l.label}</button>`).join("");

  const b = CONFIG.bank;
  $("bank").innerHTML = [
    ["bank", b.bank], ["branch", b.branch], ["accName", b.accountName], ["accNo", b.accountNumber],
  ].map(([k, v]) => `<div><dt>${t(k)}</dt><dd class="${k === "accNo" ? "mono" : ""}">${esc(v)}</dd></div>`).join("");

  const msg = encodeURIComponent(t("slipMsg"));
  $("contacts").innerHTML = CONFIG.contacts.map(c => {
    const digits = String(c.phone).replace(/\D/g, "");
    return `<div class="person">
      <div><b>${esc(c.name)}</b><small>${esc(c.role)}</small><span class="mono">+${esc(digits)}</span></div>
      <div class="pbtns">
        <a class="btn ghost sm" href="tel:+${digits}">${t("call")}</a>
        <a class="btn wa sm" href="https://wa.me/${digits}?text=${msg}" target="_blank" rel="noopener">${t("sendSlip")}</a>
      </div></div>`;
  }).join("");

  renderSummary(true);
  renderRecent();
}

function animateTotal(to) {
  const from = shown, start = performance.now(), dur = 900;
  const step = now => {
    const p = Math.min(1, (now - start) / dur);
    shown = from + (to - from) * (1 - Math.pow(1 - p, 3));
    $("total").textContent = money(shown);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderSummary(noAnim) {
  if (!summary) return;
  const { total, count, target } = summary;
  const pct = target ? Math.min(100, (total / target) * 100) : 0;
  if (noAnim) { shown = total; $("total").textContent = money(total); } else animateTotal(total);
  $("barFill").style.width = pct + "%";
  $("bar").setAttribute("aria-valuenow", pct.toFixed(0));
  $("pct").textContent = (pct >= 10 || pct === 0 ? pct.toFixed(0) : pct.toFixed(1)) + "%";
  $("target").textContent = money(target);
  $("remaining").textContent = money(Math.max(0, target - total));
  $("count").textContent = count.toLocaleString("en-US");
  $("reached").hidden = total < target;
}

function fmtDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function renderRecent() {
  if (!recent) return;
  $("recent").innerHTML = recent.length
    ? recent.map(d => `<li><div><b>${esc(d.name || t("anonymous"))}</b><small>${fmtDate(d.date)}</small></div><span class="amt">${money(d.amount)}</span></li>`).join("")
    : `<li class="muted">${t("none")}</li>`;
}

function onError(err) {
  console.error(err);
  $("recent").innerHTML = `<li class="muted">${t("loadError")}</li>`;
}

// ---- events
$("langs").addEventListener("click", e => {
  const code = e.target.closest("button")?.dataset.lang;
  if (code) { setLang(code); renderStatic(); }
});
$("copyLink").addEventListener("click", () => copy(location.href.split("#")[0]));
$("copyAcc").addEventListener("click", () => copy(CONFIG.bank.accountNumber));
$("shareWa").addEventListener("click", () => {
  const s = summary || { total: 0, target: CONFIG.defaultTarget };
  const pct = s.target ? Math.min(100, Math.round((s.total / s.target) * 100)) : 0;
  const text = `${pick(CONFIG.org.fundTitle)} – ${pick(CONFIG.org.name)}\n` +
    `${t("collected")}: ${money(s.total)} / ${money(s.target)} (${pct}%)\n` +
    `${location.href.split("#")[0]}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
});

// ---- start
$("demoBanner").hidden = !DEMO;
renderStatic();
subscribeSummary(s => { const first = !summary; summary = s; renderSummary(first); }, onError);
subscribeDonations(10, list => { recent = list; renderRecent(); }, onError);
