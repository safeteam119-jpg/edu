// 조회(읽기) 공통 레이어.
// GOOGLE_SCRIPT_URL이 설정되어 있으면 구글시트/드라이브에서 읽고,
// 없으면 로컬 data/db.json에서 읽습니다. (app/admin, app/api/logs 에서 공통으로 사용)
import * as local from "./db";
import * as google from "./googleStore";
import { EduLog } from "./types";

export function isGoogleEnabled(): boolean {
  return google.isGoogleEnabled();
}

export async function listLogs(filter?: {
  yearMonth?: string;
  storeName?: string;
}): Promise<EduLog[]> {
  if (isGoogleEnabled()) return google.listLogs(filter);
  return local.listLogs(filter);
}

export async function getLog(id: string): Promise<EduLog | undefined> {
  if (isGoogleEnabled()) return google.getLog(id);
  return local.getLog(id);
}

export async function findByStoreMonth(
  storeName: string,
  yearMonth: string
): Promise<EduLog | undefined> {
  if (isGoogleEnabled()) return google.findByStoreMonth(storeName, yearMonth);
  return local.findByStoreMonth(storeName, yearMonth);
}

export async function deleteLog(id: string): Promise<boolean> {
  if (isGoogleEnabled()) return google.deleteLog(id);
  return local.deleteLog(id);
}

export async function listYearMonths(): Promise<string[]> {
  if (isGoogleEnabled()) {
    const logs = await google.listLogs();
    const set = new Set(logs.map((l) => l.eduDate.slice(0, 7)));
    return Array.from(set).sort().reverse();
  }
  return local.listYearMonths();
}
