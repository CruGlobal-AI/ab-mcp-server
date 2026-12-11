import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { AppBuilderService } from "./services/appBuilderService.js";
import { registerReadTools } from "./tools/read.js";

export const SERVER_NAME = "ab-mcp-server";
export const SERVER_VERSION = "0.1.0";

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
