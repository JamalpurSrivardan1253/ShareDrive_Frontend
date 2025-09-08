import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BACKEND_URL } from '../utils/config';

const BookingScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { rideId, ride } = route.params || {};

  const [bookings, setBookings] = useState([]);
  const [rideDetails, setRideDetails] = useState(ride || null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (rideId) {
      fetchRideBookings();
    } else {
      Alert.alert('Error', 'No ride selected', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    }
  }, [rideId]);

  const fetchRideBookings = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) setLoading(true);
      
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Error', 'Please login first');
        return;
      }

      console.log('Fetching bookings for rideId:', rideId);
      console.log('Using URL:', `${BACKEND_URL}/api/bookings/ride/${rideId}`);
      
      const response = await axios.get(`${BACKEND_URL}/api/bookings/ride/${rideId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log('Bookings response:', response.data);
      console.log('Bookings array:', response.data.bookings);
      
      setRideDetails(response.data.ride);
      setBookings(response.data.bookings || []);
      
      // Log booking IDs for debugging
      if (response.data.bookings && response.data.bookings.length > 0) {
        response.data.bookings.forEach((booking, index) => {
          console.log(`Booking ${index + 1} ID:`, booking._id);
        });
      }
    } catch (error) {
      console.error('Error fetching ride bookings:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      Alert.alert('Error', error.response?.data?.msg || 'Failed to fetch bookings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchRideBookings(true);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'confirmed':
        return '#4caf50';
      case 'pending':
        return '#ff9800';
      case 'rejected':
      case 'cancelled':
        return '#f44336';
      case 'completed':
        return '#2196f3';
      default:
        return '#757575';
    }
  };

  const getStatusText = (status) => {
    return status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown';
  };

  const updateBookingStatus = async (bookingId, status) => {
    try {
      console.log('Starting updateBookingStatus with:', { bookingId, status });
      
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No token found');
        Alert.alert('Error', 'Please login first');
        return;
      }

      console.log('Token found, updating booking:', bookingId, 'to status:', status);
      
      // Use the correct endpoint from your backend
      const response = await axios.put(`${BACKEND_URL}/api/bookings/${bookingId}/status`, 
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      console.log('Update response:', response.data);
      Alert.alert('Success', `Booking ${status} successfully!`);
      await fetchRideBookings(); // Refresh the list
    } catch (error) {
      console.error('Error updating booking status:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error message:', error.message);
      Alert.alert('Error', error.response?.data?.msg || error.message || 'Failed to update booking status');
    }
  };

  const handleApprove = (bookingId) => {
    Alert.alert(
      'Confirm Booking',
      'Are you sure you want to confirm this booking?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          onPress: () => updateBookingStatus(bookingId, 'confirmed') 
        }
      ]
    );
  };

  const handleReject = (bookingId) => {
    Alert.alert(
      'Reject Booking',
      'Are you sure you want to reject this booking?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reject', 
          style: 'destructive', 
          onPress: () => updateBookingStatus(bookingId, 'rejected') 
        }
      ]
    );
  };

  const renderBooking = ({ item }) => (
    <View style={styles.bookingCard}>
      <View style={styles.bookingHeader}>
        <Text style={styles.riderName}>
          {item.rider?.name || 'Unknown Rider'}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>

      <View style={styles.bookingDetails}>
        <Text style={styles.detailText}>Phone: {item.rider?.phone || 'Not provided'}</Text>
        <Text style={styles.detailText}>Email: {item.rider?.email || 'Not provided'}</Text>
        <Text style={styles.detailText}> Seats Booked: {item.seats || 1}</Text>
        <Text style={styles.detailText}>Booked On: {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Unknown'}</Text>
        
      </View>

      {item.status === 'pending' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.approveButton}
            onPress={() => handleApprove(item._id)}
          >
            <Text style={styles.approveButtonText}>✅ Confirm</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.rejectButton}
            onPress={() => handleReject(item._id)}
          >
            <Text style={styles.rejectButtonText}>❌ Reject</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
        <ActivityIndicator size="large" color="#2e7d32" />
        <Text style={styles.loadingText}>Loading bookings...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Ride Bookings</Text>
        <TouchableOpacity onPress={handleRefresh}>
          <Text style={styles.refreshButton}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* Ride Info */}
      {rideDetails && (
        <View style={styles.rideInfoCard}>
          <Text style={styles.rideTitle}>
            {rideDetails.startLocation?.name || rideDetails.startLocation} ➝ {rideDetails.endLocation?.name || rideDetails.endLocation}
          </Text>
          <Text style={styles.rideDetail}>
            📅 {rideDetails.rideDate ? new Date(rideDetails.rideDate).toDateString() : 'No date'} at {rideDetails.rideTime || 'No time'}
          </Text>
          <Text style={styles.rideDetail}>
            🪑 Available Seats: {rideDetails.availableSeats} | 💰 Price: ₹{rideDetails.price}
          </Text>
        </View>
      )}

      {/* Bookings List */}
      {bookings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No bookings found</Text>
          <Text style={styles.emptySubtext}>This ride hasn't been booked yet.</Text>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item._id}
          renderItem={renderBooking}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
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
  refreshButton: {
    fontSize: 16,
    color: '#2e7d32',
    fontWeight: '600',
  },
  rideInfoCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#2e7d32',
  },
  rideTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  rideDetail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  listContainer: {
    padding: 16,
  },
  bookingCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  riderName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bookingDetails: {
    marginBottom: 12,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
    lineHeight: 20,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  approveButton: {
    flex: 1,
    backgroundColor: '#4caf50',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  approveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  rejectButton: {
    flex: 1,
    backgroundColor: '#f44336',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejectButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  debugText: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 4,
  },
});

export default BookingScreen;
