'use client';

import { SITE_CONFIG } from '@/lib/siteConfig';
import type { BriefOpenDetail } from '@/lib/briefConfig';

export default function ProjectModalFooter() {
  return (
    <div className="project-contact">
      <span className="project-contact__handle">{SITE_CONFIG.telegramHandle}</span>
      <div className="project-contact__actions">
        <a
          className="portfolio-action portfolio-action--primary"
          href={SITE_CONFIG.telegramUrl}
          target="_blank"
          rel="noreferrer"
        >
          Написать в Telegram <span className="portfolio-action__icon" aria-hidden="true">↗</span>
        </a>
        <button
          className="portfolio-action"
          type="button"
          aria-haspopup="dialog"
          onClick={event => {
            const detail: BriefOpenDetail = { trigger: event.currentTarget };
            window.dispatchEvent(new CustomEvent('openBrief', { detail }));
          }}
        >
          Заполнить бриф <span className="portfolio-action__icon" aria-hidden="true">↗</span>
        </button>
      </div>
    </div>
  );
}
