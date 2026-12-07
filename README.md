# VN Weather HA

[![Add to Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=khaisilk1910&repository=VN-Weather-HA&category=integration)

Tích hợp thời tiết đa nguồn cho **Home Assistant 2026.11+**, không cần API key, Docker hay máy chủ riêng.

## Tính năng

- **Open-Meteo** làm nguồn chính; **MET Norway** dự phòng khi nguồn chính lỗi; tùy chọn **ECMWF** qua Open-Meteo. Không ghép số liệu từ nhiều nguồn để tạo một bản tin giả.
- Gần **40 sensor**: nhiệt độ, độ ẩm, mưa, gió/giật, áp suất, tầm nhìn, UV, mây, bức xạ, bình minh/hoàng hôn… Trường thiếu dữ liệu hiển thị `unknown`.
- Weather entity và dự báo theo giờ/ngày; cache có đánh dấu dữ liệu cũ, timeout, log, Diagnostics, thiết lập bằng giao diện và múi giờ theo vị trí.
- Thẻ **VN Weather HA** với **6 giao diện không sử dụng ảnh nền**: Liquid Glass, Bento Grid, Dynamic Sky, Obsidian Luxury, Spatial VisionOS, Editorial Swiss. Dữ liệu trực tiếp từ entity thời tiết; dự báo giờ/ngày, biểu đồ SVG, hiển thị ngày tháng, nút thu gọn/mở rộng hình tròn chỉ có mũi tên, thông tin bình minh/hoàng hôn và quỹ đạo mặt trời luôn hiển thị trên cả 6 mẫu kể cả chế độ thu gọn, icon thời tiết SVG lớn và hiệu ứng nhẹ, phân màu nhiệt độ, thanh trượt độ trong suốt nền (0–100%), hiệu ứng CSS theo thời tiết, tiếng Việt/Anh và trình chỉnh sửa trực quan. Không cần thư viện giao diện bên ngoài.
- Không gọi mạng trong bước thiết lập integration; một coordinator phục vụ toàn bộ sensor/weather của một địa điểm.

## Cài đặt qua Marketplace / HACS

1. Nhấn **Add to Marketplace** ở trên, chọn máy Home Assistant, rồi thêm repository nếu chưa có (yêu cầu repository GitHub công khai). Trên Home Assistant 2026.11+, vào **Settings → Marketplace**. Trên bản cũ sử dụng HACS.
2. Cài **VN Weather HA** (loại **Integration**), khởi động lại Home Assistant.
3. Vào **Settings → Devices & services → Add integration → VN Weather HA**; chọn địa điểm và Configure nếu muốn thay đổi mô hình, chu kỳ cập nhật và dự phòng.

Nếu nút không mở được: **Settings → Marketplace → Add from link** và nhập `https://github.com/khaisilk1910/VN-Weather-HA` (Integration).

## Cài đặt thủ công

Giải nén gói **Manual**; chép thư mục `vn_weather_ha` vào `/config/custom_components/`, khởi động lại Home Assistant và thêm integration từ **Settings → Devices & services**.

## Thẻ Lovelace

Trên dashboard chọn **Edit → Add card → VN Weather HA** rồi chọn weather entity. Ví dụ YAML:

```yaml
type: custom:vn-weather-ha-card
entity: weather.my_home
name: My Home
design: liquid-glass       # xem 6 giá trị design bên dưới
background_transparency: 0  # 0 = nền đậm, 100 = nền trong suốt
mode: detailed            # detailed | compact
forecast_type: daily      # hourly | daily
forecast_slots: 7
show_forecast: true
show_date: true
show_source: true
auto_day_night: true
effects: subtle            # off | subtle | full
show_chart: false         # biểu đồ mặc định ở Bento Grid (Spatial luôn có biểu đồ tương tác)
show_design_switch: true    # bật nút đổi giao diện nhanh ngay cạnh nút Thu gọn
```

**Đổi nhanh trên thẻ:** nhấn nút biểu tượng hai thẻ kế bên mũi tên Thu gọn/Mở rộng. Mỗi lần nhấn chuyển Liquid Glass → Bento Grid → Dynamic Sky → Obsidian Luxury → Spatial VisionOS → Editorial Swiss → Liquid Glass mà không cần Edit, giữ nguyên chế độ thu gọn và Bình minh/Hoàng hôn. Lựa chọn được ghi nhớ trên trình duyệt; có thể ẩn nút bằng `show_design_switch: false`.

**Chọn mẫu mặc định:** Edit dashboard → chọn thẻ VN Weather HA → mục **2 · Sáu giao diện hiện đại** → **Kiểu giao diện**. Trong cùng mục, kéo thanh **Độ trong suốt nền thẻ** để xem trước tức thời; 0% giữ nền hiện tại, 100% ẩn nền gradient nhưng giữ nguyên chữ, icon và các ô nội dung. Với YAML, đổi `design` thành `liquid-glass`, `bento-grid`, `dynamic-sky`, `obsidian-luxury`, `spatial-visionos` hoặc `editorial-swiss`. Mẫu Editorial có nút đổi Alabaster/Carbon trực tiếp trên thẻ. Những thiết lập cũ như `theme`, `background_style`, `panel_style` và đường dẫn ảnh vẫn có thể tồn tại trong YAML nhưng không còn được sử dụng; xóa chúng để cấu hình gọn hơn.

**Không dùng ảnh nền:** Giao diện dùng gradient CSS, các ô kính và icon/biểu đồ SVG nội tuyến; mẫu Dynamic Sky tự tạo hiệu ứng mây, mưa, giông, sao bằng CSS; Spatial VisionOS dùng aurora CSS và phản chiếu theo chuột. Dữ liệu mẫu HTML đã được thay hoàn toàn bằng dữ liệu thực từ Home Assistant. Bộ ba Luxury mô phỏng bố cục của file HTML tham chiếu nhưng dùng CSS/SVG nội tuyến, không phụ thuộc Tailwind CDN hay Google Fonts.


**Storage mode:** resource được đăng ký tự động; sau lần cài/cập nhật đầu tiên hãy tải lại trang dashboard. **YAML resources:** thêm thủ công và thay `0.4.5` theo phiên bản cài đặt:

```yaml
lovelace:
  resource_mode: yaml
  resources:
    - url: /vn_weather_ha/vn-weather-ha-card.js?v=0.4.5
      type: module
```

## Nhật ký, nguồn dữ liệu, giấy phép

```yaml
logger:
  logs:
    custom_components.vn_weather_ha: debug
```

Tải Diagnostics trong trang integration khi gặp lỗi; tọa độ địa điểm không được ghi vào Diagnostics. **Open-Meteo Free API** chỉ miễn phí cho mục đích phi thương mại, có hạn mức sử dụng. **Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)**; dữ liệu từ MET Norway cũng phải ghi công theo điều khoản. Không sử dụng dự báo này làm nguồn cảnh báo an toàn duy nhất. **Chưa tích hợp API cảnh báo KTTV Việt Nam**.

**Mã nguồn:** [MIT](LICENSE) · **Báo lỗi:** [GitHub Issues](https://github.com/khaisilk1910/VN-Weather-HA/issues) · **Phát hành:** Actions → *Publish VN Weather HA release* → nhập phiên bản `X.Y.Z`; workflow cập nhật `manifest.json` và `const.py` **trước khi tạo tag/release**. Không tạo release thủ công bằng GitHub UI để tránh lệch phiên bản giữa tag và manifest.
