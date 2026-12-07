# TikTok LIVE Games tiếng Việt

**Quản trị viên** · Voz Wiki  
**Nguồn** · [Vozwiki.com](https://vozwiki.com/)

TikTok LIVE Games là bộ 120 trò chơi tương tác dành cho buổi phát trực tiếp. Tùy trò, khán giả có thể dùng bình luận để chọn đội hoặc trả lời câu hỏi, thả tim để hỗ trợ người chơi, hoặc gửi quà để kích hoạt hiệu ứng trong game. Các trò được thiết kế theo khung dọc 1080 × 1920 để đưa vào OBS hoặc TikTok LIVE Studio.

## Tính năng

- Danh mục có ảnh xem trước, tìm theo tên hoặc mã trò.
- Chế độ mô phỏng để thử bình luận, tim, quà và các sự kiện khác trước khi lên sóng.
- Giọng đọc tiếng Việt VieNeu với lời hướng dẫn và lời phản hồi theo tương tác cho từng trò.
- Bảng chọn trò phát trực tiếp và địa chỉ nguồn trình duyệt để đưa vào OBS.

## Chạy trên máy

- **Windows** — giải nén ZIP và mở `START-LOCAL.bat`.
- **macOS / Linux** — mở terminal trong thư mục dự án, chạy `node LOCAL-SERVER.cjs` rồi mở `http://127.0.0.1:8901/`.

Chọn **Mô phỏng** để thử bình luận, lượt thả tim, quà, theo dõi, chia sẻ hoặc lượt tham gia. Dùng lệnh bình luận được ghi trong từng trò. Mỗi trò có hai nút **Cách chơi** và **Bật giọng đọc**. Các tệp giọng Mai Anh được dựng sẵn bằng VieNeu-TTS, có lời hướng dẫn, lời phản hồi khi nhận quà và lời dẫn theo các sự kiện còn lại. Các tệp phát ngay khi dùng chế độ mô phỏng trên máy cá nhân. Trình duyệt có thể yêu cầu bấm nút trước khi mở âm thanh.

## Kết nối TikTok LIVE

Cài Node.js 20 trở lên và chạy `npm ci` trong thư mục dự án. Khởi động máy chủ, nhập `@tên_tài_khoản` ở mục **Cấu hình TikTok LIVE** ngay đầu trang chủ rồi bấm **Kết nối**. Khi tài khoản đang phát, mở **Chọn trò để phát trực tiếp** và chọn trò bạn muốn. Xem thêm [hướng dẫn bộ kết nối](docs/CONNECTOR.md).

## Đọc nội dung thay đổi theo lượt chơi

Nếu muốn người dẫn chương trình đọc câu thay đổi theo lượt, ví dụ câu hỏi đố vui hoặc lời chấm bài lái xe, cài thêm Python 3.10 trở lên rồi chạy `python -m pip install vieneu==3.8.7`. Đặt biến môi trường `VIENEU_PYTHON` thành đường dẫn tới chương trình Python đã cài, rồi chạy máy chủ Node. Lần đầu đọc trực tiếp, VieNeu tải mô hình Nano. Các đoạn dựng sẵn vẫn dùng được nếu chưa cài Python.

Các tệp giọng đi cùng dự án được dựng bằng [VieNeu-TTS v3 Nano](https://github.com/pnnbao97/VieNeu-TTS) với giọng có sẵn Mai Anh. Lời dẫn và lời cảm ơn nằm trong tệp `engine/voice-lines.js`.

## Mã nguồn và giấy phép

Dự án sử dụng giấy phép MIT