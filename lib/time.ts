// 08:00 ~ 20:00 사이를 2시간 단위로 끊은 교육시간 드롭다운 옵션
// 예) 08:00~10:00, 10:00~12:00 ... 18:00~20:00
export const TIME_SLOTS: string[] = Array.from({ length: 6 }, (_, i) => {
  const start = 8 + i * 2;
  const end = start + 2;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(start)}:00~${pad(end)}:00`;
});

export function splitSlot(slot: string): { start: string; end: string } {
  const [start, end] = slot.split("~");
  return { start, end };
}
