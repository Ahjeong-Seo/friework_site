export const KINDS = { s: "작은 폭죽", b: "큰 폭죽", h: "모양 폭죽", t: "글자 모양" };
export const SHAPES = { heart: "하트", star: "별", smile: "스마일", sheep: "양" };
const WORDS = [
  "시발(?![점역])",
  "씨발",
  "씨팔",
  "시팔",
  "ㅅㅂ",
  "ㅆㅂ",
  "병신",
  "븅신",
  "ㅂㅅ",
  "개새끼",
  "새끼야",
  "좆",
  "존나",
  "지랄",
  "ㅈㄹ",
  "니애미",
  "니엄마",
  "느금",
  "엠창",
  "창녀",
  "섹스",
  "강간",
  "야동",
  "자살",
  "죽어라",
  "뒤져라",
  "fuck",
  "shit",
  "bitch",
  "nigg",
  "\\bsex",
  "porn",
  "\\brape",
  "(^|\\s)[보자]지(?=$|\\s(?!마|말|않|못))",
  "(^|\\s)[씨시]\\s+발(?=$|\\s)",
  "(^|\\s)병\\s+신(?=$|\\s)",
];
const BAD = new RegExp(WORDS.join("|"));
const INFO = /https?|www\.|\.(com|net|kr|io|me|gg)\b|@|01\d[\s.-]?\d{3,4}[\s.-]?\d{4}/i;
export const bad = (t) => {
  const n = t.normalize("NFKC").toLowerCase();
  return INFO.test(n) || BAD.test(n) || BAD.test(n.replace(/[^\p{L}\s]/gu, ""));
};
export const cut = (t, n) =>
  [
    ...String(t ?? "")
      .normalize("NFC")
      .replace(/\p{C}/gu, "")
      .trim(),
  ]
    .slice(0, n)
    .join("");
export const isDrawing = (s) =>
  typeof s === "string" && /^[0-9a-f]{64}$/.test(s) && /[^0]/.test(s);
export function tidy(o, drawings) {
  if (typeof o === "string") o = { t: o, k: "t" };
  if (!o || typeof o !== "object" || !Object.hasOwn(KINDS, o.k)) return null;
  const item = { t: cut(o.t, 20), k: o.k };
  if (o.k === "h") {
    const known = typeof o.s === "string" && Object.hasOwn(SHAPES, o.s);
    if (!known && !(drawings && isDrawing(o.s))) return null;
    item.s = o.s;
  }
  if ((!item.t && item.k === "t") || bad(item.t)) return null;
  const n = cut(o.n, 10);
  if (n && !bad(n)) item.n = n;
  return item;
}
