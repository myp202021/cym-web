// M&P 8-12-2026 (copia de landing-mp-myp/scripts/lib, 9-12 con /v1/responses) — respaldo cuando OpenAI se queda sin crédito (7-12: «credit_balance_exhausted»).
// Si una llamada a /v1/chat/completions responde 429 por cuota/crédito o 401, la misma conversación
// se manda a Claude (ANTHROPIC_API_KEY_GRILLAS) y se devuelve con la forma de respuesta de OpenAI.
// 9-12-2026: /v1/responses también: con web_search va a Claude con web_search_20250305 y vuelve con la forma de Responses
// (output[].content[].text y output_text); sin herramientas, como texto simple. Las imágenes no se reemplazan.
var MODELO = process.env.CLAUDE_RESPALDO_MODELO || "claude-sonnet-5";
var CLAVE = function () { return process.env.ANTHROPIC_API_KEY_GRILLAS || process.env.ANTHROPIC_API_KEY || ""; };
var sinCredito = false;

function esCuota(status, texto) {
  return status === 401 || (status === 429 && /insufficient_quota|credit_balance|no credits|quota/i.test(texto || ""));
}

async function chat(fetchBase, req) {
  var system = [], msgs = [];
  (req.messages || []).forEach(function (m) {
    var c = typeof m.content === "string" ? m.content : (m.content || []).map(function (p) { return p.text || ""; }).join("\n");
    if (m.role === "system" || m.role === "developer") system.push(c);
    else msgs.push({ role: m.role === "assistant" ? "assistant" : "user", content: c });
  });
  if (!msgs.length || msgs[0].role !== "user") msgs.unshift({ role: "user", content: "Sigue las instrucciones." });
  system.push("Si la respuesta es JSON: JSON válido, sin texto alrededor; dentro de los textos usa comillas «» en vez de comillas dobles.");
  if (req.response_format && /json/.test(req.response_format.type || "")) system.push("Responde SOLO con JSON válido, sin texto adicional ni bloques de código.");
  var cuerpo = { model: MODELO, max_tokens: Math.min(Math.max(req.max_tokens || req.max_completion_tokens || 8000, 8000), 32000), messages: msgs };
  if (system.length) cuerpo.system = system.join("\n\n");
  var r = await fetchBase("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": CLAVE(), "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  var j = await r.json();
  if (!r.ok) throw new Error("Claude (respaldo) " + r.status + ": " + JSON.stringify(j).slice(0, 300));
  var texto = (j.content || []).filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("");
  // 10-12-2026: Claude devolvió texto vacío (wiseplan-seo, ranking): se repite 1 vez antes de seguir
  if (!texto.trim() && !req.__vacio) {
    console.log("   ⚠️ Claude devolvió texto vacío (stop_reason " + j.stop_reason + "): repito 1 vez");
    // 2-1-2027: si se vació por largo (el razonamiento de Claude también gasta max_tokens), repetir con el mismo tope no sirve: se duplica
    return chat(fetchBase, Object.assign({}, req, { __vacio: true, max_tokens: j.stop_reason === "max_tokens" ? Math.min(cuerpo.max_tokens * 2, 32000) : req.max_tokens }));
  }
  // Si se pidió JSON, deja solo el objeto o arreglo (Claude a veces agrega texto o bloques de código alrededor)
  var ultimo = msgs.length ? msgs[msgs.length - 1].content : "";
  var pideJson = (req.response_format && /json/.test(req.response_format.type || "")) ||
    (/(responde|devuelve|retorna|entrega|formato)[^.\n]{0,40}\bJSON\b/i.test(ultimo + " " + system.join(" ")) && !/^\s*</.test(texto));
  if (pideJson) {
    var t2 = texto.replace(/```(json)?/gi, "");
    var a = t2.search(/[\[{]/), b = Math.max(t2.lastIndexOf("}"), t2.lastIndexOf("]"));
    if (a >= 0 && b > a) texto = t2.slice(a, b + 1);
    try { JSON.parse(texto); } catch (e) {
      // 10-12-2026: si Claude se cortó por largo (max_tokens), se repite 1 vez con el doble de tokens en vez de «reparar» un JSON trunco
      if (j.stop_reason === "max_tokens" && !req.__ampliado && cuerpo.max_tokens < 32000) {
        console.log("   ⚠️ JSON de Claude cortado por largo (" + cuerpo.max_tokens + " tokens): repito con " + Math.min(cuerpo.max_tokens * 2, 32000));
        return chat(fetchBase, Object.assign({}, req, { __ampliado: true, max_tokens: Math.min(cuerpo.max_tokens * 2, 32000) }));
      }
      if (!req.__reparando) {
        console.log("   ⚠️ JSON inválido de Claude (" + e.message + "): pido corrección");
        var rep = await chat(fetchBase, { __reparando: true, max_tokens: cuerpo.max_tokens, messages: [{ role: "user", content: "Corrige este JSON para que sea válido (escapa las comillas dobles internas o cámbialas por «»; no cambies el contenido). Responde solo con el JSON corregido:\n\n" + texto }] });
        texto = rep.choices[0].message.content;
      }
    }
  }
  return { id: j.id, object: "chat.completion", model: MODELO, choices: [{ index: 0, message: { role: "assistant", content: texto }, finish_reason: j.stop_reason === "max_tokens" ? "length" : "stop" }], usage: j.usage };
}

// /v1/responses → Claude (con búsqueda web si el pedido la trae). Devuelve la forma mínima de Responses.
async function respuestas(fetchBase, req) {
  var entrada = typeof req.input === "string" ? req.input : (req.input || []).map(function (m) {
    return typeof m.content === "string" ? m.content : (m.content || []).map(function (p) { return p.text || ""; }).join("\n");
  }).join("\n\n");
  var web = (req.tools || []).filter(function (t) { return /web_search/.test(t.type || ""); })[0];
  var cuerpo = { model: MODELO, max_tokens: 16000, messages: [{ role: "user", content: entrada }] };
  if (req.instructions) cuerpo.system = req.instructions;
  if (web) {
    var herr = { type: "web_search_20250305", name: "web_search", max_uses: 6 };
    var ul = web.user_location || {};
    if (ul.country) herr.user_location = { type: "approximate", country: ul.country, city: ul.city || undefined };
    cuerpo.tools = [herr];
  }
  var texto = "";
  for (var vuelta = 0; vuelta < 4; vuelta++) {
    var r = await fetchBase("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": CLAVE(), "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify(cuerpo),
    });
    var j = await r.json();
    if (!r.ok) throw new Error("Claude (respaldo búsqueda) " + r.status + ": " + JSON.stringify(j).slice(0, 300));
    texto += (j.content || []).filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("");
    if (j.stop_reason !== "pause_turn") break;
    cuerpo.messages = cuerpo.messages.concat([{ role: "assistant", content: j.content }]);
  }
  return { object: "response", model: MODELO, status: "completed", output_text: texto,
    output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: texto, annotations: [] }] }] };
}

function envolver(fetchBase) {
  if (!fetchBase || fetchBase.__respaldoClaude) return fetchBase;
  var f = async function (url, opts) {
    var u = String(url && url.url ? url.url : url);
    var esResp = /api\.openai\.com\/v1\/responses/.test(u);
    if (!(esResp || /api\.openai\.com\/v1\/chat\/completions/.test(u)) || !CLAVE()) return fetchBase(url, opts);
    var req = {};
    try { req = JSON.parse((opts && opts.body) || "{}"); } catch (e) { return fetchBase(url, opts); }
    if (!sinCredito) {
      var r = await fetchBase(url, opts);
      if (r.ok) return r;
      var t = await r.clone().text().catch(function () { return ""; });
      if (!esCuota(r.status, t)) return r;
      sinCredito = true;
      console.log("⚠️ OpenAI sin crédito (" + r.status + "): uso Claude (" + MODELO + ") de respaldo para el texto");
    }
    var out = esResp ? await respuestas(fetchBase, req) : await chat(fetchBase, req);
    return new Response(JSON.stringify(out), { status: 200, headers: { "content-type": "application/json" } });
  };
  f.__respaldoClaude = true;
  return f;
}

function instalar() { if (typeof globalThis.fetch === "function") globalThis.fetch = envolver(globalThis.fetch); }

// Para código que llama con https (lib/largo.js): misma conversación a Claude, devuelve el texto.
async function texto(messages, maxTokens) {
  sinCredito = true;
  var out = await chat(globalThis.fetch, { messages: messages, max_tokens: maxTokens });
  return out.choices[0].message.content;
}

module.exports = { instalar: instalar, envolver: envolver, texto: texto, disponible: function () { return !!CLAVE(); }, esCuota: esCuota };
