# TikTok LIVE Games tiếng Việt

Danh mục 120 trò chơi dọc 1080 × 1920 cho OBS hoặc TikTok LIVE Studio. Mỗi trò có ảnh chụp trong game, nút chơi, bảng mô phỏng và chế độ TikTok LIVE.

## Chạy trên máy

- **Windows** — giải nén ZIP và mở `START-LOCAL.bat`.
- **macOS / Linux** — mở terminal trong thư mục dự án, chạy `node LOCAL-SERVER.cjs` rồi mở `http://127.0.0.1:8901/`.

Chọn **Mô phỏng** để thử bình luận, lượt thả tim, quà, theo dõi, chia sẻ hoặc lượt tham gia. Dùng lệnh bình luận được ghi trong từng trò. Mỗi trò có hai nút **Cách chơi** và **Bật giọng đọc**. Các tệp giọng Mai Anh được dựng sẵn bằng VieNeu-TTS, có lời hướng dẫn, lời phản hồi khi nhận quà và lời dẫn theo các sự kiện còn lại. Các tệp phát ngay khi dùng chế độ mô phỏng trên máy cá nhân. Trình duyệt có thể yêu cầu bấm nút trước khi mở âm thanh.

## Đọc nội dung thay đổi theo lượt chơi

Nếu muốn người dẫn chương trình đọc câu thay đổi theo lượt, ví dụ câu hỏi đố vui hoặc lời chấm bài lái xe, cài thêm Python 3.10 trở lên rồi chạy `python -m pip install vieneu==3.8.7`. Đặt biến môi trường `VIENEU_PYTHON` thành đường dẫn tới chương trình Python đã cài, rồi chạy máy chủ Node. Lần đầu đọc trực tiếp, VieNeu tải mô hình Nano. Các đoạn dựng sẵn vẫn dùng được nếu chưa cài Python.

Các tệp giọng đi cùng dự án được dựng bằng [VieNeu-TTS v3 Nano](https://github.com/pnnbao97/VieNeu-TTS) với giọng có sẵn Mai Anh. Lời dẫn và lời cảm ơn nằm trong tệp `engine/voice-lines.js`.

Để nhận sự kiện từ phòng đang phát, làm theo [hướng dẫn bộ kết nối](docs/CONNECTOR.md). Chế độ mô phỏng chạy được ngay mà không cài bộ kết nối TikTok.

Dự án gốc: https://github.com/instafire/tiktok-live-games. Xem giấy phép trong `LICENSE`.
