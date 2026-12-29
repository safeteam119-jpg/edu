import { notFound } from "next/navigation";
import Link from "next/link";
import * as store from "@/lib/store";
import EduLogDocument from "@/components/EduLogDocument";
import PdfExportWrapper from "@/components/PdfExportWrapper";

export const dynamic = "force-dynamic";

export default async function AdminDetailPage({ params }: { params: { id: string } }) {
  const log = await store.getLog(params.id);
  if (!log) notFound();

  const filename = `안전보건교육일지_${log.storeName}_${log.eduDate}.pdf`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/admin" className="text-sm text-gray-500 hover:underline">
          ← 목록으로
        </Link>
        <div className="flex items-center gap-3">
          {log.pdfPath && (
            <a
              href={log.pdfPath}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-brand font-semibold underline"
            >
              전송 시 저장된 원본 PDF 열기
            </a>
          )}
          <span className="text-xs text-gray-400">
            전송일 {new Date(log.createdAt).toLocaleString("ko-KR")}
          </span>
        </div>
      </div>

      <PdfExportWrapper filename={filename}>
        <EduLogDocument
          data={{
            storeName: log.storeName,
            eduDate: log.eduDate,
            timeSlot: log.timeSlot,
            attendeeCount: log.attendeeCount,
            instructorName: log.instructorName,
            supervisorSignature: log.supervisorSignature,
            photos: log.photos
          }}
        />
      </PdfExportWrapper>
    </div>
  );
}
