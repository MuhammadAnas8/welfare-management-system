import "@tanstack/react-query";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      /** Shown as a toast when the mutation succeeds */
      successMessage?: string;
    };
  }
}
