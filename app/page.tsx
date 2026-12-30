
"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { Product } from "./products";
import { formatPrice } from "./products";

type CartItem = {
  productId: number;
  size: string;
  color: string;
  quantity: number;
};

type OrderForm = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
};

type TrackedOrder = {
  id: number;
  status: string;
  created_at: string;
  total: string | number;
};

type ApiResult<T> = {
  success?: boolean;
  message?: string;
  order?: T;
  orderId?: number;
};

const TRACKING_STEPS = [
  "En attente",
  "Confirmée",
  "En préparation",
  "Expédiée",
  "Livrée",
];

const CATEGORIES = [
  {
    name: "Vêtements",
    image:
      "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=900",
    description: "T-shirts, chemises, jeans et pantalons",
  },
  {
    name: "Chaussures",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900",
    description: "Baskets et chaussures classiques",
  },
];

const INITIAL_ORDER_FORM: OrderForm = {
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  city: "Conakry",
};

async function readApiResponse<T>(response: Response): Promise<T> {
  const raw = await response.text();

  if (!raw) {
    throw new Error("Le serveur n'a renvoyé aucune réponse.");
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error("Le serveur a renvoyé une réponse invalide.");
  }
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [category, setCategory] = useState("Tous");
  const [search, setSearch] = useState("");
  const [size, setSize] = useState("Toutes");
  const [color, setColor] = useState("Toutes");
  const [sort, setSort] = useState("default");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [message, setMessage] = useState("");

  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderConfirmation, setOrderConfirmation] = useState("");

  const [showTracking, setShowTracking] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState("");
  const [trackingPhone, setTrackingPhone] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [trackedOrder, setTrackedOrder] =
    useState<TrackedOrder | null>(null);

  const [orderForm, setOrderForm] =
    useState<OrderForm>(INITIAL_ORDER_FORM);

  // CHARGEMENT DES PRODUITS
  const fetchProducts = useCallback(async (showLoader: boolean) => {
    if (showLoader) {
      setLoading(true);
    }

    setLoadError("");

    try {
      const response = await fetch("/api/products", {
        method: "GET",
        cache: "no-store",
      });

      const data = await readApiResponse<
        Product[] | {
          success?: boolean;
          products?: Product[];
          message?: string;
        }
      >(response);

      if (!response.ok) {
        const errorMessage =
          "message" in data ? data.message : undefined;

        throw new Error(
          errorMessage || "Impossible de récupérer les produits."
        );
      }

      const productList = Array.isArray(data)
        ? data
        : data.products;

      if (!Array.isArray(productList)) {
        throw new Error("Les données des produits sont invalides.");
      }

      setProducts(productList);
    } catch (error) {
      console.error("Erreur de chargement des produits :", error);

      setLoadError(
        error instanceof Error
          ? error.message
          : "Impossible de charger les produits. Vérifiez votre connexion."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // CHARGEMENT INITIAL
  useEffect(() => {
    let active = true;

    async function initialLoad() {
      try {
        const response = await fetch("/api/products", {
          method: "GET",
          cache: "no-store",
        });

        const data = await readApiResponse<
          Product[] | {
            success?: boolean;
            products?: Product[];
            message?: string;
          }
        >(response);

        if (!response.ok) {
          const errorMessage =
            "message" in data ? data.message : undefined;

          throw new Error(
            errorMessage || "Impossible de récupérer les produits."
          );
        }

        const productList = Array.isArray(data)
          ? data
          : data.products;

        if (!Array.isArray(productList)) {
          throw new Error("Les données des produits sont invalides.");
        }

        if (active) {
          setProducts(productList);
          setLoadError("");
        }
      } catch (error) {
        console.error("Erreur de chargement :", error);

        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Impossible de charger les produits. Vérifiez votre connexion."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initialLoad();

    return () => {
      active = false;
    };
  }, []);

  // FILTRAGE DES PRODUITS
  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesCategory =
        category === "Tous" || product.category === category;

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesSize =
        size === "Toutes" || product.sizes.includes(size);

      const matchesColor =
        color === "Toutes" || product.colors.includes(color);

      return (
        matchesCategory &&
        matchesSearch &&
        matchesSize &&
        matchesColor
      );
    });

    if (sort === "ascending") {
      result = [...result].sort((a, b) => a.price - b.price);
    }

    if (sort === "descending") {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [products, category, search, size, color, sort]);

  // NOTIFICATION
  function notify(text: string) {
    setMessage(text);

    window.setTimeout(() => {
      setMessage((current) => (current === text ? "" : current));
    }, 3000);
  }

  // OUVRIR UNE FICHE PRODUIT
  function openProduct(product: Product) {
    setSelectedProduct(product);
    setSelectedSize("");
    setSelectedColor("");
  }

  // AJOUTER AU PANIER
  function addToCart() {
    if (!selectedProduct) return;

    if (!selectedSize || !selectedColor) {
      notify("Veuillez choisir une taille et une couleur.");
      return;
    }

    setCart((current) => {
      const existingItem = current.find(
        (item) =>
          item.productId === selectedProduct.id &&
          item.size === selectedSize &&
          item.color === selectedColor
      );

      if (existingItem) {
        return current.map((item) =>
          item.productId === selectedProduct.id &&
          item.size === selectedSize &&
          item.color === selectedColor
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          productId: selectedProduct.id,
          size: selectedSize,
          color: selectedColor,
          quantity: 1,
        },
      ];
    });

    setSelectedProduct(null);
    notify("Votre article a été ajouté au panier !");
  }

  // MODIFIER LA QUANTITÉ
  function updateCartQuantity(
    productId: number,
    itemSize: string,
    itemColor: string,
    change: number
  ) {
    setCart((current) =>
      current.map((item) => {
        if (
          item.productId === productId &&
          item.size === itemSize &&
          item.color === itemColor
        ) {
          return {
            ...item,
            quantity: Math.max(1, item.quantity + change),
          };
        }

        return item;
      })
    );
  }

  // SUPPRIMER UN ARTICLE
  function removeCartItem(
    productId: number,
    itemSize: string,
    itemColor: string
  ) {
    setCart((current) =>
      current.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.size === itemSize &&
            item.color === itemColor
          )
      )
    );
  }

  // NOMBRE TOTAL D'ARTICLES
  const cartItemCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // TOTAL DU PANIER
  const cartTotal = cart.reduce((total, item) => {
    const product = products.find(
      (product) => product.id === item.productId
    );

    return total + (product?.price || 0) * item.quantity;
  }, 0);

  // MODIFIER LE FORMULAIRE
  function updateOrderForm(
    field: keyof OrderForm,
    value: string
  ) {
    setOrderForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  // ENREGISTRER UNE COMMANDE
  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingOrder) return;

    if (cart.length === 0) {
      setOrderError("Votre panier est vide.");
      return;
    }

    setSubmittingOrder(true);
    setOrderError("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...orderForm,
          items: cart,
        }),
      });

      const result = await readApiResponse<ApiResult<TrackedOrder>>(
        response
      );

      if (!response.ok || !result.success || !result.orderId) {
        throw new Error(
          result.message || "Impossible d'enregistrer la commande."
        );
      }

      setOrderConfirmation(
        `Votre commande n°${result.orderId} a été enregistrée avec succès.`
      );

      setCart([]);
      setShowCheckout(false);
      setShowCart(false);
      setSelectedProduct(null);
      setOrderForm(INITIAL_ORDER_FORM);
    } catch (error) {
      console.error("Erreur lors de la commande :", error);

      setOrderError(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l'enregistrement."
      );
    } finally {
      setSubmittingOrder(false);
    }
  }

  // SUIVI D'UNE COMMANDE
  async function trackOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (trackingLoading) return;

    setTrackingLoading(true);
    setTrackingError("");
    setTrackedOrder(null);

    try {
      const response = await fetch("/api/orders/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId: trackingOrderId.trim(),
          phone: trackingPhone.trim(),
        }),
      });

      const result = await readApiResponse<ApiResult<TrackedOrder>>(
        response
      );

      if (!response.ok || !result.success || !result.order) {
        throw new Error(
          result.message || "Impossible de retrouver cette commande."
        );
      }

      setTrackedOrder(result.order);
    } catch (error) {
      console.error("Erreur de suivi :", error);

      setTrackingError(
        error instanceof Error
          ? error.message
          : "Impossible de retrouver cette commande."
      );
    } finally {
      setTrackingLoading(false);
    }
  }

  function openTracking() {
    setShowTracking(true);
    setTrackingError("");
    setTrackedOrder(null);
    setShowMobileMenu(false);
  }

  function resetFilters() {
    setCategory("Tous");
    setSearch("");
    setSize("Toutes");
    setColor("Toutes");
    setSort("default");
  }

  // ÉCRAN DE CHARGEMENT
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-4">
        <p className="text-center font-semibold text-[#1769AA]">
          Chargement de MGS Market...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#F5F7FA] text-[#172B4D]">
      {/* NAVIGATION */}
      <header className="sticky top-0 z-40 border-b bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-5 sm:py-4">
          <Link
            href="/"
            className="shrink-0 text-lg font-extrabold text-[#1769AA] sm:text-2xl"
          >
            MGS <span className="text-[#172B4D]">MARKET</span>
          </Link>

          <nav className="hidden items-center gap-6 font-medium md:flex">
            <Link href="/" className="text-[#1769AA] hover:text-[#12558B]">
              Accueil
            </Link>
            <a href="#produits" className="hover:text-[#1769AA]">
              Nos produits
            </a>
            <a href="#apropos" className="hover:text-[#1769AA]">
              À propos
            </a>
            <button
              type="button"
              onClick={openTracking}
              className="font-semibold text-[#1769AA] hover:text-[#12558B]"
            >
              Suivre ma commande
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openTracking}
              className="hidden rounded-lg border border-[#1769AA] px-3 py-2 text-xs font-semibold text-[#1769AA] sm:block md:hidden"
            >
              Suivi
            </button>

            <button
              type="button"
              onClick={() => setShowCart(true)}
              className="rounded-full bg-[#1769AA] px-3 py-2 text-xs font-semibold text-white hover:bg-[#12558B] sm:px-5 sm:py-2.5 sm:text-sm"
            >
              Panier ({cartItemCount})
            </button>

            <button
              type="button"
              onClick={() => setShowMobileMenu((current) => !current)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-xl text-[#1769AA] md:hidden"
              aria-label="Ouvrir le menu"
              aria-expanded={showMobileMenu}
            >
              {showMobileMenu ? "×" : "☰"}
            </button>
          </div>
        </div>

        {showMobileMenu && (
          <nav className="border-t bg-white px-4 py-4 shadow-lg md:hidden">
            <div className="flex flex-col gap-3 font-medium">
              <Link
                href="/"
                onClick={() => setShowMobileMenu(false)}
                className="rounded-lg px-3 py-3 hover:bg-blue-50"
              >
                Accueil
              </Link>
              <a
                href="#produits"
                onClick={() => setShowMobileMenu(false)}
                className="rounded-lg px-3 py-3 hover:bg-blue-50"
              >
                Nos produits
              </a>
              <a
                href="#apropos"
                onClick={() => setShowMobileMenu(false)}
                className="rounded-lg px-3 py-3 hover:bg-blue-50"
              >
                À propos
              </a>
              <button
                type="button"
                onClick={openTracking}
                className="rounded-lg bg-blue-50 px-3 py-3 text-left font-semibold text-[#1769AA]"
              >
                Suivre ma commande
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* NOTIFICATION */}
      {message && (
        <div
          role="status"
          className="fixed left-3 right-3 top-20 z-[120] rounded-xl bg-[#172B4D] px-4 py-3 text-center text-sm text-white shadow-xl sm:left-auto sm:right-5 sm:w-auto sm:text-left"
        >
          {message}
        </div>
      )}

      {/* ACCUEIL */}
      <section className="bg-gradient-to-r from-[#102A43] to-[#1769AA] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-2 md:gap-8 md:py-28">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200 sm:text-sm sm:tracking-[0.25em]">
              Le style au masculin
            </p>

            <h1 className="mb-5 text-3xl font-extrabold leading-tight sm:text-4xl md:mb-6 md:text-6xl">
              Affirmez votre style avec MGS Market.
            </h1>

            <p className="mb-6 max-w-lg text-base leading-7 text-blue-100 sm:text-lg sm:leading-8 md:mb-8">
              Découvrez notre sélection de vêtements et de chaussures
              pour hommes. Un style moderne, simple et élégant.
            </p>

            <a
              href="#produits"
              className="inline-block w-full rounded-lg bg-white px-6 py-3 text-center font-bold text-[#1769AA] hover:bg-blue-50 sm:w-auto sm:px-8 sm:py-4"
            >
              Découvrir la collection
            </a>
          </div>

          <div>
            <Image
              src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1100"
              alt="Collection de mode masculine"
              width={1100}
              height={700}
              unoptimized
              className="h-56 w-full rounded-2xl object-cover shadow-2xl sm:h-80 md:h-[390px]"
            />
          </div>
        </div>
      </section>

      {/* CATÉGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-5 sm:py-12">
        <div className="mb-6 text-center sm:mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1769AA] sm:text-sm">
            Notre univers
          </p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
            Nos catégories
          </h2>
        </div>

        <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
          {CATEGORIES.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                setCategory(item.name);
                document.getElementById("produits")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              className="group relative h-48 w-full overflow-hidden rounded-2xl text-left sm:h-64"
            >
              <Image
                src={item.image}
                alt={item.name}
                width={900}
                height={600}
                unoptimized
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/45" />
              <div className="absolute bottom-5 left-5 text-white sm:bottom-7 sm:left-7">
                <h3 className="text-2xl font-bold sm:text-3xl">
                  {item.name}
                </h3>
                <p className="mt-2 text-sm sm:text-base">
                  {item.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* CATALOGUE */}
      <section
        id="produits"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-5 sm:py-12"
      >
        <div className="mb-6 sm:mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1769AA] sm:text-sm">
            Notre sélection
          </p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
            Nos produits pour hommes
          </h2>
        </div>

        {/* FILTRES */}
        <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl bg-white p-3 shadow-sm sm:mb-8 sm:grid-cols-2 sm:gap-4 sm:p-5 lg:grid-cols-4">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher un produit..."
            aria-label="Rechercher un produit"
            className="min-w-0 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#1769AA] sm:px-4"
          />

          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filtrer par catégorie"
            className="min-w-0 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm sm:px-4"
          >
            <option value="Tous">Toutes les catégories</option>
            <option value="Vêtements">Vêtements</option>
            <option value="Chaussures">Chaussures</option>
          </select>

          <select
            value={size}
            onChange={(event) => setSize(event.target.value)}
            aria-label="Filtrer par taille"
            className="min-w-0 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm sm:px-4"
          >
            <option value="Toutes">Toutes les tailles</option>
            {[
              "S",
              "M",
              "L",
              "XL",
              "XXL",
              "40",
              "41",
              "42",
              "43",
              "44",
              "45",
            ].map((item) => (
              <option key={item} value={item}>
                Taille {item}
              </option>
            ))}
          </select>

          <select
            value={color}
            onChange={(event) => setColor(event.target.value)}
            aria-label="Filtrer par couleur"
            className="min-w-0 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm sm:px-4"
          >
            <option value="Toutes">Toutes les couleurs</option>
            {[
              "Noir",
              "Blanc",
              "Bleu",
              "Gris",
              "Rouge",
              "Marron",
              "Beige",
            ].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            aria-label="Trier les produits"
            className="min-w-0 w-full rounded-lg border border-gray-200 px-3 py-3 text-sm sm:col-span-2 sm:px-4 lg:col-span-4"
          >
            <option value="default">Trier les produits</option>
            <option value="ascending">Prix croissant</option>
            <option value="descending">Prix décroissant</option>
          </select>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-500">
            {filteredProducts.length} produit(s) trouvé(s)
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-semibold text-[#1769AA] hover:underline"
          >
            Réinitialiser
          </button>
        </div>

        {/* ERREUR DE CHARGEMENT */}
        {loadError ? (
          <div className="rounded-2xl bg-white px-4 py-12 text-center">
            <p className="font-semibold text-red-600">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchProducts(true)}
              className="mt-4 rounded-lg bg-[#1769AA] px-6 py-3 font-semibold text-white"
            >
              Réessayer
            </button>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="group min-w-0 overflow-hidden rounded-xl bg-white shadow-sm transition hover:shadow-xl sm:rounded-2xl"
              >
                <button
                  type="button"
                  onClick={() => openProduct(product)}
                  className="relative block h-40 w-full overflow-hidden bg-gray-100 sm:h-64"
                  aria-label={`Voir ${product.name}`}
                >
                  <Image
                    src={product.image}
                    alt={product.name}
                    width={600}
                    height={600}
                    unoptimized
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                  {product.label && (
                    <span className="absolute left-2 top-2 max-w-[85%] truncate rounded-full bg-[#1769AA] px-2 py-1 text-[10px] font-bold text-white sm:left-3 sm:top-3 sm:px-3 sm:text-xs">
                      {product.label}
                    </span>
                  )}
                </button>

                <div className="p-3 sm:p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1769AA] sm:text-xs">
                    {product.category}
                  </p>

                  <button
                    type="button"
                    onClick={() => openProduct(product)}
                    className="mt-1 line-clamp-2 min-h-10 text-left text-sm font-bold hover:text-[#1769AA] sm:mt-2 sm:text-lg"
                  >
                    {product.name}
                  </button>

                  <p className="mt-2 break-words text-sm font-extrabold sm:text-xl">
                    {formatPrice(product.price)}
                  </p>

                  <button
                    type="button"
                    onClick={() => openProduct(product)}
                    className="mt-3 w-full rounded-lg border border-[#1769AA] px-2 py-2 text-xs font-semibold text-[#1769AA] hover:bg-blue-50 sm:mt-4 sm:py-3 sm:text-sm"
                  >
                    Voir le produit
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white py-16 text-center">
            <p className="text-lg font-semibold">Aucun produit trouvé.</p>
            <p className="mt-2 text-gray-500">
              Modifiez vos filtres pour afficher des produits.
            </p>
          </div>
        )}
      </section>

      {/* FICHE PRODUIT */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/60 p-0 sm:items-center sm:p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Détails de ${selectedProduct.name}`}
            className="relative my-auto grid max-h-[95dvh] w-full max-w-4xl gap-4 overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl sm:rounded-2xl sm:p-6 md:grid-cols-2 md:gap-7 md:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-white px-3 py-2 text-xl shadow hover:bg-gray-100"
              aria-label="Fermer"
            >
              ×
            </button>

            <div className="overflow-hidden rounded-xl bg-gray-100">
              <Image
                src={selectedProduct.image}
                alt={selectedProduct.name}
                width={800}
                height={800}
                unoptimized
                className="h-56 w-full rounded-xl object-cover sm:h-72 md:h-full md:max-h-[480px] md:min-h-[300px]"
              />
            </div>

            <div className="py-2 sm:py-3">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#1769AA]">
                {selectedProduct.category}
              </p>

              <h2 className="mt-2 pr-8 text-2xl font-extrabold sm:mt-3 sm:text-3xl">
                {selectedProduct.name}
              </h2>

              <p className="mt-3 text-xl font-extrabold text-[#1769AA] sm:mt-4 sm:text-2xl">
                {formatPrice(selectedProduct.price)}
              </p>

              <p className="mt-4 text-sm leading-6 text-gray-600 sm:mt-5 sm:text-base sm:leading-7">
                {selectedProduct.description}
              </p>

              <div className="mt-5 sm:mt-7">
                <h3 className="mb-3 font-bold">Choisir une taille</h3>

                <div className="flex flex-wrap gap-2">
                  {selectedProduct.sizes.map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setSelectedSize(item)}
                      aria-pressed={selectedSize === item}
                      className={`min-w-11 rounded-lg border px-3 py-2 text-sm font-semibold sm:px-4 ${
                        selectedSize === item
                          ? "border-[#1769AA] bg-[#1769AA] text-white"
                          : "border-gray-300 hover:border-[#1769AA]"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 sm:mt-7">
                <h3 className="mb-3 font-bold">Choisir une couleur</h3>

                <div className="flex flex-wrap gap-2">
                  {selectedProduct.colors.map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setSelectedColor(item)}
                      aria-pressed={selectedColor === item}
                      className={`rounded-lg border px-3 py-2 text-sm font-semibold sm:px-4 ${
                        selectedColor === item
                          ? "border-[#1769AA] bg-[#1769AA] text-white"
                          : "border-gray-300 hover:border-[#1769AA]"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={addToCart}
                className="mt-7 w-full rounded-lg bg-[#1769AA] py-3 font-bold text-white transition hover:bg-[#12558B] sm:mt-9 sm:py-4"
              >
                Ajouter au panier
              </button>

              <p className="mt-3 text-center text-xs text-gray-500">
                Vérifiez votre taille et votre couleur avant l&apos;ajout.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* PANIER */}
      {showCart && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-stretch sm:justify-end"
          onClick={() => setShowCart(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mon panier"
            className="flex h-[95dvh] w-full max-w-md flex-col rounded-t-2xl bg-white p-4 shadow-2xl sm:h-full sm:rounded-none sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-4 sm:pb-5">
              <h2 className="text-xl font-bold sm:text-2xl">
                Mon panier ({cartItemCount})
              </h2>

              <button
                type="button"
                onClick={() => setShowCart(false)}
                className="text-3xl text-gray-500 hover:text-black"
                aria-label="Fermer le panier"
              >
                ×
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="mt-10 text-center text-gray-500">
                Votre panier est vide.
              </p>
            ) : (
              <>
                <div className="min-h-0 flex-1 overflow-y-auto py-4 sm:py-5">
                  {cart.map((item) => {
                    const product = products.find(
                      (product) => product.id === item.productId
                    );

                    if (!product) return null;

                    return (
                      <div
                        key={`${item.productId}-${item.size}-${item.color}`}
                        className="flex gap-3 border-b py-4 sm:gap-4"
                      >
                        <Image
                          src={product.image}
                          alt={product.name}
                          width={160}
                          height={160}
                          unoptimized
                          loading="lazy"
                          className="h-16 w-16 shrink-0 rounded-lg object-cover sm:h-20 sm:w-20"
                        />

                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-sm font-bold sm:text-base">
                            {product.name}
                          </h3>

                          <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                            Taille : {item.size}
                          </p>

                          <p className="text-xs text-gray-500 sm:text-sm">
                            Couleur : {item.color}
                          </p>

                          <p className="mt-2 text-sm font-bold">
                            {formatPrice(product.price)} / unité
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-gray-600">
                              Quantité :
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(
                                  item.productId,
                                  item.size,
                                  item.color,
                                  -1
                                )
                              }
                              disabled={item.quantity <= 1}
                              aria-label="Diminuer la quantité"
                              className="h-8 w-8 rounded-lg border border-gray-300 font-bold disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              −
                            </button>

                            <span className="min-w-6 text-center text-sm font-bold">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateCartQuantity(
                                  item.productId,
                                  item.size,
                                  item.color,
                                  1
                                )
                              }
                              aria-label="Augmenter la quantité"
                              className="h-8 w-8 rounded-lg border border-gray-300 font-bold"
                            >
                              +
                            </button>
                          </div>

                          <p className="mt-2 text-sm font-extrabold text-[#1769AA]">
                            Sous-total :{" "}
                            {formatPrice(product.price * item.quantity)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeCartItem(
                              item.productId,
                              item.size,
                              item.color
                            )
                          }
                          className="shrink-0 text-xs text-red-600 hover:underline sm:text-sm"
                        >
                          Supprimer
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t pt-4 sm:pt-5">
                  <div className="flex justify-between gap-2 text-base font-bold sm:text-lg">
                    <span>Total</span>
                    <span>{formatPrice(cartTotal)}</span>
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    Les frais de livraison seront confirmés séparément.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setOrderError("");
                      setShowCart(false);
                      setShowCheckout(true);
                    }}
                    className="mt-4 w-full rounded-lg bg-[#1769AA] py-3 font-bold text-white hover:bg-[#12558B] sm:mt-5 sm:py-4"
                  >
                    Commander
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* FORMULAIRE DE COMMANDE */}
      {showCheckout && (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto bg-black/60 p-0 sm:items-center sm:p-4"
          onClick={() => {
            if (!submittingOrder) setShowCheckout(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Finaliser ma commande"
            className="my-auto max-h-[95dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl sm:rounded-2xl sm:p-6 md:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-[#1769AA]">
                  MGS Market
                </p>
                <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
                  Finaliser ma commande
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowCheckout(false)}
                disabled={submittingOrder}
                className="shrink-0 rounded-full bg-gray-100 px-3 py-2 text-xl hover:bg-gray-200 disabled:opacity-50"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitOrder} className="space-y-4 sm:space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Prénom
                  </label>
                  <input
                    required
                    maxLength={100}
                    value={orderForm.firstName}
                    onChange={(event) =>
                      updateOrderForm("firstName", event.target.value)
                    }
                    placeholder="Votre prénom"
                    autoComplete="given-name"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1769AA]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Nom
                  </label>
                  <input
                    required
                    maxLength={100}
                    value={orderForm.lastName}
                    onChange={(event) =>
                      updateOrderForm("lastName", event.target.value)
                    }
                    placeholder="Votre nom"
                    autoComplete="family-name"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1769AA]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Numéro de téléphone
                </label>
                <input
                  required
                  type="tel"
                  maxLength={30}
                  value={orderForm.phone}
                  onChange={(event) =>
                    updateOrderForm("phone", event.target.value)
                  }
                  placeholder="+224 6XX XX XX XX"
                  autoComplete="tel"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1769AA]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Ville
                </label>
                <input
                  required
                  maxLength={100}
                  value={orderForm.city}
                  onChange={(event) =>
                    updateOrderForm("city", event.target.value)
                  }
                  placeholder="Conakry, Kindia, Labé..."
                  autoComplete="address-level2"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1769AA]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Adresse de livraison
                </label>
                <textarea
                  required
                  maxLength={1000}
                  rows={3}
                  value={orderForm.address}
                  onChange={(event) =>
                    updateOrderForm("address", event.target.value)
                  }
                  placeholder="Commune, quartier, secteur et indication pour trouver votre adresse..."
                  autoComplete="street-address"
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1769AA]"
                />
              </div>

              {/* RÉCAPITULATIF */}
              <div className="rounded-xl bg-[#F5F7FA] p-4 sm:p-5">
                <h3 className="mb-3 font-bold">Récapitulatif</h3>

                <div className="max-h-40 space-y-3 overflow-y-auto">
                  {cart.map((item) => {
                    const product = products.find(
                      (product) => product.id === item.productId
                    );

                    if (!product) return null;

                    return (
                      <div
                        key={`${item.productId}-${item.size}-${item.color}`}
                        className="flex justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="break-words font-semibold">
                            {product.name}
                          </p>
                          <p className="text-gray-500">
                            Taille : {item.size} · Couleur : {item.color}
                          </p>
                          <p className="text-gray-500">
                            Quantité : {item.quantity}
                          </p>
                        </div>

                        <span className="shrink-0 text-right font-semibold">
                          {formatPrice(product.price * item.quantity)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex justify-between gap-2 border-t pt-4 text-base font-extrabold sm:text-lg">
                  <span>Total produits</span>
                  <span>{formatPrice(cartTotal)}</span>
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Les frais de livraison seront confirmés séparément.
                </p>
              </div>

              {orderError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700"
                >
                  {orderError}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingOrder || cart.length === 0}
                className="w-full rounded-lg bg-[#1769AA] py-3 font-bold text-white hover:bg-[#12558B] disabled:cursor-not-allowed disabled:bg-gray-400 sm:py-4"
              >
                {submittingOrder
                  ? "Enregistrement de la commande..."
                  : "Confirmer ma commande"}
              </button>

              <p className="text-center text-xs text-gray-500">
                Vérifiez vos coordonnées avant de confirmer.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* SUIVI DE COMMANDE */}
      {showTracking && (
        <div
          className="fixed inset-0 z-[110] flex items-end justify-center overflow-y-auto bg-black/60 p-0 sm:items-center sm:p-4"
          onClick={() => {
            if (!trackingLoading) setShowTracking(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Suivi de commande"
            className="my-auto max-h-[95dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl sm:rounded-2xl sm:p-6 md:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-[#1769AA]">
                  MGS Market
                </p>
                <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
                  Suivi de commande
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  Consultez l&apos;avancement de votre commande.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowTracking(false)}
                disabled={trackingLoading}
                className="shrink-0 rounded-full bg-gray-100 px-3 py-2 text-xl hover:bg-gray-200 disabled:opacity-50"
                aria-label="Fermer le suivi"
              >
                ×
              </button>
            </div>

            {!trackedOrder ? (
              <form onSubmit={trackOrder} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Numéro de commande
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={trackingOrderId}
                    onChange={(event) =>
                      setTrackingOrderId(event.target.value)
                    }
                    placeholder="Exemple : 2"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1769AA]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Numéro de téléphone utilisé lors de la commande
                  </label>
                  <input
                    required
                    type="tel"
                    value={trackingPhone}
                    onChange={(event) =>
                      setTrackingPhone(event.target.value)
                    }
                    placeholder="+224 6XX XX XX XX"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#1769AA]"
                  />
                </div>

                {trackingError && (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700"
                  >
                    {trackingError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={trackingLoading}
                  className="w-full rounded-lg bg-[#1769AA] py-3 font-bold text-white hover:bg-[#12558B] disabled:cursor-not-allowed disabled:bg-gray-400 sm:py-4"
                >
                  {trackingLoading
                    ? "Recherche en cours..."
                    : "Consulter ma commande"}
                </button>

                <p className="text-center text-xs text-gray-500">
                  Pour protéger vos informations, ces deux éléments sont nécessaires.
                </p>
              </form>
            ) : (
              <div>
                <div className="rounded-xl bg-[#F5F7FA] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-gray-500">
                        Numéro de commande
                      </p>
                      <p className="text-2xl font-extrabold text-[#1769AA]">
                        #{trackedOrder.id}
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-100 px-3 py-2 text-sm font-bold text-[#1769AA]">
                      {trackedOrder.status}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 border-t border-gray-200 pt-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-gray-500">
                        Date de commande
                      </p>
                      <p className="mt-1 font-semibold">
                        {new Date(
                          trackedOrder.created_at
                        ).toLocaleDateString("fr-FR", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-500">
                        Total produits
                      </p>
                      <p className="mt-1 font-bold">
                        {formatPrice(Number(trackedOrder.total))}
                      </p>
                    </div>
                  </div>
                </div>

                {trackedOrder.status === "Annulée" ? (
                  <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700">
                    Cette commande a été annulée. Veuillez contacter notre équipe pour plus d&apos;informations.
                  </div>
                ) : (
                  <div className="mt-7">
                    <h3 className="mb-5 font-bold">
                      Progression de votre commande
                    </h3>

                    <div className="space-y-4">
                      {TRACKING_STEPS.map((step, index) => {
                        const currentStep = TRACKING_STEPS.indexOf(
                          trackedOrder.status
                        );

                        const completed =
                          currentStep >= 0 && currentStep >= index;

                        return (
                          <div
                            key={step}
                            className="flex items-center gap-3"
                          >
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold ${
                                completed
                                  ? "bg-[#1769AA] text-white"
                                  : "bg-gray-100 text-gray-400"
                              }`}
                            >
                              {completed ? "✓" : index + 1}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p
                                className={`font-semibold ${
                                  completed
                                    ? "text-[#1769AA]"
                                    : "text-gray-400"
                                }`}
                              >
                                {step}
                              </p>

                              {trackedOrder.status === step && (
                                <p className="text-xs text-gray-500">
                                  Statut actuel
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {!TRACKING_STEPS.includes(trackedOrder.status) && (
                      <p className="mt-4 rounded-lg bg-gray-100 p-3 text-sm text-gray-700">
                        Statut actuel : {trackedOrder.status}
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setTrackedOrder(null);
                    setTrackingError("");
                  }}
                  className="mt-7 w-full rounded-lg border border-[#1769AA] py-3 font-semibold text-[#1769AA] hover:bg-blue-50"
                >
                  Rechercher une autre commande
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONFIRMATION */}
      {orderConfirmation && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Commande confirmée"
            className="my-auto w-full max-w-md rounded-2xl bg-white p-5 text-center shadow-2xl sm:p-8"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
              ✓
            </div>

            <h2 className="mt-5 text-xl font-extrabold sm:text-2xl">
              Commande confirmée !
            </h2>

            <p className="mt-4 text-sm leading-7 text-gray-600 sm:text-base">
              {orderConfirmation}
            </p>

            <p className="mt-3 text-sm text-gray-500">
              Notre équipe pourra vous contacter pour confirmer la livraison.
            </p>

            <button
              type="button"
              onClick={() => setOrderConfirmation("")}
              className="mt-7 w-full rounded-lg bg-[#1769AA] py-3 font-bold text-white hover:bg-[#12558B] sm:py-4"
            >
              Continuer mes achats
            </button>
          </div>
        </div>
      )}

      {/* À PROPOS */}
      <section id="apropos" className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#1769AA] sm:text-sm">
            À propos de nous
          </p>

          <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
            Bienvenue chez MGS Market
          </h2>

          <p className="mt-5 text-base leading-7 text-gray-600 sm:text-lg sm:leading-8">
            MGS Market est une boutique dédiée à la mode masculine.
            Notre objectif est de proposer une sélection de vêtements et
            de chaussures pour accompagner les hommes dans leur style au quotidien.
          </p>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#102A43] px-4 py-8 text-center text-white sm:px-5 sm:py-10">
        <h2 className="text-xl font-extrabold sm:text-2xl">
          MGS MARKET
        </h2>

        <p className="mt-3 text-sm text-blue-100">
          La mode masculine, simplement.
        </p>

        <div className="mt-6 border-t border-white/20 pt-6 text-xs text-blue-200 sm:text-sm">
          © {new Date().getFullYear()} MGS Market. Tous droits réservés.
        </div>
      </footer>
    </main>
  );
}
