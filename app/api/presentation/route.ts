import { NextResponse } from "next/server";
import { getPresentationPayload } from "@/lib/presentation/docParser";

export async function GET() {
  try {
    const payload = getPresentationPayload();
    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to parse Project-1 documentation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
