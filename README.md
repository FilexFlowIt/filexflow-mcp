# FilexFlow MCP server
[![filexflow-mcp MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/FilexFlowIt/filexflow-mcp/badges/score.svg)](https://glama.ai/mcp/servers/FilexFlowIt/filexflow-mcp)

Convert, compress and extract data from **PDF, Word, Excel, PowerPoint and image files** from Claude, Cursor, VS Code, Windsurf, Cline and any other [MCP](https://modelcontextprotocol.io) client.

- **12 conversions free, no account:** PDF to Word, Word/Excel/PowerPoint to PDF, JPG/PNG to PDF, JPG ↔ PNG, compress PDF, split PDF, PDF to images, image tables to Excel (3 a day per person, 15 MB, 25 pages).
- **With a FilexFlow API key (credits):** 34 conversions, including OCR (scanned PDF to Word, PDF/image to text, searchable PDF), **bank statements to Excel**, invoices and receipts to Excel, names/phones/emails to Excel, merge PDFs, redact personal data, unlock PDF (password you know), PDF/A, HEIC to PDF/JPG, an **AI-generated text detector** and a **modified-document detector**.
- Files are processed on FilexFlow servers and deleted after about 30 minutes.

Docs: <https://filexflow.com/developers/#mcp> · API key: <https://filexflow.com/developers/#api-keys>

## Two ways to connect

### 1. Remote server (no install)

URL: `https://filexflow.com/mcp/` (Streamable HTTP). Give it files as public URLs or base64; it returns download links valid for 30 minutes.

- **Claude (claude.ai / Desktop):** Settings → Connectors → Add custom connector → `https://filexflow.com/mcp/`. For paid conversions use `https://filexflow.com/mcp/?api_key=fxk_YOUR_KEY`.
- **Claude Code:** `claude mcp add --transport http filexflow https://filexflow.com/mcp/` (add `--header "Authorization: Bearer fxk_YOUR_KEY"` for paid conversions).
- **Cursor / VS Code / others:**

```json
{
  "mcpServers": {
    "filexflow": {
      "url": "https://filexflow.com/mcp/",
      "headers": { "Authorization": "Bearer fxk_YOUR_KEY" }
    }
  }
}
```

The `headers` line is optional: without it the 12 free conversions work.

### 2. Local server (works with files on your computer)

Needs Node.js 18 or newer. The agent passes file paths; results are saved next to the input file.

```json
{
  "mcpServers": {
    "filexflow": {
      "command": "npx",
      "args": ["-y", "filexflow-mcp"],
      "env": { "FILEXFLOW_API_KEY": "fxk_YOUR_KEY" }
    }
  }
}
```

`FILEXFLOW_API_KEY` is optional. Claude Code: `claude mcp add filexflow -- npx -y filexflow-mcp`.

## Tools

| Tool | What it does |
| --- | --- |
| `convert_file` | Converts one or more files (`file_path` / `file_paths` locally, `file_url` / `file_urls` / `file_base64` remotely) with a `conversion` id and optional `options`. Waits for the result; text results (`pdf_to_text`, `image_to_text`, `pdf_to_csv`) are also returned inline. |
| `get_conversion_result` | Checks a long conversion that was still running and returns the result. |
| `list_conversions` | Lists every conversion id, accepted file types, output, options and whether it is free. |
| `get_account` | Free uses left today, or the credit balance of your API key. |

## Example prompts

- "Convert ~/Documents/contract.pdf to Word."
- "Compress this PDF so I can attach it to an email."
- "Turn these 3 bank statements into one Excel sheet." (API key)
- "Extract the text of this scanned PDF." (API key)
- "Check if this essay was written by AI and give me the report." (API key)

## Conversion ids

Free: `pdf_to_word`, `word_to_pdf`, `excel_to_pdf`, `ppt_to_pdf`, `jpg_to_pdf`, `png_to_pdf`, `jpg_to_png`, `png_to_jpg`, `compress_pdf`, `split_pdf`, `pdf_to_images`, `image_to_excel`.

With an API key: `merge_pdfs`, `pdf_to_excel_document`, `image_to_excel_document`, `image_to_excel_contacts`, `bank_statement_to_excel`, `invoice_to_excel`, `pdf_to_csv`, `heic_to_pdf`, `heic_to_jpg`, `redact_pdf`, `unlock_pdf`, `pdf_to_pdfa`, `detect_ai`, `detect_modified`, `pdf_to_excel`, `pdf_to_ppt`, `pdf_to_text`, `image_to_text`, `pdf_to_word_ocr`, `image_to_word_ocr`, `pdf_to_searchable_pdf`, `image_to_searchable_pdf`.

## Privacy and terms

Only the files you ask to convert are sent to FilexFlow, over HTTPS. They are deleted after about 30 minutes. Use is subject to the FilexFlow API terms: <https://filexflow.com/developers/#terms>.

## License

MIT
