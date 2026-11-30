"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { permissionsApi } from "@/features/permissions/api";
import type { PermissionData, PermissionRecord } from "@/features/permissions/api";
import { ApiError } from "@/lib/api-error";

const emptyForm: PermissionData = { key: "", name: "", description: "" };

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState<PermissionRecord[]>([]);
  const [form, setForm] = useState<PermissionData>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadPermissions = useCallback(async () => {
    setLoading(true);
    try {
      setPermissions(await permissionsApi.list());
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les permissions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadPermissions(); }, [loadPermissions]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return permissions;
    return permissions.filter((permission) =>
      `${permission.key} ${permission.name} ${permission.description}`.toLowerCase().includes(query),
    );
  }, [permissions, search]);

  function startEdit(permission: PermissionRecord) {
    setEditingId(permission._id);
    setForm({ key: permission.key, name: permission.name, description: permission.description });
    setError(null);
    setNotice(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    const data = { key: form.key.trim(), name: form.name.trim(), description: form.description.trim() };
    try {
      if (editingId) {
        await permissionsApi.update(editingId, data);
        setNotice("Permission modifiée.");
      } else {
        await permissionsApi.create(data);
        setNotice("Permission créée.");
      }
      cancelEdit();
      await loadPermissions();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible d'enregistrer la permission.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(permission: PermissionRecord) {
    if (!window.confirm(`Supprimer la permission « ${permission.name} » ?`)) return;
    setError(null);
    setNotice(null);
    try {
      await permissionsApi.delete(permission._id);
      setPermissions((current) => current.filter((item) => item._id !== permission._id));
      if (editingId === permission._id) cancelEdit();
      setNotice("Permission supprimée.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de supprimer la permission.");
    }
  }

  async function handleSeedCatalog() {
    setSeeding(true);
    setError(null);
    setNotice(null);
    try {
      const result = await permissionsApi.seedCatalog();
      setNotice(result.created
        ? `${result.created} permission(s) du catalogue ont été ajoutées. ${result.existing} étaient déjà présentes ou ont été ignorées.`
        : "Le catalogue est déjà initialisé ou toutes les créations ont été ignorées.");
      await loadPermissions();
    } catch (err) {
      setError(err instanceof ApiError
        ? `Échec HTTP ${err.status} (${err.code}) : ${err.message}. Vérifiez votre session administrateur et les champs exigés par le serveur.`
        : "Impossible d'initialiser le catalogue des permissions.");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[#172B4D]">Permissions</h1>
          <p className="mt-1 text-sm text-[#6B778C]">
            Gérez les permissions utilisées pour composer les rôles.
          </p>
        </div>
        <Button variant="secondary" loading={seeding} onClick={handleSeedCatalog}>
          Initialiser le catalogue
        </Button>
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</div>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="overflow-hidden rounded-xl border border-[#D2DCE8] bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D2DCE8] p-4">
            <h2 className="font-medium text-[#172B4D]">Catalogue ({permissions.length})</h2>
            <input
              aria-label="Rechercher une permission"
              placeholder="Rechercher…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-9 rounded-lg border border-[#D2DCE8] px-3 text-sm outline-none focus:border-[#2684FF]"
            />
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-[#6B778C]">Chargement des permissions…</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B778C]">
              {permissions.length === 0 ? "Aucune permission. Initialisez le catalogue ou créez-en une." : "Aucun résultat."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F6F8FC] text-[#6B778C]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Code</th>
                    <th className="px-4 py-3 font-medium">Nom / description</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF3F8]">
                  {filtered.map((permission) => (
                    <tr key={permission._id} className="align-top hover:bg-[#F6F8FC]">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#0052CC]">{permission.key}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#172B4D]">{permission.name}</div>
                        <div className="mt-1 text-xs text-[#6B778C]">{permission.description}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button onClick={() => startEdit(permission)} className="mr-3 text-[#0052CC] hover:underline">Modifier</button>
                        <button onClick={() => void handleDelete(permission)} className="text-red-600 hover:underline">Supprimer</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="h-fit rounded-xl border border-[#D2DCE8] bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-medium text-[#172B4D]">
            {editingId ? "Modifier la permission" : "Nouvelle permission"}
          </h2>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Code unique"
              name="permissionKey"
              placeholder="Ex. F00"
              value={form.key}
              onChange={(event) => setForm((current) => ({ ...current, key: event.target.value }))}
              required
            />
            <Input
              label="Nom"
              name="permissionName"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              required
            />
            <label className="flex flex-col gap-1 text-sm font-medium text-[#172B4D]" htmlFor="permissionDescription">
              Description
              <textarea
                id="permissionDescription"
                name="permissionDescription"
                rows={4}
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                required
                className="rounded-lg border border-[#D2DCE8] px-3 py-2 text-sm font-normal outline-none focus:border-[#2684FF] focus:ring-2 focus:ring-[#2684FF]/30"
              />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              {editingId && <Button type="button" variant="secondary" onClick={cancelEdit}>Annuler</Button>}
              <Button type="submit" loading={saving}>{editingId ? "Enregistrer" : "Créer"}</Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
