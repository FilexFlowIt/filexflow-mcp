# FilexFlow MCP server (stdio). No dependencies and no configuration needed:
# without FILEXFLOW_API_KEY it runs free + pay per use (one-click pay links, agent pass).
FROM node:22-alpine
WORKDIR /app
COPY package.json index.js README.md LICENSE ./
ENV NODE_ENV=production
CMD ["node", "index.js"]
