# STUDY WITH ERINA — bản khởi tạo website

## Công nghệ
- React + Vite
- Supabase Auth và Supabase Database
- Deploy dạng static site trên Vercel Drop, không cần GitHub

## Cấu hình bắt buộc
Tạo hai biến môi trường trên Vercel:
- `VITE_SUPABASE_URL`: Project URL
- `VITE_SUPABASE_ANON_KEY`: publishable key (hoặc anon key legacy)

Chỉ dùng publishable/anon key ở trình duyệt. **Tuyệt đối không dùng `service_role` hoặc secret key.**

## Chạy cục bộ
1. Cài Node.js.
2. `npm install`
3. Sao chép `.env.example` thành `.env` và điền hai biến.
4. `npm run dev`

## Deploy
Build command: `npm run build`
Output directory: `dist`
Install command: `npm install`

## Tình trạng chức năng trong bản này
- Đã có giao diện đăng nhập, kiểm tra session, kiểm tra hồ sơ `profiles.id = auth.uid()`.
- Đã có dashboard, bốn môn, bộ lọc lớp, truy vấn bài giảng đã xuất bản, danh sách đề đã xuất bản.
- Chưa có trình làm bài/chấm điểm/ghi đáp án an toàn phía server.
- Mục tiêu đại học hiện mới hiển thị dữ liệu `desired_major`; chưa có form lưu đầy đủ.
- Tiến độ đang đọc các dòng `study_progress`, chưa tự ghi nhận hoạt động học.

## LƯU Ý BẢO MẬT — PHẢI HOÀN THIỆN TRƯỚC KHI CÔNG KHAI
1. Tắt quyền đọc trực tiếp `question_explanations` và đáp án chuẩn từ client. Hiện trạng bàn giao cho biết authenticated có thể đọc lời giải của đề published, đây là lỗ hổng lộ đáp án.
2. Không cho client tự ghi `is_correct` hoặc `earned_points` trong `exam_answers`. Chấm điểm phải thực hiện bằng PostgreSQL function/Edge Function có kiểm soát quyền, hoặc backend tin cậy; không đưa service role vào frontend.
3. Rà soát RLS và quyền INSERT/UPDATE/DELETE của toàn bộ bảng nội dung. Tài khoản học sinh chỉ được SELECT nội dung đã xuất bản.
4. `profiles` phải được cấp cho đúng user được duyệt. Kiểm tra profile sau đăng nhập chỉ là lớp kiểm soát giao diện; RLS vẫn phải bảo vệ mọi bảng.
5. `app_settings` hiện không có client policy: giữ nguyên cho tới khi xác định rõ mục đích và quyền truy cập.
6. Không bật public sign-up. Đăng nhập bằng tài khoản đã tạo trong Supabase Auth.

## Giới hạn tương thích schema
Bản bàn giao chỉ nêu một phần cột của các bảng. Các truy vấn hiện dùng những cột đã được nêu hoặc trường phổ biến được mô tả trong bản bàn giao. Nếu tên cột thực tế khác, cần đối chiếu schema trước khi mở rộng tính năng. Không có migration tạo/xóa bảng trong gói này.

## Giai đoạn tiếp theo
Cần lấy bản kiểm kê đầy đủ tên cột và policy hiện có (không cần gửi URL/key bí mật) để hoàn thiện trình thi, lưu mục tiêu và luồng chấm điểm an toàn.
