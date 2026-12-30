import { NextResponse } from "next/server";
import { getPresentationPayload } from "@/lib/presentation/docParser";

export async function GET() {
  try {
    const payload = getPresentationPayload();
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to parse Project-1 documentation:", error);
    return NextResponse.json(
      { error: "Failed to load presentation data." },
      { status: 500 }
    );
  }
}
