
import { NextResponse } from "next/server";
import { pool } from "../../lib/db";
import { verifyAdminSession } from "../../lib/auth/session";

// Vérification de l'accès administrateur
async function requireAdmin() {
  const isAdmin = await verifyAdminSession();

  if (!isAdmin) {
    return NextResponse.json(
      {
        success: false,
        message: "Accès réservé à l'administrateur.",
      },
      { status: 401 }
    );
  }

  return null;
}

// 1. RÉCUPÉRER LES PRODUITS (PUBLIC)
export async function GET() {
  try {
    const result = await pool.query(`
      SELECT id, name, category, price, image,
             description, sizes, colors, label
      FROM products
      ORDER BY created_at DESC
    `);

    const products = result.rows.map((product) => ({
      ...product,
      price: Number(product.price),
    }));

    return NextResponse.json(products);
  } catch (error) {
    console.error("Erreur lecture produits :", error);

    return NextResponse.json(
      { message: "Impossible de récupérer les produits." },
      { status: 500 }
    );
  }
}

// 2. AJOUTER UN PRODUIT (ADMIN)
export async function POST(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const product = await request.json();

    const {
      name,
      category,
      price,
      image,
      description,
      sizes,
      colors,
      label,
    } = product;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !["Vêtements", "Chaussures"].includes(category) ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0 ||
      !image
    ) {
      return NextResponse.json(
        { message: "Informations du produit invalides." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO products
       (name, category, price, image, description, sizes, colors, label)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        name.trim(),
        category,
        Number(price),
        image,
        description || "",
        Array.isArray(sizes) ? sizes : [],
        Array.isArray(colors) ? colors : [],
        label || null,
      ]
    );

    return NextResponse.json(
      {
        ...result.rows[0],
        price: Number(result.rows[0].price),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur ajout produit :", error);

    return NextResponse.json(
      { message: "Impossible d'enregistrer le produit." },
      { status: 500 }
    );
  }
}

// 3. MODIFIER UN PRODUIT (ADMIN)
export async function PUT(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const product = await request.json();

    const {
      id,
      name,
      category,
      price,
      image,
      description,
      sizes,
      colors,
      label,
    } = product;

    if (
      !Number.isInteger(Number(id)) ||
      Number(id) <= 0 ||
      typeof name !== "string" ||
      !name.trim() ||
      !["Vêtements", "Chaussures"].includes(category) ||
      !Number.isFinite(Number(price)) ||
      Number(price) <= 0 ||
      !image
    ) {
      return NextResponse.json(
        { message: "Informations invalides." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE products
       SET name=$1, category=$2, price=$3, image=$4,
           description=$5, sizes=$6, colors=$7, label=$8
       WHERE id=$9
       RETURNING *`,
      [
        name.trim(),
        category,
        Number(price),
        image,
        description || "",
        Array.isArray(sizes) ? sizes : [],
        Array.isArray(colors) ? colors : [],
        label || null,
        Number(id),
      ]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { message: "Produit introuvable." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...result.rows[0],
      price: Number(result.rows[0].price),
    });
  } catch (error) {
    console.error("Erreur modification :", error);

    return NextResponse.json(
      { message: "Erreur pendant la modification." },
      { status: 500 }
    );
  }
}

// 4. SUPPRIMER UN PRODUIT (ADMIN)
export async function DELETE(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const id = Number(
      new URL(request.url).searchParams.get("id")
    );

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Identifiant invalide." },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "DELETE FROM products WHERE id=$1 RETURNING id",
      [id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { message: "Produit introuvable." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Produit supprimé.",
    });
  } catch (error) {
    console.error("Erreur suppression :", error);

    return NextResponse.json(
      { message: "Erreur pendant la suppression." },
      { status: 500 }
    );
  }
}
