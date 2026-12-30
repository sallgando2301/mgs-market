
import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { verifyAdminSession } from "../../../lib/auth/session";

const allowedStatuses = [
  "En attente",
  "Confirmée",
  "En préparation",
  "Expédiée",
  "Livrée",
  "Annulée",
];

type RouteContext = {
  params: Promise<{ id: string }>;
};

// MODIFIER LE STATUT D'UNE COMMANDE
export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    // Vérifier la session administrateur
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

    const { id } = await context.params;
    const orderId = Number(id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Identifiant invalide.",
        },
        { status: 400 }
      );
    }

    const body = await request.json();
    const status = body.status;

    if (!allowedStatuses.includes(status)) {
      return NextResponse.json(
        {
          success: false,
          message: "Statut non autorisé.",
        },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE orders
       SET status = $1
       WHERE id = $2
       RETURNING id, status`,
      [status, orderId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Commande introuvable.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Statut de la commande mis à jour.",
      order: result.rows[0],
    });
  } catch (error) {
    console.error("Erreur modification commande :", error);

    return NextResponse.json(
      {
        success: false,
        message: "Impossible de modifier la commande.",
      },
      { status: 500 }
    );
  }
}
