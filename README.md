# Market Insight AI (市場・競合ニュース自動分析ツール)

## Overview
**Market Insight AI** は、経済学部生の分析視点をAIで再現し、最新の市場ニュースを多角的に分析するRAG（Retrieval-Augmented Generation）アプリケーションです。

従来の単純な要約ツールとは異なり、指定されたキーワードに関連する日・英・独のニュースを収集し、「市場へのインパクト」「競合環境」「センチメント」の観点から深堀りした分析レポートを自動生成します。さらに、各記事の内容をコンテキストとして保持したまま、AIと対話（チャット）を行うことで、より深いインサイトを得ることが可能です。

## Features
- **Global News Analysis**: 日本語・英語・ドイツ語のニュースソースから最新記事を収集し、自動翻訳・要約を実行。
- **Economic Insight**: 単なる要約ではなく、経済学的視点に基づいた「市場インパクトスコア (1-5)」や「センチメント分析」を提供。
- **Context-Aware Chat (RAG)**: 記事ごとの内容を記憶したチャットボット機能を搭載。記事の不明点や追加の市場予測について、AIと対話形式で深堀りが可能。
- **Article Management**: 分析結果の保存、サイドバーでのリスト管理、およびCSV形式でのエクスポート機能。
- **Responsive UI**: Tailwind CSSを用いたモダンでレスポンシブなデザイン。モバイルからデスクトップまでシームレスに利用可能。

## Tech Stack

### Backend
- **Framework**: FastAPI (High-performance Async Framework)
- **Language**: Python 3.11+
- **AI/LLM**: OpenAI API (GPT-4o-mini), Prompt Engineering for Economics
- **Tools**: Uvicorn, Feedparser

### Frontend
- **Core**: HTML5, Vanilla JavaScript (ES6+)
- **Styling**: Tailwind CSS (CDN for rapid development)
- **Architecture**: Single Page Application (SPA) style with Async fetch API

## Key Engineering Points

### 1. Modern Architecture Migration
初期プロトタイプ（Streamlit/NiceGUI）から、**FastAPI + Vanilla JS** の構成へ完全リファクタリングを実施しました。
- **Decoupled Architecture**: バックエンド（API）とフロントエンドを分離し、将来的なReact/Vue等への移行やモバイルアプリ化も視野に入れたスケーラブルな設計を採用。
- **Performance**: 非同期処理（`async/await`）を全面的に採用し、複数のニュース記事の同時並行分析を実現。Google News RSSの取得からAI分析までのレイテンシを最小化しました。

### 2. RAG (Retrieval-Augmented Generation) Implementation
LLMの幻覚（Hallucination）を抑制し、事実に基づいた回答を得るためにRAGアーキテクチャを採用しています。
- **Context Injection**: ユーザーが閲覧している記事のタイトル・要約・メタデータを動的にシステムプロンプトへ注入し、その記事に特化した回答を生成。
- **Conversation History**: 記事ごとの対話履歴をフロントエンド側でステート管理し、文脈を維持した自然な会話体験を実現しました。

## How to Setup

### Prerequisites
- Python 3.10 or higher
- OpenAI API Key

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd market-insight-ai
   ```

2. **Create Virtual Environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   ```

3. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment Configuration**
   `.env.example` をコピーして `.env` を作成し、APIキーを設定してください。
   ```bash
   cp .env.example .env
   ```
   `.env` file:
   ```env
   OPENAI_API_KEY=sk-your-api-key-here
   ```

5. **Run Application**
   ```bash
   uvicorn main:app --reload
   ```

6. **Access**
   ブラウザで `http://localhost:8000` にアクセスしてください。

## License
[MIT](https://choosealicense.com/licenses/mit/)
