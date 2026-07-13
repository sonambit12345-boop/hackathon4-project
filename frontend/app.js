

/**
 * Postman Lite — Frontend logic (Vanilla JS)
 * -------------------------------------------
 * Responsibilities:
 * 1. Capture the request form (method, URL, params, headers, body)
 * 2. Substitute {VAR_NAME} placeholders using the active environment
 * 3. POST the request envelope to the local proxy at /api/proxy
 * 4. Render status, timing, size + pretty-printed JSON response
 * 5. Persist Collections & Environments to localStorage
 */

/* ============================================================
 * Constants & State
 * ============================================================ */

const PROXY_URL = 'http://localhost:5000/api/proxy';
const HEALTH_URL = 'http://localhost:5000/api/health';

const LS_KEYS = {
  collections: 'postman_lite.collections',
  environments: 'postman_lite.environments',
  activeEnv: 'postman_lite.activeEnv'
};

const state = {
  collections: loadLS(LS_KEYS.collections, []),   // [{ id, name, requests:[req] }]
  environments: loadLS(LS_KEYS.environments, [    // [{ id, name, vars:{k:v} }]
    { id: 'default', name: 'default', vars: { BASE_URL: 'https://jsonplaceholder.typicode.com' } }
  ]),
  activeEnvId: loadLS(LS_KEYS.activeEnv, 'default')
};

/* Storage helpers */
function loadLS(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function saveLS(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
function persistAll() {
  saveLS(LS_KEYS.collections, state.collections);
  saveLS(LS_KEYS.environments, state.environments);
  saveLS(LS_KEYS.activeEnv, state.activeEnvId);
}
function uid() { return Math.random().toString(36).slice(2, 10); }

/* ============================================================
 * DOM refs
 * ============================================================ */
const $ = (id) => document.getElementById(id);
const els = {
  methodSelect: $('method-select'),
  urlInput: $('url-input'),
  btnSend: $('btn-send'),
  btnSave: $('btn-save'),
  tabs: document.querySelectorAll('.tab'),
  panels: {
    params: $('panel-params'),
    headers: $('panel-headers'),
    body: $('panel-body')
  },
  paramsRows: $('params-rows'),
  headersRows: $('headers-rows'),
  btnAddParam: $('btn-add-param'),
  btnAddHeader: $('btn-add-header'),

  bodyTextarea: $('body-textarea'),
  bodyForm: $('body-form'),
  btnAddForm: $('btn-add-form'),
  bodyHint: $('body-hint'),

  metricStatus: $('metric-status-val'),
  metricTime: $('metric-time-val'),
  metricSize: $('metric-size-val'),
  responseBody: $('response-body'),
  responseHeaders: $('response-headers'),

  collectionsList: $('collections-list'),
  envVarsList: $('env-vars-list'),
  envSelect: $('env-select'),
  btnNewCollection: $('btn-new-collection'),
  btnAddVar: $('btn-add-var'),
  btnManageEnv: $('btn-manage-env'),
  proxyStatus: $('proxy-status'),
  proxyStatusLabel: $('proxy-status-label'),

  modal: $('modal'),
  modalTitle: $('modal-title'),
  modalBody: $('modal-body'),
  modalOk: $('modal-ok'),
  modalCancel: $('modal-cancel'),
  modalClose: $('modal-close'),

  toast: $('toast')
};

/* ============================================================
 * Toast + Modal
 * ============================================================ */
let toastTimer;
function toast(msg, kind = '') {
  els.toast.textContent = msg;
  els.toast.className = 'toast ' + kind;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2400);
}

function openModal({ title, bodyHtml, onOk }) {
  els.modalTitle.textContent = title;
  els.modalBody.innerHTML = bodyHtml;
  els.modal.classList.remove('hidden');
  const handler = () => { if (onOk() !== false) closeModal(); };
  els.modalOk.onclick = handler;
}
function closeModal() { els.modal.classList.add('hidden'); }
els.modalClose.onclick = closeModal;
els.modalCancel.onclick = closeModal;
els.modal.addEventListener('click', (e) => { if (e.target === els.modal) closeModal(); });

/* ============================================================
 * KV row rendering (params / headers / form-data)
 * ============================================================ */
function createKvRow(container, initial = { key: '', value: '' }) {
  const row = document.createElement('div');
  row.className = 'kv-row';
  row.innerHTML = `
    <input type="text" class="kv-key" placeholder="key" spellcheck="false" />
    <input type="text" class="kv-value" placeholder="value" spellcheck="false" />
    <button class="kv-del" title="Remove">✕</button>
  `;
  row.querySelector('.kv-key').value = initial.key;
  row.querySelector('.kv-value').value = initial.value;
  row.querySelector('.kv-del').onclick = () => row.remove();
  container.appendChild(row);
  return row;
}
function readKvRows(container) {
  const out = [];
  container.querySelectorAll('.kv-row').forEach((row) => {
    const k = row.querySelector('.kv-key').value.trim();
    const v = row.querySelector('.kv-value').value;
    if (k) out.push({ key: k, value: v });
  });
  return out;
}
function clearKvRows(container) { container.innerHTML = ''; }

els.btnAddParam.onclick = () => createKvRow(els.paramsRows);
els.btnAddHeader.onclick = () => createKvRow(els.headersRows);
els.btnAddForm.onclick = () => createKvRow(els.bodyForm);

/* Tabs */
els.tabs.forEach((t) => {
  t.onclick = () => {
    els.tabs.forEach((x) => x.classList.remove('active'));
    t.classList.add('active');
    Object.values(els.panels).forEach((p) => p.classList.remove('active'));
    els.panels[t.dataset.tab].classList.add('active');
  };
});
/* Response tabs */
document.querySelectorAll('.rtab').forEach((rt) => {
  rt.onclick = () => {
    document.querySelectorAll('.rtab').forEach((x) => x.classList.remove('active'));
    rt.classList.add('active');
    document.querySelectorAll('.response-panel').forEach((p) => p.classList.remove('active'));
    $('rpanel-' + rt.dataset.rtab).classList.add('active');
  };
});

/* Body type radios */
function currentBodyType() {
  return document.querySelector('input[name="body-type"]:checked').value;
}
function updateBodyPanel() {
  const t = currentBodyType();
  els.bodyTextarea.classList.toggle('hidden', t === 'none' || t === 'form');
  els.bodyForm.classList.toggle('hidden', t !== 'form');
  els.btnAddForm.classList.toggle('hidden', t !== 'form');
  const hints = {
    none: 'Body disabled',
    json: 'Content-Type: application/json',
    text: 'Content-Type: text/plain',
    form: 'Content-Type: application/x-www-form-urlencoded'
  };
  els.bodyHint.textContent = hints[t];
  if (t === 'json' && !els.bodyTextarea.value.trim()) {
    els.bodyTextarea.placeholder = '{\n  "hello": "world"\n}';
  }
}
document.querySelectorAll('input[name="body-type"]').forEach((r) => r.onchange = updateBodyPanel);

/* Method dropdown color */
els.methodSelect.addEventListener('change', () => {
  els.methodSelect.setAttribute('data-m', els.methodSelect.value);
});
els.methodSelect.setAttribute('data-m', 'GET');

/* ============================================================
 * Environment variable substitution: {VAR} -> value
 * ============================================================ */
function activeEnv() {
  return state.environments.find((e) => e.id === state.activeEnvId) || state.environments[0];
}
function substituteVars(str) {
  if (typeof str !== 'string') return str;
  const env = activeEnv();
  if (!env) return str;
  return str.replace(/\{\{([A-Z0-9_]+)\}\}|\{([A-Z0-9_]+)\}/gi, (_, name) => {
    return Object.prototype.hasOwnProperty.call(env.vars, name) ? env.vars[name] : `{${name}}`;
  });
}
function substituteObj(obj) {
  const out = {};
  Object.entries(obj).forEach(([k, v]) => { out[substituteVars(k)] = substituteVars(v); });
  return out;
}

/* ============================================================
 * Build & send request
 * ============================================================ */
function buildRequest() {
  const method = els.methodSelect.value;
  const rawUrl = els.urlInput.value.trim();
  const params = readKvRows(els.paramsRows);
  const headers = readKvRows(els.headersRows);

  // Substitute environment vars in URL, headers, params
  const url = substituteVars(rawUrl);
  const paramsObj = {};
  params.forEach((p) => { paramsObj[substituteVars(p.key)] = substituteVars(p.value); });
  const headersObj = {};
  headers.forEach((h) => { headersObj[substituteVars(h.key)] = substituteVars(h.value); });

  // Body
  const bodyType = currentBodyType();
  let body = null;
  if (bodyType === 'json') {
    const raw = substituteVars(els.bodyTextarea.value.trim());
    if (raw) {
      try { body = JSON.parse(raw); }
      catch (e) { throw new Error('Invalid JSON body: ' + e.message); }
    }
    if (!headersObj['Content-Type'] && !headersObj['content-type']) {
      headersObj['Content-Type'] = 'application/json';
    }
  } else if (bodyType === 'text') {
    body = substituteVars(els.bodyTextarea.value);
    if (!headersObj['Content-Type']) headersObj['Content-Type'] = 'text/plain';
  } else if (bodyType === 'form') {
    const formRows = readKvRows(els.bodyForm);
    const parts = formRows.map(({ key, value }) =>
      encodeURIComponent(substituteVars(key)) + '=' + encodeURIComponent(substituteVars(value))
    );
    body = parts.join('&');
    if (!headersObj['Content-Type']) headersObj['Content-Type'] = 'application/x-www-form-urlencoded';
  }

  return { url, method, headers: headersObj, body, params: paramsObj };
}

async function sendRequest() {
  let envelope;
  try { envelope = buildRequest(); }
  catch (err) { toast(err.message, 'error'); return; }

  if (!envelope.url) { toast('Enter a URL first', 'error'); return; }

  els.btnSend.disabled = true;
  els.metricStatus.textContent = '…';
  els.metricTime.textContent = '…';
  els.metricSize.textContent = '…';
  els.responseBody.textContent = '// sending...';
  els.responseHeaders.textContent = '—';

  try {
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(envelope)
    });
    const payload = await res.json();
    renderResponse(payload);
  } catch (err) {
    els.metricStatus.textContent = 'ERR';
    els.metricStatus.className = 'metric-value err';
    els.responseBody.textContent = 'Proxy unreachable: ' + err.message +
      '\n\nMake sure the backend is running on http://localhost:5000';
    toast('Proxy unreachable', 'error');
  } finally {
    els.btnSend.disabled = false;
  }
}
els.btnSend.onclick = sendRequest;

/* Enter key on URL sends */
els.urlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendRequest();
});

/* ============================================================
 * Response rendering + JSON syntax highlighter
 * ============================================================ */
function humanBytes(n) {
  if (!n || n < 1024) return (n || 0) + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / (1024 * 1024)).toFixed(2) + ' MB';
}

/**
 * Lightweight JSON highlighter: takes a JSON string and wraps tokens
 * in <span class="tok-*"> elements. Not a full parser — just regex-based.
 */
function highlightJSON(str) {
  const escaped = str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.replace(
    /("(?:\\.|[^"\\])*"\s*:)|("(?:\\.|[^"\\])*")|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false)\b|\b(null)\b/g,
    (m, key, str, num, bool, nul) => {
      if (key) return `<span class="tok-key">${key}</span>`;
      if (str) return `<span class="tok-str">${str}</span>`;
      if (num) return `<span class="tok-num">${num}</span>`;
      if (bool) return `<span class="tok-bool">${bool}</span>`;
      if (nul) return `<span class="tok-null">${nul}</span>`;
      return m;
    }
  );
}

function renderResponse(payload) {
  const { status, statusText, headers, data, timeMs, sizeBytes, isJson } = payload;

  els.metricStatus.textContent = status ? `${status} ${statusText || ''}`.trim() : 'ERR';
  els.metricStatus.className = 'metric-value ' +
    (status >= 200 && status < 300 ? 'ok'
      : status >= 400 ? 'err'
      : status === 0 ? 'err' : 'warn');

  els.metricTime.textContent = (timeMs ?? 0) + ' ms';
  els.metricTime.className = 'metric-value ' + (timeMs > 1500 ? 'warn' : 'ok');
  els.metricSize.textContent = humanBytes(sizeBytes);
  els.metricSize.className = 'metric-value';

  // Body
  let bodyStr;
  if (typeof data === 'object' && data !== null) {
    bodyStr = JSON.stringify(data, null, 2);
    els.responseBody.innerHTML = highlightJSON(bodyStr);
  } else {
    bodyStr = String(data ?? '');
    // Attempt to detect JSON string
    const trimmed = bodyStr.trim();
    if ((trimmed.startsWith('{') || trimmed.startsWith('['))) {
      try {
        bodyStr = JSON.stringify(JSON.parse(trimmed), null, 2);
        els.responseBody.innerHTML = highlightJSON(bodyStr);
      } catch { els.responseBody.textContent = bodyStr; }
    } else {
      els.responseBody.textContent = bodyStr;
    }
  }

  // Headers
  els.responseHeaders.textContent = Object.entries(headers || {})
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n') || '—';
}

/* ============================================================
 * Collections — save / load / delete
 * ============================================================ */
function renderCollections() {
  els.collectionsList.innerHTML = '';
  if (state.collections.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'col-empty';
    empty.textContent = 'No collections yet — click + New.';
    els.collectionsList.appendChild(empty);
    return;
  }

  state.collections.forEach((col) => {
    const item = document.createElement('div');
    item.className = 'collection-item';
    item.innerHTML = `
      <div class="col-head">
        <span>${escapeHtml(col.name)}</span>
        <span class="count">${col.requests.length}</span>
      </div>
      <div class="col-reqs"></div>
      <div class="col-actions">
        <button class="mini-btn add-req" data-testid="add-to-collection-${col.id}">+ Add current</button>
        <button class="mini-btn del-col" data-testid="del-collection-${col.id}">Delete</button>
      </div>
    `;
    const reqsEl = item.querySelector('.col-reqs');
    if (col.requests.length === 0) {
      const e = document.createElement('div'); e.className = 'col-empty'; e.textContent = 'empty';
      reqsEl.appendChild(e);
    }
    col.requests.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = 'col-req';
      row.innerHTML = `
        <span class="method-tag ${r.method}">${r.method}</span>
        <span class="col-req-name">${escapeHtml(r.name || r.url)}</span>
        <button class="del" title="Delete">✕</button>
      `;
      row.onclick = (e) => {
        if (e.target.classList.contains('del')) return;
        loadRequestIntoBuilder(r);
        toast(`Loaded "${r.name || r.url}"`, 'success');
      };
      row.querySelector('.del').onclick = (e) => {
        e.stopPropagation();
        col.requests.splice(idx, 1);
        persistAll(); renderCollections();
      };
      reqsEl.appendChild(row);
    });

    item.querySelector('.add-req').onclick = () => saveCurrentIntoCollection(col.id);
    item.querySelector('.del-col').onclick = () => {
      state.collections = state.collections.filter((c) => c.id !== col.id);
      persistAll(); renderCollections();
    };
    els.collectionsList.appendChild(item);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function currentRequestSnapshot(name) {
  return {
    id: uid(),
    name: name || els.urlInput.value.trim() || 'Untitled',
    method: els.methodSelect.value,
    url: els.urlInput.value.trim(),
    params: readKvRows(els.paramsRows),
    headers: readKvRows(els.headersRows),
    bodyType: currentBodyType(),
    body: els.bodyTextarea.value,
    formBody: readKvRows(els.bodyForm)
  };
}

function loadRequestIntoBuilder(r) {
  els.methodSelect.value = r.method || 'GET';
  els.methodSelect.setAttribute('data-m', els.methodSelect.value);
  els.urlInput.value = r.url || '';
  clearKvRows(els.paramsRows);
  (r.params || []).forEach((p) => createKvRow(els.paramsRows, p));
  clearKvRows(els.headersRows);
  (r.headers || []).forEach((h) => createKvRow(els.headersRows, h));
  document.querySelector(`input[name="body-type"][value="${r.bodyType || 'none'}"]`).checked = true;
  els.bodyTextarea.value = r.body || '';
  clearKvRows(els.bodyForm);
  (r.formBody || []).forEach((f) => createKvRow(els.bodyForm, f));
  updateBodyPanel();
}

/* + New Collection */
els.btnNewCollection.onclick = () => {
  openModal({
    title: 'New Collection',
    bodyHtml: `
      <label>Name</label>
      <input id="mi-col-name" placeholder="e.g. Auth API" />
    `,
    onOk: () => {
      const name = document.getElementById('mi-col-name').value.trim();
      if (!name) { toast('Name required', 'error'); return false; }
      state.collections.push({ id: uid(), name, requests: [] });
      persistAll(); renderCollections();
      toast('Collection created', 'success');
    }
  });
};

/* Save current request to a collection */
els.btnSave.onclick = () => {
  if (state.collections.length === 0) {
    toast('Create a collection first', 'error');
    return;
  }
  const opts = state.collections
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  openModal({
    title: 'Save Request',
    bodyHtml: `
      <label>Name</label>
      <input id="mi-req-name" placeholder="e.g. List users" value="${escapeHtml(els.urlInput.value)}" />
      <div style="height:10px"></div>
      <label>Collection</label>
      <select id="mi-req-col">${opts}</select>
    `,
    onOk: () => {
      const name = document.getElementById('mi-req-name').value.trim();
      const colId = document.getElementById('mi-req-col').value;
      if (!name) { toast('Name required', 'error'); return false; }
      saveCurrentIntoCollection(colId, name);
    }
  });
};

function saveCurrentIntoCollection(colId, name) {
  const col = state.collections.find((c) => c.id === colId);
  if (!col) return;
  const snapshot = currentRequestSnapshot(name);
  if (!snapshot.url) { toast('URL required', 'error'); return; }
  col.requests.push(snapshot);
  persistAll(); renderCollections();
  toast(`Saved to "${col.name}"`, 'success');
}

/* ============================================================
 * Environments — vars + selector
 * ============================================================ */
function renderEnvVars() {
  els.envVarsList.innerHTML = '';
  const env = activeEnv();
  if (!env) return;
  Object.entries(env.vars).forEach(([k, v]) => addVarRow(k, v));
}
function addVarRow(k = '', v = '') {
  const env = activeEnv();
  const row = document.createElement('div');
  row.className = 'env-row';
  row.innerHTML = `
    <input class="ev-k" placeholder="KEY" value="${escapeHtml(k)}" />
    <input class="ev-v" placeholder="value" value="${escapeHtml(v)}" />
    <button class="del-var" title="Remove">✕</button>
  `;
  const keyEl = row.querySelector('.ev-k');
  const valEl = row.querySelector('.ev-v');
  const commit = () => {
    // Rebuild env vars from all rows
    const newVars = {};
    els.envVarsList.querySelectorAll('.env-row').forEach((r) => {
      const key = r.querySelector('.ev-k').value.trim();
      const val = r.querySelector('.ev-v').value;
      if (key) newVars[key] = val;
    });
    env.vars = newVars;
    persistAll();
  };
  keyEl.addEventListener('change', commit);
  valEl.addEventListener('change', commit);
  row.querySelector('.del-var').onclick = () => { row.remove(); commit(); };
  els.envVarsList.appendChild(row);
}
els.btnAddVar.onclick = () => addVarRow();

function renderEnvSelect() {
  els.envSelect.innerHTML = state.environments
    .map((e) => `<option value="${e.id}">${escapeHtml(e.name)}</option>`).join('');
  els.envSelect.value = state.activeEnvId;
}
els.envSelect.addEventListener('change', () => {
  state.activeEnvId = els.envSelect.value;
  persistAll();
  renderEnvVars();
});

els.btnManageEnv.onclick = () => {
  openModal({
    title: 'New Environment',
    bodyHtml: `
      <label>Name</label>
      <input id="mi-env-name" placeholder="e.g. staging" />
    `,
    onOk: () => {
      const name = document.getElementById('mi-env-name').value.trim();
      if (!name) { toast('Name required', 'error'); return false; }
      const id = uid();
      state.environments.push({ id, name, vars: {} });
      state.activeEnvId = id;
      persistAll();
      renderEnvSelect(); renderEnvVars();
      toast('Environment created', 'success');
    }
  });
};

/* ============================================================
 * Proxy health check
 * ============================================================ */
async function pingProxy() {
  try {
    const r = await fetch(HEALTH_URL);
    if (r.ok) {
      els.proxyStatus.classList.add('online');
      els.proxyStatus.classList.remove('offline');
      els.proxyStatusLabel.textContent = 'online';
      return;
    }
  } catch {}
  els.proxyStatus.classList.add('offline');
  els.proxyStatus.classList.remove('online');
  els.proxyStatusLabel.textContent = 'offline';
}

/* ============================================================
 * Init
 * ============================================================ */
function init() {
  // Seed one starter row for params & headers so the UI feels alive
  createKvRow(els.paramsRows);
  createKvRow(els.headersRows);
  createKvRow(els.bodyForm);

  renderEnvSelect();
  renderEnvVars();
  renderCollections();
  updateBodyPanel();

  pingProxy();
  setInterval(pingProxy, 8000);
}
init();

