import type { Lesson, ModelCard, ModuleMeta } from '@usac/ui-kit';
import type { MissionTab } from './urlState';
import { lesson as plannerLesson, card as plannerCard } from './views/planner/content';
import { lesson as keplerLesson, card as keplerCard } from './views/kepler/content';
import { lesson as transferLesson, card as transferCard } from './views/transfer/content';
import { lesson as cr3bpLesson, card as cr3bpCard } from './views/cr3bp/content';
import { lesson as nbodyLesson, card as nbodyCard } from './views/nbody/content';
import { lesson as j2Lesson, card as j2Card } from './views/j2/content';

export const VIEW_BUNDLE: Record<MissionTab, { meta: ModuleMeta; lesson: Lesson; card: ModelCard }> = {
  planner: {
    meta: {
      id: 'mission-planner',
      code: 'Mission · Lab',
      group: 'B',
      fidelity: 'A',
      ready: true,
      title: { vi: 'Thiết kế nhiệm vụ nhiều chặng', en: 'Multi-Stage Mission Designer' },
      summary: {
        vi: 'Luồng bốn chặng (quỹ đạo đỗ → đốt máy thoát → chặng chuyển Hohmann/Lambert → bắt giữ), Δv cộng dồn, biểu đồ porkchop chạy Web Worker và phương trình Tsiolkovsky.',
        en: 'Four-stage patched-conic flow (parking orbit → escape burn → Hohmann/Lambert leg → capture), cumulative Δv, Web Worker porkchop plot and Tsiolkovsky rocket equation.',
      },
    },
    lesson: plannerLesson,
    card: plannerCard,
  },
  kepler: {
    meta: {
      id: 'mission-b1',
      code: 'Mission · B1',
      group: 'B',
      fidelity: 'A',
      ready: true,
      title: { vi: 'Quỹ đạo Kepler & hai vật', en: 'Kepler Orbits & Two Bodies' },
      summary: {
        vi: 'Elip, parabol, hyperbol; ba định luật Kepler, diện tích quét, đồ thị P² = a³ với hành tinh thật và chuyển động quanh khối tâm.',
        en: 'Ellipse, parabola, hyperbola; Kepler’s three laws, swept areas, P² = a³ with real planets and barycentric motion.',
      },
    },
    lesson: keplerLesson,
    card: keplerCard,
  },
  transfer: {
    meta: {
      id: 'mission-b2',
      code: 'Mission · B2',
      group: 'B',
      fidelity: 'A',
      ready: true,
      title: { vi: 'Chuyển quỹ đạo & Porkchop', en: 'Orbital Transfers & Porkchop' },
      summary: {
        vi: 'Hohmann và bi-elliptic, Δv, góc pha, ngày phóng theo lịch thiên văn JPL và bài toán Lambert với biểu đồ porkchop chạy Web Worker.',
        en: 'Hohmann and bi-elliptic transfers, Δv, phase angles, JPL ephemeris dates and Lambert transfers with a Web Worker porkchop plot.',
      },
    },
    lesson: transferLesson,
    card: transferCard,
  },
  cr3bp: {
    meta: {
      id: 'mission-b3',
      code: 'Mission · B3',
      group: 'B',
      fidelity: 'B',
      ready: true,
      title: { vi: 'Bài toán ba vật & điểm Lagrange', en: 'Three-Body Problem & Lagrange Points' },
      summary: {
        vi: 'CR3BP trong hệ quay: L1–L5, đường vận tốc bằng không, hằng số Jacobi, độ trôi δ_C và quỹ đạo Trojan.',
        en: 'CR3BP in the rotating frame: L1–L5, zero-velocity curves, Jacobi constant, drift δ_C and Trojan orbits.',
      },
    },
    lesson: cr3bpLesson,
    card: cr3bpCard,
  },
  nbody: {
    meta: {
      id: 'mission-b4',
      code: 'Mission · B4',
      group: 'B',
      fidelity: 'B',
      ready: true,
      title: { vi: 'Sandbox N vật', en: 'N-Body Sandbox' },
      summary: {
        vi: 'Hình số 8, bài toán Pythagoras, sao đôi… so sánh bộ tích phân symplectic (Leapfrog, Yoshida 4), RK4 và DOPRI5 qua độ trôi năng lượng.',
        en: 'Figure-eight, Pythagorean problem, binaries… compare symplectic integrators (Leapfrog, Yoshida 4), RK4 and DOPRI5 via energy drift.',
      },
    },
    lesson: nbodyLesson,
    card: nbodyCard,
  },
  j2: {
    meta: {
      id: 'mission-j2',
      code: 'Mission · J2',
      group: 'B',
      fidelity: 'A',
      ready: true,
      title: { vi: 'Nhiễu loạn J₂ & Quỹ đạo đồng bộ Mặt Trời', en: 'J₂ Perturbations & Sun-Synchronous Orbits' },
      summary: {
        vi: 'Tiến động nút Ω̇, tiến động cận điểm ω̇, quỹ đạo đồng bộ Mặt Trời (SSO), độ nghiêng tới hạn Molniya và kiểm chứng tích phân 3D DOPRI5.',
        en: 'Nodal precession Ω̇, apsidal precession ω̇, Sun-synchronous orbits (SSO), Molniya critical inclination and 3D DOPRI5 verification.',
      },
    },
    lesson: j2Lesson,
    card: j2Card,
  },
};
