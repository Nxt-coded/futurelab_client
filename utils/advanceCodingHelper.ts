const API_BASE = (
  (import.meta as any).env?.VITE_API_BASE_URL ||
  'https://futurelab-server.onrender.com'
)
  .trim()
  .replace(/^VITE_API_BASE_URL=/i, '')
  .replace(/\/+$/, '');

export function getSandboxUserId(): string {
  try {
    const raw = localStorage.getItem('userData');
    if (raw) {
      const parsed = JSON.parse(raw);
      return String(parsed._id || parsed.id || parsed.email || 'guest');
    }
  } catch {
    // ignore
  }
  return 'guest';
}

export function loadScopedJson<T>(suffix: string, fallback: T): T {
  try {
    const key = `fl_adv_${getSandboxUserId()}_${suffix}`;
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

export function saveScopedJson<T>(suffix: string, value: T): void {
  try {
    const key = `fl_adv_${getSandboxUserId()}_${suffix}`;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export async function reportAdvanceCodingActivity(params: {
  dedupeKey: string;
  title: string;
  category: string;
  points?: number;
  score?: number;
  type?: 'lesson' | 'quiz' | 'game';
}): Promise<boolean> {
  const { dedupeKey, title, category, points = 15, score = 100, type = 'game' } = params;
  const awardedMap = loadScopedJson<Record<string, boolean>>('awarded_xp', {});
  if (awardedMap[dedupeKey]) return false;

  awardedMap[dedupeKey] = true;
  saveScopedJson('awarded_xp', awardedMap);

  const token = localStorage.getItem('token');
  if (!token) return false;

  try {
    const res = await fetch(`${API_BASE}/api/analytics/log`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-auth-token': token,
      },
      body: JSON.stringify({
        type,
        title,
        category,
        points,
        score,
        duration: 5,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Pure-TypeScript ZIP archive builder (Store method 0, standard CRC32)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function exportFilesAsZip(
  files: { path: string; content: string }[],
  archiveName = 'futurelab-project.zip'
): void {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.path.replace(/^\/+/, ''));
    const dataBytes = encoder.encode(file.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    localChunks.push(localHeader, dataBytes);
    centralChunks.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralChunks.reduce((sum, c) => sum + c.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blob = new Blob([...localChunks, ...centralChunks, eocd] as BlobPart[], {
    type: 'application/zip',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = archiveName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
