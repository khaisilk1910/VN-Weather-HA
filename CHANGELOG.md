## 0.4.5 — Thêm 3 mẫu Luxury, nâng tổng lên 6 mẫu

- Tích hợp Obsidian Luxury (matte black / champagne gold, đồng hồ bán nguyệt, dự báo thanh nhiệt), Spatial VisionOS (frosted aurora, floating capsules, biểu đồ SVG có thể chọn điểm), và Editorial Swiss (Alabaster/Carbon, dot-matrix, dự báo cột), theo HTML demo do người dùng cung cấp.
- Toàn bộ mẫu mới dùng dữ liệu thực từ Home Assistant, không sao chép số liệu giả hoặc tải hình ảnh / font / thư viện từ mạng.
- Nút chuyển nhanh một chạm chạy tuần tự cả 6 mẫu và nhớ lựa chọn, giữ trạng thái thu gọn; nút thu gọn chỉ có mũi tên.
- Bình minh/hoàng hôn luôn hiển thị cả khi thu gọn (Obsidian và Editorial có timeline tối giản; Spatial giữ quỹ đạo SVG).
- Giữ thanh chỉnh độ trong suốt 0–100%, màu riêng cho Cảm nhận / Cao nhất / Thấp nhất, hiệu ứng icon có thể giảm/tắt, dự báo giờ/ngày và nút chuyển vật liệu Editorial.

## 0.4.4 — Đổi nhanh giao diện bằng một lần nhấn

- Thêm nút tròn 38px cạnh mũi tên Thu gọn/Mở rộng. Mỗi lần nhấn chuyển Liquid Glass → Bento Grid → Dynamic Sky → Liquid Glass; không cần Edit.
- Giữ chế độ thu gọn, dữ liệu thực, dự báo và quỹ đạo Bình minh/Hoàng hôn luôn hiển thị ở cả 3 giao diện.
- Ghi nhớ kiểu giao diện đã chọn trong trình duyệt (localStorage), không tự thay đổi YAML. Khi Edit thẻ đổi kiểu, ưu tiên lựa chọn mới từ Edit.
- Có thể ẩn bằng `show_design_switch: false`; hỗ trợ nhãn đọc màn hình, hover, bàn phím; không thêm ảnh hay thư viện ngoài.

## 0.4.3 — Bình minh / hoàng hôn luôn hiển thị

- Đưa khối quỹ đạo mặt trời, thời gian bình minh và hoàng hôn ra ngoài phần chi tiết có thể thu gọn ở cả Liquid Glass, Bento Grid và Dynamic Sky.
- Giữ duy nhất một khối ánh sáng ban ngày trên mỗi thẻ, tránh trùng lặp với các thông số chi tiết cũ.
- Giữ đường quỹ đạo SVG, biểu tượng mặt trời và thanh thời gian còn lại; trường hợp nguồn chưa có giờ mặt trời hiển thị dấu gạch ngang thay vì tự dựng giờ giả.
- Bổ sung kiểm thử 3 mẫu × 2 trạng thái và trường hợp thiếu dữ liệu.

## 0.4.2 — Nút thu gọn/mở rộng tối giản

- Bỏ chữ Mở rộng / Thu gọn, chỉ để lại mũi tên SVG trong nút tròn kính mờ 38px ở cả 3 giao diện.
- Giữ mũi tên xoay theo trạng thái, hiệu ứng hover/nhấn, nhãn trợ năng aria-label và trạng thái aria-expanded.

## 0.4.1 — 3 giao diện: icon, tương phản nhiệt và độ trong suốt

- Thiết kế lại nút Mở rộng / Thu gọn dạng viên nang kính mờ, viền gradient nhẹ, SVG chevron xoay và hiệu ứng hover mượt.
- Tăng kích thước icon thời tiết chính trên 3 giao diện; tăng độ nổi khối, glow và chuyển động riêng của mặt trời/mây/mưa/sấm; tôn trọng reduced-motion, effects: off và tạm dừng ngoài viewport.
- Hiển thị Cảm nhận (tím nhạt), Cao nhất (vàng cam) và Thấp nhất (xanh cyan) bằng 3 nhãn tách biệt để dễ đọc trên mọi màn hình.
- Thêm thanh trượt `background_transparency: 0..100` (bước 5) trong trình chỉnh sửa thẻ, xem trước trực tiếp; chỉ thay nền gradient và hiệu ứng nền Dynamic Sky, không làm mờ nội dung.
- Bổ sung kiểm thử smoke và Chromium cho các chức năng mới; giữ nguyên weather entities, forecast subscriptions và cấu hình cũ (mặc định 0%).

## 0.4.0 — 3 image-free weather designs

- Rebuild Lovelace card from the three supplied HTML mockups: Liquid Glass, Bento Grid, Dynamic Sky.
- Remove all 21 landscape WebP assets, local photo paths, old background and panel preset selectors.
- Use live Home Assistant weather attributes and hourly/daily forecast subscriptions instead of demo fixture values.
- Add location/date display, solar arc, UV dial, temperature range bars, a Bento SVG forecast chart and weather-driven CSS effects.
- Keep the existing custom card tag, event handlers, compact mode, weather info and legacy config compatibility.
- Offer `design` selection through YAML and the visual editor.
- No CDN, external CSS, image downloads or remote JavaScript dependencies.

# Changelog

## 0.2.0 — 2026-11-06
- Thẻ Lovelace VN Weather HA tự xây dựng theo MIT: detailed/compact, dự báo giờ/ngày, editor, nguồn/cache, tiếng Việt/Anh và accessibility.
- Auto-register static module và resource Lovelace storage; hỗ trợ cấu hình resource YAML thủ công và cache-busting theo phiên bản.
- Thêm icon riêng trong `brand/`, README/Marketplace badge, .gitignore, workflow GitHub release và sửa đường dẫn repository.
- Bổ sung sunrise/sunset/high/low/time_zone vào thuộc tính weather để hiển thị trên thẻ.

## 0.1.0 — 2026-11-06
- Open-Meteo, MET Norway fallback, weather/sensors, config flow, cache và Diagnostics.
