import Sales from '../../src/api/v1/Sales.js';

describe('Sales', () => {
    test('myClients() GETs /sales/my-clients with page params', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };

        await expect(new Sales(client).myClients({ page: 2, perPage: 10, q: 'ana' })).resolves.toEqual({ data: [] });
        expect(client.get).toHaveBeenCalledWith('/sales/my-clients', { page: 2, per_page: 10, q: 'ana' });
    });

    test('myClients() works with no arguments', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };

        await new Sales(client).myClients();
        expect(client.get).toHaveBeenCalledWith('/sales/my-clients', { page: undefined, per_page: undefined, q: undefined });
    });

    test('dailyReport() GETs /sales/daily-report', async () => {
        const client = { get: jest.fn().mockResolvedValue({ goal: 0 }) };

        await expect(new Sales(client).dailyReport()).resolves.toEqual({ goal: 0 });
        expect(client.get).toHaveBeenCalledWith('/sales/daily-report');
    });

    test('dailyReport() surfaces a rejected permission', async () => {
        const client = { get: jest.fn().mockRejectedValue({ status: 403 }) };

        await expect(new Sales(client).dailyReport()).rejects.toEqual({ status: 403 });
    });
});
