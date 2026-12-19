import type { Deck, MCQQuestion } from '../types/study';

export const SAMPLE_IMPORT_TEXT = `Câu 1. Chiến tranh thế giới thứ hai kết thúc vào năm nào?
A. 1939
B. 1941
*C. 1945
D. 1954
Giải thích: Chiến tranh thế giới thứ hai kết thúc tháng 8 – 1945 sau khi phát xít Nhật đầu hàng Đồng minh.

Câu 2. Hội nghị I-an-ta diễn ra vào tháng 2 – 1945 với sự tham gia của 3 cường quốc nào?
*A. Liên Xô, Mỹ, Anh.
B. Liên Xô, Pháp, Đức.
C. Mỹ, Anh, Nhật Bản.
D. Liên Xô, Trung Quốc, Mỹ.
Giải thích: Nguyên thủ ba nước Liên Xô (Xta-lin), Mỹ (Ru-dơ-ven), Anh (Sớc-sin) họp tại I-an-ta (2 – 1945).`;

/**
 * Parses Vietnamese exam text (Azota/Quizlet style) into a runnable Deck.
 * Supports marking correct option with leading '*' (e.g. *A. ...) OR "Đáp án: B" line.
 */
export function parseRawExamText(title: string, rawText: string, topicName = 'Tổng hợp'): Deck {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  const blocks = normalized.split(/(?=^(?:Câu|Bai|Bài)\s+\d+[\.:)]?)/gim).filter((b) => b.trim());

  const mcqs: MCQQuestion[] = [];

  blocks.forEach((block, index) => {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return;

    // Extract question header line(s) until option A
    const optionLines: { letter: string; text: string; isStarred: boolean }[] = [];
    const questionLines: string[] = [];
    let explicitAnswerLetter = '';
    let explanation = '';

    for (const line of lines) {
      const ansMatch = line.match(/^(?:Đáp án|Dap an|Answer)\s*[:\-]?\s*([A-D])/i);
      if (ansMatch) {
        explicitAnswerLetter = ansMatch[1].toUpperCase();
        continue;
      }

      const expMatch = line.match(/^(?:Giải thích|Giai thich|HD|Lời giải)\s*[:\-]?\s*(.+)/i);
      if (expMatch) {
        explanation = expMatch[1].trim();
        continue;
      }

      // Support single line containing multiple options like "A. ...   B. ...   C. ...   D. ..."
      const multiOptRegex = /(\*?)([A-D])[\.\)]\s+/g;
      const matches = [...line.matchAll(multiOptRegex)];
      if (matches.length >= 2 && optionLines.length === 0) {
        for (let m = 0; m < matches.length; m++) {
          const start = matches[m].index! + matches[m][0].length;
          const end = m + 1 < matches.length ? matches[m + 1].index! : line.length;
          optionLines.push({
            letter: matches[m][2].toUpperCase(),
            text: line.slice(start, end).trim(),
            isStarred: matches[m][1] === '*',
          });
        }
        continue;
      }

      const singleOpt = line.match(/^(\*?)([A-D])[\.\)]\s+(.+)$/);
      if (singleOpt) {
        optionLines.push({
          letter: singleOpt[2].toUpperCase(),
          text: singleOpt[3].trim(),
          isStarred: singleOpt[1] === '*',
        });
        continue;
      }

      if (optionLines.length === 0) {
        questionLines.push(line);
      }
    }

    if (optionLines.length < 4) return;

    const cleanQ = questionLines
      .join(' ')
      .replace(/^(?:Câu|Bai|Bài)\s+\d+[\.:)]?\s*/i, '')
      .trim();

    let correctIdx = optionLines.findIndex((o) => o.isStarred);
    if (correctIdx === -1 && explicitAnswerLetter) {
      correctIdx = ['A', 'B', 'C', 'D'].indexOf(explicitAnswerLetter);
    }
    if (correctIdx < 0 || correctIdx > 3) correctIdx = 0;

    const opts: [string, string, string, string] = [
      optionLines[0].text,
      optionLines[1].text,
      optionLines[2].text,
      optionLines[3].text,
    ];

    mcqs.push({
      id: `custom-${Date.now()}-${index + 1}`,
      number: mcqs.length + 1,
      topic: topicName,
      difficulty: 'medium',
      question: cleanQ || `Câu hỏi số ${mcqs.length + 1}`,
      options: opts,
      correctIndex: correctIdx as 0 | 1 | 2 | 3,
      explanation: explanation || `Đáp án đúng là ${['A', 'B', 'C', 'D'][correctIdx]}: ${opts[correctIdx]}`,
      hint: 'Đọc kĩ từ khóa chính của câu hỏi và loại trừ dần các đáp án nhiễu.',
      mnemonic: `Ghi nhớ đáp án đúng: ${opts[correctIdx]}`,
      matchFront: cleanQ.slice(0, 68) + (cleanQ.length > 68 ? '…' : ''),
      matchBack: opts[correctIdx],
    });
  });

  const deckId = `custom-deck-${Date.now()}`;
  return {
    id: deckId,
    title: title.trim() || 'BỘ ĐỀ TỰ NHẬP',
    shortTitle: (title.trim() || 'Đề tự nhập').slice(0, 26),
    subject: 'custom',
    gradeLabel: 'Bộ đề do bạn nhập',
    schoolYear: 'TỰ TẠO',
    badgeText: `Đề tự nhập (${mcqs.length} câu)`,
    description: `Bộ đề trắc nghiệm tự nhập gồm ${mcqs.length} câu hỏi, hỗ trợ đầy đủ Flashcard, Learn Mode, Ghép thẻ và Thi thử bấm giờ.`,
    defaultExamMinutes: Math.max(10, Math.min(45, mcqs.length * 2)),
    topics: [topicName],
    mcqs,
    essays: [],
    cheatSheet: mcqs.slice(0, 12).map((q, i) => ({
      id: `cs-c-${deckId}-${i}`,
      topic: topicName,
      title: `Câu ${q.number}`,
      formulaOrFact: q.options[q.correctIndex],
      details: q.question,
      unitOrContext: 'Tóm tắt tự động',
    })),
  };
}
