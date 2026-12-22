-- =========================================================
-- BookNotes: схема бази даних
-- Зв'язки:  authors 1 ──< books 1 ──< notes
-- =========================================================

-- Видаляємо старі таблиці, щоб файл можна було запускати повторно.
-- Порядок важливий: спочатку ті, що посилаються на інші.
DROP TABLE IF EXISTS notes;
DROP TABLE IF EXISTS books;
DROP TABLE IF EXISTS authors;

-- Автори: кожен автор зберігається один раз
CREATE TABLE authors (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE
);

-- Книги: кожна книга посилається на свого автора
CREATE TABLE books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  isbn VARCHAR(20),                                  -- для обкладинки з Open Library
  rating INTEGER CHECK (rating BETWEEN 1 AND 10),
  date_read DATE,
  summary TEXT,
  author_id INTEGER REFERENCES authors(id)           -- зовнішній ключ на authors
);

-- Нотатки: у однієї книги може бути багато нотаток.
-- ON DELETE CASCADE: при видаленні книги її нотатки видаляються автоматично.
CREATE TABLE notes (
  id SERIAL PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  note TEXT NOT NULL
);

-- =========================================================
-- Тестові дані
-- =========================================================

INSERT INTO authors (name) VALUES
  ('James Clear'),
  ('Cal Newport'),
  ('Morgan Housel');

INSERT INTO books (title, isbn, rating, date_read, summary, author_id) VALUES
  ('Atomic Habits', '9780735211292', 9, '2026-03-15',
   'How tiny changes in behavior compound into remarkable results.', 1),
  ('Deep Work', '9781455586691', 8, '2026-06-02',
   'Focused, distraction-free work is a rare and valuable skill.', 2),
  ('Digital Minimalism', '9780525536512', 7, '2026-08-20',
   'A philosophy of intentional technology use.', 2),
  ('The Psychology of Money', '9780857197689', 9, '2026-10-10',
   'Financial success is more about behavior than knowledge.', 3);

INSERT INTO notes (book_id, note) VALUES
  (1, 'Focus on systems, not only on goals.'),
  (1, 'Make good habits obvious, attractive, easy and satisfying.'),
  (2, 'Schedule every minute of your workday.'),
  (4, 'Saving does not require a specific goal.');

-- =========================================================
-- Перевірка: книги разом з іменем автора
-- =========================================================
SELECT books.id, books.title, authors.name AS author, books.rating, books.date_read
FROM books
LEFT JOIN authors ON books.author_id = authors.id
ORDER BY books.rating DESC;
