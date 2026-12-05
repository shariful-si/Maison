import { useMemo, useState } from 'react';
import { Sparkles, Flame, Shield, Clock, Wind, Eye } from 'lucide-react';
import {
  OLFACTORY_STAGES,
  parseNotes,
  parseLongevityMetric,
  parseSillageMetric,
} from '../utils/olfactory';

interface OlfactoryPyramidProps {
  top: string;
  heart: string;
  base: string;
  longevity: string;
  sillage: string;
}

type ViewMode = 'pyramid' | 'timeline';

export function OlfactoryPyramid({
  top,
  heart,
  base,
  longevity,
  sillage,
}: OlfactoryPyramidProps) {
  const [activeStage, setActiveStage] = useState<'all' | 'top' | 'heart' | 'base'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('pyramid');

  const topNotes = useMemo(() => parseNotes(top), [top]);
  const heartNotes = useMemo(() => parseNotes(heart), [heart]);
  const baseNotes = useMemo(() => parseNotes(base), [base]);

  const longevityData = useMemo(() => parseLongevityMetric(longevity), [longevity]);
  const sillageData = useMemo(() => parseSillageMetric(sillage), [sillage]);

  const stages = [
    {
      ...OLFACTORY_STAGES.top,
      notes: topNotes,
      icon: Sparkles,
      tierWidth: 'w-full md:w-[86%] mx-auto',
      accentColor: 'border-neutral-400 dark:border-neutral-500',
    },
    {
      ...OLFACTORY_STAGES.heart,
      notes: heartNotes,
      icon: Flame,
      tierWidth: 'w-full md:w-[94%] mx-auto',
      accentColor: 'border-neutral-400 dark:border-neutral-500',
    },
    {
      ...OLFACTORY_STAGES.base,
      notes: baseNotes,
      icon: Shield,
      tierWidth: 'w-full mx-auto',
      accentColor: 'border-neutral-400 dark:border-neutral-500',
    },
  ];

  return (
    <section
      aria-label="Olfactory Architecture and Scent Breakdown"
      className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 md:p-6 transition-colors"
    >
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 bg-light-primary dark:bg-dark-primary rounded-full inline-block" />
            <h2 className="font-display text-xs md:text-sm font-semibold uppercase tracking-[0.14em] text-light-on-surface dark:text-dark-on-surface">
              Olfactory Architecture
            </h2>
          </div>
          <p className="font-body text-[11px] text-light-outline dark:text-dark-outline mt-0.5">
            Three-phase scent evaporation & sensory progression
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 self-start sm:self-auto bg-light-surface-container dark:bg-dark-surface-container p-0.5 border border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={() => setViewMode('pyramid')}
            aria-pressed={viewMode === 'pyramid'}
            className={`px-2.5 py-1 text-[10px] font-medium tracking-wide uppercase transition-colors ${
              viewMode === 'pyramid'
                ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-xs'
                : 'text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Pyramid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            aria-pressed={viewMode === 'timeline'}
            className={`px-2.5 py-1 text-[10px] font-medium tracking-wide uppercase transition-colors ${
              viewMode === 'timeline'
                ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-xs'
                : 'text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Timeline
          </button>
        </div>
      </div>

      {/* Interactive Phase Filter Buttons */}
      <div className="flex items-center gap-1.5 pt-3 pb-4 overflow-x-auto no-scrollbar">
        <span className="font-body text-[10px] uppercase tracking-wider text-light-outline dark:text-dark-outline mr-1 shrink-0">
          Focus:
        </span>
        {(['all', 'top', 'heart', 'base'] as const).map((stageKey) => {
          const isSelected = activeStage === stageKey;
          const label =
            stageKey === 'all'
              ? 'Complete Pyramid'
              : stageKey === 'top'
              ? 'Opening'
              : stageKey === 'heart'
              ? 'Heart'
              : 'Dry Down';

          return (
            <button
              key={stageKey}
              type="button"
              onClick={() => setActiveStage(stageKey)}
              className={`text-[11px] px-2.5 py-1 border transition-all shrink-0 ${
                isSelected
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-medium'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Main Visual Display: Pyramid or Timeline */}
      {viewMode === 'pyramid' ? (
        <div className="flex flex-col gap-3.5 my-2">
          {stages.map((stage) => {
            const isDimmed = activeStage !== 'all' && activeStage !== stage.key;
            const Icon = stage.icon;

            return (
              <div
                key={stage.key}
                className={`transition-all duration-300 ${stage.tierWidth} ${
                  isDimmed ? 'opacity-35 grayscale-[50%]' : 'opacity-100'
                }`}
              >
                <div
                  className={`border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-4 relative overflow-hidden transition-shadow ${
                    activeStage === stage.key
                      ? 'ring-1 ring-light-primary dark:ring-dark-primary shadow-xs'
                      : 'hover:border-light-primary/60 dark:hover:border-dark-primary/60'
                  }`}
                >
                  {/* Stage decorative vertical marker */}
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 flex items-center justify-center bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
                        <Icon className="w-3.5 h-3.5 text-light-on-surface dark:text-dark-on-surface" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-headline text-xs font-semibold uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface">
                            {stage.title}
                          </h3>
                          <span className="font-body text-[10px] text-light-outline dark:text-dark-outline italic hidden sm:inline">
                            {stage.frenchTitle}
                          </span>
                        </div>
                        <p className="font-body text-[10px] text-light-outline dark:text-dark-outline">
                          {stage.phase}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-block font-body text-[10px] font-medium tracking-tight px-2 py-0.5 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {stage.timeline}
                      </span>
                    </div>
                  </div>

                  {/* Note Chips / Tokens */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 pb-2">
                    {stage.notes.length > 0 ? (
                      stage.notes.map((note) => (
                        <span
                          key={note}
                          className="font-body text-xs px-2.5 py-1 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-medium hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-default"
                        >
                          {note}
                        </span>
                      ))
                    ) : (
                      <span className="font-body text-xs text-light-outline dark:text-dark-outline italic">
                        Artisanal composition accord
                      </span>
                    )}
                  </div>

                  {/* Evaporative character description */}
                  <p className="font-body text-[11px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    {stage.character}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Timeline View */
        <div className="my-2 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-4">
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-light-outline-variant dark:before:bg-dark-outline-variant">
            {stages.map((stage) => {
              const Icon = stage.icon;
              const isDimmed = activeStage !== 'all' && activeStage !== stage.key;

              return (
                <div
                  key={stage.key}
                  className={`relative transition-opacity duration-300 ${
                    isDimmed ? 'opacity-35' : 'opacity-100'
                  }`}
                >
                  {/* Timeline node */}
                  <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary" />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-headline text-xs font-semibold uppercase tracking-wider text-light-on-surface dark:text-dark-on-surface">
                          {stage.title}
                        </span>
                        <span className="font-body text-[10px] text-light-outline dark:text-dark-outline">
                          ({stage.timeline})
                        </span>
                      </div>
                      <span className="font-body text-[10px] text-light-outline dark:text-dark-outline">
                        {stage.evaporationRate}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {stage.notes.map((note) => (
                        <span
                          key={note}
                          className="font-body text-xs px-2.5 py-1 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-medium"
                        >
                          {note}
                        </span>
                      ))}
                    </div>

                    <p className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {stage.character}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sillage & Longevity Visual Performance Matrix */}
      <div className="mt-4 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Longevity Gauge */}
        <div className="flex flex-col gap-1.5 bg-light-surface dark:bg-dark-surface p-3.5 border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-body text-[11px] font-medium text-light-outline dark:text-dark-outline">
              <Clock className="w-3.5 h-3.5" />
              Longevity
            </span>
            <span className="font-body text-xs font-semibold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {longevityData.durationText}
            </span>
          </div>

          {/* 5-step visual meter */}
          <div className="grid grid-cols-5 gap-1 my-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 transition-colors ${
                  idx < longevityData.level
                    ? 'bg-light-primary dark:bg-dark-primary'
                    : 'bg-light-outline-variant dark:bg-dark-outline-variant'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-col gap-0.5 pt-1 text-[10px] text-light-outline dark:text-dark-outline">
            <div className="flex items-center justify-between">
              <span>Skin Persistence</span>
              <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                {longevityData.label}
              </span>
            </div>
            <p className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Full-day persistence on skin & fabric
            </p>
          </div>
        </div>

        {/* Sillage Gauge */}
        <div className="flex flex-col gap-1.5 bg-light-surface dark:bg-dark-surface p-3.5 border border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-body text-[11px] font-medium text-light-outline dark:text-dark-outline">
              <Wind className="w-3.5 h-3.5" />
              Sillage & Aura
            </span>
            <span className="font-body text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
              {sillageData.label}
            </span>
          </div>

          {/* 4-step projection meter */}
          <div className="grid grid-cols-4 gap-1 my-1">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 transition-colors ${
                  idx < sillageData.level
                    ? 'bg-light-primary dark:bg-dark-primary'
                    : 'bg-light-outline-variant dark:bg-dark-outline-variant'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-col gap-0.5 pt-1 text-[10px] text-light-outline dark:text-dark-outline">
            <div className="flex items-center justify-between">
              <span>Projection Radius</span>
              <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                1 – 2 Meters
              </span>
            </div>
            <p className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate" title={sillageData.description}>
              {sillageData.description}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
