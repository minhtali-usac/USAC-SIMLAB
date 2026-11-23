# Gate 1 · Orrery v1 (brief cho Antigravity)

Nguồn: [../PLAN-2026-11-flagships.md](../PLAN-2026-11-flagships.md) §3 Lab 1, §5 Giai đoạn 1. Tiền đề: Gate 0 đã nghiệm thu.

## Nhiệm vụ

1. Tạo `apps/orrery` (Vite + React, dùng `@usac/sim-core` và `@usac/ui-kit`), build ra thư mục con `/orrery/` của site.
2. Chuyển E1 (`apps/portal/src/modules/e1-solarsystem`) sang orrery. Gộp nội dung A3 (pha Mặt Trăng, nhật/nguyệt thực) và F3 (thời gian ánh sáng) thành các khung nhìn của cùng một app.
3. Bộ chọn thời gian: UTC / TT / giờ địa phương, có nhãn thang thời gian; tua nhanh có ghi tốc độ. Phép đổi thang thời gian nằm trong `sim-core`, kèm test và nguồn.
4. Lịch sự kiện (nhật/nguyệt thực, xung đối, giao hội) tính bằng `sim-core` hiện có; chỗ nào thiếu thuật toán có nguồn thì ghi `TODO: cần xác minh`, không đoán.
5. Portal: thẻ E1/A3/F3 trỏ sang `/orrery/` qua `href`; link cũ `#/e1?...`, `#/a3?...`, `#/f3?...` chuyển hướng giữ nguyên tham số, có test.

## Ngoài phạm vi

Không thêm thiên thể nhỏ (SBDB), không camera trên bề mặt, không sửa module khác. Không commit, push, deploy.

## Nghiệm thu

- [ ] `npm test`, `npm run typecheck`, `npm run build` xanh; số test tăng, không test cũ nào bị xoá.
- [ ] Mọi chuỗi UI có vi/en; mọi tham số trong URL.
- [ ] Hằng số và công thức mới có nguồn; float64 trong `sim-core`.
- [ ] Orrery mở được, không lỗi console, dùng được ở bề rộng 375 px và bằng bàn phím.
- [ ] Link cũ mở đúng trạng thái trong orrery.

Báo cáo: file đã tạo/chuyển, lệnh đã chạy kèm output thật, TODO còn lại, rủi ro. Viết tiếng Việt.
