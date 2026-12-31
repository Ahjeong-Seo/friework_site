export const KINDS = { s: "작은 폭죽", b: "큰 폭죽", h: "모양 폭죽", t: "글자 모양" };
export const SHAPES = { heart: "하트", star: "별", smile: "스마일", sheep: "양" };
const WORDS = [
  "(?<![다혹역택접몇열한두세네섯곱덟홉])[시씨씪슈쓔쉬쉽쒸쓉][이ㅣ]*[발벌빨뻘팔펄](?![점역])",
  "[씨씪쓔쒸쓉]바",
  "(?<![다혹역택접몇열한두세네섯곱덟홉])시바(?=$|\\s|[ㄹㅋㅎ새])",
  "시부[랄럴]",
  "ㅅㅣㅂㅏ",
  "[ㅅㅆ][ㅂ]",
  "[ㅅㅆ]발",
  "tlqkf",
  "[섊좆좇졷좄좃좉졽썅봊]",
  "[ㅈ조]까(?!지)",
  "ㅈ같",
  "ㅈㄹ",
  "[ㅈ]밥",
  "ㅂㅅ",
  "ㅄ",
  "[병븅빙][신딱딲](?=$|\\s|[아같새이들인ㅋㅎ년놈짓])",
  "ㅂ신",
  "존나",
  "ㅈㄴ",
  "좃",
  "[지쥐]랄",
  "염병",
  "옘병",
  "니[애에]미",
  "니엄마",
  "느금",
  "느그(?=$|\\s|[엄애아집])",
  "니엠",
  "앰생",
  "[엠앰]창",
  "엿먹",
  "개[새색]끼",
  "개[세쉐]끼",
  "[가이저그쌍십]\\s?[새섀색쉐]끼(?![양고강손])",
  "[새색]끼[야들]",
  "개[년놈](?!도)",
  "[썅쌍미씹]년(?!도)",
  "미친[년놈새]",
  "창[녀놈]",
  "화냥",
  "걸레년",
  "씹(?![어으는고을히])",
  "후장",
  "보빨",
  "(^|\\s)[보자]지(?=$|\\s(?!마|말|않|못))",
  "섹[스쓰]",
  "(^|\\s)자지[를가은는]",
  "오나홀",
  "따먹",
  "ㅗㅗ",
  "(^|\\s)ㅗ(?=$|\\s)",
  "야동",
  "딸딸이",
  "강간",
  "성폭행",
  "자살",
  "죽어라",
  "뒤[져질](?!세)",
  "디져(?!트)",
  "아가리",
  "머가리",
  "[한김]남충",
  "맘충",
  "급식충",
  "틀딱",
  "똥꼬충",
  "찐따",
  "개소리",
  "개돼지",
  "일베",
  "좌좀",
  "수꼴",
  "빨갱",
  "대깨",
  "꼴페미",
  "짱깨",
  "쪽[바빠][리뤼]",
  "깜둥이",
  "조센징",
  "호로[새자]",
  "애[미비](?=$|\\s|[없뒤])",
  "fuck",
  "shit",
  "bitch",
  "nigg",
  "\\bsex",
  "porn",
  "\\brape",
];
const BAD = new RegExp(WORDS.join("|"));
const INFO = /https?|www\.|\.(com|net|kr|io|me|gg)\b|@|01\d[\s.-]?\d{3,4}[\s.-]?\d{4}/i;
export const bad = (t) => {
  const n = t
    .normalize("NFC")
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248))
    .toLowerCase();
  const plain = n.replace(/[^\p{L}\s]/gu, "");
  const joined = plain.replace(/(?<=(^|\s)\p{L})\s+(?=\p{L}(\s|$))/gu, "");
  return INFO.test(n) || [n, plain, joined].some((v) => BAD.test(v));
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
