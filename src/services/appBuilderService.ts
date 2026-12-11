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
      isSystemObject: o.isSystemObject === true || o.isSystemObject === "true",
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
