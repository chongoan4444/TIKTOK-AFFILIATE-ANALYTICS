# Rà soát các lớp khóa tính năng

Đây là kết quả rà soát các luồng chính, không phải kết luận rằng mọi chức năng đều hoạt động trên TikTok hiện tại. Một số tệp trong bản phân phối được rút gọn; không có máy chủ Pro hoặc bộ kiểm thử trình duyệt trong repo.

## Các luồng cục bộ đã điều chỉnh

- Theo dõi kênh, video, sản phẩm: `tpt-tracking.js` và các thông điệp `TPT_TRACK_*` trong `affiliate-worker.js`. Vẫn yêu cầu đồng ý lưu dữ liệu, không ghi trong cửa sổ ẩn danh và tôn trọng cài đặt đọc mạng. Phần so sánh các snapshot kênh đã lưu trong Affiliate Hub được hiển thị không cần Pro; chênh lệch followers có thể tính từ snapshot đã lưu; các chỉ số khác do máy chủ tính vẫn yêu cầu Pro.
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
- Các màn hình `tpt-search-insights.js`, `tpt-card-stats.js`, `tpt-hot-products.js`, `tpt-koc-finder.js`, `tpt-live-pin.js` và một số phần của Affiliate Hub vẫn có lớp giao diện Pro; không suy ra rằng mọi dữ liệu đằng sau chúng có sẵn cục bộ.
- Xác thực, gói và chữ ký cấu hình trong `pro-worker.js` / `pro-keys.js` vẫn giữ nguyên. Một số cảnh báo nâng cấp Pro có thể còn xuất hiện trong giao diện dùng chung.

## Kiểm thử

Chạy `node --test tests/*.test.js`. Các kiểm thử dùng mock, chưa thay thế việc cài extension và thử trên trình duyệt cùng tài khoản TikTok thực tế. Việc nâng giới hạn danh sách không bảo đảm TikTok cho phép quét và không vô hiệu hóa giới hạn, xác minh hoặc từ chối của TikTok.

### Phân tích video cục bộ (bước triển khai thay thế)
- Ba tab thời điểm đăng, hashtag/âm thanh và lượt xem theo lần đăng có thể dùng video đã tải khi không có Pro; tab Pro vẫn sử dụng dịch vụ gốc. Giao diện ghi rõ đây là phân tích cục bộ.
- Thời điểm tính theo múi giờ thiết bị, dùng trung vị lượt xem; ô và nhóm hashtag/âm thanh cần ít nhất 3 video hợp lệ, bỏ video ghim. Tỷ lệ so sánh với trung vị của toàn bộ video hợp lệ, không chứng minh quan hệ nhân quả. Không tự tạo khuyến nghị giờ vàng.
- Đây chưa phải thay thế toàn bộ dịch vụ: sản phẩm win hôm nay, dữ liệu thị trường và những chức năng phụ thuộc cơ sở dữ liệu/API từ xa vẫn chưa có nguồn dữ liệu tương đương. Chưa kiểm thử trong Chrome thật; các bài test dùng môi trường mô phỏng.

### Khám phá sản phẩm từ dữ liệu đã quét
- Trong Affiliate Hub → Sản phẩm → mục sản phẩm nóng, người không có Pro thấy danh sách sản phẩm xuất hiện trong video TikTok đăng 7 ngày gần đây của tối đa 200 lượt quét đã lưu. Sắp xếp theo số video duy nhất rồi tổng lượt xem video có số liệu; có chỉ rõ số video thiếu lượt xem.
- Đây không phải bảng sản phẩm win toàn thị trường: không biết doanh số, đơn hàng, lợi nhuận hoặc sản phẩm đang tăng hôm nay nếu không có dữ liệu tương ứng. Phần sản phẩm win gốc ở những vị trí khác và dữ liệu API khác chưa được thay thế.
- Nguồn là các tác vụ quét đã lưu, không tự quét TikTok và không vượt cơ chế xác minh. Chưa kiểm thử đầu cuối với trình duyệt và dữ liệu TikTok thực tế.

### Kênh của tôi
- Cho phép chọn một kênh đã theo dõi, xem các snapshot sẵn có và lưu mục tiêu cục bộ mà không yêu cầu Pro. Tính năng dùng lưu trữ advisor hiện có; các ràng buộc liên kết và giới hạn của worker vẫn giữ nguyên.
- Khi không có Pro, chênh lệch followers được tính từ hai snapshot hợp lệ; không gọi API biến động và chỉ số thiếu vẫn hiển thị `—`. Bài test giao diện dùng DOM và worker giả lập, chưa chứng minh luồng lưu trong Chrome thật.

### Kiểm tra trình duyệt bổ sung
Đã thử các component phân tích grid, sản phẩm đã quét và chọn/lưu mục tiêu kênh trong Chromium headless với DOM thật, dữ liệu và cổng lưu giả lập; không có yêu cầu Pro trong các kịch bản đó. Chromium headless tại môi trường này không nạp được extension/service worker, vì vậy đây không phải kiểm thử extension đầu cuối hay xác minh trên TikTok thật.

### Biến động người theo dõi cục bộ
- Danh sách kênh và Kênh của tôi có thể tính chênh lệch followers từ hai snapshot đã lưu, kể cả số giảm; giữ dấu xấp xỉ nếu một trong hai snapshot không chính xác. Có thể sắp xếp và xuất chênh lệch này ra CSV mà không gọi máy chủ Pro.
- Không có hai snapshot hợp lệ thì để trống. Đây là thay đổi giữa hai lần ghi nhận, không phải tốc độ tăng trực tiếp hay tổng số người theo dõi mới.

### Lịch sử sản phẩm cục bộ
- Danh sách sản phẩm theo dõi hiển thị thay đổi số đã bán và giá giữa hai snapshot hợp lệ, khoảng ước tính lượt bán mỗi ngày và ước tính hoa hồng tối đa từ thông tin được lưu; có trong CSV mà không yêu cầu API Pro.
- Phép tính chỉ dựa vào số hiển thị công khai ghi nhận tại các thời điểm đã lưu; số làm tròn được thể hiện dưới dạng khoảng. Số bán và hoa hồng ước tính là tổng tiềm năng của sản phẩm, không phải doanh số hoặc thu nhập thực tế của người dùng. Tốc độ cần hai lần ghi cách nhau ít nhất 24 giờ.
- Đã kiểm tra component với DOM Chromium headless và dữ liệu giả lập; chưa thử toàn bộ extension trên TikTok thật.
