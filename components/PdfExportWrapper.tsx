"use client";

import { useRef, useState } from "react";
import { exportNodeToPdf } from "@/lib/pdf";

export default function PdfExportWrapper({
  filename,
  children
}: {
  filename: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    if (!ref.current) return;
    setLoading(true);
    try {
      await exportNodeToPdf(ref.current, filename);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex justify-end mb-3">
        <button
          type="button"
          onClick={handleDownload}
          disabled={loading}
          className="bg-brand text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-brand-dark disabled:opacity-50"
        >
          {loading ? "PDF 생성 중..." : "PDF 다운로드"}
        </button>
      </div>
      <div className="doc-scroll border rounded-md bg-gray-50 p-3">
        {/* 문서 실제 폭(794px)으로 고정하고 margin:auto로 가운데 정렬합니다.
            flex/grid에 의존하지 않아야 PDF 캡처 시 주변 여백이 섞이지 않습니다. */}
        <div ref={ref} style={{ width: 794 }} className="mx-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
