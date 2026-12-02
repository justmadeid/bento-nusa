import {useRef, type ReactNode} from 'react';

/** Native dialog keeps keyboard focus inside and restores it to the clicked value. */
export function ExplainNumber({children, title, formula, calculation, note}: {
  children: ReactNode; title: string; formula: string; calculation: string; note?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" aria-label={`Jelaskan ${title}`} aria-haspopup="dialog"
      onClick={() => dialog.current?.showModal()}
      className="cursor-pointer rounded px-1.5 py-1 underline decoration-dotted underline-offset-4 decoration-amber-500 hover:bg-amber-100 hover:text-amber-900 focus-visible:outline-2 focus-visible:outline-amber-600">
      {children}
    </button>
    <dialog ref={dialog} aria-label={title}
      onClick={e => {if (e.target === e.currentTarget) dialog.current?.close();}}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-left font-sans text-sm text-slate-700 shadow-2xl backdrop:bg-slate-950/40">
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-semibold text-amber-700">ASAL ANGKA & RUMUS</p><h3 className="mt-1 text-lg font-bold text-slate-900">{title}</h3></div>
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className="rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-100">Tutup</button>
        </div>
        <div><p className="mb-2 font-semibold">Rumus</p><p className="rounded-lg bg-amber-50 p-3 font-mono text-sm break-words">{formula}</p></div>
        <div><p className="mb-2 font-semibold">Dari mana hasilnya?</p><p className="leading-relaxed whitespace-pre-line break-words">{calculation}</p></div>
        {note && <p className="border-t border-slate-200 pt-3 leading-relaxed text-slate-600">{note}</p>}
        <p className="text-xs font-normal text-slate-500">Angka penjelasan dibulatkan hingga 6 desimal. Perhitungan memakai presisi penuh. Tekan Esc atau Tutup untuk kembali ke tabel.</p>
      </div>
    </dialog>
  </>;
}
