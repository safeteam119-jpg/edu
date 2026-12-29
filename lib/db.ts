import fs from "fs";
import path from "path";
import { EduLog, yearMonthOf } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

interface DbShape {
  logs: EduLog[];
}

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ logs: [] } as DbShape, null, 2), "utf-8");
  }
}

function readAll(): DbShape {
  ensureDb();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.logs)) return { logs: [] };
    return parsed;
  } catch {
    return { logs: [] };
  }
}

function writeAll(data: DbShape) {
  ensureDb();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// 동시 쓰기로 인한 데이터 유실을 막기 위한 간단한 직렬화 큐
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(fn: () => T): Promise<T> {
  const run = queue.then(fn, fn) as Promise<T>;
  queue = run.catch(() => undefined);
  return run;
}

export function listLogs(filter?: { yearMonth?: string; storeName?: string }): EduLog[] {
  const { logs } = readAll();
  let result = logs.slice();
  if (filter?.yearMonth) {
    result = result.filter((l) => yearMonthOf(l.eduDate) === filter.yearMonth);
  }
  if (filter?.storeName) {
    const q = filter.storeName.trim();
    if (q) result = result.filter((l) => l.storeName.includes(q));
  }
  result.sort((a, b) => (a.eduDate < b.eduDate ? 1 : a.eduDate > b.eduDate ? -1 : 0));
  return result;
}

export function getLog(id: string): EduLog | undefined {
  const { logs } = readAll();
  return logs.find((l) => l.id === id);
}

export function findByStoreMonth(storeName: string, yearMonth: string): EduLog | undefined {
  const { logs } = readAll();
  return logs.find(
    (l) => l.storeName === storeName && yearMonthOf(l.eduDate) === yearMonth
  );
}

export async function saveLog(log: EduLog): Promise<EduLog> {
  return enqueue(() => {
    const data = readAll();
    const idx = data.logs.findIndex((l) => l.id === log.id);
    if (idx >= 0) {
      data.logs[idx] = log;
    } else {
      data.logs.push(log);
    }
    writeAll(data);
    return log;
  });
}

export async function deleteLog(id: string): Promise<boolean> {
  return enqueue(() => {
    const data = readAll();
    const before = data.logs.length;
    data.logs = data.logs.filter((l) => l.id !== id);
    writeAll(data);
    return data.logs.length < before;
  });
}

export function listYearMonths(): string[] {
  const { logs } = readAll();
  const set = new Set(logs.map((l) => yearMonthOf(l.eduDate)));
  return Array.from(set).sort().reverse();
}
