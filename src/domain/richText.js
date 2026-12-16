/**
 * Descripciones del admin: el editor guarda HTML (<p>, <br>, listas). Se pasan a
 * texto, nunca se inyecta HTML en la página. El texto plano queda igual.
 */
const ENTITIES = { nbsp: ' ', lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };

function decode(text) {
  return text.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]+));/gi, (match, dec, hex, name) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? match;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

/** Texto o HTML del admin → párrafos (strings). [] si no hay nada para mostrar. */
export function toParagraphs(value) {
  let text = String(value || '').replace(/\r\n/g, '\n');
  if (/<\/?[a-z][^>]*>/i.test(text)) {
    text = text
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<li\b[^>]*>/gi, '• ')
      .replace(/<\/li>/gi, '\n')
      .replace(/<\/(p|div|ul|ol|h[1-6]|blockquote)>/gi, '\n\n')
      .replace(/<\/?[a-z][^>]*>/gi, '');
  }
  return decode(text).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
