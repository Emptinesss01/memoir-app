const ALLOWED_TAGS = new Set(['p', 'br', 'h1', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'blockquote', 'a', 'span', 'div', 'pre', 'code', 'hr']);
const DROP_CONTENT_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'noscript']);
const MAX_LENGTH = 100000;

function sanitizeAttributes(tagName, attrs) {
  const clean = {};
  for (const [name, value] of Object.entries(attrs)) {
    const lower = name.toLowerCase();
    if (lower.startsWith('on')) continue;
    if (tagName === 'a' && lower === 'href') {
      const href = String(value).trim();
      if (/^(https?:|mailto:|\/|#)/i.test(href) && !/^(javascript|data|vbscript):/i.test(href)) {
        clean.href = href;
      }
      continue;
    }
    if (['span', 'div', 'p', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'pre', 'code', 'li', 'ul', 'ol', 'strong', 'b', 'em', 'i', 'u', 's', 'hr', 'br'].includes(tagName) && lower === 'style') {
      const style = String(value);
      if (!/expression|javascript:|url\s*\(/i.test(style)) clean.style = style.slice(0, 300);
    }
  }
  return clean;
}

function escapeText(text) {
  return text
    .replace(/&(?!(?:[a-zA-Z][a-zA-Z0-9]*|#[0-9]+|#x[0-9a-fA-F]+);)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function serializeAttrs(attrs) {
  return Object.entries(attrs)
    .map(([name, value]) => ` ${name}="${String(value).replace(/"/g, '&quot;')}"`)
    .join('');
}

const TAG_PATTERN = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
const ATTR_PATTERN = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;

function sanitizeHtml(html) {
  if (typeof html !== 'string' || !html) return '';
  let input = html.slice(0, MAX_LENGTH);

  for (const tag of DROP_CONTENT_TAGS) {
    input = input.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, 'gi'), '');
    input = input.replace(new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi'), '');
  }

  let output = '';
  let lastIndex = 0;
  let match;
  TAG_PATTERN.lastIndex = 0;

  while ((match = TAG_PATTERN.exec(input)) !== null) {
    output += escapeText(input.slice(lastIndex, match.index));
    const raw = match[0];
    const isClosing = /^<\//.test(raw);
    const tagName = match[1].toLowerCase();

    if (DROP_CONTENT_TAGS.has(tagName)) {
      lastIndex = TAG_PATTERN.lastIndex;
      continue;
    }

    if (ALLOWED_TAGS.has(tagName)) {
      if (isClosing) {
        output += `</${tagName}>`;
      } else {
        const attrText = raw.replace(/^<\/?[a-zA-Z][a-zA-Z0-9]*\b/, '').replace(/\/?>$/, '');
        const attrs = {};
        let attrMatch;
        ATTR_PATTERN.lastIndex = 0;
        while ((attrMatch = ATTR_PATTERN.exec(attrText)) !== null) {
          attrs[attrMatch[1]] = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? '';
        }
        output += `<${tagName}${serializeAttrs(sanitizeAttributes(tagName, attrs))}>`;
      }
    } else if (!isClosing) {
      // unwrap disallowed tags: keep inner content
    }
    lastIndex = TAG_PATTERN.lastIndex;
  }
  output += escapeText(input.slice(lastIndex));
  return output;
}

export function sanitizeNoteContent(content) {
  return sanitizeHtml(content);
}
