import { api, loginAdmin, logout } from '../../../../helpers.js';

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

    describe('admin create / edit / delete', () => {
        const cod = `sdk-test-${Date.now()}`;

        beforeAll(async () => { await loginAdmin(); });
        afterAll(async () => { await logout(); });

        test('createCategory | editCategory | deleteCategory', async () => {
            const created = await api.courses.createCategory({ cod, title: 'SDK test' });
            expect(created["cod"]).toBe(cod);
            expect(created["title"]).toBe('SDK test');

            const edited = await api.courses.editCategory(created["id"], { title: 'SDK test renamed' });
            expect(edited["title"]).toBe('SDK test renamed');
            expect(edited["cod"]).toBe(cod);
            expect((await api.courses.categories()).map(c => c.title)).toContain('SDK test renamed');

            expect(await api.courses.deleteCategory(created["id"])).toBe(true);
            expect((await api.courses.categories()).map(c => c.id)).not.toContain(created["id"]);
        });

        test('createCategory | rejects a duplicate cod', async () => {
            const created = await api.courses.createCategory({ cod: `${cod}-dup`, title: 'Dup' });
            await expect(api.courses.createCategory({ cod: `${cod}-dup`, title: 'Dup 2' })).rejects.toBeDefined();
            await api.courses.deleteCategory(created["id"]);
        });
    });
});
