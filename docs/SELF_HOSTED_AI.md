# Self-hosted AI model (Ollama) — OmaniAI

This guide explains how OmaniAI can use an open-weight model on infrastructure you control, instead of the paid Kimi API. **Kimi stays the default** (`AI_PROVIDER=kimi`); Ollama is opt-in.

```
OmaniAI (Laravel) ──▶ OllamaProvider ──HTTP──▶ Ollama (/api/chat) ──▶ open-weight model (e.g. qwen3)
                 └──▶ KimiProvider (unchanged fallback)
```

## 1. Configuration (`.env`)

| Variable | Default | Meaning |
|---|---|---|
| `AI_PROVIDER` | `kimi` | Set to `ollama` to use the self-hosted model. Set back to `kimi` to roll back. |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama endpoint. Local machine, or a **private** address of your server. |
| `OLLAMA_API_KEY` | *(empty)* | Optional Bearer token — **only** used when a reverse proxy sits in front of Ollama (see §3). Ollama itself ignores it. |
| `OLLAMA_MODEL` | `qwen3:0.6b` | Model tag already pulled on the Ollama server. |
| `OLLAMA_THINK` | `false` | `false` / `true` for reasoning models; leave **empty** for models without a thinking mode. |
| `OLLAMA_MAX_COMPLETION_TOKENS` | `512` | Max reply length (clamped to 1–8192). Lower is faster on CPU. |
| `OLLAMA_NUM_CTX` | `4096` | Context window used per request. Higher uses more memory. |
| `OLLAMA_KEEP_ALIVE` | `5m` | How long the model stays loaded after a request. |
| `OLLAMA_TIMEOUT` | `180` | Seconds OmaniAI waits for a reply (CPU inference is slow). |

After changing `.env`: `php artisan config:clear`.

**Notes**
- `OLLAMA_THINK=false` / `true` in `.env` become real booleans in Laravel (`env()`), while the config default is the string `"false"`; the provider accepts both. Any other value (or empty) means the field is not sent.
- **PHP time limit:** under `php artisan serve` with XAMPP, `max_execution_time` is 120 s and on Windows counts real time. For the model call only, the provider raises PHP's limit to `OLLAMA_TIMEOUT + 15` s and restores the previous limit afterwards (`App\Services\AI\Support\ExecutionTimeLimit`). It does nothing when the limit is unlimited (`0`, CLI/queues), already long enough, or when `set_time_limit` is disabled.
- **Limits outside PHP are not changed by the app.** On a real server, set them above `OLLAMA_TIMEOUT` yourself, e.g. php-fpm `request_terminate_timeout`, Nginx `fastcgi_read_timeout` / `proxy_read_timeout`, and any load-balancer or CDN timeout — otherwise slow replies are cut off there.

## 2. Security facts (verified)

- **Ollama has no authentication.** The official API reference declares no security scheme for `/api/chat` — anyone who can reach the port can use (and overload) the model.
- By default Ollama listens on `127.0.0.1:11434` (this machine only). **Do not** change it to `0.0.0.0` on a machine reachable from the internet.
- OmaniAI never logs request/reply text or Ollama's error messages for this provider (only reason, HTTP status and model name).

## 3. Requirements for a future remote server

Pick **one** of these so the model is never publicly reachable:

**A. Same server as OmaniAI (simplest)**
- Keep Ollama on `127.0.0.1:11434`; `OLLAMA_BASE_URL=http://127.0.0.1:11434`.
- Firewall: do not open port 11434 at all.

**B. Separate server on a private network / VPN**
- Connect the two servers through a private network or VPN (e.g. WireGuard). Bind Ollama to the private interface only.
- Firewall on the model server: allow TCP 11434 **only** from the OmaniAI server's private IP; deny everything else.

**C. Separate server reachable over the internet (only if A/B are impossible)**
- Keep Ollama on `127.0.0.1`. Put a reverse proxy (e.g. Nginx/Caddy) in front of it with:
  - **HTTPS** (valid TLS certificate) — never plain HTTP over the internet.
  - **Bearer-token check**: reject any request whose `Authorization` header is not `Bearer <long random secret>`; put the same secret in `OLLAMA_API_KEY` on the OmaniAI server.
  - Allow only `POST /api/chat` (block `/api/pull`, `/api/delete`, `/api/create`, etc.).
  - Rate limiting and a request-size limit; optional IP allow-list for the OmaniAI server.
- Store the secret only in `.env` (never in Git), and rotate it if it may have leaked.

## 4. Capacity notes

- Model download sizes (Ollama library): `qwen3:0.6b` 523 MB, `qwen3:1.7b` 1.4 GB, `qwen3:4b` 2.5 GB. Runtime memory is higher than the file size.
- A local CPU model serves requests one at a time; consider lowering `AI_RATE_LIMIT_PER_MINUTE` while testing.
- Small models (0.6B/1.7B) are mainly for testing the integration; answer quality (especially Arabic) is expected to be weaker than larger models — verify before offering to users.

## 5. License

Qwen3 open-weight models are released under **Apache 2.0** (Qwen3 announcement and model cards). Keep the license notice if you redistribute the model files.

## 6. Rollback

1. Set `AI_PROVIDER=kimi` in `.env`, then `php artisan config:clear` — Kimi is used again immediately (its code was never changed).
2. Optional cleanup on the model machine: `ollama rm <model>` frees the disk space; uninstall Ollama from Windows "Apps" if it is no longer needed.
3. To remove the code: revert the commit that added `OllamaProvider`.

## Sources

- Ollama chat API: https://docs.ollama.com/api/chat
- Ollama thinking: https://docs.ollama.com/capabilities/thinking
- Qwen3 tags and sizes: https://ollama.com/library/qwen3
- Qwen3 license and languages: https://huggingface.co/Qwen/Qwen3-1.7B, https://qwenlm.github.io/blog/qwen3/
