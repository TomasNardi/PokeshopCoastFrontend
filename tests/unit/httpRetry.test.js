import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHttpClient } from '@/services/http/httpClient';

const ok = () => new Response('{"a":1}', { status: 200 });
const http = createHttpClient({ baseUrl: 'http://api' });
const onServer = () => vi.stubGlobal('window', undefined);

afterEach(() => { vi.unstubAllGlobals(); });

describe('reintento en el servidor', () => {
  it('GET con 5xx o sin red: reintenta una vez', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response('{}', { status: 502 })).mockResolvedValueOnce(ok());
    vi.stubGlobal('fetch', fetch); onServer();
    expect(await http.get('/x')).toEqual({ a: 1 });
    fetch.mockReset().mockRejectedValueOnce(new TypeError('red')).mockResolvedValueOnce(ok());
    expect(await http.get('/x')).toEqual({ a: 1 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('404 y POST no se reintentan', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 404 }));
    vi.stubGlobal('fetch', fetch); onServer();
    await expect(http.get('/x')).rejects.toMatchObject({ status: 404 });
    fetch.mockClear().mockImplementation(async () => new Response('{}', { status: 500 }));
    await expect(http.post('/x', {})).rejects.toMatchObject({ status: 500 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('en el navegador no reintenta', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 500 }));
    vi.stubGlobal('fetch', fetch);
    await expect(http.get('/x')).rejects.toMatchObject({ status: 500 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
