import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleDishImageLookup } from '../server/menuApi.ts';

interface VercelRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

interface VercelResponse extends ServerResponse {
  status?: (code: number) => VercelResponse;
  json?: (data: unknown) => void;
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: '허용되지 않은 요청 방식입니다.' });
    return;
  }

  let rawName: unknown = req.query?.name;
  if (Array.isArray(rawName)) {
    rawName = rawName[0];
  }
  if (typeof rawName !== 'string' && req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      rawName = parsed.searchParams.get('name') ?? '';
    } catch {
      rawName = '';
    }
  }

  const result = await handleDishImageLookup(rawName);
  sendJson(res, result.status, result.body);
}
