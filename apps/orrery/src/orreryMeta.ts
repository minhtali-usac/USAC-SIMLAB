import type { Lesson, ModelCard, ModuleMeta } from '@usac/ui-kit';
import { lesson as solarLesson, card as solarCard } from './views/solar/content';
import { card as moonCard } from './views/moon/card';
import { lesson as lightLesson, card as lightCard } from './views/light/content';

export type OrreryView = 'system' | 'moon' | 'light' | 'events';

export const ORRERY_VIEWS: readonly OrreryView[] = ['system', 'moon', 'light', 'events'];

export function parseOrreryView(raw: string | null): OrreryView {
  if (raw === 'moon' || raw === 'light' || raw === 'events' || raw === 'system') return raw;
  return 'system';
}

export const moonLesson: Lesson = {
  objectives: {
    vi: [
      'Giải thích pha Mặt Trăng bằng góc Mặt Trời – Trái Đất – Mặt Trăng, không phải bóng Trái Đất.',
      'Liên hệ pha với giờ mọc/lặn (trăng tròn mọc lúc hoàng hôn).',
      'Biết vì sao không phải tháng nào cũng có nhật/nguyệt thực.',
    ],
    en: [
      'Explain lunar phases by the Sun–Earth–Moon angle, not the Earth’s shadow.',
      'Relate phase to rise/set times (a full moon rises at sunset).',
      'Know why eclipses do not happen every month.',
    ],
  },
  durationMin: 30,
  prerequisites: { vi: 'Mặt Trời trên bầu trời và khái niệm mặt phẳng hoàng đạo.', en: 'The Sun in the sky and the ecliptic plane.' },
  background: [
    {
      title: { vi: 'Pha là góc nhìn', en: 'Phases are a viewing angle' },
      body: {
        vi: `Mặt Trời luôn chiếu sáng **một nửa** Mặt Trăng. Ta thấy bao nhiêu phần nửa sáng đó phụ thuộc **góc ly giác** ψ giữa Mặt Trăng và Mặt Trời nhìn từ Trái Đất. Phần đĩa được chiếu sáng là
$$k = \\frac{1 + \\cos i}{2},$$
với i là góc pha (Mặt Trời – Mặt Trăng – Trái Đất, ≈ 180° − ψ). Chu kỳ pha (tháng giao hội) là **29,53 ngày**, dài hơn chu kỳ quỹ đạo 27,32 ngày vì Trái Đất cũng đi quanh Mặt Trời.`,
        en: `The Sun always lights **half** the Moon. How much of that lit half we see depends on the **elongation** ψ between Moon and Sun seen from Earth. The illuminated fraction of the disk is
$$k = \\frac{1 + \\cos i}{2},$$
with i the phase angle (Sun–Moon–Earth, ≈ 180° − ψ). The phase cycle (synodic month) is **29.53 days**, longer than the 27.32-day orbit because the Earth also moves around the Sun.`,
      },
    },
    {
      title: { vi: 'Giờ mọc và thực', en: 'Rise times and eclipses' },
      body: {
        vi: `Trăng tròn đối diện Mặt Trời nên mọc khi Mặt Trời lặn; trăng thượng huyền mọc khoảng giữa trưa, cao nhất lúc hoàng hôn. Mỗi ngày Mặt Trăng mọc muộn hơn trung bình ~50 phút.

Quỹ đạo Mặt Trăng nghiêng ~5,1° so với hoàng đạo, nên ở hầu hết các lần trăng non/tròn, Mặt Trăng đi trên hoặc dưới Mặt Trời/bóng Trái Đất. **Thực** chỉ xảy ra khi trăng non/tròn trùng gần **nút** quỹ đạo (vĩ độ hoàng đạo β ≈ 0).`,
        en: `A full moon is opposite the Sun, so it rises as the Sun sets; a first-quarter moon rises around noon and is highest at sunset. On average the Moon rises ~50 minutes later each day.

The lunar orbit is tilted ~5.1° to the ecliptic, so at most new/full moons the Moon passes above or below the Sun/Earth’s shadow. **Eclipses** only happen when new/full moon falls near a **node** (ecliptic latitude β ≈ 0).`,
      },
    },
  ],
  activities: [
    { title: { vi: 'Trăng tròn mọc khi nào?', en: 'When does the full moon rise?' }, text: { vi: 'Bấm "Trăng tròn" trong bảng điều khiển, rồi chạy thời gian quanh lúc hoàng hôn. Quan sát góc nhìn từ trên xuống: người quan sát ở đâu khi trăng mọc?', en: 'Press “Full” in the control panel, then run time around sunset. In the top view, where is the observer when the moon rises?' } },
    { title: { vi: 'Trăng ban ngày', en: 'Daytime moon' }, text: { vi: 'Tìm một ngày thượng huyền và đặt giờ 16:00. Mặt Trăng và Mặt Trời có cùng ở trên chân trời không?', en: 'Find a first-quarter day and set 16:00. Are the Moon and Sun both above the horizon?' } },
    { title: { vi: 'Nam bán cầu', en: 'Southern Hemisphere' }, text: { vi: 'Chọn Sydney: hình trăng khuyết bị lật trái–phải so với Hà Nội. Vì sao?', en: 'Choose Sydney: the crescent is mirrored left–right compared with Hanoi. Why?' }, params: { view: 'moon', loc: 'sydney' } },
  ],
  quiz: [
    { q: { vi: 'Pha Mặt Trăng gây ra bởi:', en: 'Lunar phases are caused by:' }, options: [{ vi: 'Bóng Trái Đất che Mặt Trăng', en: 'Earth’s shadow on the Moon' }, { vi: 'Góc nhìn phần được Mặt Trời chiếu sáng', en: 'Our viewing angle of the sunlit half' }, { vi: 'Mây', en: 'Clouds' }], answer: 1, explain: { vi: 'Bóng Trái Đất chỉ gây ra nguyệt thực.', en: 'Earth’s shadow only causes lunar eclipses.' } },
    { q: { vi: 'Trăng tròn mọc vào khoảng:', en: 'A full moon rises around:' }, options: [{ vi: 'Bình minh', en: 'Sunrise' }, { vi: 'Giữa trưa', en: 'Noon' }, { vi: 'Hoàng hôn', en: 'Sunset' }, { vi: 'Nửa đêm', en: 'Midnight' }], answer: 2, explain: { vi: 'Trăng tròn đối diện Mặt Trời trên bầu trời.', en: 'The full moon is opposite the Sun in the sky.' } },
  ],
};

export const eventsLesson: Lesson = {
  objectives: {
    vi: [
      'Phân biệt xung đối, giao hội dưới và giao hội trên của các hành tinh theo kinh độ hoàng đạo địa tâm.',
      'Hiểu điều kiện hình học của nhật thực (toàn phần, hình khuyên, lai, một phần) và nguyệt thực (toàn phần, một phần, nửa tối).',
      'Đọc và chuyển đổi thời điểm sự kiện giữa ba thang thời gian UTC, TT và giờ địa phương.',
    ],
    en: [
      'Distinguish planetary opposition, inferior conjunction and superior conjunction from geocentric ecliptic longitudes.',
      'Understand the geometric conditions of solar eclipses (total, annular, hybrid, partial) and lunar eclipses (total, partial, penumbral).',
      'Read and convert event instants across UTC, TT and local civil time.',
    ],
  },
  durationMin: 25,
  prerequisites: { vi: 'Khái niệm kinh độ hoàng đạo, góc ly giác và độ nghiêng quỹ đạo Mặt Trăng.', en: 'Ecliptic longitude, elongation and lunar orbital inclination.' },
  background: [
    {
      title: { vi: '1. Xung đối và giao hội hành tinh', en: '1. Planetary oppositions and conjunctions' },
      body: {
        vi: 'Sự kiện được định nghĩa theo hiệu kinh độ hoàng đạo địa tâm giữa hành tinh và Mặt Trời $\\Delta\\lambda = \\lambda_p - \\lambda_\\odot$ (Meeus, chương 36):\n\n- **Xung đối** ($\\Delta\\lambda = 180^\\circ$, hành tinh ngoài): hành tinh đối diện Mặt Trời trên bầu trời, ở gần Trái Đất nhất và sáng nhất.\n- **Giao hội với Mặt Trời** ($\\Delta\\lambda = 0^\\circ$): với hành tinh trong (Sao Thuỷ, Sao Kim), **giao hội dưới** xảy ra khi hành tinh nằm giữa Trái Đất và Mặt Trời ($d < r_\\oplus$), còn **giao hội trên** khi hành tinh nằm phía sau Mặt Trời ($d > r_\\oplus$).',
        en: 'Phenomena are defined by the geocentric ecliptic longitude difference between planet and Sun $\\Delta\\lambda = \\lambda_p - \\lambda_\\odot$ (Meeus, ch. 36):\n\n- **Opposition** ($\\Delta\\lambda = 180^\\circ$, superior planets): the planet is opposite the Sun in the sky, closest to Earth and brightest.\n- **Solar conjunction** ($\\Delta\\lambda = 0^\\circ$): for inferior planets (Mercury, Venus), **inferior conjunction** occurs when the planet lies between Earth and Sun ($d < r_\\oplus$), and **superior conjunction** when it lies beyond the Sun ($d > r_\\oplus$).',
      },
    },
    {
      title: { vi: '2. Nhật thực và nguyệt thực từ hình học nón bóng', en: '2. Solar and lunar eclipses from shadow-cone geometry' },
      body: {
        vi: 'Tại mỗi lần trăng non (hoặc trăng tròn) từ chuỗi Meeus chương 49, lõi tính toán tìm thời điểm tâm Trái Đất (hoặc tâm Mặt Trăng) tiếp cận gần trục bóng nhất bằng vị trí VSOP87 của Trái Đất và chuỗi Mặt Trăng Meeus chương 47, rồi kiểm tra giao cắt với nón bóng tối (umbra) và nửa tối (penumbra).',
        en: 'Around each new moon (or full moon) from Meeus ch. 49, the core finds the instant of closest approach of Earth’s centre (or Moon’s centre) to the shadow axis using VSOP87 Earth and Meeus ch. 47 Moon positions, then tests intersection with the umbra and penumbra cones.',
      },
    },
    {
      title: { vi: '3. Thang thời gian UTC, TT và giờ địa phương', en: '3. Time scales: UTC, TT and local time' },
      body: {
        vi: 'Lịch thiên văn tính theo **Thời gian Mặt Đất TT** (đều đặn), còn đồng hồ dân dụng dùng **UTC** (lệch $\\Delta T = \\mathrm{TT} - \\mathrm{UT1} \\approx 69{,}2$ s hiện nay) và giờ địa phương $\\mathrm{UTC} \\pm \\text{múi giờ}$.',
        en: 'Ephemerides run on uniform **Terrestrial Time (TT)**, while civil clocks use **UTC** (behind by $\\Delta T = \\mathrm{TT} - \\mathrm{UT1} \\approx 69.2$ s today) and local time $\\mathrm{UTC} \\pm \\text{offset}$.',
      },
    },
  ],
  activities: [
    { title: { vi: 'Nhật thực toàn phần 8/4/2024', en: 'Total solar eclipse of 8 April 2024' }, text: { vi: 'Chọn năm 2024 trong lịch sự kiện, tìm nhật thực toàn phần 8/4/2024 và bấm "Xem 3D" để quan sát vệt bóng Mặt Trăng trên Trái Đất.', en: 'Pick year 2024 in the event calendar, find the 8 April 2024 total solar eclipse and press “View in 3D” to watch the Moon’s shadow on Earth.' }, params: { view: 'events', ey: 2024, ef: 'eclipse' } },
    { title: { vi: 'Nguyệt thực toàn phần 7/9/2025', en: 'Total lunar eclipse of 7 September 2025' }, text: { vi: 'Đổi thang thời gian sang Địa phương (UTC+7) và chọn năm 2025. Nguyệt thực toàn phần ngày 7/9/2025 đạt cực đại vào mấy giờ giờ Việt Nam?', en: 'Switch the time scale to Local (UTC+7) and pick year 2025. At what Vietnam time does the 7 September 2025 total lunar eclipse reach greatest eclipse?' }, params: { view: 'events', ey: 2025, ef: 'eclipse', scale: 'LOCAL', tz: 7 } },
    { title: { vi: 'Xung đối Sao Hoả & thời gian ánh sáng', en: 'Mars opposition & light time' }, text: { vi: 'Tìm lần xung đối Sao Hoả gần nhất và bấm "Thời gian ánh sáng" để xem tín hiệu tới Sao Hoả lúc đó ngắn hơn bao nhiêu so với lúc giao hội.', en: 'Find the nearest Mars opposition and press “Light time” to see how much shorter the signal time to Mars is compared with conjunction.' }, params: { view: 'events', ey: 2025, ef: 'opposition' } },
  ],
  quiz: [
    { q: { vi: 'Tại sao Sao Kim có giao hội dưới và giao hội trên nhưng không bao giờ xung đối?', en: 'Why does Venus have inferior and superior conjunctions but never an opposition?' }, options: [{ vi: 'Quỹ đạo Sao Kim nằm bên trong quỹ đạo Trái Đất', en: 'Venus orbits inside Earth’s orbit' }, { vi: 'Sao Kim quay ngược chiều', en: 'Venus rotates backwards' }, { vi: 'Quỹ đạo Sao Kim quá nghiêng', en: 'Venus’s orbit is too inclined' }], answer: 0, explain: { vi: 'Hành tinh trong không bao giờ ở phía đối diện Mặt Trời nhìn từ Trái Đất.', en: 'An inferior planet can never lie opposite the Sun as seen from Earth.' } },
    { q: { vi: 'Hiệu $\\Delta T = \\mathrm{TT} - \\mathrm{UT1}$ hiện nay vào khoảng:', en: 'The offset $\\Delta T = \\mathrm{TT} - \\mathrm{UT1}$ is currently about:' }, options: [{ vi: '69 giây', en: '69 seconds' }, { vi: '7 giờ', en: '7 hours' }, { vi: '0 giây', en: '0 seconds' }], answer: 0, explain: { vi: 'Hiện nay $\\Delta T \\approx 69{,}2$ giây do sự quay của Trái Đất chậm dần không đều.', en: 'Today $\\Delta T \\approx 69.2$ s because Earth’s rotation slows irregularly.' } },
  ],
};

export const eventsCard: ModelCard = {
  parts: [
    {
      fidelity: 'A',
      label: { vi: 'Mức A - Xung đối, giao hội hành tinh và đổi thang thời gian', en: 'Level A - Planetary oppositions, conjunctions & time scales' },
      body: {
        vi: 'Thời điểm xung đối ($\\Delta\\lambda = 180^\\circ$) và giao hội ($\\Delta\\lambda = 0^\\circ$) được giải bằng chia đôi khoảng trên chuỗi VSOP87 tới sai số $< 0{,}1$ giây. Phép đổi UTC / TT / giờ địa phương dùng công thức lịch Gregory của Meeus (chương 7) và bảng $\\Delta T$ (Espenak & Meeus; IERS).',
        en: 'Opposition ($\\Delta\\lambda = 180^\\circ$) and conjunction ($\\Delta\\lambda = 0^\\circ$) instants are found by bisection on VSOP87 to $< 0.1$ s. UTC / TT / local time conversions use Meeus ch. 7 calendar formulae and the observed $\\Delta T$ table (Espenak & Meeus; IERS).',
      },
    },
    {
      fidelity: 'B',
      label: { vi: 'Mức B - Nhật thực và nguyệt thực (nón bóng hình học cầu)', en: 'Level B - Solar & lunar eclipses (spherical shadow cones)' },
      body: {
        vi: 'Tính trực tiếp từ syzygy Meeus chương 49, vị trí Trái Đất VSOP87 và vị trí Mặt Trăng Meeus chương 47 bằng hình học nón bóng tối / nửa tối của các thiên thể hình cầu. Thời điểm cực đại khớp danh mục NASA trong vài phút.',
        en: 'Computed directly from Meeus ch. 49 syzygies, VSOP87 Earth and Meeus ch. 47 Moon via spherical umbra/penumbra cone geometry. Greatest-eclipse instants match the NASA canon within a few minutes.',
      },
    },
  ],
  fidelityNote: { vi: 'Mức A, B là phân loại nội bộ của USAC SimLab.', en: 'Levels A and B are USAC SimLab’s internal scale.' },
  equations: [],
  methods: [
    {
      title: { vi: '1. Xung đối và giao hội hành tinh', en: '1. Planetary oppositions & conjunctions' },
      tex: ['\\Delta\\lambda(t) = \\operatorname{wrap}_{180}(\\lambda_p(t) - \\lambda_\\odot(t)) = 0^\\circ\\text{ hoặc }180^\\circ'],
      body: {
        vi: 'Kinh độ hoàng đạo địa tâm $\\lambda_p, \\lambda_\\odot$ lấy từ $\\mathbf r_p - \\mathbf r_\\oplus$ và $-\\mathbf r_\\oplus$ của VSOP87 (J2000). Nghiệm được tìm bằng chia đôi khoảng tới $10^{-6}$ ngày.',
        en: 'Geocentric ecliptic longitudes $\\lambda_p, \\lambda_\\odot$ come from $\\mathbf r_p - \\mathbf r_\\oplus$ and $-\\mathbf r_\\oplus$ in VSOP87 (J2000), refined by bisection to $10^{-6}$ days.',
      },
    },
    {
      title: { vi: '2. Hình học nón bóng thực', en: '2. Eclipse shadow-cone geometry' },
      tex: ['\\sin f_1 = \\frac{R_\\odot + R_o}{D},\\qquad \\sin f_2 = \\frac{R_\\odot - R_o}{D}', 'r_p = (L_p + s)\\tan f_1,\\qquad r_u = (L_u - s)\\tan f_2'],
      body: {
        vi: 'Với $R_\\odot$ (IAU 2015), $R_\\oplus$ và $R_\\text{☾}$ (NASA Fact Sheet), $s$ là khoảng cách dọc trục bóng từ thiên thể che tới mặt phẳng cơ bản. Thời điểm cực đại là cực tiểu của khoảng cách vuông góc $d_\\perp(t)$ tới trục bóng.',
        en: 'With $R_\\odot$ (IAU 2015), $R_\\oplus$ and $R_\\text{☾}$ (NASA Fact Sheets), $s$ is the along-axis distance from the occulter to the fundamental plane. Greatest eclipse minimises the perpendicular offset $d_\\perp(t)$ from the shadow axis.',
      },
    },
    {
      title: { vi: '3. Đổi thang thời gian UTC ↔ TT ↔ Địa phương', en: '3. UTC ↔ TT ↔ Local time conversions' },
      tex: ['\\mathrm{JD}_{\\rm TT} = \\mathrm{JD}_{\\rm UT1} + \\frac{\\Delta T(y)}{86\\,400},\\qquad \\mathrm{JD}_{\\rm local} = \\mathrm{JD}_{\\rm UTC} + \\frac{\\Delta\\text{tz}}{24}'],
      body: {
        vi: 'Giả định $\\mathrm{UT1} \\approx \\mathrm{UTC}$ ($|\\mathrm{UT1}-\\mathrm{UTC}| < 0{,}9$ s theo ITU-R TF.460). Phép nghịch đảo $\\mathrm{TT} \\to \\mathrm{UT}$ lặp điểm cố định 4 bước đạt độ chính xác float64.',
        en: 'Assumes $\\mathrm{UT1} \\approx \\mathrm{UTC}$ ($|\\mathrm{UT1}-\\mathrm{UTC}| < 0.9$ s per ITU-R TF.460). The inverse $\\mathrm{TT} \\to \\mathrm{UT}$ uses 4-step fixed-point iteration to float64 precision.',
      },
    },
  ],
  assumptions: {
    vi: [
      'Trái Đất và Mặt Trăng coi là hình cầu khi tính nón bóng (bỏ qua độ dẹt WGS84).',
      'Nguyệt thực dùng nón bóng hình học thuần tuý, chưa cộng hệ số mở rộng khí quyển Danjon (+2% / +1/50).',
      'Sau năm 2025, $\\Delta T$ được giữ ở 69,2 s (TODO: cần xác minh / cập nhật theo IERS Bulletin A).',
    ],
    en: [
      'Earth and Moon are treated as spheres for shadow cones (WGS84 flattening omitted).',
      'Lunar eclipses use pure geometric shadow cones without Danjon’s empirical +2% (+1/50) atmospheric enlargement.',
      'After 2025, $\\Delta T$ is held at 69.2 s (TODO: needs verification / update from IERS Bulletin A).',
    ],
  },
  validity: {
    vi: ['Hành tinh (VSOP87): 1800–2200.', 'Mặt Trăng & thực: 1900–2100.'],
    en: ['Planets (VSOP87): 1800–2200.', 'Moon & eclipses: 1900–2100.'],
  },
  validationText: {
    vi: 'Khoá trong `packages/sim-core/test/events.test.ts` và `timescales.test.ts`: khớp thời điểm cực đại của các nhật thực 14/10/2023 (hình khuyên), 8/4/2024 (toàn phần), 12/8/2026 (toàn phần) và nguyệt thực toàn phần 14/3/2025, 7/9/2025, 3/3/2026 trong vòng 5 phút; khớp ngày xung đối Sao Hoả (16/1/2025), Sao Thổ (21/9/2025), Sao Mộc (10/1/2026) và giao hội dưới Sao Kim (23/3/2025).',
    en: 'Locked in `packages/sim-core/test/events.test.ts` and `timescales.test.ts`: reproduces greatest eclipse of 2023-10-14 (annular), 2024-04-08 (total), 2026-08-12 (total) and total lunar eclipses 2025-03-14, 2025-09-07, 2026-03-03 within 5 min; reproduces Mars (2025-01-16), Saturn (2025-09-21), Jupiter (2026-01-10) oppositions and Venus inferior conjunction (2025-03-23).',
  },
  validation: { vi: [], en: [] },
  errors: { vi: [], en: [] },
  limitations: {
    vi: [
      'TODO: cần xác minh — chưa tính phần tử Besselian và vùng nhìn thấy nhật thực tại từng địa phương trên mặt đất.',
      'TODO: cần xác minh — chưa cộng hệ số mở rộng bóng khí quyển Danjon cho nguyệt thực, nên một số nguyệt thực nửa tối rất nông có thể khác danh mục NASA.',
      'TODO: cần xác minh — chưa tính giao hội giữa hai hành tinh với nhau hoặc ly giác cực đại của hành tinh trong.',
    ],
    en: [
      'TODO: needs verification — Besselian elements and local ground visibility paths/contact times for solar eclipses are not yet implemented.',
      'TODO: needs verification — Danjon’s empirical atmospheric shadow enlargement for lunar eclipses is omitted, so very shallow penumbral eclipses may differ from NASA tables.',
      'TODO: needs verification — planet–planet conjunctions and greatest elongations of inferior planets are not yet computed.',
    ],
  },
  references: [
    'Meeus, J. (1998). Astronomical Algorithms, 2nd ed., Willmann-Bell, ch. 7, 36, 47, 49, 54.',
    'Bretagnon, P. & Francou, G. (1988). VSOP87 solutions. A&A 202, 309.',
    'Espenak, F. & Meeus, J. NASA Five Millennium Canon of Solar & Lunar Eclipses; Delta T tables.',
    'IAU 1991 Resolution A4 / IAU 2000 Resolution B1.9 (TT and UT1); ITU-R TF.460.',
  ],
};

export const VIEW_BUNDLE: Record<OrreryView, { meta: ModuleMeta; lesson: Lesson; card: ModelCard }> = {
  system: {
    meta: {
      id: 'orrery-system',
      code: 'Orrery · E1',
      group: 'E',
      fidelity: 'A',
      ready: true,
      title: { vi: 'Hệ Mặt Trời 3D theo thời gian thực', en: 'Real-Time 3D Solar System' },
      summary: {
        vi: 'Tám hành tinh theo VSOP87 và 17 vệ tinh lớn, hướng trục quay IAU, ánh sáng và bóng nhật/nguyệt thực kiểu Celestia.',
        en: 'The eight planets from VSOP87 and 17 major moons, IAU spin axes, Celestia-style lighting and eclipse shadows.',
      },
    },
    lesson: solarLesson,
    card: solarCard,
  },
  moon: {
    meta: {
      id: 'orrery-moon',
      code: 'Orrery · A3',
      group: 'A',
      fidelity: 'A',
      ready: true,
      title: { vi: 'Pha Mặt Trăng & Nhật/Nguyệt thực', en: 'Lunar Phases & Eclipses' },
      summary: {
        vi: 'Góc nhìn từ cực Bắc hoàng đạo, toàn cảnh chân trời và hình dạng pha theo thời gian thực, kèm giờ mọc/lặn và các pha sắp tới.',
        en: 'North ecliptic pole view, horizon panorama and real-time phase appearance, with rise/set times and upcoming phases.',
      },
    },
    lesson: moonLesson,
    card: moonCard,
  },
  light: {
    meta: {
      id: 'orrery-light',
      code: 'Orrery · F3',
      group: 'F',
      fidelity: 'A',
      ready: true,
      title: { vi: 'Thời gian ánh sáng trong Hệ Mặt Trời & vũ trụ', en: 'Light-Travel Time Across Space' },
      summary: {
        vi: 'Bắn một tia sáng tới Mặt Trăng, các hành tinh theo khoảng cách tại ngày đã chọn, các sao gần và thiên hà Andromeda.',
        en: 'Fire a beam of light to the Moon, planets at the selected date’s distances, nearby stars and Andromeda.',
      },
    },
    lesson: lightLesson,
    card: lightCard,
  },
  events: {
    meta: {
      id: 'orrery-events',
      code: 'Orrery · Lịch',
      group: 'E',
      fidelity: 'B',
      ready: true,
      title: { vi: 'Lịch sự kiện thiên văn', en: 'Astronomical Event Calendar' },
      summary: {
        vi: 'Nhật thực, nguyệt thực, xung đối và giao hội hành tinh tính trực tiếp bằng @usac/sim-core (VSOP87 + Meeus).',
        en: 'Solar & lunar eclipses, planetary oppositions and conjunctions computed directly by @usac/sim-core (VSOP87 + Meeus).',
      },
    },
    lesson: eventsLesson,
    card: eventsCard,
  },
};
