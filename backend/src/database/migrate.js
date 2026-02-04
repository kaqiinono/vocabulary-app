const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const createTables = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        email VARCHAR(100),
        created_at TIMESTAMP DEFAULT NOW(),
        last_login TIMESTAMP
      );
    `);

    // Word banks table
    await client.query(`
      CREATE TABLE IF NOT EXISTS word_banks (
        bank_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
        bank_name VARCHAR(100) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Words table
    await client.query(`
      CREATE TABLE IF NOT EXISTS words (
        word_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        bank_id UUID REFERENCES word_banks(bank_id) ON DELETE CASCADE,
        word VARCHAR(100) NOT NULL,
        definition TEXT NOT NULL,
        unit VARCHAR(50),
        lesson VARCHAR(50),
        pronunciation VARCHAR(100),
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(bank_id, word)
      );
    `);

    // Quiz sessions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS quiz_sessions (
        session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
        bank_id UUID REFERENCES word_banks(bank_id) ON DELETE CASCADE,
        quiz_type VARCHAR(20) NOT NULL,
        question_mode VARCHAR(20),
        total_questions INT DEFAULT 0,
        correct_answers INT DEFAULT 0,
        started_at TIMESTAMP DEFAULT NOW(),
        completed_at TIMESTAMP
      );
    `);

    // Quiz questions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS quiz_questions (
        question_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        session_id UUID REFERENCES quiz_sessions(session_id) ON DELETE CASCADE,
        word_id UUID REFERENCES words(word_id) ON DELETE CASCADE,
        question_type VARCHAR(20) NOT NULL,
        question_text TEXT NOT NULL,
        correct_answer TEXT NOT NULL,
        user_answer TEXT,
        options JSONB,
        is_correct BOOLEAN,
        answered_at TIMESTAMP
      );
    `);

    // Learning progress table
    await client.query(`
      CREATE TABLE IF NOT EXISTS learning_progress (
        progress_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(user_id) ON DELETE CASCADE,
        word_id UUID REFERENCES words(word_id) ON DELETE CASCADE,
        mastery_level INT DEFAULT 0,
        correct_count INT DEFAULT 0,
        incorrect_count INT DEFAULT 0,
        last_practiced TIMESTAMP,
        UNIQUE(user_id, word_id)
      );
    `);

    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_words_bank_id ON words(bank_id);
      CREATE INDEX IF NOT EXISTS idx_quiz_sessions_user_id ON quiz_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_learning_progress_user_word ON learning_progress(user_id, word_id);
    `);

    await client.query('COMMIT');
    console.log('✅ Database tables created successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error creating tables:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

// Run migration
createTables()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
