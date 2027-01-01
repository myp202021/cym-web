// chequeo-contenido.js — control anti-invención OBLIGATORIO antes de publicar (M&P, 2-12-2026).
// Copia canónica: ~/myp-gerente/barrido-contenido/lib/chequeo-contenido.js (cada repo de agente tiene una copia en scripts/lib/).
// Regla de Christopher (2-12-2026): «no debe existir NINGÚN post con contenido inventado». Prohibido inventar entrevistas,
// citas, testimonios, nombres de personas, casos, empresas ficticias («Empresa A», «Líder B»), encuestas o estudios propios,
// y cifras sin fuente. Si el artículo no pasa, se reescribe solo (hasta 3 veces); si sigue sin pasar, NO se publica.
//
// Uso:
//   var C = require('./lib/chequeo-contenido')
//   SYSTEM_PROMPT += C.REGLAS_PROMPT
//   var r = await C.revisarYCorregir({ titulo, html, cliente: 'LabLab', hechos: [...], openaiKey, fetch })
//   if (!r.ok) { console.log('❌ No se publica: ' + r.problemas.map(p => p.tipo + ': ' + p.frase).join(' | ')); process.exitCode = 1; return }
//   html = r.html
//
// hechos = afirmaciones del cliente que SÍ son reales (salen de su sitio o de la memoria de M&P); todo lo demás con cifra necesita fuente.

var REGLAS_PROMPT = '\n\nREGLAS DURAS ANTI-INVENCIÓN (M&P, obligatorias; un control automático revisa el texto y si falla el artículo NO se publica):\n' +
  '- PROHIBIDO inventar entrevistas («entrevistamos a…», «en entrevistas con colaboradores…»), encuestas o estudios propios («nuestro análisis de 200 empresas»).\n' +
  '- PROHIBIDO citas textuales atribuidas a personas, testimonios de clientes o participantes, y nombres de personas (reales o ficticios: «María», «Juan Pérez, gerente de…»).\n' +
  '- PROHIBIDO casos o clientes con resultados («una empresa minera redujo…», «caso real», «caso de éxito») salvo que estén en los HECHOS DEL CLIENTE.\n' +
  '- PROHIBIDO entidades ficticias o anónimas: «Empresa A», «Líder B», «Cliente X», «Herramienta B». Un ranking sin nombres reales se escribe como guía de criterios, nunca con letras.\n' +
  '- PROHIBIDO cifras, porcentajes o montos sin fuente: solo se aceptan (a) los HECHOS DEL CLIENTE tal cual, (b) valores legales u oficiales con el organismo o la ley nombrados en la misma oración (ej.: «según el artículo 163 del Código del Trabajo…»). Si no tienes la fuente exacta, explica el concepto sin número.\n' +
  '- PROHIBIDO atribuir afirmaciones a «expertos», «estudios», «reportes del mercado» o a un organismo sin el dato exacto y verificable.\n' +
  '- LEYES: cita un artículo solo para lo que ese artículo dice. Si no estás seguro, nombra la ley sin número o no la cites. No le atribuyas a una ley ni a un organismo plazos, derechos o competencias que no tiene.\n' +
  '- CASOS REALES: si nombras un cliente, proyecto u obra de los HECHOS, usa solo los datos que ahí aparecen; no le agregues ubicación, tamaño, ahorro, modalidad ni resultados.\n'

// 25-12-2026: citas legales. Texto leído en LeyChile (nuevo.leychile.cl/servicios/Navegar/get_norma_json?idNorma=<id>) ese día.
// El control solo marca lo que CONTRADICE esta lista o el propio sentido de la norma citada; si duda, no marca.
var NORMAS_VERIFICADAS = [
  'Ley 19.496, art. 2 letra e): la ley se aplica a la venta de viviendas de constructoras, inmobiliarias y SERVIU, salvo en lo relativo a las normas de calidad de la Ley 19.472. Art. 58: en venta de viviendas el SERNAC solo interviene en viviendas económicas del DFL 2 de 1959. Art. 3 b): información veraz y oportuna. Art. 12: respetar lo ofrecido o convenido.',
  'Ley General de Urbanismo y Construcciones, art. 18: el propietario primer vendedor responde por fallas de construcción; las acciones prescriben en 10 años (estructura soportante), 5 (elementos constructivos o instalaciones) y 3 (terminaciones). Los de 10 y 5 se cuentan desde la recepción definitiva; el de 3, desde la inscripción a nombre del comprador. No dependen del acta de entrega.',
  'Código del Trabajo: art. 161 necesidades de la empresa; art. 162 aviso con copia a la Inspección del Trabajo, 30 días antes si es necesidades de la empresa, o indemnización sustitutiva. La Dirección del Trabajo fiscaliza e interpreta; no es la norma que regula los despidos.',
  'Ley 21.719 (datos personales): rige desde el 15 de octubre de 2027 (Ley 21.855); antes de esa fecha no describirla como vigente.'
]

var DUROS = [
  [/\b(L[ií]der|Empresa|Cliente|Gerente|Colaborador|Ejecutiv[oa]|Herramienta|Candidat[oa]|Consultora|Compañ[ií]a|Caso|Participante)\s[A-Z]\b(?![a-záéíóú.])/, 'entidad ficticia con letra'],
  [/entrevistamos|entrevistas? (con|a) (colaboradores|expertos|ejecutivos|gerentes|l[ií]deres|clientes|participantes|empleados|especialistas|profesionales del sector)|seg[uú]n (las )?entrevistas|en entrevista con/i, 'entrevista inventada'],
  [/testimonio de [A-ZÁÉÍÓÚ][a-záéíóú]+|testimonios de (clientes|participantes|usuarios) satisfechos|el testimonio de/i, 'testimonio'],
  [/(«|“)[^»”]{20,400}(»|”)\s*[,.]?\s*(—|–|-)?\s*(dice|explica|afirma|comenta|señala|cuenta|relata|asegura|sostiene|recuerda|destaca)\s+[A-ZÁÉÍÓÚ][a-záéíóú]+/, 'cita atribuida'],
  [/(—|–)\s*[A-ZÁÉÍÓÚ][a-záéíóú]+ [A-ZÁÉÍÓÚ][a-záéíóú]+,\s*(gerente|jefe|jefa|director|directora|ceo|fundador|fundadora|analista|ingenier|socio|socia|abogad)/i, 'cita firmada'],
  [/nos (cont[oó]|coment[oó]|explic[oó]|dijo|relat[oó])\b/i, 'relato de persona'],
  [/caso real|un cliente nuestro|uno de nuestros clientes|(nuestra|una) encuesta (propia|realizada)|nuestro (estudio|an[aá]lisis) de \d+|analizamos \d+ (empresas|casos|clientes|procesos)/i, 'caso o estudio propio'],
]

function texto(html) { return String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&[#\w]+;/g, ' ').replace(/\s+/g, ' ').trim() }

function normalizar(s) { return String(s || '').toLowerCase().replace(/[«»“”"'‘’()¿?¡!.,;:]/g, ' ').replace(/\s+/g, ' ').trim() }

// 2-12-2026: filtro de precisión. gpt-4o marcaba frases generales sin cifra ni atribución («El marketing digital avanza…») y el
// corrector nunca convergía. Cada tipo exige su señal mínima en la frase; si no la tiene, no es invención.
var ATRIB = /seg[uú]n|estudio|expert|especialista|informe|reporte|encuesta|investigaci|datos de|cifras de|analistas|se estima|se calcula|INE|CMF|SII|SENCE|Banco Central|CChC|IAB|Google|Meta|OpenAI|Statista|eMarketer|Nielsen|Kantar|ministerio|subsecretar|universidad|C[aá]mara|asociaci/i
function plausible(p) {
  var f = String(p.frase || ''), t = String(p.tipo || '').toLowerCase(), num = /\d/.test(f.replace(/\b(19|20)\d{2}\b/g, ''))
  if (/^(cifra)$/.test(t)) return num
  if (/^norma/.test(t)) return /ley|art[ií]culo|art\.|c[oó]digo|decreto|DFL|SERNAC|SEC\b|direcci[oó]n del trabajo|inspecci[oó]n|superintendencia|ministerio/i.test(f)
  if (/fuente/.test(t)) return ATRIB.test(f) || num
  if (/^cita$/.test(t)) return /[«"“”»]|dijo|dice|afirm|coment|explic|seña|asegur|relat|cuenta que|testimonio/i.test(f)
  if (/^persona$/.test(t)) return /[A-ZÁÉÍÓÚ][a-záéíóúñ]+\s+[A-ZÁÉÍÓÚ][a-záéíóúñ]+/.test(f)
  if (/^caso$/.test(t)) return num || /cliente|empresa|caso|marca|tienda|cl[ií]nica|inmobiliaria|logr|redujo|aument|creci/i.test(f)
  return true
}

// Último recurso del corrector: borra del HTML las oraciones exactas que siguen marcadas (solo si están dentro de un nodo de texto).
function quitarFrases(html, problemas) {
  var out = html
  problemas.forEach(function (p) {
    var f = String(p.frase || '').trim(); if (f.length < 25) return
    var i = out.indexOf(f); if (i < 0) return
    var antes = out.lastIndexOf('<', i), cierre = out.lastIndexOf('>', i); if (antes > cierre) return // está dentro de una etiqueta
    var fin = i + f.length; while (/[\s.;,]/.test(out.charAt(fin)) && out.charAt(fin) !== '<' && fin - i - f.length < 3) fin++
    out = out.slice(0, i) + out.slice(fin)
  })
  return out.replace(/<(p|li|td)([^>]*)>\s*<\/\1>/g, '')
}

function revisarDuro(html) {
  var t = texto(html), out = []
  DUROS.forEach(function (d) { var m = t.match(d[0]); if (m) out.push({ tipo: d[1], frase: t.slice(Math.max(0, m.index - 60), m.index + 140) }) })
  return out
}

function llmOpenAI(openaiKey, fetchFn, modelo) {
  fetchFn = require('./openai-respaldo').envolver(fetchFn) // 9-12-2026: si OpenAI queda sin crédito, revisa Claude
  return async function (system, user, json) {
    for (var i = 0; i < 3; i++) {
      try {
        var r = await fetchFn('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + openaiKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: modelo || 'gpt-4o', temperature: 0.2, max_tokens: 16000, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], response_format: json ? { type: 'json_object' } : undefined }) })
        var d = await r.json(); if (d.choices && d.choices[0]) return d.choices[0].message.content
        console.log('  ⚠️ chequeo: respuesta sin choices', JSON.stringify(d).slice(0, 200))
      } catch (e) { console.log('  ⚠️ chequeo: ' + e.message) }
      await new Promise(function (s) { setTimeout(s, 3000 * (i + 1)) })
    }
    throw new Error('chequeo-contenido: el LLM no respondió')
  }
}

var SYS_REVISOR = 'Eres el control de calidad de una agencia. Detectas contenido INVENTADO en artículos de blog de clientes chilenos. Respondes solo JSON.'
function pedidoRevision(o) {
  return 'CLIENTE: ' + o.cliente + '\nHECHOS DEL CLIENTE (reales, se permiten tal cual):\n' + (o.hechos || []).map(function (h) { return '- ' + h }).join('\n') +
    '\n\nMarca como problema, citando la frase exacta (máx. 200 caracteres):\n' +
    '1. entrevista: entrevistas, encuestas o estudios propios que el autor dice haber hecho o que no se pueden verificar.\n' +
    '2. cita: citas textuales o afirmaciones atribuidas a una persona (con o sin nombre), testimonios.\n' +
    '3. persona: nombres de personas (reales o ficticios) que no estén en los HECHOS. No cuentan nombres de leyes (Ley Karin) ni de organismos.\n' +
    '4. caso: casos, clientes o empresas con resultados concretos que no estén en los HECHOS.\n' +
    '5. ficticio: entidades con letra o genéricas presentadas como reales («Empresa A», «Líder B», «Herramienta B», «Consultora X»).\n' +
    '6. cifra: porcentajes, montos, cantidades o plazos presentados como dato del mercado SIN fuente verificable nombrada en la misma oración (organismo, ley o artículo). NO marques: valores legales con su ley o artículo, hechos del cliente, años, números de artículos de ley, cantidades del propio texto («5 pasos»).\n' +
    '7. fuente_vaga: «según expertos», «estudios muestran», «un informe del sector», o un organismo (INE, SENCE, DT, CMF…) al que se atribuye una cifra o conclusión concreta que no se puede comprobar.\n' +
    '8. norma: una frase que cita una ley, un artículo o un organismo público para algo que esa norma NO dice o que contradice las NORMAS VERIFICADAS. NO marques las citas correctas, ni las que solo nombran la ley, ni las que no puedas evaluar con seguridad.\n' +
    '9. atributo: un dato (ubicación, tamaño, ahorro, modalidad, tarifa, resultado) atribuido a un cliente, proyecto u obra real con nombre que no figura en los HECHOS. NO marques descripciones de los servicios del cliente ni ejemplos presentados como supuestos.\n' +
    'NORMAS VERIFICADAS:\n' + NORMAS_VERIFICADAS.map(function (n) { return '- ' + n }).join('\n') + '\n' +
    'Sé estricto pero NO marques consejos generales, opiniones ni explicaciones sin cifras ni atribución: una frase sin número y sin «según…/estudios/expertos» no es invención. Un enlace a una página del propio sitio no es una cita.\n' +
    'Formato: {"problemas":[{"tipo":"cita","frase":"..."}]} (lista vacía si está limpio).\n\nTÍTULO: ' + o.titulo + '\n\nTEXTO:\n' + texto(o.html).slice(0, 60000)
}
var SYS_CORRECTOR = 'Eres editor senior de una agencia chilena. Corriges artículos HTML para que no tengan NADA inventado, conservando la estructura, los estilos inline, los enlaces, los H2/H3, las tablas y las preguntas frecuentes. Español de Chile, tuteo, sin voseo.'
function pedidoCorreccion(o, problemas) {
  return 'CLIENTE: ' + o.cliente + '\nHECHOS DEL CLIENTE (reales; puedes usarlos tal cual):\n' + (o.hechos || []).map(function (h) { return '- ' + h }).join('\n') +
    '\n\nPROBLEMAS DETECTADOS (todos deben desaparecer):\n' + problemas.map(function (p, i) { return (i + 1) + '. [' + p.tipo + '] ' + p.frase }).join('\n') +
    '\n\nINSTRUCCIONES:\n- Reescribe SOLO lo necesario: elimina o reemplaza cada frase con problema por una explicación general, criterios o pasos prácticos, sin cifras ni personas ni casos.\n' +
    '- Si una sección entera depende de entidades ficticias («Empresa A», «Líder B») o de testimonios, conviértela en una guía de criterios (qué mirar, cómo evaluarlo) sin nombres ni letras.\n' +
    '- Una cifra oficial solo se queda si nombras su fuente exacta (ley, artículo u organismo) y es un valor que conoces con certeza; si dudas, quítala.\n' +
    '- Problemas de tipo norma: ajusta la frase a lo que dice la norma (usa las NORMAS VERIFICADAS si aplica) o deja la idea sin citar la ley. Tipo atributo: deja solo lo que está en los HECHOS.\n' +
    'NORMAS VERIFICADAS:\n' + NORMAS_VERIFICADAS.map(function (n) { return '- ' + n }).join('\n') + '\n' +
    '- No agregues datos nuevos, ni personas, ni casos. No cambies el tema ni el título.\n- Conserva todo el HTML válido (mismos estilos inline, enlaces y bloques <script type="application/ld+json"> si los hay; si el JSON-LD repite una frase con problema, corrígela también).\n' +
    '- Devuelve JSON: {"html":"<html corregido completo>"}\n\nTÍTULO: ' + o.titulo + '\n\nHTML:\n' + o.html
}

function C_texto_largo(h) { return texto(h).length }
function parse(s) { try { return JSON.parse(String(s).trim().replace(/^```json?\n?/, '').replace(/\n?```$/, '')) } catch (e) { return null } }

// 1-1-2027: la lista «Fuentes» del final (título del documento + organización + año, con enlace) no es una afirmación.
// El revisor la marcaba como fuente_vaga y el artículo no se publicaba (Blog GEO de M&P, 31-12-2026).
function esFichaFuente(frase, html) {
  var f = normalizar(String(frase || '').replace(/[\[\]—–|-]/g, ' ')), li = String(html || '').match(/<li[^>]*>[\s\S]*?<\/li>/gi) || []
  for (var i = 0; i < li.length; i++) {
    var a = li[i].match(/<a[^>]+href=["']https?:\/\/[^>]*>([\s\S]*?)<\/a>/i); if (!a) continue
    var n = normalizar(texto(a[1]).replace(/[\[\]—–|-]/g, ' ')), t = normalizar(texto(li[i]).replace(/[\[\]—–|-]/g, ' '))
    if (n.length < 15 || t.length - n.length > 80) continue
    if (t.indexOf(f) >= 0 || (f.indexOf(n) >= 0 && f.length - n.length < 80)) return true
  }
  return false
}

async function revisar(o) {
  var llm = o.llm || llmOpenAI(o.openaiKey, o.fetch, o.modelo)
  var duros = revisarDuro(o.html)
  var j = parse(await llm(SYS_REVISOR, pedidoRevision(o), true)) || { problemas: [{ tipo: 'revisor', frase: 'el revisor no devolvió JSON' }] }
  // 2-12-2026: el revisor a veces devuelve como «frase» los ejemplos de sus instrucciones («según expertos», «estudios muestran»)
  // aunque no estén en el artículo: solo cuentan los problemas cuya frase aparece de verdad en el texto.
  var plano = normalizar(texto(o.html))
  var reales = (j.problemas || []).filter(function (p) {
    if (p.tipo === 'revisor') return true
    var f = normalizar(p.frase); if (!f) return false
    var trozo = f.length > 40 ? f.slice(0, 40) : f
    if (/fuente|cifra|cita|estudio/i.test(p.tipo) && esFichaFuente(p.frase, o.html)) return false
    if (!(plano.indexOf(trozo) >= 0 || plano.indexOf(f.slice(-40)) >= 0)) return false
    return plausible(p)
  })
  return duros.concat(reales)
}

// 31-12-2026: el corrector a veces devuelve el HTML con las comillas escapadas dos veces y el lector veía \" en el texto.
// Los <script> (JSON-LD) no se tocan: ahí \" es correcto y quitarlo rompe los datos estructurados.
function sinEscapes(h) {
  return String(h || '').split(/(<script[\s\S]*?<\/script>)/i).map(function (t, i) { return i % 2 ? t : t.replace(/\\+"/g, '"').replace(/\\n(?=\s*<)/g, '\n') }).join('')
}

async function revisarYCorregir(o) {
  var llm = o.llm || llmOpenAI(o.openaiKey, o.fetch, o.modelo)
  var html = sinEscapes(o.html), problemas = [], intentos = o.intentos || 3
  for (var i = 0; i <= intentos; i++) {
    problemas = await revisar({ titulo: o.titulo, html: html, cliente: o.cliente, hechos: o.hechos, llm: llm })
    console.log('  🔎 chequeo anti-invención ' + (i + 1) + ': ' + (problemas.length ? problemas.length + ' problema(s): ' + problemas.slice(0, 4).map(function (p) { return p.tipo }).join(', ') : 'limpio'))
    if (!problemas.length) return { ok: true, html: html, problemas: [], intentos: i }
    if (i === intentos) break
    var c = parse(await llm(SYS_CORRECTOR, pedidoCorreccion({ titulo: o.titulo, html: html, cliente: o.cliente, hechos: o.hechos }, problemas), true))
    if (c && c.html && c.html.length > html.length * 0.5) html = sinEscapes(c.html)
    else console.log('  ⚠️ corrector devolvió algo inválido; se reintenta')
  }
  // último recurso: quitar las oraciones que siguen marcadas y revisar una vez más
  var podado = quitarFrases(html, problemas)
  if (podado !== html && C_texto_largo(podado) > C_texto_largo(o.html) * 0.6) {
    var resto = await revisar({ titulo: o.titulo, html: podado, cliente: o.cliente, hechos: o.hechos, llm: llm })
    console.log('  🔎 chequeo tras quitar ' + problemas.length + ' frase(s): ' + (resto.length ? resto.length + ' problema(s)' : 'limpio'))
    if (!resto.length) return { ok: true, html: podado, problemas: [], intentos: intentos + 1 }
    return { ok: false, html: podado, problemas: resto, intentos: intentos + 1 }
  }
  return { ok: false, html: html, problemas: problemas, intentos: intentos }
}

module.exports = { esFichaFuente: esFichaFuente, sinEscapes: sinEscapes, plausible: plausible, quitarFrases: quitarFrases, REGLAS_PROMPT: REGLAS_PROMPT, revisarDuro: revisarDuro, revisar: revisar, revisarYCorregir: revisarYCorregir, texto: texto, llmOpenAI: llmOpenAI }
