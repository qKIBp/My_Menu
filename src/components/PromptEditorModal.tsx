import type { RefObject } from 'react';
import type { PromptPreset } from '../utils/storage';

interface PromptEditorModalProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  draftPrompt: string;
  onDraftChange: (value: string) => void;
  presets: PromptPreset[];
  onClose: () => void;
  onApply: () => void;
}

export function PromptEditorModal({
  dialogRef,
  draftPrompt,
  onDraftChange,
  presets,
  onClose,
  onApply,
}: PromptEditorModalProps) {
  const handleAppendPreset = (snippet: string) => {
    onDraftChange(`${snippet} ${draftPrompt}`.trim());
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="prompt-modal-title"
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[calc(100%-24px)] sm:w-[calc(100%-32px)] max-w-md max-h-[88dvh] overflow-y-auto no-scrollbar rounded-2xl sm:rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-xl p-gutter-lg sm:p-gutter-xl text-light-on-surface"
    >
      <div className="flex flex-col gap-gutter-lg">
        <header className="flex items-start justify-between gap-gutter-md">
          <div>
            <h2 id="prompt-modal-title" className="font-title text-title-lg text-light-on-surface">
              프롬프트 만들기
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
              개인 설정에서 저장한 선호 음식을 눌러 조건에 바로 추가할 수 있어요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex flex-col gap-gutter-sm">
          <label htmlFor="prompt-textarea" className="font-label text-label-lg text-light-on-surface">
            프롬프트 내용
          </label>
          <textarea
            id="prompt-textarea"
            rows={4}
            value={draftPrompt}
            onChange={(e) => onDraftChange(e.target.value)}
            placeholder="예: 1만원 이하로 매콤하고 든든한 점심 메뉴 추천해줘."
            className="w-full rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
          />
          <div className="flex flex-wrap gap-gutter-xs">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleAppendPreset(preset.snippet)}
                className="px-gutter-md py-gutter-xs min-h-[36px] rounded-full bg-light-surface-container-low text-light-on-surface-variant font-label text-label-md hover:bg-light-primary-container hover:text-light-on-primary-container transition cursor-pointer whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <footer className="flex items-center justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-gutter-lg rounded-md bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition cursor-pointer"
          >
            <span className="font-label text-label-lg whitespace-nowrap">취소</span>
          </button>
          <button
            type="button"
            onClick={onApply}
            className="min-h-[44px] px-gutter-xl rounded-md bg-light-primary text-light-on-primary hover:opacity-95 transition cursor-pointer"
          >
            <span className="font-label text-label-lg whitespace-nowrap">적용하기</span>
          </button>
        </footer>
      </div>
    </dialog>
  );
}
