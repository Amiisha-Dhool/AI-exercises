async function searchWikipedia(query) {
    const url = new URL("https://en.wikipedia.org/w/api.php");

    url.search = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: query,
        gsrlimit: "5",
        prop: "extracts",
        exintro: "1",
        explaintext: "1",
        exsentences: "3",
        format: "json",
        origin: "*"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Wikipedia search is unavailable.");
    }

    const data = await response.json();
    const pages = Object.values(data.query?.pages || {});

    return pages.map(page => ({
        title: page.title,
        description: page.extract || "",
        url: `https://en.wikipedia.org/?curid=${page.pageid}`
    }));
}

module.exports = { searchWikipedia };
