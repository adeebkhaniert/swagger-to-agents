# From Swagger to AI test agents

The code for episodes 1–6 of the YouTube series *From Swagger to AI test agents*. **[Watch the playlist](https://www.youtube.com/playlist?list=PLFE5aZlshbQI)** (7 episodes, every run in the videos is real). Each episode is linked in [the table below](#learn-how-it-works-the-episodes).

Episode 7, the plug-and-play Playwright + Cucumber framework with an AI test agent, has its own repository: [playwright-bdd-ai-framework](https://github.com/adeebkhaniert/playwright-bdd-ai-framework).

You can use it in two ways:

1. **Use it on your own API.** You don't change any code. You point it at your Swagger file and pick your AI model, and you get a chatbot that answers questions about your API. Your AI assistant (GitHub Copilot, Claude Code, Cursor) can search it too.
2. **Learn how it works.** The `src/` folder holds the step-by-step files we write in the videos (see [the episodes](#learn-how-it-works-the-episodes)).

---

## Use it on your own API (plug and play)

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
git clone https://github.com/adeebkhaniert/swagger-to-agents.git
cd swagger-to-agents
npm install
cp .env.example .env
```

Open `.env` and fill in two things:

```bash
SPEC=https://your-api.example.com/openapi.json   # a URL or a file path
AI_PROVIDER=gemini                               # or openai, ollama, claude
AI_API_KEY=your-key-here
```

Then:

```bash
npm run setup                                  # reads your Swagger file and builds the search index
npm run ask -- "how do I create an order?"     # one question
npm run chat                                   # a conversation; type "bye" to stop
```

Run `npm run setup` again whenever your API changes.

### Which Swagger files work

- Swagger 2.0 and OpenAPI 3.x
- JSON or YAML
- A URL or a file on your computer
- A URL that needs a login: add `SPEC_HEADER=Authorization: Bearer your-token-here`

Setup turns every endpoint into a short text "card". The cards are saved in `data/my-api/cards.json`, so you can read exactly what the AI will see.

### Which AI models work

| `AI_PROVIDER` | What it is | Notes |
|---|---|---|
| `gemini` | Google Gemini | The one used in the videos. It has a free tier. |
| `openai` | OpenAI, and any service that copies OpenAI's API | Set `AI_MODEL`. For Azure OpenAI, OpenRouter, Groq or LM Studio, also set `AI_BASE_URL` (examples are in `.env.example`). |
| `ollama` | Models running on your own computer | Free. Nothing leaves your machine. Set `AI_MODEL`, e.g. `llama3.2`. |
| `claude` | Anthropic Claude | Sign in once with `ant auth login`, or set `AI_API_KEY`. Claude has no search (embedding) model, so also set `EMBED_PROVIDER` (see below). |

**Search model.** Searching needs a model that turns text into numbers (an "embedding" model). By default it uses the same provider as `AI_PROVIDER`. You can choose a different one:

```bash
EMBED_PROVIDER=ollama   # free and local
EMBED_PROVIDER=none     # no AI for searching: plain keyword search
```

`none` works with no setup at all, but it only matches words, not meaning. On the Petstore checks from episode 2 it missed one question that meaning-search got right.

If you change the search model, run `npm run setup` again.

### Test it on your API

This is the same idea as the tests in episode 2.

1. Copy `my-checks.example.json` to `my-checks.json`.
2. Write questions about **your** API:
   - `search`: a question, and the endpoint that must be found
   - `traps`: questions your API does **not** cover; the chatbot must say it can't find them
3. Run:

```bash
npm run check
```

It prints ✔ or ✖ for each check. It exits with code 1 if any check fails, so you can run it in CI.

---

## Use it inside GitHub Copilot, Claude Code or Cursor (MCP)

`kit/mcp.ts` is an **MCP server**. MCP is the standard way to give AI assistants extra tools. It gives your assistant three tools:

- `search_api_docs`: find the endpoints that match a question
- `get_endpoint`: the full card for one endpoint, e.g. `POST /pet`
- `list_endpoints`: every endpoint with a one-line summary

The assistant's own AI writes the answer. This server only finds the cards. So if your company only allows Copilot, Copilot is the only AI that sees your documentation. You can set `EMBED_PROVIDER=ollama` or `none` so that searching uses no outside service either.

First run `npm run setup` once. Then:

**VS Code + GitHub Copilot.** Open this folder in VS Code. The file `.vscode/mcp.json` is already here. Open Copilot Chat in **Agent** mode and turn on the `api-docs` tools. To use it from another project, put this in that project's `.vscode/mcp.json`, using the full path to this folder:

```json
{
  "servers": {
    "api-docs": {
      "type": "stdio",
      "command": "node",
      "args": ["--env-file=/full/path/to/swagger-to-agents/.env", "/full/path/to/swagger-to-agents/kit/mcp.ts"]
    }
  }
}
```

> **Copilot Business or Enterprise:** your organisation's admin must turn on the policy **"MCP servers in Copilot"**. It is off by default. If you can't see the tools, ask your admin.

**Claude Code:**

```bash
claude mcp add api-docs -- node --env-file=/full/path/to/swagger-to-agents/.env /full/path/to/swagger-to-agents/kit/mcp.ts
```

**Cursor and others:** use the same command and arguments in their MCP settings.

---

## Privacy and safety

- Your keys stay in `.env`. Git ignores it. Never commit it or share it.
- Your cards and index are saved in `data/my-api/`. Git ignores this folder too.
- With `ollama` for both answering and searching, nothing leaves your computer.
- Check your company's rules before you send internal API documentation to an outside AI service.

---

## Learn how it works (the episodes)

| Episode | Files | What we build |
|---|---|---|
| [1. RAG from Swagger](https://youtu.be/X8hc05ckH7Q) | `src/01` – `src/04` | Load the Swagger file, make cards, turn them into numbers, search by meaning |
| [2. Chatbot + tests](https://youtu.be/wSXB8yFCX7c) | `src/05`, `src/06`, `tests/chatbot.test.ts` | Answer with Gemini, remember follow-up questions, test the chatbot |
| [3. Playwright API framework](https://youtu.be/ItVOuxrJPVA) | `src/07-test-ideas.ts`, `playwright.config.ts`, `api-tests/`, `bugs.md` | The AI suggests tests from a card; we review them and build a small Playwright framework that found 2 real API bugs |
| [4. AI writes the tests](https://youtu.be/Ki_5fSZluzA) | `src/09-write-tests.ts`, `api-tests/store-api.ts`, `api-tests/store.spec.ts`, `ai-test-review.md` | The AI writes a client and tests in our framework's style; we review them before running, fix them, and find 3 more real API bugs |
| [5. An AI test agent](https://youtu.be/YBcWsasfr6w) | `src/10-agent.ts`, `api-tests/pet-more.spec.ts` | An agent that writes tests, runs them, checks by hand and files bugs, in a loop. It must ask before it changes anything, and shows you exactly what it wants to change. We review every step, and it finds 3 more real API bugs. Also: the cards now show bodies that aren't JSON, like a file upload (`src/02-make-cards.ts`) |
| [6. Tests in CI](https://youtu.be/PYLyZEmoyGo) | `.github/workflows/api-tests.yml`, `playwright.config.ts`, `src/12-ci-triage.ts` | The API tests run on GitHub on every change, on every pull request and every night. When tests fail, an AI writes a triage note for a human: it has no tools, and the workflow may only read the code. Also bug 9 (two tags separated by a comma find nothing) |
| Extra (no video) | `kit/` | The plug-and-play version of episodes 1–2: any API, any AI model, MCP for Copilot |
| [7. Playwright + Cucumber + AI agent](https://youtu.be/7p9BfelXhEo) | [separate repo](https://github.com/adeebkhaniert/playwright-bdd-ai-framework) | The framework you plug into your own project; the agent plans, you approve, the code checks every file |

The `src/` files use the Petstore API and Gemini, to keep the lessons simple. The `kit/` folder is the same idea, but every setting comes from `.env`.

To run the episode files yourself: put `GEMINI_API_KEY=your-key-here` in `.env`, then for example `node --env-file=.env src/04-search.ts`. To run the episode 2 tests: `npm test`. To run the episode 5 agent: `node --env-file=.env src/10-agent.ts "GET /pet/findByTags" "POST /pet/{petId}"`.

### Run the tests on GitHub (episode 6)

`.github/workflows/api-tests.yml` runs the Playwright API tests on every push to `main`, on every pull request, and from the "Run workflow" button. The nightly run from the video is in the file too, paused for now (see below): remove the `#` in front of `schedule:` and `cron:` to turn it back on. To get the AI triage note when tests fail, add your key in the repo's **Settings → Secrets and variables → Actions** as `GEMINI_API_KEY`. Without it, the tests still run; you just get no note. Pull requests from forks never get your secrets.

**If a test fails that you didn't touch:** the tests call the public Petstore demo server, which anyone can change and which sometimes breaks. In December 2026 some of its endpoints answered 500 for days at a time (`GET /pet/findByTags`, then `GET /store/inventory`), so the tests for those endpoints fail. That is the server, not your setup, and it's why the nightly run is paused. Check it with `curl -i https://petstore3.swagger.io/api/v3/store/inventory`. The known API bugs from the videos are listed in `bugs.md`; their tests are tagged to fail on purpose.

### The run logs (`runs/`)

The real output from the runs you see in the videos, one folder per episode: `runs/ep01` to `runs/ep06`. The file names follow the order of the video. Some files are the "before" version of something we fixed in that episode (for example `runs/ep02/02-make-cards-before-fix.ts`). Episode 6's GitHub runs and pull requests were in a private practice repository, so links to it in those logs won't open; the logs themselves are complete.

### What's in `kit/`

| File | Job |
|---|---|
| `config.ts` | Reads every setting from `.env` |
| `spec.ts` | Loads the Swagger file (URL or file, JSON or YAML) |
| `cards.ts` | Turns each endpoint into a card |
| `providers/` | One small file for each AI service |
| `ai.ts` | Picks the provider you chose |
| `search.ts` | Saves the index, searches by meaning or by keywords |
| `rag.ts` | Rewrites follow-up questions and writes the answer from the cards |
| `setup.ts`, `ask.ts`, `chat.ts`, `check.ts`, `mcp.ts` | The `npm run` commands |

## Licence

MIT
