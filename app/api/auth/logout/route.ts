import { NextResponse } from "next/server";
import { deleteAdminSession } from "../../../lib/auth/session";

export async function POST() {
  try {
    await deleteAdminSession();

    return NextResponse.json({
      success: true,
      message: "Déconnexion réussie.",
    });
  } catch (error) {
    console.error("Erreur de déconnexion :", error);

    return NextResponse.json(
      {
        success: false,
        message: "Erreur lors de la déconnexion.",
      },
      { status: 500 }
    );
  }
}
