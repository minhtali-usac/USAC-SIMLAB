import type { Lesson, ModelCard } from '@usac/ui-kit';

export const lesson: Lesson = {
  objectives: {
    vi: [
      'Phân biệt hai bề mặt đặc trưng của hố đen quay Kerr: chân trời sự kiện $r_+ = M + \\sqrt{M^2 - a^2}$ và biên ngoài của ergosphere $r_{\\rm erg}(\\theta) = M + \\sqrt{M^2 - a^2\\cos^2\\theta}$.',
      'Giải thích hiện tượng kéo hệ quy chiếu (frame dragging) với tốc độ góc $\\omega(r, \\theta) = 2Mar/A$ và vì sao không có vật nào đứng yên được bên trong ergosphere.',
      'So sánh ISCO và quỹ đạo photon thuận chiều (prograde) với ngược chiều (retrograde) khi spin $a/M$ tăng từ 0 tới 1.',
      'Nhận diện bốn đại lượng bảo toàn của geodesic Kerr: năng lượng $E$, mômen động lượng trục $L_z$, hằng số Carter $Q$ và chuẩn 4-vận tốc $g^{\\mu\\nu}p_\\mu p_\\nu = -\\mu^2$.',
    ],
    en: [
      'Distinguish the two key surfaces of a rotating Kerr black hole: the event horizon $r_+ = M + \\sqrt{M^2 - a^2}$ and the outer ergosphere $r_{\\rm erg}(\\theta) = M + \\sqrt{M^2 - a^2\\cos^2\\theta}$.',
      'Explain frame dragging at angular rate $\\omega(r, \\theta) = 2Mar/A$ and why no static observer can exist inside the ergosphere.',
      'Compare prograde and retrograde ISCO and photon-orbit radii as spin $a/M$ increases from 0 to 1.',
      'Identify the four conserved quantities of Kerr geodesics: energy $E$, axial angular momentum $L_z$, Carter constant $Q$ and 4-momentum norm $g^{\\mu\\nu}p_\\mu p_\\nu = -\\mu^2$.',
    ],
  },
  durationMin: 60,
  prerequisites: {
    vi: 'D2 - Geodesic Schwarzschild và thế hiệu dụng; D3 - Chân trời và mặt cầu photon.',
    en: 'D2 - Schwarzschild geodesics and effective potential; D3 - Horizon and photon sphere.',
  },
  background: [
    {
      title: { vi: '1. Không–thời gian Kerr (toạ độ Boyer–Lindquist)', en: '1. Kerr spacetime (Boyer–Lindquist coordinates)' },
      body: {
        vi: 'Hố đen quay không điện tích được mô tả bởi nghiệm Kerr (1963) với hai tham số: khối lượng $M$ và spin trên một đơn vị khối lượng $a = J/M$ ($0 \\le a \\le M$ trong đơn vị $G = c = 1$). Trong toạ độ Boyer–Lindquist $(t, r, \\theta, \\phi)$, metric phụ thuộc vào\n\n$$\\Sigma = r^2 + a^2\\cos^2\\theta,\\qquad \\Delta = r^2 - 2Mr + a^2,\\qquad A = (r^2 + a^2)^2 - a^2\\Delta\\sin^2\\theta.$$\n\nKhi $a = 0$, nghiệm thu về chính xác hình học Schwarzschild.',
        en: 'An uncharged rotating black hole is described by the Kerr solution (1963) with two parameters: mass $M$ and spin per unit mass $a = J/M$ ($0 \\le a \\le M$ in units $G = c = 1$). In Boyer–Lindquist coordinates $(t, r, \\theta, \\phi)$, the metric is built from\n\n$$\\Sigma = r^2 + a^2\\cos^2\\theta,\\qquad \\Delta = r^2 - 2Mr + a^2,\\qquad A = (r^2 + a^2)^2 - a^2\\Delta\\sin^2\\theta.$$\n\nFor $a = 0$ it reduces identically to the Schwarzschild geometry.',
      },
    },
    {
      title: { vi: '2. Chân trời sự kiện, ergosphere và kéo hệ quy chiếu', en: '2. Event horizon, ergosphere and frame dragging' },
      body: {
        vi: 'Nghiệm của $\\Delta = 0$ cho hai chân trời: $r_\\pm = M \\pm \\sqrt{M^2 - a^2}$. Biên mà $g_{tt} = 0$ là **giới hạn tĩnh (ergosphere)**:\n\n$$r_{\\rm erg}(\\theta) = M + \\sqrt{M^2 - a^2\\cos^2\\theta}.$$\n\nỞ xích đạo ($\\theta = \\pi/2$), $r_{\\rm erg} = 2M$ với mọi spin; ở hai cực ($\\theta = 0, \\pi$), ergosphere chạm chân trời $r_+$. Hệ số chéo $g_{t\\phi} \\ne 0$ kéo các hệ quy chiếu quán tính cục bộ (LNRF/ZAMO) quay với tốc độ góc $\\omega = -g_{t\\phi}/g_{\\phi\\phi} = 2Mar/A$. Bên trong ergosphere, mọi vật đều buộc phải quay cùng chiều hố đen, và tồn tại trạng thái năng lượng $E < 0$ cho quỹ đạo ngược chiều (cơ sở của quá trình Penrose).',
        en: 'The roots of $\\Delta = 0$ give two horizons: $r_\\pm = M \\pm \\sqrt{M^2 - a^2}$. The surface where $g_{tt} = 0$ is the **static limit (ergosphere)**:\n\n$$r_{\\rm erg}(\\theta) = M + \\sqrt{M^2 - a^2\\cos^2\\theta}.$$\n\nAt the equator ($\\theta = \\pi/2$), $r_{\\rm erg} = 2M$ for all spins; at the poles ($\\theta = 0, \\pi$), it touches the horizon $r_+$. The off-diagonal term $g_{t\\phi} \\ne 0$ drags locally non-rotating frames (LNRF/ZAMO) at angular rate $\\omega = -g_{t\\phi}/g_{\\phi\\phi} = 2Mar/A$. Inside the ergosphere everything must co-rotate with the hole, and retrograde orbits can carry negative energy $E < 0$ (basis of the Penrose process).',
      },
    },
    {
      title: { vi: '3. ISCO thuận/nghịch và quỹ đạo photon', en: '3. Prograde/retrograde ISCO and photon orbits' },
      body: {
        vi: 'Vì kéo hệ quy chiếu, quỹ đạo quay **thuận chiều spin** ($L_z > 0$) có thể tiến sát chân trời hơn nhiều so với quỹ đạo **ngược chiều** ($L_z < 0$). Theo Bardeen, Press & Teukolsky (1972):\n\n- Khi $a = 0$: $r_{\\rm ISCO} = 6M$, $r_{\\rm ph} = 3M$.\n- Khi $a \\to M$: $r_{\\rm ISCO}^+ \\to M$ (hiệu suất liên kết $1 - 1/\\sqrt{3} \\approx 42{,}3\\%$) trong khi $r_{\\rm ISCO}^- \\to 9M$ ($3{,}77\\%$); $r_{\\rm ph}^+ \\to M$ ($\\xi_c = +2M$) và $r_{\\rm ph}^- \\to 4M$ ($\\xi_c = -7M$).',
        en: 'Because of frame dragging, **prograde** orbits ($L_z > 0$) can approach much closer to the horizon than **retrograde** orbits ($L_z < 0$). From Bardeen, Press & Teukolsky (1972):\n\n- At $a = 0$: $r_{\\rm ISCO} = 6M$, $r_{\\rm ph} = 3M$.\n- As $a \\to M$: $r_{\\rm ISCO}^+ \\to M$ (binding efficiency $1 - 1/\\sqrt{3} \\approx 42.3\\%$) while $r_{\\rm ISCO}^- \\to 9M$ ($3.77\\%$); $r_{\\rm ph}^+ \\to M$ ($\\xi_c = +2M$) and $r_{\\rm ph}^- \\to 4M$ ($\\xi_c = -7M$).',
      },
    },
    {
      title: { vi: '4. Hằng số Carter và tích phân Hamilton', en: '4. Carter constant and Hamiltonian integration' },
      body: {
        vi: 'Ngoài $E = -p_t$, $L_z = p_\\phi$ và $2H = g^{\\mu\\nu}p_\\mu p_\\nu = -\\mu^2$, Carter (1968) tìm ra hằng số chuyển động thứ tư:\n\n$$Q = p_\\theta^2 + \\cos^2\\theta\\left[a^2(\\mu^2 - E^2) + \\frac{L_z^2}{\\sin^2\\theta}\\right].$$\n\nVới quỹ đạo xích đạo ($\\theta = \\pi/2, p_\\theta = 0$), $Q = 0$; quỹ đạo 3D nghiêng có $Q > 0$ và dao động đối xứng qua mặt phẳng xích đạo. Mô phỏng tích phân trực tiếp hệ Hamilton 6 biến $(t, r, \\theta, \\phi, p_r, p_\\theta)$ bằng DOPRI5 float64 để vượt qua mọi điểm quay ($p_r = 0, p_\\theta = 0$) trơn tru và theo dõi sai lệch $|\\Delta H|$, $|\\Delta Q|$ theo thời gian thực.',
        en: 'In addition to $E = -p_t$, $L_z = p_\\phi$ and $2H = g^{\\mu\\nu}p_\\mu p_\\nu = -\\mu^2$, Carter (1968) discovered a fourth conserved integral:\n\n$$Q = p_\\theta^2 + \\cos^2\\theta\\left[a^2(\\mu^2 - E^2) + \\frac{L_z^2}{\\sin^2\\theta}\\right].$$\n\nEquatorial orbits ($\\theta = \\pi/2, p_\\theta = 0$) have $Q = 0$; inclined 3D orbits have $Q > 0$ and oscillate symmetrically across the equatorial plane. The simulator integrates the 6-variable Hamiltonian system $(t, r, \\theta, \\phi, p_r, p_\\theta)$ directly with float64 DOPRI5 so radial and polar turning points ($p_r = 0, p_\\theta = 0$) are smooth, while monitoring $|\\Delta H|$ and $|\\Delta Q|$ live.',
      },
    },
  ],
  activities: [
    {
      title: { vi: 'Thử nghiệm 1 - ISCO dịch về phía chân trời', en: 'Experiment 1 - ISCO shifts inward' },
      text: { vi: 'Tăng spin $a/M$ từ $0$ lên $0{,}998$ (giới hạn Thorne 1974). Quan sát $r_{\\rm ISCO}^+$ giảm từ $6M$ xuống $1{,}24M$ trong khi $r_{\\rm ISCO}^-$ tăng lên gần $9M$.', en: 'Raise spin $a/M$ from $0$ to $0.998$ (Thorne 1974 limit). Watch $r_{\\rm ISCO}^+$ drop from $6M$ to $1.24M$ while $r_{\\rm ISCO}^-$ rises toward $9M$.' },
      params: { ka: 0.998, kview: 'equatorial', ktype: 'timelike', kpro: 'pro', kr0: 4.5, kv: 0.56, kth: 0 },
    },
    {
      title: { vi: 'Thử nghiệm 2 - Bắt photon bất đối xứng', en: 'Experiment 2 - Asymmetric photon capture' },
      text: { vi: 'Đặt $a/M = 0{,}99$, chế độ photon, $r_0 = 14M$, $\\sin\\alpha = 0{,}30$. So sánh hướng thuận chiều (thoát) và ngược chiều (bị bắt), đối chiếu với $\\xi_c^+ \\approx 2{,}25M$ và $\\xi_c^- \\approx -6{,}98M$.', en: 'Set $a/M = 0.99$, photon mode, $r_0 = 14M$, $\\sin\\alpha = 0.30$. Compare prograde (escapes) vs retrograde (captured) against $\\xi_c^+ \\approx 2.25M$ and $\\xi_c^- \\approx -6.98M$.' },
      params: { ka: 0.99, kview: 'equatorial', ktype: 'null', kpro: 'retro', kr0: 14, kv: 0.30, kth: 0 },
    },
    {
      title: { vi: 'Thử nghiệm 3 - Ergosphere & quỹ đạo 3D nghiêng (Q > 0)', en: 'Experiment 3 - Ergosphere & 3D inclined orbit (Q > 0)' },
      text: { vi: 'Chuyển sang “Mặt cắt ergosphere & 3D” với $a/M = 0{,}9$, $v^{(\\theta)} = 0{,}18c$. Quan sát vùng ergosphere chạm $r_+$ ở cực và phình tới $2M$ ở xích đạo, đồng thời kiểm tra $\\max|\\Delta Q|$ và $\\max|\\Delta H|$.', en: 'Switch to “Ergosphere & 3D” with $a/M = 0.9$, $v^{(\\theta)} = 0.18c$. Observe the ergosphere touching $r_+$ at the poles and bulging to $2M$ at the equator, while checking $\\max|\\Delta Q|$ and $\\max|\\Delta H|$.' },
      params: { ka: 0.9, kview: 'meridional', ktype: 'timelike', kpro: 'pro', kr0: 10, kv: 0.30, kth: 0.18, kspan: 1200 },
    },
  ],
  quiz: [
    {
      q: { vi: 'Ở mặt phẳng xích đạo ($\\theta = \\pi/2$), bán kính biên ngoài của ergosphere là:', en: 'In the equatorial plane ($\\theta = \\pi/2$), the outer ergosphere radius is:' },
      options: [{ vi: '$2M$ với mọi $0 \\le a \\le M$', en: '$2M$ for all $0 \\le a \\le M$' }, { vi: '$r_+ = M + \\sqrt{M^2 - a^2}$', en: '$r_+ = M + \\sqrt{M^2 - a^2}$' }, { vi: '$6M$', en: '$6M$' }],
      answer: 0,
      explain: { vi: '$r_{\\rm erg}(\\theta) = M + \\sqrt{M^2 - a^2\\cos^2\\theta}$; tại $\\theta = \\pi/2$, $\\cos\\theta = 0$ nên $r_{\\rm erg} = 2M$.', en: '$r_{\\rm erg}(\\theta) = M + \\sqrt{M^2 - a^2\\cos^2\\theta}$; at $\\theta = \\pi/2$, $\\cos\\theta = 0$ so $r_{\\rm erg} = 2M$.' },
    },
    {
      q: { vi: 'Với hố đen Kerr cực đại ($a = M$), bán kính ISCO thuận chiều và ngược chiều lần lượt là:', en: 'For an extremal Kerr black hole ($a = M$), the prograde and retrograde ISCO radii are:' },
      options: [{ vi: '$1M$ và $9M$', en: '$1M$ and $9M$' }, { vi: '$2M$ và $6M$', en: '$2M$ and $6M$' }, { vi: '$3M$ và $6M$', en: '$3M$ and $6M$' }],
      answer: 0,
      explain: { vi: 'Theo Bardeen, Press & Teukolsky (1972) eq. (2.21), $r_{\\rm ISCO}^+ \\to 1M$ và $r_{\\rm ISCO}^- \\to 9M$.', en: 'From Bardeen, Press & Teukolsky (1972) eq. (2.21), $r_{\\rm ISCO}^+ \\to 1M$ and $r_{\\rm ISCO}^- \\to 9M$.' },
    },
    {
      q: { vi: 'Hằng số Carter $Q$ bằng 0 khi nào?', en: 'When is the Carter constant $Q$ equal to zero?' },
      options: [{ vi: 'Quỹ đạo nằm trong mặt phẳng xích đạo ($\\theta = \\pi/2, p_\\theta = 0$)', en: 'For orbits confined to the equatorial plane ($\\theta = \\pi/2, p_\\theta = 0$)' }, { vi: 'Khi $a = 0$ với mọi góc nghiêng', en: 'Whenever $a = 0$ at any inclination' }],
      answer: 0,
      explain: { vi: 'Với $a = 0$, $Q = p_\\theta^2 + L_z^2\\cot^2\\theta = L^2 - L_z^2 \\ge 0$, chỉ bằng 0 trên mặt phẳng xích đạo.', en: 'When $a = 0$, $Q = p_\\theta^2 + L_z^2\\cot^2\\theta = L^2 - L_z^2 \\ge 0$, which vanishes only in the equatorial plane.' },
    },
  ],
  instructor: {
    vi: 'Lưu ý Gate 3: mô-đun Kerr đang ở trạng thái chờ chuyên gia thuyết tương đối rộng rà soát độc lập trước khi công bố chính thức. Tài liệu gốc: Bardeen, Press & Teukolsky (1972) ApJ 178, 347; Chandrasekhar (1983) The Mathematical Theory of Black Holes, ch. 7; Carter (1968) Phys. Rev. 174, 1559; Misner, Thorne & Wheeler (1973) Gravitation, ch. 33.',
    en: 'Gate 3 notice: the Kerr module is awaiting independent review by a General Relativity specialist prior to formal publication. Primary references: Bardeen, Press & Teukolsky (1972) ApJ 178, 347; Chandrasekhar (1983) The Mathematical Theory of Black Holes, ch. 7; Carter (1968) Phys. Rev. 174, 1559; Misner, Thorne & Wheeler (1973) Gravitation, ch. 33.',
  },
};

/** Model Card · Horizon Kerr (Gate 3 — CONDITIONAL pending GR expert review). */
export const card: ModelCard = {
  parts: [
    {
      fidelity: 'A',
      label: { vi: 'Mức A - Metric Boyer–Lindquist, chân trời, ergosphere, ISCO, quỹ đạo photon, thế hiệu dụng', en: 'Level A - Boyer–Lindquist metric, horizons, ergosphere, ISCO, photon orbits, effective potential' },
      body: {
        vi: 'Các bề mặt $r_\\pm$, $r_{\\rm erg}(\\theta)$, tốc độ kéo hệ quy chiếu $\\omega(r, \\theta)$, bán kính ISCO/cận liên kết/quỹ đạo photon (Bardeen et al. 1972), tham số va chạm tới hạn $\\xi_c$ và thế hiệu dụng $V_{\\rm eff}(r)$ được tính giải tích trên float64. Trạng thái: chờ chuyên gia GR xác nhận.',
        en: 'Surfaces $r_\\pm$, $r_{\\rm erg}(\\theta)$, frame dragging $\\omega(r, \\theta)$, ISCO/marginally-bound/photon radii (Bardeen et al. 1972), critical impact parameters $\\xi_c$ and $V_{\\rm eff}(r)$ are analytic in float64. Status: pending GR expert sign-off.',
      },
    },
    {
      fidelity: 'B',
      label: { vi: 'Mức B - Tích phân số geodesic Kerr (Hamilton DOPRI5 float64)', en: 'Level B - Numerical Kerr geodesic integrator (float64 Hamiltonian DOPRI5)' },
      body: {
        vi: 'Hệ Hamilton 6 biến $(t, r, \\theta, \\phi, p_r, p_\\theta)$ tích phân bằng DOPRI5 ($r_{\\rm tol} = 10^{-11}$, $a_{\\rm tol} = 10^{-13}$) trong `sim-core/relativity-gr/kerr.ts`. Bảo toàn $E$, $L_z$, $Q$ và $H = -\\mu^2/2$ được đo trực tiếp trên từng mẫu.',
        en: 'The 6-variable Hamiltonian system $(t, r, \\theta, \\phi, p_r, p_\\theta)$ is integrated with DOPRI5 ($r_{\\rm tol} = 10^{-11}$, $a_{\\rm tol} = 10^{-13}$) in `sim-core/relativity-gr/kerr.ts`. Conservation of $E$, $L_z$, $Q$ and $H = -\\mu^2/2$ is measured live.',
      },
    },
    {
      fidelity: 'C',
      label: { vi: 'Mức C - Chiếu bản đồ toạ độ, mũi tên dòng kéo hệ quy chiếu & minh hoạ “tấm cao su”', en: 'Level C - Coordinate-chart projection, frame-dragging arrows & “rubber-sheet” analogies' },
      body: {
        vi: 'Hình chiếu mặt phẳng $(r\\cos\\phi, r\\sin\\phi)$ và kinh tuyến $(r\\sin\\theta, r\\cos\\theta)$ là biểu đồ toạ độ Boyer–Lindquist (không phải phép nhúng đẳng cự Euclid 3D). Mũi tên dòng $\\omega$ mang tính định tính; mọi minh hoạ dạng “tấm cao su” đều thuộc Mức C.',
        en: 'The $(r\\cos\\phi, r\\sin\\phi)$ and $(r\\sin\\theta, r\\cos\\theta)$ plots are Boyer–Lindquist coordinate charts (not isometric 3D Euclidean embeddings). Frame-dragging arrows are qualitative; any “rubber-sheet” illustration is strictly Level C.',
      },
    },
  ],
  fidelityNote: {
    vi: 'CONDITIONAL: chưa công bố chính thức cho tới khi chuyên gia GR rà soát độc lập toàn bộ công thức, quy ước dấu và bộ test.',
    en: 'CONDITIONAL: not formally published until an independent GR specialist reviews all equations, sign conventions and test cases.',
  },
  equations: [],
  methods: [
    {
      title: { vi: '1. Metric Boyer–Lindquist & các bề mặt đặc trưng', en: '1. Boyer–Lindquist metric & characteristic surfaces' },
      tex: [
        '\\Sigma = r^2 + a^2\\cos^2\\theta,\\qquad \\Delta = r^2 - 2Mr + a^2,\\qquad A = (r^2+a^2)^2 - a^2\\Delta\\sin^2\\theta',
        'r_\\pm = M \\pm \\sqrt{M^2 - a^2},\\qquad r_{\\rm erg}(\\theta) = M + \\sqrt{M^2 - a^2\\cos^2\\theta},\\qquad \\omega = \\frac{2Mar}{A}',
      ],
      body: {
        vi: 'Ký hiệu signature $(-,+,+,+)$, đơn vị hình học $G = c = M = 1$. Tốc độ góc chân trời $\\Omega_H = a/(2Mr_+)$ không phụ thuộc $\\theta$.',
        en: 'Signature $(-,+,+,+)$, geometric units $G = c = M = 1$. The horizon angular velocity $\\Omega_H = a/(2Mr_+)$ is independent of $\\theta$.',
      },
    },
    {
      title: { vi: '2. Hệ Hamilton geodesic & hằng số Carter', en: '2. Geodesic Hamiltonian & Carter constant' },
      tex: [
        'H = \\frac{1}{2} g^{\\mu\\nu} p_\\mu p_\\nu = \\frac{1}{2\\Sigma}\\left[\\Delta p_r^2 + p_\\theta^2 - \\frac{(E(r^2+a^2)-aL_z)^2}{\\Delta} + \\left(\\frac{L_z}{\\sin\\theta} - aE\\sin\\theta\\right)^2\\right] = -\\frac{\\mu^2}{2}',
        'Q = p_\\theta^2 + \\cos^2\\theta\\left[a^2(\\mu^2 - E^2) + \\frac{L_z^2}{\\sin^2\\theta}\\right]',
      ],
      body: {
        vi: 'Sử dụng Hamiltonian lệch vỏ (off-shell) $H = F/(2\\Sigma)$ giúp mọi điểm quay $p_r = 0$, $p_\\theta = 0$ hoàn toàn trơn (không cần đổi dấu căn bậc hai). Tích phân dừng tại $r \\le r_+ + 0{,}002M$ vì toạ độ Boyer–Lindquist kỳ dị tại chân trời.',
        en: 'Using the off-shell Hamiltonian $H = F/(2\\Sigma)$ keeps radial and polar turning points ($p_r = 0, p_\\theta = 0$) smooth without square-root sign flips. Integration stops at $r \\le r_+ + 0.002M$ because Boyer–Lindquist coordinates are singular at the horizon.',
      },
    },
    {
      title: { vi: '3. Thế hiệu dụng xích đạo & bán kính đặc trưng', en: '3. Equatorial effective potential & characteristic radii' },
      tex: [
        'V_{\\rm eff}(r) = \\frac{2MarL_z + \\sqrt{\\Delta r^2(\\alpha + r^2 L_z^2)}}{\\alpha},\\qquad \\alpha = r^4 + a^2 r^2 + 2Ma^2 r',
        'r_{\\rm ph}^\\pm = 2M\\left\\{1 + \\cos\\left[\\tfrac{2}{3}\\arccos(\\mp a/M)\\right]\\right\\},\\qquad r_{\\rm mb}^\\pm = 2M \\mp a + 2\\sqrt{M(M \\mp a)}',
      ],
      body: {
        vi: 'Thế hiệu dụng giảm về $\\sqrt{(1-2M/r)(1+L_z^2/r^2)}$ khi $a \\to 0$ và tiến về $\\Omega_H L_z$ tại $r \\to r_+$ (cho thấy trạng thái $E < 0$ với $L_z < 0$ trong ergosphere). ISCO tính theo Bardeen, Press & Teukolsky (1972) eq. (2.21).',
        en: 'The effective potential reduces to $\\sqrt{(1-2M/r)(1+L_z^2/r^2)}$ as $a \\to 0$ and approaches $\\Omega_H L_z$ as $r \\to r_+$ (showing $E < 0$ states for $L_z < 0$ inside the ergosphere). ISCO uses Bardeen, Press & Teukolsky (1972) eq. (2.21).',
      },
    },
  ],
  assumptions: {
    vi: [
      'Hố đen quay không điện tích, dừng, đối xứng trục (Kerr chân không, $0 \\le a < M$ khi tích phân số).',
      'Hạt thử không có khối lượng tự hấp dẫn, không spin riêng, không phát sóng hấp dẫn.',
      'Điều kiện đầu phóng được định nghĩa trong hệ quy chiếu không quay cục bộ LNRF/ZAMO (Bardeen et al. 1972 §III).',
    ],
    en: [
      'Uncharged, stationary, axisymmetric rotating vacuum black hole (Kerr, $0 \\le a < M$ for numerical integration).',
      'Test particle with negligible self-gravity, zero spin, and no gravitational-wave radiation reaction.',
      'Launch initial conditions are defined in the Locally Non-Rotating Frame LNRF/ZAMO (Bardeen et al. 1972 §III).',
    ],
  },
  validity: {
    vi: ['$0 \\le a/M \\le 0{,}998$; $r > r_+ + 0{,}002M$; $|v_{\\rm LNRF}| < 0{,}985c$; không tích phân qua trục cực $\\sin\\theta = 0$ khi $L_z \\ne 0$.'],
    en: ['$0 \\le a/M \\le 0.998$; $r > r_+ + 0.002M$; $|v_{\\rm LNRF}| < 0.985c$; polar axis $\\sin\\theta = 0$ is excluded for $L_z \\ne 0$.'],
  },
  scope: {
    vi: 'Khung nhìn này chỉ theo dõi từng quỹ đạo. Ảnh, bóng và đĩa mỏng nằm ở tab “Kerr · Ảnh & bóng”, với Model Card riêng.',
    en: 'This view follows single orbits only. The image, shadow and thin disk are in the “Kerr · Image & shadow” tab, with their own Model Card.',
  },
  validationText: {
    vi: `Bộ test tự động trong \`packages/sim-core/test/kerr-d4.test.ts\`:

- **ISCO thuận/nghịch** (Bardeen et al. 1972 eq. 2.21): $a = 0 \\to 6M$; $a = 1 \\to 1M$ (thuận, $E \\to 1/\\sqrt{3}$), $9M$ (nghịch, $E = 5/(3\\sqrt{3})$); $a = 0{,}998$ (Thorne 1974) $\\to 1{,}237M$; kiểm tra điểm uốn $R = R' = R'' = 0$ tại $a = 0{,}25; 0{,}5; 0{,}8; 0{,}95$.
- **Quỹ đạo photon & tham số va chạm tới hạn** (Bardeen et al. 1972 eq. 2.18; Chandrasekhar 1983 §63): $a = 0 \\to 3M, \\pm 3\\sqrt{3}M$; $a = 1 \\to 1M (+2M)$ và $4M (-7M)$; kiểm tra $R_{\\rm null} = R'_{\\rm null} = 0$.
- **Giới hạn $a \\to 0$ trùng Schwarzschild:** khớp thế hiệu dụng, quỹ đạo tròn, tiến động eliptic $p = 14, e = 0{,}5$ ($< 10^{-5}$ tương đối) và góc lệch ánh sáng.
- **Bảo toàn dọc quỹ đạo tích phân** (cả xích đạo lẫn 3D nghiêng $Q > 0$, cả hạt lẫn photon): $|\\Delta H| < 10^{-9}$, $|\\Delta Q| < 10^{-8}$, $|\\Delta E|, |\\Delta L_z| < 10^{-12}$.
- **TODO: cần xác minh** bởi chuyên gia GR: (1) rà soát ký hiệu & quy ước dấu LNRF/Carter; (2) kiểm chứng tiến động Lense–Thirring trên quỹ đạo cầu nghiêng (Wilkins 1972) và quỹ đạo rơi cực ($L_z = 0$ qua trục cực trong toạ độ Kerr–Schild).`,
    en: `Automated test suite in \`packages/sim-core/test/kerr-d4.test.ts\`:

- **Prograde/retrograde ISCO** (Bardeen et al. 1972 eq. 2.21): $a = 0 \\to 6M$; $a = 1 \\to 1M$ (prograde, $E \\to 1/\\sqrt{3}$), $9M$ (retrograde, $E = 5/(3\\sqrt{3})$); $a = 0.998$ (Thorne 1974) $\\to 1.237M$; inflection check $R = R' = R'' = 0$ at $a = 0.25, 0.5, 0.8, 0.95$.
- **Photon orbits & critical impact parameters** (Bardeen et al. 1972 eq. 2.18; Chandrasekhar 1983 §63): $a = 0 \\to 3M, \\pm 3\\sqrt{3}M$; $a = 1 \\to 1M (+2M)$ and $4M (-7M)$; $R_{\\rm null} = R'_{\\rm null} = 0$ verified.
- **$a \\to 0$ Schwarzschild limit:** matches effective potential, circular orbits, exact elliptic periapsis advance at $p = 14, e = 0.5$ ($< 10^{-5}$ relative) and light deflection.
- **Conservation along integrated geodesics** (equatorial and 3D inclined $Q > 0$, timelike and null): $|\\Delta H| < 10^{-9}$, $|\\Delta Q| < 10^{-8}$, $|\\Delta E|, |\\Delta L_z| < 10^{-12}$.
- **TODO: cần xác minh** by a GR specialist: (1) audit LNRF/Carter sign conventions; (2) verify Lense–Thirring nodal precession on inclined spherical orbits (Wilkins 1972) and polar $L_z = 0$ axis crossings (horizon-penetrating Kerr–Schild coordinates).`,
  },
  validation: { vi: [], en: [] },
  errors: { vi: [], en: [] },
  limitations: {
    vi: [
      'Toạ độ Boyer–Lindquist kỳ dị tại chân trời $r_+$ nên tích phân dừng ở $r_+ + 0{,}002M$ (chưa dùng toạ độ xuyên chân trời Kerr–Schild).',
      'Chưa được chuyên gia GR ký duyệt độc lập.',
    ],
    en: [
      'Boyer–Lindquist coordinates are singular at $r_+$, so integration stops at $r_+ + 0.002M$ (horizon-penetrating Kerr–Schild coordinates not yet implemented).',
      'Not yet independently signed off by a GR specialist.',
    ],
  },
  references: [
    'Kerr, R. P. (1963). Gravitational field of a spinning mass as an example of algebraically special metrics. Phys. Rev. Lett. 11, 237.',
    'Carter, B. (1968). Global structure of the Kerr family of gravitational fields. Phys. Rev. 174, 1559.',
    'Bardeen, J. M., Press, W. H. & Teukolsky, S. A. (1972). Rotating black holes: locally nonrotating frames, energy extraction, and scalar synchrotron radiation. ApJ 178, 347.',
    'Misner, C. W., Thorne, K. S. & Wheeler, J. A. (1973). Gravitation. W. H. Freeman, ch. 33.',
    'Thorne, K. S. (1974). Disk-accretion onto a black hole. II. Evolution of the hole. ApJ 191, 507.',
    'Chandrasekhar, S. (1983). The Mathematical Theory of Black Holes. Oxford University Press, ch. 7.',
  ],
};
