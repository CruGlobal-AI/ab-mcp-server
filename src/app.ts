import express, { type Express, type Request, type Response } from "express";
import { hostHeaderValidation } from "@modelcontextprotocol/sdk/server/middleware/hostHeaderValidation.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { bearerAuth } from "./auth.js";
import type { Config } from "./config.js";
import { buildMcpServer, SERVER_NAME, SERVER_VERSION } from "./mcp.js";
import type { AppBuilderService } from "./services/appBuilderService.js";

function methodNotAllowed(_req: Request, res: Response) {
   res.status(405).set("Allow", "POST").json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed (stateless server: POST only)" },
      id: null,
   });
}

/**
 * HTTP app. Stateless Streamable HTTP: every POST gets a fresh McpServer + transport, so there
 * is no session state to share between replicas.
 */
export function createApp(config: Config, ab: AppBuilderService): Express {
   const app = express();
   app.disable("x-powered-by");
   if (config.allowedHosts.length) app.use(hostHeaderValidation(config.allowedHosts));

   app.get("/health", (_req, res) => {
      res.json({ status: "ok", name: SERVER_NAME, version: SERVER_VERSION });
   });

   const mcp = express.Router();
   if (config.mcpAllowedHosts.length) mcp.use(hostHeaderValidation(config.mcpAllowedHosts));
   mcp.use(bearerAuth(config.token));
   mcp.use(express.json({ limit: config.mcpJsonLimit }));

   mcp.post("/", async (req, res) => {
      const server = buildMcpServer(ab);
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on("close", () => {
         void transport.close();
         void server.close();
      });
      try {
         await server.connect(transport);
         await transport.handleRequest(req, res, req.body);
      } catch (err) {
         console.error("[mcp_server] request failed:", err);
         if (!res.headersSent) {
            res.status(500).json({
               jsonrpc: "2.0",
               error: { code: -32603, message: "Internal server error" },
               id: null,
            });
         }
      }
   });
   mcp.get("/", methodNotAllowed);
   mcp.delete("/", methodNotAllowed);

   app.use(config.mcpPath, mcp);
   // Body limit for any non-MCP route added below this line. The MCP route has its own.
   app.use(express.json({ limit: config.jsonLimit }));
   return app;
}
