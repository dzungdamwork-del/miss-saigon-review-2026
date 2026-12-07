# Biên tập báo cáo Miss Saigon

Trang biên tập riêng dành cho GitHub user ID 365830552. Người xem GitHub Pages tiếp tục xem report tại địa chỉ công khai hiện tại.

Luồng biên tập phiên bản đầu hỗ trợ thay lời văn và tiêu đề trong phần chính của report. Người dùng xem đoạn trước/sau rồi bấm **Xuất bản lên GitHub**. Các bản nháp chỉ sửa văn bản thuần, giữ nguyên các số và bỏ qua đoạn có liên kết. Việc nhập nguồn dữ liệu mới và tự tính lại biểu đồ nằm ngoài bản này.

## Cấu hình

1. Chuẩn bị một Cloudflare Worker và xác định URL HTTPS. Tạo GitHub OAuth App với callback trỏ đến `<URL Worker>/auth/callback`. OAuth App dùng để kiểm tra danh tính.
2. Chuẩn bị quyền ghi **Contents** cho đúng repo `dzungdamwork-del/miss-saigon-review-2026`, cùng một khóa OpenAI API của project triển khai. Tài khoản GitHub dùng để xác thực và quyền ghi repo được cấu hình riêng.
3. Dùng Wrangler trong thư mục này để đặt các bí mật trên Worker. Các tên cấu hình gồm `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `SESSION_SECRET` (chuỗi ngẫu nhiên từ 32 byte), `REPORT_CONTENTS_TOKEN`, `OPENAI_API_KEY`. Nhập các giá trị vào hệ thống lưu bí mật của Worker.
4. Deploy Worker. Mở URL Worker, đăng nhập và tạo một bản nháp. Kiểm tra tài khoản khác bị từ chối. Sau khi xem nội dung trước/sau, bấm xuất bản và kiểm tra lần triển khai GitHub Pages tương ứng.

Khôi phục report từ lịch sử commit GitHub. Bản nháp gắn với phiên đăng nhập, mã phiên bản file và hạn 10 phút. Nếu file đã đổi, cần tạo lại bản nháp.
