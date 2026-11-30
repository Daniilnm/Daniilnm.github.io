export type StickerDef = {
  src?: string;
  text?: string;
  rotation?: number;
  size?: number;
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
};

export type Block =
  | { type: 'text-large'; text: string; align?: 'left' | 'center' | 'right' }
  | { type: 'text-small'; text: string; align?: 'left' | 'center' | 'right' }
  | {
      type: 'images';
      columns: 1 | 2 | 3 | 4;
      images: string[];
      alt?: string[];
      preserveAspectRatio?: boolean;
      caption?: string;
      sticker?: StickerDef;
    }
  | { type: 'sticker'; src?: string; text?: string; rotation?: number; size?: number; float?: 'left' | 'right' | 'center' }
  | { type: 'spacer'; size: 'sm' | 'md' | 'lg' };

export type ProjectSize = 'sm' | 'md' | 'lg' | 'full';
export type ProjectAlign = 'left' | 'center' | 'right';

export interface Project {
  slug: string;
  title: string;
  category: string;
  year?: string;
  coverColor: string;
  coverImage?: string;
  featured: boolean;
  order: number;
  size?: ProjectSize;
  align?: ProjectAlign;
  tags?: string[];
  description?: string;
  content: Block[];
}
