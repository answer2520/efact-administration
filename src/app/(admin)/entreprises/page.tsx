"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { EntrepriseList } from "@/features/entreprises/components/EntrepriseList";
import { entreprisesApi } from "@/features/entreprises/api";
import type { Entreprise } from "@/features/entreprises/types";
import { ApiError } from "@/lib/api-error";
import { getErrorMessage } from "@/lib/error-messages";

export default function EntreprisesPage() {
  const [entreprises, setEntreprises] = useState<Entreprise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function fetchEntreprises() {
    setLoading(true);
    setError(null);
    try {
      const data = await entreprisesApi.list();
      setEntreprises(data);
    } catch (err) {
      setError(err instanceof ApiError ? getErrorMessage(err.code) : getErrorMessage("INTERNAL_ERROR"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchEntreprises(); }, []);

  async function handleDelete(id: string) {
    if (!confirm("Supprimer cette entreprise définitivement ?")) return;
    setDeletingId(id);
    setDeleteError(null);
    try {
      await entreprisesApi.delete(id);
      setEntreprises((prev) => prev.filter((e) => e._id !== id));
    } catch (err) {
      setDeleteError(err instanceof ApiError ? getErrorMessage(err.code) : getErrorMessage("INTERNAL_ERROR"));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Entreprises</h1>
        <Link href="/entreprises/nouvelle">
          <Button>+ Nouvelle entreprise</Button>
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}
      {deleteError && (
        <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{deleteError}</div>
      )}

      <EntrepriseList
        entreprises={entreprises}
        loading={loading}
        onDelete={handleDelete}
        deletingId={deletingId}
      />
    </div>
  );
}
