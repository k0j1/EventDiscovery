import dns from 'node:dns';
import net from 'node:net';

export interface SafeHttpResponse {
  readonly finalUrl: string;
  readonly status: number;
  readonly contentType: string;
  readonly body: string;
}

/**
 * 外部Webサイトへの安全なHTTP取得を担当するOOPクライアントクラス。
 * URLスキーム検証・DNS名前解決後のプライベートIP遮断・手動リダイレクト検証・
 * タイムアウト・レスポンスサイズ上限を厳格に適用する。
 */
export class SafeHttpClient {
  private static readonly MAX_REDIRECTS = 3;
  private static readonly DEFAULT_TIMEOUT_MS = 10000;
  private static readonly MAX_RESPONSE_BYTES = 4 * 1024 * 1024; // 4MB上限
  private static readonly MAX_URL_LENGTH = 500;
  private static readonly USER_AGENT =
    'Mozilla/5.0 (compatible; EventMeguriEventCollector/1.0; +https://eventmeguri.local)';

  private static readonly ALLOWED_CONTENT_TYPES = [
    'text/html',
    'application/xhtml+xml',
    'application/xml',
    'text/xml',
    'application/atom+xml',
    'application/rss+xml',
    'text/plain',
  ];

  private readonly timeoutMs: number;
  private readonly maxBytes: number;

  constructor(
    timeoutMs: number = SafeHttpClient.DEFAULT_TIMEOUT_MS,
    maxBytes: number = SafeHttpClient.MAX_RESPONSE_BYTES
  ) {
    this.timeoutMs = timeoutMs;
    this.maxBytes = maxBytes;
  }

  /**
   * 外部URLの安全性（スキーム・ホスト名・解決先IPアドレス）を検証し、正規化済みURLを返す。
   */
  public async validatePublicUrl(rawUrl: string): Promise<URL> {
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed.length > SafeHttpClient.MAX_URL_LENGTH) {
      throw new Error('有効なURL（500文字以内）を指定してください。');
    }

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new Error('URLの形式が正しくありません。https:// から始まる公開URLを指定してください。');
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('http:// または https:// の公開URLのみ取得できます。');
    }

    if (parsed.username || parsed.password) {
      throw new Error('認証情報を含むURLは指定できません。');
    }

    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !hostname ||
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      hostname.endsWith('.home.arpa')
    ) {
      throw new Error('内部ネットワークやローカルホストのURLにはアクセスできません。');
    }

    // 直接IPが指定されている場合は即座に検証する
    const ipVersion = net.isIP(hostname);
    if (ipVersion !== 0) {
      if (this.isBlockedIpAddress(hostname)) {
        throw new Error('非公開IPアドレスへのアクセスは許可されていません。');
      }
      return parsed;
    }

    // DNS名前解決を行い、すべての解決先IPがパブリックアドレスであることを確認する
    let records: dns.LookupAddress[];
    try {
      records = await dns.promises.lookup(hostname, { all: true, verbatim: true });
    } catch {
      throw new Error('指定されたホスト名を解決できませんでした。URLをご確認ください。');
    }

    if (records.length === 0) {
      throw new Error('指定されたホスト名の接続先が見つかりませんでした。');
    }

    for (const record of records) {
      if (this.isBlockedIpAddress(record.address)) {
        throw new Error('非公開ネットワークに解決されるURLは取得できません。');
      }
    }

    return parsed;
  }

  /**
   * 検証済みURLからHTMLまたはXML本文を安全に取得する（最大3回までのリダイレクトを都度再検証）。
   */
  public async fetchText(rawUrl: string): Promise<SafeHttpResponse> {
    let currentUrl = await this.validatePublicUrl(rawUrl);

    for (let redirectCount = 0; redirectCount <= SafeHttpClient.MAX_REDIRECTS; redirectCount++) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const response = await fetch(currentUrl.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': SafeHttpClient.USER_AGENT,
            Accept:
              'text/html,application/xhtml+xml,application/xml,application/atom+xml,application/rss+xml;q=0.9,*/*;q=0.5',
            'Accept-Language': 'ja,en-US;q=0.7,en;q=0.3',
          },
        });

        // リダイレクト応答の場合は移動先URLを再検証してから追跡する
        if (response.status >= 300 && response.status < 400) {
          const locationHeader = response.headers.get('location');
          if (!locationHeader) {
            throw new Error('リダイレクト先が不正なため取得を中止しました。');
          }
          if (redirectCount >= SafeHttpClient.MAX_REDIRECTS) {
            throw new Error('リダイレクト回数が上限を超えたため取得を中止しました。');
          }
          const nextUrl = new URL(locationHeader, currentUrl).toString();
          currentUrl = await this.validatePublicUrl(nextUrl);
          continue;
        }

        if (!response.ok) {
          throw new Error(`外部サイトがエラー応答（HTTP ${response.status}）を返しました。`);
        }

        const rawContentType = (response.headers.get('content-type') ?? 'text/html').toLowerCase();
        const mimeType = rawContentType.split(';')[0].trim();
        const isAllowedType = SafeHttpClient.ALLOWED_CONTENT_TYPES.some(
          (allowed) => mimeType === allowed || mimeType.endsWith('+xml')
        );
        if (!isAllowedType) {
          throw new Error('HTMLまたはRSS/Atom形式のページのみスクレイピングに対応しています。');
        }

        const contentLengthHeader = response.headers.get('content-length');
        if (contentLengthHeader) {
          const declaredBytes = Number.parseInt(contentLengthHeader, 10);
          if (Number.isFinite(declaredBytes) && declaredBytes > this.maxBytes) {
            throw new Error('ページサイズが上限を超えているため取得を中止しました。');
          }
        }

        const body = await this.readBodyWithByteLimit(response, rawContentType);

        return {
          finalUrl: currentUrl.toString(),
          status: response.status,
          contentType: mimeType,
          body,
        };
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error('外部サイトからの応答がタイムアウトしました。時間をおいて再度お試しください。');
        }
        throw error;
      } finally {
        clearTimeout(timeoutHandle);
      }
    }

    throw new Error('外部サイトの取得を完了できませんでした。');
  }

  /**
   * レスポンスストリームをバイト数上限付きで安全に読み込み、文字コードを判定してデコードする。
   */
  private async readBodyWithByteLimit(
    response: Response,
    rawContentType: string
  ): Promise<string> {
    if (!response.body) {
      return await response.text();
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > this.maxBytes) {
            await reader.cancel();
            throw new Error('受信データサイズが上限を超えたため取得を中止しました。');
          }
          chunks.push(value);
        }
      }
    } finally {
      reader.releaseLock();
    }

    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const encoding = this.resolveTextEncoding(rawContentType, merged);
    try {
      return new TextDecoder(encoding, { fatal: false }).decode(merged);
    } catch {
      return new TextDecoder('utf-8', { fatal: false }).decode(merged);
    }
  }

  /**
   * Content-Type ヘッダーおよび HTML 先頭の meta charset 宣言から文字コードを特定する。
   */
  private resolveTextEncoding(rawContentType: string, bytes: Uint8Array): string {
    const headerMatch = rawContentType.match(/charset\s*=\s*["']?([a-z0-9._-]+)/i);
    if (headerMatch?.[1]) {
      return this.normalizeEncodingLabel(headerMatch[1]);
    }

    // 先頭2KBをASCIIとして走査し <meta charset="..."> 等を確認する
    const headAscii = new TextDecoder('latin1').decode(bytes.subarray(0, 2048));
    const metaMatch = headAscii.match(/charset\s*=\s*["']?([a-z0-9._-]+)/i);
    if (metaMatch?.[1]) {
      return this.normalizeEncodingLabel(metaMatch[1]);
    }

    return 'utf-8';
  }

  private normalizeEncodingLabel(rawLabel: string): string {
    const lower = rawLabel.toLowerCase().trim();
    if (
      lower === 'shift_jis' ||
      lower === 'shift-jis' ||
      lower === 'sjis' ||
      lower === 'windows-31j' ||
      lower === 'ms932' ||
      lower === 'cp932' ||
      lower === 'x-sjis'
    ) {
      return 'shift_jis';
    }
    if (lower === 'euc-jp' || lower === 'euc_jp') {
      return 'euc-jp';
    }
    if (lower === 'utf-8' || lower === 'utf8') {
      return 'utf-8';
    }
    return lower;
  }

  /**
   * IPv4 / IPv6 アドレスがループバック・プライベート・リンクローカル・予約帯域に該当するか判定する。
   */
  private isBlockedIpAddress(ip: string): boolean {
    const normalized = ip.toLowerCase().trim();
    const version = net.isIP(normalized);

    if (version === 4) {
      return this.isBlockedIpv4(normalized);
    }
    if (version === 6) {
      return this.isBlockedIpv6(normalized);
    }
    return true;
  }

  private isBlockedIpv4(ip: string): boolean {
    const parts = ip.split('.').map((octet) => Number.parseInt(octet, 10));
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }

    const [a, b, c] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
    if (a === 127) return true; // 127.0.0.0/8 (loopback)
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / metadata)
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 192.0.0.0/24, 192.0.2.0/24
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
    if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
    if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
    if (a >= 224) return true; // multicast & reserved

    return false;
  }

  private isBlockedIpv6(ip: string): boolean {
    const clean = ip.split('%')[0];
    if (clean === '::' || clean === '::1') {
      return true;
    }

    // IPv4射影アドレス（例: ::ffff:127.0.0.1）
    const mappedIpv4Match = clean.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mappedIpv4Match) {
      return this.isBlockedIpv4(mappedIpv4Match[1]);
    }

    // ユニークローカル（fc00::/7）、リンクローカル（fe80::/10）、マルチキャスト（ff00::/8）
    const firstSegment = clean.split(':')[0] || '0';
    const firstHex = Number.parseInt(firstSegment, 16);
    if (!Number.isNaN(firstHex)) {
      if ((firstHex & 0xfe00) === 0xfc00) return true; // fc00::/7
      if ((firstHex & 0xffc0) === 0xfe80) return true; // fe80::/10
      if ((firstHex & 0xff00) === 0xff00) return true; // ff00::/8
    }

    if (clean.startsWith('64:ff9b:') || clean.startsWith('2001:db8:')) {
      return true;
    }

    return false;
  }
}
