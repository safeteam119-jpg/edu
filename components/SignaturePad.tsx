"use client";

import { useRef } from "react";
import SignatureCanvas from "react-signature-canvas";

export default function SignaturePad({
  value,
  onChange
}: {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}) {
  const padRef = useRef<SignatureCanvas>(null);

  const handleEnd = () => {
    const pad = padRef.current;
    if (!pad) return;
    if (pad.isEmpty()) {
      onChange(null);
      return;
    }
    const dataUrl = pad.getTrimmedCanvas().toDataURL("image/png");
    onChange(dataUrl);
  };

  const handleClear = () => {
    padRef.current?.clear();
    onChange(null);
  };

  if (value) {
    return (
      <div className="border rounded-md bg-white p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt="관리감독자 서명" className="h-20 mx-auto" />
        <button
          type="button"
          onClick={handleClear}
          className="mt-2 text-xs text-brand underline w-full text-center"
        >
          서명 다시하기
        </button>
      </div>
    );
  }

  return (
    <div className="border rounded-md bg-white">
      <SignatureCanvas
        ref={padRef}
        penColor="black"
        canvasProps={{
          className: "w-full",
          height: 120,
          style: { width: "100%", height: 120, touchAction: "none" }
        }}
        onEnd={handleEnd}
      />
      <div className="flex justify-between items-center px-2 py-1 border-t bg-gray-50">
        <span className="text-xs text-gray-500">
          이 영역에 손가락/마우스로 직접 서명해주세요.
        </span>
        <button
          type="button"
          onClick={handleClear}
          className="text-xs text-gray-500 underline"
        >
          지우기
        </button>
      </div>
    </div>
  );
}
