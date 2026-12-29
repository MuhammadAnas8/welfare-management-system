import "@tanstack/react-table";

declare module "@tanstack/react-table" {
  // The type parameters must match the original declaration
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Use "right" for amounts */
    align?: "left" | "right";
  }
}
