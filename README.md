# My Menu

> **"오늘 뭐 먹지?" 고민부터 실제 식당 길찾기까지 한 번에 해결하는 AI 맞춤 메뉴 추천 & 주변 매장 탐색 웹앱**

**My Menu**는 식사 시간대, 취향 태그, 예산, 그리고 자유로운 자연어 프롬프트를 바탕으로 실시간 AI 메뉴 추천을 받고, 선택한 메뉴를 파는 **실제 주변 매장과 이동 경로**까지 바로 연결해 주는 모바일 친화적 PWA(Progressive Web App)입니다.

---

## 핵심 특장점

### 1. 조건에 얽매이지 않는 자유로운 커스텀 프롬프트
- 식사 시간대(`아침 / 점심 / 저녁 / 야식`), 5가지 취향 카테고리(`장르 / 맛 / 식감 / 조리 방식 / 음식 종류`), 예산 범위를 고르면 AI 요청 문장이 자동으로 조립됩니다.
- 여기에 그치지 않고 **프롬프트 박스를 눌러 문장을 직접 수정**할 수 있어, 기본 버튼에 없는 세부 상황(날씨, 컨디션, 제외하고 싶은 재료, 혼밥·회식 여부 등)까지 자유롭게 반영해 추천받을 수 있습니다.
- 고르기 번거로울 때는 **`랜덤 조건 뽑기`** 버튼으로 즉시 조건을 조합할 수 있습니다.

### 2. 고정 메뉴판이 아닌 실시간 AI 추천
- 미리 DB에 등록된 제한된 메뉴 풀에서 랜덤으로 뽑는 방식이 아니라, **매 요청마다 AI가 프롬프트와 사용자의 좋아요 취향을 해석해 실시간으로 메뉴를 추천**합니다.
- 훨씬 폭넓은 스펙트럼의 메뉴를 제안받을 수 있으며, **`다른 메뉴 추천받기`** 시 이미 확인한 메뉴를 제외하고 새로운 후보를 생성합니다.

### 3. Google Maps API 기반의 실제 매장 & 정확한 경로 안내
- AI가 존재하지 않는 가게 이름을 지어내는 문제를 방지하기 위해 **메뉴 추천은 AI가, 매장 검색과 길찾기는 Google Maps Platform이 담당**하도록 역할을 분리했습니다.
- 추천 카드의 **`근처 매장 찾기`**를 누르면 실제 영업 중인 주변 식당, 평점·리뷰 수, 오늘의 영업시간, 상세 정보(전화번호·웹사이트·사진)를 조회할 수 있습니다.
- 현재 위치(GPS) 또는 지역명 검색(예: `강남역`, `홍대입구`)을 기준으로 **대중교통 · 도보 · 자동차**별 예상 소요 시간·거리와 지도 위 경로를 바로 확인할 수 있습니다.

---

## 주요 기능

| 영역 | 주요 기능 |
|---|---|
| **홈 (메뉴 추천)** | 식사 시간대 슬라이더, 5개 카테고리 취향 태그, 예산 범위 설정, 프롬프트 직접 편집, 랜덤 조건 뽑기, 실시간 AI 메뉴 3종 추천, 중복 제외 재추천 |
| **주변 매장 찾기** | Google Maps 실시간 지도, 현재 위치 및 지역·장소 검색, 메뉴 칩 전환, 매장 상세 모달, 대중교통·도보·자동차 경로 및 Google 지도 길찾기 연동 |
| **내 설정** | 기본 취향 프리셋 저장 및 홈 화면 불러오기, 좋아요(하트) 메뉴 저장·메모·직접 추가/수정/삭제, 위치 권한 관리 및 로컬 데이터 초기화 |
| **앱 경험 (PWA)** | 로그인 없이 즉시 사용(브라우저 로컬 저장), 오프라인 상태 안내, 모바일 홈 화면 설치 지원 |

---

## 기술 스택

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, `@vis.gl/react-google-maps`, `lucide-react`, `vite-plugin-pwa`
- **Backend / Serverless**: Express (`server.ts`), Vercel Serverless Functions (`api/recommend.ts`, `api/dish-image.ts`)
- **AI & Maps APIs**:
  - `@google/genai` (서버 사이드 Gemini API 메뉴 추천)
  - Google Maps Platform (Maps JavaScript API, Places API, Routes API)

---

## 프로젝트 구조

```text
├── api/                     # Vercel 서버리스 API 엔드포인트
│   ├── recommend.ts         # POST /api/recommend
│   └── dish-image.ts        # GET /api/dish-image
├── server/
│   └── menuApi.ts           # 메뉴 추천 및 음식 썸네일 조회 공통 서버 로직
├── server.ts                # 로컬/Node.js 실행용 Express + Vite 서버
├── src/
│   ├── components/          # HomeView, StoreFinderView, SettingsView 등 UI 컴포넌트
│   ├── data/                # 취향 카테고리, 기본 상태, 로컬 메뉴 카탈로그
│   ├── hooks/               # 온라인 상태, PWA 설치 훅
│   ├── types/               # TypeScript 타입 정의
│   └── utils/               # 로컬 스토리지, 프롬프트 생성, 위치 동의 유틸리티
├── public/                  # 파비콘 및 PWA 아이콘 에셋
├── vercel.json              # Vercel 빌드 및 SPA 라우팅 설정
└── .env.example             # 환경 변수 템플릿
```

---

## 시작하기 (로컬 실행)

### 1. 패키지 설치
```bash
npm install
```

### 2. 환경 변수 설정
`.env.example`을 참고해 루트 경로에 `.env` 파일을 생성하고 API 키를 입력합니다.

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
VITE_GOOGLE_MAPS_API_KEY="YOUR_GOOGLE_MAPS_API_KEY"
APP_URL="http://localhost:3000"
```

> **보안 안내**
> - `GEMINI_API_KEY`는 서버(`/api/recommend`)에서만 사용되며 브라우저 번들에 포함되지 않습니다.
> - `VITE_GOOGLE_MAPS_API_KEY`는 클라이언트 지도 SDK에 사용되므로 Google Cloud Console에서 **웹사이트(HTTP 리퍼러) 제한**과 **API 제한(Maps JavaScript API, Places API (New), Routes API)**을 반드시 설정해 주세요.

### 3. 개발 서버 실행
```bash
npm run dev
```
실행 후 `http://localhost:3000`에서 확인할 수 있습니다.

### 4. 빌드 및 타입 검사
```bash
npm run lint
npm run build
```

---

## 배포 (Vercel)

`vercel.json`과 `api/` 서버리스 함수가 포함되어 있어 Vercel에 바로 배포할 수 있습니다.

1. Vercel 프로젝트 설정(**Settings → Environment Variables**)에 아래 환경 변수를 등록합니다.
   - `GEMINI_API_KEY` (**Secret**)
   - `VITE_GOOGLE_MAPS_API_KEY` (**Config** — 클라이언트 지도 로드용)
2. Google Cloud Console에서 배포 도메인(`https://<your-domain>/*`)에 대한 HTTP 리퍼러 제한을 추가합니다.
3. 기본 빌드 명령어(`npm run build`) 및 출력 디렉토리(`dist`)로 배포합니다.
