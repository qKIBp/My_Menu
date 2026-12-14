import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface RecommendRequestBody {
  prompt?: string;
  isCustomPrompt?: boolean;
  mealTime?: string;
  selectedTopics?: string[];
  minPrice?: string;
  maxPrice?: string;
  likedMenus?: Array<{ name: string; tags?: string[]; note?: string }>;
  excludeMenuNames?: string[];
}

const DISH_IMAGE_CACHE = new Map<string, string | null>();
const WIKI_HEADERS = {
  'User-Agent': 'MyMenuApp/1.0 (https://aistudio.google.com)',
};

function isUsableDishImageUrl(url: string | undefined): url is string {
  if (!url || !url.startsWith('http')) return false;
  const lower = url.toLowerCase();
  if (
    lower.includes('.svg') ||
    lower.includes('.ogg') ||
    lower.includes('.ogv') ||
    lower.includes('flag_of_') ||
    lower.includes('commons-logo') ||
    lower.includes('disambig') ||
    lower.includes('ambox') ||
    lower.includes('map_of_')
  ) {
    return false;
  }
  return true;
}

async function searchWikipediaImage(lang: 'ko' | 'en', query: string): Promise<string | null> {
  const clean = query.trim();
  if (!clean) return null;

  try {
    const url =
      `https://${lang}.wikipedia.org/w/api.php?` +
      new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: clean,
        gsrlimit: '4',
        prop: 'pageimages',
        piprop: 'thumbnail',
        pithumbsize: '480',
        format: 'json',
      }).toString();

    const res = await fetch(url, {
      headers: WIKI_HEADERS,
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            index?: number;
            thumbnail?: { source?: string };
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999)
    );

    for (const page of pages) {
      const title = (page.title ?? '').toLowerCase();
      if (title.includes('동음이의') || title.includes('disambiguation')) continue;
      if (isUsableDishImageUrl(page.thumbnail?.source)) {
        return page.thumbnail.source;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function searchCommonsDishImage(query: string): Promise<string | null> {
  const clean = query.trim();
  if (!clean) return null;

  try {
    const url =
      'https://commons.wikimedia.org/w/api.php?' +
      new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrnamespace: '6',
        gsrsearch: `${clean} food`,
        gsrlimit: '4',
        prop: 'imageinfo',
        iiprop: 'url|mime',
        iiurlwidth: '480',
        format: 'json',
      }).toString();

    const res = await fetch(url, {
      headers: WIKI_HEADERS,
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            index?: number;
            imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999)
    );

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info?.mime?.startsWith('image/')) continue;
      if (info.mime.includes('svg')) continue;
      const candidate = info.thumburl || info.url;
      if (isUsableDishImageUrl(candidate)) {
        return candidate;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveExternalDishImage(
  menuName: string,
  queryKo?: string,
  queryEn?: string
): Promise<string | undefined> {
  const cacheKey = `${menuName}|${queryKo ?? ''}|${queryEn ?? ''}`.toLowerCase();
  if (DISH_IMAGE_CACHE.has(cacheKey)) {
    return DISH_IMAGE_CACHE.get(cacheKey) ?? undefined;
  }

  const koTerm = (queryKo || menuName).trim();
  const enTerm = (queryEn || '').trim();

  let found: string | null = await searchWikipediaImage('ko', koTerm);
  if (!found && enTerm) {
    found = await searchWikipediaImage('en', enTerm);
  }
  if (!found && enTerm) {
    found = await searchCommonsDishImage(enTerm);
  }
  if (!found && koTerm !== menuName.trim()) {
    found = await searchWikipediaImage('ko', menuName.trim());
  }
  if (!found) {
    found = await searchCommonsDishImage(enTerm || koTerm);
  }

  if (DISH_IMAGE_CACHE.size >= 500) {
    const oldestKey = DISH_IMAGE_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      DISH_IMAGE_CACHE.delete(oldestKey);
    }
  }
  DISH_IMAGE_CACHE.set(cacheKey, found);
  return found ?? undefined;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/dish-image', async (req: Request, res: Response) => {
    const name = typeof req.query.name === 'string' ? req.query.name.trim().slice(0, 80) : '';
    if (!name) {
      res.status(400).json({ error: '메뉴 이름이 필요합니다.' });
      return;
    }
    const image = await resolveExternalDishImage(name);
    res.json({ image: image ?? null });
  });

  app.post('/api/recommend', async (req: Request, res: Response) => {
    const body = (req.body || {}) as RecommendRequestBody;
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 500) : '';
    const isCustomPrompt = body.isCustomPrompt === true && prompt.length > 0;
    const validMealTimes = new Set(['아침', '점심', '저녁', '야식']);
    const mealTime =
      !isCustomPrompt && typeof body.mealTime === 'string' && validMealTimes.has(body.mealTime.trim())
        ? body.mealTime.trim()
        : '';
    const selectedTopics = Array.isArray(body.selectedTopics)
      ? body.selectedTopics.filter((t): t is string => typeof t === 'string').slice(0, 20)
      : [];
    const parseValidPrice = (raw: unknown): number | null => {
      if (typeof raw !== 'string') return null;
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 0) return null;
      return Math.floor(num);
    };
    const minPriceNum = parseValidPrice(body.minPrice);
    const maxPriceNum = parseValidPrice(body.maxPrice);
    const likedMenus = Array.isArray(body.likedMenus)
      ? body.likedMenus.filter((m) => m && typeof m.name === 'string').slice(0, 20)
      : [];
    const excludeMenuNames = Array.isArray(body.excludeMenuNames)
      ? body.excludeMenuNames.filter((n): n is string => typeof n === 'string').slice(0, 15)
      : [];

    if (!prompt && selectedTopics.length === 0 && !mealTime) {
      res.status(400).json({ error: '추천 받을 주제나 프롬프트를 입력해 주세요.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API 키가 설정되지 않았습니다. Settings > Secrets에서 GEMINI_API_KEY를 확인해 주세요.',
      });
      return;
    }

    const formattedLikedMenus = likedMenus.map((m) => {
      const tags = Array.isArray(m.tags)
        ? m.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0 && t !== '직접 추가')
        : [];
      const note =
        typeof m.note === 'string' &&
        m.note.trim().length > 0 &&
        m.note.trim() !== '홈에서 좋아요 저장됨'
          ? m.note.trim()
          : '';
      const details = [tags.length > 0 ? `태그: ${tags.join(', ')}` : '', note ? `메모: ${note}` : '']
        .filter(Boolean)
        .join(' / ');
      return details ? `${m.name} (${details})` : m.name;
    });

    const userCondition = [
      isCustomPrompt
        ? `사용자가 직접 작성·수정한 추천 프롬프트 (최우선 적용 — 이 문장에 담긴 음식 종류, 맛, 조리법, 식사 시간, 가격대, 상황 조건을 빠짐없이 정확히 따르세요): "${prompt}"`
        : prompt
          ? `사용자 요청 프롬프트: "${prompt}"`
          : '',
      !isCustomPrompt && mealTime ? `선택된 식사 시간: ${mealTime}` : '',
      !isCustomPrompt && selectedTopics.length > 0
        ? `선택된 조건 태그: ${selectedTopics.join(', ')}`
        : '',
      !isCustomPrompt && (minPriceNum !== null || maxPriceNum !== null)
        ? minPriceNum !== null && maxPriceNum !== null && minPriceNum === maxPriceNum
          ? `희망 가격대: ${minPriceNum.toLocaleString()}원`
          : `희망 가격대: ${minPriceNum !== null ? `${minPriceNum.toLocaleString()}원` : '제한없음'} ~ ${maxPriceNum !== null ? `${maxPriceNum.toLocaleString()}원` : '제한없음'}`
        : '',
      formattedLikedMenus.length > 0
        ? isCustomPrompt
          ? `사용자 좋아요 목록 (단, 위에서 사용자가 직접 작성·수정한 프롬프트의 조건과 정확히 어울릴 때만 참고하고, 프롬프트의 메뉴·맛·가격·조건과 조금이라도 다르면 좋아요 목록은 무시하세요): ${formattedLikedMenus.join(', ')}`
          : `사용자 좋아요 목록 (현재 조건·가격대와 비슷하거나 어울리는 메뉴가 있다면 우선적으로 추천에 반영해 주세요): ${formattedLikedMenus.join(', ')}`
        : '',
      excludeMenuNames.length > 0
        ? `다음 메뉴는 방금 추천했으므로 제외하고 새로운 3가지 메뉴를 추천해 주세요: ${excludeMenuNames.join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const requestConfig = {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        '당신은 한국 외식 메뉴와 식사 취향을 잘 아는 다정한 음식 큐레이터입니다. ' +
        '사용자의 프롬프트, 선택 조건(장르: 한식/중식/일식/양식/동남아식/인도·중동식/멕시코·남미식/퓨전·기타, ' +
        '맛: 달콤한 맛/짭짤한 맛/새콤한 맛/감칠맛/매콤한 맛/고소한 맛/담백한 맛/상큼한 맛, ' +
        '식감: 바삭한/쫄깃한/부드러운/촉촉한/아삭한/꾸덕한/탱글한/쫀득한, ' +
        '조리 방식: 구이/튀김/볶음/찜/끓임/생식/조림/삶음/무침/훈제, ' +
        '음식 종류: 분식/고기·구이/회·해산물/찜·탕·찌개/면·국수/샐러드·포케/밥·덮밥/빵·디저트, ' +
        '식사 시간: 아침/점심/저녁/야식), 희망 가격대를 반영해 실제로 주변 식당에서 주문하기 좋은 서로 다른 메뉴 3가지를 추천하세요. ' +
        '특히 사용자가 직접 작성·수정한 프롬프트가 주어진 경우, 해당 프롬프트의 모든 요구사항(특정 음식, 맛, 가격, 식사 시간, 제외 조건 등)을 다른 어떤 정보보다 최우선으로 엄격히 따르세요. ' +
        '사용자 좋아요 목록이 제공된 경우, 현재 요청 조건·프롬프트·가격대와 부합하거나 비슷한 결(같은 음식 종류, 장르, 맛, 식감, 조리 방식 등)의 메뉴가 좋아요 목록에 있다면 해당 메뉴 자체 또는 그와 매우 유사한 스타일의 메뉴를 우선 추천하되, 직접 수정한 프롬프트의 의도와 어긋난다면 좋아요 목록보다 프롬프트를 우선하세요. ' +
        '단, 제외 목록(excludeMenuNames)에 있는 메뉴는 중복 추천하지 말고, 좋아요 목록에 현재 조건과 어울리는 메뉴가 전혀 없을 때에만 조건에 맞는 새로운 메뉴로 구성하세요. ' +
        '각 메뉴 이름은 주변 식당 검색에 바로 활용할 수 있도록 자연스럽고 명확한 한국어 음식명으로 작성하고, ' +
        '2~3개의 어울리는 한국어 태그, 먹고 싶어지는 한 문장 설명, 예상 1인분 가격(예: "10,000원")을 JSON으로만 응답하세요. ' +
        '가게 이름이나 주소 등 매장 정보는 절대 생성하지 마세요.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          menus: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: '영문 케밥 케이스 고유 ID (예: spicy-pork-rice)' },
                name: { type: Type.STRING, description: '한국어 메뉴 이름 (예: 직화 제육볶음 정식)' },
                imageQueryKo: {
                  type: Type.STRING,
                  description: '이미지 검색용 핵심 한국어 요리명 (예: 제육볶음, 돈코츠 라멘, 타코)',
                },
                imageQueryEn: {
                  type: Type.STRING,
                  description: '이미지 검색용 영어 요리명 (예: Jeyuk bokkeum, Tonkotsu ramen, Beef taco)',
                },
                tags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2~3개의 짧은 한국어 태그 (장르/맛/음식 종류 등)',
                },
                desc: { type: Type.STRING, description: '먹고 싶어지는 친근한 한 문장 설명 (한국어)' },
                price: { type: Type.STRING, description: '예상 가격 문자열 (예: 10,000원)' },
              },
              required: ['id', 'name', 'imageQueryKo', 'imageQueryEn', 'tags', 'desc', 'price'],
            },
          },
        },
        required: ['menus'],
      },
    };

    const contents = `다음 조건에 딱 맞는 한국 외식 메뉴 3가지를 추천해 주세요.\n${userCondition}`;
    const attempts: Array<{ model: string; delayMs: number }> = [
      { model: 'gemini-4-hydrogen', delayMs: 0 },
      { model: 'gemini-4-hydrogen', delayMs: 700 },
      { model: 'gemini-3.1-flash-lite', delayMs: 500 },
    ];

    const isTransientError = (err: unknown): boolean => {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      return (
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED')
      );
    };

    try {
      let responseText = '';
      let lastError: unknown = null;

      for (const attempt of attempts) {
        if (attempt.delayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, attempt.delayMs));
        }
        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents,
            config: requestConfig,
          });
          responseText = (response.text ?? '').trim();
          if (responseText) break;
        } catch (err) {
          lastError = err;
          if (!isTransientError(err)) {
            throw err;
          }
        }
      }

      if (!responseText) {
        throw lastError ?? new Error('AI 응답을 받지 못했습니다.');
      }

      const parsed = JSON.parse(responseText) as {
        menus?: Array<{
          id: string;
          name: string;
          imageQueryKo?: string;
          imageQueryEn?: string;
          tags: string[];
          desc: string;
          price: string;
        }>;
      };

      if (!parsed.menus || !Array.isArray(parsed.menus) || parsed.menus.length === 0) {
        res.status(502).json({ error: 'AI 응답 형식을 해석하지 못했습니다. 다시 시도해 주세요.' });
        return;
      }

      const menus = await Promise.all(
        parsed.menus.slice(0, 3).map(async (m, idx) => {
          const image = await resolveExternalDishImage(
            m.name,
            m.imageQueryKo,
            m.imageQueryEn
          );
          return {
            id: m.id || `ai-menu-${Date.now()}-${idx}`,
            name: m.name,
            tags: Array.isArray(m.tags) ? m.tags.slice(0, 3) : ['추천 메뉴'],
            desc: m.desc,
            price: m.price,
            image,
          };
        })
      );

      res.json({ menus });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
      if (isTransientError(err)) {
        res.status(503).json({
          error: '현재 AI 서버에 요청이 일시적으로 몰려 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.',
        });
        return;
      }
      if (
        rawMessage.includes('API_KEY_INVALID') ||
        rawMessage.includes('PERMISSION_DENIED') ||
        rawMessage.includes('403')
      ) {
        res.status(403).json({
          error: 'Gemini API 키를 확인할 수 없습니다. Settings > Secrets에서 GEMINI_API_KEY를 확인해 주세요.',
        });
        return;
      }
      res.status(500).json({
        error: '메뉴 추천 생성 중 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`My Menu server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
