
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type OrderItem = {
  product_id: number;
  product_name: string;
  size: string;
  color: string;
  price: string | number;
  quantity: number;
};

type Order = {
  id: number;
  customer_first_name: string;
  customer_last_name: string;
  phone: string;
  address: string;
  city: string;
  total: string | number;
  status: string;
  created_at: string;
  items: OrderItem[];
};

const statuses = [
  "En attente",
  "Confirmée",
  "En préparation",
  "Expédiée",
  "Livrée",
  "Annulée",
];

function formatPrice(value: string | number) {
  return Number(value || 0).toLocaleString("fr-FR") + " GNF";
}

function normalize(value: unknown) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const response = await fetch("/api/orders", {
        cache: "no-store",
      });

      const data = await response.json();
      setError("");

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Impossible de charger les commandes."
        );
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  // DÉCONNEXION ADMINISTRATEUR
  async function handleLogout() {
    try {
      setLoggingOut(true);

      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("La déconnexion a échoué.");
      }

      router.replace("/login");
    } catch {
      setLoggingOut(false);
      alert("Impossible de se déconnecter. Réessaie.");
    }
  }

  // MODIFICATION DU STATUT
  const updateStatus = async (orderId: number, status: string) => {
    try {
      setUpdatingId(orderId);
      setError("");

      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();
      setError("");

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Impossible de modifier le statut."
        );
      }

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId
            ? { ...order, status: data.order.status }
            : order
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erreur lors de la modification."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // RECHERCHE ET FILTRAGE
  const filteredOrders = useMemo(() => {
    const term = normalize(search);

    return orders.filter((order) => {
      const firstName = normalize(order.customer_first_name);
      const lastName = normalize(order.customer_last_name);
      const city = normalize(order.city);
      const address = normalize(order.address);
      const phone = normalize(order.phone);
      const status = normalize(order.status);

      const fullName = normalize(
        `${order.customer_first_name} ${order.customer_last_name}`
      );

      const reverseName = normalize(
        `${order.customer_last_name} ${order.customer_first_name}`
      );

      const matchesSearch =
        !term ||
        String(order.id).includes(term) ||
        firstName.includes(term) ||
        lastName.includes(term) ||
        fullName.includes(term) ||
        reverseName.includes(term) ||
        phone.includes(term) ||
        city.includes(term) ||
        address.includes(term) ||
        status.includes(term);

      const matchesStatus =
        statusFilter === "Tous" ||
        order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  // STATISTIQUES
  const statistics = useMemo(() => {
    const totalOrders = orders.length;

    const pendingOrders = orders.filter(
      (order) => order.status === "En attente"
    );

    const confirmedOrders = orders.filter(
      (order) => order.status === "Confirmée"
    );

    const preparingOrders = orders.filter(
      (order) => order.status === "En préparation"
    );

    const shippedOrders = orders.filter(
      (order) => order.status === "Expédiée"
    );

    const deliveredOrders = orders.filter(
      (order) => order.status === "Livrée"
    );

    const cancelledOrders = orders.filter(
      (order) => order.status === "Annulée"
    );

    const revenue = deliveredOrders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    );

    const pendingAmount = pendingOrders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    );

    const averageBasket =
      deliveredOrders.length > 0
        ? revenue / deliveredOrders.length
        : 0;

    return {
      totalOrders,
      pendingCount: pendingOrders.length,
      confirmedCount: confirmedOrders.length,
      preparingCount: preparingOrders.length,
      shippedCount: shippedOrders.length,
      deliveredCount: deliveredOrders.length,
      cancelledCount: cancelledOrders.length,
      revenue,
      pendingAmount,
      averageBasket,
    };
  }, [orders]);

  // COULEURS DES STATUTS
  const getStatusStyle = (status: string) => {
    switch (status) {
      case "En attente":
        return "bg-yellow-100 text-yellow-800";
      case "Confirmée":
        return "bg-blue-100 text-blue-800";
      case "En préparation":
        return "bg-purple-100 text-purple-800";
      case "Expédiée":
        return "bg-indigo-100 text-indigo-800";
      case "Livrée":
        return "bg-green-100 text-green-800";
      case "Annulée":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        {/* EN-TÊTE */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              Gestion des commandes
            </h1>

            <p className="mt-2 text-gray-500">
              Consulte et gère les commandes de tes clients.
            </p>

            <Link
              href="/admin"
              className="mt-3 inline-block text-sm font-medium text-blue-600 hover:underline"
            >
              ← Retour à l&apos;administration
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { setLoading(true); void loadOrders(); }}
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Chargement..." : "Actualiser"}
            </button>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {loggingOut ? "Déconnexion..." : "Déconnexion"}
            </button>
          </div>
        </div>

        {/* ERREUR */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* STATISTIQUES PRINCIPALES */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total commandes</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {statistics.totalOrders}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">En attente</p>
            <p className="mt-2 text-3xl font-bold text-yellow-600">
              {statistics.pendingCount}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {formatPrice(statistics.pendingAmount)}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Confirmées</p>
            <p className="mt-2 text-3xl font-bold text-blue-600">
              {statistics.confirmedCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Chiffre des commandes livrées
            </p>
            <p className="mt-2 text-2xl font-bold text-green-600">
              {formatPrice(statistics.revenue)}
            </p>
          </div>
        </div>

        {/* AUTRES STATISTIQUES */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">En préparation</p>
            <p className="mt-1 text-2xl font-bold">
              {statistics.preparingCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Expédiées</p>
            <p className="mt-1 text-2xl font-bold">
              {statistics.shippedCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Livrées</p>
            <p className="mt-1 text-2xl font-bold text-green-600">
              {statistics.deliveredCount}
            </p>
          </div>

          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Annulées</p>
            <p className="mt-1 text-2xl font-bold text-red-600">
              {statistics.cancelledCount}
            </p>
          </div>
        </div>

        {/* INFORMATIONS FINANCIÈRES */}
        <div className="mb-8 rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-bold text-gray-900">
            Indicateurs financiers
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">
                Panier moyen des commandes livrées
              </p>
              <p className="mt-1 text-xl font-bold text-gray-900">
                {formatPrice(statistics.averageBasket)}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Montant des commandes en attente
              </p>
              <p className="mt-1 text-xl font-bold text-yellow-600">
                {formatPrice(statistics.pendingAmount)}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-gray-400">
            Le chiffre des commandes livrées correspond au total des commandes
            dont le statut est « Livrée ». Il ne constitue pas une preuve de paiement.
          </p>
        </div>

        {/* RECHERCHE ET FILTRES */}
        <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-gray-900">
            Rechercher une commande
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nom, prénom, ville, téléphone, adresse ou numéro..."
                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
              >
                <option value="Tous">Tous les statuts</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-500">
              {filteredOrders.length} commande(s) trouvée(s)
            </p>

            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("Tous");
              }}
              className="text-sm font-semibold text-blue-600 hover:underline"
            >
              Effacer les filtres
            </button>
          </div>
        </div>

        {/* LISTE DES COMMANDES */}
        <div>
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            Liste des commandes
          </h2>

          {loading ? (
            <div className="rounded-xl bg-white p-10 text-center text-gray-500 shadow-sm">
              Chargement des commandes...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-xl bg-white p-10 text-center shadow-sm">
              <p className="text-lg font-semibold text-gray-700">
                Aucune commande trouvée.
              </p>
              <p className="mt-2 text-sm text-gray-500">
                Vérifie ta recherche ou modifie les filtres.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                >
                  {/* EN-TÊTE DE COMMANDE */}
                  <div className="flex flex-col justify-between gap-3 border-b border-gray-100 bg-gray-50 p-5 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">
                        Commande #{order.id}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {new Date(order.created_at).toLocaleString("fr-FR")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 text-sm font-semibold ${getStatusStyle(order.status)}`}
                      >
                        {order.status}
                      </span>

                      <p className="text-lg font-bold text-gray-900">
                        {formatPrice(order.total)}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-6 p-5 lg:grid-cols-2">
                    {/* INFORMATIONS CLIENT */}
                    <div>
                      <h4 className="mb-3 font-bold text-gray-800">
                        Informations du client
                      </h4>

                      <div className="space-y-2 text-sm text-gray-600">
                        <p>
                          <strong>Nom :</strong>{" "}
                          {order.customer_first_name}{" "}
                          {order.customer_last_name}
                        </p>

                        <p>
                          <strong>Téléphone :</strong> {order.phone}
                        </p>

                        <p>
                          <strong>Ville :</strong> {order.city}
                        </p>

                        <p>
                          <strong>Adresse :</strong> {order.address}
                        </p>
                      </div>
                    </div>

                    {/* ARTICLES COMMANDÉS */}
                    <div>
                      <h4 className="mb-3 font-bold text-gray-800">
                        Articles commandés
                      </h4>

                      <div className="space-y-3">
                        {(order.items || []).map((item, index) => (
                          <div
                            key={`${item.product_id}-${index}`}
                            className="rounded-lg border border-gray-100 p-3"
                          >
                            <p className="font-semibold text-gray-800">
                              {item.product_name}
                            </p>

                            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                              <span>
                                Taille : {item.size || "Non précisée"}
                              </span>
                              <span>
                                Couleur : {item.color || "Non précisée"}
                              </span>
                              <span>Quantité : {item.quantity}</span>
                            </div>

                            <p className="mt-2 text-sm font-semibold text-gray-700">
                              {formatPrice(item.price)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* MODIFICATION DU STATUT */}
                  <div className="flex flex-col justify-between gap-3 border-t border-gray-100 bg-gray-50 p-5 sm:flex-row sm:items-center">
                    <label className="font-semibold text-gray-700">
                      Modifier le statut :
                    </label>

                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        updateStatus(order.id, e.target.value)
                      }
                      className="rounded-lg border border-gray-300 bg-white px-4 py-2 outline-none focus:border-blue-500 disabled:opacity-50"
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    {updatingId === order.id && (
                      <span className="text-sm text-blue-600">
                        Mise à jour...
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

