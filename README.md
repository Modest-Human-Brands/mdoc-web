# MDoc Web

Vue 3 + TypeScript + Tailwind CSS v4 web app for creating documents from templates through the MDoc API (the 3-step "New document" wizard: Template → Details → Review & download), plus branding settings, a documents list and detail, sending for signature, and a public client signing page.

## Screens

| Route                                          | Screen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/new/template`, `/new/details`, `/new/review` | The document wizard. The Details step has a client picker (clients are stored in this browser and filled into `recipient`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `/settings/brand`                              | Branding settings, opened with "Change branding" from the wizard. Loaded from and saved to the organisation's Notion page through `/api/organization`; nothing is kept in the browser.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/documents`, `/documents/:id`                 | Documents list (status filter, paging) and detail (status, signers, activity, download, void, verify).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/documents/:id/edit`                          | Edit a `Draft` (Edit button on its detail page) in the creation form with live preview. The template cannot be changed. Saving re-renders the PDF with `PUT /document/:id`; the unfinished new document is left as it was.                                                                                                                                                                                                                                                                                                                                                                                 |
| `/documents/:id/send`                          | Send for signature: signers in order, link expiry, first signing link. Uses `POST /document/:id/envelope` ("Send document for signing"). The signer rows are fixed by the template's signature fields, because the API rejects any other count.                                                                                                                                                                                                                                                                                                                                                            |
| `/setup`                                       | Setup step 1, Connect to MDoc: organization ID and member ID (Notion page IDs of the organization and of your Organization Member row) and API key, checked with `GET /api/access` and saved in this browser (`mdoc.access`). When the API later rejects them the app forgets them and opens Setup again. Saved details win over `config.js` and `.env`, which are never pre-filled here. Until details are saved in this browser, every route except `/s/:id/:token` redirects here, even when `config.js` supplies a user id and key (the form starts empty). After connecting you land on `/documents`. |
| `/terms`, `/terms/new`, `/terms/:slug`         | Terms library: list with type, status, applies to, default for and required for; archive; the default set per template; and an editor (headings, paragraphs, bullet and numbered lists, bold, italic, optional `{{variable}}` placeholders, autosaved). Talks to the `/compliance` endpoints of the API (see the Terms API Postman collection).                                                                                                                                                                                                                                                            |
| `/s/:id/:token`                                | Public client signing page. Server signing is the default; any signer can choose **Sign with USB token** in the signature dialog (see below).                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## Signing with a USB token

The private key stays on the signer's token, so this needs the **MStudio** desktop app (Windows) running on their computer. The browser calls it at `http://127.0.0.1:8720` (`/api/certificates`, then `/api/sign-hash`) between the API's `sign/prepare` and `sign/client`; Windows asks for the token PIN. MStudio only answers websites listed in its CORS allow-list (`src-tauri/src/http_bridge.rs` in `code-studio`), so each origin this app is served from must be added there. The API accepts RSA certificates only.

## Getting started

```bash
bun install
cp .env.example .env.local   # optional, defaults work with the dev proxy
bun run dev                  # http://localhost:5173, proxies /api -> http://localhost:3002
```

Run the MDoc API (Nitro/H3) on port 3002 first, or set `VITE_API_PROXY_TARGET`.

## Scripts

| Script              | What it does                     |
| ------------------- | -------------------------------- |
| `bun run dev`       | Vite+ dev server                 |
| `bun run build`     | Production build into `dist/`    |
| `bun run lint`      | oxlint (type-aware) with autofix |
| `bun run format`    | oxfmt on `src/`                  |
| `bun run test:unit` | vitest (jsdom)                   |

## Configuration

| Variable                                                            | Purpose                                                                                                                                                            |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VITE_PUBLIC_SITE_URL`                                              | Public URL of this app. Docker build arg `SITE_URL`.                                                                                                               |
| `VITE_MDOC_API_URL`                                                 | MDoc API origin. In development it is the target of the `/api` proxy; in production it is the API origin (build arg `API_URL`).                                    |
| `ORGANIZATION_ID`                                                   | Organisation preset id (optional).                                                                                                                                 |
| `VITE_MDOC_USER_ID`, `VITE_MDOC_CONTACT_ID`, `VITE_MDOC_PROJECT_ID` | Notion ids. Only read in development; in Docker pass them when the container starts.                                                                               |
| `VITE_MDOC_API_KEY`                                                 | Sent as the `x-api-key` header on every API request. Only read in development; in Docker pass it when the container starts. Leave empty if the API has no key set. |

Copy `.env.example` to `.env` (git-ignored) and fill it in.

## API contract

The API is described by the Postman collection in `postman/collections/MDoc RESTful API/`. Its example responses are used as test fixtures.

## AI / WebMCP

The wizard can be operated by AI agents. `src/mcp/` registers tools with **WebMCP** through VueUse's `useWebMCP` (`document.modelContext.registerTool`, Chrome origin trial; a no-op where the API is missing) and always publishes the same tools on `window.__mdocTools` (`list()` and `call(name, args)`) for agents that drive the page by script.

| Tool                                                      | What it does                                                                                                         |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `get_wizard_state`, `validate_form`, `get_preview_status` | Where the wizard is, what is still missing, the live preview status                                                  |
| `list_templates`, `get_template_schema`                   | Templates and their JSON Schema (fields, enums, required)                                                            |
| `select_template`, `go_to_step`                           | Choose a template, move between steps (router guards still apply)                                                    |
| `set_fields`, `add_row`, `remove_row`                     | Fill the form with dotted paths such as `project.deliverables.0.rate` (all-or-nothing, validated against the schema) |
| `set_organization`, `set_owner_ids`                       | Organisation id, Notion ids                                                                                          |
| `create_document`                                         | Creates the PDF and saves it to Notion. **Asks the human to confirm first.**                                         |
| `get_form_values`, `reset_wizard`                         | Inspect and reset                                                                                                    |

Try it: open the app, then in the console run `await __mdocTools.call('select_template', { templateId: 'invoice' })`. With Chrome's WebMCP enabled, the tools also show in the DevTools WebMCP tab.

Tools are same-origin only, never expose secrets, and reuse the store and API client, so the UI and agents always see the same state.

## Deployment

Docker image (nginx, SPA fallback) built by `.github/workflows/deploy.yml` on GitHub release. Requires the repo variables `USERNAME`, `SITE_URL`, `API_URL` and the secret `GH_PAT`. `gitleaks` is used by the pre-commit hook.

## Docker

```bash
bun run docker:build   # builds mdoc-web:dev
bun run docker:start   # runs it with --env-file .env on http://localhost:2000
```

Per-environment settings are **runtime** variables, not build arguments: when the container starts, `docker/runtime-config.sh` writes `/config.js` from `VITE_MDOC_WEB_USER_ID`, `VITE_MDOC_WEB_CONTACT_ID`, `VITE_MDOC_WEB_PROJECT_ID`, `ORGANIZATION_ID`, `VITE_MDOC_WEB_API_URL` and `VITE_MDOC_WEB_API_KEY`. Put them in `.env` (git-ignored; see `.env.example`) or pass `-e`. The image itself never contains them.

## License

Published under the [MIT License](https://github.com/Modest-Human-Brands/mdoc-web/blob/main/LICENSE).
<br><br>
<a href="https://github.com/Modest-Human-Brands/mdoc-web/graphs/contributors">
<img src="https://contrib.rocks/image?repo=Modest-Human-Brands/mdoc-web" />
</a>

> **The API key is visible to anyone who opens the app.** `/config.js` is served to the browser, so `x-api-key` here only keeps out casual traffic. For real access control put the API behind the app's own server or a proxy that adds the key.