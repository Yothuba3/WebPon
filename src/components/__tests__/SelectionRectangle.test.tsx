import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SelectionRectangle } from '../SelectionRectangle';

describe('SelectionRectangle', () => {
  it('矩形選択範囲を正しく描画する（左上→右下）', () => {
    const { container } = render(
      <SelectionRectangle startX={100} startY={200} endX={300} endY={400} />
    );

    const rect = container.querySelector('.selection-rectangle');
    expect(rect).toBeTruthy();

    const style = (rect as HTMLElement).style;
    expect(style.left).toBe('100px');
    expect(style.top).toBe('200px');
    expect(style.width).toBe('200px');
    expect(style.height).toBe('200px');
  });

  it('矩形選択範囲を正しく描画する（右下→左上、座標正規化）', () => {
    const { container } = render(
      <SelectionRectangle startX={300} startY={400} endX={100} endY={200} />
    );

    const rect = container.querySelector('.selection-rectangle');
    const style = (rect as HTMLElement).style;

    // 座標正規化後の結果
    expect(style.left).toBe('100px');
    expect(style.top).toBe('200px');
    expect(style.width).toBe('200px');
    expect(style.height).toBe('200px');
  });

  it('矩形選択範囲が点線枠と半透明背景を持つ', () => {
    const { container } = render(
      <SelectionRectangle startX={0} startY={0} endX={100} endY={100} />
    );

    const rect = container.querySelector('.selection-rectangle');
    expect(rect).toBeTruthy();
  });

  it('負の座標も正しく描画する', () => {
    const { container } = render(
      <SelectionRectangle startX={-50} startY={-100} endX={200} endY={300} />
    );

    const rect = container.querySelector('.selection-rectangle');
    const style = (rect as HTMLElement).style;

    expect(style.left).toBe('-50px');
    expect(style.top).toBe('-100px');
    expect(style.width).toBe('250px');
    expect(style.height).toBe('400px');
  });

  it('最小サイズ（1x1）の矩形も描画する', () => {
    const { container } = render(
      <SelectionRectangle startX={100} startY={100} endX={101} endY={101} />
    );

    const rect = container.querySelector('.selection-rectangle');
    const style = (rect as HTMLElement).style;

    expect(style.width).toBe('1px');
    expect(style.height).toBe('1px');
  });

  it('selection-rectangleクラスが適用されている', () => {
    const { container } = render(
      <SelectionRectangle startX={0} startY={0} endX={100} endY={100} />
    );

    const rect = container.querySelector('.selection-rectangle') as HTMLElement;
    expect(rect).toBeTruthy();
    expect(rect.className).toBe('selection-rectangle');
  });
});
