import SQLite from 'react-native-sqlite-storage';

SQLite.DEBUG(true);
SQLite.enablePromise(true);

const DATABASE_NAME = 'vocabulary.db';
const DATABASE_VERSION = '1.0';
const DATABASE_DISPLAY_NAME = 'Vocabulary Learning Database';
const DATABASE_SIZE = 200000;

class DatabaseService {
  constructor() {
    this.db = null;
  }

  // Initialize database
  async initDB() {
    if (this.db) {
      console.log('Database already initialized');
      return this.db;
    }

    try {
      this.db = await SQLite.openDatabase(
        DATABASE_NAME,
        DATABASE_VERSION,
        DATABASE_DISPLAY_NAME,
        DATABASE_SIZE
      );

      console.log('✅ Database opened successfully');
      await this.createTables();
      return this.db;
    } catch (error) {
      console.error('❌ Database initialization error:', error);
      throw error;
    }
  }

  // Create local tables
  async createTables() {
    const tables = [
      // Local word banks
      `CREATE TABLE IF NOT EXISTS local_word_banks (
        bank_id TEXT PRIMARY KEY,
        bank_name TEXT NOT NULL,
        description TEXT,
        synced INTEGER DEFAULT 0,
        created_at TEXT,
        updated_at TEXT
      )`,

      // Local words
      `CREATE TABLE IF NOT EXISTS local_words (
        word_id TEXT PRIMARY KEY,
        bank_id TEXT NOT NULL,
        word TEXT NOT NULL,
        definition TEXT NOT NULL,
        unit TEXT,
        lesson TEXT,
        pronunciation TEXT,
        synced INTEGER DEFAULT 0,
        created_at TEXT,
        FOREIGN KEY (bank_id) REFERENCES local_word_banks(bank_id) ON DELETE CASCADE,
        UNIQUE(bank_id, word)
      )`,

      // Cached quiz sessions
      `CREATE TABLE IF NOT EXISTS cached_quiz_sessions (
        session_id TEXT PRIMARY KEY,
        bank_id TEXT NOT NULL,
        quiz_type TEXT NOT NULL,
        question_mode TEXT,
        total_questions INTEGER DEFAULT 0,
        correct_answers INTEGER DEFAULT 0,
        started_at TEXT,
        completed_at TEXT,
        synced INTEGER DEFAULT 0
      )`,

      // Cached quiz questions
      `CREATE TABLE IF NOT EXISTS cached_quiz_questions (
        question_id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        word_id TEXT NOT NULL,
        question_type TEXT NOT NULL,
        question_text TEXT NOT NULL,
        correct_answer TEXT NOT NULL,
        user_answer TEXT,
        options TEXT,
        is_correct INTEGER,
        answered_at TEXT,
        FOREIGN KEY (session_id) REFERENCES cached_quiz_sessions(session_id) ON DELETE CASCADE
      )`,

      // Learning progress
      `CREATE TABLE IF NOT EXISTS learning_progress (
        word_id TEXT PRIMARY KEY,
        mastery_level INTEGER DEFAULT 0,
        correct_count INTEGER DEFAULT 0,
        incorrect_count INTEGER DEFAULT 0,
        last_practiced TEXT,
        synced INTEGER DEFAULT 0
      )`,
    ];

    for (const sql of tables) {
      try {
        await this.db.executeSql(sql);
      } catch (error) {
        console.error('Error creating table:', error);
        throw error;
      }
    }

    console.log('✅ All tables created');
  }

  // Close database
  async closeDB() {
    if (this.db) {
      await this.db.close();
      this.db = null;
      console.log('Database closed');
    }
  }

  // ==================== Word Bank Operations ====================

  async saveWordBank(bank) {
    const sql = `
      INSERT OR REPLACE INTO local_word_banks 
      (bank_id, bank_name, description, synced, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    await this.db.executeSql(sql, [
      bank.bank_id,
      bank.bank_name,
      bank.description,
      1, // synced
      bank.created_at,
      bank.updated_at,
    ]);
  }

  async getWordBanks() {
    const sql = 'SELECT * FROM local_word_banks ORDER BY created_at DESC';
    const [results] = await this.db.executeSql(sql);
    
    const banks = [];
    for (let i = 0; i < results.rows.length; i++) {
      banks.push(results.rows.item(i));
    }
    return banks;
  }

  async getWordBank(bankId) {
    const sql = 'SELECT * FROM local_word_banks WHERE bank_id = ?';
    const [results] = await this.db.executeSql(sql, [bankId]);
    
    if (results.rows.length > 0) {
      return results.rows.item(0);
    }
    return null;
  }

  async deleteWordBank(bankId) {
    const sql = 'DELETE FROM local_word_banks WHERE bank_id = ?';
    await this.db.executeSql(sql, [bankId]);
  }

  // ==================== Word Operations ====================

  async saveWords(words) {
    const sql = `
      INSERT OR REPLACE INTO local_words 
      (word_id, bank_id, word, definition, unit, lesson, pronunciation, synced, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    for (const word of words) {
      await this.db.executeSql(sql, [
        word.word_id,
        word.bank_id,
        word.word,
        word.definition,
        word.unit,
        word.lesson,
        word.pronunciation,
        1,
        word.created_at,
      ]);
    }
  }

  async getWords(bankId) {
    const sql = 'SELECT * FROM local_words WHERE bank_id = ? ORDER BY unit, lesson, word';
    const [results] = await this.db.executeSql(sql, [bankId]);
    
    const words = [];
    for (let i = 0; i < results.rows.length; i++) {
      words.push(results.rows.item(i));
    }
    return words;
  }

  async getWordsByIds(wordIds) {
    const placeholders = wordIds.map(() => '?').join(',');
    const sql = `SELECT * FROM local_words WHERE word_id IN (${placeholders})`;
    const [results] = await this.db.executeSql(sql, wordIds);
    
    const words = [];
    for (let i = 0; i < results.rows.length; i++) {
      words.push(results.rows.item(i));
    }
    return words;
  }

  // ==================== Quiz Operations ====================

  async saveQuizSession(session) {
    const sql = `
      INSERT OR REPLACE INTO cached_quiz_sessions
      (session_id, bank_id, quiz_type, question_mode, total_questions, correct_answers, started_at, completed_at, synced)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await this.db.executeSql(sql, [
      session.session_id,
      session.bank_id,
      session.quiz_type,
      session.question_mode,
      session.total_questions,
      session.correct_answers || 0,
      session.started_at,
      session.completed_at,
      1,
    ]);
  }

  async saveQuizQuestions(questions) {
    const sql = `
      INSERT OR REPLACE INTO cached_quiz_questions
      (question_id, session_id, word_id, question_type, question_text, correct_answer, user_answer, options, is_correct, answered_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    for (const q of questions) {
      await this.db.executeSql(sql, [
        q.questionId,
        q.sessionId || q.session_id,
        q.wordId || q.word_id,
        q.type || q.question_type,
        q.question || q.question_text,
        q.correctAnswer || q.correct_answer,
        q.userAnswer || q.user_answer,
        q.options ? JSON.stringify(q.options) : null,
        q.isCorrect !== undefined ? (q.isCorrect ? 1 : 0) : null,
        q.answeredAt || q.answered_at,
      ]);
    }
  }

  async getQuizQuestions(sessionId) {
    const sql = 'SELECT * FROM cached_quiz_questions WHERE session_id = ?';
    const [results] = await this.db.executeSql(sql, [sessionId]);
    
    const questions = [];
    for (let i = 0; i < results.rows.length; i++) {
      const q = results.rows.item(i);
      questions.push({
        ...q,
        options: q.options ? JSON.parse(q.options) : null,
        is_correct: q.is_correct === 1,
      });
    }
    return questions;
  }

  async updateQuestionAnswer(questionId, userAnswer, isCorrect) {
    const sql = `
      UPDATE cached_quiz_questions
      SET user_answer = ?, is_correct = ?, answered_at = datetime('now')
      WHERE question_id = ?
    `;

    await this.db.executeSql(sql, [userAnswer, isCorrect ? 1 : 0, questionId]);
  }

  // ==================== Learning Progress ====================

  async updateProgress(wordId, isCorrect) {
    const sql = `
      INSERT INTO learning_progress (word_id, correct_count, incorrect_count, last_practiced)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(word_id) DO UPDATE SET
        correct_count = correct_count + ?,
        incorrect_count = incorrect_count + ?,
        mastery_level = MIN(5, mastery_level + ?),
        last_practiced = datetime('now'),
        synced = 0
    `;

    const correctIncrement = isCorrect ? 1 : 0;
    const incorrectIncrement = isCorrect ? 0 : 1;
    const masteryChange = isCorrect ? 1 : -1;

    await this.db.executeSql(sql, [
      wordId,
      correctIncrement,
      incorrectIncrement,
      correctIncrement,
      incorrectIncrement,
      masteryChange,
    ]);
  }

  async getProgress(wordId) {
    const sql = 'SELECT * FROM learning_progress WHERE word_id = ?';
    const [results] = await this.db.executeSql(sql, [wordId]);
    
    if (results.rows.length > 0) {
      return results.rows.item(0);
    }
    return null;
  }
}

// Singleton instance
const dbService = new DatabaseService();

export default dbService;
