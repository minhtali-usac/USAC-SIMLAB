import type { Lesson, ModelCard } from '@usac/ui-kit';

export const lesson: Lesson = {
  objectives: {
    vi: [
      'Giải thích vì sao bóng hố đen lớn hơn chân trời sự kiện.',
      'Dự đoán bóng và đĩa thay đổi ra sao khi spin hoặc góc nhìn thay đổi.',
      'Nêu được vì sao một bên đĩa sáng hơn bên kia.',
      'So sánh kích thước bóng tính được với ảnh M87* của EHT, và nói rõ giới hạn của phép so sánh.',
    ],
    en: [
      'Explain why the shadow is larger than the event horizon.',
      'Predict how the shadow and disk change with spin or viewing angle.',
      'Say why one side of the disk is brighter than the other.',
      'Compare the computed shadow size with the EHT image of M87*, and state the limits of that comparison.',
    ],
  },
  durationMin: 45,
  prerequisites: {
    vi: 'Hố đen Schwarzschild (D3); ISCO và quỹ đạo photon Kerr.',
    en: 'Schwarzschild black hole (D3); Kerr ISCO and photon orbits.',
  },
  background: [
    {
      title: { vi: '1. Rìa bóng', en: '1. The edge of the shadow' },
      body: {
        vi: 'Ánh sáng có thể quay quanh hố đen trên những quỹ đạo bán kính không đổi nhưng không bền. Lần ngược một tia từ mắt người quan sát: tia nằm trong bóng rơi vào hố đen, tia nằm ngoài thoát ra. Tia nằm đúng trên rìa tiến dần tới một quỹ đạo photon như vậy.\n\nVới $a = 0$, rìa là hình tròn bán kính $3\\sqrt{3}\\,GM/c^2 \\approx 5{,}196\\,GM/c^2$, gấp khoảng 2,6 lần bán kính chân trời.',
        en: 'Light can circle a black hole on orbits of constant radius that are unstable. Follow a ray backwards from the observer’s eye: rays inside the shadow fall into the hole, rays outside escape. A ray exactly on the edge spirals onto one of these photon orbits.\n\nFor $a = 0$ the edge is a circle of radius $3\\sqrt{3}\\,GM/c^2 \\approx 5.196\\,GM/c^2$, about 2.6 times the horizon radius.',
      },
    },
    {
      title: { vi: '2. Spin làm bóng lệch và dẹt', en: '2. Spin shifts and flattens the shadow' },
      body: {
        vi: 'Ánh sáng đi cùng chiều quay có thể vòng sát hố đen hơn ánh sáng đi ngược chiều. Nhìn ngang, cạnh trái của bóng vì thế lùi vào gần tâm còn cạnh phải dịch ra xa. Bóng lệch hẳn sang phải, nhưng đường kính trung bình chỉ giảm vài phần trăm. Đó là lý do khó đo spin chỉ từ kích thước bóng.',
        en: 'Light moving with the rotation can pass closer to the hole than light moving against it. Seen edge-on, the left side of the shadow therefore moves in towards the centre and the right side moves out. The shadow shifts noticeably to the right, yet its mean diameter drops by only a few per cent. This is why shadow size alone says little about spin.',
      },
    },
    {
      title: { vi: '3. Vì sao một bên sáng hơn', en: '3. Why one side is brighter' },
      body: {
        vi: 'Tỉ số tần số $g = \\nu_{\\rm obs}/\\nu_{\\rm em}$ gộp cả hiệu ứng Doppler lẫn dịch đỏ hấp dẫn. Độ sáng tổng cộng tỉ lệ với $g^4$. Khí ở bên trái đang lao về phía ta nên $g$ lớn hơn và bên đó sáng hơn hẳn.\n\nPhần đĩa nằm khuất phía sau vẫn nhìn thấy được, vì ánh sáng của nó bị bẻ cong vòng lên trên và xuống dưới hố đen.',
        en: 'The frequency ratio $g = \\nu_{\\rm obs}/\\nu_{\\rm em}$ combines the Doppler effect and gravitational redshift. Total brightness scales as $g^4$. Gas on the left rushes towards us, so $g$ is larger and that side is much brighter.\n\nThe far side of the disk stays visible, because its light is bent over the top of the hole and under it.',
      },
    },
  ],
  activities: [
    {
      title: { vi: 'Thử nghiệm 1 - Từ không quay tới quay nhanh', en: 'Experiment 1 - From no spin to fast spin' },
      text: { vi: 'Tắt đĩa, đặt góc nhìn 90°, rồi tăng spin từ 0 lên 0,998. Ghi lại đường kính trung bình và độ lệch. Đại lượng nào thay đổi nhiều hơn?', en: 'Turn the disk off, set the viewing angle to 90° and raise the spin from 0 to 0.998. Record the mean diameter and the shift. Which changes more?' },
      params: { ia: 0, ii: 90, idisk: false },
    },
    {
      title: { vi: 'Thử nghiệm 2 - Nhìn từ cực', en: 'Experiment 2 - Looking down the pole' },
      text: { vi: 'Đặt góc nhìn 5° và tô màu theo dịch tần số. Vì sao cả đĩa gần như đỏ, dù khí chuyển động rất nhanh?', en: 'Set the viewing angle to 5° and colour by frequency shift. Why is nearly the whole disk red although the gas moves very fast?' },
      params: { ia: 0.9, ii: 5, idisk: true, icol: 'shift' },
    },
    {
      title: { vi: 'Thử nghiệm 3 - M87*', en: 'Experiment 3 - M87*' },
      text: { vi: 'Chọn góc nhìn 17° như EHT. Đổi spin từ 0 tới 0,998: chênh lệch so với vòng 42 µas có ra ngoài sai số không? Kết luận gì về việc đo spin?', en: 'Use the 17° viewing angle adopted by EHT. Change the spin from 0 to 0.998: does the difference from the 42 µas ring leave the error bars? What does that say about measuring spin?' },
      params: { ia: 0.94, ii: 17, idisk: true },
    },
  ],
  quiz: [
    {
      q: { vi: 'Khi $a = 0$, bán kính bóng nhìn từ rất xa là bao nhiêu?', en: 'For $a = 0$, what is the shadow radius seen from far away?' },
      options: [{ vi: '$2\\,GM/c^2$', en: '$2\\,GM/c^2$' }, { vi: '$3\\,GM/c^2$', en: '$3\\,GM/c^2$' }, { vi: '$3\\sqrt{3}\\,GM/c^2$', en: '$3\\sqrt{3}\\,GM/c^2$' }],
      answer: 2,
      explain: { vi: '$2$ là chân trời, $3$ là quỹ đạo photon. Ánh sáng bị bẻ cong trên đường tới ta nên bóng hiện ra với bán kính $3\\sqrt{3} \\approx 5{,}196$.', en: '$2$ is the horizon and $3$ the photon orbit. Light bends on its way to us, so the shadow appears with radius $3\\sqrt{3} \\approx 5.196$.' },
    },
    {
      q: { vi: 'Nhìn ngang một hố đen quay nhanh, bóng của nó…', en: 'Seen edge-on, the shadow of a fast-spinning black hole…' },
      options: [{ vi: 'lệch sang một bên và dẹt ở một cạnh', en: 'shifts sideways and is flattened on one side' }, { vi: 'nhỏ đi một nửa', en: 'shrinks by half' }, { vi: 'không đổi', en: 'does not change' }],
      answer: 0,
      explain: { vi: 'Ở $a = 0{,}998$ và $90°$, bóng lệch khoảng $2{,}4\\,GM/c^2$ trong khi đường kính trung bình chỉ giảm khoảng 5%.', en: 'At $a = 0.998$ and $90°$ the shadow shifts by about $2.4\\,GM/c^2$ while its mean diameter drops by only about 5%.' },
    },
  ],
  instructor: {
    vi: 'Nên cho học sinh đoán trước khi kéo thanh trượt. Lưu ý ảnh EHT 2019 ghi lại plasma nóng, dày và trong suốt ở bước sóng 1,3 mm, khác đĩa mỏng không trong suốt ở đây: hình dạng bóng so sánh được, còn phân bố độ sáng thì không.',
    en: 'Ask students to predict before moving a slider. Note that the 2019 EHT image records hot, thick, transparent plasma at 1.3 mm, unlike the thin opaque disk here: the shadow can be compared, the brightness distribution cannot.',
  },
};

export const card: ModelCard = {
  parts: [
    {
      fidelity: 'A',
      label: { vi: 'Mức A - Rìa bóng, kích thước bóng, tần số quỹ đạo photon', en: 'Level A - Shadow edge, shadow size, photon-orbit frequency' },
      body: { vi: 'Tính bằng công thức giải tích trên float64 (Bardeen 1973; Chandrasekhar 1983, §63).', en: 'Evaluated from closed formulas in float64 (Bardeen 1973; Chandrasekhar 1983, §63).' },
    },
    {
      fidelity: 'B',
      label: { vi: 'Mức B - Ảnh đĩa dò tia', en: 'Level B - Ray-traced disk image' },
      body: { vi: 'Mỗi điểm ảnh là một geodesic null tích phân bằng DOPRI5 float64, không dùng GPU. Thông lượng đĩa theo Page & Thorne (1974), tỉ số tần số $g$ tính từ quỹ đạo tròn thuận chiều.', en: 'Each pixel is a null geodesic integrated with float64 DOPRI5; no GPU is involved. Disk flux follows Page & Thorne (1974) and the frequency ratio $g$ comes from prograde circular orbits.' },
    },
    {
      fidelity: 'C',
      label: { vi: 'Mức C - Màu sắc', en: 'Level C - Colours' },
      body: { vi: 'Thang màu và độ sáng tương đối chỉ để dễ nhìn, không phải màu mắt người thấy.', en: 'The colour scale and relative brightness are chosen for readability; they are not what an eye would see.' },
    },
  ],
  fidelityNote: {
    vi: 'Chờ chuyên gia thuyết tương đối rộng rà soát trước khi công bố chính thức.',
    en: 'Awaiting review by a General Relativity specialist before formal publication.',
  },
  equations: [],
  methods: [
    {
      title: { vi: '1. Đường cong tới hạn', en: '1. Critical curve' },
      tex: [
        '\\xi = -\\frac{r^3 - 3r^2 + a^2 r + a^2}{a(r-1)},\\qquad \\eta = \\frac{r^3\\left[4a^2 - r(r-3)^2\\right]}{a^2(r-1)^2}',
        '\\alpha = -\\frac{\\xi}{\\sin i},\\qquad \\beta = \\pm\\sqrt{\\eta + a^2\\cos^2 i - \\xi^2\\cot^2 i}',
      ],
      body: { vi: 'Đơn vị $G = c = M = 1$; $r$ chạy trên các quỹ đạo photon bán kính không đổi. Khi $a < 10^{-4}$ dùng thẳng đường tròn $3\\sqrt{3}$.', en: 'Units $G = c = M = 1$; $r$ runs over the photon orbits of constant radius. For $a < 10^{-4}$ the circle $3\\sqrt{3}$ is used directly.' },
    },
    {
      title: { vi: '2. Đĩa mỏng', en: '2. Thin disk' },
      tex: [
        'g = \\frac{\\nu_{\\rm obs}}{\\nu_{\\rm em}} = \\frac{E - \\Omega L}{1 - \\Omega\\,\\xi},\\qquad I_{\\rm obs} \\propto g^4 F(r)',
        'F(r) = \\frac{\\dot M}{4\\pi r}\\,\\frac{-\\Omega_{,r}}{(E-\\Omega L)^2}\\int_{r_{\\rm ISCO}}^{r}(E-\\Omega L)\\,L_{,r}\\,dr',
      ],
      body: { vi: '$E$, $L$, $\\Omega$ thuộc quỹ đạo tròn thuận chiều ở bán kính $r$. Phần mềm dùng dạng đóng của tích phân (Page & Thorne 1974, pt. 15n); test đối chiếu nó với tích phân số.', en: '$E$, $L$, $\\Omega$ belong to the prograde circular orbit at radius $r$. The code uses the closed form of the integral (Page & Thorne 1974, eq. 15n); a test compares it with numerical quadrature.' },
    },
  ],
  assumptions: {
    vi: ['Người quan sát ở rất xa, đứng yên so với hố đen.', 'Đĩa mỏng vô hạn, không trong suốt, nằm đúng mặt phẳng xích đạo và quay cùng chiều hố đen.', 'Không có phát xạ bên trong ISCO; lực xoắn tại mép trong bằng 0.'],
    en: ['Observer very far away, at rest relative to the hole.', 'Disk infinitely thin, opaque, exactly equatorial and co-rotating with the hole.', 'No emission inside the ISCO; zero torque at the inner edge.'],
  },
  validity: {
    vi: ['$0 \\le a/M \\le 0{,}998$; góc nhìn $2°$–$90°$; mép ngoài đĩa 10–30 $GM/c^2$.'],
    en: ['$0 \\le a/M \\le 0.998$; viewing angle $2°$–$90°$; outer disk edge 10–30 $GM/c^2$.'],
  },
  scope: {
    vi: 'Không mô phỏng plasma, từ trường, tia phụt, phổ hay độ phân giải của kính. Không dựng lại ảnh EHT.',
    en: 'No plasma, magnetic field, jet, spectrum or telescope resolution. It does not reproduce the EHT image.',
  },
  validationText: {
    vi: `Bộ test: \`packages/sim-core/test/kerr-image.test.ts\`.

- **Bán kính bóng:** với $a = 0$ bằng $3\\sqrt{3}$ tới 12 chữ số thập phân. Nhìn ngang, hai cạnh trùng tham số va chạm tới hạn xích đạo tới $10^{-6}$.
- **Dò tia so với giải tích:** rìa tìm bằng chia đôi trên tia tích phân lệch dưới $10^{-4}$ (tương đối), với $a$ từ 0 tới 0,998 và góc nhìn 2°–90°. Phép so này cũng chạy trực tiếp trên bảng điều khiển.
- **Tần số quỹ đạo photon:** bằng $1/\\xi_c$ tới $10^{-12}$; photon tích phân quay đúng nhịp đó tới $10^{-6}$.
- **Đĩa:** công thức đóng của Page & Thorne khớp tích phân số tới $10^{-4}$.
- **EHT M87\\*:** đường kính bóng 9,6–10,4 $GM/c^2$ trên toàn dải, trùng khoảng EHT (2019, Paper I) nêu cho vòng photon. Với $GM/(c^2D) = 3{,}8 \\pm 0{,}4$ µas, bóng nằm trong sai số của vòng $42 \\pm 3$ µas.
- **TODO: cần xác minh** bởi chuyên gia GR: quy ước dấu của $\\alpha$, $\\xi$ và hướng quay trên ảnh.`,
    en: `Tests: \`packages/sim-core/test/kerr-image.test.ts\`.

- **Shadow radius:** equals $3\\sqrt{3}$ to 12 decimals at $a = 0$. Edge-on, both sides match the equatorial critical impact parameters to $10^{-6}$.
- **Ray tracing vs analytic:** the edge bisected on integrated rays differs by less than $10^{-4}$ (relative) for $a$ from 0 to 0.998 and viewing angles 2°–90°. The same comparison runs live in the panel.
- **Photon-orbit frequency:** equals $1/\\xi_c$ to $10^{-12}$; an integrated photon circles at that rate to $10^{-6}$.
- **Disk:** the closed Page & Thorne formula matches numerical quadrature to $10^{-4}$.
- **EHT M87\\*:** the shadow diameter spans 9.6–10.4 $GM/c^2$ over the whole range, the interval EHT (2019, Paper I) quotes for the photon ring. With $GM/(c^2D) = 3.8 \\pm 0.4$ µas the shadow lies within the errors of the $42 \\pm 3$ µas ring.
- **TODO: needs verification** by a GR specialist: sign conventions of $\\alpha$, $\\xi$ and the sense of rotation in the image.`,
  },
  validation: { vi: [], en: [] },
  errors: { vi: [], en: [] },
  limitations: {
    vi: ['Ảnh có tối đa 520 điểm ngang, nên các vòng photon bậc cao rất mảnh không hiện ra.', 'Đĩa đứng yên theo thời gian, không có xoáy hay điểm nóng.', 'Chưa được chuyên gia GR ký duyệt.'],
    en: ['Images are at most 520 pixels wide, so the very thin higher-order photon rings are not resolved.', 'The disk is steady: no turbulence or hot spots.', 'Not yet signed off by a GR specialist.'],
  },
  references: [
    'Bardeen, J. M. (1973). Timelike and null geodesics in the Kerr metric. In Black Holes (Les Astres Occlus), Gordon & Breach, p. 215.',
    'Chandrasekhar, S. (1983). The Mathematical Theory of Black Holes. Oxford University Press, §63.',
    'Page, D. N. & Thorne, K. S. (1974). Disk-accretion onto a black hole. Time-averaged structure of accretion disk. ApJ 191, 499.',
    'Event Horizon Telescope Collaboration (2019). First M87 Event Horizon Telescope Results. I. ApJL 875, L1. arXiv:1906.11238.',
    'Event Horizon Telescope Collaboration (2019). First M87 Event Horizon Telescope Results. VI. ApJL 875, L6. arXiv:1906.11243.',
  ],
};
