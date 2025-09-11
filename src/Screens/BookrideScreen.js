import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  TextInput,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { BACKEND_URL } from '../utils/config';

const BookrideScreen = ({ route, navigation }) => {
  const { rideId } = route.params;
  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [showSeatModal, setShowSeatModal] = useState(false);
  const [selectedSeats, setSelectedSeats] = useState('1');
  const [hasExistingBooking, setHasExistingBooking] = useState(false);
  const [existingBooking, setExistingBooking] = useState(null);

  useEffect(() => {
    fetchRideDetails();
    checkExistingBooking();
  }, []);

  const fetchRideDetails = async () => {
    try {
      setLoading(true);
      setError('');
      
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        navigation.navigate('Login');
        return;
      }

      const response = await axios.get(`${BACKEND_URL}/api/rides/${rideId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('Ride data received:', response.data);
      console.log('Date value:', response.data.date);
      console.log('Time value:', response.data.time);
      setRide(response.data);
    } catch (error) {
      console.error('Error fetching ride details:', error);
      setError('Failed to load ride details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const checkExistingBooking = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No token found, skipping booking check');
        return;
      }

      console.log('Checking existing bookings for ride:', rideId);
      const response = await axios.get(`${BACKEND_URL}/api/bookings/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('User bookings response:', response.data);

      // Check if user has already booked this ride
      const existingRideBooking = response.data.find(booking => {
        const bookingRideId = booking.ride._id || booking.ride;
        console.log('Comparing booking ride ID:', bookingRideId, 'with current ride ID:', rideId);
        return bookingRideId === rideId;
      });

      if (existingRideBooking) {
        console.log('Found existing booking:', existingRideBooking);
        setHasExistingBooking(true);
        setExistingBooking(existingRideBooking);
      } else {
        console.log('No existing booking found for this ride');
      }
    } catch (error) {
      console.error('Error checking existing bookings:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      // Don't show error for this, as it's not critical
    }
  };

  const handleBookRide = async (seatsToBook) => {
    try {
      setBooking(true);
      setShowSeatModal(false);
      
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        navigation.navigate('Login');
        return;
      }

      // Add seats parameter to the booking request
      const bookingData = {
        rideId: ride._id,
        seats: parseInt(seatsToBook)
      };

      console.log('Booking data:', bookingData);
      console.log('Booking URL:', `${BACKEND_URL}/api/bookings/`);

      const response = await axios.post(`${BACKEND_URL}/api/bookings/`, bookingData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      Alert.alert(
        'Booking Request Sent!',
        `Your booking request for ${seatsToBook} seat${seatsToBook > 1 ? 's' : ''} has been sent to the driver. The driver will accept or reject your request.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('Maintabs'),
          }
        ]
      );
    } catch (error) {
      console.error('Error booking ride:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      
      let errorMessage = 'Failed to book the ride. Please try again.';
      
      if (error.response?.data?.msg) {
        errorMessage = error.response.data.msg;
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.status === 400) {
        errorMessage = 'Invalid booking request. Please check the ride details.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Session expired. Please login again.';
        navigation.navigate('Login');
        return;
      } else if (error.response?.status === 404) {
        errorMessage = 'Ride not found. It may have been cancelled.';
      } else if (error.response?.status === 409) {
        errorMessage = 'This ride is already fully booked.';
      }
      
      Alert.alert('Booking Failed', errorMessage);
    } finally {
      setBooking(false);
    }
  };

  const handleBookPress = () => {
    if (hasExistingBooking) {
      Alert.alert(
        'Already Booked', 
        `You have already booked this ride${existingBooking?.seats ? ` for ${existingBooking.seats} seat${existingBooking.seats > 1 ? 's' : ''}` : ''}. Status: ${existingBooking?.status || 'Pending'}`
      );
      return;
    }
    
    if (ride.availableSeats === 0) {
      Alert.alert('Ride Full', 'This ride has no available seats.');
      return;
    }
    setShowSeatModal(true);
  };

  const confirmBooking = () => {
    const seats = parseInt(selectedSeats);
    
    if (!seats || seats < 1) {
      Alert.alert('Invalid Selection', 'Please select at least 1 seat.');
      return;
    }
    
    if (seats > ride.availableSeats) {
      Alert.alert('Not Enough Seats', `Only ${ride.availableSeats} seats are available.`);
      return;
    }
    
    const totalPrice = seats * ride.price;
    
    Alert.alert(
      'Confirm Booking',
      `Book ${seats} seat${seats > 1 ? 's' : ''} for ₹${totalPrice}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => handleBookRide(seats) }
      ]
    );
  };

  const handleCallDriver = () => {
    if (ride?.driver?.phone) {
      const phoneNumber = `tel:${ride.driver.phone}`;
      Linking.openURL(phoneNumber);
    }
  };

  const formatDate = (dateString) => {
    try {
      console.log('Attempting to format date:', dateString, 'Type:', typeof dateString);
      
      if (!dateString) {
        return 'Date not available';
      }
      
      let date;
      
      // Handle YYYY-MM-DD format (which is what the backend uses)
      if (typeof dateString === 'string') {
        // This should work for YYYY-MM-DD format
        date = new Date(dateString);
        
        // If it's still invalid, try other formats
        if (isNaN(date.getTime())) {
          // Try DD/MM/YYYY format
          const parts = dateString.split('/');
          if (parts.length === 3) {
            date = new Date(parts[2], parts[1] - 1, parts[0]);
          }
          
          // Try DD-MM-YYYY format
          if (isNaN(date.getTime()) && dateString.includes('-')) {
            const dashParts = dateString.split('-');
            if (dashParts.length === 3 && dashParts[2].length === 4) {
              // DD-MM-YYYY format
              date = new Date(dashParts[2], dashParts[1] - 1, dashParts[0]);
            }
          }
        }
      } else if (dateString instanceof Date) {
        date = dateString;
      }
      
      console.log('Parsed date object:', date, 'Valid:', !isNaN(date?.getTime()));
      
      if (!date || isNaN(date.getTime())) {
        console.log('Date parsing failed, returning original string');
        return String(dateString);
      }
      
      const formatted = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      
      console.log('Formatted date:', formatted);
      return formatted;
    } catch (error) {
      console.error('Error formatting date:', error, 'Original value:', dateString);
      return String(dateString || 'Date not available');
    }
  };

  const formatTime = (timeString) => {
    try {
      console.log('Attempting to format time:', timeString, 'Type:', typeof timeString);
      
      if (!timeString) {
        return 'Time not available';
      }
      
      let time;
      
      // Handle HH:MM format (which is what the backend uses)
      if (typeof timeString === 'string' && timeString.includes(':')) {
        const timeParts = timeString.split(':');
        if (timeParts.length >= 2) {
          const hours = parseInt(timeParts[0]);
          const minutes = parseInt(timeParts[1]);
          
          // Validate hours and minutes
          if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
            // Create a date object for today with the specified time
            time = new Date();
            time.setHours(hours, minutes, 0, 0);
          }
        }
      } 
      // Handle other formats
      else if (typeof timeString === 'string') {
        time = new Date(timeString);
      } else if (timeString instanceof Date) {
        time = timeString;
      }
      
      console.log('Parsed time object:', time, 'Valid:', !isNaN(time?.getTime()));
      
      if (!time || isNaN(time.getTime())) {
        console.log('Time parsing failed, returning original string');
        return String(timeString);
      }
      
      const formatted = time.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      
      console.log('Formatted time:', formatted);
      return formatted;
    } catch (error) {
      console.error('Error formatting time:', error, 'Original value:', timeString);
      return String(timeString || 'Time not available');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ride Details</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2e7d32" />
          <Text style={styles.loadingText}>Loading ride details...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ride Details</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchRideDetails}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!ride) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ride Details</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Ride not found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ride Details</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Route Information */}
        <View style={styles.routeCard}>
          <Text style={styles.routeTitle}>Route</Text>
          <View style={styles.routeInfo}>
            <View style={styles.locationRow}>
              <View style={styles.locationDot} />
              <View style={styles.locationDetails}>
                <Text style={styles.locationLabel}>From</Text>
                <Text style={styles.locationText}>
                  {typeof ride.startLocation === 'object' 
                    ? ride.startLocation.name 
                    : ride.startLocation}
                </Text>
              </View>
            </View>
            
            {ride.intermediateStops && ride.intermediateStops.length > 0 && (
              <View style={styles.stopsContainer}>
                {ride.intermediateStops.map((stop, index) => (
                  <View key={index} style={styles.locationRow}>
                    <View style={[styles.locationDot, styles.stopDot]} />
                    <View style={styles.locationDetails}>
                      <Text style={styles.locationLabel}>Stop {index + 1}</Text>
                      <Text style={styles.locationText}>
                        {typeof stop === 'object' ? stop.name : stop}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
            
            <View style={styles.locationRow}>
              <View style={[styles.locationDot, styles.destinationDot]} />
              <View style={styles.locationDetails}>
                <Text style={styles.locationLabel}>To</Text>
                <Text style={styles.locationText}>
                  {typeof ride.endLocation === 'object' 
                    ? ride.endLocation.name 
                    : ride.endLocation}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Date & Time */}
        <View style={styles.detailCard}>
          <Text style={styles.cardTitle}>Date & Time</Text>
          <View style={styles.dateTimeContainer}>
            <View style={styles.dateTimeItem}>
              <Text style={styles.dateTimeLabel}>📅 Date</Text>
              <Text style={styles.dateTimeValue}>{formatDate(ride.rideDate)}</Text>
            </View>
            <View style={styles.dateTimeItem}>
              <Text style={styles.dateTimeLabel}>⏰ Time</Text>
              <Text style={styles.dateTimeValue}>{formatTime(ride.rideTime)}</Text>
            </View>
          </View>
        </View>

        {/* Driver Information */}
        <View style={styles.detailCard}>
          <Text style={styles.cardTitle}>Driver Information</Text>
          <View style={styles.driverInfo}>
            <View style={styles.driverHeader}>
              <Text style={styles.driverName}>{ride.driver.name}</Text>
              {ride.driver.phone && (
                <TouchableOpacity 
                  style={styles.callButton}
                  onPress={handleCallDriver}
                >
                  <Text style={styles.callButtonText}>📞 Call</Text>
                </TouchableOpacity>
              )}
            </View>
            {ride.driver.email && (
              <Text style={styles.driverContact}>✉️ {ride.driver.email}</Text>
            )}
            {ride.driver.phone && (
              <Text style={styles.driverContact}>📱 {ride.driver.phone}</Text>
            )}
          </View>
        </View>

        {/* Vehicle Information */}
        {(ride.vehicleInfo || ride.vehicleModel || ride.vehicleNumber) && (
          <View style={styles.detailCard}>
            <Text style={styles.cardTitle}>Vehicle Information</Text>
            <View style={styles.vehicleInfo}>
              {ride.vehicleModel && (
                <Text style={styles.vehicleDetail}>🚗 {ride.vehicleModel}</Text>
              )}
              {ride.vehicleNumber && (
                <Text style={styles.vehicleDetail}>🔢 {ride.vehicleNumber}</Text>
              )}
              {ride.vehicleInfo && (
                <Text style={styles.vehicleDetail}>ℹ️ {ride.vehicleInfo}</Text>
              )}
            </View>
          </View>
        )}

        {/* Ride Details */}
        <View style={styles.detailCard}>
          <Text style={styles.cardTitle}>Ride Details</Text>
          <View style={styles.rideDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>💰 Price</Text>
              <Text style={styles.priceText}>₹{ride.price}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>👥 Available Seats</Text>
              <Text style={styles.detailValue}>{ride.availableSeats}</Text>
            </View>
            {ride.distance && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>📏 Distance</Text>
                <Text style={styles.detailValue}>{ride.distance} km</Text>
              </View>
            )}
            {ride.duration && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>⏱️ Duration</Text>
                <Text style={styles.detailValue}>{ride.duration}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Additional Notes */}
        {ride.notes && (
          <View style={styles.detailCard}>
            <Text style={styles.cardTitle}>Additional Notes</Text>
            <Text style={styles.notesText}>{ride.notes}</Text>
          </View>
        )}
      </ScrollView>

      {/* Book Ride Button */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.bookButton, (booking || ride.availableSeats === 0 || hasExistingBooking) && styles.disabledButton]}
          onPress={handleBookPress}
          disabled={booking || ride.availableSeats === 0 || hasExistingBooking}
        >
          {booking ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.bookButtonText}>
              {hasExistingBooking 
                ? `Already Booked - ${existingBooking?.status || 'Pending'}`
                : ride.availableSeats === 0 
                  ? 'Ride Full' 
                  : `Book Ride - ₹${ride.price}/seat`
              }
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Seat Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showSeatModal}
        onRequestClose={() => setShowSeatModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Seats</Text>
              <TouchableOpacity onPress={() => setShowSeatModal(false)}>
                <Text style={styles.modalCloseButton}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <Text style={styles.modalSubtitle}>
                Available Seats: {ride?.availableSeats || 0}
              </Text>
              <Text style={styles.modalSubtitle}>
                Price per Seat: ₹{ride?.price || 0}
              </Text>
              
              <View style={styles.seatInputContainer}>
                <Text style={styles.seatInputLabel}>Number of Seats:</Text>
                <TextInput
                  style={styles.seatInput}
                  value={selectedSeats}
                  onChangeText={(text) => {
                    // Only allow numbers and limit to available seats
                    const numericText = text.replace(/[^0-9]/g, '');
                    if (numericText === '' || (parseInt(numericText) <= ride.availableSeats && parseInt(numericText) <= 10)) {
                      setSelectedSeats(numericText);
                    }
                  }}
                  keyboardType="numeric"
                  maxLength={2}
                  placeholder="1"
                />
              </View>
              
              {selectedSeats && parseInt(selectedSeats) > 0 && (
                <View style={styles.pricePreview}>
                  <Text style={styles.pricePreviewText}>
                    Total: {selectedSeats} seat{parseInt(selectedSeats) > 1 ? 's' : ''} × ₹{ride?.price || 0} = ₹{parseInt(selectedSeats) * (ride?.price || 0)}
                  </Text>
                </View>
              )}
              
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={() => setShowSeatModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.confirmButton, (!selectedSeats || selectedSeats === '0') && styles.disabledButton]}
                  onPress={confirmBooking}
                  disabled={!selectedSeats || selectedSeats === '0'}
                >
                  <Text style={styles.confirmButtonText}>Book Now</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#2e7d32',
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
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
  placeholder: {
    width: 50,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  routeCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  routeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  routeInfo: {
    paddingLeft: 10,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#2e7d32',
    marginTop: 4,
    marginRight: 15,
  },
  stopDot: {
    backgroundColor: '#ff9800',
  },
  destinationDot: {
    backgroundColor: '#f44336',
  },
  locationDetails: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    marginBottom: 2,
  },
  locationText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  stopsContainer: {
    marginLeft: 27,
    borderLeftWidth: 2,
    borderLeftColor: '#e0e0e0',
    paddingLeft: 15,
    marginBottom: 8,
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  dateTimeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateTimeItem: {
    flex: 1,
  },
  dateTimeLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  dateTimeValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  driverInfo: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
  },
  driverHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  driverName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  callButton: {
    backgroundColor: '#2e7d32',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  callButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  driverContact: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  vehicleInfo: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
  },
  vehicleDetail: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
  },
  rideDetails: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 16,
    color: '#666',
  },
  detailValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
  priceText: {
    fontSize: 20,
    color: '#2e7d32',
    fontWeight: 'bold',
  },
  notesText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
  },
  footer: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  bookButton: {
    backgroundColor: '#2e7d32',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#d32f2f',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#2e7d32',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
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
    width: '85%',
    maxWidth: 400,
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  modalCloseButton: {
    fontSize: 24,
    color: '#666',
    fontWeight: 'bold',
  },
  modalBody: {
    padding: 20,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  seatInputContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  seatInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  seatInput: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 18,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  pricePreview: {
    backgroundColor: '#e8f5e8',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  pricePreviewText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2e7d32',
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#2e7d32',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#2e7d32',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#2e7d32',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BookrideScreen;
