-- Nội dung chính nằm trong Markdown. D1 chỉ giữ mục lục và tiến độ.
CREATE TABLE chapters (
  id INTEGER PRIMARY KEY CHECK (id > 0),
  title TEXT NOT NULL,
  description TEXT NOT NULL
) STRICT;

CREATE TABLE lessons (
  id TEXT PRIMARY KEY NOT NULL,
  chapter_id INTEGER NOT NULL REFERENCES chapters(id),
  position INTEGER NOT NULL CHECK (position > 0),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  UNIQUE (chapter_id, position)
) STRICT;

-- learner_id là SHA-256 của mã ngẫu nhiên trong cookie, không phải mã đăng nhập.
CREATE TABLE progress (
  learner_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL REFERENCES lessons(id),
  completed_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (learner_id, lesson_id)
) STRICT;

CREATE INDEX progress_by_lesson ON progress (lesson_id);
