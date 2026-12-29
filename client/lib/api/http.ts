import { api } from "./client";
import type { ApiResponse, PaginatedResponse } from "./response";

/**
 * Typed requests for services. Each one returns the `data` from the server's
 * `{ success, data }` wrapper, so callers never unwrap it themselves.
 */
export const http = {
  async get<T>(url: string, params?: object): Promise<T> {
    const response = await api.get<ApiResponse<T>>(url, { params });
    return response.data.data;
  },

  /** For paginated lists: keeps `meta` next to `data` */
  async getPage<T>(url: string, params?: object): Promise<PaginatedResponse<T>> {
    const response = await api.get<PaginatedResponse<T>>(url, { params });
    return response.data;
  },

  async post<T>(url: string, body?: unknown): Promise<T> {
    const response = await api.post<ApiResponse<T>>(url, body);
    return response.data.data;
  },

  async put<T>(url: string, body?: unknown): Promise<T> {
    const response = await api.put<ApiResponse<T>>(url, body);
    return response.data.data;
  },

  async patch<T>(url: string, body?: unknown): Promise<T> {
    const response = await api.patch<ApiResponse<T>>(url, body);
    return response.data.data;
  },

  async delete(url: string): Promise<void> {
    await api.delete(url);
  },
};
