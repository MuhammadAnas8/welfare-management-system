export const API_ENDPOINTS = {
  auth: {
    login: "/auth/login",
    logout: "/auth/logout",
    me: "/auth/me",
  },

  dashboard: {
    stats: "/dashboard/stats",
    activity: "/dashboard/activity",
  },

  donations: {
    list: "/donations",
    create: "/donations",
  },

  expenses: {
    list: "/expenses",
    create: "/expenses",
  },
} as const;