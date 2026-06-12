const BLOCKED_TAGS = ["script", "iframe", "object", "embed", "base", "form"];
const URL_ATTRS = ["href", "src", "xlink:href", "action", "formaction"];

/**
 * Sanitizes user-provided HTML for the Custom preview target:
 * removes <script> & co, inline on* handlers and javascript: URLs.
 * No script execution happens — DOMParser parses inert documents.
 */
export function sanitizeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");

  for (const tag of BLOCKED_TAGS) {
    doc.querySelectorAll(tag).forEach((el) => el.remove());
  }

  doc.body.querySelectorAll("*").forEach((el) => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) {
        el.removeAttribute(attr.name);
        continue;
      }
      if (URL_ATTRS.includes(name)) {
        const value = attr.value.replace(/[\s\u0000-\u001f]/g, "").toLowerCase();
        if (value.startsWith("javascript:") || value.startsWith("data:text/html")) {
          el.removeAttribute(attr.name);
        }
      }
      if (name === "srcset" && /javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    }
  });

  return doc.body.innerHTML;
}
