"use strict";
// ============================================================
// 🌐 Webサービス詳細ページ（/web/）の描画
// /api/web-status のライブ値を優先し、失敗時は status.json の
// webServices スナップショットで表示する（トップページと同じ方式）。
// チップの描画はトップページと揃えるため、このファイルに置く。
// ============================================================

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

// 🌐 Webサービス一覧（サマリ行・カテゴリ別チップ）を描く
function renderWeb(items, checkedAt) {
  var summary = summarizeWeb(items);
  var webLine = document.getElementById("webLine");
  if (summary) {
    webLine.textContent = "Webサービス: " + summary.online + " / " + summary.total + " サイト応答あり";
    webLine.hidden = false;
  } else {
    webLine.hidden = true;
  }

  var container = clear(document.getElementById("webGroups"));
  groupWebItems(items).forEach(function (group) {
    var box = el("section", "web-group");
    box.appendChild(el("h2", "web-group-title", group.label));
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

// 📡 スナップショット→ライブ値の順に読み込んで描く（両方失敗したらエラーを出す）
async function load() {
  var shown = false;
  try {
    var data = await loadStatus();
    var snapshot = data.webServices || {};
    if (snapshot.items && snapshot.items.length) {
      renderWeb(snapshot.items, snapshot.checkedAt);
      shown = true;
    }
  } catch (e) {
    console.error(e);
  }
  try {
    var res = await fetch("/api/web-status");
    if (!res.ok) throw new Error("HTTP " + res.status);
    var live = await res.json();
    if (live && live.items && live.items.length) {
      renderWeb(live.items, live.checkedAt);
      shown = true;
    }
  } catch (e) {
    console.error(e);
  }
  if (!shown) document.getElementById("fetchError").hidden = false;
}

initTheme();
registerServiceWorker();
load();
setInterval(load, 5 * 60 * 1000); // 5分（自動再取得の間隔）
