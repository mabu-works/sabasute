# 📜 更新履歴

更新履歴はこのファイルに記録します。

## v1.3.0（2026-12-09）

### 追加

- セクションページを新設: `/web/`（Webサービス一覧、ライブ計測対応）・`/safety/`（安全の仕組み）・`/about/`（このページについて）。トップの各セクション見出しに詳細ページへのリンクを追加
- テーマ切り替えを共通の `theme.js` に分離（セクションページで使用）。Service Worker のキャッシュ名を `sabasute-v4` に更新

## v1.2.0（2026-12-09）

### 追加

- サーバー詳細ページを新設: `/minase/` `/mabu/` `/yanagi/`（各サーバーの役割・メモ・メトリクス・Bot一覧と、前後のサーバーへの移動リンク）。描画は共通の `server.js` が URL の slug から該当サーバーを引く方式で、データは従来どおり status.json
- トップページのサーバーカードに「詳細を見る →」リンクを追加
- Service Worker のキャッシュ名を `sabasute-v3` に更新し、詳細ページと server.js をキャッシュ対象に追加

## v1.1.0（2026-12-09）

### 変更

- status.json を実測で更新（2026-12-09 10:02〜10:03 JST に3台へ SSH で計測）: 削除済みの kura を外して3台構成に、Bot は実稼働に合わせて26件に再編（p1228は5Bot個別表示、Invite Tracker を追加、まぶ鯖系4Botは minase での稼働を反映、mabu は Aegis系＋A.A.S／Trasyiハブ構成に、メモリ総量は4GB増強後の値）
- Web サービスのスナップショットを同日実測に更新（24サイト全て online）
- 電車の運行情報のチェック先 URL を `https://densha.vercel.app/info/`（404）から `https://densha.vercel.app/` に修正（api/sites.js とスナップショット両方）
- Service Worker のキャッシュ名を `sabasute-v2` に更新

## v1.0.0（2026-11-28）

### 追加

- 単体テスト（計25件）: 表示変換ロジック、status.json の形・件数、自動収集対象と status.json スナップショットの整合
- 統一開発フロー（Issue / PR テンプレート、CONTRIBUTING.md、CI の手動実行とテストステップ）

### 変更

- 全体を作り直し、バージョン管理を日付管理から SemVer（v1.0.0）に切り替え
- 表示変換ロジックを `status-core.js`、自動収集の対象定義を `api/sites.js` に分離（挙動・表示は従来どおり）
- Service Worker のキャッシュ名を `sabasute-v1` に変更
- status.json のデータ値は従来のまま引き継ぎ（手動運用データのため値の変更なし）
