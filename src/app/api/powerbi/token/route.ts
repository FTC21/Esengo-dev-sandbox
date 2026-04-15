import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      error: "Power BI is not activated for this organization.",
      message: "L'integration Power BI sera disponible avec le Plan 2.",
      phase: "Deferred to Phase 5 - first Plan 2 contract triggers activation.",
    },
    { status: 501 },
  );
}
