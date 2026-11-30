import { PERMISSION_CATALOG } from "../permission-catalog";
import type { PermissionsApi, PermissionCatalogResponse, PermissionData, PermissionRecord } from "./index";
import { ApiError } from "@/lib/api-error";
import { readTable, insertRow, updateRow, deleteRow } from "@/lib/fake-db";

const TABLE_KEY = "efact:permissions";
const ID_KEY: keyof PermissionRecord = "_id";

function seed() {
  const current = readTable<PermissionRecord>(TABLE_KEY);
  if (current.length) return;
  for (const module of PERMISSION_CATALOG) {
    for (const permission of module.permissions) {
      insertRow<PermissionRecord>(TABLE_KEY, {
        key: permission.code,
        name: permission.code,
        description: `${module.module}: ${permission.label}`,
      }, ID_KEY);
    }
  }
}

export const fakePermissionsApi: PermissionsApi = {
  async getPermissions(): Promise<PermissionCatalogResponse> {
    return {
      modules: PERMISSION_CATALOG.map((m) => ({
        module: m.module,
        permissions: m.permissions,
      })),
    };
  },

  async list() {
    seed();
    return readTable<PermissionRecord>(TABLE_KEY);
  },

  async create(data: PermissionData) {
    seed();
    const rows = readTable<PermissionRecord>(TABLE_KEY);
    if (rows.some((row) => row.key.toLowerCase() === data.key.toLowerCase() || row.name.toLowerCase() === data.name.toLowerCase())) {
      throw new ApiError(409, "DUPLICATE_RESOURCE", "Cette permission existe déjà.");
    }
    return insertRow<PermissionRecord>(TABLE_KEY, data, ID_KEY);
  },

  async update(id: string, data: PermissionData) {
    seed();
    const rows = readTable<PermissionRecord>(TABLE_KEY);
    const current = rows.find((row) => row._id === id);
    if (!current) throw new ApiError(404, "INTROUVABLE", "Permission introuvable.");
    if (rows.some((row) => row._id !== id && (row.key.toLowerCase() === data.key.toLowerCase() || row.name.toLowerCase() === data.name.toLowerCase()))) {
      throw new ApiError(409, "DUPLICATE_RESOURCE", "Cette permission existe déjà.");
    }
    return updateRow<PermissionRecord>(TABLE_KEY, id, data, ID_KEY)!;
  },

  async delete(id: string) {
    seed();
    const rows = readTable<PermissionRecord>(TABLE_KEY);
    if (!rows.some((row) => row._id === id)) throw new ApiError(404, "INTROUVABLE", "Permission introuvable.");
    deleteRow<PermissionRecord>(TABLE_KEY, id, ID_KEY);
  },

  async seedCatalog() {
    seed();
    return { created: 0, existing: readTable<PermissionRecord>(TABLE_KEY).length };
  },
};
