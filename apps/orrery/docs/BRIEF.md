# Orrery · Hệ Mặt Trời theo thời gian thực

Định hướng chung: [docs/BRIEF.md](../../../docs/BRIEF.md). Quy ước: [docs/AGENTS.md](../../../docs/AGENTS.md).

**Dành cho:** học sinh, giáo viên THPT, câu lạc bộ thiên văn.

**Câu hỏi chính:** vào ngày X, các thiên thể ở đâu, đứng ở đâu thì thấy gì, khi nào có sự kiện?

**Gộp từ:** E1 (Hệ Mặt Trời), A3 (pha Mặt Trăng), F3 (thời gian ánh sáng).

## Đạt khi

1. Giáo viên tìm được nhật thực toàn phần kế tiếp ở Việt Nam trong không quá ba thao tác và chia sẻ bằng một liên kết.
2. Sai số vị trí hành tinh so với JPL Horizons hiện ngay trên giao diện.

## Khung nhìn

| `view` | Nội dung | Phần tính toán trong `sim-core` |
|---|---|---|
| (mặc định) | Hệ Mặt Trời 3D | `ephemeris/` |
| `moon` | Pha Mặt Trăng | `celestial/` |
| `light` | Thời gian ánh sáng | `ephemeris/` |
| `events` | Lịch sự kiện, nhật thực và nguyệt thực theo nơi quan sát | `celestial/events.ts`, `celestial/localEclipse.ts` |

## Kiểm chứng

`npm run validate:e1`, `validate:moon`, `validate:labs`. Báo cáo: `E1-*.json`, `A3-moon.json`, `Orrery-eclipses.json` trong [docs/validation](../../../docs/validation).
