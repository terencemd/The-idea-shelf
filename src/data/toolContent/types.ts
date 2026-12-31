import type { ToolCategoryId } from '../../lib/types.ts';

export interface ToolContentTable {
  caption: string;
  headers: string[];
  rows: string[][];
  sourceLabel?: string;
  sourceUrl?: string;
}

export interface ToolContentExample {
  title: string;
  scenario: string;
  inputs: Array<{ label: string; value: string }>;
  resultSummary: string;
}

export interface ToolContentFaq {
  question: string;
  answer: string;
}

export interface ToolRichContent {
  slug: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  intro: string[];
  steps: string[];
  example: ToolContentExample;
  table?: ToolContentTable;
  faq: ToolContentFaq[];
  related: string[];
}

export interface CategorySeoContent {
  id: ToolCategoryId;
  name: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  intro: string[];
  siblingCategories: ToolCategoryId[];
}
