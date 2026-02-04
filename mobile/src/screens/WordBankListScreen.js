import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { wordBankAPI } from '../services/api';
import dbService from '../services/database';

const WordBankListScreen = ({ navigation }) => {
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBanks = async () => {
    try {
      // Try to load from server
      const response = await wordBankAPI.getBanks();
      setBanks(response.banks);

      // Save to local database
      for (const bank of response.banks) {
        await dbService.saveWordBank(bank);
      }
    } catch (error) {
      console.error('Error loading banks:', error);
      
      // Fallback to local database
      const localBanks = await dbService.getWordBanks();
      setBanks(localBanks);

      if (localBanks.length === 0) {
        Alert.alert('提示', '无法连接服务器，且本地无数据');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadBanks();
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadBanks();
  };

  const handleCreateBank = () => {
    navigation.navigate('CreateWordBank');
  };

  const handleBankPress = (bank) => {
    navigation.navigate('WordBankDetail', { bankId: bank.bank_id });
  };

  const handleDeleteBank = async (bankId) => {
    Alert.alert(
      '确认删除',
      '确定要删除这个题库吗？所有单词也会被删除。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await wordBankAPI.deleteBank(bankId);
              await dbService.deleteWordBank(bankId);
              loadBanks();
              Alert.alert('成功', '题库已删除');
            } catch (error) {
              Alert.alert('错误', '删除题库失败');
            }
          },
        },
      ]
    );
  };

  const renderBankItem = ({ item }) => (
    <TouchableOpacity
      style={styles.bankCard}
      onPress={() => handleBankPress(item)}
      onLongPress={() => handleDeleteBank(item.bank_id)}
    >
      <View style={styles.bankHeader}>
        <Text style={styles.bankName}>{item.bank_name}</Text>
        <View style={styles.wordCountBadge}>
          <Text style={styles.wordCountText}>
            {item.word_count || 0} 词
          </Text>
        </View>
      </View>
      
      {item.description ? (
        <Text style={styles.bankDescription} numberOfLines={2}>
          {item.description}
        </Text>
      ) : null}

      <View style={styles.bankFooter}>
        <Text style={styles.bankDate}>
          创建于 {new Date(item.created_at).toLocaleDateString('zh-CN')}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={banks}
        renderItem={renderBankItem}
        keyExtractor={(item) => item.bank_id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>📚</Text>
            <Text style={styles.emptySubtext}>还没有题库</Text>
            <Text style={styles.emptyHint}>点击下方按钮创建第一个题库</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={handleCreateBank}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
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
  listContent: {
    padding: 15,
  },
  bankCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  bankHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bankName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  wordCountBadge: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  wordCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bankDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  bankFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bankDate: {
    fontSize: 12,
    color: '#999',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 64,
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 18,
    color: '#666',
    marginBottom: 5,
  },
  emptyHint: {
    fontSize: 14,
    color: '#999',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabIcon: {
    fontSize: 32,
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default WordBankListScreen;
