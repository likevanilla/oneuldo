-- 새 메모리 데이터베이스에서 실행합니다.
PRAGMA foreign_keys = ON;

CREATE TEMP TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL
);

CREATE TEMP TABLE todos (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id),
  scheduled_date TEXT NOT NULL,
  completed_at TEXT
);

INSERT INTO categories (id, name) VALUES ('study', '공부'), ('health', '건강');
INSERT INTO todos (id, title, category_id, scheduled_date) VALUES
  ('t1', '책 10쪽 읽기', 'study', '2026-12-15'),
  ('t2', '저녁 산책', 'health', '2026-12-16');

-- 15일에 해당하는 일반 할 일과 카테고리 이름을 함께 찾습니다.
SELECT todos.id, todos.title, categories.name, todos.completed_at
FROM todos
JOIN categories ON categories.id = todos.category_id
WHERE todos.scheduled_date = '2026-12-15';

-- t1 하나만 완료하고, 두 행을 비교합니다.
UPDATE todos
SET completed_at = '2026-12-15T09:00:00.000Z'
WHERE id = 't1';

SELECT id, title, scheduled_date, completed_at
FROM todos
ORDER BY scheduled_date, id;
