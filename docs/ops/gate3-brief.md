# Gate 3 · Horizon v1 (brief cho Antigravity)

Nguồn: [../PLAN-2026-11-flagships.md](../PLAN-2026-11-flagships.md) §3 Lab 3, §5 Giai đoạn 3. Tiền đề: Gate 2 đã nghiệm thu.

**Lưu ý:** gate này chỉ có thể đạt tối đa CONDITIONAL PASS cho tới khi một chuyên gia GR rà soát. Không công bố Kerr trước đó.

## Nhiệm vụ

1. Thêm bộ tích phân geodesic Kerr (Boyer–Lindquist, float64) vào `sim-core/relativity-gr`, kèm trích dẫn (ví dụ Bardeen, Press & Teukolsky 1972; Chandrasekhar 1983).
2. Test đối chiếu nghiệm giải tích: ISCO prograde/retrograde theo spin, bán kính quỹ đạo photon, giới hạn a → 0 trùng Schwarzschild hiện có; bảo toàn E, L, hằng số Carter trong dung sai ghi rõ.
3. Tạo `apps/horizon` (build ra `/horizon/`), chuyển D2 và D3; thêm khung nhìn Kerr (thế hiệu dụng, ISCO, ergosphere). Shader chỉ để vẽ, số hiển thị lấy từ `sim-core`.
4. Model Card ghi rõ Mức A/B/C cho từng phần; minh hoạ dạng "tấm cao su" gắn Mức C.
5. Portal trỏ D2/D3 sang `/horizon/`; link cũ chuyển hướng, có test.

## Ngoài phạm vi

Không ray tracing Kerr ảnh đầy đủ nếu chưa có test đối chiếu kích thước bóng; không D6 đĩa. Không commit, push, deploy.

## Nghiệm thu

- [ ] Toàn bộ test xanh; test Kerr dùng giá trị tham chiếu có nguồn.
- [ ] vi/en, URL, 375 px, bàn phím, không lỗi console.
- [ ] Mọi chỗ không chắc có `TODO: cần xác minh`.

Báo cáo như Gate 1, liệt kê riêng phần cần chuyên gia rà soát.
