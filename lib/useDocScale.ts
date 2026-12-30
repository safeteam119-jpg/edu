import { useEffect, useRef, useState } from "react";

/**
 * 고정폭(예: 794px) 문서를 화면 폭에 맞춰 CSS transform으로 "보기용"으로만
 * 축소합니다. 실제 DOM 크기(offsetWidth/offsetHeight)는 그대로 유지되므로
 * PDF 캡처(html2canvas) 품질에는 영향을 주지 않습니다.
 *
 * outerRef: 가용 폭을 측정하는 바깥 컨테이너에 연결
 * innerRef: 실제 고정폭 문서 노드에 연결 (PDF 캡처 대상도 이 ref를 그대로 사용)
 */
export function useDocScale(docWidth: number) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [naturalHeight, setNaturalHeight] = useState(0);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const update = () => {
      const containerWidth = outer.clientWidth;
      setScale(containerWidth > 0 ? Math.min(1, containerWidth / docWidth) : 1);
      setNaturalHeight(inner.offsetHeight);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [docWidth]);

  return { outerRef, innerRef, scale, naturalHeight };
}
