import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { request, type Server } from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { AppBuilderService } from "../src/services/appBuilderService.js";
import { fakeContext } from "./fakeAB.js";

const TOKEN = "test-token";

describe("HTTP app", () => {
   let server: Server;
   let base: string;

   before(async () => {
      const config = loadConfig({ MCP_SERVER_TOKEN: TOKEN });
      const app = createApp(config, new AppBuilderService(fakeContext, 100));
      server = app.listen(0, "127.0.0.1");
      await new Promise((r) => server.once("listening", r));
      base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
   });

   after(() => server.close());

   it("answers /health", async () => {
      const res = await fetch(`${base}/health`);
      assert.equal(res.status, 200);
   });

   it("refuses MCP calls without the token", async () => {
      const res = await fetch(`${base}/mcp`, { method: "POST", body: "{}" });
      assert.equal(res.status, 401);
   });

   it("refuses a disallowed Host header", async () => {
      // fetch() drops a custom Host header, so use node:http.
      const status = await new Promise<number | undefined>((resolve, reject) => {
         request(`${base}/health`, { headers: { Host: "evil.example" } }, (res) => {
            res.resume();
            resolve(res.statusCode);
         })
            .on("error", reject)
            .end();
      });
      assert.equal(status, 403);
   });

   it("serves tools to an MCP client", async () => {
      const client = new Client({ name: "test", version: "0.0.0" });
      await client.connect(
         new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
            requestInit: { headers: { Authorization: `Bearer ${TOKEN}` } },
         }),
      );
      const { tools } = await client.listTools();
      assert.ok(tools.some((t) => t.name === "applicationList"));

      const res = await client.callTool({ name: "objectGet", arguments: { objectID: "obj-contacts" } });
      const text = (res.content as { type: string; text: string }[])[0].text;
      assert.equal(JSON.parse(text).primaryKey, "uuid");

      const missing = await client.callTool({ name: "objectGet", arguments: { objectID: "nope" } });
      assert.equal(missing.isError, true);
      await client.close();
   });
});
