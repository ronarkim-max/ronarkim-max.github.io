// 안전보건표지 그림과 인쇄 도구. src 폴더의 조각을 make.mjs 가 이어 붙인 파일이다
(() => {
'use strict';
// 마름모 표지 여섯 개의 그림. ghs-dump.mjs 가 만든다
const GHS = {"201":"<path d=\"M100 42.2L101.6 50.6L106.9 60.4L110.5 70.3L111.1 74.8L110.1 79.9L112.8 78.9L115.3 76.5L117 70.5L117.9 62L121.4 68.8L122.2 76L122.1 83.4L120 88.8L125.7 86.4L130.2 78.3L132.9 84.2L131.1 91.9L128.4 99.1L133.8 98.4L135.6 93.3L135.5 106.1L132.5 118.9L123.4 127.8L108.6 130.1L117.6 121.9L120.3 113.6L118.1 107.1L117.9 100L116.1 103.8L112 106.9L108.5 110.3L108.5 99.6L106.8 92.9L103.6 87.8L100 84.4L100 91.3L96.7 101L97 110.1L91.9 106.1L89.9 103.7L88.3 100L87.8 105.5L84.8 111.8L85 117.9L89.9 124.8L99.8 130.2L89.4 129.3L78.3 124.8L70.2 116.6L67 105.6L64.8 97.6L64.1 92.6L67 95.5L69.3 98.5L72.6 101L78.4 101.9L76.1 96.7L74.2 91.9L73.6 86.8L73.5 81.5L72.8 73.9L76.4 77.6L80.5 83.6L83.5 85.4L82.1 81.1L82.2 75.6L82.9 69.6L83.8 65.4L82.9 61L86.3 61.9L88.4 64.1L89.9 68L90.7 72.8L93.2 77.9L95.4 72.8L96.6 68.1L97.4 60.9L97.4 51.3L98.3 47.4Z\"/><path d=\"M72.4 136.4H130.8V142.6H72.4Z\"/>","202":"<path d=\"M100 28.8L102 37L105 44.7L107 50.9L107 59.8L110.9 57.8L112.9 54L113.8 49.3L113.8 46.8L118.9 57.9L118.9 63.5L118 68.8L121.7 67L123.7 64.9L124.9 61.7L126.9 69.1L124.9 75.6L123.9 80.6L127.7 78.9L130.5 73.6L133.4 85.7L133.4 96L130.5 105.5L125.2 113.2L122.7 108.1L125.2 100.3L125.7 93.9L125.7 87L119.7 91.7L118.1 94.3L116.2 91.2L113.8 75.1L106.9 87.2L104 77.2L102.9 70.9L98.2 65.3L98 70.9L94.2 78.5L94.2 85.8L91.7 86.4L89 79.7L87.1 71.2L86 78L84.2 84.6L85.8 90.3L80.9 88.6L78.9 87.5L75.3 84L76.1 87.8L77.3 93.4L77.3 102L77.9 109.1L75.2 113.6L70 102L68.1 93.4L68.1 81.7L67.2 72.8L71.4 75.9L76.1 78.7L75.1 73.6L75.1 63.8L74.1 57.8L77.8 62.2L80 65.7L84.1 67.7L83.1 59L83.9 53L86 49L85.1 45.2L89.3 50.5L90.1 53L91.3 55.4L94 58.7L96.1 53.3L97.9 44.7L97.9 38.3Z\"/><path fill-rule=\"evenodd\" d=\"M100.4 82.6A25.4 25.4 0 1 1 100.3 82.6ZM100.4 89.9A18.1 18.1 0 1 0 100.5 89.9Z\"/><path d=\"M75.4 133.4H128V141H75.4Z\"/>","203":"<path d=\"M80.1 97.1A12.6 12.6 0 0 1 101.2 91.5L96.6 91.6L95.9 93.7L92.5 93.4L93.5 96.2L90.9 99.4L86.2 97L81.5 97.3Z\"/><path d=\"M79.5 101L84.8 102.4L88.3 99.4L93.4 103.7L97 101V98.8L99.4 101L102 102.4A12.6 12.6 0 0 1 79.5 101Z\"/><path d=\"M108.7 48L111.3 49.1L97.4 89.4L94.3 87.9Z\"/><path d=\"M101.3 60.9L102.8 61.8L95 87.3Z\"/><path d=\"M108.1 67.1L109.5 68.2L97.5 90Z\"/><path d=\"M127.3 60.4L128.6 61.8L95 97.6Z\"/><path d=\"M128.6 74L128.6 76.8L98.5 96Z\"/><path d=\"M151.7 83.2L152.4 84.8L97.6 98.1Z\"/><path d=\"M159.2 89.1L159.2 91.2L100 99.7Z\"/><path d=\"M118.5 87L119 88.8L98.5 96.4Z\"/><path d=\"M151.1 102.9L152 103.9L101 101.9Z\"/><path d=\"M123.5 106.4L122.9 109.7L101.3 103.8Z\"/><path d=\"M115 112.9L115.4 114.7L100.9 105.6Z\"/><path d=\"M116.2 117.6L115.3 118.9L100.4 106.4Z\"/><path d=\"M111.5 116.3L110.9 117.7L99.7 107Z\"/><path d=\"M52.1 99.2L52.4 100.4L82.1 101.4Z\"/><path d=\"M68.1 96.9L67.7 98.1L84.3 100Z\"/><path d=\"M73.1 93.8L73.4 95L83.1 99.4Z\"/><path d=\"M75.5 91.9L75.8 93.2L84.6 99.1Z\"/><path d=\"M47.1 106.6L47.1 107.8L80.3 103.5Z\"/><path d=\"M52.1 110L51.5 111.3L80.3 104.2Z\"/><path d=\"M71.2 107L70.9 108L80.9 104.4Z\"/><path d=\"M65.8 113.2L65.3 114.5L81.2 105.1Z\"/><path d=\"M64.2 121.3L65.9 123.2L83.1 107.2Z\"/><path d=\"M94.4 64.6L96.6 64.7L97.5 62.9L98.7 62.9L99.7 66.3L96.6 70.3L96 67.8L94.4 67.5Z\"/><path d=\"M108.4 72.5L109.7 73.1L110.3 72.3L110.7 74.6L109.1 77.3L107.6 75.7Z\"/><path d=\"M135.7 76L139.4 75.1L141.1 71L143.6 74.6L143.6 79.7L140.3 77.8L136 79.3Z\"/><path d=\"M123.7 84.7L125.6 82.8L129.2 86.5L123.9 85.9Z\"/><path d=\"M101.5 88.5L104.4 85.6L108.2 85.4L111 82.8L108.5 87.6L105.3 89.8L103.8 88.2Z\"/><path d=\"M116.3 99.2L117.3 98.5L120.3 97L127.3 100L125 102.8L120.3 102L117.5 102.3Z\"/><path d=\"M106.6 107.2L108.8 106.4L113.8 107.5L115.9 108.5L115.6 110.7L110 109.7L106.6 108.6Z\"/><path d=\"M66.2 101.4L67.7 99.7L69.6 100.1L72.4 100.8L72.2 102L69.9 103.9L66.8 103.2Z\"/><path d=\"M56.1 102.9L58.1 102.3L61.5 105.1L56.1 104.8Z\"/><path d=\"M64.3 108.9L67.8 108.6L67.8 110.4L66.1 110.5Z\"/><path d=\"M76.3 113L78.6 111.7L80.9 113.2L79.9 115L77.4 115.1Z\"/><path d=\"M56.8 114.2L58.1 113.8L61.7 114.7L59.5 116.7L58.6 118.9L56.7 116.6Z\"/>","204":"<g stroke=\"#111111\" stroke-width=\"11.6\" fill=\"#111111\"><path d=\"M58 88L143 120.4M143.2 88L58.2 120.4\"/></g><g fill=\"#111111\"><circle cx=\"57.4\" cy=\"82\" r=\"6.6\"/><circle cx=\"54.2\" cy=\"91.2\" r=\"6.6\"/><circle cx=\"143.8\" cy=\"82\" r=\"6.6\"/><circle cx=\"147\" cy=\"91.2\" r=\"6.6\"/><circle cx=\"57.6\" cy=\"126.2\" r=\"6.6\"/><circle cx=\"54\" cy=\"117\" r=\"6.6\"/><circle cx=\"143.6\" cy=\"126.2\" r=\"6.6\"/><circle cx=\"147.2\" cy=\"117\" r=\"6.6\"/></g><g stroke=\"#fff\" stroke-width=\"5.8\" fill=\"#fff\"><path d=\"M58 88L143 120.4M143.2 88L58.2 120.4\"/></g><g fill=\"#fff\"><circle cx=\"57.4\" cy=\"82\" r=\"3.7\"/><circle cx=\"54.2\" cy=\"91.2\" r=\"3.7\"/><circle cx=\"143.8\" cy=\"82\" r=\"3.7\"/><circle cx=\"147\" cy=\"91.2\" r=\"3.7\"/><circle cx=\"57.6\" cy=\"126.2\" r=\"3.7\"/><circle cx=\"54\" cy=\"117\" r=\"3.7\"/><circle cx=\"143.6\" cy=\"126.2\" r=\"3.7\"/><circle cx=\"147.2\" cy=\"117\" r=\"3.7\"/></g><circle cx=\"58.6\" cy=\"87.4\" r=\"4.6\" fill=\"#fff\"/><circle cx=\"142.6\" cy=\"87.4\" r=\"4.6\" fill=\"#fff\"/><circle cx=\"58.8\" cy=\"121\" r=\"4.6\" fill=\"#fff\"/><circle cx=\"142.4\" cy=\"121\" r=\"4.6\" fill=\"#fff\"/><path d=\"M100.6 47.6C92 47.6 86.6 51 82.8 55L75.6 61.8C71.6 65.6 71.8 69.6 73.4 73.8C74.6 77 76.8 79.4 78.2 81.2C77.4 85 77 88.6 79 91.4C80.8 94 84.6 95 87.4 97L87.2 104.2C87.6 111.4 95.2 116 100.6 116C106 116 113.6 111.4 114 104.2L113.8 97C116.6 95 120.4 94 122.2 91.4C124.2 88.6 123.8 85 123 81.2C124.4 79.4 126.6 77 127.8 73.8C129.4 69.6 129.6 65.6 125.6 61.8L118.4 55C114.6 51 109.2 47.6 100.6 47.6Z\" stroke=\"#111111\" stroke-width=\"5.8\" stroke-linejoin=\"round\"/><path fill=\"#fff\" d=\"M100.6 47.6C92 47.6 86.6 51 82.8 55L75.6 61.8C71.6 65.6 71.8 69.6 73.4 73.8C74.6 77 76.8 79.4 78.2 81.2C77.4 85 77 88.6 79 91.4C80.8 94 84.6 95 87.4 97L87.2 104.2C87.6 111.4 95.2 116 100.6 116C106 116 113.6 111.4 114 104.2L113.8 97C116.6 95 120.4 94 122.2 91.4C124.2 88.6 123.8 85 123 81.2C124.4 79.4 126.6 77 127.8 73.8C129.4 69.6 129.6 65.6 125.6 61.8L118.4 55C114.6 51 109.2 47.6 100.6 47.6Z\"/><path d=\"M83 78.4H94.4C97.8 78.4 98 81.2 97 83C95 86.4 92.2 89 89 89C84.8 89 81.6 86 80.8 81.8C80.4 79.6 81 78.4 83 78.4Z\"/><path d=\"M118.2 78.4H106.8C103.4 78.4 103.2 81.2 104.2 83C106.2 86.4 109 89 112.2 89C116.4 89 119.6 86 120.4 81.8C120.8 79.6 120.2 78.4 118.2 78.4Z\"/><path d=\"M100.6 89.6C98.6 89.6 97.4 91.4 96.8 93.8C96.2 96 95 97 94.6 98.8C94.2 101 96.2 101.8 98 101.2C99.4 100.7 101.8 100.7 103.2 101.2C105 101.8 107 101 106.6 98.8C106.2 97 105 96 104.4 93.8C103.8 91.4 102.6 89.6 100.6 89.6Z\"/><path fill=\"none\" stroke=\"#111111\" stroke-width=\"2.7\" stroke-linecap=\"round\" d=\"M82 66.6C79 69.4 78.6 73 79.4 77M119.2 66.6C122.2 69.4 122.6 73 121.8 77M88.6 98.4C91.8 100 92.6 101.4 92.6 104.6C94.4 107.4 97.6 108.2 100.6 108.2C103.6 108.2 106.8 107.4 108.6 104.6C108.6 101.4 109.4 100 112.6 98.4\"/>","205":"<path d=\"M62.3 62.9L65.7 65.6L92.9 61.5A4.9 4.9 0 0 1 94.5 71.1L67.9 75.5Q66.1 76 66.5 77.7Q68.5 83.4 64.7 84Q60.8 83.4 63.3 77.7Q64.1 75.6 63.9 73.6Z\"/><path fill=\"#fff\" d=\"M65.1 67.9L92.9 63.8A2.7 2.7 0 0 1 93.7 69.2L65.7 71.6Z\"/><path d=\"M64.2 83.4Q64.7 87.8 66.1 90.9A2.5 2.9 0 1 1 61.7 90.9Q63.5 87.8 64.2 83.4Z\"/><g transform=\"translate(200.4 -1.2) scale(-1 1)\"><path d=\"M62.3 62.9L65.7 65.6L92.9 61.5A4.9 4.9 0 0 1 94.5 71.1L67.9 75.5Q66.1 76 66.5 77.7Q68.5 83.4 64.7 84Q60.8 83.4 63.3 77.7Q64.1 75.6 63.9 73.6Z\"/><path fill=\"#fff\" d=\"M65.1 67.9L92.9 63.8A2.7 2.7 0 0 1 93.7 69.2L65.7 71.6Z\"/><path d=\"M64.2 83.4Q64.7 87.8 66.1 90.9A2.5 2.9 0 1 1 61.7 90.9Q63.5 87.8 64.2 83.4Z\"/></g><path d=\"M36.2 100.4L57.8 100.7Q59.2 103.7 64.2 103.8Q69 103.7 70.4 100.9L90.1 101.2L90 110.9L36.1 110.1Z\"/><g fill=\"none\" stroke=\"#111111\" stroke-width=\"2.3\"><path d=\"M52 85.6q2.4 2.2 1.9 4.4q-0.6 2.6 1.8 4q1.6 1.6 1.4 3.6q0 1.6 1.8 2.6\"/><path d=\"M57.4 89.4q1.9 1.7 1.5 3.4q-0.5 2 1.4 3.1q1.2 1.2 1.1 2.8q0 1.2 1.4 2\"/><path d=\"M75.6 85.2q-2.4 2.2 -1.9 4.4q0.6 2.6 -1.8 4q-1.6 1.6 -1.4 3.6q0 1.6 -1.8 2.6\"/><path d=\"M70.4 88.2q-1.9 1.8 -1.5 3.5q0.5 2.1 -1.4 3.2q-1.3 1.3 -1.1 2.9q0 1.3 -1.4 2.1\"/><path d=\"M122.6 78.6q1.9 1.8 1.5 3.5q-0.5 2.1 1.4 3.2q1.3 1.3 1.1 2.9q0 1.3 1.4 2.1\"/><path d=\"M127.6 76.6q2 1.8 1.6 3.7q-0.5 2.2 1.5 3.4q1.3 1.3 1.2 3q0 1.3 1.5 2.2\"/><path d=\"M149.6 75.6q-2 1.8 -1.6 3.7q0.5 2.2 -1.5 3.4q-1.3 1.3 -1.2 3q0 1.3 -1.5 2.2\"/><path d=\"M144.6 78.4q-1.9 1.8 -1.5 3.5q0.5 2.1 -1.4 3.2q-1.3 1.3 -1.1 2.9q0 1.3 -1.4 2.1\"/></g><g fill=\"none\" stroke=\"#111111\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M151 95.6L143 92.6Q138 90.8 133.6 92.8Q129.4 94.6 124.2 93.4Q120.4 92.8 120.6 95.2Q121 97.6 126.6 98.4\"/><path d=\"M126.6 98.4L116.4 97.8Q113.4 97.9 113.4 99.9Q113.4 101.8 116.4 101.9L126 102.2\"/><path d=\"M116.4 101.9L112.4 101.8Q109.6 102 109.6 104.1Q109.6 106.2 112.4 106.3L126 106.6\"/><path d=\"M113.6 106.3Q111.8 106.8 112 108.6Q112.3 110.4 115 110.5L126.4 110.7\"/><path d=\"M116.4 110.6Q115 111.6 115.8 113.2Q116.6 114.6 119.4 114.6L130.6 115.4Q138 116.8 143.4 114.6L151 111.8\"/><path d=\"M132.8 92.9Q130.6 97 134.4 99.6Q137.2 101.4 140.4 101.8\"/></g>","214":"<path d=\"M100.6 38C87.6 38 79.4 48.4 79.6 60.6C79.8 71.4 84 81.6 88.8 87.4L88.2 94.4L72 100.2C62.4 103.6 55 105.6 55 113.6V123.2L100.8 167.6L148.4 123.2V113.6C148.4 105.6 140.8 103.6 131 100.2L112.8 94.4V87.4C117.6 81.6 121.6 71.4 121.8 60.6C122 48.4 113.6 38 100.6 38Z\"/><path fill=\"#fff\" stroke=\"#fff\" stroke-width=\"2.6\" stroke-linejoin=\"round\" d=\"M71 100.4L96.5 112.5L101 78L105.5 112.5L131.4 100.4L110.6 120.4L133.6 137.4L106 129.2L101 168L96 129.2L68.6 137.4L91.4 120.4Z\"/><g><circle cx=\"92\" cy=\"112\" r=\"1.9\"/><circle cx=\"95.6\" cy=\"107.4\" r=\"1.3\"/><circle cx=\"106.4\" cy=\"107.6\" r=\"1.5\"/><circle cx=\"109.6\" cy=\"113.2\" r=\"2\"/><circle cx=\"90.6\" cy=\"118.6\" r=\"1.3\"/><circle cx=\"111.8\" cy=\"119.4\" r=\"1.4\"/><circle cx=\"92.6\" cy=\"128.8\" r=\"1.9\"/><circle cx=\"97.4\" cy=\"133.2\" r=\"1.3\"/><circle cx=\"108.6\" cy=\"129.4\" r=\"1.8\"/><circle cx=\"104.6\" cy=\"134.4\" r=\"1.2\"/><circle cx=\"84.6\" cy=\"112.6\" r=\"1.3\"/><circle cx=\"117.4\" cy=\"112.4\" r=\"1.3\"/><circle cx=\"85.4\" cy=\"126.6\" r=\"1.3\"/><circle cx=\"116.8\" cy=\"127\" r=\"1.3\"/><circle cx=\"98.8\" cy=\"98.4\" r=\"1.2\"/><circle cx=\"103.4\" cy=\"94\" r=\"1.1\"/><circle cx=\"99\" cy=\"144\" r=\"1.1\"/><circle cx=\"103\" cy=\"150\" r=\"1.1\"/></g>"};
// 안전보건표지 43종. 별표 6의 그림을 보고 새로 그렸다. 기본모형은 별표 9의 비율을 그대로 쓴다
// 원과 사각형은 200×200, 세모는 200×173.2, 좌우 비상구는 200×100 칸에 그린다
const COL = { red: '#BA2121', yel: '#F7D403', blu: '#0065A2', grn: '#007338', wht: '#FFFFFF', blk: '#111111' };
const K = COL.blk, W = COL.wht, B = COL.blu, N = COL.grn, Y = COL.yel;
const F = (d, c = K) => `<path fill="${c}" d="${d}"/>`;
const S = (d, w, c = K, j = 'round') => `<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${j === 'round' ? 'round' : 'butt'}" stroke-linejoin="${j}" d="${d}"/>`;
const O = (x, y, r, c = K) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const Q = (x, y, w, h, c = K, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${r ? ` rx="${r}"` : ''}/>`;
const T = (t, x) => `<g transform="${t}">${x}</g>`;
const rnd = v => Math.round(v * 100) / 100;

// ---------- 금지표지: 그림은 검은색, 빗금이 그림 위를 지난다
const finger = [['M88 104L58 84', 0], ['M84 96L74 58', 0], ['M96 92L94 46', 0], ['M109 94L116 52', 0], ['M116 112L142 92', 0]].map(x => x[0]).join('');
const BAN = {
  101: F('M100 38L134 74L116 70V160H84V70L66 74Z'),
  102: O(91, 49, 12) + S('M99 74L103 104', 25) + S('M94 71L82 93L55 103', 11) + S('M108 71L131 84L137 109', 11) + S('M99 106L91 130L69 153L60 149', 13) + S('M107 106L124 128L135 154L126 158', 13),
  103: S('M70 46L60 142M83 48L74 142', 5) + S('M62 74L82 77M59 104L78 107', 4) + S('M42 145H74', 6) + S('M86 52H124L130 100H150L152 142H76L80 104', 5.5) + O(107, 68, 8.5) + F('M99 80H114Q121 82 121 90L122 106H140V120H96V112L88 110L90 104L97 100Z') + O(88, 146, 13) + O(88, 146, 7, W) + O(134, 146, 13) + O(134, 146, 7, W),
  104: S(finger, 22) + F('M72 92H126L128 126L118 164H86L74 128Z') + S('M76 98L84 128L90 160H114L122 126L120 100Z', 9) + S(finger, 12, W) + F('M78 98H120L121 126L111.500 157H92.500L82 128Z', W) + O(116, 101, 5, W),
  105: S('M52 158H98V136H154', 7, K, 'miter') + O(114, 51, 12) + S('M108 74L97 105', 24) + S('M99 108L121 113L119 130', 13) + S('M94 108L88 130L72 150', 13) + S('M112 72L128 88L146 80', 10) + S('M150 48V134', 6),
  106: Q(40, 104, 88, 17) + Q(132, 104, 10, 17) + Q(146, 104, 10, 17) + S('M137 94C137 80 121 82 121 70S135 58 132 46M151 94C151 74 136 78 137 66S151 54 147 42', 6.500),
  107: F('M91 38C99 52 116 62 118 84C119 80 121 77 122 72C132 88 135 104 131 120C126 142 110 156 90 156C66 156 50 140 48 120C46 104 54 92 60 80C62 88 64 92 69 94C68 74 84 60 91 38Z') + F('M92 150C78 150 70 141 71 129C72 118 82 113 85 99C96 108 112 116 111 131C110 143 102 150 92 150Z', W) + T('rotate(38 140 104)', Q(132, 66, 17, 84, W, 4) + S('M133.500 90V148H147.500V90Z', 5) + F('M140.500 58C152 58 153 92 140.500 92S129 58 140.500 58Z')),
  108: S('M46 66H154V138H46Z', 6, K, 'miter') + S('M46 84H154M46 102H154M46 120H154', 5, K, 'miter') + Q(62, 58, 16, 88) + Q(66, 62, 8, 80, W) + Q(122, 58, 16, 88) + Q(126, 62, 8, 80, W),
};

// ---------- 세모 경고표지: 노란 바탕 가운데(100, 115.5)를 중심으로 그린다
const blade = a => { const p = (r, t) => `${rnd(100 + r * Math.cos(t))} ${rnd(114 + r * Math.sin(t))}`, d = Math.PI / 6; return `M${p(13, a - d)}L${p(41, a - d)}A41 41 0 0 1 ${p(41, a + d)}L${p(13, a + d)}A13 13 0 0 0 ${p(13, a - d)}Z`; };
const burst = (x, y, r1, r2, n) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n, r = i % 2 ? r1 : r2; return `${rnd(x + r * Math.cos(a))} ${rnd(y + r * Math.sin(a))}`; }).join('L') + 'Z';
const WARN = {
  206: O(100, 114, 8.500) + [-Math.PI * 5 / 6, -Math.PI / 6, Math.PI / 2].map(a => F(blade(a))).join(''),
  207: F('M112 60L72 116H95L83 156L130 98H105Z'),
  208: S('M100 50V66M100 66C107 66 109 75 102 78C97 80 93 77 93 73', 4.500) + S('M101 79L66 112M101 79L134 112', 4) + F('M52 116L60 108H142L150 116V146L142 152H60L52 146Z'),
  209: F('M116 58L168 155H98L104 140L99 126L110 114L106 98L116 84L110 70Z') + F('M88 72L98 75L95 86L85 83Z') + F('M76 96L89 94L92 106L79 110Z') + F('M60 122L72 116L80 126L70 134Z') + F('M34 155L42 142L52 148L58 138L70 144L78 136L88 146L90 155Z'),
  210: F('M100 54L140 98H120V152H80V98H60Z') + Q(91, 122, 5, 26, Y) + Q(104, 122, 5, 26, Y),
  211: F('M100 154L142 110H120V62H80V110H58Z') + Q(91, 66, 5, 26, Y) + Q(104, 66, 5, 26, Y),
  212: T('translate(-3 3) translate(100 115) scale(.95) translate(-100 -115)', O(116, 66, 9.500) + S('M108 86L92 112', 20) + S('M104 82L85 80L78 95', 8.500) + S('M114 86L130 98L139 88', 8.500) + S('M92 116L72 118L52 134', 11) + S('M95 118L89 138L72 152', 11)),
  213: F(burst(78, 126, 21, 30, 14)) + Q(96, 122.500, 52, 7),
  215: F('M100 48C109 48 114 54 113.500 62L107 119Q106.300 125 100 125T93 119L86.500 62C86 54 91 48 100 48Z') + O(100, 143, 10.500),
};

// ---------- 지시표지: 파란 바탕에 흰 그림
const JAW = 'M57 92C49 88 47 106 55 111L61 113C63 134 78 160 100 160S137 134 139 113L145 111C153 106 151 88 143 92';
const HAIR = 'M60 88C52 60 74 32 104 34C132 34 146 58 140 88L133 88C134 76 130 66 122 60C116 68 106 64 100 57C94 66 84 68 74 66C68 72 67 80 67 88Z';
const MUST = {
  301: S(JAW, 5.500, W) + F(HAIR, W) + S('M56 98L64 99M144 98L136 99M95 100Q100 95 105 100', 6, W) + Q(61, 90, 35, 28, W, 8) + Q(104, 90, 35, 28, W, 8) + `<rect x="66.500" y="95.500" width="24" height="17" rx="4" fill="none" stroke="${B}" stroke-width="3"/><rect x="109.500" y="95.500" width="24" height="17" rx="4" fill="none" stroke="${B}" stroke-width="3"/>`,
  302: F('M100 30C66 30 50 56 52 88C53 112 62 130 74 142H126C138 130 147 112 148 88C150 56 134 30 100 30Z', W) + S('M58 60L70 68M142 60L130 68M100 32V52', 5.500, B) + O(77, 86, 19, B) + O(77, 86, 12, W) + O(123, 86, 19, B) + O(123, 86, 12, W) + O(100, 134, 29, B) + O(100, 134, 24, W) + O(100, 134, 15, B) + S('M89 130H111M89 138H111', 4, W) + O(59, 137, 17, B) + O(59, 137, 13, W) + O(141, 137, 17, B) + O(141, 137, 13, W),
  303: S('M61 90C54 87 50 104 57 110L62 112M139 90C146 87 150 104 143 110L138 112', 5.500, W) + F(HAIR, W) + S('M64 90L66 106M136 90L134 106', 5, W) + F('M100 82C112 92 126 104 138 112C139 136 122 162 100 164C78 162 61 136 62 112C74 104 88 92 100 82Z', W) + S('M100 96V118M74 126Q100 114 126 126M80 143Q100 134 120 143', 4.500, B) + O(78, 113, 3, B) + O(122, 113, 3, B),
  304: F('M64 50C80 34 118 34 134 46V148C116 166 82 166 66 148V112L52 106V78L64 72Z', W) + F('M50 80H108Q114 80 114 86V104Q114 110 108 110H52Z', B) + F('M58 87H100Q104 87 104 91V99Q104 103 100 103H58Z', W) + S('M76 62H122M78 128H124', 4, B) + S('M144 54C156 68 158 82 154 92C164 98 162 116 150 118C152 130 146 140 146 150', 5.500, W),
  305: S('M60 104C52 100 50 116 58 120L63 122C66 140 80 162 100 162S134 140 137 122L142 120C150 116 148 100 140 104', 5.500, W) + F('M53 88C53 50 72 32 100 32S147 50 147 88C155 92 159 99 154 104C148 108 142 104 134 101C112 94 88 94 66 101C58 104 52 108 46 104C41 99 45 92 53 88Z', W) + S('M100 38V74M80 46C76 56 75 66 75 76M120 46C124 56 125 66 125 76', 4.500, B),
  306: S('M66 112C68 136 82 160 100 160S132 136 134 112', 5.500, W) + S('M72 86C74 74 82 70 90 72C98 66 108 66 114 72C122 70 128 76 129 86', 5, W) + S('M52 92C46 20 154 20 148 92', 11, W) + F('M68 82V134C52 138 38 128 37 108S52 78 68 82ZM132 82V134C148 138 162 128 163 108S148 78 132 82Z', W) + S('M58 88V128M142 88V128', 4.500, B),
  307: S('M106 62L112 36L148 42L142 88C146 100 164 102 170 116L168 126', 5.500, W) + F('M44 54L98 52L100 106C108 120 134 120 142 134C146 142 145 150 142 156H44C40 132 52 104 44 54Z', W) + S('M50 66H94M46 146H141', 5, B) + S('M101 112L93 122M112 118L106 128', 4.500, B),
  308: S('M108 78L106 56Q108 48 114 54L118 74L118 44Q122 36 128 43L130 72L134 46Q140 40 144 48L142 78L148 62Q155 58 157 66L152 100L150 152L118 150', 5, W) + F('M48 88C44 78 54 72 58 80L56 58C56 48 67 48 69 57L71 50C73 41 84 43 84 52L87 50C91 43 100 46 100 55L112 106C116 122 118 136 124 152L74 168C76 144 56 122 48 88Z', W) + S('M69 60L73 86M84 56L88 84', 4, B) + S('M77 154L118 142', 5, B),
  309: `<circle cx="100" cy="48" r="13" fill="none" stroke="${W}" stroke-width="5.500"/>` + S('M80 72L54 98L78 122M120 72L146 98L122 122', 12, W) + F('M76 66L88 64C90 82 110 82 112 64L124 66L120 108L132 164H68L80 108Z', W) + S('M84 114Q100 122 116 114M100 122V160', 4.500, B),
};

// ---------- 안내표지: 녹색 바탕에 흰 그림
const cross = (x, y, a, b, c = W) => F(`M${x - b} ${y - a}H${x + b}V${y - b}H${x + a}V${y + b}H${x + b}V${y + a}H${x - b}V${y + b}H${x - a}V${y - b}H${x - b}Z`, c);
const runL = O(131, 30, 7, W) + S('M128 43L120 58', 11, W) + S('M127 42L114 45L107 55M130 43L141 49L150 44', 5.500, W) + S('M120 60L108 68L113 84M122 60L134 69L149 71', 6.500, W);
const doorL = Q(20, 18, 20, 66, W) + F('M50 50L66 38V46H92V54H66V62Z', W);
const mirror = x => T('translate(200 0) scale(-1 1)', x);
const GUIDE = {
  401: cross(100, 100, 64, 13, N),
  402: cross(100, 100, 74, 25),
  403: F('M66 30L166 132L156 142Q134 122 120 138T132 166L124 174L26 74L35 64Q56 84 70 68T56 40Z', W) + cross(146, 52, 26, 9),
  404: S('M28 46H92M60 30V46', 6.500, W) + S('M60 60V116', 5.500, W).replace('stroke-linecap="round"', 'stroke-dasharray="13 8"') + S('M48 60L32 106M72 60L88 106', 5.500, W).replace('stroke-linecap="round"', 'stroke-dasharray="13 8"') + S('M22 148Q66 104 110 148Q66 188 22 148Z', 6.500, W) + O(66, 147, 13, W) + O(66, 147, 7.500, N) + cross(146, 52, 26, 9),
  405: cross(100, 100, 80, 30),
  406: O(66, 40, 15, W) + F('M44 60H92L128 84L118 98L96 84L84 106L112 126L146 124V140L106 142L82 128L68 142V178H50V136L62 104L68 76H58L56 96L26 98V84L42 82Z', W) + F('M130 42Q150 58 176 40V64Q152 72 130 50ZM128 80Q152 92 176 78V98Q152 104 128 88ZM146 112Q160 120 176 110V128Q160 132 146 120ZM116 164Q146 152 176 148V174Q146 170 116 172Z', W),
  407: doorL + runL,
  408: mirror(doorL + runL),
};
// 비상용기구: 십자 위에 글자와 망치
const TOOLART = T('rotate(38 146 62)', Q(108, 57.500, 76, 9, K, 3) + F('M99 90V76H101V50Q108 32 136 36Q121 40 117 51V76H119V90Z')) + `<text x="100" y="109.500" font-family="'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif" font-weight="700" font-size="27" text-anchor="middle" textLength="140" lengthAdjust="spacingAndGlyphs" fill="${N}">비상용 기구</text>`;

const NAMES = { 101: '출입금지', 102: '보행금지', 103: '차량통행금지', 104: '사용금지', 105: '탑승금지', 106: '금연', 107: '화기금지', 108: '물체이동금지',
  201: '인화성물질 경고', 202: '산화성물질 경고', 203: '폭발성물질 경고', 204: '급성독성물질 경고', 205: '부식성물질 경고', 206: '방사성물질 경고', 207: '고압전기 경고', 208: '매달린 물체 경고', 209: '낙하물 경고', 210: '고온 경고', 211: '저온 경고', 212: '몸균형 상실 경고', 213: '레이저광선 경고', 214: '발암성 등 물질 경고', 215: '위험장소 경고',
  301: '보안경 착용', 302: '방독마스크 착용', 303: '방진마스크 착용', 304: '보안면 착용', 305: '안전모 착용', 306: '귀마개 착용', 307: '안전화 착용', 308: '안전장갑 착용', 309: '안전복 착용',
  401: '녹십자표지', 402: '응급구호표지', 403: '들것', 404: '세안장치', 405: '비상용기구', 406: '비상구', 407: '좌측비상구', 408: '우측비상구', 501: '허가대상물질 작업장', 502: '석면 취급·해체 작업장', 503: '금지대상물질 취급 실험실' };
const DIA = [201, 202, 203, 204, 205, 214];
// 표지의 모양: ban 원과 빗금, tri 세모, dia 마름모, disc 파란 원, ring 녹십자, sq 정사각형, wide 2:1, text 글자 표지
const shapeOf = n => { n = +n; return n < 200 ? 'ban' : DIA.includes(n) ? 'dia' : n < 300 ? 'tri' : n < 400 ? 'disc' : n === 401 ? 'ring' : n === 407 || n === 408 ? 'wide' : n < 500 ? 'sq' : 'text'; };
const boxOf = (n, big) => ({ tri: [200, 173.2], wide: [200, 100], text: big ? [700, 500] : [400, 250] })[shapeOf(n)] || [200, 200];
const symbolOf = n => BAN[n] || WARN[n] || MUST[n] || GUIDE[n] || (GHS[n] ? T('translate(4.500 4.500) scale(.955)', `<g fill="${K}">${GHS[n]}</g>`) : '');

// 관계자외 출입금지 표지의 글. 별표 6의 글자 그대로. [구역, 글, 빨간 글자인지]
const ONLY = { 501: name => [['A', '관계자외 출입금지'], ['B', name || '(허가물질 명칭)', 1], ['B', '제조/사용/보관 중', 1], ['C', '보호구/보호복 착용'], ['C', '흡연 및 음식물 섭취 금지']], 502: () => [['A', '관계자외 출입금지'], ['B', '석면 취급/해체 중', 1], ['C', '보호구/보호복 착용'], ['C', '흡연 및 음식물 섭취 금지']], 503: () => [['A', '관계자외 출입금지'], ['B', '발암물질 취급 중', 1], ['C', '보호구/보호복 착용'], ['C', '흡연 및 음식물 섭취 금지']] };

/** 표지의 안쪽 그림. boxOf(n) 칸에 그린다. black 은 마름모 테두리를 검은색으로 */
function inner(n, { black = false, name = '', big = false } = {}) {
  const s = shapeOf(n), sym = `<g class="sign-sym">${symbolOf(n)}</g>`;
  if (s === 'ban') return O(100, 100, 100, COL.red) + O(100, 100, 80, W) + sym + F('M36.360 50.500L50.500 36.360L163.640 149.500L149.500 163.640Z', COL.red);
  if (s === 'tri') return F('M100 0L200 173.200H0Z', K) + F('M100 23.090L180 161.660H20Z', Y) + sym;
  if (s === 'dia') return F('M100 0L200 100L100 200L0 100Z', black ? K : COL.red) + F('M100 20L180 100L100 180L20 100Z', W) + sym;
  if (s === 'disc') return O(100, 100, 100, B) + sym;
  if (s === 'ring') return O(100, 100, 100, N) + O(100, 100, 80, W) + sym;
  if (s === 'wide') return Q(0, 0, 200, 100, N) + sym;
  if (s === 'sq') return Q(0, 0, 200, 200, N) + sym + (+n === 405 ? TOOLART : '');
  return textSign(n, { name, big });
}
/** 501~503. 400×250 칸(1칸 = 1㎜)에 글자를 별표 9의 최소 크기보다 조금 크게 넣는다. big 이면 700×500 */
function textSign(n, { name = '', big = false, face = .88 } = {}) {
  const [w, h] = big ? [700, 500] : [400, 250], z = big ? { A: [80, 100], B: [60, 60], C: [60, 60] } : { A: [40, 50], B: [25, 30], C: [30, 35] };
  // 7번 모형은 글자 가로가 6㎝ 이상이라 긴 끝줄이 한 줄에 들어가지 않는다. 두 줄로 나눈다
  const L = ONLY[n](name).flatMap(l => big && l[1] === '흡연 및 음식물 섭취 금지' ? [[l[0], '흡연 및 음식물'], [l[0], '섭취 금지']] : [l]);
  const hs = L.map(l => z[l[0]][1] * 1.05), gap = (h - hs.reduce((a, b) => a + b, 0)) / (L.length + 1); let y = 0;
  const m = big ? 6 : 3; let out = Q(0, 0, w, h, K) + Q(m, m, w - m * 2, h - m * 2, W);
  L.forEach(([k, t, red], i) => { y += gap + hs[i]; const len = lenOf(t, z[k][0] * 1.12, w - m * 2 - 8); out += `<text x="${w / 2}" y="${rnd(y - hs[i] * .1)}" font-family="'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif" font-weight="${k === 'A' ? 900 : 700}" font-size="${rnd(hs[i] / face)}" text-anchor="middle" textLength="${rnd(len)}" lengthAdjust="spacingAndGlyphs" fill="${red ? COL.red : K}">${escT(t)}</text>`; });
  return out;
}
const escT = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// 글 한 줄의 너비: 한글 한 칸, 빈칸과 빗금, 괄호는 좁게
const cells = t => [...t].reduce((a, c) => a + (/[가-힣ㄱ-ㅎ一-龥]/.test(c) ? 1 : /[ \/().,·:]/.test(c) ? .42 : .64), 0);
const lenOf = (t, cell, max) => Math.min(cells(t) * cell, max);
/** 완성된 SVG. size 는 너비(단위까지) */
function svg(n, o = {}) { const [w, h] = boxOf(n, o.big); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${o.cls ? ` class="${o.cls}"` : ''}${o.w ? ` width="${o.w}"` : ''}${o.h ? ` height="${o.h}"` : ''}${o.hide ? ' aria-hidden="true"' : ` role="img" aria-label="${escT(NAMES[n])} 표지"`}>${inner(n, o)}</svg>`; }
// ---------- 크기 계산 (별표 9). L 은 표지를 알아봐야 하는 거리(m), 답은 ㎜
const RATE = { ban: 25, ring: 25, disc: 25, dia: 25, tri: 34, sq: 22.4 };
/** 거리 m 에서 필요한 가장 작은 크기 [가로, 세로] ㎜. 올림해서 1㎜ 단위로 준다 */
function minSize(n, m) {
  const s = shapeOf(n); if (s === 'text') return [400, 250]; if (!(m > 0)) return null;
  const up = v => Math.ceil(Math.round(v * 1e6) / 1e6);
  if (s === 'wide') { const h = up(Math.sqrt(0.0005 / 2) * m * 1000); return [h * 2, h]; }
  const a = up(RATE[s] * m); return [a, s === 'tri' ? Math.round(a * .866) : a];
}
/** 너비 w ㎜로 만들면 몇 m 까지 알아볼 수 있는지(별표 9의 식을 거꾸로). 0.1m 아래는 버린다 */
function reach(n, w) { const s = shapeOf(n); if (s === 'text') return null; const m = s === 'wide' ? Math.sqrt(w * w / 2 / 0.0005) / 1000 : w / RATE[s]; return Math.floor(Math.round(m * 1e4) / 1e3) / 10; }
const PAPER = { A4: [210, 297], A3: [297, 420] }, EDGE = 8, LAP = 10;
const FONT = `'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif`;
// 글 한 줄: 너비를 넘으면 줄인다. y 는 글자 바탕선
const line = (t, x, y, size, max, weight = 700) => { const w = cells(t) * size * .92; return `<text x="${rnd(x)}" y="${rnd(y)}" font-family="${FONT}" font-weight="${weight}" font-size="${rnd(size)}" text-anchor="middle"${w > max ? ` textLength="${rnd(max)}" lengthAdjust="spacingAndGlyphs"` : ''} fill="${K}">${escT(t)}</text>`; };
/** 종이 한 장의 배치. o: ids 표지 번호, paper, land, text [큰 글 줄], sub 작은 글(외국어), want 표지 너비 ㎜(없으면 꽉 차게), black, name, big
 *  → { w, h 종이, sign 표지 너비, fit 이 종이에 들어가는 가장 큰 너비, k 늘린 배율, pages: [svg], cols, rows, reach } */
function layout(o) {
  const ids = o.ids.length ? o.ids : [101], [a, b] = PAPER[o.paper || 'A4'], one = ids.length === 1, txt = shapeOf(ids[0]) === 'text';
  if (txt) return textLayout(ids[0], o, a, b);
  const pw = o.land ? b : a, ph = o.land ? a : b, cw = pw - EDGE * 2, ch = ph - EDGE * 2;
  const T = (o.text || []).map(s => s.trim()).filter(Boolean).slice(0, 3), sub = (o.sub || '').trim();
  // 큰 글: 가장 긴 줄이 너비에 맞는 크기. 종이 짧은 변의 15%를 넘지 않는다
  const fs = T.length ? Math.min(Math.min(cw, ch) * (T.length > 1 ? .115 : .15), ...T.map(t => cw * .96 / Math.max(1, cells(t)) / .92)) : 0, ss = sub ? Math.min(Math.min(cw, ch) * .07, cw * .96 / Math.max(1, cells(sub)) / .92) : 0;
  const th = T.length * fs * 1.24 + (sub ? ss * 1.4 : 0) + (T.length || sub ? 5 : 0), area = ch - th, lab = one ? 0 : 1;
  // 칸 나누기: 표지가 가장 커지는 열 수를 고른다. 여러 개면 표지마다 이름을 붙인다
  const gap = 6; let best = { s: 0 };
  for (let c = 1; c <= ids.length; c++) { const r = Math.ceil(ids.length / c), w = (cw - gap * (c - 1)) / c, h = (area - gap * (r - 1)) / r; let s = w; for (const n of ids) { const [x, y] = boxOf(n); s = Math.min(s, (h - lab * Math.min(w * .13, h * .16) * 1.35) / (y / x)); } if (s > best.s) best = { s, c, r, w, h }; }
  const fit = Math.floor(best.s), want = o.want > 0 ? o.want : fit, k = Math.max(1, want / fit), s = Math.min(want, fit), { c, r, w, h } = best, ls = lab ? Math.min(w * .13, h * .16) : 0;
  let g = ''; const used = s * Math.max(...ids.map(n => boxOf(n)[1] / boxOf(n)[0])) + ls * 1.35, H = used * r + gap * (r - 1) + th, y0 = EDGE + (ch - H) / 2;
  ids.forEach((n, i) => { const row = Math.floor(i / c), inRow = Math.min(c, ids.length - row * c), x = EDGE + cw / 2 + ((i % c) - (inRow - 1) / 2) * (w + gap), [bx, by] = boxOf(n), sh = s * by / bx, top = y0 + row * (used + gap), y = top + (used - ls * 1.35 - sh) / 2; g += `<svg x="${rnd(x - s / 2)}" y="${rnd(y)}" width="${rnd(s)}" height="${rnd(sh)}" viewBox="0 0 ${bx} ${by}">${inner(n, o)}</svg>`; if (lab) g += line(NAMES[n], x, top + used - ls * .3, Math.min(ls, w / cells(NAMES[n]) / .92), w); });
  let y = y0 + used * r + gap * (r - 1) + 5; for (const t of T) { y += fs * 1.24; g += line(t, pw / 2, y - fs * .28, fs, cw * .98, 900); } if (sub) { y += ss * 1.4; g += line(sub, pw / 2, y - ss * .35, ss, cw * .98, 700); }
  return tile({ body: g, bw: pw, bh: ph, cut: [EDGE, EDGE, cw, ch], k, a, b, sign: Math.round(s * k * 10) / 10, fit, land: !!o.land, ids });
}
function textLayout(n, o, a, b) {
  const [w, h] = o.big ? [700, 500] : [400, 250], body = `<svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${textSign(n, o)}</svg>`, fits = b - EDGE * 2 >= w && a - EDGE * 2 >= h;
  if (fits) { const x = (b - w) / 2, y = (a - h) / 2; return { w: b, h: a, sign: w, fit: w, k: 1, cols: 1, rows: 1, pages: [page(b, a, `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)], poster: page(b, a, `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`), ids: [n] }; }
  return tile({ body, bw: w, bh: h, cut: [0, 0, w, h], k: 1, force: true, a, b, sign: w, fit: Math.min(b - EDGE * 2, w), land: true, ids: [n] });
}
const page = (w, h, inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rnd(w)} ${rnd(h)}" width="${rnd(w)}mm" height="${rnd(h)}mm"><rect width="${rnd(w)}" height="${rnd(h)}" fill="#fff"/>${inside}</svg>`;
// 종이보다 크면 여러 장으로 나눈다. 겹치는 자리는 10㎜, 자르는 선은 점선
function tile({ body, bw, bh, cut, k, force, a, b, sign, fit, land, ids }) {
  const poster = page(bw * k, bh * k, `<svg width="${rnd(bw * k)}" height="${rnd(bh * k)}" viewBox="0 0 ${bw} ${bh}">${body}</svg>`);
  if (k <= 1 && !force) return { w: bw, h: bh, sign, fit, k, cols: 1, rows: 1, pages: [page(bw, bh, body)], poster, ids };
  const [cx, cy, cw, ch] = cut, W2 = cw * k, H2 = ch * k, plan = (pw, ph) => { const u = pw - EDGE * 2, v = ph - EDGE * 2, c = Math.max(1, Math.ceil((W2 - LAP - .01) / (u - LAP))), r = Math.max(1, Math.ceil((H2 - LAP - .01) / (v - LAP))); return { pw, ph, u, v, c, r, n: c * r }; };
  const P = [plan(a, b), plan(b, a)].sort((x, y) => x.n - y.n || (land ? y.pw - x.pw : x.pw - y.pw))[0], out = [];
  for (let r = 0; r < P.r; r++) for (let c = 0; c < P.c; c++) {
    const x = c * (P.u - LAP), y = r * (P.v - LAP), vw = P.u, vh = P.v;
    let g = `<svg x="${EDGE}" y="${EDGE}" width="${vw}" height="${vh}" viewBox="${rnd(cx + x / k)} ${rnd(cy + y / k)} ${rnd(vw / k)} ${rnd(vh / k)}" overflow="hidden">${body}</svg>`;
    const dash = (x1, y1, x2, y2) => `<path d="M${rnd(x1)} ${rnd(y1)}L${rnd(x2)} ${rnd(y2)}" stroke="#777" stroke-width=".3" stroke-dasharray="3 2" fill="none"/>`;
    if (c < P.c - 1) g += dash(EDGE + vw - LAP, EDGE, EDGE + vw - LAP, EDGE + vh); if (r < P.r - 1) g += dash(EDGE, EDGE + vh - LAP, EDGE + vw, EDGE + vh - LAP);
    out.push(page(P.pw, P.ph, g + `<text x="${EDGE}" y="${EDGE - 2.500}" font-family="${FONT}" font-size="3.200" fill="#555">${r + 1}째 줄 ${c + 1}째 칸, 모두 ${P.r}줄 ${P.c}칸. 점선에 다음 장을 맞춰 붙입니다</text>`));
  }
  return { w: P.pw, h: P.ph, sign, fit, k, cols: P.c, rows: P.r, pages: out, poster, ids };
}
/** 501~503의 글자가 별표 9의 최소 크기를 지키는지. 물질 이름이 길면 가로가 모자란다 */
function nameFits(name, big) { const w = big ? 680 : 386, cell = big ? 66.7 : 27.8; return !name || cells(name) * cell <= w; }
const CAPS = {"101":["관계자 외 출입금지","작업 중 출입금지","위험 출입금지"],"102":["보행금지 지게차 전용 통로","중장비 작업 중 보행금지","보행자는 옆 통로 이용"],"103":["지게차 통행금지","보행자 전용 통로","12:00~13:00 차량통행금지"],"104":["수리 중 사용금지","고장 사용금지","점검 중 조작금지"],"105":["화물 전용 탑승금지","고장 탑승금지","적재함 탑승금지"],"106":["금연","금연 및 음식물 섭취 금지","흡연은 지정된 장소에서"],"107":["화기엄금","용접 및 그라인더 작업 금지","인화성 물질 화기금지"],"108":["물건 이동금지","받침목 치우지 마세요","소화기 이동금지"],"201":["인화성 물질 보관","휘발유 저장","인화성 물질 화기엄금"],"202":["산화성 물질 보관","질산 저장","가연물 접촉금지"],"203":["폭발성 물질 보관","충격 및 마찰 주의","폭발 위험 화기엄금"],"204":["급성독성 물질 보관","농약 보관소","독성 물질 관계자 외 출입금지"],"205":["부식성 물질 보관","황산 저장","피부와 눈 접촉주의"],"206":["방사선 관리구역","방사성 물질 취급 중","관계자 외 출입금지"],"207":["고압 전기 위험","감전 주의","전기실 관계자 외 출입금지"],"208":["머리 위 주의","크레인 작업 중","매달린 짐 아래 출입금지"],"209":["낙하물 주의","상부 작업 중","낙석 주의"],"210":["고온 주의","화상 위험 만지지 마세요","뜨거운 표면"],"211":["저온 주의","냉동고 방한복 착용","동상 위험 맨손 금지"],"212":["미끄럼 주의","바닥 물기 주의","경사로 주의"],"213":["레이저 가동 중","레이저 광선 직시금지","레이저용 보안경 착용"],"214":["발암성 물질 취급","벤젠 취급 작업장","특별관리물질 취급"],"215":["끼임 주의","추락 주의","질식 위험"],"301":["보안경 착용","그라인더 작업 시 보안경 착용","고글형 보안경 착용"],"302":["방독마스크 착용","유기화합물용 방독마스크 착용","도장 작업 중 방독마스크 착용"],"303":["방진마스크 착용","분진 작업장 마스크 착용","연삭 작업 중 방진마스크 착용"],"304":["보안면 착용","용접 작업 시 보안면 착용","용접 보조자도 보안면 착용"],"305":["안전모 착용","안전모 턱끈까지 매세요","방문자도 안전모 착용"],"306":["귀마개 착용","소음 작업장 청력보호구 착용","귀덮개 착용"],"307":["안전화 착용","정전기 안전화 착용","슬리퍼 출입금지"],"308":["안전장갑 착용","내화학 장갑 착용","절연장갑 착용"],"309":["안전복 착용","방열복 착용","방한복 착용"],"401":["안전제일","오늘도 안전하게","내 가정의 행복과 화목을 위하여 안전을 늘 생각한다"],"402":["구급함","응급구호실","구급용구 비치 장소"],"403":["들것 비치 장소","들것 앞 물건 적치금지","들것"],"404":["긴급 세안장치","세안장치 앞 적치금지","비상 샤워 및 세안장치"],"405":["비상용 기구함","비상 탈출용 망치","공기호흡기 보관함"],"406":["비상구","비상구 앞 적치금지","밀어서 여세요"],"407":["비상구 왼쪽","비상구 20m","대피로"],"408":["비상구 오른쪽","비상구 20m","대피로"]};
// ---------- 화면
if (typeof document !== 'undefined') {
  const $ = s => document.querySelector(s), GROUP = [['금지', 1], ['경고', 2], ['지시', 3], ['안내', 4], ['관계자외 출입금지', 5]], num = v => parseFloat(String(v).replace(/,/g, ''));
  const make = $('#sign-make'), dist = $('#sign-dist');
  if (make) {
    const S = { ids: [101], tab: 1, text: null, sub: '', paper: 'A4', land: false, how: 'fit', mm: '', m: '', black: false, name: '', big: false };
    const box = document.createElement('div'); box.id = 'sign-print'; document.body.append(box);
    const plain = n => NAMES[n].replace(/ (경고|표지)$/, m => m === ' 경고' ? ' 주의' : '');
    const words = () => S.text ?? (S.ids.length === 1 ? (CAPS[S.ids[0]]?.[0] || plain(S.ids[0])) : '');
    const isText = () => S.ids[0] > 500;
    const opts = () => ({ ids: S.ids, paper: S.paper, land: S.land, text: words().split('\n'), sub: S.sub, black: S.black, name: S.name.trim(), big: S.big, want: S.how === 'mm' ? num(S.mm) : S.how === 'm' && num(S.m) > 0 ? Math.max(...S.ids.map(n => minSize(n, num(S.m))[0])) : 0 });
    let now = null;
    const tabs = () => { $('#sign-tabs').innerHTML = GROUP.map(([t, g]) => `<button type="button" data-tab="${g}" aria-pressed="${S.tab === g}">${t}</button>`).join(''); $('#sign-pick').innerHTML = Object.keys(NAMES).filter(n => +n[0] === S.tab).map(n => `<button type="button" data-n="${n}" aria-pressed="${S.ids.includes(+n)}">${svg(n, { hide: true })}<span>${NAMES[n]}</span></button>`).join(''); };
    const draw = () => {
      const t = isText(), o = opts(); $('#sign-only').hidden = !t; $('#sign-free').hidden = t; $('#sign-dia').hidden = !S.ids.some(n => DIA.includes(n));
      $('#sign-land').disabled = t; $('#sign-mmf').hidden = S.how !== 'mm'; $('#sign-mf').hidden = S.how !== 'm';
      const tx = $('#sign-text'); if (document.activeElement !== tx) tx.value = words();
      $('#sign-ideas').innerHTML = S.ids.length === 1 && !t ? (CAPS[S.ids[0]] || []).map(c => `<button type="button" data-cap="${escT(c)}">${escT(c)}</button>`).join('') : '';
      const probe = layout({ ...o, want: 0 }); let big = false, small = false; if (!t && o.want > probe.fit * 6) { o.want = probe.fit * 6; big = true; } if (!t && o.want > 0 && o.want < 20) { o.want = 20; small = true; }
      now = layout(o); const L = now, out = $('#sign-sheets');
      out.innerHTML = L.pages.map(p => `<div class="sign-sheet">${p.replace(/ width="[\d.]+mm" height="[\d.]+mm"/, '')}</div>`).join(''); out.className = 'sign-sheets' + (L.pages.length > 1 ? ' sign-many' : '') + (L.pages.length > 1 && L.cols > 2 ? ' sign-c3' : '');
      const n = L.pages.length, say = [];
      if (t) say.push(`<b>가로 ${L.sign / 10}㎝, 세로 ${S.big ? 50 : 25}㎝</b> 표지를 ${S.paper} ${n === 1 ? '가로 한 장에' : `${n}장에 나누어`} 실제 크기로 인쇄합니다.`);
      else { const r = Math.min(...S.ids.map(i => reach(i, L.sign))), what = { ban: '지름', disc: '지름', ring: '지름', tri: '한 변', dia: '가로', sq: '한 변', wide: '가로' }; say.push(`<b>표지 ${S.ids.length === 1 ? what[shapeOf(S.ids[0])] : '너비'} ${L.sign}㎜</b>, 별표 9의 식으로 <b>${r}m</b> 거리까지 쓸 수 있는 크기입니다.${n > 1 ? ` ${S.paper} ${n}장을 이어 붙입니다.` : L.sign < L.fit ? ` 이 종이에 꽉 채우면 ${L.fit}㎜입니다.` : ''}`); }
      if (big) say.push('종이 한 장의 여섯 배까지만 나눌 수 있어 그 크기로 줄였습니다.');
      if (small) say.push('20㎜보다 작게는 만들지 않습니다.');
      if (S.ids.length > 1) say.push(`고른 표지 ${S.ids.length}개: ${S.ids.map(i => NAMES[i]).join(', ')}${S.full ? '. 한 장에는 6개까지 넣을 수 있습니다.' : ''}`);
      S.full = false;
      if (S.how === 'm' && !t && !(num(S.m) > 0)) say.push('거리를 적으면 필요한 크기로 바뀝니다. 지금은 꽉 찬 크기입니다.');
      if (S.how === 'mm' && !t && !(num(S.mm) > 0)) say.push('크기를 적으면 바뀝니다. 지금은 꽉 찬 크기입니다.');
      if (S.ids[0] === 501 && !nameFits(S.name.trim(), S.big)) say.push('<span class="sign-warn">물질 이름이 길어 글자 가로가 기준(' + (S.big ? '6㎝' : '2.5㎝') + ')보다 좁아집니다. ' + (S.big ? '이름을 줄이세요.' : '70×50㎝로 바꾸거나 이름을 줄이세요.') + '</span>');
      if (S.ids[0] === 501 && !S.name.trim()) say.push('<span class="sign-warn">물질 이름 칸을 채우세요.</span>');
      $('#sign-say').innerHTML = say.map(x => `<p>${x}</p>`).join('');
      const only = document.querySelector('[data-do="sign"]'); only.textContent = S.ids.length > 1 ? `표지 그림만 PNG ${S.ids.length}개` : '표지 그림만 PNG';
    };
    const hash = () => { let q = ''; try { q = decodeURIComponent(location.hash.slice(1)); } catch { return; } const i = q.indexOf('&t='), a = i < 0 ? q : q.slice(0, i), L = [...new Set(a.split(',').map(Number).filter(n => NAMES[n]))].slice(0, 6); if (!L.length) return; S.ids = L.some(n => n > 500) ? [L.find(n => n > 500)] : L; if (S.ids.length > 1) { S.more = true; $('#sign-more').checked = true; } S.tab = +String(S.ids[0])[0]; S.text = i < 0 ? null : q.slice(i + 3, i + 93); };
    const pick = n => { if (n > 500) S.ids = [n]; else if (S.ids.includes(n)) { if (S.ids.length > 1) S.ids = S.ids.filter(x => x !== n); } else { if (isText() || !S.more) S.ids = [n]; else if (S.ids.length < 6) S.ids = [...S.ids, n]; else S.full = true; } if (!S.more || isText()) S.text = null; tabs(); draw(); };
    const fill = () => { box.innerHTML = now.pages.map((p, i) => `<div class="sign-paper sign-${S.paper.toLowerCase()}${now.w > now.h ? 'l' : 'p'}">${p}</div>`).join(''); };
    const save = (href, name) => { const a = document.createElement('a'); a.href = href; a.download = name; document.body.append(a); a.click(); a.remove(); };
    const png = (s, w, h, name) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); c.toBlob(b => { const u = URL.createObjectURL(b); save(u, name); setTimeout(() => URL.revokeObjectURL(u), 4000); ok(); }, 'image/png'); }; im.onerror = no; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
    const sized = (s, w, h) => s.replace(/^<svg /, `<svg width="${w}" height="${h}" `);
    const done = async f => { const m = $('#sign-msg'); m.textContent = '만드는 중입니다'; try { await f(); m.textContent = '파일을 저장했습니다'; } catch { m.textContent = '이 브라우저에서는 파일을 만들지 못했습니다. 인쇄 창에서 PDF로 저장해 보세요'; } };
    make.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.tab) { S.tab = +d.tab; tabs(); make.querySelector(`[data-tab="${d.tab}"]`)?.focus(); } else if (d.n) { pick(+d.n); make.querySelector(`[data-n="${d.n}"]`)?.focus(); } else if (d.cap) { S.text = d.cap; $('#sign-text').value = d.cap; draw(); }
      else if (d.do === 'print') { fill(); print(); }
      else if (d.do === 'page') done(async () => { for (const [i, p] of now.pages.entries()) await png(p.replace(/ width="[\d.]+mm" height="[\d.]+mm"/, ` width="${now.w * 8}" height="${now.h * 8}"`), Math.round(now.w * 8), Math.round(now.h * 8), `안전보건표지 ${S.ids.join('-')}${now.pages.length > 1 ? ' ' + (i + 1) : ''}.png`); });
      else if (d.do === 'sign') done(async () => { for (const n of S.ids) { const [w, h] = boxOf(n, S.big), W1 = 1600, H1 = Math.round(1600 * h / w); await png(sized(svg(n, opts()), W1, H1), W1, H1, `${n} ${NAMES[n].replace(/[\/·]/g, ' ')}.png`); } });
      else if (d.do === 'svg') done(async () => { for (const n of S.ids) { const u = URL.createObjectURL(new Blob([svg(n, opts())], { type: 'image/svg+xml' })); save(u, `${n} ${NAMES[n].replace(/[\/·]/g, ' ')}.svg`); setTimeout(() => URL.revokeObjectURL(u), 4000); } });
    });
    make.addEventListener('input', e => { const t = e.target, k = t.dataset.k; if (!k) return; S[k] = t.type === 'checkbox' ? t.checked : t.value; if (k === 'land') S.land = t.value === '1'; if (k === 'big') S.big = t.value === '1'; if (k === 'more' && !t.checked) { S.ids = S.ids.slice(0, 1); S.text = null; tabs(); } draw(); });
    addEventListener('beforeprint', () => { fill(); document.body.classList.add('sign-on'); }); addEventListener('afterprint', () => { box.replaceChildren(); document.body.classList.remove('sign-on'); });
    addEventListener('hashchange', () => { hash(); tabs(); draw(); });
    hash(); tabs(); draw(); make.classList.add('sign-ready');
  }
  if (dist) {
    const go = () => { const m = num($('#sign-l').value); for (const r of document.querySelectorAll('[data-shape]')) { const n = r.dataset.shape, z = m > 0 && m <= 1000 ? minSize(n, m) : null; r.textContent = z ? (shapeOf(n) === 'wide' ? `${(z[0] / 10).toLocaleString('ko-KR')}㎝ × ${(z[1] / 10).toLocaleString('ko-KR')}㎝` : `${(z[0] / 10).toLocaleString('ko-KR')}㎝`) : m > 1000 ? '1,000m까지 계산합니다' : '거리를 적으세요'; } };
    $('#sign-l').addEventListener('input', go); go();
  }
}
})();
