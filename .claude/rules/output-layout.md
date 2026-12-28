---
paths: ["output/**", "published/**"]
---

# 作業ディレクトリの構成

```
published/{yyyymmdd}_{テーマ}/        公開層。/blog-promote が選別・点検した記事の成果物のみ（20260912 以降の記事は下記のサブセット。それ以前の記事は旧構成（brief.md・critique/・comparison/ 等）のままで、core.md が無い）。登壇は置かない

output/{yyyymmdd}_{テーマ}/           記事・登壇ごとの作業ディレクトリ（非公開・gitignore）
  core.md                            著者の核（問い／読者／読後／動機／現在地の5行と形式）。全工程の不変条件。承認後はAIが書き換えない
  references.md                      出典一覧（1行要旨）。掘る工程で必要になった時に追記
  references/                        記事固有の raw 参考資料（PDF・画像・テキスト。第三者素材なので公開層へ出さない）
  thinking.md                        掘った思考（スコープ／各観点／駐車場／素材／未決。最新が正）
  outline.md                         記事の見出し構成・資料接続（任意。最新が正）
  map.json                           地図の抽出結果（map.html の入力）
  map.html                           計画の見取り図（節目ごとに上書き。正本は Markdown 側）
  whiteboard.json                    議論のホワイトボードとの結び付き（アーティファクトの URL と作成日。/board が書く。板の中身はアーティファクトの側にあり、決まったことは正本の Markdown に書く）
  board.json                         文面の画面の中身（文面の今と案。/board が書く。最新が正。ホワイトボードを作れない環境では、取捨の図もここに書く）
  board.html                         文面の画面（/board の render-board.mjs の生成物。手で編集しない。決まったことは正本の Markdown に書く）
  board.state.json                   文面の画面の番号と前の版の中身（render-board.mjs が書く。手で編集しない。話題を切り替える時に消す）
  draft.md                           記事本文（AI版）
  preview/index.html                 draft.md の HTML プレビュー（scripts/render-preview.mjs の生成物。手で編集しない）
  experiments/                       構成の議論用に全文を組み直した案（{案名}.md と、render-preview.mjs --out で出した {案名}.html）。差分ではなく全文で見比べる。採用分は draft.md へ反映し、残す義務はない
  images/                            /illustrate と /blog-thumbnail の成果物 PNG だけ（ブログへ載せるもの。改訂は上書き）
    thumbnail.png                    記事のカバー画像（/blog-thumbnail の成果物。ソースは src/thumbnail.html）
    src/                             図のソース（{図名}.svg / .html）
    _archive/                        著者が見比べを求めた時だけ旧版を移す（任意）
  draft_user.md                      記事本文（著者推敲版。書く工程の完了時に空で作成。Wix で書く時は /blog-wix-sync の pull で上書き）
  wix.json                           Wix の投稿との結び付き（投稿 ID・上げた画像の ID・同期時点。/blog-wix-sync が書く。手で編集しない）
  wix-dryrun.json                    /blog-wix-sync push --dry-run の変換結果（確認用。消してよい）
  wix-snapshots/                     /blog-wix-sync が残す Wix の下書きの JSON（pull_*: 取得時、before-push_*: 上書き直前。版の履歴の代わり）
  revision/                          固めた後の直し・追記の差分（ほぼ完成した時点や公開後に、細かい修正を見返す時に作る）
    baseline.md                      固めた時点の本文のスナップショット（scripts/revise.mjs freeze で保存。切り直すと _archive/ へ退避）
    draft_revision.md                基準からの差分を {+ +} {- -} {? ?} で書いた正本（scripts/revise.mjs show が生成。AI が直接書いてもよい）
    index.html                       変更箇所だけ色付きの HTML（scripts/render-revision.mjs の生成物。手で編集しない）
  review/                            /review の出力。lens ごとに独立した連番で時系列に蓄積
    critique_01.md / drift_01.md / readers_01.md / audience_01.md / author_01.md   lens ごとの指摘
    readers_01_{ラベル}.md           readers をペルソナ指定で回した時の指摘（並列の起動が衝突しないようラベルで分ける）
    screens/readers_01/              readers が読んだ画面（mobile_NN.png・desktop_NN.png・screens.json・page.html。scripts/shoot-preview.mjs の生成物。消してよい）
  x-posts.md                         X 告知ポストの文案（/blog-announce の出力。採否と投稿は著者が行う）
  published.md                       公開 Web 記事の取得スナップショット（/blog-wix-sync の pull --published。改訂の基準と slug 重複確認に使う。2026年6月以前の一部の記事は comparison/published.md にある。無い記事もある）

```

## 登壇（形式: 登壇）

core.md・thinking.md・references.md・references/・map.json・map.html・whiteboard.json・board.json・board.html・board.state.json・review/ は上と同じ。outline.md・draft.md から先の代わりに、次を置く。

```
output/{yyyymmdd}_{テーマ}/
  event.md                           主催の規定
  storyline.md                       段ごとの流れ（任意）
  deck.md                            ゴーストデッキと台詞
  preview/deck.html                  deck.md のストーリーボード（scripts/render-deck.mjs の生成物。手で編集しない）
  figures/                           スライドに貼る図の PNG と src/
  preview/slides.html                組む前のスライドの一覧（presentation-slides の render-slides.mjs の生成物。手で編集しない）
  preview/check.html                 組んだスライドの点検の一覧（presentation-slides の check-slides.mjs の生成物。手で編集しない）
  slides.json                        Google スライドとの結び付き（デッキの ID・テンプレート・組んだ時点・スライドの対応。presentation-slides が書く。手で編集しない）
  deck_user.md                       Slides から取り込んだ版（pull-slides.mjs の生成物。組んだ後は Slides が正で、手で編集しない）
```
