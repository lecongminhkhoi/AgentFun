# AgentFun (bản thử 0.8)

Trợ lý giọng nói dùng Gemini Live, khuôn mặt hoạt hình cho màn hình sau Xiaomi 18 Pro.

## Thử trên máy Mac

Mở Terminal tại thư mục dự án:

```bash
python3 -m http.server 8931 --bind 127.0.0.1 --directory web
```

Rồi mở <http://localhost:8931> bằng Chrome hoặc Safari.

1. Lấy API key miễn phí tại <https://aistudio.google.com/apikey> (trong ứng dụng có mục **Cách lấy API key**; người dùng phải từ 18 tuổi).
2. Dán key vào ô **Gemini**, bấm **Lưu**.
3. Bấm **Bắt đầu nói**, cho phép micro, rồi nói tiếng Việt.

Trên trình duyệt, key được lưu không mã hoá trong dữ liệu trang. Bấm **Xoá** khi thử xong.
Gói miễn phí: Google dùng nội dung trò chuyện để cải thiện sản phẩm.

## Ngôn ngữ

Mục **Ngôn ngữ** có Tiếng Việt, English và 中文. Lần đầu mở, ứng dụng theo ngôn ngữ hệ thống của máy (ngôn ngữ lạ thì dùng
tiếng Anh). Đổi ngôn ngữ cũng đổi ngôn ngữ trợ lý trả lời mặc định. Chữ nằm ở `web/i18n.js` và
`android/src/vn/rearpet/assistant/Strings.java`; muốn thêm ngôn ngữ thì thêm một cột ở hai tệp này.

## Giao diện

Chọn trong mục **Giao diện**: Mắt cổ điển, Mắt sọc xanh, LED vòng tròn (hai nửa vòng úp vào nhau) và
Ngưu Lai 3D (mấp máy mồm theo tiếng, giơ tay). Mã nằm ở `web/themes.js` và `web/ox3d.js`.
Nhân vật 3D tốn pin hơn các giao diện mắt. Hình dáng mô phỏng một nhân vật hoạt hình có sẵn; hãy cân nhắc
bản quyền trước khi phát hành rộng.

## Đóng gói và cài lên điện thoại

Công cụ đã nằm trong thư mục `tools/` (JDK 21, Android 37.2, build-tools 37). File tạo ra: `android/out/AgentFun.apk`.

```bash
./android/build.sh
```

Bật *Gỡ lỗi USB* và *Cài đặt qua USB* trên điện thoại, cắm cáp, rồi:

```bash
tools/platform-tools/adb install -r android/out/AgentFun.apk
```

Mở ứng dụng, cấp quyền micro, bấm **Đưa ra màn hình sau**. Chạm vào mắt ở mặt sau:
khi chưa có API key là thử micro, khi đã có key là bắt đầu hoặc dừng trò chuyện.

Mặc định màn hình trước bị che đen khi đưa trợ lý ra mặt sau; **chạm hai lần** để bật lại (có thể bỏ chọn
trong ứng dụng). Đây là lớp phủ đen ở độ sáng thấp nhất, máy vẫn thức, không phải tắt nguồn tấm nền.

Nếu mặt sau không hiện gì, thử mở bằng quyền shell (thay `1` bằng số màn hình ứng dụng báo):

```bash
tools/platform-tools/adb shell am start --display 1 -n vn.rearpet.assistant/.RearActivity
```

## Đã chạy được trên máy thật

Xiaomi 18 Pro, HyperOS OS4.0.7.0.XFREUXM (Android 17): mở lên màn hình sau không cần root hay Shizuku,
chạm được, thu được micro, và vẫn mở khi màn hình chính về Home. Gemini trả lời ở mặt sau.
Chế độ che đen (0.3) hạ độ sáng màn hình trước gần mức thấp nhất, mặt sau không đổi.

**Tắt trợ lý ở mặt sau:** bấm nút tròn ở góc trên bên phải, hoặc nhấn giữ vào mắt khoảng 1 giây.

**Cách tắt hẳn màn hình trước:** khi trợ lý đang ở mặt sau, bấm nút nguồn. Hai màn hình tắt, sau chưa đến một
giây mặt sau tự sáng lại, còn màn hình trước tắt và máy khoá. Chạm, micro và tiếng trả lời vẫn hoạt động.

Lệnh `adb shell cmd display power-off 0` tắt hẳn tấm nền trước trong khi mặt sau vẫn chạy (mới thử khoảng
1 giây; bật lại bằng `cmd display power-reset 0`). Ứng dụng chưa dùng lệnh này vì cần quyền shell.

## Chưa kiểm chứng

- Sau khi bấm nút nguồn: dùng lâu, mở khoá lại, và bỏ máy vào túi.
- Trò chuyện dài, mức tốn pin và giới hạn lượt của gói miễn phí.
- Cách mở màn hình sau (`miui.rear.policy`) không phải tài liệu chính thức; bản cập nhật HyperOS có thể làm hỏng.
- Trò chuyện khi màn hình chính đã chuyển sang ứng dụng khác.
- Vùng tránh camera của 18 Pro: chỉnh bằng thanh trượt trong ứng dụng.
- HyperOS có thể làm tối màn hình sau hoặc đưa đồng hồ hệ thống đè lên.
