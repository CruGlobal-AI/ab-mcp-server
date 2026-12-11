import { createHash, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

function digest(value: string): Buffer {
   return createHash("sha256").update(value).digest();
}

/**
 * Require `Authorization: Bearer <token>`. With no token configured every request is refused,
 * so a missing setting never leaves the server open.
 */
export function bearerAuth(token: string) {
   const expected = token ? digest(token) : null;
   return (req: Request, res: Response, next: NextFunction) => {
      const header = req.headers.authorization ?? "";
      const match = /^Bearer\s+(.+)$/i.exec(header);
      // Compare fixed-length digests so the check takes the same time for any input.
      if (expected && match && timingSafeEqual(digest(match[1].trim()), expected)) {
         next();
         return;
      }
      res.status(401)
         .set("WWW-Authenticate", 'Bearer realm="ab-mcp-server"')
         .json({
            jsonrpc: "2.0",
            error: {
               code: -32001,
               message: expected ? "Unauthorized" : "MCP_SERVER_TOKEN is not set on the server",
            },
            id: null,
         });
   };
}
