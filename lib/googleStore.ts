// 구글 Apps Script 웹앱(구글시트+구글드라이브)을 백엔드로 쓰기 위한 클라이언트.
// GOOGLE_SCRIPT_URL 환경변수에 배포된 Apps Script 웹앱 URL을 넣으면 활성화됩니다.
// (google-apps-script/Code.gs 참고)
import { AttendeeCount, EduLog } from "./types";

export function isGoogleEnabled(): boolean {
  return !!process.env.GOOGLE_SCRIPT_URL;
}

function scriptUrl(): string {
  const url = process.env.GOOGLE_SCRIPT_URL;
  if (!url) {
    throw new Error("GOOGLE_SCRIPT_URL 환경변수가 설정되어 있지 않습니다.");
  }
  return url;
}

interface GoogleRow {
  id: string;
  storeName: string;
  eduDate: string;
  timeSlot: string;
  attendeeCount: number;
  instructorName: string;
  signatureUrl: string;
  photoUrls: string[];
  pdfUrl?: string;
  createdAt: string;
}

// 드라이브 링크를 우리 서버 프록시(/api/drive-image)를 거치도록 변환합니다.
// (CORS 문제로 PDF 캡처가 실패하는 것을 방지)
function proxied(url: string): string {
  if (!url) return url;
  return `/api/drive-image?src=${encodeURIComponent(url)}`;
}

function rowToLog(row: GoogleRow): EduLog {
  return {
    id: row.id,
    storeName: row.storeName,
    eduDate: row.eduDate,
    timeSlot: row.timeSlot,
    attendeeCount: row.attendeeCount as AttendeeCount,
    instructorName: row.instructorName,
    supervisorSignature: proxied(row.signatureUrl),
    photos: (row.photoUrls || []).map(proxied),
    pdfPath: row.pdfUrl ? proxied(row.pdfUrl) : undefined,
    createdAt: row.createdAt,
    updatedAt: row.createdAt
  };
}

export async function listLogs(filter?: {
  yearMonth?: string;
  storeName?: string;
}): Promise<EduLog[]> {
  const url = new URL(scriptUrl());
  url.searchParams.set("action", "list");
  if (filter?.yearMonth) url.searchParams.set("yearMonth", filter.yearMonth);
  if (filter?.storeName) url.searchParams.set("storeName", filter.storeName);

  const res = await fetch(url.toString(), { cache: "no-store" });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "구글시트 조회 실패");
  const rows: GoogleRow[] = data.rows || [];
  return rows.map(rowToLog).sort((a, b) => (a.eduDate < b.eduDate ? 1 : a.eduDate > b.eduDate ? -1 : 0));
}

export async function getLog(id: string): Promise<EduLog | undefined> {
  const url = new URL(scriptUrl());
  url.searchParams.set("action", "get");
  url.searchParams.set("id", id);

  const res = await fetch(url.toString(), { cache: "no-store" });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "구글시트 조회 실패");
  return data.row ? rowToLog(data.row) : undefined;
}

export async function findByStoreMonth(
  storeName: string,
  yearMonth: string
): Promise<EduLog | undefined> {
  const logs = await listLogs({ storeName, yearMonth });
  return logs.find((l) => l.storeName === storeName);
}

export async function createLog(payload: {
  id: string;
  storeName: string;
  eduDate: string;
  timeSlot: string;
  attendeeCount: number;
  instructorName: string;
  supervisorSignatureBase64: string;
  photos: { filename: string; base64: string }[];
  pdfBase64?: string;
}): Promise<EduLog> {
  const res = await fetch(scriptUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "create",
      ...payload,
      createdAt: new Date().toISOString()
    })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "구글 저장 실패");
  return rowToLog(data.row);
}

export async function deleteLog(id: string): Promise<boolean> {
  const res = await fetch(scriptUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "delete", id })
  });
  const data = await res.json();
  return !!data.ok;
}
