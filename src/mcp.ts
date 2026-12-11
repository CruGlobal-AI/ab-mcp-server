import { createRequire } from "node:module";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AppBuilderService } from "./services/appBuilderService.js";
import { registerReadTools } from "./tools/read.js";

export const SERVER_NAME = "ab-mcp-server";
// Bumped by the release workflow, so read it instead of hardcoding it.
export const SERVER_VERSION: string = createRequire(import.meta.url)("../package.json").version;

export function buildMcpServer(ab: AppBuilderService): McpServer {
   const server = new McpServer(
      { name: SERVER_NAME, version: SERVER_VERSION },
      {
         instructions:
            "Read-only access to one AppBuilder tenant: applications, pages, views, " +
            "objects (tables), fields, datacollections and table rows.",
      },
   );
   registerReadTools(server, ab);
   return server;
}
