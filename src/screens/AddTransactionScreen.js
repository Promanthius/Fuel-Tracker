import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addTransaction } from '../database';
import { useAuth } from '../AuthContext';

export default function AddTransactionScreen({ route, navigation }) {
  const { user } = useAuth();
  const { tankId, resourceName, currentVolume, capacity } = route.params;
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('REMOVE'); // Default to removing/allocating fuel
  const [recipientChoice, setRecipientChoice] = useState('Shell');
  const [customRecipient, setCustomRecipient] = useState('');

  const PREDEFINED_RECIPIENTS = ['Shell', 'Zamcelco', 'Gazz', 'PryceGas', 'Custom'];

  const handleSubmit = async () => {
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      Alert.alert("Invalid Amount", "Please enter a valid positive number.");
      return;
    }

    const finalRecipient = type === 'REMOVE' ? (recipientChoice === 'Custom' ? customRecipient.trim() : recipientChoice) : null;
    if (type === 'REMOVE' && !finalRecipient) {
      Alert.alert("Invalid Recipient", "Please enter a custom recipient name.");
      return;
    }

    const amt = Number(amount);
    
    if (type === 'REMOVE' && amt > currentVolume) {
      Alert.alert("Allocation Failed", `You cannot allocate more than what is currently in the tank (${currentVolume}).`);
      return;
    }
    
    if (type === 'ADD' && amt > (capacity - currentVolume)) {
      Alert.alert("Refill Failed", `You cannot refill more than the remaining capacity of the tank (${capacity - currentVolume}).`);
      return;
    }

    try {
      const userId = user?.id;
      if (!userId) {
        Alert.alert("Error", "You must be logged in to perform this action.");
        return;
      }

      const tId = Number(tankId);
      if (isNaN(tId)) {
        throw new Error(`Invalid Tank ID: ${tankId}`);
      }

      console.log("Submitting transaction:", { tId, userId, amt, type, finalRecipient });

      await addTransaction(tId, userId, amt, type, finalRecipient);
      Alert.alert("Success", "Transaction logged successfully!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error("Transaction failed:", error);
      Alert.alert("Error", `Failed to log transaction: ${error.message}`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Log Allocation</Text>
        <Text style={styles.subtitle}>Tank #{tankId} - {resourceName}</Text>

        <View style={styles.typeSelector}>
          <TouchableOpacity 
            style={[styles.typeButton, type === 'REMOVE' && styles.typeButtonActiveOut]} 
            onPress={() => setType('REMOVE')}
          >
            <Text style={[styles.typeText, type === 'REMOVE' && styles.typeTextActive]}>Allocate (Usage)</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.typeButton, type === 'ADD' && styles.typeButtonActiveIn]} 
            onPress={() => setType('ADD')}
          >
            <Text style={[styles.typeText, type === 'ADD' && styles.typeTextActive]}>Add (Refill)</Text>
          </TouchableOpacity>
        </View>

        {type === 'REMOVE' && (
          <View style={styles.recipientContainer}>
            <Text style={styles.label}>Allocate To</Text>
            <View style={styles.chipContainer}>
              {PREDEFINED_RECIPIENTS.map(rep => (
                <TouchableOpacity 
                  key={rep} 
                  style={[styles.chip, recipientChoice === rep && styles.chipActive]}
                  onPress={() => setRecipientChoice(rep)}
                >
                  <Text style={[styles.chipText, recipientChoice === rep && styles.chipTextActive]}>{rep}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {recipientChoice === 'Custom' && (
              <TextInput 
                style={[styles.input, styles.customInput]} 
                value={customRecipient} 
                onChangeText={setCustomRecipient}
                placeholder="Enter custom recipient"
                placeholderTextColor="#52525b"
              />
            )}
          </View>
        )}

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Amount</Text>
          <TextInput 
            style={styles.input} 
            value={amount} 
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="0.00"
            placeholderTextColor="#52525b"
          />
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit Transaction</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  content: {
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#a0a0a0',
    marginBottom: 32,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  typeButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
  },
  typeButtonActiveOut: {
    borderColor: '#ef4444',
    backgroundColor: '#7f1d1d',
  },
  typeButtonActiveIn: {
    borderColor: '#10b981',
    backgroundColor: '#064e3b',
  },
  typeText: {
    color: '#a0a0a0',
    fontWeight: '600',
  },
  typeTextActive: {
    color: '#ffffff',
  },
  inputContainer: {
    marginBottom: 32,
  },
  label: {
    color: '#ffffff',
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#1e1e1e',
    borderRadius: 8,
    padding: 16,
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
    borderWidth: 1,
    borderColor: '#333',
  },
  submitButton: {
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#a0a0a0',
    fontSize: 16,
    fontWeight: '600',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: '#333',
  },
  chipActive: {
    backgroundColor: '#2563eb',
    borderColor: '#3b82f6',
  },
  chipText: {
    color: '#a0a0a0',
    fontSize: 14,
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  customInput: {
    fontSize: 16,
    padding: 12,
  },
  recipientContainer: {
    marginBottom: 24,
  },
});
