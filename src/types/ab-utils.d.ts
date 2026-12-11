// @digiserve/ab-utils is CommonJS with no type declarations. We only use a small part of it.
declare module "@digiserve/ab-utils" {
   const AB: {
      controller(key: string): import("../abTypes.js").ABController;
      defaults: {
         env(key: string, defaultValue?: unknown): unknown;
         datastores(): unknown;
      };
   };
   export default AB;
}
