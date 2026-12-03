/* HRConnect.AI Payroll promo video (60 seconds, 11 scenes), from research/payroll-video-storyboard.html.
   Same engine and styles as promo-video.js / promo-video.css: every frame is a pure function of time,
   so the video can play, pause, seek and loop. Works with promo-video-music.js (same 60 s length).
   Usage: <div class="pv" data-auto data-demo-href="./book-a-demo/index.html"></div> + this script. */
(() => {
'use strict';

/* ---------- Timing and easing ---------- */
const IN = 0.7, OUT = 0.55, GAP = 0.12;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const eOut = t => 1 - Math.pow(1 - t, 3);
const eIn = t => t * t * t;
const eBack = t => t <= 0 ? 0 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const eIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const prog = (lt, a, b) => clamp((lt - a) / (b - a));
const pulse = (lt, at, len = .9) => { const p = (lt - at) / len; return p < 0 || p > 1 ? 0 : Math.sin(Math.PI * p); };
const money = n => '$' + Math.round(n).toLocaleString('en-US');
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* Motion presets: [dx, dy, scale, rotate, rotateX] for entering (i) and leaving (o) */
const PRE = {
  up: { i: [0, 46], o: [0, -46] }, down: { i: [0, -46], o: [0, 46] },
  left: { i: [-110, 0], o: [110, 0] }, right: { i: [110, 0], o: [-110, 0] },
  pop: { i: [0, 0, .7], o: [0, 0, 1.1] }, zoom: { i: [0, 0, 1.25], o: [0, 0, .9] },
  blur: { i: [0, 26], o: [0, -26], b: 12 }, fade: { i: [0, 0], o: [0, 0] },
  flip: { i: [0, 40, .95, 0, -75], o: [0, -30, .98, 0, 40] }
};
const vec = (a, s) => { const v = (s ? s.split(',').map(Number) : a) || []; return [v[0] || 0, v[1] || 0, v[2] ?? 1, v[3] || 0, v[4] || 0]; };

/* ---------- Markup helpers ---------- */
const P = {
  pay: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  wallet: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M12 9v6M9.5 10.5h3.5a1.5 1.5 0 0 1 0 3H11"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  exit: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  shield: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>'
};
const ico = (k, size, bg, fg, r) => `<span class="pv-ico" style="width:${size}px;height:${size}px;border-radius:${r ?? Math.round(size * .28)}px;background:${bg};color:${fg}"><svg viewBox="0 0 24 24">${P[k]}</svg></span>`;
const mark = (size, onDark) => `<svg viewBox="0 0 48 48" width="${size}" height="${size}" style="flex:none;display:block"><rect width="48" height="48" rx="13" fill="${onDark ? '#fff' : '#6C3845'}"/><path d="M14 13V35M34 13V35M14 24H34" fill="none" stroke="${onDark ? '#6C3845' : '#fff'}" stroke-width="2.4" stroke-linecap="round"/><circle cx="14" cy="13" r="3.4" fill="${onDark ? '#6C3845' : '#fff'}"/><circle cx="14" cy="35" r="3.4" fill="${onDark ? '#6C3845' : '#fff'}"/><circle cx="34" cy="13" r="3.4" fill="${onDark ? '#6C3845' : '#fff'}"/><circle cx="34" cy="35" r="3.4" fill="${onDark ? '#6C3845' : '#fff'}"/><circle cx="24" cy="24" r="4.4" fill="${onDark ? '#B97A8A' : '#D9C8CC'}"/></svg>`;
const brand = (size, onDark) => `<span style="display:inline-flex;align-items:center;gap:${size * .42}px;font-size:${size}px;font-weight:700;letter-spacing:-.02em;line-height:1;color:${onDark ? '#fff' : '#1B1620'}">${mark(size * 1.45, onDark)}<span style="font-family:Sora,Inter,sans-serif">HRConnect<span style="color:${onDark ? '#D9C8CC' : '#6C3845'}">.AI</span></span></span>`;
/* Animated element: absolute at scene level, or nested (relative) inside another */
const A = (a, d, style, html, k = '') => `<div class="pv-a" ${a.includes(',') ? `data-in="${a.split('|')[0]}" data-out="${a.split('|')[1] || ''}"` : `data-a="${a}"`} data-d="${d}"${k ? ` data-k="${k}"` : ''} style="position:absolute;${style}">${html}</div>`;
const N = (a, d, html, style = '', k = '') => `<div class="pv-a" data-a="${a}" data-d="${d}"${k ? ` data-k="${k}"` : ''} style="position:relative;${style}">${html}</div>`;
const W = 'rgba(255,255,255,';
const wm = onDark => A('fade', .2, 'right:28px;top:24px;opacity:.9', brand(15, onDark));
const caption = (ey, title, onDark) =>
  A('left', .1, `left:56px;top:96px;width:300px`, `<div class="pv-ey" style="font-size:13px;color:${onDark ? '#D9C8CC' : '#6C3845'}">${ey}</div>`) +
  A('left', .25, `left:56px;top:124px;width:310px;--hl:${onDark ? '#D9C8CC' : '#6C3845'}`, `<div class="pv-h ${onDark ? 'pv-gt' : ''}" style="font-size:40px;color:${onDark ? '#fff' : '#1B1620'}">${title}</div>`);
const callout = (d, x, y, text, cls = '') => A('pop', d, `left:${x}px;top:${y}px`, `<div class="pv-callout ${cls}">${text}</div>`);
const li = (av, name, desc, right = '') => `<div class="pv-li"><span class="pv-av">${av}</span><div style="flex:1;min-width:0"><div style="font-size:15px;font-weight:700">${name}</div><div style="font-size:12.5px;color:#6B6470">${desc}</div></div>${right}</div>`;
const field = (label, value) => `<div style="background:#FBF8F9;border:1px solid #ECE4E7;border-radius:10px;padding:8px 12px"><small style="display:block;font-size:11px;color:#6B6470">${label}</small><strong style="display:block;font-size:15px;font-weight:700">${value}</strong></div>`;
const dot = (n, k) => `<span data-k="${k}" data-n="${n}" style="width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;flex:none;background:#ECE4E7;color:#6B6470;transition:background .3s,color .3s">${n}</span>`;
const setDot = (el, state) => {
  el.style.background = state === 'done' ? '#0F8A5F' : state === 'on' ? '#6C3845' : '#ECE4E7';
  el.style.color = state ? '#fff' : '#6B6470';
  el.textContent = state === 'done' ? '✓' : el.dataset.n;
};
const CURSOR = A('fade', .5, 'left:0;top:0;width:0;height:0', `<div data-k="cursor" style="position:absolute;left:0;top:0;width:26px;height:26px;transform:translate(880px,500px)"><span data-k="ripple" style="position:absolute;left:-18px;top:-18px;width:36px;height:36px;border-radius:50%;border:3px solid #B97A8A;opacity:0"></span><svg width="26" height="26" viewBox="0 0 24 24" style="display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,.35))"><path d="M4 2l16 9-7 2-3 7z" fill="#1B1620" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></div>`);
/* Glide the cursor from the bottom right onto target between a and b, then click at `at` */
function cursorTo(k, root, s, target, lt, a, b, at) {
  const st = root.getBoundingClientRect(), r = target.getBoundingClientRect();
  const tx = (r.left + r.width * .55 - st.left) / s, ty = (r.top + r.height * .6 - st.top) / s;
  const m = eIO(prog(lt, a, b)), press = lt > at - .1 && lt < at + .15 ? .85 : 1;
  k.cursor.style.transform = `translate(${880 + (tx - 880) * m}px,${500 + (ty - 500) * m}px) scale(${press})`;
  const rr = prog(lt, at, at + .6);
  k.ripple.style.opacity = rr > 0 && rr < 1 ? 1 - rr : 0; k.ripple.style.transform = `scale(${.5 + rr * 1.6})`;
  target.style.transform = lt > at - .1 && lt < at + .15 ? 'scale(.95)' : '';
}

/* ---------- Scenes ---------- */
const CHAPTERS = ['Introduction', 'How a run works', 'Pay and trust', 'Book a demo'];
const S = [];

/* 01 · Month-end chaos */
S.push({ ch: 0, dur: 4, bg: 'paper', vo: 'It\'s payroll week. Again. Spreadsheets, loan emails, last-minute expenses.',
  html: (() => {
    const wins = [
      ['sheet', 'Payroll_Oct_FINAL_v4.xlsx', 60, 62, -5, '#0F8A5F', '4', '-340,-40,1,-14|255,130,.25,10'],
      ['mail', 'Re: Re: loan deduction for Chris?', 490, 46, 4, '#3B6FB6', '9', '340,-70,1,14|-175,150,.25,-10'],
      ['sheet', 'Expenses_to_add_OCT.xlsx', 100, 272, 3, '#0F8A5F', '!', '-360,70,1,10|215,-80,.25,-8'],
      ['file', 'Payslip_template_OLD.docx', 550, 256, -4, '#3B6FB6', '2', '360,60,1,-10|-225,-60,.25,8']];
    return wins.map(([k, t, x, y, r, c, n, mv], i) => A(mv, .05 + i * .15, `left:${x}px;top:${y}px;width:340px`,
      `<div class="pv-card" style="transform:rotate(${r}deg);border-radius:12px">
        <span class="pv-badge">${n}</span>
        <div style="display:flex;align-items:center;gap:8px;padding:10px 12px;background:#F4F1F2;border-bottom:1px solid #E5DFE1;border-radius:12px 12px 0 0;font-size:13px;font-weight:600">${ico(k, 22, c, '#fff', 6)}${t}</div>
        <div style="padding:12px;display:grid;gap:7px">${[90, 70, 82, 55].map(w => `<span style="display:block;height:9px;width:${w}%;background:#ECE6E8;border-radius:4px"></span>`).join('')}</div>
      </div>`)).join('') +
      A('0,0,.4,-20|0,0,.2,25', .85, 'left:386px;top:194px;width:196px', `<div style="transform:rotate(-6deg);background:#FFE58A;color:#5B4A00;font-size:17px;font-weight:700;line-height:1.3;padding:16px;box-shadow:0 12px 26px rgba(0,0,0,.2)">Did Ashley start on the 12th or the 15th??</div>`) +
      A('up', 1.2, 'left:0;right:0;bottom:0;padding:26px 56px 75px;text-align:center;background:linear-gradient(0deg,rgba(27,22,32,.9),rgba(27,22,32,0))', `<div class="pv-h" style="font-size:36px;color:#fff">Payroll week. Again.</div>`);
  })() });

/* 02 · The promise */
S.push({ ch: 0, dur: 5, bg: 'dark', vo: 'With HRConnect.AI, monthly payroll is approved and paid, without the spreadsheet.',
  html: A('fade', .1, 'left:64px;top:60px', brand(22, true)) +
    A('blur', .25, 'left:64px;top:150px', `<div class="pv-ey" style="font-size:15px;color:#E6CFD5;display:flex;align-items:center;gap:10px">${ico('pay', 30, W + '.14)', '#fff', 8)}Payroll</div>`) +
    A('blur', .45, 'left:64px;top:198px;white-space:nowrap', `<div class="pv-h" style="font-size:68px">Monthly payroll,</div>`) +
    A('blur', .7, 'left:64px;top:272px;white-space:nowrap', `<div class="pv-h" style="font-size:68px"><b class="pv-gt">approved and paid</b></div>`) +
    A('0,0,1.8,-14|0,0,1.1', 1.7, 'left:690px;top:286px', `<span class="pv-glow" data-k="stamp" style="display:inline-flex;align-items:center;gap:8px;background:#E5F6EF;color:#0F8A5F;border-radius:999px;padding:11px 18px;font-size:19px;font-weight:800;transform:rotate(-6deg)">${ico('check', 22, '#0F8A5F', '#fff', 11)}Paid</span>`) +
    A('up', 1.1, 'left:64px;top:364px;font-size:24px;color:rgba(255,255,255,.78)', 'without the spreadsheet.') });

/* 03 · Set up once */
const COMPONENTS = [['Base salary', 'Earning'], ['Housing allowance', 'Earning'], ['Performance bonus', 'Earning'], ['Benefits deduction', 'Deduction']];
S.push({ ch: 1, dur: 5, bg: 'soft', vo: 'Set up pay once: your country, your currency, your earnings and deductions.',
  html: caption('Set up once', 'Your pay rules, <b>set up once</b>', false) + wm(false) +
    A('up', .3, 'left:390px;top:58px;width:520px', `<div class="pv-card" style="padding:20px 24px">
      ${N('fade', .45, `<div style="font-size:17px;font-weight:700">Payroll setup wizard</div>`)}
      ${N('fade', .55, `<div style="margin-top:12px;display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:#6B6470">
        ${dot(1, 's0')}<span style="white-space:nowrap">Country</span><span style="flex:1;height:2px;background:#ECE4E7"></span>${dot(2, 's1')}<span data-k="l1" style="white-space:nowrap">Earnings &amp; deductions</span><span style="flex:1;height:2px;background:#ECE4E7"></span>${dot(3, 's2')}<span style="white-space:nowrap">Final pay</span></div>`)}
      <div style="margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
        ${N('up', .65, field('Country', 'United States'))}${N('up', .75, field('Currency', 'USD · $'))}
      </div>
      <div style="margin-top:6px">
        ${COMPONENTS.map(([n, t], j) => N('right', 1.3 + j * .3, `<div class="pv-li" style="padding:9px 0"><span style="flex:1;font-size:15px;font-weight:700">${n}</span><span class="pv-pill ${t === 'Earning' ? 'pv-ok' : ''}" style="${t === 'Earning' ? '' : 'background:#F6EEF0;color:#6C3845'}">${t}</span></div>`)).join('')}
      </div>
      ${N('fade', 2.6, `<div class="pv-glow" data-k="add" style="margin-top:6px;border:1.5px dashed #D9C8CC;border-radius:10px;padding:9px;text-align:center;font-size:13.5px;font-weight:700;color:#6C3845">+ Add component</div>`)}
    </div>`) +
    callout(3.1, 64, 318, 'Any earning or deduction') + callout(3.4, 104, 366, 'Leave and final pay rules too', 'plum') });

/* 04 · Create the run */
S.push({ ch: 1, dur: 5, bg: 'soft', vo: 'Pick the month, and every employee is calculated straight away.',
  html: caption('Create the run', 'Pick the month. <b>Everyone is calculated.</b>', false) + wm(false) +
    A('up', .3, 'left:390px;top:62px;width:520px', `<div class="pv-card" style="padding:22px 24px">
      ${N('fade', .45, `<div style="font-size:17px;font-weight:700">New payroll run</div>`)}
      <div style="margin-top:14px;display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end">
        ${N('up', .55, field('Payroll setup', 'US payroll · USD'))}${N('up', .65, field('Month', 'October 2026'))}
        ${N('up', .75, `<span class="pv-glow" data-k="btn" style="display:inline-block;background:#6C3845;color:#fff;border-radius:10px;padding:13px 16px;font-size:14px;font-weight:700;transition:transform .12s">Create run</span>`)}
      </div>
      ${N('fade', .9, `<div style="margin-top:18px;display:flex;justify-content:space-between;font-size:13px;font-weight:600;color:#6B6470"><span data-k="lbl">Ready to calculate</span><span data-k="cnt" style="color:#0F8A5F;font-variant-numeric:tabular-nums">0 of 48</span></div>
        <div style="margin-top:6px;height:8px;border-radius:999px;background:#ECE4E7;overflow:hidden"><span data-k="bar" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#B97A8A,#6C3845)"></span></div>`)}
      <div style="margin-top:16px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${[['Employees', 'k0'], ['Gross pay', 'k1'], ['Net pay', 'k2']].map(([l, k], i) => N('up', 1.0 + i * .1, `<div class="pv-kpi"><small>${l}</small><strong data-k="${k}">0</strong></div>`)).join('')}
      </div>
      ${N('fade', 1.2, `<div style="margin-top:14px;display:flex;align-items:center;gap:8px"><span class="pv-pill pv-glow" data-k="status" style="background:#F6EEF0;color:#6C3845">Status: Draft</span><span style="font-size:12.5px;color:#6B6470">Recalculate as often as you like</span></div>`)}
    </div>`) + CURSOR +
    callout(3.3, 64, 318, 'Calculated straight away') + callout(3.6, 104, 366, 'Recalculate any time', 'plum') });

/* 05 · Everything in one run */
const FLOWS = [['wallet', 'Loan installment', '−$450', 'CN', 'Chris Nguyen', 'Loan installment deducted', '$6,150'],
  ['receipt', 'Approved expense', '+$86.40', 'JL', 'Jordan Lee', 'Expense claim reimbursed', '$5,286'],
  ['cash', 'Cash advance', '−$300', 'MB', 'Michael Brooks', 'Cash advance recovered', '$4,900'],
  ['exit', 'Final settlement', '1 leaver', 'RP', 'Ryan Patel', 'Final settlement · last day Oct 31', '$7,340']];
const ROW_Y = i => 176 + i * 57, CHIP_Y = i => 300 + i * 56;
S.push({ ch: 1, dur: 6, bg: 'dark', vo: 'Loan installments, approved expenses, advances and final settlements flow in on their own.',
  html: caption('Loans · expenses · final pay', 'Everything due, <b>in one run</b>', true) + wm(true) +
    A('fade', .2, 'left:0;top:0;width:960px;height:540px', `<svg width="960" height="540" style="display:block">
      ${FLOWS.map((_, i) => `<path data-k="p${i}" d="M356 ${CHIP_Y(i)} C 450 ${CHIP_Y(i)}, 430 ${ROW_Y(i)}, 520 ${ROW_Y(i)}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2" stroke-dasharray="6 6" style="opacity:0"/>`).join('')}
      ${FLOWS.map((_, i) => `<circle data-k="d${i}" r="5" fill="#F2B8C9" style="filter:drop-shadow(0 0 6px #F2B8C9)" opacity="0"/>`).join('')}
    </svg>`) +
    FLOWS.map(([k, t, v], i) => A('left', .55 + i * .2, `left:56px;top:${CHIP_Y(i) - 22}px;width:300px`, `<div class="pv-glow" data-k="c${i}" style="display:flex;align-items:center;gap:10px;background:${W}.1);border:1px solid ${W}.22);border-radius:14px;padding:8px 12px;backdrop-filter:blur(4px)">${ico(k, 28, '#fff', '#6C3845', 8)}<span style="flex:1;font-size:14px;font-weight:700">${t}</span><span style="font-size:13.5px;font-weight:700;color:#E6CFD5">${v}</span></div>`)).join('') +
    A('up', .35, 'left:520px;top:92px;width:390px', `<div class="pv-card" style="padding:18px 22px">
      ${N('fade', .5, `<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px"><div style="font-size:16px;font-weight:700">October run</div><span class="pv-pill" style="background:#F6EEF0;color:#6C3845">Auto-included</span></div>`)}
      ${FLOWS.map(([, , , av, n, d, v], i) => N('right', 1.35 + i * .55, `<div class="pv-glow" data-k="r${i}" style="border-radius:10px">${li(av, n, d, `<div style="font-size:15px;font-weight:700">${v}</div>`)}</div>`)).join('')}
      ${N('up', 3.9, `<div style="margin-top:8px;display:flex;justify-content:space-between;font-size:13px;font-weight:700;border-top:1px solid #ECE4E7;padding-top:10px"><span style="color:#6B6470">Nothing added by hand</span><span style="color:#0F8A5F">4 items included ✓</span></div>`)}
    </div>`) });

/* 06 · Review and adjust */
S.push({ ch: 1, dur: 5, bg: 'soft', vo: 'New joiners are pro-rated. Add a bonus, recalculate, and see exactly what changed.',
  html: caption('Review and adjust', 'Recalculate. <b>See exactly what changed.</b>', false) + wm(false) +
    A('up', .3, 'left:390px;top:62px;width:520px', `<div class="pv-card" style="padding:22px 24px">
      ${N('fade', .45, `<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:17px;font-weight:700">Payroll run · October 2026</div><span class="pv-glow" data-k="recalc" style="display:inline-flex;align-items:center;gap:6px;border:1.5px solid #6C3845;color:#6C3845;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700"><span data-k="spin" style="display:inline-grid">${ico('refresh', 18, 'transparent', '#6C3845', 4)}</span>Recalculate</span></div>`)}
      <div style="margin-top:6px">
        ${N('right', .6, li('AM', 'Ashley Martinez', 'Joined Oct 12 · paid for 20 of 31 days', `<div style="font-size:15px;font-weight:700">$3,980</div><span class="pv-pill pv-glow" data-k="pr" style="background:#F6EEF0;color:#6C3845;opacity:0">Pro-rated</span>`))}
        ${N('right', .75, li('DK', 'David Kim', '<span data-k="ddesc">Sales · base salary</span>', `<div data-k="damt" style="font-size:15px;font-weight:700;font-variant-numeric:tabular-nums">$7,250</div><span class="pv-pill pv-pend pv-glow" data-k="dp" style="opacity:0">+$1,200</span>`))}
        ${N('right', .9, li('SM', 'Sarah Mitchell', 'Finance · base salary + bonus', '<div style="font-size:15px;font-weight:700">$9,200</div>'))}
      </div>
      ${N('up', 3.0, `<div class="pv-glow" data-k="diff" style="margin-top:12px;background:#FFF8EC;border:1px solid #F3DDB5;border-radius:12px;padding:12px 14px">
        <div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9A5B00">What changed since last calculation</div>
        <div style="margin-top:4px;font-size:15px;font-weight:700;color:#1B1620">1 employee updated · Net pay +$1,200</div></div>`)}
    </div>`) +
    callout(1.3, 64, 318, 'New joiners pro-rated automatically') + callout(3.3, 104, 366, 'See the change before submitting', 'plum') });

/* 07 · Approval flow */
const STEPS = ['Open', 'Pending approval', 'Approved', 'Paid'];
S.push({ ch: 1, dur: 6, bg: 'soft', vo: 'Then it goes for approval. Nothing is paid until someone signs it off.',
  html: caption('Approval flow', 'Nothing is paid <b>until it\'s approved</b>', false) + wm(false) +
    A('fade', .3, 'left:390px;top:72px;width:520px', `<div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#1B1620">
      ${STEPS.map((t, i) => `${i ? `<span style="flex:1;height:2px;background:#ECE4E7;position:relative"><span data-k="ln${i - 1}" style="position:absolute;inset:0;background:#0F8A5F;transform-origin:left;transform:scaleX(0)"></span></span>` : ''}<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap">${dot(i + 1, 'a' + i)}${t}</span>`).join('')}
    </div>`) +
    A('up', .45, 'left:390px;top:120px;width:520px', `<div class="pv-card" style="padding:22px 24px">
      ${N('fade', .6, `<div style="font-size:13px;color:#6B6470;font-weight:600">Approve payroll run</div><div style="margin-top:2px;font-size:20px;font-weight:800;letter-spacing:-.02em">October 2026 · US payroll</div>`)}
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${[['Employees', '48'], ['Gross pay', '$398,400'], ['Net pay', '$301,250']].map(([l, v], i) => N('up', .7 + i * .1, `<div class="pv-kpi"><small>${l}</small><strong>${v}</strong></div>`)).join('')}
      </div>
      ${N('up', 1.0, `<div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <span class="pv-glow" data-k="ok" style="text-align:center;background:#6C3845;color:#fff;border-radius:999px;padding:12px;font-size:15px;font-weight:700;transition:background .3s,transform .12s">Approve</span>
        <span style="text-align:center;background:#fff;border:1.5px solid #ECE4E7;color:#1B1620;border-radius:999px;padding:12px;font-size:15px;font-weight:700">Reject with reason</span></div>`)}
      ${N('fade', 3.0, `<div style="margin-top:14px;display:flex;align-items:center;gap:8px;font-size:13px;color:#6B6470">${ico('shield', 22, '#E5F6EF', '#0F8A5F', 6)}Approved by Emily Carter · Oct 30, 4:12 PM</div>`)}
    </div>`) + CURSOR +
    callout(3.6, 64, 318, 'Rejections need a reason') + callout(3.9, 104, 366, 'Full history of who approved', 'plum') });

/* 08 · Pay and issue payslips */
const SLIP = [['Base salary', '$8,000'], ['Bonus', '$2,600'], ['Benefits', '−$420'], ['Other deductions', '−$980']];
const DONE = ['48 payslips issued', 'Loan balances updated', 'Expenses marked reimbursed', 'Final settlement closed'];
S.push({ ch: 2, dur: 6, bg: 'dark', vo: 'Export the bank file, mark it paid, and every employee gets their payslip.',
  html: caption('Pay and issue payslips', 'Bank file out. <b>Payslips in.</b>', true) + wm(true) +
    A('up', .45, 'left:56px;top:300px;width:300px', `<div class="pv-card" style="padding:16px 18px">
      <div style="display:flex;align-items:center;gap:10px">${ico('sheet', 36, '#E5F6EF', '#0F8A5F', 9)}<div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:700">Bank_advice_Oct_2026</div><div style="font-size:12px;color:#6B6470">48 employees · $301,250</div></div></div>
      <div style="margin-top:12px;display:flex;gap:8px"><span class="pv-pill" style="background:#F6EEF0;color:#6C3845;font-size:12.5px;padding:6px 12px">CSV</span><span class="pv-pill pv-glow" data-k="xl" style="background:#6C3845;color:#fff;font-size:12.5px;padding:6px 12px">XLSX ↓</span></div>
    </div>`) +
    A('right', .7, 'left:660px;top:150px;width:250px', `<div class="pv-card" style="padding:16px 18px">
      <div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:14px;font-weight:700">October run</span><span class="pv-pill pv-glow" data-k="st" style="background:#F6EEF0;color:#6C3845">Approved</span></div>
      <div style="margin-top:10px;font-size:12.5px;color:#6B6470;display:grid;gap:6px">
        ${DONE.map((t, i) => `<div data-k="c${i}" style="display:flex;align-items:center;gap:6px;opacity:.25;transition:opacity .3s">${ico('check', 18, '#E5F6EF', '#0F8A5F', 9)}${t}</div>`).join('')}
      </div></div>`) +
    A('0,560|0,40', 2.4, 'left:400px;top:44px', `<div style="width:220px;height:496px;border-radius:34px;background:#111;padding:10px;box-shadow:0 30px 60px rgba(0,0,0,.5),0 0 0 2px rgba(255,255,255,.08)">
      <div style="height:100%;border-radius:26px;background:#FBF8F9;color:#1B1620;padding:20px 16px;overflow:hidden">
        <div class="pv-ey" style="font-size:11px;color:#6C3845">Payslip</div>
        <div style="margin-top:4px;font-size:17px;font-weight:800">October 2026</div>
        <div style="font-size:12px;color:#6B6470">Sarah Mitchell · Finance</div>
        <div style="margin-top:14px;font-size:12.5px;display:grid;gap:7px">
          ${SLIP.map(([a, b]) => `<div style="display:flex;justify-content:space-between"><span style="color:#6B6470">${a}</span><span style="font-weight:700">${b}</span></div>`).join('')}
        </div>
        <div style="margin-top:12px;border-top:1px dashed #D9C8CC;padding-top:12px;display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:12.5px;font-weight:700">Net pay</span><span data-k="net" style="font-size:22px;font-weight:800;color:#6C3845;font-variant-numeric:tabular-nums">$0</span></div>
        <div class="pv-shine" style="margin-top:16px;text-align:center;background:#6C3845;color:#fff;border-radius:999px;padding:9px;font-size:12.5px;font-weight:700">Download PDF</div>
      </div></div>`) +
    A('pop', 3.9, 'left:660px;top:420px', `<div class="pv-callout" style="background:#fff;color:#2E1820">You pay through your own bank</div>`) });

/* 09 · Any currency, full history */
const SETUPS = [['🇺🇸', 'US payroll', 'USD · 48 people'], ['🇬🇧', 'UK payroll', 'GBP · 22 people'], ['🇦🇪', 'UAE payroll', 'AED · 15 people']];
const BARS = [44, 48, 46, 54, 57, 64], MONTHS = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
S.push({ ch: 2, dur: 5, bg: 'soft', vo: 'Run separate payrolls for each country or currency, with a full history of who approved what.',
  html: caption('Accurate in every currency', 'One payroll per <b>country or entity</b>', false) + wm(false) +
    A('up', .3, 'left:390px;top:62px;width:520px', `<div class="pv-card" style="padding:22px 24px">
      ${N('fade', .45, `<div style="font-size:17px;font-weight:700">Payroll setups</div>`)}
      <div style="margin-top:12px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${SETUPS.map(([f, n, d], i) => N('flip', .6 + i * .2, `<div class="pv-kpi" style="padding:12px"><div style="font-size:22px;line-height:1">${f}</div><div style="margin-top:6px;font-size:14.5px;font-weight:800">${n}</div><small>${d}</small></div>`)).join('')}
      </div>
      ${N('fade', 1.3, `<div style="margin-top:16px;display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:13px;font-weight:700">Payroll cost · last 6 months</span><span style="font-size:12px;color:#6B6470">USD</span></div>
        <div style="margin-top:8px;height:84px;display:flex;align-items:flex-end;gap:10px">
          ${BARS.map((h, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"><span data-k="b${i}" class="${i === 5 ? 'pv-glow' : ''}" style="display:block;width:100%;height:0;border-radius:6px 6px 2px 2px;background:${i === 5 ? '#6C3845' : '#D9C8CC'}"></span><span style="font-size:11px;color:#6B6470">${MONTHS[i]}</span></div>`).join('')}
        </div>`)}
      ${N('up', 2.5, li('EC', 'September 2026 · Paid', 'Approved by Emily Carter · full history kept', '<span class="pv-pill pv-ok">Paid</span>'), 'margin-top:8px')}
    </div>`) +
    callout(2.8, 56, 300, 'Stored in cents and pence') + callout(3.1, 96, 350, 'No rounding drift in totals', 'plum') });

/* 10 · Book a demo */
S.push({ ch: 3, dur: 7, bg: 'soft', vo: 'See your own payroll run in HRConnect.AI. Book a 30-minute demo.',
  html: wm(false) +
    A('left', .1, 'left:56px;top:96px', `<div class="pv-ey" style="font-size:13px;color:#6C3845">Book a demo</div>`) +
    A('left', .25, 'left:56px;top:124px;width:410px;--hl:#6C3845', `<div class="pv-h" style="font-size:44px;color:#1B1620">See your payroll run with <b>your own team's data</b></div>`) +
    A('left', .45, 'left:56px;top:290px;width:390px;font-size:18px;line-height:1.45;color:#6B6470', 'In 30 minutes, we\'ll set up a payroll run the way your company pays.') +
    A('up', .4, 'left:500px;top:80px;width:410px', `<div class="pv-card" style="padding:22px">
      <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:17px;font-weight:700">30-minute demo</div><span style="font-size:13px;color:#6B6470">December</span></div>
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(5,1fr);gap:6px;text-align:center;font-size:12px;color:#6B6470">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => `<span>${d}</span>`).join('')}
        ${Array.from({ length: 10 }, (_, i) => `<span class="pv-glow" data-k="c${i}" style="padding:9px 0;border-radius:9px;font-size:14px;font-weight:600;background:#FBF8F9;color:#1B1620;transition:background .25s,color .25s">${i + 1}</span>`).join('')}
      </div>
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${['10:00', '11:30', '14:00'].map((t, i) => `<span class="pv-glow" data-k="t${i}" style="text-align:center;padding:9px 0;border-radius:9px;font-size:14px;font-weight:700;border:1.5px solid #ECE4E7;color:#1B1620;transition:border-color .25s,color .25s">${t}</span>`).join('')}</div>
      <div class="pv-glow" data-k="confirm" style="margin-top:16px;text-align:center;background:#6C3845;color:#fff;border-radius:999px;padding:12px;font-size:15px;font-weight:700;transition:background .3s">Confirm demo</div>
    </div>`) });

/* 11 · End card */
S.push({ ch: 3, dur: 6, bg: 'dark', hold: true, vo: 'HRConnect.AI Payroll. Approved and paid.',
  html: A('0,0,.7', .15, 'left:0;width:960px;top:140px;text-align:center', `<span class="pv-glowf" data-k="logo" style="display:inline-block">${brand(52, true)}</span>`) +
    A('blur', .6, 'left:0;width:960px;top:234px;text-align:center', `<div class="pv-h" style="font-size:32px;color:#fff">Payroll, <span class="pv-gt" style="color:#E6CFD5">approved and paid.</span></div>`) +
    A('blur', .85, 'left:0;width:960px;top:282px;text-align:center;font-size:18px;color:rgba(255,255,255,.72)', 'Part of the AI-powered HR app that connects everything') +
    A('up', 1.2, 'left:0;width:960px;top:326px;text-align:center', `<span class="pv-shine pv-glow" data-k="cta" style="display:inline-flex;align-items:center;gap:10px;background:#fff;color:#4A2530;border-radius:999px;padding:15px 28px;font-size:20px;font-weight:800">Book a 30-minute demo ${ico('arrow', 22, 'transparent', '#4A2530', 0)}</span>`) +
    A('fade', 1.6, 'left:0;width:960px;top:408px;text-align:center;font-size:19px;font-weight:600;color:rgba(255,255,255,.75)', 'hrconnect.ai/product/payroll') +
    A('fade', 2.1, 'left:0;width:960px;top:104px;text-align:center;font-size:14px;font-weight:500;letter-spacing:.02em;color:rgba(255,255,255,.7)', '<a class="pv-link" href="https://consultifyglobal.com/" target="_blank" rel="noopener" tabindex="-1">Consultify Global LLC.</a> presents') });

/* ---------- Per-scene effects (driven by local time lt) ---------- */
const FX = [
  null,
  (lt, k) => { k.stamp.style.setProperty('--g', pulse(lt, 2.1, 1)); }, // promise
  (lt, k) => { // setup: step 1 done, step 2 active, components land
    setDot(k.s0, lt >= .95 ? 'done' : 'on'); setDot(k.s1, lt >= .95 ? 'on' : ''); setDot(k.s2, '');
    k.l1.style.color = lt >= .95 ? '#1B1620' : '';
    k.add.style.setProperty('--g', lt > 2.8 ? .45 + .4 * Math.sin((lt - 2.8) * 4) : 0);
  },
  (lt, k, root, s) => { // create run: click, calculate, count up
    cursorTo(k, root, s, k.btn, lt, .7, 1.4, 1.5);
    k.btn.style.setProperty('--g', pulse(lt, 1.5, .8));
    const p = eIO(prog(lt, 1.7, 3.0));
    k.bar.style.width = p * 100 + '%';
    k.cnt.textContent = `${Math.round(48 * p)} of 48`;
    k.lbl.textContent = p >= 1 ? 'All employees calculated' : lt >= 1.6 ? 'Calculating employees…' : 'Ready to calculate';
    k.k0.textContent = Math.round(48 * p); k.k1.textContent = money(398400 * p); k.k2.textContent = money(301250 * p);
    const open = p >= 1;
    k.status.textContent = open ? 'Status: Open' : 'Status: Draft';
    k.status.style.background = open ? '#E5F6EF' : '#F6EEF0'; k.status.style.color = open ? '#0F8A5F' : '#6C3845';
    k.status.style.setProperty('--g', pulse(lt, 3.0, .9));
  },
  (lt, k) => { // included: each source flows into its row
    FLOWS.forEach((_, i) => {
      const a = 1.0 + i * .55, draw = eOut(prog(lt, a, a + .5)), path = k['p' + i], len = path.getTotalLength();
      // draws as a solid line, then settles into the dotted connector
      path.style.opacity = draw > 0 ? 1 : 0;
      path.style.strokeDasharray = draw >= 1 ? '6 6' : `${len * draw} ${len}`;
      const d = k['d' + i], pt = path.getPointAtLength(len * draw);
      d.setAttribute('cx', pt.x); d.setAttribute('cy', pt.y); d.setAttribute('opacity', draw > 0 && draw < 1 ? 1 : 0);
      k['c' + i].style.setProperty('--g', pulse(lt, a - .1, .8));
      k['r' + i].style.setProperty('--g', pulse(lt, a + .45, .9));
    });
  },
  (lt, k) => { // review: pro-rate tag, commission added, recalculate, diff
    k.pr.style.opacity = lt >= 1.2 ? 1 : 0; k.pr.style.setProperty('--g', pulse(lt, 1.2, .8));
    k.ddesc.textContent = lt >= 1.7 ? 'Sales · commission one-off added' : 'Sales · base salary';
    const r = prog(lt, 2.0, 2.8);
    k.spin.style.transform = `rotate(${eIO(r) * 360}deg)`;
    k.recalc.style.setProperty('--g', pulse(lt, 1.9, 1.0));
    k.damt.textContent = money(7250 + 1200 * eOut(prog(lt, 2.2, 2.8)));
    k.dp.style.opacity = lt >= 2.8 ? 1 : 0; k.dp.style.setProperty('--g', pulse(lt, 2.8, .8));
    k.diff.style.setProperty('--g', pulse(lt, 3.3, 1));
  },
  (lt, k, root, s) => { // approval: submitted, approver clicks Approve
    const sub = lt >= 1.0, ok = lt >= 2.55;
    setDot(k.a0, 'done'); setDot(k.a1, ok ? 'done' : sub ? 'on' : ''); setDot(k.a2, ok ? 'done' : ''); setDot(k.a3, ok ? 'on' : '');
    k.ln0.style.transform = `scaleX(${eOut(prog(lt, .5, 1.0))})`;
    k.ln1.style.transform = `scaleX(${eOut(prog(lt, 2.55, 2.95))})`;
    k.ln2.style.transform = 'scaleX(0)';
    cursorTo(k, root, s, k.ok, lt, 1.3, 2.25, 2.45);
    k.ok.textContent = ok ? '✓ Approved' : 'Approve';
    k.ok.style.background = ok ? '#0F8A5F' : '#6C3845';
    k.ok.style.setProperty('--g', pulse(lt, 2.55, 1));
  },
  (lt, k) => { // pay: download, mark paid, payslip
    const dl = lt >= 1.3;
    k.xl.textContent = dl ? 'Downloaded ✓' : 'XLSX ↓'; k.xl.style.background = dl ? '#0F8A5F' : '#6C3845';
    k.xl.style.setProperty('--g', pulse(lt, 1.1, .9));
    const paid = lt >= 1.9;
    k.st.textContent = paid ? 'Paid' : 'Approved';
    k.st.style.background = paid ? '#E5F6EF' : '#F6EEF0'; k.st.style.color = paid ? '#0F8A5F' : '#6C3845';
    k.st.style.setProperty('--g', pulse(lt, 1.9, .9));
    DONE.forEach((_, i) => { k['c' + i].style.opacity = lt >= 2.1 + i * .25 ? 1 : .25; });
    k.net.textContent = money(9200 * eOut(prog(lt, 2.9, 3.6)));
  },
  (lt, k) => { // currency: bars grow
    BARS.forEach((h, i) => { k['b' + i].style.height = h * eOut(prog(lt, 1.45 + i * .12, 2.05 + i * .12)) + 'px'; });
    k.b5.style.setProperty('--g', pulse(lt, 2.2, 1));
  },
  (lt, k) => { // demo
    const day = lt >= 1.7, time = lt >= 2.5, booked = lt >= 3.35;
    k.c7.style.background = day ? '#6C3845' : '#FBF8F9'; k.c7.style.color = day ? '#fff' : '#1B1620'; k.c7.style.setProperty('--g', pulse(lt, 1.7, .8));
    k.t1.style.borderColor = time ? '#6C3845' : '#ECE4E7'; k.t1.style.color = time ? '#6C3845' : '#1B1620'; k.t1.style.setProperty('--g', pulse(lt, 2.5, .8));
    k.confirm.style.transform = lt > 3.1 && lt < 3.35 ? 'scale(.96)' : 'scale(1)';
    k.confirm.style.background = booked ? '#0F8A5F' : '#6C3845';
    k.confirm.textContent = booked ? 'Demo booked ✓' : 'Confirm demo';
    k.confirm.style.setProperty('--g', booked ? Math.max(pulse(lt, 3.35, 1), .35) : 0);
  },
  (lt, k) => { // end card
    k.logo.style.setProperty('--g', .5 + .5 * Math.sin(lt * 2.2));
    k.cta.style.setProperty('--g', lt > 1.8 ? .45 + .4 * Math.sin((lt - 1.8) * 3) : 0);
  }
];

/* ---------- Player (same as promo-video.js) ---------- */
let t0 = 0;
S.forEach(s => { s.start = t0; t0 += s.dur; s.end = t0; });
const TOTAL = t0;
const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  cc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 10.5a2.5 2.5 0 1 0 0 3M17 10.5a2.5 2.5 0 1 0 0 3"/></svg>',
  fs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>'
};

function init(root) {
  const demoHref = root.dataset.demoHref || '/book-a-demo/';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.tabIndex = 0;
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'HRConnect.AI Payroll in 60 seconds, video');
  root.innerHTML = `
    <div class="pv-stage" aria-hidden="true">
      ${['dark', 'soft', 'paper', 'white'].map(b => `<div class="pv-bg ${b}">${b === 'dark' || b === 'soft' ? '<span class="pv-orb" style="left:-120px;top:240px;width:420px;height:420px"></span><span class="pv-orb" style="left:620px;top:-160px;width:460px;height:460px;animation-delay:-6s"></span>' : ''}</div>`).join('')}
      ${S.map(s => `<div class="pv-scene">${s.html}</div>`).join('')}
      <div class="pv-grain"></div>
      <div class="pv-cc"></div>
    </div>
    <div class="pv-ui">
      <button class="pv-big" type="button" aria-label="Play video">${ICON.play}</button>
      <div class="pv-end"><button type="button" data-replay>${ICON.replay.replace('<svg', '<svg width="18" height="18"')}Watch again</button><a href="${demoHref}">Book a demo</a></div>
      <div class="pv-bar">
        <button class="pv-btn" type="button" data-pp aria-label="Play">${ICON.play}</button>
        <span class="pv-time">0:00 / ${fmt(TOTAL)}</span>
        <div class="pv-track">
          <div class="pv-segs">${CHAPTERS.map((c, ci) => { const d = S.filter(s => s.ch === ci).reduce((a, s) => a + s.dur, 0); return `<span class="pv-seg" style="flex:${d}" title="${c}"><i></i></span>`; }).join('')}</div>
          <input class="pv-range" type="range" min="0" max="${TOTAL}" step="0.1" value="0" aria-label="Seek">
          <span class="pv-focus"></span>
        </div>
        <button class="pv-btn" type="button" data-cc aria-label="Captions" aria-pressed="false">${ICON.cc}</button>
        <button class="pv-btn" type="button" data-fs aria-label="Full screen">${ICON.fs}</button>
      </div>
    </div>`;

  const stage = root.querySelector('.pv-stage');
  const bgs = Object.fromEntries([...stage.querySelectorAll('.pv-bg')].map(b => [b.classList[1], b]));
  const scenes = [...stage.querySelectorAll('.pv-scene')].map((el, i) => {
    const els = [...el.querySelectorAll('.pv-a')].map((e, j) => {
      const pre = PRE[e.dataset.a] || {};
      return { el: e, d: +e.dataset.d, od: Math.min(j * .03, .2), i: vec(pre.i, e.dataset.in), o: vec(pre.o, e.dataset.out || (e.dataset.in ? '0,0' : '')), b: pre.b || 0 };
    });
    const k = {}; el.querySelectorAll('[data-k]').forEach(n => k[n.dataset.k] = n);
    return { el, els, k, s: S[i] };
  });
  const cc = stage.querySelector('.pv-cc'), big = root.querySelector('.pv-big'), pp = root.querySelector('[data-pp]'),
        range = root.querySelector('.pv-range'), time = root.querySelector('.pv-time'), fills = [...root.querySelectorAll('.pv-seg i')];
  let scale = 1, t = 0, playing = false, last = 0, raf = 0, cur = -1, userPaused = false, started = false;

  const layout = () => {
    const w = root.clientWidth, h = root.clientHeight;
    scale = Math.min(w / 960, h / 540);
    root.style.setProperty('--pv-s', scale);
    root.style.setProperty('--pv-x', (w - 960 * scale) / 2 + 'px');
    root.style.setProperty('--pv-y', (h - 540 * scale) / 2 + 'px');
    render(t);
  };

  function apply(e, lt, dur, hold) {
    const pin = eOut(clamp((lt - e.d) / IN));
    const pout = hold ? 0 : eIn(clamp((lt - (dur - OUT - GAP - e.od)) / OUT));
    const k = 1 - pin, I = e.i, O = e.o;
    const s = (1 + (I[2] - 1) * k) * (1 + (O[2] - 1) * pout);
    e.el.style.transform = `perspective(900px) translate(${I[0] * k + O[0] * pout}px,${I[1] * k + O[1] * pout}px) scale(${s}) rotate(${I[3] * k + O[3] * pout}deg) rotateX(${I[4] * k + O[4] * pout}deg)`;
    e.el.style.opacity = pin * (1 - pout);
    if (e.b) e.el.style.filter = `blur(${(k + pout) * e.b}px)`;
  }

  function render(time_) {
    const tt = clamp(time_, 0, TOTAL - .001);
    let i = S.findIndex(s => tt < s.end); if (i < 0) i = S.length - 1;
    const sc = scenes[i], s = sc.s, lt = tt - s.start;
    if (i !== cur) { scenes.forEach((x, j) => x.el.classList.toggle('on', j === i)); cur = i; cc.textContent = s.vo; }
    // background crossfade
    const prev = i > 0 ? S[i - 1].bg : s.bg, mix = eIO(prog(lt, 0, .45));
    for (const [name, el] of Object.entries(bgs)) el.style.opacity = name === s.bg ? (prev === s.bg ? 1 : mix) : name === prev ? 1 - mix : 0;
    for (const e of sc.els) apply(e, lt, s.dur, s.hold);
    if (FX[i]) FX[i](lt, sc.k, stage, scale);
    // UI
    const shown = time_;
    time.textContent = `${fmt(shown)} / ${fmt(TOTAL)}`;
    if (document.activeElement !== range) range.value = shown;
    let acc = 0;
    CHAPTERS.forEach((_, ci) => {
      const d = S.filter(x => x.ch === ci).reduce((a, x) => a + x.dur, 0);
      fills[ci].style.width = clamp((shown - acc) / d) * 100 + '%'; acc += d;
    });
    root.dispatchEvent(new CustomEvent('pv:time', { detail: { t: shown, chapter: s.ch } }));
  }

  function loop(now) {
    if (!playing) return;
    t += Math.min((now - last) / 1000, .1); last = now;
    if (t >= TOTAL) { t = TOTAL; render(t); setState('ended'); return; }
    render(t);
    raf = requestAnimationFrame(loop);
  }
  function setState(st) {
    playing = st === 'playing';
    root.classList.toggle('playing', playing);
    root.classList.toggle('paused', st === 'paused');
    root.classList.toggle('ended', st === 'ended');
    pp.innerHTML = playing ? ICON.pause : ICON.play;
    pp.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    big.setAttribute('aria-label', st === 'ended' ? 'Replay video' : 'Play video');
    if (playing) { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
  }
  const play = () => { if (t >= TOTAL) t = 0; started = true; setState('playing'); };
  const pause = () => setState(started ? 'paused' : 'idle');
  const toggle = () => { if (playing) { userPaused = true; pause(); } else { userPaused = false; play(); } };
  const seek = v => { t = clamp(v, 0, TOTAL); started = true; if (!playing) setState(t >= TOTAL ? 'ended' : 'paused'); render(t); };

  big.addEventListener('click', () => { userPaused = false; play(); });
  pp.addEventListener('click', toggle);
  root.querySelector('[data-replay]').addEventListener('click', () => { t = 0; userPaused = false; play(); });
  range.addEventListener('input', () => seek(+range.value));
  root.querySelector('[data-cc]').addEventListener('click', e => {
    const on = root.classList.toggle('cc-on'); e.currentTarget.setAttribute('aria-pressed', on);
  });
  root.querySelector('[data-fs]').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen?.();
  });
  // Links inside the video (the end card's company link) open without toggling play
  stage.addEventListener('click', e => { if (!e.target.closest('a')) toggle(); });
  root.addEventListener('keydown', e => {
    if (e.target.closest('a')) return;
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowRight' && e.target !== range) seek(t + 5);
    else if (e.key === 'ArrowLeft' && e.target !== range) seek(t - 5);
    else if (e.key === 'c') root.querySelector('[data-cc]').click();
    else if (e.key === 'f') root.querySelector('[data-fs]').click();
  });

  new ResizeObserver(layout).observe(root);
  // Autoplay (muted video convention) when half visible, unless the viewer prefers less motion or paused it
  if (!reduced && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting && en.intersectionRatio >= .5) { if (!userPaused && !playing && t < TOTAL) play(); }
      else if (playing) pause();
    }, { threshold: [0, .5] }).observe(root);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });

  // Poster: show the promise scene fully built until the video starts
  t = 0; render(S[1].start + 3); time.textContent = `0:00 / ${fmt(TOTAL)}`; range.value = 0; fills.forEach(f => f.style.width = 0);
  setState('idle');

  return {
    play: () => { userPaused = false; play(); },
    pause: () => { userPaused = true; pause(); },
    seek, get time() { return t; }, duration: TOTAL,
    chapters: CHAPTERS.map((c, ci) => ({ title: c, start: S.find(s => s.ch === ci).start }))
  };
}

window.HRCPayrollVideo = { init, scenes: S, chapters: CHAPTERS };
function chapters(el) {
  const box = el.parentElement && el.parentElement.querySelector('.pv-chapters');
  if (!box) return;
  box.innerHTML = el.pv.chapters.map((c, i) => `<button type="button" data-i="${i}">${c.title} <small>${fmt(c.start)}</small></button>`).join('');
  const btns = [...box.children];
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; el.pv.seek(el.pv.chapters[+b.dataset.i].start); el.pv.play(); });
  el.addEventListener('pv:time', e => btns.forEach((b, i) => b.setAttribute('aria-current', i === e.detail.chapter)));
}
document.querySelectorAll('.pv[data-auto]').forEach(el => { el.pv = init(el); chapters(el); });
})();
