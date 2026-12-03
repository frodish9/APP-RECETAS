import { describe, expect, it } from 'vitest';
import { detectPlatformFromUrl } from '../shared/platforms.js';

describe('Detección automática de red social', () => {
  it('identifica todas las redes sociales soportadas y blogs de cocina', () => {
    expect(detectPlatformFromUrl('https://www.instagram.com/reel/C8x123/')).toBe('instagram');
    expect(detectPlatformFromUrl('https://vm.tiktok.com/ZM6abc/')).toBe('tiktok');
    expect(detectPlatformFromUrl('https://www.youtube.com/shorts/abc123')).toBe('youtube');
    expect(detectPlatformFromUrl('https://youtu.be/abc123')).toBe('youtube');
    expect(detectPlatformFromUrl('https://fb.watch/xyz123/')).toBe('facebook');
    expect(detectPlatformFromUrl('https://x.com/chef/status/123456')).toBe('x');
    expect(detectPlatformFromUrl('https://twitter.com/chef/status/123456')).toBe('x');
    expect(detectPlatformFromUrl('https://es.pinterest.com/pin/123456/')).toBe('pinterest');
    expect(detectPlatformFromUrl('https://www.directoalpaladar.com/receta-pasta')).toBe('blog');
  });
});
