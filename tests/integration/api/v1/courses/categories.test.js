import { api } from '../../../../helpers.js';

describe('api/v1/course-categories', () => {
    test('categories | public, returns [{ id, cod, title }]', async () => {
        const categories = await api.courses.categories();
        expect(Array.isArray(categories)).toBe(true);
        expect(categories.length).toBeGreaterThan(0);
        categories.forEach(category => {
            expect(category["id"]).toBeDefined();
            expect(category["cod"]).toBeDefined();
            expect(category["title"]).toBeDefined();
        });
        expect(categories.map(c => c.title)).toContain('Inglés General');
    });
});
