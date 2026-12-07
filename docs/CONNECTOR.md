# Kết nối phòng TikTok LIVE

Trang chủ có ba lựa chọn cho mỗi trò. **Chơi** mở trò bình thường, **Mô phỏng** mở bảng tạo sự kiện thử và **Mở TikTok LIVE** nhận sự kiện từ tài khoản cấu hình trên máy chủ.

## Cài bộ kết nối

Dùng Node.js 20 trở lên. Mở terminal trong thư mục dự án và chạy:

```sh
npm ci
```

Bộ kết nối bên thứ ba `tiktok-live-connector` nghe phòng công khai. Kết nối phụ thuộc vào khả năng truy cập TikTok và dịch vụ ký Euler Stream. Có thể cần khóa API Euler Stream tùy giới hạn của dịch vụ. Đặt khóa vào biến môi trường `TIKTOK_SIGN_API_KEY` nếu cần. Không nhập mật khẩu TikTok hoặc cookie phiên.

**Windows PowerShell**

```powershell
$env:TIKTOK_USERNAME = "ten_tai_khoan"
node LOCAL-SERVER.cjs
```

**macOS / Linux**

```sh
TIKTOK_USERNAME=ten_tai_khoan node LOCAL-SERVER.cjs
```

Mở `http://127.0.0.1:8901/`, bắt đầu phát công khai từ đúng tài khoản TikTok, rồi chọn **Chọn trò để phát trực tiếp**. Chọn một trong 120 trò và bấm **Mở trò đã chọn**. Bảng trạng thái trên trang chủ cho biết máy chủ đang chờ hay đã nhận kết nối. Khi đổi tài khoản, dừng máy chủ rồi khởi động lại với tên mới.

Trong OBS hoặc TikTok LIVE Studio, dùng URL của trò có `?live=1` làm nguồn trình duyệt, kích thước 1080 × 1920. Máy chủ và OBS cần chạy trên cùng máy theo cấu hình mặc định. Giữ khóa API phía máy chủ, trong biến môi trường.

## Sự kiện

Máy chủ đổi bình luận, lượt thả tim, quà, theo dõi, chia sẻ và tham gia thành định dạng chung của `TikLive.emit` rồi gửi qua SSE. Chuỗi quà được tính một lần khi kết thúc, theo giá trị mỗi món nhân với số món. Mức quà của trò dựa trên tổng xu: 1–99, 100–499, từ 500 trở lên.

Các trang `?sim=1` chạy riêng và giữ nguyên cơ chế mô phỏng khi phòng LIVE chưa phát hoặc mất kết nối.


Trang **Phát trực tiếp** mở một trò trong khung chơi. Chọn trò mới và bấm **Mở trò đã chọn** để chuyển sang trò đó. Liên kết OBS nằm dưới mục **Dùng làm nguồn trình duyệt trong OBS**. Khi bật giọng tự động, trình duyệt có thể yêu cầu thao tác trên trang để mở âm thanh.

Bạn cũng có thể nhập tên tài khoản ở mục **Cấu hình TikTok LIVE** trên đầu trang danh mục và bấm **Kết nối**. Cấu hình ở đây áp dụng cho các trò đang mở và có hiệu lực đến khi tắt máy chủ. Để tự kết nối khi mở lại, hãy đặt biến môi trường `TIKTOK_USERNAME`.
