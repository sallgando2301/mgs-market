
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

type TrackedOrder = {
  id: number;
  status: string;
  created_at: string;
  total: string | number;
};

const steps = [
  "En attente",
  "Confirmée",
  "En préparation",
  "Expédiée",
  "Livrée",
];

export default function SuiviPage() {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  async function trackOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);

    try {
      const response = await fetch("/api/orders/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          phone,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Commande introuvable."
        );
      }

      setOrder(result.order);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
    }
  }

  const currentStep = order
    ? steps.indexOf(order.status)
    : -1;

  const cancelled = order?.status === "Annulée";

  const formattedTotal = order
    ? Number(order.total).toLocaleString("fr-FR") + " GNF"
    : "";

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-xl">
        <Link
          href="/"
          className="mb-8 inline-block text-sm font-medium text-blue-700 hover:underline"
        >
          ← Retour à la boutique
        </Link>

        <div className="rounded-2xl bg-white p-6 shadow-lg sm:p-8">
          <div className="mb-7 text-center">
            <h1 className="text-3xl font-bold text-gray-900">
              Suivi de commande
            </h1>
            <p className="mt-2 text-gray-500">
              Consultez l&apos;avancement de votre commande MGS Market.
            </p>
          </div>

          <form onSubmit={trackOrder} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Numéro de commande
              </label>
              <input
                type="number"
                min="1"
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="Exemple : 1"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Téléphone utilisé lors de la commande
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Votre numéro de téléphone"
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
              />
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Recherche en cours..." : "Suivre ma commande"}
            </button>
          </form>

          {order && (
            <div className="mt-8 border-t border-gray-200 pt-6">
              <h2 className="text-xl font-bold text-gray-900">
                Commande #{order.id}
              </h2>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Date</p>
                  <p className="mt-1 text-sm font-semibold text-gray-800">
                    {new Date(order.created_at).toLocaleDateString("fr-FR")}
                  </p>
                </div>

                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">Montant</p>
                  <p className="mt-1 text-sm font-semibold text-gray-800">
                    {formattedTotal}
                  </p>
                </div>
              </div>

              <h3 className="mb-5 mt-7 font-bold text-gray-900">
                État de votre commande
              </h3>

              {cancelled ? (
                <div className="rounded-lg bg-red-50 p-4 font-semibold text-red-700">
                  Cette commande a été annulée.
                </div>
              ) : (
                <div className="space-y-5">
                  {steps.map((step, index) => {
                    const completed = index <= currentStep;
                    const active = index === currentStep;

                    return (
                      <div key={step} className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            completed
                              ? "bg-blue-700 text-white"
                              : "bg-gray-200 text-gray-500"
                          }`}
                        >
                          {completed ? "✓" : index + 1}
                        </div>

                        <div>
                          <p
                            className={`font-semibold ${
                              active ? "text-blue-700" : "text-gray-700"
                            }`}
                          >
                            {step}
                          </p>
                          {active && (
                            <p className="text-xs text-gray-500">
                              Statut actuel
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {currentStep === -1 && (
                    <p className="text-sm text-gray-600">
                      Statut actuel : {order.status}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <p className="mt-5 text-center text-sm text-gray-400">
          MGS Market — Votre boutique en ligne
        </p>
      </div>
    </main>
  );
}
