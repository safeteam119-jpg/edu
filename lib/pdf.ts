// 브라우저에서만 동작하는 PDF 생성 유틸 (문서 미리보기 DOM을 그대로 캡처하여 A4 PDF로 변환)

async function buildPdf(node: HTMLElement) {
  const { default: html2canvas } = await import("html2canvas");
  const { jsPDF } = await import("jspdf");

  // offsetWidth/offsetHeight는 CSS transform(모바일 화면 축소 표시용)의 영향을
  // 받지 않는 "실제 레이아웃 크기"라서, 화면에서 작게 보이고 있어도 항상 원본
  // 해상도로 PDF를 생성할 수 있습니다.
  const width = node.offsetWidth;
  const height = node.offsetHeight;

  const canvas = await html2canvas(node, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    width,
    height,
    windowWidth: width,
    windowHeight: height,
    x: 0,
    y: 0,
    scrollX: 0,
    scrollY: 0
  });

  // PNG는 용량이 커서(서버 업로드 용량 제한에 걸리기 쉬움) JPEG로 압축합니다.
  const imgData = canvas.toDataURL("image/jpeg", 0.85);
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // 페이지 여백(pt). 이 여백을 뺀 나머지 영역에 문서를 가로 폭 기준으로 꽉 채웁니다.
  const margin = 16;
  const usableWidth = pageWidth - margin * 2;
  const usableHeight = pageHeight - margin * 2;

  const imgWidth = usableWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  const totalPages = Math.max(1, Math.ceil(imgHeight / usableHeight));

  for (let i = 0; i < totalPages; i++) {
    if (i > 0) pdf.addPage();
    const y = margin - i * usableHeight;
    pdf.addImage(imgData, "JPEG", margin, y, imgWidth, imgHeight);
  }

  return pdf;
}

export async function exportNodeToPdf(node: HTMLElement, filename: string) {
  const pdf = await buildPdf(node);
  pdf.save(filename);
}

// 서버에 자동 업로드(구글드라이브/로컬 저장)하기 위해 PDF를 파일(Blob)로 반환합니다.
export async function nodeToPdfFile(node: HTMLElement, filename: string): Promise<File> {
  const pdf = await buildPdf(node);
  const blob = pdf.output("blob");
  return new File([blob], filename, { type: "application/pdf" });
}
