# bf16.ai for SillyTavern

Adds [**bf16.ai**](https://bf16.ai) to SillyTavern's Chat Completion connections for long-context creative fiction, worldbuilding, multi-turn interactive storytelling, and reasoning workflows.

*Note: "bf16" is a brand name, not a numeric precision claim.*

## Features

- **Native Custom Provider (SillyTavern 1.20.0+):** Registers `bf16.ai` directly inside **API Connections → Chat Completion Source → Custom Providers** using SillyTavern's Custom Provider API v1, with pre-filled endpoint, bearer key policy, suggested models, and live `/v1/models` discovery.
- **Backward-Compatible Preset Drawer (SillyTavern 1.19.x and earlier):** Provides grouped one-click presets under **Extensions → bf16.ai — 1M Context Models** that configure **Custom (OpenAI-compatible)** with `https://api.bf16.ai/v1` and your selected model ID.
- **Pure Client-Side UI Extension:** Requires no server plugin, never reads or stores API keys, and never connects your SillyTavern API session automatically (on load, it only fetches the public unauthenticated `/v1/cli-manifest.json` catalog to refresh suggested models and pricing, with an offline built-in fallback).
- **1M-Token Context & Smart Routers:** Covers all 4 smart routers and 7 open-weight models in the bf16.ai catalog, plus dynamic model discovery on connect.

## Requirements

- SillyTavern `1.20.0+` (recommended, native Custom Provider support) or SillyTavern `1.19.x` (legacy preset drawer).
- A bf16.ai API key (`sk-bf16-v1-...`): <https://bf16.ai/dashboard/keys>

## Install

1. In SillyTavern, open **Extensions** → **Install Extension**.
2. Paste this repository URL and confirm:
   ```text
   https://github.com/BF16-AI/bf16-sillytavern-extension
   ```
3. Reload SillyTavern if prompted.

## Connect

### SillyTavern 1.20.0+ (Custom Providers)

1. Open **API Connections** and set **API** to **Chat Completion**.
2. Under **Chat Completion Source**, select **bf16.ai** in the **Custom Providers** group.
3. Enter your `sk-bf16-v1-...` API key (or pick a saved key).
4. Click **Connect** to fetch the live model list, then select a model.

### SillyTavern 1.19.x and Earlier (Preset Drawer)

1. Open **Extensions** → **bf16.ai — 1M Context Models**.
2. Click any smart router or model button to fill **Custom (OpenAI-compatible)**, `https://api.bf16.ai/v1`, and the model ID.
3. Open **API Connections**, enter your `sk-bf16-v1-...` API key under **Custom API Key**, and click **Connect**.

### Manual Configuration (Without Extension)

- **API:** Chat Completion
- **Chat Completion Source:** `Custom (OpenAI-compatible)`
- **Custom Endpoint (Server URL):** `https://api.bf16.ai/v1` (do **not** append `/chat/completions`)
- **Authentication:** `Authorization: Bearer sk-bf16-v1-...`

## Suggested Models

On load, the extension fetches the public `GET https://api.bf16.ai/v1/cli-manifest.json` catalog to refresh suggested model labels and pricing (falling back to the built-in list if unreachable); live model discovery on **Connect** uses `GET https://api.bf16.ai/v1/models`, and full pricing is published at <https://bf16.ai/pricing>. Snapshot below verified **2026-12-24**:

### Smart Routers

| Model ID | Context | Max Output | Modalities | Description |
| :--- | :---: | :---: | :---: | :--- |
| `bf16/auto` | 1,048,576 | 131,072 | Text, Image | Balanced verification index and latency |
| `bf16/auto:fast` | 1,048,576 | 131,072 | Text, Image | Lowest latency and output cost |
| `bf16/auto:coding` | 1,048,576 | 131,072 | Text, Image | Highest tool and code adherence |
| `bf16/auto:reasoning` | 1,048,576 | 131,072 | Text, Image | Verified reasoning-capable models |

### Open-Weight Models (USD per 1M tokens)

| Model ID | Context | Max Output | Modalities | Input / Cached / Output | Best For |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `deepseek/deepseek-v4.1-flash-uncensored` (1214) | 1,048,576 | 131,072 | Text, Image | `$0.0765 / $0.030 / $0.342` | Long-lorebook continuity, parallel tool calling, and balanced interactive fiction |
| `deepseek/deepseek-v4.1-flash-uncensored-fast` (1214 Fast) | 1,048,576 | 131,072 | Text, Image | `$0.108 / $0.050 / $0.405` | ~200+ tok/s (~3× faster decode on 1214 weights) for low-latency storytelling and rapid iteration |
| `qwen/qwen4-35b-a3b-uncensored` | 1,048,576 | 131,072 | Text, Image | `$0.058 / $0.02 / $0.34` | High-throughput drafts, side prompts, and multimodal tasks |
| `zai-org/glm-5.3-flash-uncensored` | 1,048,576 | 131,072 | Text, Image | `$0.30 / $0.065 / $1.12` | Dialogue with images and structured JSON outputs, priced below GLM-5.3 |
| `zai-org/glm-5.3-uncensored` | 1,048,576 | 131,072 | Text | `$1.35 / $0.25 / $4.20` | Complex multi-step reasoning and structured narrative planning |
| `zai-org/glm-5.4-uncensored` | 1,048,576 | 131,072 | Text, Image | `$2.00 / $0.28 / $4.40` | Reasoning over text and images when speed matters less (slower output than GLM-5.3) |
| `moonshotai/kimi-k3.1-pro-uncensored` | 1,048,576 | 131,072 | Text, Image | `$1.95 / $0.28 / $6.90` | Flagship 2.8T MoE prose, deep worldbuilding, and synthesis |

*\*DeepSeek V4.1 Flash 1214 base uncached input/output (`$0.0765/$0.342`) is priced below DeepSeek Official Peak (`$0.30/$1.20`) and Off-Peak (`$0.15/$0.60`) uncached list rates 24/7; cached input (`$0.030/1M`) is priced separately. See the full [pricing disclosure](https://bf16.ai/pricing#pricing-footnote).*

## Feature Support

- **Model discovery (`/v1/models`):** Yes (also supports keyless `GET /v1/models`).
- **Streaming (SSE):** Yes.
- **Tool / function calling:** Yes (`tools`, `tool_choice`).
- **Vision (image input):** Yes on all smart routers and concrete models except `zai-org/glm-5.3-uncensored` (text-only).
- **Reasoning (`reasoning_effort`):** Yes.
- **Structured outputs (`response_format` / JSON schema):** Yes.
- **Alternative API surfaces:** bf16.ai also supports OpenAI Responses at `https://api.bf16.ai/v1` and Anthropic Messages at `https://api.bf16.ai` (without `/v1`). Account balance and quota inspection are available at `GET https://api.bf16.ai/v1/me`.

## Privacy & Data Handling

- **Extension network activity (public catalog fetch only):** On load and activation, the only outbound network endpoint this extension requests on its own is an unauthenticated `GET https://api.bf16.ai/v1/cli-manifest.json` (`Accept: application/json`, 3-second timeout, cached in memory for 5 minutes) to refresh suggested model IDs and displayed pricing labels. That request sends no API key, no `Authorization` header, no cookies, and no chat or user data; if offline or unreachable, the extension falls back to its built-in model list.
- **No other extension requests & no key access:** This extension makes no other network requests (no telemetry, analytics, or background API connections) and never reads, stores, transmits, or logs your API keys or chat content. Links rendered in the drawer (`API keys`, `Pricing`, `Setup guide`) and provider metadata are passive links opened only if you click them.
- **Requests sent by SillyTavern:** When you explicitly click **Connect** or generate messages in SillyTavern, SillyTavern itself—not this extension—sends `GET https://api.bf16.ai/v1/models` and `POST https://api.bf16.ai/v1/chat/completions` directly to `https://api.bf16.ai/v1` with your configured API key and active request payload.
- **bf16.ai data retention ([Privacy Policy](https://bf16.ai/legal/privacy)):** Inference prompts and completions are processed transiently in volatile memory and are **not retained** (0 seconds on bf16 storage; no prompt, system instruction, tool payload, reasoning trace, or completion logging). Non-content operational and abuse-prevention telemetry (such as request ID, token counts, latency, HTTP status, model slug, policy-category error codes, and keyed `end_user_hash`) is retained for up to **90 days**, and statutory accounting and billing ledgers are retained for **7 years**.
- **Local SillyTavern data:** Character cards, lorebooks, presets, and chat history stay on your local SillyTavern installation.
- **Clean uninstall:** Disabling or uninstalling this extension cleanly unregisters the provider while keeping any saved Custom connection settings usable.

## Maintenance & Support

- **Maintainer:** BF16 Team (<https://bf16.ai>)
- **Documentation:** <https://bf16.ai/docs/clients/sillytavern>
- **Extension issues & provider questions:** <https://github.com/BF16-AI/bf16-sillytavern-extension/issues>
- **SillyTavern core issues:** <https://github.com/SillyTavern/SillyTavern/issues>
- **Last verified:** 2026-12-09 (Custom Provider API v1 against SillyTavern `staging` `custom-providers.js` / `PR #6101`, plus legacy drawer compatibility for SillyTavern `1.19.1`).

## License

[MIT](LICENSE)
