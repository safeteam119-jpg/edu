"use client";

import { useState } from "react";
import { TIME_SLOTS } from "@/lib/time";
import SignaturePad from "@/components/SignaturePad";
import PhotoUploader, { PhotoItem } from "@/components/PhotoUploader";
import EduLogDocument from "@/components/EduLogDocument";
import { exportNodeToPdf, nodeToPdfFile } from "@/lib/pdf";
import { useDocScale } from "@/lib/useDocScale";

export default function HomePage() {
  const today = new Date().toISOString().slice(0, 10);

  const [storeName, setStoreName] = useState("");
  const [eduDate, setEduDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [attendeeCount, setAttendeeCount] = useState<1 | 2 | 3>(1);
  const [instructorName, setInstructorName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);

  const [saving, setSaving] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const { outerRef, innerRef: previewRef, scale, naturalHeight } = useDocScale(794);

  const docData = {
    storeName,
    eduDate,
    timeSlot,
    attendeeCount,
    instructorName,
    supervisorSignature: signature,
    photos: photos.map((p) => p.src)
  };

  async function estimateFormDataSize(fd: FormData): Promise<number> {
    let total = 0;
    for (const value of fd.values()) {
      if (value instanceof Blob) {
        total += value.size;
      } else {
        total += new TextEncoder().encode(String(value)).length;
      }
    }
    return total;
  }

  async function buildFormData(overwrite: boolean, existingId?: string) {
    const fd = new FormData();
    fd.append("storeName", storeName.trim());
    fd.append("eduDate", eduDate);
    fd.append("timeSlot", timeSlot);
    fd.append("attendeeCount", String(attendeeCount));
    fd.append("instructorName", instructorName.trim());
    fd.append("supervisorSignature", signature || "");
    fd.append("overwrite", String(overwrite));
    if (existingId) fd.append("id", existingId);
    photos.forEach((p) => {
      if (p.file) fd.append("photos", p.file);
    });

    // 최종 전송 시 완성된 PDF도 함께 만들어 보관용으로 업로드합니다.
    if (previewRef.current) {
      const pdfFilename = `안전보건교육일지_${storeName || "매장"}_${eduDate}.pdf`;
      try {
        const pdfFile = await nodeToPdfFile(previewRef.current, pdfFilename);
        fd.append("pdf", pdfFile);
      } catch {
        // PDF 생성에 실패해도 전송 자체는 계속 진행합니다.
      }
    }
    return fd;
  }

  async function handleSubmit(overwrite = false, existingId?: string) {
    setMessage(null);
    if (!storeName.trim()) {
      setMessage({ type: "err", text: "매장명을 입력해주세요." });
      return;
    }
    if (!instructorName.trim()) {
      setMessage({ type: "err", text: "교육강사(점장) 성함을 입력해주세요." });
      return;
    }
    if (!signature) {
      setMessage({ type: "err", text: "관리감독자(점장) 서명을 해주세요." });
      return;
    }

    if (!overwrite) {
      const confirmed = window.confirm(
        "작성한 내용으로 교육일지를 최종 전송하시겠습니까?\n전송 후에는 직접 수정할 수 없으니 내용을 다시 한 번 확인해주세요."
      );
      if (!confirmed) return;
    }

    setSaving(true);
    try {
      const fd = await buildFormData(overwrite, existingId);

      // 서버(Vercel) 업로드 용량 제한(약 4.5MB)을 넘으면 미리 안내합니다.
      const sizeBytes = await estimateFormDataSize(fd);
      const SAFE_LIMIT = 4 * 1024 * 1024;
      if (sizeBytes > SAFE_LIMIT) {
        setMessage({
          type: "err",
          text: `첨부 용량이 너무 큽니다 (약 ${(sizeBytes / 1024 / 1024).toFixed(1)}MB). 사진 수를 줄이거나 더 작은 사진으로 다시 첨부해주세요.`
        });
        setSaving(false);
        return;
      }

      const res = await fetch("/api/logs", { method: "POST", body: fd });
      const data = await res.json();

      if (res.status === 409 && data.conflict) {
        const confirmed = window.confirm(data.message);
        setSaving(false);
        if (confirmed) {
          await handleSubmit(true, data.existingId);
        }
        return;
      }

      if (!res.ok) {
        setMessage({ type: "err", text: data.message || "전송 중 오류가 발생했습니다." });
        return;
      }

      setMessage({
        type: "ok",
        text: "최종 전송이 완료되었습니다. 수고하셨습니다."
      });
    } catch {
      setMessage({ type: "err", text: "네트워크 오류로 전송하지 못했습니다." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadPdf() {
    if (!previewRef.current) return;
    setPdfLoading(true);
    try {
      const filename = `안전보건교육일지_${storeName || "매장"}_${eduDate}.pdf`;
      await exportNodeToPdf(previewRef.current, filename);
    } finally {
      setPdfLoading(false);
    }
  }

  const inputCls =
    "w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/60 focus:border-brand";
  const labelCls = "block text-sm font-semibold text-gray-700 mb-1";

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* 입력 폼 */}
      <section className="min-w-0 bg-white rounded-xl shadow-sm border p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold mb-1">교육일지 작성</h2>
          <p className="text-xs text-gray-500">
            아래 정보를 입력하면 오른쪽에 공식 양식 미리보기가 자동으로 만들어집니다.
          </p>
        </div>

        <div>
          <label className={labelCls}>매장명 (소속: 아성다이소)</label>
          <input
            className={inputCls}
            placeholder="예: 강남역점"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
          />
          {storeName && (
            <p className="text-xs text-gray-500 mt-1">
              교육대상에 자동 반영: <b>{storeName} 근로자</b>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="min-w-0">
            <label className={labelCls}>교육일자</label>
            <input
              type="date"
              className={inputCls}
              value={eduDate}
              onChange={(e) => setEduDate(e.target.value)}
            />
          </div>
          <div className="min-w-0">
            <label className={labelCls}>교육시간 (2시간 고정)</label>
            <select
              className={inputCls}
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="min-w-0">
            <label className={labelCls}>참석인원</label>
            <select
              className={inputCls}
              value={attendeeCount}
              onChange={(e) => setAttendeeCount(Number(e.target.value) as 1 | 2 | 3)}
            >
              <option value={1}>1명</option>
              <option value={2}>2명</option>
              <option value={3}>3명</option>
            </select>
          </div>
          <div className="min-w-0">
            <label className={labelCls}>교육강사 (점장 성함)</label>
            <input
              className={inputCls}
              placeholder="예: 홍길동"
              value={instructorName}
              onChange={(e) => setInstructorName(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>관리감독자 서명 (점장 직접 서명)</label>
          <SignaturePad value={signature} onChange={setSignature} />
        </div>

        <div>
          <label className={labelCls}>교육 사진 첨부</label>
          <PhotoUploader photos={photos} onChange={setPhotos} />
        </div>

        <div className="text-xs text-gray-500 bg-gray-50 border rounded-md p-3 leading-relaxed">
          대표이사(김기호) 직인은 임시 서명 이미지로 모든 문서에 자동으로 날인되며 별도
          입력이 필요 없습니다. 교육내용은 「산업안전보건법 시행규칙」[별표5]의 근로자
          정기교육 내용(위험성 평가에 관한 사항 포함)이 자동으로 반영되어 있습니다.
        </div>

        {message && (
          <div
            className={
              "text-sm rounded-md px-3 py-2 " +
              (message.type === "ok"
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-red-50 text-red-700 border border-red-200")
            }
          >
            {message.text}
          </div>
        )}

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={saving}
            className="flex-1 bg-brand text-white font-semibold py-2.5 rounded-md hover:bg-brand-dark disabled:opacity-50"
          >
            {saving ? "전송 중..." : "최종 전송"}
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={pdfLoading}
            className="flex-1 border border-brand text-brand font-semibold py-2.5 rounded-md hover:bg-brand/5 disabled:opacity-50"
          >
            {pdfLoading ? "PDF 생성 중..." : "PDF 다운로드"}
          </button>
        </div>
      </section>

      {/* 미리보기 */}
      <section className="min-w-0 bg-white rounded-xl shadow-sm border p-3 sm:p-4">
        <h2 className="text-sm font-bold text-gray-600 mb-2 px-1">문서 미리보기</h2>
        <div
          ref={outerRef}
          className="border rounded-md bg-gray-50 p-3"
          style={{
            width: "100%",
            minWidth: 0,
            maxWidth: 794,
            margin: "0 auto",
            overflow: "hidden",
            height: naturalHeight ? naturalHeight * scale + 24 : undefined
          }}
        >
          {/* 문서는 항상 794px 고정 해상도로 그려지고, 화면에서만 CSS transform으로
              축소해서 보여줍니다. 모바일에서도 좌우로 밀리지 않고 한 화면에 들어오며,
              PDF로 뽑을 때는 원본 해상도 그대로 사용됩니다. */}
          <div
            ref={previewRef}
            style={{
              width: 794,
              transform: `scale(${scale})`,
              transformOrigin: "top left"
            }}
          >
            <EduLogDocument data={docData} />
          </div>
        </div>
      </section>
    </div>
  );
}
