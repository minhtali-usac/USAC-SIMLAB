import type { Lesson, ModelCard } from '@usac/ui-kit';

export const lesson: Lesson = {
  objectives: {
    vi: [
      'Giải thích nguyên nhân vật lý của nhiễu loạn J₂ từ độ dẹt xích đạo của Trái Đất.',
      'Tính tốc độ tiến động nút Ω̇ và tiến động cận điểm ω̇ theo công thức thế kỷ bậc nhất của Vallado.',
      'Xác định độ nghiêng cần thiết của quỹ đạo đồng bộ Mặt Trời (SSO) theo độ cao và giải thích vì sao SSO phải là quỹ đạo nghịch hành (i > 90°).',
      'Giải thích độ nghiêng tới hạn 63,43° (quỹ đạo Molniya) nơi cận điểm không quay.',
    ],
    en: [
      'Explain the physical origin of the J₂ perturbation from Earth’s equatorial bulge.',
      'Compute first-order secular nodal precession Ω̇ and apsidal precession ω̇ using Vallado’s formulae.',
      'Determine the inclination required for a Sun-synchronous orbit (SSO) vs altitude and explain why SSO must be retrograde (i > 90°).',
      'Explain the critical inclination 63.43° (Molniya orbit) where the line of apsides does not precess.',
    ],
  },
  durationMin: 35,
  prerequisites: {
    vi: 'Quỹ đạo Kepler (B1), sáu phần tử quỹ đạo cổ điển (a, e, i, Ω, ω, ν).',
    en: 'Kepler orbits (B1) and the six classical orbital elements (a, e, i, Ω, ω, ν).',
  },
  background: [
    {
      title: { vi: '1. Độ dẹt Trái Đất và hệ số J₂', en: '1. Earth’s oblateness and J₂' },
      body: {
        vi: 'Trái Đất tự quay nên hơi phình ra ở xích đạo (bán kính xích đạo lớn hơn bán kính cực khoảng 21 km). Phần phình xích đạo này tạo ra số hạng điều hoà đới bậc hai $J_2 \\approx 1{,}0826267 \\times 10^{-3}$ (EGM2008/IERS) trong thế hấp dẫn:\n\n$$U(r, \\phi) = -\\frac{\\mu}{r} + \\frac{\\mu J_2 R_e^2}{2r^3}\\left(3\\sin^2\\phi - 1\\right).$$\n\nMô-men lực do phần phình xích đạo tác dụng lên mặt phẳng quỹ đạo làm **đường nút quay đều** (tiến động nút) và làm **trục cận điểm–viễn điểm quay** trong mặt phẳng quỹ đạo.',
        en: 'Earth’s rotation produces an equatorial bulge (equatorial radius exceeds polar radius by ~21 km). This bulge adds the second zonal harmonic $J_2 \\approx 1.0826267 \\times 10^{-3}$ (EGM2008/IERS) to the gravitational potential:\n\n$$U(r, \\phi) = -\\frac{\\mu}{r} + \\frac{\\mu J_2 R_e^2}{2r^3}\\left(3\\sin^2\\phi - 1\\right).$$\n\nThe torque from the equatorial bulge causes the **line of nodes to precess** (nodal precession) and rotates the **line of apsides** inside the orbital plane.',
      },
    },
    {
      title: { vi: '2. Tiến động nút, tiến động cận điểm và quỹ đạo đồng bộ Mặt Trời', en: '2. Nodal & apsidal precession and Sun-synchronous orbits' },
      body: {
        vi: 'Theo Vallado (ấn bản 4, §9.6.1, các phương trình 9-37 và 9-41), với $p = a(1-e^2)$ và $n = \\sqrt{\\mu/a^3}$:\n\n$$\\dot\\Omega = -\\frac{3}{2}\\,J_2\\,n\\left(\\frac{R_e}{p}\\right)^2\\cos i, \\qquad \\dot\\omega = \\frac{3}{4}\\,J_2\\,n\\left(\\frac{R_e}{p}\\right)^2(4 - 5\\sin^2 i).$$\n\n- **Quỹ đạo thuận hành** ($i < 90^\\circ$): $\\dot\\Omega < 0$, đường nút lùi về phía tây (ISS: $\\approx -4{,}98^\\circ$/ngày).\n- **Quỹ đạo cực** ($i = 90^\\circ$): $\\cos i = 0 \\Rightarrow \\dot\\Omega = 0$.\n- **Quỹ đạo đồng bộ Mặt Trời (SSO)**: đặt $\\dot\\Omega = +360^\\circ / 365{,}256\\text{ ngày} \\approx +0{,}9856^\\circ$/ngày để mặt phẳng quỹ đạo luôn giữ góc không đổi với Mặt Trời. Vì $\\dot\\Omega > 0$ đòi hỏi $\\cos i < 0$, mọi SSO đều **nghịch hành** ($i \\approx 97^\\circ\\text{–}102^\\circ$ ở LEO), và không tồn tại trên độ cao $\\approx 5\\,974$ km (quỹ đạo tròn).\n- **Độ nghiêng tới hạn**: $4 - 5\\sin^2 i = 0 \\Rightarrow i_{\\rm crit} = \\arcsin\\sqrt{4/5} \\approx 63{,}435^\\circ$ (và $116{,}565^\\circ$). Tại đây $\\dot\\omega = 0$, giúp vệ tinh Molniya giữ viễn điểm cố định trên bán cầu Bắc.',
        en: 'From Vallado (4th ed., §9.6.1, Eqs. 9-37 and 9-41), with $p = a(1-e^2)$ and $n = \\sqrt{\\mu/a^3}$:\n\n$$\\dot\\Omega = -\\frac{3}{2}\\,J_2\\,n\\left(\\frac{R_e}{p}\\right)^2\\cos i, \\qquad \\dot\\omega = \\frac{3}{4}\\,J_2\\,n\\left(\\frac{R_e}{p}\\right)^2(4 - 5\\sin^2 i).$$\n\n- **Prograde orbits** ($i < 90^\\circ$): $\\dot\\Omega < 0$, westward nodal regression (ISS: $\\approx -4.98^\\circ$/day).\n- **Polar orbits** ($i = 90^\\circ$): $\\cos i = 0 \\Rightarrow \\dot\\Omega = 0$.\n- **Sun-synchronous orbits (SSO)**: require $\\dot\\Omega = +360^\\circ / 365.256\\text{ d} \\approx +0.9856^\\circ$/day so the orbital plane keeps a constant angle to the Sun. Because $\\dot\\Omega > 0$ needs $\\cos i < 0$, every SSO is **retrograde** ($i \\approx 97^\\circ\\text{–}102^\\circ$ in LEO) and no circular SSO exists above $\\approx 5{,}974$ km.\n- **Critical inclination**: $4 - 5\\sin^2 i = 0 \\Rightarrow i_{\\rm crit} = \\arcsin\\sqrt{4/5} \\approx 63.435^\\circ$ (and $116.565^\\circ$). Here $\\dot\\omega = 0$, allowing Molniya satellites to keep apogee over the northern hemisphere.',
      },
    },
  ],
  activities: [
    {
      title: { vi: 'Thử nghiệm 1 - Quỹ đạo đồng bộ Mặt Trời Landsat 8', en: 'Experiment 1 - Landsat 8 Sun-synchronous orbit' },
      text: {
        vi: 'Chọn cấu hình mẫu Landsat 8 (705 km). Kiểm tra độ nghiêng SSO tính được (~98,21°) và tốc độ tiến động nút (+0,9856°/ngày). Tăng độ cao lên 1 200 km: độ nghiêng SSO phải tăng hay giảm?',
        en: 'Choose the Landsat 8 preset (705 km). Check the computed SSO inclination (~98.21°) and nodal rate (+0.9856°/day). Raise altitude to 1,200 km: must SSO inclination increase or decrease?',
      },
      params: { tab: 'j2', j2p: 'landsat8' },
    },
    {
      title: { vi: 'Thử nghiệm 2 - Quỹ đạo Molniya tại độ nghiêng tới hạn', en: 'Experiment 2 - Molniya orbit at critical inclination' },
      text: {
        vi: 'Chọn cấu hình mẫu Molniya (63,43°). Quan sát ω̇ ≈ 0°/ngày, rồi dịch độ nghiêng lên 70° hoặc xuống 55° để thấy cận điểm bắt đầu quay ngược hoặc cùng chiều.',
        en: 'Choose the Molniya preset (63.43°). Observe ω̇ ≈ 0°/day, then nudge inclination to 70° or 55° to see apsidal precession switch sign.',
      },
      params: { tab: 'j2', j2p: 'molniya' },
    },
    {
      title: { vi: 'Thử nghiệm 3 - Đối chiếu tích phân số 3D (DOPRI5)', en: 'Experiment 3 - 3D numerical cross-check (DOPRI5)' },
      text: {
        vi: 'Ở cấp Chuyên sâu, bấm nút “Chạy kiểm chứng 3D DOPRI5 (5 vòng)” để tích phân trực tiếp gia tốc J₂ 3D và kiểm tra bảo toàn năng lượng E_J2, h_z cùng độ lệch ΔΩ so với công thức thế kỷ.',
        en: 'At Advanced level, press “Run 3D DOPRI5 check (5 orbits)” to integrate the 3D J₂ acceleration directly and check conservation of E_J2, h_z and ΔΩ against the secular formula.',
      },
      params: { tab: 'j2', j2p: 'iss' },
    },
  ],
  quiz: [
    {
      q: { vi: 'Vì sao mọi quỹ đạo đồng bộ Mặt Trời quanh Trái Đất đều có độ nghiêng lớn hơn 90°?', en: 'Why does every Earth Sun-synchronous orbit have inclination above 90°?' },
      options: [
        { vi: 'Cần cos(i) < 0 để Ω̇ dương (+0,9856°/ngày, cùng chiều chuyển động quanh Mặt Trời)', en: 'cos(i) < 0 is needed for positive Ω̇ (+0.9856°/day, matching Earth’s orbit around the Sun)' },
        { vi: 'Vì tên lửa chỉ phóng được về hướng tây', en: 'Because rockets can only launch westward' },
        { vi: 'Vì J₂ của Trái Đất có dấu âm', en: 'Because Earth’s J₂ is negative' },
      ],
      answer: 0,
      explain: {
        vi: 'Do dấu trừ trong $\\dot\\Omega = -\\tfrac32 J_2 n (R_e/p)^2 \\cos i$, muốn $\\dot\\Omega > 0$ phải chọn $\\cos i < 0$, tức $i > 90^\\circ$.',
        en: 'Because of the minus sign in $\\dot\\Omega = -\\tfrac32 J_2 n (R_e/p)^2 \\cos i$, positive $\\dot\\Omega$ requires $\\cos i < 0$, i.e. $i > 90^\\circ$.',
      },
    },
    {
      q: { vi: 'Tại độ nghiêng tới hạn 63,43°, đại lượng nào bằng 0 ở bậc nhất theo J₂?', en: 'At the critical inclination 63.43°, which rate vanishes to first order in J₂?' },
      options: [
        { vi: 'Tốc độ tiến động cận điểm ω̇', en: 'Apsidal precession rate ω̇' },
        { vi: 'Tốc độ tiến động nút Ω̇', en: 'Nodal precession rate Ω̇' },
        { vi: 'Tốc độ quỹ đạo v', en: 'Orbital speed v' },
      ],
      answer: 0,
      explain: {
        vi: '$4 - 5\\sin^2 i = 0 \\Rightarrow \\dot\\omega = 0$; trong khi $\\dot\\Omega$ vẫn khác 0.',
        en: '$4 - 5\\sin^2 i = 0 \\Rightarrow \\dot\\omega = 0$, whereas $\\dot\\Omega$ remains non-zero.',
      },
    },
  ],
  instructor: {
    vi: 'Nguồn: Vallado (2013) 4th ed. §8.6.1, §9.6.1, §11.4.1; Curtis (2020) 4th ed. §4.7, §10.6; NASA Landsat 8 Mission Fact Sheet; NASA ISS Reference. Không tải TLE trực tiếp từ mạng trong Gate 2 (ngoài phạm vi).',
    en: 'References: Vallado (2013) 4th ed. §8.6.1, §9.6.1, §11.4.1; Curtis (2020) 4th ed. §4.7, §10.6; NASA Landsat 8 Mission Fact Sheet; NASA ISS Reference. Live TLE fetching is out of scope for Gate 2.',
  },
};

export const card: ModelCard = {
  parts: [
    {
      fidelity: 'A',
      label: { vi: 'Mức A - Công thức thế kỷ J₂ bậc nhất & tích phân 3D J₂ (float64)', en: 'Level A - First-order J₂ secular rates & 3D J₂ propagation (float64)' },
      body: {
        vi: 'Tốc độ tiến động nút Ω̇, cận điểm ω̇, dị thường trung bình Ṁ₀ và điều kiện đồng bộ Mặt Trời tính bằng float64 trong `packages/sim-core/src/orbits/j2.ts` theo Vallado 4th ed. §9.6.1 & §11.4.1. Gia tốc 3D J₂ (Vallado Eq. 8-24) tích phân bằng DOPRI5 để đối chiếu độc lập.',
        en: 'Secular nodal rate Ω̇, apsidal rate ω̇, mean-anomaly drift Ṁ₀ and Sun-synchronous inclination are computed in float64 in `packages/sim-core/src/orbits/j2.ts` per Vallado 4th ed. §9.6.1 & §11.4.1. Full 3D J₂ acceleration (Vallado Eq. 8-24) is integrated with DOPRI5 as an independent cross-check.',
      },
    },
    {
      fidelity: 'C',
      label: { vi: 'Mức C - Hình chiếu 3D mặt phẳng quỹ đạo và độ dẹt Trái Đất', en: 'Level C - 3D-projected orbital plane and Earth oblateness drawing' },
      body: {
        vi: 'Vòng phình xích đạo vẽ nhấn mạnh để trực quan (độ dẹt thật của Trái Đất là 1/298,257 ≈ 0,34%, gần như không nhận ra bằng mắt thường); tốc độ tua tiến động được phóng đại theo thời gian mô phỏng.',
        en: 'The equatorial bulge ring is highlighted visually (Earth’s true flattening 1/298.257 ≈ 0.34% is barely visible by eye); precession animation runs at accelerated simulated time.',
      },
    },
  ],
  fidelityNote: { vi: 'Mức A, C là phân loại nội bộ của USAC SimLab.', en: 'Levels A and C are USAC SimLab’s internal scale.' },
  equations: [],
  methods: [
    {
      title: { vi: '1. Tốc độ thế kỷ bậc nhất theo J₂ (Vallado Eqs. 9-37, 9-41, 9-42)', en: '1. First-order secular J₂ rates (Vallado Eqs. 9-37, 9-41, 9-42)' },
      tex: [
        '\\dot\\Omega = -\\frac{3}{2} J_2 n \\left(\\frac{R_e}{p}\\right)^2 \\cos i,\\qquad \\dot\\omega = \\frac{3}{4} J_2 n \\left(\\frac{R_e}{p}\\right)^2 (4 - 5\\sin^2 i)',
        '\\dot M_0 = \\frac{3}{4} J_2 n \\left(\\frac{R_e}{p}\\right)^2 \\sqrt{1-e^2}\\,(3\\cos^2 i - 1),\\qquad p = a(1-e^2)',
      ],
      body: {
        vi: 'Hằng số lấy từ `units/constants.ts`: $GM_\\oplus = 3{,}986004418\\times10^{14}$ m³/s² (IERS 2010/WGS84), $R_e = 6\\,378{,}1$ km (IAU 2015 Res. B3), $J_2 = 1{,}0826267\\times10^{-3}$ (EGM2008/IERS).',
        en: 'Constants from `units/constants.ts`: $GM_\\oplus = 3.986004418\\times10^{14}$ m³/s² (IERS 2010/WGS84), $R_e = 6{,}378.1$ km (IAU 2015 Res. B3), $J_2 = 1.0826267\\times10^{-3}$ (EGM2008/IERS).',
      },
    },
    {
      title: { vi: '2. Điều kiện đồng bộ Mặt Trời (Vallado §11.4.1)', en: '2. Sun-synchronous condition (Vallado §11.4.1)' },
      tex: ['\\cos i_{\\rm SSO} = -\\frac{\\dot\\Omega_{\\rm SS}}{\\tfrac32 J_2 n (R_e/p)^2},\\qquad \\dot\\Omega_{\\rm SS} = \\frac{2\\pi}{365{,}256363\\text{ d}} \\approx 0{,}98561^\\circ/\\text{d}'],
      body: {
        vi: 'Dùng năm sao (`SIDEREAL_YEAR_DAYS`, Astronomical Almanac J2000). Nếu dùng năm chí tuyến 365,24219 ngày (0,98565°/ngày), độ nghiêng SSO chỉ lệch $< 0{,}0004^\\circ$.',
        en: 'Uses the sidereal year (`SIDEREAL_YEAR_DAYS`, Astronomical Almanac J2000). Using the tropical year 365.24219 d (0.98565°/day) shifts SSO inclination by $< 0.0004^\\circ$.',
      },
    },
    {
      title: { vi: '3. Gia tốc J₂ 3D & đại lượng bảo toàn (Vallado Eq. 8-24)', en: '3. 3D J₂ acceleration & invariants (Vallado Eq. 8-24)' },
      tex: ['\\mathbf a_{J2} = -\\frac{3}{2}\\frac{J_2 \\mu R_e^2}{r^5}\\begin{pmatrix} x(1-5z^2/r^2) \\\\ y(1-5z^2/r^2) \\\\ z(3-5z^2/r^2) \\end{pmatrix}'],
      body: {
        vi: 'Thế đối xứng trục bảo toàn chính xác năng lượng riêng $E_{J2}$ và thành phần $h_z = x v_y - y v_x$.',
        en: 'The axisymmetric potential exactly conserves specific energy $E_{J2}$ and polar angular momentum $h_z = x v_y - y v_x$.',
      },
    },
  ],
  assumptions: {
    vi: [
      'Chỉ xét số hạng điều hoà đới J₂ (bỏ qua J₃, J₄, điều hoà kinh tuyến, lực cản khí quyển, áp suất bức xạ Mặt Trời và nhiễu loạn Mặt Trăng/Mặt Trời).',
      'Công thức thế kỷ Ω̇, ω̇ là trung bình bậc nhất theo J₂; phần tử dao động tức thời còn dao động chu kỳ ngắn cỡ O(J₂).',
    ],
    en: [
      'Includes only the zonal harmonic J₂ (neglects J₃, J₄, tesseral harmonics, atmospheric drag, solar radiation pressure and third-body perturbations).',
      'Secular Ω̇ and ω̇ formulas are first-order orbit averages; osculating elements also carry O(J₂) short-period oscillations.',
    ],
  },
  validity: {
    vi: ['Quỹ đạo liên kết quanh Trái Đất: $a(1-e) > R_e$, $0 \\le e < 1$.', 'Quỹ đạo tròn SSO tồn tại tới độ cao $\\approx 5\\,974$ km ($a_{\\max} \\approx 12\\,352$ km).'],
    en: ['Bound Earth orbits: $a(1-e) > R_e$, $0 \\le e < 1$.', 'Circular SSO exists up to altitude $\\approx 5{,}974$ km ($a_{\\max} \\approx 12{,}352$ km).'],
  },
  validationText: {
    vi: 'Khoá trong `packages/sim-core/test/j2-b5.test.ts`:\n\n- **Landsat 8 (705 km tròn, NASA Fact Sheet 98,2°):** tính được $i_{\\rm SSO} = 98{,}21^\\circ$, chu kỳ 98,88 phút, $\\dot\\Omega = +0{,}9856^\\circ$/ngày.\n- **ISS (408 km, 51,64°, NASA ISS Reference):** $\\dot\\Omega = -4{,}98^\\circ$/ngày.\n- **Molniya (độ nghiêng tới hạn $63{,}4349^\\circ$):** $|\\dot\\omega| < 10^{-12}$ °/ngày.\n- **Đối chiếu DOPRI5 3D (10 vòng SSO):** bảo toàn $E_{J2}$ và $h_z$ tới $< 10^{-10}$; độ dịch $\\Delta\\Omega$ số khớp công thức thế kỷ trong phạm vi dao động chu kỳ ngắn $< 0{,}05^\\circ$.',
    en: 'Locked in `packages/sim-core/test/j2-b5.test.ts`:\n\n- **Landsat 8 (705 km circular, NASA Fact Sheet 98.2°):** gives $i_{\\rm SSO} = 98.21^\\circ$, period 98.88 min, $\\dot\\Omega = +0.9856^\\circ$/day.\n- **ISS (408 km, 51.64°, NASA ISS Reference):** $\\dot\\Omega = -4.98^\\circ$/day.\n- **Molniya (critical inclination $63.4349^\\circ$):** $|\\dot\\omega| < 10^{-12}$ deg/day.\n- **3D DOPRI5 cross-check (10 SSO orbits):** conserves $E_{J2}$ and $h_z$ to $< 10^{-10}$; numerical $\\Delta\\Omega$ matches the secular formula within $< 0.05^\\circ$ short-period oscillation.',
  },
  validation: { vi: [], en: [] },
  errors: { vi: [], en: [] },
  limitations: {
    vi: [
      'Không có lực cản khí quyển (rất quan trọng dưới ~500 km), không có tải TLE trực tiếp từ mạng (ngoài phạm vi Gate 2).',
      'Chưa bao gồm giới hạn Roche và lực thuỷ triều (phần còn lại của B5).',
    ],
    en: [
      'No atmospheric drag (significant below ~500 km) and no live TLE network fetch (out of Gate 2 scope).',
      'Does not yet include the Roche limit and tidal forces (remaining part of B5).',
    ],
  },
  references: [
    'Vallado, D. A. (2013). Fundamentals of Astrodynamics and Applications, 4th ed., §8.6.1, §9.6.1, §11.4.1.',
    'Curtis, H. D. (2020). Orbital Mechanics for Engineering Students, 4th ed., §4.7, §10.6.',
    'IERS Conventions (2010) / EGM2008 (GM_EARTH, J2_EARTH); IAU 2015 Resolution B3 (R_EARTH).',
    'NASA Landsat 8 Mission Fact Sheet; NASA ISS Reference.',
  ],
};
