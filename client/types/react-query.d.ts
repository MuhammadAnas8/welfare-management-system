import "@tanstack/react-query";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      /** Shown as a toast when the mutation succeeds. Can depend on the result. */
      successMessage?: string | ((data: unknown) => string);
    };
  }
}
