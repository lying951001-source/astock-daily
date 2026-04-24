// ========== State ==========
let state = {
  theme: 'dark',
  data: null,
  currentDate: new Date()
};

// ========== Init ==========
document.addEventListener('DOMContentLoaded', init);

async function init() {
  // Theme
  const savedTheme = localStorage.getItem('astock-daily-theme') || 'dark';
  setTheme(savedTheme);

  // Date picker
  setupDatePicker();

  // Load data
  await loadData(formatDateISO(state.currentDate));

  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
}

// ========== Theme ==========
function setTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('astock-daily-theme', theme);
}

function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

// ========== Date Picker ==========
function setupDatePicker() {
  const picker = document.getElementById('datePicker');
  const today = new Date();
  picker.value = formatDateISO(today);
  picker.max = formatDateISO(today);
  picker.min = '2026-01-01'; // Could be dynamic based on available archives

  picker.addEventListener('change', (e) => {
    const selectedDate = new Date(e.target.value + 'T00:00:00');
    state.currentDate = selectedDate;
    loadData(formatDateISO(selectedDate));
  });
}

function formatDateISO(date) {
  return date.toISOString().split('T')[0];
}

function formatDateChinese(dateStr) {
  const days = ['日', '一', '二', '三', '四', '五', '六'];
  const date = new Date(dateStr + 'T00:00:00');
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const day = days[date.getDay()];
  return `${y}年${m}月${d}日 星期${day}`;
}

function formatTimeChinese(isoStr) {
  if (!isoStr) return '';
  const date = new Date(isoStr);
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

// ========== Data Loading ==========
async function loadData(dateStr) {
  const main = document.getElementById('mainContent');
  const loading = document.getElementById('loading');

  main.innerHTML = `
    <div class="loading" id="loading">
      <div class="loading-spinner"></div>
      <span>正在加载数据...</span>
    </div>
  `;

  try {
    // Try today's index first, then archive
    let url = dateStr === formatDateISO(new Date())
      ? 'data/index.json'
      : `data/archive/${dateStr}.json`;

    const res = await fetch(url);
    if (!res.ok) throw new Error('Not found');

    state.data = await res.json();
    render();
  } catch (e) {
    main.innerHTML = `
      <div class="no-data">
        <div class="no-data-icon">○</div>
        <div>暂无 ${formatDateChinese(dateStr)} 的数据</div>
        <div style="font-size: 0.8rem; margin-top: 0.5rem; opacity: 0.7;">请选择其他日期查看历史日报</div>
      </div>
    `;
    document.getElementById('dateDisplay').textContent = formatDateChinese(dateStr);
    document.getElementById('tickerContent').innerHTML = '';
    document.getElementById('genTime').textContent = '';
  }
}

// ========== Render ==========
function render() {
  const data = state.data;
  const main = document.getElementById('mainContent');
  const ticker = document.getElementById('tickerContent');
  const dateDisplay = document.getElementById('dateDisplay');
  const genTime = document.getElementById('genTime');

  // Date display
  dateDisplay.textContent = formatDateChinese(data.date);

  // Gen time
  if (data.generatedAt) {
    genTime.textContent = `生成时间: ${formatTimeChinese(data.generatedAt)}`;
  }

  // Ticker
  if (data.globalMarkets) {
    const tickerHTML = data.globalMarkets.map(m => `
      <span class="ticker-item">
        <span class="ticker-name">${m.name}</span>
        <span class="ticker-val">${m.value}</span>
        <span class="ticker-chg ${m.direction}">${m.change}</span>
      </span>
    `).join('');
    // Duplicate for seamless scroll
    ticker.innerHTML = tickerHTML + tickerHTML;
  }

  // Main content
  main.innerHTML = `
    ${renderSentiment(data)}
    ${renderHotNews(data)}
    ${renderGlobalMarkets(data)}
    ${renderResearchReports(data)}
  `;
}

function renderSentiment(data) {
  if (!data.marketSentiment) return '';

  const s = data.marketSentiment;
  const badgeClass = s.aShareOutlook === '偏多' ? 'bull' : s.aShareOutlook === '偏空' ? 'bear' : 'neutral';
  const factorsHTML = (s.keyFactors || []).map(f => `<span class="sentiment-factor">${f}</span>`).join('');

  return `
    <div class="sentiment-strip">
      <div class="sentiment-summary">${s.summary || ''}</div>
      <span class="sentiment-badge ${badgeClass}">${s.aShareOutlook || '中性'}</span>
      ${factorsHTML ? `<div class="sentiment-factors">${factorsHTML}</div>` : ''}
    </div>
  `;
}

function renderHotNews(data) {
  if (!data.hotNews || data.hotNews.length === 0) return '';

  const items = data.hotNews.map(n => `
    <div class="news-card">
      <div class="news-rank">${String(n.rank).padStart(2, '0')}</div>
      <div class="news-body">
        <div class="news-meta">
          <span class="news-category">${n.category || '新闻'}</span>
          ${n.impact ? `<span class="news-impact ${n.impact}">${n.impact === 'positive' ? '利好' : n.impact === 'negative' ? '利空' : '中性'}</span>` : ''}
        </div>
        <div class="news-title">
          ${n.url ? `<a href="${n.url}" target="_blank" rel="noopener">${n.title}</a>` : n.title}
        </div>
        <div class="news-summary">${n.summary}</div>
        <div class="news-meta" style="margin-top: 0.3rem;">
          ${n.relatedStocks && n.relatedStocks.length > 0
            ? `<div class="news-stocks">${n.relatedStocks.map(s => `<span class="news-stock-tag">${s}</span>`).join('')}</div>`
            : ''}
          ${n.source ? `<span class="news-source">来源: ${n.source}</span>` : ''}
        </div>
      </div>
    </div>
  `).join('');

  return `
    <section class="section">
      <div class="section-header">
        <span class="section-num">01</span>
        <h2 class="section-title">今日热闻</h2>
        <span class="section-title-en">HOT NEWS</span>
      </div>
      <div class="news-list">${items}</div>
    </section>
  `;
}

function renderGlobalMarkets(data) {
  if (!data.globalMarkets || data.globalMarkets.length === 0) return '';

  const items = data.globalMarkets.map(m => `
    <div class="market-card">
      <div class="market-name">${m.name}</div>
      <div class="market-value">${m.value}</div>
      <div class="market-change ${m.direction}">${m.change}</div>
    </div>
  `).join('');

  return `
    <section class="section">
      <div class="section-header">
        <span class="section-num">02</span>
        <h2 class="section-title">隔夜全球市场</h2>
        <span class="section-title-en">GLOBAL MARKETS</span>
      </div>
      <div class="market-grid">${items}</div>
    </section>
  `;
}

function renderResearchReports(data) {
  if (!data.researchReports || data.researchReports.length === 0) return '';

  const items = data.researchReports.map(r => `
    <div class="report-card">
      <div class="report-header">
        <span class="report-institution">${r.institution}</span>
        ${r.rating ? `<span class="report-rating ${r.rating === '买入' ? 'buy' : r.rating === '增持' ? 'buy' : r.rating === '中性' ? 'hold' : r.rating === '减持' ? 'sell' : 'hold'}">${r.rating}</span>` : ''}
        ${r.sector ? `<span class="report-sector">${r.sector}</span>` : ''}
      </div>
      <div class="report-title">${r.title}</div>
      <div class="report-summary">${r.summary}</div>
      ${r.targetStocks && r.targetStocks.length > 0
        ? `<div class="report-stocks">${r.targetStocks.map(s => `<span class="report-stock-tag">${s}</span>`).join('')}</div>`
        : ''}
    </div>
  `).join('');

  return `
    <section class="section">
      <div class="section-header">
        <span class="section-num">03</span>
        <h2 class="section-title">券商研报</h2>
        <span class="section-title-en">RESEARCH REPORTS</span>
      </div>
      <div class="report-list">${items}</div>
    </section>
  `;
}
