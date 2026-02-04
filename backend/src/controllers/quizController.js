const pool = require('../database/db');
const axios = require('axios');

class QuizController {
  // Generate quiz questions
  async generateQuiz(req, res) {
    const { bankId, wordIds, quizType, questionMode, questionCount } = req.body;
    const userId = req.user.userId;

    // Validate input
    if (!bankId || !wordIds || !Array.isArray(wordIds) || wordIds.length === 0) {
      return res.status(400).json({ error: 'Bank ID and word IDs are required' });
    }

    if (!['multiple_choice', 'fill_blank'].includes(quizType)) {
      return res.status(400).json({ error: 'Invalid quiz type' });
    }

    if (quizType === 'multiple_choice' && !['word_to_def', 'def_to_word'].includes(questionMode)) {
      return res.status(400).json({ error: 'Invalid question mode for multiple choice' });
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

      // Get selected words
      const wordsResult = await pool.query(
        'SELECT * FROM words WHERE bank_id = $1 AND word_id = ANY($2::uuid[])',
        [bankId, wordIds]
      );

      if (wordsResult.rows.length === 0) {
        return res.status(404).json({ error: 'No words found' });
      }

      const selectedWords = wordsResult.rows;
      const count = questionCount || selectedWords.length;
      const wordsToUse = selectedWords.slice(0, count);

      // Create quiz session
      const sessionResult = await pool.query(
        `INSERT INTO quiz_sessions (user_id, bank_id, quiz_type, question_mode, total_questions)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [userId, bankId, quizType, questionMode, wordsToUse.length]
      );

      const session = sessionResult.rows[0];

      // Generate questions based on type
      let questions;
      if (quizType === 'multiple_choice') {
        questions = await this.generateMultipleChoiceQuestions(
          wordsToUse, 
          selectedWords, 
          questionMode,
          session.session_id
        );
      } else {
        questions = await this.generateFillBlankQuestions(
          wordsToUse,
          session.session_id
        );
      }

      res.json({
        session: session,
        questions: questions
      });
    } catch (error) {
      console.error('Generate quiz error:', error);
      res.status(500).json({ error: 'Server error generating quiz' });
    }
  }

  // Generate multiple choice questions
  async generateMultipleChoiceQuestions(targetWords, allWords, mode, sessionId) {
    const questions = [];

    for (const word of targetWords) {
      // Get distractors (wrong answers)
      const distractors = this.selectDistractors(word, allWords, 3);
      
      let questionText, correctAnswer, options;

      if (mode === 'def_to_word') {
        // Show definition, choose word
        questionText = word.definition;
        correctAnswer = word.word;
        options = [
          word.word,
          ...distractors.map(d => d.word)
        ];
      } else {
        // Show word, choose definition
        questionText = word.word;
        correctAnswer = word.definition;
        options = [
          word.definition,
          ...distractors.map(d => d.definition)
        ];
      }

      // Shuffle options
      options = this.shuffleArray(options);

      // Save question to database
      const result = await pool.query(
        `INSERT INTO quiz_questions (session_id, word_id, question_type, question_text, correct_answer, options)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [sessionId, word.word_id, 'multiple_choice', questionText, correctAnswer, JSON.stringify(options)]
      );

      questions.push({
        questionId: result.rows[0].question_id,
        wordId: word.word_id,
        type: 'multiple_choice',
        question: questionText,
        options: options,
        metadata: {
          unit: word.unit,
          lesson: word.lesson
        }
      });
    }

    return questions;
  }

  // Generate fill-in-the-blank questions
  async generateFillBlankQuestions(words, sessionId) {
    const questions = [];

    for (const word of words) {
      try {
        // Try to generate sentence using AI
        const sentence = await this.generateSentenceWithAI(word);
        
        // Create blank in sentence
        const blankSentence = sentence.replace(
          new RegExp(`\\b${word.word}\\b`, 'gi'),
          '_____'
        );

        // Save question to database
        const result = await pool.query(
          `INSERT INTO quiz_questions (session_id, word_id, question_type, question_text, correct_answer)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [sessionId, word.word_id, 'fill_blank', blankSentence, word.word]
        );

        questions.push({
          questionId: result.rows[0].question_id,
          wordId: word.word_id,
          type: 'fill_blank',
          sentence: blankSentence,
          correctAnswer: word.word,
          metadata: {
            unit: word.unit,
            lesson: word.lesson
          }
        });
      } catch (error) {
        console.error(`Error generating sentence for word "${word.word}":`, error);
        
        // Fallback to template
        const templateSentence = this.generateSentenceFromTemplate(word);
        const blankSentence = templateSentence.replace(
          new RegExp(`\\b${word.word}\\b`, 'gi'),
          '_____'
        );

        const result = await pool.query(
          `INSERT INTO quiz_questions (session_id, word_id, question_type, question_text, correct_answer)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [sessionId, word.word_id, 'fill_blank', blankSentence, word.word]
        );

        questions.push({
          questionId: result.rows[0].question_id,
          wordId: word.word_id,
          type: 'fill_blank',
          sentence: blankSentence,
          correctAnswer: word.word,
          metadata: {
            unit: word.unit,
            lesson: word.lesson
          }
        });
      }
    }

    return questions;
  }

  // Generate sentence using OpenAI API
  async generateSentenceWithAI(word) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key not configured');
    }

    try {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a helpful assistant that creates simple, child-friendly English sentences.'
            },
            {
              role: 'user',
              content: `Create one simple English sentence (8-15 words) suitable for children that includes the word "${word.word}". The word should be used according to its definition: "${word.definition}". Return only the sentence, nothing else.`
            }
          ],
          temperature: 0.7,
          max_tokens: 50
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const sentence = response.data.choices[0].message.content.trim();
      return sentence;
    } catch (error) {
      console.error('OpenAI API error:', error.response?.data || error.message);
      throw error;
    }
  }

  // Generate sentence from template (fallback)
  generateSentenceFromTemplate(word) {
    const templates = [
      `I like the ${word.word} very much.`,
      `The ${word.word} is wonderful.`,
      `We can see a ${word.word} here.`,
      `This is my favorite ${word.word}.`,
      `Look at that beautiful ${word.word}!`,
      `The ${word.word} makes me happy.`,
      `I want to learn about ${word.word}.`,
      `My friend has a nice ${word.word}.`,
      `The ${word.word} is very important.`,
      `Everyone loves this ${word.word}.`
    ];

    const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
    return randomTemplate;
  }

  // Select distractor answers
  selectDistractors(targetWord, allWords, count) {
    // Filter out the target word
    let candidates = allWords.filter(w => w.word_id !== targetWord.word_id);

    // Prioritize words from same unit/lesson
    const sameUnit = candidates.filter(w => w.unit === targetWord.unit);
    const sameLesson = candidates.filter(w => w.lesson === targetWord.lesson);

    let distractors = [];

    // Try to get some from same unit/lesson first
    if (sameUnit.length > 0) {
      distractors.push(...this.shuffleArray(sameUnit).slice(0, Math.min(2, count)));
    }

    // Fill remaining with random words
    if (distractors.length < count) {
      const remaining = candidates.filter(w => !distractors.includes(w));
      distractors.push(...this.shuffleArray(remaining).slice(0, count - distractors.length));
    }

    return distractors.slice(0, count);
  }

  // Submit answer
  async submitAnswer(req, res) {
    const { questionId, userAnswer } = req.body;
    const userId = req.user.userId;

    try {
      // Get question and verify ownership
      const questionResult = await pool.query(
        `SELECT qq.*, qs.user_id
         FROM quiz_questions qq
         JOIN quiz_sessions qs ON qq.session_id = qs.session_id
         WHERE qq.question_id = $1`,
        [questionId]
      );

      if (questionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Question not found' });
      }

      const question = questionResult.rows[0];

      if (question.user_id !== userId) {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      // Check if already answered
      if (question.user_answer !== null) {
        return res.status(400).json({ error: 'Question already answered' });
      }

      // Check answer
      const isCorrect = userAnswer.trim().toLowerCase() === question.correct_answer.trim().toLowerCase();

      // Update question
      await pool.query(
        `UPDATE quiz_questions
         SET user_answer = $1, is_correct = $2, answered_at = NOW()
         WHERE question_id = $3`,
        [userAnswer, isCorrect, questionId]
      );

      // Update session stats
      if (isCorrect) {
        await pool.query(
          `UPDATE quiz_sessions
           SET correct_answers = correct_answers + 1
           WHERE session_id = $1`,
          [question.session_id]
        );
      }

      // Update learning progress
      await pool.query(
        `INSERT INTO learning_progress (user_id, word_id, correct_count, incorrect_count, last_practiced)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (user_id, word_id)
         DO UPDATE SET
           correct_count = learning_progress.correct_count + $3,
           incorrect_count = learning_progress.incorrect_count + $4,
           last_practiced = NOW(),
           mastery_level = LEAST(5, learning_progress.mastery_level + CASE WHEN $5 THEN 1 ELSE -1 END)`,
        [userId, question.word_id, isCorrect ? 1 : 0, isCorrect ? 0 : 1, isCorrect]
      );

      res.json({
        isCorrect,
        correctAnswer: question.correct_answer
      });
    } catch (error) {
      console.error('Submit answer error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Complete quiz session
  async completeSession(req, res) {
    const { sessionId } = req.params;
    const userId = req.user.userId;

    try {
      const result = await pool.query(
        `UPDATE quiz_sessions
         SET completed_at = NOW()
         WHERE session_id = $1 AND user_id = $2
         RETURNING *`,
        [sessionId, userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Session not found' });
      }

      const session = result.rows[0];

      // Get session statistics
      const statsResult = await pool.query(
        `SELECT 
           COUNT(*) as total,
           COUNT(*) FILTER (WHERE is_correct = true) as correct,
           COUNT(*) FILTER (WHERE is_correct = false) as incorrect,
           COUNT(*) FILTER (WHERE user_answer IS NULL) as unanswered
         FROM quiz_questions
         WHERE session_id = $1`,
        [sessionId]
      );

      res.json({
        session: session,
        statistics: statsResult.rows[0]
      });
    } catch (error) {
      console.error('Complete session error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get quiz history
  async getHistory(req, res) {
    const userId = req.user.userId;

    try {
      const result = await pool.query(
        `SELECT 
           qs.*,
           wb.bank_name,
           COUNT(qq.question_id) FILTER (WHERE qq.is_correct = true) as correct,
           COUNT(qq.question_id) FILTER (WHERE qq.is_correct = false) as incorrect
         FROM quiz_sessions qs
         JOIN word_banks wb ON qs.bank_id = wb.bank_id
         LEFT JOIN quiz_questions qq ON qs.session_id = qq.session_id
         WHERE qs.user_id = $1
         GROUP BY qs.session_id, wb.bank_name
         ORDER BY qs.started_at DESC
         LIMIT 50`,
        [userId]
      );

      res.json({ sessions: result.rows });
    } catch (error) {
      console.error('Get history error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Utility: Shuffle array
  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}

module.exports = new QuizController();
