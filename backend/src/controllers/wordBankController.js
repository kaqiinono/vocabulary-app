const pool = require('../database/db');
const xlsx = require('xlsx');
const fs = require('fs');

class WordBankController {
  // Create a new word bank
  async createBank(req, res) {
    const { bankName, description } = req.body;
    const userId = req.user.userId;

    if (!bankName) {
      return res.status(400).json({ error: 'Bank name is required' });
    }

    try {
      const result = await pool.query(
        'INSERT INTO word_banks (user_id, bank_name, description) VALUES ($1, $2, $3) RETURNING *',
        [userId, bankName, description]
      );

      res.status(201).json({
        message: 'Word bank created successfully',
        bank: result.rows[0]
      });
    } catch (error) {
      console.error('Create bank error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get all word banks for a user
  async getBanks(req, res) {
    const userId = req.user.userId;

    try {
      const result = await pool.query(
        `SELECT wb.*, 
                COUNT(w.word_id) as word_count
         FROM word_banks wb
         LEFT JOIN words w ON wb.bank_id = w.bank_id
         WHERE wb.user_id = $1
         GROUP BY wb.bank_id
         ORDER BY wb.created_at DESC`,
        [userId]
      );

      res.json({ banks: result.rows });
    } catch (error) {
      console.error('Get banks error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get a specific word bank with its words
  async getBank(req, res) {
    const { bankId } = req.params;
    const userId = req.user.userId;

    try {
      // Check ownership
      const bankResult = await pool.query(
        'SELECT * FROM word_banks WHERE bank_id = $1 AND user_id = $2',
        [bankId, userId]
      );

      if (bankResult.rows.length === 0) {
        return res.status(404).json({ error: 'Word bank not found' });
      }

      // Get words
      const wordsResult = await pool.query(
        'SELECT * FROM words WHERE bank_id = $1 ORDER BY unit, lesson, word',
        [bankId]
      );

      res.json({
        bank: bankResult.rows[0],
        words: wordsResult.rows
      });
    } catch (error) {
      console.error('Get bank error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Add words to a bank
  async addWords(req, res) {
    const { bankId } = req.params;
    const { words } = req.body;
    const userId = req.user.userId;

    if (!Array.isArray(words) || words.length === 0) {
      return res.status(400).json({ error: 'Words array is required' });
    }

    try {
      // Verify ownership
      const bankCheck = await pool.query(
        'SELECT bank_id FROM word_banks WHERE bank_id = $1 AND user_id = $2',
        [bankId, userId]
      );

      if (bankCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Word bank not found' });
      }

      const client = await pool.connect();
      const insertedWords = [];
      const errors = [];

      try {
        await client.query('BEGIN');

        for (const word of words) {
          if (!word.word || !word.definition) {
            errors.push({ word: word.word, error: 'Word and definition are required' });
            continue;
          }

          try {
            const result = await client.query(
              `INSERT INTO words (bank_id, word, definition, unit, lesson, pronunciation)
               VALUES ($1, $2, $3, $4, $5, $6)
               RETURNING *`,
              [bankId, word.word, word.definition, word.unit, word.lesson, word.pronunciation]
            );
            insertedWords.push(result.rows[0]);
          } catch (err) {
            if (err.code === '23505') { // Unique constraint violation
              errors.push({ word: word.word, error: 'Word already exists in this bank' });
            } else {
              errors.push({ word: word.word, error: err.message });
            }
          }
        }

        await client.query('COMMIT');

        res.status(201).json({
          message: 'Words processed',
          inserted: insertedWords.length,
          failed: errors.length,
          words: insertedWords,
          errors
        });
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('Add words error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Import words from Excel file
  async importExcel(req, res) {
    const { bankId } = req.params;
    const userId = req.user.userId;

    if (!req.file) {
      return res.status(400).json({ error: 'Excel file is required' });
    }

    try {
      // Verify ownership
      const bankCheck = await pool.query(
        'SELECT bank_id FROM word_banks WHERE bank_id = $1 AND user_id = $2',
        [bankId, userId]
      );

      if (bankCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Word bank not found' });
      }

      // Read Excel file
      const workbook = xlsx.readFile(req.file.path);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = xlsx.utils.sheet_to_json(worksheet);

      // Validate required columns
      if (data.length === 0) {
        fs.unlinkSync(req.file.path); // Clean up
        return res.status(400).json({ error: 'Excel file is empty' });
      }

      const requiredColumns = ['单词', '释义', 'unit', 'lesson'];
      const firstRow = data[0];
      const missingColumns = requiredColumns.filter(col => !(col in firstRow));

      if (missingColumns.length > 0) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ 
          error: 'Missing required columns', 
          missing: missingColumns 
        });
      }

      // Insert words
      const client = await pool.connect();
      const insertedWords = [];
      const errors = [];

      try {
        await client.query('BEGIN');

        for (let i = 0; i < data.length; i++) {
          const row = data[i];
          
          if (!row['单词'] || !row['释义']) {
            errors.push({ 
              row: i + 2, 
              word: row['单词'], 
              error: 'Word and definition are required' 
            });
            continue;
          }

          try {
            const result = await client.query(
              `INSERT INTO words (bank_id, word, definition, unit, lesson)
               VALUES ($1, $2, $3, $4, $5)
               RETURNING *`,
              [bankId, row['单词'], row['释义'], row['unit'], row['lesson']]
            );
            insertedWords.push(result.rows[0]);
          } catch (err) {
            if (err.code === '23505') {
              errors.push({ 
                row: i + 2, 
                word: row['单词'], 
                error: 'Word already exists' 
              });
            } else {
              errors.push({ 
                row: i + 2, 
                word: row['单词'], 
                error: err.message 
              });
            }
          }
        }

        await client.query('COMMIT');

        // Clean up uploaded file
        fs.unlinkSync(req.file.path);

        res.json({
          message: 'Excel import completed',
          total: data.length,
          inserted: insertedWords.length,
          failed: errors.length,
          errors: errors.slice(0, 10) // Return first 10 errors
        });
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('Import Excel error:', error);
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ error: 'Server error during import' });
    }
  }

  // Delete a word bank
  async deleteBank(req, res) {
    const { bankId } = req.params;
    const userId = req.user.userId;

    try {
      const result = await pool.query(
        'DELETE FROM word_banks WHERE bank_id = $1 AND user_id = $2 RETURNING bank_id',
        [bankId, userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Word bank not found' });
      }

      res.json({ message: 'Word bank deleted successfully' });
    } catch (error) {
      console.error('Delete bank error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Update a word
  async updateWord(req, res) {
    const { wordId } = req.params;
    const { word, definition, unit, lesson, pronunciation } = req.body;
    const userId = req.user.userId;

    try {
      // Verify ownership through bank
      const result = await pool.query(
        `UPDATE words w
         SET word = COALESCE($1, w.word),
             definition = COALESCE($2, w.definition),
             unit = COALESCE($3, w.unit),
             lesson = COALESCE($4, w.lesson),
             pronunciation = COALESCE($5, w.pronunciation)
         FROM word_banks wb
         WHERE w.word_id = $6 
           AND w.bank_id = wb.bank_id 
           AND wb.user_id = $7
         RETURNING w.*`,
        [word, definition, unit, lesson, pronunciation, wordId, userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Word not found' });
      }

      res.json({
        message: 'Word updated successfully',
        word: result.rows[0]
      });
    } catch (error) {
      console.error('Update word error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Delete a word
  async deleteWord(req, res) {
    const { wordId } = req.params;
    const userId = req.user.userId;

    try {
      const result = await pool.query(
        `DELETE FROM words w
         USING word_banks wb
         WHERE w.word_id = $1 
           AND w.bank_id = wb.bank_id 
           AND wb.user_id = $2
         RETURNING w.word_id`,
        [wordId, userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Word not found' });
      }

      res.json({ message: 'Word deleted successfully' });
    } catch (error) {
      console.error('Delete word error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
}

module.exports = new WordBankController();
