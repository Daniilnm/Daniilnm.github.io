'use client';

import type { Block, StickerDef } from '@/types/project';
import ContactSheetBlock from './blocks/ContactSheetBlock';
import RawToAiBlock from './blocks/RawToAiBlock';
import MpFunnelBlock from './blocks/MpFunnelBlock';
import MpShelfBlock from './blocks/MpShelfBlock';
import MpFeedProofBlock from './blocks/MpFeedProofBlock';
import CardWallBlock from './blocks/CardWallBlock';

const SPACER_SIZE = { sm: 32, md: 64, lg: 120 } as const;

const CORNER: Record<NonNullable<StickerDef['position']>, React.CSSProperties> = {
  'top-left':     { top: -16,    left: -12 },
  'top-right':    { top: -16,    right: -12 },
  'bottom-left':  { bottom: -16, left: -12 },
  'bottom-right': { bottom: -16, right: -12 },
};

function resolveSrc(slug: string, src: string) {
  return src.startsWith('http') || src.startsWith('/') ? src : '/projects/' + slug + '/' + src;
}

function imgSrc(slug: string, img: string) {
  return img.startsWith('http') || img.startsWith('/') ? img : '/projects/' + slug + '/' + img;
}

function StickerEl({ s, slug }: { s: StickerDef; slug: string }) {
  const rot = s.rotation ?? 0;
  const sz  = s.size ?? 100;

  if (s.src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resolveSrc(slug, s.src)}
        alt=""
        style={{ width: sz, height: sz, objectFit: 'contain', transform: `rotate(${rot}deg)`, display: 'block' }}
      />
    );
  }
  return (
    <div
      className="project-block__badge"
      style={{ transform: `rotate(${rot}deg)` }}
    >
      {s.text ?? ''}
    </div>
  );
}

export default function BlockRenderer({ blocks, slug }: { blocks: Block[]; slug: string }) {
  if (!blocks?.length) {
    return (
      <p className="project-block__empty">
        Контент скоро появится
      </p>
    );
  }

  return (
    <div className="project-blocks">
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'text-large':
            return (
              <h3
                key={i}
                className="project-block__heading"
                style={{ textAlign: block.align ?? 'left' }}
              >
                {block.text}
              </h3>
            );

          case 'text-small':
            return (
              <p
                key={i}
                className="project-block__text"
                data-align={block.align ?? 'left'}
              >
                {block.text}
              </p>
            );

          case 'images': {
            const s = block.sticker;
            const customAspect = block.aspect && block.aspect !== 'auto' ? block.aspect : undefined;
            return (
              <div key={i} className="project-block__media-wrap">
                <div className="project-block__media-inner">
                  <div
                    className="project-block__grid"
                    data-columns={block.columns}
                    data-preserve={block.preserveAspectRatio || block.aspect === 'auto' ? 'true' : 'false'}
                  >
                    {block.images.map((img, j) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={j}
                        src={imgSrc(slug, img)}
                        alt={block.alt?.[j] ?? ''}
                        loading="lazy"
                        decoding="async"
                        className="project-block__img"
                        style={customAspect ? { aspectRatio: customAspect, width: '100%', objectFit: 'cover' } : undefined}
                      />
                    ))}
                  </div>

                  {s && (
                    <div
                      className="project-block__sticker-overlay"
                      style={CORNER[s.position ?? 'top-right']}
                    >
                      <StickerEl s={s} slug={slug} />
                    </div>
                  )}
                </div>

                {block.caption && (
                  <p className="project-block__caption">
                    {block.caption}
                  </p>
                )}
              </div>
            );
          }

          case 'contact-sheet':
            return (
              <ContactSheetBlock
                key={i}
                slug={slug}
                title={block.title}
                filmCode={block.filmCode}
                items={block.items}
                caption={block.caption}
              />
            );

          case 'raw-to-ai':
            return (
              <RawToAiBlock
                key={i}
                slug={slug}
                mode={block.mode}
                title={block.title}
                raw={block.raw}
                rawLabel={block.rawLabel}
                results={block.results}
                caption={block.caption}
              />
            );

          case 'mp-funnel':
            return (
              <MpFunnelBlock
                key={i}
                slug={slug}
                marketplace={block.marketplace}
                product={block.product}
                slides={block.slides}
                caption={block.caption}
              />
            );

          case 'mp-shelf':
            return (
              <MpShelfBlock
                key={i}
                slug={slug}
                title={block.title}
                badge={block.badge}
                hero={block.hero}
                heroLabel={block.heroLabel}
                neighbors={block.neighbors}
                caption={block.caption}
              />
            );

          case 'mp-feed-proof':
            return (
              <MpFeedProofBlock
                key={i}
                slug={slug}
                title={block.title}
                items={block.items}
                caption={block.caption}
              />
            );

          case 'card-wall':
            return (
              <CardWallBlock
                key={i}
                slug={slug}
                title={block.title}
                items={block.items}
                caption={block.caption}
              />
            );

          case 'spacer':
            return <div key={i} style={{ height: SPACER_SIZE[block.size] }} />;

          case 'sticker': {
            const float = block.float ?? 'left';
            const wrapStyle: React.CSSProperties =
              float === 'center'
                ? { alignSelf: 'center', marginBottom: 40 }
                : { alignSelf: float === 'right' ? 'flex-end' : 'flex-start', marginBottom: 40 };

            return (
              <div key={i} style={wrapStyle}>
                <StickerEl s={block} slug={slug} />
              </div>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
}
