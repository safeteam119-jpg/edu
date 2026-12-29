import Link from "next/link";
import * as store from "@/lib/store";
import { splitSlot } from "@/lib/time";
import DeleteLogButton from "@/components/DeleteLogButton";

export const dynamic = "force-dynamic";

function currentYearMonth() {
  return new Date().toISOString().slice(0, 7);
}

export default async function AdminPage({
  searchParams
}: {
  searchParams: { yearMonth?: string; storeName?: string };
}) {
  const yearMonth = searchParams.yearMonth ?? currentYearMonth();
  const storeName = searchParams.storeName ?? "";

  const logs = await store.listLogs({
    yearMonth: yearMonth || undefined,
    storeName: storeName || undefined
  });
  const months = await store.listYearMonths();
  if (!months.includes(yearMonth)) months.unshift(yearMonth);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl shadow-sm border p-4 sm:p-6">
        <h2 className="text-lg font-bold mb-1">관리자 페이지</h2>
        <p className="text-xs text-gray-500 mb-1">
          매장에서 최종 전송한 교육일지를 월별로 조회·확인하고 PDF로 저장할 수 있습니다.
        </p>
        <p className="text-[11px] text-gray-400 mb-3">
          데이터 저장 위치:{" "}
          {store.isGoogleEnabled() ? "구글시트 + 구글드라이브" : "로컬 서버(이 PC)"}
        </p>
        <form className="flex flex-wrap gap-3 items-end" method="get">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              조회 월
            </label>
            <input
              type="month"
              name="yearMonth"
              defaultValue={yearMonth}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              매장명 검색
            </label>
            <input
              type="text"
              name="storeName"
              defaultValue={storeName}
              placeholder="예: 강남"
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="bg-brand text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-brand-dark"
          >
            조회
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {logs.length === 0 ? (
          <div className="text-center text-gray-400 py-16 text-sm">
            조건에 맞는 제출된 교육일지가 없습니다.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">매장명</th>
                  <th className="text-left px-4 py-3 font-semibold">교육일시</th>
                  <th className="text-left px-4 py-3 font-semibold">참석인원</th>
                  <th className="text-left px-4 py-3 font-semibold">교육강사</th>
                  <th className="text-left px-4 py-3 font-semibold">제출일</th>
                  <th className="text-left px-4 py-3 font-semibold">관리</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const { start, end } = splitSlot(log.timeSlot);
                  return (
                    <tr key={log.id} className="border-t">
                      <td className="px-4 py-3 font-medium">{log.storeName}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {log.eduDate} {start}~{end}
                      </td>
                      <td className="px-4 py-3">{log.attendeeCount}명</td>
                      <td className="px-4 py-3">{log.instructorName}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-500">
                        {new Date(log.createdAt).toLocaleDateString("ko-KR")}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-3 items-center">
                          <Link
                            href={`/admin/${log.id}`}
                            className="text-brand font-semibold underline"
                          >
                            보기 / PDF
                          </Link>
                          {log.pdfPath && (
                            <a
                              href={log.pdfPath}
                              target="_blank"
                              rel="noreferrer"
                              className="text-gray-500 underline"
                            >
                              원본 PDF
                            </a>
                          )}
                          <DeleteLogButton id={log.id} label={`${log.storeName} ${log.eduDate}`} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
