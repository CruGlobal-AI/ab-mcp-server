// Minimal shapes of the AppBuilder runtime (appbuilder_platform_service) that this server uses.
// The full declarations live in AppBuilder/types/appBuilderPlatform.d.ts. We keep our own narrow
// copy so the build does not depend on the submodule, and so tests can pass simple fakes.

export interface ABRequest {
   tenantID(): string;
   log(...args: unknown[]): void;
   userDefaults(): Record<string, unknown>;
   retry<T>(fn: () => Promise<T>): Promise<T>;
}

export interface ABController {
   waitForDB: boolean;
   init(): void;
   afterStartup(fn: (req: ABRequest, cb: (err?: unknown) => void) => void): void;
   requestObj(options: Record<string, unknown>): ABRequest;
}

export interface ABField {
   id: string;
   key?: string;
   label?: string;
   columnName?: string;
   settings?: Record<string, unknown>;
}

export interface ABModel {
   findAll(cond: Record<string, unknown>, condDefaults: unknown, req: unknown): Promise<unknown>;
   findCount?(cond: Record<string, unknown>, condDefaults: unknown, req: unknown): Promise<unknown>;
}

export interface ABObject {
   id: string;
   name?: string;
   label?: string;
   tableName?: string;
   isExternal?: number | boolean;
   isImported?: number | boolean;
   isSystemObject?: boolean | string | number;
   PK(): string;
   fields(filter?: (f: ABField) => boolean): ABField[];
   model(): ABModel;
}

export interface ABView {
   id: string;
   key: string;
   name?: string;
   label?: string;
   views?(filter?: (v: ABView) => boolean, deep?: boolean): ABView[];
   pages?(filter?: (p: ABView) => boolean, deep?: boolean): ABView[];
}

export interface ABDatacollection {
   id: string;
   name?: string;
   label?: string;
   settingsObjectID?(): string | undefined;
   settings?: Record<string, unknown> & { datasourceID?: string };
}

export interface ABApplication {
   id: string;
   name?: string;
   label?: string;
   appType?: string;
   objectsIncluded(filter?: (o: ABObject) => boolean): ABObject[];
   pages(filter?: (p: ABView) => boolean, deep?: boolean): ABView[];
   pageByID(id: string, deep?: boolean): ABView | undefined;
   datacollectionsIncluded?(filter?: (dc: ABDatacollection) => boolean): ABDatacollection[];
}

export interface ABFactory {
   applications(filter?: (a: ABApplication) => boolean): ABApplication[];
   applicationByID(id: string): ABApplication | undefined;
   objects(filter?: (o: ABObject) => boolean): ABObject[];
   objectByID(id: string): ABObject | undefined;
   datacollections(filter?: (dc: ABDatacollection) => boolean): ABDatacollection[];
}
