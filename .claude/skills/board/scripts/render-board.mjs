#!/usr/bin/env node
/**
 * render-board.mjs — 議論の板（board.html）を board.json から決定的にレンダリングする
 *
 * 背景: 板は議論が進むたびに更新する。LLM が毎回 HTML 全体を書くと遅く、見た目も揃わない。
 * LLM は板の中身を board.json に書くだけにし、残る・外れる・加わるの判定、語単位の差分、
 * 字数の計算、HTML への置換はこのスクリプトに寄せる。何を板に置くか・置かないかの規範は
 * .claude/skills/board/references/board-spec.md を参照。
 *
 * 使い方:
 *   node .claude/skills/board/scripts/render-board.mjs <board.json> [--template <path>] [--out <path>]
 *   --template 省略時: ../templates/board-template.html（このスクリプトからの相対パスで解決）
 *   --out      省略時: board.json と同じディレクトリの board.html
 *
 * 依存: Node 標準モジュールのみ（fs / path / url）。npm install 不要。
 *
 * ---------------------------------------------------------------------------
 * board.json スキーマ
 * ---------------------------------------------------------------------------
 * {
 *   "meta": {
 *     "title": string,             // 板の題。何についての議論かが分かる名前
 *     "lede": string|null,         // この板で決めること（1〜2文）
 *     "updated": string            // yyyymmdd
 *   },
 *   "blocks": [ ... ],             // 表示順。下の5種。空配列可
 *   "decided": [{                  // 決まったこと。空配列可
 *     "date": string,              // yyyymmdd
 *     "what": string,              // 何に決まったか（1行）
 *     "where": string|null         // 書いた正本（例: "outline.md"）。まだ書いていなければ null
 *   }]
 * }
 *
 * by は "ai"（AI の案）か "author"（著者が言ったことの写し）。案の列・文面の案・選択肢で必須。
 *
 * 1) lanes — 今と案の対比。段ごとにトピックのチップを並べる
 * {
 *   "type": "lanes", "title": string, "note": string|null,
 *   "columns": [                   // 先頭が基準（今）。2列目以降が案。2〜4列
 *     { "label": "今" },
 *     { "label": "案", "by": "ai" }
 *   ],
 *   "rows": [{
 *     "label": string,             // 段の名前（欄・章・段など）
 *     "ordered": boolean,          // true なら並び順に番号を振り、今と位置が違うチップに「今 n」を添える
 *     "cells": [ [chip, ...], [chip, ...] ]   // columns と同じ順・同じ数
 *   }]
 * }
 * chip は string か { "text": string, "note": string|null, "by": "author"|null }。
 * 残る・外れる・加わる・段が移るは、基準の列との比較でスクリプトが判定する。チップは text の完全一致で
 * 同じものとみなす。案の列から消えた基準のチップは、その列の「外したもの」の段にスクリプトが集める。
 *
 * 2) texts — 短い文面の今と案
 * {
 *   "type": "texts", "title": string, "note": string|null,
 *   "rows": [{
 *     "place": string,             // 場所（タイトル・要旨・見出しなど）
 *     "now": string|null,          // 今の文面。新規なら null
 *     "plan": string|null,         // 案の文面。案が無ければ null
 *     "by": "ai"|"author"|null,    // plan があれば必須
 *     "limit": number|null,        // 字数の上限。無ければ null
 *     "why": string|null           // 変える理由（1〜2文）
 *   }]
 * }
 * 消える語・加わる語の色付けと字数（改行を除いた文字数）はスクリプトが計算する。
 *
 * 3) decision — 決めること。番号はスクリプトが上から振る
 * {
 *   "type": "decision", "title": string, "note": string|null,
 *   "options": [{                  // 2〜4個
 *     "key": string,               // "A" "B" など。返事で使う
 *     "label": string, "by": "ai"|"author",
 *     "recommended": boolean,      // 推奨は1つまで
 *     "pros": string[], "cons": string[]
 *   }]
 * }
 *
 * 4) notes — 箇条書きのメモ（置いた仮定など）
 * { "type": "notes", "title": string, "note": string|null, "items": string[] }
 *
 * 5) html — 上の型に合わない形の図を手書きする逃げ道。テンプレートの class（chip / tag 等）を使う
 * { "type": "html", "title": string, "note": string|null, "html": string }
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(SCRIPT_DIR, "..");
const ROOT = path.resolve(SKILL_DIR, "../../..");            // リポジトリルート（出力パスの表示用）
const DEFAULT_TEMPLATE = path.join(SKILL_DIR, "templates/board-template.html");

// 列が5つ以上になると1列が狭くなり、チップが1語ずつ折り返して読めない
const MAX_COLUMNS = 4;
// 選択肢が5つ以上だと見比べられない（決める前に絞る）
const MAX_OPTIONS = 4;
// 語単位の差分は O(n*m)。短い文面が対象なので、これを超える組は色付けを諦めて全文を出す
const MAX_DIFF_CELLS = 4_000_000;
// 変更に挟まれた、この字数以下の一致は変更に吸収する（助詞1〜2字だけが残って色が細切れになるのを防ぐ）
const ABSORB_MAX_CHARS = 2;

const BY_LABEL = { ai: "AI案", author: "著者" };

// ---------- 小さなユーティリティ ----------

function esc(v) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function fillScalars(html, map) {
  let out = html;
  for (const [key, value] of Object.entries(map)) out = out.split(`{{${key}}}`).join(value);
  return out;
}

function fillBlock(html, name, content) {
  const start = `<!-- ${name}:START -->`;
  const end = `<!-- ${name}:END -->`;
  const si = html.indexOf(start);
  const ei = html.indexOf(end);
  if (si === -1 || ei === -1 || ei < si) {
    console.error(`テンプレートのマーカーが壊れています: ${name}（${start} 〜 ${end} が見つからない）`);
    process.exit(1);
  }
  return html.slice(0, si) + content + html.slice(ei + end.length);
}

function byTag(by) {
  return by && BY_LABEL[by] ? `<span class="tag ${by}">${BY_LABEL[by]}</span>` : "";
}

function chipOf(c) {
  return typeof c === "string" ? { text: c, note: null, by: null } : { text: c.text, note: c.note ?? null, by: c.by ?? null };
}

/** 字数。改行を除いた文字数（サロゲートペアは1字） */
function countChars(s) {
  return [...s.replace(/\r?\n/g, "")].length;
}

// ---------- 検証 ----------

function validate(doc) {
  const errs = [];
  const isStr = (v) => typeof v === "string" && v !== "";
  const isBy = (v) => v === "ai" || v === "author";

  if (!doc || typeof doc !== "object") return ["board.json がオブジェクトではない"];
  if (!doc.meta || !isStr(doc.meta.title)) errs.push("meta.title が無い");
  if (!doc.meta || !/^\d{8}$/.test(String(doc.meta.updated ?? ""))) errs.push("meta.updated は yyyymmdd で書く");
  if (!Array.isArray(doc.blocks)) errs.push("blocks は配列で書く");
  if (!Array.isArray(doc.decided)) errs.push("decided は配列で書く（無ければ空配列）");

  (Array.isArray(doc.blocks) ? doc.blocks : []).forEach((b, i) => {
    const at = `blocks[${i}]`;
    if (!b || !isStr(b.title)) errs.push(`${at}.title が無い`);
    switch (b?.type) {
      case "lanes": {
        const cols = b.columns;
        if (!Array.isArray(cols) || cols.length < 2 || cols.length > MAX_COLUMNS) {
          errs.push(`${at}.columns は 2〜${MAX_COLUMNS} 列（先頭が今、2列目以降が案）`);
          break;
        }
        cols.forEach((c, j) => {
          if (!isStr(c?.label)) errs.push(`${at}.columns[${j}].label が無い`);
          if (j > 0 && !isBy(c?.by)) errs.push(`${at}.columns[${j}].by は "ai" か "author"（案の列で必須）`);
        });
        if (!Array.isArray(b.rows) || b.rows.length === 0) { errs.push(`${at}.rows が無い`); break; }
        b.rows.forEach((r, k) => {
          if (!isStr(r?.label)) errs.push(`${at}.rows[${k}].label が無い`);
          if (!Array.isArray(r?.cells) || r.cells.length !== cols.length) {
            errs.push(`${at}.rows[${k}].cells は columns と同じ数（${cols.length}）の配列`);
            return;
          }
          r.cells.forEach((cell, j) => {
            if (!Array.isArray(cell)) { errs.push(`${at}.rows[${k}].cells[${j}] は配列で書く`); return; }
            cell.forEach((c, m) => {
              if (!(isStr(c) || isStr(c?.text))) errs.push(`${at}.rows[${k}].cells[${j}][${m}] は文字列か { text }`);
            });
          });
        });
        break;
      }
      case "texts": {
        if (!Array.isArray(b.rows) || b.rows.length === 0) { errs.push(`${at}.rows が無い`); break; }
        b.rows.forEach((r, k) => {
          if (!isStr(r?.place)) errs.push(`${at}.rows[${k}].place が無い`);
          if (!isStr(r?.now) && !isStr(r?.plan)) errs.push(`${at}.rows[${k}] は now か plan のどちらかが要る`);
          if (isStr(r?.plan) && !isBy(r?.by)) errs.push(`${at}.rows[${k}].by は "ai" か "author"（plan があれば必須）`);
          if (r?.limit != null && !(Number.isInteger(r.limit) && r.limit > 0)) errs.push(`${at}.rows[${k}].limit は正の整数か null`);
        });
        break;
      }
      case "decision": {
        const opts = b.options;
        if (!Array.isArray(opts) || opts.length < 2 || opts.length > MAX_OPTIONS) {
          errs.push(`${at}.options は 2〜${MAX_OPTIONS} 個`);
          break;
        }
        opts.forEach((o, j) => {
          if (!isStr(o?.key)) errs.push(`${at}.options[${j}].key が無い`);
          if (!isStr(o?.label)) errs.push(`${at}.options[${j}].label が無い`);
          if (!isBy(o?.by)) errs.push(`${at}.options[${j}].by は "ai" か "author"`);
        });
        if (opts.filter((o) => o?.recommended).length > 1) errs.push(`${at} の推奨（recommended）は1つまで`);
        break;
      }
      case "notes":
        if (!Array.isArray(b.items) || b.items.length === 0) errs.push(`${at}.items が無い`);
        break;
      case "html":
        if (!isStr(b.html)) errs.push(`${at}.html が無い`);
        break;
      default:
        errs.push(`${at}.type は lanes / texts / decision / notes / html のどれか（今: ${JSON.stringify(b?.type)}）`);
    }
  });

  (Array.isArray(doc.decided) ? doc.decided : []).forEach((d, i) => {
    if (!/^\d{8}$/.test(String(d?.date ?? ""))) errs.push(`decided[${i}].date は yyyymmdd で書く`);
    if (!isStr(d?.what)) errs.push(`decided[${i}].what が無い`);
  });
  return errs;
}

// ---------- 語単位の差分 ----------

/** 英数字の連なりは1語、それ以外は1字ずつに分ける */
function tokenize(s) {
  return s.match(/[A-Za-z0-9]+|[\s\S]/gu) ?? [];
}

/** a → b の差分を [{ op: "eq"|"del"|"ins", text }] で返す。大きすぎる組は null */
function diffTokens(a, b) {
  const A = tokenize(a);
  const B = tokenize(b);
  const n = A.length;
  const m = B.length;
  if (n * m > MAX_DIFF_CELLS) return null;

  // LCS の長さ表（後ろから埋める）
  const W = m + 1;
  const L = new Uint32Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i * W + j] = A[i] === B[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
    }
  }
  const raw = [];
  const push = (op, text) => {
    const last = raw[raw.length - 1];
    if (last && last.op === op) last.text += text;
    else raw.push({ op, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { push("eq", A[i]); i++; j++; }
    else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) { push("del", A[i]); i++; }
    else { push("ins", B[j]); j++; }
  }
  while (i < n) push("del", A[i++]);
  while (j < m) push("ins", B[j++]);

  // 変更に挟まれた短い一致を、両側の変更に吸収する
  const isChange = (s) => s && s.op !== "eq";
  const segs = raw.map((s, k) => {
    const short = s.op === "eq" && [...s.text].length <= ABSORB_MAX_CHARS;
    const between = isChange(raw[k - 1]) && isChange(raw[k + 1]);
    return short && between ? { op: "both", text: s.text } : s;
  });
  return segs;
}

/** 差分の片側（今 = del 側、案 = ins 側）を HTML にする。連続する変更は1つの del / ins にまとめる */
function renderSide(segs, side) {
  const mine = side === "now" ? "del" : "ins";
  const other = side === "now" ? "ins" : "del";
  let html = "";
  let run = "";
  const flush = () => { if (run) { html += `<${mine}>${esc(run)}</${mine}>`; run = ""; } };
  for (const s of segs) {
    if (s.op === other) continue;
    if (s.op === mine || s.op === "both") run += s.text;
    else { flush(); html += esc(s.text); }
  }
  flush();
  return html;
}

// ---------- ブロックの描画 ----------

function sectionOpen(b) {
  const note = b.note ? `\n  <p class="note">${esc(b.note)}</p>` : "";
  return `<section class="sec">\n  <h2>${esc(b.title)}</h2>${note}`;
}

/** base と plan の両方にあるチップのうち、相対的な順序が保たれているもの（最長共通部分列）を返す */
function keptInOrder(base, plan) {
  const n = base.length;
  const m = plan.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      L[i][j] = base[i] === plan[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
  }
  const kept = new Set();
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (base[i] === plan[j]) { kept.add(base[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return kept;
}

function renderLanes(b) {
  const cols = b.columns;
  const singlePlan = cols.length === 2;

  // 基準（今）の列で、チップがどの段の何番目にあるか
  const basePos = new Map();
  b.rows.forEach((r, ri) => r.cells[0].forEach((c, ci) => {
    const t = chipOf(c).text;
    if (!basePos.has(t)) basePos.set(t, { ri, ci });
  }));
  // 案の列ごとに、その列に載っているチップ
  const planSets = cols.map((_, j) => {
    const set = new Set();
    if (j > 0) b.rows.forEach((r) => r.cells[j].forEach((c) => set.add(chipOf(c).text)));
    return set;
  });

  const chipHtml = (c, { state, num, from }) => {
    const chip = chipOf(c);
    const n = num != null ? `<span class="n">${num}</span>` : "";
    const f = from ? `<span class="from">${esc(from)}</span>` : "";
    const note = chip.note ? `<span class="cnote">${esc(chip.note)}</span>` : "";
    const cls = state === "add" ? " add" : state === "drop" ? " drop" : "";
    return `<span class="chip${cls}">${n}${esc(chip.text)}${f}${byTag(chip.by)}${note}</span>`;
  };

  let html = `${sectionOpen(b)}\n  <div class="lanes" style="--cols:${cols.length}">\n    <div class="col rowlabel"></div>`;
  cols.forEach((c, j) => { html += `\n    <div class="col">${esc(c.label)}${j > 0 ? byTag(c.by) : ""}</div>`; });

  b.rows.forEach((r, ri) => {
    html += `\n    <div class="rowlabel">${esc(r.label)}</div>`;
    r.cells.forEach((cell, j) => {
      // 並び順のある段では、今と相対的な順序が変わったチップだけを「動いた」とみなす
      // （1つ外れただけで後ろの全部に「今 n」が付くのを防ぐ）
      const stayed = j > 0 && r.ordered
        ? keptInOrder(r.cells[0].map((c) => chipOf(c).text), cell.map((c) => chipOf(c).text))
        : null;
      const chips = cell.map((c, ci) => {
        const t = chipOf(c).text;
        const num = r.ordered ? ci + 1 : null;
        if (j === 0) {
          // 今の列。案が1つだけの時は、案で外れるチップに色を付ける
          const dropped = singlePlan && !planSets[1].has(t);
          return chipHtml(c, { state: dropped ? "drop" : "keep", num });
        }
        const base = basePos.get(t);
        if (!base) return chipHtml(c, { state: "add", num });
        if (base.ri !== ri) return chipHtml(c, { state: "keep", num, from: `← ${b.rows[base.ri].label}` });
        const moved = r.ordered && !stayed.has(t);
        return chipHtml(c, { state: "keep", num, from: moved ? `今 ${base.ci + 1}` : null });
      });
      const body = chips.length ? `<div class="chips">${chips.join("")}</div>` : `<span class="empty">なし</span>`;
      html += `\n    <div data-col="${esc(cols[j].label)}">${body}</div>`;
    });
  });

  // 外したもの: 基準にあって、その案の列のどの段にも無いチップ
  const trays = cols.map((_, j) => (j === 0 ? [] : [...basePos.keys()].filter((t) => !planSets[j].has(t))));
  if (trays.some((t) => t.length)) {
    html += `\n    <div class="rowlabel tray">外したもの</div>`;
    cols.forEach((c, j) => {
      const body = trays[j].length
        ? `<div class="chips">${trays[j].map((t) => `<span class="chip drop">${esc(t)}</span>`).join("")}</div>`
        : "";
      html += `\n    <div class="tray" data-col="${esc(c.label)}">${body}</div>`;
    });
  }
  return `${html}\n  </div>\n</section>`;
}

function renderTexts(b, warnings) {
  let html = `${sectionOpen(b)}\n  <div class="texts">\n    <div class="th">場所</div><div class="th">今</div><div class="th">案</div><div class="th">字数</div>`;
  for (const r of b.rows) {
    const hasNow = typeof r.now === "string" && r.now !== "";
    const hasPlan = typeof r.plan === "string" && r.plan !== "";
    const segs = hasNow && hasPlan ? diffTokens(r.now, r.plan) : null;
    if (hasNow && hasPlan && !segs) warnings.push(`「${r.place}」は長すぎるため、語の色付けを省いた`);

    const nowHtml = !hasNow ? `<span class="empty">なし（新規）</span>` : `<div class="txt">${segs ? renderSide(segs, "now") : esc(r.now)}</div>`;
    let planHtml = `<span class="empty">案なし</span>`;
    if (hasPlan) {
      const txt = segs ? renderSide(segs, "plan") : hasNow ? esc(r.plan) : `<ins>${esc(r.plan)}</ins>`;
      const why = r.why ? `<span>${esc(r.why)}</span>` : "";
      planHtml = `<div class="txt">${txt}</div><div class="by">${byTag(r.by)}${why}</div>`;
    }

    const counts = [];
    const limit = r.limit ?? null;
    const fmt = (label, s) => {
      const n = countChars(s);
      const over = limit != null && n > limit;
      if (over) warnings.push(`字数超過: 「${r.place}」の${label} ${n}/${limit}`);
      return `<span>${label} ${n}${limit != null ? `/${limit}` : ""}${over ? ` <span class="tag over">超過</span>` : ""}</span>`;
    };
    if (hasNow) counts.push(fmt("今", r.now));
    if (hasPlan) counts.push(fmt("案", r.plan));

    html += `\n    <div class="place">${esc(r.place)}</div><div data-col="今">${nowHtml}</div><div data-col="案">${planHtml}</div><div class="count" data-col="字数">${counts.join("")}</div>`;
  }
  return `${html}\n  </div>\n</section>`;
}

function renderDecision(b, num) {
  const opts = b.options.map((o) => {
    const li = [
      ...(o.pros ?? []).map((p) => `<li class="p">${esc(p)}</li>`),
      ...(o.cons ?? []).map((c) => `<li class="m">${esc(c)}</li>`),
    ].join("");
    const rec = o.recommended ? `<span class="tag rec">推奨</span>` : "";
    return `\n      <div class="opt${o.recommended ? " pick" : ""}">\n        <div class="name"><span class="key">${esc(o.key)}</span>${esc(o.label)}${rec}${byTag(o.by)}</div>${li ? `\n        <ul class="pm">${li}</ul>` : ""}\n      </div>`;
  }).join("");
  const note = b.note ? `\n    <p class="why">${esc(b.note)}</p>` : "";
  return `<section class="decide">\n    <div class="q"><span class="num">決めること ${num}</span><h3>${esc(b.title)}</h3></div>\n    <div class="opts">${opts}\n    </div>${note}\n</section>`;
}

function renderNotes(b) {
  return `${sectionOpen(b)}\n  <ul class="items">${b.items.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>\n</section>`;
}

function renderHtml(b) {
  return `${sectionOpen(b)}\n  ${b.html}\n</section>`;
}

// ---------- メイン ----------

const args = process.argv.slice(2);
let src = null;
let out = null;
let template = DEFAULT_TEMPLATE;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--out") { out = path.resolve(args[++i] ?? ""); continue; }
  if (args[i] === "--template") { template = path.resolve(args[++i] ?? ""); continue; }
  src = path.resolve(args[i]);
}
if (!src || !fs.existsSync(src)) {
  console.error("usage: node .claude/skills/board/scripts/render-board.mjs <board.json> [--template <path>] [--out <path>]");
  process.exit(1);
}
if (!fs.existsSync(template)) {
  console.error(`テンプレートが見つかりません: ${template}`);
  process.exit(1);
}
out = out ?? path.join(path.dirname(src), "board.html");

let doc;
try {
  doc = JSON.parse(fs.readFileSync(src, "utf8"));
} catch (e) {
  console.error(`board.json を JSON として読めません: ${e.message}`);
  process.exit(1);
}
const errs = validate(doc);
if (errs.length) {
  console.error(`board.json に直すところがあります（${errs.length}件）:`);
  for (const e of errs) console.error(`  - ${e}`);
  process.exit(1);
}

const warnings = [];
let decisionNum = 0;
const decisions = [];
const blocksHtml = doc.blocks.map((b) => {
  switch (b.type) {
    case "lanes": return renderLanes(b);
    case "texts": return renderTexts(b, warnings);
    case "decision": decisions.push(b); return renderDecision(b, ++decisionNum);
    case "notes": return renderNotes(b);
    default: return renderHtml(b);
  }
}).join("\n\n");

const hasDiff = doc.blocks.some((b) => b.type === "lanes" || b.type === "texts");
const usedBy = new Set();
for (const b of doc.blocks) {
  if (b.type === "lanes") {
    b.columns.forEach((c) => c.by && usedBy.add(c.by));
    b.rows.forEach((r) => r.cells.forEach((cell) => cell.forEach((c) => { const by = chipOf(c).by; if (by) usedBy.add(by); })));
  }
  if (b.type === "texts") b.rows.forEach((r) => r.by && usedBy.add(r.by));
  if (b.type === "decision") b.options.forEach((o) => usedBy.add(o.by));
}
const legendParts = [];
if (hasDiff) legendParts.push(`<span class="chip">そのまま残る</span>`, `<span class="chip drop">案で外れる</span>`, `<span class="chip add">案で加わる</span>`);
if (usedBy.has("ai")) legendParts.push(`<span>${byTag("ai")} AI が書いた案</span>`);
if (usedBy.has("author")) legendParts.push(`<span>${byTag("author")} 著者が言ったことの写し</span>`);
const legend = legendParts.length ? `<div class="legend">${legendParts.join("")}</div>` : "";

const decided = doc.decided.length
  ? `<section class="sec">\n  <h2>決まったこと</h2>\n  <ul class="decided">${doc.decided.map((d) => `<li><span class="date">${esc(d.date)}</span><span>${esc(d.what)}</span>${d.where ? `<span class="where">→ ${esc(d.where)}</span>` : ""}</li>`).join("")}</ul>\n</section>`
  : "";

// 返事の仕方。推奨が全部に付いていれば「推奨で」で全部決まると案内する
let reply = "";
if (decisions.length) {
  const allRec = decisions.every((d) => d.options.some((o) => o.recommended));
  const first = decisions[0];
  const alt = first.options.find((o) => !o.recommended) ?? first.options[0];
  const lines = [];
  if (allRec) lines.push(`<p><b>「推奨で」</b> と言えば、${decisions.length > 1 ? `${decisions.length}つとも` : ""}推奨の案で進める。</p>`);
  lines.push(`<p>${allRec ? "違うところだけ " : ""}<b>「1 は ${esc(alt.key)}」</b> のように言えば、${allRec ? "そこだけ変える" : "その案で進める"}。</p>`);
  lines.push(`<p>板に無い案や、足したい・外したいものは、そのまま言葉で伝える。</p>`);
  reply = `<section class="reply">\n  <h3>返事の仕方</h3>\n  ${lines.join("\n  ")}\n</section>`;
}

const metaParts = [`更新 ${esc(doc.meta.updated)}`];
if (decisions.length) metaParts.push(`決めること ${decisions.length} 件`);
if (doc.decided.length) metaParts.push(`決まったこと ${doc.decided.length} 件`);

// スカラーを先に置換する（ブロックの中身に {{...}} の字面があっても置換しないため）
let html = fs.readFileSync(template, "utf8");
html = fillScalars(html, {
  TITLE: esc(doc.meta.title),
  LEDE: doc.meta.lede ? `<p class="lede">${esc(doc.meta.lede)}</p>` : "",
  META: metaParts.join(" ・ "),
});
html = fillBlock(html, "LEGEND", legend);
html = fillBlock(html, "BLOCKS", blocksHtml);
html = fillBlock(html, "DECIDED", decided);
html = fillBlock(html, "REPLY", reply);

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html, "utf8");

console.log(`板を書き出しました: ${path.relative(ROOT, out).split(path.sep).join("/")}`);
console.log(`  ブロック ${doc.blocks.length} 件 / 決めること ${decisions.length} 件 / 決まったこと ${doc.decided.length} 件`);
for (const w of warnings) console.log(`  注意: ${w}`);
