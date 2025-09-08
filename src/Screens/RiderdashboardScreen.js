// RiderDashboardScreen.js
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
  ImageBackground,
  Platform,
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from 'axios';
import { useNavigation } from '@react-navigation/native';
import { BACKEND_URL } from '../utils/config';

const RiderDashboardScreen = () => {
  const navigation = useNavigation();
  
  // Search form states
  const [startLocation, setStartLocation] = useState('');
  const [endLocation, setEndLocation] = useState('');
  const [rideDate, setRideDate] = useState(new Date());
  const [passengers, setPassengers] = useState('1');
  
  // Date picker state
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Data states
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    fetchLocations();
    // Set today's date as default
    setRideDate(new Date());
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
      value: location.name,
    }));
  };

  const handleSearch = () => {
    // Format date for navigation
    const formattedDate = rideDate.toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Navigate to search screen with search parameters
    navigation.navigate('Search', {
      startLocation,
      endLocation,
      rideDate: formattedDate,
      passengers,
    });
  };

  const swapLocations = () => {
    const temp = startLocation;
    setStartLocation(endLocation);
    setEndLocation(temp);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header Section with Background */}
        <View style={styles.headerSection}>
          <View style={styles.headerOverlay}>
            <Text style={styles.headerTitle}>Your pick of rides at</Text>
            <Text style={styles.headerSubtitle}>low prices</Text>
            
            {/* Car Illustration Placeholder */}
            <View style={styles.carIllustration}>
              <Text style={styles.carEmoji}>🚗</Text>
              <Text style={styles.carEmoji}>🚙</Text>
            </View>
          </View>
        </View>

        {/* Search Form */}
        <View style={styles.searchForm}>
          {/* Location Inputs */}
          <View style={styles.locationContainer}>
            {/* From Location */}
            <View style={styles.locationInputContainer}>
              <View style={styles.locationDot} />
              <View style={styles.pickerWrapper}>
                <RNPickerSelect
                  onValueChange={(value) => setStartLocation(value)}
                  items={getLocationOptions()}
                  placeholder={{ label: "Pickup location", value: null }}
                  style={pickerSelectStyles}
                  value={startLocation}
                />
              </View>
            </View>

            {/* Swap Button */}
            <TouchableOpacity style={styles.swapButton} onPress={swapLocations}>
              <Text style={styles.swapIcon}>⇅</Text>
            </TouchableOpacity>

            {/* To Location */}
            <View style={styles.locationInputContainer}>
              <View style={[styles.locationDot, styles.destinationDot]} />
              <View style={styles.pickerWrapper}>
                <RNPickerSelect
                  onValueChange={(value) => setEndLocation(value)}
                  items={getLocationOptions()}
                  placeholder={{ label: "Destination", value: null }}
                  style={pickerSelectStyles}
                  value={endLocation}
                />
              </View>
            </View>
          </View>

          {/* Date and Passengers */}
          <View style={styles.detailsContainer}>
            {/* Date Input */}
            <TouchableOpacity 
              style={styles.dateContainer}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateIcon}>📅</Text>
              <Text style={styles.dateText}>
                {rideDate.toDateString()}
              </Text>
            </TouchableOpacity>

            {/* Passengers Input */}
            <View style={styles.passengersContainer}>
              <Text style={styles.passengersIcon}>👤</Text>
              <TextInput
                style={styles.passengersInput}
                value={passengers}
                onChangeText={setPassengers}
                keyboardType="numeric"
                maxLength={1}
              />
            </View>
          </View>

          {/* Date Picker */}
          {showDatePicker && (
            <DateTimePicker
              value={rideDate}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "calendar"}
              minimumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) {
                  setRideDate(selectedDate);
                }
              }}
            />
          )}

          {/* Search Button */}
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Search */}
        {/* <View style={styles.recentSearchContainer}>
          <TouchableOpacity style={styles.recentSearchItem}>
            <View style={styles.recentSearchInfo}>
              <Text style={styles.recentSearchRoute}>
                Mahbubnagar, Telangana → Shamshabad, Telangana
              </Text>
              <Text style={styles.recentSearchDate}>Today</Text>
            </View>
            <Text style={styles.recentSearchArrow}>→</Text>
          </TouchableOpacity>
        </View> */}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollView: {
    flex: 1,
  },
  headerSection: {
    height: 250,
    backgroundColor: '#f8f9fa',
    position: 'relative',
  },
  headerOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 30,
  },
  carIllustration: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: 20,
  },
  carEmoji: {
    fontSize: 40,
  },
  searchForm: {
    backgroundColor: '#ffffff',
    margin: 20,
    borderRadius: 16,
    padding: 20,
    marginTop: -50,
    zIndex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
  },
  locationContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  locationInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    marginBottom: 15,
    paddingHorizontal: 15,
    minHeight: 50,
  },
  locationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4CAF50',
    marginRight: 15,
  },
  destinationDot: {
    backgroundColor: '#FF5722',
  },
  pickerWrapper: {
    flex: 1,
  },
  swapButton: {
    position: 'absolute',
    right: 15,
    top: '50%',
    transform: [{ translateY: -15 }],
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2e7d32',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  swapIcon: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  detailsContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  dateContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 15,
    marginRight: 10,
  },
  dateIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  dateText: {
    color: '#333',
    fontSize: 16,
    flex: 1,
  },
  passengersContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 15,
    width: 80,
  },
  passengersIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  passengersInput: {
    color: '#333',
    fontSize: 16,
    flex: 1,
    textAlign: 'center',
  },
  searchButton: {
    backgroundColor: '#2e7d32',
    borderRadius: 12,
    paddingVertical: 16,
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
  recentSearchContainer: {
    marginHorizontal: 20,
    marginTop: 10,
  },
  recentSearchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  recentSearchInfo: {
    flex: 1,
  },
  recentSearchRoute: {
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  recentSearchDate: {
    color: '#666',
    fontSize: 12,
  },
  recentSearchArrow: {
    color: '#2e7d32',
    fontSize: 18,
    marginLeft: 10,
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    fontSize: 16,
    paddingVertical: 8,
    color: '#333',
    flex: 1,
  },
  inputAndroid: {
    fontSize: 16,
    paddingVertical: 8,
    color: '#333',
    flex: 1,
  },
  placeholder: {
    color: '#666',
  },
});

export default RiderDashboardScreen;
