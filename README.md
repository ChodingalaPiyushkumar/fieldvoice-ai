# FieldVoice AI

WhatsApp-to-CRM voice assistant prototype for Indian B2B field sales reps. A rep sends a Hinglish voice note (or types an update); FieldVoice transcribes it, extracts structured visit data and drops a card into the manager's CRM feed.

Three modes:

| Mode | Speech-to-text + parsing | Who needs a key |
|---|---|---|
| **Mock Mode** | Canned scenarios | Nobody |
| **Free Demo** | Groq `whisper-large-v3-turbo` + `openai/gpt-oss-120b` (free tier, falls back to other models if one is retired) | Only the server (`GROQ_API_KEY`), so visitors use real voice with no key |
| **Live API Mode** | OpenAI `whisper-1` + `gpt-4o-mini` | The user types their own OpenAI key (kept in browser memory) |

The app picks the mode automatically; there is no mode switch in the UI. When `GROQ_API_KEY` is set, it uses real voice. Otherwise it uses Mock Mode and shows "key not set". Live API Mode is kept in the server code but has no control in the UI.

## Features

- **Split screen:** WhatsApp-style chat in a phone frame (left) and a Manager CRM feed (right). Below 1024px the panels stack.
- **Voice notes:** MediaRecorder (`audio/webm`, falls back to `audio/mp4` on Safari), with a pulsing recording dot, mm:ss timer and cancel button.
- **Noise detection:** the client measures average RMS volume (< 0.01 means low volume). The server returns Noise for clips under 2 s, files under 3 KB, or low volume.
- **Live API Mode:** OpenAI `whisper-1` speech-to-text, then `gpt-4o-mini` JSON parsing, checked by a lenient zod schema with one retry. The API key stays in browser memory only.
- **Mock Mode:** scenarios Auto (rotates Success → Missing SKU → Noise), Success, Missing SKU and Noise.
- **Missing SKU follow-up:** the bot asks for the product. The rep's next typed reply fills the SKU on the same card.

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · Lucide icons · zod. No database, no login.

## Quick start (Docker, one command)

```bash
docker compose up --build
```

Open **http://localhost:3000**.

No keys are needed. Without `GROQ_API_KEY`, the app runs on sample data and the header says "Real voice: key not set". You can still record voice notes, type updates and watch CRM cards appear. To turn on real voice, copy `.env.example` to `.env`, put your free Groq key in it (https://console.groq.com/keys), and run the command again.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add a free Groq key for real voice (works without it)
npm run dev
# open http://localhost:3000
```

Microphone access needs `localhost` or HTTPS.

## Standalone HTML demo (no server)

```bash
npm run build:standalone   # writes dist/fieldvoice-demo.html
```

This builds the whole app into one HTML file (about 700 KB) that anyone can open by double-clicking. It needs no install and no server.

- **Mock Mode** works offline, including real mic recording and the noise check.
- **Free Demo** asks the viewer for their own free Groq key and calls Groq directly from the browser.
- **Live API Mode** does the same with an OpenAI key.

No key is ever baked into the file. The standalone build uses the same `App` component and processing pipeline (`src/lib/pipeline.ts`) as the Next.js app, with an in-browser backend (`src/lib/local-backend.ts`) in place of the API routes.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. In Vercel, choose **Add New → Project**, import the repo, add the `GROQ_API_KEY` environment variable (free at https://console.groq.com/keys) and click **Deploy**. Without it, the app still works in Mock and Live modes.

Or from the CLI: `npx vercel login && npx vercel --prod`.

## Environment variables

All are optional. See `.env.example`.

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Turns on real voice (Groq free tier). Leave it empty for sample-data mode. |
| `GROQ_STT_MODEL` | Override the speech-to-text model (default `whisper-large-v3-turbo`) |
| `GROQ_LLM_MODEL` | Override the parsing model (default `openai/gpt-oss-120b`, with fallbacks) |

## Project structure

```
src/
  app/
    page.tsx                    # renders <App> with the HTTP backend
    api/process-audio/route.ts  # noise check → STT → LLM parse (or mock)
    api/process-text/route.ts   # LLM parse (or mock) for typed messages
    api/config/route.ts         # reports whether Free Demo is configured
  components/App.tsx            # the whole app UI + state, given a backend
  components/                   # Header, ChatPanel, CrmPanel, VoiceBubble, RichText, SpeakGuide
  standalone/main.tsx           # entry for the single-file HTML build
  hooks/useRecorder.ts          # MediaRecorder + AnalyserNode RMS metering
  lib/
    pipeline.ts                 # noise check → STT → LLM parse (or mock); shared by server and standalone
    core.ts                     # Groq/OpenAI calls (fetch), model fallback, reply-type logic
    backend.ts                  # Backend interface + HTTP backend (Next.js)
    local-backend.ts            # in-browser backend (standalone HTML)
    server.ts                   # server-side provider (GROQ_API_KEY env) + error responses
    schema.ts                   # lenient zod schema
    prompt.ts                   # system prompt + Whisper prompt
    mock.ts                     # mock transcripts and JSON
    replies.ts                  # bot reply templates
```

## API

`POST /api/process-audio` (multipart): `audio` (`audio.webm`/`audio.mp4`), `duration`, `mode` (`mock`|`demo`|`live`), `scenario`, `apiKey`, `lowVolume`

`POST /api/process-text` (JSON): `{ text, mode, scenario, apiKey }`

Both return `{ transcript, data, replyType }`, where `replyType` is `success`, `missing_sku` or `noise`.

## Free demo limits

Groq's free tier allows roughly 20 voice notes per minute and 2,000 per day (check https://console.groq.com/docs/rate-limits for current numbers). The server rejects demo voice notes longer than 90 seconds so the shared quota lasts.
