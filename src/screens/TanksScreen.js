import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator, Modal, TextInput, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getStorageTanks, updateTankCapacity, updateTankName } from '../database';
import { Container, MapPin, Plus, Edit2 } from 'lucide-react-native';

export default function TanksScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [tanks, setTanks] = useState([]);
  
  // Capacity Editor State
  const [isEditingCapacity, setIsEditingCapacity] = useState(false);
  const [editingTank, setEditingTank] = useState(null);
  const [newCapacity, setNewCapacity] = useState('');
  // Name Editor State
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getStorageTanks();
      setTanks(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleSaveCapacity = async () => {
    if (!newCapacity || isNaN(newCapacity) || Number(newCapacity) < editingTank.current_volume) {
      Alert.alert("Invalid Capacity", `Capacity must be a valid number and at least the current volume (${editingTank.current_volume}).`);
      return;
    }
    
    try {
      await updateTankCapacity(editingTank.id, Number(newCapacity));
      setIsEditingCapacity(false);
      setEditingTank(null);
      setNewCapacity('');
      loadData();
    } catch (e) {
      Alert.alert("Error", "Could not update capacity");
    }
  };

  const handleSaveName = async () => {
    if (!newName.trim()) {
      Alert.alert("Invalid Name", "Tank name cannot be empty.");
      return;
    }
    try {
      await updateTankName(editingTank.id, newName.trim());
      setIsEditingName(false);
      setEditingTank(null);
      setNewName('');
      loadData();
    } catch (e) {
      Alert.alert("Error", "Could not update tank name");
    }
  };

  const renderItem = ({ item }) => {
    const percentage = Math.min(100, Math.max(0, (item.current_volume / item.capacity) * 100));
    
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Container color="#3b82f6" size={24} />
          <View style={styles.headerText}>
            <Text style={styles.resourceName}>{item.resource_name}</Text>
            <View style={styles.locationContainer}>
              <MapPin color="#a0a0a0" size={14} />
              <Text style={styles.locationText}>{item.location_name}</Text>
            </View>
          </View>
          <Text style={styles.tankId}>Tank #{item.id}</Text>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressText}>{item.current_volume} {item.unit_of_measurement}</Text>
            <TouchableOpacity 
              style={styles.editCapacityButton} 
              onPress={() => {
                setEditingTank(item);
                setNewCapacity(item.capacity.toString());
                setIsEditingCapacity(true);
              }}
            >
              <Text style={styles.capacityText}>{item.capacity} Max</Text>
              <Edit2 color="#3b82f6" size={12} style={{marginLeft: 4}} />
            </TouchableOpacity>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${percentage}%`, backgroundColor: percentage < 20 ? '#ef4444' : '#3b82f6' }]} />
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('AddTransaction', { 
              tankId: item.id, 
              resourceName: item.resource_name,
              currentVolume: item.current_volume,
              capacity: item.capacity
            })}
          >
            <Plus color="#ffffff" size={16} />
            <Text style={styles.actionButtonText}>Log Allocation</Text>
          </TouchableOpacity>

          {/* Edit Tank Name Button */}
          <TouchableOpacity 
            style={styles.editNameButton}
            onPress={() => { setEditingTank(item); setNewName(item.resource_name); setIsEditingName(true); }}
          >
            <Edit2 color="#3b82f6" size={16} />
            <Text style={styles.editNameText}>Edit Name</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading && tanks.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Storage Tanks</Text>
        <TouchableOpacity 
          style={styles.addTankButton}
          onPress={() => navigation.navigate('AddTank')}
        >
          <Plus color="#ffffff" size={18} />
          <Text style={styles.addTankButtonText}>Add Tank</Text>
        </TouchableOpacity>
      </View>
      
      <FlatList
        data={tanks}
        keyExtractor={item => item.id.toString()}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor="#fff" />}
        contentContainerStyle={styles.listContainer}
      />

      <Modal
        visible={isEditingCapacity}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Capacity</Text>
            <Text style={styles.modalSubtitle}>Tank #{editingTank?.id} - {editingTank?.resource_name}</Text>
            
            <TextInput
              style={styles.modalInput}
              keyboardType="numeric"
              value={newCapacity}
              onChangeText={setNewCapacity}
              placeholder="Enter new capacity"
              placeholderTextColor="#52525b"
            />
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setIsEditingCapacity(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSaveCapacity}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Name Edit Modal */}
      <Modal
        visible={isEditingName}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Tank Name</Text>
            <Text style={styles.modalSubtitle}>Tank #{editingTank?.id}</Text>
            
            <TextInput
              style={styles.modalInput}
              value={newName}
              onChangeText={setNewName}
              placeholder="Enter new name"
              placeholderTextColor="#52525b"
            />
            
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => setIsEditingName(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={handleSaveName}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>    
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 16,
    paddingTop: 24,
    backgroundColor: '#1e1e1e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  addTankButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  addTankButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1e1e1e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerText: {
    flex: 1,
    marginLeft: 12,
  },
  resourceName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 4,
  },
  locationText: {
    color: '#a0a0a0',
    fontSize: 14,
  },
  tankId: {
    color: '#52525b',
    fontSize: 14,
    fontWeight: '600',
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    alignItems: 'center',
  },
  progressText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  editNameButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    backgroundColor: 'rgba(59,130,246,0.1)',
    borderRadius: 4,
  },
  editNameText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  editCapacityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 4,
  },
  capacityText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: '600',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#333333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563eb',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1e1e1e',
    width: '100%',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#a0a0a0',
    marginBottom: 20,
  },
  modalInput: {
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    color: '#ffffff',
    fontSize: 18,
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancel: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  modalCancelText: {
    color: '#a0a0a0',
    fontWeight: '600',
    fontSize: 16,
  },
  modalSave: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#2563eb',
  },
  modalSaveText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  }
});
