# Cài bản extension để thử

1. Tải toàn bộ repository từ nhánh `arena/25ab1070-tiktok-affiliate-analytics` và giải nén.
2. Mở `chrome://extensions`, bật **Chế độ dành cho nhà phát triển**.
3. Chọn **Tải tiện ích đã giải nén** và chọn chính thư mục `extension-moi` (thư mục có `manifest.json`).
4. Mở TikTok, quét kênh/video rồi vào Affiliate Hub để thử dữ liệu cục bộ.

Đây là bản sao mã extension trong repository tại thời điểm tạo thư mục, không phải ứng dụng độc lập được viết lại từ đầu. Thư mục giữ nguyên `key` trong manifest của bản gốc, nên Chrome có thể nhận cùng ID với bản cũ; không giả định rằng hai bản chạy độc lập hoặc có dữ liệu tách biệt. Hãy sao lưu dữ liệu theo dõi trước khi thay thế/gỡ bản đang dùng.

Phân tích và sản phẩm trong bản cục bộ chỉ dựa trên dữ liệu đã tải hoặc đã lưu. Không có bảng sản phẩm win toàn thị trường hay AI tương đương máy chủ Pro. Các bài kiểm thử tự động dùng dữ liệu giả lập; chưa kiểm thử toàn bộ extension với tài khoản TikTok thực tế. Bản sao này giữ lại các thông báo về quyền và điều khoản trong `LICENSE` và `PROPRIETARY_NOTICE.txt`.
