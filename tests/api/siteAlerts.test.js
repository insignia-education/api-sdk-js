import InsigniaApiV1 from '../../src/api/v1/index.js';

const data = { message: { es: 'Hola' }, on_site: true };

describe('SiteAlerts', () => {
    afterEach(() => { delete global.fetch; });

    const answer = (status, body) => {
        global.fetch = jest.fn().mockResolvedValue({ ok: status < 400, status, headers: { get: () => null }, text: async () => JSON.stringify(body) });
        return new InsigniaApiV1('https://api.test').siteAlerts;
    };

    test.each([
        ['visible', ['site', 'es'], 'GET', '/site-alerts?place=site&lang=es', undefined],
        ['answer', [3, 'close'], 'POST', '/site-alerts/3/answer', { action: 'close' }],
        ['getAll', [], 'GET', '/admin/site-alerts', undefined],
        ['create', [data], 'PUT', '/admin/site-alerts', data],
        ['edit', [3, data], 'PATCH', '/admin/site-alerts/3', data],
        ['delete', [3], 'DELETE', '/admin/site-alerts/3', undefined],
    ])('%s calls its route', async (method, args, verb, path, body) => {
        const alerts = answer(200, { success: true, response: [] });
        await alerts[method](...args);
        const [url, options] = global.fetch.mock.calls[0];
        expect(url).toBe(`https://api.test/api/v1${path}`);
        expect(options.method ?? 'GET').toBe(verb);
        if (body) expect(JSON.parse(options.body)).toEqual(body);
    });

    test.each([401, 403, 422])('a %i reaches the caller with its status', async (status) => {
        await expect(answer(status, { errors: { place: ['x'] } }).visible('moon')).rejects.toMatchObject({ status });
    });
});
