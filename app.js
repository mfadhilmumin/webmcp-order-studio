import { initWebMCPRuntime } from './webmcp-runtime.js';

const STORAGE_KEY_BRIEFS = 'webmcp-studio-briefs-v1';

const SERVICES = [
  {
    id: 'srv-landing',
    name: 'Landing Page Konversi Cepat',
    category: 'web',
    categoryLabel: 'Web Development',
    priceIdr: 3000000,
    durationWeeks: 1,
    description: 'Halaman promosi ringan, SEO teknis rapi, performa Lighthouse tinggi, dan siap integrasi formulir lead.'
  },
  {
    id: 'srv-webapp',
    name: 'Web App Fullstack (Laravel / TypeScript)',
    category: 'web',
    categoryLabel: 'Web Development',
    priceIdr: 7500000,
    durationWeeks: 4,
    description: 'Aplikasi operasional bisnis dengan dashboard admin, otentikasi berbasis peran, dan API terstruktur.'
  },
  {
    id: 'srv-webmcp',
    name: 'Integrasi WebMCP & AI Agent Workflow',
    category: 'ai',
    categoryLabel: 'AI & MCP Workflow',
    priceIdr: 4500000,
    durationWeeks: 2,
    description: 'Menjadikan website eksisting agent-ready lewat W3C WebMCP serta alur otomasi MCP dengan human approval.'
  },
  {
    id: 'srv-automation',
    name: 'Otomasi Operasional & Riset AI',
    category: 'ai',
    categoryLabel: 'AI & MCP Workflow',
    priceIdr: 6000000,
    durationWeeks: 2,
    description: 'Pipeline riset, sinkronisasi CRM/Sheets, dan generator draf konten dengan batas keamanan data.'
  },
  {
    id: 'srv-uiux',
    name: 'Audit & Redesign UI/UX Anti-Slop',
    category: 'uiux',
    categoryLabel: 'UI/UX & Audit',
    priceIdr: 3500000,
    durationWeeks: 1,
    description: 'Perombakan antarmuka agar bersih, manusiawi, aksesibel, bebas clutter, dan ramah layar mobile.'
  },
  {
    id: 'srv-design-system',
    name: 'Design System & Komponen Frontend',
    category: 'uiux',
    categoryLabel: 'UI/UX & Audit',
    priceIdr: 5000000,
    durationWeeks: 2,
    description: 'Token warna terang/gelap, tipografi konsisten, dan pustaka komponen siap pakai untuk tim dev.'
  }
];

const PACKAGE_PRICES = {
  landing: { label: 'Landing Page Konversi', basePrice: 3000000, baseWeeks: 1 },
  webapp: { label: 'Web App Laravel / TypeScript', basePrice: 7500000, baseWeeks: 3 },
  ai_workflow: { label: 'Integrasi AI Workflow & MCP', basePrice: 6000000, baseWeeks: 2 }
};

const FEATURE_PRICES = {
  auth: { label: 'Sistem Login & Role', price: 1200000, weeks: 0.5 },
  payment_gateway: { label: 'Payment Gateway', price: 1800000, weeks: 0.5 },
  ai_agent: { label: 'WebMCP / AI Agent', price: 2500000, weeks: 1 },
  cms: { label: 'Dashboard Admin & CMS', price: 1500000, weeks: 0.5 }
};

const PRESETS = {
  filter_affordable: {
    tool: 'filter_service_catalog',
    args: { category: 'all', maxBudgetIdr: 5000000, keyword: '' }
  },
  estimate_saas: {
    tool: 'estimate_web_project',
    args: {
      packageType: 'webapp',
      features: ['auth', 'payment_gateway', 'ai_agent'],
      urgency: 'fast'
    }
  },
  submit_brief: {
    tool: 'create_project_brief',
    args: {
      clientName: 'Kopi Sulsel Roastery',
      projectType: 'ai_workflow',
      budgetIdr: 6500000,
      contactEmail: 'ops@kopisulsel.example',
      summary: 'Ingin menambahkan WebMCP pada katalog grosir agar pembeli B2B bisa cek stok dan buat order langsung dari AI browser.'
    }
  },
  list_briefs: {
    tool: 'list_submitted_briefs',
    args: {}
  }
};

function formatRupiah(amount) {
  return 'Rp ' + Number(amount || 0).toLocaleString('id-ID');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function flashCard(cardId) {
  const el = document.getElementById(cardId);
  if (!el) return;
  el.classList.remove('agent-flash');
  void el.offsetWidth;
  el.classList.add('agent-flash');
  setTimeout(() => el.classList.remove('agent-flash'), 1800);
}

function loadBriefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BRIEFS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBriefs(list) {
  localStorage.setItem(STORAGE_KEY_BRIEFS, JSON.stringify(list));
}

function renderCatalog(items) {
  const grid = document.getElementById('serviceGrid');
  if (!items.length) {
    grid.innerHTML = '<div class="notice" style="grid-column:1/-1;">Tidak ada layanan yang cocok dengan filter tersebut.</div>';
    return;
  }

  grid.innerHTML = items.map((s) => `
    <article class="service-item">
      <div class="service-item-top">
        <span class="tag">${escapeHtml(s.categoryLabel)}</span>
        <span style="font-size:12px; color:var(--text-subtle);">${s.durationWeeks} minggu</span>
      </div>
      <h4 class="service-name">${escapeHtml(s.name)}</h4>
      <p class="service-desc">${escapeHtml(s.description)}</p>
      <div class="service-footer">
        <span class="price">${formatRupiah(s.priceIdr)}</span>
        <span style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-subtle);">${escapeHtml(s.id)}</span>
      </div>
    </article>
  `).join('');
}

function applyCatalogFilter({ keyword = '', category = 'all', maxBudgetIdr = null } = {}) {
  const kw = String(keyword || '').trim().toLowerCase();
  const cat = String(category || 'all').toLowerCase();
  const maxB = maxBudgetIdr !== null && maxBudgetIdr !== '' && Number(maxBudgetIdr) > 0 ? Number(maxBudgetIdr) : null;

  document.getElementById('searchKeyword').value = keyword || '';
  document.getElementById('categoryFilter').value = ['all', 'web', 'ai', 'uiux'].includes(cat) ? cat : 'all';
  document.getElementById('maxBudgetFilter').value = maxB ? String(maxB) : '';

  const filtered = SERVICES.filter((item) => {
    const matchCat = cat === 'all' || item.category === cat;
    const matchBudget = maxB === null || item.priceIdr <= maxB;
    const matchKw = !kw ||
      item.name.toLowerCase().includes(kw) ||
      item.description.toLowerCase().includes(kw) ||
      item.categoryLabel.toLowerCase().includes(kw);
    return matchCat && matchBudget && matchKw;
  });

  renderCatalog(filtered);
  return {
    matchedCount: filtered.length,
    appliedFilters: { keyword: kw, category: cat, maxBudgetIdr: maxB },
    services: filtered.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      priceIdr: s.priceIdr,
      durationWeeks: s.durationWeeks
    }))
  };
}

function calculateEstimate({ packageType = 'webapp', features = [], urgency = 'standard' } = {}) {
  const pkg = PACKAGE_PRICES[packageType] || PACKAGE_PRICES.webapp;
  const cleanFeatures = (Array.isArray(features) ? features : []).filter((f) => Boolean(FEATURE_PRICES[f]));
  const urgencyMultiplier = urgency === 'fast' ? 1.25 : 1;

  let subtotal = pkg.basePrice;
  let weeks = pkg.baseWeeks;
  const breakdown = [{ item: pkg.label, priceIdr: pkg.basePrice }];

  for (const key of cleanFeatures) {
    const f = FEATURE_PRICES[key];
    subtotal += f.price;
    weeks += f.weeks;
    breakdown.push({ item: f.label, priceIdr: f.price });
  }

  const totalIdr = Math.round(subtotal * urgencyMultiplier);
  const finalWeeks = urgency === 'fast' ? Math.max(1, Math.ceil(weeks * 0.75)) : Math.ceil(weeks);

  // Sinkronkan tampilan UI estimator
  document.getElementById('estPackage').value = PACKAGE_PRICES[packageType] ? packageType : 'webapp';
  document.getElementById('estUrgency').value = urgency === 'fast' ? 'fast' : 'standard';
  document.querySelectorAll('#featureCheckboxes input[type="checkbox"]').forEach((cb) => {
    cb.checked = cleanFeatures.includes(cb.value);
  });

  document.getElementById('estTotal').textContent = formatRupiah(totalIdr);
  document.getElementById('estDuration').textContent = `${finalWeeks} minggu`;
  document.getElementById('estModules').textContent = `${cleanFeatures.length} modul`;

  return {
    packageType,
    urgency,
    totalIdr,
    formattedTotal: formatRupiah(totalIdr),
    estimatedWeeks: finalWeeks,
    selectedFeatures: cleanFeatures,
    breakdown
  };
}

function renderBriefs() {
  const list = loadBriefs();
  const container = document.getElementById('briefList');
  document.getElementById('briefCount').textContent = String(list.length);

  if (!list.length) {
    container.innerHTML = '<div style="font-size:13px; color:var(--text-subtle);">Belum ada brief tersimpan. Isi formulir di atas atau jalankan skenario agen #3.</div>';
    return;
  }

  container.innerHTML = list.map((b) => `
    <div class="brief-row">
      <div>
        <h4>${escapeHtml(b.clientName)} &middot; <span style="font-weight:500; color:var(--text-muted);">${escapeHtml(b.projectType)}</span></h4>
        <p>${escapeHtml(b.summary)}</p>
        <p style="margin-top:4px; font-family:var(--font-mono); font-size:11.5px;">${escapeHtml(b.id)} &middot; ${escapeHtml(b.contactEmail)} &middot; ${formatRupiah(b.budgetIdr)}</p>
      </div>
      <span class="tag ${b.source === 'webmcp-agent' ? 'tag-accent' : ''}">${b.source === 'webmcp-agent' ? 'Via WebMCP' : 'Manual'}</span>
    </div>
  `).join('');
}

function addBrief(data, source = 'manual') {
  const list = loadBriefs();
  const record = {
    id: 'BRF-' + String(Date.now()).slice(-6),
    clientName: String(data.clientName || '').trim(),
    projectType: String(data.projectType || 'webapp').trim(),
    budgetIdr: Number(data.budgetIdr || 0),
    contactEmail: String(data.contactEmail || '').trim(),
    summary: String(data.summary || '').trim(),
    source,
    createdAt: new Date().toISOString()
  };

  list.unshift(record);
  saveBriefs(list);
  renderBriefs();

  const notice = document.getElementById('briefFormNotice');
  notice.hidden = false;
  notice.className = 'notice';
  notice.textContent = `Brief ${record.id} untuk ${record.clientName} berhasil disimpan (${source === 'webmcp-agent' ? 'dieksekusi via Declarative WebMCP' : 'input manual'}).`;

  return {
    status: 'saved',
    brief: record,
    totalQueuedBriefs: list.length
  };
}

function initThemeToggle() {
  const btn = document.getElementById('themeToggle');
  const label = document.getElementById('themeLabel');

  function syncLabel() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    label.textContent = current === 'dark' ? 'Terang' : 'Gelap';
  }

  syncLabel();
  btn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('webmcp-studio-theme', next);
    syncLabel();
  });
}

function initTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.tab-pane').forEach((pane) => {
        pane.classList.toggle('active', pane.id === `tab-${target}`);
      });
    });
  });
}

function renderRegistry(tools) {
  document.getElementById('toolCountBadge').textContent = `${tools.length} Tools Terdaftar`;

  const select = document.getElementById('simToolSelect');
  const prev = select.value;
  select.innerHTML = tools.map((t) => `<option value="${escapeHtml(t.name)}">${escapeHtml(t.name)} (${t.mode})</option>`).join('');
  if (prev && tools.some((t) => t.name === prev)) {
    select.value = prev;
  }

  const list = document.getElementById('registryList');
  list.innerHTML = tools.map((t) => `
    <div class="tool-card">
      <div class="tool-card-head">
        <span class="tool-name">${escapeHtml(t.name)}</span>
        <span class="tag ${t.mode === 'declarative' ? 'tag-accent' : ''}">${t.mode === 'declarative' ? 'Declarative HTML' : 'Imperative JS'}</span>
      </div>
      <p class="service-desc" style="margin-bottom:8px;">${escapeHtml(t.description)}</p>
      <pre class="code-block" style="margin:0; max-height:170px;">${escapeHtml(JSON.stringify(t.inputSchema, null, 2))}</pre>
    </div>
  `).join('');
}

function renderSnippet() {
  const snippet = `<!-- 1. Declarative WebMCP HTML Form -->
<form toolname="create_project_brief"
      tooldescription="Simpan brief order proyek baru">
  <input name="clientName" required
         toolparamdescription="Nama klien atau perusahaan" />
  <input name="budgetIdr" type="number" required
         toolparamdescription="Estimasi anggaran dalam Rupiah" />
  <button type="submit">Kirim Brief</button>
</form>

<script>
// 2. Imperative W3C WebMCP API (Chrome / Opera AI)
const ctx = document.modelContext || navigator.modelContext;
if (ctx && typeof ctx.registerTool === 'function') {
  await ctx.registerTool({
    name: 'estimate_web_project',
    description: 'Menghitung estimasi biaya & durasi proyek web.',
    inputSchema: {
      type: 'object',
      properties: {
        packageType: { type: 'string', enum: ['landing', 'webapp', 'ai_workflow'] },
        urgency: { type: 'string', enum: ['standard', 'fast'] }
      },
      required: ['packageType']
    },
    execute: async ({ packageType, urgency }) => {
      return calculateEstimate({ packageType, urgency });
    }
  });
}
<\/script>`;

  document.getElementById('snippetCode').textContent = snippet;
  document.getElementById('copySnippetBtn').addEventListener('click', async () => {
    const status = document.getElementById('copyStatus');
    try {
      await navigator.clipboard.writeText(snippet);
      status.textContent = 'Disalin ke clipboard.';
    } catch {
      status.textContent = 'Pilih dan salin manual dari kotak kode.';
    }
    setTimeout(() => { status.textContent = ''; }, 2500);
  });
}

async function bootstrap() {
  initThemeToggle();
  initTabs();
  renderCatalog(SERVICES);
  renderBriefs();
  renderSnippet();

  const runtime = initWebMCPRuntime();
  document.getElementById('runtimeText').textContent = runtime.runtimeLabel;

  // Daftarkan 3 Imperative WebMCP Tools via kontrak resmi document.modelContext.registerTool
  await document.modelContext.registerTool({
    name: 'filter_service_catalog',
    description: 'Menyaring katalog layanan web dan AI workflow berdasarkan kategori, kata kunci, atau batas anggaran (IDR) lalu memperbarui tampilan katalog secara langsung.',
    inputSchema: {
      type: 'object',
      properties: {
        keyword: { type: 'string', description: 'Kata kunci pencarian opsional (misal: Laravel, MCP, UI/UX)' },
        category: { type: 'string', enum: ['all', 'web', 'ai', 'uiux'], description: 'Kategori layanan' },
        maxBudgetIdr: { type: 'number', description: 'Batas maksimum anggaran dalam Rupiah' }
      }
    },
    execute: async (args) => {
      flashCard('catalogCard');
      return applyCatalogFilter(args || {});
    }
  });

  await document.modelContext.registerTool({
    name: 'estimate_web_project',
    description: 'Menghitung estimasi biaya (IDR) dan perkiraan durasi proyek web berdasarkan paket dasar, modul fitur, dan tingkat urgensi.',
    inputSchema: {
      type: 'object',
      properties: {
        packageType: { type: 'string', enum: ['landing', 'webapp', 'ai_workflow'], description: 'Paket proyek dasar' },
        features: {
          type: 'array',
          items: { type: 'string', enum: ['auth', 'payment_gateway', 'ai_agent', 'cms'] },
          description: 'Daftar modul tambahan yang dipilih'
        },
        urgency: { type: 'string', enum: ['standard', 'fast'], description: 'Prioritas pengerjaan' }
      },
      required: ['packageType']
    },
    execute: async (args) => {
      flashCard('estimatorCard');
      return calculateEstimate(args || {});
    }
  });

  await document.modelContext.registerTool({
    name: 'list_submitted_briefs',
    description: 'Mengambil seluruh daftar brief proyek yang sudah tersimpan di antrean lokal dalam format JSON terstruktur tanpa DOM scraping.',
    inputSchema: {
      type: 'object',
      properties: {}
    },
    execute: async () => {
      flashCard('briefCard');
      const briefs = loadBriefs();
      return { count: briefs.length, briefs };
    }
  });

  // Pindai & daftarkan Declarative HTML Form (<form toolname="create_project_brief">)
  await runtime.scanDeclarativeForms(async (_form, args) => {
    flashCard('briefCard');
    return addBrief(args, 'webmcp-agent');
  });

  renderRegistry(runtime.listTools());
  runtime.subscribe((eventName, payload) => {
    if (eventName === 'registry-change') {
      renderRegistry(payload);
    }
  });

  // Event handler interaksi manusia di UI kiri
  const triggerManualFilter = () => {
    applyCatalogFilter({
      keyword: document.getElementById('searchKeyword').value,
      category: document.getElementById('categoryFilter').value,
      maxBudgetIdr: document.getElementById('maxBudgetFilter').value
    });
  };
  document.getElementById('searchKeyword').addEventListener('input', triggerManualFilter);
  document.getElementById('categoryFilter').addEventListener('change', triggerManualFilter);
  document.getElementById('maxBudgetFilter').addEventListener('input', triggerManualFilter);

  const triggerManualEstimate = () => {
    const features = Array.from(document.querySelectorAll('#featureCheckboxes input:checked')).map((el) => el.value);
    calculateEstimate({
      packageType: document.getElementById('estPackage').value,
      features,
      urgency: document.getElementById('estUrgency').value
    });
  };
  document.getElementById('calcEstimateBtn').addEventListener('click', triggerManualEstimate);
  document.getElementById('estPackage').addEventListener('change', triggerManualEstimate);
  document.getElementById('estUrgency').addEventListener('change', triggerManualEstimate);
  document.querySelectorAll('#featureCheckboxes input').forEach((cb) => cb.addEventListener('change', triggerManualEstimate));
  triggerManualEstimate();

  document.getElementById('briefForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    addBrief(Object.fromEntries(fd.entries()), 'manual');
    e.currentTarget.reset();
  });

  document.getElementById('clearBriefsBtn').addEventListener('click', () => {
    saveBriefs([]);
    renderBriefs();
    const notice = document.getElementById('briefFormNotice');
    notice.hidden = false;
    notice.className = 'notice';
    notice.textContent = 'Antrean brief lokal telah dibersihkan.';
  });

  // Simulator Agen di kolom kanan
  const simToolSelect = document.getElementById('simToolSelect');
  const simArgsInput = document.getElementById('simArgsInput');
  const simOutput = document.getElementById('simOutput');
  const simError = document.getElementById('simError');

  function loadDefaultArgsForTool(toolName) {
    const presetMatch = Object.values(PRESETS).find((p) => p.tool === toolName);
    simArgsInput.value = JSON.stringify(presetMatch ? presetMatch.args : {}, null, 2);
  }

  simToolSelect.addEventListener('change', () => loadDefaultArgsForTool(simToolSelect.value));
  loadDefaultArgsForTool(simToolSelect.value);

  async function runSimulation(toolName, args) {
    simError.hidden = true;
    const response = await runtime.invokeTool(toolName, args);
    simOutput.textContent = JSON.stringify({
      protocol: 'W3C WebMCP (document.modelContext)',
      request: { name: toolName, arguments: args },
      response
    }, null, 2);

    document.getElementById('statLatency').textContent = `${response.durationMs ?? 0} ms`;
    if (response.ok && response.payloadBytes && response.domBytes) {
      const savedPct = Math.max(0, Math.min(99.9, (1 - response.payloadBytes / response.domBytes) * 100));
      document.getElementById('statPayload').textContent = `${response.payloadBytes} B`;
      document.getElementById('statSavings').textContent = `${savedPct.toFixed(1)}%`;
    } else {
      document.getElementById('statPayload').textContent = '-';
      document.getElementById('statSavings').textContent = '-';
    }

    if (!response.ok) {
      simError.hidden = false;
      simError.textContent = response.error || 'Terjadi kesalahan saat eksekusi tool.';
    }
  }

  document.getElementById('runSimBtn').addEventListener('click', async () => {
    try {
      const parsedArgs = simArgsInput.value.trim() ? JSON.parse(simArgsInput.value) : {};
      await runSimulation(simToolSelect.value, parsedArgs);
    } catch {
      simError.hidden = false;
      simError.textContent = 'Format JSON pada argumen tidak valid. Periksa tanda kutip atau koma.';
    }
  });

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const preset = PRESETS[btn.getAttribute('data-preset')];
      if (!preset) return;
      simToolSelect.value = preset.tool;
      simArgsInput.value = JSON.stringify(preset.args, null, 2);
      await runSimulation(preset.tool, preset.args);
    });
  });
}

bootstrap();