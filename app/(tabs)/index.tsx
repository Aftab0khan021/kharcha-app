import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';

// Storage key for expenses
const EXPENSES_KEY = '@kharcha_expenses';
const LAST_SPOKEN_KEY = '@kharcha_last_spoken_date';
const WARNING_LAST_SPOKEN_KEY = '@kharcha_warning_last_date';
const CATEGORY_LAST_SPOKEN_KEY = '@kharcha_category_voice_last_date';

export default function HomeScreen() {
  const [totalExpense, setTotalExpense] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speakMonthlySummaryOncePerDay = useCallback(async () => {
    try {
      const today = new Date();
      const todayKey = today.toISOString().split('T')[0];
      const alreadySpoken = await AsyncStorage.getItem(LAST_SPOKEN_KEY);
      if (alreadySpoken === todayKey) {
        return;
      }

      const expensesJson = await AsyncStorage.getItem(EXPENSES_KEY);
      const allExpenses = expensesJson ? JSON.parse(expensesJson) : [];
      if (!Array.isArray(allExpenses) || allExpenses.length === 0) {
        return;
      }

      const year = today.getFullYear();
      const monthIndex = today.getMonth();
      const currentStart = new Date(year, monthIndex, 1);
      const nextMonthStart = new Date(year, monthIndex + 1, 1);
      const previousStart = new Date(year, monthIndex - 1, 1);

      let currentMonthTotal = 0;
      let previousMonthTotal = 0;

      allExpenses.forEach((expense: { amount: number; date: string }) => {
        const expenseDate = new Date(expense?.date);
        const amount = Number(expense?.amount) || 0;
        if (Number.isNaN(expenseDate.getTime())) {
          return;
        }
        if (expenseDate >= currentStart && expenseDate < nextMonthStart) {
          currentMonthTotal += amount;
          return;
        }
        if (expenseDate >= previousStart && expenseDate < currentStart) {
          previousMonthTotal += amount;
        }
      });

      if (currentMonthTotal === 0 && previousMonthTotal === 0) {
        return;
      }

      let sentence = '';
      if (previousMonthTotal === 0) {
        sentence = `Is mahine aapne ₹${currentMonthTotal} kharch kiya`;
      } else if (currentMonthTotal === previousMonthTotal) {
        sentence = `Is mahine aapne pichhle mahine jitna hi, ₹${currentMonthTotal} kharch kiya`;
      } else {
        const difference = Math.abs(currentMonthTotal - previousMonthTotal);
        const direction = currentMonthTotal > previousMonthTotal ? 'zyada' : 'kam';
        sentence = `Is mahine aapne pichhle mahine se ₹${difference} ${direction} kharch kiya`;
      }

      if (sentence) {
        Speech.speak(sentence, { language: 'hi-IN' });
        await AsyncStorage.setItem(LAST_SPOKEN_KEY, todayKey);
      }
    } catch (error) {
      console.error('Error speaking monthly summary:', error);
    }
  }, []);

  const speakMonthlyWarningOncePerDay = useCallback(async () => {
    try {
      const today = new Date();
      const todayKey = today.toISOString().split('T')[0];
      const alreadyWarned = await AsyncStorage.getItem(WARNING_LAST_SPOKEN_KEY);
      if (alreadyWarned === todayKey) {
        return;
      }

      const expensesJson = await AsyncStorage.getItem(EXPENSES_KEY);
      const allExpenses = expensesJson ? JSON.parse(expensesJson) : [];
      if (!Array.isArray(allExpenses) || allExpenses.length === 0) {
        return;
      }

      const year = today.getFullYear();
      const monthIndex = today.getMonth();
      const currentStart = new Date(year, monthIndex, 1);
      const nextMonthStart = new Date(year, monthIndex + 1, 1);
      const previousStart = new Date(year, monthIndex - 1, 1);

      let currentMonthTotal = 0;
      let previousMonthTotal = 0;

      allExpenses.forEach((expense: { amount: number; date: string }) => {
        const expenseDate = new Date(expense?.date);
        const amount = Number(expense?.amount) || 0;
        if (Number.isNaN(expenseDate.getTime())) {
          return;
        }
        if (expenseDate >= currentStart && expenseDate < nextMonthStart) {
          currentMonthTotal += amount;
          return;
        }
        if (expenseDate >= previousStart && expenseDate < currentStart) {
          previousMonthTotal += amount;
        }
      });

      if (previousMonthTotal <= 0) {
        return;
      }

      const difference = currentMonthTotal - previousMonthTotal;
      if (difference <= 0) {
        return;
      }

      const percent = (difference / previousMonthTotal) * 100;
      if (percent < 25) {
        return;
      }

      const message =
        percent > 40
          ? 'Dhyan dijiye. Is mahine aapka kharcha kaafi zyada badh gaya hai'
          : 'Is mahine aapka kharcha pichhle mahine se kaafi zyada ho raha hai';

      Speech.speak(message, { language: 'hi-IN' });
      await AsyncStorage.setItem(WARNING_LAST_SPOKEN_KEY, todayKey);
    } catch (error) {
      console.error('Error speaking monthly warning:', error);
    }
  }, []);

  const speakCategorySummaryOncePerDay = useCallback(async () => {
    try {
      const today = new Date();
      const todayKey = today.toISOString().split('T')[0];
      const alreadySpoken = await AsyncStorage.getItem(CATEGORY_LAST_SPOKEN_KEY);
      if (alreadySpoken === todayKey) {
        return;
      }

      const expensesJson = await AsyncStorage.getItem(EXPENSES_KEY);
      const allExpenses = expensesJson ? JSON.parse(expensesJson) : [];
      if (!Array.isArray(allExpenses) || allExpenses.length === 0) {
        return;
      }

      const year = today.getFullYear();
      const monthIndex = today.getMonth();
      const currentMonthStart = new Date(year, monthIndex, 1);
      const nextMonthStart = new Date(year, monthIndex + 1, 1);

      const categoryTotals: { [key: string]: number } = {};

      allExpenses.forEach(
        (expense: { amount: number; date: string; category?: string }) => {
          const expenseDate = new Date(expense?.date);
          if (Number.isNaN(expenseDate.getTime())) {
            return;
          }
          if (expenseDate < currentMonthStart || expenseDate >= nextMonthStart) {
            return;
          }

          const amount = Number(expense?.amount) || 0;
          if (amount <= 0) {
            return;
          }

          const rawCategory = expense?.category && typeof expense.category === 'string'
            ? expense.category.trim()
            : '';
          const category = rawCategory.length > 0 ? rawCategory : 'Other';

          if (!categoryTotals[category]) {
            categoryTotals[category] = 0;
          }
          categoryTotals[category] += amount;
        }
      );

      const entries = Object.entries(categoryTotals);
      if (entries.length === 0) {
        return;
      }

      entries.sort((a, b) => b[1] - a[1]);
      const topCategories = entries.slice(0, 3);

      const formatter = new Intl.NumberFormat('en-IN', {
        maximumFractionDigits: 0,
      });

      const parts = topCategories.map(([category, total]) => {
        const formattedAmount = formatter.format(total);
        return `${category} par ₹${formattedAmount}`;
      });

      if (parts.length === 0) {
        return;
      }

      let sentence = '';
      if (parts.length === 1) {
        sentence = `Is mahine ${parts[0]} kharch hue`;
      } else if (parts.length === 2) {
        sentence = `Is mahine ${parts[0]} aur ${parts[1]} kharch hue`;
      } else {
        sentence = `Is mahine ${parts[0]}, ${parts[1]}, aur ${parts[2]} kharch hue`;
      }

      Speech.speak(sentence, { language: 'hi-IN' });
      await AsyncStorage.setItem(CATEGORY_LAST_SPOKEN_KEY, todayKey);
    } catch (error) {
      console.error('Error speaking category summary:', error);
    }
  }, []);

  // Function to load and calculate today's expenses
  const loadTodayExpenses = useCallback(async () => {
    try {
      // Get all expenses from storage
      const expensesJson = await AsyncStorage.getItem(EXPENSES_KEY);
      const allExpenses = expensesJson ? JSON.parse(expensesJson) : [];

      // Get today's date in YYYY-MM-DD format
      const today = new Date();
      const todayString = today.toISOString().split('T')[0];

      // Filter expenses for today only
      const todayExpenses = allExpenses.filter((expense: { date: string; amount: number }) => {
        const expenseDate = expense.date.split('T')[0];
        return expenseDate === todayString;
      });

      // Calculate total for today
      const total = todayExpenses.reduce((sum: number, expense: { amount: number }) => {
        return sum + expense.amount;
      }, 0);

      // Update state with today's total
      setTotalExpense(total);
    } catch (error) {
      console.error('Error loading expenses:', error);
      // Set to 0 if there's an error
      setTotalExpense(0);
    }
  }, []);

  // Load expenses when screen mounts
  useEffect(() => {
    loadTodayExpenses();
    speakMonthlySummaryOncePerDay();
    speakMonthlyWarningOncePerDay();
    speakCategorySummaryOncePerDay();
  }, [loadTodayExpenses, speakMonthlySummaryOncePerDay, speakMonthlyWarningOncePerDay, speakCategorySummaryOncePerDay]);

  // Reload expenses when screen comes into focus (e.g., after adding expense)
  useFocusEffect(
    useCallback(() => {
      loadTodayExpenses();
      speakMonthlySummaryOncePerDay();
      speakMonthlyWarningOncePerDay();
      speakCategorySummaryOncePerDay();
    }, [loadTodayExpenses, speakMonthlySummaryOncePerDay, speakMonthlyWarningOncePerDay, speakCategorySummaryOncePerDay])
  );

  const handleAddExpense = () => {
    // Navigate to Add Expense screen
    router.push('/add-expense');
  };

  const handleSunaoPress = useCallback(async () => {
    if (isSpeaking) {
      return;
    }

    try {
      await Speech.stop();
      setIsSpeaking(true);

      const expensesJson = await AsyncStorage.getItem(EXPENSES_KEY);
      const allExpenses = expensesJson ? JSON.parse(expensesJson) : [];
      if (!Array.isArray(allExpenses) || allExpenses.length === 0) {
        setIsSpeaking(false);
        return;
      }

      const today = new Date();
      const year = today.getFullYear();
      const monthIndex = today.getMonth();
      const currentStart = new Date(year, monthIndex, 1);
      const nextMonthStart = new Date(year, monthIndex + 1, 1);
      const previousStart = new Date(year, monthIndex - 1, 1);

      let currentMonthTotal = 0;
      let previousMonthTotal = 0;
      const categoryTotals: { [key: string]: number } = {};

      allExpenses.forEach(
        (expense: { amount: number; date: string; category?: string }) => {
          const expenseDate = new Date(expense?.date);
          if (Number.isNaN(expenseDate.getTime())) {
            return;
          }

          const amount = Number(expense?.amount) || 0;
          if (amount <= 0) {
            return;
          }

          if (expenseDate >= currentStart && expenseDate < nextMonthStart) {
            currentMonthTotal += amount;

            const rawCategory =
              expense?.category && typeof expense.category === 'string'
                ? expense.category.trim()
                : '';
            const category = rawCategory.length > 0 ? rawCategory : 'Other';

            if (!categoryTotals[category]) {
              categoryTotals[category] = 0;
            }
            categoryTotals[category] += amount;
          } else if (expenseDate >= previousStart && expenseDate < currentStart) {
            previousMonthTotal += amount;
          }
        }
      );

      let summarySentence = '';
      if (!(currentMonthTotal === 0 && previousMonthTotal === 0)) {
        if (previousMonthTotal === 0) {
          summarySentence = `Is mahine aapne ₹${currentMonthTotal} kharch kiya`;
        } else if (currentMonthTotal === previousMonthTotal) {
          summarySentence = `Is mahine aapne pichhle mahine jitna hi, ₹${currentMonthTotal} kharch kiya`;
        } else {
          const difference = Math.abs(currentMonthTotal - previousMonthTotal);
          const direction =
            currentMonthTotal > previousMonthTotal ? 'zyada' : 'kam';
          summarySentence = `Is mahine aapne pichhle mahine se ₹${difference} ${direction} kharch kiya`;
        }
      }

      let warningSentence = '';
      if (previousMonthTotal > 0) {
        const difference = currentMonthTotal - previousMonthTotal;
        if (difference > 0) {
          const percent = (difference / previousMonthTotal) * 100;
          if (percent >= 25) {
            warningSentence =
              percent > 40
                ? 'Dhyan dijiye. Is mahine aapka kharcha kaafi zyada badh gaya hai'
                : 'Is mahine aapka kharcha pichhle mahine se kaafi zyada ho raha hai';
          }
        }
      }

      let categorySentence = '';
      const entries = Object.entries(categoryTotals);
      if (entries.length > 0) {
        entries.sort((a, b) => b[1] - a[1]);
        const topCategories = entries.slice(0, 3);

        const formatter = new Intl.NumberFormat('en-IN', {
          maximumFractionDigits: 0,
        });

        const parts = topCategories.map(([category, total]) => {
          const formattedAmount = formatter.format(total);
          return `${category} par ₹${formattedAmount}`;
        });

        if (parts.length === 1) {
          categorySentence = `Is mahine ${parts[0]} kharch hue`;
        } else if (parts.length === 2) {
          categorySentence = `Is mahine ${parts[0]} aur ${parts[1]} kharch hue`;
        } else if (parts.length === 3) {
          categorySentence = `Is mahine ${parts[0]}, ${parts[1]}, aur ${parts[2]} kharch hue`;
        }
      }

      const sentences = [
        summarySentence || null,
        warningSentence || null,
        categorySentence || null,
      ].filter((s): s is string => !!s);

      if (sentences.length === 0) {
        setIsSpeaking(false);
        return;
      }

      const speakSequential = (index: number) => {
        if (index >= sentences.length) {
          setIsSpeaking(false);
          return;
        }
        Speech.speak(sentences[index], {
          language: 'hi-IN',
          onDone: () => speakSequential(index + 1),
        });
      };

      speakSequential(0);
    } catch (error) {
      console.error('Error handling Sunao press:', error);
      setIsSpeaking(false);
    }
  }, [isSpeaking]);

  return (
    <View style={styles.container}>
      {/* Header Text */}
      <Text style={styles.headerText}>Aaj ka Kharcha</Text>

      {/* Total Expense Display */}
      <View style={styles.expenseContainer}>
        <Text style={styles.expenseLabel}>Total Expense</Text>
        <Text style={styles.expenseAmount}>₹{totalExpense}</Text>
      </View>

      {/* Sunao Button */}
      <TouchableOpacity
        style={[styles.sunaoButton, isSpeaking && styles.sunaoButtonDisabled]}
        onPress={handleSunaoPress}
        disabled={isSpeaking}
      >
        <Text style={styles.sunaoButtonText}>
          {isSpeaking ? 'Bol raha hoon…' : '🔊 Sunao'}
        </Text>
      </TouchableOpacity>

      {/* Add Expense Button */}
      <TouchableOpacity style={styles.addButton} onPress={handleAddExpense}>
        <Text style={styles.addButtonText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingTop: 48,
    paddingHorizontal: 24,
    paddingBottom: 32,
    justifyContent: 'space-between',
  },
  headerText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 24,
  },
  expenseContainer: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 32,
  },
  expenseLabel: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 12,
  },
  expenseAmount: {
    fontSize: 52,
    fontWeight: 'bold',
    color: '#059669',
    alignItems: 'center',
  },
  addButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 0,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  addButtonText: {
    fontSize: 48,
    color: '#FFFFFF',
    fontWeight: '300',
    lineHeight: 56,
  },
  sunaoButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 40,
    alignSelf: 'center',
    marginBottom: 24,
    marginTop: 8,
  },
  sunaoButtonDisabled: {
    opacity: 0.6,
  },
  sunaoButtonText: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
