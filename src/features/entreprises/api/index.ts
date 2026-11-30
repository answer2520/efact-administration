import { isFakeMode } from "@/lib/api-mode";
import { fakeEntreprisesApi } from "./fake";
import { httpEntreprisesApi } from "./http";
import type { Entreprise, EntrepriseCreateData, EntrepriseUpdateData } from "../types";

export interface EntreprisesApi {
  list(): Promise<Entreprise[]>;
  getById(id: string): Promise<Entreprise>;
  create(data: EntrepriseCreateData): Promise<Entreprise>;
  update(id: string, data: EntrepriseUpdateData): Promise<Entreprise>;
  delete(id: string): Promise<void>;
}

export const entreprisesApi: EntreprisesApi = isFakeMode()
  ? fakeEntreprisesApi
  : httpEntreprisesApi;
