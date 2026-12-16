import type { EntrepriseCreateData, EntrepriseUpdateData } from "./types";

export interface EntrepriseCreateErrors {
  legalName?: string;
  nif?: string;
  obrPassword?: string;
  obrUsername?: string;
  phone?: string;
}

export interface EntrepriseUpdateErrors {
  legalName?: string;
  nif?: string;
  obrUsername?: string;
  phone?: string;
}

export function validateEntrepriseCreate(data: EntrepriseCreateData): EntrepriseCreateErrors {
  const errors: EntrepriseCreateErrors = {};
  if (!data.legalName?.trim()) errors.legalName = "Le nom légal est obligatoire.";
  if (!data.nif?.trim()) errors.nif = "Le NIF est obligatoire.";
  return errors;
}

export function validateEntrepriseUpdate(data: EntrepriseUpdateData): EntrepriseUpdateErrors {
  const errors: EntrepriseUpdateErrors = {};
  if (data.legalName !== undefined && !data.legalName.trim())
    errors.legalName = "Le nom légal ne peut pas être vide.";
  if (data.nif !== undefined && !data.nif.trim())
    errors.nif = "Le NIF ne peut pas être vide.";
  return errors;
}
