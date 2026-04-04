// ============================================
// types.ts の型定義テスト
// ============================================
// TypeScript の型定義が正しく機能することを確認するテスト

import { describe, it, expect } from 'vitest';
import type {
  SyncMessageType,
  BulkUpdateMessage,
  BulkDeleteMessage,
  BulkMoveMessage
} from '../types';

describe('複数ボタン編集の型定義', () => {
  describe('SyncMessageType', () => {
    it('既存のメッセージタイプを含むべき', () => {
      const existingTypes: SyncMessageType[] = [
        'full-sync',
        'page-update',
        'page-add',
        'page-delete',
        'button-update',
        'button-add',
        'button-delete',
        'targets-update',
        'settings-update'
      ];

      // 型チェックが通ることを確認（コンパイル時にチェックされる）
      existingTypes.forEach(type => {
        expect(typeof type).toBe('string');
      });
    });

    it('新しい一括操作メッセージタイプを含むべき', () => {
      const bulkTypes: SyncMessageType[] = [
        'button-bulk-update',
        'button-bulk-delete',
        'button-bulk-move'
      ];

      // 型チェックが通ることを確認
      bulkTypes.forEach(type => {
        expect(typeof type).toBe('string');
      });
    });
  });

  describe('BulkUpdateMessage', () => {
    it('正しい構造でメッセージを作成できるべき', () => {
      const message: BulkUpdateMessage = {
        type: 'button-bulk-update',
        data: {
          buttonIds: ['btn-1', 'btn-2', 'btn-3'],
          updates: {
            color: '#ff0000',
            width: 100,
            height: 100
          }
        },
        timestamp: new Date().toISOString()
      };

      expect(message.type).toBe('button-bulk-update');
      expect(message.data.buttonIds).toHaveLength(3);
      expect(message.data.updates.color).toBe('#ff0000');
      expect(typeof message.timestamp).toBe('string');
    });

    it('Partial<PonButton>として部分的な更新を許容するべき', () => {
      const message: BulkUpdateMessage = {
        type: 'button-bulk-update',
        data: {
          buttonIds: ['btn-1'],
          updates: {
            // 一部のプロパティのみ更新
            color: '#00ff00'
          }
        },
        timestamp: new Date().toISOString()
      };

      expect(message.data.updates).toHaveProperty('color');
      expect(message.data.updates).not.toHaveProperty('width');
    });

    it('複数のプロパティを同時に更新できるべき', () => {
      const message: BulkUpdateMessage = {
        type: 'button-bulk-update',
        data: {
          buttonIds: ['btn-1', 'btn-2'],
          updates: {
            color: '#0000ff',
            width: 150,
            height: 80,
            oscAddress: '/avatar/parameter/test',
            oscValue: 1.0,
            groupId: 'group-1'
          }
        },
        timestamp: new Date().toISOString()
      };

      expect(message.data.updates).toHaveProperty('color');
      expect(message.data.updates).toHaveProperty('width');
      expect(message.data.updates).toHaveProperty('oscAddress');
      expect(message.data.updates).toHaveProperty('groupId');
    });
  });

  describe('BulkDeleteMessage', () => {
    it('正しい構造でメッセージを作成できるべき', () => {
      const message: BulkDeleteMessage = {
        type: 'button-bulk-delete',
        data: {
          buttonIds: ['btn-1', 'btn-2', 'btn-3']
        },
        timestamp: new Date().toISOString()
      };

      expect(message.type).toBe('button-bulk-delete');
      expect(message.data.buttonIds).toHaveLength(3);
      expect(typeof message.timestamp).toBe('string');
    });

    it('空の配列でもメッセージを作成できるべき', () => {
      const message: BulkDeleteMessage = {
        type: 'button-bulk-delete',
        data: {
          buttonIds: []
        },
        timestamp: new Date().toISOString()
      };

      expect(message.data.buttonIds).toHaveLength(0);
    });
  });

  describe('BulkMoveMessage', () => {
    it('正しい構造でメッセージを作成できるべき', () => {
      const message: BulkMoveMessage = {
        type: 'button-bulk-move',
        data: {
          buttonIds: ['btn-1', 'btn-2'],
          offsetX: 50,
          offsetY: 30
        },
        timestamp: new Date().toISOString()
      };

      expect(message.type).toBe('button-bulk-move');
      expect(message.data.buttonIds).toHaveLength(2);
      expect(message.data.offsetX).toBe(50);
      expect(message.data.offsetY).toBe(30);
      expect(typeof message.timestamp).toBe('string');
    });

    it('負のオフセット値を許容するべき', () => {
      const message: BulkMoveMessage = {
        type: 'button-bulk-move',
        data: {
          buttonIds: ['btn-1'],
          offsetX: -100,
          offsetY: -50
        },
        timestamp: new Date().toISOString()
      };

      expect(message.data.offsetX).toBe(-100);
      expect(message.data.offsetY).toBe(-50);
    });

    it('ゼロのオフセット値を許容するべき', () => {
      const message: BulkMoveMessage = {
        type: 'button-bulk-move',
        data: {
          buttonIds: ['btn-1'],
          offsetX: 0,
          offsetY: 0
        },
        timestamp: new Date().toISOString()
      };

      expect(message.data.offsetX).toBe(0);
      expect(message.data.offsetY).toBe(0);
    });
  });

  describe('メッセージサイズ検証', () => {
    it('100個のボタン一括更新メッセージが50KB以内であるべき', () => {
      const buttonIds = Array.from({ length: 100 }, (_, i) => `btn-${i}`);
      const message: BulkUpdateMessage = {
        type: 'button-bulk-update',
        data: {
          buttonIds,
          updates: {
            color: '#ff0000',
            width: 100,
            height: 100,
            oscAddress: '/avatar/parameter/test',
            oscValue: '1.0'
          }
        },
        timestamp: new Date().toISOString()
      };

      const messageSize = JSON.stringify(message).length;
      const messageSizeKB = messageSize / 1024;

      // 50KB (51200 bytes) 以内であることを確認
      expect(messageSize).toBeLessThan(51200);

      // 参考値としてログ出力
      console.log(`100個ボタン一括更新メッセージサイズ: ${messageSizeKB.toFixed(2)} KB`);
    });
  });
});
