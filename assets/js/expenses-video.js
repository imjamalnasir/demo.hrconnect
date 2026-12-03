/* HRConnect.AI Expenses & Advances promo video (60 seconds, 11 scenes), from research/expenses-video-storyboard.html.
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

Object.assign(P, {
  spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 3v4M17 5h4"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'
});
const cents = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/* A paper receipt; w is its width in px */
const rcpt = (w, merchant, date, lines, total, rot = 0, extra = '') => `<div style="width:${w}px;background:#FFFDF7;color:#333;padding:${w * .1}px ${w * .09}px;font:${(w * .062).toFixed(1)}px/1.6 ui-monospace,Menlo,monospace;white-space:nowrap;transform:rotate(${rot}deg);box-shadow:0 10px 24px rgba(0,0,0,.18);${extra}">
  <div style="text-align:center;font-weight:700">${merchant}</div><div style="text-align:center">${date}</div>
  <div style="border-top:1px dashed #bbb;margin:6px 0"></div>${lines.map(l => `<div>${l}</div>`).join('')}
  <div style="border-top:1px dashed #bbb;margin:6px 0"></div><div style="font-weight:700">TOTAL ..... ${total}</div></div>`;
const GRILL = (w, rot, extra) => rcpt(w, 'UNION STREET GRILL', 'Nov 8', ['2x Lunch ..... 72.00', 'Drinks ....... 14.40'], '86.40', rot, extra);
const confPill = (n, k) => `<span data-k="${k}" class="pv-pill ${n >= 95 ? 'pv-ok' : 'pv-pend'} pv-glow" style="font-size:11px;padding:3px 8px;opacity:0">${n}%</span>`;

/* Cursor that visits several targets in turn: steps = [[el, glideStart, glideEnd, clickAt], ...] */
function cursorPath(k, root, s, lt, steps) {
  const st = root.getBoundingClientRect();
  const at = el => { const r = el.getBoundingClientRect(); return [(r.left + r.width * .55 - st.left) / s, (r.top + r.height * .6 - st.top) / s]; };
  let from = [880, 500], pos = from, click = -1;
  for (const [el, a, b, c] of steps) {
    if (lt < a) break;
    const to = at(el), m = eIO(prog(lt, a, b));
    pos = [from[0] + (to[0] - from[0]) * m, from[1] + (to[1] - from[1]) * m];
    from = to; click = c;
  }
  const pressing = steps.find(([, , , c]) => lt > c - .1 && lt < c + .15);
  k.cursor.style.transform = `translate(${pos[0]}px,${pos[1]}px) scale(${pressing ? .85 : 1})`;
  steps.forEach(([el, , , c]) => { el.style.transform = lt > c - .1 && lt < c + .15 ? 'scale(.96)' : ''; });
  const rr = click < 0 ? 0 : prog(lt, click, click + .6);
  k.ripple.style.opacity = rr > 0 && rr < 1 ? 1 - rr : 0; k.ripple.style.transform = `scale(${.5 + rr * 1.6})`;
}

/* ---------- Scenes ---------- */
const CHAPTERS = ['Introduction', 'From photo to approval', 'Advances and payroll', 'Book a demo'];
const S = [];

/* 01 · Receipt chaos */
S.push({ ch: 0, dur: 4, bg: 'paper', vo: 'Receipts in pockets, claims in spreadsheets, and nobody\'s sure who still has the travel advance.',
  html: (() => {
    const wins = [
      ['sheet', 'Expenses_Q4_FINAL.xlsx', 50, 56, -5, '#0F8A5F', '6', '-340,-40,1,-14|255,130,.25,10'],
      ['mail', 'Re: where\'s the receipt for the client lunch?', 470, 36, 4, '#3B6FB6', '11', '340,-70,1,14|-175,150,.25,-10'],
      ['sheet', 'Advances_who_owes_what.xlsx', 90, 276, 3, '#0F8A5F', '!', '-360,70,1,10|215,-80,.25,-8']];
    return wins.map(([k, t, x, y, r, c, n, mv], i) => A(mv, .05 + i * .15, `left:${x}px;top:${y}px;width:370px`,
      `<div class="pv-card" style="transform:rotate(${r}deg);border-radius:12px">
        <span class="pv-badge">${n}</span>
        <div style="display:flex;align-items:center;gap:8px;padding:10px 12px;background:#F4F1F2;border-bottom:1px solid #E5DFE1;border-radius:12px 12px 0 0;font-size:13px;font-weight:600;white-space:nowrap">${ico(k, 22, c, '#fff', 6)}${t}</div>
        <div style="padding:12px;display:grid;gap:7px">${[90, 70, 82, 55].map(w => `<span style="display:block;height:9px;width:${w}%;background:#ECE6E8;border-radius:4px"></span>`).join('')}</div>
      </div>`)).join('') +
      A('80,-260,1,40|-40,60,.4,-20', .5, 'left:560px;top:230px', rcpt(120, 'CITY TAXI', 'Nov 3', ['Fare ........ 31.00'], '31.00', 12)) +
      A('-60,-280,1,-50|40,60,.4,20', .62, 'left:690px;top:250px', rcpt(124, 'OFFICE MART', 'Nov 5', ['Paper ....... 18.90', 'Toner ....... 44.30'], '63.20', -9)) +
      A('20,-300,1,30|0,60,.4,-10', .74, 'left:610px;top:300px', GRILL(130, 4)) +
      A('0,0,.4,-20|0,0,.2,25', .95, 'left:400px;top:196px;width:190px', `<div style="transform:rotate(-6deg);background:#FFE58A;color:#5B4A00;font-size:16px;font-weight:700;line-height:1.3;padding:16px;box-shadow:0 12px 26px rgba(0,0,0,.2)">Who still has the travel advance??</div>`) +
      A('up', 1.25, 'left:0;right:0;bottom:0;padding:26px 56px 75px;text-align:center;background:linear-gradient(0deg,rgba(27,22,32,.9),rgba(27,22,32,0))', `<div class="pv-h" style="font-size:36px;color:#fff">Receipts everywhere. Again.</div>`);
  })() });

/* 02 · The promise */
S.push({ ch: 0, dur: 5, bg: 'dark', vo: 'With HRConnect.AI, just snap the receipt, and AI fills in the claim.',
  html: A('fade', .1, 'left:64px;top:60px', brand(22, true)) +
    A('blur', .25, 'left:64px;top:150px', `<div style="display:flex;align-items:center;gap:10px"><span class="pv-ey" style="font-size:15px;color:#E6CFD5;display:flex;align-items:center;gap:10px">${ico('receipt', 30, W + '.14)', '#fff', 8)}Expenses &amp; Advances</span><span class="pv-pill" style="background:#fff;color:#4A2530;font-size:12px">Premium</span></div>`) +
    A('blur', .45, 'left:64px;top:198px;white-space:nowrap', `<div class="pv-h" style="font-size:62px">Snap the receipt.</div>`) +
    A('blur', .75, 'left:64px;top:268px;white-space:nowrap', `<div class="pv-h" style="font-size:62px"><b class="pv-gt">AI fills in the claim.</b></div>`) +
    A('up', 1.15, 'left:64px;top:360px;font-size:22px;color:rgba(255,255,255,.75)', 'Approved claims are reimbursed in the next payroll run.') +
    A('0,-80,1,20', .6, 'left:730px;top:110px', `<span class="pv-glowf" data-k="rc" style="display:inline-block">${GRILL(150, 6)}</span>`) +
    A('0,0,.3,-40', 1.7, 'left:762px;top:290px', `<span class="pv-glow" data-k="spark" style="display:inline-block;border-radius:16px">${ico('spark', 54, '#fff', '#6C3845', 16)}</span>`) +
    A('fade', 0, 'left:0;top:0;width:960px;height:540px;pointer-events:none', `<div data-k="flash" style="width:100%;height:100%;background:#fff;opacity:0"></div>`) });

/* 03 · AI receipt scanning */
const FIELDS = [['Merchant', 'Union Street Grill', 98], ['Date', 'Nov 8', 99], ['Amount', '$86.40', 99], ['Category', 'Meals & entertainment', 91]];
S.push({ ch: 1, dur: 6, bg: 'dark', vo: 'It reads the merchant, date and amount from a photo or PDF, with a confidence score for each.',
  html: caption('AI receipt scanning', 'Read by AI, <b>field by field</b>', true) + wm(true) +
    A('up', .25, 'left:400px;top:40px', `<div style="width:230px;height:460px;border-radius:34px;background:#111;padding:10px;box-shadow:0 30px 60px rgba(0,0,0,.5),0 0 0 2px rgba(255,255,255,.08)">
      <div style="position:relative;height:100%;border-radius:26px;background:#2b2b2b;overflow:hidden;display:grid;place-items:center">
        <div style="position:absolute;inset:14px;border:2px solid rgba(255,255,255,.35);border-radius:14px"></div>
        ${GRILL(150, -2)}
        <div class="pv-scan" data-k="scan" style="top:0;opacity:0"></div>
        <div data-k="shutter" style="position:absolute;bottom:22px;left:50%;margin-left:-23px;width:46px;height:46px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.25)"></div>
      </div></div>`) +
    A('right', .55, 'left:660px;top:116px;width:260px', `<div class="pv-card" style="padding:18px">
      <div style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#6C3845"><span class="pv-spin" style="display:inline-grid">${ico('spark', 24, '#F6EEF0', '#6C3845', 7)}</span>Read by AI</div>
      ${FIELDS.map(([a, b, n], i) => `<div style="margin-top:10px"><div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#6B6470">${a}${confPill(n, 'q' + i)}</div><div class="pv-glow" data-k="f${i}" data-v="${b}" style="font-size:14.5px;font-weight:700;background:#FBF8F9;border-radius:8px;padding:6px 9px;margin-top:3px;min-height:31px"></div></div>`).join('')}
    </div>`) +
    A('pop', 3.6, 'left:56px;top:330px', `<div class="pv-callout" style="background:#fff;color:#2E1820">Photo or PDF</div>`) +
    callout(3.9, 96, 378, 'A confidence score for every field', 'plum') });

/* 04 · Check and submit */
const CATS = ['Meals & entertainment', 'Travel', 'Accommodation', 'Office supplies'];
S.push({ ch: 1, dur: 5, bg: 'soft', vo: 'Employees check the details, pick one of your own categories, and submit.',
  html: caption('Check and submit', 'Check it, fix it, <b>submit</b>', false) + wm(false) +
    A('up', .3, 'left:390px;top:52px;width:520px', `<div class="pv-card" style="padding:20px 22px">
      ${N('fade', .45, `<div style="font-size:17px;font-weight:700">New expense claim</div>`)}
      <div style="margin-top:12px;display:flex;gap:14px">
        ${N('left', .5, `<div style="width:96px;height:128px;border-radius:10px;background:#F4F1F2;overflow:hidden;display:grid;place-items:center">${GRILL(78, 0, 'box-shadow:none')}</div>`, 'flex:none')}
        <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:8px;align-content:start">
          ${[['Merchant', 'Union Street Grill'], ['Date', 'Nov 8'], ['Amount', '$86.40'], ['Note', 'Client lunch']].map(([a, b], i) => N('up', .6 + i * .1, field(a, b))).join('')}
        </div>
      </div>
      ${N('fade', .95, `<div style="margin-top:12px;font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#6B6470">Category · your list</div>`)}
      ${N('up', 1.0, `<div style="margin-top:6px;border:1.5px solid #6C3845;border-radius:12px;overflow:hidden">
        ${CATS.map((c, i) => `<div data-k="o${i}" style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;font-size:14px;font-weight:500;background:#fff;color:#3A3340;border-top:${i ? '1px solid #ECE4E7' : '0'};transition:background .25s,color .25s">${c}<span data-k="ck${i}" style="opacity:0">✓</span></div>`).join('')}
      </div>`)}
      ${N('up', 1.2, `<div class="pv-glow" data-k="btn" style="margin-top:14px;text-align:center;background:#6C3845;color:#fff;border-radius:999px;padding:11px;font-size:15px;font-weight:700;transition:background .3s">Submit claim</div>`)}
    </div>`) + CURSOR +
    callout(3.3, 64, 318, 'Categories you set up') + callout(3.6, 104, 366, 'Fix anything before submitting', 'plum') });

/* 05 · Manager approves */
S.push({ ch: 1, dur: 5, bg: 'soft', vo: 'Managers see the receipt and the details side by side, and approve in one tap.',
  html: caption('Manager approves', 'Receipt and details, <b>side by side</b>', false) + wm(false) +
    A('up', .3, 'left:390px;top:66px;width:520px', `<div class="pv-card" style="padding:20px 22px">
      ${N('fade', .45, `<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:17px;font-weight:700">Approve expense claim</div><span class="pv-pill pv-pend pv-glow" data-k="st">Pending</span></div>`)}
      <div style="margin-top:14px;display:flex;gap:16px">
        ${N('left', .5, `<div style="width:170px;border-radius:12px;background:#F4F1F2;padding:14px 10px;display:grid;place-items:center">${GRILL(146, 0, 'box-shadow:0 6px 14px rgba(0,0,0,.12)')}</div>`, 'flex:none')}
        <div style="flex:1;min-width:0">
          ${N('right', .6, li('SM', 'Sarah Mitchell', 'Finance · submitted Nov 9'))}
          ${[['Merchant', 'Union Street Grill'], ['Amount', '$86.40'], ['Category', 'Meals & entertainment']].map(([a, b], i) => N('right', .72 + i * .12, `<div style="display:flex;justify-content:space-between;padding:7px 0;border-top:1px solid #ECE4E7;font-size:13.5px"><span style="color:#6B6470">${a}</span><span style="font-weight:700">${b}</span></div>`)).join('')}
          ${N('pop', 1.2, `<div style="margin-top:6px;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#6C3845;background:#F6EEF0;border-radius:999px;padding:4px 10px">${ico('spark', 16, 'transparent', '#6C3845', 4)}Read by AI · checked by employee</div>`)}
        </div>
      </div>
      ${N('up', 1.1, `<div style="margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <span class="pv-glow" data-k="ok" style="text-align:center;background:#6C3845;color:#fff;border-radius:999px;padding:12px;font-size:15px;font-weight:700;transition:background .3s">Approve</span>
        <span style="text-align:center;background:#fff;border:1.5px solid #ECE4E7;color:#1B1620;border-radius:999px;padding:12px;font-size:15px;font-weight:700">Reject</span></div>`)}
    </div>`) + CURSOR +
    callout(3.3, 64, 330, 'Everything on one screen') });

/* 06 · Cash advance */
const ADV = ['Requested', 'Approved', 'Paid via payroll'];
S.push({ ch: 2, dur: 5, bg: 'dark', vo: 'Need cash for a trip? Give an advance, paid out through payroll.',
  html: caption('Cash advances', 'Advances for trips, <b>without the cash box</b>', true) + wm(true) +
    A('flip', .3, 'left:390px;top:80px;width:520px', `<div class="pv-card" style="padding:22px 24px">
      <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:17px;font-weight:700">Cash advance</div><span class="pv-pill pv-glow" data-k="st" style="background:#F6EEF0;color:#6C3845">Requested</span></div>
      ${li('DK', 'David Kim', 'Sales · client visit, Dec 9–11')}
      <div style="margin-top:6px;display:flex;align-items:baseline;gap:10px"><span data-k="amt" style="font-size:44px;font-weight:800;letter-spacing:-.03em;font-variant-numeric:tabular-nums">$0.00</span><span style="font-size:13px;color:#6B6470">to be settled with claims</span></div>
      <div style="margin-top:14px;display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:#1B1620">
        ${ADV.map((t, i) => `${i ? `<span style="flex:1;height:2px;background:#ECE4E7;position:relative"><span data-k="ln${i - 1}" style="position:absolute;inset:0;background:#0F8A5F;transform-origin:left;transform:scaleX(0)"></span></span>` : ''}<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap">${dot(i + 1, 'v' + i)}${t}</span>`).join('')}
      </div>
    </div>`) +
    A('pop', 3.0, 'left:56px;top:330px', `<div class="pv-callout" style="background:#fff;color:#2E1820">Paid out through payroll</div>`) +
    callout(3.3, 96, 378, 'A clear history for every employee', 'plum') });

/* 07 · Advance closes itself */
const SPENT = [['Hotel · 2 nights', 'Accommodation', 412], ['Client lunch', 'Meals & entertainment', 86.4], ['Rideshare to airport', 'Travel', 42]];
const ARRIVE = i => 1.0 + i * .6;
S.push({ ch: 2, dur: 6, bg: 'soft', vo: 'As claims come in, they\'re adjusted against the advance, and finance can see what\'s still outstanding.',
  html: caption('Cash advances', 'Advances that <b>close themselves</b>', false) + wm(false) +
    A('up', .3, 'left:390px;top:56px;width:520px', `<div class="pv-card" style="padding:20px 24px">
      ${N('fade', .45, `<div style="display:flex;justify-content:space-between;align-items:baseline"><div style="font-size:17px;font-weight:700">Advance · David Kim</div><div style="font-size:15px;font-weight:800">$750.00</div></div>
        <div style="margin-top:10px;display:flex;justify-content:space-between;font-size:12.5px;font-weight:600;color:#6B6470;font-variant-numeric:tabular-nums"><span data-k="sp">Spent $0.00</span><span data-k="pc">0%</span></div>
        <div style="margin-top:5px;height:8px;border-radius:999px;background:#ECE4E7;overflow:hidden"><span data-k="bar" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#B97A8A,#6C3845)"></span></div>`)}
      <div style="margin-top:8px;min-height:171px">
        ${SPENT.map(([n, c, v], i) => N('right', ARRIVE(i), `<div class="pv-li" style="padding:9px 0">${ico('receipt', 30, '#F6EEF0', '#6C3845', 8)}<div style="flex:1"><div style="font-size:14.5px;font-weight:700">${n}</div><div style="font-size:12px;color:#6B6470">${c}</div></div><div style="font-size:14.5px;font-weight:700">−${cents(v)}</div><span class="pv-pill pv-ok pv-glow" data-k="a${i}" style="opacity:0">Adjusted</span></div>`)).join('')}
      </div>
      ${N('up', .6, `<div style="margin-top:10px;background:#FFF8EC;border:1px solid #F3DDB5;border-radius:12px;padding:11px 14px;display:flex;justify-content:space-between;align-items:center">
        <div><div style="font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9A5B00">Outstanding</div><div data-k="out" style="font-size:20px;font-weight:800;color:#1B1620;font-variant-numeric:tabular-nums">$750.00</div></div>
        <span class="pv-pill pv-pend pv-glow" data-k="rem" style="display:inline-flex;align-items:center;gap:5px;opacity:0"><span data-k="bell" style="display:inline-grid">${ico('bell', 16, 'transparent', '#9A5B00', 4)}</span>Reminder sent</span>
      </div>`)}
    </div>`) +
    callout(3.9, 64, 330, 'Finance sees what\'s outstanding') });

/* 08 · Paid through payroll */
const PAID = [['Conference ticket', '$249.00', 'EC', 'Emily Carter'], ['Office supplies', '$63.20', 'CN', 'Chris Nguyen'], ['Client dinner', '$118.50', 'JL', 'Jordan Lee']];
const CY = i => 314 + i * 58, RY = i => 190 + i * 57;
S.push({ ch: 2, dur: 5, bg: 'dark', vo: 'Approved claims are reimbursed in the next payroll run, so there\'s one payment to make.',
  html: caption('Paid through payroll', 'One payment, <b>not two</b>', true) + wm(true) +
    A('fade', .2, 'left:0;top:0;width:960px;height:540px', `<svg width="960" height="540" style="display:block">
      ${PAID.map((_, i) => `<path data-k="p${i}" d="M330 ${CY(i)} C 420 ${CY(i)}, 410 ${RY(i)}, 500 ${RY(i)}" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2" style="opacity:0"/>`).join('')}
      ${PAID.map((_, i) => `<circle data-k="d${i}" r="5" fill="#F2B8C9" style="filter:drop-shadow(0 0 6px #F2B8C9)" opacity="0"/>`).join('')}
    </svg>`) +
    PAID.map(([t, v], i) => A('left', .5 + i * .2, `left:56px;top:${CY(i) - 22}px;width:274px`, `<div class="pv-glow" data-k="c${i}" style="display:flex;align-items:center;gap:10px;background:${W}.1);border:1px solid ${W}.22);border-radius:14px;padding:8px 12px">${ico('receipt', 28, '#fff', '#6C3845', 8)}<span style="flex:1;font-size:14px;font-weight:700">${t}</span><span style="font-size:13.5px;font-weight:700;color:#E6CFD5">${v}</span></div>`)).join('') +
    A('up', .35, 'left:500px;top:100px;width:410px', `<div class="pv-card" style="padding:18px 22px">
      ${N('fade', .5, `<div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:4px"><div style="font-size:16px;font-weight:700">Payroll run · October 2026</div><span class="pv-pill pv-glow" data-k="st" style="background:#F6EEF0;color:#6C3845">Open</span></div>`)}
      ${PAID.map(([t, v, av, n], i) => N('right', 1.3 + i * .5, `<div class="pv-glow" data-k="r${i}" style="border-radius:10px">${li(av, n, 'Reimbursed · ' + t.toLowerCase(), `<div style="font-size:15px;font-weight:700">+${v}</div>`)}</div>`)).join('')}
      ${N('up', 3.1, `<div style="margin-top:6px;border-top:1px solid #ECE4E7;padding-top:10px;display:flex;justify-content:space-between;font-size:13px;font-weight:700"><span style="color:#6B6470">Claims marked paid</span><span style="color:#0F8A5F">3 claims · $430.70 ✓</span></div>`)}
    </div>`) });

/* 09 · Expense analytics */
const CAT = [['Travel', 4820], ['Accommodation', 3610], ['Meals & entertainment', 2140], ['Software', 1150], ['Office supplies', 690]];
S.push({ ch: 2, dur: 5, bg: 'soft', vo: 'And see spend by category, employee and month.',
  html: caption('Expense analytics', 'See <b>where the money goes</b>', false) + wm(false) +
    A('up', .3, 'left:390px;top:64px;width:520px', `<div class="pv-card" style="padding:20px 24px">
      ${N('fade', .45, `<div style="display:flex;gap:6px">${['By category', 'By employee', 'By month'].map((t, i) => `<span class="pv-pill" style="font-size:12.5px;padding:6px 12px;${i ? 'background:#FBF8F9;color:#6B6470' : 'background:#6C3845;color:#fff'}">${t}</span>`).join('')}</div>`)}
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${[['Spend · Nov', 'k0'], ['Claims', 'k1'], ['Pending', 'k2']].map(([l, k], i) => N('up', .55 + i * .1, `<div class="pv-kpi"><small>${l}</small><strong data-k="${k}">0</strong></div>`)).join('')}
      </div>
      <div style="margin-top:14px;display:grid;gap:10px">
        ${CAT.map(([c, v], i) => N('fade', .9 + i * .08, `<div style="display:grid;grid-template-columns:150px 1fr 70px;align-items:center;gap:10px;font-size:13px"><span style="font-weight:600">${c}</span><span><span data-k="b${i}" class="${i ? '' : 'pv-glow'}" style="display:block;height:12px;border-radius:6px;background:${i ? '#D9C8CC' : '#6C3845'};width:0"></span></span><span style="text-align:right;font-weight:700">$${v.toLocaleString('en-US')}</span></div>`)).join('')}
      </div>
    </div>`) +
    callout(3.0, 64, 330, 'By category, employee and month') });

/* 10 · Book a demo */
S.push({ ch: 3, dur: 7, bg: 'soft', vo: 'See it with your own team\'s receipts. Book a 30-minute demo.',
  html: wm(false) +
    A('left', .1, 'left:56px;top:96px', `<div class="pv-ey" style="font-size:13px;color:#6C3845">Book a demo</div>`) +
    A('left', .25, 'left:56px;top:124px;width:410px;--hl:#6C3845', `<div class="pv-h" style="font-size:44px;color:#1B1620">See it with <b>your own team's receipts</b></div>`) +
    A('left', .45, 'left:56px;top:290px;width:390px;font-size:18px;line-height:1.45;color:#6B6470', 'In 30 minutes, we\'ll show you claims, advances and payroll set up the way your company works.') +
    A('up', .4, 'left:500px;top:80px;width:410px', `<div class="pv-card" style="padding:22px">
      <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:17px;font-weight:700">30-minute demo</div><span style="font-size:13px;color:#6B6470">December</span></div>
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(5,1fr);gap:6px;text-align:center;font-size:12px;color:#6B6470">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => `<span>${d}</span>`).join('')}
        ${Array.from({ length: 10 }, (_, i) => `<span class="pv-glow" data-k="c${i}" style="padding:9px 0;border-radius:9px;font-size:14px;font-weight:600;background:#FBF8F9;color:#1B1620;transition:background .25s,color .25s">${i + 1}</span>`).join('')}
      </div>
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${['10:00', '11:30', '14:00'].map((t, i) => `<span class="pv-glow" data-k="t${i}" style="text-align:center;padding:9px 0;border-radius:9px;font-size:14px;font-weight:700;border:1.5px solid #ECE4E7;color:#1B1620;transition:border-color .25s,color .25s">${t}</span>`).join('')}</div>
      <div class="pv-glow" data-k="confirm" style="margin-top:16px;text-align:center;background:#6C3845;color:#fff;border-radius:999px;padding:12px;font-size:15px;font-weight:700;transition:background .3s">Confirm demo</div>
    </div>`) });

/* 11 · End card */
S.push({ ch: 3, dur: 7, bg: 'dark', hold: true, vo: 'HRConnect.AI Expenses. Snap it, and it\'s done.',
  html: A('0,0,.7', .15, 'left:0;width:960px;top:140px;text-align:center', `<span class="pv-glowf" data-k="logo" style="display:inline-block">${brand(52, true)}</span>`) +
    A('blur', .6, 'left:0;width:960px;top:234px;text-align:center', `<div class="pv-h" style="font-size:32px;color:#fff">Snap the receipt. <span class="pv-gt" style="color:#E6CFD5">AI fills in the claim.</span></div>`) +
    A('blur', .85, 'left:0;width:960px;top:282px;text-align:center;font-size:18px;color:rgba(255,255,255,.72)', 'Part of the AI-powered HR app that connects everything') +
    A('up', 1.2, 'left:0;width:960px;top:326px;text-align:center', `<span class="pv-shine pv-glow" data-k="cta" style="display:inline-flex;align-items:center;gap:10px;background:#fff;color:#4A2530;border-radius:999px;padding:15px 28px;font-size:20px;font-weight:800">Book a 30-minute demo ${ico('arrow', 22, 'transparent', '#4A2530', 0)}</span>`) +
    A('fade', 1.6, 'left:0;width:960px;top:408px;text-align:center;font-size:19px;font-weight:600;color:rgba(255,255,255,.75)', 'hrconnect.ai/product/expenses') +
    A('fade', 2.1, 'left:0;width:960px;top:104px;text-align:center;font-size:14px;font-weight:500;letter-spacing:.02em;color:rgba(255,255,255,.7)', '<a class="pv-link" href="https://consultifyglobal.com/" target="_blank" rel="noopener" tabindex="-1">Consultify Global LLC.</a> presents') });

/* ---------- Per-scene effects (driven by local time lt) ---------- */
const FX = [
  null,
  (lt, k) => { // promise: camera flash, then the AI spark
    k.flash.style.opacity = pulse(lt, 1.35, .45) * .75;
    k.rc.style.setProperty('--g', pulse(lt, 1.4, 1));
    k.spark.style.setProperty('--g', lt > 2.0 ? .45 + .4 * Math.sin((lt - 2.0) * 4) : 0);
  },
  (lt, k) => { // scan: shutter, scan line, fields type in with confidence
    k.shutter.style.background = lt > .75 && lt < .95 ? '#fff' : 'rgba(255,255,255,.25)';
    const sp = prog(lt, .9, 2.1);
    k.scan.style.top = (8 + sp * 84) + '%'; k.scan.style.opacity = sp > 0 && sp < 1 ? 1 : 0;
    FIELDS.forEach((_, i) => {
      const el = k['f' + i], v = el.dataset.v, a = 1.7 + i * .35, p = prog(lt, a, a + .3);
      el.textContent = v.slice(0, Math.round(v.length * p));
      el.style.setProperty('--g', pulse(lt, a + .1, .7));
      k['q' + i].style.opacity = lt >= a + .3 ? 1 : 0;
      k['q' + i].style.setProperty('--g', pulse(lt, a + .3, .6));
    });
  },
  (lt, k, root, s) => { // submit: pick a category, then submit
    cursorPath(k, root, s, lt, [[k.o0, 1.2, 1.8, 1.95], [k.btn, 2.4, 2.95, 3.1]]);
    const picked = lt >= 1.95, sent = lt >= 3.1;
    k.o0.style.background = picked ? '#F6EEF0' : '#fff'; k.o0.style.color = picked ? '#6C3845' : '#3A3340'; k.o0.style.fontWeight = picked ? 700 : 500;
    k.ck0.style.opacity = picked ? 1 : 0;
    k.btn.textContent = sent ? 'Submitted ✓' : 'Submit claim';
    k.btn.style.background = sent ? '#0F8A5F' : '#6C3845';
    k.btn.style.setProperty('--g', pulse(lt, 3.1, .9));
  },
  (lt, k, root, s) => { // approve
    cursorPath(k, root, s, lt, [[k.ok, 1.6, 2.35, 2.5]]);
    const ok = lt >= 2.5;
    k.ok.textContent = ok ? '✓ Approved' : 'Approve'; k.ok.style.background = ok ? '#0F8A5F' : '#6C3845';
    k.ok.style.setProperty('--g', pulse(lt, 2.5, .9));
    k.st.textContent = ok ? 'Approved' : 'Pending';
    k.st.classList.toggle('pv-ok', ok); k.st.classList.toggle('pv-pend', !ok);
    k.st.style.setProperty('--g', pulse(lt, 2.6, .8));
  },
  (lt, k) => { // advance: amount counts, stepper moves to paid
    k.amt.textContent = cents(750 * eOut(prog(lt, .7, 1.5)));
    const ap = lt >= 1.6, paid = lt >= 2.5;
    setDot(k.v0, 'done'); setDot(k.v1, ap ? 'done' : 'on'); setDot(k.v2, paid ? 'done' : ap ? 'on' : '');
    k.ln0.style.transform = `scaleX(${eOut(prog(lt, 1.1, 1.6))})`;
    k.ln1.style.transform = `scaleX(${eOut(prog(lt, 2.0, 2.5))})`;
    k.st.textContent = paid ? 'Paid via payroll' : ap ? 'Approved' : 'Requested';
    k.st.style.background = ap ? '#E5F6EF' : '#F6EEF0'; k.st.style.color = ap ? '#0F8A5F' : '#6C3845';
    k.st.style.setProperty('--g', Math.max(pulse(lt, 1.6, .7), pulse(lt, 2.5, .8)));
  },
  (lt, k) => { // settle: each claim is adjusted, balance drains, reminder rings
    let spent = 0;
    SPENT.forEach(([, , v], i) => {
      const a = ARRIVE(i) + .35, p = eOut(prog(lt, a, a + .4));
      spent += v * p;
      k['a' + i].style.opacity = p > 0 ? 1 : 0; k['a' + i].style.setProperty('--g', pulse(lt, a, .7));
    });
    k.sp.textContent = 'Spent ' + cents(spent);
    k.pc.textContent = Math.round(spent / 750 * 100) + '%';
    k.bar.style.width = spent / 750 * 100 + '%';
    k.out.textContent = cents(750 - spent);
    const r = lt >= 3.3;
    k.rem.style.opacity = r ? 1 : 0; k.rem.style.setProperty('--g', pulse(lt, 3.3, 1));
    k.bell.style.transform = `rotate(${r ? Math.sin((lt - 3.3) * 22) * 18 * Math.max(0, 1 - (lt - 3.3) / .9) : 0}deg)`;
  },
  (lt, k) => { // payroll: claims flow into the run, then it is paid
    PAID.forEach((_, i) => {
      const a = .9 + i * .5, draw = eOut(prog(lt, a, a + .5)), path = k['p' + i], len = path.getTotalLength();
      path.style.opacity = draw > 0 ? 1 : 0;
      path.style.strokeDasharray = draw >= 1 ? '6 6' : `${len * draw} ${len}`;
      const pt = path.getPointAtLength(len * draw), d = k['d' + i];
      d.setAttribute('cx', pt.x); d.setAttribute('cy', pt.y); d.setAttribute('opacity', draw > 0 && draw < 1 ? 1 : 0);
      k['c' + i].style.setProperty('--g', pulse(lt, a - .1, .8));
      k['r' + i].style.setProperty('--g', pulse(lt, a + .45, .9));
    });
    const paid = lt >= 2.9;
    k.st.textContent = paid ? 'Paid' : 'Open';
    k.st.style.background = paid ? '#E5F6EF' : '#F6EEF0'; k.st.style.color = paid ? '#0F8A5F' : '#6C3845';
    k.st.style.setProperty('--g', pulse(lt, 2.9, .9));
  },
  (lt, k) => { // analytics: KPIs count, bars grow
    const c = eOut(prog(lt, .7, 1.7));
    k.k0.textContent = money(12410 * c); k.k1.textContent = Math.round(64 * c); k.k2.textContent = money(1086 * c);
    CAT.forEach(([, v], i) => { k['b' + i].style.width = v / 4820 * 100 * eOut(prog(lt, 1.1 + i * .12, 1.7 + i * .12)) + '%'; });
    k.b0.style.setProperty('--g', pulse(lt, 2.0, 1));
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
  root.setAttribute('aria-label', 'HRConnect.AI Expenses & Advances in 60 seconds, video');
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

window.HRCExpensesVideo = { init, scenes: S, chapters: CHAPTERS };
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
