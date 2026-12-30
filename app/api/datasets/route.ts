import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { decodeLibraryBins } from "@/lib/library/binaryCodec";
import { DatasetId } from "@/lib/library/types";

const DATASET_FOLDERS: Record<Exclude<DatasetId, "empty">, { folder: string; label: string }> = {
  demo: { folder: "data_demo", label: "Demo dataset" },
  large: { folder: "data_large", label: "Large dataset" },
};

export async function GET(request: NextRequest) {
  const rawName = request.nextUrl.searchParams.get("name") ?? "demo";

  if (rawName === "empty") {
    return NextResponse.json({
      dataset: "empty" as DatasetId,
      label: "Empty library",
      library: { books: [], readers: [] },
    });
  }

  if (rawName !== "demo" && rawName !== "large") {
    return NextResponse.json(
      { error: "Unknown dataset requested. Use demo, large, or empty." },
      { status: 400 }
    );
  }

  const config = DATASET_FOLDERS[rawName];
  const baseDir = path.join(process.cwd(), "Project-1", config.folder);
  const booksPath = path.join(baseDir, "books.bin");
  const readersPath = path.join(baseDir, "readers.bin");

  try {
    const [booksBuf, readersBuf] = await Promise.all([
      readFile(booksPath),
      readFile(readersPath),
    ]);

    const decoded = decodeLibraryBins(
      new Uint8Array(booksBuf.buffer, booksBuf.byteOffset, booksBuf.byteLength),
      new Uint8Array(readersBuf.buffer, readersBuf.byteOffset, readersBuf.byteLength),
      `${config.folder}/books.bin`,
      `${config.folder}/readers.bin`
    );

    if (!decoded.ok) {
      return NextResponse.json({ error: decoded.error }, { status: 422 });
    }

    return NextResponse.json({
      dataset: rawName as DatasetId,
      label: config.label,
      library: decoded.library,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not read binary dataset files.";
    return NextResponse.json(
      { error: `Failed to load ${config.folder}: ${message}` },
      { status: 500 }
    );
  }
}
