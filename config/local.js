/*
 * mcp_server
 * Loaded by @digiserve/ab-utils (config/local.js in the working dir) for DB settings.
 */
import AB from "@digiserve/ab-utils";
const env = AB.defaults.env;

export default {
   mcp_server: {
      enable: env("MCP_SERVER_ENABLE", true),
   },

   /**
    * datastores:
    * Sails style DB connection settings (MYSQL_* env vars).
    */
   datastores: AB.defaults.datastores(),
};
