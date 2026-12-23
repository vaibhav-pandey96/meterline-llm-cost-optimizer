import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = createSupabaseServerClient();

    const { error } = await supabase
      .from("reports")
      .select("id")
      .limit(1);

    if (error) {
      throw error;
    }

    return NextResponse.json(
      {
        status: "healthy",
        database: "connected",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Database health check failed:", error);

    return NextResponse.json(
      {
        status: "error",
        database: "unavailable",
      },
      { status: 503 },
    );
  }
}