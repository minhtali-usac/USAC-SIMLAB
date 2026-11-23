# Gate 2 · Mission v1 (brief cho Antigravity)

Nguồn: [../PLAN-2026-11-flagships.md](../PLAN-2026-11-flagships.md) §3 Lab 2, §5 Giai đoạn 2. Tiền đề: Gate 1 đã nghiệm thu.

## Nhiệm vụ

1. Tạo `apps/mission` (build ra `/mission/`). Chuyển B1, B2, B3, B4 sang.
2. Luồng nhiệm vụ nhiều chặng: quỹ đạo đỗ → đốt máy → chặng chuyển → bắt giữ; mỗi chặng sửa được, Δv cộng dồn. Trạng thái nhiệm vụ mã hoá trong URL.
3. Biểu đồ porkchop từ `sim-core/orbits/lambert.ts` và ephemeris sẵn có. Tính toán nặng chạy trong Web Worker.
4. Thêm J2 vào `sim-core` (tiến động nút, quỹ đạo đồng bộ Mặt Trời) kèm nguồn (ví dụ Vallado) và test với giá trị tham chiếu có nguồn.
5. Portal: thẻ B1–B4 trỏ sang `/mission/`; link cũ chuyển hướng giữ tham số, có test.

## Ngoài phạm vi

Không TLE trực tiếp từ mạng, không sửa D-group. Không commit, push, deploy.

## Nghiệm thu

- [ ] `npm test`, `npm run typecheck`, `npm run build` xanh; test J2 đối chiếu giá trị tham chiếu có nguồn.
- [ ] Hohmann Trái Đất–Sao Hoả khớp test B2 hiện có.
- [ ] Năng lượng / hằng số Jacobi vẫn được theo dõi như trước.
- [ ] vi/en, URL, 375 px, bàn phím, không lỗi console.

Báo cáo như Gate 1.
