import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
   it("uses the compose defaults", () => {
      const c = loadConfig({});
      assert.equal(c.port, 3333);
      assert.equal(c.host, "0.0.0.0");
      assert.equal(c.mcpPath, "/mcp");
      assert.deepEqual(c.mcpAllowedHosts, ["localhost", "127.0.0.1", "[::1]", "mcp_server"]);
      assert.equal(c.token, "");
      assert.equal(c.tenantID, "admin");
   });

   it("reads env overrides", () => {
      const c = loadConfig({
         MCP_SERVER_PORT: "4000",
         MCP_SERVER_MCP_PATH: "ab",
         MCP_SERVER_MCP_ALLOWED_HOSTS: "a.example, b.example",
         MCP_SERVER_MAX_ROWS: "nope",
      });
      assert.equal(c.port, 4000);
      assert.equal(c.mcpPath, "/ab");
      assert.deepEqual(c.mcpAllowedHosts, ["a.example", "b.example"]);
      assert.equal(c.maxRows, 200);
   });
});
