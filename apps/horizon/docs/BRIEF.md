# Horizon · Hố đen

Định hướng chung: [docs/BRIEF.md](../../../docs/BRIEF.md). Quy ước: [docs/AGENTS.md](../../../docs/AGENTS.md).

**Dành cho:** sinh viên vật lý, giảng viên, người muốn xem hố đen đúng vật lý chứ không phải ảnh phim.

**Câu hỏi chính:** khi khối lượng, spin hoặc góc nhìn thay đổi thì ảnh hố đen và quỹ đạo quanh nó thay đổi thế nào, vì sao?

**Gộp từ:** D2 (geodesic), D3 (Schwarzschild), D4 (Kerr), D6 (đĩa bồi tụ).

## Đạt khi

1. Bán kính bóng, ISCO và tần số quỹ đạo photon khớp nghiệm giải tích trong dung sai ghi ở Model Card.
2. Một chuyên gia thuyết tương đối rộng ký duyệt. **Đã có:** chủ dự án báo chuyên gia xác nhận đúng ngày 17/12/2026 (trong kho chưa có biên bản rà soát).

## Khung nhìn

| `tab` | Nội dung | Phần tính toán trong `sim-core/relativity-gr` |
|---|---|---|
| (mặc định) | Quỹ đạo Schwarzschild và Newton | `schwarzschild.ts` |
| `blackhole` | Ảnh hố đen không quay (GPU vẽ) | `schwarzschild.ts` |
| `kerr` | Quỹ đạo, ISCO, ergosphere | `kerr.ts` |
| `kerrimage` | Bóng và đĩa mỏng, so với M87* | `kerrImage.ts` |

## Kiểm chứng

`npm run validate:gr`, `validate:shadow`, `validate:labs`. Báo cáo: `D2`, `D3` và `Horizon-kerr.json` trong [docs/validation](../../../docs/validation).
