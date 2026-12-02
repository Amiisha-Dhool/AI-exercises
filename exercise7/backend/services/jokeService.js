async function getRandomJoke() {
    const response = await fetch("https://icanhazdadjoke.com/", {
        headers: { Accept: "application/json" }
    });

    if (!response.ok) {
        throw new Error("Joke service is unavailable.");
    }

    const data = await response.json();
    return data.joke;
}

module.exports = { getRandomJoke };
