export type StickerDef = {
  src?: string;
  text?: string;
  rotation?: number;
  size?: number;
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
};

export type ImageAspect = '16/9' | '3/2' | '1/1' | '3/4' | '4/5' | 'auto';

export type ContactSheetItem = {
  src: string;
  code?: string;
  label?: string;
  meta?: string;
  pick?: boolean;
};

export type RawToAiResult = {
  src: string;
  label: string;
  tag?: string;
  note?: string;
};

export type MpFunnelSlide = {
  src: string;
  title?: string;
  note?: string;
  tag?: string;
};

export type CardWallItem = {
  src: string;
  title: string;
  brand: string;
  group: string;
  note?: string;
};

export type MpFeedProofItem = {
  src: string;
  query: string;
  product: string;
  verdict: string;
  points: string[];
};

export type Block =
  | { type: 'text-large'; text: string; align?: 'left' | 'center' | 'right' }
  | { type: 'text-small'; text: string; align?: 'left' | 'center' | 'right' }
  | {
      type: 'images';
      columns: 1 | 2 | 3 | 4;
      images: string[];
      alt?: string[];
      aspect?: ImageAspect;
      preserveAspectRatio?: boolean;
      caption?: string;
      sticker?: StickerDef;
    }
  | {
      type: 'contact-sheet';
      title?: string;
      filmCode?: string;
      items: ContactSheetItem[];
      caption?: string;
    }
  | {
      type: 'raw-to-ai';
      mode?: 'xray' | 'campaign';
      title?: string;
      raw: string;
      rawLabel?: string;
      results: RawToAiResult[];
      caption?: string;
    }
  | {
      type: 'mp-funnel';
      marketplace?: string;
      product?: string;
      slides: MpFunnelSlide[];
      caption?: string;
    }
  | {
      type: 'mp-shelf';
      title?: string;
      badge?: string;
      hero: string;
      heroLabel?: string;
      neighbors: string[];
      caption?: string;
    }
  | {
      type: 'mp-feed-proof';
      title?: string;
      items: MpFeedProofItem[];
      caption?: string;
    }
  | {
      type: 'card-wall';
      title?: string;
      items: CardWallItem[];
      caption?: string;
    }
  | { type: 'sticker'; src?: string; text?: string; rotation?: number; size?: number; float?: 'left' | 'right' | 'center' }
  | { type: 'spacer'; size: 'sm' | 'md' | 'lg' };

export type ProjectSize = 'sm' | 'md' | 'lg' | 'full';
export type ProjectAlign = 'left' | 'center' | 'right';

export type CoverShowcase =
  | {
      kind: 'ai-xray';
      raw: string;
      ai: string;
      sideTop: string;
      sideBottom: string;
      rawLabel?: string;
      aiLabel?: string;
    }
  | {
      kind: 'mp-wall';
      badge?: string;
      columns: [string[], string[], string[]];
    };

export interface Project {
  slug: string;
  title: string;
  category: string;
  year?: string;
  coverColor: string;
  coverImage?: string;
  coverFrames?: string[];
  coverShowcase?: CoverShowcase;
  featured: boolean;
  order: number;
  size?: ProjectSize;
  align?: ProjectAlign;
  tags?: string[];
  description?: string;
  content: Block[];
}
