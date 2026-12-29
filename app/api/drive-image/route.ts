import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// 구글드라이브에 저장된 서명/사진 이미지를 우리 서버를 거쳐 같은 출처(same-origin)로
// 내려주는 프록시입니다. 브라우저에서 드라이브 링크를 직접 <img>로 불러오면
// CORS 문제로 PDF 캡처(html2canvas)가 깨질 수 있어 이 과정을 거칩니다.
const ALLOWED_HOSTS = ["drive.google.com", "lh3.googleusercontent.com", "docs.google.com"];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const src = searchParams.get("src");
  if (!src) {
    return new NextResponse("missing src", { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(src);
  } catch {
    return new NextResponse("invalid src", { status: 400 });
  }

  if (!ALLOWED_HOSTS.includes(target.hostname)) {
    return new NextResponse("host not allowed", { status: 400 });
  }

  const upstream = await fetch(target.toString());
  if (!upstream.ok || !upstream.body) {
    return new NextResponse("upstream fetch failed", { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") || "application/octet-stream";

  return new NextResponse(upstream.body as unknown as BodyInit, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600"
    }
  });
}
