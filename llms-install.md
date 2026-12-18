# Installing the FilexFlow MCP server

FilexFlow converts, compresses and OCRs files (PDF, Word, Excel, PowerPoint, images) and extracts bank statements, invoices and contacts to Excel.

## Option A: local server (recommended for Cline)

Add this to the MCP settings file:

```json
{
  "mcpServers": {
    "filexflow": {
      "command": "npx",
      "args": ["-y", "filexflow-mcp"],
      "env": {
        "FILEXFLOW_API_KEY": ""
      }
    }
  }
}
```

- Node.js 18 or newer is required. The package has no dependencies.
- `FILEXFLOW_API_KEY` is optional. Leave it empty to use the 12 free conversions (daily limit per user). For paid conversions, create a key at https://filexflow.com/developers/#api-keys and paste it there.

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

Call the `list_conversions` tool. It should return the list of available conversions without needing a key.
