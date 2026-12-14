import type { AppState, MenuItem, StoreItem } from '../types/menu';

export const GENRES = [
  '한식',
  '중식',
  '일식',
  '양식',
  '동남아식',
  '인도·중동식',
  '멕시코·남미식',
  '퓨전·기타',
] as const;

export const FLAVORS = [
  '달콤한 맛',
  '짭짤한 맛',
  '새콤한 맛',
  '감칠맛',
  '매콤한 맛',
  '고소한 맛',
  '담백한 맛',
  '상큼한 맛',
] as const;

export const TEXTURES = [
  '바삭한',
  '쫄깃한',
  '부드러운',
  '촉촉한',
  '아삭한',
  '꾸덕한',
  '탱글한',
  '쫀득한',
] as const;

export const COOKING_METHODS = [
  '구이',
  '튀김',
  '볶음',
  '찜',
  '끓임',
  '생식',
  '조림',
  '삶음',
  '무침',
  '훈제',
] as const;

export const FOOD_TYPES = [
  '분식',
  '고기·구이',
  '회·해산물',
  '찜·탕·찌개',
  '면·국수',
  '샐러드·포케',
  '밥·덮밥',
  '빵·디저트',
] as const;

export const MEAL_TIMES = [
  '아침',
  '점심',
  '저녁',
  '야식',
] as const;

export const TOPIC_CATEGORIES = [
  { id: 'genre', label: '장르', items: GENRES },
  { id: 'flavor', label: '맛', items: FLAVORS },
  { id: 'texture', label: '식감', items: TEXTURES },
  { id: 'cooking', label: '조리 방식', items: COOKING_METHODS },
  { id: 'foodType', label: '음식 종류', items: FOOD_TYPES },
] as const;

export const ALL_TOPICS = [
  ...GENRES,
  ...FLAVORS,
  ...TEXTURES,
  ...COOKING_METHODS,
  ...FOOD_TYPES,
] as const;

export const DISH_IMAGES = {
  kimchiStew: '/src/assets/images/kimchi_stew_dish_1796320203954.jpg',
  cheeseKatsu: '/src/assets/images/cheese_katsu_dish_1796320204326.jpg',
  roseTteokbokki: '/src/assets/images/rose_tteokbokki_dish_1796320205215.jpg',
  malatang: '/src/assets/images/malatang_bowl_dish_1796320205053.jpg',
  creamPasta: '/src/assets/images/cream_pasta_dish_1796320204845.jpg',
  bulgogiBowl: '/src/assets/images/bulgogi_bowl_dish_1796320206314.jpg',
} as const;

export interface CatalogMenuItem extends MenuItem {
  priceNum: number;
  keywords?: string[];
}

export const MENU_CATALOG: CatalogMenuItem[] = [
  {
    id: 'kimchi-stew',
    name: '매콤한 김치찌개',
    tags: ['한식', '매콤한 맛', '감칠맛', '촉촉한', '끓임', '찜·탕·찌개', '점심', '저녁'],
    desc: '잘 익은 김치와 돼지고기의 깊고 얼큰한 한 끼',
    price: '9,000원',
    priceNum: 9000,
    image: DISH_IMAGES.kimchiStew,
    keywords: ['혼밥', '가성비', '빠르게', '국물', '찌개', '밥', '얼큰'],
  },
  {
    id: 'cheese-katsu',
    name: '바삭한 치즈 돈카츠',
    tags: ['일식', '고소한 맛', '담백한 맛', '바삭한', '쫄깃한', '튀김', '고기·구이', '점심', '저녁'],
    desc: '모짜렐라 치즈가 가득한 바삭한 돈카츠',
    price: '11,500원',
    priceNum: 11500,
    image: DISH_IMAGES.cheeseKatsu,
    keywords: ['혼밥', '치즈', '바삭', '튀김'],
  },
  {
    id: 'rose-tteok',
    name: '매콤달콤 로제 떡볶이',
    tags: ['한식', '퓨전·기타', '매콤한 맛', '달콤한 맛', '꾸덕한', '쫀득한', '끓임', '분식', '간식', '야식'],
    desc: '부드러운 크림과 매콤한 소스의 인기 조합',
    price: '9,000원',
    priceNum: 9000,
    image: DISH_IMAGES.roseTteokbokki,
    keywords: ['가성비', '빠르게', '크림', '간식'],
  },
  {
    id: 'mara-tang',
    name: '얼큰한 마라탕',
    tags: ['중식', '매콤한 맛', '감칠맛', '쫄깃한', '아삭한', '끓임', '찜·탕·찌개', '점심', '저녁', '야식'],
    desc: '원하는 재료를 담아 즐기는 얼얼한 국물 요리',
    price: '10,500원',
    priceNum: 10500,
    image: DISH_IMAGES.malatang,
    keywords: ['혼밥', '국물', '얼큰', '스트레스', '향신료'],
  },
  {
    id: 'cream-pasta',
    name: '베이컨 크림 파스타',
    tags: ['양식', '고소한 맛', '짭짤한 맛', '감칠맛', '부드러운', '꾸덕한', '볶음', '면·국수', '점심', '저녁'],
    desc: '고소한 크림 소스와 짭짤한 베이컨의 조화',
    price: '12,000원',
    priceNum: 12000,
    image: DISH_IMAGES.creamPasta,
    keywords: ['파스타', '면', '크림', '데이트'],
  },
  {
    id: 'bulgogi-bowl',
    name: '달달한 소불고기 덮밥',
    tags: ['한식', '달콤한 맛', '짭짤한 맛', '감칠맛', '부드러운', '촉촉한', '볶음', '조림', '밥·덮밥', '점심', '저녁'],
    desc: '단짠 소불고기와 밥을 간편하게 즐기는 덮밥',
    price: '9,500원',
    priceNum: 9500,
    image: DISH_IMAGES.bulgogiBowl,
    keywords: ['혼밥', '가성비', '빠르게', '덮밥', '고기'],
  },
  {
    id: 'sundubu-stew',
    name: '얼큰 해물 순두부찌개',
    tags: ['한식', '매콤한 맛', '감칠맛', '부드러운', '탱글한', '끓임', '찜·탕·찌개', '회·해산물', '아침', '점심', '저녁'],
    desc: '부드러운 순두부와 시원한 해물 육수 찌개',
    price: '9,500원',
    priceNum: 9500,
    image: DISH_IMAGES.kimchiStew,
    keywords: ['혼밥', '가성비', '국물', '따뜻한', '찌개', '얼큰'],
  },
  {
    id: 'spicy-pork',
    name: '직화 제육볶음 정식',
    tags: ['한식', '매콤한 맛', '달콤한 맛', '쫄깃한', '볶음', '구이', '고기·구이', '밥·덮밥', '점심', '저녁'],
    desc: '불향 가득한 매콤달콤 제육과 공깃밥 정식',
    price: '10,000원',
    priceNum: 10000,
    image: DISH_IMAGES.bulgogiBowl,
    keywords: ['혼밥', '가성비', '빠르게', '고기', '든든한', '불향'],
  },
  {
    id: 'tonkotsu-ramen',
    name: '진한 돈코츠 라멘',
    tags: ['일식', '짭짤한 맛', '고소한 맛', '감칠맛', '쫄깃한', '촉촉한', '끓임', '삶음', '면·국수', '점심', '저녁', '야식'],
    desc: '깊은 돼지뼈 육수와 쫄깃한 면발의 라멘',
    price: '10,500원',
    priceNum: 10500,
    image: DISH_IMAGES.malatang,
    keywords: ['혼밥', '빠르게', '면', '국물'],
  },
  {
    id: 'udon-set',
    name: '따뜻한 어묵 우동 정식',
    tags: ['일식', '담백한 맛', '감칠맛', '쫄깃한', '탱글한', '끓임', '삶음', '면·국수', '아침', '점심', '간식'],
    desc: '깔끔한 가쓰오 국물과 유부초밥 가성비 세트',
    price: '8,500원',
    priceNum: 8500,
    image: DISH_IMAGES.creamPasta,
    keywords: ['혼밥', '가성비', '빠르게', '국물', '담백'],
  },
  {
    id: 'guobaorou',
    name: '바삭 새콤달콤 꿔바로우',
    tags: ['중식', '새콤한 맛', '달콤한 맛', '바삭한', '쫀득한', '튀김', '고기·구이', '저녁', '야식'],
    desc: '쫀득한 찹쌀 튀김에 새콤달콤한 소스 코팅',
    price: '14,000원',
    priceNum: 14000,
    image: DISH_IMAGES.cheeseKatsu,
    keywords: ['바삭', '튀김', '고기'],
  },
  {
    id: 'jjamppong',
    name: '해물 직화 짬뽕',
    tags: ['중식', '매콤한 맛', '감칠맛', '쫄깃한', '탱글한', '볶음', '끓임', '면·국수', '회·해산물', '점심', '저녁'],
    desc: '신선한 해산물이 들어간 칼칼하고 시원한 국물',
    price: '9,500원',
    priceNum: 9500,
    image: DISH_IMAGES.malatang,
    keywords: ['혼밥', '가성비', '면', '국물', '얼큰', '불향'],
  },
  {
    id: 'rose-risotto',
    name: '쉬림프 로제 리조또',
    tags: ['양식', '퓨전·기타', '고소한 맛', '달콤한 맛', '부드러운', '꾸덕한', '탱글한', '끓임', '밥·덮밥', '점심', '저녁'],
    desc: '통통한 새우와 부드러운 로제 소스 리조또',
    price: '13,000원',
    priceNum: 13000,
    image: DISH_IMAGES.roseTteokbokki,
    keywords: ['로제', '새우', '부드러운'],
  },
  {
    id: 'tuna-gimbap-ramen',
    name: '참치김밥 & 라면 세트',
    tags: ['한식', '짭짤한 맛', '고소한 맛', '매콤한 맛', '아삭한', '쫄깃한', '끓임', '분식', '면·국수', '아침', '점심', '간식', '야식'],
    desc: '참치김밥 한 줄과 따끈한 라면의 알찬 조합',
    price: '8,000원',
    priceNum: 8000,
    image: DISH_IMAGES.kimchiStew,
    keywords: ['혼밥', '가성비', '빠르게', '간단한', '얼큰'],
  },
  {
    id: 'beef-pho',
    name: '진한 소고기 쌀국수',
    tags: ['동남아식', '담백한 맛', '감칠맛', '부드러운', '촉촉한', '끓임', '삶음', '면·국수', '아침', '점심', '저녁'],
    desc: '향긋하고 시원한 육수로 속이 편한 쌀국수',
    price: '10,500원',
    priceNum: 10500,
    image: DISH_IMAGES.malatang,
    keywords: ['혼밥', '국물', '면', '담백', '향신료'],
  },
  {
    id: 'crispy-burger-set',
    name: '수제 더블 치즈버거 세트',
    tags: ['양식', '짭짤한 맛', '고소한 맛', '감칠맛', '바삭한', '촉촉한', '구이', '튀김', '고기·구이', '점심', '저녁'],
    desc: '육즙 패티와 치즈, 바삭한 감자튀김 세트',
    price: '11,000원',
    priceNum: 11000,
    image: DISH_IMAGES.cheeseKatsu,
    keywords: ['혼밥', '빠르게', '버거', '치즈', '바삭한'],
  },
  {
    id: 'salmon-poke',
    name: '신선한 연어 포케 샐러드',
    tags: ['퓨전·기타', '동남아식', '상큼한 맛', '담백한 맛', '새콤한 맛', '부드러운', '아삭한', '생식', '무침', '샐러드·포케', '회·해산물', '아침', '점심'],
    desc: '생연어와 아보카도를 곁들인 산뜻한 포케 볼',
    price: '12,000원',
    priceNum: 12000,
    image: DISH_IMAGES.bulgogiBowl,
    keywords: ['혼밥', '가벼운', '다이어트', '샐러드'],
  },
  {
    id: 'crispy-fried-chicken',
    name: '바삭 후라이드 & 양념 반반 치킨',
    tags: ['한식', '퓨전·기타', '고소한 맛', '달콤한 맛', '매콤한 맛', '바삭한', '촉촉한', '튀김', '고기·구이', '저녁', '야식'],
    desc: '겉은 바삭하고 속은 촉촉한 육즙 가득 치킨',
    price: '19,000원',
    priceNum: 19000,
    keywords: ['치킨', '야식', '바삭한', '맥주'],
  },
  {
    id: 'woodfired-pizza',
    name: '화덕 페퍼로니 치즈 피자',
    tags: ['양식', '짭짤한 맛', '고소한 맛', '감칠맛', '바삭한', '쫄깃한', '꾸덕한', '구이', '빵·디저트', '점심', '저녁', '야식'],
    desc: '쫄깃한 화덕 도우에 짭짤한 페퍼로니와 진한 치즈',
    price: '18,000원',
    priceNum: 18000,
    keywords: ['피자', '치즈', '화덕'],
  },
  {
    id: 'garlic-bossam',
    name: '부드러운 마늘 보쌈 정식',
    tags: ['한식', '담백한 맛', '달콤한 맛', '감칠맛', '부드러운', '촉촉한', '삶음', '찜', '무침', '고기·구이', '점심', '저녁', '야식'],
    desc: '잡내 없이 야들야들 삶은 수육과 알싸한 마늘 소스',
    price: '13,000원',
    priceNum: 13000,
    keywords: ['보쌈', '족발', '수육', '무침'],
  },
  {
    id: 'butter-chicken-curry',
    name: '인도식 버터 치킨 커리 & 난',
    tags: ['인도·중동식', '고소한 맛', '달콤한 맛', '감칠맛', '부드러운', '꾸덕한', '끓임', '구이', '밥·덮밥', '빵·디저트', '점심', '저녁'],
    desc: '부드러운 토마토 버터 커리와 갓 구운 쫄깃한 난',
    price: '13,500원',
    priceNum: 13500,
    keywords: ['커리', '카레', '인도', '난', '향신료'],
  },
  {
    id: 'mexican-beef-taco',
    name: '직화 비프 타코 & 나초 플래터',
    tags: ['멕시코·남미식', '상큼한 맛', '짭짤한 맛', '바삭한', '아삭한', '구이', '무침', '고기·구이', '점심', '저녁', '간식'],
    desc: '살사 소스의 상큼함과 바삭한 또띠아의 조화',
    price: '12,500원',
    priceNum: 12500,
    keywords: ['타코', '멕시코', '부리또', '살사', '불향', '향신료'],
  },
  {
    id: 'smoked-duck-bento',
    name: '훈제오리 & 계절 나물 덮밥',
    tags: ['한식', '담백한 맛', '짭짤한 맛', '쫄깃한', '아삭한', '훈제', '구이', '무침', '밥·덮밥', '고기·구이', '아침', '점심', '저녁'],
    desc: '은은한 훈제 향이 배어든 오리고기와 깔끔한 나물 한 그릇',
    price: '10,500원',
    priceNum: 10500,
    keywords: ['도시락', '훈제', '건강식', '불향'],
  },
  {
    id: 'abalone-porridge',
    name: '고소한 전복 야채죽',
    tags: ['한식', '담백한 맛', '고소한 맛', '감칠맛', '부드러운', '촉촉한', '끓임', '밥·덮밥', '회·해산물', '아침', '점심'],
    desc: '참기름 향이 솔솔 나는 부드럽고 든든한 전복죽',
    price: '11,000원',
    priceNum: 11000,
    keywords: ['죽', '아침', '속편한'],
  },
  {
    id: 'croissant-brunch',
    name: '에그 베네딕트 & 크로와상 브런치',
    tags: ['양식', '퓨전·기타', '고소한 맛', '달콤한 맛', '바삭한', '부드러운', '구이', '삶음', '빵·디저트', '아침', '간식'],
    desc: '결이 살아있는 바삭한 크로와상과 진한 아메리카노 한 잔',
    price: '13,000원',
    priceNum: 13000,
    keywords: ['브런치', '빵', '디저트', '커피', '아침'],
  },
  {
    id: 'sashimi-don',
    name: '숙성 광어·연어 사케동',
    tags: ['일식', '담백한 맛', '감칠맛', '상큼한 맛', '탱글한', '부드러운', '생식', '조림', '회·해산물', '밥·덮밥', '점심', '저녁'],
    desc: '입안에서 부드럽게 녹는 생선회와 간장 조림 양념 덮밥',
    price: '14,500원',
    priceNum: 14500,
    keywords: ['회', '해산물', '연어', '덮밥', '사시미'],
  },
];

export const DEFAULT_STORES_DB: Record<string, StoreItem[]> = {
  '매콤한 김치찌개': [
    { id: 's1', name: '정성 김치찌개 본점', distance: '280m', rating: '4.8', price: '9,000원', status: '영업 중', address: '테헤란로 12길 18', x: '28%', y: '34%' },
    { id: 's2', name: '엄마손 생고기 김치찌개', distance: '450m', rating: '4.6', price: '9,500원', status: '영업 중', address: '역삼로 4길 22', x: '62%', y: '26%' },
    { id: 's3', name: '백채 한식당', distance: '620m', rating: '4.5', price: '8,500원', status: '15분 뒤 마감', address: '논현로 85길 7', x: '74%', y: '62%' },
  ],
  '바삭한 치즈 돈카츠': [
    { id: 's4', name: '카츠야 프리미엄', distance: '210m', rating: '4.9', price: '11,500원', status: '영업 중', address: '테헤란로 14길 9', x: '48%', y: '30%' },
    { id: 's5', name: '하루 돈카츠', distance: '510m', rating: '4.7', price: '10,000원', status: '영업 중', address: '강남대로 94길 15', x: '24%', y: '64%' },
    { id: 's6', name: '미소카츠', distance: '790m', rating: '4.5', price: '9,800원', status: '영업 중', address: '봉은사로 6길 30', x: '70%', y: '48%' },
  ],
  '매콤달콤 로제 떡볶이': [
    { id: 's7', name: '배떡 로제분식', distance: '320m', rating: '4.7', price: '9,000원', status: '영업 중', address: '역삼로 10길 5', x: '38%', y: '42%' },
    { id: 's8', name: '청년다방 역삼점', distance: '540m', rating: '4.6', price: '11,000원', status: '영업 중', address: '테헤란로 20길 11', x: '66%', y: '56%' },
    { id: 's9', name: '신전떡볶이 스쿨점', distance: '680m', rating: '4.4', price: '7,500원', status: '영업 중', address: '논현로 79길 14', x: '22%', y: '30%' },
  ],
  '얼큰한 마라탕': [
    { id: 's10', name: '탕화쿵푸 마라탕', distance: '260m', rating: '4.8', price: '10,500원', status: '영업 중', address: '강남대로 98길 12', x: '54%', y: '38%' },
    { id: 's11', name: '라화쿵부 마라', distance: '490m', rating: '4.6', price: '9,900원', status: '영업 중', address: '테헤란로 8길 27', x: '30%', y: '58%' },
    { id: 's12', name: '신룽푸 마라탕', distance: '720m', rating: '4.5', price: '10,000원', status: '영업 중', address: '역삼로 18길 4', x: '76%', y: '34%' },
  ],
  '베이컨 크림 파스타': [
    { id: 's13', name: '파스타 공방 역삼점', distance: '310m', rating: '4.8', price: '12,000원', status: '영업 중', address: '테헤란로 16길 14', x: '42%', y: '36%' },
    { id: 's14', name: '트러플 키친 강남', distance: '580m', rating: '4.7', price: '13,500원', status: '영업 중', address: '강남대로 92길 21', x: '68%', y: '50%' },
    { id: 's15', name: '라테이블 비스트로', distance: '740m', rating: '4.6', price: '11,800원', status: '영업 중', address: '역삼로 14길 8', x: '26%', y: '62%' },
  ],
  '달달한 소불고기 덮밥': [
    { id: 's16', name: '한상 정갈한 덮밥', distance: '240m', rating: '4.8', price: '9,500원', status: '영업 중', address: '테헤란로 10길 6', x: '36%', y: '32%' },
    { id: 's17', name: '서울 불고기집', distance: '470m', rating: '4.7', price: '10,500원', status: '영업 중', address: '역삼로 8길 19', x: '64%', y: '44%' },
    { id: 's18', name: '온기 한식당', distance: '690m', rating: '4.5', price: '9,000원', status: '영업 중', address: '논현로 83길 12', x: '72%', y: '64%' },
  ],
};

export const DEFAULT_STORE_MENU_FILTERS = [
  '매콤한 김치찌개',
  '바삭한 치즈 돈카츠',
  '매콤달콤 로제 떡볶이',
  '얼큰한 마라탕',
];

export const DEFAULT_STATE: AppState = {
  homeMealTime: '',
  homeTopics: ['한식', '매콤한 맛'],
  homeMinPrice: '5000',
  homeMaxPrice: '12000',
  homeCustomPrompt: '',
  settingsMealTime: '',
  preferredTopics: ['한식', '매콤한 맛'],
  settingsMinPrice: '5000',
  settingsMaxPrice: '12000',
  settingsCustomPrompt: '',
  likedMenus: [
    {
      id: 'kimchi-stew',
      name: '매콤한 김치찌개',
      tags: ['한식', '매콤한 맛'],
      status: 'in_progress',
      note: '학교 앞 김치찌개집 가보기',
      image: DISH_IMAGES.kimchiStew,
    },
    {
      id: 'cheese-katsu',
      name: '바삭한 치즈 돈카츠',
      tags: ['일식', '담백한 맛'],
      status: 'in_progress',
      note: '점심 특선으로 추천받음',
      image: DISH_IMAGES.cheeseKatsu,
    },
  ],
};

export function resolveDishImage(name: string, id?: string, explicitImage?: string): string | undefined {
  if (explicitImage) return explicitImage;
  const catalogMatch = MENU_CATALOG.find((item) => item.id === id || item.name === name);
  if (catalogMatch?.image) return catalogMatch.image;

  const normalized = name.toLowerCase();
  if (normalized.includes('김치') || normalized.includes('찌개')) return DISH_IMAGES.kimchiStew;
  if (normalized.includes('돈카츠') || normalized.includes('돈가스') || normalized.includes('카츠')) return DISH_IMAGES.cheeseKatsu;
  if (normalized.includes('떡볶이') || normalized.includes('로제') || normalized.includes('분식')) return DISH_IMAGES.roseTteokbokki;
  if (normalized.includes('마라') || normalized.includes('짬뽕') || normalized.includes('중식')) return DISH_IMAGES.malatang;
  if (normalized.includes('파스타') || normalized.includes('스파게티') || normalized.includes('크림')) return DISH_IMAGES.creamPasta;
  if (normalized.includes('불고기') || normalized.includes('덮밥') || normalized.includes('비빔밥')) return DISH_IMAGES.bulgogiBowl;
  return undefined;
}

export function recommendMenusFromCatalog(params: {
  selectedTopics: string[];
  minPrice: string;
  maxPrice: string;
  customPrompt: string;
  likedMenus?: Array<{ name: string; tags: string[] }>;
  rotationOffset?: number;
}): MenuItem[] {
  const minVal = params.minPrice.trim() ? Number(params.minPrice) : 0;
  const maxVal = params.maxPrice.trim() ? Number(params.maxPrice) : Number.MAX_SAFE_INTEGER;
  const promptLower = params.customPrompt.trim().toLowerCase();
  const offset = params.rotationOffset ?? 0;

  const likedTagsFromPrompt = new Set<string>();
  if (promptLower && params.likedMenus) {
    for (const liked of params.likedMenus) {
      if (liked.name && promptLower.includes(liked.name.toLowerCase())) {
        liked.tags.forEach((t) => likedTagsFromPrompt.add(t));
      }
    }
  }

  const scored = MENU_CATALOG.map((item, index) => {
    let score = 0;

    // Topic tag and keyword match
    for (const topic of params.selectedTopics) {
      if (item.tags.includes(topic)) {
        score += 4;
      } else if (item.keywords?.includes(topic)) {
        score += 2;
      }
    }

    // Boost tags shared with liked foods referenced in the prompt
    for (const tag of likedTagsFromPrompt) {
      if (item.tags.includes(tag)) {
        score += 3;
      }
    }

    // Price fit
    const validMin = !Number.isNaN(minVal) ? minVal : 0;
    const validMax = !Number.isNaN(maxVal) && maxVal > 0 ? maxVal : Number.MAX_SAFE_INTEGER;
    if (item.priceNum >= validMin && item.priceNum <= validMax) {
      score += 3;
    }

    // Custom prompt keyword matching
    if (promptLower) {
      if (promptLower.includes('1만원 이하') && item.priceNum <= 10000) score += 3;
      if (promptLower.includes(item.name.toLowerCase())) score += 5;
      for (const tag of item.tags) {
        if (promptLower.includes(tag.toLowerCase())) score += 3;
      }
      for (const kw of item.keywords ?? []) {
        if (promptLower.includes(kw.toLowerCase())) score += 2;
      }
    }

    // Gentle tie-breaker rotation on "다시 추천받기"
    const rotatedOrder = (index + offset) % MENU_CATALOG.length;
    return { item, score, rotatedOrder };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.rotatedOrder - b.rotatedOrder;
  });

  // Pick top 3; if offset > 0 and there are >= 4 items, allow cycling through top candidates
  const topPool = scored.slice(0, Math.min(6, scored.length));
  if (offset > 0 && topPool.length >= 4) {
    const start = offset % 3;
    const rotated: MenuItem[] = [];
    for (let i = 0; i < 3; i++) {
      rotated.push(topPool[(start + i) % topPool.length].item);
    }
    return rotated;
  }

  return scored.slice(0, 3).map((s) => s.item);
}
