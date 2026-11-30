export default class Reviews {
    #client;

    constructor(client) {
        this.#client = client;
    }

    /** Public: { rating, total, url (Google Maps listing), reviews: [{ author, photo, rating, text, published_at }] }. Empty until synced. */
    getGoogle() { return this.#client.get('/reviews/google'); }
}
