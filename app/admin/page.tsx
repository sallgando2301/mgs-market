"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "../products";
import { formatPrice } from "../products";

async function readApiResponse(response: Response) {
  const text = await response.text();

  if (!text) {
    throw new Error(
      `Le serveur a renvoyÃ© une rÃ©ponse vide (HTTP ${response.status}).`
    );
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `RÃ©ponse invalide du serveur (HTTP ${response.status}).`
    );
  }
}

export default function AdminPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<Product["category"]>("V\u00eatements");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");
  const [sizes, setSizes] = useState("S, M, L, XL");
  const [colors, setColors] = useState("Noir, Blanc");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  // DÃ‰CONNEXION ADMINISTRATEUR
  async function handleLogout() {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("La dÃ©connexion a Ã©chouÃ©.");
      }

      router.replace("/login");
    } catch {
      alert("Impossible de se dÃ©connecter. RÃ©essaie.");
    }
  }

  // CHARGEMENT DES PRODUITS
  async function loadProducts() {
    try {
      setLoading(true);

      const response = await fetch("/api/products", {
        cache: "no-store",
      });

      const data = await readApiResponse(response);

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de rÃ©cupÃ©rer les produits."
        );
      }

      if (!Array.isArray(data)) {
        throw new Error("Format des produits invalide.");
      }

      setProducts(data);
      setError(false);
    } catch (err) {
      console.error("Erreur chargement :", err);

      setMessage(
        err instanceof Error
          ? err.message
          : "Erreur de chargement des produits."
      );

      setError(true);
    } finally {
      setLoading(false);
    }
  }

  // CHARGEMENT INITIAL
  useEffect(() => {
    let active = true;

    async function fetchInitialProducts() {
      try {
        const response = await fetch("/api/products", {
          cache: "no-store",
        });

        const data = await readApiResponse(response);

        if (!response.ok) {
          throw new Error(
            data.message || "Impossible de rÃ©cupÃ©rer les produits."
          );
        }

        if (!Array.isArray(data)) {
          throw new Error("Format des produits invalide.");
        }

        if (active) {
          setProducts(data);
          setError(false);
        }
      } catch (err) {
        console.error("Erreur chargement :", err);

        if (active) {
          setMessage(
            err instanceof Error
              ? err.message
              : "Erreur de chargement des produits."
          );

          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchInitialProducts();

    return () => {
      active = false;
    };
  }, []);

  // GESTION DES PHOTOS
  function handleImageChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("SÃ©lectionne un fichier image valide.");
      setError(true);
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("La photo ne doit pas dÃ©passer 10 Mo.");
      setError(true);
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const img = new window.Image();

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSize = 900;

        let width = img.width;
        let height = img.height;

        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");

        if (!context) {
          setMessage("Impossible de traiter cette image.");
          setError(true);
          return;
        }

        context.drawImage(img, 0, 0, width, height);

        const compressedImage = canvas.toDataURL(
          "image/jpeg",
          0.75
        );

        setImage(compressedImage);
        setMessage("Photo sÃ©lectionnÃ©e avec succÃ¨s !");
        setError(false);
      };

      img.onerror = () => {
        setMessage("Impossible de lire cette image.");
        setError(true);
      };

      img.src = String(reader.result);
    };

    reader.onerror = () => {
      setMessage("Erreur pendant la lecture de la photo.");
      setError(true);
    };

    reader.readAsDataURL(file);
  }

  // RÃ‰INITIALISATION DU FORMULAIRE
  function resetForm() {
    setName("");
    setCategory("V\u00eatements");
    setPrice("");
    setImage("");
    setDescription("");
    setSizes("S, M, L, XL");
    setColors("Noir, Blanc");
    setEditingId(null);
  }

  // AJOUT ET MODIFICATION
  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!name.trim() || !price || Number(price) <= 0 || !image) {
      setMessage("ComplÃ¨te les champs et ajoute une photo.");
      setError(true);
      return;
    }

    const product = {
      name: name.trim(),
      category,
      price: Number(price),
      image,
      description: description.trim(),
      sizes: sizes.split(",").map((s) => s.trim()).filter(Boolean),
      colors: colors.split(",").map((c) => c.trim()).filter(Boolean),
    };

    try {
      setSaving(true);
      setMessage("");

      const response = await fetch("/api/products", {
        method: editingId !== null ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          editingId !== null
            ? { ...product, id: editingId }
            : product
        ),
      });

      const result = await readApiResponse(response);

      if (!response.ok) {
        throw new Error(
          result.message || "Erreur d'enregistrement."
        );
      }

      setMessage(
        editingId !== null
          ? "Produit modifiÃ© avec succÃ¨s dans PostgreSQL !"
          : "Produit ajoutÃ© avec succÃ¨s dans PostgreSQL !"
      );

      setError(false);
      resetForm();
      await loadProducts();
    } catch (err) {
      console.error("Erreur enregistrement :", err);

      setMessage(
        err instanceof Error
          ? err.message
          : "Erreur pendant l'enregistrement."
      );

      setError(true);
    } finally {
      setSaving(false);
    }
  }

  // MODIFIER UN PRODUIT
  function editProduct(product: Product) {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category);
    setPrice(String(product.price));
    setImage(product.image);
    setDescription(product.description || "");
    setSizes((product.sizes || []).join(", "));
    setColors((product.colors || []).join(", "));
    setMessage("");
    setError(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // SUPPRIMER UN PRODUIT
  async function deleteProduct(id: number) {
    if (!window.confirm("Veux-tu vraiment supprimer ce produit ?")) {
      return;
    }

    try {
      const response = await fetch(`/api/products?id=${id}`, {
        method: "DELETE",
      });

      const result = await readApiResponse(response);

      if (!response.ok) {
        throw new Error(
          result.message || "Erreur de suppression."
        );
      }

      setMessage("Produit supprimÃ© de PostgreSQL.");
      setError(false);

      if (editingId === id) {
        resetForm();
      }

      await loadProducts();
    } catch (err) {
      console.error("Erreur suppression :", err);

      setMessage(
        err instanceof Error
          ? err.message
          : "Erreur pendant la suppression."
      );

      setError(true);
    }
  }

  const inputClass =
    "w-full min-w-0 rounded-xl border border-slate-300 bg-white p-3.5 text-base outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-2 block text-sm font-bold text-slate-700";

  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-100 px-3 py-5 sm:px-5 sm:py-8">
      <div className="mx-auto w-full max-w-6xl">

        {/* EN-TÃŠTE */}
        <header className="mb-6 flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h1 className="text-2xl font-extrabold text-blue-900 sm:text-3xl">
              MGS Market
            </h1>

            <p className="mt-1 text-sm text-slate-600 sm:text-base">
              Administration de ma boutique masculine
            </p>

            <p className="mt-2 text-xs font-semibold text-green-700 sm:text-sm">
              â— Base de donnÃ©es : PostgreSQL
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Link
              href="/"
              className="flex min-h-12 items-center justify-center rounded-xl bg-blue-700 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-blue-800"
            >
              â† Voir ma boutique
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-12 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700"
            >
              DÃ©connexion
            </button>
          </div>
        </header>

        {/* FORMULAIRE */}
        <section className="mb-8 rounded-2xl bg-white p-4 shadow-sm sm:mb-10 sm:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-slate-800 sm:text-2xl">
              {editingId !== null
                ? "Modifier le produit"
                : "Ajouter un produit"}
            </h2>

            {editingId !== null && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                Modification en cours
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={labelClass}>
                Nom du produit
              </label>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Exemple : Polo noir premium"
                className={inputClass}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  CatÃ©gorie
                </label>

                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as Product["category"]
                    )
                  }
                  className={inputClass}
                >
                  <option value="VÃªtements">VÃªtements</option>
                  <option value="Chaussures">Chaussures</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Prix (GNF)
                </label>

                <input
                  type="number"
                  min="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="180000"
                  className={inputClass}
                  required
                />
              </div>
            </div>

            {/* PHOTO */}
            <div>
              <label className={labelClass}>
                Photo du produit
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="w-full min-w-0 rounded-xl border border-slate-300 bg-white p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-bold file:text-blue-700"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500 sm:text-sm">
                Choisis une photo depuis ton tÃ©lÃ©phone ou ton ordinateur.
                Elle sera automatiquement optimisÃ©e.
              </p>

              {image && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <Image
                    src={image}
                    alt="AperÃ§u du produit"
                    width={900}
                    height={600}
                    unoptimized
                    className="mx-auto h-48 w-full max-w-xs rounded-xl object-contain sm:h-56"
                  />

                  <button
                    type="button"
                    onClick={() => setImage("")}
                    className="mt-3 w-full rounded-lg bg-red-50 px-4 py-3 text-sm font-bold text-red-600 sm:w-auto"
                  >
                    Retirer la photo
                  </button>
                </div>
              )}
            </div>

            {/* DESCRIPTION */}
            <div>
              <label className={labelClass}>
                Description
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="DÃ©cris ton produit..."
                rows={4}
                className={inputClass}
              />
            </div>

            {/* TAILLES ET COULEURS */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Tailles disponibles
                </label>

                <input
                  value={sizes}
                  onChange={(e) => setSizes(e.target.value)}
                  placeholder="S, M, L, XL"
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-slate-500">
                  SÃ©pare les tailles par des virgules.
                </p>
              </div>

              <div>
                <label className={labelClass}>
                  Couleurs disponibles
                </label>

                <input
                  value={colors}
                  onChange={(e) => setColors(e.target.value)}
                  placeholder="Noir, Blanc, Bleu"
                  className={inputClass}
                />

                <p className="mt-1 text-xs text-slate-500">
                  SÃ©pare les couleurs par des virgules.
                </p>
              </div>
            </div>

            {/* BOUTONS */}
            <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row">
              <button
                type="submit"
                disabled={saving}
                className="min-h-12 w-full rounded-xl bg-blue-700 px-6 py-3 font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {saving
                  ? "Enregistrement..."
                  : editingId !== null
                    ? "Enregistrer les modifications"
                    : "Ajouter le produit"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="min-h-12 w-full rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                RÃ©initialiser
              </button>
            </div>
          </form>

          {message && (
            <p
              role="alert"
              className={`mt-5 rounded-xl p-4 text-sm leading-6 ${
                error
                  ? "bg-red-50 text-red-700"
                  : "bg-blue-50 text-blue-800"
              }`}
            >
              {message}
            </p>
          )}
        </section>

        {/* LISTE DES PRODUITS */}
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-slate-800 sm:text-2xl">
                Mes produits
              </h2>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                GÃ¨re les produits de ta boutique.
              </p>
            </div>

            <span className="rounded-full bg-blue-100 px-3 py-2 text-sm font-bold text-blue-800">
              {products.length} produit(s)
            </span>
          </div>

          {loading ? (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-blue-700 shadow-sm">
              Chargement des produits depuis PostgreSQL...
            </p>
          ) : products.length === 0 ? (
            <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Aucun produit pour le moment.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="bg-slate-100">
                    <Image
                      src={product.image}
                      alt={product.name}
                      width={900}
                      height={600}
                      unoptimized
                      className="h-52 w-full object-contain sm:h-56"
                    />
                  </div>

                  <div className="p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                      {product.category}
                    </p>

                    <h3 className="mt-1 break-words text-base font-extrabold text-slate-900 sm:text-lg">
                      {product.name}
                    </h3>

                    <p className="mt-2 text-base font-extrabold text-blue-800">
                      {formatPrice(product.price)}
                    </p>

                    <div className="mt-3 space-y-1 text-xs leading-5 text-slate-500 sm:text-sm">
                      <p>
                        <strong className="text-slate-700">Tailles :</strong>{" "}
                        {(product.sizes || []).join(", ") || "Non renseignÃ©es"}
                      </p>

                      <p>
                        <strong className="text-slate-700">Couleurs :</strong>{" "}
                        {(product.colors || []).join(", ") || "Non renseignÃ©es"}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => editProduct(product)}
                        className="min-h-11 rounded-xl bg-amber-100 px-2 py-2 text-sm font-bold text-amber-800 transition hover:bg-amber-200"
                      >
                        Modifier
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteProduct(product.id)}
                        className="min-h-11 rounded-xl bg-red-100 px-2 py-2 text-sm font-bold text-red-700 transition hover:bg-red-200"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-10 border-t border-slate-200 py-5 text-center text-xs text-slate-500">
          Â© {new Date().getFullYear()} MGS Market â€” Administration
        </footer>
      </div>
    </main>
  );
}
