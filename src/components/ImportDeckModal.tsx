import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  FolderPlus,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type { Deck } from '../types/study';
import { parseRawExamText, SAMPLE_IMPORT_TEXT } from '../utils/deckParser';

interface ImportDeckModalProps {
  open: boolean;
  onClose: () => void;
  activeDeck: Deck;
  customDecks: Deck[];
  onAddDeck: (deck: Deck) => void;
  onDeleteCustomDeck: (deckId: string) => void;
}

export const ImportDeckModal: React.FC<ImportDeckModalProps> = ({
  open,
  onClose,
  activeDeck,
  customDecks,
  onAddDeck,
  onDeleteCustomDeck,
}) => {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('Tổng hợp');
  const [rawText, setRawText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const previewDeck = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseRawExamText(title || 'Đề tự nhập', rawText, topic || 'Tổng hợp');
  }, [title, rawText, topic]);

  if (!open) return null;

  const handleCreate = () => {
    if (!previewDeck || previewDeck.mcqs.length === 0) {
      setError('Chưa nhận diện được câu hỏi nào! Hãy kiểm tra định dạng Câu 1... A. B. C. D. nhé.');
      return;
    }
    onAddDeck(previewDeck);
    setTitle('');
    setRawText('');
    setError(null);
    onClose();
  };

  const handleExportActiveJSON = () => {
    const blob = new Blob([JSON.stringify(activeDeck, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDeck.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSONFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Deck;
        if (!parsed.title || !Array.isArray(parsed.mcqs) || parsed.mcqs.length === 0) {
          setError('File JSON không đúng định dạng bộ đề CấpTốc.edu.');
          return;
        }
        onAddDeck({
          ...parsed,
          id: `imported-${Date.now()}`,
          isBuiltIn: false,
        });
        setError(null);
        onClose();
      } catch {
        setError('Không thể đọc file JSON. Vui lòng kiểm tra lại!');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-700 shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-indigo-500" />
              Nhập Đề Cương Thông Minh (Kiểu Azota / Knowt)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Dán thẳng đề cương trắc nghiệm từ Word/PDF (thêm dấu <code className="font-mono text-indigo-500">*</code> trước đáp án đúng, ví dụ <code className="font-mono">*B. ...</code> hoặc ghi <code className="font-mono">Đáp án: B</code>).
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên bộ đề (VD: Hóa học 9 - Cuối kì I)"
            className="px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Tên chuyên đề mặc định"
            className="px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Nội dung đề cương trắc nghiệm:
            </label>
            <button
              type="button"
              onClick={() => {
                setTitle('Đề Nhập Nhanh — Lịch Sử Thế Giới');
                setTopic('Lịch sử thế giới');
                setRawText(SAMPLE_IMPORT_TEXT);
                setError(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-500 hover:underline cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" /> Điền mẫu đề thử ngay
            </button>
          </div>
          <textarea
            rows={8}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value);
              setError(null);
            }}
            placeholder={`Câu 1. Nội dung câu hỏi...\nA. Phương án A\n*B. Phương án đúng có dấu * ở đầu\nC. Phương án C\nD. Phương án D\nGiải thích: Ghi giải thích ngắn (không bắt buộc)`}
            className="w-full p-3.5 rounded-2xl text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>

        {/* Live Parser Feedback */}
        {previewDeck && (
          <div
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              previewDeck.mcqs.length > 0
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
                : 'bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {previewDeck.mcqs.length > 0
              ? `Đã tự động nhận diện thành công ${previewDeck.mcqs.length} câu trắc nghiệm (sẵn sàng chạy Flashcard, Learn Mode, Ghép thẻ & Thi thử)!`
              : 'Đang chờ nhận diện câu hỏi có đủ 4 phương án A, B, C, D...'}
          </div>
        )}

        {error && (
          <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-500">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportActiveJSON}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Xuất đề hiện tại (.json)
            </button>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Nhập file .json
              <input type="file" accept=".json" onChange={handleImportJSONFile} className="hidden" />
            </label>
          </div>

          <button
            type="button"
            onClick={handleCreate}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow-lg shadow-indigo-500/25 cursor-pointer"
          >
            Tạo bộ đề & Vào học ngay
          </button>
        </div>

        {/* Manage existing custom decks */}
        {customDecks.length > 0 && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-bold text-slate-500">Bộ đề tự tạo của bạn:</div>
            <div className="space-y-1.5">
              {customDecks.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 text-xs"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {d.title} ({d.mcqs.length} câu)
                  </span>
                  <button
                    onClick={() => onDeleteCustomDeck(d.id)}
                    className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                    title="Xóa bộ đề này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
