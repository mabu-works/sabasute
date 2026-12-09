"use strict";
// ============================================================
// 🧩 サーバーステータス — 全ページ共通の土台
// 役割: テーマ切り替え、status.json の取得、複数ページで使う
//       描画部品（Botピル / メトリクス / 使用率バー / バッジ）。
// 表示変換の純粋ロジックは status-core.js、本ファイルは DOM と
// 通信だけを扱う。ページ固有の描画は各ページのスクリプトにある。
// ============================================================

// ----------------------------------------
// 🛠️ DOM ヘルパー
// ----------------------------------------
// 🛠️ 要素を作る（text は textContent で入れるため、呼び出し側でエスケープ不要）
function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

// 🧹 要素の中身を空にする
function clear(node) {
  if (node) node.textContent = "";
  return node;
}

// ----------------------------------------
// 🎨 テーマ
// ----------------------------------------
// 🎨 テーマ切り替えを初期化する（ダーク既定＋ライト切替、選択は localStorage の "sabasute-theme" に保存し、各ページ先頭の初期化スクリプトが描画前に data-theme へ反映する）
function initTheme() {
  var root = document.documentElement;
  // 🎨 テーマ切り替えボタンのアイコンは絵文字ではなく SVG で描く（環境依存の表示崩れを避ける）
  var MOON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function apply(theme) {
    root.setAttribute("data-theme", theme);
    var btn = document.getElementById("themeToggle");
    if (btn) {
      btn.innerHTML = theme === "light" ? SUN_SVG : MOON_SVG;
      btn.setAttribute("aria-label", theme === "light" ? "ダークテーマに切り替え" : "ライトテーマに切り替え");
    }
  }
  var current = root.getAttribute("data-theme");
  if (current !== "light" && current !== "dark") {
    try {
      current = localStorage.getItem("sabasute-theme");
    } catch (e) {
      current = null;
    }
  }
  apply(current === "light" ? "light" : "dark");
  var btn = document.getElementById("themeToggle");
  if (btn) {
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      apply(next);
      try {
        localStorage.setItem("sabasute-theme", next);
      } catch (e) {
        /* ⚠️ 保存できなくても切り替え自体は有効 */
      }
    });
  }
}

// ----------------------------------------
// 📡 データ取得
// ----------------------------------------
// 📡 status.json（手動で更新する運用データ）をキャッシュなしで取得する
async function loadStatus() {
  var res = await fetch("/status.json", { cache: "no-store" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

// 🔄 5分ごとの自動再取得つきで描画関数を回す（失敗時は #fetchError を出す）
function startAutoRefresh(render) {
  async function tick() {
    try {
      var data = await loadStatus();
      var err = document.getElementById("fetchError");
      if (err) err.hidden = true;
      render(data);
    } catch (e) {
      console.error(e);
      var err2 = document.getElementById("fetchError");
      if (err2) err2.hidden = false;
    }
  }
  tick();
  setInterval(tick, 5 * 60 * 1000); // 5分（自動再取得の間隔）
}

// ----------------------------------------
// 🧩 描画部品
// ----------------------------------------
// 🏷️ 状態バッジを作る
function statusBadge(status) {
  var meta = statusMeta(status);
  return el("span", "badge badge-" + (status || "unknown"), meta.label);
}

// 🤖 Bot1件分のピル（状態ドット＋名前＋状態ラベル）を作る
function botPill(bot) {
  var meta = statusMeta(bot.status);
  var pill = el("span", "bot-pill");
  pill.appendChild(el("span", "dot dot-small " + meta.dot));
  pill.appendChild(el("span", "bot-name", bot.name));
  pill.appendChild(el("span", "bot-status", meta.label));
  return pill;
}

// 🤖 Botピルの一覧を作る
function botList(bots) {
  var list = el("div", "bot-list");
  (bots || []).forEach(function (bot) {
    list.appendChild(botPill(bot));
  });
  return list;
}

// 📊 使用率バー（CPU / メモリ / ディスク）を描く（算出は status-core.js の usageSummary）
function usageGrid(metrics) {
  var items = usageSummary(metrics);
  if (!items.length) return null;
  var grid = el("div", "usage-grid");
  items.forEach(function (u) {
    var item = el("div", "usage-item");
    var head = el("div", "usage-head");
    head.appendChild(el("span", "usage-label", u.label));
    head.appendChild(el("span", "usage-value", u.percent + "%"));
    item.appendChild(head);
    var track = el("div", "usage-track");
    track.setAttribute("role", "img");
    track.setAttribute("aria-label", u.label + " 使用率 " + u.percent + "%");
    var fill = el("div", "usage-fill" + (u.level !== "ok" ? " is-" + u.level : ""));
    fill.style.width = u.percent + "%";
    track.appendChild(fill);
    item.appendChild(track);
    grid.appendChild(item);
  });
  return grid;
}

// 📋 メトリクス表を描く（行の合成は status-core.js の buildMetricRows）
function metricGrid(metrics) {
  var rows = buildMetricRows(metrics);
  if (!rows.length) return null;
  var grid = el("div", "metric-grid");
  rows.forEach(function (pair) {
    var cell = el("div", "metric");
    cell.appendChild(el("span", "metric-label", pair[0]));
    cell.appendChild(el("span", "metric-value", pair[1]));
    grid.appendChild(cell);
  });
  return grid;
}

// 📦 サービスワーカーを登録する（全ページ共通）
function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }
}
