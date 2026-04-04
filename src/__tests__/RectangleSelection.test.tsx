import { describe, it, expect } from 'vitest';
import { PonButton } from '../types';

// AABB（Axis-Aligned Bounding Box）矩形交差判定
function isIntersecting(
  buttonX: number,
  buttonY: number,
  buttonWidth: number,
  buttonHeight: number,
  rectLeft: number,
  rectTop: number,
  rectRight: number,
  rectBottom: number
): boolean {
  const buttonLeft = buttonX;
  const buttonTop = buttonY;
  const buttonRight = buttonX + buttonWidth;
  const buttonBottom = buttonY + buttonHeight;

  return !(
    buttonRight < rectLeft ||
    buttonLeft > rectRight ||
    buttonBottom < rectTop ||
    buttonTop > rectBottom
  );
}

// 矩形座標の正規化（逆方向ドラッグ対応）
function normalizeRect(startX: number, startY: number, endX: number, endY: number) {
  return {
    left: Math.max(0, Math.min(startX, endX)),
    top: Math.max(0, Math.min(startY, endY)),
    right: Math.max(startX, endX),
    bottom: Math.max(startY, endY),
  };
}

describe('Rectangle Selection - AABB Hit Test', () => {
  const testButton: PonButton = {
    id: 'btn-1',
    label: 'Test',
    x: 100,
    y: 100,
    width: 50,
    height: 50,
    color: '#ff0000',
    oscAddress: '/test',
    oscValue: 1,
  };

  it('ボタンが矩形内に完全に含まれる場合、選択される', () => {
    const result = isIntersecting(
      testButton.x,
      testButton.y,
      testButton.width,
      testButton.height,
      50,  // rectLeft
      50,  // rectTop
      200, // rectRight
      200  // rectBottom
    );
    expect(result).toBe(true);
  });

  it('ボタンが矩形と部分的に交差する場合、選択される', () => {
    const result = isIntersecting(
      testButton.x,
      testButton.y,
      testButton.width,
      testButton.height,
      120, // rectLeft（ボタン中央を通る）
      120, // rectTop
      200, // rectRight
      200  // rectBottom
    );
    expect(result).toBe(true);
  });

  it('ボタンが矩形の外にある場合、選択されない', () => {
    const result = isIntersecting(
      testButton.x,
      testButton.y,
      testButton.width,
      testButton.height,
      200, // rectLeft（ボタンの右側）
      200, // rectTop
      300, // rectRight
      300  // rectBottom
    );
    expect(result).toBe(false);
  });

  it('ボタンが矩形の左側にある場合、選択されない', () => {
    const result = isIntersecting(
      testButton.x,
      testButton.y,
      testButton.width,
      testButton.height,
      0,  // rectLeft
      0,  // rectTop
      50, // rectRight（ボタンの左側）
      50  // rectBottom
    );
    expect(result).toBe(false);
  });

  it('ボタンが矩形と境界で接触する場合、選択される（部分交差）', () => {
    const result = isIntersecting(
      testButton.x,
      testButton.y,
      testButton.width,
      testButton.height,
      150, // rectLeft（ボタンの右端）
      150, // rectTop
      200, // rectRight
      200  // rectBottom
    );
    expect(result).toBe(true);
  });

  it('矩形がボタンより小さく、ボタン内部に含まれる場合、選択される', () => {
    const result = isIntersecting(
      testButton.x,
      testButton.y,
      testButton.width,
      testButton.height,
      110, // rectLeft（ボタン内部）
      110, // rectTop
      120, // rectRight
      120  // rectBottom
    );
    expect(result).toBe(true);
  });
});

describe('Rectangle Selection - Normalization', () => {
  it('左上→右下のドラッグを正規化する', () => {
    const rect = normalizeRect(100, 200, 300, 400);
    expect(rect).toEqual({
      left: 100,
      top: 200,
      right: 300,
      bottom: 400,
    });
  });

  it('右下→左上のドラッグを正規化する（座標入れ替え）', () => {
    const rect = normalizeRect(300, 400, 100, 200);
    expect(rect).toEqual({
      left: 100,
      top: 200,
      right: 300,
      bottom: 400,
    });
  });

  it('負の座標を0にクリップする', () => {
    const rect = normalizeRect(-50, -100, 200, 300);
    expect(rect).toEqual({
      left: 0,
      top: 0,
      right: 200,
      bottom: 300,
    });
  });

  it('右上→左下のドラッグを正規化する', () => {
    const rect = normalizeRect(300, 200, 100, 400);
    expect(rect).toEqual({
      left: 100,
      top: 200,
      right: 300,
      bottom: 400,
    });
  });

  it('左下→右上のドラッグを正規化する', () => {
    const rect = normalizeRect(100, 400, 300, 200);
    expect(rect).toEqual({
      left: 100,
      top: 200,
      right: 300,
      bottom: 400,
    });
  });
});
