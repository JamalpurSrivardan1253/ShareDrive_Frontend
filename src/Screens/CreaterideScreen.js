import React, { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, SafeAreaView, StatusBar, Platform } from "react-native";
import RNPickerSelect from 'react-native-picker-select';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from "axios";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { BACKEND_URL } from '../utils/config';

const CreateRideScreen = () => {
  const navigation = useNavigation();
  
  // Form states
  const [startLocation, setStartLocation] = useState("");
  const [endLocation, setEndLocation] = useState("");
  const [intermediateStops, setIntermediateStops] = useState([]);
  const [rideDate, setRideDate] = useState(new Date());
  const [rideTime, setRideTime] = useState(new Date());
  const [availableSeats, setAvailableSeats] = useState("");
  const [price, setPrice] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  
  // Date/Time picker states
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  
  // Location data from backend
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch locations on component mount
  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BACKEND_URL}/api/locations/`);
      console.log("Fetched locations:", response.data);
      setLocations(response.data);
    } catch (error) {
      console.error("Error fetching locations:", error);
      Alert.alert("Error", "Failed to fetch locations");
    } finally {
      setLoading(false);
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

  // 🚗 Function to create ride
  const handleCreateRide = async () => {
    if (!startLocation || !endLocation || !rideDate || !rideTime || !availableSeats || !price || !vehicleType || !vehicleNumber) {
      Alert.alert("Error", "Please fill all required fields.");
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert("Error", "Please login first");
        return;
      }

      // Format date and time for backend
      const formattedDate = rideDate.toISOString().split('T')[0]; // YYYY-MM-DD
      const formattedTime = rideTime.toTimeString().split(' ')[0].substring(0, 5); // HH:MM

      const response = await axios.post(`${BACKEND_URL}/api/rides/`, {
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

      Alert.alert("Success", "Ride created successfully!", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
      console.log(response.data);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", error.response?.data?.msg || "Failed to create ride.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Create New Ride</Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.form}>
          
          {/* Start Location Dropdown */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>From Location *</Text>
            <View style={styles.pickerContainer}>
              <RNPickerSelect
                onValueChange={(value) => setStartLocation(value)}
                items={getLocationOptions()}
                placeholder={{ label: "Select start location...", value: null }}
                style={pickerSelectStyles}
                value={startLocation}
              />
            </View>
          </View>

          {/* End Location Dropdown */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>To Location *</Text>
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

          {/* Intermediate Stops Dropdown */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Intermediate Stops (Optional)</Text>
            <View style={styles.pickerContainer}>
              <RNPickerSelect
                onValueChange={(value) => setIntermediateStops(prev => [...prev, value])}
                items={getLocationOptions()}
                placeholder={{ label: "Add intermediate stop...", value: null }}
                style={pickerSelectStyles}
              />
            </View>
            {intermediateStops.length > 0 && (
              <View style={styles.selectedStops}>
                {intermediateStops.map((stopId, index) => {
                  const location = locations.find(loc => loc._id === stopId);
                  return (
                    <View key={index} style={styles.stopChip}>
                      <Text style={styles.stopText}>{location?.name}</Text>
                      <TouchableOpacity 
                        onPress={() => setIntermediateStops(prev => prev.filter((_, i) => i !== index))}
                      >
                        <Text style={styles.removeStop}> ✕</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Date and Time */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Ride Date *</Text>
            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              style={styles.dateButton}
            >
              <Text style={styles.dateText}>
                {rideDate.toDateString()}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Ride Time *</Text>
            <TouchableOpacity
              onPress={() => setShowTimePicker(true)}
              style={styles.dateButton}
            >
              <Text style={styles.dateText}>
                {rideTime.toTimeString().split(' ')[0].substring(0, 5)}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Date Picker */}
          {showDatePicker && (
            <DateTimePicker
  value={rideDate}
  mode="date"
  display={Platform.OS === "ios" ? "spinner" : "calendar"} // <-- fix
  minimumDate={new Date()}
  onChange={(event, selectedDate) => {
    if (!event || event.type === 'dismissed') {
      setShowDatePicker(false);
      return;
    }
    setShowDatePicker(false);
    if (selectedDate) setRideDate(selectedDate);
  }}
/>

          )}

          {/* Time Picker */}
          {showTimePicker && (
            <DateTimePicker
  value={rideTime}
  mode="time"
  display={Platform.OS === "ios" ? "spinner" : "clock"} // <-- fix
  onChange={(event, selectedTime) => {
    if (!event || event.type === 'dismissed') {
      setShowTimePicker(false);
      return;
    }
    setShowTimePicker(false);
    if (selectedTime) setRideTime(selectedTime);
  }}
/>

          )}

          {/* Seats and Price */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Available Seats *</Text>
            <TextInput
              style={styles.input}
              placeholder="Number of seats"
              value={availableSeats}
              onChangeText={setAvailableSeats}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Price per Seat (₹) *</Text>
            <TextInput
              style={styles.input}
              placeholder="Price in rupees"
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
            />
          </View>

          {/* Vehicle Type Dropdown */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Vehicle Type *</Text>
            <View style={styles.pickerContainer}>
              <RNPickerSelect
                onValueChange={(value) => setVehicleType(value)}
                items={vehicleTypeOptions}
                placeholder={{ label: "Select vehicle type...", value: null }}
                style={pickerSelectStyles}
                value={vehicleType}
              />
            </View>
          </View>

          {/* Vehicle Number */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Vehicle Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., MH12AB1234"
              value={vehicleNumber}
              onChangeText={setVehicleNumber}
              autoCapitalize="characters"
            />
          </View>

          {/* Create Button */}
          <TouchableOpacity 
            style={[styles.createButton, loading && styles.disabledButton]} 
            onPress={handleCreateRide}
            disabled={loading}
          >
            <Text style={styles.createButtonText}>
              {loading ? "Creating..." : "Create Ride"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
    marginRight: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  scrollView: {
    flex: 1,
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  helpText: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
    fontStyle: 'italic',
  },
  pickerContainer: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
  },
  selectedStops: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  stopChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
  },
  stopText: {
    color: '#2e7d32',
    fontSize: 14,
  },
  removeStop: {
    color: '#2e7d32',
    fontSize: 16,
    fontWeight: 'bold',
  },
  createButton: {
    backgroundColor: '#2e7d32',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 20,
    shadowColor: '#2e7d32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  dateButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    alignItems: 'center',
  },
  dateText: {
    fontSize: 16,
    color: '#333',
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

export default CreateRideScreen;
