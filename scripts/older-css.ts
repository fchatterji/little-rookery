// iPads and iPhones that stay on Safari 15 know neither color-mix() nor sizes measured against a container (cqw, cqh).
// For them the build adds a second version of every rule that uses one, inside "@supports not", which newer browsers skip.
// Colours are mixed in another way there. Container sizes are counted in --cqw and --cqh, which src/older.ts keeps up to date.
const MIX = /color-mix\(in srgb, *((?:var\([^()]*(?:\([^()]*\))?[^()]*\)|#[0-9a-f]+)) *([\d.]+)%, *(#[0-9a-f]+|transparent)\)/gi, CQ = /(-?[\d.]+)(cq[wh])\b/g;
const color = (v: string, prop: string) => {
  const m = [...v.matchAll(MIX)]; if (!m.length) return v; const [all, base, part, other] = m[0], white = /^#fff(fff)?$/i.test(other);
  if (/^color$/.test(prop) && !white) return v.replace(MIX, 'var(--ink)');
  if (/^background(-color)?$/.test(prop) && white && v.trim() === all) { const film = `rgb(255 255 255 / ${(1 - +part / 100).toFixed(2)})`; return `linear-gradient(${film}, ${film}) ${base}`; }
  return v.replace(MIX, (_, b, p, o) => (/^(#0000|transparent)$/i.test(o) ? `rgb(255 236 170 / ${(+p / 200).toFixed(2)})` : b));
};
const size = (v: string) => v.replace(CQ, (_, n, u) => `calc(${n} * var(--${u}, ${u === 'cqw' ? 4 : 6}px))`);

interface Rule { head: string; body: string }
/** The rules of one block: selector or at-rule, and what is between its braces. */
function rules(css: string): Rule[] {
  const out: Rule[] = []; let at = 0;
  while (at < css.length) {
    const open = css.indexOf('{', at); if (open < 0) break; let depth = 1, i = open + 1; for (; depth && i < css.length; i++) if (css[i] === '{') depth++; else if (css[i] === '}') depth--;
    out.push({ head: css.slice(css.lastIndexOf(';', open) >= at ? css.lastIndexOf(';', open) + 1 : at, open).trim(), body: css.slice(open + 1, i - 1) }); at = i;
  }
  return out;
}
function older(css: string, needs: RegExp, change: (v: string, prop: string) => string): string {
  let out = '';
  for (const { head, body } of rules(css)) {
    if (!needs.test(body)) continue;
    if (/^@(-webkit-)?keyframes/.test(head)) out += `${head}{${change(body, '')}}`;
    else if (head[0] === '@') out += `${head}{${older(body, needs, change)}}`;
    else out += `${head}{${body.split(/;(?![^(]*\))/).map((x) => x.trim()).filter((x) => needs.test(x)).map((x) => { const k = x.slice(0, x.indexOf(':')).trim(); return `${k}:${change(x.slice(x.indexOf(':') + 1).trim(), k)}`; }).join(';')}}`;
  }
  return out;
}
export function withOlder(css: string) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, ''), mixed = older(plain, /color-mix\(/, color), sized = older(plain, /[\d.]cq[wh]\b/, size);
  return css + (mixed && `\n@supports not (color: color-mix(in srgb, red, red)){${mixed}}`) + (sized && `\n@supports not (width: 1cqw){${sized}}`);
}
