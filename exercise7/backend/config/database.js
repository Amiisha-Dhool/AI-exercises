const mysql = require("mysql2/promise");
require("dotenv").config();

let pool = null;

async function connectDatabase() {
    try {
        const config = {
            host: process.env.MYSQL_HOST || "localhost",
            port: Number(process.env.MYSQL_PORT || 3306),
            user: process.env.MYSQL_USER || "root",
            password: process.env.MYSQL_PASSWORD || ""
        };

        const connection = await mysql.createConnection(config);

        const databaseName = process.env.MYSQL_DATABASE || "nexora_ai";

        await connection.query(
            `CREATE DATABASE IF NOT EXISTS \`${databaseName}\``
        );

        await connection.end();

        pool = mysql.createPool({
            ...config,
            database: databaseName,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });

        await pool.query(`
            CREATE TABLE IF NOT EXISTS chat_messages (
                id INT AUTO_INCREMENT PRIMARY KEY,
                conversation_id VARCHAR(100) NOT NULL,
                role VARCHAR(20) NOT NULL,
                message LONGTEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        console.log("MySQL connected. Nexora database ready.");
        return true;
    } catch (error) {
        pool = null;
        console.error("MySQL connection failed:", error.message);
        console.log("Nexora will continue without saved chat history.");
        return false;
    }
}

function getDatabase() {
    return pool;
}

module.exports = { connectDatabase, getDatabase };
