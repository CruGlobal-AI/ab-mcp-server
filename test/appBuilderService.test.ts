import assert from "node:assert/strict";
import {
   AppBuilderService,
   ForbiddenError,
   isSystemObject,
   NotFoundError,
} from "../src/services/appBuilderService.js";
import { calls, fakeContext } from "./fakeAB.js";

describe("AppBuilderService", () => {
   const ab = new AppBuilderService(fakeContext, 100);

   it("lists and searches applications", async () => {
      assert.equal((await ab.applicationList()).length, 1);
      assert.equal((await ab.applicationList("cr")).length, 1);
      assert.equal((await ab.applicationList("zzz")).length, 0);
   });

   it("gets an application with objects, pages and datacollections", async () => {
      const app = await ab.applicationGet("app-crm");
      assert.equal(app.objects[0].id, "obj-contacts");
      assert.equal(app.pages[0].id, "page-1");
      assert.equal(app.datacollections[0].datasourceID, "obj-contacts");
   });

   it("throws NotFoundError for unknown ids", async () => {
      await assert.rejects(ab.applicationGet("nope"), NotFoundError);
      await assert.rejects(ab.objectGet("nope"), NotFoundError);
      await assert.rejects(ab.viewList("app-crm", "nope"), NotFoundError);
   });

   it("lists views on a page", async () => {
      assert.deepEqual(
         (await ab.viewList("app-crm", "page-1")).map((v) => v.key),
         ["grid"],
      );
   });

   it("hides system objects by default", async () => {
      assert.deepEqual((await ab.objectList()).map((o) => o.id), ["obj-contacts"]);
      assert.equal((await ab.objectList(undefined, true)).length, 2);
   });

   it("returns object fields and PK", async () => {
      const obj = await ab.objectGet("obj-contacts");
      assert.equal(obj.primaryKey, "uuid");
      assert.deepEqual(obj.fields.map((f) => f.columnName), ["name", "age"]);
   });

   it("caps row queries at maxRows and passes user defaults", async () => {
      calls.findAll.length = 0;
      const res = await ab.objectRowsFind("obj-contacts", { limit: 5000 });
      assert.equal(res.limit, 100);
      const [cond, defaults] = calls.findAll[0] as [Record<string, unknown>, Record<string, unknown>];
      assert.equal(cond.limit, 100);
      assert.equal(defaults.username, "mcp_server");
   });

   it("refuses row reads on system objects", async () => {
      await assert.rejects(ab.objectRowsFind("obj-user"), ForbiddenError);
   });

   it("treats every isSystemObject spelling and known secret tables as system", () => {
      for (const v of [true, 1, "1", "true"]) {
         assert.equal(isSystemObject({ id: "x", isSystemObject: v as boolean }), true);
      }
      for (const v of [false, 0, "0", "false", undefined]) {
         assert.equal(isSystemObject({ id: "x", isSystemObject: v as boolean }), false);
      }
      assert.equal(isSystemObject({ id: "08826ac7-4b33-4745-a3d7-f7831ca4ff59" }), true);
      assert.equal(isSystemObject({ id: "x", tableName: "SITE_ROWLOG" }), true);
      assert.equal(isSystemObject({ id: "x", tableName: "AB_Contacts" }), false);
   });
});
