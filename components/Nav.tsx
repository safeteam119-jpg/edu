import Link from "next/link";

export default function Nav() {
  return (
    <header className="bg-brand text-white sticky top-0 z-30 shadow">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between">
        <Link href="/" className="font-bold text-lg tracking-tight">
          다이소 안전보건교육일지
        </Link>
      </div>
    </header>
  );
}
