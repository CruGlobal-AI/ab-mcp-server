# ab-mcp-server

(AppBuilder) A service to expose our AppBuilder capabilities as an
[MCP](https://modelcontextprotocol.io) server.

It runs as the `mcp_server` service in the AppBuilder stack, loads one tenant's definitions with
`appbuilder_platform_service`, and serves read-only tools over Streamable HTTP.

## Tools

| Tool | Does |
| ---- | ---- |
| `applicationList` | List applications (optional `search`). |
| `applicationGet` | One application with its objects, root pages and datacollections. |
| `applicationPageList` | Pages of an application (`deep` includes sub pages). |
| `viewList` | Views (widgets) on a page. |
| `objectList` | Data objects. System objects hidden unless `includeSystem`. |
| `objectGet` | One object with primary key and fields. |
| `datacollectionList` | Datacollections, for one app or all. |
| `objectRowsFind` | Rows from an object's table, with an AppBuilder `where` filter. |

## Settings

| Env | Default | |
| --- | ------- | - |
| `MCP_SERVER_PORT` | `3333` | |
| `MCP_SERVER_HOST` | `0.0.0.0` | Bind address. |
| `MCP_SERVER_ALLOWED_HOSTS` | `localhost,127.0.0.1,[::1],mcp_server` | Host header allow-list, all routes. |
| `MCP_SERVER_JSON_LIMIT` | `1mb` | Body limit, non-MCP routes. |
| `MCP_SERVER_MCP_PATH` | `/mcp` | |
| `MCP_SERVER_MCP_ALLOWED_HOSTS` | same as above | Host header allow-list, MCP route. |
| `MCP_SERVER_MCP_JSON_LIMIT` | `1mb` | Body limit, MCP route. |
| `MCP_SERVER_TOKEN` | (none) | **Required.** Clients send `Authorization: Bearer <token>`. |
| `MCP_SERVER_TENANT` | `admin` | Tenant the tools read. |
| `MCP_SERVER_USERNAME` | `mcp_server` | Username used for row queries. |
| `MCP_SERVER_MAX_ROWS` | `200` | Cap for `objectRowsFind`. |
| `MYSQL_*`, `COTE_DISCOVERY_REDIS_HOST` | | Same as other AB services. |

Rows are read as `MCP_SERVER_USERNAME`, not as the person using the MCP client, so anyone with
the token can read any table in the tenant. Treat the token like a DB password.

## Develop

```sh
npm run setup      # npm ci + AppBuilder submodule deps, install scripts off
npm run build      # -> dist/server.js
npm test           # no stack needed
npm run lint
```

In the dev stack the service bind-mounts this repo at `/app` and runs `node dist/server.js`, so
rebuild with `npm run build` and restart the service.

Try it with the MCP Inspector:

```sh
npx @modelcontextprotocol/inspector
# Transport: Streamable HTTP, URL: http://localhost:3333/mcp,
# header Authorization: Bearer <MCP_SERVER_TOKEN>
```
