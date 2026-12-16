# Mission · Quỹ đạo và thiết kế nhiệm vụ

Định hướng chung: [docs/BRIEF.md](../../../docs/BRIEF.md). Quy ước: [docs/AGENTS.md](../../../docs/AGENTS.md).

**Dành cho:** sinh viên năm đầu ngành vật lý, hàng không vũ trụ; học sinh chuyên.

**Câu hỏi chính:** đi từ quỹ đạo quanh Trái Đất tới Sao Hoả tốn bao nhiêu Δv, và nên phóng ngày nào?

**Gộp từ:** B1 (Kepler), B2 (chuyển quỹ đạo), B3 (ba vật), B4 (N vật), B5 (J2).

## Đạt khi

Người học dựng lại được chuyến Hohmann Trái Đất - Sao Hoả và thấy kết quả lệch bao nhiêu so với số liệu đã công bố, có dẫn nguồn.

Nguồn đang dùng: sổ tay NASA/TM-2010-216764 (các cơ hội phóng 2026 và 2028) và tài liệu báo chí của JPL về Mars Reconnaissance Orbiter. Số liệu nằm trong `sim-core/src/validation/missionBenchmarks.ts`.

## Kiểm chứng

`npm run validate:kepler`, `validate:transfer`, `validate:cr3bp`, `validate:nbody`, `validate:labs`. Báo cáo: `B1` tới `B4` và `Mission-published.json` trong [docs/validation](../../../docs/validation).
