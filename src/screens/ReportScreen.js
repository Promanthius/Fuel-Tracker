import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator, TextInput, TouchableOpacity, Alert, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getFullReport, deleteTransaction, exportDatabase } from '../database';
import { FileText, ArrowUpRight, ArrowDownRight, Trash2, Search, Calendar, Share2 } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

export default function ReportScreen() {
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState([]);
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // ALL, ADD, REMOVE
  const [dateFilter, setDateFilter] = useState('ALL'); // ALL, TODAY, WEEK, MONTH, CUSTOM
  const [customStartDate, setCustomStartDate] = useState(new Date());
  const [customEndDate, setCustomEndDate] = useState(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [isStartDateSet, setIsStartDateSet] = useState(false);
  const [isEndDateSet, setIsEndDateSet] = useState(false);
  
  // Detail Modal State
  const [selectedItem, setSelectedItem] = useState(null);
  const [isDetailVisible, setIsDetailVisible] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getFullReport();
      setReports(data);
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

  const handleDelete = (item) => {
    Alert.alert(
      "Delete Transaction",
      "Are you sure you want to delete this transaction? This will revert the storage tank volume.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await deleteTransaction(item.transaction_id, item.amount, item.transaction_type, item.tank_id);
              loadData();
            } catch(e) {
              Alert.alert("Error", "Could not delete transaction");
            }
          }
        }
      ]
    );
  };

  const filteredReports = reports.filter(item => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      item.resource_name.toLowerCase().includes(searchLower) ||
      item.username.toLowerCase().includes(searchLower) ||
      item.location_name.toLowerCase().includes(searchLower) ||
      (item.recipient && item.recipient.toLowerCase().includes(searchLower));
    
    const matchesType = filterType === 'ALL' || item.transaction_type === filterType;

    let matchesDate = true;
    if (dateFilter !== 'ALL') {
      const itemDate = new Date(item.date);
      const now = new Date();
      if (dateFilter === 'TODAY') {
        matchesDate = itemDate.toDateString() === now.toDateString();
      } else if (dateFilter === 'WEEK') {
        const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        matchesDate = itemDate >= oneWeekAgo;
      } else if (dateFilter === 'MONTH') {
        const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        matchesDate = itemDate >= oneMonthAgo;
      } else if (dateFilter === 'CUSTOM') {
        if (isStartDateSet) {
          const start = new Date(customStartDate);
          start.setHours(0, 0, 0, 0);
          matchesDate = matchesDate && itemDate >= start;
        }
        if (isEndDateSet) {
          const end = new Date(customEndDate);
          end.setHours(23, 59, 59, 999);
          matchesDate = matchesDate && itemDate <= end;
        }
      }
    }

    return matchesSearch && matchesType && matchesDate;
  });

  const renderItem = ({ item }) => {
    const isAdd = item.transaction_type === 'ADD';
    
    return (
      <TouchableOpacity 
        style={styles.card} 
        onPress={() => {
          setSelectedItem(item);
          setIsDetailVisible(true);
        }}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.iconBg, { backgroundColor: isAdd ? '#064e3b' : '#7f1d1d' }]}>
            {isAdd ? <ArrowDownRight color="#34d399" size={20} /> : <ArrowUpRight color="#f87171" size={20} />}
          </View>
          <View style={styles.headerText}>
            <Text style={styles.resourceName}>{item.resource_name}</Text>
            <Text style={styles.dateText}>{new Date(item.date).toLocaleString()}</Text>
          </View>
          <Text style={[styles.amount, { color: isAdd ? '#34d399' : '#f87171' }]}>
            {isAdd ? '+' : '-'}{item.amount} {item.unit_of_measurement}
          </Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Location:</Text>
            <Text style={styles.detailValue}>{item.location_name}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Operator:</Text>
            <Text style={styles.detailValue}>{item.username}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.tapForDetails}>Tap for full details</Text>
          <TouchableOpacity style={styles.miniDeleteButton} onPress={() => handleDelete(item)}>
            <Trash2 color="#ef4444" size={16} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <FileText color="#ffffff" size={28} />
        <Text style={styles.title}>Audit Report</Text>
        <TouchableOpacity 
          style={styles.exportButton} 
          onPress={async () => {
            try {
              await exportDatabase();
              Alert.alert('Success', 'Database exported and shared successfully!');
            } catch (error) {
              Alert.alert('Error', 'Failed to export database: ' + error.message);
            }
          }}
        >
          <Share2 color="#3b82f6" size={24} />
        </TouchableOpacity>
      </View>
      
      <View style={styles.controlsContainer}>
        <View style={styles.searchContainer}>
          <Search color="#a0a0a0" size={20} />
          <TextInput 
            style={styles.searchInput}
            placeholder="Search operator, resource, recipient..."
            placeholderTextColor="#a0a0a0"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Type:</Text>
          <TouchableOpacity style={[styles.filterChip, filterType === 'ALL' && styles.filterChipActive]} onPress={() => setFilterType('ALL')}>
            <Text style={[styles.filterChipText, filterType === 'ALL' && styles.filterChipTextActive]}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterChip, filterType === 'ADD' && styles.filterChipActive]} onPress={() => setFilterType('ADD')}>
            <Text style={[styles.filterChipText, filterType === 'ADD' && styles.filterChipTextActive]}>Refills</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterChip, filterType === 'REMOVE' && styles.filterChipActive]} onPress={() => setFilterType('REMOVE')}>
            <Text style={[styles.filterChipText, filterType === 'REMOVE' && styles.filterChipTextActive]}>Allocations</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Date:</Text>
          <TouchableOpacity style={[styles.filterChip, dateFilter === 'ALL' && styles.filterChipActive]} onPress={() => setDateFilter('ALL')}>
            <Text style={[styles.filterChipText, dateFilter === 'ALL' && styles.filterChipTextActive]}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterChip, dateFilter === 'TODAY' && styles.filterChipActive]} onPress={() => setDateFilter('TODAY')}>
            <Text style={[styles.filterChipText, dateFilter === 'TODAY' && styles.filterChipTextActive]}>Today</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterChip, dateFilter === 'WEEK' && styles.filterChipActive]} onPress={() => setDateFilter('WEEK')}>
            <Text style={[styles.filterChipText, dateFilter === 'WEEK' && styles.filterChipTextActive]}>7 Days</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterChip, dateFilter === 'MONTH' && styles.filterChipActive]} onPress={() => setDateFilter('MONTH')}>
            <Text style={[styles.filterChipText, dateFilter === 'MONTH' && styles.filterChipTextActive]}>30 Days</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterChip, dateFilter === 'CUSTOM' && styles.filterChipActive]} onPress={() => setDateFilter('CUSTOM')}>
            <Text style={[styles.filterChipText, dateFilter === 'CUSTOM' && styles.filterChipTextActive]}>Custom Range</Text>
          </TouchableOpacity>
        </View>

        {dateFilter === 'CUSTOM' && (
          <View style={styles.customDateContainer}>
            <TouchableOpacity 
              style={styles.datePickerButton} 
              onPress={() => setShowStartPicker(true)}
            >
              <Calendar color="#3b82f6" size={16} />
              <View>
                <Text style={styles.datePickerLabel}>Start Date</Text>
                <Text style={styles.datePickerValue}>
                  {isStartDateSet ? customStartDate.toLocaleDateString() : 'Select Date'}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.datePickerButton} 
              onPress={() => setShowEndPicker(true)}
            >
              <Calendar color="#3b82f6" size={16} />
              <View>
                <Text style={styles.datePickerLabel}>End Date</Text>
                <Text style={styles.datePickerValue}>
                  {isEndDateSet ? customEndDate.toLocaleDateString() : 'Select Date'}
                </Text>
              </View>
            </TouchableOpacity>

            {showStartPicker && (
              <DateTimePicker
                value={customStartDate}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowStartPicker(false);
                  if (selectedDate) {
                    setCustomStartDate(selectedDate);
                    setIsStartDateSet(true);
                  }
                }}
              />
            )}

            {showEndPicker && (
              <DateTimePicker
                value={customEndDate}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowEndPicker(false);
                  if (selectedDate) {
                    setCustomEndDate(selectedDate);
                    setIsEndDateSet(true);
                  }
                }}
              />
            )}
          </View>
        )}
      </View>

      <FlatList
        data={filteredReports}
        keyExtractor={item => item.transaction_id.toString()}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor="#fff" />}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={<Text style={styles.emptyText}>No transactions match your filters.</Text>}
      />

      <Modal
        visible={isDetailVisible}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={[styles.modalIconBg, { backgroundColor: selectedItem?.transaction_type === 'ADD' ? '#064e3b' : '#7f1d1d' }]}>
                {selectedItem?.transaction_type === 'ADD' ? <ArrowDownRight color="#34d399" size={24} /> : <ArrowUpRight color="#f87171" size={24} />}
              </View>
              <View>
                <Text style={styles.modalTitle}>{selectedItem?.transaction_type === 'ADD' ? 'Refill Log' : 'Allocation Log'}</Text>
                <Text style={styles.modalSubtitle}>Transaction #{selectedItem?.transaction_id}</Text>
              </View>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Resource</Text>
                <Text style={styles.modalValue}>{selectedItem?.resource_name}</Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Amount</Text>
                <Text style={[styles.modalValue, { color: selectedItem?.transaction_type === 'ADD' ? '#34d399' : '#f87171' }]}>
                  {selectedItem?.transaction_type === 'ADD' ? '+' : '-'}{selectedItem?.amount} {selectedItem?.unit_of_measurement}
                </Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Location</Text>
                <Text style={styles.modalValue}>{selectedItem?.location_name}</Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Operator</Text>
                <Text style={styles.modalValue}>{selectedItem?.username}</Text>
              </View>
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>Date & Time</Text>
                <Text style={styles.modalValue}>{selectedItem ? new Date(selectedItem.date).toLocaleString() : ''}</Text>
              </View>
              {selectedItem?.transaction_type === 'REMOVE' && (
                <View style={styles.modalDetailRow}>
                  <Text style={styles.modalLabel}>Allocated To</Text>
                  <Text style={styles.modalValue}>{selectedItem.recipient || 'N/A'}</Text>
                </View>
              )}
            </View>

            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={() => setIsDetailVisible(false)}
            >
              <Text style={styles.closeButtonText}>Close Details</Text>
            </TouchableOpacity>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    paddingTop: 24,
    backgroundColor: '#1e1e1e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    flex: 1,
  },
  exportButton: {
    padding: 8,
  },
  controlsContainer: {
    padding: 16,
    backgroundColor: '#1e1e1e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121212',
    borderRadius: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  filterLabel: {
    color: '#a0a0a0',
    fontSize: 14,
    marginRight: 8,
    width: 40,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#2a2a2a',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#2563eb',
  },
  filterChipText: {
    color: '#a0a0a0',
    fontSize: 12,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#ffffff',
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
  iconBg: {
    padding: 8,
    borderRadius: 8,
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  resourceName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  dateText: {
    color: '#a0a0a0',
    fontSize: 12,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  cardBody: {
    backgroundColor: '#121212',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  detailLabel: {
    color: '#a0a0a0',
    fontSize: 14,
  },
  detailValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyText: {
    color: '#a0a0a0',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 16,
  },
  customDateContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  dateInputWrapper: {
    flex: 1,
  },
  dateInputLabel: {
    color: '#a0a0a0',
    fontSize: 11,
    marginBottom: 4,
  },
  dateInput: {
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 6,
    padding: 8,
    color: '#ffffff',
    fontSize: 14,
  },
  datePickerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 12,
    gap: 10,
  },
  datePickerLabel: {
    color: '#a0a0a0',
    fontSize: 10,
    fontWeight: '500',
  },
  datePickerValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  tapForDetails: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '500',
  },
  miniDeleteButton: {
    padding: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1e1e1e',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 32,
  },
  modalIconBg: {
    padding: 12,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#a0a0a0',
  },
  modalBody: {
    backgroundColor: '#121212',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
  },
  modalDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
  },
  modalLabel: {
    color: '#a0a0a0',
    fontSize: 14,
  },
  modalValue: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  }
});
