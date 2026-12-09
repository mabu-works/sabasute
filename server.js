"use strict";
// ============================================================
// 🖥️ サーバー詳細ページ（/<slug>/）の描画
// URL の最初のパス要素をサーバーの id（slug）として status.json
// から該当サーバーを引き、役割・使用率・メトリクス・Bot一覧と
// 前後のサーバーへの移動リンクを表示する。
// 共通部品は common.js、表示変換は status-core.js。
// ============================================================

// 🔗 パス名から先頭の要素（サーバーの slug）を取り出す
function slugFromPath(pathname) {
  var parts = String(pathname || "")
    .split("/")
    .filter(function (p) {
      return p.length > 0;
    });
  return parts.length ? parts[0] : "";
}

// 🎨 status.json のデータでサーバー詳細ページを描く
function render(data) {
  var slug = slugFromPath(window.location.pathname);
  var servers = data.servers || [];
  var server = null;
  var index = -1;
  servers.forEach(function (s, i) {
    if (s.id === slug) {
      server = s;
      index = i;
    }
  });
  if (!server) {
    var err = document.getElementById("fetchError");
    if (err) err.hidden = false;
    var missing = document.getElementById("detailName");
    if (missing) missing.textContent = "サーバーが見つかりませんでした";
    return;
  }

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
  var generatedAt = document.getElementById("generatedAt");
  if (generated && generatedAt) generatedAt.textContent = generated;

  var usageSlot = clear(document.getElementById("detailUsage"));
  if (usageSlot && server.metrics) {
    var usage = usageGrid(server.metrics);
    if (usage) usageSlot.appendChild(usage);
  }
  var metricSlot = clear(document.getElementById("detailMetrics"));
  if (metricSlot && server.metrics) {
    var metrics = metricGrid(server.metrics);
    if (metrics) metricSlot.appendChild(metrics);
    var measured = formatDateTime(server.metrics.checkedAt, false);
    var at = document.getElementById("detailMeasuredAt");
    if (measured && at) {
      at.textContent = "計測: " + measured + " 時点";
      at.hidden = false;
    }
  }

  var bots = clear(document.getElementById("detailBots"));
  if (bots) {
    var list = botList(server.bots);
    while (list.firstChild) bots.appendChild(list.firstChild);
  }

  var prev = document.getElementById("prevServer");
  if (prev && index > 0) {
    prev.href = "/" + servers[index - 1].id + "/";
    prev.textContent = "← " + servers[index - 1].name;
    prev.hidden = false;
  }
  var next = document.getElementById("nextServer");
  if (next && index >= 0 && index < servers.length - 1) {
    next.href = "/" + servers[index + 1].id + "/";
    next.textContent = servers[index + 1].name + " →";
    next.hidden = false;
  }
}

initTheme();
registerServiceWorker();
startAutoRefresh(render);
