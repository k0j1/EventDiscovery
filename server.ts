import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SafeHttpClient } from './src/server/SafeHttpClient';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * イベントめぐり Webアプリケーションサーバークラス（OOP設計）。
 * スクレイピング解析自体はすべてブラウザ側で実行し、サーバーはCORS制約のある外部ページ向けの
 * 安全な生ドキュメント取得中継（/api/fetch-raw）とVite/静的配信のみを担う。
 */
class EventAppServer {
  private static readonly DEFAULT_PORT = 3000;
  private static readonly HOST = '0.0.0.0';
  private readonly app = express();
  private readonly safeHttpClient = new SafeHttpClient();

  constructor() {
    this.configureMiddleware();
    this.registerApiRoutes();
  }

  private configureMiddleware(): void {
    // リクエストボディの上限を16KBに制限し、過大なJSONペイロードを防止する
    this.app.use(express.json({ limit: '16kb' }));

    // 基本的なセキュリティレスポンスヘッダーを付与する
    this.app.use((_req: Request, res: Response, next: NextFunction) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      next();
    });
  }

  private registerApiRoutes(): void {
    // ブラウザ側スクレイパーがCORS制約を回避するための安全な生HTML/XML取得中継エンドポイント
    this.app.post('/api/fetch-raw', async (req: Request, res: Response) => {
      try {
        const body = req.body as Record<string, unknown> | undefined;
        if (!body || typeof body.url !== 'string' || !body.url.trim()) {
          res.status(400).json({
            error: '取得対象の公開URLを指定してください。',
          });
          return;
        }

        const result = await this.safeHttpClient.fetchText(body.url);
        res.json({
          finalUrl: result.finalUrl,
          contentType: result.contentType,
          body: result.body,
        });
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : '外部ページの取得中にエラーが発生しました。';
        res.status(400).json({ error: message });
      }
    });

    // 未定義の /api/* ルートに対して JSON 404 を返す
    this.app.use('/api', (_req: Request, res: Response) => {
      res.status(404).json({ error: '指定されたAPIエンドポイントは存在しません。' });
    });

    // 不正JSONなどのミドルウェアエラーハンドラ
    this.app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({ error: '送信されたJSONデータの形式が正しくありません。' });
        return;
      }
      res.status(500).json({ error: 'サーバー内部でエラーが発生しました。' });
    });
  }

  public async start(): Promise<void> {
    const isProduction = process.env.NODE_ENV === 'production';

    if (!isProduction) {
      // 開発時は Vite を middlewareMode で組み込む
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      this.app.use(vite.middlewares);
    } else {
      // 本番時はビルド済み dist/ を配信する
      const distDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(distDir)) {
        this.app.use(express.static(distDir));
        this.app.get('*', (_req: Request, res: Response) => {
          res.sendFile(path.join(distDir, 'index.html'));
        });
      }
    }

    const port = Number(process.env.PORT) || EventAppServer.DEFAULT_PORT;
    this.app.listen(port, EventAppServer.HOST, () => {
      console.log(`EventMeguri server listening on http://${EventAppServer.HOST}:${port}`);
    });
  }
}

const server = new EventAppServer();
server.start().catch((error) => {
  console.error('サーバー起動に失敗しました:', error);
  process.exit(1);
});
