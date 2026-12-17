'use client';

import { useState, useEffect, useRef, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { SERVICES, BUDGETS, TIMELINES, SERVICE_LABELS, ServiceId, Question } from '@/lib/briefConfig';
import { lockPageScroll } from '@/lib/lenis';
import { SITE_CONFIG } from '@/lib/siteConfig';

const DRAFT_ONLY = process.env.NEXT_PUBLIC_BRIEF_MODE === 'draft';
type Step = 0 | 1 | 2 | { draft: string } | 'sent';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialService?: ServiceId | null;
  initialDetails?: Record<string, string | string[]>;
}

interface DetailItem { label: string; value: string }
interface FormData {
  service: ServiceId | null;
  details: Record<string, string | string[]>;
  name: string;
  company: string;
  contact: string;
  budget: string;
  timeline: string;
  references: string;
  comment: string;
  website: string; // honeypot field
}

const EMPTY: FormData = {
  service: null,
  details: {},
  name: '',
  company: '',
  contact: '',
  budget: '',
  timeline: '',
  references: '',
  comment: '',
  website: '',
};

function ChipGroup({
  options,
  selected,
  onToggle,
}: {
  options: string[];
  selected: string[];
  multi?: boolean;
  onToggle: (v: string) => void;
}) {
  return (
    <div className="brief-chips">
      {options.map(opt => {
        const active = selected.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            className="brief-chip"
            data-active={active}
            aria-pressed={active}
            onClick={() => onToggle(opt)}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: 'text' | 'textarea';
}) {
  return (
    <div className="brief-field">
      {label && <label className="brief-field__label">{label}</label>}
      {type === 'textarea' ? (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="brief-field__input brief-field__input--textarea"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="brief-field__input"
        />
      )}
    </div>
  );
}

function getDetailValue(details: Record<string, string | string[]>, id: string): string[] {
  const v = details[id];
  if (!v) return [];
  return Array.isArray(v) ? v : [v];
}

function getDetailString(details: Record<string, string | string[]>, id: string): string {
  const v = details[id];
  if (!v) return '';
  return Array.isArray(v) ? v.join(', ') : v;
}

function toggleChip(
  details: Record<string, string | string[]>,
  id: string,
  opt: string,
  multi: boolean,
): Record<string, string | string[]> {
  const current = getDetailValue(details, id);
  if (multi) {
    const next = current.includes(opt)
      ? current.filter(v => v !== opt)
      : [...current, opt];
    return { ...details, [id]: next };
  }
  return { ...details, [id]: current[0] === opt ? [] : [opt] };
}

function BriefDraft({ text }: { text: string }) {
  const preview = useRef<HTMLTextAreaElement>(null);
  const [notice, setNotice] = useState('');
  const encoded = encodeURIComponent(text);

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(text);
      setNotice('Бриф скопирован. Вставь его в чат или письмо и отправь.');
    } catch {
      preview.current?.focus();
      preview.current?.select();
      setNotice('Скопируй текст из поля ниже вручную.');
    }
  }

  return (
    <div className="brief-draft">
      <p className="brief-step__eyebrow">Ещё не отправлено</p>
      <h2 className="brief-step__title" tabIndex={-1}>Черновик готов</h2>
      <p>Открой Telegram и нажми «Отправить». Если текст не появился в чате, скопируй бриф и вставь его вручную.</p>
      <div className="brief-draft__actions">
        <a
          className="portfolio-action portfolio-action--primary"
          href={`${SITE_CONFIG.telegramUrl}?text=${encoded}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Открыть в Telegram <span className="portfolio-action__icon" aria-hidden="true">↗</span>
        </a>
        <button className="portfolio-action" type="button" onClick={copyBrief}>
          Скопировать бриф
        </button>
      </div>
      <p>Или отправь на почту: <a href={`mailto:${SITE_CONFIG.email}?subject=Бриф&body=${encoded}`}>{SITE_CONFIG.email}</a></p>
      <p className="brief-draft__notice" role="status">{notice}</p>
      <textarea
        ref={preview}
        aria-label="Текст брифа"
        className="brief-field__input brief-field__input--textarea"
        readOnly
        rows={6}
        value={text}
      />
    </div>
  );
}

export default function BriefModal({ isOpen, onClose, initialService = null, initialDetails = {} }: Props) {
  const [mounted, setMounted] = useState(false);
  const [step, setStep]       = useState<Step>(0);
  const [form, setForm]       = useState<FormData>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const backdropRef  = useRef<HTMLDivElement>(null);
  const panelRef     = useRef<HTMLDivElement>(null);
  const contentRef   = useRef<HTMLDivElement>(null);
  const closeRef     = useRef<HTMLButtonElement>(null);
  const animationRef = useRef<gsap.core.Timeline | null>(null);
  const closingRef   = useRef(false);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!isOpen || !mounted || !backdropRef.current || !panelRef.current) return;
    const hasPreset = Boolean(initialService && SERVICES.some(s => s.id === initialService));
    setStep(hasPreset ? 1 : 0);
    setForm({
      ...EMPTY,
      service: hasPreset ? initialService! : null,
      details: hasPreset ? { ...initialDetails } : {},
    });
    setError(null);
    setSubmitting(false);
    closingRef.current = false;
    const unlockScroll = lockPageScroll();
    const content = contentRef.current;
    if (content) content.scrollTop = 0;
    closeRef.current?.focus({ preventScroll: true });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(panelRef.current, { y: 0, opacity: 1 });
      gsap.set(backdropRef.current, { opacity: 1 });
    } else {
      const touch = window.matchMedia('(hover: none)').matches;
      gsap.set(panelRef.current, { y: touch ? 18 : 42, opacity: 0 });
      gsap.set(backdropRef.current, { opacity: 0 });
      animationRef.current = gsap.timeline()
        .to(backdropRef.current, { opacity: 1, duration: touch ? 0.2 : 0.3, ease: 'none' }, 0)
        .to(panelRef.current, { y: 0, opacity: 1, duration: touch ? 0.26 : 0.42, ease: 'power3.out' }, 0);
    }

    return () => {
      animationRef.current?.kill();
      pending.current?.abort();
      if (content) {
        gsap.killTweensOf(content);
        gsap.set(content, { clearProps: 'opacity,transform' });
      }
      unlockScroll();
    };
  }, [isOpen, mounted, initialService, initialDetails]);

  useEffect(() => {
    if (typeof step !== 'number' && !closingRef.current) {
      contentRef.current?.querySelector('h2')?.focus({ preventScroll: true });
    }
  }, [step]);

  function doClose() {
    if (closingRef.current || !panelRef.current || !backdropRef.current) return;
    closingRef.current = true;
    pending.current?.abort();
    animationRef.current?.kill();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }

    const touch = window.matchMedia('(hover: none)').matches;
    animationRef.current = gsap.timeline({ onComplete: onClose })
      .to(panelRef.current, {
        y: touch ? 12 : 28,
        opacity: 0,
        duration: touch ? 0.18 : 0.24,
        ease: 'power2.in',
      }, 0)
      .to(backdropRef.current, {
        opacity: 0,
        duration: touch ? 0.18 : 0.24,
        ease: 'none',
      }, 0);
  }

  function handlePanelKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      doClose();
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([tabindex="-1"]), textarea, a[href]'
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const atStart = event.shiftKey && document.activeElement === first;
    const atEnd = !event.shiftKey && document.activeElement === last;
    if (atStart || atEnd) {
      event.preventDefault();
      (atStart ? last : first)?.focus();
    }
  }

  function animateStep(direction: 1 | -1, callback: () => void) {
    const el = contentRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      callback();
      if (el) el.scrollTop = 0;
      return;
    }
    gsap.to(el, {
      opacity: 0,
      x: direction * -24,
      duration: 0.16,
      ease: 'power2.in',
      onComplete: () => {
        callback();
        el.scrollTop = 0;
        gsap.fromTo(
          el,
          { opacity: 0, x: direction * 24 },
          { opacity: 1, x: 0, duration: 0.24, ease: 'power3.out' }
        );
      },
    });
  }

  function goNext() {
    animateStep(1, () => setStep(step === 0 ? 1 : 2));
  }

  function goBack() {
    setError(null);
    animateStep(-1, () => setStep(typeof step === 'object' ? 2 : step === 2 ? 1 : 0));
  }

  function step1Valid(): boolean {
    if (!form.service) return false;
    const service = SERVICES.find(s => s.id === form.service);
    if (!service) return false;
    return service.questions.every(q => {
      if (!q.required) return true;
      const v = form.details[q.id];
      if (!v) return false;
      return Array.isArray(v) ? v.length > 0 : v.trim() !== '';
    });
  }

  function step2Valid(): boolean {
    return form.name.trim() !== '' && form.contact.trim() !== '';
  }

  async function handleSubmit() {
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    const service = SERVICES.find(s => s.id === form.service)!;
    const details: DetailItem[] = service.questions.map(q => ({
      label: q.label,
      value: (() => {
        const v = form.details[q.id];
        if (!v) return '';
        return Array.isArray(v) ? v.join(', ') : v;
      })(),
    }));

    function finish(result: Step) {
      animateStep(1, () => {
        setStep(result);
        setSubmitting(false);
      });
    }

    function showDraft() {
      const lines = [
        `Привет! Бриф с сайта (${SERVICE_LABELS[form.service!]})`,
        `Имя: ${form.name}${form.company ? ` (${form.company})` : ''}`,
        `Связь: ${form.contact}`,
        ...details.filter(d => d.value).map(d => `${d.label}: ${d.value}`),
        form.budget ? `Бюджет: ${form.budget}` : '',
        form.timeline ? `Сроки: ${form.timeline}` : '',
        form.references ? `Референсы: ${form.references}` : '',
        form.comment ? `Комментарий: ${form.comment}` : '',
      ].filter(Boolean).join('\n');
      finish({ draft: lines });
    }

    if (DRAFT_ONLY) return showDraft();

    const request = new AbortController();
    pending.current = request;
    try {
      const res = await fetch('/api/brief', {
        method: 'POST',
        signal: request.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service: SERVICE_LABELS[form.service!],
          details,
          name: form.name,
          company: form.company,
          contact: form.contact,
          budget: form.budget,
          timeline: form.timeline,
          references: form.references,
          comment: form.comment,
          website: form.website,
        }),
      });

      if (request.signal.aborted) return;
      if (res.status === 404 || res.status === 405) return showDraft();

      const json = await res.json().catch(() => null);
      if (request.signal.aborted) return;
      if (!res.ok || json?.ok !== true) {
        setError(typeof json?.error === 'string' && json.error ? json.error : 'Отправка не подтверждена. Попробуй ещё раз.');
        setSubmitting(false);
        return;
      }
      finish('sent');
    } catch {
      if (request.signal.aborted) return;
      setError('Не удалось связаться с сайтом. Проверь подключение и попробуй ещё раз.');
      setSubmitting(false);
    }
  }

  function renderStep0() {
    return (
      <div className="brief-step">
        <p className="brief-step__eyebrow">Шаг 01 / 03 · Направление</p>
        <h2 className="brief-step__title">Выбери задачу</h2>
        <div className="brief-services-grid">
          {SERVICES.map(svc => {
            const active = form.service === svc.id;
            return (
              <button
                key={svc.id}
                type="button"
                className="brief-service-card"
                data-active={active}
                aria-pressed={active}
                onClick={() => setForm(f => ({
                  ...f,
                  service: svc.id,
                  details: f.service === svc.id ? f.details : {},
                }))}
              >
                <span className="brief-service-card__symbol" aria-hidden="true">{svc.symbol}</span>
                <span className="brief-service-card__title">{svc.title}</span>
                <span className="brief-service-card__subtitle">{svc.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  function renderStep1() {
    const service = SERVICES.find(s => s.id === form.service) ?? SERVICES[0];
    return (
      <div className="brief-step">
        <p className="brief-step__eyebrow">Шаг 02 / 03 · {SERVICE_LABELS[service.id]}</p>
        <h2 className="brief-step__title">О проекте</h2>
        <div className="brief-questions">
          {service.questions.map(q => renderQuestion(q))}
        </div>
      </div>
    );
  }

  function renderQuestion(q: Question) {
    return (
      <div key={q.id} className="brief-question">
        <p className="brief-field__label">
          {q.label}{q.required ? ' *' : ''}
        </p>
        {(q.type === 'chips' || q.type === 'radio') ? (
          <ChipGroup
            options={q.options!}
            selected={getDetailValue(form.details, q.id)}
            multi={q.multi ?? false}
            onToggle={opt => setForm(f => ({
              ...f,
              details: toggleChip(f.details, q.id, opt, q.multi ?? false),
            }))}
          />
        ) : q.type === 'textarea' ? (
          <FieldInput
            type="textarea"
            value={getDetailString(form.details, q.id)}
            onChange={v => setForm(f => ({ ...f, details: { ...f.details, [q.id]: v } }))}
            placeholder={q.placeholder}
          />
        ) : (
          <FieldInput
            value={getDetailString(form.details, q.id)}
            onChange={v => setForm(f => ({ ...f, details: { ...f.details, [q.id]: v } }))}
            placeholder={q.placeholder}
          />
        )}
      </div>
    );
  }

  function renderStep2() {
    return (
      <div className="brief-step">
        <p className="brief-step__eyebrow">Шаг 03 / 03 · Финал</p>
        <h2 className="brief-step__title">Контакт и детали</h2>
        <div className="brief-questions">
          <FieldInput
            label="Имя *"
            value={form.name}
            onChange={v => setForm(f => ({ ...f, name: v }))}
            placeholder="Как к тебе обращаться"
          />
          <FieldInput
            label="Компания / проект"
            value={form.company}
            onChange={v => setForm(f => ({ ...f, company: v }))}
            placeholder="Название бренда (если уже есть)"
          />
          <FieldInput
            label="Куда ответить *"
            value={form.contact}
            onChange={v => setForm(f => ({ ...f, contact: v }))}
            placeholder="Telegram (@username), телефон или email"
          />
          <div className="brief-question">
            <p className="brief-field__label">Ориентир по бюджету</p>
            <ChipGroup
              options={BUDGETS}
              selected={form.budget ? [form.budget] : []}
              multi={false}
              onToggle={v => setForm(f => ({ ...f, budget: f.budget === v ? '' : v }))}
            />
          </div>
          <div className="brief-question">
            <p className="brief-field__label">Сроки</p>
            <ChipGroup
              options={TIMELINES}
              selected={form.timeline ? [form.timeline] : []}
              multi={false}
              onToggle={v => setForm(f => ({ ...f, timeline: f.timeline === v ? '' : v }))}
            />
          </div>
          <FieldInput
            label="Референсы"
            type="textarea"
            value={form.references}
            onChange={v => setForm(f => ({ ...f, references: v }))}
            placeholder="Ссылки, примеры, что близко по духу"
          />
          <FieldInput
            label="Комментарий"
            type="textarea"
            value={form.comment}
            onChange={v => setForm(f => ({ ...f, comment: v }))}
            placeholder="Любые детали, которые важно учесть"
          />
          {/* Honeypot field against spam bots */}
          <input
            type="text"
            name="website"
            value={form.website}
            onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
          />
        </div>
      </div>
    );
  }

  function renderSuccess() {
    return (
      <div className="brief-success">
        <div className="brief-success__badge" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
            <path d="M5 14L11 20L23 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h2 className="brief-step__title" tabIndex={-1}>Бриф принят</h2>
        <p className="brief-success__text">
          Я получил твой запрос и скоро свяжусь. Обычно отвечаю в течение пары часов в рабочий день.
        </p>
        <button
          type="button"
          onClick={doClose}
          className="portfolio-action"
        >
          Вернуться на сайт
        </button>
      </div>
    );
  }

  const canAdvance = step === 0
    ? !!form.service
    : step === 1
    ? step1Valid()
    : step === 2
    ? step2Valid()
    : false;

  if (!mounted) return null;

  const editing = typeof step === 'number';

  return createPortal(
    <>
      <div
        ref={backdropRef}
        className="portfolio-modal-backdrop"
        onClick={doClose}
        style={{
          zIndex: 2000,
          display: isOpen ? 'block' : 'none',
        }}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Заполнить бриф"
        className="brief-panel"
        onKeyDown={handlePanelKey}
        style={{
          display: isOpen ? 'flex' : 'none',
        }}
      >
        <div className="brief-panel__topbar">
          {step !== 0 && step !== 'sent' && (
            <button
              type="button"
              onClick={goBack}
              disabled={submitting}
              className="brief-panel__back"
              aria-label="Предыдущий шаг"
            >
              ←
            </button>
          )}

          {editing && (
            <div className="brief-panel__progress" aria-hidden="true">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="brief-panel__progress-bar"
                  data-state={i < step ? 'done' : i === step ? 'current' : 'upcoming'}
                />
              ))}
            </div>
          )}

          <button
            ref={closeRef}
            type="button"
            onClick={doClose}
            className="portfolio-modal-close"
            style={{ marginLeft: 'auto' }}
            aria-label="Закрыть бриф"
          >
            <span className="portfolio-modal-close__label" aria-hidden="true">Закрыть</span>
            <span className="portfolio-modal-close__mark" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M1 1L11 11M11 1L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
          </button>
        </div>

        <div
          ref={contentRef}
          data-lenis-prevent
          className="brief-panel__scroll"
        >
          <div className="brief-panel__inner">
            {step === 0 && renderStep0()}
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {typeof step === 'object' && <BriefDraft text={step.draft} />}
            {step === 'sent' && renderSuccess()}
          </div>
        </div>

        {editing && (
          <div className="brief-panel__footer">
            <div className="brief-panel__footer-inner">
              {error && (
                <p className="brief-panel__error" role="alert">
                  {error}
                </p>
              )}
              <button
                className="portfolio-action portfolio-action--primary brief-panel__next"
                type="button"
                onClick={step === 2 ? handleSubmit : goNext}
                disabled={!canAdvance || submitting}
              >
                <span>
                  {submitting
                    ? (DRAFT_ONLY ? 'Готовлю черновик...' : 'Отправляю...')
                    : step === 2
                    ? (DRAFT_ONLY ? 'Подготовить бриф' : 'Отправить бриф')
                    : 'Далее'}
                </span>
                <span className="portfolio-action__icon" aria-hidden="true">
                  {step === 2 ? '↗' : '→'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </>,
    document.body
  );
}
