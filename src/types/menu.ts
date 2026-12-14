export type AppTab = 'splash' | 'home' | 'stores' | 'settings';

export interface MenuItem {
  id: string;
  name: string;
  tags: string[];
  desc: string;
  price?: string;
  image?: string;
}

export interface LikedMenuItem {
  id: string;
  name: string;
  tags: string[];
  status: 'in_progress' | 'completed';
  note: string;
  image?: string;
}

export interface StoreItem {
  id: string;
  name: string;
  distance: string;
  rating: string;
  price: string;
  status: string;
  address: string;
  x: string;
  y: string;
}

export type MealTime = '아침' | '점심' | '저녁' | '야식' | '';

export interface AppState {
  homeMealTime: MealTime;
  homeTopics: string[];
  homeMinPrice: string;
  homeMaxPrice: string;
  homeCustomPrompt: string;
  settingsMealTime: MealTime;
  preferredTopics: string[];
  settingsMinPrice: string;
  settingsMaxPrice: string;
  settingsCustomPrompt: string;
  likedMenus: LikedMenuItem[];
}
