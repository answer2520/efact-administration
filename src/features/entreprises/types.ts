/**
 * Modèle Entreprise — conforme au contrat de l'API déployée.
 *
 * L'API retourne : _id, legalName, nif, obrUsername, phone, status
 */
export type EntrepriseStatus = "pending" | "active" | "inactive" | "suspended";

export interface Entreprise {
  _id: string;
  legalName: string;
  nif: string;
  obrUsername?: string;
  phone?: string;
  status: EntrepriseStatus;
}

/** Données du formulaire de création. */
export interface EntrepriseCreateData {
  legalName: string;
  nif: string;
  obrPassword?: string;
  obrUsername?: string;
  phone?: string;
}

/** Données du formulaire de modification. */
export interface EntrepriseUpdateData {
  legalName?: string;
  nif?: string;
  obrUsername?: string;
  phone?: string;
}
