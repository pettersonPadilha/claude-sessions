"use client";

import { useCallback, useState } from "react";

type Props = {
  value: string;
  placeholder: string;
  onCancel: () => void;
  onSubmit: (title: string | null) => void;
};

/**
 * Edicao inline do titulo. Enter salva, Esc cancela, campo vazio volta ao
 * titulo da conversa.
 */
export function TitleEditor({ value, placeholder, onCancel, onSubmit }: Props) {
  const [draft, setDraft] = useState(value);

  // Ao abrir, texto ja vem selecionado: digitar substitui, como em renomear
  // arquivo. A callback precisa ser estavel, senao o React a reexecuta a cada
  // render e a selecao volta a cada tecla.
  const focusAndSelect = useCallback((node: HTMLInputElement | null) => {
    node?.select();
  }, []);

  const submit = () => {
    const trimmed = draft.trim();
    onSubmit(trimmed === "" || trimmed === placeholder ? null : trimmed);
  };

  return (
    <input
      autoFocus
      ref={focusAndSelect}
      value={draft}
      placeholder={placeholder}
      aria-label="Novo titulo da sessao"
      maxLength={200}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={submit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          submit();
        }
        if (event.key === "Escape") {
          event.preventDefault();
          onCancel();
        }
      }}
      onClick={(event) => event.stopPropagation()}
      className="w-full rounded-md border border-accent/60 bg-panel-deep px-2 py-1 text-sm font-medium text-ink outline-none placeholder:text-muted/60"
    />
  );
}
