# VRAM Calculator

Estimate GPU memory for local LLM inference: weights, KV cache, activations and overhead across GPUs, Apple Silicon and multi-GPU rigs — plus throughput and cost comparisons.

- Live site: <https://vram-calculator.kapukapu.cn>
- Stack: React 19 + Vite 8 + Tailwind CSS 4 (shadcn/ui), a single Cloudflare Worker for the edge API and static-asset serving.

## Local development

```bash
bun install          # dependencies are locked with bun.lock
bun run dev          # Vite dev server through server.ts
bun run lint         # tsc --noEmit
bun run test         # node test runner via tsx
bun run build        # production build into dist/
```

## Deployment (Cloudflare Workers Static Assets)

The site is hosted on Cloudflare Workers; [wrangler.toml](wrangler.toml) binds the Worker to `vram-calculator.kapukapu.cn` with `dist/` as static assets and `/api/*` handled by [worker/index.ts](worker/index.ts).

- **Automatic deploy** ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)): every push to `main` or pull request runs lint, tests and build; a push to `main` then runs `npx wrangler deploy`. Requires `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in **Settings → Secrets and variables → Actions**.
- **Manual deploy**:
  ```bash
  bun run build && npx wrangler deploy
  ```
