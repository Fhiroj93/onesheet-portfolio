/** Files that are imported as plain text, see the Turbopack rules in next.config.ts. */
declare module "*?raw" {
  const text: string;
  export default text;
}
