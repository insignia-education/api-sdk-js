import Utm from '../../src/api/v1/Utm.js';

const empty = { utm_source: null, utm_medium: null, utm_campaign: null, utm_term: null, utm_content: null, fbclid: null, gclid: null };

describe('Utm', () => {
    test('capture sends the campaign and the click ids', async () => {
        const client = { post: jest.fn().mockResolvedValue({}) };
        await new Utm(client).capture({ source: 'facebook', campaign: 'english', fbclid: 'fb', gclid: 'g' });
        expect(client.post).toHaveBeenCalledWith('/utm/capture', { ...empty, utm_source: 'facebook', utm_campaign: 'english', fbclid: 'fb', gclid: 'g' });
    });

    test('capture with nothing sends every field empty', async () => {
        const client = { post: jest.fn().mockResolvedValue({}) };
        await new Utm(client).capture();
        expect(client.post).toHaveBeenCalledWith('/utm/capture', empty);
    });
});
