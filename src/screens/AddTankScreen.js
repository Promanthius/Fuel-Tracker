import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getOrCreateResource, getOrCreateLocation, createStorageTank } from '../database';

export default function AddTankScreen({ navigation }) {
  const [resourceName, setResourceName] = useState('');
  const [unit, setUnit] = useState('Gallons');
  const [locationName, setLocationName] = useState('');
  const [capacity, setCapacity] = useState('');
  const [initialVolume, setInitialVolume] = useState('0');

  const handleSubmit = async () => {
    if (!resourceName || !locationName || !capacity) {
      Alert.alert("Missing Fields", "Please fill in all required fields.");
      return;
    }

    if (isNaN(capacity) || Number(capacity) <= 0) {
      Alert.alert("Invalid Capacity", "Capacity must be a positive number.");
      return;
    }

    if (isNaN(initialVolume) || Number(initialVolume) < 0 || Number(initialVolume) > Number(capacity)) {
      Alert.alert("Invalid Volume", "Initial volume must be a valid number between 0 and the capacity.");
      return;
    }

    try {
      // Create or fetch the Resource
      const resourceId = await getOrCreateResource(resourceName.trim(), unit.trim());
      
      // Create or fetch the Location
      const locationId = await getOrCreateLocation(locationName.trim());
      
      // Create the Tank
      await createStorageTank(resourceId, locationId, Number(capacity), Number(initialVolume));
      
      Alert.alert("Success", "New storage tank created successfully!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to create storage tank.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Create New Tank</Text>
        <Text style={styles.subtitle}>Add a new resource storage facility</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Resource Name (e.g. Biofuel, Propane)</Text>
          <TextInput 
            style={styles.input} 
            value={resourceName} 
            onChangeText={setResourceName}
            placeholder="Enter fuel/resource name"
            placeholderTextColor="#52525b"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Unit of Measurement</Text>
          <TextInput 
            style={styles.input} 
            value={unit} 
            onChangeText={setUnit}
            placeholder="Gallons, Barrels, Liters..."
            placeholderTextColor="#52525b"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Location Name</Text>
          <TextInput 
            style={styles.input} 
            value={locationName} 
            onChangeText={setLocationName}
            placeholder="e.g. West Depot"
            placeholderTextColor="#52525b"
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.label}>Capacity</Text>
            <TextInput 
              style={styles.input} 
              value={capacity} 
              onChangeText={setCapacity}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#52525b"
            />
          </View>

          <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
            <Text style={styles.label}>Initial Volume</Text>
            <TextInput 
              style={styles.input} 
              value={initialVolume} 
              onChangeText={setInitialVolume}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#52525b"
            />
          </View>
        </View>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Create Storage Tank</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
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
    paddingBottom: 60,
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
  inputContainer: {
    marginBottom: 20,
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
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  submitButton: {
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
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
});
