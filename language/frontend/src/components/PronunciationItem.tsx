import type { PronunciationModel } from '../types/models';

interface PronunciationItemProps {
  pronunciation: PronunciationModel;
}

export function PronunciationItem({ pronunciation }: PronunciationItemProps) {
  const categoryTitle =
    pronunciation.category?.title ?? `Kategoriya #${pronunciation.categoryId}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
          {categoryTitle}
        </span>
        <span className="text-sm font-medium text-slate-900">
          {pronunciation.value}
        </span>
        {pronunciation.category?.description && (
          <span className="text-xs text-slate-500">
            ({pronunciation.category.description})
          </span>
        )}
      </div>

      {pronunciation.audio && (
        <audio controls src={pronunciation.audio} className="h-8 max-w-55">
          Brauzeringiz audioni qo'llab-quvvatlamaydi.
        </audio>
      )}
    </div>
  );
}
