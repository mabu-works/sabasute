"use strict";
// ==========================================
// 🌐 Webサービス詳細ページ（/web/）の描画
// /api/web-status（自動収集）のライブ値を優先し、失敗時は status.json の
// webServices スナップショットで表示する（トップページと同じ方式）。
// ==========================================

function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function chipFor(svc) {
  var wMeta = statusMeta(svc.status);
  var chip = el("a", "chip");
  chip.href = svc.url;
  chip.target = "_blank";
  chip.rel = "noopener";
  chip.appendChild(el("span", "dot dot-small " + wMeta.dot));
  chip.appendChild(el("span", "chip-name", svc.name));
  chip.appendChild(el("span", "chip-ms",
    typeof svc.responseMs === "number" ? svc.responseMs + "ms" : wMeta.label));
  return chip;
}

function renderWeb(items, checkedAt) {
  var summary = summarizeWeb(items);
  var webLine = document.getElementById("webLine");
  if (summary) {
    webLine.textContent = "🌐 Webサービス: " + summary.online + " / " + summary.total + " サイト応答あり";
    webLine.hidden = false;
  } else {
    webLine.hidden = true;
  }
  var chips = document.getElementById("webChips");
  if (!chips) return;
  chips.textContent = "";
  groupWebItems(items).forEach(function (group) {
    var box = el("div", "web-group");
    box.appendChild(el("h3", "web-group-title", group.label));
    var row = el("div", "web-chips");
    group.items.forEach(function (svc) { row.appendChild(chipFor(svc)); });
    box.appendChild(row);
    chips.appendChild(box);
  });
  var webChecked = document.getElementById("webCheckedAt");
  var checkedText = formatDateTime(checkedAt, false);
  if (webChecked && checkedText) webChecked.textContent = checkedText;
}

async function load() {
  var shown = false;
  try {
    var res = await fetch("/status.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    var data = await res.json();
    var snapshot = data.webServices || {};
    if (snapshot.items && snapshot.items.length) {
      renderWeb(snapshot.items, snapshot.checkedAt);
      shown = true;
    }
  } catch (e) {
    console.error(e);
  }
  try {
    var res2 = await fetch("/api/web-status");
    if (!res2.ok) throw new Error("HTTP " + res2.status);
    var live = await res2.json();
    if (live && live.items && live.items.length) {
      renderWeb(live.items, live.checkedAt);
      shown = true;
    }
  } catch (e) {
    console.error(e);
  }
  if (!shown) document.getElementById("fetchError").hidden = false;
}

load();
setInterval(load, 5 * 60 * 1000);
