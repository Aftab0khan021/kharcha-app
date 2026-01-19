import { StyleSheet, Text, View, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useState, useEffect } from 'react';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { MaterialIcons } from '@expo/vector-icons';

// Storage key for expenses
const EXPENSES_KEY = '@kharcha_expenses';

export default function AddExpenseScreen() {
  const [amount, setAmount] = useState('');
  const [isListening, setIsListening] = useState(false);

  // Extract the first number from spoken text
  const extractAmountFromTranscript = (text: string) => {
    // Find the first sequence of digits in the text
    const match = text.match(/\d+/);
    if (match) {
      const extractedNumber = match[0];
      setAmount(extractedNumber);
    } else {
      Alert.alert(
        'Number Not Found',
        'Could not find a number in your speech. Please try again.\n\nExample: "Aaj sabzi ke 120"'
      );
    }
  };

  // Handle speech recognition events
  useSpeechRecognitionEvent('start', () => {
    setIsListening(true);
  });

  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
  });

useSpeechRecognitionEvent('result', async (event) => {
    if (event.isFinal && event.results.length > 0) {
      const transcript = event.results[0].transcript || '';
      extractAmountFromTranscript(transcript);
      // Stop listening after getting final result
    try {
      await ExpoSpeechRecognitionModule.stop();
    } catch (err) {
      console.error('Error stopping recognition:', err);
    }
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    console.error('Speech recognition error:', event.error, event.message);
    setIsListening(false);
    Alert.alert('Error', 'Speech recognition failed. Please try again.');
  });

  // Start listening in Hindi
  const startListening = async () => {
    try {
      // Request permissions
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow microphone and speech recognition permissions to use voice input.'
        );
        return;
      }

      // Start speech recognition with Hindi language
      await ExpoSpeechRecognitionModule.start({
        lang: 'hi-IN', // Hindi (India)
        interimResults: false,
        continuous: false,
      });
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      setIsListening(false);
      Alert.alert('Error', 'Could not start speech recognition. Please try again.');
    }
  };

  // Stop listening
  const stopListening = async () => {
    try {
      await ExpoSpeechRecognitionModule.stop();
      setIsListening(false);
    } catch (error) {
      console.error('Error stopping speech recognition:', error);
      setIsListening(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Stop listening when component unmounts
      if (isListening) {
        (async () => {
          try {
            await ExpoSpeechRecognitionModule.stop();
          } catch (err) {
            console.error('Error stopping recognition on cleanup:', err);
          }
        })();
      }
    };
  }, [isListening]);

  const handleSave = async () => {
    // Validate amount
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      // Don't save if amount is invalid
      return;
    }

    try {
      // Get existing expenses from storage
      const existingExpensesJson = await AsyncStorage.getItem(EXPENSES_KEY);
      const existingExpenses = existingExpensesJson ? JSON.parse(existingExpensesJson) : [];

      // Create new expense object
      const newExpense = {
        amount: amountNum,
        date: new Date().toISOString(), // Current date as ISO string
      };

      // Add new expense to the list
      const updatedExpenses = [...existingExpenses, newExpense];

      // Save updated expenses back to storage
      await AsyncStorage.setItem(EXPENSES_KEY, JSON.stringify(updatedExpenses));

      // Navigate back to Home screen
      router.back();
    } catch (error) {
      console.error('Error saving expense:', error);
      // Still navigate back even if there's an error
      router.back();
    }
  };

  return (
    <View style={styles.container}>
      {/* Header Text */}
      <Text style={styles.headerText}>Kharcha Add Karein</Text>

      {/* Amount Input */}
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Amount (₹)</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="0"
            placeholderTextColor="#9CA3AF"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />
          <TouchableOpacity
            style={[styles.micButton, isListening && styles.micButtonActive]}
            onPress={isListening ? stopListening : startListening}
            disabled={false}
          >
            <MaterialIcons
              name={isListening ? 'mic' : 'mic-none'}
              size={32}
              color={isListening ? '#FFFFFF' : '#059669'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Save Button */}
      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>Save</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  headerText: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 60,
  },
  inputContainer: {
    marginBottom: 40,
  },
  inputLabel: {
    fontSize: 24,
    color: '#6B7280',
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 48,
    fontWeight: 'bold',
    color: '#1F2937',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 20,
    textAlign: 'center',
  },
  micButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: '#059669',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  micButtonActive: {
    backgroundColor: '#059669',
    borderColor: '#047857',
  },
  saveButton: {
    backgroundColor: '#059669',
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 40,
    alignSelf: 'center',
    marginTop: 40,
    minWidth: 200,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  saveButtonText: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
