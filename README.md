# Fibonacci Golden Spiral Visualizer

黄金比・フィボナッチ螺旋ビジュアライザー

## Overview

黄金比とフィボナッチ数列が生み出す美しい螺旋を可視化するWebアプリケーション。

## Features

- フィボナッチ数列の四角形表示
- 黄金螺旋のアニメーション描画
- 隣接項の比率がφに収束する様子のグラフ表示
- 自然界の例（オウムガイ、ひまわり、銀河）のオーバーレイ
- 項数・描画速度のコントロール

## Quick Start

```bash
docker compose up --build
```

ブラウザで http://localhost:8888 にアクセス

## Tech Stack

- HTML5 Canvas
- Vanilla JavaScript
- CSS3 (Flexbox, Grid, Animations)
- Docker + Nginx

## Project Structure

```
fibonacci-golden-spiral/
├── PROMPT.md           # Requirements specification
├── README.md           # This file
├── Dockerfile
├── docker-compose.yml
├── doc/                # Documentation
│   └── architecture.md
└── src/
    ├── index.html      # Main page
    ├── style.css       # Styles
    ├── app.js          # Application logic
    └── summary.html    # Prompt summary page
```

## License

MIT
