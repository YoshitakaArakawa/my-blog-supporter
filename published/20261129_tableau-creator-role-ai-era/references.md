# 参考資料

前身のフォルダ（20261123_tableau-studio-data-apps-roles）の資料から、この記事で使うものだけを写した（20261129）。raw は `references/` にある。

## Tableau Data Apps

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| What are Tableau Data Apps?（tableau_dataapps-overview.txt） | https://tableau.github.io/extensions-api/docs/dataapps/trex_dataapp_overview/ | コードで作った画面に、統制されたデータソースへの実行時アクセスと Tableau のホスティングを足したもの。ワークブックとして見える。作成は Creator か Explorer（can publish） | 逐語取得済み（20261129） |
| Get Started with Data Apps（tableau_dataapps-getstarted.txt） | https://tableau.github.io/extensions-api/docs/dataapps/trex_dataapp_getstarted/ | Studio か好みの AI コーディングアシスタントで作る。AI が Tableau MCP と Tableau plugin で作って公開する。見た目の確認は公開した後に Tableau で行う | 逐語取得済み（20261129） |
| Data App Details（tableau_dataapps-details.txt） | https://tableau.github.io/extensions-api/docs/dataapps/trex_dataapp_details/ | Web の中身をワークブックに同梱した Dashboard／Viz Extension。閲覧者のブラウザで動き、閲覧者として Tableau に問い合わせる | 逐語取得済み（20261129） |
| Manage Data Apps（tableau_dataapps-manage.txt） | https://tableau.github.io/extensions-api/docs/dataapps/trex_dataapp_manage/ | サイト管理者が Packages タブで有効化・外部 origin・REST API を決める。サイトの全パッケージを一覧し、個別に無効化できる | 逐語取得済み（20261129） |
| Data App security（tableau_dataapps-security.txt） | https://tableau.github.io/extensions-api/docs/dataapps/trex_dataapp_security/ | 閲覧者として動き、権限を足さない。ホスティングはコードレビューの代わりにならず、AI が書いたコードも公開前に見る | 逐語取得済み（20261129） |
| Data App Samples（tableau_dataapps-examples.txt） | https://tableau.github.io/extensions-api/docs/dataapps/trex_dataapp_examples/ | Superstore のサンプルワークブックを Data App で作り直した事例 | 逐語取得済み（20261129） |
| Salesforce ブログ: Tableau Data Apps（20261103。salesforce_blog_data-apps.txt） | https://www.salesforce.com/blog/tableau-data-apps-from-prompt-to-trusted-agentic-analytics/ | 作るコストがゼロに近づくほど基盤が大事になる。Tableau の UI をクエリエンジンから切り離す。定義の推測・データの固定コピー・認証情報の漏れ・アプリの乱立を防ぐ | 逐語取得済み（20261119） |

## Tableau Studio

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| Tableau Studio 製品ページと FAQ（tableau_studio-product-page.txt） | https://www.tableau.com/products/tableau-studio | vibe coding analytics のための agentic workspace。Desktop の上に作られ、別製品ではない。Plus 版の Creator が要る | 逐語取得済み（20261129、ブラウザ） |
| 公式ブログ What Is Tableau Studio?（20261117。tableau_blog_what-is-tableau-studio.txt） | https://www.tableau.com/blog/what-is-tableau-studio | ネイティブのダッシュボードか、判断や業務に絞った Data App かを目的で選ぶ。単体の AI ツールは統制されたデータや定義から切れている、とする | 逐語取得済み（20261129、ブラウザ） |
| Tableau Studio Basics（tableau_studio-dev-guide_tableau-studio-basics.txt） | https://help.tableau.com/current/api/studio-dev-guide/en-us/tableau-studio-basics.html | Studio は Tableau Agent のハーネス・External Client API・Tableau MCP の拡張の3つ。headless の定義と、Agent／MCP／External Client API の使い分け | 逐語取得済み（20261125） |
| Use Tableau Studio Headless（tableau_studio-dev-guide_use-tableau-studio-headless.txt） | https://help.tableau.com/current/api/studio-dev-guide/en-us/use-tableau-studio-headless.html | 手元の AI から desktop 版の Tableau MCP 経由で Desktop を動かす。この道では Tableau Agent のガードレールは効かない | 逐語取得済み（20261125） |
| Get Started with Tableau Studio（help_tableau-studio-get-started.txt） | https://help.tableau.com/current/pro/desktop/en-us/tableau-studio.htm | 要件（Creator 以上、Plus 版）。Agent が拡張のスキャフォールドから公開までを扱う | 逐語取得済み（20261119） |

## Tableau の製品メッセージ（信頼とガバナンスの比重の点検）

著者の依頼（20261129「製品ブログを読んでインプットした上で、この認識が正しいか意見を聞きたい」）で、AI のサブエージェントがブラウザで読んだ。判定は「部分的に成り立つ」: 信頼とガバナンスはどのページでも主語級で出るが、作る話（Studio・Data Apps・vibe coding）も同じくらい前に出る。筋は「作る場所は外の AI でも Studio でもよい。信頼の層は Tableau が持つ」。

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| Tableau のトップページ（tableau_home.txt） | https://www.tableau.com/ | ヒーローは「The speed of AI. The trust of Tableau.」。速さと正確さのどちらかを選ぶべきではない、と続く。カルーセル3枚のうち2枚は作る話 | 逐語取得済み（20261129、ブラウザ） |
| ブログ一覧（tableau_blog-listing.txt） | https://www.tableau.com/blog/all-stories | 20260909〜20261120 の19件で、信頼・ガバナンス・セマンティクス・Knowledge が6件、作る・AI オーサリングが2件、その他11件。タイトルか要約に trust 系の語が入るのは8件。Featured 6件のうち4件が信頼・Knowledge 系 | タイトル一覧のみ（20261129、ブラウザ） |
| Get to know Tableau（tableau_products-tableau.txt） | https://www.tableau.com/products/tableau | 3本柱の最初が「trusted knowledge layer」（データソース・セマンティクス・セキュリティ・ガバナンス・コンプライアンス） | 逐語取得済み（20261129、ブラウザ） |
| 公式ブログ Trusted Knowledge Drives Smarter Decisions（20260505。tableau_blog_what-is-tableau-ai.txt） | https://www.tableau.com/blog/what-is-tableau-ai | エージェント時代の難所は配備ではなく、いつ信頼してよいかを知ること。製品内の AI と、MCP で任意の AI を Tableau の knowledge engine につなぐ「二面戦略」 | 逐語取得済み（20261129、ブラウザ） |
| 公式ブログ Deploying Agents with Tableau MCP（20261120。tableau_blog_deploying-agents-tableau-mcp.txt） | https://www.tableau.com/blog/deploying-agents-tableau-mcp-best-practices | 規制業界の顧客で MCP のエージェントを本番化した手順。100% の確度が要る数字（財務報告に入る数字など）はエージェントでなくダッシュボードで作るよう勧める | 逐語取得済み（20261129、ブラウザ） |

## AI 時代のダッシュボードの価値と、コードか GUI か（2章の組み直しの材料）

著者の依頼（20261129「他の記事や自分の過去記事を一旦情報としてインプットしてほしい」）で、AI のサブエージェントが取得した。要点のメモは references/dashboard-value-digest.md（論点 A: ダッシュボードの価値、B: コードか GUI か、既刊との対応、食い違い）。

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| The scarce resource is consensus（dbt Roundup。dbt-roundup_scarce-resource-consensus.txt） | https://roundup.getdbt.com/p/the-scarce-resource-is-consensus | 合意こそ希少な資源、という論。編集済みの書き起こし | 逐語取得済み（20261129、curl。音声は未確認） |
| BI's Second Unbundling（dbt Roundup。dbt-roundup_bis-second-unbundling.txt） | https://roundup.getdbt.com/p/bis-second-unbundling | BI as code が伸びなかった理由を、GUI の即時の視覚フィードバックに置く | 逐語取得済み（20261129、curl） |
| The Shape and Feel of the Post-AI Data Stack（iandmacomber_post-ai-data-stack.txt） | https://www.iandmacomber.com/blog/post-ai-data-stack/ | AI 以後のデータスタックの形。既刊では要約のみだった | 逐語取得済み（20261129、curl） |
| Dashboards aren't dead, they aren't even sick（marktossell_dashboards-arent-dead.txt） | https://marktossell.com/2026/06/12/dashboards-arent-dead-they-arent-even-sick/ | ダッシュボードは死んでいない、という論。筆者の所属は未確認 | 逐語取得済み（20261129、curl） |
| BI as code（Holistics のブログ。holistics_bi-as-code.txt） | https://www.holistics.io/blog/bi-as-code/ | BI as code の考え方。ベンダーの記事 | 逐語取得済み（20261129、curl） |
| ダッシュボードの未来と生成 AI の面接調査（arXiv。arxiv_future-of-dashboards-genai.txt） | https://arxiv.org/html/2609.35170 | 査読前、16人の面接調査。監視用は安定したレイアウトを残し、万能のダッシュボードは消えてよい。生成された可視化はもっともらしいが検証しにくい | 逐語取得済み（20261129、curl） |
| Tableau Document Schemas（GitHub の README。github_tableau-document-schemas_readme.txt） | https://github.com/tableau/tableau-document-schemas | Tableau 公式の、ワークブック（TWB）の XML スキーマ（XSD）。2026年2月に正式公開。開発者とエージェントが公式の標準に沿って TWB を組み立て、検証するための参照。Cloud 2026年6月・Server 2026.2 から REST API で TWB を検証できる。計算式の中身などは XSD では検証されない。サポートレベルは Tableau Supported | 逐語取得済み（20261129、gh api。README だけで XSD 本体は未取得） |

## 本文に引用した公式の画像

著者の許可（20261129「機能説明や紹介は Tableau 公式ブログなどから引用して写真を持ってくるのは全然あり」）に基づき取得。本文では画像の直後に引用元のページ名と URL を添える。

| 画像（images/） | 引用元のページ | 画像の URL | 取得状態 |
|---|---|---|---|
| official-data-apps-create.png（1020×1020。プロンプトから作った Data App の画面） | Tableau Studio の製品ページ https://www.tableau.com/products/tableau-studio | https://wp.sfdcdigital.com/tableau/en-us/wp-content/uploads/sites/47/2026/11/tableau-studio-create-data-apps.png | 原本を取得（20261129、curl） |
| official-studio-dataapp.png（2000×1125 を 1600×900 の PNG に縮小。Studio の中の Data App「Growth Opportunity Navigator」と、右に AI のチャット欄。下端の状態バーに公式の画像のままの利用者名が写る） | 公式ブログ What Is Tableau Studio? https://www.tableau.com/blog/what-is-tableau-studio | https://www.tableau.com/sites/default/files/2026-11/Data-App-in-Studio-v2.png | 著者が手動で保存（20261129。原本は 3200×1800） |

見送った候補: 製品ページの紹介カード tableau-studio-what-is-tableau-studio-blog.png（512×288。第5稿で一時使った）。製品ページの tableau-studio-natural-language.png（第4稿まで使った。吹き出しの「Vibe-code …」が本文とぶつかり、Tableau Agent が写るため差し替え）。同じ紹介カードの 1920×1080 版（https://www.tableau.com/sites/default/files/2026-11/Tableau-Studio-Blog-list-image--1-.jpg、Tableau ブログの og:image）は、ボット対策で取れなかった。Salesforce ブログの「How to build Tableau Data Apps」の図（https://www.salesforce.com/blog/wp-content/uploads/sites/2/2026/11/Data-Apps_creation-paths.png）と、Tableau 公式ブログの「Data App in Tableau Studio」（https://www.tableau.com/sites/default/files/2026-11/Data-App-in-Studio-v2.png）。どちらもボット対策で原本を取れず、ブラウザの画面撮影では 800px 幅に縮むため

## Tableau MCP

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| Tableau MCP の概要（github_tableau-mcp-docs-intro.txt） | https://github.com/tableau/tableau-mcp/blob/main/docs/docs/intro.md | どのエディションの Cloud・Server でも使える。headless は Tableau の UI 無しで Tableau のサービスを使うこと | 逐語取得済み（20261119） |
| ホスト版 Tableau MCP（github_tableau-mcp-docs-hosted.txt） | https://github.com/tableau/tableau-mcp/blob/main/docs/docs/hosted-tableau-mcp/README.md | https://mcp.tableau.com。利用者が自分の Tableau Cloud の ID でサインインし、その人として REST API を呼ぶので、既存の権限がそのまま効く。Cloud のどの SKU でも使える | 逐語取得済み（20261119） |

## 生成 AI 側の共有

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| Claude: Share artifacts（anthropic_share-artifacts.txt） | https://support.claude.com/en/articles/9547008-share-artifacts | つながったアプリを使う Artifact は、見る人の接続を使う（例外は Claude Data の live sharing）。組織への共有は、組織にサインインして開く | 逐語取得済み（20261123） |
| Claude: Artifacts admin guide（anthropic_artifacts-admin-guide.txt） | https://support.claude.com/en/articles/16994751-artifacts-admin-guide-for-team-and-enterprise-plans | Owner が Published artifacts を一覧し、共有を止められる。Artifact のコネクターは組織全体でオン・オフ | 逐語取得済み（20261123） |
| Claude: Use connectors to extend Claude's capabilities（anthropic_use-connectors.txt） | https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities | コネクターは、Claude がアプリやサービスにアクセスし、データを取り、操作もできるようにするもの。権限は接続先のサービスの各人の権限を引き継ぐ。MCP に対応したサービスなら何でもつなげる | 逐語取得済み（20261129、curl） |
| ChatGPT: Connected apps in ChatGPT（openai_connected-apps.txt） | https://help.openai.com/en/articles/11487775-connected-apps-in-chatgpt | ChatGPT では「コネクター」でなく「アプリ」と呼ぶ。普段使うサービスにつなぎ、その情報を会話で扱う。設定は Settings > Plugins。既存の権限はそのまま効く | 逐語取得済み（20261129、curl） |
| ChatGPT: Plugins in ChatGPT（openai_plugins-in-chatgpt.txt） | https://help.openai.com/en/articles/20001256-plugins-in-chatgpt | アプリはサービスにつなぐもの、プラグインはアプリとスキルを仕事のためにまとめたもの。プラグインを入れても、アプリの認可やワークスペースの権限は飛ばせない。MCP サーバーを使うアプリも作れる | 逐語取得済み（20261129、curl） |
| ChatGPT Sites の作成と利用（openai_chatgpt-sites-create.txt） | https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites | ワークスペースへの共有は、サインインして開く。データは見る人が自分の接続アカウントを選ぶ | 逐語取得済み（20261123） |

## 一次・著者の既出

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| headless の試用記録（headless-test-20261125_log.md） | なし（手元の Tableau Desktop 2026.3.1 と tableau-mcp v7.4.0 の desktop 版） | 著者の依頼で AI が試した。棒グラフは依頼から7秒、画像の書き出しは2秒。ダッシュボードの凡例が落ちてもツールは検出しなかった | 一次（AI の試用。著者自身の体験ではない） |
| 既存素材のダイジェスト（prior-materials-digest.md） | なし（著者の既刊・X・メモの要約） | 著者の既出の主張と、既刊との接点 | AI のまとめ（各行に元の出典） |
| 著者の既刊: AI🤝BI の世界観を考える | https://www.yarakawa.com/single-post/ai-bi-collaboration-2026-09 | ダッシュボードには、全員が定常的に見るものと、その場の問いに AI が都度答えればよいものの2種類がある | 著者の公開記事 |
| 著者の既刊: Tableau Plugin の記事（公式Tableau MCPとTableau Pluginを使って、一緒にTableau x AIを体験しましょう） | https://www.yarakawa.com/single-post/lets-tableau-mcp | スマホのブラウザだけで AI ツールに Tableau Plugin を入れ、ダッシュボードを作って Tableau Cloud に公開するまでを通す（20261129 に output/20261015_tableau-plugin-claude-publish/published.md の冒頭で確認） | 著者の公開記事 |
| 著者の既刊: Tableau MCP の全体像 | https://www.yarakawa.com/single-post/tableau-mcp-big-picture | Tableau MCP の全体像 | 著者の公開記事 |
| Claude Dashboards の紹介記事（Anthropic、20261008） | https://claude.com/ja/resources/articles/dashboards-and-motion#claude-dashboards | 有料プランのベータ。Redshift・BigQuery・Snowflake・Salesforce 等にコネクタで接続し、データが変わればダッシュボードも更新する。共有時に閲覧者の権限でデータを取るかは記載なし | 要約のみ（20261206 サブエージェントで取得。逐語の控えなし）。→ 英語版を 20261206 に逐語取得（anthropic_article-dashboards-and-motion.txt）。見る人の権限で取ることはヘルプ（anthropic_help-what-are-artifacts.txt）に逐語あり |
| ChatGPT Space / Sites の共有と接続（OpenAI ヘルプ・Academy） | https://help.openai.com/en/articles/20001549-getting-started-with-space-in-chatgpt ほか | Space は接続先ファイルが元の権限を保つが、ページに写した内容は閲覧者全員が読める。Sites は「ライブデータに直接つながらない」とする記述と、ワークスペース内の閲覧者が自分の接続を承認すれば使えるとする記述が混在 | 検索結果の要約のみ（原文未取得） |

## Claude のアーティファクトとコネクターの時系列（20261206 の調査。メモは artifacts-research/README.md）

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| Claude changelog の Artifacts の項目（anthropic_changelog-artifacts-entries.txt） | https://claude.com/changelog?feature=artifacts | 12件のステータス・日付・見出し。20260618 Claude Code のアーティファクト（Beta）、20260819 Cowork が標準アーティファクトへ（GA）、20261008 Dashboards（Beta）、20261110 Claude Data（GA。certified queries と live sharing は beta）など | 逐語取得済み（20261206。各エントリ HTML から機械的に抜き出し） |
| Claude Code can turn its work into shareable artifacts（anthropic_changelog-claude-code-artifacts-beta.txt） | https://claude.com/changelog/claude-code-artifacts-beta | 20260618、Beta。Team・Enterprise。セッションを live な Web ページにする。例に dashboard | 逐語取得済み（20261206） |
| Claude Code now supports artifacts（anthropic_blog-artifacts-in-claude-code.txt） | https://claude.com/blog/artifacts-in-claude-code | 20260618 のブログ。コードベース・コネクター・会話から作る。既定は作者だけに非公開 | 逐語取得済み（20261206） |
| Claude Code What's new 第29週（anthropic_cc-whats-new-2026-w29.txt） | https://code.claude.com/docs/en/whats-new/2026-w29 | 20260713〜17。公開したアーティファクトが閲覧のたびに MCP コネクターを呼ぶ。閲覧者の接続で、初回に許可を求める。状態の表記なし | 逐語取得済み（20261206、Markdown 原文） |
| Claude Code What's new 第25週（anthropic_cc-whats-new-2026-w25.txt） | https://code.claude.com/docs/en/whats-new/2026-w25 | 20260615〜19。アーティファクトが Team・Enterprise で beta | 逐語取得済み（20261206、Markdown 原文） |
| Share session output as artifacts（anthropic_cc-docs-artifacts.txt） | https://code.claude.com/docs/en/artifacts | コネクター呼び出しは Pro〜Enterprise、Claude Code v2.1.209 以降。既定は閲覧者のアカウントで呼ぶ。組織外・未サインインの公開リンクでは動かない。管理者トグル「Enable artifact connectors」 | 逐語取得済み（20261206、Markdown 原文） |
| Claude Cowork now makes standard artifacts（anthropic_changelog-cowork-artifacts-replace-live.txt） | https://claude.com/changelog/cowork-artifacts-replace-live-artifacts | 20260819、GA。Cowork も標準アーティファクトを作る。それ以前の live artifacts は残る | 逐語取得済み（20261206） |
| Use live artifacts in Claude Cowork（anthropic_help-live-artifacts-cowork.txt） | https://support.claude.com/en/articles/14729249-use-live-artifacts-in-claude-cowork | live artifacts は 20260819 より前に Cowork で作ったもの。その場で編集できない。CMEK・ZDR・HIPAA の組織は使い続ける。開始日の記載なし | 逐語取得済み（20261206） |
| What are artifacts and how do I use them?（anthropic_help-what-are-artifacts.txt） | https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them | 共有・公開されたアーティファクトでも各自が自分のアプリをつなぐ。例外は live sharing（編集者の接続の結果）。Data テンプレートは Enterprise で 20261120 に既定オン | 逐語取得済み（20261206。20261123 版は前身フォルダ） |
| Build live dashboards and animate explainers with Claude（anthropic_article-dashboards-and-motion.txt） | https://claude.com/resources/articles/dashboards-and-motion | 20261008。Dashboards は有料プランの beta。データが変わると更新される。ほかのコネクターとも使える | 逐語取得済み（20261206、英語版） |
| Introducing Claude Whiteboards, Claude Sheets, and Claude Data（anthropic_article-sheets-whiteboards-data.txt） | https://claude.com/resources/articles/sheets-whiteboards-data | 20261110。Dashboards が Claude Data として GA。certified queries と live sharing は beta | 逐語取得済み（20261206） |
| Turn ideas into interactive AI-powered apps（anthropic_blog-build-artifacts.txt） | https://claude.com/blog/build-artifacts | 20250625。追記に 20251021「Artifacts now support MCP and persistent storage」。MCP の中身の説明なし | 逐語取得済み（20261206） |
| Claude Code CHANGELOG（GitHub）と npm の公開日時 | https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md | 第29週の機能追加そのものは載っていない。v2.1.209 の npm 公開は 20260714。アーティファクトの項目は v2.1.257（20260901）から | 原文未取得（照合のみ。raw は保存していない） |
| Cowork の live artifacts の開始（X 投稿など） | https://x.com/v_shakthi/status/2046397357059961333 ほか | 20260420 ごろに Cowork で live artifacts が出た、とする投稿が複数。Anthropic 公式の発表本文は未取得 | 要約のみ（本文の根拠にしない） |

## 共有ページが見るたびにコネクターを呼べるか：ChatGPT と Gemini（20261206 の調査。比較は artifacts-research/）

### ChatGPT

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| Sites: Data and connections（openai_sites-data-and-connections.txt） | https://learn.chatgpt.com/docs/sites/data-and-connections.md | ページを読み込むたびに訪問者の接続でデータを読む（"On page load, sites reads connected data using the visitor's connection"）。Site を共有しても作者の接続は渡らない。承認しない訪問者は接続が要る機能だけ動かない | 逐語取得済み（20261206、.md 原文） |
| Creating and using ChatGPT Sites（openai_chatgpt-sites-create.txt） | https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites | 訪問者は各自の接続アカウントと既存の権限を使う。作者の接続は作成とプレビューの時だけ。公開 Site はサインイン無しで開ける | 逐語取得済み（20261206 に取り直し） |
| Managing ChatGPT Sites for your workspace（openai_chatgpt-sites-manage.txt） | https://help.openai.com/en/articles/20001338-managing-chatgpt-sites-for-your-workspace | 接続を使うには Site をワークスペース内限定にし、訪問者がそのワークスペースに属する必要がある。外部招待者は対象外。管理者は Connected apps の許可、プラグインごとの「Allow site visitors to use this plugin」（Enterprise は既定オフ）で制御 | 逐語取得済み（20261206 に取り直し） |
| Sites（Enterprise 管理者向け、openai_sites-admin-learn.txt） | https://learn.chatgpt.com/docs/enterprise/sites.md | Sites の管理者向け設定 | 逐語取得済み（20261206、.md 原文） |
| Sites: Publishing and sharing（openai_sites-publishing-and-sharing.txt） | https://learn.chatgpt.com/docs/sites/publishing-and-sharing.md | 共有範囲は自分だけ／招待者／ワークスペース／公開 | 逐語取得済み（20261206、.md 原文） |
| ChatGPT Enterprise and Edu release notes（openai_enterprise-release-notes.txt） | https://help.openai.com/en/articles/10128477-chatgpt-enterprise-and-edu-release-notes | 20260929「Connected apps, editing, and schedules in Sites」（当時は読み取り専用の承認）。20261029 に対象の Enterprise で Sites が既定オン | 逐語取得済み（20261206 に取り直し） |
| Space（openai_space-overview-learn.txt・openai_space-agents-learn.txt・openai_space-collaboration-learn.txt） | https://learn.chatgpt.com/docs/space.md ほか | Space のページは写した内容と定期更新で成り立つ。開くたびに接続を呼ぶ記述は無い | 逐語取得済み（20261206、.md 原文） |
| Workspace agents（openai_workspace-agents.txt） | https://help.openai.com/en/articles/20001143-chatgpt-workspace-agents-for-enterprise-and-business | 認証を「各自のアカウント」か「エージェント所有のアカウント」から選ぶ。ページではなくエージェント | 逐語取得済み（20261206 に取り直し） |
| Apps SDK: Authentication（openai_apps-sdk-auth.txt） | https://developers.openai.com/apps-sdk/build/auth.md | 利用者ごとの OAuth。表示はチャット内で、共有ページではない | 逐語取得済み（20261206、.md 原文） |

### Gemini

| 資料 | URL | 一行要旨 | 取得状態 |
|---|---|---|---|
| Gemini Enterprise: Canvas で Web アプリを作る（google_gemini-enterprise-canvas.txt） | https://docs.cloud.google.com/gemini/enterprise/docs/assistant-canvas?hl=en | 1枚の自己完結した HTML で、ブラウザだけで動く。永続ストレージ無し、外部 API 呼び出しは限定的。コネクターの内容は生成時の入力として使う。組織内の誰とでも共有でき、管理された URL では配信されない | 逐語取得済み（20261206） |
| Gemini Enterprise: Web app の機能設定（google_gemini-enterprise-web-app-features.txt） | https://docs.cloud.google.com/gemini/enterprise/docs/manage-web-app-features?hl=en | 管理者が「Enable app builder」をオンにする（Enable canvas が前提） | 逐語取得済み（20261206） |
| Gemini Enterprise release notes（google_gemini-enterprise-release-notes.txt） | https://docs.cloud.google.com/gemini/enterprise/docs/release-notes?hl=en | 20261118「Create interactive web apps in Canvas」（GA）。20261113 に A2A の 3LO が GA | 逐語取得済み（20261206） |
| Gemini Enterprise: Share an agent／workflows（google_gemini-enterprise-share-agent.txt・google_gemini-enterprise-share-workflows.txt） | https://docs.cloud.google.com/gemini/enterprise/docs/agent-designer/share-agent ほか | 共有エージェントはコネクター経由のデータで利用者の ACL と権限を保つ。対話型でページではない | 逐語取得済み（20261206 に取り直し） |
| Gemini Enterprise Business: Agent sharing（google_gemini-enterprise-business-agent-sharing.txt） | https://support.google.com/g/answer/16540723?hl=en | Business 版はエージェントの共有でデータソースへのアクセスも共有すると書き、Standard 系の文書と表現が食い違う | 逐語取得済み（20261206 に取り直し） |
| Gemini app: Canvas の作成と共有・安全（google_canvas-create-share.txt・google_canvas-safety.txt） | https://support.google.com/gemini/answer/16047321?hl=en ほか | Canvas のアプリは公開リンクで共有。入力したデータは作者から見える。開くたびに Workspace やコネクターを呼ぶ記述は無い | 逐語取得済み（20261206 に取り直し） |
| Gemini app: 会話共有の管理設定（google_conversation-sharing-admin-en.txt） | https://knowledge.workspace.google.com/admin/gemini/turn-conversation-sharing-on-or-off | 会話の共有はその時点のスナップショット。Canvas も同じ設定で制御 | 逐語取得済み（20261206 に取り直し） |
| Sheets canvas（google_sheets-canvas.txt・google_wsupdates-sheets-canvas-publish.txt） | https://support.google.com/docs/answer/17035851?hl=en ほか | シート内では閲覧者の権限でライブ。データは1タブ、コネクター無し。公開リンクでは権限の無い人もデータを見られる。20261111 から展開 | 逐語取得済み（20261206） |
| Looker／Data Studio のデータ資格情報と会話型分析（google_datastudio-data-credentials.txt・google_looker-ca-data-agents.txt・google_datastudio-ca-data-agents.txt） | https://docs.cloud.google.com/looker/docs/studio/data-credentials-article?hl=en ほか | レポートは Owner's／Viewer's／Service Account の資格情報を選べる（Gemini の機能ではない）。データエージェントの共有はデータ権限を与えない | 逐語取得済み（20261206） |
| Google AI Studio Build（google_aistudio-build-mode.txt・google_aistudio-fullstack.txt・google_aistudio-deploying.txt） | https://aistudio.google.com/docs/aistudio-fullstack?hl=en ほか | 公開アプリが利用者自身の Google アカウントで Workspace を読める。開発者ツールで、Gemini の共有ページ機能ではない | 逐語取得済み（20261206。HTML に埋め込まれた Markdown を抽出） |
| その他（google_notebooklm-enterprise-share.txt・google_share-a-gem.txt・google_gemini-transition-to-skills.txt・google_opal-faq.txt） | 各ファイルのヘッダ参照 | NotebookLM・Gems はページ型ではない。Opal は 20261117 に終了 | 逐語取得済み（20261206） |
