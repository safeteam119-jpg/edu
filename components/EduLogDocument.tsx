import { EDU_CONTENT_ITEMS, EDU_CONTENT_TITLE_LINES } from "@/lib/eduContent";
import { splitSlot } from "@/lib/time";

export interface EduLogDocumentData {
  storeName: string;
  eduDate: string; // YYYY-MM-DD
  timeSlot: string; // "08:00~10:00"
  attendeeCount: number;
  instructorName: string;
  supervisorSignature: string | null; // data URL
  photos: string[]; // 표시용 이미지 src 목록
}

function formatDateKorean(eduDate: string) {
  if (!eduDate) return { y: "", m: "", d: "" };
  const [y, m, d] = eduDate.split("-");
  return { y: y ?? "", m: m ?? "", d: d ?? "" };
}

const borderColor = "var(--doc-border)";

export default function EduLogDocument({ data }: { data: EduLogDocumentData }) {
  const { y, m, d } = formatDateKorean(data.eduDate);
  const { start, end } = data.timeSlot
    ? splitSlot(data.timeSlot)
    : { start: "", end: "" };
  const eduTarget = data.storeName ? `${data.storeName} 근로자` : "";

  return (
    <div
      className="bg-white text-black mx-auto"
      style={{ width: 794, padding: 28, boxSizing: "border-box" }}
    >
      {/* 상단 타이틀 + 결재란 */}
      <div className="flex items-start justify-between mb-3">
        <h1 className="text-3xl font-extrabold tracking-wide pt-2">
          안전보건교육일지
        </h1>

        <div style={{ display: "flex", border: `1px solid ${borderColor}`, width: 300 }}>
          <div
            style={{
              flex: "0 0 28px",
              borderRight: `1px solid ${borderColor}`,
              background: "#f3f4f6",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: 13,
              padding: "6px 0"
            }}
          >
            <div>결</div>
            <div style={{ marginTop: 8 }}>재</div>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", borderBottom: `1px solid ${borderColor}` }}>
              <div
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontWeight: 700,
                  fontSize: 13,
                  background: "#f3f4f6",
                  padding: "6px 0",
                  borderRight: `1px solid ${borderColor}`
                }}
              >
                관리감독자
              </div>
              <div
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontWeight: 700,
                  fontSize: 13,
                  background: "#f3f4f6",
                  padding: "6px 0"
                }}
              >
                대표이사
              </div>
            </div>
            <div style={{ display: "flex" }}>
              <div
                style={{
                  flex: 1,
                  height: 70,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRight: `1px solid ${borderColor}`
                }}
              >
                {data.supervisorSignature ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.supervisorSignature}
                    alt="관리감독자 서명"
                    style={{ height: 56 }}
                  />
                ) : (
                  <span className="text-gray-400 text-xs">서명 전</span>
                )}
              </div>
              <div
                style={{
                  flex: 1,
                  height: 70,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
              >
                {/* 대표이사 직인: 고정 이미지 (임시 서명, 수정 불가) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/seals/ceo-seal.svg"
                  alt="대표이사 직인"
                  style={{ height: 56 }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 본문 - div/flex 기반 표 */}
      <div className="doc-grid">
        <div className="doc-row">
          <div className="doc-cell doc-label">소 속</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            아성다이소&nbsp;&nbsp;
            <span className="font-semibold">
              {data.storeName || "(매장명 입력)"}
            </span>
          </div>
        </div>

        <div className="doc-row">
          <div className="doc-cell doc-label">교육일시</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            {y || "____"}년 {m || "__"}월 {d || "__"}일&nbsp;&nbsp;
            {start || "__:__"} ~ {end || "__:__"} &nbsp;( 2 )시간
          </div>
        </div>

        <div className="doc-row">
          <div className="doc-cell doc-label">교육구분</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            정기교육
          </div>
          <div className="doc-cell doc-label">교육방법</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            시청각
          </div>
        </div>

        <div className="doc-row">
          <div className="doc-cell doc-label">교육대상</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            {eduTarget || "(매장명 입력 시 자동 표시)"}
          </div>
          <div className="doc-cell doc-label">교육장소</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            매장 내
          </div>
        </div>

        <div className="doc-row">
          <div className="doc-cell doc-label">참석인원</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            {data.attendeeCount ? `${data.attendeeCount} 명` : ""}
          </div>
          <div className="doc-cell doc-label">교육강사</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            {data.instructorName || ""}
          </div>
        </div>

        <div className="doc-row">
          <div className="doc-cell doc-label">내용요약</div>
          <div className="doc-cell" style={{ flex: 1 }}>
            산업안전보건법령 및 정기안전보건교육
          </div>
        </div>

        <div className="doc-row">
          <div className="doc-cell doc-label" style={{ alignSelf: "stretch" }}>
            내 용
          </div>
          <div
            className="doc-cell"
            style={{ flex: 1, alignItems: "flex-start", display: "block", padding: "10px 12px" }}
          >
            {EDU_CONTENT_TITLE_LINES.map((line, i) => (
              <div
                key={i}
                className={i === 0 ? "font-semibold text-[12px]" : "text-[12px] mb-1"}
              >
                {line}
              </div>
            ))}
            <ul className="text-[12px] leading-5 list-none mt-1">
              {EDU_CONTENT_ITEMS.map((item) => (
                <li key={item}>○ {item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="doc-row">
          <div className="doc-cell" style={{ flex: 1, background: "#f3f4f6", fontWeight: 700, justifyContent: "center" }}>
            교육 사진
          </div>
        </div>

        <div className="doc-row">
          <div
            className="doc-cell"
            style={{ flex: 1, minHeight: 160, alignItems: "flex-start", padding: 10 }}
          >
            {data.photos.length === 0 ? (
              <div className="text-gray-400 text-sm text-center py-10" style={{ width: "100%" }}>
                첨부된 교육 사진이 없습니다.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2" style={{ width: "100%" }}>
                {data.photos.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={src}
                    alt={`교육 사진 ${i + 1}`}
                    className="w-full object-cover rounded border"
                    style={{ height: 140 }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
