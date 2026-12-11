import type { ABController, ABFactory, ABRequest } from "./abTypes.js";
import type { Config } from "./config.js";

/** Gives the MCP tools a tenant-scoped ABFactory and request. Tests swap in a fake. */
export interface ABContext {
   factory(): Promise<ABFactory>;
   request(): ABRequest;
}

interface Bootstrap {
   init(req: ABRequest): Promise<ABFactory>;
}

/**
 * Real context: starts an ab-utils controller (DB + cote/redis wiring, like every other AB
 * service) and builds the tenant's ABFactory with AppBuilder/ABBootstrap.js. ABBootstrap caches
 * the factory per tenant and reloads it on definition.* events.
 */
export async function createABContext(config: Config): Promise<ABContext> {
   const { default: AB } = await import("@digiserve/ab-utils");
   // Loaded at runtime from the submodule (../AppBuilder from both src/ and dist/), so the
   // TypeScript build does not compile or type check the platform code.
   const bootstrapURL = new URL("../AppBuilder/ABBootstrap.js", import.meta.url).href;
   const { default: ABBootstrap } = (await import(bootstrapURL)) as { default: Bootstrap };

   const controller: ABController = AB.controller("mcp_server");
   controller.waitForDB = true;
   const ready = new Promise<void>((resolve) => {
      controller.afterStartup((_req, cb) => {
         resolve();
         cb();
      });
   });
   controller.init();
   await ready;

   const request = () =>
      controller.requestObj({
         jobID: `mcp_server.${Date.now()}`,
         tenantID: config.tenantID,
         user: { username: config.username, languageCode: config.languageCode },
      });

   return {
      request,
      factory: () => ABBootstrap.init(request()),
   };
}
