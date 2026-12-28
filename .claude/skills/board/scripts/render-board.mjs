#!/usr/bin/env node
/**
 * render-board.mjs — 議論の板（board.html）を board.json から決定的にレンダリングする
 *
 * 背景: 板は議論が進むたびに更新する。LLM が毎回 HTML 全体を書くと遅く、見た目も揃わない。
 * LLM は板の中身を board.json に書くだけにし、残る・外れる・加わるの判定、チップの番号、
 * 前回から変わった所の印、語単位の差分、字数の計算、HTML への置換はこのスクリプトに寄せる。
 * 何を板に置くか・置かないかの規範は .claude/skills/board/references/html-board.md を参照。
 * 取捨・並びの議論の主役はホワイトボードで、この板は文面の今と案（texts）に使う。lanes は、
 * ホワイトボードを作れない環境で代わりに使う。
 *
 * 使い方:
 *   node .claude/skills/board/scripts/render-board.mjs <board.json> [--template <path>] [--out <path>]
 *   --template 省略時: ../templates/board-template.html（このスクリプトからの相対パスで解決）
 *   --out      省略時: board.json と同じディレクトリの board.html
 *
 * 書き出すもの:
 *   board.html        板。1画面に収める前提の HTML
 *   board.state.json  board.json と同じディレクトリ。チップの番号の対応と、前の版（rev）の中身。
 *                     番号を版をまたいで変えないためと、前回から変わった所に印を付けるために使う。手で編集しない
 *
 * 依存: Node 標準モジュールのみ（fs / path / url）。npm install 不要。
 *
 * ---------------------------------------------------------------------------
 * board.json スキーマ
 * ---------------------------------------------------------------------------
 * {
 *   "meta": {
 *     "title": string,             // 板の題。数語
 *     "rev": number,               // 版。著者に見せる更新のたびに 1 増やす（1 始まりの整数）
 *     "updated": string            // yyyymmdd
 *   },
 *   "views": [ ... ]               // 画面。1〜4個。2個以上なら上に切り替えのボタンが出る
 * }
 *
 * by は "ai"（AI の案）か "author"（著者が言ったことの写し）。
 *
 * 1) lanes — 今と案の対比。段ごとにトピックのチップを並べる
 * {
 *   "type": "lanes",
 *   "id": string,                  // 英小文字・数字・ハイフン。版をまたいで変えない
 *   "label": string,               // 切り替えのボタンに出る名前。数語
 *   "rows": [{ "label": string, "ordered": boolean }],   // 段。ordered は並び順に意味がある段
 *   "now": {
 *     "label": string,             // 例: "今"
 *     "cells": [ [string, ...], ... ]      // rows と同じ数。チップの語
 *   },
 *   "plans": [{                    // 案。1〜4個。2個以上なら案の切り替えのボタンが出る
 *     "key": string,               // "A" "B" など。返事で使う
 *     "label": string,             // 案の名前。数語
 *     "by": "ai"|"author",
 *     "recommended": boolean,      // 推奨は1つまで。最初に開く案になる
 *     "why": string|null,          // この案の理由（1〜2文）。案のボタンを押すと下に出る
 *     "cells": [ [string, ...], ... ],     // rows と同じ数
 *     "whys": { "<チップの語>": string },  // この案での理由（加えた・外した・動かした理由）。無ければ {}
 *     "author": [string]           // この案のチップのうち、著者が言ったものの語。無ければ []
 *   }],
 *   "whys": { "<チップの語>": string }     // どの案でも同じ説明（そのチップが何か）。無ければ {}
 * }
 * チップは語の完全一致で同じものとみなす。残る・外れる・加わる・段が移るは、今との比較でスクリプトが
 * 判定する。今にあって案のどの段にも無いチップは、「外したもの」の段にスクリプトが集める。
 *
 * 2) texts — 短い文面の今と案
 * {
 *   "type": "texts", "id": string, "label": string,
 *   "rows": [{
 *     "place": string,             // 場所（タイトル・要旨・見出しなど）
 *     "now": string|null,          // 今の文面。新規なら null
 *     "plan": string|null,         // 案の文面。案が無ければ null
 *     "by": "ai"|"author"|null,    // plan があれば必須
 *     "limit": number|null,        // 字数の上限。無ければ null
 *     "why": string|null           // 変える理由（1〜2文）。場所を押すと下に出る
 *   }]
 * }
 * 消える語・加わる語の色付けと字数（改行を除いた文字数）はスクリプトが計算する。
 * 文面が短ければ全部の場所を1つの表に、長ければ場所を1つずつ切り替えて出す。
 *
 * 3) html — 上の型に合わない形の図を手書きする逃げ道。テンプレートの class（chips / chip 等）を使う
 * { "type": "html", "id": string, "label": string, "html": string }
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(SCRIPT_DIR, "..");
const ROOT = path.resolve(SKILL_DIR, "../../..");            // リポジトリルート（出力パスの表示用）
const DEFAULT_TEMPLATE = path.join(SKILL_DIR, "templates/board-template.html");

// 画面と案の切り替えは、ボタンが1行に並ぶ数まで。5つ以上は見比べられない（先に絞る）
const MAX_VIEWS = 4;
const MAX_PLANS = 4;
// チップは語。これより長いと文になり、1画面に収まらなくなる
const CHIP_WARN_CHARS = 16;
// 1列のチップがこれを超えると、ふつうの画面の高さでは1画面に収まらない恐れがある
const COLUMN_WARN_CHIPS = 18;
// 理由は下の1行に出す。これより長いと1行に収まらない
const WHY_WARN_CHARS = 120;
// 文面の合計がこの字数以下なら、全部の場所を1つの表で出す。超えたら場所を1つずつ切り替える
const TEXTS_TABLE_MAX_CHARS = 500;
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

const byTag = (by) => (by && BY_LABEL[by] ? `<span class="tag ${by}">${BY_LABEL[by]}</span>` : "");
const DOT = `<span class="dot" title="前回から変わった"></span>`;
const len = (s) => [...s].length;

/** 字数。改行を除いた文字数（サロゲートペアは1字） */
function countChars(s) {
  return len(s.replace(/\r?\n/g, ""));
}

// ---------- 検証 ----------

function validate(doc) {
  const errs = [];
  const isStr = (v) => typeof v === "string" && v !== "";
  const isBy = (v) => v === "ai" || v === "author";
  const isMap = (v) => v && typeof v === "object" && !Array.isArray(v) && Object.values(v).every((x) => typeof x === "string");

  if (!doc || typeof doc !== "object") return ["board.json がオブジェクトではない"];
  if (!doc.meta || !isStr(doc.meta.title)) errs.push("meta.title が無い");
  if (!doc.meta || !(Number.isInteger(doc.meta.rev) && doc.meta.rev >= 1)) errs.push("meta.rev は 1 以上の整数（著者に見せる更新のたびに 1 増やす）");
  if (!doc.meta || !/^\d{8}$/.test(String(doc.meta.updated ?? ""))) errs.push("meta.updated は yyyymmdd で書く");
  if (!Array.isArray(doc.views) || doc.views.length < 1 || doc.views.length > MAX_VIEWS) {
    errs.push(`views は 1〜${MAX_VIEWS} 個の配列`);
    return errs;
  }

  const ids = new Set();
  doc.views.forEach((v, i) => {
    const at = `views[${i}]`;
    if (!v || !/^[a-z0-9-]+$/.test(String(v.id ?? ""))) errs.push(`${at}.id は英小文字・数字・ハイフンで書く`);
    else if (ids.has(v.id)) errs.push(`${at}.id が重複している: ${v.id}`);
    else ids.add(v.id);
    if (!isStr(v?.label)) errs.push(`${at}.label が無い`);

    switch (v?.type) {
      case "lanes": {
        if (!Array.isArray(v.rows) || v.rows.length === 0) { errs.push(`${at}.rows が無い`); break; }
        v.rows.forEach((r, k) => { if (!isStr(r?.label)) errs.push(`${at}.rows[${k}].label が無い`); });
        const checkCells = (cells, where) => {
          if (!Array.isArray(cells) || cells.length !== v.rows.length) {
            errs.push(`${where}.cells は rows と同じ数（${v.rows.length}）の配列`);
            return;
          }
          cells.forEach((cell, k) => {
            if (!Array.isArray(cell) || !cell.every(isStr)) errs.push(`${where}.cells[${k}] は文字列の配列（チップの語）`);
            else if (new Set(cell).size !== cell.length) errs.push(`${where}.cells[${k}] に同じ語のチップが2つある`);
          });
        };
        if (!v.now || !isStr(v.now.label)) errs.push(`${at}.now.label が無い`);
        checkCells(v.now?.cells, `${at}.now`);
        if (!isMap(v.whys ?? {})) errs.push(`${at}.whys は { "チップの語": "理由" } の形`);
        if (!Array.isArray(v.plans) || v.plans.length < 1 || v.plans.length > MAX_PLANS) {
          errs.push(`${at}.plans は 1〜${MAX_PLANS} 個`);
          break;
        }
        const keys = new Set();
        v.plans.forEach((p, j) => {
          const pat = `${at}.plans[${j}]`;
          if (!isStr(p?.key)) errs.push(`${pat}.key が無い`);
          else if (keys.has(p.key)) errs.push(`${pat}.key が重複している: ${p.key}`);
          else keys.add(p.key);
          if (!isStr(p?.label)) errs.push(`${pat}.label が無い`);
          if (!isBy(p?.by)) errs.push(`${pat}.by は "ai" か "author"`);
          checkCells(p?.cells, pat);
          if (!isMap(p?.whys ?? {})) errs.push(`${pat}.whys は { "チップの語": "理由" } の形`);
          if (!(Array.isArray(p?.author ?? []) && (p?.author ?? []).every(isStr))) errs.push(`${pat}.author は語の配列`);
        });
        if (v.plans.filter((p) => p?.recommended).length > 1) errs.push(`${at} の推奨（recommended）は1つまで`);
        break;
      }
      case "texts": {
        if (!Array.isArray(v.rows) || v.rows.length === 0) { errs.push(`${at}.rows が無い`); break; }
        v.rows.forEach((r, k) => {
          if (!isStr(r?.place)) errs.push(`${at}.rows[${k}].place が無い`);
          if (!isStr(r?.now) && !isStr(r?.plan)) errs.push(`${at}.rows[${k}] は now か plan のどちらかが要る`);
          if (isStr(r?.plan) && !isBy(r?.by)) errs.push(`${at}.rows[${k}].by は "ai" か "author"（plan があれば必須）`);
          if (r?.limit != null && !(Number.isInteger(r.limit) && r.limit > 0)) errs.push(`${at}.rows[${k}].limit は正の整数か null`);
        });
        if (new Set(v.rows.map((r) => r?.place)).size !== v.rows.length) errs.push(`${at}.rows に同じ place が2つある`);
        break;
      }
      case "html":
        if (!isStr(v.html)) errs.push(`${at}.html が無い`);
        break;
      default:
        errs.push(`${at}.type は lanes / texts / html のどれか（今: ${JSON.stringify(v?.type)}）`);
    }
  });
  return errs;
}

// ---------- 語単位の差分 ----------

/** 英数字の連なりは1語、それ以外は1字ずつに分ける */
function tokenize(s) {
  return s.match(/[A-Za-z0-9]+|[\s\S]/gu) ?? [];
}

/** a → b の差分を [{ op: "eq"|"del"|"ins"|"both", text }] で返す。大きすぎる組は null */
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
  return raw.map((s, k) => {
    const short = s.op === "eq" && len(s.text) <= ABSORB_MAX_CHARS;
    const between = isChange(raw[k - 1]) && isChange(raw[k + 1]);
    return short && between ? { op: "both", text: s.text } : s;
  });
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

// ---------- 画面の描画 ----------

/** チップの語 → 段の番号 */
function rowOf(cells) {
  const map = new Map();
  cells.forEach((cell, ri) => cell.forEach((t) => { if (!map.has(t)) map.set(t, ri); }));
  return map;
}

function renderLanes(v, ctx) {
  const { num, baseView, warnings } = ctx;
  const nowRow = rowOf(v.now.cells);
  const baseNow = baseView ? rowOf(baseView.now.cells) : null;
  const viewWhys = v.whys ?? {};
  const def = v.plans.find((p) => p.recommended) ?? v.plans[0];

  const chip = (text, { state, from, why, by, changed }) => {
    const f = from ? `<span class="from">${esc(from)}</span>` : "";
    const cls = state === "add" ? " add" : state === "drop" ? " drop" : "";
    const w = why ? ` data-why="${esc(why)}"` : "";
    return `<button type="button" class="chip${cls}" data-n="${num(text)}" data-text="${esc(text)}"${w}><span class="n">${num(text)}</span><span class="t">${esc(text)}</span>${f}${byTag(by)}${changed ? DOT : ""}</button>`;
  };
  const cellHtml = (chips, ordered) => (chips.length
    ? `<div class="chips">${chips.join(ordered ? `<span class="sep">›</span>` : "")}</div>`
    : `<span class="empty">なし</span>`);

  let firstDrop = null;
  let firstAdd = null;

  const grids = v.plans.map((p) => {
    const planRow = rowOf(p.cells);
    const basePlan = baseView ? baseView.plans.find((b) => b.key === p.key) : null;
    const basePlanRow = basePlan ? rowOf(basePlan.cells) : null;
    const whyOf = (t) => (p.whys ?? {})[t] ?? viewWhys[t] ?? null;
    const authored = new Set(p.author ?? []);

    let g = `\n    <div class="lanes" data-plan="${esc(p.key)}"${p === def ? "" : " hidden"}>`;
    g += `\n      <div class="col rowlabel"></div><div class="col">${esc(v.now.label)}</div><div class="col plan">${esc(p.label)}${p.recommended ? `<span class="tag rec">推奨</span>` : ""}${byTag(p.by)}</div>`;

    v.rows.forEach((r, ri) => {
      const stayed = r.ordered ? keptInOrder(v.now.cells[ri], p.cells[ri]) : null;
      const nowChips = v.now.cells[ri].map((t) => {
        const dropped = !planRow.has(t);
        if (dropped && p === def && firstDrop == null) firstDrop = num(t);
        return chip(t, { state: dropped ? "drop" : "keep", why: whyOf(t), changed: baseNow ? !baseNow.has(t) : false });
      });
      const planChips = p.cells[ri].map((t) => {
        const changed = basePlanRow ? basePlanRow.get(t) !== ri : false;
        const by = authored.has(t) ? "author" : null;
        if (!nowRow.has(t)) {
          if (p === def && firstAdd == null) firstAdd = num(t);
          return chip(t, { state: "add", why: whyOf(t), by, changed });
        }
        if (nowRow.get(t) !== ri) return chip(t, { state: "keep", from: `← ${v.rows[nowRow.get(t)].label}`, why: whyOf(t), by, changed });
        const moved = r.ordered && !stayed.has(t);
        return chip(t, { state: "keep", from: moved ? "↕ 順序" : null, why: whyOf(t), by, changed });
      });
      if (Math.max(nowChips.length, planChips.length) > COLUMN_WARN_CHIPS) {
        warnings.push(`「${v.label}」の段「${r.label}」はチップが多い（${Math.max(nowChips.length, planChips.length)}個）。1画面に収まらない恐れがある`);
      }
      g += `\n      <div class="rowlabel">${esc(r.label)}</div><div>${cellHtml(nowChips, r.ordered)}</div><div>${cellHtml(planChips, r.ordered)}</div>`;
    });

    // 外したもの: 今にあって、この案のどの段にも無いチップ
    const dropped = [...nowRow.keys()].filter((t) => !planRow.has(t));
    if (dropped.length) {
      const chips = dropped.map((t) => chip(t, { state: "drop", why: whyOf(t), changed: basePlanRow ? basePlanRow.has(t) : false }));
      g += `\n      <div class="rowlabel tray">外したもの</div><div class="tray"></div><div class="tray">${cellHtml(chips, false)}</div>`;
    }
    return `${g}\n    </div>`;
  });

  // 案の切り替え（案が2つ以上の時だけ）
  let planbar = "";
  if (v.plans.length > 1) {
    const btns = v.plans.map((p) => {
      const isNew = baseView && !baseView.plans.some((b) => b.key === p.key);
      const w = p.why ? ` data-why="${esc(p.why)}"` : "";
      return `<button type="button" class="plan-btn" data-plan="${esc(p.key)}" aria-pressed="${p === def}"${w}><span class="key">${esc(p.key)}</span>${esc(p.label)}${p.recommended ? `<span class="tag rec">推奨</span>` : ""}${isNew ? DOT : ""}</button>`;
    }).join("");
    planbar = `\n    <div class="planbar"><span class="lead">案を切り替える</span>${btns}</div>`;
  }

  // 返事の仕方の例。実際の番号と案の名前から作る
  const says = [];
  if (firstDrop != null) says.push(`「${firstDrop} は残して」`);
  if (firstAdd != null) says.push(`「${firstAdd} は要らない」`);
  if (v.plans.length > 1) says.push(`「${(v.plans.find((p) => p !== def) ?? def).key} で」`);
  const say = says.length ? `口で返す: ${says.join("")}` : "";

  return `  <section class="view" data-view="${esc(v.id)}" data-plan="${esc(def.key)}" data-say="${esc(say)}" hidden>${planbar}${grids.join("")}\n  </section>`;
}

function renderTexts(v, ctx) {
  const { num, baseView, warnings } = ctx;
  const rows = v.rows.map((r, i) => {
    const hasNow = typeof r.now === "string" && r.now !== "";
    const hasPlan = typeof r.plan === "string" && r.plan !== "";
    const segs = hasNow && hasPlan ? diffTokens(r.now, r.plan) : null;
    if (hasNow && hasPlan && !segs) warnings.push(`「${r.place}」は長すぎるため、語の色付けを省いた`);
    const limit = r.limit ?? null;
    const count = (label, s) => {
      const n = countChars(s);
      const over = limit != null && n > limit;
      if (over) warnings.push(`字数超過: 「${r.place}」の${label} ${n}/${limit}`);
      return { html: `<span>${n}${limit != null ? `/${limit}` : ""} 字</span>${over ? `<span class="tag over">超過</span>` : ""}`, over };
    };
    const nowCount = hasNow ? count("今", r.now) : null;
    const planCount = hasPlan ? count("案", r.plan) : null;
    const base = baseView ? baseView.rows.find((b) => b.place === r.place) : null;
    return {
      i, r, hasPlan, nowCount, planCount,
      n: num(r.place),
      nowHtml: hasNow ? `<div class="txt">${segs ? renderSide(segs, "now") : esc(r.now)}</div>` : `<span class="empty">なし（新規）</span>`,
      planHtml: hasPlan ? `<div class="txt">${segs ? renderSide(segs, "plan") : hasNow ? esc(r.plan) : `<ins>${esc(r.plan)}</ins>`}</div>` : `<span class="empty">案なし</span>`,
      over: Boolean(nowCount?.over || planCount?.over),
      changed: baseView ? !base || base.now !== r.now || base.plan !== r.plan : false,
    };
  });

  const placeBtn = (x, extra) => {
    const w = x.r.why ? ` data-why="${esc(x.r.why)}"` : "";
    return `<button type="button" class="chip place-btn" data-place="${x.i}" data-n="${x.n}" data-text="${esc(x.r.place)}"${w}><span class="n">${x.n}</span><span class="t">${esc(x.r.place)}</span>${extra}${x.changed ? DOT : ""}</button>`;
  };
  const total = v.rows.reduce((a, r) => a + Math.max(countChars(r.now ?? ""), countChars(r.plan ?? "")), 0);
  const say = `口で返す: 「${rows[0].n} は今のままで」「${rows[0].n} の案でよい」`;
  let body;
  if (total <= TEXTS_TABLE_MAX_CHARS) {
    // 短い文面: 全部の場所を1つの表で見せる
    body = `\n    <div class="rows">\n      <div class="col place"></div><div class="col">今</div><div class="col">案</div>`;
    for (const x of rows) {
      body += `\n      <div class="place">${placeBtn(x, "")}</div>`;
      body += `<div>${x.nowHtml}${x.nowCount ? `<div class="count">${x.nowCount.html}</div>` : ""}</div>`;
      body += `<div>${x.planHtml}${x.hasPlan ? `<div class="count">${x.planCount.html}${byTag(x.r.by)}</div>` : ""}</div>`;
    }
    body += `\n    </div>`;
  } else {
    // 長い文面: 場所を1つずつ切り替える
    body = `\n    <div class="places">${rows.map((x) => placeBtn(x, x.over ? `<span class="tag over">超過</span>` : "")).join("")}</div>`;
    for (const x of rows) {
      body += `\n    <div class="pair" data-place="${x.i}"${x.i === 0 ? "" : " hidden"}>`;
      body += `<div><div class="side">今${x.nowCount ? `<span class="count">${x.nowCount.html}</span>` : ""}</div>${x.nowHtml}</div>`;
      body += `<div><div class="side">案${byTag(x.r.by)}${x.planCount ? `<span class="count">${x.planCount.html}</span>` : ""}</div>${x.planHtml}</div></div>`;
    }
  }
  return `  <section class="view" data-view="${esc(v.id)}" data-say="${esc(say)}" hidden>${body}\n  </section>`;
}

function renderHtml(v) {
  return `  <section class="view" data-view="${esc(v.id)}" data-say="" hidden>\n    <div class="free">${v.html}</div>\n  </section>`;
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

// 状態: チップの番号と、前の版の中身。壊れていたら捨てて作り直す（番号は振り直しになる）
const statePath = path.join(path.dirname(src), "board.state.json");
let state = { numbers: {}, last: null, base: null };
if (fs.existsSync(statePath)) {
  try {
    const s = JSON.parse(fs.readFileSync(statePath, "utf8"));
    if (s && typeof s === "object" && s.numbers && typeof s.numbers === "object") state = { numbers: s.numbers, last: s.last ?? null, base: s.base ?? null };
  } catch {
    console.log("  注意: board.state.json を読めなかったので作り直す（番号は振り直しになる）");
  }
}
// 版が進んだ時だけ、比べる相手（base）を前の版に進める。同じ版の描き直しでは進めない
if (state.last && state.last.meta?.rev !== doc.meta.rev) state.base = state.last;
state.last = doc;
const base = state.base;

const warnings = [];
const numberer = (viewId) => {
  const map = (state.numbers[viewId] ??= {});
  return (text) => {
    if (!(text in map)) map[text] = Object.values(map).reduce((a, b) => Math.max(a, b), 0) + 1;
    return map[text];
  };
};

for (const v of doc.views) {
  if (v.type !== "lanes") continue;
  const texts = new Set([...v.now.cells.flat(), ...v.plans.flatMap((p) => p.cells.flat())]);
  for (const t of texts) if (len(t) > CHIP_WARN_CHARS) warnings.push(`チップが長い（${len(t)}字）: 「${t}」。語にして、説明は whys に回す`);
  const whys = [...Object.values(v.whys ?? {}), ...v.plans.flatMap((p) => [p.why ?? "", ...Object.values(p.whys ?? {})])];
  for (const w of whys) if (len(w) > WHY_WARN_CHARS) warnings.push(`理由が長い（${len(w)}字）: 「${w.slice(0, 20)}…」。1〜2文にする`);
}

const viewsHtml = doc.views.map((v, i) => {
  const baseView = base ? (base.views ?? []).find((b) => b.id === v.id && b.type === v.type) ?? null : null;
  const ctx = { num: numberer(v.id), baseView, warnings };
  const h = v.type === "lanes" ? renderLanes(v, ctx) : v.type === "texts" ? renderTexts(v, ctx) : renderHtml(v);
  // 最初の画面は、スクリプトが動かない環境でも見えるようにしておく
  return i === 0 ? h.replace(/(<section class="view"[^>]*) hidden>/, "$1>") : h;
}).join("\n");

const tabs = doc.views.length > 1
  ? `<nav class="tabs">${doc.views.map((v) => {
    const isNew = base && !(base.views ?? []).some((b) => b.id === v.id);
    return `<button type="button" class="tab" data-view="${esc(v.id)}" aria-selected="false">${esc(v.label)}${isNew ? DOT : ""}</button>`;
  }).join("")}</nav>`
  : "";

const usedBy = new Set();
for (const v of doc.views) {
  if (v.type === "lanes") v.plans.forEach((p) => { usedBy.add(p.by); if ((p.author ?? []).length) usedBy.add("author"); });
  if (v.type === "texts") v.rows.forEach((r) => r.by && usedBy.add(r.by));
}
const legend = [];
if (doc.views.some((v) => v.type !== "html")) legend.push(`<span class="chip">残る</span>`, `<span class="chip drop"><span class="t">外れる</span></span>`, `<span class="chip add">加わる</span>`);
if (base) legend.push(`<span>${DOT} 前回から変わった</span>`);
if (usedBy.has("ai")) legend.push(`<span>${byTag("ai")} AI が書いた案</span>`);
if (usedBy.has("author")) legend.push(`<span>${byTag("author")} 著者が言ったこと</span>`);

// スカラーを先に置換する（画面の中身に {{...}} の字面があっても置換しないため）
let html = fs.readFileSync(template, "utf8");
html = fillScalars(html, { TITLE: esc(doc.meta.title) });
html = fillBlock(html, "TABS", tabs);
html = fillBlock(html, "LEGEND", legend.join(""));
html = fillBlock(html, "VIEWS", viewsHtml);

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html, "utf8");
fs.writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");

console.log(`板を書き出しました: ${path.relative(ROOT, out).split(path.sep).join("/")}`);
console.log(`  版 ${doc.meta.rev} / 画面 ${doc.views.length} 件${base ? ` / 版 ${base.meta?.rev} からの変化に印を付けた` : ""}`);
for (const w of warnings) console.log(`  注意: ${w}`);
