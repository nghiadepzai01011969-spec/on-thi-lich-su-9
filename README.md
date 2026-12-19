# CấpTốc.edu — Web Ôn Thi Cấp Tốc Lịch Sử & Địa Lí 9

Web ôn tập cuối kì I **Môn Lịch Sử và Địa Lí 9 (Năm học 2026–2027)** thiết kế riêng cho chế độ **"Mai thi hiện chưa học gì"**, tổng hợp các phương pháp học chủ động (Active Recall, Cram-SRS, Gamification, Thi thử áp lực).

🌐 **Demo trực tiếp (GitHub Pages):** https://nghiadepzai01011969-spec.github.io/on-thi-lich-su-9/

## Tính năng chính
- **Lộ trình cấp tốc 90 phút (SOS Dashboard):** Đồng hồ đếm ngược tới giờ thi, dự đoán điểm hiện tại, lộ trình 4 chặng và bản đồ lỗ hổng kiến thức theo chuyên đề.
- **Phao Cứu Sinh & Dòng Thời Gian 1940–1991:** Tóm tắt 14 mốc sự kiện trọng tâm kèm chế độ **Che mốc năm / Che sự kiện** để tự dò bài và nút **In Phao A4**.
- **Flashcard 3D + Cram-SRS (kiểu Anki):** Lật thẻ 3D (`Space`), đọc giọng nói Tiếng Việt (TTS), đánh giá 4 mức (`1–4`), thẻ quên tự động quay lại sau 2 câu.
- **Học Thích Ứng Gamified (Learn Mode):** Combo Streak, XP/Level, chế độ Hardcore 3 Tim, cứu trợ 50:50, tự lặp lại câu sai kèm giải thích & mẹo nhớ mốc năm.
- **Game Ghép Thẻ Tốc Độ (Match Game):** Ghép 6 cặp mốc năm/câu hỏi ↔ sự kiện/đáp án bấm giây `0.1s` và lưu kỷ lục.
- **Luyện Tủ Tự Luận & Biểu Điểm Rubric (Câu 19–21):** Khung nháp tự lưu, chế độ **Ẩn từ khóa ăn điểm** và biểu điểm tự chấm từng ý.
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
