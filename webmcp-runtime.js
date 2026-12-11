/**
 * WebMCP Runtime Bridge & Inspector
 * Mengimplementasikan kontrak W3C WebMCP (document.modelContext.registerTool)
 * sekaligus kompatibilitas navigator.modelContext dan Declarative HTML Form Tools.
 */

export function initWebMCPRuntime() {
  const registry = new Map();
  const listeners = new Set();
  const nativeDocumentCtx = typeof document !== 'undefined' && document.modelContext && typeof document.modelContext.registerTool === 'function'
    ? document.modelContext
    : null;
  const nativeNavigatorCtx = typeof navigator !== 'undefined' && navigator.modelContext && typeof navigator.modelContext.registerTool === 'function'
    ? navigator.modelContext
    : null;

  const isNative = Boolean(nativeDocumentCtx || nativeNavigatorCtx);
  const nativeTarget = nativeDocumentCtx || nativeNavigatorCtx;

  function emit(eventName, payload) {
    for (const cb of listeners) {
      try {
        cb(eventName, payload);
      } catch (err) {
        console.error('WebMCP listener error:', err);
      }
    }
  }

  function validateInput(schema, input) {
    const errors = [];
    if (!schema || schema.type !== 'object') return errors;
    const data = input && typeof input === 'object' ? input : {};
    const required = Array.isArray(schema.required) ? schema.required : [];

    for (const key of required) {
      const val = data[key];
      if (val === undefined || val === null || val === '') {
        errors.push(`Field wajib "${key}" belum diisi.`);
      }
    }

    const props = schema.properties || {};
    for (const [key, propSchema] of Object.entries(props)) {
      if (data[key] === undefined || data[key] === null || data[key] === '') continue;
      if (propSchema.type === 'number' && typeof data[key] !== 'number') {
        errors.push(`Field "${key}" harus berupa angka.`);
      }
      if (propSchema.type === 'array' && !Array.isArray(data[key])) {
        errors.push(`Field "${key}" harus berupa array.`);
      }
      if (Array.isArray(propSchema.enum) && !propSchema.enum.includes(data[key])) {
        errors.push(`Nilai "${key}" harus salah satu dari: ${propSchema.enum.join(', ')}.`);
      }
    }
    return errors;
  }

  async function registerTool(toolDef, meta = {}) {
    if (!toolDef || !toolDef.name || typeof toolDef.execute !== 'function') {
      throw new Error('Definisi WebMCP tool memerlukan name dan fungsi execute().');
    }

    const entry = {
      name: toolDef.name,
      description: toolDef.description || '',
      inputSchema: toolDef.inputSchema || { type: 'object', properties: {} },
      annotations: toolDef.annotations || {},
      execute: toolDef.execute,
      mode: meta.mode || 'imperative',
      sourceElement: meta.sourceElement || null,
      registeredAt: new Date().toISOString()
    };

    registry.set(entry.name, entry);

    if (nativeTarget) {
      try {
        await nativeTarget.registerTool({
          name: entry.name,
          description: entry.description,
          inputSchema: entry.inputSchema,
          execute: entry.execute
        });
      } catch (err) {
        console.warn(`Native WebMCP registerTool warning (${entry.name}):`, err);
      }
    }

    emit('registry-change', listTools());
    return {
      unregister() {
        registry.delete(entry.name);
        emit('registry-change', listTools());
      }
    };
  }

  function listTools() {
    return Array.from(registry.values()).map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
      annotations: t.annotations,
      mode: t.mode,
      registeredAt: t.registeredAt
    }));
  }

  async function invokeTool(name, args = {}) {
    const tool = registry.get(name);
    if (!tool) {
      throw new Error(`Tool "${name}" tidak terdaftar di WebMCP runtime.`);
    }

    const validationErrors = validateInput(tool.inputSchema, args);
    if (validationErrors.length > 0) {
      const errorPayload = {
        ok: false,
        tool: name,
        error: validationErrors.join(' '),
        durationMs: 0,
        timestamp: new Date().toISOString()
      };
      emit('tool-invoked', { request: { name, arguments: args }, response: errorPayload });
      return errorPayload;
    }

    const t0 = performance.now();
    try {
      const result = await tool.execute(args);
      const durationMs = Math.max(1, Math.round(performance.now() - t0));
      const payload = {
        ok: true,
        tool: name,
        result,
        durationMs,
        payloadBytes: new Blob([JSON.stringify(result)]).size,
        domBytes: new Blob([document.documentElement.outerHTML]).size,
        timestamp: new Date().toISOString()
      };
      emit('tool-invoked', { request: { name, arguments: args }, response: payload });
      return payload;
    } catch (err) {
      const durationMs = Math.max(1, Math.round(performance.now() - t0));
      const errorPayload = {
        ok: false,
        tool: name,
        error: err instanceof Error ? err.message : String(err),
        durationMs,
        timestamp: new Date().toISOString()
      };
      emit('tool-invoked', { request: { name, arguments: args }, response: errorPayload });
      return errorPayload;
    }
  }

  /**
   * Memindai elemen <form toolname="..." tooldescription="...">
   * dan otomatis mendaftarkannya sebagai Declarative WebMCP Tool.
   */
  async function scanDeclarativeForms(onFormExecute) {
    const forms = document.querySelectorAll('form[toolname]');
    for (const form of forms) {
      const name = form.getAttribute('toolname');
      const description = form.getAttribute('tooldescription') || `Submit form ${name}`;
      const properties = {};
      const required = [];

      const fields = form.querySelectorAll('input[name], select[name], textarea[name]');
      for (const field of fields) {
        const key = field.getAttribute('name');
        if (!key) continue;
        const typeAttr = (field.getAttribute('type') || '').toLowerCase();
        const desc = field.getAttribute('toolparamdescription') || field.getAttribute('aria-label') || key;

        const prop = {
          type: typeAttr === 'number' ? 'number' : 'string',
          description: desc
        };

        if (field.tagName === 'SELECT') {
          const opts = Array.from(field.querySelectorAll('option'))
            .map((o) => o.value)
            .filter(Boolean);
          if (opts.length > 0) prop.enum = opts;
        }

        properties[key] = prop;
        if (field.hasAttribute('required')) {
          required.push(key);
        }
      }

      await registerTool(
        {
          name,
          description,
          inputSchema: {
            type: 'object',
            properties,
            required
          },
          annotations: { declarativeForm: true },
          execute: async (args) => {
            for (const [key, value] of Object.entries(args || {})) {
              const el = form.querySelector(`[name="${CSS.escape(key)}"]`);
              if (el) {
                el.value = String(value);
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
              }
            }
            if (typeof onFormExecute === 'function') {
              return await onFormExecute(form, args);
            }
            return { submitted: true, values: args };
          }
        },
        { mode: 'declarative', sourceElement: form }
      );
    }
  }

  const publicApi = {
    isNative,
    runtimeLabel: isNative ? 'Native Browser WebMCP' : 'Spec-Compliant Local Polyfill',
    registerTool,
    listTools,
    invokeTool,
    scanDeclarativeForms,
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    }
  };

  if (!nativeDocumentCtx) {
    Object.defineProperty(document, 'modelContext', {
      value: {
        registerTool: (def) => registerTool(def, { mode: 'imperative' }),
        listTools
      },
      configurable: true
    });
  }

  if (!nativeNavigatorCtx) {
    try {
      Object.defineProperty(navigator, 'modelContext', {
        value: {
          registerTool: (def) => registerTool(def, { mode: 'imperative' }),
          listTools
        },
        configurable: true
      });
    } catch {
      // Abaikan jika navigator terkunci di browser tertentu
    }
  }

  window.__webmcpStudio = publicApi;
  return publicApi;
}