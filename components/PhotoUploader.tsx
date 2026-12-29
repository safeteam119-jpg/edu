"use client";

import { useRef, useState } from "react";

export interface PhotoItem {
  file?: File; // 새로 추가된 파일 (아직 서버 미저장)
  src: string; // 미리보기/표시용 src (object URL 또는 서버 경로)
  existing?: boolean; // 이미 서버에 저장된 사진인지 여부
}

// 휴대폰 카메라 사진(수 MB)을 그대로 올리면 서버 업로드 용량 제한(약 4.5MB)에
// 걸리기 쉬워서, 선택 즉시 적당한 크기로 줄여서 올립니다.
async function compressImage(file: File, maxDim = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });

    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", quality)
    );
    if (!blob) return file;

    const newName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], newName, { type: "image/jpeg" });
  } catch {
    // 압축에 실패해도 원본으로 전송은 계속 진행합니다.
    return file;
  }
}

export default function PhotoUploader({
  photos,
  onChange
}: {
  photos: PhotoItem[];
  onChange: (photos: PhotoItem[]) => void;
}) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [compressing, setCompressing] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setCompressing(true);
    try {
      const compressed = await Promise.all(Array.from(files).map((f) => compressImage(f)));
      const added: PhotoItem[] = compressed.map((file) => ({
        file,
        src: URL.createObjectURL(file)
      }));
      onChange([...photos, ...added]);
    } finally {
      setCompressing(false);
      if (galleryRef.current) galleryRef.current.value = "";
      if (cameraRef.current) cameraRef.current.value = "";
    }
  };

  const removeAt = (idx: number) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  const btnCls =
    "flex-1 flex items-center justify-center gap-1.5 border border-brand text-brand text-sm font-semibold py-2 rounded-md hover:bg-brand/5 disabled:opacity-50";

  return (
    <div>
      {/* 숨겨진 실제 input 두 개: 하나는 파일 선택(갤러리), 하나는 카메라 촬영 */}
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      <div className="flex gap-2">
        <button
          type="button"
          className={btnCls}
          disabled={compressing}
          onClick={() => galleryRef.current?.click()}
        >
          🖼 사진 선택
        </button>
        <button
          type="button"
          className={btnCls}
          disabled={compressing}
          onClick={() => cameraRef.current?.click()}
        >
          📷 사진 촬영
        </button>
      </div>
      {compressing && (
        <p className="text-xs text-gray-400 mt-1">사진 용량을 줄이는 중...</p>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3">
          {photos.map((p, i) => (
            <div key={i} className="relative group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.src}
                alt={`교육 사진 ${i + 1}`}
                className="w-full h-24 object-cover rounded border"
              />
              <button
                type="button"
                onClick={() => removeAt(i)}
                className="absolute -top-2 -right-2 bg-black/70 text-white rounded-full w-6 h-6 text-xs leading-6 text-center"
                aria-label="사진 삭제"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
