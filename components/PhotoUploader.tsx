"use client";

import { useRef } from "react";

export interface PhotoItem {
  file?: File; // 새로 추가된 파일 (아직 서버 미저장)
  src: string; // 미리보기/표시용 src (object URL 또는 서버 경로)
  existing?: boolean; // 이미 서버에 저장된 사진인지 여부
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

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: PhotoItem[] = Array.from(files).map((file) => ({
      file,
      src: URL.createObjectURL(file)
    }));
    onChange([...photos, ...added]);
    if (galleryRef.current) galleryRef.current.value = "";
    if (cameraRef.current) cameraRef.current.value = "";
  };

  const removeAt = (idx: number) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  const btnCls =
    "flex-1 flex items-center justify-center gap-1.5 border border-brand text-brand text-sm font-semibold py-2 rounded-md hover:bg-brand/5";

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
        <button type="button" className={btnCls} onClick={() => galleryRef.current?.click()}>
          🖼 사진 선택
        </button>
        <button type="button" className={btnCls} onClick={() => cameraRef.current?.click()}>
          📷 사진 촬영
        </button>
      </div>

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
