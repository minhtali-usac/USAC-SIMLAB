# Gate 0 · Brief cho Antigravity CLI (agy)

*Điều phối: Claude Code (PO + QA độc lập) · Thực thi: Antigravity · Lập: 23/11/2026*

Nguồn kế hoạch: [../PLAN-2026-11-flagships.md](../PLAN-2026-11-flagships.md), mục 5, Giai đoạn 0.

## Nhiệm vụ

Tách nền cho kiến trúc nhiều app. **Không** đổi hành vi người dùng thấy.

1. Tạo `packages/ui-kit` (workspace npm): chuyển sang đó `i18n`, `useParam`/router, `Controls`, `Tex`, `ModelCardDialog`, `FidelityBadge`, `Icon`. **Không** chuyển `SimLayout`.
2. Đổi `apps/web` → `apps/portal`; sửa `package.json` gốc, workflow CI và deploy cho khớp.
3. Thêm bảng chuyển hướng link cũ (`#/<id>?...` → giữ nguyên tham số) kèm test cho từng id trong `registry.ts`. Lúc này bảng chỉ trỏ về chính portal.

## Ngoài phạm vi

- Không tạo app lab mới, không sửa vật lý trong `sim-core`, không đổi `SHOW_F4_F8`.
- Không commit, không push, không chạy deploy. Chỉ để thay đổi trong working tree.

## Tiêu chí nghiệm thu (QA sẽ tự chạy lại, không tin báo cáo của agent)

- [ ] `npm test` xanh, số test ≥ số hiện tại.
- [ ] `npm run typecheck` sạch.
- [ ] `npm run build` thành công; kích thước chunk không tăng quá 5 %.
- [ ] Không còn import nào từ `apps/*` vào `packages/*`; `sim-core` không phụ thuộc `ui-kit`.
- [ ] Mọi module đang chạy mở được trong trình duyệt, không có lỗi console; link cũ có tham số khôi phục đúng trạng thái.
- [ ] `git diff --stat` chỉ chạm các vùng nêu trên.

## Báo cáo agent phải nộp

Danh sách file đã chuyển, lệnh đã chạy kèm kết quả thật, việc chưa xong, rủi ro.
