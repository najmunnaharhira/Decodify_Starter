# Decodify: Decode December Online Preliminary Starter

Decodify is a 2D Phaser 3 + TypeScript platformer starter kit for the **Decode December: Online Preliminary Hackathon** (5 hours, top 50 teams qualify for the Onsite Final).

Two levels, three lives, coins, stompable enemies, springs, moving platforms, NPCs with dialogue, a level validator, and a live physics tuning panel already work out of the box. Every feature is either JSON data or a small module you can extend.

## Code Catalysts — Glitch Protocol

- Two added stages: **1-3 Corrupted Network** and **1-4 Quantum Core**.
- Signal gates require 5 and 8 coins respectively before the exit activates.
- Original Sentinel enemy patrols, warns in amber, charges in red, and recovers in violet.
- New cyber-themed palettes and tile tinting; four cards fit the level-select screen and the judge's U shortcut is preserved.
- Optional reactive AI dialogue: PATCH and NOVA use the current level hint, collected signals, and lives when requesting three short lines from an OpenAI-compatible gateway. Static dialogue is immediate and remains available when the gateway is unavailable. AI never controls physics or progression.
- Existing keyboard and touch controls are unchanged. The starter's procedural textures are reused and modified through tinting; no external assets added.
- For local AI setup see [docs/AI.md](docs/AI.md). Do not expose real provider credentials in a browser bundle; use a trusted server-side proxy for any public deployment.
- Verification pending: run `npm run check`, play all four stages, and test the new NPCs with the gateway enabled and disabled before submission.

## Code Catalysts update

Full UI colour pass: gradient browser shell, violet and cyan buttons, differentiated touch controls, brighter pause/result panels and colourful HUD accents. Menu buttons render above overlays. No gameplay rules changed.

Vibrant colour pass: brighter distinct stage palettes, multicoloured city windows, warmer sunlight, neon stage-card accents and improved title decorations. Visual-only update; no level geometry or physics changed.

Atmosphere pass: procedural gradient skies, layered haze, distant city silhouettes, digital rain, mountain shading, landing dust, portal ground glow, animated mission progress and menu scan sweeps. All visuals are lightweight shapes; collision geometry remains unchanged. Demo recording now explicitly installs FFmpeg and checks the 180-second cap.

Portal and audio polish: animated exit portals with visible OPEN/LOCKED status, Sentinel warning symbols and charge rings, and an original quiet ambient synth motif (existing mute control applies). Transition navigation forces outgoing fades and has a scene-clock fallback. Pages deployment now requires browser tests and rebuilds the offline-safe bundle afterward.

Motion polish: scene fades, title reveal and scanline, animated level cards, drifting clouds and digital motes, player afterimages, boost rings, floating points and victory confetti. Cosmetic effects respect the OS reduced-motion preference where implemented, and never alter player collision bodies.

Mobile polish: portrait guidance, centered aspect-ratio game area, fullscreen toggle (where supported), stronger touch controls, larger camera view, device-aware instructions and touch-accessible judge mode. Mobile and desktop browser regression checks are provided. Rotate to landscape for the largest gameplay view.

**Public demo deployment:** GitHub Pages workflow builds with AI disabled and publishes only `dist/`. See [Pages settings](https://github.com/najmunnaharhira/Decodify_Starter/settings/pages) to select GitHub Actions if automatic enablement is denied. The site URL must be confirmed after successful deployment. Live Gemini verification remains separate and uses a private local gateway.

**Live AI setup:** [Configure Gemini, Groq or FreeLLMAPI and verify a genuine model response](docs/LIVE_AI_SETUP.md). Run `npm run ai:verify` with a private `.env.local`; run `npm run ai:verify -- --proxy` with the development server running. No credentials are exposed through the browser client.

Automated verification passed at commit 36cbf7a (29 unit and 6 browser tests). New browser tests exercise both signal gates and the AI request/fallback with explicitly mocked replies. These are not proof of a real provider connection. For local/preview AI, use AI_PROXY_API_KEY (server-side) rather than embedding a real provider key in VITE_ variables. Guide refresh is limited to three requests per NPC per attempt and only after meaningful progress or life changes.

Original procedural hero, Sentinel and circuit tiles; cyber skyline; air boost (second jump); synthesized sound (M or HUD toggle); persistent signal counter; retry score rollback. AI is opt-in: set VITE_AI_ENABLED=true in .env.local and configure a trusted gateway. No external assets added. The Gemini configuration build passed at commit 0f6f6bad; newer changes require fresh verification. See [submission checklist](docs/CODE_CATALYSTS_SUBMISSION.md) and [Actions](https://github.com/najmunnaharhira/Decodify_Starter/actions).

## Prerequisites and quickstart

Install **Node 22.12+ LTS** before the hackathon starts (`node -v` to verify).

```bash
npm install
npm run dev
```

On Windows PowerShell, if `npm` fails with a script execution policy error, run `npm.cmd` (or use Command Prompt or Git Bash). Open the printed URL, press Enter twice, and play.

## Keep the name

The game must remain named **Decodify** across the title screen, browser tab (`index.html`), this README heading, and `package.json`. Change the levels, hero, story, mechanics, art, and audio, but keep the name so judging compares every team against the same baseline.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or Left / Right |
| Jump | `Space`, `W`, `Z`, or Up |
| Pause | `Esc` or `P` |
| Restart level | `R` |
| Unlock all levels (Level Select) | `U` |
| Tuning panel | `~` (backtick) |
| Erase saved progress | `R` twice on the title screen |

Touch devices get on-screen controls automatically. The base game ships silent on purpose; adding sound and music is [Challenge 11](docs/CHALLENGES.md#challenge-11--give-it-a-voice).

## Hackathon rules and judging

- **Time and cutoff:** 5 hours. The top 50 teams qualify for the Onsite Final.
- **AI coding assistants:** Cursor, Copilot, Claude, Codex, and similar tools are allowed. Test and understand every change you submit.
- **Originality rule:** Copying tutorial examples from [docs/CHALLENGES.md](docs/CHALLENGES.md) (`Bouncer`, `Gem`, `npc.keeper`) unchanged only meets the minimum `R3`/`R4` baseline. High Creativity scores require original mechanics, enemies, level design, or visual identity.
- **Deliverables:** Your GitHub repository (or project folder), a **2 to 5 minute demo or explanatory video** showing your changes and gameplay, and a short change summary in your README (plus offline AI proof if you implement the AI track; a live URL is optional).

### Scoring rubric (100% Base + Up to 15% Bonus)

| Criterion | Weight | What judges look for |
| :--- | :---: | :--- |
| Gameplay and Fun | 30% | Playable, readable, fair progression, enjoyable for a first-time player |
| Technical Execution | 25% | Clean data-driven code, zero console errors, passes `npm run check` |
| Creativity and Identity | 25% | Original mechanics, enemies, level ideas, art, or theme |
| Craft and Polish | 20% | Controls, visual readability, juice, feedback, audio |
| AI Integration (Optional Bonus) | Up to +15% | Runtime AI feature (dialogue, levels, cast) with graceful offline fallback |

A strong non-AI game competes at full 100% weight. If you add AI, the game must still boot and finish with the AI gateway switched off.

## What is in the box

- **1-1 "First Steps"** and **1-2 "The Toolkit"**, plus `_template.json` for new levels.
- **Procedural canvas art** in `src/core/textures.ts`, plus ready-to-load PNG examples in `public/assets/`.
- **Live tuning panel** (`~`) to adjust gravity, jump height, and acceleration during play.
- **Level validator** (`npm run validate`) checking ragged maps, unknown legend characters, spawns inside walls, and missing goals.
- **Unit and E2E tests** via Vitest and Playwright (`tests/`).
- **Optional AI seam** in `src/ai/client.ts` (`ask`, `askJson`, `askLines`, `25 s` timeout) wired through Vite's `/llm` dev proxy for FreeLLMAPI or any OpenAI-compatible `/v1` endpoint. Read [docs/AI.md](docs/AI.md) before using it.

## Project map

```text
src/
  main.ts                 Phaser config + scene list
  types.ts                shared, Phaser-free data types
  ai/client.ts            optional OpenAI-compatible client (unused by default)
  config/                 game size, depth, physics tuning, themes
  core/                   event bus, entity registry, procedural art, animations
  content/                hero spec + custom entity registrations
  data/legend.ts          map character -> tile kind rules
  entities/               Player, Enemy, Walker, Coin, Npc, Goal, MovingPlatform
  levels/                 worlds.ts + world1/*.json
  scenes/                 Boot, Title, LevelSelect, Game, HUD, Pause, Result
  systems/                input, save, run state, level builder
  ui/                     Button, TuningPanel, TouchControls
  utils/                  math, level validation
public/
  assets/                 custom character PNGs
  audio/                  optional sound files (Challenge 11)
scripts/
  validate-levels.ts      level JSON validator
  verify-submission.ts    one-command pre-submission check (npm run check)
docs/                     CHALLENGES.md, CHARACTERS.md, AI.md, EXTENDING.md, LEVEL_FORMAT.md, TUNING.md, ASSETS.md, Decodify_Problem_Statement.pdf
```

## Common tasks

| I want to... | Do this |
| :--- | :--- |
| Draw a character | Put art in `public/assets/`, load in `PreloadScene`, point a texture key at it |
| Change the hero's look | Draw a 256x32 sheet and point `PLAYER_SPEC.texture` at it |
| Change how the hero moves | Subclass `Player` and return it from `createPlayer` |
| Add an NPC | Add `"type": "npc.keeper"` in level JSON, or register a type in `src/content/index.ts` |
| Add an enemy | Copy `Walker`, change `tick()`, register in `src/content/index.ts` |
| Add a level | Copy `_template.json`, import and add it in `src/levels/worlds.ts` |
| Change physics feel | Press `~` and tune live, then copy values into `src/config/physics.ts` |
| Add sound | Follow [CHALLENGES.md](docs/CHALLENGES.md#challenge-11--give-it-a-voice) |
| Add runtime AI (Bonus) | Follow [docs/AI.md](docs/AI.md) |

## Scripts and submission check

Run `npm run check` before submitting. It verifies that the `Decodify` name is intact, checks `src/` for hardcoded API keys, and runs `validate`, `typecheck`, `test`, and `build`.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run check` | Run Decodify identity check, secret scan, `validate`, `typecheck`, `test`, and `build` |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright smoke test (`npx playwright install chromium` once) |
| `npm run validate` | Validate every level JSON |
| `npm run format` | Run Prettier across the project |

## Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify, or GitHub Pages. Never commit `.env.local` or put real provider keys in `VITE_` variables.

## Note for organizers and judges

Read [docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and [docs/CHALLENGES.md](docs/CHALLENGES.md) before kickoff. On Level Select, press **`U`** to unlock every level in a team's build immediately so you can reach custom levels in seconds.
