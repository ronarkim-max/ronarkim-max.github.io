// 위임장 만들기. 적은 내용은 이 화면 안에서만 쓰고 저장하거나 보내지 않는다. 칸의 목록(form)과 종이(paper)는 pages.mjs 와 워드 만들기(src/build-docx.mjs)도 함께 쓴다
const Poa = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), t = s => String(s ?? '').trim(), has = s => t(s) !== '';
  const num = s => { const n = Number(t(s).replace(/[,\s원통부개]/g, '')); return Number.isFinite(n) ? n : 0; };
  // ---------- 날짜. 글자(2026-12-30)로만 다뤄 시간대에 흔들리지 않게 한다
  const D = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t(s)); return m ? [+m[1], +m[2], +m[3]] : null; }, p2 = n => String(n).padStart(2, '0'), S = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`, dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const add = (s, n) => { const a = D(s), d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)); return S(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
  /** s를 첫날로 넣어 n개월을 셀 때의 마지막 날(민법 제160조). 끝 달에 그 날이 없으면 말일 */
  const months = (s, n) => { const [y, m, d] = D(s), k = m - 1 + n, Y = y + Math.floor(k / 12), M = k % 12 + 1; return d > dim(Y, M) ? S(Y, M, dim(Y, M)) : add(S(Y, M, d), -1); };
  /** 위임일부터 6개월. 첫날은 넣지 않는다(민법 제157조) */
  const sealEnd = s => months(add(s, 1), 6);
  /** 자동차 이전등록 마지막 날(자동차등록령 제26조). 매매와 그 밖 15일, 증여 20일, 상속은 그 달 말일부터 6개월 */
  const carEnd = (why, s) => why === '상속' ? months(add(S(D(s)[0], D(s)[1], dim(D(s)[0], D(s)[1])), 1), 6) : add(s, why === '증여' ? 20 : 15);
  const birth = s => { const m = /^(\d{4})\D*?(\d{1,2})\D+(\d{1,2})\D*$/.exec(t(s)) || /^(\d{4})(\d\d)(\d\d)$/.exec(t(s)); return m && +m[2] <= 12 && +m[3] <= 31 && +m[2] && +m[3] ? S(+m[1], +m[2], +m[3]) : ''; };
  const age = (b, on) => { const [y, m, d] = D(b), [Y, M, K] = D(on); return Y - y - (M < m || (M === m && K < d) ? 1 : 0); };
  const kd = s => { const a = D(s); return a ? `${a[0]}년 ${a[1]}월 ${a[2]}일` : ''; }, sd = s => { const a = D(s); return a ? `${a[0]}. ${a[1]}. ${a[2]}.` : ''; }, MON = 'January February March April May June July August September October November December'.split(' '), ed = s => { const a = D(s); return a ? `${MON[a[1] - 1]} ${a[2]}, ${a[0]}` : ''; };
  // ---------- 금액을 한글로
  const hangul = n => { if (!Number.isInteger(n) || n <= 0 || n >= 1e16) return ''; const N = ' 일이삼사오육칠팔구'.split(''), U = ['', '십', '백', '천'], B = ['', '만', '억', '조']; let o = ''; String(n).split('').reverse().join('').match(/\d{1,4}/g).forEach((g, i) => { let s = ''; [...g].forEach((c, k) => { if (+c) s = N[+c] + U[k] + s; }); if (s) o = s + B[i] + o; }); return o; };
  const won = s => { const n = num(s); return n > 0 && Number.isInteger(n) ? `금 ${n.toLocaleString('en-US')}원${hangul(n) ? `(${hangul(n)} 원)` : ''}` : ''; };
  const eul = w => { const c = t(w).charCodeAt(t(w).length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 === 0 ? '를' : '을'; };

  // ---------- 넣는 칸. [이름, 글, 종류, 더할 것] 종류: text date num area sel chk
  const A = (more = []) => ['위임하는 사람(본인)', [['an', '이름'], ['ab', '생년월일', 'text', { ph: '1980. 1. 1.' }], ['ad', '주소', 'text', { w: 1 }], ['at', '연락처', 'text', { mode: 'tel' }], ...more]];
  const Bb = (more = []) => ['위임받는 사람(대리인)', [['bn', '이름'], ['bb', '생년월일', 'text', { ph: '1980. 1. 1.' }], ['bd', '주소', 'text', { w: 1 }], ['bt', '연락처', 'text', { mode: 'tel' }], ['br', '본인과의 관계', 'text', { ph: '배우자, 자녀, 직원' }], ...more]];
  const TASK = (L, off = [], h = '맡길 일') => [h, [...L.map((x, i) => ['t' + i, x, 'chk', { on: !off.includes(i) }]), ['tm', '더 적을 일(한 줄에 하나씩)', 'area', { w: 1 }]], 'poa-list'];
  const END = (to, ph, extra = []) => ['기간과 날짜', [['from', '시작하는 날', 'date'], ['to', '끝나는 날', 'date'], ['sign', '서명하는 날', 'date'], ['recv', to, 'text', { ph }], ...extra]];
  const SUB = ['c0', '다른 사람에게 다시 맡기지 못하게 한다', 'chk', { on: 1, w: 1 }], CASH = ['c1', '돈은 본인 이름의 계좌로만 받게 한다', 'chk', { on: 1, w: 1 }];
  const sale = v => v.deal === '팔기' || v.deal === '세놓기', lease = v => v.deal === '세놓기' || v.deal === '세 들기';
  const DT = [v => `${lease(v) ? '임대차계약서' : '매매계약서'}를 쓰고 서명하는 일`, () => '중개사, 상대방과 계약 조건과 특약을 협의하는 일', v => `계약금을 ${sale(v) ? '받고 영수증을 주는 일' : '내는 일'}`, v => `${lease(v) ? '남은 보증금' : '중도금과 잔금'}을 ${sale(v) ? '받고 영수증을 주는 일' : '내는 일'}`, v => `열쇠와 건물을 ${sale(v) ? '넘기는 일' : '넘겨받는 일'}`, v => `${lease(v) ? '주택 임대차 계약 신고서' : '부동산거래계약 신고서'}를 제출하는 일`];
  const EN = { cert: ['Certificates', '증명서 발급', ['To apply for and receive the certificates listed below from any government office, school or company in the Republic of Korea', 'To sign the application forms and pay the fees needed for them'], ['대한민국의 관공서, 학교, 회사에서 아래에 적은 증명서를 신청하고 받는 일', '필요한 신청서에 서명하고 수수료를 내는 일']], sale: ['Sale of real estate', '부동산 매도', ['To sell the property described below and to sign the sale contract', 'To receive the purchase price into the bank account held in my name', 'To sign and submit the documents needed to register the transfer of title'], ['아래에 적은 부동산을 팔고 매매계약서에 서명하는 일', '매매대금을 본인 이름의 은행 계좌로 받는 일', '소유권 이전등기에 필요한 서류에 서명하고 내는 일']], lease: ['Lease of real estate', '부동산 임대', ['To lease the property described below and to sign the lease contract', 'To receive the deposit and rent into the bank account held in my name', 'To hand over the property and its keys'], ['아래에 적은 부동산을 세놓고 임대차계약서에 서명하는 일', '보증금과 차임을 본인 이름의 은행 계좌로 받는 일', '부동산과 열쇠를 넘기는 일']], car: ['Vehicle', '자동차', ['To apply for the transfer of ownership of the vehicle described below', 'To submit and receive the documents needed for the registration'], ['아래에 적은 자동차의 이전등록을 신청하는 일', '등록에 필요한 서류를 내고 받는 일']], bank: ['Banking', '은행 업무', ['To close the bank account described below', 'To have the balance transferred to the bank account held in my name'], ['아래에 적은 은행 계좌를 해지하는 일', '남은 돈을 본인 이름의 은행 계좌로 옮기는 일']], own: ['Other', '직접 적기', [], []] };

  const K = {
    general: { tt: '위 임 장', form: [A(), Bb(), ['맡길 일', [['tm', '맡길 일(한 줄에 하나씩)', 'area', { w: 1, rows: 4, ph: '○○ 서류를 신청하고 받는 일' }], ['why', '맡기는 까닭(적지 않아도 됩니다)', 'text', { w: 1, ph: '병원 입원, 해외 출장' }], SUB, CASH]], END('내는 곳', '○○구청장, 주식회사 ○○')],
      tasks: () => [], rows: v => [['맡기는 까닭', esc(v.why), 1]], att: v => ['위임하는 사람의 신분증 사본'] },
    car: { tt: '위 임 장', sub: '자동차 등록', form: [A([['ac', '본인은', 'sel', { o: ['넘기는 사람(양도인)', '받는 사람(양수인)'] }]]), Bb(), ['자동차', [['no', '자동차등록번호', 'text', { ph: '12가 3456' }], ['nm', '차 이름', 'text', { ph: '○○○ 1.6' }], ['why', '등록하는 까닭', 'sel', { o: ['매매', '증여', '상속', '그 밖의 사유'] }], ['day', '산 날, 증여받은 날, 돌아가신 날(또는 사유가 생긴 날)', 'date', { w: 0 }]]], TASK(['자동차 이전등록을 신청하는 일', '자동차등록증을 받는 일', '취득세를 신고하고 세금과 수수료를 내는 일', '자동차등록번호판을 반납하고 받는 일'], [3]), END('등록관청', '○○시장, ○○구청장', [SUB])],
      tasks: v => ['자동차 이전등록을 신청하는 일', '자동차등록증을 받는 일', '취득세를 신고하고 세금과 수수료를 내는 일', '자동차등록번호판을 반납하고 받는 일'], rows: v => [['자동차등록번호', esc(v.no)], ['차 이름', esc(v.nm)], ['등록하는 까닭', esc(v.why) + (D(v.day) ? ` (${kd(v.day)})` : '')], ['본인의 자격', esc(v.ac)]], att: () => ['위임하는 사람의 신분증 사본(법인은 법인인감증명서)'] },
    estate: { tt: '위 임 장', sub: '부동산 계약', form: [A(), Bb(), ['부동산과 계약', [['deal', '계약의 종류', 'sel', { o: ['세놓기', '세 들기', '팔기', '사기'] }], ['lim', '금액의 뜻', 'sel', { o: ['이 금액으로', '이 금액 이상으로', '이 금액 이하로'] }], ['loc', '부동산의 주소(동, 호수까지)', 'text', { w: 1 }], ['pr', '보증금 또는 매매대금(원)', 'num'], ['rent', '월세(원, 없으면 비움)', 'num']]], ['맡길 일', [...DT.map((f, i) => ['t' + i, ['계약서 작성과 서명', '조건과 특약 협의', '계약금 주고받기', '잔금 주고받기', '열쇠와 건물 인도', '거래 신고서 제출'][i], 'chk', { on: i < 2 }]), ['tm', '더 적을 일(한 줄에 하나씩)', 'area', { w: 1 }], CASH, SUB], 'poa-list'], END('계약 상대방', '이름을 모르면 비워 둡니다')],
      tasks: v => DT.map(f => f(v)), rows: v => [['부동산', esc(v.loc)], ['계약의 종류', { 세놓기: '임대차(본인이 임대인)', '세 들기': '임대차(본인이 임차인)', 팔기: '매매(본인이 매도인)', 사기: '매매(본인이 매수인)' }[v.deal]], [lease(v) ? '보증금' : '매매대금', has(v.pr) ? `${won(v.pr) || esc(v.pr)} ${{ '이 금액으로': '', '이 금액 이상으로': '이상', '이 금액 이하로': '이하' }[v.lim]}` : ''], ...(lease(v) ? [['월세', won(v.rent) || (num(v.rent) === 0 && /^\s*0*\s*원?\s*$/.test(v.rent) ? '' : esc(v.rent)), 1]] : [])], cashrow: v => sale(v), att: () => ['위임하는 사람의 인감증명서 또는 본인서명사실확인서', '위임하는 사람의 신분증 사본'] },
    bank: { tt: '위 임 장', sub: '은행 업무', form: [A(), Bb(), ['계좌와 금액', [['bk', '은행과 지점', 'text', { ph: '○○은행 ○○지점' }], ['pr', '금액(원, 정해졌을 때만)', 'num']]], TASK(['예금을 해지하고 돈을 받는 일', '만기 된 예금을 찾는 일', '통장이나 카드의 분실을 신고하고 다시 받는 일', '예금 잔액증명서를 받는 일', '거래내역서를 받는 일'], [1, 2, 3, 4]), END('내는 곳', '○○은행 ○○지점장', [CASH, SUB])],
      tasks: () => ['예금을 해지하고 돈을 받는 일', '만기 된 예금을 찾는 일', '통장이나 카드의 분실을 신고하고 다시 받는 일', '예금 잔액증명서를 받는 일', '거래내역서를 받는 일'], rows: v => [['은행', esc(v.bk)], ['계좌번호', ''], ['금액', won(v.pr) || esc(v.pr), 1]], att: () => ['위임하는 사람의 인감증명서(도장을 찍을 때) 또는 본인서명사실확인서(서명할 때)', '위임하는 사람의 신분증'] },
    telecom: { tt: '위 임 장', sub: '통신 서비스', form: [A(), Bb(), ['회선', [['tc', '통신사', 'text', { ph: '통신사 이름' }], ['tn', '맡길 전화번호나 상품', 'text', { ph: '010-0000-0000, 인터넷' }]]], TASK(['서비스를 해지하는 일', '명의를 다른 사람에게 넘기는 일', '다른 사람의 명의를 넘겨받는 일', '유심을 다시 받는 일', '요금제나 부가서비스를 바꾸는 일', '요금 내역서와 이용 증명서를 받는 일'], [1, 2, 3, 4, 5]), END('내는 곳', '○○ 대리점', [SUB])],
      tasks: () => ['서비스를 해지하는 일', '명의를 다른 사람에게 넘기는 일', '다른 사람의 명의를 넘겨받는 일', '유심을 다시 받는 일', '요금제나 부가서비스를 바꾸는 일', '요금 내역서와 이용 증명서를 받는 일'], rows: v => [['통신사', esc(v.tc)], ['회선', esc(v.tn)]], att: () => ['위임하는 사람의 인감증명서', '위임하는 사람의 신분증'] },
    school: { tt: '위 임 장', sub: '학교 증명서 발급', form: [A([['old', '학교 다닐 때 이름(바뀐 사람만)']]), Bb(), ['학교와 증명서', [['sc', '학교 이름', 'text', { ph: '○○고등학교' }], ['gy', '졸업한 해와 학과', 'text', { ph: '2015년 2월 졸업' }], ['use', '쓰는 곳', 'text', { ph: '회사 제출' }], ['n0', '졸업증명서(통)', 'num', { d: '1' }], ['n1', '성적증명서(통)', 'num'], ['n2', '학교생활기록부(통)', 'num'], ['n3', '재학, 제적 증명서(통)', 'num']]], ['날짜', [['sign', '서명하는 날', 'date'], ['recv', '내는 곳', 'text', { ph: '○○고등학교장, ○○교육장' }], ['tm', '더 적을 일(한 줄에 하나씩)', 'area', { w: 1 }]]]],
      tasks: v => { const L = ['졸업증명서', '성적증명서', '학교생활기록부', '재학 또는 제적 증명서'].map((x, i) => num(v['n' + i]) > 0 ? `${x} ${num(v['n' + i])}통` : '').filter(Boolean); return L.length ? [`${L.join(', ')}${eul('통')} 신청하고 받는 일`] : []; }, all: 1, blankTask: '졸업증명서　　　통, 성적증명서　　　통, 학교생활기록부　　　통을 신청하고 받는 일', rows: v => [['학교', esc(v.sc)], ['졸업한 해와 학과', esc(v.gy)], ...(has(v.old) ? [['학교 다닐 때 이름', esc(v.old)]] : []), ['쓰는 곳', esc(v.use)]], noTerm: 1, att: () => ['위임하는 사람의 신분증 사본'] },
    job: { tt: '위 임 장', sub: '재직·경력증명서 발급', form: [A(), Bb(), ['회사와 증명서', [['sc', '회사 이름'], ['gy', '부서와 직위', 'text', { ph: '영업부 대리' }], ['pe', '일한 기간', 'text', { ph: '2020. 3. 2.부터 지금까지' }], ['use', '쓰는 곳', 'text', { ph: '은행 대출, 새 회사' }], ['n0', '재직증명서(통)', 'num', { d: '1' }], ['n1', '경력증명서(통)', 'num'], ['n2', '근로소득 원천징수영수증(통)', 'num'], ['inc', '증명서에 넣을 내용', 'text', { w: 1, ph: '일한 기간, 업무 종류, 직위', d: '일한 기간, 업무 종류, 직위' }]]], ['날짜', [['sign', '서명하는 날', 'date'], ['recv', '내는 곳', 'text', { ph: '주식회사 ○○ 대표이사' }], ['tm', '더 적을 일(한 줄에 하나씩)', 'area', { w: 1 }]]]],
      tasks: v => { const L = ['재직증명서', '경력증명서', '근로소득 원천징수영수증'].map((x, i) => num(v['n' + i]) > 0 ? `${x} ${num(v['n' + i])}통` : '').filter(Boolean); return L.length ? [`${L.join(', ')}을 신청하고 받는 일`] : []; }, all: 1, blankTask: '재직증명서　　　통, 경력증명서　　　통을 신청하고 받는 일', rows: v => [['회사', esc(v.sc)], ['부서와 직위', esc(v.gy)], ['일한 기간', esc(v.pe)], ['넣을 내용', esc(v.inc)], ['쓰는 곳', esc(v.use)]], noTerm: 1, att: () => ['위임하는 사람의 신분증 사본'] },
    mail: { tt: '위 임 장', sub: '우편물·택배 수령', form: [A(), Bb(), ['우편물이나 택배', [['kind', '무엇을 찾나요', 'sel', { o: ['등기우편물', '소포', '택배', '맡겨 둔 물건'] }], ['no', '등기번호나 운송장번호', 'text', { ph: '도착안내서에 적혀 있습니다' }], ['fr', '보낸 사람'], ['qty', '개수', 'num', { d: '1' }]]], ['날짜', [['sign', '서명하는 날', 'date'], ['recv', '찾는 곳', 'text', { ph: '○○우체국장, ○○택배 영업소' }], ['tm', '더 적을 일(한 줄에 하나씩)', 'area', { w: 1 }]]]],
      tasks: v => [`위에 적은 ${v.kind || '우편물'}${eul(v.kind || '우편물')} 대신 받고 수령을 확인하는 일`], all: 1, blankTask: '위에 적은 우편물을 대신 받고 수령을 확인하는 일', rows: v => [['받을 것', v.blank ? '' : esc(v.kind) + (num(v.qty) ? ` ${num(v.qty)}개` : '')], ['번호', esc(v.no)], ['보낸 사람', esc(v.fr)]], noTerm: 1, att: () => ['위임하는 사람의 신분증 사본', '우편물 도착안내서', '관계를 알 수 있는 서류'] },
    seal: { form: [['위임하는 사람(위임자)', [['an', '성명'], ['ad', '주소', 'text', { w: 1 }], ['idk', '신분증 종류', 'sel', { o: ['주민등록증', '자동차운전면허증', '여권', '장애인등록증', '국가보훈등록증'] }], ['nat', '국적(재외공관 확인을 받을 때만)']]], ['위임받는 사람(대리인)', [['bn', '성명'], ['bb', '생년월일(나이 확인에만 씁니다)', 'text', { ph: '1980. 1. 1.' }], ['bd', '주소', 'text', { w: 1 }], ['br', '관계', 'text', { ph: '배우자, 자녀' }]]], ['인감증명서', [['use', '용도', 'text', { ph: '은행 대출용, 자동차 매매용' }], ['qty', '발급통수', 'num', { d: '1' }], ['why', '위임 사유', 'text', { ph: '병원 입원, 직장 근무' }], ['sign', '위임하는 날', 'date']]]] },
    resident: { form: [['위임한 사람', [['an', '성명'], ['at', '연락처', 'text', { mode: 'tel' }], ['ad', '주소', 'text', { w: 1 }], ['rel', '대상자와의 관계', 'text', { ph: '본인' }]]], ['위임받은 사람(신청인)', [['bn', '성명'], ['bt', '연락처', 'text', { mode: 'tel' }], ['bd', '주소(시·도, 시·군·구까지만)', 'text', { w: 1 }]]], ['등본(세대 모두가 나오는 서류)', [['q0', '등본(통)', 'num', { d: '1' }], ['yr0', '옛 주소를 몇 년 넣을지(비우면 전체)', 'num'], ['e0', '과거의 주소 변동 사항', 'chk'], ['e1', '세대 구성 사유', 'chk'], ['e2', '세대 구성 일자', 'chk'], ['e3', '발생일 / 신고일', 'chk'], ['e4', '변동사유', 'chk'], ['e5', '다른 세대원의 이름', 'chk', { on: 1 }], ['e6', '주민등록번호 뒷자리(세대 전부)', 'chk'], ['e7', '세대원의 세대주와의 관계', 'chk', { on: 1 }], ['e8', '동거인', 'chk']], 'poa-list'], ['초본(한 사람의 주소 기록)', [['q1', '초본(통)', 'num'], ['yr1', '옛 주소를 몇 년 넣을지(비우면 전체)', 'num'], ['h0', '개인 인적 사항 변경 내용', 'chk'], ['h1', '과거의 주소 변동 사항', 'chk'], ['h2', '옛 세대주의 성명과 관계', 'chk'], ['h3', '주민등록번호 뒷자리', 'chk'], ['h4', '세대주의 성명과 관계', 'chk'], ['h5', '발생일 / 신고일', 'chk'], ['h6', '변동사유', 'chk'], ['h7', '병역 사항', 'chk'], ['h8', '국내거소신고번호 / 외국인등록번호', 'chk']], 'poa-list'], ['용도와 날짜', [['use', '용도 및 목적', 'text', { ph: '회사 제출' }], ['sign', '위임하는 날', 'date'], ['recv', '내는 곳', 'text', { ph: '○○동장' }]]]] },
    family: { form: [['위임하는 사람', [['an', '성명'], ['at', '연락처', 'text', { mode: 'tel' }], ['ad', '주소', 'text', { w: 1 }], ['ty', '자격', 'sel', { o: ['본인', '배우자', '부모', '자녀', '조부모', '손자녀'] }]]], ['대리인', [['bn', '성명'], ['bt', '연락처', 'text', { mode: 'tel' }], ['bd', '주소', 'text', { w: 1 }], ['br', '위임하는 사람과의 관계', 'text', { ph: '형제, 직원' }]]], ['누구의 어떤 증명서', [['who', '증명서에 나올 사람(대상자)', 'text'], ['base', '대상자의 등록기준지', 'text', { ph: '옛 호적의 본적과 비슷합니다' }], ['lv', '증명서의 종류', 'sel', { o: ['일반', '상세', '특정'] }], ['g0', '가족관계증명서(통)', 'num', { d: '1' }], ['g1', '기본증명서(통)', 'num'], ['g2', '혼인관계증명서(통)', 'num'], ['g3', '입양관계증명서(통)', 'num'], ['use', '청구하는 까닭', 'text', { w: 1, ph: '회사 제출, 연금 청구' }], ['sign', '위임하는 날', 'date']]]] },
    english: { form: [['Principal(위임하는 사람)', [['an', '이름(여권의 영문)', 'text', { ph: 'HONG GILDONG' }], ['ab', '생년월일', 'text', { ph: '1980. 1. 1.' }], ['ad', '주소(영문)', 'text', { w: 1 }], ['nat', '국적', 'text', { d: 'Republic of Korea' }]]], ['Agent(대리인)', [['bn', '이름(영문)', 'text', { ph: 'KIM MINJI' }], ['bb', '생년월일', 'text', { ph: '1980. 1. 1.' }], ['bd', '주소(영문)', 'text', { w: 1 }], ['br', '관계(영문)', 'text', { ph: 'spouse, sister' }]]], ['맡길 일', [['pre', '문장 고르기', 'sel', { o: Object.keys(EN), ol: Object.values(EN).map(x => x[1]), w: 1 }], ['tm', '더 적을 일(영문, 한 줄에 하나씩)', 'area', { w: 1 }], ['obj', '대상(증명서 이름, 부동산 주소, 차량번호)', 'text', { w: 1, ph: 'Family Relation Certificate, 2 copies' }], ['ko', '한글 풀이를 함께 넣는다', 'chk', { on: 1, w: 1 }], ['c0', '다른 사람에게 다시 맡기지 못하게 한다', 'chk', { on: 1, w: 1 }]]], ['기간과 서명', [['from', '시작하는 날', 'date'], ['to', '끝나는 날', 'date'], ['sign', '서명하는 날', 'date'], ['pl', '서명하는 곳(영문)', 'text', { ph: 'Los Angeles, U.S.A.' }]]]] },
  };
  const fields = k => K[k].form.flatMap(g => g[1]), first = k => Object.fromEntries(fields(k).map(([n, , ty = 'text', o = {}]) => [n, ty === 'chk' ? !!o.on : ty === 'sel' ? o.o[0] : o.d || '']));
  const lines = s => t(s).split(/\n/).map(x => x.trim()).filter(Boolean);
  const tasks = (k, v) => { const T = K[k].tasks(v); return [...(K[k].all ? T : T.filter((_, i) => v['t' + i])), ...lines(v.tm)]; };

  // ---------- 살펴볼 곳. [무거움, 글]
  const WIDE = /(모든|일체의?|전부의?)\s*(권한|권리|업무|사무|행위|일|것)|(권한|권리|업무|사무|행위)(을|를|의)?\s*(일체|일절|전부|전반|모두)|일체를|전권|포괄/;
  function check(k, v, today) {
    const o = [], hot = x => o.push([1, x]), soft = x => o.push([0, x]), all = fields(k).filter(f => !['chk', 'sel'].includes(f[2])).map(f => t(v[f[0]])).join('\n');
    if (/\d{6}\s*-?\s*[0-9]\d{6}(?!\d)/.test(all) && !['mail'].includes(k)) hot('주민등록번호로 보이는 숫자가 있습니다. 화면에는 넣지 말고, 꼭 필요한 종이에만 손으로 적으세요.');
    for (const [f, l, ty] of fields(k)) { if (!has(v[f])) continue; const x = num(v[f]), whole = /^\s*(\d[\d,]*)\s*(원|통|부|개)?\s*$/.test(String(v[f]));
      if (['pr', 'rent'].includes(f) && !whole) hot(`${l.replace(/\(.*$/, '')} 칸은 숫자로만 적으세요. 보기: 200000000`); else if (ty === 'num' && !['pr', 'rent'].includes(f) && (!whole || x > 999)) hot(`"${l.replace(/\(.*$/, '') || l}" 칸은 0 이상의 정수로 적으세요.`); }
    if (!has(v.an)) soft('위임하는 사람의 이름이 비어 있습니다.'); if (!has(v.bn)) soft('위임받는 사람의 이름이 비어 있습니다.');
    if (has(v.an) && t(v.an) === t(v.bn) && (!has(v.ab) || t(v.ab) === t(v.bb))) hot('위임하는 사람과 위임받는 사람이 같습니다.');
    if (WIDE.test([v.tm, v.why, v.use].map(t).join('\n'))) hot('맡기는 범위가 너무 넓습니다. 무엇을, 어디까지 하는지 하나씩 적으세요.');
    if (K[k].tasks && !tasks(k, v).length) hot('맡길 일을 하나 이상 고르거나 적으세요.');
    if (D(v.from) && D(v.to) && v.to < v.from) hot('끝나는 날이 시작하는 날보다 앞섭니다.');
    if ('to' in v && !D(v.to)) soft('끝나는 날이 없습니다. 날짜를 정해 두면 일이 끝난 뒤에 위임장이 다시 쓰이는 것을 막기 쉽습니다.');
    if (D(v.to) && D(v.sign) && v.to < v.sign) hot('끝나는 날이 서명하는 날보다 앞섭니다.'); else if (D(v.to) && today && v.to < today) hot('끝나는 날이 이미 지났습니다.');
    if (D(v.sign) && D(v.from) && v.from < v.sign) soft('시작하는 날이 서명하는 날보다 앞섭니다. 날짜를 다시 보세요.');
    if (!D(v.sign)) soft('서명하는 날이 비어 있습니다. 서명할 때 손으로 적어도 됩니다.');
    if (k === 'seal') {
      const b = birth(v.bb), on = D(v.sign) ? v.sign : today; if (has(v.bb) && !b) soft('대리인의 생년월일을 1980. 1. 1.처럼 적어 주세요.'); if (b && on && b > on) hot('대리인의 생년월일이 위임하는 날보다 뒤입니다. 다시 보세요.'); else if (b && on && age(b, on) < 17) hot(`대리인이 ${age(b, on)}세입니다. 인감증명서는 17세 이상인 사람만 대신 받을 수 있습니다(인감증명법 시행령 제13조제1항).`);
      if (D(v.sign)) { const e = sealEnd(v.sign); (today && e < today ? hot : soft)(`이 위임장의 유효기간은 위임한 날부터 6개월입니다. 달력으로 세면 ${sd(e)}까지인데, 첫날을 넣어 세면 하루 빨라지니 그 전에 여유 있게 내세요.`); }
      if (!has(v.use)) soft('용도를 적으세요. 인감증명서를 낼 곳에서 요구하는 내용을 그대로 적습니다.'); if (!num(v.qty)) soft('발급통수를 적지 않으면 1부만 나옵니다.'); if (/매매|매도/.test(v.use) && /부동산|자동차|집|차량/.test(v.use)) soft('부동산이나 자동차를 파는 데 쓸 인감증명서에는 살 사람의 성명, 주소, 주민등록번호가 들어갑니다. 대리인이 창구에서 알려 줄 수 있게 함께 적어 주세요.');
    }
    if (k === 'car' && D(v.day)) { const e = carEnd(v.why, v.day); (today && e < today ? hot : soft)(`이전등록 신청 기한은 ${sd(e)}입니다(${{ 매매: '산 날부터 15일', 증여: '증여받은 날부터 20일', 상속: '돌아가신 달의 말일부터 6개월' }[v.why] || '사유가 생긴 날부터 15일'}, 자동차등록령 제26조).`); }
    if (k === 'car' && v.why === '매매' && /양도인/.test(v.ac)) soft('파는 사람은 자동차 매도용 인감증명서나 본인서명사실확인서를 따로 준비합니다.');
    if (k === 'estate') { if (!has(v.loc)) soft('부동산의 주소를 등기부와 똑같이, 동과 호수까지 적으세요.'); if (!num(v.pr)) soft('금액이 비어 있습니다. 얼마에 계약해도 되는지 적어 두면 다툼을 줄일 수 있습니다.'); if (sale(v) && (v.t2 || v.t3) && !v.c1) hot('대리인이 돈을 받게 되어 있습니다. 본인 이름의 계좌로만 받게 하는 조건을 켜 두는 쪽이 안전합니다.'); }
    if (k === 'bank') soft('계좌번호는 화면에 넣지 않습니다. 인쇄한 뒤 손으로 적으세요.');
    if (k === 'resident') { if (!num(v.q0) && !num(v.q1)) hot('등본이나 초본의 통수를 적으세요.'); if (!num(v.q1) && [0, 1, 2, 3, 4, 5, 6, 7, 8].some(i => v['h' + i])) soft('초본 항목을 골랐는데 초본 통수가 비어 있습니다. 통수를 적어야 견본에 표시됩니다.'); if ((has(v.yr0) && !v.e0) || (has(v.yr1) && !v.h1)) soft('몇 년을 넣을지 적었으면 "과거의 주소 변동 사항"도 골라야 합니다.'); if (!has(v.use)) soft('용도 및 목적을 적으세요.'); if (v.e6 || v.h3) soft('주민등록번호 뒷자리는 내는 곳에서 요구할 때만 넣으세요.'); }
    if (k === 'family') { if (![0, 1, 2, 3].some(i => num(v['g' + i]))) hot('받을 증명서의 통수를 적으세요.'); if (/형제|자매|누나|언니|오빠|동생|시부모|장인|장모|사위|며느리/.test(v.br)) soft('형제자매와 배우자의 부모는 위임장 없이 받을 수 없어서 대리인으로 신청합니다.'); if (v.ty === '본인' && /^(배우자|자녀|아들|딸|부모|아버지|어머니|손자|손녀)$/.test(t(v.br))) soft('배우자, 부모, 자녀는 위임장 없이 본인 이름으로 신청할 수 있습니다. 창구에 먼저 물어보세요.'); if (v.lv === '상세') soft('상세증명서는 내는 곳에서 요구할 때만 받으세요. 요구하는 쪽은 그 까닭을 설명해야 합니다(가족관계등록법 제14조제5항).'); }
    if (k === 'english') { if (/[가-힣]/.test([v.an, v.bn, v.ad, v.bd, v.tm, v.obj].join(''))) soft('영문 칸에 한글이 있습니다.'); if (v.pre === 'own' && !lines(v.tm).length) hot('맡길 일을 영문으로 적으세요.'); }
    return o;
  }

  // ---------- 종이
  const ln = n => `<i class="poa-ln poa-ln${n}"></i>`, cell = x => has(x) ? `<b>${x}</b>` : '', dl = s => D(s) ? `<b>${kd(s)}</b>` : `${ln(1)}년 ${ln(1)}월 ${ln(1)}일`;
  const sample = (x, u) => `<p class="poa-smp">옮겨 적을 견본입니다. 내는 종이는 ${x}${u}.</p>`;
  function basic(k, v) {
    const Q = K[k], B = v.blank, L = B ? (Q.blankTask ? [Q.blankTask] : k === 'general' ? [] : Q.tasks(v)) : tasks(k, v), g = n => B ? '' : cell(esc(v[n])), th = (x, c = '') => `<th scope="row"${c}>${x}</th>`, wide = (x, h) => `<tr class="poa-r">${th(x, ' colspan="2"')}<td colspan="3">${h}</td></tr>`;
    const rows = Q.rows(B ? { ...first(k), ...(k === 'estate' ? { deal: v.deal } : {}), blank: 1, why: '', use: '', inc: '', ac: '', nm: '', qty: '' } : v).filter(([, h, opt]) => B || !opt || has(h));
    const con = [v.c0 && '대리인은 이 일을 다른 사람에게 다시 맡길 수 없다.', v.c1 && (!Q.cashrow || Q.cashrow(v)) && '돈은 위임하는 사람 이름의 계좌로만 받는다.'].filter(Boolean);
    const bl = B && ['car', 'bank', 'telecom', 'estate'].includes(k), box = x => bl ? `□ ${x}` : x;
    return `<h2 class="poa-ttl">${Q.tt}</h2>${Q.sub ? `<p class="poa-sub">(${Q.sub})</p>` : ''}
<table class="poa-doc"><tbody>
<tr class="poa-r">${th('위임하는<br>사람', ' class="poa-c1" rowspan="3"')}${th('이름', ' class="poa-c2"')}<td class="poa-c3">${g('an')}</td>${th('생년월일', ' class="poa-c2"')}<td class="poa-c4">${g('ab')}</td></tr>
<tr class="poa-r">${th('주소')}<td colspan="3">${g('ad')}</td></tr>
<tr class="poa-r">${th('연락처')}<td colspan="3">${g('at')}</td></tr>
<tr class="poa-r">${th('위임받는<br>사람', ' rowspan="3"')}${th('이름')}<td>${g('bn')}</td>${th('생년월일')}<td>${g('bb')}</td></tr>
<tr class="poa-r">${th('주소')}<td colspan="3">${g('bd')}</td></tr>
<tr class="poa-r">${th('연락처')}<td>${g('bt')}</td>${th('관계')}<td>${g('br')}</td></tr>
${rows.map(([a, h]) => wide(a, B ? (a === '계약의 종류' ? h : '') : cell(h))).join('\n')}
<tr class="poa-big">${th('맡기는 일', ' colspan="2"')}<td colspan="3">${L.length ? bl ? L.map(x => `<p>${box(esc(x))}</p>`).join('') + '<p>□ 그 밖의 일:</p>' : L.length > 1 ? `<ol>${L.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : `<p>${esc(L[0])}</p>` : ''}</td></tr>
${Q.noTerm ? '' : wide('맡기는 기간', B || (!D(v.from) && !D(v.to)) ? `${ln(1)}년 ${ln(1)}월 ${ln(1)}일부터 ${ln(1)}년 ${ln(1)}월 ${ln(1)}일까지` : `${D(v.from) ? `<b>${kd(v.from)}</b>` : '서명한 날'}부터 ${D(v.to) ? `<b>${kd(v.to)}</b>까지` : '맡긴 일이 끝날 때까지'}`)}
${con.length ? wide('조건', con.join('<br>')) : ''}
${wide('붙이는 서류', Q.att(v).map((x, i) => `${i + 1}. ${x}`).join('<br>'))}
</tbody></table>
<p class="poa-end">본인은 위 대리인에게 위와 같이 위임합니다.</p>
<p class="poa-end">${B ? dl('') : dl(v.sign)}</p>
<p class="poa-sig">위임하는 사람 ${!B && has(v.an) ? `<b>${esc(v.an)}</b>` : ln(2)} (서명 또는 인)</p>
<p class="poa-to">${!B && has(v.recv) ? `<b>${esc(t(v.recv).replace(/\s*(귀하|귀중)$/, ''))}</b>` : ln(3)} 귀하</p>`;
  }
  const ck = (on, x) => `${on ? '[√]' : '[ ]'} ${x}`;
  function seal(v) {
    const B = v.blank, g = n => B ? '' : cell(esc(v[n])), date = s => `<p class="poa-dr">${!B && D(s) ? `<b>${kd(s)}</b>` : `${ln(1)}년 ${ln(1)}월 ${ln(1)}일`}</p>`;
    const K7 = [8, 11, 20, 15, 17, 13, 16], T7 = (c, r) => `<div class="poa-ws"><table class="poa-doc poa-law poa-seal"><colgroup>${c.map(x => `<col class="poa-k${x}">`).join('')}</colgroup><tbody>${r}</tbody></table></div>`, h = (x, k, a = '') => `<th scope="row"${k ? ` class="poa-k${k}"` : ''}${a}>${x}</th>`, d = (x, k, a = '') => `<td${k ? ` class="poa-k${k}"` : ''}${a}>${x}</td>`, tr = (...x) => `<tr class="poa-r">${x.join('')}</tr>`;
    const top = `${T7(K7, tr(h('위임자', 8, ' rowspan="3"'), h('성명', 11), d(`${g('an')} (서명 또는 날인)`, 0, ' colspan="2"'), h('주민등록번호', 17), d('', 0, ' colspan="2"')) + tr(h('국적', 11), d(g('nat'), 20), h('주소', 15), d(g('ad'), 0, ' colspan="3"')) + tr(h('신분증<br>종류', 11), d(g('idk'), 20), h('용도', 15), d(g('use'), 17), h('발급통수', 13), d(!B && num(v.qty) ? `<b>${num(v.qty)}</b>` : '', 16)) + tr(h('대리인', 8, ' rowspan="2"'), h('성명', 11), d(g('bn'), 20), h('주민등록번호', 15), d('', 0, ' colspan="3"')) + tr(h('주소', 11), d(g('bd'), 0, ' colspan="3"'), h('관계', 13), d(g('br'), 16)) + tr(h('위임 사유', 0, ' colspan="2"'), d(g('why'), 0, ' colspan="5"')))}
<p class="poa-end">본인은 상기와 같은 사유로 인감증명서 발급을 위 대리인에게 위임합니다.</p>${date(v.sign)}`;
    if (!B) return `${sample('별지 제13호서식에 위임하는 사람이 손으로 적습니다', '')}<p class="poa-no">인감증명법 시행령 [별지 제13호서식] 앞쪽의 위임장 부분</p><h2 class="poa-ttl poa-ttl2">[인감증명서 발급 위임장]</h2><p class="poa-no poa-mv">표를 옆으로 밀면 나머지 칸이 보입니다.</p>${top}<p class="poa-no">주민등록번호 두 칸은 종이에만 적습니다. 미성년자나 피한정후견인의 인감증명서라면 아래쪽 동의서도 법정대리인이나 한정후견인이 적습니다.</p>`;
    return `<p class="poa-no">■ 인감증명법 시행령 [별지 제13호서식] &lt;개정 2020. 2. 18.&gt; (앞쪽)</p>
<h2 class="poa-ttl poa-ttl3">[　] 인감증명서 발급 위임장 또는 미성년자의 법정대리인ㆍ한정후견인 및 성년후견인 동의서<br>[　] 재외공관 및 수감기관 확인서<br>[　] 세무서(세무서장) 확인서</h2>
<p class="poa-no">※ 뒤쪽의 유의사항을 읽고 <b>위임자 자필로</b> 작성하기 바라며, <b>국적란은 재외공관에서 확인하는 경우에만 작성하면 됩니다.</b> 위임자가 사망한 경우 사망시점부터 인감증명을 대리 발급 신청하면 수사기관에 고발될 수 있습니다.<br>※ 인감신고인은 인감증명서 발급사실 통보 서비스를 신청하면 인감증명서 발급 즉시, 휴대전화 문자로 그 사실을 통보받을 수 있습니다.</p>
<h3 class="poa-h3">[인감증명서 발급 위임장]</h3>${top}
<h3 class="poa-h3">[미성년자의 법정대리인, 한정후견인 및 성년후견인 동의서]</h3>
${T7([13, 26, 15, 17, 13, 16], tr(h('성명', 13), d('', 0, ' colspan="2"'), h('주민등록번호', 17), d('', 0, ' colspan="2"')) + tr(h('주소', 13), d('', 0, ' colspan="5"')) + tr(h('관계', 13), d('', 26), h('발급통수', 15), d('', 17), h('인감㊞ 또는 서명<br><small>※서명 시 본인서명사실확인서 첨부</small>', 13), d('', 16)))}
<p class="poa-end">(성명: ${ln(2)}) 에 대한 인감증명서 발급을 동의합니다.</p>${date('')}
<p class="poa-end">위의 위임(동의) 사실을 확인합니다.</p>${date('')}
<p class="poa-dr">[　] 재외공관(영사관) ${ln(2)} (서명 또는 인)</p><p class="poa-dr">[　] 수감기관(교도관) ${ln(2)} (직인), ${ln(2)} (서명 또는 인)</p>
<table class="poa-doc poa-law"><tbody><tr class="poa-r"><th scope="row" class="poa-c5" rowspan="2">세무서장<br>확인</th><th scope="row" class="poa-c5">부동산 종류</th><td></td></tr><tr class="poa-r"><th scope="row">부동산 소재지</th><td></td></tr></tbody></table>
<p class="poa-end">위의 사항에 대하여 확인합니다.</p>${date('')}<p class="poa-dr">세 무 서 장　　　직인</p>
<section class="poa-brk"><p class="poa-no">(뒤쪽)</p><h3 class="poa-h3">유의사항 및 작성방법</h3>${NOTE13.map(x => `<p class="poa-nt">${x}</p>`).join('')}</section>`;
  }
  const NOTE13 = ['1. 위임장 또는 미성년자의 법정대리인, 한정후견인 및 성년후견인의 동의서 위임한 연월일을 적습니다. 위임장의 유효기간은 위임 또는 동의일부터 6개월까지 입니다.', '2. 인감증명서를 2부 이상 발급받으려는 경우에는 위임장 또는 동의서의 발급 통수란에 필요한 수량을 적어야 하며, 기재되어 있지 않을 경우에는 1부가 발급됩니다.', '3. 위임장의 용도란은 인감증명서를 제출할 곳에서 필요로 하는 내용(예시: 부동산 매매용, 근저당 설정용, 자동차 매매용 등)을 적고, 위임자란의 서명은 사인의 형태로도 할 수 있으며, 날인은 인감도장이 아니라도 관계없습니다.<br>※ 용도란에 "부동산 매매에 관한 모든 권한 위임" 등과 같은 내용으로 적지 않아야 합니다.', '4. 미성년자, 피한정후견인 또는 피성년후견인의 인감증명서를 위임받아 발급받으려는 경우에는 위임장과 미성년자의 법정대리인, 한정후견인 또는 성년후견인의 동의서를 모두 작성해야 합니다.', '5. 주민등록 말소자(국외이주로 인한 주민등록말소자 제외) 또는 거주불명등록자에게는 위임을 할 수 없으며, 위임장의 기재내용을 확인하기 위하여 위임자의 신분증을 지참해야 하고, 대리인 및 위임자가 제출하는 신분증은 주민등록증, 자동차운전면허증, 여권, 장애인등록증[(복지카드), 주민등록번호와 주소가 기재되어 있지 않은 장애인등록증ㆍ복지카드는 제외합니다] 중 하나를 선택하여 제출합니다.', '6. 주민등록번호란에 미주민등록 재외국민은 여권번호를, 국내거소신고자는 국내거소신고번호를, 외국인은 외국인등록번호를 적습니다.', '7. 재외국민, 해외거주(체류)자, 수감자가 인감증명서 발급을 위임하여 신청하는 경우에는 다음 구분에 따라 해당 기관의 확인을 받아 제출해야 합니다. 이 경우 재외국민은 해외에 체류하는 경우로 한정하고, 재외국민의 부동산 권리 이전용인 경우에는 부동산의 종류와 소재지를 적어 소관 증명청의 소재지 또는 부동산 소재지를 관할하는 세무서장의 확인을 받아야 합니다.<br>가. 재외국민, 해외거주(체류)자: 재외공관(영사관)<br>나. 수감자: 수감기관(교도관)', '8. 다른 사람의 도장이나 서명을 위조하거나 부정하게 사용한 자(예: 다른 사람이나 사망한 사람의 위임장을 허위로 작성하여 인감증명서를 신청하거나 발급받은 자 등)는 「형법」 제231조부터 제240조까지의 규정에 따라 처벌을 받게 됩니다.'];
  function resident(v) {
    const g = n => cell(esc(v[n])), yr = (on, y) => `${ck(on && !num(y), '전체 포함')} ${ck(on && num(y) > 0, `직접 입력: 최근 ${num(y) || '　'}년 포함`)}`, inc = on => ck(on, '포함');
    const T = (n, L) => `<ol>${L.map(([a, h]) => `<li>${a} ${h}</li>`).join('')}</ol>`;
    const E0 = num(v.q0) > 0, H0 = num(v.q1) > 0, q = n => E0 && v['e' + n], h = n => H0 && v['h' + n];
    return `${sample('별지 제9호서식입니다', '')}<p class="poa-no">주민등록법 시행규칙 [별지 제9호서식] 앞쪽</p><h2 class="poa-ttl poa-ttl2">주민등록표 열람 또는 등ㆍ초본 교부 신청서 (위임용)</h2>
<table class="poa-doc poa-law"><tbody>
<tr class="poa-r"><th scope="row" class="poa-c1" rowspan="3">위임한<br>사람</th><th scope="row" class="poa-c2">성명</th><td class="poa-c3">${g('an')} (서명 또는 인)</td><th scope="row" class="poa-c2">연락처</th><td class="poa-c4">${g('at')}</td></tr>
<tr class="poa-r"><th scope="row">주민등록<br class="poa-br">번호</th><td></td><th scope="row">대상자와의 관계</th><td>${g('rel')}</td></tr>
<tr class="poa-r"><th scope="row">주소</th><td colspan="3">${g('ad')}</td></tr>
<tr class="poa-r"><th scope="row" rowspan="3">위임받은<br>사람<br>(신청인)</th><th scope="row">성명</th><td>${g('bn')} (서명 또는 인)</td><th scope="row">연락처</th><td>${g('bt')}</td></tr>
<tr class="poa-r"><th scope="row">주민등록<br class="poa-br">번호</th><td colspan="3"></td></tr>
<tr class="poa-r"><th scope="row">주소</th><td colspan="3">${g('bd')}</td></tr>
<tr class="poa-big"><th scope="row" colspan="2">등본 교부<br>( ${E0 ? num(v.q0) : '　'} )통</th><td colspan="3">${T(0, [['과거의 주소 변동 사항', yr(q(0), v.yr0)], ['세대 구성 사유', inc(q(1))], ['세대 구성 일자', inc(q(2))], ['발생일 / 신고일', inc(q(3))], ['변동사유', inc(q(4))], ['교부 대상자 외 세대주ㆍ세대원ㆍ외국인ㆍ외국국적동포의 이름', inc(q(5))], ['주민등록번호 뒷자리', q(6) ? '세대 전부 ☑' : '세대 전부 □'], ['세대원의 세대주와의 관계', inc(q(7)) + (q(7) ? '(일반 ☑, 상세 □)' : '')], ['동거인', inc(q(8))]])}</td></tr>
<tr class="poa-big"><th scope="row" colspan="2">초본 교부<br>( ${H0 ? num(v.q1) : '　'} )통</th><td colspan="3">${T(1, [['개인 인적 사항 변경 내용', inc(h(0)) + (h(0) ? '(전체 ☑)' : '')], ['과거의 주소 변동 사항', yr(h(1), v.yr1)], ['과거의 주소 변동 사항 중 세대주의 성명과 세대주와의 관계', inc(h(2)) + (h(2) ? '(일반 ☑)' : '')], ['주민등록번호 뒷자리', inc(h(3))], ['세대주의 성명과 세대주와의 관계', inc(h(4)) + (h(4) ? '(일반 ☑)' : '')], ['발생일 / 신고일', inc(h(5))], ['변동사유', inc(h(6))], ['병역 사항', inc(h(7)) + (h(7) ? '([√] 기본)' : '')], ['국내거소신고번호 / 외국인등록번호', inc(h(8))]])}</td></tr>
<tr class="poa-r"><th scope="row" colspan="2">용도 및 목적</th><td colspan="3">${g('use')}</td></tr></tbody></table>
<p class="poa-dr">${dl(v.sign)}</p><p class="poa-to">${has(v.recv) ? `<b>${esc(t(v.recv).replace(/\s*(귀하|귀중)$/, ''))}</b>` : ln(3)} 귀하</p>`;
  }
  function family(v) {
    const g = n => cell(esc(v[n])), C = ['가족관계증명서', '기본증명서', '혼인관계증명서', '입양관계증명서'].map((x, i) => num(v['g' + i]) ? `${x}(${esc(v.lv)}) ${num(v['g' + i])}통` : '').filter(Boolean), r = (a, h) => `<tr class="poa-r"><th scope="row" class="poa-c5">${a}</th><td>${h}</td></tr>`;
    const box = (h, L) => `<h3 class="poa-h3">${h}</h3><table class="poa-doc poa-law"><tbody>${L.map(x => r(...x)).join('')}</tbody></table>`;
    return `${sample('가족관계등록예규의 별지 제11호 신청서와 별지 제12호 위임장입니다', '')}<h2 class="poa-ttl poa-ttl2">신청서와 위임장에 적을 내용</h2>
${box('위임장에 적을 것', [['위임하는 사람', g('an')], ['자격', v.ty === '본인' ? '<b>본인</b>' : `<b>대상자의 ${esc(v.ty)}</b>`], ['주소', g('ad')], ['연락처', g('at')], ['대리인', g('bn')], ['대리인의 주소', g('bd')], ['대리인의 연락처', g('bt')], ['관계', g('br')], ['위임하는 날', D(v.sign) ? `<b>${kd(v.sign)}</b>` : ''], ['서명 또는 날인', '위임하는 사람이 종이에 직접 합니다']])}
${box('신청서에 적을 것', [['신청인', has(v.bn) ? `<b>${esc(v.bn)}</b>(창구에 가는 대리인)` : '창구에 가는 대리인의 이름'], ['신청인의 자격', `<b>대상자 ${v.ty === '본인' ? '본인' : `의 ${esc(v.ty)}`}의 대리인</b>`.replace('대상자 의', '대상자의')], ['대상자', g('who')], ['등록기준지', g('base')], ['증명서', cell(C.join('<br>'))], ['청구사유', g('use')]])}`;
  }
  function english(v) {
    const B = v.blank, P = EN[B ? 'own' : v.pre] || EN.own, ko = v.ko && !B, g = (n, w = 2) => !B && has(v[n]) ? `<b>${esc(v[n])}</b>` : ln(w), bd = n => { const b = birth(v[n]); return !B && has(v[n]) ? `<b>${b ? ed(b) : esc(v[n])}</b>` : ln(2); }, k = x => ko ? `<p class="poa-ko">${x}</p>` : '', L = B ? [] : [...P[2].map((x, i) => [x, P[3][i]]), ...lines(v.tm).map(x => [x, ''])], day = s => !B && D(s) ? `<b>${ed(s)}</b>` : ln(2), kn = n => has(v[n]) ? esc(v[n]) : '○○○';
    return `<h2 class="poa-ttl poa-ttle">POWER OF ATTORNEY</h2>${ko ? '<p class="poa-sub">위 임 장</p>' : ''}
<p class="poa-en">I, ${g('an')}, a national of ${B ? ln(2) : g('nat')}, born on ${bd('ab')}, holder of passport No. ${ln(2)}, residing at ${g('ad', 3)} (the "Principal"), hereby appoint ${g('bn')}, born on ${bd('bb')}, residing at ${g('bd', 3)}${!B && has(v.br) ? `, my <b>${esc(v.br)}</b>` : ''} (the "Agent"), as my attorney-in-fact to act on my behalf in the following matters:</p>${k(`본인 ${kn('an')}은(는) ${kn('bn')}을(를) 대리인으로 정하고 아래의 일을 맡깁니다.`)}
${L.length ? `<ol class="poa-eol">${L.map(([a, b]) => `<li>${esc(a)}.${ko && b ? `<br><small>${b}</small>` : ''}</li>`).join('')}</ol>` : `<p class="poa-wl">1. ${ln(4)}</p><p class="poa-wl">2. ${ln(4)}</p><p class="poa-wl">3. ${ln(4)}</p>`}
<p class="poa-en">Subject matter: ${g('obj', 4)}</p>${k('위의 일을 할 대상입니다.')}
<p class="poa-en">This Power of Attorney is valid from ${day('from' in v ? v.from : '')} to ${day(v.to)}, unless I revoke it earlier in writing.${B || v.c0 ? ' The Agent may not delegate this authority to any other person.' : ''}</p>${k(`이 위임장은 위에 적은 기간에만 쓸 수 있고, 본인이 글로 철회하면 그 전에도 끝납니다.${v.c0 ? ' 대리인은 다른 사람에게 다시 맡길 수 없습니다.' : ''}`)}
<p class="poa-en">Signed at ${g('pl')} on ${day(v.sign)}.</p>
<p class="poa-esig">Signature of Principal: ${ln(3)}</p><p class="poa-esig">Name in print: ${g('an', 3)}</p>
<table class="poa-doc poa-nota"><tbody><tr class="poa-nb"><td><small>For notary public or consular officer use only${ko ? '(공증인이나 영사가 쓰는 칸)' : ''}</small></td></tr></tbody></table>`;
  }
  /** 맡길 일 한 문장에 무엇이 빠졌는지. [있음, 이름, 설명] */
  const scope = s => { const x = t(s); return [
    [/증명서|초본|등본|대장|원부|영수증|확인서|내역서|아파트|주택|토지|건축물|건물|부동산|동 \d|\d호|자동차|차량|\d{2,3}[가-힣] ?\d{4}|계좌|예금|통장|전화|회선|우편|등기|택배|소포|서류|신고서|신청서|물건|계약/.test(x), '무엇을', '증명서 이름, 부동산 주소, 차량번호처럼 대상을 하나로 짚는 말'],
    [/신청|발급|수령|받|제출|서명|체결|작성|납부|해지|신고|찾|넘기|넘겨|인도|협의|계약하|계약을 맺/.test(x), '어떻게', '신청하고 받는 일, 계약서에 서명하는 일처럼 하는 행동'],
    [/\d+\s*(통|부|장|개|건|대|원|만 ?원|억|회|번)|[한두세] ?(통|부|장|개|건|번)|\d{2,3}[가-힣] ?\d{4}/.test(x), '얼마나', '몇 통, 몇 개, 얼마까지인지 알 수 있는 말'],
    [!WIDE.test(x) && !/등 ?일체/.test(x), '좁은 범위', '"모든 권한", "일체의 행위" 같은 말이 없는지']]; };
  const paper = (k, v) => k === 'seal' ? seal(v) : k === 'resident' ? resident(v) : k === 'family' ? family(v) : k === 'english' ? english(v) : basic(k, v);
  return { K, EN, fields, first, tasks, check, paper, scope, esc, months, sealEnd, carEnd, birth, age, hangul, won, add, kd, sd, ed, eul };
})();

if (typeof module !== 'undefined') module.exports = Poa;
if (typeof document !== 'undefined') { const box = document.querySelector('[data-poa]'); if (box) {
  const k = box.dataset.poa, sheet = document.querySelector('[data-poa-out]'), say = document.querySelector('[data-poa-say]'), el = [...box.querySelectorAll('input, select, textarea')], q = s => document.querySelector(s);
  const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const read = () => Object.fromEntries(el.map(e => [e.name, e.type === 'checkbox' ? e.checked : e.value]));
  // 처음 열었을 때는 알림을 띄우지 않는다. 칸을 하나라도 건드린 뒤부터 보여 준다
  let used = false; const first = say.innerHTML, go = e => { if (e) used = true; const v = read(), c = Poa.check(k, v, today); sheet.innerHTML = Poa.paper(k, v); say.innerHTML = !used ? first : c.length ? `<ul>${c.map(([h, x]) => `<li${h ? ' class="poa-hot"' : ''}>${Poa.esc(x)}</li>`).join('')}</ul>` : '<p class="poa-ok">비어 있거나 어긋난 곳을 찾지 못했습니다.</p>'; };
  for (const e of el) { e.addEventListener('input', go); e.addEventListener('change', go); if (e.dataset.won !== undefined) e.addEventListener('blur', () => { const n = Number(e.value.replace(/[,\s원]/g, '')); if (n > 0) { e.value = n.toLocaleString('en-US'); go(); } }); }
  q('[data-poa-print]').addEventListener('click', () => { go(1); print(); });
  q('[data-poa-blank]')?.addEventListener('click', () => { sheet.innerHTML = Poa.paper(k, { ...read(), blank: true }); addEventListener('afterprint', () => go(), { once: true }); print(); });
  q('[data-poa-clear]').addEventListener('click', () => { const f = Poa.first(k); for (const e of el) e.type === 'checkbox' ? e.checked = f[e.name] : e.value = f[e.name]; used = false; go(); el[0].focus(); });
  go();
} }
if (typeof document !== 'undefined') { const s = document.querySelector('[data-poa-scope]'); if (s) { const out = document.querySelector('[data-poa-scope-out]'), go = () => { out.innerHTML = s.value.trim() ? Poa.scope(s.value).map(([ok, a, b]) => `<li class="${ok ? 'poa-yes' : 'poa-hot'}"><b>${a}</b> ${ok ? '들어 있습니다.' : a === '좁은 범위' ? '너무 넓은 말이 있습니다. 할 일을 하나씩 적으세요.' : `보이지 않습니다. ${b}을 적으세요.`}</li>`).join('') : '<li>문장을 적으면 여기에 나옵니다.</li>'; }; s.addEventListener('input', go); go(); } }
