# Decodify — real AI gateway

The game defaults to local authored hints. Enable live AI for the judging demo using an OpenAI-compatible endpoint. Do not put real keys in browser variables, Git, screenshots, or chat.

## Option A: Groq (recommended hosted gateway)

1. Create your own key at https://console.groq.com/keys .
2. Copy .env.example to .env.local and set:

```dotenv
VITE_AI_ENABLED=true
VITE_AI_BASE_URL=/llm/v1
VITE_AI_MODEL=openai/gpt-oss-20b
FREELLMAPI_URL=https://api.groq.com/openai
AI_PROXY_API_KEY=
```

Fill the final value privately with your provider key. The Vite proxy adds authentication on the server, not in the browser. Groq's compatibility documentation: https://console.groq.com/docs/openai . Model availability and quotas depend on your account.

## Option B: organizer's local FreeLLMAPI

Run the gateway according to https://github.com/tashfeenahmed/freellmapi ; set FREELLMAPI_URL=http://localhost:3001, VITE_AI_MODEL=auto, and AI_PROXY_API_KEY to its unified key if required. Use the same /llm/v1 browser path.

## Verification

```sh
npm ci
npm run ai:verify
npm run dev
```

In a second terminal run `npm run ai:verify -- --proxy` while Vite runs at port 5173. Both commands must print LIVE AI CHECK PASS with validated three-line dialogue. The first checks the configured provider directly; the second checks the actual Vite proxy path.

In the game: Enter, U, 3, walk to PATCH and wait for the AI online message; revisit the guide to read generated lines. Repeat with NOVA on stage 4. Stop the gateway or disconnect internet, restart a stage, and verify static dialogue and normal gameplay. Do not present simulated Playwright responses as real provider evidence.

For deployment keep AI disabled on static hosts unless a protected server-side proxy is configured. Do not publicly expose the unrestricted development proxy. Use quotas/authentication and request validation on a hosted proxy.

Status: configuration and verification tooling are implemented; a live provider request still requires the team's credentials or running local gateway.
