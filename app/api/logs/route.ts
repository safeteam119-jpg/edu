import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { saveLog, getLog as getLocalLog } from "@/lib/db";
import * as store from "@/lib/store";
import * as google from "@/lib/googleStore";
import { EduLog, AttendeeCount, yearMonthOf } from "@/lib/types";

export const runtime = "nodejs";

const UPLOADS_ROOT = path.join(process.cwd(), "public", "uploads");

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const yearMonth = searchParams.get("yearMonth") || undefined;
  const storeName = searchParams.get("storeName") || undefined;
  const logs = await store.listLogs({ yearMonth, storeName });
  return NextResponse.json({ logs });
}

async function fileToBase64(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mime = file.type || "image/jpeg";
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

export async function POST(req: NextRequest) {
  const form = await req.formData();

  const storeName = String(form.get("storeName") || "").trim();
  const eduDate = String(form.get("eduDate") || "").trim();
  const timeSlot = String(form.get("timeSlot") || "").trim();
  const attendeeCount = Number(form.get("attendeeCount") || 0) as AttendeeCount;
  const instructorName = String(form.get("instructorName") || "").trim();
  const supervisorSignature = String(form.get("supervisorSignature") || "");
  const overwrite = String(form.get("overwrite") || "false") === "true";
  const existingId = String(form.get("id") || "") || undefined;

  if (!storeName || !eduDate || !timeSlot || !attendeeCount || !instructorName) {
    return NextResponse.json(
      { message: "필수 항목(매장명, 교육일시, 참석인원, 교육강사)이 누락되었습니다." },
      { status: 400 }
    );
  }
  if (!supervisorSignature) {
    return NextResponse.json(
      { message: "관리감독자(점장) 서명이 필요합니다." },
      { status: 400 }
    );
  }

  const yearMonth = yearMonthOf(eduDate);

  // 1매장 1개월 1건 제출 규칙: 중복 시 overwrite 플래그가 없으면 409로 확인 요청
  if (!existingId) {
    const dup = await store.findByStoreMonth(storeName, yearMonth);
    if (dup && !overwrite) {
      return NextResponse.json(
        {
          conflict: true,
          existingId: dup.id,
          message: `"${storeName}" 매장의 ${yearMonth} 교육일지가 이미 등록되어 있습니다. 덮어쓰시겠습니까?`
        },
        { status: 409 }
      );
    }
  }

  const files = form.getAll("photos") as unknown as File[];
  const validFiles = files.filter((f) => f && typeof f !== "string");
  const pdfFile = form.get("pdf") as unknown as File | null;
  const hasPdf = pdfFile && typeof pdfFile !== "string" && pdfFile.size > 0;

  // ── 구글시트/드라이브 모드 ─────────────────────────────────────────
  if (store.isGoogleEnabled()) {
    const existingDup = !existingId
      ? await store.findByStoreMonth(storeName, yearMonth)
      : undefined;
    const id = existingId || existingDup?.id || crypto.randomUUID();

    const photos: { filename: string; base64: string }[] = [];
    for (const file of validFiles) {
      const base64 = await fileToBase64(file);
      photos.push({ filename: file.name || `photo_${Date.now()}.jpg`, base64 });
    }

    const pdfBase64 = hasPdf ? await fileToBase64(pdfFile as File) : undefined;

    try {
      const log = await google.createLog({
        id,
        storeName,
        eduDate,
        timeSlot,
        attendeeCount,
        instructorName,
        supervisorSignatureBase64: supervisorSignature,
        photos,
        pdfBase64
      });
      return NextResponse.json({ log });
    } catch (err) {
      return NextResponse.json(
        { message: `구글시트/드라이브 저장 중 오류가 발생했습니다: ${String(err)}` },
        { status: 502 }
      );
    }
  }

  // ── 로컬 파일 저장 모드 (GOOGLE_SCRIPT_URL 미설정 시 기본값) ────────────
  const existingDup = !existingId ? await store.findByStoreMonth(storeName, yearMonth) : undefined;
  const id = existingId || existingDup?.id || crypto.randomUUID();

  const keepPhotosRaw = String(form.get("keepPhotos") || "[]");
  let keepPhotos: string[] = [];
  try {
    keepPhotos = JSON.parse(keepPhotosRaw);
  } catch {
    keepPhotos = [];
  }

  const uploadDir = path.join(UPLOADS_ROOT, id);
  if ((overwrite || existingId) && keepPhotos.length === 0) {
    await fs.rm(uploadDir, { recursive: true, force: true });
  }
  await fs.mkdir(uploadDir, { recursive: true });

  const newPhotoPaths: string[] = [];
  for (const file of validFiles) {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const safeExt = path.extname(file.name || "") || ".jpg";
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`;
    await fs.writeFile(path.join(uploadDir, filename), buffer);
    newPhotoPaths.push(`/uploads/${id}/${filename}`);
  }

  let pdfPath: string | undefined;
  if (hasPdf) {
    const arrayBuffer = await (pdfFile as File).arrayBuffer();
    await fs.writeFile(path.join(uploadDir, "document.pdf"), Buffer.from(arrayBuffer));
    pdfPath = `/uploads/${id}/document.pdf`;
  }

  const now = new Date().toISOString();
  const existing = existingId ? getLocalLog(existingId) : undefined;

  const log: EduLog = {
    id,
    storeName,
    eduDate,
    timeSlot,
    attendeeCount,
    instructorName,
    supervisorSignature,
    photos: [...keepPhotos, ...newPhotoPaths],
    pdfPath: pdfPath || existing?.pdfPath,
    createdAt: existing?.createdAt || now,
    updatedAt: now
  };

  await saveLog(log);

  return NextResponse.json({ log });
}
