import type {
   ABApplication,
   ABDatacollection,
   ABField,
   ABObject,
   ABView,
} from "../abTypes.js";
import type { ABContext } from "../abContext.js";

export class NotFoundError extends Error {}

export interface ApplicationSummary {
   id: string;
   name?: string;
   label?: string;
   appType?: string;
}

export interface ObjectSummary {
   id: string;
   name?: string;
   label?: string;
   tableName?: string;
   isExternal: boolean;
   isSystemObject: boolean;
}

export interface FieldSummary {
   id: string;
   key?: string;
   label?: string;
   columnName?: string;
   settings?: Record<string, unknown>;
}

export interface ViewSummary {
   id: string;
   key: string;
   name?: string;
   label?: string;
}

export interface DatacollectionSummary {
   id: string;
   name?: string;
   label?: string;
   datasourceID?: string;
}

const all = () => true;

/**
 * Tables that hold secrets (password hashes, API tokens, keys) or access rules. Row reads are
 * always refused for these, even if the object is not flagged as a system object.
 * IDs from appbuilder_class_core ABFactoryCore (objectUser, objectToken, objectKey, ...).
 */
export const SENSITIVE_OBJECT_IDS = new Set([
   "228e3d91-5e42-49ec-b37c-59323ae433a1", // SITE_USER
   "08826ac7-4b33-4745-a3d7-f7831ca4ff59", // SITE_TOKEN
   "d734fe8c-b615-446c-8a5f-793ddece19f9", // SITE_KEY
   "af10e37c-9b3a-4dc6-a52a-85d52320b659", // SITE_SCOPE
   "c33692f3-26b7-4af3-a02e-139fb519296d", // SITE_ROLE
   "db5b3b26-5300-4c92-bc73-8ce4f4696992", // SITE_SECRET
]);

/**
 * System objects: flagged ones (isSystemObject arrives as true, "true", 1 or "1"), the secret
 * tables above, and any SITE_* table. Some SITE_* tables are not flagged (SITE_ROWLOG keeps
 * copies of changed rows from every table, SITE_FILE, SITE_PROCESS_INSTANCE).
 */
export function isSystemObject(
   o: Pick<ABObject, "id" | "isSystemObject"> & { tableName?: string },
): boolean {
   const v = o.isSystemObject as unknown;
   const flagged = v === true || v === 1 || v === "1" || v === "true";
   const siteTable = /^site_/i.test(o.tableName ?? "");
   return flagged || siteTable || SENSITIVE_OBJECT_IDS.has(o.id);
}

export class ForbiddenError extends Error {}

function appSummary(a: ABApplication): ApplicationSummary {
   return { id: a.id, name: a.name, label: a.label, appType: a.appType };
}

function objSummary(o: ABObject): ObjectSummary {
   return {
      id: o.id,
      name: o.name,
      label: o.label,
      tableName: o.tableName,
      isExternal: Boolean(Number(o.isExternal ?? 0)),
      isSystemObject: isSystemObject(o),
   };
}

function fieldSummary(f: ABField): FieldSummary {
   return {
      id: f.id,
      key: f.key,
      label: f.label,
      columnName: f.columnName,
      settings: f.settings,
   };
}

function viewSummary(v: ABView): ViewSummary {
   return { id: v.id, key: v.key, name: v.name, label: v.label };
}

function dcSummary(dc: ABDatacollection): DatacollectionSummary {
   return { id: dc.id, name: dc.name, label: dc.label, datasourceID: dc.settings?.datasourceID };
}

function matches(text: string | undefined, search?: string): boolean {
   if (!search) return true;
   return (text ?? "").toLowerCase().includes(search.toLowerCase());
}

/** Read-only queries over one tenant's AppBuilder definitions and data. */
export class AppBuilderService {
   constructor(
      private readonly ctx: ABContext,
      private readonly maxRows: number,
   ) {}

   private async app(id: string): Promise<ABApplication> {
      const app = (await this.ctx.factory()).applicationByID(id);
      if (!app) throw new NotFoundError(`No application with id ${id}`);
      return app;
   }

   private async object(id: string): Promise<ABObject> {
      const obj = (await this.ctx.factory()).objectByID(id);
      if (!obj) throw new NotFoundError(`No object with id ${id}`);
      return obj;
   }

   async applicationList(search?: string): Promise<ApplicationSummary[]> {
      const factory = await this.ctx.factory();
      return factory
         .applications()
         .filter((a) => matches(a.label, search) || matches(a.name, search))
         .map(appSummary);
   }

   async applicationGet(id: string) {
      const app = await this.app(id);
      return {
         ...appSummary(app),
         objects: app.objectsIncluded(all).map(objSummary),
         pages: app.pages(all, false).map(viewSummary),
         datacollections: (app.datacollectionsIncluded?.(all) ?? []).map(dcSummary),
      };
   }

   async applicationPageList(appID: string, deep = true): Promise<ViewSummary[]> {
      return (await this.app(appID)).pages(all, deep).map(viewSummary);
   }

   /** Child views (widgets) of one page. */
   async viewList(appID: string, pageID: string, deep = false): Promise<ViewSummary[]> {
      const page = (await this.app(appID)).pageByID(pageID, true);
      if (!page) throw new NotFoundError(`No page ${pageID} in application ${appID}`);
      return (page.views?.(all, deep) ?? []).map(viewSummary);
   }

   async objectList(search?: string, includeSystem = false): Promise<ObjectSummary[]> {
      const factory = await this.ctx.factory();
      return factory
         .objects()
         .map(objSummary)
         .filter((o) => includeSystem || !o.isSystemObject)
         .filter((o) => matches(o.label, search) || matches(o.name, search));
   }

   async objectGet(id: string) {
      const obj = await this.object(id);
      return { ...objSummary(obj), primaryKey: obj.PK(), fields: obj.fields(all).map(fieldSummary) };
   }

   async datacollectionList(appID?: string): Promise<DatacollectionSummary[]> {
      if (appID) {
         return ((await this.app(appID)).datacollectionsIncluded?.(all) ?? []).map(dcSummary);
      }
      return (await this.ctx.factory()).datacollections().map(dcSummary);
   }

   /**
    * Rows from one object's table. `where` uses the AppBuilder filter format
    * ({ glue: "and", rules: [{ key: <field id>, rule: "equals", value }] }).
    */
   async objectRowsFind(
      objectID: string,
      opts: { where?: Record<string, unknown>; limit?: number; offset?: number } = {},
   ) {
      const obj = await this.object(objectID);
      if (isSystemObject(obj)) {
         throw new ForbiddenError(`Rows of system object ${obj.label ?? obj.id} can not be read`);
      }
      const req = this.ctx.request();
      const limit = Math.min(Math.max(opts.limit ?? 50, 1), this.maxRows);
      const cond: Record<string, unknown> = {
         where: opts.where ?? { glue: "and", rules: [] },
         limit,
         offset: Math.max(opts.offset ?? 0, 0),
         populate: false,
      };
      const rows = await req.retry(() => obj.model().findAll(cond, req.userDefaults(), req));
      return { objectID, limit, offset: cond.offset, rows };
   }
}
