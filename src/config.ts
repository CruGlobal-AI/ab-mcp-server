// Settings come from the environment. Names and defaults match the mcp_server block in
// CruGlobal-AI/ab-cli templates/setup/docker-compose.yml and templates/setup/.env.

export interface Config {
   port: number;
   host: string;
   /** Host header allow-list for every route. Empty list = no check. */
   allowedHosts: string[];
   jsonLimit: string;
   mcpPath: string;
   /** Host header allow-list for the MCP route only. Empty list = no check. */
   mcpAllowedHosts: string[];
   mcpJsonLimit: string;
   /** Shared secret clients send as `Authorization: Bearer <token>`. */
   token: string;
   /** AppBuilder tenant the MCP tools read from. */
   tenantID: string;
   /** AppBuilder username used for row queries (scopes, created_by filters). */
   username: string;
   languageCode: string;
   /** Hard cap on rows returned by objectRowsFind. */
   maxRows: number;
}

type Env = Record<string, string | undefined>;

function list(value: string | undefined, fallback: string): string[] {
   return (value ?? fallback)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
}

function int(value: string | undefined, fallback: number): number {
   const n = Number.parseInt(value ?? "", 10);
   return Number.isFinite(n) && n > 0 ? n : fallback;
}

const LOCAL_HOSTS = "localhost,127.0.0.1,[::1]";

export function loadConfig(env: Env = process.env): Config {
   const mcpPath = env.MCP_SERVER_MCP_PATH || "/mcp";
   return {
      port: int(env.MCP_SERVER_PORT, 3333),
      host: env.MCP_SERVER_HOST || "0.0.0.0",
      // Inside the stack other services reach us as "mcp_server", so allow that by default.
      allowedHosts: list(env.MCP_SERVER_ALLOWED_HOSTS, `${LOCAL_HOSTS},mcp_server`),
      jsonLimit: env.MCP_SERVER_JSON_LIMIT || "1mb",
      mcpPath: mcpPath.startsWith("/") ? mcpPath : `/${mcpPath}`,
      mcpAllowedHosts: list(env.MCP_SERVER_MCP_ALLOWED_HOSTS, `${LOCAL_HOSTS},mcp_server`),
      mcpJsonLimit: env.MCP_SERVER_MCP_JSON_LIMIT || "1mb",
      token: env.MCP_SERVER_TOKEN || "",
      tenantID: env.MCP_SERVER_TENANT || "admin",
      username: env.MCP_SERVER_USERNAME || "mcp_server",
      languageCode: env.MCP_SERVER_LANGUAGE || "en",
      maxRows: int(env.MCP_SERVER_MAX_ROWS, 200),
   };
}
