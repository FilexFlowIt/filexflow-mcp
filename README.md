# FilexFlow MCP server

**File, image and video jobs for AI agents.** 34 tools for Claude, ChatGPT, Cursor, VS Code, Windsurf, Cline and any other [MCP](https://modelcontextprotocol.io) client: read scanned documents, turn bank statements and invoices into Excel, check documents and suspicious email attachments, keep a character and project memory that survives long chats, render short videos, make visa photos and more.

- **Saves tokens and time.** The agent sends the file and gets the result (text, Excel, PDF, MP4, a reference image) instead of reading page images or writing code to do it.
- **No account needed. No subscription.** Every paid tool has free uses. After that, the answer brings a link to buy a **FilexFlow credit pack** once (200 credits for US$12, 500 for US$20, 1,500 for US$40; PayPal, card or local payments in Latin America). Credits are valid for 365 days, enough for hundreds of results, and the user tops up only when needed. The payment creates an **agent pass** (`fxp_` key) that keeps the credits, so the next calls are paid automatically. The local server saves the pass for you.
- **12 file conversions free** (3 a day per person): PDF to Word, Office to PDF, images to PDF, compress PDF, split PDF and more.
- Files are processed on FilexFlow servers and deleted after about 30 minutes (paid results are kept 24 hours so they can be unlocked).

Docs: <https://filexflow.com/developers/#mcp>

## Connect

### Remote server (nothing to install)

URL: `https://filexflow.com/mcp/` (Streamable HTTP, the trailing slash is required). Files go as public URLs or base64; results come back as download links.

- **Claude (claude.ai / Desktop):** Settings → Connectors → Add custom connector → `https://filexflow.com/mcp/`
- **ChatGPT:** Settings → Apps & Connectors → Create (developer mode) → `https://filexflow.com/mcp/`
- **Claude Code:** `claude mcp add --transport http filexflow https://filexflow.com/mcp/`
- **Cursor / VS Code / Windsurf / others:**

```json
{ "mcpServers": { "filexflow": { "url": "https://filexflow.com/mcp/" } } }
```

With an agent pass or an API key add the header `Authorization: Bearer fxp_...` (or `fxk_...`), or use `https://filexflow.com/mcp/?api_key=fxp_...` in apps that only accept a URL.

### Local server (files on your computer)

Node.js 18 or newer, no dependencies. The agent passes file paths and the results are saved on your computer.

```json
{
  "mcpServers": {
    "filexflow": { "command": "npx", "args": ["-y", "filexflow-mcp"] }
  }
}
```

Claude Code: `claude mcp add filexflow -- npx -y filexflow-mcp`. Optional: `"env": { "FILEXFLOW_API_KEY": "fxp_... or fxk_..." }`. Without it, the pass created by your first credit pack is saved in `~/.config/filexflow/agent-pass.json` and used automatically.

## Tools and prices

Prices are FilexFlow credits per result ("from" = more pages or files can cost more). "Free" is the number of free uses per tool. Credit packs: 200 for US$12, 500 for US$20, 1,500 for US$40, valid 365 days, no subscription.

**Documents**

| Tool | What it does | Credits | Free |
| --- | --- | --- | --- |
| `read_scanned_document` | Text of a scanned PDF or a photo of a document (OCR), page by page | from 2 | 2 |
| `scanned_to_word` | Editable Word from a scanned PDF or photo | from 2 | 2 |
| `make_searchable_pdf` | Adds a text layer to a scanned PDF | from 2 | 2 |
| `extract_bank_statement` | Bank statement (any bank, Latin America included) to Excel | from 3 | 2 |
| `extract_invoices` | Invoices and receipts (PDF, photos, XML e-invoices) to one Excel row each | from 3 | 2 |
| `extract_contacts` | Names, phones and emails from photos or screenshots to Excel | from 3 | 2 |
| `extract_tables` | Tables of a PDF or image as CSV, inline | from 3 | 2 |
| `compare_documents` | What changed between two versions of a contract or document | 2 | 2 |
| `detect_modified_document` | Was this certificate, payslip or statement edited? | from 4 | 1 |
| `detect_ai_text` | Was this text written by AI? PDF report | from 4 | 1 |
| `redact_personal_data` | Real redaction of emails, phones, IDs and given words | from 1 | 2 |
| `compress_pdf_to_size` | PDF under an exact upload limit (charged only if it fits) | 2 | 2 |
| `check_company_documents` | Supplier/client documents of Colombia (RUT, Cámara de Comercio...) checked | 5 | 2 |
| `check_suspicious_attachment` | Is this email attachment phishing? Detects the device-code trick that bypasses two-factor login, fake sign-in pages, macros and risky links | 3 | 3 |

**Memory for long projects** (the agent stops forgetting characters and instructions)

| Tool | What it does | Credits | Free |
| --- | --- | --- | --- |
| `save_character` | Saves a recurring character, place or style with its reference views | 4 | 2 |
| `get_character` | Reference sheet and rules, before generating an image or video | 1 | 10 |
| `check_character` | Checks a generated image or frame against the saved character | 1 | 5 |
| `update_character` | Adds or removes views, changes the description | 4 | 2 |
| `list_characters` / `delete_character` | List or delete saved characters | free | |
| `remember` / `recall` / `forget` | Project instructions and facts outside the chat | 1 | 20 |

**Video and images**

| Tool | What it does | Credits | Free |
| --- | --- | --- | --- |
| `render_short` | Images or clips + voice + music to a finished MP4 for TikTok, Reels or Shorts | 2 | 2 |
| `burn_subtitles` | Subtitles burned into a video | 1 | 2 |
| `video_digest` | Scene cuts, key frames and a contact sheet, so the agent does not watch the whole video | 1 | 3 |
| `reformat_media` | One image or video in the formats of every network, in one ZIP | 1 | 3 |

**Visas**

| Tool | What it does | Credits | Free |
| --- | --- | --- | --- |
| `make_visa_photo` | Official visa photo from a phone photo, plus a 4x6 print sheet (checks free) | 17 | |
| `build_visa_pack` | Every document of a visa application, ordered in one file (missing list free) | 84 | |

**General**

| Tool | What it does |
| --- | --- |
| `convert_file` | 34 conversions by id (12 free; others from 1 credit) |
| `get_conversion_result` | Result of a job that was running or waiting for payment (kept 24 hours) |
| `list_conversions` | Every conversion id, file types, options and credits |
| `upload_file` | Private upload page for files on the user's device (free) |
| `get_account` | Credits left on the agent pass or API key, or free uses left |

## Example prompts

- "Read this scanned contract and tell me the termination clause."
- "Put these 3 bank statements in one Excel sheet."
- "Save Rob as a character with these 4 pictures, and check every new frame against him."
- "Remember: all videos of this project are 9:16, 30 seconds, Spanish subtitles."
- "Make a 30-second short from these images with this voice-over and music."
- "Is this invoice attachment safe to open?"
- "Compress this PDF to under 2 MB for the visa portal."

## Privacy and terms

Only the files you ask to process are sent to FilexFlow, over HTTPS. Terms: <https://filexflow.com/developers/#terms>.

## License

MIT
