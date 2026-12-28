# HydroFlow — Ứng dụng PWA Theo dõi Uống nước & Nhắc nhở Thông minh

Ứng dụng Web App (PWA) giao diện tiếng Việt giúp bạn xây dựng thói quen uống đủ nước mỗi ngày trên cả **máy tính** và **điện thoại**.

## Tính năng chính
- **Gợi ý mục tiêu thông minh:** Tính lượng nước khuyến nghị theo cân nặng & mức độ vận động, cho phép chỉnh tay bất cứ lúc nào và bật nhanh `+300 ml` cho ngày vận động / trời nóng.
- **Ghi nhận 1 chạm & Hệ số bù nước:** 3 nút dung tích tùy chỉnh (`+200ml`, `+350ml`, `+500ml`), hỗ trợ nhiều loại đồ uống (Nước lọc `100%`, Trà `95%`, Nước khoáng `100%`, Nước ép `90%`, Sữa `90%`, Cà phê `80%`, Nước ngọt `70%`) kèm nút Hoàn tác (Undo).
- **Trực quan & Tạo động lực:** Hiệu ứng mực nước sóng dâng lên theo `%` mục tiêu, chuỗi ngày liên tiếp (**Streak**), và biểu đồ lịch sử **7 ngày / 30 ngày**.
- **Nhắc nhở thông minh & Web Push:** Cài đặt khung giờ thức – ngủ và chu kỳ nhắc (30–120 phút), tự động ngừng nhắc khi đủ mục tiêu, hỗ trợ **Web Push Notification** (kể cả khi đã đóng tab) và âm thanh giọt nước nhẹ.
- **Chế độ Local (Guest Mode) & Đồng bộ Cloud (Supabase):** Mở lên dùng ngay không cần đăng nhập; khi cấu hình Supabase có thể đăng nhập bằng Email để đồng bộ tức thì giữa máy tính và điện thoại.

## Chạy thử trên máy (Local / Guest Mode)
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:3000`.

## Kết nối Supabase & Web Push (Tùy chọn để đồng bộ Cloud)
1. Sao chép `.env.example` thành `.env.local`.
2. Tạo project miễn phí tại [Supabase](https://supabase.com), mở **SQL Editor** và chạy toàn bộ nội dung file `supabase/schema.sql`.
3. Điền `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, và `SUPABASE_SERVICE_ROLE_KEY` vào `.env.local`.
4. Tạo cặp khóa VAPID cho Web Push:
   ```bash
   npx web-push generate-vapid-keys
   ```
   Điền `NEXT_PUBLIC_VAPID_PUBLIC_KEY` và `VAPID_PRIVATE_KEY` vào `.env.local`.
5. Deploy lên [Vercel](https://vercel.com) — file `vercel.json` đã cấu hình sẵn Cron job gọi `/api/cron/reminders` mỗi 15 phút để bắn thông báo Web Push tự động.
