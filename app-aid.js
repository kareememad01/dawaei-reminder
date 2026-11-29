/* دوائي — الإسعافات الأولية (بدون إنترنت). المحتوى مبني على صفحات الصليب الأحمر الأمريكي وجمعية القلب الأمريكية وهيئة الصحة البريطانية (NHS)، بصياغة مصرية مختصرة. */
window.DAWAid = function (S, H) {
  'use strict';
  var esc = H.esc, head = H.head, backBtn = H.backBtn, open = H.open;

  var SKIN = '#f2c9a0', DK = '#33475b', RED = '#d64545', BLUE = '#3a8fd6', GRN = '#3b9a5a', YEL = '#f5c242', GRY = '#8a97a6';
  function svg(inner, label) {
    return '<svg viewBox="0 0 160 100" role="img" aria-label="' + esc(label) + '" xmlns="http://www.w3.org/2000/svg" font-family="Tahoma,Arial,sans-serif">' + inner + '</svg>';
  }
  function head8(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="2"/>'; }
  function line(x1, y1, x2, y2, c, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + (w || 6) + '" stroke-linecap="round"/>'; }
  function txt(x, y, t, sz, c, anchor) { return '<text x="' + x + '" y="' + y + '" font-size="' + (sz || 9) + '" fill="' + (c || DK) + '" text-anchor="' + (anchor || 'middle') + '" font-weight="700">' + t + '</text>'; }
  function arrowDown(x, y1, y2, c) { return line(x, y1, x, y2, c, 3) + '<path d="M' + (x - 5) + ' ' + (y2 - 5) + 'L' + x + ' ' + (y2 + 2) + 'L' + (x + 5) + ' ' + (y2 - 5) + 'Z" fill="' + c + '"/>'; }
  function arrowUp(x, y1, y2, c) { return line(x, y1, x, y2, c, 3) + '<path d="M' + (x - 5) + ' ' + (y2 + 5) + 'L' + x + ' ' + (y2 - 2) + 'L' + (x + 5) + ' ' + (y2 + 5) + 'Z" fill="' + c + '"/>'; }
  function lying(hx, hy, bodyEnd, y) {
    return head8(hx, hy) + line(hx + 10, y, bodyEnd, y, '#5b86b8', 11);
  }
  function arrowRight(x, y) { return line(x - 12, y, x + 8, y, RED, 3) + '<path d="M' + (x + 4) + ' ' + (y - 5) + 'L' + (x + 12) + ' ' + y + 'L' + (x + 4) + ' ' + (y + 5) + 'Z" fill="' + RED + '"/>'; }
  function xmark(x, y, s) { return line(x - s, y - s, x + s, y + s, RED, 4) + line(x - s, y + s, x + s, y - s, RED, 4); }

  var FIG = {
    cpr: function () {
      return svg('<rect x="0" y="78" width="160" height="22" fill="#dfe6ee"/>' + lying(26, 70, 125, 70) +
        '<rect x="64" y="56" width="22" height="9" rx="4" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="1.5"/>' +
        line(75, 30, 75, 56, SKIN, 9) + line(55, 28, 95, 28, BLUE, 12) + head8(75, 13) +
        arrowDown(112, 30, 56, RED) + arrowUp(130, 56, 30, GRN) +
        txt(120, 18, 'من 100 لـ 120', 9, DK) + txt(120, 28, 'في الدقيقة', 7, DK) + txt(40, 40, '5 سم', 9, DK) + line(52, 56, 52, 66, DK, 1.5), 'الضغط على منتصف الصدر');
    },
    choke: function () {
      return svg(
        head8(34, 22) + line(40, 28, 66, 48, '#5b86b8', 11) + line(62, 50, 62, 78, '#5b86b8', 9) +
        '<rect x="50" y="22" width="14" height="9" rx="4" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="1.5"/>' + line(57, 6, 57, 20, SKIN, 6) + arrowDown(57, 2, 12, RED) +
        txt(40, 94, '5 ضربات على الضهر', 8, DK) +
        '<line x1="80" y1="8" x2="80" y2="90" stroke="#cfd8e3" stroke-width="1.5" stroke-dasharray="3 3"/>' +
        '<circle cx="134" cy="20" r="9" fill="#cfe0f3" stroke="' + DK + '" stroke-width="2"/>' + '<rect x="122" y="30" width="24" height="46" rx="10" fill="#cfe0f3"/>' +
        head8(112, 22) + line(112, 30, 112, 62, '#5b86b8', 12) + line(112, 62, 105, 82, '#5b86b8', 8) + line(112, 62, 120, 82, '#5b86b8', 8) +
        '<circle cx="118" cy="50" r="5" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="1.5"/>' + arrowUp(128, 58, 40, RED) + line(124, 44, 118, 50, '#cfe0f3', 6) +
        txt(120, 94, '5 ضغطات على البطن', 8, DK), 'ضربات الضهر وضغطات البطن');
    },
    bleed: function () {
      return svg('<rect x="10" y="48" width="130" height="26" rx="13" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="2"/>' +
        '<circle cx="78" cy="61" r="8" fill="' + RED + '"/>' +
        '<rect x="62" y="44" width="32" height="34" rx="4" fill="#fff" stroke="' + GRY + '" stroke-width="2"/>' + '<circle cx="78" cy="61" r="5" fill="#f6b3b3"/>' +
        '<rect x="66" y="14" width="24" height="16" rx="8" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="2"/>' + arrowDown(78, 32, 46, RED) +
        txt(78, 94, 'اضغط بقوة وبثبات', 9, DK), 'الضغط المباشر على الجرح');
    },
    burn: function () {
      return svg('<path d="M10 10h46v10H34v12h-10V20H10z" fill="' + GRY + '"/>' +
        [36, 46, 56].map(function (y, i) { return '<path d="M29 ' + y + 'q-3 6 0 9q3-3 0-9z" fill="' + BLUE + '"/><path d="M' + (29 + 6 * (i % 2 ? -1 : 1)) + ' ' + (y + 8) + 'q-3 6 0 9q3-3 0-9z" fill="' + BLUE + '"/>'; }).join('') +
        '<path d="M8 78q20-18 60-14l16 4-8 14z" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="2"/><circle cx="40" cy="72" r="6" fill="' + RED + '" opacity=".8"/>' +
        txt(118, 40, 'ماية جارية', 9, DK) + txt(118, 52, 'باردة نضيفة', 9, DK) + txt(118, 66, '5 لـ 20 دقيقة', 10, BLUE), 'تبريد الحرق بماية جارية');
    },
    chem: function () {
      return svg('<rect x="18" y="26" width="26" height="46" rx="6" fill="#e9eef5" stroke="' + DK + '" stroke-width="2"/><rect x="26" y="16" width="10" height="12" fill="' + GRY + '"/>' +
        '<path d="M31 36l7 12h-14z" fill="' + YEL + '" stroke="' + DK + '" stroke-width="1.5"/>' + txt(31, 47, '!', 9, DK) +
        '<path d="M60 40q14 6 28 0q14-6 28 0" stroke="' + BLUE + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M60 54q14 6 28 0q14-6 28 0" stroke="' + BLUE + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        txt(98, 76, 'اغسل 15 دقيقة على الأقل', 8, DK) + txt(98, 90, '(العين: لحد وصول الإسعاف)', 7, DK), 'غسل الحرق الكيماوي بالماية');
    },
    elec: function () {
      return svg('<rect x="28" y="38" width="36" height="26" rx="5" fill="' + DK + '"/>' + line(40, 38, 40, 24, GRY, 4) + line(52, 38, 52, 24, GRY, 4) + line(46, 64, 46, 80, DK, 4) +
        '<path d="M96 14l-18 34h14l-8 30 28-42h-16l12-22z" fill="' + YEL + '" stroke="' + DK + '" stroke-width="2"/>' + xmark(120, 52, 14) + txt(120, 90, 'افصل الكهربا الأول', 8, DK), 'فصل الكهرباء قبل الاقتراب');
    },
    faint: function () {
      return svg('<rect x="0" y="78" width="160" height="22" fill="#dfe6ee"/>' + head8(24, 70) + line(34, 72, 94, 72, '#5b86b8', 11) +
        line(94, 72, 128, 48, '#5b86b8', 9) + '<rect x="116" y="56" width="26" height="20" rx="6" fill="' + YEL + '" stroke="' + DK + '" stroke-width="1.5"/>' +
        txt(78, 28, 'نيّمه على ضهره', 9, DK) + txt(78, 42, 'وارفع رجليه', 9, DK) + arrowUp(142, 52, 30, GRN), 'الشخص نايم على ضهره ورجليه مرفوعة');
    },
    seizure: function () {
      return svg('<rect x="0" y="80" width="160" height="20" fill="#dfe6ee"/>' +
        '<rect x="14" y="68" width="28" height="12" rx="6" fill="' + YEL + '" stroke="' + DK + '" stroke-width="1.5"/>' + head8(28, 62) +
        line(38, 70, 96, 72, '#5b86b8', 11) + line(96, 72, 118, 66, '#5b86b8', 8) + line(96, 72, 118, 78, '#5b86b8', 8) +
        '<circle cx="132" cy="24" r="16" fill="#fff" stroke="' + DK + '" stroke-width="2.5"/>' + line(132, 24, 132, 14, DK, 2) + line(132, 24, 140, 28, DK, 2) +
        txt(132, 54, 'سجّل الوقت', 8, DK) + txt(62, 40, 'حط حاجة تحت راسه', 8, DK) + txt(62, 52, 'ومتحطش حاجة في بقه', 8, DK), 'وضع الشخص على جنبه وتخدير الرأس بوسادة');
    },
    heat: function () {
      return svg('<circle cx="26" cy="26" r="12" fill="' + YEL + '"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { var r = a * Math.PI / 180; return line(26 + Math.cos(r) * 16, 26 + Math.sin(r) * 16, 26 + Math.cos(r) * 22, 26 + Math.sin(r) * 22, YEL, 3); }).join('') +
        '<rect x="74" y="12" width="14" height="52" rx="7" fill="#fff" stroke="' + DK + '" stroke-width="2"/><circle cx="81" cy="70" r="12" fill="' + RED + '" stroke="' + DK + '" stroke-width="2"/><rect x="78" y="30" width="6" height="40" fill="' + RED + '"/>' +
        '<path d="M120 52q-6 12 0 16q6-4 0-16z" fill="' + BLUE + '"/><path d="M136 40q-6 12 0 16q6-4 0-16z" fill="' + BLUE + '"/><path d="M104 40q-6 12 0 16q6-4 0-16z" fill="' + BLUE + '"/>' +
        txt(120, 22, 'برّده بماية', 9, DK) + txt(120, 34, 'ومروحة', 9, DK) + txt(80, 94, 'درجة حرارة عالية جداً', 8, DK), 'ضربة شمس: تبريد الجسم');
    },
    nose: function () {
      return svg('<rect x="0" y="86" width="160" height="14" fill="#dfe6ee"/><g transform="translate(-22 0)">' +
        '<rect x="30" y="64" width="62" height="10" rx="3" fill="#b07d4e"/>' + line(40, 74, 40, 86, '#b07d4e', 5) + line(84, 74, 84, 86, '#b07d4e', 5) +
        line(56, 64, 74, 38, '#5b86b8', 12) + line(62, 66, 86, 66, '#5b86b8', 9) + line(86, 66, 86, 84, '#5b86b8', 8) +
        head8(84, 26) + '<circle cx="93" cy="28" r="3" fill="' + RED + '"/>' + '<ellipse cx="95" cy="26" rx="5" ry="3.5" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="1.5"/>' +
        '</g>' + txt(116, 28, 'اتكّي لقدام', 9, DK) + txt(116, 42, 'واضغط على الأنف', 9, DK) + txt(116, 58, '10 لـ 15 دقيقة', 10, BLUE), 'شخص قاعد ومايل لقدام وماسك أنفه');
    },
    fract: function () {
      return svg('<g transform="rotate(-8 80 60)"><rect x="20" y="48" width="120" height="22" rx="11" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="2"/></g>' +
        '<rect x="30" y="38" width="100" height="9" rx="4" fill="' + YEL + '" opacity=".95"/><rect x="30" y="72" width="100" height="9" rx="4" fill="' + YEL + '" opacity=".95"/>' +
        '<path d="M80 50l6 10-6 10" stroke="' + RED + '" stroke-width="3" fill="none"/>' +
        txt(80, 20, 'ثبّت المكان من غير ما تحركه', 8.5, DK) + txt(80, 94, 'حاجة ناعمة حواليه (هدوم أو بطانية)', 8, DK), 'تثبيت العضو المكسور بحشو حواليه');
    },
    poison: function () {
      return svg('<rect x="26" y="28" width="30" height="50" rx="7" fill="#e9eef5" stroke="' + DK + '" stroke-width="2"/><rect x="34" y="16" width="14" height="14" fill="' + GRY + '"/>' +
        '<path d="M41 40l9 16h-18z" fill="' + YEL + '" stroke="' + DK + '" stroke-width="1.5"/>' + txt(41, 54, '!', 10, DK) +
        '<rect x="96" y="22" width="30" height="54" rx="7" fill="' + DK + '"/><rect x="101" y="30" width="20" height="30" fill="#bcd7f3"/><circle cx="111" cy="68" r="3" fill="#fff"/>' +
        txt(111, 94, 'اتصل 123', 10, RED) + txt(41, 94, 'خد العلبة معاك', 8, DK) + arrowRight(76, 52), 'تسمم: اتصل بالإسعاف وخد العلبة');
    },
    snake: function () {
      return svg('<path d="M14 82q20-28 38-8t38-8t30-34" fill="none" stroke="' + GRN + '" stroke-width="9" stroke-linecap="round"/><circle cx="123" cy="38" r="6" fill="' + GRN + '"/>' +
        '<rect x="104" y="46" width="34" height="14" rx="7" fill="' + SKIN + '" stroke="' + DK + '" stroke-width="2" transform="rotate(70 121 53)"/>' +
        '<rect x="140" y="52" width="6" height="26" rx="3" fill="' + GRY + '"/>' + xmark(143, 65, 9) + txt(124, 92, 'من غير رباط', 8, DK) +
        txt(60, 24, 'ابعد عن الثعبان', 9, DK) + txt(60, 36, 'وخلّي العضو ثابت', 9, DK), 'لدغة ثعبان: ثبات العضو بدون رباط ضاغط');
    },
    scorp: function () {
      return svg('<ellipse cx="70" cy="62" rx="22" ry="12" fill="#a9763f" stroke="' + DK + '" stroke-width="2"/>' +
        '<path d="M92 62q30 4 26-24q-2-12-14-14" fill="none" stroke="#a9763f" stroke-width="7" stroke-linecap="round"/><path d="M104 24l-9-4 4 10z" fill="' + RED + '"/>' +
        '<path d="M50 56q-20-6-18-22" fill="none" stroke="#a9763f" stroke-width="5" stroke-linecap="round"/><path d="M52 62q-26 4-30-6" fill="none" stroke="#a9763f" stroke-width="5" stroke-linecap="round"/>' +
        [58, 68, 78].map(function (x) { return line(x, 72, x - 8, 86, '#a9763f', 3); }).join('') +
        '<rect x="118" y="62" width="26" height="22" rx="4" fill="#cfe9ff" stroke="' + BLUE + '" stroke-width="2"/>' + txt(131, 76, 'كمادة', 7, DK) + txt(131, 94, 'باردة', 7, DK), 'لدغة عقرب');
    }
  };

  var ST = {
    heart: 'https://international.heart.org/en/resuscitation/hands-only-cpr',
    rcCpr: 'https://www.redcross.org/take-a-class/cpr/performing-cpr/cpr-steps',
    rcChoke: 'https://www.redcross.org/take-a-class/learn-fa-adult-child-choking.html',
    rcBleed: 'https://www.redcross.org/take-a-class/learn-fa-bleeding-life-threatening-external.html',
    rcBurn: 'https://www.redcross.org/take-a-class/resources/learn-first-aid/burns',
    nFaint: 'https://www.nhs.uk/symptoms/fainting/',
    nSeiz: 'https://www.nhs.uk/symptoms/what-to-do-if-someone-has-a-seizure-fit/',
    nHeat: 'https://www.nhs.uk/conditions/heat-exhaustion-heatstroke/',
    nNose: 'https://www.nhs.uk/conditions/nosebleed/',
    nLeg: 'https://www.nhs.uk/conditions/broken-leg/',
    nPois: 'https://www.nhs.uk/conditions/poisoning/',
    rcPois: 'https://www.redcross.org/take-a-class/resources/learn-first-aid/poison-exposure',
    nSnake: 'https://www.nhs.uk/conditions/snake-bites/',
    rcScorp: 'https://www.redcross.org/take-a-class/resources/learn-first-aid/scorpion-bites'
  };

  var CASES = [
    { id: 'cpr', ic: '🫀', t: 'توقف القلب والتنفس (إنعاش)', sub: 'مش بيرد ومش بيتنفس', call: 'اتصل بالإسعاف 123 فوراً، أو اطلب من حد يتصل، وابدأ الضغط على الصدر.',
      steps: ['اتأكد إن المكان آمن. هز كتفه وناديه بصوت عالي.', 'لو مش بيرد ومش بيتنفس (أو بيشهق بس): اتصل 123 أو خلي حد يتصل ويجيب جهاز الصدمات (AED) لو موجود.', 'نيّمه على ضهره على سطح ثابت، واركع جنبه.', 'حط إيديك فوق بعض في نص الصدر. كتافك فوق إيديك ودراعاتك مفرودة.', 'اضغط جامد وسريع: من 100 لـ 120 ضغطة في الدقيقة، وعمق 5 سم على الأقل. سيب الصدر يرجع مكانه بعد كل ضغطة.', 'متقفش غير لما الإسعاف توصل أو يرجع يتنفس. استخدم جهاز AED أول ما يوصل واتبع تعليماته.', 'لو انت متدرب على التنفس الصناعي: بعد كل 30 ضغطة اعمل نفَسين.'],
      dont: ['الخطوات دي للكبار والمراهقين. للأطفال الصغيرين والرضع اتصل 123 والمسعف هيوجهك على التليفون.'],
      src: [['جمعية القلب الأمريكية: Hands-Only CPR', ST.heart], ['الصليب الأحمر الأمريكي: خطوات CPR', ST.rcCpr]], fig: 'cpr' },
    { id: 'choke', ic: '😮', t: 'اختناق', sub: 'حاجة واقفة في الزور', call: 'لو مش قادر يتكلم أو يكح أو يتنفس، أو لونه أزرق: اتصل 123 (أو اطلب من حد يتصل) وابدأ فوراً.',
      steps: ['لو بيكح بقوة: شجعه يكمل كحة.', 'لو الكحة ضعيفة أو مفيش: قف جنبه ووراه شوية وميّله لقدام.', 'اضرب 5 ضربات بكعب إيدك بين لوحي الكتف، كل ضربة منفصلة.', 'لو ما نفعش: وقّفه مستقيم، وقف وراه، لاقي السرة بصباعين، واعمل قبضة وحطها فوقهم (ناحية الإبهام على البطن)، وغطيها بإيدك التانية.', 'اسحب لجوه ولفوق 5 مرات بقوة، كل مرة منفصلة.', 'كمّل 5 ضربات ضهر و5 ضغطات بطن، لحد ما الحاجة تطلع أو يغمى عليه.', 'لو فقد الوعي: نيّمه على الأرض وابدأ الإنعاش (CPR). متدخلش صباعك في بقه إلا لو شايف الحاجة بعينك.'],
      dont: ['الرضّع (أقل من سنة) ليهم طريقة مختلفة، اتصل 123 واسمع تعليمات المسعف.'],
      src: [['الصليب الأحمر الأمريكي: اختناق الكبار والأطفال', ST.rcChoke]], fig: 'choke' },
    { id: 'bleed', ic: '🩸', t: 'نزيف', sub: 'جرح بينزف', call: 'لو النزيف شديد (بيرش أو مستمر أو كمية كبيرة) أو في علامات صدمة: اتصل 123.',
      steps: ['اتأكد إن المكان آمن، ولو تقدر البس قفازات.', 'دور على مكان النزيف وحط عليه شاش أو قماشة نضيفة أو تيشيرت.', 'اضغط بإيدك مباشرة على الجرح ضغط ثابت وقوي، والجزء المصاب على سطح ثابت.', 'استمر في الضغط لحد ما النزيف يقف أو الإسعاف توصل.', 'لو وقف: لف رباط على الشاش بإحكام، وراجع الدورة الدموية في الجزء اللي بعد الجرح (الإحساس واللون).', 'دفّيه ومتسيبوش لحد ما الإسعاف توصل، وطمنه.'],
      dont: ['الرباط الضاغط (تورنيكيه) وحشو الجرح للمدرّبين عليهم بس.'],
      src: [['الصليب الأحمر الأمريكي: النزيف الخارجي الخطير', ST.rcBleed]], fig: 'bleed' },
    { id: 'burn', ic: '🔥', t: 'حروق', sub: 'نار أو ماية سخنة', call: 'اتصل 123 لو الحرق: في الوجه أو الفم أو الأنف أو اليدين أو القدمين أو المفاصل أو الأعضاء التناسلية، أو أكبر من كف الإيد، أو عميق، أو حول العضو أو الصدر أو الرقبة، أو لطفل صغير أو كبير سن، أو كهربا أو كيماويات.',
      steps: ['ابعد الشخص عن مصدر الحرق.', 'شيل الهدوم والخواتم حوالين الحرق، إلا لو لازقة في الجلد.', 'حط مكان الحرق تحت ماية جارية نضيفة وباردة من 5 لـ 20 دقيقة. لو مفيش باردة، ماية فاترة تنفع. لو مفيش ماية جارية، كمادة باردة.', 'متحاولش تنضف حرق شديد.', 'خد بالك من برودة الجسم لو التبريد على مساحة كبيرة، خصوصاً الأطفال.'],
      dont: ['متحطش زبدة ولا مايونيز ولا فازلين ولا أي حاجة دهنية على الحرق. بتحبس الحرارة وممكن تزوّد الحرق.', 'أي حرق أعمق من الطبقة السطحية لازم دكتور.'],
      src: [['الصليب الأحمر الأمريكي: الحروق', ST.rcBurn]], fig: 'burn' },
    { id: 'chem', ic: '🧪', t: 'حرق كيماوي', sub: 'مواد حارقة على الجلد أو العين', call: 'اتصل 123، والحروق الكيماوية لازم يشوفها دكتور.',
      steps: ['البس قفازات قبل ما تلمس الشخص، عشان متتعرضش للمادة.', 'شيل الهدوم الملوثة لو انت متدرب.', 'لو المادة بودرة جافة: انفضها بقفاز أو قماشة. لو سائل: اغسله بالماية.', 'برّد المكان بماية جارية نضيفة 15 دقيقة على الأقل. لو مفيش باردة، فاترة أو كمادة باردة.', 'لو المادة في العين: اغسل العين لحد ما الإسعاف توصل.', 'سيب الحرق مكشوف. لو الإسعاف اتأخرت أو لازم نقل، غطيه بشاش نضيف أو بلاستيك بشكل مفكوك.'],
      dont: [], src: [['الصليب الأحمر الأمريكي: الحروق (الكيماوية)', ST.rcBurn]], fig: 'chem' },
    { id: 'elec', ic: '⚡', t: 'صعق كهربا', sub: 'حرق أو صدمة كهربائية', call: 'اتصل 123 حتى لو الحرق صغير، لأن الكهربا ممكن تأثر على القلب والتنفس.',
      steps: ['اتأكد إن الكهربا مفصولة قبل ما تقرّب من الشخص.', 'شيل أي هدوم أو إكسسوارات مش لازقة في الحرق.', 'برّد الحرق بماية جارية نضيفة 15 دقيقة على الأقل (فاترة لو مفيش باردة).', 'سيب الحرق مكشوف، أو غطيه بشكل مفكوك لو الإسعاف اتأخرت.', 'لو مش بيتنفس: ابدأ الإنعاش (CPR) واستخدم جهاز AED لو موجود.', 'لازم دكتور يفحصه حتى لو حرق صغير، ممكن تكون في إصابات جوه الجسم.'],
      dont: ['متلمسوش وهو لسه متوصل بالكهربا.'], src: [['الصليب الأحمر الأمريكي: الحروق (الكهربائية)', ST.rcBurn]], fig: 'elec' },
    { id: 'faint', ic: '😵', t: 'إغماء', sub: 'فقد الوعي لحظات', call: 'اتصل 123 لو: مش بيتنفس، أو ما فاقش خلال دقيقة، أو ما رجعش طبيعي تماماً أو عنده صعوبة في الكلام أو الحركة، أو ألم في الصدر أو دقات قلب سريعة أو غير منتظمة، أو اتأذى جامد، أو بيتشنج، أو أغمي عليه وهو بيتمرن أو وهو نايم.',
      steps: ['خليك هادي. هز كتفه بلطف وناديه بصوت عالي: أنت كويس؟', 'لو مش بيرد: نادي حد يساعدك، وميّل راسه لورا بلطف وارفع دقنه عشان يتنفس أسهل.', 'اسمع تنفسه 10 ثواني على الأقل.', 'لو بيتنفس عادي: نيّمه على ضهره وارفع رجليه.', 'لو حامل (خصوصاً بعد 28 أسبوع): نيّمها على جنبها.', 'غالباً بيفوق خلال 30 ثانية. بعد ما يفوق لازم يتشاف عند دكتور عشان يعرف السبب.', 'لو حاسس إنك هتغمى عليك: نام ورجليك مرفوعة، أو اقعد وراسك بين ركبك، واشرب ماية.'],
      dont: [], src: [['هيئة الصحة البريطانية NHS: الإغماء', ST.nFaint]], fig: 'faint' },
    { id: 'seizure', ic: '🌀', t: 'تشنجات (نوبة صرع)', sub: 'نوبة تشنج', call: 'اتصل 123 لو: أول مرة تحصل له، أو النوبة أطول من المعتاد أو أكتر من 5 دقايق، أو ما فاقش تماماً، أو نوبات ورا بعض، أو اتأذى جامد، أو صعوبة تنفس بعدها.',
      steps: ['خليك هادي. حرّكه بس لو في خطر (جنب طريق أو حاجة سخنة).', 'حط حاجة ناعمة تحت راسه عشان تحميها.', 'فك أي حاجة ضيقة حوالين رقبته زي الكرافتة أو الياقة.', 'لما التشنج يخلص: ميّله على جنبه.', 'سجّل وقت بداية ووقت نهاية النوبة.', 'خليك جنبه واتكلم معاه بهدوء لحد ما يفوق.'],
      dont: ['متحطش أي حاجة في بقه، ولا صباعك.', 'متدّيهوش أكل ولا شرب لحد ما يفوق تماماً.', 'لو على كرسي متحرك: اقفل الفرامل، سيب الحزام، وادعم راسه من غير ما تنقله.'],
      src: [['هيئة الصحة البريطانية NHS: نوبة تشنج', ST.nSeiz]], fig: 'seizure' },
    { id: 'heat', ic: '☀️', t: 'ضربة شمس وإجهاد حراري', sub: 'حرارة عالية', call: 'ضربة الشمس طوارئ. اتصل 123 لو: حرارة عالية جداً، جلد سخن مفيهوش عرق، قلب سريع وتنفس سريع، ارتباك، تشنج، فقدان وعي، أو لسه تعبان بعد 30 دقيقة تبريد.',
      steps: ['انقله لمكان بارد.', 'شيل الهدوم الزيادة (جاكيت، شراب).', 'اديله ماية كتير يشرب. ممكن مشروب رياضي أو أملاح معالجة الجفاف مخلوطة بماية.', 'برّد جلده: رشه أو امسحه بماية باردة وهوّي عليه. كمادات باردة ملفوفة في قماشة تحت الإبط أو على الرقبة.', 'خليك معاه لحد ما يتحسن (المفروض يتحسن خلال 30 دقيقة).', 'لو ضربة شمس وانت مستني الإسعاف: لفه في ملاية باردة مبلولة أو هوّي عليه وامسحه بماية باردة.', 'لو فقد الوعي: حطه على جنبه (وضع الإفاقة)، راقب تنفسه، وابدأ الإنعاش لو مفيش علامات حياة.'],
      dont: [], src: [['هيئة الصحة البريطانية NHS: الإجهاد الحراري وضربة الشمس', ST.nHeat]], fig: 'heat' },
    { id: 'nose', ic: '👃', t: 'نزيف الأنف (رعاف)', sub: 'الدم نازل من الأنف', call: 'روح الطوارئ أو اتصل 123 لو النزيف أطول من 10 لـ 15 دقيقة، أو شديد، أو بلع دم كتير وبيرجّع، أو بدأ بعد ضربة على الراس، أو حاسس بضعف أو دوخة أو صعوبة تنفس.',
      steps: ['اقعد وميّل راسك لقدام وبقك مفتوح.', 'اضغط على أنفك فوق فتحتي الأنف مباشرة لمدة 10 لـ 15 دقيقة.', 'تنفس من بقك.', 'بعد ما يقف: لمدة 24 ساعة متفوّتش أنفك جامد ولا تنكش فيه.'],
      dont: ['لو الطفل أقل من سنتين، أو النزيف بيتكرر، أو بتاخد مميّع دم (زي الوارفارين)، لازم تشوف دكتور.'],
      src: [['هيئة الصحة البريطانية NHS: نزيف الأنف', ST.nNose]], fig: 'nose' },
    { id: 'fract', ic: '🦴', t: 'كسر', sub: 'ألم وورم وتشوه', call: 'اتصل 123 أو روح الطوارئ لو: العضو ملوي أو معوج، أو عظمة ظاهرة، أو جرح كبير، أو جلد بارد وعرقان، أو نبض ضعيف وسريع، أو صعوبة تنفس، أو لون أزرق أو رمادي أو شاحب.',
      steps: ['متحركش العضو المصاب ومتحمّلش عليه وزن.', 'حط حواليه حاجة ناعمة تسنده زي هدوم أو بطانية.', 'لو في جرح بينزف: اضغط عليه بقماشة أو شاش نضيف.', 'متاكلش ولا تشرب لحد ما الدكتور يشوفك، ممكن تحتاج عملية.', 'روح الطوارئ، ممكن تحتاج أشعة.'],
      dont: ['متسندش على العضو المصاب ومترفعش الرجل المصابة.'],
      src: [['هيئة الصحة البريطانية NHS: كسر الرجل (ينطبق على باقي الكسور)', ST.nLeg]], fig: 'fract' },
    { id: 'poison', ic: '☠️', t: 'تسمم', sub: 'بلع أو لمس أو استنشق حاجة ضارة', call: 'اتصل 123 فوراً لو شاكك إن حد بلع أو لمس أو استنشق حاجة ضارة، حتى لو لسه مفيش أعراض.',
      steps: ['ابعده عن مصدر السم لو تقدر من غير ما تعرض نفسك للخطر.', 'دور على المسبب: علبة، دوا، منظف، نبات. خد العلبة أو جزء منها معاك للمستشفى.', 'لو رجّع: احتفظ بعينة في وعاء للأطباء.', 'اتكلم معاه وراقب تنفسه باستمرار.', 'لو فاقد الوعي وبيتنفس: حطه على جنبه (وضع الإفاقة).', 'لو مش بيتنفس: ابدأ الإنعاش (CPR).', 'مركز السموم (قصر العيني): 02 23640402، وفي موقع كلية الطب: 02 23647545. الأرقام موجودة في شاشة أرقام الطوارئ.'],
      dont: ['متحاولش تخليه يرجّع. ممكن يختنق.', 'متدّيهوش أكل ولا شرب.'],
      src: [['هيئة الصحة البريطانية NHS: التسمم', ST.nPois], ['الصليب الأحمر الأمريكي: التسمم', ST.rcPois]], fig: 'poison' },
    { id: 'snake', ic: '🐍', t: 'لدغة ثعبان', sub: 'أي لدغة ثعبان', call: 'اتصل 123 أو روح المستشفى فوراً لأي لدغة ثعبان. متسوقش بنفسك.',
      steps: ['ابقى هادي.', 'حرّك الجزء الملدوغ أقل حاجة ممكن.', 'نام على جنبك (وضع الإفاقة) لو تقدر.', 'شيل الخواتم والساعة وفك الهدوم الضيقة حوالين اللدغة، عشان الورم.', 'افتكر لون وشكل الثعبان، أو صوّره من بعيد لو ده آمن.', 'روح المستشفى وهات الأدوية اللي بتاخدها.'],
      dont: ['متقربش من الثعبان ولا تحاول تمسكه أو تقتله.', 'متمصش السم ولا تقطع مكان اللدغة.', 'متربطش حاجة بإحكام حوالين الجزء الملدوغ.', 'متاخدش أسبرين ولا بروفين، لأنهم ممكن يزودوا النزيف.'],
      src: [['هيئة الصحة البريطانية NHS: لدغات الثعابين', ST.nSnake]], fig: 'snake' },
    { id: 'scorp', ic: '🦂', t: 'لدغة عقرب', sub: 'ألم وحرقان مكان اللدغة', call: 'روح الطوارئ فوراً لأي لدغة عقرب. اتصل 123 لو في تنميل في الجسم، أو صعوبة تنفس، أو تشنجات، أو عرق شديد، أو قلق وتوتر، أو ضعف، أو دوخة وصداع، أو تيبس عضلات، أو وقوع الجفن.',
      steps: ['اغسل مكان اللدغة بماية وصابون.', 'حط كمادة باردة ملفوفة في فوطة رفيعة جافة.', 'روح الطوارئ فوراً.', 'دفّيه ومتسيبوش، وراقب تنفسه ووعيه.'],
      dont: [],
      src: [['الصليب الأحمر الأمريكي: لدغات العقارب', ST.rcScorp]], fig: 'scorp' }
  ];

  var NOTE = 'ده إرشاد عام بيساعدك لحد ما الإسعاف أو الدكتور يوصل، ومش بديل عن الدكتور. لو مش متأكد، اتصل 123.';
  var CONV = 'المصادر أجنبية، والخطوات مترجمة ومختصرة. رقم الإسعاف في مصر 123 (المصادر البريطانية بتقول 999 والأمريكية 911).';

  function listView() {
    var tiles = CASES.map(function (c) {
      return '<button type="button" class="tool-tile aid-t" data-tool="aid-case" data-id="' + c.id + '"><span style="font-size:1.6rem;opacity:1">' + c.ic + '</span><span style="opacity:1"><strong>' + esc(c.t) + '</strong><br><small style="opacity:.7">' + esc(c.sub) + '</small></span></button>';
    }).join('');
    open(head('الإسعافات الأولية', 'خطوات بسيطة بالصور وبدون إنترنت') + '<div class="modal-body">' + backBtn() +
      '<div class="aid-hero"><strong>في أي خطر على الحياة: اتصل بالإسعاف 123 الأول.</strong>' +
      '<a class="btn btn-danger-ghost btn-block em-call" href="tel:123">' + S.ICONS.phone + ' <span class="em-name">الإسعاف</span><bdi class="em-num">123</bdi></a>' +
      '<span class="field-hint">' + esc(NOTE) + '</span></div><div class="tool-grid">' + tiles + '</div>' +
      '<p class="field-hint">' + esc(CONV) + '</p></div>', 'إسعافات');
  }
  function caseView(id) {
    var c = CASES.filter(function (x) { return x.id === id; })[0];
    if (!c) { listView(); return; }
    var html = head(c.t, c.sub) + '<div class="modal-body"><button type="button" class="btn btn-ghost btn-sm" data-tool="aid">‹ كل الحالات</button>' +
      '<div class="aid-call"><strong>امتى تتصل 123:</strong> ' + esc(c.call) + '</div>' +
      '<a class="btn btn-danger-ghost btn-block em-call" href="tel:123">' + S.ICONS.phone + ' <span class="em-name">اتصل بالإسعاف</span><bdi class="em-num">123</bdi></a>' +
      '<div class="aid-fig">' + FIG[c.fig]() + '</div><h3 class="small-h">اعمل إيه</h3><ol class="aid-steps">' +
      c.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    if (c.dont.length) html += '<div class="aid-dont"><strong>مهم:</strong><ul>' + c.dont.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
    html += '<p class="field-hint">' + esc(NOTE) + '</p><div class="aid-src">المصدر: ' + c.src.map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a>'; }).join(' | ') + '</div></div>';
    open(html, c.t);
  }
  function handle(tool, el, modal, id) {
    if (tool === 'aid') { listView(); return true; }
    if (tool === 'aid-case') { caseView(id); return true; }
    return false;
  }
  return { handle: handle, cases: CASES };
};
