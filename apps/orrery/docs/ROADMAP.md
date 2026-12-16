# Orrery · lộ trình

## Đã có

- Chọn thời gian UTC, TT hoặc giờ địa phương.
- Lịch sự kiện: nhật thực, nguyệt thực, xung đối, giao hội, ly giác cực đại, hai hành tinh gặp nhau; kèm giờ và vùng nhìn thấy.
- Nhật thực, nguyệt thực kế tiếp tại một nơi hoặc trên cả Việt Nam (25 điểm).
- Sai số hành tinh so với Horizons hiện trên giao diện.

## Tiếp theo

1. Vẽ dải toàn phần lên bản đồ, thay cho việc dò 25 điểm.
2. Thiên thể nhỏ từ JPL SBDB (hành tinh lùn, sao chổi, tiểu hành tinh), hiện cả sai số phần tử quỹ đạo.
3. Nhìn từ bề mặt Trái Đất, Mặt Trăng hoặc một vệ tinh; nối sang AstroSphere.

## Cần theo dõi

- Cập nhật bảng ΔT mỗi năm theo IERS. `DT_HOLD_YEAR` trong `sim-core/src/time/julian.ts` hiện là 2027.
