# MERIDIAN MONOLITH Changelog

## Phase 3.48 (`v3.48.0` / Android `versionCode = 52`)
- **対象ファイル**: `index.html`, `styles.css`, `state-and-storage.js`, `audio-engine.js`, `shaders-cosmos.js`, `shaders-relief.js`, `renderer-webgl.js`, `ui-controller.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **光学・物理リアリティ強化**:
  - **黒曜石ミラー距離依存ラフネスボケ**: `evalReflection` に接地面からの距離に応じた5タップ柔らかなブラーを追加し、足元は鮮明・奥ほどピンボケして溶ける磨き黒曜石の実在感を実装。
  - **光学ガラス斜め光沢（スペキュラ）**: 傾き・コード遷移・キックに連動した極薄の斜めガラス反射帯をジャケットへ追加（`TRUE` モード時は完全バイパス）。
  - **天体物理ディテール**: `HORIZON` のドップラー非対称ビーミング強調および全モチーフ共通の奥行き被写界深度（DOF）コントラストを強化。
- **新モチーフ2種追加（6天体 → 8天体独立コンパイル構成・4×2グリッド）**:
  - **`6: CHLADNI`（クラドニ音響定在波）**: コード遷移（`chromaFlux`）やサビ解放をトリガーに6種の固有振動モード `(m, n)` 間を1.4秒かけて自動モーフィング。遷移中は粒子が3D空間へ舞い上がり、次の節線幾何学模様へ滑らかに再形成。
  - **`7: ECLIPSE`（皆既日食・ダイヤモンドリング＆コロナ）**: ジャケット背後を縁取る極細コロナ光環＋ダイヤモンドリング閃光＋和声解放連動の放射ストリーマーを実装。
- **検証結果**: JS結合構文検査・強化版シェーダー監査（全8モチーフ `COSMOS_0..7` + `RELIEF` + `SAFE`、二重宣言ゼロ・未使用ゼロ）・恒久禁止トークン検査・Kotlin括弧検査・`assets/` バイト完全一致検査すべて通過。

## Phase 3.47 (`v3.47.0` / Android `versionCode = 51`)
- **対象ファイル**: `android/app/src/main/java/com/meridian/monolith/AudioVisualizerBridge.kt`, `android/app/src/main/java/com/meridian/monolith/MainActivity.kt`, `ui-controller.js`, `audio-engine.js`, `shaders-cosmos.js`, `shaders-relief.js`, `renderer-webgl.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **12半音クロマ解析・音階＆和声エンジン（19-float ネイティブブリッジ＋Web Audio共通）**:
  - **`uChromaFlux`（コード遷移・転調検出）**: 80Hz〜2.6kHzのFFTから12半音（C〜B）クロマベクトルを集計し、直前平均とのコサイン距離を算出。音量が一定の静かな区間でもコード進行が切り替わった瞬間を拾い、星屑輝度と黒曜石ミラー床・地平線の色ヴェールが滑らかに移ろう演出を実装（`TRUE` モードのジャケット原画は無改変）。
  - **`uHarmonicTension`（和声の緊張度・解決感）**: クロマ内の短2度・トライトーン共鳴比率からテンションコードの張り詰め具合を推定し、星屑の微細な凝縮→解決解放と床グローの張り詰めを連動。
  - **`uPitchContour`（メロディの上下コンター）**: `instPitch` と0.55秒追従ベースラインの差分からフレーズの駆け上がり／沈み込みを抽出し、星屑層の緩やかな上下浮遊へ連動（`STILL` モード時は完全静止）。
- **検証結果**: JS結合構文検査・強化版シェーダー監査（二重宣言ゼロ・未使用ゼロ含む）・恒久禁止トークン検査・Kotlin括弧検査・`assets/` バイト完全一致検査すべて通過。

## Phase 3.46 (`v3.46.0` / Android `versionCode = 50`)
- **対象ファイル**: `shaders-cosmos.js`, `shaders-relief.js`, `renderer-webgl.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **4つの直交心理音響パラメータのシェーダー接続（Step 1）**:
  - **`uAfterglow`（ホール残響テール）**: 黒曜石ミラー反射の減衰係数（`mix(4.2, 3.0, uAfterglow)`）と床グロー残照、星屑輝度の下支えへ連動。音の余韻がある間だけ反射と星屑がゆっくり残り、無音でスッと闇へ沈む演出を実装。
  - **`uTonality`（純音度・音の澄み具合）**: 星屑のフォーカス（`vBokeh *= mix(1.16, 0.86, uTonality)`）とStyledモード時のジャケット明瞭度へ連動（`TRUE` モード時は完全バイパス）。
  - **`uWindX`（ドラム連動の左右空間気流）**: 星屑の奥行き別横ドリフト（`STILL` 時は `0`）および黒曜石ミラー波紋の傾きへ連動し、立体的な左右の空気感を付与。
  - **`uBeatPulse`（テンポ確信度付き1拍ビート呼吸）**: 黒曜石地平線ラインへ規則的な1拍呼吸を追加（`STILL` 時は `0`）。
- **検証結果**: JS結合構文検査・強化版シェーダー監査（二重宣言ゼロ・未使用ゼロ含む）・恒久禁止トークン検査・Kotlin括弧検査・`assets/` バイト完全一致検査すべて通過。

## Phase 3.45.2 (`v3.45.2` / Android `versionCode = 49`)
- **対象ファイル**: `shaders-relief.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **黒曜石ミラー反射の完全ゼロ到達グラデーション溶け込み**:
  - 反射の描画レンジを `0.62 → 0.88`（早期 `discard` も `baseY - 0.94`）へ延長し、指数減衰に2乗スムーズステップ `pow(1.0 - smoothstep(0.0, 0.86, dist), 2.0)` を乗算することで、下端で明るさが厳密に `0.000` に到達し途中の横見切れ線を解消。
  - 奥（下）へ行くほど左右角もわずかに中心寄りへ柔らかくフェードする `reflEdgeFade` と、`subFloorGlow` 側のゼロ収束フェードを追加し、純黒OLEDへ自然に溶け合う仕上がりに調整。
- **検証結果**: JS結合構文検査・強化版シェーダー監査（二重宣言ゼロ含む）・恒久禁止トークン検査・Kotlin括弧検査・`assets/` バイト完全一致検査すべて通過。

## Phase 3.45.1 (`v3.45.1` / Android `versionCode = 48`)
- **対象ファイル**: `shaders-cosmos.js`, `shaders-relief.js`, `renderer-webgl.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **天体シェーダー二重Uniform宣言バグの修正**:
  - Phase 3.45 で追加した連続波動位相のUniform名 `uWavePhase` が既存の `uWavePhase`（アーム発光波）と衝突し6天体シェーダーがフォールバックへ落ちていた不具合を修正。新設位相を **`uUndulPhase`** へ完全分離し、既存 `uWavePhase` とのバインド衝突も解消。
  - 自動監査スクリプトに GLSL内の同一 `uniform` / `varying` 二重宣言を即エラーとする検査を追加。
- **検証結果**: JS結合構文検査・強化版シェーダー監査（二重宣言ゼロ含む）・恒久禁止トークン検査・Kotlin括弧検査・`assets/` バイト完全一致検査すべて通過。

## Phase 3.45 (`v3.45.0` / Android `versionCode = 47`)
- **対象ファイル**: `index.html`, `state-and-storage.js`, `audio-engine.js`, `shaders-cosmos.js`, `shaders-relief.js`, `renderer-webgl.js`, `ui-controller.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **`WAV` ダイヤル追加＆ `JKT` 3段モード切り替え（`LOCK / WAVE / LIVE`）**:
  - `SYN` の横に **`WAV`** ピルを追加し、ジョグダイヤルで波打ち全体の強度を `0%〜150%`（デフォルト `50%`、タップでリセット、0%で完全OFF）調整・永続保存できるように実装。
  - コントロールシートに **`JKT`** モード切り替えボタンを追加し、ジャケット本体の揺れ方を `JKT LOCK`（完全静止・星屑とミラー床のみ波打ち）／`JKT WAVE`（連続位相の優雅な外周うねり・デフォルト）／`JKT LIVE`（ライブ会場の重低音震動＋熱気リプル）の3段階で切り替え可能に（`TRUE` モード時は原画保護を優先）。
- **小刻み震えの解消（連続位相CPU積分＋対数スケール＋スパース特徴抽出）**:
  - シェーダー内の `uTime * uWaveFreq` による位相ジャンプ（Phase Jitter）を廃止し、`audio-engine.js` 側で毎フレーム時間積分した連続位相 `uWavePhase` を渡すことで、音程変化時の小刻みな震えを根絶。
  - `songRange` と波動入力に対数圧縮（dB相当）を導入し、さらに直近平均から突出した特徴イベント（強いキック、小節頭 `barAccent`、ブレイク解放、サビ突入）だけをクールダウン `0.26s` 付きで拾い、長い余韻で滑らかに減衰させるスパース波動エンジンへ刷新。
- **検証結果**: JS結合構文検査・全シェーダー（`RELIEF` + `SAFE` + 6天体モチーフ）Uniform/Varying/精度/括弧監査・恒久禁止トークン検査・Kotlin括弧検査・`assets/` バイト完全一致検査すべて通過。

## Phase 3.44 (`v3.44.0` / Android `versionCode = 46`)
- **対象ファイル**: `audio-engine.js`, `shaders-cosmos.js`, `shaders-relief.js`, `renderer-webgl.js`, `ui-controller.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **曲全体最大音量ベースの「グラデーション拡大レンジ」（1秒前＋曲全体ハイブリッド）**:
  - 曲全体の最大エネルギー `trackMaxEnergy`（基準下限 `0.56`、大音量で即時追従、静寂ドロップでもサビの頂点を記憶する約125秒の超緩慢減衰）を導入し、曲送り時（`setTrackMeta` / `handleAudioFile`）にリセット。
  - 曲ごとの学習済みピークを `localStorage` (`meridian_song_peaks`, 最大120曲) に永続化し、2回目以降の再生は0秒目から正確な最大音量レンジで開始。
  - ローカル音声ファイル読込時は `AudioBuffer` の非同期プリスキャン（50ms窓RMSの98パーセンタイル）で曲全体の真の最大音量を即座に確定。
  - 曲全体正規化（72%）＋直近1秒アクセント（28%）を合成した連続値 `songRange` (`uSongRange`) を新設し、`impactZoom`・`geoExpand`・星屑の空間スケール（`0.84〜1.16x`）・ジャケット基準スケール（`STILL` 静止厳守）を滑らかにグラデーション拡大。
- **音響パラメータ連動の 3D 波動（波打ち）エフェクト**:
  - `lowBass`・`kickFlare`・`songRange` から波動振幅 `waveUndulate` (`uWaveUndulate`)、`instPitch`・`rolloff` から空間周波数 `waveFreq` (`uWaveFreq`) を算出。
  - `shaders-cosmos.js`: `PULSE` では中心から外周へ伝播する進行波、`ORBIT` では緩やかな定在波、`STILL` では完全停止となる3D Y/Z波動変位を星屑空間に追加。
  - `shaders-relief.js`: ジャケット中央（`spRad < 0.46`）は100%無歪みで鮮明さを維持しつつ、Styledモード時は外周縁に進行波屈折を適用。黒曜石ミラー反射床には Styled / `TRUE` 両モードで滑らかな波動うねり（`mirrorWave`）を追加。
- **検証結果**: JS結合構文検査・全シェーダー（`RELIEF` + `SAFE` + 6天体モチーフ）Uniform/Varying/精度/括弧監査・恒久禁止トークン検査・Kotlin括弧検査・`assets/` バイト完全一致検査すべて通過。

## Phase 3.43 (`v3.43.0` / Android `versionCode = 45`) — 2027-01-02
- **対象ファイル**: `ui-controller.js`, `state-and-storage.js`, `shaders-relief.js`, `shaders-cosmos.js`, `renderer-webgl.js`, `android/app/src/main/java/com/meridian/monolith/MainActivity.kt`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **総点検バグ修正＆クリーンアップ**:
  - `ui-controller.js`: VAULT から過去標本を呼び出した際にも `persistSpecimenToNative` を実行し、Android 内部ストレージ（`filesDir`）側と確実に同期するよう修正。
  - `MainActivity.kt`: `onDestroy()` に `mainHandler.removeCallbacksAndMessages(null)` を追加し、遅延ポーリング等のコールバック残存を解消。
  - `state-and-storage.js`: ネイティブ保存時のデータ上限を `1.4MB` / `1600px` 基準（超過時は JPEG 96 自動切替）へ最適化し、起動時の復元速度と IPC 安定性を向上。
  - `shaders-relief.js` / `shaders-cosmos.js` / `renderer-webgl.js`: 全6モチーフとジャケットシェーダーで未使用だったレガシー uniform 宣言と毎フレームの無駄なバインド呼び出しを一掃。

## Phase 3.42 (`v3.42.0` / Android `versionCode = 44`) — 2027-01-02
- **対象ファイル**: `android/app/src/main/java/com/meridian/monolith/AudioVisualizerBridge.kt`, `android/app/src/main/java/com/meridian/monolith/MainActivity.kt`, `audio-engine.js`, `shaders-cosmos.js`, `shaders-relief.js`, `renderer-webgl.js`, `ui-controller.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **低音ライブエフェクトの復活＆高音圧サビ対応**:
  - `audio-engine.js` のキック発光クラスター相対突出ゲートに上限 `0.88` と `rawKickHit` バイパスを導入し、バンド曲や EDM の連続低音サビで判定が 1.0 を超えて沈黙するバグを修正。
  - `AudioVisualizerBridge.kt` の FFT キャプチャサイズを `512 -> 1024` へ倍増し、サブベース（35–105Hz）とローベース（105–260Hz）を2分離。
  - `RELIEF_FRAG` の黒曜石ミラー床面へサブベース連動の低音フロアパルス（`subFloorGlow`）と広幅ホライゾンフラッシュを復活（`TRUE` モードでもジャケット色味を変えず床面で低音ライブ感を表現）。
- **休眠・新規音響パラメータの活用（`uInhale` / `uBarAccent` / `uLowBass` / `uCrest` / `uZcr` / `uRolloff`）**:
  - 波形からクレストファクター（音の抜け・尖り）とゼロ交差率（ZCR・歪みギター／シンバル空気感）、FFT から85%スペクトル・ロールオフ（音の広がり）をゼロ追加負荷で抽出し、17-float ブリッジで転送。
  - `uInhale`（ブレイク直前の引き込み）× `uBarAccent`（小節頭キック解放）、`uRolloff`（ソロの親密さ↔サビの宇宙開放）、`uCrest`（粒子シャープ化）、`uLowBass`＋`uZcr`（黒曜石ミラーの流体うねり＆微細さざ波）をシェーダーへ統合。

## Phase 3.41 (`v3.41.0` / Android `versionCode = 43`) — 2027-01-01
- **対象ファイル**: `index.html`, `styles.css`, `state-and-storage.js`, `shaders-relief.js`, `ui-controller.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **横画面編集バーの表示バグ完全修正**:
  - `#control-sheet` を `#player-anchor` から独立した DOM 兄弟要素へ分離し、CSS `transform` による `position: fixed` 包含ブロック化（編集バーが画面下端へ落ちる現象）を根本解消。横画面では確実に画面右端（再生バーが右側にある場合は左端へ自動回避）に全項目収まるサイドドロワーとして表示。
- **再生バー（ミニプレイヤー）の自由ドラッグ移動**:
  - `#mini-player` の曲名／空き領域を 8px 以上ドラッグすることで画面内の好きな位置へ自由配置でき、画面比率（`rx, ry`）として永続化。曲名ダブルタップで中央下の標準位置へリセット可能。
- **タブレット高解像度ネイティブ優先＆5タップ Catmull-Rom 補間**:
  - `QUALITY_PROFILES` を「解像度はネイティブ優先・軽量化は粒子数で稼ぐ」方針へ刷新（`BALANCED` DPR 上限 `2.60` / 粒子 `12万`、`ULTRA` DPR 上限 `3.00`、`ADAPT` 初期値 OFF）。
  - `RELIEF_FRAG` に 5タップ Catmull-Rom バイキュービック補間を導入し、低解像度アートワークのタブレット拡大時の粗さを大幅に改善。

## Phase 3.40 (`v3.40.0` / Android `versionCode = 42`) — 2026-12-31
- **対象ファイル**: `android/app/src/main/java/com/meridian/monolith/MainActivity.kt`, `shaders-relief.js`, `state-and-storage.js`, `geometry-sampler.js`, `renderer-webgl.js`, `ui-controller.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **タブレット曲送り時のタイトル・カバー追従強化**:
  - `MainActivity.kt` に 1.6 秒間隔の軽量セッション監視ポーリングと、`skipNext` / `skipPrevious` / `togglePlayPause` 実行後 300ms / 900ms / 1800ms の追いかけ再取得を追加。HyperOS で通知リスナーコールバックが遅延・途切れても確実に同期。
  - `lastTrackKey` にビットマップ実画素の簡易フィンガープリントを追加し、遅れて届くカバー差し替えを確実に検知。アートワーク転送上限も `1400px -> 2048px` へ拡張。
  - `ui-controller.js` で手動画像固定中（`pinCustomSpecimen`）に `PIN · ` をサブ表記し、曲送り操作時は自動で音楽アプリ同期へ復帰。
- **タブレット横画面ジャケット拡大＆高品位アップスケール**:
  - `RELIEF_FRAG` に横画面（`uAspect > 1.15`）専用の 1.24 倍ジャケット基準スケール拡大を追加。
  - 低解像度カバー向けにゼロ追加フェッチの Cubic-Hermite アップスケール補間と `uTexSize` 連動の適応 8 近傍 CAS シャープ化を導入。
  - `BALANCED` の DPR 上限を `1.65 -> 1.95`、`ADAPT` 下限を `0.75 -> 0.85` へ引き上げ、タブレット大画面でのジャケット精細度を改善。

## Phase 3.39 (`v3.39.0` / Android `versionCode = 41`) — 2026-12-31
- **対象ファイル**: `android/app/src/main/java/com/meridian/monolith/MainActivity.kt`, `state-and-storage.js`, `ui-controller.js`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **タブレット再起動時の画像消失バグ修正（ネイティブ永続化＋HyperOS対策）**:
  - `MainActivity.kt` にアプリ専用内部ストレージ（`filesDir`）へ直接読み書きする `saveLocalSpecimen` / `loadLocalSpecimen` / `saveLocalPrefs` / `loadLocalPrefs` ブリッジを追加。Android WebView（`file://` オリジン）の IndexedDB 揮発や権限エラーが起きても、取り込んだ画像と設定が確実に次回起動時に復元されるよう二重化。
  - `fileChooserLauncher` / `onShowFileChooser` に `FLAG_GRANT_READ_URI_PERMISSION` と `clipData` フォールバックを追加（Redmi / HyperOS ギャラリー対応）。
  - `ui-controller.js` でファイル選択直後にメモリ上の `Blob` へ即時コピーし、一時 URI 権限失効前にネイティブ保存・IndexedDB 保存の両方へ安全に渡すよう改修。

## Phase 3.38 (`v3.38.0` / Android `versionCode = 40`) — 2026-12-31
- **対象ファイル**: `index.html`, `styles.css`, `state-and-storage.js`, `shaders-relief.js`, `shaders-cosmos.js`, `geometry-sampler.js`, `renderer-webgl.js`, `ui-controller.js`, `android/app/src/main/java/com/meridian/monolith/MainActivity.kt`, `android/app/build.gradle.kts`, `android/app/src/main/assets/*`
- **横画面ネイティブ化（タブレット専用レイアウト）**:
  - `@media (min-width: 768px) and (orientation: landscape)` を新設し、ミニプレイヤーを中央下フローティング・ピル型、コントロールシートを右端スライドイン・サイドドロワー（幅344px・スクロール対応）へ最適化。
  - Android `MainActivity.kt` にカットアウト端まで没入する `LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES`、`onConfigurationChanged` での即時 `resizeCanvas()` 再同期、ネイティブ画面向き切替ブリッジ `setScreenOrientation(auto/portrait/landscape)` を追加。
  - `shaders-cosmos.js` に横長ディスプレイ時の星屑水平ワイド展開を追加。
- **軽量化・タブレット向け設定**:
  - `RELIEF_FRAG` 冒頭にジャケット＋黒曜石ミラー外のバウンディングボックス早期 `discard` を導入（見た目変化ゼロで横画面左右余白のGPUフィルレート負荷を大幅削減）。
  - コントロールシートに `ECO / BAL / ULT` 品質プリセット（DPR上限・粒子上限・テクスチャ上限・スキャン解像度を一括制御、タブレット初回は `BALANCED` 自動選択）、`FPS AUTO / 60 / 30` 上限、`回転AUTO / 縦固定 / 横固定`、`ADAPT`（フレーム時間連動アダプティブDPR）を追加し IndexedDB へ永続化。
- **ジャケット＆星屑のさらなる高精度化**:
  - `RELIEF_FRAG` を斜め4近傍も含む 8近傍対角加重 CAS シャープ化（リンギング抑止クランプ付き）へ強化し、3Dチルト時のエッジへ解析的サブピクセルアンチエイリアス（`aaUv`）を追加。
  - `geometry-sampler.js` のテクスチャ上限を `ULTRA` 時最大 `4096px`、輪郭色スキャンを `768px` へ拡張。
  - `shaders-cosmos.js` に面積保存サブピクセル輝度減衰（`subPxAtten`）と1等星向け純円形・黒体放射風白熱コア（十字スパイクなし）を導入。

All notable changes to MERIDIAN MONOLITH (Web / PWA + Android WebView) are recorded here.

## Phase 3.37 (v3.37.0 / versionCode 39) - 2026-12-31
- **Modified Files**:
  - `audio-engine.js`, `shaders-cosmos.js`, `changelog.md`
  - `android/app/build.gradle.kts`, `android/app/src/main/assets/*` (all 9 web files synced)
- **Changes**:
  - Eliminated cross-screen particle teleportation and frantic strobe flickering from Phase 3.36: removed `mix(pos, targetCl, pull)` and local particle displacement completely so 93% of celestial stars remain 100% smooth and unperturbed (receiving only gentle zero-displacement local luminance resonance).
  - Converted 7% of particles (`isEvStar = step(0.93, h4)`) into dedicated invisible-until-triggered in-place blooming clusters that fade in smoothly (`25ms` smoothstep attack) directly at the event coordinate and dissolve gracefully over `280-520ms` cubic ease-out afterglow.
  - Upgraded trigger gating in `audio-engine.js` to relative peak prominence above rolling 1.2s band baselines with `180-360ms` refractory cooldowns so quiet intros stay calm and true drum/instrument accents bloom cleanly.
- **Verification**:
  - Concatenated all 7 JS modules in `<script>` load order and validated syntax + zero top-level collisions via Node `new Function`.
  - Audited GLSL `precision highp float` parity, brace/paren balance, and ban list across all 8 WebGL programs.
  - Verified byte-for-byte sync to `android/app/src/main/assets/`.

## Phase 3.36 (v3.36.0 / versionCode 38) - 2026-12-31
- **Modified Files**:
  - `audio-engine.js`, `shaders-cosmos.js`, `renderer-webgl.js`, `changelog.md`
  - `android/app/build.gradle.kts`, `android/app/src/main/assets/*` (all 9 web files synced)
- **Changes**:
  - Implemented a 6-slot **Instant Photonic Sound-Cluster Ring Buffer** (`evPos[6]`, `evMeta[6]`) in `audio-engine.js` with 4-band independent sharp attack detection (Kick, Snare/Rim/Clap, Hi-Hat/Cymbal, Pitch-Localized Piano/Guitar/Synth Pluck, and Vocal/Brass/String Entrance) so rapid drum fills and ghost notes flower concurrently in 3D space without overwriting prior hits.
  - Added dedicated **Photonic Event Condensation** in `shaders-cosmos.js`: 18% of stardust instantaneously condenses into dense 3D incandescent star-clusters at each sound event's spatial coordinate (~12ms attack, 85-240ms decay) while the surrounding 82% celestial field ripples with local gravitational pinch & ignition.
  - Calibrated `SEN` dial (`uVisStrength`) to smoothly span both subtle/elegant celestial accents (low-mid `SEN`) and punchy beat-by-beat visualizer bursts (mid-high `SEN`), with automatic genre and `TRUE`-mode color harmony.
- **Verification**:
  - Concatenated all 7 JS modules in `<script>` load order and validated syntax + zero top-level collisions via Node `new Function`.
  - Audited GLSL uniforms, varyings, `precision highp float` parity, fixed-loop ES 1.00 compliance, and uniform counts across all 8 WebGL programs.
  - Verified permanent ban list, Kotlin brace/paren balance, and byte-for-byte sync to `android/app/src/main/assets/`.

## Phase 3.35 (v3.35.0 / versionCode 37) - 2026-12-31
- **Modified Files**:
  - `index.html`, `styles.css`, `state-and-storage.js`, `shaders-relief.js`, `shaders-cosmos.js`, `renderer-webgl.js`, `ui-controller.js`, `changelog.md`
  - `android/app/build.gradle.kts`, `android/app/src/main/assets/*` (all 9 web files synced)
- **Changes**:
  - Eliminated unnatural fixed square/circle/spoke particle artifacts: replaced linear-correlated `h1..h6` hashes with 2-stage non-linear decorrelated hashing, removed square `stillPos` and `uQuietGlide` square deformation (now serene elliptical halo + smooth luminance dimming), replaced hard `RING` 8-spokes & static center circle with curved spiral dust filaments and differentially rotating core cloud, and added continuous tangential photon stream drift to `HORIZON` lensing arcs.
  - Added bespoke `ORBIT` versions (`orbitPos` + `orbitMotifGlow`) to all 6 celestial motifs (`SPIRAL`, `BARRED`, `RING`, `PULSAR`, `HORIZON`, `NEBULA`), and updated `COSMOS` selection in `ui-controller.js` so switching motifs preserves `ORBIT` mode instead of forcing `PULSE`.
  - Added independent **`TRUE`** toggle button (`#btn-true` in `.sheet-row-4`) for 1:1 faithful original artwork rendering: zero chromatic phase-shift, zero wavy border distortion (`contourWave`), zero color grading / glow blowout (soft highlight roll-off above `0.86`, gain capped at `<= 1.0`), and subtle natural artwork-harmonized stardust.
- **Verification**:
  - Concatenated all 7 JS modules in `<script>` load order and validated syntax + zero top-level collisions via Node `new Function`.
  - Audited GLSL uniforms, varyings, `precision highp float` parity, and per-motif `pulsePos`/`orbitPos`/`cosmosMotifGlow`/`orbitMotifGlow` declarations across all 8 WebGL programs.
  - Verified permanent ban list, Kotlin brace/paren balance, and byte-for-byte sync to `android/app/src/main/assets/`.

## Phase 3.34 (v3.34.0 / versionCode 36) - 2026-12-30
- **Modified / Added Files**:
  - `index.html`, `styles.css`, `shaders-relief.js`, `shaders-cosmos.js`, `state-and-storage.js`, `audio-engine.js`, `geometry-sampler.js`, `renderer-webgl.js`, `ui-controller.js`, `changelog.md`
  - `android/app/build.gradle.kts`, `android/app/src/main/assets/*` (all 9 web files synced)
- **Changes**:
  - Split the monolithic ~5,193-line `index.html` into 9 clean responsibility-based classic files (`index.html` + `styles.css` + 7 ordered `<script src="...">` modules) compatible with both GitHub Pages and Android WebView `file:///android_asset/` (zero ES module CORS errors).
  - Fixed Phase 3.33 black-screen shader compilation failure on mobile GPUs by replacing the 3x-inlined 6-branch uber-shader with 6 independent lightweight motif vertex shaders (`buildCosmosVert(0..5)`) compiled lazily on demand.
  - Added a 3-layer crash-proof WebGL safety net in `renderer-webgl.js`: independent `reliefProg` survival (album specimen & mirror never vanish if a point shader fails), minimal `POINT_VERT_SAFE` fallback program, and 1-line diagnostic toast (`GL: ...`) on any shader error.
  - Created `changelog.md` and established dedicated `monolith-dev` maintenance workflow.
- **Verification**:
  - Concatenated all 7 JS modules in `<script>` load order and validated syntax + zero top-level collisions via Node `new Function`.
  - Audited GLSL uniforms, varyings, and `precision highp float` parity across `RELIEF_VERT`/`RELIEF_FRAG`, all 6 `buildCosmosVert(0..5)`/`POINT_FRAG`, and `POINT_VERT_SAFE`/`POINT_FRAG`.
  - Verified byte-for-byte sync between root web files and `android/app/src/main/assets/`.

## Phase 3.33 (v3.33.0 / versionCode 35) - 2026-12-30
- **Modified Files**: `index.html`, `android/app/build.gradle.kts`, `android/app/src/main/assets/index.html`
- **Changes**:
  - Added 6-pill `.cosmos-bar` (`SPIRAL / BARRED / RING / PULSAR / HORIZON / NEBULA`) to `#control-sheet` for switching celestial astrophysics motifs.
  - Known issue (fixed in Phase 3.34): 3x-inlined 6-branch `evalCosmos()` exceeded mobile GPU vertex shader limits and blacked out the WebGL canvas.

## Phase 3.32 (v3.32.0 / versionCode 34) - 2026-12-30
- **Modified Files**: `index.html`, `android/app/build.gradle.kts`, `android/app/src/main/assets/index.html`
- **Changes**:
  - Added 5-pill `.genre-bar` (`AUTO / CLASSIC / BAND / VOCAL / ELEC`) with `uGenreW` weighting: `CLASSIC` & `VOCAL` use 0% RGB prism split (Ivory-Gold specular rim / Pearl breath), while `BAND` & `ELEC` use crisp optical chromatic phase-shift contours.
  - Added agile psychoacoustic uniforms: `uHammer` (~10ms rise / ~65ms decay), `uInstPitch`, `uPitchVel`, and `uOstinato` repetition accumulator.
  - Permanently locked unidirectional galaxy spin (`orbitDir = 1.0`, zero mid-song reversal) and raised top rotation speed cap from `0.92` to `2.35`.

## Phase 3.31 (v3.31.0 / versionCode 33) - 2026-12-30
- **Modified Files**: `index.html`, `android/app/build.gradle.kts`, `android/app/src/main/assets/index.html`
- **Changes**:
  - Eliminated noisy 44% shifted jacket-copy particles (`isSpatial = 1.0` for 100% pure spatial stardust).
  - Replaced jacket-copy scatter with edge-only optical chromatic phase-shift contours on album specimen and obsidian mirror reflection.
  - Implemented true 3D draw order: Pass 1 Back 82% Stardust -> Pass 2 Crisp Album Specimen (solid occlusion `0.985`) -> Pass 3 Front 18% Stardust with central clearance window.

## Phase 3.30 (v3.30.0 / versionCode 32) - 2026-12-29
- **Modified Files**: `index.html`, `android/app/src/main/java/com/meridian/monolith/MainActivity.kt`, `android/app/build.gradle.kts`, `android/app/src/main/assets/index.html`
- **Changes**:
  - Permanently removed iTunes Search API / external keyword artwork search from `MainActivity.kt`; direct `MediaSession` artwork only (upgrading to official `artUri` strictly when higher resolution).
  - Upgraded Android-to-WebView artwork transfer to lossless PNG (`<= 2.2 MB`, JPEG 98 fallback).
  - Added ringing-free neighbor-clamped CAS sharpening in `RELIEF_FRAG`.

## Phase 3.29.1 (v3.29.1 / versionCode 31) - 2026-12-29
- **Modified Files**: `index.html`, `android/app/build.gradle.kts`, `android/app/src/main/assets/index.html`
- **Changes**:
  - Fixed `POINT_FRAG` `uPassMode` precision mismatch (`mediump` -> `highp`) that caused Android WebGL link failures.
  - Raised DPR cap to `2.75`, enabled mipmaps + anisotropic filtering, added soft-knee highlight protection, COMP foreground dark micro-rim, and pruned faint dust haze.
