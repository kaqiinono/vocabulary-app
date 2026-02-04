const express = require('express');
const multer = require('multer');
const path = require('path');
const authMiddleware = require('../middleware/auth');
const authController = require('../controllers/authController');
const wordBankController = require('../controllers/wordBankController');
const quizController = require('../controllers/quizController');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'excel-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['.xlsx', '.xls'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only Excel files (.xlsx, .xls) are allowed'));
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 } // 10MB default
});

// ==================== Public Routes ====================

// Authentication
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);

// ==================== Protected Routes ====================

// User profile
router.get('/auth/profile', authMiddleware, authController.getProfile);

// Word Banks
router.post('/word-banks', authMiddleware, wordBankController.createBank);
router.get('/word-banks', authMiddleware, wordBankController.getBanks);
router.get('/word-banks/:bankId', authMiddleware, wordBankController.getBank);
router.delete('/word-banks/:bankId', authMiddleware, wordBankController.deleteBank);

// Words
router.post('/word-banks/:bankId/words', authMiddleware, wordBankController.addWords);
router.post('/word-banks/:bankId/import', authMiddleware, upload.single('file'), wordBankController.importExcel);
router.put('/words/:wordId', authMiddleware, wordBankController.updateWord);
router.delete('/words/:wordId', authMiddleware, wordBankController.deleteWord);

// Quiz
router.post('/quiz/generate', authMiddleware, quizController.generateQuiz);
router.post('/quiz/answer', authMiddleware, quizController.submitAnswer);
router.post('/quiz/sessions/:sessionId/complete', authMiddleware, quizController.completeSession);
router.get('/quiz/history', authMiddleware, quizController.getHistory);

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

module.exports = router;
