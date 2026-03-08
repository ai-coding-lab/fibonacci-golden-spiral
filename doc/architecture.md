# アーキテクチャドキュメント

## ディレクトリ構成

```
fibonacci-golden-spiral/
├── PROMPT.md               # 要求仕様
├── README.md               # プロジェクト概要
├── Dockerfile              # コンテナイメージ定義
├── docker-compose.yml      # コンテナ実行設定
├── .gitignore              # Git除外設定
├── doc/
│   └── architecture.md     # 本ドキュメント
└── src/
    ├── index.html          # メインHTML
    ├── style.css           # スタイルシート
    ├── app.js              # アプリケーションロジック
    └── summary.html        # プロンプト要約ページ
```

## 使用ライブラリ一覧

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| なし（バニラJS） | - | 外部ライブラリ不使用 |

## コンテナレベルのデータフロー

```mermaid
flowchart LR
    subgraph Host["ホストマシン"]
        Browser["ブラウザ"]
    end

    subgraph Docker["Docker Container"]
        Nginx["Nginx :80"]
        Static["静的ファイル<br>/usr/share/nginx/html"]
    end

    Browser -->|"HTTP :8888"| Nginx
    Nginx --> Static

    subgraph External["外部サービス"]
        Unsplash["Unsplash API<br>画像配信"]
    end

    Browser -->|"HTTPS"| Unsplash
```

## モジュールレベルのデータフロー

```mermaid
flowchart TB
    subgraph UI["UI Layer"]
        Controls["Controls<br>スライダー・ボタン"]
        NatureBtns["Nature Buttons<br>画像切替"]
    end

    subgraph Core["Core Logic"]
        FibGen["generateFibonacci()<br>数列生成"]
        RectCalc["calculateSpiralRectangles()<br>四角形位置計算"]
        Animate["animate()<br>描画ループ"]
    end

    subgraph Canvas["Canvas Rendering"]
        MainCanvas["mainCanvas<br>螺旋描画"]
        GraphCanvas["graphCanvas<br>収束グラフ"]
    end

    subgraph Display["Display Elements"]
        RatioDisplay["ratioDisplay<br>比率表示"]
        NatureOverlay["natureOverlay<br>画像オーバーレイ"]
    end

    Controls -->|"項数・速度"| FibGen
    FibGen -->|"fibSequence"| RectCalc
    RectCalc -->|"rects[]"| Animate
    Animate -->|"drawRectangle()<br>drawSpiralArc()"| MainCanvas
    Animate -->|"drawConvergenceGraph()"| GraphCanvas
    Animate -->|"updateRatioDisplay()"| RatioDisplay
    NatureBtns -->|"setNatureImage()"| NatureOverlay
```

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle: init()
    Idle --> Drawing: drawBtn click
    Drawing --> Paused: drawBtn click
    Paused --> Drawing: drawBtn click
    Drawing --> Completed: 全項描画完了
    Completed --> Idle: reset()
    Paused --> Idle: reset()
    Drawing --> Idle: reset()
```

## 計算アルゴリズム

### フィボナッチ数列

```
F(0) = 1
F(1) = 1
F(n) = F(n-1) + F(n-2)
```

### 黄金比

```
φ = (1 + √5) / 2 ≈ 1.6180339887...
```

### 螺旋描画

各フィボナッチ四角形に対して、特定のコーナーを中心とした90度の円弧を描画。
方向は4項ごとに循環：右→上→左→下

```javascript
switch (index % 4) {
    case 0: // 左下コーナー中心、180° → 270°
    case 1: // 右下コーナー中心、90° → 180°
    case 2: // 右上コーナー中心、0° → 90°
    case 3: // 左上コーナー中心、270° → 360°
}
```
