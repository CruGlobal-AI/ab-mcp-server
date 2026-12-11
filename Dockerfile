##
## ghcr.io/cruglobal-ai/ab-mcp-server:master
##
## (AppBuilder) A service to expose our AppBuilder capabilities as an MCP server.
##
## $ docker build -t ghcr.io/cruglobal-ai/ab-mcp-server:master .
##

ARG BRANCH=master

FROM ghcr.io/cruglobal-ai/service-cli:${BRANCH}

LABEL org.opencontainers.image.title="AppBuilder MCP Server" \
   org.opencontainers.image.description="Exposes AppBuilder definitions and data as an MCP server" \
   org.opencontainers.image.licenses="MIT"

COPY . /app

WORKDIR /app

# .npmrc keeps dependency install scripts off. Dev deps are needed for the tsc build, then pruned.
RUN npm ci --ignore-scripts \
   && npm run build \
   && npm prune --omit=dev --ignore-scripts \
   && npm cache clean --force

WORKDIR /app/AppBuilder

RUN npm ci --ignore-scripts && npm cache clean --force

WORKDIR /app

RUN chown -R node:node /app
USER node

EXPOSE 3333

CMD [ "node", "dist/server.js" ]
