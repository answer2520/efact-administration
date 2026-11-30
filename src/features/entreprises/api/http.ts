import { httpClient } from "@/lib/http-client";
import type { EntreprisesApi } from "./index";
import type { Entreprise, EntrepriseCreateData, EntrepriseUpdateData } from "../types";

/** GET /companies → { status, result, data: [...] } */
interface ListResponse {
  status: string;
  result: number;
  data: Entreprise[];
}

/** GET /companies/:id → { status, data: <company> } */
interface SingleResponse {
  status: string;
  data: Entreprise;
}

/** POST /companies → { data: <company> } */
interface CreateResponse {
  data: Entreprise;
}

/** PATCH /companies/:id → { status, data: <company> } */
interface UpdateResponse {
  status: string;
  data: Entreprise;
}

export const httpEntreprisesApi: EntreprisesApi = {
  async list() {
    const res = await httpClient<ListResponse>("/companies");
    return res.data;
  },

  async getById(id) {
    const res = await httpClient<SingleResponse>(`/companies/${id}`);
    return res.data;
  },

  async create(data: EntrepriseCreateData) {
    const res = await httpClient<CreateResponse>("/companies", {
      method: "POST",
      body: data,
    });
    return res.data;
  },

  async update(id, data: EntrepriseUpdateData) {
    const res = await httpClient<UpdateResponse>(`/companies/${id}`, {
      method: "PATCH",
      body: data,
    });
    return res.data;
  },

  async delete(id) {
    await httpClient<void>(`/companies/${id}`, { method: "DELETE" });
  },
};
