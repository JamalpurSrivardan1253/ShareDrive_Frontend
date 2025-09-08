import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BACKEND_URL } from '../utils/config';

const SearchScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  
  // Get initial search params if passed from dashboard
  const initialParams = route.params || {};

  // Search form states
  const [startLocation, setStartLocation] = useState(initialParams.startLocation || '');
  const [endLocation, setEndLocation] = useState(initialParams.endLocation || '');
  const [rideDate, setRideDate] = useState(initialParams.rideDate ? new Date(initialParams.rideDate) : new Date());
  const [rideTime, setRideTime] = useState(initialParams.rideTime ? new Date(`2000-01-01T${initialParams.rideTime}:00`) : new Date());

  // Data states
  const [locations, setLocations] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [dateSelected, setDateSelected] = useState(!!initialParams.rideDate);
  const [timeSelected, setTimeSelected] = useState(!!initialParams.rideTime);

  useEffect(() => {
    fetchLocations();
    // If initial params exist, perform search automatically
    if (initialParams.startLocation || initialParams.endLocation) {
      handleSearch();
    }
  }, []);

  const fetchLocations = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/locations/`);
      setLocations(response.data);
    } catch (error) {
      console.error('Error fetching locations:', error);
    }
  };

  // Convert locations to picker format
  const getLocationOptions = () => {
    return locations.map(location => ({
      label: location.name,
      value: location.name, // Using name for search API
    }));
  };

  const handleSearch = async () => {
    try {
      setSearching(true);
      setModalVisible(false); // Close modal after search
      
      // Build query params
      const queryParams = new URLSearchParams();
      if (startLocation) queryParams.append('startLocation', startLocation);
      if (endLocation) queryParams.append('endLocation', endLocation);
      if (dateSelected) {
        const formattedDate = rideDate.toISOString().split('T')[0]; // YYYY-MM-DD
        queryParams.append('rideDate', formattedDate);
      }
      if (timeSelected) {
        const formattedTime = rideTime.toTimeString().slice(0, 5); // HH:MM
        queryParams.append('rideTime', formattedTime);
      }

      const response = await axios.get(`${BACKEND_URL}/api/rides/search?${queryParams.toString()}`);
      setSearchResults(response.data);
      
      if (response.data.length === 0) {
        Alert.alert('No Results', 'No rides found matching your criteria. Try adjusting your search.');
      }
    } catch (error) {
      console.error('Error searching rides:', error);
      Alert.alert('Error', 'Failed to search rides. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setStartLocation('');
    setEndLocation('');
    setRideDate(new Date());
    setRideTime(new Date());
    setDateSelected(false);
    setTimeSelected(false);
    setSearchResults([]);
  };

  const getLocationName = (location) => {
    if (typeof location === 'object' && location?.name) {
      return location.name;
    }
    return location || 'Unknown';
  };

  // Handle date picker change
  const onDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || rideDate;
    setShowDatePicker(Platform.OS === 'ios');
    setRideDate(currentDate);
    setDateSelected(true);
  };

  // Handle time picker change
  const onTimeChange = (event, selectedTime) => {
    const currentTime = selectedTime || rideTime;
    setShowTimePicker(Platform.OS === 'ios');
    setRideTime(currentTime);
    setTimeSelected(true);
  };

  const renderRideCard = ({ item }) => (
    <View style={styles.rideCard}>
      <View style={styles.rideHeader}>
        <Text style={styles.routeText}>
          {getLocationName(item.startLocation)} ➝ {getLocationName(item.endLocation)}
        </Text>
        <Text style={styles.priceText}>₹{item.price}</Text>
      </View>
      
      <View style={styles.rideDetails}>
        <Text style={styles.detailText}>
          📅 {item.rideDate ? new Date(item.rideDate).toDateString() : 'No date'}
        </Text>
        <Text style={styles.detailText}>
          🕐 {item.rideTime || 'No time specified'}
        </Text>
      </View>
      
      <View style={styles.rideDetails}>
        <Text style={styles.detailText}>
          👤 {item.availableSeats} seats available
        </Text>
        <Text style={styles.detailText}>
          🚗 {item.vehicleType || 'No vehicle info'}
        </Text>
      </View>

      {item.driver && (
        <View style={styles.driverInfo}>
          <Text style={styles.driverText}>
            Driver: {item.driver.name || 'Unknown'}
          </Text>
          {item.driver.phone && (
            <Text style={styles.driverPhone}>📞 {item.driver.phone}</Text>
          )}
        </View>
      )}

      <TouchableOpacity 
        style={styles.bookButton}
        onPress={() => navigation.navigate('BookRide', { rideId: item._id })}
      >
        <Text style={styles.bookButtonText}>Book Ride</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2e7d32" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Search Rides</Text>
        <TouchableOpacity onPress={clearSearch}>
          <Text style={styles.clearButton}>Clear</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Compact Search Bar */}
        <TouchableOpacity style={styles.compactSearchBar} onPress={() => setModalVisible(true)}>
          <View style={styles.searchBarContent}>
            <Text style={styles.searchBarText}>
              {startLocation && endLocation 
                ? `${startLocation} → ${endLocation}` 
                : 'Search for rides...'}
            </Text>
            <Text style={styles.searchIcon}>🔍</Text>
          </View>
          {(startLocation || endLocation || dateSelected || timeSelected) && (
            <Text style={styles.searchBarSubtext}>
              {dateSelected && `Date: ${rideDate.toDateString()}`}
              {timeSelected && ` • Time: ${rideTime.toTimeString().slice(0, 5)}`}
            </Text>
          )}
        </TouchableOpacity>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <View style={styles.resultsSection}>
            <Text style={styles.resultsTitle}>
              Found {searchResults.length} ride{searchResults.length !== 1 ? 's' : ''}
            </Text>
            <FlatList
              data={searchResults}
              keyExtractor={(item) => item._id}
              renderItem={renderRideCard}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}

        {searching && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2e7d32" />
            <Text style={styles.loadingText}>Searching for rides...</Text>
          </View>
        )}
      </ScrollView>

      {/* Search Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Find Your Ride</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.modalCloseButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* From Location */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>From</Text>
                <View style={styles.pickerContainer}>
                  <RNPickerSelect
                    onValueChange={(value) => setStartLocation(value)}
                    items={getLocationOptions()}
                    placeholder={{ label: "Select pickup location...", value: null }}
                    style={pickerSelectStyles}
                    value={startLocation}
                  />
                </View>
              </View>

              {/* To Location */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>To</Text>
                <View style={styles.pickerContainer}>
                  <RNPickerSelect
                    onValueChange={(value) => setEndLocation(value)}
                    items={getLocationOptions()}
                    placeholder={{ label: "Select destination...", value: null }}
                    style={pickerSelectStyles}
                    value={endLocation}
                  />
                </View>
              </View>

              {/* Date */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Date (Optional)</Text>
                <TouchableOpacity 
                  style={styles.dateTimeButton} 
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={[styles.dateTimeText, !dateSelected && styles.placeholderText]}>
                    {dateSelected ? rideDate.toDateString() : 'Select date'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Time */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Time (Optional)</Text>
                <TouchableOpacity 
                  style={styles.dateTimeButton} 
                  onPress={() => setShowTimePicker(true)}
                >
                  <Text style={[styles.dateTimeText, !timeSelected && styles.placeholderText]}>
                    {timeSelected ? rideTime.toTimeString().slice(0, 5) : 'Select time'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Action Buttons */}
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.clearModalButton} 
                  onPress={clearSearch}
                >
                  <Text style={styles.clearModalButtonText}>Clear</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.searchModalButton, searching && styles.disabledButton]}
                  onPress={handleSearch}
                  disabled={searching}
                >
                  <Text style={styles.searchModalButtonText}>
                    {searching ? 'Searching...' : 'Search Rides'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={rideDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* Time Picker */}
      {showTimePicker && (
        <DateTimePicker
          value={rideTime}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onTimeChange}
          is24Hour={true}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#2e7d32',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingTop: 10,
  },
  backButton: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  clearButton: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  searchCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
  },
  pickerContainer: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
  },
  textInput: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  searchButton: {
    backgroundColor: '#2e7d32',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 10,
    shadowColor: '#2e7d32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  resultsSection: {
    marginTop: 10,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  rideCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#2e7d32',
  },
  rideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  routeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  priceText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2e7d32',
  },
  rideDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  driverInfo: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    marginBottom: 15,
  },
  driverText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  driverPhone: {
    fontSize: 14,
    color: '#666',
  },
  bookButton: {
    backgroundColor: '#2e7d32',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  // Compact Search Bar Styles
  compactSearchBar: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#2e7d32',
  },
  searchBarContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  searchBarText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  searchIcon: {
    fontSize: 18,
    color: '#2e7d32',
  },
  searchBarSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalCloseButton: {
    fontSize: 20,
    color: '#666',
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 10,
  },
  clearModalButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#2e7d32',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  clearModalButtonText: {
    color: '#2e7d32',
    fontSize: 16,
    fontWeight: '600',
  },
  searchModalButton: {
    flex: 1,
    backgroundColor: '#2e7d32',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  searchModalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  dateTimeButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    justifyContent: 'center',
  },
  dateTimeText: {
    fontSize: 16,
    color: '#333',
  },
  placeholderText: {
    color: '#999',
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    fontSize: 16,
    paddingVertical: 12,
    paddingHorizontal: 15,
    color: '#333',
    paddingRight: 30,
  },
  inputAndroid: {
    fontSize: 16,
    paddingHorizontal: 15,
    paddingVertical: 12,
    color: '#333',
    paddingRight: 30,
  },
});

export default SearchScreen;
