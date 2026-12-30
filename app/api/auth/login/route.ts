import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminSession } from "../../../lib/auth/session";

function secureCompare(a: string, b: string): boolean {
  const first = Buffer.from(a, "utf8");
  const second = Buffer.from(b, "utf8");

  if (first.length !== second.length) return false;

  return timingSafeEqual(first, second);
}

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminUsername || !adminPassword) {
      return NextResponse.json(
        { success: false, message: "Configuration administrateur manquante." },
        { status: 500 }
      );
    }

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !secureCompare(username, adminUsername) ||
      !secureCompare(password, adminPassword)
    ) {
      return NextResponse.json(
        { success: false, message: "Identifiants incorrects." },
        { status: 401 }
      );
    }

    await createAdminSession();

    return NextResponse.json({
      success: true,
      message: "Connexion réussie.",
    });
  } catch (error) {
    console.error("Erreur de connexion :", error);

    return NextResponse.json(
      { success: false, message: "Erreur lors de la connexion." },
      { status: 500 }
    );
  }
}
