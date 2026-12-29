// official.main: 'maker' | 'driver' | 'outside' | null(하나로 정할 수 없음)
export const PARTIES = { maker: '제조사·개발사', driver: '운전자', outside: '제3자·외부 환경' };

export const CASES = [
  {
    id: 'tesla2018', title: '사례 A. 2018년 캘리포니아 마운틴뷰 — 분리대 충돌',
    situation: ['테슬라 Model X 운전자가 오토파일럿(주행 보조 2단계)을 켜고 고속도로 주행', '차량이 도로가 갈라지는 구간의 안전지대로 조향해 들어감', '약 71mph로 충격 흡수 장치에 충돌, 운전자 사망'],
    evidence: ['오토파일럿이 시스템 한계로 차량을 안전지대 쪽으로 조향', '운전자 개입 상태를 확인하는 방식이 효과적이지 않았음', '운전자는 휴대전화 게임에 주의를 빼앗겨 대응하지 않았을 가능성이 높음', '충격 흡수 장치가 파손된 채 수리되지 않았음'],
    investigation: 'NTSB 조사: 추정 원인은 시스템 한계로 인한 오토파일럿의 안전지대 조향과, 주의 분산·자동화 과의존으로 인한 운전자의 무대응. 미흡한 운전자 감시 기능과 파손된 충격 흡수 장치도 기여 요인.',
    legal: '유족이 테슬라를 상대로 소송했고, 2024년 4월 재판 직전 합의했습니다. 합의는 법원이 책임을 인정한 판결이 아닙니다.',
    official: { main: null, label: '시스템 한계 + 운전자 무대응 (NTSB), 소송은 합의' },
    links: [['NTSB 조사 페이지', 'https://www.ntsb.gov/investigations/Pages/HWY18FH011.aspx'], ['합의 보도 (Axios)', 'https://www.axios.com/2024/04/08/tesla-autopilot-crash-lawsuit-settlement']]
  },
  {
    id: 'tesla2019', title: '사례 B. 2019년 플로리다 키라고 — 정차 차량 충돌',
    situation: ['테슬라 Model S 운전자가 오토파일럿을 켠 채 주행', '떨어뜨린 휴대전화를 찾느라 전방을 보지 않음', '정지 표지가 있는 T자 교차로를 지나쳐 정차된 차량과 그 옆의 두 사람을 충격. 1명 사망, 1명 중상'],
    evidence: ['운전자는 가속 페달을 밟아 제한속도를 넘겼고, 이는 정속 주행 기능보다 우선 적용됨', '운전자는 휴대전화를 줍느라 시선을 돌렸다고 진술', '원고 측 주장: 도로 조건에 맞지 않는 곳에서도 작동했고, 기능이 과장 홍보됨', '테슬라 측 주장: 전적으로 운전자 과실이며 당시 어떤 차도 막을 수 없었음'],
    investigation: '이 사례는 조사 보고서가 아니라 민사재판 결과를 중심으로 비교합니다.',
    legal: '2025년 8월 마이애미 연방 배심 평결: 운전자 67%, 테슬라 33% 책임. 테슬라에 징벌적 손해배상도 부과. 테슬라가 항소해 확정되지 않았습니다(2026년 12월 작성 기준, 발표 전 재확인 필요). 운전자는 원고 측과 별도로 합의했습니다.',
    official: { main: 'driver', label: '운전자 67% · 테슬라 33% (배심 평결, 항소 중)', ratio: { maker: 33, driver: 67, outside: 0 } },
    links: [['평결 보도 (NPR)', 'https://npr.org/2025/08/02/nx-s1-5490930/tesla-autopilot-crash-jury-240-million-florida'], ['항소심 사건 기록 26-10858', 'https://dockets.justia.com/docket/circuit-courts/ca11/26-10858']]
  },
  {
    id: 'cruise2023', title: '사례 C. 2023년 샌프란시스코 — 무인 로보택시 보행자 끌림',
    situation: ['사람이 운전하던 다른 차가 보행자를 먼저 치었고, 보행자가 크루즈 무인 택시 앞으로 튕겨 나옴', '크루즈 차량이 보행자를 친 뒤 멈췄다가, 길가로 이동하려고 다시 움직임', '차 아래의 보행자를 약 6m(20피트) 이상 끌고 감'],
    evidence: ['운전석에 사람이 없는 완전 무인 주행', '시스템이 차 아래에 보행자가 있는 것을 인식하지 못함', '회사가 당국에 낸 보고서에서 끌고 간 사실을 빠뜨림', '첫 충돌은 다른 차의 사람 운전자가 일으킴'],
    investigation: '연방 검찰 발표: 차량 감지 시스템이 보행자를 인식하지 못한 채 이동했고, 회사 보고서에는 끌림 사실이 누락됐습니다.',
    legal: '크루즈는 연방 조사를 방해·왜곡하려 한 허위 기록 제출 혐의와 관련해 기소유예 합의를 하고 벌금 50만 달러를 내기로 했습니다. NHTSA도 불완전 보고에 150만 달러 제재금을 부과했습니다. 두 제재는 보고 문제에 대한 것이며 사고 책임 비율을 정한 판결은 아닙니다.',
    official: { main: null, label: '첫 충돌은 다른 운전자, 끌림은 무인 시스템 문제. 회사는 보고 문제로 제재' },
    links: [['미 법무부 발표', 'https://www.justice.gov/usao-ndca/pr/cruise-admits-submitting-false-report-influence-federal-investigation-and-agrees-pay'], ['NHTSA 동의 명령', 'https://www.nhtsa.gov/press-releases/consent-order-cruise-crash-reporting']]
  }
];
