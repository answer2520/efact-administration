import { isFakeMode } from "@/lib/api-mode";
import { fakePermissionsApi } from "./fake";
import { httpPermissionsApi } from "./http";
import type { PermissionModule } from "../permission-catalog";

export interface PermissionRecord {
  _id: string;
  key: string;
  name: string;
  description: string;
}

export interface PermissionData {
  key: string;
  name: string;
  description: string;
}

export interface PermissionsApi {
  getPermissions(): Promise<PermissionCatalogResponse>;
  list(): Promise<PermissionRecord[]>;
  create(data: PermissionData): Promise<PermissionRecord>;
  update(id: string, data: PermissionData): Promise<PermissionRecord>;
  delete(id: string): Promise<void>;
  seedCatalog(): Promise<{ created: number; existing: number }>;
}

export interface PermissionCatalogResponse {
  modules: PermissionModule[];
}

export const permissionsApi: PermissionsApi = isFakeMode()
  ? fakePermissionsApi
  : httpPermissionsApi;
