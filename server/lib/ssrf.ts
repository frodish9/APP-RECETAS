import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  'host.docker.internal',
]);

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const octet = Number(part);
    if (octet < 0 || octet > 255) return null;
    num = (num << 8) | octet;
  }
  return num >>> 0;
}

function isIpv4PrivateOrReserved(ip: string): boolean {
  const n = ipv4ToInt(ip);
  if (n === null) return true;

  const ranges: Array<[number, number]> = [
    [0x00000000, 0x00ffffff], // 0.0.0.0/8 (current network)
    [0x0a000000, 0x0affffff], // 10.0.0.0/8 (private)
    [0x64400000, 0x647fffff], // 100.64.0.0/10 (CGNAT)
    [0x7f000000, 0x7fffffff], // 127.0.0.0/8 (loopback)
    [0xa9fe0000, 0xa9feffff], // 169.254.0.0/16 (link-local & cloud metadata)
    [0xac100000, 0xac1fffff], // 172.16.0.0/12 (private)
    [0xc0000000, 0xc00000ff], // 192.0.0.0/24 (IETF protocol)
    [0xc0000200, 0xc00002ff], // 192.0.2.0/24 (TEST-NET-1)
    [0xc0a80000, 0xc0a8ffff], // 192.168.0.0/16 (private)
    [0xc6120000, 0xc613ffff], // 198.18.0.0/15 (benchmarking)
    [0xc6336400, 0xc63364ff], // 198.51.100.0/24 (TEST-NET-2)
    [0xcb007100, 0xcb0071ff], // 203.0.113.0/24 (TEST-NET-3)
    [0xe0000000, 0xffffffff], // 224.0.0.0/4 multicast & 240.0.0.0/4 reserved
  ];

  return ranges.some(([start, end]) => n >= start && n <= end);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const cleaned = ip.trim().toLowerCase();
  const version = net.isIP(cleaned);

  if (version === 4) {
    return isIpv4PrivateOrReserved(cleaned);
  }

  if (version === 6) {
    // Strip zone index if any
    const addr = cleaned.split('%')[0];
    if (addr === '::' || addr === '::1') return true;

    // IPv4-mapped IPv6 address (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
    const v4MappedDotted = addr.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (v4MappedDotted) {
      return isIpv4PrivateOrReserved(v4MappedDotted[1]);
    }
    const v4MappedHex = addr.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (v4MappedHex) {
      const hi = parseInt(v4MappedHex[1], 16);
      const lo = parseInt(v4MappedHex[2], 16);
      const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
      return isIpv4PrivateOrReserved(ipv4);
    }

    // Unique local (fc00::/7 -> fc.. or fd..), link-local (fe80::/10 -> fe8..feb), multicast (ff00::/8)
    if (
      addr.startsWith('fc') ||
      addr.startsWith('fd') ||
      /^fe[89ab]/.test(addr) ||
      addr.startsWith('ff')
    ) {
      return true;
    }

    return false;
  }

  // Unrecognized IP format: reject by default
  return true;
}

export function validateUrlSyntax(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('El enlace no tiene un formato válido (usa http:// o https://).');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Solo se permiten enlaces públicos http:// o https://.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Por seguridad, no se permiten enlaces con credenciales incrustadas.');
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new Error('Acceso bloqueado por protección SSRF (host local o interno).');
  }

  // Direct IP literal check
  const bareHost = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  if (net.isIP(bareHost)) {
    if (isPrivateOrReservedIp(bareHost)) {
      throw new Error('Acceso bloqueado por protección SSRF (dirección IP privada o reservada).');
    }
  }

  return parsed;
}

export async function assertSafePublicUrl(
  rawUrl: string,
  lookupFn: (hostname: string) => Promise<Array<{ address: string }>> = (h) =>
    dns.lookup(h, { all: true })
): Promise<URL> {
  const parsed = validateUrlSyntax(rawUrl);
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Acceso bloqueado por protección SSRF (IP privada).');
    }
    return parsed;
  }

  let records: Array<{ address: string }>;
  try {
    records = await lookupFn(host);
  } catch {
    throw new Error('No se pudo resolver el dominio del enlace. Comprueba que está bien escrito.');
  }

  if (!records.length) {
    throw new Error('El dominio del enlace no resolvió ninguna dirección IP pública.');
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('Acceso bloqueado por protección SSRF (el dominio apunta a una red privada).');
    }
  }

  return parsed;
}

export interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  headers?: Record<string, string>;
}

export interface SafeFetchResult {
  status: number;
  finalUrl: string;
  contentType: string;
  body: string;
}

export async function safeFetchText(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? 12000;
  const maxBytes = options.maxBytes ?? 2_500_000;
  const maxRedirects = options.maxRedirects ?? 5;

  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const validated = await assertSafePublicUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(validated.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
          ...options.headers,
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) {
          return {
            status: res.status,
            finalUrl: validated.toString(),
            contentType: res.headers.get('content-type') || '',
            body: '',
          };
        }
        currentUrl = new URL(location, validated).toString();
        continue;
      }

      const contentType = res.headers.get('content-type') || '';
      const reader = res.body?.getReader();
      if (!reader) {
        return {
          status: res.status,
          finalUrl: validated.toString(),
          contentType,
          body: await res.text(),
        };
      }

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > maxBytes) {
            reader.cancel().catch(() => {});
            break;
          }
          chunks.push(value);
        }
      }

      const combined = new Uint8Array(Math.min(totalBytes, maxBytes));
      let offset = 0;
      for (const chunk of chunks) {
        const len = Math.min(chunk.byteLength, combined.byteLength - offset);
        if (len <= 0) break;
        combined.set(chunk.subarray(0, len), offset);
        offset += len;
      }

      const body = new TextDecoder('utf-8', { fatal: false }).decode(combined);
      return {
        status: res.status,
        finalUrl: validated.toString(),
        contentType,
        body,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Demasiadas redirecciones al abrir el enlace.');
}
