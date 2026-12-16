import type { Lesson, ModelCard } from '@usac/ui-kit';

export const lesson: Lesson = {
  objectives: {
    vi: [
      'Thiết kế một hành trình liên hành tinh bốn chặng theo phương pháp patched conics: quỹ đạo đỗ → đốt máy thoát → chặng chuyển → bắt giữ.',
      'Giải thích hiệu ứng Oberth và lý do Δv tiêm chuyển từ quỹ đạo đỗ LEO khác với Δv₁ nhật tâm của Hohmann lý tưởng.',
      'Đọc và sử dụng biểu đồ porkchop (C₃, v∞) để chọn ngày phóng và thời gian bay tối ưu từ vị trí hành tinh thật.',
      'Đánh giá ảnh hưởng của độ lệch tâm quỹ đạo bắt giữ, chế độ bay ngang (flyby) và xung riêng động cơ Isp tới tỉ lệ nhiên liệu.',
    ],
    en: [
      'Design a four-stage interplanetary mission using patched conics: parking orbit → escape burn → transfer leg → capture.',
      'Explain the Oberth effect and why the LEO injection burn differs from the heliocentric Hohmann Δv₁.',
      'Read and use a porkchop plot (C₃, v∞) to choose an optimal launch date and flight time from real planet positions.',
      'Assess how capture-orbit eccentricity, flyby mode and engine specific impulse Isp affect the propellant mass fraction.',
    ],
  },
  durationMin: 45,
  prerequisites: {
    vi: 'Quỹ đạo Kepler (B1), chuyển quỹ đạo Hohmann và Lambert (B2), phương trình tên lửa Tsiolkovsky.',
    en: 'Kepler orbits (B1), Hohmann and Lambert transfers (B2), and the Tsiolkovsky rocket equation.',
  },
  background: [
    {
      title: { vi: '1. Phương pháp Patched Conics bốn chặng', en: '1. Four-stage patched conics' },
      body: {
        vi: 'Trong thiết kế nhiệm vụ sơ bộ (Curtis, chương 8; Vallado §12.4), một chuyến bay liên hành tinh được tách thành bốn chặng nối tiếp nhau:\n\n1. **Quỹ đạo đỗ xuất phát** quanh hành tinh khởi hành ở độ cao $h_1$, tốc độ tròn $v_{c1} = \\sqrt{\\mu_1/r_{p1}}$.\n2. **Đốt máy thoát (injection burn)** tạo vận tốc dư hyperbol $v_{\\infty,1}$:\n$$v_{p1,\\rm hyp} = \\sqrt{v_{\\infty,1}^2 + \\frac{2\\mu_1}{r_{p1}}},\\qquad \\Delta v_{\\rm dep} = v_{p1,\\rm hyp} - v_{c1},\\qquad C_3 = v_{\\infty,1}^2.$$\n3. **Chặng chuyển nhật tâm** (Hohmann lý tưởng hoặc nghiệm Lambert theo lịch thiên văn JPL), kèm xung hiệu chỉnh giữa đường $\\Delta v_{\\rm TCM}$ nếu có.\n4. **Bắt giữ quỹ đạo đích** tại cận điểm $r_{p2} = R_2 + h_2$ vào quỹ đạo liên kết có độ lệch tâm $e_2$:\n$$\\Delta v_{\\rm cap} = \\sqrt{v_{\\infty,2}^2 + \\frac{2\\mu_2}{r_{p2}}} - \\sqrt{\\frac{\\mu_2(1+e_2)}{r_{p2}}}.$$\n\nNhờ **hiệu ứng Oberth**, đốt máy ở sâu trong giếng thế hấp dẫn cho phép đạt $v_{\\infty,1}$ với chi phí năng lượng hiệu quả hơn so với đốt ở ngoài không gian sâu.',
        en: 'In preliminary mission design (Curtis, ch. 8; Vallado §12.4), an interplanetary flight is split into four patched-conic stages:\n\n1. **Departure parking orbit** at altitude $h_1$ with circular speed $v_{c1} = \\sqrt{\\mu_1/r_{p1}}$.\n2. **Departure injection burn** to hyperbolic excess speed $v_{\\infty,1}$:\n$$v_{p1,\\rm hyp} = \\sqrt{v_{\\infty,1}^2 + \\frac{2\\mu_1}{r_{p1}}},\\qquad \\Delta v_{\\rm dep} = v_{p1,\\rm hyp} - v_{c1},\\qquad C_3 = v_{\\infty,1}^2.$$\n3. **Heliocentric transfer leg** (ideal Hohmann or real-ephemeris Lambert), plus an optional mid-course correction $\\Delta v_{\\rm TCM}$.\n4. **Target capture burn** at periapsis $r_{p2} = R_2 + h_2$ into an orbit of eccentricity $e_2$:\n$$\\Delta v_{\\rm cap} = \\sqrt{v_{\\infty,2}^2 + \\frac{2\\mu_2}{r_{p2}}} - \\sqrt{\\frac{\\mu_2(1+e_2)}{r_{p2}}}.$$\n\nVia the **Oberth effect**, burning deep inside a gravity well delivers $v_{\\infty,1}$ more efficiently than burning in deep space.',
      },
    },
    {
      title: { vi: '2. Biểu đồ Porkchop và phương trình Tsiolkovsky', en: '2. Porkchop plots and the rocket equation' },
      body: {
        vi: 'Ở chế độ **Lambert**, biểu đồ porkchop quét lưới (ngày phóng, thời gian bay) trong một Web Worker để tính $C_3$, $|v_{\\infty,\\rm dep}|$, $|v_{\\infty,\\rm arr}|$ và tổng $|v_{\\infty,\\rm dep}| + |v_{\\infty,\\rm arr}|$ trên toàn cửa sổ.\n\nTừ tổng $\\Delta v$ cộng dồn và xung riêng $I_{\\rm sp}$, phương trình Tsiolkovsky cho tỉ số khối lượng và tỉ phần nhiên liệu:\n$$\\frac{m_0}{m_f} = \\exp\\left(\\frac{\\Delta v_{\\rm total}}{I_{\\rm sp}\\,g_0}\\right),\\qquad f_{\\rm prop} = 1 - \\frac{m_f}{m_0}.$$',
        en: 'In **Lambert** mode, the porkchop plot scans a grid of (departure date, time of flight) inside a Web Worker to evaluate $C_3$, $|v_{\\infty,\\rm dep}|$, $|v_{\\infty,\\rm arr}|$ and $|v_{\\infty,\\rm dep}| + |v_{\\infty,\\rm arr}|$ across the window.\n\nFrom cumulative $\\Delta v$ and specific impulse $I_{\\rm sp}$, the Tsiolkovsky equation gives the mass ratio and propellant fraction:\n$$\\frac{m_0}{m_f} = \\exp\\left(\\frac{\\Delta v_{\\rm total}}{I_{\\rm sp}\\,g_0}\\right),\\qquad f_{\\rm prop} = 1 - \\frac{m_f}{m_0}.$$',
      },
    },
  ],
  activities: [
    {
      title: { vi: 'Thử nghiệm 1 - Hohmann Trái Đất → Sao Hoả từ LEO 200 km', en: 'Experiment 1 - Earth → Mars Hohmann from 200 km LEO' },
      text: {
        vi: 'Giữ chế độ Hohmann, quỹ đạo đỗ 200 km, bắt giữ tròn 300 km quanh Sao Hoả. So sánh tổng Δv nhật tâm Hohmann (5,594 km/s) với tổng Δv patched-conic bốn chặng (≈ 5,70 km/s) và từng chặng đốt máy.',
        en: 'Keep Hohmann mode, 200 km parking orbit, 300 km circular Mars capture. Compare the ideal heliocentric Hohmann total (5.594 km/s) with the four-stage patched-conic total (≈ 5.70 km/s) and each individual burn.',
      },
      params: { tab: 'planner', from: 'earth', to: 'mars', tmode: 'hohmann', h1: 200, h2: 300, e2: 0, cap: 'orbit', tcm: 0 },
    },
    {
      title: { vi: 'Thử nghiệm 2 - Tiết kiệm Δv nhờ quỹ đạo bắt giữ elip', en: 'Experiment 2 - Saving Δv with elliptical capture' },
      text: {
        vi: 'Tăng độ lệch tâm quỹ đạo bắt giữ e₂ tại Sao Hoả từ 0 lên 0,7. Δv bắt giữ giảm bao nhiêu km/s và tỉ phần nhiên liệu giảm bao nhiêu phần trăm?',
        en: 'Raise Mars capture eccentricity e₂ from 0 to 0.7. How many km/s does capture Δv drop, and how much does the propellant mass fraction decrease?',
      },
      params: { tab: 'planner', from: 'earth', to: 'mars', tmode: 'hohmann', h1: 200, h2: 300, e2: 0.7, cap: 'orbit' },
    },
    {
      title: { vi: 'Thử nghiệm 3 - Chọn cửa sổ phóng 2026 trên biểu đồ Porkchop', en: 'Experiment 3 - Picking a 2026 launch window on the Porkchop plot' },
      text: {
        vi: 'Chuyển chặng 3 sang Lambert, mở biểu đồ Porkchop và bấm vào điểm cực tiểu ★. Quan sát ngày đi, thời gian bay, C₃ và tổng Δv cộng dồn thay đổi thế nào so với Hohmann lý tưởng.',
        en: 'Switch Stage 3 to Lambert, open the Porkchop plot and click the ★ minimum. Watch how departure date, flight time, C₃ and cumulative Δv differ from ideal Hohmann.',
      },
      params: { tab: 'planner', from: 'earth', to: 'mars', tmode: 'lambert', h1: 200, launch: '2026-11-14', tof: 270, h2: 300, e2: 0, cap: 'orbit' },
    },
  ],
  quiz: [
    {
      q: { vi: 'Vì sao đốt máy thoát từ quỹ đạo đỗ thấp (LEO) thường có lợi hơn đốt ở độ cao lớn?', en: 'Why is escaping from a low parking orbit (LEO) generally more efficient than from a high orbit?' },
      options: [
        { vi: 'Hiệu ứng Oberth: tại tốc độ quỹ đạo cao hơn, cùng một Δv tạo độ tăng động năng lớn hơn', en: 'Oberth effect: at higher orbital speed, the same Δv yields a larger kinetic-energy gain' },
        { vi: 'Vì lực hấp dẫn ở LEO bằng không', en: 'Because gravity is zero in LEO' },
        { vi: 'Vì vận tốc dư v∞ phụ thuộc vào độ cao quỹ đạo đỗ', en: 'Because v∞ depends on parking altitude' },
      ],
      answer: 0,
      explain: {
        vi: '$\\Delta(v^2/2) = v\\,\\Delta v + \\tfrac12(\\Delta v)^2$: tốc độ ban đầu lớn hơn giúp chuyển hoá Δv thành năng lượng dư $C_3 = v_\\infty^2$ hiệu quả hơn.',
        en: '$\\Delta(v^2/2) = v\\,\\Delta v + \\tfrac12(\\Delta v)^2$: higher initial speed converts Δv into excess energy $C_3 = v_\\infty^2$ more efficiently.',
      },
    },
    {
      q: { vi: 'Tăng độ lệch tâm quỹ đạo bắt giữ $e_2$ tại hành tinh đích (giữ nguyên cận điểm $h_2$) sẽ:', en: 'Increasing target capture eccentricity $e_2$ (at fixed periapsis $h_2$) will:' },
      options: [
        { vi: 'Giảm Δv bắt giữ vì tốc độ tại cận điểm của quỹ đạo elip lớn hơn quỹ đạo tròn', en: 'Reduce capture Δv because periapsis speed of an ellipse is higher than a circle' },
        { vi: 'Tăng Δv bắt giữ', en: 'Increase capture Δv' },
        { vi: 'Không đổi Δv bắt giữ', en: 'Leave capture Δv unchanged' },
      ],
      answer: 0,
      explain: {
        vi: '$v_{p2,\\rm cap} = \\sqrt{\\mu_2(1+e_2)/r_{p2}}$ tăng theo $e_2$, nên chênh lệch với vận tốc hyperbol đến $v_{p2,\\rm hyp}$ giảm đi.',
        en: '$v_{p2,\\rm cap} = \\sqrt{\\mu_2(1+e_2)/r_{p2}}$ rises with $e_2$, shrinking the gap to the incoming hyperbolic speed $v_{p2,\\rm hyp}$.',
      },
    },
  ],
  instructor: {
    vi: 'Cho sinh viên thiết kế trọn vẹn chuyến bay Trái Đất–Sao Hoả bốn chặng, xuất CSV và so sánh chặng Hohmann lý tưởng với Lambert 2026. Lưu ý: số liệu Δv thực tế của từng nhiệm vụ NASA cụ thể được đánh dấu `TODO: cần xác minh` tới khi trích dẫn báo cáo hậu bay chính thức.',
    en: 'Have students design a full four-stage Earth–Mars flight, export CSV, and compare ideal Hohmann with 2026 Lambert. Note: post-flight Δv budgets of specific NASA missions are marked `TODO: cần xác minh` until official mission reports are cited.',
  },
};

export const card: ModelCard = {
  parts: [
    {
      fidelity: 'A',
      label: { vi: 'Mức A - Patched conics bốn chặng, Hohmann, Lambert & Tsiolkovsky (float64)', en: 'Level A - Four-stage patched conics, Hohmann, Lambert & Tsiolkovsky (float64)' },
      body: {
        vi: 'Tính toán trong `@usac/sim-core/orbits/mission.ts`, `transfer.ts`, `lambert.ts` và `porkchop.ts` trên float64. Chặng Hohmann Trái Đất–Sao Hoả khớp tuyệt đối kiểm định B2 (`2,945 + 2,649 = 5,594 km/s` với bán trục lớn J2000; `2,946 + 2,650 = 5,596 km/s` với 1 → 1,524 au). Lưới porkchop chạy trong Web Worker riêng.',
        en: 'Computed in `@usac/sim-core/orbits/mission.ts`, `transfer.ts`, `lambert.ts` and `porkchop.ts` in float64. The Earth–Mars Hohmann leg matches the B2 tests (`2.945 + 2.649 = 5.594 km/s` with J2000 semi-major axes; `2.946 + 2.650 = 5.596 km/s` for 1 → 1.524 au). The porkchop grid runs in a dedicated Web Worker.',
      },
    },
    {
      fidelity: 'C',
      label: { vi: 'Mức C - Kích thước hành tinh và hình vẽ trực quan', en: 'Level C - Planet disk sizes and visualisation' },
      body: {
        vi: 'Kích thước đĩa Mặt Trời và hành tinh phóng đại để dễ quan sát; hình vẽ quỹ đạo chiếu lên mặt phẳng hoàng đạo.',
        en: 'Sun and planet disks are exaggerated for visibility; trajectory is projected onto the ecliptic plane.',
      },
    },
  ],
  fidelityNote: {
    vi: 'Mức A, C là phân loại nội bộ của USAC SimLab.',
    en: 'Levels A and C are USAC SimLab’s internal scale.',
  },
  equations: [],
  methods: [
    {
      title: { vi: '1. Đốt máy thoát hyperbol (Curtis §8.3)', en: '1. Hyperbolic departure burn (Curtis §8.3)' },
      tex: ['v_{c1}=\\sqrt{\\frac{\\mu_1}{r_{p1}}},\\quad v_{p1,\\rm hyp}=\\sqrt{v_{\\infty,1}^2+\\frac{2\\mu_1}{r_{p1}}},\\quad \\Delta v_{\\rm dep}=v_{p1,\\rm hyp}-v_{c1}'],
      body: {
        vi: 'Đốt tiếp tuyến tức thời từ quỹ đạo đỗ tròn ở bán kính $r_{p1} = R_1 + h_1$. Độ lệch tâm hyperbol $e_{\\rm dep} = 1 + r_{p1} v_{\\infty,1}^2 / \\mu_1$.',
        en: 'Impulsive tangential burn from a circular parking orbit of radius $r_{p1} = R_1 + h_1$. Departure hyperbola eccentricity $e_{\\rm dep} = 1 + r_{p1} v_{\\infty,1}^2 / \\mu_1$.',
      },
    },
    {
      title: { vi: '2. Chặng chuyển nhật tâm (Hohmann / Lambert)', en: '2. Heliocentric transfer leg (Hohmann / Lambert)' },
      tex: ['\\mathbf v_{\\infty,1}=\\mathbf v_{\\rm sc}(t_0)-\\mathbf v_1(t_0),\\quad \\mathbf v_{\\infty,2}=\\mathbf v_{\\rm sc}(t_1)-\\mathbf v_2(t_1),\\quad C_3=|\\mathbf v_{\\infty,1}|^2'],
      body: {
        vi: 'Hohmann dùng bán trục lớn JPL J2000; Lambert giải bằng biến phổ quát (Curtis Thuật toán 5.2, 0 vòng thuận chiều) với vị trí JPL Standish (1800–2050).',
        en: 'Hohmann uses JPL J2000 semi-major axes; Lambert uses universal variables (Curtis Algorithm 5.2, zero-rev prograde) on JPL Standish positions (1800–2050).',
      },
    },
    {
      title: { vi: '3. Bắt giữ tại đích & phương trình Tsiolkovsky (Curtis §8.7)', en: '3. Target capture & Tsiolkovsky equation (Curtis §8.7)' },
      tex: ['\\Delta v_{\\rm cap}=\\sqrt{v_{\\infty,2}^2+\\frac{2\\mu_2}{r_{p2}}}-\\sqrt{\\frac{\\mu_2(1+e_2)}{r_{p2}}},\\qquad \\frac{m_0}{m_f}=\\exp\\!\\left(\\frac{\\Delta v_{\\rm tot}}{I_{\\rm sp}g_0}\\right)'],
      body: {
        vi: 'Bắt giữ tiếp tuyến tức thời tại cận điểm $r_{p2} = R_2 + h_2$ vào quỹ đạo liên kết có độ lệch tâm $e_2 \\in [0; 0{,}95]$, hoặc bay ngang ($\\Delta v_{\\rm cap} = 0$).',
        en: 'Impulsive tangential capture at periapsis $r_{p2} = R_2 + h_2$ into an orbit of eccentricity $e_2 \\in [0, 0.95]$, or flyby ($\\Delta v_{\\rm cap} = 0$).',
      },
    },
  ],
  assumptions: {
    vi: [
      'Phương pháp patched conics lý tưởng: bỏ qua kích thước hữu hạn của cầu ảnh hưởng (SOI) khi tính vận tốc dư.',
      'Mọi đốt máy là tức thời (không tính tổn thất trọng trường hay đốt hữu hạn), nằm trong cùng mặt phẳng tại hành tinh.',
      'Chưa bao gồm chặng phóng từ mặt đất lên quỹ đạo đỗ LEO (tổn thất khí động + trọng trường) hay hãm khí quyển (aerobraking).',
      'Hằng số hành tinh: GM Trái Đất (IERS 2010), GM Sao Mộc (DE430), các hành tinh khác tính từ G (CODATA 2018) × khối lượng (NASA Planetary Fact Sheet).',
    ],
    en: [
      'Idealised patched conics: finite sphere-of-influence (SOI) radius is neglected when matching v∞.',
      'All burns are impulsive and coplanar at the planets (no finite-burn or gravity losses).',
      'Surface-to-LEO launch (drag + gravity losses) and atmospheric aerobraking are not included.',
      'Planetary constants: GM Earth (IERS 2010), GM Jupiter (DE430), other planets from CODATA 2018 G × NASA Planetary Fact Sheet mass.',
    ],
  },
  validity: {
    vi: ['Độ cao đỗ và cận điểm > 100 km; độ lệch tâm bắt giữ 0 ≤ e₂ ≤ 0,95.', 'Chế độ Lambert: 1800–2050, 0 vòng thuận chiều.'],
    en: ['Parking and capture periapsis altitudes > 100 km; capture eccentricity 0 ≤ e₂ ≤ 0.95.', 'Lambert mode: 1800–2050, zero-revolution prograde.'],
  },
  validationText: {
    vi: 'Khoá trong `packages/sim-core/test/mission-planner.test.ts` và `transfer-b2.test.ts`: chặng Hohmann Trái Đất–Sao Hoả khớp tuyệt đối B2 (`2,945 + 2,649 = 5,594 km/s`, `258,87 ngày`); bảo toàn năng lượng vis-viva tại cận điểm hyperbol thoát và bắt giữ tới $10^{-6}$ m²/s²; lưới porkchop phủ cả loại I và loại II.\n\n**So với số công bố** (cùng ngày phóng và ngày tới): sổ tay NASA/TM-2010-216764 cho kỳ 2026 ghi $C_3$ = 11,11 (loại I) và 9,144 km²/s² (loại II), mô hình này cho 11,12 và 9,14; vận tốc tới lệch không quá 2 m/s. Với Mars Reconnaissance Orbiter (quỹ đạo đầu 400 × 44 000 km, 35 giờ), bộ tài liệu báo chí của JPL ghi đốt hãm khoảng 1 000 m/s; mô hình cho giá trị trong vòng 10%.',
    en: 'Locked in `packages/sim-core/test/mission-planner.test.ts` and `transfer-b2.test.ts`: the Earth–Mars Hohmann leg matches B2 exactly (`2.945 + 2.649 = 5.594 km/s`, `258.87 d`); hyperbolic departure and capture burns satisfy vis-viva energy conservation to $10^{-6}$ m²/s²; the porkchop grid covers both type I and type II.\n\n**Against published figures** (same launch and arrival dates): the handbook NASA/TM-2010-216764 gives $C_3$ = 11.11 (type I) and 9.144 km²/s² (type II) for 2026, this model 11.12 and 9.14; arrival speeds differ by at most 2 m/s. For Mars Reconnaissance Orbiter (first orbit 400 × 44,000 km, 35 h) the JPL press kit quotes a braking burn of about 1,000 m/s; the model is within 10%.',
  },
  validation: { vi: [], en: [] },
  errors: { vi: [], en: [] },
  limitations: {
    vi: [
      'Không có hỗ trợ hấp dẫn (gravity assist), lực đẩy thấp liên tục, hay tối ưu đa vòng.',
      'TODO: cần xác minh — số của MRO là số kế hoạch in trước khi tới Sao Hoả; chưa có Δv đo được sau khi đốt máy.',
    ],
    en: [
      'No gravity assists, low-thrust spirals or multi-revolution Lambert solutions.',
      'TODO: needs verification — the MRO figures are planned values printed before arrival; no measured post-burn Δv yet.',
    ],
  },
  references: [
    'Curtis, H. D. (2020). Orbital Mechanics for Engineering Students, 4th ed., ch. 5, 6, 8.',
    'Vallado, D. A. (2013). Fundamentals of Astrodynamics and Applications, 4th ed., §6.3, §12.4.',
    'Bate, R. R., Mueller, D. D. & White, J. E. (1971). Fundamentals of Astrodynamics. Dover.',
    'NASA Planetary Fact Sheet (NSSDCA); JPL DE430; Standish Table 1.',
    'Burke, L. M., Falck, R. D. & McGuire, M. L. (2010). Interplanetary Mission Design Handbook: Earth-to-Mars Mission Opportunities 2026 to 2045, NASA/TM-2010-216764.',
    'NASA/JPL (2006). Mars Reconnaissance Orbiter Arrival press kit.',
  ],
};
