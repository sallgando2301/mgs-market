
import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = Number(body.orderId);
    const phone = String(body.phone || "").trim();

    if (!Number.isInteger(orderId) || orderId <= 0 || !phone) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Veuillez saisir un numéro de commande et un téléphone valides.",
        },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `SELECT
         id,
         status,
         created_at,
         total
       FROM orders
       WHERE id = $1
       AND regexp_replace(
         COALESCE(phone, ''),
         '[^0-9]',
         '',
         'g'
       ) = regexp_replace(
         $2,
         '[^0-9]',
         '',
         'g'
       )
       LIMIT 1`,
      [orderId, phone]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Aucune commande trouvée avec ces informations.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      order: result.rows[0],
    });
  } catch (error) {
    console.error("Erreur suivi commande :", error);

    return NextResponse.json(
      {
        success: false,
        message: "Impossible de consulter cette commande.",
      },
      { status: 500 }
    );
  }
}
