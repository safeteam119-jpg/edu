export type AttendeeCount = 1 | 2 | 3;

export interface EduLog {
  id: string;
  storeName: string; // 매장명 (소속: 아성다이소 OO점)
  eduDate: string; // YYYY-MM-DD
  timeSlot: string; // "08:00~10:00" 형식
  attendeeCount: AttendeeCount;
  instructorName: string; // 교육강사 = 점장 성함 (관리감독자 서명자와 동일인)
  supervisorSignature: string; // 관리감독자 서명 이미지 (base64 PNG data URL)
  photos: string[]; // 교육 사진 경로 목록 (/uploads/{id}/파일명)
  pdfPath?: string; // 최종 전송 시 자동 생성된 PDF 경로/링크 (없을 수도 있음 - 구버전 데이터 호환)
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export type EduLogInput = Omit<
  EduLog,
  "id" | "createdAt" | "updatedAt" | "photos"
>;

export function yearMonthOf(eduDate: string): string {
  // eduDate: YYYY-MM-DD -> YYYY-MM
  return eduDate.slice(0, 7);
}
