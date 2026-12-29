"use client";

import { useState } from "react";
import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/api/error";

function createQueryClient() {
  return new QueryClient({
    // Every mutation reports its result here, so components don't have to
    mutationCache: new MutationCache({
      onSuccess: (data, _variables, _context, mutation) => {
        const message = mutation.meta?.successMessage;
        if (message) {
          toast.success(typeof message === "function" ? message(data) : message);
        }
      },
      onError: (error) => toast.error(getApiErrorMessage(error)),
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // 4xx responses won't succeed on a retry; network and 5xx errors might
        retry: (failureCount, error) => {
          const status = isAxiosError(error) ? error.response?.status : undefined;
          if (status && status < 500) return false;
          return failureCount < 2;
        },
      },
    },
  });
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
