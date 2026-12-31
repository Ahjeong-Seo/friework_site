import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { tidy } from "../filter.js";

const env = process.env;
const URL_ = () => env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
const TOKEN = () => env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
const KEEP = 300;
const REPORTS_PER_HOUR = 20;

const reply = (status, body, cache = "no-store") =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cache,
    },
  });

async function redis(...commands) {
  const r = await fetch(URL_() + "/pipeline", {
    method: "POST",
    headers: { authorization: "Bearer " + TOKEN(), "content-type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!r.ok) throw new Error("redis " + r.status);
  return (await r.json()).map((x) => {
    if (x.error) throw new Error(x.error);
    return x.result;
  });
}

const hash = (s) =>
  createHash("sha256")
    .update(TOKEN() + s)
    .digest("hex");
const same = (a, b) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
const visitor = (req) => {
  const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || "?";
  return hash(ip.split(",")[0].trim()).slice(0, 24);
};
const isAdmin = (req) => {
  const given = req.headers.get("x-admin-key");
  return !!env.ADMIN_KEY && !!given && same(given, env.ADMIN_KEY);
};
const okId = (id) => typeof id === "string" && /^[0-9a-f]{16}$/.test(id);
const drop = (id) => redis(["HDEL", "wall:items", id], ["ZREM", "wall:order", id]);

async function guard(work) {
  if (!URL_() || !TOKEN())
    return reply(503, { error: "게시판 저장소가 연결되지 않았습니다." });
  try {
    return await work();
  } catch (e) {
    console.error(e);
    return reply(500, {
      error: "오류가 발생했습니다. 잠시 후 다시 시도하시기 바랍니다.",
    });
  }
}

export function GET() {
  return guard(async () => {
    const [ids] = await redis(["ZRANGE", "wall:order", "0", String(KEEP - 1), "REV"]);
    if (!ids.length) return reply(200, { items: [] }, "public, s-maxage=5");
    const [rows] = await redis(["HMGET", "wall:items", ...ids]);
    const items = rows.flatMap((row, i) => {
      if (!row) return [];
      const item = tidy(JSON.parse(row), false);
      return item ? [{ ...item, id: ids[i] }] : [];
    });
    return reply(200, { items }, "public, s-maxage=5");
  });
}

export function POST(req) {
  return guard(async () => {
    const raw = await req.text();
    if (raw.length > 1000) return reply(413, { error: "내용이 너무 깁니다." });
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return reply(400, { error: "잘못된 요청입니다." });
    }
    const who = visitor(req);
    if (body?.report !== undefined) {
      if (!okId(body.report)) return reply(400, { error: "잘못된 요청입니다." });
      const key = "wall:reports:" + who;
      const [count] = await redis(["INCR", key], ["EXPIRE", key, "3600"]);
      if (count > REPORTS_PER_HOUR)
        return reply(429, {
          error: "신고 횟수를 초과했습니다. 나중에 다시 시도하시기 바랍니다.",
        });
      await drop(body.report);
      return reply(200, { ok: true });
    }
    const item = tidy(body, false);
    if (!item) return reply(400, { error: "올릴 수 없는 내용입니다." });
    const [free] = await redis(["SET", "wall:wait:" + who, "1", "NX", "EX", "5"]);
    if (!free) return reply(429, { error: "5초 후에 다시 쏠 수 있습니다." });
    const id = randomBytes(8).toString("hex");
    const key = randomBytes(12).toString("hex");
    const [, , old] = await redis(
      ["HSET", "wall:items", id, JSON.stringify({ ...item, key: hash(key) })],
      ["ZADD", "wall:order", String(Date.now()), id],
      ["ZRANGE", "wall:order", "0", String(-KEEP - 1)],
    );
    if (old.length)
      await redis(["HDEL", "wall:items", ...old], ["ZREM", "wall:order", ...old]);
    return reply(201, { id, key });
  });
}

export function DELETE(req) {
  return guard(async () => {
    const q = new URL(req.url).searchParams;
    const admin = isAdmin(req);
    if (q.get("all") === "1") {
      if (!admin) return reply(403, { error: "관리자 키가 일치하지 않습니다." });
      await redis(["DEL", "wall:items", "wall:order"]);
      return reply(200, { ok: true });
    }
    const id = q.get("id");
    if (!okId(id)) return reply(400, { error: "잘못된 요청입니다." });
    if (!admin) {
      const [row] = await redis(["HGET", "wall:items", id]);
      const given = req.headers.get("x-item-key") || "";
      if (row && JSON.parse(row).key !== hash(given)) {
        return reply(403, { error: "삭제 권한이 없습니다." });
      }
    }
    await drop(id);
    return reply(200, { ok: true });
  });
}
