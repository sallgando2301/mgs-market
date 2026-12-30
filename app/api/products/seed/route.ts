
import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { initialProducts } from "../../../products";
import { verifyAdminSession } from "../../../lib/auth/session";

export async function POST() {
  // Vérification administrateur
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

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      "SELECT COUNT(*) FROM products"
    );

    if (Number(existing.rows[0].count) > 0) {
      await client.query("ROLLBACK");

      return NextResponse.json({
        success: false,
        message: "La base contient déjà des produits.",
      });
    }

    for (const product of initialProducts) {
      await client.query(
        `INSERT INTO products
        (name, category, price, image, description, sizes, colors, label)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          product.name,
          product.category,
          product.price,
          product.image,
          product.description,
          product.sizes,
          product.colors,
          product.label || null,
        ]
      );
    }

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Transfert effectué avec succès !",
      total: initialProducts.length,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Erreur transfert :", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur pendant le transfert.",
      },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
