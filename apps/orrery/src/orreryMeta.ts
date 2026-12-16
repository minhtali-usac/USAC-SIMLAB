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
        vi: 'Tính trực tiếp từ syzygy Meeus chương 49, vị trí Trái Đất VSOP87 và vị trí Mặt Trăng Meeus chương 47 bằng hình học nón bóng tối / nửa tối của các thiên thể hình cầu. Thời điểm cực đại lệch dưới 30 giây so với danh mục NASA.',
        en: 'Computed directly from Meeus ch. 49 syzygies, VSOP87 Earth and Meeus ch. 47 Moon via spherical umbra/penumbra cone geometry. Greatest-eclipse instants agree with the NASA catalogue to within 30 seconds.',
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
      'Mặt Trăng là hình cầu bán kính trung bình, không xét núi và thung lũng ở rìa. Giờ địa phương tính với Trái Đất dẹt WGS84, mực nước biển.',
      'Bóng Trái Đất trong nguyệt thực được mở rộng theo quy tắc Danjon như danh mục NASA.',
      'Sau 2025, ΔT là dự báo: giữ 69,2 s tới 2027, tăng đều tới 93 s vào năm 2050, rồi theo đa thức Espenak & Meeus tới 2150.',
    ],
    en: [
      'The Moon is a sphere of mean radius, without limb mountains or valleys. Local times use the WGS84 ellipsoid at sea level.',
      'Earth’s shadow in lunar eclipses is enlarged by Danjon’s rule, as in the NASA catalogue.',
      'After 2025 ΔT is a forecast: 69.2 s until 2027, rising steadily to 93 s in 2050, then the Espenak & Meeus polynomial to 2150.',
    ],
  },
  validity: {
    vi: ['Hành tinh (VSOP87): 1800–2200.', 'Mặt Trăng & thực: 1900–2100.'],
    en: ['Planets (VSOP87): 1800–2200.', 'Moon & eclipses: 1900–2100.'],
  },
  validationText: {
    vi: `Khoá trong \`packages/sim-core/test/local-eclipse.test.ts\`, \`events.test.ts\` và \`timescales.test.ts\`.

- **Danh mục NASA:** 5 nhật thực và 6 nguyệt thực trong 2024–2070 lệch dưới 30 giây; độ lớn nguyệt thực lệch dưới 0,004.
- **Giờ tại một nơi:** thời gian toàn phần trên đường trung tâm ngày 8/4/2024 và 11/4/2070 lệch 1–4 giây so với bảng NASA.
- **Ly giác cực đại:** cả 7 lần của Sao Thuỷ và Sao Kim trong năm 2026 khớp Đài Thiên văn Quốc gia Nhật Bản (NAOJ) tới 1,5′.
- **Xung đối, giao hội:** khớp ngày của Sao Hoả (16/1/2025), Sao Thổ (21/9/2025), Sao Mộc (10/1/2026), Sao Kim (23/3/2025) và lần Sao Mộc gặp Sao Thổ 21/12/2020.`,
    en: `Locked in \`packages/sim-core/test/local-eclipse.test.ts\`, \`events.test.ts\` and \`timescales.test.ts\`.

- **NASA catalogues:** 5 solar and 6 lunar eclipses in 2024–2070 agree within 30 seconds; lunar magnitudes within 0.004.
- **Times at one place:** central-line totality on 2024-04-08 and 2070-04-11 differs by 1–4 seconds from the NASA tables.
- **Greatest elongations:** all 7 of Mercury and Venus in 2026 match the National Astronomical Observatory of Japan (NAOJ) to 1.5′.
- **Oppositions, conjunctions:** dates match for Mars (2025-01-16), Saturn (2025-09-21), Jupiter (2026-01-10), Venus (2025-03-23) and the Jupiter–Saturn meeting of 2020-12-21.`,
  },
  validation: { vi: [], en: [] },
  errors: { vi: [], en: [] },
  limitations: {
    vi: [
      '“Nhật thực kế tiếp ở Việt Nam” được dò tại 25 tỉnh lỵ và thành phố, không quét mọi điểm trên bản đồ. Một dải bóng hẹp đi giữa các điểm này có thể bị bỏ sót.',
      'Rìa dải toàn phần có thể lệch vài km, vì không xét địa hình rìa Mặt Trăng. Ở sát rìa dải, đừng dùng kết quả này để chọn chỗ quan sát.',
      'Càng xa hiện tại, giờ nhật thực càng phụ thuộc vào dự báo ΔT. Sai 10 giây ΔT làm bóng lệch khoảng 4 km về phía đông hoặc tây ở xích đạo.',
      'Không xét thời tiết, địa hình và chiều cao của người quan sát.',
    ],
    en: [
      '“Next eclipse in Viet Nam” is searched at 25 cities, not at every point of the map. A narrow path between them could be missed.',
      'The edge of the path of totality can be off by a few km, because the lunar limb profile is ignored. Do not use this to pick a site close to the edge.',
      'The further ahead, the more eclipse times depend on the ΔT forecast. A 10-second error in ΔT moves the shadow about 4 km east or west at the equator.',
      'Weather, terrain and observer height are not considered.',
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
