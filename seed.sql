-- Learning Dashboard Schema + Seed Data
-- Run this in the Supabase SQL Editor

-- Create tables
CREATE TABLE courses (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  source_url TEXT,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE modules (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  position INTEGER DEFAULT 0,
  is_complete BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notes (
  id SERIAL PRIMARY KEY,
  module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE time_entries (
  id SERIAL PRIMARY KEY,
  module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  minutes INTEGER NOT NULL,
  date DATE DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_modules_course_id ON modules(course_id);
CREATE INDEX idx_notes_module_id ON notes(module_id);
CREATE INDEX idx_time_entries_module_id ON time_entries(module_id);
CREATE INDEX idx_time_entries_date ON time_entries(date);

-- Seed: Harvard CS50P
INSERT INTO courses (name, description, source_url, display_order) VALUES
('Harvard CS50P', 'Introduction to Programming with Python', 'https://cs50.harvard.edu/python/', 1);

INSERT INTO modules (course_id, name, position) VALUES
(1, 'Week 0: Functions, Variables', 0),
(1, 'Week 1: Conditionals', 1),
(1, 'Week 2: Loops', 2),
(1, 'Week 3: Exceptions', 3),
(1, 'Week 4: Libraries', 4),
(1, 'Week 5: Unit Tests', 5),
(1, 'Week 6: File I/O', 6),
(1, 'Week 7: Regular Expressions', 7),
(1, 'Week 8: Object-Oriented Programming', 8),
(1, 'Week 9: Final Project', 9);

-- Seed: MIT 6.0001
INSERT INTO courses (name, description, source_url, display_order) VALUES
('MIT 6.0001', 'Introduction to Computer Science and Programming Using Python', 'https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/', 2);

INSERT INTO modules (course_id, name, position) VALUES
(2, 'Lecture 1: What is Computation?', 0),
(2, 'Lecture 2: Branching and Iteration', 1),
(2, 'Lecture 3: String Manipulation, Guess-and-Check, Approximations, Bisection', 2),
(2, 'Lecture 4: Decomposition, Abstraction, and Functions', 3),
(2, 'Lecture 5: Tuples, Lists, Aliasing, Mutability, and Cloning', 4),
(2, 'Lecture 6: Recursion and Dictionaries', 5),
(2, 'Lecture 7: Testing, Debugging, Exceptions, and Assertions', 6),
(2, 'Lecture 8: Object Oriented Programming', 7),
(2, 'Lecture 9: Python Classes and Inheritance', 8),
(2, 'Lecture 10: Understanding Program Efficiency, Part 1', 9),
(2, 'Lecture 11: Understanding Program Efficiency, Part 2', 10),
(2, 'Lecture 12: Searching and Sorting', 11);

-- Seed: ELEGOO Arduino Starter Kit (empty — user adds projects)
INSERT INTO courses (name, description, source_url, display_order) VALUES
('ELEGOO Arduino Starter Kit', 'UNO R3 Project-Based Hardware Learning', NULL, 3);

-- Seed: Raspberry Pi Pico W Kit (empty — user adds projects)
INSERT INTO courses (name, description, source_url, display_order) VALUES
('Raspberry Pi Pico W Kit', 'MicroPython Sensor Projects', NULL, 4);

-- Seed: MathAcademy (empty — user adds modules)
INSERT INTO courses (name, description, source_url, display_order) VALUES
('MathAcademy', 'Self-paced Mathematics', 'https://www.mathacademy.com', 5);
