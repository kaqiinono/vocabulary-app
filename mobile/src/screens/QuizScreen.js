import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  TextInput,
} from 'react-native';
import { quizAPI } from '../services/api';
import dbService from '../services/database';

const QuizScreen = ({ route, navigation }) => {
  const { session, questions: initialQuestions } = route.params;
  
  const [questions, setQuestions] = useState(initialQuestions || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);

  const currentQuestion = questions[currentIndex];
  const isMultipleChoice = currentQuestion?.type === 'multiple_choice';
  const isFillBlank = currentQuestion?.type === 'fill_blank';

  const handleSubmitAnswer = async () => {
    if (!currentQuestion) return;

    const answer = isMultipleChoice ? selectedOption : userAnswer.trim();

    if (!answer) {
      Alert.alert('提示', '请选择或输入答案');
      return;
    }

    setLoading(true);

    try {
      // Submit to server
      const response = await quizAPI.submitAnswer(
        currentQuestion.questionId,
        answer
      );

      // Update local database
      await dbService.updateQuestionAnswer(
        currentQuestion.questionId,
        answer,
        response.isCorrect
      );

      await dbService.updateProgress(
        currentQuestion.wordId,
        response.isCorrect
      );

      setIsAnswered(true);

      if (response.isCorrect) {
        setScore(score + 1);
      }

      // Show result
      Alert.alert(
        response.isCorrect ? '✅ 正确！' : '❌ 错误',
        response.isCorrect
          ? '做得好！'
          : `正确答案是: ${response.correctAnswer}`,
        [
          {
            text: '下一题',
            onPress: handleNextQuestion,
          },
        ]
      );
    } catch (error) {
      console.error('Submit answer error:', error);
      Alert.alert('错误', '提交答案失败，请检查网络连接');
    } finally {
      setLoading(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setUserAnswer('');
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      handleFinishQuiz();
    }
  };

  const handleFinishQuiz = async () => {
    try {
      await quizAPI.completeSession(session.session_id);

      const accuracy = ((score / questions.length) * 100).toFixed(0);

      Alert.alert(
        '🎉 完成！',
        `你完成了所有题目！\n\n正确率: ${accuracy}%\n总题数: ${questions.length}\n正确: ${score}`,
        [
          {
            text: '返回',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Complete session error:', error);
      navigation.goBack();
    }
  };

  const renderMultipleChoice = () => (
    <View style={styles.optionsContainer}>
      {currentQuestion.options.map((option, index) => (
        <TouchableOpacity
          key={index}
          style={[
            styles.optionButton,
            selectedOption === option && styles.optionButtonSelected,
            isAnswered &&
              option === currentQuestion.correctAnswer &&
              styles.optionButtonCorrect,
            isAnswered &&
              selectedOption === option &&
              option !== currentQuestion.correctAnswer &&
              styles.optionButtonWrong,
          ]}
          onPress={() => !isAnswered && setSelectedOption(option)}
          disabled={isAnswered || loading}
        >
          <Text
            style={[
              styles.optionText,
              selectedOption === option && styles.optionTextSelected,
            ]}
          >
            {option}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderFillBlank = () => (
    <View style={styles.fillBlankContainer}>
      <TextInput
        style={styles.input}
        placeholder="输入答案"
        value={userAnswer}
        onChangeText={setUserAnswer}
        editable={!isAnswered && !loading}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );

  if (!currentQuestion) {
    return (
      <View style={styles.centerContainer}>
        <Text>No questions available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${((currentIndex + 1) / questions.length) * 100}%`,
              },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {currentIndex + 1} / {questions.length}
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Question */}
        <View style={styles.questionContainer}>
          <Text style={styles.questionLabel}>
            {isMultipleChoice ? '选择正确答案' : '填写单词'}
          </Text>
          <Text style={styles.questionText}>
            {isMultipleChoice
              ? currentQuestion.question
              : currentQuestion.sentence}
          </Text>
        </View>

        {/* Answer Options */}
        {isMultipleChoice && renderMultipleChoice()}
        {isFillBlank && renderFillBlank()}

        {/* Submit Button */}
        {!isAnswered && (
          <TouchableOpacity
            style={[
              styles.submitButton,
              loading && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmitAnswer}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>提交答案</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Score Display */}
        <View style={styles.scoreContainer}>
          <Text style={styles.scoreText}>
            当前得分: {score} / {currentIndex + (isAnswered ? 1 : 0)}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  progressText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#666',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  questionContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
  },
  questionLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  questionText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    lineHeight: 28,
  },
  optionsContainer: {
    marginBottom: 20,
  },
  optionButton: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#ddd',
  },
  optionButtonSelected: {
    borderColor: '#4CAF50',
    backgroundColor: '#e8f5e9',
  },
  optionButtonCorrect: {
    borderColor: '#4CAF50',
    backgroundColor: '#c8e6c9',
  },
  optionButtonWrong: {
    borderColor: '#f44336',
    backgroundColor: '#ffcdd2',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
  },
  optionTextSelected: {
    fontWeight: 'bold',
    color: '#2e7d32',
  },
  fillBlankContainer: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginBottom: 20,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  scoreContainer: {
    alignItems: 'center',
    paddingTop: 10,
  },
  scoreText: {
    fontSize: 16,
    color: '#666',
    fontWeight: 'bold',
  },
});

export default QuizScreen;
