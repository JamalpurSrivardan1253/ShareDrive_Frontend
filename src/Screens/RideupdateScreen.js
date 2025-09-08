import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
  TextInput,
  Platform,
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BACKEND_URL } from '../utils/config';

const RideUpdateScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { ride } = route.params || {};

  // Check if ride data exists
  if (!ride) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>No ride data found</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>← Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Form states - handle both object and string formats for locations
  const [startLocation, setStartLocation] = useState(
    typeof ride.startLocation === 'object' ? ride.startLocation._id : ride.startLocation
  );
  const [endLocation, setEndLocation] = useState(
    typeof ride.endLocation === 'object' ? ride.endLocation._id : ride.endLocation
  );
  const [intermediateStops, setIntermediateStops] = useState(ride.intermediateStops || []);
  const [rideDate, setRideDate] = useState(ride.rideDate ? new Date(ride.rideDate) : new Date());
  const [rideTime, setRideTime] = useState(ride.rideTime ? new Date(`2000-01-01T${ride.rideTime}:00`) : new Date());
  const [availableSeats, setAvailableSeats] = useState(ride.availableSeats?.toString() || '');
  const [price, setPrice] = useState(ride.price?.toString() || '');
  const [vehicleType, setVehicleType] = useState(ride.vehicleType);
  const [vehicleNumber, setVehicleNumber] = useState(ride.vehicleNumber);

  // Location data from backend
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Fetch locations on component mount
  useEffect(() => {
    fetchLocations();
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
      value: location._id,
    }));
  };

  // Vehicle type options
  const vehicleTypeOptions = [
    { label: 'Car', value: 'Car' },
    { label: 'SUV', value: 'SUV' },
    { label: 'Hatchback', value: 'Hatchback' },
    { label: 'Sedan', value: 'Sedan' },
    { label: 'Bike', value: 'Bike' },
    { label: 'Auto', value: 'Auto' },
  ];

  // Handle ride update
  const handleUpdateRide = async () => {
    if (!startLocation || !endLocation || !rideDate || !rideTime || !availableSeats || !price || !vehicleType || !vehicleNumber) {
      Alert.alert('Error', 'Please fill all required fields.');
      return;
    }

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Error', 'Please login first');
        return;
      }

      // Format date and time for backend
      const formattedDate = rideDate.toISOString().split('T')[0]; // YYYY-MM-DD
      const formattedTime = rideTime.toTimeString().slice(0, 5); // HH:MM

      const response = await axios.put(`${BACKEND_URL}/api/rides/${ride._id}`, {
        startLocation,
        endLocation,
        intermediateStops,
        rideDate: formattedDate,
        rideTime: formattedTime,
        availableSeats: Number(availableSeats),
        price: Number(price),
        vehicleType,
        vehicleNumber
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      Alert.alert('Success', 'Ride updated successfully!', [
        { text: 'OK', onPress: () => {
          setIsEditing(false);
          navigation.goBack();
        }}
      ]);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error.response?.data?.msg || 'Failed to update ride.');
    } finally {
      setLoading(false);
    }
  };

  // Handle ride deletion
  const handleDeleteRide = () => {
    Alert.alert(
      'Delete Ride',
      'Are you sure you want to delete this ride? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: confirmDeleteRide }
      ]
    );
  };

  const confirmDeleteRide = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Error', 'Please login first');
        return;
      }

      await axios.delete(`${BACKEND_URL}/api/rides/${ride._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      Alert.alert('Success', 'Ride deleted successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', error.response?.data?.msg || 'Failed to delete ride.');
    } finally {
      setLoading(false);
    }
  };

  const getLocationName = (locationId) => {
    // Handle both object and string formats
    if (typeof locationId === 'object' && locationId?.name) {
      return locationId.name;
    }
    
    const location = locations.find(loc => loc._id === locationId);
    return location ? location.name : (locationId || 'Unknown Location');
  };

  // Handle date picker change
  const onDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || rideDate;
    setShowDatePicker(Platform.OS === 'ios');
    setRideDate(currentDate);
  };

  // Handle time picker change
  const onTimeChange = (event, selectedTime) => {
    const currentTime = selectedTime || rideTime;
    setShowTimePicker(Platform.OS === 'ios');
    setRideTime(currentTime);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Ride Details</Text>
        <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
          <Text style={styles.editButton}>{isEditing ? 'Cancel' : 'Edit'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          
          {/* Ride Info Card */}
          <View style={styles.infoCard}>
            <Text style={styles.cardTitle}>Ride Information</Text>
            
            {/* From Location */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>From:</Text>
              {isEditing ? (
                <View style={styles.pickerContainer}>
                  <RNPickerSelect
                    onValueChange={(value) => setStartLocation(value)}
                    items={getLocationOptions()}
                    placeholder={{ label: "Select start location...", value: null }}
                    style={pickerSelectStyles}
                    value={startLocation}
                  />
                </View>
              ) : (
                <Text style={styles.value}>
                  {typeof ride.startLocation === 'object' ? ride.startLocation.name : getLocationName(startLocation)}
                </Text>
              )}
            </View>

            {/* To Location */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>To:</Text>
              {isEditing ? (
                <View style={styles.pickerContainer}>
                  <RNPickerSelect
                    onValueChange={(value) => setEndLocation(value)}
                    items={getLocationOptions()}
                    placeholder={{ label: "Select destination...", value: null }}
                    style={pickerSelectStyles}
                    value={endLocation}
                  />
                </View>
              ) : (
                <Text style={styles.value}>
                  {typeof ride.endLocation === 'object' ? ride.endLocation.name : getLocationName(endLocation)}
                </Text>
              )}
            </View>

            {/* Date */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>Date:</Text>
              {isEditing ? (
                <TouchableOpacity 
                  style={styles.dateTimeButton} 
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={styles.dateTimeText}>
                    {rideDate.toDateString()}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.value}>
                  {ride.rideDate ? new Date(ride.rideDate).toDateString() : 'No date specified'}
                </Text>
              )}
            </View>

            {/* Time */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>Time:</Text>
              {isEditing ? (
                <TouchableOpacity 
                  style={styles.dateTimeButton} 
                  onPress={() => setShowTimePicker(true)}
                >
                  <Text style={styles.dateTimeText}>
                    {rideTime.toTimeString().slice(0, 5)}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.value}>{ride.rideTime}</Text>
              )}
            </View>

            {/* Seats */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>Available Seats:</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  placeholder="Number of seats"
                  value={availableSeats}
                  onChangeText={setAvailableSeats}
                  keyboardType="numeric"
                />
              ) : (
                <Text style={styles.value}>{availableSeats}</Text>
              )}
            </View>

            {/* Price */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>Price per Seat:</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  placeholder="Price in rupees"
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="numeric"
                />
              ) : (
                <Text style={styles.value}>₹{price}</Text>
              )}
            </View>

            {/* Vehicle Type */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>Vehicle Type:</Text>
              {isEditing ? (
                <View style={styles.pickerContainer}>
                  <RNPickerSelect
                    onValueChange={(value) => setVehicleType(value)}
                    items={vehicleTypeOptions}
                    placeholder={{ label: "Select vehicle type...", value: null }}
                    style={pickerSelectStyles}
                    value={vehicleType}
                  />
                </View>
              ) : (
                <Text style={styles.value}>{vehicleType}</Text>
              )}
            </View>

            {/* Vehicle Number */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>Vehicle Number:</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  placeholder="Vehicle number"
                  value={vehicleNumber}
                  onChangeText={setVehicleNumber}
                  autoCapitalize="characters"
                />
              ) : (
                <Text style={styles.value}>{vehicleNumber}</Text>
              )}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionContainer}>
            {isEditing ? (
              <TouchableOpacity 
                style={[styles.updateButton, loading && styles.disabledButton]} 
                onPress={handleUpdateRide}
                disabled={loading}
              >
                <Text style={styles.updateButtonText}>
                  {loading ? 'Updating...' : 'Update Ride'}
                </Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity 
                  style={styles.editRideButton} 
                  onPress={() => setIsEditing(true)}
                >
                  <Text style={styles.editRideButtonText}>✏️ Edit Ride</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.deleteButton, loading && styles.disabledButton]} 
                  onPress={handleDeleteRide}
                  disabled={loading}
                >
                  <Text style={styles.deleteButtonText}>
                    {loading ? 'Deleting...' : '🗑️ Delete Ride'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </ScrollView>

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
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    fontSize: 16,
    color: '#2e7d32',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  editButton: {
    fontSize: 16,
    color: '#2e7d32',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    minHeight: 40,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    flex: 1,
  },
  value: {
    fontSize: 16,
    color: '#333',
    flex: 2,
    textAlign: 'right',
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    color: '#333',
    flex: 2,
  },
  pickerContainer: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    flex: 2,
  },
  actionContainer: {
    gap: 15,
  },
  updateButton: {
    backgroundColor: '#2e7d32',
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#2e7d32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  updateButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  editRideButton: {
    backgroundColor: '#fff',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#2e7d32',
  },
  editRideButtonText: {
    color: '#2e7d32',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  deleteButton: {
    backgroundColor: '#dc3545',
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: '#dc3545',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  dateTimeButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flex: 2,
  },
  dateTimeText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'right',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    fontSize: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    color: '#333',
    paddingRight: 30,
  },
  inputAndroid: {
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#333',
    paddingRight: 30,
  },
});

export default RideUpdateScreen;
