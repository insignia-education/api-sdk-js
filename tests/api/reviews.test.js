import InsigniaApiV1 from '../../src/api/v1/index.js';
import Reviews from '../../src/api/v1/Reviews.js';

describe('Reviews', () => {
    test('getGoogle reads the public summary', async () => {
        const summary = { rating: 4.9, total: 120, url: 'https://maps.google.com/?cid=1', reviews: [] };
        const client = { get: jest.fn().mockResolvedValue(summary) };
        await expect(new Reviews(client).getGoogle()).resolves.toEqual(summary);
        expect(client.get).toHaveBeenCalledWith('/reviews/google');
    });

    test('is registered on the v1 client', () => {
        expect(new InsigniaApiV1('http://localhost').reviews).toBeInstanceOf(Reviews);
    });
});
