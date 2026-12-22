import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import axios from "axios";

const app = express();
const port = 3000;

process.loadEnvFile();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

const db = new pg.Client({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT
});

try {
  await db.connect();
  console.log("Connected to the database");
} catch (err) {
  console.error("Database connection error:", err.message);
  process.exit(1); 
}

app.get("/", async (req, res) => {
    try {
        let sort = req.query.sort || "rating";
        const order = req.query.order === "asc" ? "asc" : "desc";

        if (sort !== "rating" && sort !== "date_read" && sort !== "title") {
            sort = "rating";
        }

        const books = await db.query(`SELECT books.*, authors.name AS author
        FROM books
        LEFT JOIN authors ON books.author_id = authors.id
        ORDER BY ${sort} ${order}`);

        res.render("index.ejs", { books: books.rows, sort, order });
    } catch (err) {
        console.error("Error fetching books:", err.message);
        res.status(500).send("Internal Server Error");
    }
});

app.get("/new", (req, res) => {
  res.render("new.ejs");
});

app.post("/add", async (req, res) => {
    try {
        const { title, author, rating, date_read, summary } = req.body;
        let isbn = req.body.isbn;

        if (!isbn) {
            try {
                const response = await axios.get("https://openlibrary.org/search.json", {
                params: { title: title, author: author, fields: "isbn", limit: 1 }
                });
                const firstBook = response.data.docs[0];
                if (firstBook && firstBook.isbn) {
                    isbn = firstBook.isbn[0];
                }
            } catch (err) {
    
                console.error("Open Library API error:", err.message);
            }
        }

        if (!isbn) isbn = null;

        let authorResult = await db.query("SELECT id FROM authors WHERE name = $1", [author]);
        let authorId;

        if (authorResult.rows.length > 0) {
            authorId = authorResult.rows[0].id;
        } else {
            const newAuthor = await db.query("INSERT INTO authors (name) VALUES ($1) RETURNING id", [author]);
            authorId = newAuthor.rows[0].id;
        }

        await db.query("INSERT INTO books (title, author_id, isbn, rating, date_read, summary) VALUES ($1, $2, $3, $4, $5, $6)", [title, authorId, isbn, rating, date_read, summary]);
        res.redirect("/");

    } catch (err) {
        console.error("Error adding book:", err.message);
        res.status(500).send("Internal Server Error");
    }
});

app.get("/edit/:id", async (req, res) => {
    try {
        const bookId = req.params.id;
        const bookResult = await db.query(`SELECT books.*, authors.name AS author
        FROM books
        LEFT JOIN authors ON books.author_id = authors.id
        WHERE books.id = $1`, [bookId]);

        if (bookResult.rows.length === 0) {
            return res.status(404).send("Book not found");
        }

        res.render("edit.ejs", { book: bookResult.rows[0] });
    } catch (err) {
        console.error("Error fetching book:", err.message);
        res.status(500).send("Internal Server Error");
    }
});

app.post("/edit/:id", async (req, res) => {
    try {
        const bookId = req.params.id;
        const { title, author, isbn, rating, date_read, summary } = req.body;

        const authorResult = await db.query("SELECT id FROM authors WHERE name = $1", [author]);
        let authorId;
        if (authorResult.rows.length > 0) {
            authorId = authorResult.rows[0].id;
        } else {
            const newAuthor = await db.query("INSERT INTO authors (name) VALUES ($1) RETURNING id", [author]);
            authorId = newAuthor.rows[0].id;
        }

        await db.query("UPDATE books SET title = $1, author_id = $2, isbn = $3, rating = $4, date_read = $5, summary = $6 WHERE id = $7", [title, authorId, isbn, rating, date_read, summary, bookId]);

        res.redirect("/");
    } catch (err) {
        console.error("Error updating book:", err.message);
        res.status(500).send("Internal Server Error");
    }
});

app.post("/delete/:id", async (req, res) => {
    try {
        const bookId = req.params.id;
        await db.query("DELETE FROM books WHERE id = $1", [bookId]);
        res.redirect("/");
    } catch (err) {
        console.error("Error deleting book:", err.message);
        res.status(500).send("Internal Server Error");
    }
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});