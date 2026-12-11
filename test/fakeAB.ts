import type { ABContext } from "../src/abContext.js";
import type { ABApplication, ABFactory, ABObject, ABRequest, ABView } from "../src/abTypes.js";

export const calls: { findAll: unknown[][] } = { findAll: [] };

const view = (id: string, key = "view", children: ABView[] = []): ABView => ({
   id,
   key,
   label: `View ${id}`,
   views: (filter = () => true) => children.filter(filter),
});

const contacts: ABObject = {
   id: "obj-contacts",
   name: "contacts",
   label: "Contacts",
   tableName: "AB_Contacts",
   PK: () => "uuid",
   fields: (filter = () => true) =>
      [
         { id: "f-name", key: "string", label: "Name", columnName: "name" },
         { id: "f-age", key: "number", label: "Age", columnName: "age" },
      ].filter(filter),
   model: () => ({
      findAll: async (...args: unknown[]) => {
         calls.findAll.push(args);
         return [{ uuid: "r1", name: "Ana" }];
      },
   }),
};

const siteUser: ABObject = {
   ...contacts,
   id: "obj-user",
   name: "SITE_USER",
   label: "Site User",
   isSystemObject: true,
};

const page = view("page-1", "page", [view("grid-1", "grid")]);

const crm: ABApplication = {
   id: "app-crm",
   name: "crm",
   label: "CRM",
   appType: "web",
   objectsIncluded: (filter = () => true) => [contacts].filter(filter),
   pages: (filter = () => true) => [page].filter(filter),
   pageByID: (id) => (id === page.id ? page : undefined),
   datacollectionsIncluded: () => [
      { id: "dc-1", label: "All contacts", settings: { datasourceID: "obj-contacts" } },
   ],
};

export const factory: ABFactory = {
   applications: () => [crm],
   applicationByID: (id) => (id === crm.id ? crm : undefined),
   objects: () => [contacts, siteUser],
   objectByID: (id) => [contacts, siteUser].find((o) => o.id === id),
   datacollections: () => [{ id: "dc-1", label: "All contacts" }],
};

const request: ABRequest = {
   tenantID: () => "admin",
   log: () => {},
   userDefaults: () => ({ username: "mcp_server", languageCode: "en" }),
   retry: (fn) => fn(),
};

export const fakeContext: ABContext = {
   factory: async () => factory,
   request: () => request,
};
