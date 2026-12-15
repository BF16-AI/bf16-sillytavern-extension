/* global SillyTavern, jQuery */

const PROVIDER_ID = 'bf16';
const PROVIDER_LABEL = 'bf16.ai';
const API_BASE_URL = 'https://api.bf16.ai/v1';
const CLI_MANIFEST_URL = `${API_BASE_URL}/cli-manifest.json`;
const DOCS_URL = 'https://bf16.ai/docs/clients/sillytavern';
const KEYS_URL = 'https://bf16.ai/dashboard/keys';
const PRICING_URL = 'https://bf16.ai/pricing';
const SUPPORT_URL = 'https://github.com/BF16-AI/bf16-sillytavern-extension/issues';
const DRAWER_ID = 'bf16_st_drawer';
const STATUS_ID = 'bf16_st_status';
const LOG_PREFIX = '[bf16.ai]';
const MANIFEST_TTL_MS = 5 * 60 * 1000;

const FALLBACK_MODEL_GROUPS = Object.freeze([
  {
    heading: 'Smart Routers (1M context)',
    models: [
      { id: 'bf16/auto', label: 'Smart Router — Balanced (1M)' },
      { id: 'bf16/auto:fast', label: 'Smart Router — Fast (1M)' },
      { id: 'bf16/auto:coding', label: 'Smart Router — Coding & Tools (1M)' },
      { id: 'bf16/auto:reasoning', label: 'Smart Router — Reasoning (1M)' },
    ],
  },
  {
    heading: 'Open-Weight Models (1M context · per 1M input/output USD)',
    models: [
      {
        id: 'qwen/qwen4-35b-a3b-uncensored',
        label: 'Qwen4 35B-A3B · $0.058/$0.34',
      },
      {
        id: 'bf16/deepseek-v4.1-flash-1017-exl3-2.5bpw',
        label: 'DeepSeek V4.1 Flash EXL3 2.5bpw · $0.2548/$0.98',
      },
      {
        id: 'deepseek/deepseek-v4.1-flash-uncensored',
        label: 'DeepSeek V4.1 Flash 1214 · $0.24/$0.90',
      },
      {
        id: 'deepseek/deepseek-v4.1-flash-uncensored-fast',
        label: 'DeepSeek V4.1 Flash Fast · $0.28/$1.12',
      },
      {
        id: 'zai-org/glm-5.3-flash-uncensored',
        label: 'GLM-5.3 Flash Vision · $0.30/$1.12',
      },
      {
        id: 'zai-org/glm-5.3-uncensored',
        label: 'GLM-5.3 Flagship · $1.35/$4.20',
      },
      {
        id: 'moonshotai/kimi-k3.1-pro-uncensored',
        label: 'Kimi K3.1 Pro · $1.95/$6.90',
      },
    ],
  },
]);

function flattenGroups(groups) {
  return groups.flatMap((group) =>
    group.models.map(({ id, label }) => Object.freeze({ id, label })),
  );
}

let activeModelGroups = FALLBACK_MODEL_GROUPS;
const SUGGESTED_MODELS = [...flattenGroups(FALLBACK_MODEL_GROUPS)];

let cachedManifest = null;
let cachedManifestAt = 0;

export function buildModelGroupsFromManifest(manifest) {
  if (!manifest || !Array.isArray(manifest.models) || manifest.models.length === 0) {
    return null;
  }
  const routers = [];
  const concrete = [];

  for (const m of manifest.models) {
    if (!m || typeof m.id !== 'string' || !m.id.trim()) continue;
    if (m.is_router || m.id.startsWith('bf16/auto')) {
      routers.push({
        id: m.id,
        label: m.name || m.id,
      });
    } else {
      const p = m.pricing_per_million;
      const priceSuffix =
        p && typeof p.input === 'number' && typeof p.output === 'number'
          ? ` · $${p.input}/$${p.output}`
          : '';
      const shortName = (m.name || m.id).replace(/\s*\(Uncensored\)\s*$/i, '').trim();
      concrete.push({
        id: m.id,
        label: `${shortName}${priceSuffix}`,
      });
    }
  }

  const groups = [];
  if (routers.length > 0) {
    groups.push({
      heading: 'Smart Routers (1M context)',
      models: routers,
    });
  }
  if (concrete.length > 0) {
    groups.push({
      heading: 'Open-Weight Models (live · per 1M input/output USD)',
      models: concrete,
    });
  }
  return groups.length > 0 ? groups : null;
}

export async function fetchCliManifest({
  timeoutMs = 3000,
  forceRefresh = false,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== 'function') return null;
  const now = Date.now();
  if (!forceRefresh && cachedManifest && now - cachedManifestAt < MANIFEST_TTL_MS) {
    return cachedManifest;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.min(timeoutMs, 3000));
  try {
    const res = await fetchImpl(CLI_MANIFEST_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json || typeof json !== 'object' || !Array.isArray(json.models) || json.models.length === 0) {
      return null;
    }
    cachedManifest = json;
    cachedManifestAt = Date.now();
    return json;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildProviderDefinition() {
  return Object.freeze({
    label: PROVIDER_LABEL,
    defaults: Object.freeze({
      custom_url: API_BASE_URL,
      custom_model: cachedManifest?.defaults?.router || 'bf16/auto',
      custom_include_headers: '',
      custom_include_body: '',
      custom_exclude_body: '',
      custom_prompt_post_processing: '',
    }),
    models: Object.freeze({
      mode: 'discover',
      suggestions: SUGGESTED_MODELS,
    }),
    auth: Object.freeze({ mode: 'bearer', required: true }),
    documentationUrl: DOCS_URL,
    supportUrl: SUPPORT_URL,
    note: 'Get an API key (sk-bf16-v1-...) at bf16.ai/dashboard/keys. Click Connect to load the live /v1/models catalog.',
  });
}

let providerHandle = null;
let extensionDisabled = false;

function getContext() {
  if (typeof SillyTavern === 'undefined' || typeof SillyTavern.getContext !== 'function') {
    return null;
  }
  return SillyTavern.getContext();
}

function createExternalLink(href, label) {
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = label;
  return link;
}

function setFieldValue(selector, value, includeInputEvent) {
  const field = document.querySelector(selector);
  if (!field) {
    return false;
  }
  field.value = value;
  if (includeInputEvent) {
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }
  field.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function applyLegacyPreset(modelId) {
  setFieldValue('#chat_completion_source', 'custom', false);
  setFieldValue('#custom_api_url_text', API_BASE_URL, true);
  setFieldValue('#custom_model_id', modelId, true);

  const statusEl = document.getElementById(STATUS_ID);
  if (statusEl) {
    statusEl.textContent = `Applied ${modelId} (${API_BASE_URL}). Enter your sk-bf16-v1-... key under API Connections and click Connect.`;
  }
}

function buildFooterLinks() {
  const footer = document.createElement('div');
  footer.className = 'bf16-st-links';
  footer.append(
    createExternalLink(KEYS_URL, 'API keys'),
    document.createTextNode(' · '),
    createExternalLink(PRICING_URL, 'Pricing'),
    document.createTextNode(' · '),
    createExternalLink(DOCS_URL, 'Setup guide'),
  );
  return footer;
}

function buildDrawerContent(isNativeMode) {
  const content = document.createElement('div');
  content.className = 'inline-drawer-content bf16-st-panel';

  const status = document.createElement('div');
  status.className = 'bf16-st-status';
  status.id = STATUS_ID;

  if (isNativeMode) {
    status.append(
      document.createTextNode('Registered natively under '),
      Object.assign(document.createElement('strong'), {
        textContent: 'API Connections → Chat Completion Source → Custom Providers → bf16.ai',
      }),
      document.createTextNode('. Select '),
      Object.assign(document.createElement('strong'), { textContent: 'bf16.ai' }),
      document.createTextNode(', choose your key, and click '),
      Object.assign(document.createElement('strong'), { textContent: 'Connect' }),
      document.createTextNode(' to fetch live models from '),
      Object.assign(document.createElement('code'), { textContent: API_BASE_URL }),
      document.createTextNode('.'),
    );
    content.append(status, buildFooterLinks());
    return content;
  }

  status.append(
    document.createTextNode('One-click Custom (OpenAI-compatible) preset for '),
    Object.assign(document.createElement('code'), { textContent: API_BASE_URL }),
    document.createTextNode(' (1M context · strict zero data retention).'),
  );
  content.append(status);

  for (const group of activeModelGroups) {
    const label = document.createElement('div');
    label.className = 'bf16-st-group-title';
    label.textContent = group.heading;

    const row = document.createElement('div');
    row.className = 'bf16-st-models';

    for (const model of group.models) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bf16-st-btn';
      btn.textContent = model.label;
      btn.title = model.id;
      btn.addEventListener('click', () => applyLegacyPreset(model.id));
      row.append(btn);
    }

    content.append(label, row);
  }

  content.append(buildFooterLinks());
  return content;
}

function mountDrawer(forceRerender = false) {
  if (extensionDisabled || typeof document === 'undefined') {
    return;
  }

  const container =
    document.querySelector('#extensions_settings2') ||
    document.querySelector('#extensions_settings');
  if (!container) {
    return;
  }

  const isNativeMode = Boolean(providerHandle);
  const targetMode = isNativeMode ? 'native' : 'legacy';
  const existing = document.getElementById(DRAWER_ID);
  if (existing) {
    if (!forceRerender && existing.dataset.mode === targetMode) {
      return;
    }
    const oldContent = existing.querySelector('.inline-drawer-content');
    const nextContent = buildDrawerContent(isNativeMode);
    if (oldContent) {
      oldContent.replaceWith(nextContent);
    } else {
      existing.append(nextContent);
    }
    existing.dataset.mode = targetMode;
    return;
  }

  const wrapper = document.createElement('div');
  wrapper.id = DRAWER_ID;
  wrapper.className = 'inline-drawer';
  wrapper.dataset.mode = targetMode;

  const header = document.createElement('div');
  header.className = 'inline-drawer-toggle inline-drawer-header';

  const title = document.createElement('b');
  title.textContent = 'bf16.ai — 1M Context Models';

  const icon = document.createElement('div');
  icon.className = 'inline-drawer-icon fa-solid fa-circle-chevron-down down';

  header.append(title, icon);
  wrapper.append(header, buildDrawerContent(isNativeMode));
  container.append(wrapper);
}

async function hydrateModelsFromManifest() {
  const manifest = await fetchCliManifest({ timeoutMs: 3000 });
  const nextGroups = buildModelGroupsFromManifest(manifest);
  if (!nextGroups) return;
  activeModelGroups = nextGroups;
  SUGGESTED_MODELS.splice(0, SUGGESTED_MODELS.length, ...flattenGroups(nextGroups));
  if (!extensionDisabled) {
    mountDrawer(true);
  }
}

function scheduleDrawerMount() {
  if (extensionDisabled || typeof document === 'undefined') {
    return;
  }
  if (typeof jQuery !== 'undefined') {
    jQuery(() => mountDrawer());
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountDrawer(), { once: true });
  } else {
    mountDrawer();
  }
  void hydrateModelsFromManifest();
}

function removeDrawer() {
  if (typeof document === 'undefined') {
    return;
  }
  document.getElementById(DRAWER_ID)?.remove();
}

export function onActivate() {
  extensionDisabled = false;

  const context = getContext();
  const customProviders = context?.customProviders;
  if (!providerHandle && customProviders && customProviders.apiVersion === 1) {
    try {
      providerHandle = customProviders.register(PROVIDER_ID, buildProviderDefinition());
    } catch (error) {
      console.error(`${LOG_PREFIX} Failed to register custom provider:`, error);
    }
  }

  scheduleDrawerMount();
}

export function onDisable() {
  extensionDisabled = true;

  if (providerHandle) {
    providerHandle.unregister();
    providerHandle = null;
  }

  removeDrawer();
}

if (typeof document !== 'undefined') {
  scheduleDrawerMount();
}
