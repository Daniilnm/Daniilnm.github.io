'use client';

import { useState, useEffect, useRef, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { SERVICES, BUDGETS, TIMELINES, SERVICE_LABELS, ServiceId, Question } from '@/lib/briefConfig';
import { lockPageScroll } from '@/lib/lenis';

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

export default function BriefModal({ isOpen, onClose, initialService = null, initialDetails = {} }: Props) {
  const [mounted, setMounted] = useState(false);
  const [step, setStep]       = useState(0);
  const [form, setForm]       = useState<FormData>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const backdropRef  = useRef<HTMLDivElement>(null);
  const panelRef     = useRef<HTMLDivElement>(null);
  const contentRef   = useRef<HTMLDivElement>(null);
  const closeRef     = useRef<HTMLButtonElement>(null);
  const animationRef = useRef<gsap.core.Timeline | null>(null);
  const closingRef   = useRef(false);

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
    closingRef.current = false;
    const unlockScroll = lockPageScroll();
    if (contentRef.current) contentRef.current.scrollTop = 0;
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
      unlockScroll();
    };
  }, [isOpen, mounted, initialService, initialDetails]);

  function doClose() {
    if (closingRef.current || !panelRef.current || !backdropRef.current) return;
    closingRef.current = true;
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
    animateStep(1, () => setStep(s => s + 1));
  }

  function goBack() {
    animateStep(-1, () => setStep(s => s - 1));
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

    try {
      const res = await fetch('/api/brief', {
        method: 'POST',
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

      if (res.status === 404 || res.status === 405) {
        // Static hosting fallback (e.g. GitHub Pages): open Telegram with pre-filled brief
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
        window.open(`https://t.me/shinkarevq?text=${encodeURIComponent(lines)}`, '_blank', 'noopener,noreferrer');
        animateStep(1, () => setStep(3));
        return;
      }

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Ошибка отправки');

      animateStep(1, () => setStep(3));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка отправки');
    } finally {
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

  function renderStep3() {
    return (
      <div className="brief-success">
        <div className="brief-success__badge" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
            <path d="M5 14L11 20L23 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h2 className="brief-step__title">Бриф принят</h2>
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

  const totalSteps = 3;
  const progressStep = Math.min(step, totalSteps);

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
          {step > 0 && step < 3 && (
            <button
              type="button"
              onClick={goBack}
              className="brief-panel__back"
              aria-label="Предыдущий шаг"
            >
              ←
            </button>
          )}

          {step < 3 && (
            <div className="brief-panel__progress" aria-hidden="true">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="brief-panel__progress-bar"
                  data-state={i < progressStep ? 'done' : i === progressStep ? 'current' : 'upcoming'}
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
            {step === 3 && renderStep3()}
          </div>
        </div>

        {step < 3 && (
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
                    ? 'Отправляю...'
                    : step === 2
                    ? 'Отправить бриф'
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
