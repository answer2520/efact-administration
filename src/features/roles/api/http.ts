import { ApiError } from "@/lib/api-error";
import { httpClient } from "@/lib/http-client";
import type { RolesApi } from "./index";
import type { Role, RoleFormData } from "../types";

interface ApiPermission {
  _id: string;
  key: string;
  name: string;
  description: string;
}

interface ApiRole {
  _id: string;
  companyId: string | { _id: string } | null;
  name: string;
  description?: string;
  isDefaultAdmin?: boolean;
  permissions: Array<string | ApiPermission>;
}

interface CollectionResponse<T> {
  data: T[];
}

interface SingleResponse<T> {
  data: T;
}

function companyIdOf(companyId: ApiRole["companyId"]): string {
  return typeof companyId === "string" ? companyId : companyId?._id ?? "";
}

function toRole(role: ApiRole): Role {
  return {
    id: role._id,
    idEntreprise: companyIdOf(role.companyId),
    label: role.name,
    isDefaultAdminRole: role.isDefaultAdmin ?? false,
    // The backend populates permissions with records. The UI stores permission
    // keys; legacy string IDs are retained only when no populated key exists.
    rights: role.permissions.map((permission) =>
      typeof permission === "string" ? permission : permission.key,
    ),
  };
}

async function permissionIds(codes: string[]): Promise<string[]> {
  if (codes.length === 0) return [];
  const res = await httpClient<CollectionResponse<ApiPermission>>("/permissions");
  const ids = new Map(res.data.map((permission) => [permission.key, permission._id]));
  const missing = codes.find((code) => !ids.has(code.toLowerCase()));
  if (missing) {
    throw new ApiError(400, "PERMISSION_INCONNUE", `La permission ${missing} n'existe pas dans le catalogue du serveur.`);
  }
  return codes.map((code) => ids.get(code.toLowerCase())!);
}

export const httpRolesApi: RolesApi = {
  async list(idEntreprise: string) {
    const res = await httpClient<CollectionResponse<ApiRole>>("/roles");
    return res.data.filter((role) => companyIdOf(role.companyId) === idEntreprise).map(toRole);
  },

  async create(idEntreprise: string, data: RoleFormData) {
    if (!idEntreprise) {
      throw new ApiError(400, "ENTREPRISE_REQUISE", "L'identifiant de l'entreprise est requis pour créer un rôle.");
    }
    const permissions = await permissionIds(data.rights);
    const res = await httpClient<SingleResponse<ApiRole>>(`/roles/${idEntreprise}/create`, {
      method: "POST",
      body: {
        name: data.label,
        description: data.label,
        permissions,
      },
    });
    return toRole(res.data);
  },

  async update(id: string, data: RoleFormData) {
    const permissions = await permissionIds(data.rights);
    const res = await httpClient<SingleResponse<ApiRole>>(`/roles/${id}`, {
      method: "PATCH",
      body: {
        name: data.label,
        description: data.label,
        permissions,
      },
    });
    return toRole(res.data);
  },

  async delete(id: string) {
    await httpClient<void>(`/roles/${id}`, { method: "DELETE" });
  },
};
