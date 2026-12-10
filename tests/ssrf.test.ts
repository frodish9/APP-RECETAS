import { describe, expect, it } from 'vitest';
import {
  assertSafePublicUrl,
  isPrivateOrReservedIp,
  validateUrlSyntax,
} from '../server/lib/ssrf.js';

describe('Protección SSRF', () => {
  it('detecta correctamente IPs privadas, loopback y metadatos cloud', () => {
    expect(isPrivateOrReservedIp('127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('10.0.0.5')).toBe(true);
    expect(isPrivateOrReservedIp('172.16.4.10')).toBe(true);
    expect(isPrivateOrReservedIp('192.168.1.1')).toBe(true);
    expect(isPrivateOrReservedIp('169.254.169.254')).toBe(true);
    expect(isPrivateOrReservedIp('100.64.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('::1')).toBe(true);
    expect(isPrivateOrReservedIp('fc00::1')).toBe(true);
    expect(isPrivateOrReservedIp('fe80::1')).toBe(true);
    expect(isPrivateOrReservedIp('::ffff:127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('::ffff:169.254.169.254')).toBe(true);
  });

  it('permite IPs públicas válidas', () => {
    expect(isPrivateOrReservedIp('8.8.8.8')).toBe(false);
    expect(isPrivateOrReservedIp('1.1.1.1')).toBe(false);
    expect(isPrivateOrReservedIp('93.184.216.34')).toBe(false);
    expect(isPrivateOrReservedIp('2606:2800:220:1:248:1893:25c8:1946')).toBe(false);
  });

  it('bloquea protocolos peligrosos, credenciales y localhost', () => {
    expect(() => validateUrlSyntax('file:///etc/passwd')).toThrow();
    expect(() => validateUrlSyntax('ftp://example.com/receta')).toThrow();
    expect(() => validateUrlSyntax('http://user:pass@example.com')).toThrow();
    expect(() => validateUrlSyntax('http://localhost:3001/api/health')).toThrow();
    expect(() => validateUrlSyntax('http://127.0.0.1:8080')).toThrow();
    expect(() => validateUrlSyntax('http://169.254.169.254/latest/meta-data')).toThrow();
    expect(() => validateUrlSyntax('http://servicio.internal/receta')).toThrow();
  });

  it('bloquea dominios cuyo DNS resuelva hacia una IP interna', async () => {
    await expect(
      assertSafePublicUrl('https://evil-rebind.example/receta', async () => [
        { address: '192.168.0.12' },
      ])
    ).rejects.toThrow(/SSRF/i);
  });

  it('permite dominios públicos cuyo DNS resuelve a IP pública', async () => {
    const parsed = await assertSafePublicUrl('https://www.instagram.com/reel/abc/', async () => [
      { address: '157.240.22.174' },
    ]);
    expect(parsed.hostname).toBe('www.instagram.com');
  });
});
