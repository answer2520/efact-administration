"use client";

import Link from "next/link";
import type { Entreprise, EntrepriseStatus } from "../types";

const STATUS_STYLES: Record<EntrepriseStatus, string> = {
  active:    "bg-green-100 text-green-700",
  pending:   "bg-yellow-100 text-yellow-700",
  inactive:  "bg-gray-100 text-gray-500",
  suspended: "bg-red-100 text-red-600",
};

const STATUS_LABELS: Record<EntrepriseStatus, string> = {
  active:    "Active",
  pending:   "En attente",
  inactive:  "Inactive",
  suspended: "Suspendue",
};

export interface EntrepriseListProps {
  entreprises: Entreprise[];
  loading?: boolean;
  onDelete?: (id: string) => void;
  deletingId?: string | null;
}

export function EntrepriseList({ entreprises, loading, onDelete, deletingId }: EntrepriseListProps) {
  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center text-gray-400">
        Chargement des entreprises…
      </div>
    );
  }

  if (entreprises.length === 0) {
    return (
      <div className="flex h-40 flex-col items-center justify-center gap-2 text-gray-400">
        <p>Aucune entreprise trouvée.</p>
        <Link href="/entreprises/nouvelle" className="text-sm text-blue-600 hover:underline">
          + Ajouter une entreprise
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-gray-50">
          <tr>
            <th className="px-4 py-3 font-medium text-gray-600">NIF</th>
            <th className="px-4 py-3 font-medium text-gray-600">Nom légal</th>
            <th className="px-4 py-3 font-medium text-gray-600">Username OBR</th>
            <th className="px-4 py-3 font-medium text-gray-600">Statut</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {entreprises.map((e) => (
            <tr key={e._id} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-mono text-gray-700">{e.nif}</td>
              <td className="px-4 py-3 text-gray-900">{e.legalName}</td>
              <td className="px-4 py-3 text-gray-600">{e.obrUsername ?? "—"}</td>
              <td className="px-4 py-3">
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[e.status]}`}>
                  {STATUS_LABELS[e.status]}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex items-center justify-end gap-3">
                  <Link
                    href={`/entreprises/${e._id}`}
                    className="text-blue-600 hover:underline"
                  >
                    Voir
                  </Link>
                  {onDelete && (
                    <button
                      onClick={() => onDelete(e._id)}
                      disabled={deletingId === e._id}
                      className="text-red-500 hover:underline disabled:opacity-40"
                    >
                      {deletingId === e._id ? "…" : "Supprimer"}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
