/* =====================================================================
   히트매치 (HitMatch) v1.1 — B2B GEO: 영문·일문 인증/스펙 소개서 + 바이어 Q&A 생성기 (아이템 6-5)
   · 100% 브라우저 안에서 동작 · 외부 요청 0건 · 입력값 템플릿 기반 초안
   ===================================================================== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'hitmatch-geo-v1';
  var CERTS = [
    { id: 'kc', en: 'KC (Korea Certification)', ja: 'KC認証（韓国）' },
    { id: 'ce', en: 'CE', ja: 'CE' },
    { id: 'fda', en: 'FDA', ja: 'FDA' },
    { id: 'iso', en: 'ISO 9001', ja: 'ISO 9001' },
    { id: 'haccp', en: 'HACCP', ja: 'HACCP' },
    { id: 'halal', en: 'HALAL', ja: 'ハラール（HALAL）' },
    { id: 'reach', en: 'REACH', ja: 'REACH' },
    { id: 'gmp', en: 'GMP', ja: 'GMP' },
    { id: 'organic', en: 'USDA Organic', ja: 'USDAオーガニック' },
    { id: 'vegan', en: 'Vegan', ja: 'ヴィーガン' }
  ];
  var CATS = { beauty: 'K-Beauty (skincare / cosmetics)', food: 'K-Food (food & beverage)', cafe: 'Cafe Goods', fashion: 'Fashion & Accessories', wellness: 'Wellness' };
  var CATS_JA = { beauty: 'Kビューティー（スキンケア・化粧品）', food: 'Kフード（食品・飲料）', cafe: 'カフェグッズ', fashion: 'ファッション・雑貨', wellness: 'ウェルネス' };
  var DEFAULT_SPECS = [
    { k: 'Ingredients', v: 'Green tea powder 100%' },
    { k: 'Net weight', v: '500 g' },
    { k: 'Packaging', v: 'Stand-up pouch' },
    { k: 'Shelf life', v: '24 months' },
    { k: 'Serving size', v: '2 g per cup' }
  ];

  var G = {
    brand: '', product: '', cat: 'food', origin: 'Republic of Korea',
    moq: 1000, lead: 30, fob: 12.5, ship: '1 unit / individual carton',
    company: '', contact: '', usp: '',
    specs: DEFAULT_SPECS.slice(), certs: [], lang: 'en'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function nf(v, d) { var x = Number(v); return isFinite(x) ? x : (d || 0); }
  function todayYMD() { var d = new Date(); var p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function toast(msg) { var t = $('toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2400); }
  function lsGet() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function lsSet() { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} }
  function fmtN(v) { return isFinite(Number(v)) ? Number(v).toLocaleString('en-US') : '—'; }
  function fmtUsd(v) { var x = Number(v); return isFinite(x) ? x.toFixed(2) : '—'; }

  function syncFromInputs() {
    G.brand = ($('geoBrand').value || '').trim();
    G.product = ($('geoProduct').value || '').trim();
    G.cat = $('geoCat').value;
    G.origin = $('geoOrigin').value;
    G.moq = nf($('geoMoq').value, 0);
    G.lead = nf($('geoLead').value, 0);
    G.fob = nf($('geoFob').value, 0);
    G.ship = ($('geoShip').value || '').trim();
    G.company = ($('geoCompany').value || '').trim();
    G.contact = ($('geoContact').value || '').trim();
    G.usp = ($('geoUsp').value || '').trim();
    G.specs = [];
    document.querySelectorAll('#geoSpecList .geo-spec-row').forEach(function (row) {
      var k = row.querySelector('[data-spec-k]').value.trim(), v = row.querySelector('[data-spec-v]').value.trim();
      if (k || v) G.specs.push({ k: k, v: v });
    });
  }
  function fillInputs() {
    if (!$('geoBrand')) return;
    $('geoBrand').value = G.brand; $('geoProduct').value = G.product; $('geoCat').value = G.cat;
    $('geoOrigin').value = G.origin; $('geoMoq').value = G.moq; $('geoLead').value = G.lead;
    $('geoFob').value = G.fob; $('geoShip').value = G.ship; $('geoCompany').value = G.company;
    $('geoContact').value = G.contact; $('geoUsp').value = G.usp;
    renderSpecs(); renderCerts();
  }
  function renderSpecs() {
    var host = $('geoSpecList'); if (!host) return;
    host.innerHTML = G.specs.map(function (s, i) {
      return '<div class="geo-spec-row" data-si="' + i + '"><input type="text" data-spec-k placeholder="Spec (e.g. Net weight)" value="' + esc(s.k) + '" aria-label="스펙 항목"><input type="text" data-spec-v placeholder="Value (e.g. 500 g)" value="' + esc(s.v) + '" aria-label="스펙 값"><button type="button" data-spec-del="' + i + '" aria-label="스펙 삭제">✕</button></div>';
    }).join('');
  }
  function renderCerts() {
    var host = $('geoCerts'); if (!host) return;
    host.innerHTML = CERTS.map(function (c) {
      var on = G.certs.indexOf(c.id) >= 0;
      return '<button type="button" class="chip' + (on ? ' is-on' : '') + '" data-cert="' + c.id + '" aria-pressed="' + on + '">' + esc(c.en) + '</button>';
    }).join('');
  }

  /* ---------- 소개서 · Q&A 텍스트 빌더 ---------- */
  function certList(lang) {
    if (!G.certs.length) return lang === 'ja' ? '（未申告 — 認証書の確認後に追記）' : '(none declared — add only verified certifications)';
    return G.certs.map(function (id) { var c = CERTS.filter(function (x) { return x.id === id; })[0]; return c ? (lang === 'ja' ? c.ja : c.en) : id; }).join(', ');
  }
  function specLines() {
    if (!G.specs.length) return ['- (no specifications entered)'];
    return G.specs.map(function (s) { return '- ' + (s.k || 'Spec') + ': ' + (s.v || '—'); });
  }
  function buildEN() {
    var L = [];
    L.push('PRODUCT SPECIFICATION & CERTIFICATION SHEET');
    L.push('==========================================');
    L.push('Brand: ' + (G.brand || '—'));
    L.push('Product: ' + (G.product || '—'));
    L.push('Category: ' + (CATS[G.cat] || G.cat));
    L.push('Country of Origin: ' + G.origin);
    L.push('Prepared: ' + todayYMD());
    if (G.usp) { L.push(''); L.push('AT A GLANCE'); L.push('- ' + G.usp); }
    L.push(''); L.push('KEY SPECIFICATIONS'); specLines().forEach(function (x) { L.push(x); });
    L.push(''); L.push('CERTIFICATIONS (supplier-declared; original certificates available upon request)');
    L.push('- ' + certList('en'));
    L.push(''); L.push('ORDER INFORMATION');
    L.push('- MOQ: ' + fmtN(G.moq) + ' units');
    L.push('- Lead time: approx. ' + fmtN(G.lead) + ' days after order confirmation');
    L.push('- FOB price: USD ' + fmtUsd(G.fob) + ' per unit (Incoterms 2020: FOB Korea)');
    L.push('- Packaging: ' + (G.ship || '—'));
    L.push('- Supplier: ' + (G.company || '—') + (G.contact ? ' · Contact: ' + G.contact : ''));
    L.push(''); L.push('BUYER FAQ (12)');
    var qa = [
      ['What is the minimum order quantity (MOQ)?', 'Our MOQ is ' + fmtN(G.moq) + ' units per order. Smaller trial orders can be discussed separately.'],
      ['What is the lead time?', 'Standard lead time is approximately ' + fmtN(G.lead) + ' days after order confirmation, depending on quantity and packaging.'],
      ['Which certifications do you hold?', G.certs.length ? ('Declared certifications: ' + certList('en') + '. Original certificates can be provided upon request for verification.') : 'No certifications are declared yet. Please contact us for the current status of testing and certification.'],
      ['Can I request samples?', 'Sample availability and cost are confirmed per request. Please contact ' + (G.contact || 'us') + ' with your shipping address.'],
      ['Do you offer OEM/ODM (private label)?', 'OEM/ODM inquiries are welcome. Customization scope (MOQ, packaging, labeling) is confirmed per project.'],
      ['What are your payment terms?', 'Payment terms (e.g., T/T 30% deposit and 70% before shipment) are agreed in the sales contract.'],
      ['Which Incoterms / price basis do you offer?', 'The listed price is FOB Korea at USD ' + fmtUsd(G.fob) + ' per unit. Other terms (e.g., CIF) can be discussed.'],
      ['How is the product packaged?', 'Packaging: ' + (G.ship || 'to be confirmed') + '. Outer carton details are provided with the quotation.'],
      ['What is the shelf life and storage condition?', 'Please refer to the specification above. Recommended storage and shelf life are stated on the product label.'],
      ['What is the country of origin?', 'The country of origin is ' + G.origin + '.'],
      ['Can specifications be customized?', 'Some specifications (size, formulation, packaging) may be adjusted subject to MOQ and lead time.'],
      ['How can we start a business discussion?', 'Please contact ' + (G.company || 'our sales team') + (G.contact ? ' at ' + G.contact : '') + ' with your target market, quantity and timeline.']
    ];
    qa.forEach(function (p, i) { L.push('Q' + (i + 1) + '. ' + p[0]); L.push('A' + (i + 1) + '. ' + p[1]); });
    L.push(''); L.push('Note: This sheet was generated from supplier-provided inputs as a draft. All figures and certifications must be verified against original documents before publishing or sending to buyers.');
    return L.join('\n');
  }
  function buildJA() {
    var L = [];
    L.push('製品仕様・認証シート');
    L.push('==============================');
    L.push('ブランド: ' + (G.brand || '—'));
    L.push('製品名: ' + (G.product || '—'));
    L.push('カテゴリー: ' + (CATS_JA[G.cat] || G.cat));
    L.push('原産国: ' + G.origin);
    L.push('作成日: ' + todayYMD());
    if (G.usp) { L.push(''); L.push('製品の特長'); L.push('- ' + G.usp); }
    L.push(''); L.push('主な仕様'); specLines().forEach(function (x) { L.push(x); });
    L.push(''); L.push('認証（供給者申告・原本はご要望により提示）');
    L.push('- ' + certList('ja'));
    L.push(''); L.push('取引条件');
    L.push('- 最小注文数量（MOQ）: ' + fmtN(G.moq) + ' units');
    L.push('- リードタイム: 注文確定後 約' + fmtN(G.lead) + '日');
    L.push('- FOB価格: USD ' + fmtUsd(G.fob) + ' / unit（Incoterms 2020: FOB Korea）');
    L.push('- 包装: ' + (G.ship || '—'));
    L.push('- 供給者: ' + (G.company || '—') + (G.contact ? ' · 連絡先: ' + G.contact : ''));
    L.push(''); L.push('バイヤーQ&A（12問）');
    var qa = [
      ['最小注文数量（MOQ）はいくつですか？', '最小注文数量は ' + fmtN(G.moq) + ' units です。小口の試験注文は別途ご相談ください。'],
      ['リードタイムはどのくらいですか？', '通常、注文確定後 約' + fmtN(G.lead) + '日です。数量・包装条件により変動します。'],
      ['取得している認証は何ですか？', G.certs.length ? ('申告認証: ' + certList('ja') + '。原本は確認用にご提示できます。') : '現在申告できる認証はありません。試験・認証の状況はお問い合わせください。'],
      ['サンプルは依頼できますか？', 'サンプルの可否・費用は個別にご案内します。' + (G.contact || '') + ' までご連絡ください。'],
      ['OEM/ODM（プライベートブランド）は可能ですか？', 'OEM/ODMのご相談を歓迎します。内容（MOQ・包装・表示）は案件ごとに協議します。'],
      ['支払条件を教えてください。', '支払条件（例: T/T 30%前払・70%出荷前）は契約時に協議します。'],
      ['Incoterms・価格条件は？', '表示価格は FOB Korea, USD ' + fmtUsd(G.fob) + ' / unit です。CIF等は別途ご相談ください。'],
      ['包装形態はどうなっていますか？', '包装: ' + (G.ship || '要確認') + '。外装箱の詳細は見積時にご案内します。'],
      ['賞味期限と保存方法は？', '仕様欄をご参照ください。保存方法・賞味期限は製品ラベルに記載しています。'],
      ['原産国はどこですか？', '原産国は ' + G.origin + ' です。'],
      ['仕様のカスタマイズは可能ですか？', 'サイズ・処方・包装などの一部仕様は、MOQ・リードタイムの条件で調整可能です。'],
      ['商談はどのように始めればよいですか？', (G.company || '販売担当') + (G.contact ? '（' + G.contact + '）' : '') + ' まで、販売先国・数量・希望時期をお知らせください。']
    ];
    qa.forEach(function (p, i) { L.push('Q' + (i + 1) + '. ' + p[0]); L.push('A' + (i + 1) + '. ' + p[1]); });
    L.push(''); L.push('注記: 本シートは供給者が入力した情報を元に作成した下書きです。数値・認証は原本で確認のうえ、掲載・送付してください。');
    return L.join('\n');
  }
  function buildBoth() { return buildEN() + '\n\n\n' + buildJA(); }

  function checkList() {
    var orderFilled = (G.moq > 0 ? 1 : 0) + (G.lead > 0 ? 1 : 0) + (G.fob > 0 ? 1 : 0) + (G.ship ? 1 : 0);
    var items = [
      { ok: !!(G.brand && G.product), w: 15, t: '브랜드·제품명 명시', d: 'AI 검색이 제품을 식별할 수 있게 브랜드·제품명을 정확히 적습니다.' },
      { ok: G.specs.filter(function (s) { return s.k && s.v; }).length >= 3, w: 15, t: '구조화된 핵심 스펙 3개 이상', d: '항목명–값 쌍의 표 형태가 AI가 인용하기 좋습니다.' },
      { ok: G.certs.length >= 1, w: 15, t: '확인된 인증 1개 이상 표기', d: '인증서 번호·발급처로 확인 가능한 것만 표기합니다.' },
      { ok: orderFilled === 4, w: 15, t: 'MOQ·리드타임·FOB·포장 입력', d: '바이어 질문의 대부분이 거래 조건입니다.' },
      { ok: G.usp.length >= 15, w: 10, t: '한 줄 강점(USP) 구체적으로', d: '수치·원료·차별점을 담은 한 문장이 인용되기 쉽습니다.' },
      { ok: !!(G.company && G.contact), w: 10, t: '회사명·연락처 표기', d: '신뢰·후속 문의의 핵심 정보입니다.' },
      { ok: true, w: 10, t: '바이어 Q&A 12문항 자동 생성', d: '질문형 제목과 간결한 답변은 AI 검색 인용에 유리합니다.' },
      { ok: true, w: 10, t: '영문 + 일문 2개 언어 제공', d: '타깃 시장 언어로 된 문서가 노출 가능성을 높입니다.' }
    ];
    var score = items.reduce(function (a, x) { return a + (x.ok ? x.w : 0); }, 0);
    return { items: items, score: score };
  }

  function renderCheck() {
    if (!$('geoCheck')) return;
    var C = checkList();
    $('geoScore').textContent = C.score + ' / 100';
    $('geoCheck').innerHTML = C.items.map(function (x) {
      return '<div class="gc ' + (x.ok ? 'ok' : 'improve') + '"><span class="st">' + (x.ok ? 'OK' : '보완') + '</span><div>' + esc(x.t) + '<small>' + esc(x.d) + '</small></div></div>';
    }).join('');
  }
  function renderOut() {
    if (!$('geoOut')) return;
    $('geoOut').textContent = G.lang === 'ja' ? buildJA() : buildEN();
    document.querySelectorAll('#geoLangTabs [data-geo-lang]').forEach(function (b) {
      var on = b.getAttribute('data-geo-lang') === G.lang;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function renderAll() { renderCheck(); renderOut(); }

  function geoHtml() {
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(G.product || G.brand || 'Product') + ' — Specification &amp; Certification Sheet</title>' +
      '<style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;background:#f4f7ff;color:#141B3C;font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;font-size:10pt;line-height:1.55}' +
      '.sheet{max-width:190mm;margin:0 auto;background:#fff;padding:14mm 13mm 12mm}.top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #3454E8;padding-bottom:8px;margin-bottom:12px}.top h1{margin:0;font-size:16pt;color:#1E2A78}.top .sub{font-size:8.5pt;color:#4B5783}' +
      'h2{font-size:11pt;color:#27348B;margin:14px 0 6px;padding-left:8px;border-left:4px solid #E93A78}pre{white-space:pre-wrap;word-break:break-word;font-family:inherit;font-size:9.6pt;line-height:1.6;margin:0}' +
      '.notice{margin-top:14px;padding:10px 12px;border:1px solid #fde68a;background:#fffbeb;border-radius:8px;font-size:8.8pt;color:#78350f}.foot{margin-top:12px;padding-top:8px;border-top:1px solid #e5e7eb;font-size:8pt;color:#6b7280}@media print{body{background:#fff}.sheet{padding:0}}</style></head><body><div class="sheet">' +
      '<div class="top"><div><h1>Product Specification &amp; Certification Sheet</h1><div class="sub">ヒートマッチ (HitMatch) v1.1 · B2B GEO · EN / JA</div></div><div class="sub">' + esc(todayYMD()) + '</div></div>' +
      '<h2>English</h2><pre>' + esc(buildEN()) + '</pre><h2>日本語</h2><pre>' + esc(buildJA()) + '</pre>' +
      '<div class="notice"><b>Note —</b> This document was generated from supplier-provided inputs as a draft. Figures, certifications and translations must be verified with original documents and native-speaker review before use.</div>' +
      '<div class="foot">ヒットマッチ (HitMatch) v1.1 · 모든 내용은 브라우저 안에서만 처리 · 인쇄: Ctrl+P → A4</div></div></body></html>';
  }

  function copyText(text, okMsg) {
    var fallback = function () {
      try { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); toast(okMsg || '복사했습니다.'); }
      catch (e) { toast('복사가 제한되었습니다.'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다.'); }, fallback);
    else fallback();
  }
  function download(filename, content, mime) {
    try {
      var blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
      var url = URL.createObjectURL(blob); var a = document.createElement('a');
      a.href = url; a.download = filename; a.style.display = 'none'; document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 800);
      toast(filename + ' 다운로드를 시작했습니다.');
    } catch (e) { toast('다운로드를 만들지 못했습니다.'); }
  }

  var BIND = ['geoBrand', 'geoProduct', 'geoCat', 'geoOrigin', 'geoMoq', 'geoLead', 'geoFob', 'geoShip', 'geoCompany', 'geoContact', 'geoUsp'];

  function bind() {
    if (!$('geoBrand')) return;
    var saved = lsGet();
    if (saved && typeof saved === 'object') {
      ['brand', 'product', 'cat', 'origin', 'moq', 'lead', 'fob', 'ship', 'company', 'contact', 'usp', 'lang'].forEach(function (k) { if (saved[k] != null) G[k] = saved[k]; });
      if (Array.isArray(saved.specs) && saved.specs.length) G.specs = saved.specs;
      if (Array.isArray(saved.certs)) G.certs = saved.certs;
    }
    fillInputs(); renderAll();

    BIND.forEach(function (id) {
      $(id).addEventListener('input', function () { syncFromInputs(); lsSet(); renderAll(); });
      $(id).addEventListener('change', function () { syncFromInputs(); lsSet(); renderAll(); });
    });
    $('geoSpecList').addEventListener('input', function () { syncFromInputs(); lsSet(); renderAll(); });
    $('geoSpecList').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-spec-del]') : null; if (!b) return;
      syncFromInputs(); G.specs.splice(Number(b.getAttribute('data-spec-del')), 1); lsSet(); renderSpecs(); renderAll();
    });
    $('geoAddSpec').addEventListener('click', function () {
      syncFromInputs(); G.specs.push({ k: '', v: '' }); lsSet(); renderSpecs(); renderAll();
    });
    $('geoCerts').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-cert]') : null; if (!b) return;
      var id = b.getAttribute('data-cert'), i = G.certs.indexOf(id);
      if (i >= 0) G.certs.splice(i, 1); else G.certs.push(id);
      lsSet(); renderCerts(); renderAll();
    });
    $('geoLangTabs').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-geo-lang]') : null; if (!b) return;
      G.lang = b.getAttribute('data-geo-lang'); lsSet(); renderOut();
    });
    $('geoBuild').addEventListener('click', function () { syncFromInputs(); lsSet(); renderAll(); toast('인증·스펙 소개서와 바이어 Q&A를 다시 만들었습니다.'); });
    $('geoFromBrand').addEventListener('click', function () {
      var bb = $('bBrand'), bp = $('bProduct'), bu = $('bUsp');
      if (bb && bb.value && !G.brand) { G.brand = bb.value; $('geoBrand').value = bb.value; }
      if (bp && bp.value && !G.product) { G.product = bp.value; $('geoProduct').value = bp.value; }
      if (bu && bu.value && !G.usp) { G.usp = bu.value; $('geoUsp').value = bu.value; }
      syncFromInputs(); lsSet(); renderAll();
      toast('브랜드 카드의 브랜드·제품명·USP를 가져왔습니다.');
    });
    $('geoClear').addEventListener('click', function () {
      G.brand = ''; G.product = ''; G.company = ''; G.contact = ''; G.usp = '';
      G.specs = DEFAULT_SPECS.slice(); G.certs = []; G.moq = 1000; G.lead = 30; G.fob = 12.5; G.ship = '1 unit / individual carton';
      fillInputs(); lsSet(); renderAll(); toast('입력을 기본값으로 되돌렸습니다.');
    });
    $('geoCopy').addEventListener('click', function () { copyText(G.lang === 'ja' ? buildJA() : buildEN(), (G.lang === 'ja' ? '일문' : '영문') + ' 소개서·Q&A를 복사했습니다.'); });
    $('geoTxt').addEventListener('click', function () { download('HitMatch_B2B_GEO_sheet_' + todayYMD().replace(/-/g, '') + '.txt', '\ufeff' + buildBoth(), 'text/plain'); });
    $('geoHtml').addEventListener('click', function () { download('HitMatch_B2B_GEO_sheet_' + todayYMD().replace(/-/g, '') + '.html', geoHtml(), 'text/html'); });
  }

  window.__hitmatchGeoRender = function () { try { syncFromInputs(); renderAll(); } catch (e) {} };
  window.__hitmatchGeo = { buildEN: buildEN, buildJA: buildJA, check: checkList, state: function () { return JSON.parse(JSON.stringify(G)); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
