import type { Lesson, ModelCard, ModuleMeta } from '@usac/ui-kit';
import type { HorizonTab } from './urlState';
import { lesson as geodesicsLesson, card as geodesicsCard } from './views/geodesics/content';
import { lesson as blackholeLesson, card as blackholeCard } from './views/blackhole/content';
import { lesson as kerrLesson, card as kerrCard } from './views/kerr/content';
import { lesson as kerrImageLesson, card as kerrImageCard } from './views/kerrimage/content';

export const VIEW_BUNDLE: Record<HorizonTab, { meta: ModuleMeta; lesson: Lesson; card: ModelCard }> = {
  geodesics: {
    meta: {
      id: 'horizon-d2',
      code: 'Horizon · D2',
      group: 'D',
      fidelity: 'B',
      ready: true,
      title: { vi: 'Quỹ đạo Schwarzschild vs Newton', en: 'Schwarzschild vs Newton Orbits' },
      summary: {
        vi: 'Geodesic quanh khối cầu không quay: thế hiệu dụng V²(r), ISCO 6M, tiến động cận điểm, 43″/thế kỷ của Sao Thuỷ và hai đồng hồ τ / t.',
        en: 'Geodesics around a non-rotating mass: effective potential V²(r), ISCO 6M, periapsis precession, Mercury’s 43″/century and two clocks τ / t.',
      },
    },
    lesson: geodesicsLesson,
    card: geodesicsCard,
  },
  blackhole: {
    meta: {
      id: 'horizon-d3',
      code: 'Horizon · D3',
      group: 'D',
      fidelity: 'B',
      ready: true,
      title: { vi: 'Hố đen Schwarzschild', en: 'Schwarzschild Black Hole' },
      summary: {
        vi: 'Dò tia ngược WebGL2 (bóng 3√3 M đối chiếu công thức Synge), đĩa bồi tụ Doppler (Mức C), rơi tự do nhìn từ hai đồng hồ và lực thuỷ triều.',
        en: 'WebGL2 backward ray tracing (3√3 M shadow checked against Synge), Doppler thin disk (Level C), two-clock infall and tidal forces.',
      },
    },
    lesson: blackholeLesson,
    card: blackholeCard,
  },
  kerr: {
    meta: {
      id: 'horizon-d4',
      code: 'Horizon · Kerr (GR review)',
      group: 'D',
      fidelity: 'B',
      ready: true,
      title: { vi: 'Hố đen quay Kerr (chờ chuyên gia GR rà soát)', en: 'Rotating Kerr Black Hole (pending GR review)' },
      summary: {
        vi: 'Tích phân geodesic Kerr trong toạ độ Boyer–Lindquist (float64), thế hiệu dụng, ISCO thuận/nghịch, ergosphere, kéo hệ quy chiếu và bảo toàn hằng số Carter Q.',
        en: 'Float64 Boyer–Lindquist Kerr geodesic integrator, effective potential, prograde/retrograde ISCO, ergosphere, frame dragging and Carter constant Q conservation.',
      },
    },
    lesson: kerrLesson,
    card: kerrCard,
  },
  kerrimage: {
    meta: {
      id: 'horizon-d6',
      code: 'Horizon · Kerr image (GR review)',
      group: 'D',
      fidelity: 'B',
      ready: true,
      title: { vi: 'Ảnh hố đen quay: bóng và đĩa (chờ chuyên gia GR rà soát)', en: 'Spinning black hole image: shadow and disk (pending GR review)' },
      summary: {
        vi: 'Bóng và đĩa mỏng quanh hố đen Kerr, mỗi điểm ảnh là một tia float64; rìa bóng đối chiếu công thức Bardeen và ảnh M87* của EHT.',
        en: 'Shadow and thin disk around a Kerr black hole, one float64 ray per pixel; the edge is checked against Bardeen’s formula and the EHT image of M87*.',
      },
    },
    lesson: kerrImageLesson,
    card: kerrImageCard,
  },
};
