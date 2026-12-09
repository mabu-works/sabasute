"use strict";
// ============================================================
// 🏠 トップページの描画
// 全体状況（ヒーロー＋KPI）、サーバーカード一覧、Webサービス欄。
// Webサービスは /api/web-status のライブ値を優先し、失敗時は
// status.json の webServices スナップショットで表示する。
// 共通部品は common.js、表示変換は status-core.js。
// ============================================================

// ----------------------------------------
// 🌐 Webサービス欄
// ----------------------------------------
// 🌐 Webサービス1件分のチップ（リンク＋状態ドット＋応答時間）を作る
function webChip(svc) {
  var meta = statusMeta(svc.status);
  var chip = el("a", "chip");
  chip.href = svc.url;
  chip.target = "_blank";
  chip.rel = "noopener";
  chip.appendChild(el("span", "dot dot-small " + meta.dot));
  chip.appendChild(el("span", "chip-name", svc.name));
  chip.appendChild(el("span", "chip-ms", typeof svc.responseMs === "number" ? svc.responseMs + "ms" : meta.label));
  return chip;
}

// 🌐 Webサービス欄（サマリ行・KPI・カテゴリ別チップ）を描く
function renderWeb(items, checkedAt) {
  var summary = summarizeWeb(items);

  var webLine = document.getElementById("webLine");
  if (webLine) {
    if (summary) {
      webLine.textContent = "Webサービス: " + summary.online + " / " + summary.total + " サイト応答あり";
      webLine.hidden = false;
    } else {
      webLine.hidden = true;
    }
  }

  var kpiWeb = document.getElementById("kpiWeb");
  if (kpiWeb) {
    kpiWeb.innerHTML = summary ? summary.online + " <small>/ " + summary.total + "</small>" : "-";
  }

  var container = clear(document.getElementById("webGroups"));
  if (!container) return;
  groupWebItems(items).forEach(function (group) {
    var box = el("section", "web-group");
    box.appendChild(el("h3", "web-group-title", group.label));
    var list = el("div", "chip-list");
    group.items.forEach(function (svc) {
      list.appendChild(webChip(svc));
    });
    box.appendChild(list);
    container.appendChild(box);
  });

  var checked = document.getElementById("webCheckedAt");
  var text = formatDateTime(checkedAt, false);
  if (checked && text) checked.textContent = text;
}

// 🌐 ライブ値を取得して Webサービス欄を上書きする（失敗時はスナップショット表示のまま）
async function loadWebLive() {
  try {
    var res = await fetch("/api/web-status");
    if (!res.ok) throw new Error("HTTP " + res.status);
    var data = await res.json();
    if (data && data.items && data.items.length) renderWeb(data.items, data.checkedAt);
  } catch (e) {
    console.error(e); // ⚠️ 失敗時はスナップショット表示のままにする
  }
}

// ----------------------------------------
// 🖥️ サーバーカード
// ----------------------------------------
// 🖥️ サーバー1台分のカード（状態・使用率・メトリクス・Bot一覧）を作る
function serverCard(server) {
  var meta = statusMeta(server.status);
  var card = el("article", "server-card is-" + (server.status || "unknown"));
  card.setAttribute("aria-label", server.name + " の状況");

  var head = el("header", "server-head");
  var title = el("h3", "server-name");
  title.appendChild(el("span", "dot " + meta.dot));
  title.appendChild(document.createTextNode(server.name));
  head.appendChild(title);
  head.appendChild(statusBadge(server.status));
  if (server.id) {
    var more = el("a", "more-link", "詳細を見る →");
    more.href = "/" + server.id + "/";
    head.appendChild(more);
  }
  card.appendChild(head);

  card.appendChild(el("p", "server-role", server.role || ""));
  if (server.note) card.appendChild(el("p", "server-note", server.note));

  if (server.metrics) {
    var usage = usageGrid(server.metrics);
    if (usage) card.appendChild(usage);
    var metrics = metricGrid(server.metrics);
    if (metrics) card.appendChild(metrics);
    var measured = formatDateTime(server.metrics.checkedAt, false);
    if (measured) card.appendChild(el("p", "measured-at", "計測: " + measured + " 時点"));
  }

  card.appendChild(botList(server.bots));
  return card;
}

// ----------------------------------------
// 🎨 全体描画
// ----------------------------------------
// 🎨 status.json のデータでトップページ全体を描く
function render(data) {
  var overall = data.overall || {};
  var meta = statusMeta(overall.status);

  var hero = document.getElementById("statusHero");
  if (hero) hero.className = "status-hero is-" + (overall.status || "unknown");
  var dot = document.getElementById("overallDot");
  if (dot) dot.className = "dot " + meta.dot;
  var label = document.getElementById("overallLabel");
  if (label) label.textContent = overall.label || meta.label;
  var navDot = document.getElementById("navDot");
  if (navDot) navDot.className = "dot " + meta.dot;
  var navLabel = document.getElementById("navLabel");
  if (navLabel) navLabel.textContent = overall.label || meta.label;
  var message = document.getElementById("overallMessage");
  if (message) message.textContent = overall.message || "";

  var generated = formatDateTime(data.generatedAt, true);
  var generatedAt = document.getElementById("generatedAt");
  if (generated && generatedAt) generatedAt.textContent = generated;

  var siteLine = document.getElementById("siteLine");
  var siteText = siteLineText(data.site);
  if (siteLine) {
    if (siteText != null) {
      siteLine.textContent = siteText;
      siteLine.hidden = false;
    } else {
      siteLine.hidden = true;
    }
  }

  var summary = summarizeServers(data.servers);
  var kpiServers = document.getElementById("kpiServers");
  if (kpiServers) kpiServers.innerHTML = summary.serverOnline + " <small>/ " + summary.serverTotal + "</small>";
  var kpiBots = document.getElementById("kpiBots");
  if (kpiBots) kpiBots.innerHTML = summary.botOnline + " <small>/ " + summary.botTotal + "</small>";

  var snapshot = data.webServices || {};
  if (snapshot.items && snapshot.items.length) renderWeb(snapshot.items, snapshot.checkedAt);
  loadWebLive();

  var list = clear(document.getElementById("serverList"));
  if (list) {
    (data.servers || []).forEach(function (server) {
      list.appendChild(serverCard(server));
    });
  }
}

initTheme();
registerServiceWorker();
startAutoRefresh(render);
