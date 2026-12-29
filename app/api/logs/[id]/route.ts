import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import * as store from "@/lib/store";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const log = await store.getLog(params.id);
  if (!log) {
    return NextResponse.json({ message: "찾을 수 없습니다." }, { status: 404 });
  }
  return NextResponse.json({ log });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const ok = await store.deleteLog(params.id);
  if (ok && !store.isGoogleEnabled()) {
    const uploadDir = path.join(process.cwd(), "public", "uploads", params.id);
    await fs.rm(uploadDir, { recursive: true, force: true });
  }
  return NextResponse.json({ ok });
}
