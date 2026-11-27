export type DocumentPart = "page" | "header" | "menu" | "footer" | `popup:${string}`;
export interface SiteElement {
  id: string;
  tag: string;
  attributes: Record<string, string>;
  children: SiteChild[];
  binding?: string;
}
export interface CardLayout {
  tag: string;
  attributes: Record<string, string | null>;
  children: (CardLayout | null)[];
}
export interface CardInstance {
  instance: string;
  values: string[];
}
export type SiteChild = string | SiteElement | { reference: DocumentPart } | CardInstance;
export interface SiteDocument {
  cards: Record<string, CardLayout>;
  runtime?: string;
  path: string;
  template: string;
  root: SiteElement;
  parts: Partial<Record<DocumentPart, SiteElement>>;
}
export interface OutlineItem {
  id: string;
  label: string;
  children: OutlineItem[];
}
export interface SitePreview {
  html: string;
  outline: OutlineItem[];
  template: string;
}
