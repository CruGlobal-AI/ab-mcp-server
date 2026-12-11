# AGENTS.md

Notes for AI coding agents working in `ab-mcp-server`.

- Part of the **CruGlobal-AI** AppBuilder stack. Start from `CruGlobal-AI/ab_runtime` and
  `CruGlobal-AI/ab-cli` for the big picture. This repo is our own build of the `mcp_server`
  service. The upstream one (`digiserve/ab-mcp-server`) is private, so nothing here is copied from it.
- Use `CruGlobal-AI/*` repos and `ghcr.io/cruglobal-ai/*` images. Never point at upstream orgs or
  Docker Hub `digiserve/*`.
- `.npmrc` sets `ignore-scripts=true`. Never turn it off. Install with `npm run setup`.
- Before you finish, run `npm run lint`, `npm run build` and `npm test`.

## Layout

| Path | What |
| ---- | ---- |
| `src/server.ts` | Entry point (`dist/server.js` after `npm run build`). |
| `src/app.ts` | Express app: `/health`, and the MCP route (stateless Streamable HTTP, POST only). |
| `src/config.ts` | All env vars and defaults. Keep in sync with ab-cli `templates/setup/.env`. |
| `src/auth.ts` | `Authorization: Bearer $MCP_SERVER_TOKEN`. No token set = every MCP call gets 401. |
| `src/abContext.ts` | ab-utils controller + `AppBuilder/ABBootstrap.js` → tenant `ABFactory`. |
| `src/services/appBuilderService.ts` | Queries over the factory. Returns plain JSON. |
| `src/tools/*.ts` | MCP tool registration (zod input schemas). |
| `AppBuilder/` | Submodule: `CruGlobal-AI/appbuilder_platform_service`. Loaded at runtime, not compiled. |
| `test/` | Mocha + tsx. `test/fakeAB.ts` is a fake factory, so tests need no DB or stack. |

## Rules

- Tools are read-only for now. Do not add tools that create objects or fields until they go through
  the same path as the designer (definition_manager + table migrations). Saving a definition alone
  leaves an object with no table.
- `src/abTypes.ts` is a narrow copy of the platform types. Add only what a tool uses. The full
  types are in `AppBuilder/types/appBuilderPlatform.d.ts`.
- Tool names follow upstream hints (`viewList`, `applicationPageList`): camelCase, noun then verb.
- Log with `console.error` / `console.log` freely. This is HTTP, not stdio MCP.
