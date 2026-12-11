//
// mcp_server
// (AppBuilder) A service to expose our AppBuilder capabilities as an MCP server.
//
import { createABContext } from "./abContext.js";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { AppBuilderService } from "./services/appBuilderService.js";

async function main() {
   const config = loadConfig();
   if (!config.token) {
      console.warn("[mcp_server] MCP_SERVER_TOKEN is not set: every MCP request will get 401.");
   }

   const ctx = await createABContext(config);
   const ab = new AppBuilderService(ctx, config.maxRows);
   const app = createApp(config, ab);

   app.listen(config.port, config.host, () => {
      console.log(
         `[mcp_server] listening on http://${config.host}:${config.port}${config.mcpPath} ` +
            `(tenant ${config.tenantID})`,
      );
   });
}

main().catch((err) => {
   console.error("[mcp_server] failed to start:", err);
   process.exit(1);
});
