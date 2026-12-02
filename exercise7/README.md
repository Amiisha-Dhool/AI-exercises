# NEXORA AI

A modular AI assistant built with:

- Frontend: HTML, CSS and JavaScript
- Backend: Node.js and Express
- AI: Local Ollama
- Database: MySQL
- Knowledge: Wikipedia
- Quick search: DuckDuckGo Instant Answer API

## Requirements

1. Node.js
2. MySQL (for example, XAMPP)
3. Ollama
4. Ollama model: llama3.2:1b

## Setup

Install dependencies:

npm install

Download the AI model if you have not already:

ollama pull llama3.2:1b

Start MySQL from XAMPP or your MySQL application.

Start the application:

npm run dev

Open:

http://localhost:5100

## Configuration

Edit the root .env file if your MySQL username or password is different.

The AI runs locally through Ollama. External knowledge/search features require an internet connection.
