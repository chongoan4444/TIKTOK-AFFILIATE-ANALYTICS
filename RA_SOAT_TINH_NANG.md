# Rà soát các lớp khóa tính năng

Đây là kết quả rà soát các luồng chính, không phải kết luận rằng mọi chức năng đều hoạt động trên TikTok hiện tại. Một số tệp trong bản phân phối được rút gọn; không có máy chủ Pro hoặc bộ kiểm thử trình duyệt trong repo.

## Các luồng cục bộ đã điều chỉnh

- Theo dõi kênh, video, sản phẩm: `tpt-tracking.js` và các thông điệp `TPT_TRACK_*` trong `affiliate-worker.js`. Vẫn yêu cầu đồng ý lưu dữ liệu, không ghi trong cửa sổ ẩn danh và tôn trọng cài đặt đọc mạng. Phần so sánh các snapshot kênh đã lưu trong Affiliate Hub được hiển thị không cần Pro; các chỉ số biến động do máy chủ tính vẫn yêu cầu Pro.
- Nút theo dõi trên phần tóm tắt kênh: `tpt-channel-summary.js`. Phần thống kê tóm tắt có thể vẫn yêu cầu Pro vì dữ liệu phân tích đến từ máy chủ.
- Danh sách video đã theo dõi, thêm URL và tăng trưởng tính từ snapshot đã lưu: `tpt-watch-videos.js`. Nhãn video nổi bật do máy chủ tính chỉ hoạt động khi máy chủ cấp quyền.
- Danh sách quét kênh: `creator-batch-worker.js` cho phép tối đa 50 kênh/danh sách, giữ logic dừng khi bị từ chối/xác minh.
- Tổng hợp sản phẩm từ các video đã tải và xuất CSV: `tpt-grid-products.js` và `tpt-grid-analytics.js`; các chỉ số VIP không có dữ liệu hiển thị dấu gạch ngang.
- Chọn video và các thao tác tải video/âm thanh, lưu thư viện theo lô: `tpt-grid-analytics.js` và `tpt-card-actions.js`. Giới hạn mỗi lượt và cơ chế dừng khi bị từ chối vẫn giữ nguyên.

## Còn phụ thuộc máy chủ hoặc cần làm tiếp

- Phân tích grid, kênh, insights, niche, thay đổi và điểm chất lượng: `pro-worker.js` gọi `/v1/metrics/*` sau `requirePro()`. Không thể có kết quả chính xác của dịch vụ gốc chỉ bằng cách hiện giao diện.
- Tra cứu và kiểm tra dữ liệu sản phẩm, sản phẩm nóng: `pro-worker.js` gọi `/v1/products/*` hoặc `/v1/research/products`. Chưa có nguồn thay thế tương đương trong repo.
- Phân tích AI, tư vấn và một số cấu hình: phụ thuộc xác thực và cấu hình do máy chủ cấp, hoặc các dịch vụ AI bên ngoài. Không được giả lập kết quả.
- Bảng công cụ sản phẩm `tpt-product-tools.js` đã tách phần theo dõi, tính hoa hồng và thông tin đọc từ trang để dùng cục bộ. Số liệu và đánh giá sản phẩm cần máy chủ vẫn yêu cầu quyền.
- Các màn hình `tpt-grid-insights.js`, `tpt-grid-products.js`, `tpt-search-insights.js`, `tpt-card-stats.js`, `tpt-hot-products.js`, `tpt-koc-finder.js`, `tpt-live-pin.js` và một số phần của Affiliate Hub vẫn có lớp giao diện Pro; không suy ra rằng mọi dữ liệu đằng sau chúng có sẵn cục bộ.
- Xác thực, gói và chữ ký cấu hình trong `pro-worker.js` / `pro-keys.js` vẫn giữ nguyên. Một số cảnh báo nâng cấp Pro có thể còn xuất hiện trong giao diện dùng chung.

## Kiểm thử

Chạy `node --test tests/*.test.js`. Các kiểm thử dùng mock, chưa thay thế việc cài extension và thử trên trình duyệt cùng tài khoản TikTok thực tế. Việc nâng giới hạn danh sách không bảo đảm TikTok cho phép quét và không vô hiệu hóa giới hạn, xác minh hoặc từ chối của TikTok.
