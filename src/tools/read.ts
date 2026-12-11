import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import {
   type AppBuilderService,
   ForbiddenError,
   NotFoundError,
} from "../services/appBuilderService.js";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };

async function run(fn: () => Promise<unknown>): Promise<CallToolResult> {
   try {
      const data = await fn();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
   } catch (err) {
      // Not-found and forbidden are normal answers for the model. Anything else is logged,
      // and the client gets a short message without internals.
      const expected = err instanceof NotFoundError || err instanceof ForbiddenError;
      if (!expected) console.error("[mcp_server] tool error:", err);
      const message = expected ? (err as Error).message : "Internal error running tool";
      return { isError: true, content: [{ type: "text", text: message }] };
   }
}

const id = (what: string) => z.string().min(1).describe(`${what} id (uuid)`);

// AppBuilder filter conditions (see AppBuilder/types/filterConditions.d.ts). One level of
// nested groups keeps the JSON Schema flat, which more MCP clients handle.
const filterValue = z.union([
   z.string(),
   z.number(),
   z.boolean(),
   z.null(),
   z.array(z.union([z.string(), z.number()])),
]);
const filterRule = z.object({
   key: z.string().describe("Field id, or a column name"),
   rule: z.string().describe('Operator, eg "equals", "contains", "less", "is_empty"'),
   value: filterValue.optional(),
});
const filterGroup = z.object({
   glue: z.enum(["and", "or"]),
   rules: z.array(filterRule),
});
const where = z.object({
   glue: z.enum(["and", "or"]),
   rules: z.array(z.union([filterRule, filterGroup])),
});

export function registerReadTools(server: McpServer, ab: AppBuilderService): void {
   server.registerTool(
      "applicationList",
      {
         title: "List applications",
         description: "List AppBuilder applications. Optional case-insensitive search on label/name.",
         inputSchema: { search: z.string().optional() },
         annotations: READ_ONLY,
      },
      ({ search }) => run(() => ab.applicationList(search)),
   );

   server.registerTool(
      "applicationGet",
      {
         title: "Get application",
         description: "One application with its objects, root pages and datacollections.",
         inputSchema: { applicationID: id("Application") },
         annotations: READ_ONLY,
      },
      ({ applicationID }) => run(() => ab.applicationGet(applicationID)),
   );

   server.registerTool(
      "applicationPageList",
      {
         title: "List application pages",
         description: "Pages of an application. deep=true (default) includes sub pages.",
         inputSchema: { applicationID: id("Application"), deep: z.boolean().optional() },
         annotations: READ_ONLY,
      },
      ({ applicationID, deep }) => run(() => ab.applicationPageList(applicationID, deep ?? true)),
   );

   server.registerTool(
      "viewList",
      {
         title: "List page views",
         description: "Views (widgets) on a page. deep=true includes nested views.",
         inputSchema: {
            applicationID: id("Application"),
            pageID: id("Page"),
            deep: z.boolean().optional(),
         },
         annotations: READ_ONLY,
      },
      ({ applicationID, pageID, deep }) =>
         run(() => ab.viewList(applicationID, pageID, deep ?? false)),
   );

   server.registerTool(
      "objectList",
      {
         title: "List objects",
         description: "List data objects (tables). System objects are hidden unless includeSystem=true.",
         inputSchema: { search: z.string().optional(), includeSystem: z.boolean().optional() },
         annotations: READ_ONLY,
      },
      ({ search, includeSystem }) => run(() => ab.objectList(search, includeSystem ?? false)),
   );

   server.registerTool(
      "objectGet",
      {
         title: "Get object",
         description: "One object with its primary key and fields (key = field type, columnName, settings).",
         inputSchema: { objectID: id("Object") },
         annotations: READ_ONLY,
      },
      ({ objectID }) => run(() => ab.objectGet(objectID)),
   );

   server.registerTool(
      "datacollectionList",
      {
         title: "List datacollections",
         description: "Datacollections for one application, or all of them when applicationID is left out.",
         inputSchema: { applicationID: id("Application").optional() },
         annotations: READ_ONLY,
      },
      ({ applicationID }) => run(() => ab.datacollectionList(applicationID)),
   );

   server.registerTool(
      "objectRowsFind",
      {
         title: "Find object rows",
         description:
            "Read rows from an object's table (not system objects). where uses the AppBuilder filter format: " +
            '{"glue":"and","rules":[{"key":"<field id>","rule":"equals","value":"x"}]}. ' +
            "limit defaults to 50 and is capped by the server.",
         inputSchema: {
            objectID: id("Object"),
            where: where.optional(),
            limit: z.number().int().positive().optional(),
            offset: z.number().int().nonnegative().optional(),
         },
         annotations: READ_ONLY,
      },
      ({ objectID, where, limit, offset }) =>
         run(() => ab.objectRowsFind(objectID, { where, limit, offset })),
   );
}
