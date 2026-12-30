
import { NextResponse } from "next/server";
import { pool } from "../../lib/db";
import { verifyAdminSession } from "../../lib/auth/session";

type OrderItem = {
  productId: number;
  size: string;
  color: string;
  quantity: number;
};

type OrderRequest = {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  items: OrderItem[];
};

// ENREGISTRER UNE COMMANDE (PUBLIC)
export async function POST(request: Request) {
  let client;

  try {
    client = await pool.connect();

    const body: OrderRequest = await request.json();

    const {
      firstName,
      lastName,
      phone,
      address,
      city,
      items,
    } = body;

    if (
      !firstName?.trim() ||
      !lastName?.trim() ||
      !phone?.trim() ||
      !address?.trim() ||
      !city?.trim() ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Informations ou panier incomplets.",
        },
        { status: 400 }
      );
    }

    const productIds = [
      ...new Set(items.map((item) => Number(item.productId))),
    ];

    if (
      productIds.some(
        (id) => !Number.isInteger(id) || id <= 0
      ) ||
      items.some(
        (item) =>
          !item ||
          typeof item.size !== "string" ||
          !item.size.trim() ||
          typeof item.color !== "string" ||
          !item.color.trim() ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > 99
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Articles invalides. La quantité doit être un nombre entier entre 1 et 99.",
        },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    const productsResult = await client.query(
      `SELECT id, name, price, sizes, colors
       FROM products
       WHERE id = ANY($1::int[])`,
      [productIds]
    );

    if (productsResult.rows.length !== productIds.length) {
      throw new Error("Un ou plusieurs produits sont introuvables.");
    }

    const products = productsResult.rows;
    let total = 0;

    for (const item of items) {
      const product = products.find(
        (p) => p.id === Number(item.productId)
      );

      if (!product) {
        throw new Error("Produit introuvable.");
      }

      if (
        !product.sizes?.includes(item.size) ||
        !product.colors?.includes(item.color)
      ) {
        throw new Error(
          `Taille ou couleur indisponible pour ${product.name}.`
        );
      }

      total += Number(product.price) * item.quantity;
    }

    const orderResult = await client.query(
      `INSERT INTO orders (
        customer_first_name,
        customer_last_name,
        phone,
        address,
        city,
        total
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id`,
      [
        firstName.trim(),
        lastName.trim(),
        phone.trim(),
        address.trim(),
        city.trim(),
        total,
      ]
    );

    const orderId = orderResult.rows[0].id;

    for (const item of items) {
      const product = products.find(
        (p) => p.id === Number(item.productId)
      );

      await client.query(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          size,
          color,
          price,
          quantity
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          orderId,
          product.id,
          product.name,
          item.size,
          item.color,
          product.price,
          item.quantity,
        ]
      );
    }

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      orderId,
      total,
      message: "Commande enregistrée avec succès.",
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Transaction déjà annulée.
      }
    }

    console.error("Erreur commande :", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Impossible d'enregistrer la commande.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

// RÉCUPÉRER TOUTES LES COMMANDES (ADMIN UNIQUEMENT)
export async function GET() {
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

  try {
    const ordersResult = await pool.query(`
      SELECT
        id,
        customer_first_name,
        customer_last_name,
        phone,
        address,
        city,
        total,
        status,
        created_at
      FROM orders
      ORDER BY created_at DESC
    `);

    const orders = [];

    for (const order of ordersResult.rows) {
      const itemsResult = await pool.query(
        `SELECT
          product_id,
          product_name,
          size,
          color,
          price,
          quantity
        FROM order_items
        WHERE order_id = $1
        ORDER BY id ASC`,
        [order.id]
      );

      orders.push({
        ...order,
        items: itemsResult.rows,
      });
    }

    return NextResponse.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Erreur récupération commandes :", error);

    return NextResponse.json(
      {
        success: false,
        message: "Impossible de récupérer les commandes.",
      },
      { status: 500 }
    );
  }
}
