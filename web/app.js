/* 大后方 · Object Anchors + Impulse Guard */

const STORAGE_KEY = 'rearbase_v1';

const DEFAULT_STATE = {
  pts: 650,
  savedTotal: 284,
  declines: 3,
  currentSpaceId: 'master',
  currentItemId: null,
  analytics: [
    { name: 'Sony WH-1000XM5', price: 349, result: 'saved', pts: 350, ago: '3周前' },
    { name: 'Dyson 吹风机', price: 430, result: 'saved', pts: 430, ago: '1月前' },
    { name: 'AirPods Pro 2', price: 249, result: 'dopamine', pts: 0, ago: '6周前' },
    { name: 'Lululemon 瑜伽裤', price: 128, result: 'saved', pts: 128, ago: '2月前' },
  ],
  frozen: [
    { id: 'f1', emoji: '💻', name: 'iPad Pro M4 11寸', price: 1099, source: 'Apple Store', frozenAt: Date.now() - 44 * 3600000, hoursTotal: 24, duplicate: '书桌区已有 iPad mini 存档' },
    { id: 'f2', emoji: '👟', name: 'Nike Air Max 97 白银', price: 180, source: 'Nike.com', frozenAt: Date.now() - 6 * 3600000, hoursTotal: 24 },
  ],
  spaces: [
    { id: 'master', emoji: '🛏️', name: '主卧', items: 12, containers: 3, confidence: 82 },
    { id: 'kitchen', emoji: '🍳', name: '厨房', items: 8, containers: 2, confidence: 91 },
    { id: 'desk', emoji: '📚', name: '书桌区', items: 7, containers: 1, confidence: 54 },
  ],
  widgets: [
    { emoji: '🧼', name: '无菌枕巾', sub: '主卧 · 剩 9 张' },
    { emoji: '🥑', name: '纯奶酪条', sub: '冰箱 2 层 · 3 根' },
    { emoji: '🫙', name: 'MCT 油', sub: '厨房 · 84% 置信' },
    { emoji: '🐾', name: 'Maple 雨衣', sub: '玄关 · 顶层' },
  ],
  containers: [
    { emoji: '🪞', name: '主卧镜柜后层', items: 3, confirmed: '3天前' },
    { emoji: '👗', name: '主卧衣柜第三格', items: 2, confirmed: '今天' },
    { emoji: '🧊', name: '厨房冰箱第二层', items: 2, confirmed: '1天前' },
  ],
  items: [
    { id: 'i1', spaceId: 'master', container: '容器·镜柜后层', emoji: '🌬️', name: 'Maple 止痒喷雾', loc: '镜子后第二层·底层被压', category: '护理', price: 18, expiry: '2026-06-14', pao: '12M', paoWeeks: 3, confidence: 73, spec: '100ml · 喷雾瓶', purchased: '2026-04-10', note: '被压在护手霜下面，左侧那瓶', kw: ['止痒', '喷雾', 'maple', '狗'] },
    { id: 'i2', spaceId: 'master', container: '容器·镜柜后层', emoji: '🧴', name: 'Innisfree 视黄醇精华', loc: '镜柜第一层', category: '护肤', price: 42, expiry: '2026-06-10', pao: '6M', paoMonths: 5, confidence: 65, kw: ['精华', '视黄醇', '护肤'] },
    { id: 'i3', spaceId: 'master', container: '容器·衣柜第三格', emoji: '🧼', name: '无菌枕巾（备用）', loc: '衣柜第三格·顶层', category: '寝具', qty: 9, confidence: 96, kw: ['枕巾', '无菌'] },
    { id: 'i4', spaceId: 'master', container: '容器·衣柜第三格', emoji: '💊', name: '维生素 D3+K2', loc: '衣柜第三格·中层', category: '补剂', price: 28, expiry: '2026-09-01', confidence: 88, kw: ['维生素', 'd3', 'k2'] },
    { id: 'i5', spaceId: 'kitchen', container: '冰箱', emoji: '🧀', name: '纯奶酪条', loc: '冰箱 2 层', category: '食品', confidence: 90, kw: ['奶酪', '食品'] },
    { id: 'i6', spaceId: 'desk', container: '书桌', emoji: '📒', name: 'CFA 草稿本', loc: '书桌椅子上', category: '文具', confidence: 45, kw: ['cfa', '草稿', '笔记'] },
  ],
};

let state = loadState();
let selectedLayer = '顶层';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw), items: JSON.parse(raw).items || DEFAULT_STATE.items };
  } catch (_) { /* ignore */ }
  return structuredClone(DEFAULT_STATE);
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  refreshPtsUI();
}

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const d = Math.ceil((new Date(dateStr) - new Date()) / 86400000);
  return d;
}

function expiryTag(item) {
  const d = daysUntil(item.expiry);
  if (d == null) return '';
  if (d <= 3) return `<span class="tag t-exp">紧急·${d}天</span>`;
  if (d <= 14) return `<span class="tag t-exp">${d}天后到期</span>`;
  return `<span class="tag t-ok">充裕·${d}天</span>`;
}

function confClass(c) {
  if (c >= 80) return 'cf-hi';
  if (c >= 60) return 'cf-md';
  return 'cf-lo';
}

// ── Navigation ──
function goPage(id) {
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if (id === 'pg-stats') renderStats();
  if (id === 'pg-impulse') renderFrozen();
  if (id === 'pg-ig-analytics') renderAnalytics();
}

function switchTab(name) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.remove('on'));
  const map = { home: 'pg-home', stats: 'pg-stats', impulse: 'pg-impulse', scan: 'pg-scan' };
  if (map[name]) goPage(map[name]);
  const el = document.getElementById('t-' + name);
  if (el) el.classList.add('on');
}

// ── Sheets ──
function openSheet(id) {
  document.getElementById(id).classList.add('open');
}

function closeSheet(id) {
  document.getElementById(id).classList.remove('open');
  if (id === 'sh-add') resetAdd();
}

document.querySelectorAll('.overlay').forEach((o) => {
  o.addEventListener('click', (e) => {
    if (e.target === o) o.classList.remove('open');
  });
});

// ── Render home ──
function renderHome() {
  const expiring = state.items.filter((i) => {
    const d = daysUntil(i.expiry);
    return d != null && d <= 14;
  }).sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry));

  const banner = document.getElementById('expBanner');
  const bannerText = document.getElementById('expBannerText');
  if (expiring.length) {
    banner.style.display = 'flex';
    bannerText.innerHTML = `<strong style="color:var(--red)">${expiring.length} 件物品即将过期</strong> · ${expiring.slice(0, 2).map((i) => `${i.name.split(' ').slice(-1)[0] || i.name} ${daysUntil(i.expiry)} 天`).join(' · ')}`;
  } else {
    banner.style.display = 'none';
  }

  document.getElementById('homeSub').textContent = `Object Anchors · ${state.spaces.length} spaces`;
  document.getElementById('widgetRow').innerHTML = state.widgets.map((w) =>
    `<div class="wchip"><div class="wchip-icon">${w.emoji}</div><div class="wchip-name">${w.name}</div><div class="wchip-sub">${w.sub}</div></div>`
  ).join('');

  document.getElementById('spaceList').innerHTML = state.spaces.map((s) => {
    const cc = confClass(s.confidence);
    const color = s.confidence >= 80 ? 'var(--green)' : s.confidence >= 60 ? 'var(--yellow)' : 'var(--orange)';
    return `<div class="spcard" onclick="openSpace('${s.id}')">
      <div style="display:flex;justify-content:space-between;margin-bottom:10px;">
        <span style="font-size:16px;font-weight:700;">${s.emoji} ${s.name}</span>
        <span style="font-size:10px;color:var(--text3);background:var(--surface3);padding:2px 8px;border-radius:10px;">${s.items}件·${s.containers}容器</span>
      </div>
      <div style="font-size:10px;color:var(--text3);margin-bottom:4px;display:flex;justify-content:space-between;"><span>总置信度</span><span style="color:${color};">${s.confidence}%</span></div>
      <div class="cbar"><div class="cfill ${cc}" style="width:${s.confidence}%"></div></div>
    </div>`;
  }).join('');
}

function openSpace(spaceId) {
  state.currentSpaceId = spaceId;
  const space = state.spaces.find((s) => s.id === spaceId);
  document.getElementById('spaceTitle').textContent = `${space.emoji} ${space.name}`;
  document.getElementById('spaceSub').textContent = `${space.items}件·${space.containers}容器`;

  const items = state.items.filter((i) => i.spaceId === spaceId);
  const groups = {};
  items.forEach((i) => {
    const k = i.container || '其他';
    if (!groups[k]) groups[k] = [];
    groups[k].push(i);
  });

  let html = '';
  Object.entries(groups).forEach(([container, list]) => {
    html += `<div class="stitle">${container}</div>`;
    list.forEach((item) => {
      const ring = daysUntil(item.expiry) != null && daysUntil(item.expiry) <= 14 ? 'ring' : '';
      html += `<div class="card"><div class="icard" onclick="openDetail('${item.id}')">
        <div class="ithumb ${ring}">${item.emoji}</div>
        <div class="iinfo">
          <div class="iname">${item.name}</div>
          <div class="iloc">📍 ${item.loc}</div>
          <div class="itags">${item.category ? `<span class="tag t-cat">${item.category}</span>` : ''}${expiryTag(item)}${item.confidence ? `<span class="tag t-ok">✓ ${item.confidence}%</span>` : ''}</div>
        </div>
        <div class="iprice">${item.qty ? '×' + item.qty : item.price ? '$' + item.price : ''}</div>
      </div></div>`;
    });
  });

  document.getElementById('spaceScroll').innerHTML = html || '<p style="color:var(--text3);font-size:13px;">暂无物品，点击底部 📷 存档</p>';
  goPage('pg-space');
}

function openDetail(itemId) {
  state.currentItemId = itemId;
  const item = state.items.find((i) => i.id === itemId);
  if (!item) return;

  const d = daysUntil(item.expiry);
  document.getElementById('detailScroll').innerHTML = `
    <div class="dhero">
      <div style="font-size:60px;">${item.emoji}</div>
      <div style="font-size:18px;font-weight:700;">${item.name}</div>
      <div style="font-size:12px;color:var(--text3);">${item.loc}</div>
      <div class="itags" style="justify-content:center;">${item.category ? `<span class="tag t-cat">${item.category}</span>` : ''}${expiryTag(item)}</div>
    </div>
    ${item.confidence ? `<div style="margin-bottom:14px;"><div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text3);margin-bottom:4px;"><span>视觉置信度</span><span>${item.confidence}%</span></div><div class="cbar" style="height:5px;"><div class="cfill ${confClass(item.confidence)}" style="width:${item.confidence}%"></div></div></div>` : ''}
    ${item.price ? `<div class="drow"><span class="drow-l">💰 价格</span><span class="drow-v">$${item.price.toFixed(2)}</span></div>` : ''}
    ${item.spec ? `<div class="drow"><span class="drow-l">📏 规格</span><span class="drow-v">${item.spec}</span></div>` : ''}
    ${item.purchased ? `<div class="drow"><span class="drow-l">📅 购入</span><span class="drow-v">${item.purchased}</span></div>` : ''}
    ${item.expiry ? `<div class="drow"><span class="drow-l">⏰ 过期</span><span class="drow-v" style="color:var(--orange);">${item.expiry}${d != null ? ' · ' + d + '天后' : ''}</span></div>` : ''}
    ${item.pao ? `<div class="drow"><span class="drow-l">🧴 PAO</span><span class="drow-v">${item.pao}</span></div>` : ''}
    ${item.note ? `<div style="margin:13px 0 7px;font-size:10px;font-weight:600;color:var(--text3);text-transform:uppercase;">存档备注</div><div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:12px;font-size:12px;color:var(--text2);line-height:1.6;border-left:3px solid var(--orange);">${item.note}</div>` : ''}
    <button class="btn-ghost" style="margin-top:12px;" onclick="confirmItem('${item.id}')">🔄 刷新确认</button>
    <button class="btn-danger" style="margin-top:8px;" onclick="fadeItem('${item.id}')">🌫️ 无感消逝</button>
  `;

  document.getElementById('editForm').innerHTML = `
    <div class="fg"><div class="fl">物品名称</div><input class="fi" id="eName" value="${item.name}"></div>
    <div class="fg"><div class="fl">📍 位置</div><input class="fi" id="eLoc" value="${item.loc}"></div>
    <div class="fg"><div class="fl">💰 价格</div><input class="fi" id="ePrice" type="number" value="${item.price || ''}"></div>
    <div class="fg"><div class="fl">⏰ 过期</div><input class="fi" id="eExp" type="date" value="${item.expiry || ''}"></div>
    <button class="btn-main" onclick="saveEdit()">保存</button>
  `;

  goPage('pg-detail');
}

function confirmItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (item) { item.confidence = 100; persist(); openDetail(id); }
  showToast('✓ 置信度归位 100%');
}

function fadeItem(id) {
  state.items = state.items.filter((i) => i.id !== id);
  persist();
  renderHome();
  goPage('pg-space');
  showToast('🌫️ 已消逝·无逾期记录');
}

function saveEdit() {
  const item = state.items.find((i) => i.id === state.currentItemId);
  if (!item) return;
  item.name = document.getElementById('eName').value;
  item.loc = document.getElementById('eLoc').value;
  item.price = parseFloat(document.getElementById('ePrice').value) || item.price;
  item.expiry = document.getElementById('eExp').value || item.expiry;
  persist();
  closeSheet('sh-edit');
  openDetail(item.id);
  showToast('✓ 已更新');
}

// ── Stats ──
function renderStats() {
  const total = state.items.length;
  const value = state.items.reduce((s, i) => s + (i.price || 0), 0);
  const expiring = state.items.filter((i) => { const d = daysUntil(i.expiry); return d != null && d <= 14; }).length;
  const avgConf = Math.round(state.items.reduce((s, i) => s + (i.confidence || 80), 0) / Math.max(total, 1));

  const cats = {};
  state.items.forEach((i) => {
    const c = i.category || '其他';
    cats[c] = (cats[c] || 0) + 1;
  });
  const maxCat = Math.max(...Object.values(cats), 1);

  document.getElementById('statsScroll').innerHTML = `
    <div class="stat-grid">
      <div class="scard"><div class="snum" style="color:var(--accent2);">${total}</div><div class="slabel">📦 总物品</div></div>
      <div class="scard"><div class="snum" style="color:var(--green);">$${value}</div><div class="slabel">💰 资产估值</div></div>
      <div class="scard"><div class="snum" style="color:var(--orange);">${expiring}</div><div class="slabel">⏰ 即将过期</div></div>
      <div class="scard"><div class="snum" style="color:var(--green);">${avgConf}%</div><div class="slabel">👁️ 平均置信</div></div>
    </div>
    <div class="stitle">分类分布</div>
    ${Object.entries(cats).map(([label, count]) =>
      `<div class="cbar-row"><span class="cbar-label">${label}</span><div class="cbar-track"><div class="cbar-fill" style="width:${(count / maxCat) * 100}%;background:linear-gradient(90deg,var(--accent),var(--accent2));"></div></div><span class="cbar-val">${count}件</span></div>`
    ).join('')}
    <div class="stitle">⏰ 过期追踪</div>
    ${state.items.filter((i) => i.expiry).sort((a, b) => daysUntil(a.expiry) - daysUntil(b.expiry)).map((i) => {
      const d = daysUntil(i.expiry);
      const badge = d <= 3 ? 'eu' : d <= 14 ? 'es' : 'eo';
      const label = d <= 3 ? `紧急·${d}天` : d <= 14 ? `即将·${d}天` : `充裕·${d}天`;
      return `<div class="eitem"><div class="eitem-info"><div class="eitem-name">${i.name}</div><div class="eitem-date">${i.expiry}</div></div><span class="ebadge ${badge}">${label}</span></div>`;
    }).join('')}
  `;
}

// ── Impulse Guard ──
function renderFrozen() {
  document.getElementById('igSaved').textContent = '$' + state.savedTotal;
  document.getElementById('igPts').textContent = state.pts;
  document.getElementById('igSub').textContent = `${state.analytics.length} 次冲动 · ${state.declines} 次成功放下`;

  document.getElementById('frozenList').innerHTML = state.frozen.map((f) => {
    const elapsed = Date.now() - f.frozenAt;
    const totalMs = f.hoursTotal * 3600000;
    const remain = Math.max(0, totalMs - elapsed);
    const pct = Math.min(100, (elapsed / totalMs) * 100);
    const hrs = Math.floor(remain / 3600000);
    const mins = Math.floor((remain % 3600000) / 60000);
    return `<div class="frozen-card" onclick="openFrozenDetail('${f.id}')">
      <div class="fc-top">
        <div class="fc-img">${f.emoji}</div>
        <div class="fc-info">
          <div class="fc-name">${f.name}</div>
          <div class="fc-price">$${f.price.toLocaleString()}</div>
          <div class="fc-source">${f.source}</div>
        </div>
      </div>
      <div class="fc-timer">
        <div style="font-size:11px;color:var(--text3);">冷冻剩余</div>
        <div class="fc-timer-bar"><div class="fc-timer-fill" style="width:${100 - pct}%"></div></div>
        <div class="fc-timer-text">${hrs}h ${mins}m</div>
      </div>
      ${f.duplicate ? `<div class="aob"><div class="aob-dot"></div><div class="aob-text">⚠ 大后方雷达：${f.duplicate}</div></div>` : ''}
    </div>`;
  }).join('');
}

function openFrozenDetail(id) {
  const f = state.frozen.find((x) => x.id === id);
  if (!f) return;
  document.getElementById('frozenSheetTitle').textContent = f.name;
  document.getElementById('frozenSheetBody').innerHTML = `
    <div style="text-align:center;padding:16px 0;"><div style="font-size:52px;">${f.emoji}</div><div style="font-size:20px;font-weight:800;color:var(--red);">$${f.price.toLocaleString()}</div></div>
    <div class="dec-row">
      <button class="dec-no" onclick="igDecline('sh-frozen-detail','${f.name}',${f.price})">✓ 不买了 · +${f.price}PTS</button>
      <button class="dec-yes" onclick="closeSheet('sh-frozen-detail');goPage('pg-fox-lock')">继续冻着</button>
    </div>
  `;
  openSheet('sh-frozen-detail');
}

function renderAnalytics() {
  document.getElementById('analyticsScroll').innerHTML = `
    <div class="stat-grid">
      <div class="scard"><div class="snum" style="color:var(--green);">$${state.savedTotal}</div><div class="slabel">✅ 本月拦截</div></div>
      <div class="scard"><div class="snum" style="color:var(--fox2);">${state.pts}</div><div class="slabel">⬡ 积累积分</div></div>
    </div>
    <div class="stitle">近期记录</div>
    ${state.analytics.map((a) => {
      const result = a.result === 'saved' ? `<div class="ag-result ag-saved">✓ 没买 +${a.pts}PTS</div>` : `<div class="ag-result" style="color:var(--text2);">🧠 多巴胺体验预支</div>`;
      return `<div class="ag-item"><div><div class="ag-name">${a.name}</div><div class="ag-sub">$${a.price} · ${a.ago}</div></div>${result}</div>`;
    }).join('')}
    <div class="insight">记录不是为了评判你，是为了让你看见自己正在慢慢学会暂停。</div>
  `;
}

function igDecline(sheetId, name, amount) {
  const ptsGain = typeof amount === 'number' ? amount : parseInt(String(amount).replace(/[^0-9]/g, ''), 10) || 50;
  state.pts += ptsGain;
  state.savedTotal += ptsGain;
  state.declines += 1;
  state.analytics.unshift({ name, price: ptsGain, result: 'saved', pts: ptsGain, ago: '刚刚' });
  persist();
  closeSheet(sheetId);
  showToast(`🎉 拦截成功！+${ptsGain} PTS`);
  renderFrozen();
}

function refreshPtsUI() {
  const t = '⬡ ' + state.pts + ' PTS';
  const badge = document.getElementById('ptsBadge');
  const shop = document.getElementById('shopPts');
  const ig = document.getElementById('igPts');
  if (badge) badge.textContent = t;
  if (shop) shop.textContent = t;
  if (ig) ig.textContent = state.pts;
}

function redeemReward(name, cost) {
  if (state.pts < cost) { showToast('⚠ PTS 不足，继续拦截冲动来积累！'); return; }
  state.pts -= cost;
  persist();
  showToast('🎁 已兑换：' + name);
}

function completeBreath() {
  state.pts += 20;
  persist();
  goPage('pg-impulse');
  showToast('✓ 呼吸练习完成 +20 PTS');
}

// ── Search ──
function liveSearch(q) {
  const out = document.getElementById('searchOut');
  if (!q.trim()) { out.style.display = 'none'; return; }
  const ql = q.toLowerCase();
  const found = state.items.filter((i) =>
    i.name.toLowerCase().includes(ql) ||
    (i.kw && i.kw.some((k) => k.includes(ql) || ql.includes(k)))
  );
  if (!found.length) { out.style.display = 'none'; return; }
  out.style.display = 'block';
  out.innerHTML = `<div class="stitle">🔍 结果·${found.length}件</div>` +
    found.map((i) => `<div class="card icard" onclick="openDetail('${i.id}')"><div class="ithumb">${i.emoji}</div><div class="iinfo"><div class="iname">${i.name}</div><div class="iloc">📍 ${i.loc}</div></div></div>`).join('');
}

// ── Add item ──
function resetAdd() {
  ['sadd-upload', 'sadd-loading', 'sadd-result', 'sadd-manual'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
  document.getElementById('sadd-upload').style.display = 'block';
  const inp = document.getElementById('addInput');
  if (inp) inp.value = '';
}

function showManual() {
  document.getElementById('sadd-upload').style.display = 'none';
  document.getElementById('sadd-manual').style.display = 'block';
}

document.getElementById('layerPick')?.addEventListener('click', (e) => {
  const lo = e.target.closest('.lo');
  if (!lo) return;
  document.querySelectorAll('#layerPick .lo').forEach((o) => o.classList.remove('sel'));
  lo.classList.add('sel');
  selectedLayer = lo.dataset.layer;
});

function handleScanPhoto(e) {
  handleAddPhoto(e);
  openSheet('sh-add');
}

function handleAddPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const dataUrl = ev.target.result;
    document.getElementById('sadd-upload').style.display = 'none';
    document.getElementById('sadd-loading').style.display = 'block';
    document.getElementById('prev2').innerHTML = `<img src="${dataUrl}" alt="preview"><button class="retake" onclick="resetAdd()">重拍</button>`;
    analyzeImage(dataUrl, file.type, (result) => {
      document.getElementById('sadd-loading').style.display = 'none';
      document.getElementById('sadd-result').style.display = 'block';
      document.getElementById('aiN').value = result.name || '';
      document.getElementById('aiC').value = result.category || '';
      document.getElementById('aiPAO').value = result.pao || '';
      if (result.expiry) document.getElementById('fExp').value = result.expiry;
      if (result.spec) document.getElementById('fSpec').value = result.spec;
      if (result.price) document.getElementById('fPrice').value = result.price;
    });
  };
  reader.readAsDataURL(file);
}

async function analyzeImage(dataUrl, mimeType, cb) {
  const api = window.STORAGE_API;
  const b64 = dataUrl.split(',')[1];

  if (api) {
    try {
      const resp = await fetch(api + '/api/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: b64, mimeType }),
      });
      if (resp.ok) { cb(await resp.json()); return; }
    } catch (_) { /* fall through */ }
  }

  // On-device demo recognition
  setTimeout(() => {
    cb({
      name: '待确认物品',
      category: '其他',
      description: '已拍照，请确认名称',
      pao: '',
      expiry: '',
      spec: '',
      price: '',
    });
  }, 1200);
}

function saveItem() {
  const name = document.getElementById('aiN').value.trim();
  if (!name) { showToast('请填写物品名称'); return; }
  state.items.push({
    id: 'i' + Date.now(),
    spaceId: state.currentSpaceId || 'master',
    container: '新存档',
    emoji: '📦',
    name,
    loc: (document.getElementById('fLoc').value || '未指定') + '·' + selectedLayer,
    category: document.getElementById('aiC').value || '其他',
    price: parseFloat(document.getElementById('fPrice').value) || undefined,
    expiry: document.getElementById('fExp').value || undefined,
    pao: document.getElementById('aiPAO').value || undefined,
    spec: document.getElementById('fSpec').value || undefined,
    confidence: 85,
    kw: name.toLowerCase().split(/\s+/),
  });
  persist();
  renderHome();
  closeSheet('sh-add');
  showToast('⚡ 已存档·记忆已卸载');
}

function saveManualItem() {
  const name = document.getElementById('mName').value.trim();
  if (!name) { showToast('请填写物品名称'); return; }
  state.items.push({
    id: 'i' + Date.now(),
    spaceId: 'master',
    container: '手动存档',
    emoji: '📦',
    name,
    loc: document.getElementById('mLoc').value || '未指定',
    price: parseFloat(document.getElementById('mPrice').value) || undefined,
    expiry: document.getElementById('mExp').value || undefined,
    confidence: 70,
    kw: [name.toLowerCase()],
  });
  persist();
  renderHome();
  closeSheet('sh-add');
  showToast('⚡ 已存档');
}

function doomDone() {
  state.pts += 50;
  persist();
  showToast('🎉 完成！+50 PTS 已充能');
}

// ── Containers on scan page ──
function renderContainers() {
  document.getElementById('containerList').innerHTML = state.containers.map((c) =>
    `<div class="card" style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
      <div style="font-size:28px;">${c.emoji}</div>
      <div style="flex:1;"><div style="font-size:13px;font-weight:600;">${c.name}</div><div style="font-size:11px;color:var(--text3);">${c.items}件物品 · ${c.confirmed}确认</div></div>
      <div style="font-size:10px;color:var(--green);font-weight:600;">⬡ QR绑定</div>
    </div>`
  ).join('');
}

// ── Toast & clock ──
function showToast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.getElementById('app').appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

function tick() {
  const now = new Date();
  document.getElementById('clock').textContent =
    now.getHours() + ':' + (now.getMinutes() < 10 ? '0' : '') + now.getMinutes();
}

// ── QR decoration ──
(function initQr() {
  const g = document.getElementById('qrDeco');
  if (!g) return;
  for (let i = 0; i < 49; i++) {
    const c = document.createElement('div');
    c.style.cssText = 'background:white;border-radius:1px;opacity:' + (Math.random() > 0.4 ? '1' : '0');
    g.appendChild(c);
  }
})();

// ── Breath timer ──
(function initBreath() {
  const phases = [{ label: '吸气', dur: 4 }, { label: '屏息', dur: 2 }, { label: '呼气', dur: 6 }, { label: '屏息', dur: 2 }];
  let pi = 0, sec = phases[0].dur, total = 180;
  setInterval(() => {
    sec--;
    if (sec <= 0) { pi = (pi + 1) % phases.length; sec = phases[pi].dur; }
    total = Math.max(0, total - 1);
    const bl = document.getElementById('breathLabel');
    const bc = document.getElementById('breathCount');
    if (bl) bl.textContent = phases[pi].label;
    if (bc) { const m = Math.floor(total / 60), s = total % 60; bc.textContent = '剩余 ' + m + ':' + (s < 10 ? '0' : '') + s; }
  }, 1000);
})();

// ── Capacitor init (injected globally in native shell) ──
function initNative() {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return;
  const StatusBar = cap.Plugins?.StatusBar;
  if (StatusBar?.setStyle) StatusBar.setStyle({ style: 'DARK' });
}

// ── Boot ──
tick();
setInterval(tick, 30000);
renderHome();
renderContainers();
refreshPtsUI();
initNative();
