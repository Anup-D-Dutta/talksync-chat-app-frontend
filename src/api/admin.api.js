import api from "./axios";

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const getAdminStats = (range = 7) =>
    api.get("/admin/stats", { params: { range, tz: tz() } });

export const getAdminUsers = (params) =>
    api.get("/admin/users", { params });

export const getAdminUser = (id) =>
    api.get(`/admin/users/${id}`);

export const setUserBan = (id, banned, note = "") =>
    api.patch(`/admin/users/${id}/ban`, { banned, note });

export const setUserRole = (id, role, note = "") =>
    api.patch(`/admin/users/${id}/role`, { role, note });

export const getAuditLog = () =>
    api.get("/admin/audit-log");
