export default class Statistics {
    #client;

    constructor(client) {
        this.#client = client;
    }

    /** Public headline totals: { students, active_students (null while not computed yet), completed_courses }. No auth. */
    getPublic() { return this.#client.get('/statistics/public'); }
}
