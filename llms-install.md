# Installing the FilexFlow MCP server

FilexFlow gives AI agents 34 tools for files, images and video: OCR of scanned documents, bank statements and invoices to Excel, document checks, character and project memory, short videos and subtitles, visa photos and file conversions.

## Option A: local server (recommended for Cline)

Add this to the MCP settings file:

```json
{
  "mcpServers": {
    "filexflow": {
      "command": "npx",
      "args": ["-y", "filexflow-mcp"]
    }
  }
}
```

- Node.js 18 or newer is required. The package has no dependencies and needs no key.
- Paid tools have free uses. After that the answer brings a link to buy a FilexFlow credit pack once (200 credits for US$12, 500 for US$20, 1,500 for US$40; valid 365 days, no subscription). The payment creates an agent pass (`fxp_` key) that the server saves in `~/.config/filexflow/agent-pass.json` and uses automatically.
- Optional: `"env": { "FILEXFLOW_API_KEY": "fxp_... or fxk_..." }`.

## Option B: remote server (no install)

```json
{
  "mcpServers": {
    "filexflow": {
      "url": "https://filexflow.com/mcp/"
    }
  }
}
```

The trailing slash in the URL is required.

## Check that it works

Call the `get_account` tool. It should answer with the free uses left, without needing a key.
