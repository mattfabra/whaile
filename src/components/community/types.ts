
export type Tier = 'contributor' | 'expert' | 'oracle' | 'core_whale';

export interface User {
  id: number;
  name: string;
  avatar: string;
  points: number;
  contributions: number;
  tier?: Tier;
  verified?: boolean;
  rank?: number;
  rankingChange?: number;
}

export interface Reply {
  id: number;
  author: User;
  content: string;
  date: string;
}

export interface Comment {
  id: number;
  author: User;
  content: string;
  date: string;
  likes: number;
  replies?: Reply[];
}

export interface Post {
  id: number;
  author: User;
  title?: string;
  content: string;
  date: string;
  likes: number;
  comments?: Comment[];
  tags?: string[];
}

export interface Mission {
  id: number;
  title: string;
  description: string;
  required: number;
  current: number;
  completed: boolean;
  claimed: boolean;
  points: number;
}
