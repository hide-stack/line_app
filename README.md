# LINE Reflection MVP

LINEで送った毎日1分のふりかえりから、「熱狂・好き・違和感」を蓄積して見つけるAI BotのMVPです。

## 技術スタック

- Next.js App Router
- TypeScript
- LINE Messaging API
- OpenAI API
- Supabase
- Vercel

## ディレクトリ構成

```txt
line-reflection-mvp/
  src/
    app/
      api/
        line/webhook/route.ts
        reports/weekly/route.ts
      page.tsx
    lib/
      env.ts
      line.ts
      openai.ts
      reports.ts
      supabase.ts
      types.ts
  supabase/
    schema.sql
  .env.example
```

## 環境変数

`.env.example` を参考に `.env.local` を作成します。

```env
LINE_CHANNEL_ACCESS_TOKEN=
LINE_CHANNEL_SECRET=
OPENAI_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
CRON_SECRET=
```

任意で以下も指定できます。

```env
OPENAI_TEXT_MODEL=gpt-4o-mini
OPENAI_TRANSCRIBE_MODEL=gpt-4o-mini-transcribe
```

## Supabase設定手順

1. Supabaseで新規プロジェクトを作成します。
2. SQL Editorを開きます。
3. `supabase/schema.sql` の内容を実行します。
4. Project Settings > API から `Project URL` と `service_role key` を取得します。
5. `SUPABASE_URL` と `SUPABASE_SERVICE_ROLE_KEY` に設定します。

このMVPはサーバー側のみから `service_role key` を使います。ブラウザへ公開しないでください。

## LINE Developers設定手順

1. LINE DevelopersでProviderを作成します。
2. Messaging API Channelを作成します。
3. Messaging API設定から `Channel access token` を発行します。
4. Basic settingsから `Channel secret` を取得します。
5. `LINE_CHANNEL_ACCESS_TOKEN` と `LINE_CHANNEL_SECRET` に設定します。
6. Messaging API設定でWebhookを有効化します。
7. 応答メッセージなど、Bot以外の自動応答が不要な場合は無効化します。

## Vercel環境変数設定

VercelのProject Settings > Environment Variablesに以下を登録します。

- `LINE_CHANNEL_ACCESS_TOKEN`
- `LINE_CHANNEL_SECRET`
- `OPENAI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CRON_SECRET`

## Webhook URL設定

Vercelへデプロイ後、LINE DevelopersのWebhook URLに以下を設定します。

```txt
https://YOUR_PROJECT.vercel.app/api/line/webhook
```

設定後、Verifyを実行して成功することを確認します。

## ローカル起動方法

```bash
npm install
npm run dev
```

LINE Webhookをローカルで試す場合は、ngrokなどでローカルサーバーを公開します。

```bash
ngrok http 3000
```

Webhook URL:

```txt
https://YOUR_NGROK_DOMAIN.ngrok-free.app/api/line/webhook
```

## デプロイ方法

```bash
npm run build
```

GitHubにpushし、VercelからImportします。Framework PresetはNext.jsを選び、環境変数を設定してDeployします。

## 動作確認方法

1. LINE公式アカウントを友だち追加します。
2. テキストで今日のふりかえりを送ります。
3. 300文字以内の「自分理解ミラー」が返ることを確認します。
4. 音声メッセージを送ります。
5. 文字起こし後の内容をもとに返信が返ることを確認します。
6. Supabaseの `daily_logs` に保存されていることを確認します。
7. 「最近の自分」と送って、直近14日分の短い傾向が返ることを確認します。
8. 「レポート」と送って、最新の週次レポート、または直近7日分から生成されたレポートが返ることを確認します。

## 週次レポートAPI

全ユーザー分を生成:

```bash
curl -X POST https://YOUR_PROJECT.vercel.app/api/reports/weekly \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

特定ユーザーだけ生成:

```bash
curl -X POST https://YOUR_PROJECT.vercel.app/api/reports/weekly \
  -H "Authorization: Bearer YOUR_CRON_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"line_user_id":"LINE_USER_ID"}'
```

Vercel Cronから叩く場合も、`Authorization: Bearer CRON_SECRET` または `x-cron-secret: CRON_SECRET` を付けてください。

## セキュリティ前提

- LINE Webhookは `x-line-signature` をHMAC-SHA256で検証します。
- 週次レポートAPIは `CRON_SECRET` で保護します。
- LINE友だち同士の通常トークは取得できません。
- 保存するのは、ユーザーがこのBotに送ったテキストまたは音声文字起こしだけです。
- `SUPABASE_SERVICE_ROLE_KEY` はサーバー環境変数のみに置き、クライアントへ露出しません。
