import { ApiError } from "@/lib/api-error";
import { httpClient } from "@/lib/http-client";
import type { EmployesApi } from "./index";
import type { Employe, EmployeCreateData, EmployeUpdateData, ActivationCodeResponse } from "../types";

interface ApiUser {
  _id: string;
  fullName: string;
  phone: string;
  companyId: string | { _id: string };
  role: string | { _id: string } | null;
  status: string;
  activation?: { expiresAt?: string | null };
}

interface CollectionResponse {
  data: ApiUser[];
}

interface SingleResponse {
  data: ApiUser;
}

function idOf(value: string | { _id: string } | null | undefined): string {
  return typeof value === "string" ? value : value?._id ?? "";
}

function toEmploye(user: ApiUser): Employe {
  return {
    employeeId: user._id,
    nomEmployee: user.fullName,
    idEntreprise: idOf(user.companyId),
    roleId: idOf(user.role),
    phone: user.phone,
    deviceId: null,
    codeActivationExpireLe: user.activation?.expiresAt ?? null,
    codeActivationUtilise: false,
  };
}

export const httpEmployesApi: EmployesApi = {
  async list(idEntreprise: string) {
    const res = await httpClient<CollectionResponse>("/users");
    return res.data
      .filter((user) => idOf(user.companyId) === idEntreprise)
      .map(toEmploye);
  },

  async getById(employeeId: string) {
    const res = await httpClient<SingleResponse>(`/users/${employeeId}`);
    return toEmploye(res.data);
  },

  async create(idEntreprise: string, data: EmployeCreateData) {
    // The deployed API requires a phone number, while the legacy form only
    // asks for a name and role. Avoid submitting an invalid employee silently.
    const res = await httpClient<ApiUser>(`/users/${idEntreprise}/employee`, {
      method: "POST",
      body: {
        fullName: data.nomEmployee,
        phone: data.phone,
        roleId: data.roleId,
      },
    });
    return toEmploye(res);
  },

  async update(employeeId: string, data: EmployeUpdateData) {
    const res = await httpClient<ApiUser>(`/users/${employeeId}`, {
      method: "PATCH",
      body: { roleIds: [data.roleId] },
    });
    // The live API update route only updates roles; it ignores the employee name.
    return { ...toEmploye(res), nomEmployee: data.nomEmployee };
  },

  async delete(employeeId: string) {
    await httpClient<void>(`/users/${employeeId}`, { method: "DELETE" });
  },

  async generateActivationCode() {
    throw new ApiError(501, "ENDPOINT_NON_DISPONIBLE", "La génération du code d'activation n'est pas disponible sur l'API actuelle.");
  },

  async dissocierAppareil() {
    throw new ApiError(501, "ENDPOINT_NON_DISPONIBLE", "La dissociation de l'appareil n'est pas disponible sur l'API actuelle.");
  },
};
