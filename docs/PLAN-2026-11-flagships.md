# Kế hoạch tái cấu trúc USAC SimLab: từ 25 module mỏng sang 4 lab chuyên sâu

*Ngày lập: 23/11/2026 · Trạng thái: đề xuất, chờ chủ dự án duyệt*

## 1. Hiện trạng (đã kiểm tra trong repo)

| Chỉ số | Giá trị |
| --- | --- |
| Module đang chạy | 20 (thêm 5 module F4–F8 đang ẩn bằng `SHOW_F4_F8 = false`) |
| Module "roadmap" chưa làm | B5, C3, C5, D4, D7, E2, E3 |
| Kích thước mỗi module UI | 270–650 dòng (`index.tsx` + `content.ts`); riêng E1 ≈ 1 280 dòng |
| Lõi vật lý `sim-core` | ≈ 10 000 dòng, 27 file test, 19 báo cáo kiểm chứng trong `docs/validation/` |
| Kiến trúc | Một SPA Vite duy nhất (`apps/web`), một `SimLayout` chung, hash routing |
| Tiền lệ tách app | A1 đã trỏ ra app riêng `astrosphere.clbtvusac.com` qua `href` |

**Chẩn đoán.** Mỗi module đi qua cùng một khuôn (bài học + Model Card + một khung nhìn + vài thanh trượt), nên cả hệ thống rộng nhưng đều nông như nhau. Nền vật lý và kiểm chứng tốt hơn phần trải nghiệm. Chỉ E1 được đầu tư sâu (VSOP87, 17 vệ tinh, xoay IAU, bóng thực kiểu Celestia), và đó cũng là module có bản sắc rõ nhất. Một SPA chung khiến mọi module phải theo cùng bố cục, cùng chu kỳ phát hành và cùng ngân sách bundle, nên không module nào có không gian để lớn.

**Kết luận.** Ngừng mở rộng theo bề ngang. Chọn vài lab có giá trị khoa học và giáo dục cao nhất, tách mỗi lab thành app riêng với lộ trình, người dùng mục tiêu và giao diện riêng. Các module còn lại giữ nguyên ở dạng "lite".

## 2. Tiêu chí chọn lab chuyên sâu

Mỗi ứng viên được chấm theo năm câu hỏi:

1. **Khác biệt:** có thứ gì chưa có bản web miễn phí tốt bằng không (đặc biệt bằng tiếng Việt)?
2. **Nền sẵn có:** `sim-core` đã có bao nhiêu phần đã kiểm chứng?
3. **Độ sâu tự nhiên:** chủ đề có đủ chỗ cho ba cấp Explorer / Student / Advanced không, hay chỉ là một công thức?
4. **Gộp được:** có gom được nhiều module mỏng hiện tại thành một lab mạch lạc không?
5. **Rủi ro:** độ khó vật lý, nhu cầu chuyên gia rà soát, giấy phép.

| Ứng viên | Khác biệt | Nền sẵn có | Độ sâu | Gộp | Rủi ro | Quyết định |
| --- | --- | --- | --- | --- | --- | --- |
| Hệ Mặt Trời (E1 + A3 + F3) | Cao: hiếm bản web chính xác cỡ VSOP87 kèm tiếng Việt | Rất cao | Cao | 3 module | Thấp | **Lab 1** |
| Quỹ đạo & thiết kế nhiệm vụ (B1–B5) | Cao | Cao (Kepler, Lambert, CR3BP, N-body, cửa sổ phóng) | Rất cao | 4–5 module | Thấp–vừa | **Lab 2** |
| Hố đen (D2 + D3 + D4 + D6) | Rất cao | Vừa (Schwarzschild xong, Kerr chưa có) | Rất cao | 4 module | Cao: cần chuyên gia GR | **Lab 3** |
| Tương đối hẹp (C1–C5) | Vừa–cao | Vừa (Lorentz, quang sai) | Vừa | 4–5 module | Thấp | **Lab 4**, làm sau |
| Mạng lưới vũ trụ (F4–F8) | Rất cao | Cao | Cao | 5 module | **Chặn**: chưa có quyền công bố | Đóng băng cho tới khi có quyền |
| A4, A5, A6, D1, D5, D8, F1, F2 | Thấp–vừa | Đủ dùng | Thấp–vừa | — | — | Giữ dạng lite |

## 3. Bốn lab chuyên sâu

Mỗi lab là một sản phẩm riêng: có tên, người dùng chính, tác vụ chính và tiêu chí thành công. Không phải một "module to hơn".

### Lab 1 · Orrery: Hệ Mặt Trời theo thời gian thực

- **Gộp:** E1, A3 (pha Mặt Trăng, nhật/nguyệt thực), F3 (thời gian ánh sáng).
- **Người dùng chính:** học sinh, giáo viên THPT, câu lạc bộ thiên văn.
- **Tác vụ chính:** "Hôm nay / vào ngày X, các thiên thể ở đâu, nhìn từ đâu thấy gì, khi nào có sự kiện?"
- **Hướng phát triển sâu:**
  1. Bộ chọn thời gian chuẩn: UTC / TT / giờ địa phương, có nhãn thang thời gian rõ ràng; tua nhanh có ghi tốc độ.
  2. Lịch sự kiện tính thật: nhật/nguyệt thực, giao hội, xung đối, góc ly giác cực đại, kèm giờ và vùng nhìn thấy.
  3. Camera "đứng trên thiên thể": nhìn từ bề mặt Trái Đất (nối sang AstroSphere), từ Mặt Trăng, từ một vệ tinh.
  4. Thêm thiên thể nhỏ: hành tinh lùn, sao chổi và tiểu hành tinh từ phần tử quỹ đạo JPL SBDB; hiển thị cả sai số phần tử.
  5. Kiểm chứng định kỳ với JPL Horizons (đã có khung `docs/validation/E1-*.json`), công bố sai số trên Model Card.
- **Thành công khi:** giáo viên dựng được bài "nhật thực toàn phần kế tiếp ở Việt Nam" trong ≤ 3 thao tác và chia sẻ bằng một link; sai số vị trí hành tinh được hiển thị so với Horizons.

### Lab 2 · Mission: Quỹ đạo và thiết kế nhiệm vụ

- **Gộp:** B1, B2, B3, B4 và B5 (J2, chưa làm). D2 chỉ liên kết sang Lab 3.
- **Người dùng chính:** sinh viên kỹ thuật hàng không vũ trụ / vật lý năm đầu, học sinh chuyên.
- **Tác vụ chính:** "Thiết kế một chuyến bay: từ quỹ đạo đỗ quanh Trái Đất tới Sao Hoả hoặc điểm L2, tính Δv, chọn ngày phóng."
- **Hướng phát triển sâu:**
  1. Luồng nhiệm vụ nhiều chặng: quỹ đạo đỗ → đốt máy → chặng chuyển → bắt giữ. Mỗi chặng là một mục trong danh sách, sửa được, có Δv cộng dồn.
  2. Biểu đồ porkchop từ bộ giải Lambert sẵn có, kết hợp vị trí hành tinh thật (dùng chung ephemeris với Lab 1).
  3. Chuyển từ hai vật sang CR3BP và N-body ngay trong cùng nhiệm vụ để thấy lúc nào xấp xỉ conic hỏng.
  4. Nhiễu loạn J2: tiến động nút, quỹ đạo đồng bộ Mặt Trời, so với vệ tinh thật (phần tử TLE công khai).
  5. Cấp Advanced: chọn bộ tích phân, dung sai, xuất CSV, theo dõi năng lượng và hằng số Jacobi.
- **Thành công khi:** người học dựng lại được bài toán Hohmann Trái Đất–Sao Hoả và thấy Δv lệch bao nhiêu so với số liệu nhiệm vụ đã công bố (giá trị tham chiếu phải có nguồn, `TODO: cần xác minh` nhiệm vụ cụ thể).

### Lab 3 · Horizon: Hố đen

- **Gộp:** D2 (geodesic), D3 (Schwarzschild), D4 (Kerr, chưa làm), D6 (đĩa bồi tụ, chưa có trong registry).
- **Người dùng chính:** sinh viên vật lý, giảng viên, người yêu khoa học muốn "nhìn đúng" chứ không phải ảnh phim.
- **Tác vụ chính:** "Thay khối lượng, spin, góc nhìn thì ảnh hố đen và quỹ đạo quanh nó thay đổi thế nào, và vì sao?"
- **Hướng phát triển sâu:**
  1. Bộ tích phân geodesic Kerr float64 trong `sim-core` làm nguồn sự thật; shader GPU chỉ để vẽ và phải được đối chiếu với nó (quy tắc AGENTS §1).
  2. Ảnh hố đen với spin a, góc nghiêng, đĩa mỏng; đối chiếu kích thước bóng với nghiệm giải tích và với số liệu EHT M87\* đã công bố.
  3. Hai khung nhìn đồng bộ: người quan sát ở xa và người rơi, mỗi đồng hồ ghi rõ loại thời gian.
  4. Thế hiệu dụng, ISCO theo spin, ergosphere, kéo hệ quy chiếu.
  5. Mọi minh hoạ kiểu "tấm cao su" (D9) bắt buộc gắn nhãn Mức C.
- **Rủi ro:** cao nhất trong bốn lab. Cần một chuyên gia GR rà soát trước khi công bố Kerr. Lab này đi sau Lab 1 và 2.
- **Thành công khi:** bán kính bóng, ISCO và tần số photon ring khớp nghiệm giải tích trong dung sai đã công bố trên Model Card; chuyên gia ký duyệt.

### Lab 4 · Lightspeed: Tương đối hẹp (giai đoạn sau)

- **Gộp:** C1, C2, C3, C4, C5.
- **Ý tưởng trung tâm:** một "chuyến bay" duy nhất được xem đồng thời qua ba lăng kính: biểu đồ Minkowski, đồng hồ của hai người quan sát và cảnh thật nhìn từ khoang lái (quang sai, Doppler, Terrell–Penrose).
- Chưa đầu tư trước khi Lab 1 và 2 đạt tiêu chí thành công.

### Các module lite

A4, A5, A6, D1, D5, D8, F1, F2 vẫn ở `apps/web` với khuôn hiện tại. Chính sách: chỉ sửa lỗi, cập nhật dữ liệu và kiểm chứng; không thêm tính năng lớn. Khi một lab chuyên sâu cần nội dung của chúng (ví dụ Lab 3 cần D5 thấu kính), lab đó liên kết sang, không chép code.

## 4. Kiến trúc mục tiêu

```
packages/
  sim-core/        lõi vật lý dùng chung, float64, có phiên bản (semver), giữ nguyên quy tắc hiện tại
  ui-kit/          tách từ apps/web: i18n, useParam, Controls, Tex, ModelCardDialog, FidelityBadge, token màu
  ephemeris-data/  (tuỳ chọn) dữ liệu VSOP87, IAU, vệ tinh tách khỏi sim-core để app nào cần mới tải
apps/
  portal/          apps/web hiện tại đổi tên: trang chủ, danh mục, About, các module lite
  orrery/          Lab 1
  mission/         Lab 2
  horizon/         Lab 3
  lightspeed/      Lab 4 (sau)
```

**Nguyên tắc:**

- Vật lý vẫn chỉ ở `sim-core`. Các app không cài công thức (giữ AGENTS §2).
- `ui-kit` chỉ chứa thứ **thực sự lặp lại**: i18n, tham số URL, Model Card, nhãn độ trung thực, control cơ bản. `SimLayout` **không** đưa vào ui-kit. Mỗi lab tự thiết kế bố cục theo tác vụ của nó; đó chính là lý do tách app.
- Mỗi app có `docs/BRIEF.md`, `ROADMAP.md`, bộ test và báo cáo kiểm chứng riêng.
- Triển khai: mỗi app build vào một thư mục con của cùng site Pages (`/orrery/`, `/mission/`, …). Cấu hình Vite đã dùng `base: './'` nên chạy được ở thư mục con. Portal trỏ sang bằng trường `href` sẵn có (giống A1 → AstroSphere).
- CI: chạy test `sim-core` cho mọi thay đổi; build từng app theo đường dẫn thay đổi.
- Link chia sẻ cũ (`#/e1?...`, `#/b1?...`) phải chuyển hướng sang lab mới và giữ nguyên tham số. Đây là yêu cầu bắt buộc vì giáo viên có thể đã gửi link.

## 5. Lộ trình

| Giai đoạn | Nội dung | Điều kiện xong |
| --- | --- | --- |
| **0 · Tách nền (1–2 tuần)** | Tạo `packages/ui-kit`, đổi `apps/web` thành `apps/portal`, CI build nhiều app, cơ chế chuyển hướng link cũ | Portal chạy y như cũ, mọi test xanh, link cũ vẫn mở đúng trạng thái |
| **1 · Orrery v1 (3–4 tuần)** | Chuyển E1 sang `apps/orrery`, gộp A3 và F3, bộ chọn thời gian, lịch sự kiện | Đạt tiêu chí thành công Lab 1 |
| **2 · Mission v1 (4–5 tuần)** | Chuyển B1–B4 sang `apps/mission`, luồng nhiệm vụ nhiều chặng, porkchop, thêm J2 | Đạt tiêu chí thành công Lab 2 |
| **3 · Horizon v1 (6+ tuần)** | Kerr trong `sim-core` kèm test, chuyển D2/D3, thêm Kerr và đĩa | Chuyên gia GR duyệt |
| **4 · Lightspeed** | Bắt đầu khi Lab 1 và 2 ổn định | — |

Lab 1 đi trước vì nền gần như đã xong, rủi ro thấp và kiểm chứng đơn giản nhất cho kiến trúc tách app.

## 6. Quyết định cần chủ dự án chốt

1. **Danh sách bốn lab và thứ tự** (đặc biệt: Orrery trước Mission?).
2. **Tên lab** (Orrery / Mission / Horizon / Lightspeed chỉ là tên làm việc; cần cả tên tiếng Việt).
3. **Monorepo hay repo riêng.** Đề xuất: giữ monorepo vì `sim-core` dùng chung và đang thay đổi nhanh; chỉ tách repo khi một lab có nhóm phát triển riêng.
4. **A1 / AstroSphere:** sáp nhập vào Orrery hay giữ là sản phẩm riêng và chỉ liên kết?
5. **F4–F8:** ai phụ trách xin quyền công bố, và hạn chót.

## 7. Rủi ro

| Rủi ro | Giảm thiểu |
| --- | --- |
| Tách app làm hỏng link chia sẻ cũ | Bảng chuyển hướng id → lab, có test cho từng module cũ |
| `ui-kit` phình thành "SimLayout thứ hai" và kéo mọi lab về cùng một khuôn | Chỉ đưa vào ui-kit những gì đã lặp lại ở ít nhất hai lab |
| Lab 3 ra hình đẹp nhưng sai | Số liệu hiển thị chỉ từ float64 `sim-core`, đối chiếu nghiệm giải tích, chuyên gia duyệt trước khi công bố |
| Module lite bị bỏ quên, lỗi thời | Giữ chúng trong CI; mỗi quý rà soát dữ liệu một lần |
| Dàn trải lại sau khi tách | Mỗi giai đoạn chỉ một lab đang phát triển chính |
