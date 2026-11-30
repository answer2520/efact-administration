import { httpClient } from "@/lib/http-client";
import { ApiError } from "@/lib/api-error";
import type { PermissionsApi, PermissionCatalogResponse, PermissionData, PermissionRecord } from "./index";
import { PERMISSION_CATALOG } from "../permission-catalog";

interface CollectionResponse {
  data: PermissionRecord[];
}

interface SingleResponse {
  data: PermissionRecord;
}

export const httpPermissionsApi: PermissionsApi = {
  async getPermissions(): Promise<PermissionCatalogResponse> {
    // This endpoint returns persisted records ({ data: [...] }), not the
    // frontend's grouped catalog. Keep this method's contract consistent with
    // the fake adapter: it represents the frontend catalog used by the form.
    return {
      modules: PERMISSION_CATALOG.map((module) => ({
        module: module.module,
        permissions: module.permissions,
      })),
    };
  },

  async list() {
    const res = await httpClient<CollectionResponse>("/permissions");
    return res.data;
  },

  async create(data: PermissionData) {
    const res = await httpClient<SingleResponse>("/permissions", { method: "POST", body: data });
    return res.data;
  },

  async update(id: string, data: PermissionData) {
    const res = await httpClient<SingleResponse>(`/permissions/${id}`, { method: "PATCH", body: data });
    return res.data;
  },

  async delete(id: string) {
    await httpClient<void>(`/permissions/${id}`, { method: "DELETE" });
  },

  async seedCatalog() {
    const existing = await this.list();
    const knownKeys = new Set(existing.map((permission) => permission.key.toUpperCase()));
    const catalog = await this.getPermissions();
    let created = 0;
    let skipped = 0;

    for (const module of catalog.modules) {
      for (const permission of module.permissions) {
        if (knownKeys.has(permission.code.toUpperCase())) continue;
        try {
          await this.create({
            key: permission.code,
            name: permission.code,
            description: `${module.module}: ${permission.label}`,
          });
          created += 1;
        } catch (error) {
          // Unique-key/name conflicts mean this permission was inserted by
          // another attempt after the initial list request.
          if (error instanceof ApiError && (error.status === 409 || error.status === 400)) {
            skipped += 1;
            continue;
          }
          throw error;
        }
      }
    }

    return { created, existing: existing.length + skipped };
  },
};
