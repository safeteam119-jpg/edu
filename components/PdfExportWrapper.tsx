"use client";

import { useState } from "react";
import { exportNodeToPdf } from "@/lib/pdf";
import { useDocScale } from "@/lib/useDocScale";

export default function PdfExportWrapper({
  filename,
  children
}: {
  filename: string;
  children: React.ReactNode;
}) {
  const { outerRef, innerRef, scale, naturalHeight } = useDocScale(794);
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    if (!innerRef.current) return;
    setLoading(true);
    try {
      await exportNodeToPdf(innerRef.current, filename);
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
      <div
        ref={outerRef}
        className="border rounded-md bg-gray-50 p-3"
        style={{
          width: "100%",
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
          ref={innerRef}
          style={{ width: 794, transform: `scale(${scale})`, transformOrigin: "top left" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
