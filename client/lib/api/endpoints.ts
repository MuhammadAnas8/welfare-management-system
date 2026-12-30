export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    refresh: "/auth/refresh",
    me: "/auth/me",
  },

  invites: {
    create: "/invites",
    renewLink: (userId: string) => `/invites/users/${userId}/link`,
    check: "/invites/check",
    accept: "/invites/accept",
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

  donors: {
    list: "/donors",
    detail: (id: string) => `/donors/${id}`,
  },

  donations: {
    list: "/donations",
    detail: (id: string) => `/donations/${id}`,
    void: (id: string) => `/donations/${id}/void`,
    currencies: "/donations/currencies",
  },

  transfers: {
    list: "/transfers",
    request: "/transfers/requests",
    assign: (id: string) => `/transfers/${id}/assign`,
    correct: (id: string) => `/transfers/${id}`,
    receive: (id: string) => `/transfers/${id}/receive`,
    undoReceive: (id: string) => `/transfers/${id}/undo-receive`,
    reject: (id: string) => `/transfers/${id}/reject`,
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

  funds: {
    setup: "/funds",
    openingBalance: "/funds/opening-balance",
    rate: (currency: string) => `/funds/rates/${currency}`,
  },

  auditLogs: "/audit-logs",

  dashboard: "/dashboard",

  reports: {
    report: "/reports",
    records: "/reports/records",
  },
} as const;
