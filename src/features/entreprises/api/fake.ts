import { ApiError } from "@/lib/api-error";
import { ensureSeeded, readTable, insertRow, updateRow, findRow, deleteRow } from "@/lib/fake-db";
import type { EntreprisesApi } from "./index";
import type { Entreprise, EntrepriseCreateData, EntrepriseUpdateData } from "../types";

const TABLE_KEY = "efact:entreprises";

function seed() {
  ensureSeeded(({ set }) => {
    set<Entreprise>(TABLE_KEY, [
      {
        _id: "demo-1",
        legalName: "Démo SARL",
        nif: "NIF001",
        obrUsername: "demo_sarl",
        phone: "123456789",
        status: "active",
      },
      {
        _id: "demo-2",
        legalName: "Transport Mbolé SPRL",
        nif: "NIF002",
        obrUsername: "transport_mbole",
        phone: "987654321",
        status: "pending",
      },
    ]);
  });
}

export const fakeEntreprisesApi: EntreprisesApi = {
  async list() {
    seed();
    return readTable<Entreprise>(TABLE_KEY);
  },

  async getById(id) {
    seed();
    const row = findRow<Entreprise>(TABLE_KEY, id, "_id");
    if (!row) throw new ApiError(404, "INTROUVABLE", `Entreprise ${id} introuvable.`);
    return row;
  },

  async create(data: EntrepriseCreateData) {
    seed();
    const rows = readTable<Entreprise>(TABLE_KEY);
    if (rows.some((e) => e.nif === data.nif)) {
      throw new ApiError(409, "DUPLICATE_RESOURCE", `Le NIF ${data.nif} est déjà utilisé.`);
    }
    if (data.obrUsername && rows.some((e) => e.obrUsername === data.obrUsername)) {
      throw new ApiError(409, "DUPLICATE_RESOURCE", `Le username OBR est déjà utilisé.`);
    }
    return insertRow<Entreprise>(
      TABLE_KEY,
      { ...data, status: "pending" },
      "_id",
    );
  },

  async update(id, data: EntrepriseUpdateData) {
    seed();
    const existing = findRow<Entreprise>(TABLE_KEY, id, "_id");
    if (!existing) throw new ApiError(404, "INTROUVABLE", `Entreprise ${id} introuvable.`);
    const updated = updateRow<Entreprise>(TABLE_KEY, id, data, "_id");
    return updated!;
  },

  async delete(id) {
    seed();
    const existing = findRow<Entreprise>(TABLE_KEY, id, "_id");
    if (!existing) throw new ApiError(404, "INTROUVABLE", `Entreprise ${id} introuvable.`);
    deleteRow(TABLE_KEY, id, "_id");
  },
};
