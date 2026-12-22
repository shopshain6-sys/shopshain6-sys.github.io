// usage: node make.js <url> <out.png>
const QR = require('../photos/node_modules/qrcode');
const { chromium } = require('playwright');
const fs = require('fs');
const url = process.argv[2], out = process.argv[3];
const shown = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
(async () => {
  const svg = await QR.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'H', color: { dark: '#6b1120', light: '#0000' } });
  const art = fs.readFileSync(__dirname + '/art.png').toString('base64');
  const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Frank+Ruhl+Libre:wght@400;500;700&family=Heebo:wght@300;400;500&family=Pinyon+Script&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1920px;overflow:hidden;background:#f3e7e4}
.bg{position:absolute;inset:0;background:url(data:image/png;base64,${art}) center/cover}
.veil{position:absolute;left:170px;right:170px;top:250px;height:820px;background:radial-gradient(ellipse at 50% 45%,rgba(255,250,244,.92),rgba(255,250,244,.6) 55%,rgba(255,250,244,0) 75%)}
.c{position:absolute;left:0;right:0;text-align:center;color:#6b1120}
.script{top:318px;font-family:'Pinyon Script';font-size:74px;color:#8a2a37}
.names{top:410px;font-family:'Frank Ruhl Libre';font-weight:500;font-size:92px;letter-spacing:1px}
.names i{font-family:'Cormorant Garamond';font-style:italic;color:#b08a56;font-size:78px;margin:0 14px}
.date{top:540px;direction:ltr;font-family:'Cormorant Garamond';font-size:34px;letter-spacing:8px;color:#8d7560}
.line{top:600px;left:50%;right:auto;width:90px;height:1px;background:#b08a56;transform:translateX(-50%)}
.head{top:625px;font-family:'Frank Ruhl Libre';font-weight:700;font-size:58px;line-height:1.15}
.sub{top:712px;font-family:'Heebo';font-weight:400;font-size:31px;color:#5c4634;line-height:1.45}
.qr{position:absolute;top:832px;left:50%;transform:translateX(-50%);width:300px;height:300px;padding:22px;background:#fffaf1;border-radius:30px;
 box-shadow:0 18px 50px -18px rgba(107,17,32,.45),0 0 0 2px rgba(176,138,86,.55),0 0 0 9px #fffaf1,0 0 0 10px rgba(176,138,86,.4)}
.qr svg{width:100%;height:100%;display:block}
.scan{position:absolute;top:1345px;left:50%;transform:translateX(-50%);background:#6b1120;color:#fffaf1;font-family:'Heebo';font-weight:500;font-size:30px;padding:12px 34px;border-radius:99px;white-space:nowrap;box-shadow:0 10px 24px -10px rgba(107,17,32,.8)}
.url{top:1425px;font-family:'Heebo';font-size:25px;color:#5c4634;direction:ltr}
.url span{background:rgba(255,250,241,.85);padding:6px 18px;border-radius:99px}
.steps{position:absolute;top:1488px;left:50%;transform:translateX(-50%);display:flex;gap:16px;font-family:'Heebo';font-size:25px;color:#6b1120;white-space:nowrap}
.steps b{background:rgba(255,250,241,.9);padding:8px 18px;border-radius:99px;font-weight:500;border:1px solid rgba(176,138,86,.5)}
</style></head><body>
<div class="bg"></div><div class="veil"></div>
<div class="c script">Capture the Love</div>
<div class="c names">מתן<i>&amp;</i>ספיר</div>
<div class="c date">21 · 02 · 2027</div>
<div class="c line"></div>
<div class="c head">צילמתם רגע מושלם?</div>
<div class="c sub">שתפו אותנו בתמונות ובסרטונים שלכם<br>ונשמור את הזיכרונות לתמיד 🤍</div>
<div class="qr">${svg}</div>
<div class="scan">📸 סרקו והעלו תמונות</div>
<div class="c url"><span>${shown}</span></div>
<div class="steps"><b>① סורקים</b><b>② בוחרים תמונות</b><b>③ זהו! 💕</b></div>
</body></html>`;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: out });
  await b.close();
})();
