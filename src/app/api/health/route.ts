import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = createSupabaseServerClient();

    const { data, error } = await supabase
      .from("reports")
      .select("id")
      .limit(1);

    if (error) {
      console.error("SUPABASE QUERY ERROR:", error);
      throw error;
    }

    return NextResponse.json({
      status: "healthy",
      database: "connected",
      recordsFound: data.length,
    });
  } catch (error) {
    console.error("DATABASE CONNECTION ERROR:", error);

    return NextResponse.json(
      {
        status: "error",
        database: "unavailable",
        message:
          error instanceof Error
            ? error.message
            : "Unknown database error",
      },
      { status: 500 }
    );
  }
}