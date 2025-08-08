
export type AppMode = 'ai' | 'list';

export interface FilterOptions {
  tlds: string;
  excludeNumbersHyphens: boolean;
  minLength: number;
  maxLength: number;
  brandableOnly: boolean;
  keywordPosition: 'any' | 'start' | 'end';
}
