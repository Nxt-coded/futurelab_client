/**
 * In-Browser Multi-File Node.js (require/import, http, express, Router) + MongoDB + React Runtime
 * for FutureLab's Full-Stack & API Sandbox.
 */

export type DBDoc = Record<string, any> & { _id: string };
export type DBState = Record<string, DBDoc[]>;

const STORAGE_KEY = 'fl_mern_sandbox_db_v1';

export function generateObjectId(): string {
  const ts = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
  let rand = '';
  for (let i = 0; i < 16; i++) {
    rand += Math.floor(Math.random() * 16).toString(16);
  }
  return ts + rand;
}

export const DEFAULT_SEED_DB: DBState = {
  students: [
    {
      _id: '676f10a1c9b2e10011223301',
      name: 'David Okafor',
      grade: 'SSS 3',
      track: 'Full-Stack MERN',
      xp: 340,
      badges: ['MongoDB', 'Express', 'React'],
      active: true,
    },
    {
      _id: '676f10a1c9b2e10011223302',
      name: 'Amara Bello',
      grade: 'SSS 3',
      track: 'AI & Python',
      xp: 410,
      badges: ['Python', 'APIs', 'ML'],
      active: true,
    },
    {
      _id: '676f10a1c9b2e10011223303',
      name: 'Tobi Adeyemi',
      grade: 'SSS 2',
      track: 'Backend APIs',
      xp: 225,
      badges: ['Node.js', 'Express'],
      active: true,
    },
    {
      _id: '676f10a1c9b2e10011223304',
      name: 'Chisom Nwosu',
      grade: 'SSS 1',
      track: 'Logic Engine',
      xp: 180,
      badges: ['JavaScript'],
      active: false,
    },
  ],
  courses: [
    {
      _id: '676f20b1c9b2e10011224401',
      title: 'MongoDB & NoSQL Mastery',
      level: 'SSS 3',
      modules: 12,
      xpReward: 150,
    },
    {
      _id: '676f20b1c9b2e10011224402',
      title: 'Express REST APIs',
      level: 'SSS 2',
      modules: 12,
      xpReward: 120,
    },
    {
      _id: '676f20b1c9b2e10011224403',
      title: 'React Frontend State',
      level: 'SSS 3',
      modules: 10,
      xpReward: 140,
    },
  ],
};

export function loadSandboxDB(): DBState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // fallback to default seed
  }
  return JSON.parse(JSON.stringify(DEFAULT_SEED_DB));
}

export function saveSandboxDB(db: DBState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

export class SandboxObjectId {
  public id: string;
  constructor(id?: string | SandboxObjectId) {
    if (id instanceof SandboxObjectId) this.id = id.id;
    else this.id = id ? String(id) : generateObjectId();
  }
  toString() { return this.id; }
  toHexString() { return this.id; }
  valueOf() { return this.id; }
  toJSON() { return this.id; }
}

function unwrapValue(v: any): any {
  return v instanceof SandboxObjectId ? v.id : v;
}

function matchesFilter(doc: any, filter: Record<string, any> = {}): boolean {
  if (!filter || Object.keys(filter).length === 0) return true;
  for (const [key, rawCond] of Object.entries(filter)) {
    const cond = unwrapValue(rawCond);
    if (key === '$and' && Array.isArray(cond)) {
      if (!cond.every((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    const val = unwrapValue(doc[key]);
    if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof RegExp)) {
      for (const [op, rawTarget] of Object.entries(cond)) {
        const target = unwrapValue(rawTarget);
        if (op === '$eq' && val !== target) return false;
        if (op === '$ne' && val === target) return false;
        if (op === '$gt' && !(Number(val) > Number(target))) return false;
        if (op === '$gte' && !(Number(val) >= Number(target))) return false;
        if (op === '$lt' && !(Number(val) < Number(target))) return false;
        if (op === '$lte' && !(Number(val) <= Number(target))) return false;
        if (op === '$in' && Array.isArray(target) && !target.map(unwrapValue).includes(val)) return false;
        if (op === '$nin' && Array.isArray(target) && target.map(unwrapValue).includes(val)) return false;
        if (op === '$regex') {
          const rx = target instanceof RegExp ? target : new RegExp(String(target), String((cond as any).$options || 'i'));
          if (!rx.test(String(val ?? ''))) return false;
        }
      }
    } else if (cond instanceof RegExp) {
      if (!cond.test(String(val ?? ''))) return false;
    } else {
      if (Array.isArray(val)) {
        if (!val.includes(cond)) return false;
      } else if (val !== cond) {
        return false;
      }
    }
  }
  return true;
}

function applyUpdateOps(doc: DBDoc, update: Record<string, any>): DBDoc {
  const next = { ...doc };
  let hasOperator = false;
  for (const [k, v] of Object.entries(update)) {
    if (k === '$set' && v && typeof v === 'object') {
      hasOperator = true;
      Object.assign(next, v);
    } else if (k === '$inc' && v && typeof v === 'object') {
      hasOperator = true;
      for (const [field, delta] of Object.entries(v)) {
        next[field] = (Number(next[field]) || 0) + Number(delta);
      }
    } else if (k === '$push' && v && typeof v === 'object') {
      hasOperator = true;
      for (const [field, item] of Object.entries(v)) {
        const arr = Array.isArray(next[field]) ? [...next[field]] : [];
        arr.push(item);
        next[field] = arr;
      }
    } else if (k === '$unset' && v && typeof v === 'object') {
      hasOperator = true;
      for (const field of Object.keys(v)) {
        delete next[field];
      }
    }
  }
  if (!hasOperator) {
    Object.assign(next, update);
  }
  next._id = doc._id;
  return next;
}

function applyProjection(doc: DBDoc, projection?: Record<string, 0 | 1>): Record<string, any> {
  if (!projection || Object.keys(projection).length === 0) return { ...doc };
  const includeKeys = Object.entries(projection).filter(([, v]) => v === 1).map(([k]) => k);
  if (includeKeys.length > 0) {
    const out: Record<string, any> = {};
    if (projection._id !== 0) out._id = doc._id;
    for (const k of includeKeys) {
      if (k in doc) out[k] = doc[k];
    }
    return out;
  }
  const out = { ...doc };
  for (const [k, v] of Object.entries(projection)) {
    if (v === 0) delete out[k];
  }
  return out;
}

export class SandboxCollection {
  constructor(
    private name: string,
    private getState: () => DBState,
    private commitState: (next: DBState) => void
  ) {}

  private list(): DBDoc[] {
    const state = this.getState();
    return state[this.name] || [];
  }

  async find(filter: Record<string, any> = {}, projection?: Record<string, 0 | 1>) {
    return this.list()
      .filter((d) => matchesFilter(d, filter))
      .map((d) => applyProjection(d, projection));
  }

  async findOne(filter: Record<string, any> = {}, projection?: Record<string, 0 | 1>) {
    const hit = this.list().find((d) => matchesFilter(d, filter));
    return hit ? applyProjection(hit, projection) : null;
  }

  async countDocuments(filter: Record<string, any> = {}) {
    return this.list().filter((d) => matchesFilter(d, filter)).length;
  }

  async insertOne(doc: Record<string, any>) {
    const state = { ...this.getState() };
    const col = [...(state[this.name] || [])];
    const newDoc: DBDoc = {
      ...doc,
      _id: doc._id ? String(doc._id) : generateObjectId(),
      createdAt: doc.createdAt || new Date().toISOString(),
    };
    col.push(newDoc);
    state[this.name] = col;
    this.commitState(state);
    return { acknowledged: true, insertedId: newDoc._id, document: newDoc };
  }

  async insertMany(docs: Record<string, any>[]) {
    const state = { ...this.getState() };
    const col = [...(state[this.name] || [])];
    const insertedIds: string[] = [];
    for (const doc of docs) {
      const newDoc: DBDoc = {
        ...doc,
        _id: doc._id ? String(doc._id) : generateObjectId(),
        createdAt: doc.createdAt || new Date().toISOString(),
      };
      col.push(newDoc);
      insertedIds.push(newDoc._id);
    }
    state[this.name] = col;
    this.commitState(state);
    return { acknowledged: true, insertedCount: insertedIds.length, insertedIds };
  }

  async updateOne(filter: Record<string, any>, update: Record<string, any>) {
    const state = { ...this.getState() };
    const col = [...(state[this.name] || [])];
    const idx = col.findIndex((d) => matchesFilter(d, filter));
    if (idx === -1) return { matchedCount: 0, modifiedCount: 0 };
    col[idx] = applyUpdateOps(col[idx], update);
    state[this.name] = col;
    this.commitState(state);
    return { matchedCount: 1, modifiedCount: 1, document: col[idx] };
  }

  async updateMany(filter: Record<string, any>, update: Record<string, any>) {
    const state = { ...this.getState() };
    const col = [...(state[this.name] || [])];
    let count = 0;
    for (let i = 0; i < col.length; i++) {
      if (matchesFilter(col[i], filter)) {
        col[i] = applyUpdateOps(col[i], update);
        count++;
      }
    }
    state[this.name] = col;
    this.commitState(state);
    return { matchedCount: count, modifiedCount: count };
  }

  async deleteOne(filter: Record<string, any>) {
    const state = { ...this.getState() };
    const col = [...(state[this.name] || [])];
    const idx = col.findIndex((d) => matchesFilter(d, filter));
    if (idx === -1) return { deletedCount: 0 };
    col.splice(idx, 1);
    state[this.name] = col;
    this.commitState(state);
    return { deletedCount: 1 };
  }

  async findOneAndDelete(filter: Record<string, any>) {
    const state = { ...this.getState() };
    const col = [...(state[this.name] || [])];
    const idx = col.findIndex((d) => matchesFilter(d, filter));
    if (idx === -1) return null;
    const [removed] = col.splice(idx, 1);
    state[this.name] = col;
    this.commitState(state);
    return removed;
  }

  async findOneAndUpdate(filter: Record<string, any>, update: Record<string, any>) {
    const state = { ...this.getState() };
    const col = [...(state[this.name] || [])];
    const idx = col.findIndex((d) => matchesFilter(d, filter));
    if (idx === -1) return null;
    col[idx] = applyUpdateOps(col[idx], update);
    state[this.name] = col;
    this.commitState(state);
    return col[idx];
  }

  async findById(id: string | SandboxObjectId) {
    return this.findOne({ _id: unwrapValue(id) });
  }

  async findByIdAndDelete(id: string | SandboxObjectId) {
    return this.findOneAndDelete({ _id: unwrapValue(id) });
  }

  async findByIdAndUpdate(id: string | SandboxObjectId, update: Record<string, any>) {
    return this.findOneAndUpdate({ _id: unwrapValue(id) }, update);
  }

  async deleteMany(filter: Record<string, any>) {
    const state = { ...this.getState() };
    const col = state[this.name] || [];
    const kept = col.filter((d) => !matchesFilter(d, filter));
    const deletedCount = col.length - kept.length;
    state[this.name] = kept;
    this.commitState(state);
    return { deletedCount };
  }

  async aggregate(pipeline: Record<string, any>[]) {
    let rows: any[] = [...this.list()];
    for (const stage of pipeline || []) {
      if (stage.$match) {
        rows = rows.filter((d) => matchesFilter(d, stage.$match));
      } else if (stage.$group) {
        const spec = stage.$group;
        const idExpr = spec._id;
        const groups = new Map<string, { _id: any; items: any[] }>();
        for (const r of rows) {
          const keyVal =
            typeof idExpr === 'string' && idExpr.startsWith('$')
              ? r[idExpr.slice(1)]
              : idExpr === null
              ? null
              : idExpr;
          const mapKey = JSON.stringify(keyVal);
          if (!groups.has(mapKey)) groups.set(mapKey, { _id: keyVal, items: [] });
          groups.get(mapKey)!.items.push(r);
        }
        rows = Array.from(groups.values()).map(({ _id, items }) => {
          const out: Record<string, any> = { _id };
          for (const [accKey, expr] of Object.entries(spec)) {
            if (accKey === '_id' || !expr || typeof expr !== 'object') continue;
            if ('$sum' in expr) {
              const target = (expr as any).$sum;
              if (typeof target === 'number') {
                out[accKey] = items.length * target;
              } else if (typeof target === 'string' && target.startsWith('$')) {
                const field = target.slice(1);
                out[accKey] = items.reduce((s, it) => s + (Number(it[field]) || 0), 0);
              }
            } else if ('$avg' in expr) {
              const field = String((expr as any).$avg).replace(/^\$/, '');
              const sum = items.reduce((s, it) => s + (Number(it[field]) || 0), 0);
              out[accKey] = items.length ? Math.round((sum / items.length) * 100) / 100 : 0;
            } else if ('$count' in expr) {
              out[accKey] = items.length;
            }
          }
          return out;
        });
      } else if (stage.$sort) {
        const entries = Object.entries(stage.$sort);
        rows.sort((a, b) => {
          for (const [field, dir] of entries) {
            if (a[field] < b[field]) return Number(dir) >= 0 ? -1 : 1;
            if (a[field] > b[field]) return Number(dir) >= 0 ? 1 : -1;
          }
          return 0;
        });
      } else if (stage.$limit) {
        rows = rows.slice(0, Number(stage.$limit) || 10);
      } else if (stage.$project) {
        rows = rows.map((r) => applyProjection(r, stage.$project));
      }
    }
    return rows;
  }
}

export function createSandboxDB(
  getState: () => DBState,
  commitState: (next: DBState) => void
) {
  const target = {
    collection(name: string) {
      return new SandboxCollection(name, getState, commitState);
    },
    getCollectionNames() {
      return Object.keys(getState());
    },
  };
  return new Proxy(target, {
    get(obj, prop: string) {
      if (prop in obj) return (obj as any)[prop];
      return new SandboxCollection(prop, getState, commitState);
    },
  });
}

// ── In-Browser Express Router + app.use() + Raw Node http.createServer() ──
type RouteHandler = (req: any, res: any, next?: () => void) => any;
export interface RouteEntry {
  method: string;
  pattern: string;
  regex: RegExp;
  paramNames: string[];
  handler: RouteHandler;
  sourceFile?: string;
}

export interface TrackedError {
  id: string;
  phase: 'compile' | 'module' | 'runtime' | 'request';
  file: string;
  line: number | null;
  column: number | null;
  message: string;
  stack?: string;
  endpoint?: string;
  ts: string;
}

function normalizePath(p: string): string {
  const clean = ('/' + p).replace(/\/+/g, '/');
  return clean.length > 1 ? clean.replace(/\/+$/, '') : '/';
}

function joinPaths(prefix: string, child: string): string {
  if (!prefix || prefix === '/') return normalizePath(child);
  if (!child || child === '/') return normalizePath(prefix);
  return normalizePath(`${prefix}/${child}`);
}

function compileRoute(pattern: string) {
  const paramNames: string[] = [];
  const norm = normalizePath(pattern);
  const escaped = norm
    .replace(/:([A-Za-z0-9_]+)/g, (_, name) => {
      paramNames.push(name);
      return '([^/]+)';
    })
    .replace(/\//g, '\\/');
  return { regex: new RegExp(`^${escaped}$`), paramNames };
}

export class SandboxExpressRouter {
  public routes: RouteEntry[] = [];
  public middlewares: { prefix: string; handler: RouteHandler }[] = [];
  public subRouters: { prefix: string; router: SandboxExpressRouter }[] = [];

  private register(method: string, pattern: string, handlers: RouteHandler[]) {
    const { regex, paramNames } = compileRoute(pattern);
    const finalHandler = handlers[handlers.length - 1];
    this.routes.push({
      method: method.toUpperCase(),
      pattern: normalizePath(pattern),
      regex,
      paramNames,
      handler: finalHandler,
    });
  }

  get(pattern: string, ...handlers: RouteHandler[]) { this.register('GET', pattern, handlers); }
  post(pattern: string, ...handlers: RouteHandler[]) { this.register('POST', pattern, handlers); }
  put(pattern: string, ...handlers: RouteHandler[]) { this.register('PUT', pattern, handlers); }
  patch(pattern: string, ...handlers: RouteHandler[]) { this.register('PATCH', pattern, handlers); }
  delete(pattern: string, ...handlers: RouteHandler[]) { this.register('DELETE', pattern, handlers); }

  use(prefixOrFn: string | RouteHandler | SandboxExpressRouter, maybeTarget?: RouteHandler | SandboxExpressRouter) {
    if (typeof prefixOrFn === 'string') {
      const prefix = normalizePath(prefixOrFn);
      if (maybeTarget instanceof SandboxExpressRouter) {
        this.subRouters.push({ prefix, router: maybeTarget });
      } else if (typeof maybeTarget === 'function') {
        this.middlewares.push({ prefix, handler: maybeTarget });
      }
    } else if (prefixOrFn instanceof SandboxExpressRouter) {
      this.subRouters.push({ prefix: '/', router: prefixOrFn });
    } else if (typeof prefixOrFn === 'function') {
      this.middlewares.push({ prefix: '/', handler: prefixOrFn });
    }
  }

  getAllRoutes(basePrefix = ''): RouteEntry[] {
    const list: RouteEntry[] = this.routes.map((r) => {
      const fullPattern = joinPaths(basePrefix, r.pattern);
      const { regex, paramNames } = compileRoute(fullPattern);
      return { ...r, pattern: fullPattern, regex, paramNames };
    });
    for (const sub of this.subRouters) {
      list.push(...sub.router.getAllRoutes(joinPaths(basePrefix, sub.prefix)));
    }
    return list;
  }
}

export class SandboxExpressApp extends SandboxExpressRouter {
  public rawHttpHandler: ((req: any, res: any) => any) | null = null;
  public listeningPort: number | null = null;

  listen(port: number, cb?: () => void) {
    this.listeningPort = port || 3000;
    if (typeof cb === 'function') cb();
    return this;
  }

  async dispatch(
    method: string,
    url: string,
    body?: any,
    reqHeaders?: Record<string, string>
  ): Promise<{ status: number; data: any; headers: Record<string, string>; error?: TrackedError }> {
    const [rawPath, queryPart] = url.split('?');
    const pathPart = normalizePath(rawPath || '/');
    const query: Record<string, string> = {};
    if (queryPart) {
      new URLSearchParams(queryPart).forEach((v, k) => {
        query[k] = v;
      });
    }

    const upper = method.toUpperCase();
    let statusCode = 200;
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    let payload: any = null;
    let sent = false;

    const normalizedReqHeaders: Record<string, string> = { 'content-type': 'application/json' };
    if (reqHeaders) {
      Object.entries(reqHeaders).forEach(([k, v]) => {
        normalizedReqHeaders[k.toLowerCase()] = String(v);
      });
    }

    const req = {
      method: upper,
      url,
      path: pathPart,
      params: {} as Record<string, string>,
      query,
      headers: normalizedReqHeaders,
      body: body ?? {},
    };

    const res: any = {
      statusCode: 200,
      status(code: number) {
        statusCode = code;
        res.statusCode = code;
        return res;
      },
      setHeader(k: string, v: string) {
        headers[k.toLowerCase()] = String(v);
        return res;
      },
      writeHead(code: number, hdrs?: Record<string, string>) {
        statusCode = code;
        res.statusCode = code;
        if (hdrs) {
          for (const [k, v] of Object.entries(hdrs)) {
            headers[k.toLowerCase()] = String(v);
          }
        }
        return res;
      },
      json(data: any) {
        headers['content-type'] = 'application/json';
        payload = data;
        sent = true;
        return res;
      },
      send(data: any) {
        payload = data;
        sent = true;
        return res;
      },
      end(data?: any) {
        if (data !== undefined && !sent) {
          if (typeof data === 'string') {
            try {
              payload = JSON.parse(data);
            } catch {
              payload = data;
            }
          } else {
            payload = data;
          }
        }
        sent = true;
        return res;
      },
    };

    try {
      // Run Express middlewares first
      for (const mw of this.middlewares) {
        if (pathPart === mw.prefix || mw.prefix === '/' || pathPart.startsWith(mw.prefix + '/')) {
          let nextCalled = false;
          await mw.handler(req, res, () => {
            nextCalled = true;
          });
          if (sent && !nextCalled) {
            return { status: statusCode, data: payload, headers };
          }
        }
      }

      // Check Express routes (including mounted sub-routers)
      const allRoutes = this.getAllRoutes();
      for (const r of allRoutes) {
        if (r.method !== upper) continue;
        const m = pathPart.match(r.regex);
        if (!m) continue;
        const params: Record<string, string> = {};
        r.paramNames.forEach((n, idx) => {
          params[n] = decodeURIComponent(m[idx + 1]);
        });
        req.params = params;
        await r.handler(req, res);
        if (!sent) payload = { ok: true };
        return { status: statusCode, data: payload, headers };
      }

      // Fallback to raw http.createServer((req, res) => ...) handler if registered
      if (this.rawHttpHandler) {
        await this.rawHttpHandler(req, res);
        if (!sent) payload = '';
        return { status: statusCode, data: payload, headers };
      }

      return { status: 404, data: { error: `Cannot ${upper} ${pathPart}` }, headers };
    } catch (err: any) {
      const tracked = parseErrorLocation(err, 'server.js', 'request', `${upper} ${pathPart}`);
      return {
        status: 500,
        data: { error: tracked.message, file: tracked.file, line: tracked.line },
        headers,
        error: tracked,
      };
    }
  }
}

// ── Multi-File CommonJS + ES Module Evaluator & Error Location Tracker ───
export interface VirtualFile {
  path: string;
  content: string;
}

function resolveVirtualPath(fromPath: string, request: string, availablePaths: string[]): string | null {
  const fromDir = fromPath.includes('/') ? fromPath.slice(0, fromPath.lastIndexOf('/')) : '';
  const rawParts = (fromDir ? `${fromDir}/${request}` : request).split('/');
  const resolved: string[] = [];
  for (const part of rawParts) {
    if (!part || part === '.') continue;
    if (part === '..') resolved.pop();
    else resolved.push(part);
  }
  const base = resolved.join('/');
  const candidates = [base, `${base}.js`, `${base}.jsx`, `${base}/index.js`];
  for (const c of candidates) {
    if (availablePaths.includes(c)) return c;
  }
  return null;
}

/**
 * Converts common ES Module syntax (`import ... from`, `export default`, `export const/function`)
 * into CommonJS (`require`, `module.exports`) so learners can mix or use either style freely!
 */
function preprocessModuleSyntax(code: string): string {
  let out = code;
  // import def, { a, b as c } from 'x'
  out = out.replace(
    /^\s*import\s+([A-Za-z_$][\w$]*)\s*,\s*\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_, def, named, mod) =>
      `const ${def} = require('${mod}').default || require('${mod}'); const { ${named.replace(/\s+as\s+/g, ': ')} } = require('${mod}');`
  );
  // import { a, b as c } from 'x'
  out = out.replace(
    /^\s*import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_, named, mod) => `const { ${named.replace(/\s+as\s+/g, ': ')} } = require('${mod}');`
  );
  // import * as ns from 'x'
  out = out.replace(
    /^\s*import\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_, ns, mod) => `const ${ns} = require('${mod}');`
  );
  // import def from 'x'
  out = out.replace(
    /^\s*import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm,
    (_, def, mod) => `const ${def} = (function(m){ return m && m.__esModule ? m.default : m; })(require('${mod}'));`
  );
  // import 'x'
  out = out.replace(/^\s*import\s+['"]([^'"]+)['"]\s*;?\s*$/gm, (_, mod) => `require('${mod}');`);

  // export default ...
  out = out.replace(/^\s*export\s+default\s+/gm, 'module.exports = ');
  // export async function foo(...) / export function foo(...)
  out = out.replace(
    /^\s*export\s+(async\s+)?function\s+([A-Za-z_$][\w$]*)/gm,
    (_, asyncKw, name) => `exports.${name} = ${asyncKw || ''}function ${name}`
  );
  // export const/let/var name = ...
  out = out.replace(
    /^\s*export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm,
    (_, name) => `const ${name} = exports.${name} =`
  );
  return out;
}

export function parseErrorLocation(
  err: any,
  fallbackFile: string,
  phase: TrackedError['phase'],
  endpoint?: string
): TrackedError {
  const message = err?.message ? String(err.message) : String(err);
  const stack = err?.stack ? String(err.stack) : '';
  let file = err?.__sandboxFile || fallbackFile;
  let line: number | null = typeof err?.__sandboxLine === 'number' ? err.__sandboxLine : null;
  let column: number | null = null;

  // Match `__SANDBOX_FILE__path:LINE:COL` or `<anonymous>:LINE:COL` (never match Vite bundle line numbers)
  if (line === null && stack) {
    const fileTag = stack.match(/__SANDBOX_FILE__([^\s:)]+)/);
    if (fileTag) file = fileTag[1];
    const m =
      stack.match(/__SANDBOX_FILE__[^\s:)]+:(\d+):(\d+)/) ||
      stack.match(/<anonymous>:(\d+):(\d+)/) ||
      stack.match(/Function:(\d+):(\d+)/);
    if (m) {
      // `new Function` wraps body with 2 header lines in Chromium/V8
      line = Math.max(1, Number(m[1]) - 2);
      column = Number(m[2]);
    }
  }

  return {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    phase,
    file,
    line,
    column,
    message,
    stack,
    endpoint,
    ts: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}

export interface ServerBuildResult {
  app: SandboxExpressApp;
  error: TrackedError | null;
  loadedFiles: string[];
}

export function executeServerProject(
  files: VirtualFile[],
  entryPath: string,
  getState: () => DBState,
  commitState: (next: DBState) => void,
  onLog: (msg: string, kind?: 'info' | 'err' | 'api') => void
): ServerBuildResult {
  const app = new SandboxExpressApp();
  const db = createSandboxDB(getState, commitState);
  const availablePaths = files.map((f) => f.path);
  const moduleCache: Record<string, { exports: any }> = {};
  const loadedFiles: string[] = [];

  const sandboxConsole = {
    log: (...args: any[]) =>
      onLog(args.map((a) => (typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a))).join(' '), 'info'),
    warn: (...args: any[]) =>
      onLog(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '), 'info'),
    error: (...args: any[]) =>
      onLog(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '), 'err'),
  };

  // Built-in Express mock supporting both express() and express.Router()
  const expressFactory: any = () => app;
  expressFactory.Router = () => new SandboxExpressRouter();
  expressFactory.json = () => (_req: any, _res: any, next: () => void) => {
    if (typeof next === 'function') next();
  };
  expressFactory.urlencoded = () => (_req: any, _res: any, next: () => void) => {
    if (typeof next === 'function') next();
  };

  // Built-in Node http mock supporting http.createServer(app) and http.createServer((req, res) => ...)
  const httpModule = {
    createServer(handlerOrApp?: any) {
      if (typeof handlerOrApp === 'function' && handlerOrApp !== app) {
        app.rawHttpHandler = handlerOrApp;
      }
      return {
        listen(port: number, cb?: () => void) {
          app.listeningPort = port || 3000;
          if (typeof cb === 'function') cb();
          return this;
        },
        on() {
          return this;
        },
      };
    },
  };

  const loadModule = (targetPath: string): any => {
    if (moduleCache[targetPath]) return moduleCache[targetPath].exports;
    const vf = files.find((f) => f.path === targetPath);
    if (!vf) {
      const err: any = new Error(`Cannot find module '${targetPath}'`);
      err.__sandboxFile = entryPath;
      throw err;
    }

    const mod = { exports: {} as any };
    moduleCache[targetPath] = mod;
    loadedFiles.push(targetPath);

    const localRequire = (specifier: string) => {
      if (specifier === 'express') return expressFactory;
      if (specifier === 'http') return httpModule;
      if (specifier === 'mongodb' || specifier === 'mongoose') return { db, ObjectId: SandboxObjectId };
      if (specifier.startsWith('./') || specifier.startsWith('../')) {
        const resolved = resolveVirtualPath(targetPath, specifier, availablePaths);
        if (!resolved) {
          const err: any = new Error(`Module not found: '${specifier}' imported from '${targetPath}'`);
          err.__sandboxFile = targetPath;
          throw err;
        }
        return loadModule(resolved);
      }
      const err: any = new Error(
        `Unsupported package '${specifier}' in '${targetPath}'. Available built-ins: 'express', 'http', 'mongodb', or relative files ('./...').`
      );
      err.__sandboxFile = targetPath;
      throw err;
    };

    const prepared = preprocessModuleSyntax(vf.content);
    let fn: Function;
    try {
      fn = new Function(
        'require',
        'module',
        'exports',
        'db',
        'ObjectId',
        'console',
        `${prepared}\n//# sourceURL=__SANDBOX_FILE__${targetPath}`
      );
    } catch (syntaxErr: any) {
      syntaxErr.__sandboxFile = targetPath;
      throw syntaxErr;
    }

    try {
      fn(localRequire, mod, mod.exports, db, SandboxObjectId, sandboxConsole);
    } catch (runErr: any) {
      if (!runErr.__sandboxFile) runErr.__sandboxFile = targetPath;
      throw runErr;
    }

    return mod.exports;
  };

  try {
    loadModule(entryPath);
    return { app, error: null, loadedFiles };
  } catch (err: any) {
    const phase: TrackedError['phase'] =
      err instanceof SyntaxError ? 'compile' : String(err?.message || '').includes('Module') ? 'module' : 'runtime';
    return {
      app,
      error: parseErrorLocation(err, entryPath, phase),
      loadedFiles,
    };
  }
}

// ── Lightweight Zero-Dependency JSX Transpiler for React Sandbox ─────────
export function transpileJSX(source: string): string {
  let code = source
    .replace(/^\s*import\s+.*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+default\s+/gm, 'const __DefaultExport__ = ')
    .replace(/^\s*export\s+/gm, '');

  return transformJSXSegment(code);
}

function findMatchingBrace(str: string, openIdx: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = openIdx; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return str.length - 1;
}

function isJSXStart(str: string, i: number): boolean {
  if (str[i] !== '<') return false;
  const next = str[i + 1];
  if (!next) return false;
  if (next === '>' || /[A-Za-z_]/.test(next)) {
    let j = i - 1;
    while (j >= 0 && /\s/.test(str[j])) j--;
    if (j < 0) return true;
    const prev = str[j];
    if ('(=,:?[!&|{};'.includes(prev)) return true;
    const tail = str.slice(Math.max(0, j - 6), j + 1);
    if (/(?:return|=>|case|else)\s*$/.test(tail)) return true;
  }
  return false;
}

function parseJSXElement(str: string, startIdx: number): { code: string; endIdx: number } {
  let i = startIdx + 1;
  if (str[i] === '>') {
    i++;
    const { children, endIdx } = parseJSXChildren(str, i, '');
    return { code: `React.createElement(React.Fragment, null${children.length ? ', ' + children.join(', ') : ''})`, endIdx };
  }

  let tag = '';
  while (i < str.length && /[A-Za-z0-9_.$]/.test(str[i])) {
    tag += str[i++];
  }

  const tagExpr = /^[A-Z]/.test(tag) ? tag : JSON.stringify(tag);
  const props: string[] = [];

  while (i < str.length) {
    while (i < str.length && /\s/.test(str[i])) i++;
    if (str[i] === '/' && str[i + 1] === '>') {
      i += 2;
      const propsExpr = props.length ? `{ ${props.join(', ')} }` : 'null';
      return { code: `React.createElement(${tagExpr}, ${propsExpr})`, endIdx: i };
    }
    if (str[i] === '>') {
      i++;
      break;
    }

    let attr = '';
    while (i < str.length && /[A-Za-z0-9_-]/.test(str[i])) attr += str[i++];
    if (!attr) { i++; continue; }
    while (i < str.length && /\s/.test(str[i])) i++;

    if (str[i] === '=') {
      i++;
      while (i < str.length && /\s/.test(str[i])) i++;
      if (str[i] === '"' || str[i] === "'") {
        const q = str[i++];
        let val = '';
        while (i < str.length && str[i] !== q) {
          if (str[i] === '\\') { val += str[i++]; }
          val += str[i++];
        }
        i++;
        props.push(`${JSON.stringify(attr)}: ${JSON.stringify(val)}`);
      } else if (str[i] === '{') {
        const close = findMatchingBrace(str, i);
        const expr = transformJSXSegment(str.slice(i + 1, close));
        props.push(`${JSON.stringify(attr)}: (${expr})`);
        i = close + 1;
      }
    } else {
      props.push(`${JSON.stringify(attr)}: true`);
    }
  }

  const { children, endIdx } = parseJSXChildren(str, i, tag);
  const propsExpr = props.length ? `{ ${props.join(', ')} }` : 'null';
  return {
    code: `React.createElement(${tagExpr}, ${propsExpr}${children.length ? ', ' + children.join(', ') : ''})`,
    endIdx,
  };
}

function parseJSXChildren(str: string, startIdx: number, tag: string): { children: string[]; endIdx: number } {
  const children: string[] = [];
  let i = startIdx;
  const closeTag = `</${tag}>`;

  while (i < str.length) {
    if (str.startsWith(closeTag, i)) {
      return { children, endIdx: i + closeTag.length };
    }
    if (str[i] === '<') {
      if (str.startsWith('<!--', i)) {
        const endC = str.indexOf('-->', i + 4);
        i = endC === -1 ? str.length : endC + 3;
        continue;
      }
      const child = parseJSXElement(str, i);
      children.push(child.code);
      i = child.endIdx;
    } else if (str[i] === '{') {
      const close = findMatchingBrace(str, i);
      const inner = str.slice(i + 1, close).trim();
      if (inner && !inner.startsWith('/*')) {
        children.push(`(${transformJSXSegment(inner)})`);
      }
      i = close + 1;
    } else {
      let text = '';
      while (i < str.length && str[i] !== '<' && str[i] !== '{') {
        text += str[i++];
      }
      const cleaned = text.replace(/\s+/g, ' ');
      if (cleaned.trim()) {
        children.push(JSON.stringify(cleaned));
      }
    }
  }
  return { children, endIdx: i };
}

function transformJSXSegment(str: string): string {
  let out = '';
  let i = 0;
  let quote: string | null = null;

  while (i < str.length) {
    const ch = str[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < str.length) {
        out += str[++i];
      } else if (ch === quote) {
        quote = null;
      }
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (ch === '/' && str[i + 1] === '/') {
      const nl = str.indexOf('\n', i);
      const end = nl === -1 ? str.length : nl;
      out += str.slice(i, end);
      i = end;
      continue;
    }
    if (isJSXStart(str, i)) {
      const parsed = parseJSXElement(str, i);
      out += parsed.code;
      i = parsed.endIdx;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}
