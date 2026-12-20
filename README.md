# FilexFlow MCP server

**File, image and video jobs for AI agents.** 32 tools for Claude, ChatGPT, Cursor, VS Code, Windsurf, Cline and any other [MCP](https://modelcontextprotocol.io) client: read scanned documents, turn bank statements and invoices into Excel, check documents, keep a character and project memory that survives long chats, render short videos, make visa photos and more.

- **Saves tokens and time.** The agent sends the file and gets the result (text, Excel, PDF, MP4, a reference image) instead of reading page images or writing code to do it.
- **No account needed. Pay per use.** Every paid tool has free uses. After that, the answer brings a **one-click pay link** (PayPal, card or local payments in Latin America, from US$1). The payment unlocks the result and creates an **agent pass** (`fxp_` key) with the rest of the balance, so the next calls are paid automatically. The local server saves the pass for you.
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

Claude Code: `claude mcp add filexflow -- npx -y filexflow-mcp`. Optional: `"env": { "FILEXFLOW_API_KEY": "fxp_... or fxk_..." }`. Without it, the pass created by your first payment is saved in `~/.config/filexflow/agent-pass.json` and used automatically.

## Tools and prices

Prices are per result, in USD. "Free" is the number of free uses per tool.

**Documents**

| Tool | What it does | Price | Free |
| --- | --- | --- | --- |
| `read_scanned_document` | Text of a scanned PDF or a photo of a document (OCR), page by page | 0.10 | 2 |
| `scanned_to_word` | Editable Word from a scanned PDF or photo | 0.10 | 2 |
| `make_searchable_pdf` | Adds a text layer to a scanned PDF | 0.10 | 2 |
| `extract_bank_statement` | Bank statement (any bank, Latin America included) to Excel | 0.20 | 2 |
| `extract_invoices` | Invoices and receipts (PDF, photos, XML e-invoices) to one Excel row each | 0.20 | 2 |
| `extract_contacts` | Names, phones and emails from photos or screenshots to Excel | 0.20 | 2 |
| `extract_tables` | Tables of a PDF or image as CSV, inline | 0.20 | 2 |
| `compare_documents` | What changed between two versions of a contract or document | 0.10 | 2 |
| `detect_modified_document` | Was this certificate, payslip or statement edited? | 0.25 | 1 |
| `detect_ai_text` | Was this text written by AI? PDF report | 0.25 | 1 |
| `redact_personal_data` | Real redaction of emails, phones, IDs and given words | 0.05 | 2 |
| `compress_pdf_to_size` | PDF under an exact upload limit (charged only if it fits) | 0.10 | 2 |
| `check_company_documents` | Supplier/client documents of Colombia (RUT, Cámara de Comercio...) checked | 0.30 | 2 |

**Memory for long projects** (the agent stops forgetting characters and instructions)

| Tool | What it does | Price | Free |
| --- | --- | --- | --- |
| `save_character` | Saves a recurring character, place or style with its reference views | 0.25 | 2 |
| `get_character` | Reference sheet and rules, before generating an image or video | 0.02 | 10 |
| `check_character` | Checks a generated image or frame against the saved character | 0.03 | 5 |
| `update_character` | Adds or removes views, changes the description | 0.25 | 2 |
| `list_characters` / `delete_character` | List or delete saved characters | free | |
| `remember` / `recall` / `forget` | Project instructions and facts outside the chat | 0.01 | 20 |

**Video and images**

| Tool | What it does | Price | Free |
| --- | --- | --- | --- |
| `render_short` | Images or clips + voice + music to a finished MP4 for TikTok, Reels or Shorts | 0.10 | 2 |
| `burn_subtitles` | Subtitles burned into a video | 0.05 | 2 |
| `video_digest` | Scene cuts, key frames and a contact sheet, so the agent does not watch the whole video | 0.05 | 3 |
| `reformat_media` | One image or video in the formats of every network, in one ZIP | 0.03 | 3 |

**Visas**

| Tool | What it does | Price | Free |
| --- | --- | --- | --- |
| `make_visa_photo` | Official visa photo from a phone photo, plus a 4x6 print sheet (checks free) | 1.00 | |
| `build_visa_pack` | Every document of a visa application, ordered in one file (missing list free) | 5.00 | |

**General**

| Tool | What it does |
| --- | --- |
| `convert_file` | 34 conversions by id (12 free; others from US$0.03) |
| `get_conversion_result` | Result of a job that was running or waiting for payment (kept 24 hours) |
| `list_conversions` | Every conversion id, file types, options and price |
| `get_account` | Balance of the agent pass, credits of an API key, or free uses left |

## Example prompts

- "Read this scanned contract and tell me the termination clause."
- "Put these 3 bank statements in one Excel sheet."
- "Save Rob as a character with these 4 pictures, and check every new frame against him."
- "Remember: all videos of this project are 9:16, 30 seconds, Spanish subtitles."
- "Make a 30-second short from these images with this voice-over and music."
- "Compress this PDF to under 2 MB for the visa portal."

## Privacy and terms

Only the files you ask to process are sent to FilexFlow, over HTTPS. Terms: <https://filexflow.com/developers/#terms>.

## License

MIT
