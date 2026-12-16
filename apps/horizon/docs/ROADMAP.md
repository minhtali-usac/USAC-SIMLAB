# Horizon · lộ trình

## Chuyên gia GR cần xem

1. Quy ước dấu của LNRF và hằng số Carter trong `kerr.ts`.
2. Quy ước dấu của α, ξ và hướng quay trên ảnh trong `kerrImage.ts`: với a > 0, bên trái tiến về phía người quan sát.
3. Công thức thông lượng đĩa (Page & Thorne 1974, pt. 15n) và tỉ số tần số g.
4. Cách so bóng tính được với vòng sáng EHT của M87*: hai đại lượng khác nhau, và GM/(c²D) suy ra từ chính ảnh đó.
5. Tiến động nút Lense-Thirring trên quỹ đạo nghiêng: chưa có test riêng.

## Đã có

- Tích phân geodesic Kerr float64, có kiểm tra bảo toàn E, L_z, Q và H.
- Ảnh hố đen quay dò tia bằng float64, không dùng GPU; rìa bóng được so với công thức giải tích ngay trên giao diện.

## Tiếp theo, sau khi được duyệt

1. Bỏ nhãn "Chờ GR" và thêm D4, D6 vào danh mục của portal.
2. Hai khung nhìn đồng bộ cho hố đen quay: người ở xa và người đang rơi.
3. Toạ độ xuyên chân trời (Kerr-Schild) để theo hạt qua r₊.
