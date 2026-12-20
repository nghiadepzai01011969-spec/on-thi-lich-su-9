# CấpTốc.edu — Web Ôn Thi Cấp Tốc Địa Lí & Lịch Sử 9

Web ôn tập cuối kì I **Môn Lịch Sử và Địa Lí 9 (Năm học 2026–2027)** thiết kế riêng cho chế độ **"Mai thi hiện chưa học gì"**, tổng hợp các phương pháp học chủ động (Active Recall, Cram-SRS, Gamification, Thi thử áp lực).

🌐 **Demo trực tiếp (GitHub Pages):** https://nghiadepzai01011969-spec.github.io/on-thi-lich-su-9/

## 3 Bộ Đề Tích Hợp Sẵn (Chuyển 1-click trên thanh công cụ)
1. **Công Nghệ 9 (Định hướng nghề nghiệp — Mặc định):** **20 câu trắc nghiệm tự soạn bám sát đề cương + 8 câu tự luận** có Rubric, **Bảng Từ Khóa Cấp Tốc** và **5 thẻ bảng đáp án OLM** trong Phao Cứu Sinh (tài liệu gốc phần trắc nghiệm chỉ có chữ cái đáp án).
2. **Phần Địa Lí 9:** **30 câu trắc nghiệm + 3 câu tự luận** (Dân cư & Nông – Lâm – Thủy sản, Công nghiệp & Dịch vụ VN, Trung du & miền núi Bắc Bộ, Đồng bằng sông Hồng) kèm **Bảng Số Liệu & Địa Danh Cấp Tốc** và 12 thẻ Phao Cứu Sinh.
3. **Phần Lịch Sử 9:** **18 câu trắc nghiệm + 3 câu tự luận** (Cách mạng tháng Tám 1945, Chiến tranh lạnh 1947–1989, Liên Xô & Đông Âu, Tây Âu 1945–1950) kèm **Dòng Thời Gian 1940–1991** và 9 thẻ Phao Cứu Sinh.

## Tính năng chính
- **Lộ trình cấp tốc 90 phút (SOS Dashboard):** Đồng hồ đếm ngược tới giờ thi, dự đoán điểm hiện tại, lộ trình 4 chặng và bản đồ lỗ hổng kiến thức theo chuyên đề.
- **Phao Cứu Sinh & Bảng Dò Nhanh:** Tóm tắt số liệu/địa danh (Địa Lí) hoặc dòng thời gian 1940–1991 (Lịch Sử), kèm chế độ **Che để tự dò bài** và nút **In Phao A4**.
- **Flashcard 3D + Cram-SRS (kiểu Anki):** Lật thẻ 3D (`Space`), đọc giọng nói Tiếng Việt (TTS), đánh giá 4 mức (`1–4`), thẻ quên tự động quay lại sau 2 câu.
- **Học Thích Ứng Gamified (Learn Mode):** Combo Streak, XP/Level, chế độ Hardcore 3 Tim, cứu trợ 50:50, tự lặp lại câu sai kèm giải thích & mẹo nhớ từ khóa.
- **Game Ghép Thẻ Tốc Độ (Match Game):** Ghép 6 cặp câu hỏi ↔ đáp án bấm giây `0.1s` và lưu kỷ lục.
- **Luyện Tủ Tự Luận & Biểu Điểm Rubric:** Khung nháp tự lưu, chế độ **Ẩn từ khóa ăn điểm** và biểu điểm tự chấm từng ý (Địa Lí Câu 1–3 & Lịch Sử Câu 19–21).
- **Phòng Thi Thử Áp Lực (kiểu Azota):** Bấm giờ, xáo trộn câu hỏi & đáp án A–D, phiếu tô đáp án + cắm cờ phân vân, chấm điểm hệ 10 & phân tích theo chương.
- **Sổ Tay Lỗi Sai, Pomodoro + Tiếng Mưa Đêm & Nhập Đề Thông Minh:** Tự gom câu sai kèm ghi chú, đồng hồ Pomodoro tích hợp Brown Noise, hỗ trợ dán đề mới hoặc nhập/xuất `.json`.

## Chạy cục bộ
```bash
npm install
npm run dev
```

## Đóng gói sản phẩm
```bash
npm run build
```
