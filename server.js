"use strict";
// ==========================================
// 🖥️ サーバー詳細ページ（/<slug>/）の描画
// URL の最初のパス要素をサーバーの id（slug）として status.json から該当サーバーを引き、
// 役割・メモ・メトリクス・Bot一覧と、前後のサーバーへの移動リンクを表示する。
// 表示文字列への変換ルールはトップページと同じ status-core.js を使う。
// ==========================================

function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// 🔍 URL から slug（サーバー id）を取り出す
function slugFromPath(pathname) {
  var parts = String(pathname || "").split("/").filter(function (p) { return p.length > 0; });
  return parts.length ? parts[0] : "";
}

function render(server, data) {
  var meta = statusMeta(server.status);
  document.title = server.name + " | サーバーステータス";

  var dot = document.getElementById("detailDot");
  if (dot) dot.className = "dot " + meta.dot;
  var navDot = document.getElementById("navDot");
  if (navDot) navDot.className = "dot " + meta.dot;
  var navLabel = document.getElementById("navLabel");
  if (navLabel) navLabel.textContent = meta.label;
  document.getElementById("detailName").textContent = server.name;
  document.getElementById("detailRole").textContent = server.role || "";
  document.getElementById("detailStatusDot").className = "dot " + meta.dot;
  document.getElementById("detailStatusLabel").textContent = meta.label;

  var note = document.getElementById("detailNote");
  if (server.note) {
    note.textContent = server.note;
    note.hidden = false;
  } else {
    note.hidden = true;
  }

  var generated = formatDateTime(data.generatedAt, true);
  if (generated) document.getElementById("generatedAt").textContent = generated;

  var grid = document.getElementById("detailMetrics");
  grid.textContent = "";
  if (server.metrics) {
    buildMetricRows(server.metrics).forEach(function (pair) {
      var cell = el("div", "metric");
      cell.appendChild(el("span", "metric-label", pair[0]));
      cell.appendChild(el("span", "metric-value", pair[1]));
      grid.appendChild(cell);
    });
    var measuredAt = formatDateTime(server.metrics.checkedAt, false);
    var at = document.getElementById("detailMeasuredAt");
    if (measuredAt && at) {
      at.textContent = "計測: " + measuredAt + " 時点";
      at.hidden = false;
    }
  }

  var list = document.getElementById("detailBots");
  list.textContent = "";
  (server.bots || []).forEach(function (bot) {
    var bMeta = statusMeta(bot.status);
    var item = el("span", "bot-pill");
    item.appendChild(el("span", "dot dot-small " + bMeta.dot));
    item.appendChild(el("span", "bot-name", bot.name));
    item.appendChild(el("span", "bot-status", bMeta.label));
    list.appendChild(item);
  });

  // ⬅️➡️ 前後のサーバー（status.json の並び順）
  var servers = data.servers || [];
  var idx = servers.indexOf(server);
  var prev = document.getElementById("prevServer");
  if (prev && idx > 0) {
    prev.href = "/" + servers[idx - 1].id + "/";
    prev.textContent = "← " + servers[idx - 1].name;
    prev.hidden = false;
  }
  var next = document.getElementById("nextServer");
  if (next && idx >= 0 && idx < servers.length - 1) {
    next.href = "/" + servers[idx + 1].id + "/";
    next.textContent = servers[idx + 1].name + " →";
    next.hidden = false;
  }
}

async function load() {
  try {
    var res = await fetch("/status.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    var data = await res.json();
    var slug = slugFromPath(window.location.pathname);
    var server = (data.servers || []).find(function (s) { return s.id === slug; });
    if (!server) throw new Error("unknown server: " + slug);
    document.getElementById("fetchError").hidden = true;
    render(server, data);
  } catch (e) {
    console.error(e);
    document.getElementById("fetchError").hidden = false;
    document.getElementById("detailName").textContent = "取得できませんでした";
  }
}

// 🌙 テーマ切り替え（トップページと同じ方式）
(function initTheme() {
  var root = document.documentElement;
  if (!root || !root.getAttribute || !root.setAttribute) return;
  function apply(theme) {
    root.setAttribute("data-theme", theme);
    var btn = document.getElementById("themeToggle");
    if (btn) btn.textContent = theme === "light" ? "☀️" : "🌙";
  }
  var current = root.getAttribute("data-theme");
  if (current !== "light" && current !== "dark") {
    try { current = localStorage.getItem("sabasute-theme"); } catch (e) { current = null; }
  }
  apply(current === "light" ? "light" : "dark");
  var btn = document.getElementById("themeToggle");
  if (btn && btn.addEventListener) {
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      apply(next);
      try { localStorage.setItem("sabasute-theme", next); } catch (e) { /* 保存できなくても切り替え自体は有効 */ }
    });
  }
})();

load();
setInterval(load, 5 * 60 * 1000);
