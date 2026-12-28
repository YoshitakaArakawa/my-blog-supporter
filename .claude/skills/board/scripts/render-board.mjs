#!/usr/bin/env node
/**
 * render-board.mjs — 文面の見比べの画面（board.html）を board.json から決定的にレンダリングする
 *
 * 背景: 取捨・並び・立ち位置の議論はホワイトボードに描く。ホワイトボードは、文面のどの語が消えて
 * どの語が加わったかを見せられないので、文面の変更前後だけをこの画面で見比べる。LLM は今と案の
 * 文面を board.json に書くだけにし、語単位の差分、字数、前回から変わった所の印、HTML への置換は
 * このスクリプトに寄せる。書き方の規範は .claude/skills/board/references/html-board.md を参照。
 *
 * 使い方:
 *   node .claude/skills/board/scripts/render-board.mjs <board.json> [--template <path>] [--out <path>]
 *   --template 省略時: ../templates/board-template.html（このスクリプトからの相対パスで解決）
 *   --out      省略時: board.json と同じディレクトリの board.html
 *
 * 書き出すもの:
 *   board.html        今と案を横に並べた画面
 *   board.state.json  board.json と同じディレクトリ。場所の番号の対応と、前の版（rev）の中身。
 *                     番号を版をまたいで変えないためと、前回から変わった所に印を付けるために使う。手で編集しない
 *
 * 依存: Node 標準モジュールのみ（fs / path / url）。npm install 不要。
 *
 * ---------------------------------------------------------------------------
 * board.json スキーマ
 * ---------------------------------------------------------------------------
 * {
 *   "meta": {
 *     "title": string,             // 画面の題。数語
 *     "rev": number,               // 版。著者に見せる更新のたびに 1 増やす（1 始まりの整数）
 *     "updated": string            // yyyymmdd
 *   },
 *   "views": [{                    // 文面のまとまり。1〜4個。2個以上なら上に切り替えのボタンが出る
 *     "id": string,                // 英小文字・数字・ハイフン。版をまたいで変えない
 *     "label": string,             // 切り替えのボタンに出る名前。数語
 *     "rows": [{
 *       "place": string,           // 場所（タイトル・要旨・見出しなど）。まとまりの中で重複させない
 *       "now": string|null,        // 今の文面。新規なら null
 *       "plan": string|null,       // 案の文面。案が無ければ null
 *       "by": "ai"|"author"|null,  // plan があれば必須。"ai" は AI の案、"author" は著者が言ったことの写し
 *       "limit": number|null,      // 字数の上限。無ければ null
 *       "why": string|null         // 変える理由（1〜2文）。場所を押すと下に出る
 *     }]
 *   }]
 * }
 * 消える語・加わる語の色付けと字数（改行を除いた文字数）はスクリプトが計算する。
 * 文面が短ければ全部の場所を1つの表に、長ければ場所を1つずつ切り替えて出す。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(SCRIPT_DIR, "..");
const ROOT = path.resolve(SKILL_DIR, "../../..");            // リポジトリルート（出力パスの表示用）
const DEFAULT_TEMPLATE = path.join(SKILL_DIR, "templates/board-template.html");

// 画面の切り替えは、ボタンが1行に並ぶ数まで
const MAX_VIEWS = 4;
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

    if (v?.type != null && v.type !== "texts") {
      errs.push(`${at}.type は書かないか "texts"（今: ${JSON.stringify(v.type)}）。取捨・並びの図はホワイトボードに描く`);
      return;
    }
    if (!Array.isArray(v?.rows) || v.rows.length === 0) { errs.push(`${at}.rows が無い`); return; }
    v.rows.forEach((r, k) => {
      if (!isStr(r?.place)) errs.push(`${at}.rows[${k}].place が無い`);
      if (!isStr(r?.now) && !isStr(r?.plan)) errs.push(`${at}.rows[${k}] は now か plan のどちらかが要る`);
      if (isStr(r?.plan) && !isBy(r?.by)) errs.push(`${at}.rows[${k}].by は "ai" か "author"（plan があれば必須）`);
      if (r?.limit != null && !(Number.isInteger(r.limit) && r.limit > 0)) errs.push(`${at}.rows[${k}].limit は正の整数か null`);
    });
    if (new Set(v.rows.map((r) => r?.place)).size !== v.rows.length) errs.push(`${at}.rows に同じ place が2つある`);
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

// ---------- 画面の描画 ----------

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
      body += `<div class="cell" data-side="今">${x.nowHtml}${x.nowCount ? `<div class="count">${x.nowCount.html}</div>` : ""}</div>`;
      body += `<div class="cell" data-side="案">${x.planHtml}${x.hasPlan ? `<div class="count">${x.planCount.html}${byTag(x.r.by)}</div>` : ""}</div>`;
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

// 状態: 場所の番号と、前の版の中身。壊れていたら捨てて作り直す（番号は振り直しになる）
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
  for (const r of v.rows) {
    if (r.why && len(r.why) > WHY_WARN_CHARS) warnings.push(`理由が長い（${len(r.why)}字）: 「${r.why.slice(0, 20)}…」。1〜2文にする`);
  }
}

const viewsHtml = doc.views.map((v, i) => {
  const baseView = base ? (base.views ?? []).find((b) => b.id === v.id && Array.isArray(b.rows)) ?? null : null;
  const h = renderTexts(v, { num: numberer(v.id), baseView, warnings });
  // 最初の画面は、スクリプトが動かない環境でも見えるようにしておく
  return i === 0 ? h.replace(/(<section class="view"[^>]*) hidden>/, "$1>") : h;
}).join("\n");

const tabs = doc.views.length > 1
  ? `<nav class="tabs">${doc.views.map((v) => {
    const isNew = base && !(base.views ?? []).some((b) => b.id === v.id);
    return `<button type="button" class="tab" data-view="${esc(v.id)}" aria-selected="false">${esc(v.label)}${isNew ? DOT : ""}</button>`;
  }).join("")}</nav>`
  : "";

const usedBy = new Set(doc.views.flatMap((v) => v.rows.map((r) => r.by).filter(Boolean)));
const legend = [`<span class="txt"><del>消える語</del></span>`, `<span class="txt"><ins>加わる語</ins></span>`];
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

console.log(`文面の画面を書き出しました: ${path.relative(ROOT, out).split(path.sep).join("/")}`);
console.log(`  版 ${doc.meta.rev} / 画面 ${doc.views.length} 件${base ? ` / 版 ${base.meta?.rev} からの変化に印を付けた` : ""}`);
for (const w of warnings) console.log(`  注意: ${w}`);
