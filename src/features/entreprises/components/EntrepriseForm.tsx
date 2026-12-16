"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { Entreprise, EntrepriseCreateData, EntrepriseUpdateData } from "../types";
import {
  validateEntrepriseCreate,
  validateEntrepriseUpdate,
  EntrepriseCreateErrors,
  EntrepriseUpdateErrors,
} from "../schema";

interface CreateProps {
  mode: "create";
  onSubmit: (data: EntrepriseCreateData) => Promise<void>;
  submitting?: boolean;
}

interface EditProps {
  mode: "edit";
  initialData: Entreprise;
  onSubmit: (data: EntrepriseUpdateData) => Promise<void>;
  submitting?: boolean;
}

export type EntrepriseFormProps = CreateProps | EditProps;

export function EntrepriseForm(props: EntrepriseFormProps) {
  const isEdit = props.mode === "edit";
  const initial = isEdit ? (props as EditProps).initialData : null;

  const [legalName, setLegalName] = useState(initial?.legalName ?? "");
  const [nif, setNif] = useState(initial?.nif ?? "");
  const [obrPassword, setObrPassword] = useState("");
  const [obrUsername, setObrUsername] = useState(initial?.obrUsername ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");

  const [errors, setErrors] = useState<EntrepriseCreateErrors & EntrepriseUpdateErrors>({});

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (!isEdit) {
      const data: EntrepriseCreateData = { legalName, nif, obrPassword, obrUsername, phone };
      const errs = validateEntrepriseCreate(data);
      setErrors(errs);
      if (Object.keys(errs).length > 0) return;
      await (props as CreateProps).onSubmit(data);
    } else {
      const data: EntrepriseUpdateData = { legalName, nif, obrUsername, phone };
      const errs = validateEntrepriseUpdate(data);
      setErrors(errs);
      if (Object.keys(errs).length > 0) return;
      await (props as EditProps).onSubmit(data);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Nom légal"
        name="legalName"
        value={legalName}
        onChange={(e) => setLegalName(e.target.value)}
        error={errors.legalName}
        placeholder="Example SARL"
        required
      />

      <Input
        label="NIF"
        name="nif"
        value={nif}
        onChange={(e) => setNif(e.target.value)}
        error={errors.nif}
        placeholder="123456789"
        required
        disabled={isEdit}
      />

      {!isEdit && (
        <Input
          label="Mot de passe OBR (optionnel)"
          name="obrPassword"
          type="password"
          value={obrPassword}
          onChange={(e) => setObrPassword(e.target.value)}
          error={errors.obrPassword}
          placeholder="••••••••"
        />
      )}

      <Input
        label="Username OBR (optionnel)"
        name="obrUsername"
        value={obrUsername}
        onChange={(e) => setObrUsername(e.target.value)}
        error={errors.obrUsername}
        placeholder="obr-user"
      />

      <Input
        label="Téléphone (optionnel)"
        name="phone"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={errors.phone}
        placeholder="123456789"
      />

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={props.submitting}>
          {isEdit ? "Enregistrer" : "Créer l'entreprise"}
        </Button>
      </div>
    </form>
  );
}
