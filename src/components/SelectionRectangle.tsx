import './SelectionRectangle.css';

interface SelectionRectangleProps {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export function SelectionRectangle({
  startX,
  startY,
  endX,
  endY,
}: SelectionRectangleProps) {
  // 座標正規化（逆方向ドラッグ対応）
  const left = Math.min(startX, endX);
  const top = Math.min(startY, endY);
  const right = Math.max(startX, endX);
  const bottom = Math.max(startY, endY);

  const width = right - left;
  const height = bottom - top;

  return (
    <div
      className="selection-rectangle"
      style={{
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
      }}
    />
  );
}
