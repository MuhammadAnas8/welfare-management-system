export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    signup: "/auth/signup",
    me: "/auth/me",
  },

  branches: {
    list: "/branches",
    detail: (id: string) => `/branches/${id}`,
  },

  users: {
    list: "/users",
    detail: (id: string) => `/users/${id}`,
    assignRole: "/users/roles",
    removeRole: (roleId: string) => `/users/roles/${roleId}`,
  },

  donations: {
    list: "/donations",
    detail: (id: string) => `/donations/${id}`,
    void: (id: string) => `/donations/${id}/void`,
    currencies: "/donations/currencies",
  },

  transfers: {
    create: "/donations/transfers",
    list: "/donations/transfers/history",
    confirm: (id: string) => `/donations/transfers/${id}/confirm`,
  },

  expenses: {
    list: "/expenses",
    detail: (id: string) => `/expenses/${id}`,
    approveLocal: (id: string) => `/expenses/${id}/approve-local`,
    requestHo: (id: string) => `/expenses/${id}/request-ho`,
    approveHo: (id: string) => `/expenses/${id}/approve-ho`,
    reject: (id: string) => `/expenses/${id}/reject`,
    void: (id: string) => `/expenses/${id}/void`,
  },

  stats: {
    dashboard: "/dashboard",
    headOffice: "/expenses/stats/ho",
    branch: (branchId: string) => `/expenses/stats/branch/${branchId}`,
  },
} as const;
