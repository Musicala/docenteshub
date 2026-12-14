import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { prepareTeacherContract2026_2, validateTeacherContractFormalization } from "../modules/teacher-contract-2026-2.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(path.join(root, "app.js"), "utf8");
const marker = "const TEACHER_CONTRACT_DEFAULT = ";
const start = source.indexOf(marker);
if (start < 0) throw new Error("No se encontró TEACHER_CONTRACT_DEFAULT en app.js.");
const objectStart = source.indexOf("{", start + marker.length);
let depth = 0, quote = "", escaped = false, end = -1;
for (let index = objectStart; index < source.length; index += 1) {
  const char = source[index];
  if (quote) {
    if (escaped) escaped = false;
    else if (char === "\\") escaped = true;
    else if (char === quote) quote = "";
    continue;
  }
  if (char === '"' || char === "'") { quote = char; continue; }
  if (char === "`") throw new Error("La extracción del contrato encontró una plantilla dinámica inesperada.");
  if (char === "{") depth += 1;
  if (char === "}" && --depth === 0) { end = index + 1; break; }
}
if (end < 0) throw new Error("No se pudo leer completa la plantilla del contrato.");
const legacy = vm.runInNewContext(`(${source.slice(objectStart, end)})`);

const testToday = "2026-10-04";
const terms = {
  contratistaNombre: "FORMADOR DE PRUEBA - DATOS FICTICIOS",
  contratistaDocumento: "222222222",
  contratistaDireccion: "Dirección ficticia de prueba",
  contratistaTelefono: "3000000000",
  areas: "Formación artística de prueba",
  modalidades: "Musicala Virtual personalizado",
  grupos: "Estudiante de prueba (identidad ficticia)",
  fechaInicio: "2026-11-01",
  fechaFin: "2027-10-31",
  valorSesion: "25000",
  valorLetras: "veinticinco mil pesos colombianos",
  bankAccountType: "Ahorros",
  bankName: "Banco de prueba",
  cuenta: "000000000000",
  arlNombre: "ARL FICTICIA DE PRUEBA",
  arlRiskClass: "2",
  arlAffiliationDate: "2026-10-03",
  arlCoverageStartDate: "2026-10-04",
  accountHolderName: "FORMADOR DE PRUEBA - DATOS FICTICIOS",
  accountHolderDocument: "222222222",
  modalidadTarifas: [{ modalidad: "Musicala Virtual personalizado", valor: "25000", letras: "veinticinco mil pesos colombianos" }]
};
const validation = validateTeacherContractFormalization({
  terms, representativeDocument: "111111111", today: testToday, signatureDate: testToday
});
if (!validation.valid) throw new Error(`Datos de prueba inválidos: ${validation.errors.join("; ")}`);

const contract = prepareTeacherContract2026_2(legacy);
const defaults = Object.fromEntries(Object.keys(contract.defaults || {}).map((key) => [key, "DATO INSTITUCIONAL FICTICIO DE PRUEBA"]));
Object.assign(defaults, {
  RAZON_SOCIAL: "MUSICALA DE PRUEBA S.A.S. (DATOS FICTICIOS)", NIT: "900000000-1 (FICTICIO)",
  REPRESENTANTE_LEGAL: "REPRESENTANTE DE PRUEBA", REPRESENTANTE_DOCUMENTO: "111111111 (FICTICIO)",
  CIUDAD: "Ciudad de prueba", SEDE_NOMBRE: "Sede ficticia", SEDE_DIRECCION: "Dirección ficticia",
  DURACION_SESION: "60", FECHA_CORTE: "último día de cada mes", DOCUMENTO_COBRO: "cuenta de cobro de prueba",
  PLAZO_PAGO: "cinco (5) días hábiles", PLAZO_SUBSANACION: "cinco (5) días hábiles",
  AVISO_CAMBIO: "dos (2) días", AVISO_CANCELA: "un (1) día", AVISO_AUSENCIA: "dos (2) días",
  ANTICIPACION_CAMBIO: "dos (2) días", PAGO_CANCELACION: "cien por ciento (100%) de prueba",
  REGLA_SIN_ESTUDIANTES: "regla económica ficticia, sujeta a revisión", REGLA_FALLA_VIRTUAL: "regla ficticia, sujeta a revisión",
  REGLA_COMPARTIDA: "pago según acuerdo ficticio y tiempo efectivamente prestado", TARIFA_REEMPLAZO: "tarifa ficticia acordada",
  PLAZO_ACLARACION: "cinco (5) días hábiles", PREAVISO: "treinta (30) días calendario", PLAZO_CIERRE: "cinco (5) días hábiles",
  DIAS_FUERZA_MAYOR: "treinta (30) días", PLAZO_BITACORA: "veinticuatro (24) horas", PLAZO_INFORME: "cinco (5) días hábiles",
  DURACION_CONFIDENCIALIDAD: "tres (3) años", PLAZO_NO_CAPTACION: "un (1) año, solo captación directa y activa",
  CANAL_OFICIAL: "canal@example.invalid", CANAL_DATOS: "privacidad@example.invalid", VENTANA_RESPUESTA: "plazo razonable según naturaleza",
  SUPERVISOR: "Responsable de prueba", PLAZO_ARREGLO: "quince (15) días hábiles",
  MECANISMO_CONTROVERSIAS: "autoridad competente conforme a la ley", REGLA_PI: contract.defaults.REGLA_PI,
  MANUAL_VERSION: "1.0 (ficticio)", MANUAL_FECHA: "2026-10-04 (ficticia)", MANUAL_CAMBIOS: "Versión de prueba sin publicación institucional"
});
const values = { ...defaults };
for (const [name, value] of Object.entries(terms)) {
  if (["modalidadTarifas"].includes(name)) continue;
  const key = name.replace(/([A-Z])/g, "_$1").toUpperCase();
  values[key] = value || "No aplica (prueba)";
}
const resolve = (value) => String(value || "").replace(/\{\{([A-Z_]+)\}\}/g, (_match, key) => values[key] || "DATO DE PRUEBA")
  .replace("Ventanas de respuesta razonable: plazo razonable según naturaleza.", "Las comunicaciones ordinarias se atienden en plazo razonable, sin horario ni disponibilidad general.");
const baseFields = ["contratistaNombre", "contratistaDocumento", "contratistaDireccion", "contratistaTelefono", "areas", "modalidades", "grupos", "fechaInicio", "fechaFin", "valorSesion", "valorLetras", "bankAccountType", "bankName", "cuenta"];
const extraFields = ["arlNombre", "arlRiskClass", "arlAffiliationDate", "arlCoverageStartDate", "accountHolderName", "accountHolderDocument"];
const fields = (name) => name === "cuenta" ? "Número de cuenta de EL CONTRATISTA" : name;
const annexALines = ["## Datos del contrato", `Contratante: ${values.RAZON_SOCIAL}, NIT ${values.NIT}`, `Duración de la sesión: ${values.DURACION_SESION} minutos`, `Sede de Musicala: ${values.SEDE_DIRECCION}`, `Responsable contractual: ${values.SUPERVISOR}`];
for (const field of [...baseFields, ...extraFields]) annexALines.push(`${fields(field)}: ${values[field.replace(/([A-Z])/g, "_$1").toUpperCase()] || "No aplica (prueba)"}`);
annexALines.push("## Tarifa de prueba", "Musicala Virtual personalizado: $25.000 COP por sesión (veinticinco mil pesos colombianos).", "## Alcance", "Las actividades adicionales requieren propuesta y aceptación independiente.");
const sections = [
  { id: "CONTRATO", title: contract.title, body: resolve(contract.body) },
  { id: "A", title: "Anexo A. Condiciones particulares", body: annexALines.join("\n") },
  ...contract.annexes.map((item) => ({ id: item.id, title: item.title, body: resolve(item.body) }))
];
const intro = resolve(contract.intro);
const snapshotText = [contract.title, `Versión ${contract.version}`, intro, ...sections.map((item) => `${item.title}\n${item.body}`)].join("\n\n");
const hash = crypto.createHash("sha256").update(snapshotText, "utf8").digest("hex");
const unresolved = snapshotText.match(/\{\{[A-Z_]+\}\}|pendiente por definir/gi) || [];
if (unresolved.length) throw new Error(`Hay ${unresolved.length} marcadores sin resolver en el contrato sintético.`);

const esc = (text) => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const renderBody = (text) => String(text).split("\n").filter((line) => line.trim()).map((line) => line.startsWith("## ")
  ? `<h3>${esc(line.slice(3))}</h3>` : `<p>${esc(line)}</p>`).join("\n");
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Prueba contrato Musicala 2026.2 - datos ficticios</title><style>
@page{size:letter;margin:18mm 17mm 20mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#172238;font-size:10.5pt;line-height:1.45;margin:0}h1{font-size:19pt;line-height:1.2;margin:0 0 7mm}h2{font-size:14pt;margin:8mm 0 3mm;border-bottom:1px solid #d8deea;padding-bottom:2mm;page-break-after:avoid}h3{font-size:11pt;margin:5mm 0 1.5mm;page-break-after:avoid}p{margin:0 0 2.6mm;orphans:3;widows:3}.cover{background:#fff3d1;border:1px solid #cf9d32;padding:5mm;margin:0 0 7mm;font-weight:bold}.intro{font-size:11pt;margin-bottom:6mm}.evidence{margin-top:12mm;padding:5mm;border:1px solid #9ea8b8;page-break-inside:avoid}.hash{font-family:monospace;font-size:8pt;overflow-wrap:anywhere}.section{page-break-before:auto}.section:not(:first-of-type){margin-top:3mm}strong{font-weight:700}</style></head><body>
<div class="cover">BORRADOR DE PRUEBA - TODOS LOS DATOS SON FICTICIOS. NO FIRMAR NI USAR COMO CONTRATO.</div>
<h1>${esc(contract.title)}</h1><p><strong>Versión ${esc(contract.version)} · Aceptación sintética: 4 de octubre de 2026, 10:00 a. m. hora Colombia</strong></p><p class="intro">${esc(intro)}</p>
${sections.map((section, index) => `<section class="section">${index === 0 ? "" : `<h2>${esc(section.title)}</h2>`}${renderBody(section.body)}</section>`).join("\n")}
<section class="evidence"><h2>Constancia sintética de aceptación</h2><p>FORMADOR DE PRUEBA - DATOS FICTICIOS · documento ficticio 222222222</p><p>Usuario de prueba: formador@example.invalid</p><p>Fecha y hora sintéticas: 4 de octubre de 2026, 10:00 a. m. (America/Bogota)</p><p>Versión ${esc(contract.version)} · ID de prueba: 00000000-0000-4000-8000-000000000001</p><p>Firma de prueba - no es una firma real.</p><p>Huella SHA-256 del texto integral del contrato y anexos:</p><p class="hash">${hash}</p></section>
</body></html>`;
const out = path.join(root, "output", "pdf");
fs.mkdirSync(out, { recursive: true });
const htmlPath = path.join(out, "CONTRATO_PRUEBA_2026-2_DATOS_FICTICIOS.html");
fs.writeFileSync(htmlPath, html, "utf8");
console.log(JSON.stringify({ version: contract.version, sectionCount: sections.length, hash, unresolvedCount: unresolved.length, htmlPath }, null, 2));
