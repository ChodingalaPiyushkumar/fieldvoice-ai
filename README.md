# FieldVoice AI

WhatsApp-to-CRM voice assistant prototype for Indian B2B field sales reps. A rep sends a Hinglish voice note (or types an update); FieldVoice transcribes it, extracts structured visit data and drops a card into the manager's CRM feed.

Works fully in **Mock Mode** with no API keys.

## Features

- **Split screen:** WhatsApp-style chat in a phone frame (left) and a Manager CRM feed (right). Below 1024px the panels stack.
- **Voice notes:** MediaRecorder (`audio/webm`, falls back to `audio/mp4` on Safari), with a pulsing recording dot, mm:ss timer and cancel button.
- **Noise detection:** the client measures average RMS volume (< 0.01 means low volume). The server returns Noise for clips under 2 s, files under 3 KB, or low volume.
- **Live API Mode:** OpenAI `whisper-1` speech-to-text, then `gpt-4o-mini` JSON parsing, checked by a lenient zod schema with one retry. The API key stays in browser memory only.
- **Mock Mode:** scenarios Auto (rotates Success → Missing SKU → Noise), Success, Missing SKU and Noise.
- **Missing SKU follow-up:** the bot asks for the product. The rep's next typed reply fills the SKU on the same card.

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · Lucide icons · zod. No database, no login.

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

Microphone access needs `localhost` or HTTPS.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. In Vercel, choose **Add New → Project**, import the repo and click **Deploy**. No environment variables are needed: Live Mode uses the key entered in the UI.

Or from the CLI: `npx vercel login && npx vercel --prod`.

## Project structure

```
src/
  app/
    page.tsx                    # client page: chat + CRM state machine
    api/process-audio/route.ts  # noise check → STT → LLM parse (or mock)
    api/process-text/route.ts   # LLM parse (or mock) for typed messages
  components/                   # Header, ChatPanel, CrmPanel, VoiceBubble, RichText
  hooks/useRecorder.ts          # MediaRecorder + AnalyserNode RMS metering
  lib/
    schema.ts                   # lenient zod schema
    server.ts                   # OpenAI calls (fetch), reply-type logic
    prompt.ts                   # system prompt + Whisper prompt
    mock.ts                     # mock transcripts and JSON
    replies.ts                  # bot reply templates
```

## API

`POST /api/process-audio` (multipart): `audio` (`audio.webm`/`audio.mp4`), `duration`, `mode` (`mock`|`live`), `scenario`, `apiKey`, `lowVolume`

`POST /api/process-text` (JSON): `{ text, mode, scenario, apiKey }`

Both return `{ transcript, data, replyType }`, where `replyType` is `success`, `missing_sku` or `noise`.
