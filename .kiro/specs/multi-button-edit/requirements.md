# Requirements Document

## Project Description (Input)
既存のUIでボタンの複数同時編集を可能にする。

## Introduction

現在のWebPonでは、Editモードでボタンを1つずつ選択して編集する必要があります。複数のボタンに対して同じプロパティ（色、サイズ、OSC設定など）を一括で変更したい場合、各ボタンを個別に編集しなければならず、作業効率が低下しています。本仕様では、複数ボタンの同時選択と一括編集機能を実装し、効率的なワークフローを実現します。

## Requirements

### Requirement 1: 複数ボタンの選択機能
**Objective:** Editモードのユーザーとして、複数のボタンを同時に選択できるようにすることで、一括編集の準備を効率的に行いたい

#### Acceptance Criteria
1. When ユーザーがEditモードでボタンをCtrl+クリック（macOSではCmd+クリック）する, the WebPonアプリ shall 既存の選択状態を維持したまま、クリックされたボタンを選択状態に追加する
2. When ユーザーが既に選択されているボタンをCtrl+クリック（macOSではCmd+クリック）する, the WebPonアプリ shall そのボタンの選択を解除する
3. When ユーザーがEditモードでグリッド上の空白エリアをドラッグする, the WebPonアプリ shall 矩形の選択範囲を視覚的に表示する
4. When ユーザーが矩形選択範囲を確定する, the WebPonアプリ shall 選択範囲内に含まれる全てのボタンを選択状態にする
5. When ユーザーがCtrl+A（macOSではCmd+A）を押下する, the WebPonアプリ shall 現在のページ内の全てのボタンを選択状態にする
6. The WebPonアプリ shall 選択されたボタンに視覚的なハイライト表示（枠線、背景色の変化など）を適用する
7. When ユーザーが選択されていないボタンを通常クリックする, the WebPonアプリ shall 現在の複数選択状態を解除し、クリックされたボタンのみを選択する
8. When ユーザーがグリッド上の空白エリアを通常クリックする, the WebPonアプリ shall 全ての選択状態を解除する

### Requirement 2: 選択状態の表示とフィードバック
**Objective:** Editモードのユーザーとして、現在選択されているボタンの数と状態を明確に把握することで、誤操作を防ぎたい

#### Acceptance Criteria
1. The WebPonアプリ shall 画面上に選択中のボタン数を表示する（例: "3個のボタンを選択中"）
2. While 2個以上のボタンが選択されている, the WebPonアプリ shall 選択状態のインジケーターを表示する
3. When ユーザーが複数ボタンの選択操作を実行する, the WebPonアプリ shall 選択状態の変化を200ms以内にUIに反映する
4. The WebPonアプリ shall 選択されたボタンと選択されていないボタンを視覚的に区別可能な状態で表示する

### Requirement 3: 複数ボタンの一括編集機能
**Objective:** Editモードのユーザーとして、選択した複数のボタンのプロパティを一度に変更することで、編集作業時間を大幅に短縮したい

#### Acceptance Criteria
1. When ユーザーが2個以上のボタンを選択している状態で編集パネルを開く, the WebPonアプリ shall 一括編集モードの編集パネルを表示する
2. The WebPonアプリ shall 一括編集パネルに以下のプロパティ編集項目を提供する: 色、幅、高さ、OSCアドレス、OSC値、グループID
3. When ユーザーが一括編集パネルでプロパティを変更する, the WebPonアプリ shall 選択された全てのボタンに対して同じ変更を適用する
4. When 選択されたボタン間でプロパティ値が異なる場合, the WebPonアプリ shall 該当フィールドに「混在」または「複数の値」などのプレースホルダーを表示する
5. When ユーザーが一括編集でトグルボタン設定を有効化する, the WebPonアプリ shall 選択された全てのボタンにトグル機能を追加する
6. When ユーザーが一括編集でシーケンス設定を有効化する, the WebPonアプリ shall 選択された全てのボタンにシーケンス機能を追加する
7. When ユーザーが一括編集で背景画像を設定する, the WebPonアプリ shall 選択された全てのボタンに同じ背景画像を適用する

### Requirement 4: 一括編集の選択的プロパティ変更
**Objective:** Editモードのユーザーとして、複数ボタンの一部のプロパティのみを変更できるようにすることで、柔軟な編集操作を実現したい

#### Acceptance Criteria
1. The WebPonアプリ shall 一括編集パネルの各プロパティ項目に個別の「適用」チェックボックスを提供する
2. When ユーザーがチェックボックスをオフにする, the WebPonアプリ shall 該当プロパティの変更を選択されたボタンに適用しない
3. When ユーザーがチェックボックスをオンにしてプロパティを変更する, the WebPonアプリ shall 該当プロパティのみを選択されたボタンに適用する
4. The WebPonアプリ shall プロパティが未変更の場合、選択されたボタンの既存値を保持する

### Requirement 5: 複数ボタンの一括削除
**Objective:** Editモードのユーザーとして、選択した複数のボタンを一度に削除することで、レイアウト整理を効率化したい

#### Acceptance Criteria
1. When ユーザーが2個以上のボタンを選択している状態で削除操作を実行する, the WebPonアプリ shall 削除確認ダイアログを表示する
2. The WebPonアプリ shall 削除確認ダイアログに選択されたボタン数を表示する（例: "3個のボタンを削除しますか？"）
3. When ユーザーが削除を確定する, the WebPonアプリ shall 選択された全てのボタンを現在のページから削除する
4. When ユーザーがDeleteキーまたはBackspaceキーを押下し、2個以上のボタンが選択されている, the WebPonアプリ shall 一括削除の確認ダイアログを表示する

### Requirement 6: 複数ボタンの一括移動
**Objective:** Editモードのユーザーとして、選択した複数のボタンをまとめて移動することで、レイアウト調整を効率化したい

#### Acceptance Criteria
1. When ユーザーが選択されたボタンのいずれか1つをドラッグする, the WebPonアプリ shall 選択された全てのボタンを同じ方向・距離だけ移動する
2. The WebPonアプリ shall 複数ボタンの移動中、全ての選択ボタンの位置をリアルタイムで表示する
3. When 複数ボタンの移動中に他のボタンやグループと重なりが発生する, the WebPonアプリ shall 既存の衝突検出ロジックを適用する
4. When ユーザーが複数ボタンの移動をドロップで確定する, the WebPonアプリ shall 全ての選択ボタンの新しい位置を保存する
5. When 複数ボタンの移動後に衝突が検出された場合, the WebPonアプリ shall 移動前の位置に全ての選択ボタンを戻す

### Requirement 7: 複数ボタンのコピー＆ペースト
**Objective:** Editモードのユーザーとして、複数のボタンを一度にコピー＆ペーストすることで、類似したボタンセットの作成を効率化したい

#### Acceptance Criteria
1. When ユーザーがCtrl+C（macOSではCmd+C）を押下し、2個以上のボタンが選択されている, the WebPonアプリ shall 選択された全てのボタンをクリップボードにコピーする
2. When ユーザーがCtrl+V（macOSではCmd+V）を押下し、複数ボタンがコピーされている, the WebPonアプリ shall コピーされた全てのボタンの複製を作成する
3. The WebPonアプリ shall ペーストされた複数ボタンを、元の相対位置関係を保ったまま配置する
4. When ペースト位置に既存ボタンとの重なりが発生する, the WebPonアプリ shall 自動的に重ならない位置にオフセットして配置する
5. When 複数ボタンのペーストが完了する, the WebPonアプリ shall ペーストされたボタンを選択状態にする

### Requirement 8: Undo/Redoでの複数ボタン操作対応
**Objective:** Editモードのユーザーとして、複数ボタンの編集操作を取り消し・やり直しできるようにすることで、安心して編集作業を行いたい

#### Acceptance Criteria
1. When ユーザーが複数ボタンの一括編集を実行する, the WebPonアプリ shall その操作を1つのUndoステップとして履歴に記録する
2. When ユーザーがCtrl+Z（macOSではCmd+Z）を押下する, the WebPonアプリ shall 複数ボタンの一括編集操作を完全に元に戻す
3. When ユーザーがCtrl+Shift+Z（macOSではCmd+Shift+Z）を押下する, the WebPonアプリ shall 取り消した複数ボタンの編集操作を再実行する
4. The WebPonアプリ shall 複数ボタンの削除、移動、コピー＆ペーストの各操作をUndoステップとして記録する

### Requirement 9: LAN同期での複数ボタン編集対応
**Objective:** ホスト/ゲストモードのユーザーとして、複数ボタンの編集操作が他のクライアントに正しく同期されることで、マルチデバイス環境での編集整合性を保ちたい

#### Acceptance Criteria
1. When ホストが複数ボタンの一括編集を実行する, the WebPonアプリ shall 変更内容を接続中の全てのゲストクライアントに送信する
2. When ゲストが複数ボタンの編集同期メッセージを受信する, the WebPonアプリ shall 受信した全ての変更を200ms以内にローカルUIに反映する
3. The WebPonアプリ shall 複数ボタンの削除操作を同期メッセージとして送信する
4. The WebPonアプリ shall 複数ボタンの移動操作を同期メッセージとして送信する

### Requirement 10: パフォーマンスと制約
**Objective:** システムユーザーとして、大量のボタンを選択・編集してもアプリケーションが快適に動作することで、ストレスなく作業を行いたい

#### Acceptance Criteria
1. The WebPonアプリ shall 最大100個のボタンの同時選択をサポートする
2. When ユーザーが50個以上のボタンを選択する, the WebPonアプリ shall 選択操作を500ms以内に完了する
3. When ユーザーが複数ボタンの一括編集を実行する, the WebPonアプリ shall 変更の適用を1秒以内に完了する
4. If 選択されたボタン数が100個を超える場合, the WebPonアプリ shall 警告メッセージを表示し、選択を最初の100個に制限する

### Requirement 11: 互換性と既存機能の保持
**Objective:** 既存ユーザーとして、複数ボタン編集機能の追加によって既存の単一ボタン編集機能が影響を受けないことで、従来のワークフローを継続したい

#### Acceptance Criteria
1. The WebPonアプリ shall 単一ボタン選択時は、既存のButtonEditorコンポーネントを従来通り表示する
2. The WebPonアプリ shall Playモードでは複数選択機能を無効化し、ボタンクリックでOSC送信を実行する
3. The WebPonアプリ shall グループ編集機能と複数ボタン編集機能を独立して動作させる
4. When ユーザーがグループ編集中に複数ボタンを選択しようとする, the WebPonアプリ shall グループ編集を終了してから複数ボタン選択を開始する
