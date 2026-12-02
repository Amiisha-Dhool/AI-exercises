async function quickSearch(query) {
    const url = new URL("https://api.duckduckgo.com/");

    url.search = new URLSearchParams({
        q: query,
        format: "json",
        no_html: "1",
        skip_disambig: "1"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Quick search is unavailable.");
    }

    const data = await response.json();

    const results = [];

    if (data.AbstractText) {
        results.push({
            title: data.Heading || query,
            description: data.AbstractText,
            url: data.AbstractURL || ""
        });
    }

    for (const item of data.RelatedTopics || []) {
        if (item.Text && item.FirstURL) {
            results.push({
                title: item.Text,
                description: item.Text,
                url: item.FirstURL
            });
        }

        if (item.Topics) {
            for (const nested of item.Topics) {
                if (nested.Text && nested.FirstURL) {
                    results.push({
                        title: nested.Text,
                        description: nested.Text,
                        url: nested.FirstURL
                    });
                }
            }
        }
    }

    return results.slice(0, 8);
}

module.exports = { quickSearch };
