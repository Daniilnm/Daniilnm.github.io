import type { Project } from '@/types/project';
import FoilSticker, { PROJECT_STICKER_MAP } from './FoilSticker';
import FeaturedProject from './FeaturedProject';

interface Props {
  project?: Project;
  onOpen: (project: Project, trigger: HTMLButtonElement) => void;
}

export default function Hero({ project, onOpen }: Props) {
  const stickerKind = (project && PROJECT_STICKER_MAP[project.slug]) || 'register';

  return (
    <section className="portfolio-cover" aria-labelledby="portfolio-title">
      <p className="portfolio-cover__byline">Даниил<span>Графический дизайнер</span></p>

      <h1 id="portfolio-title" className="portfolio-cover__title">
        <span className="sr-only">Даниил Шинкарёв</span>
        <svg viewBox="0 0 1200 157" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
          <text x="0" y="143" textLength="1199" lengthAdjust="spacing">
            ШИНКАРЁВ
          </text>
        </svg>
      </h1>

      <div className="portfolio-cover__spread">
        <div className="portfolio-cover__intro">
          <p><span>Брендинг,</span>{' '}<span>упаковка,</span>{' '}<span>логотипы.</span></p>
          <a href="#works" className="portfolio-cover__work-link">
            Смотреть работы <span aria-hidden="true">↓</span>
          </a>
        </div>

        {project && (
          <div className="portfolio-cover__project">
            <FeaturedProject project={project} cover onOpen={onOpen} />
            <FoilSticker kind={stickerKind} className="portfolio-cover__sticker" />
            <span id="sticker-hint" className="sr-only">
              Потяни стикер за любой край мышью или пальцем, чтобы постепенно отклеить его волной и перенести. С клавиатуры удерживай Shift и нажимай стрелки.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
