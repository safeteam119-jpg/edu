"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteLogButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!window.confirm(`"${label}" 교육일지를 삭제할까요? 삭제 후 복구할 수 없습니다.`)) {
      return;
    }
    setLoading(true);
    try {
      await fetch(`/api/logs/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={loading}
      className="text-xs text-red-600 underline disabled:opacity-50"
    >
      {loading ? "삭제 중..." : "삭제"}
    </button>
  );
}
