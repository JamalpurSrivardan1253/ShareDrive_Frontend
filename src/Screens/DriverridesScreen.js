import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, SafeAreaView, StatusBar, TouchableOpacity } from "react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { BACKEND_URL } from "../utils/config";

const DriverRidesScreen = () => {
  const navigation = useNavigation();
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchMyRides();
  }, []);

  const fetchMyRides = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        console.log("No token found");
        setLoading(false);
        return;
      }
      
      console.log("Token:", token);
      console.log("Making request to:", `${BACKEND_URL}/api/rides/my-rides`);
      
      const response = await axios.get(`${BACKEND_URL}/api/rides/my-rides`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log("Fetched rides:", response.data);
      setRides(response.data);
    } catch (error) {
      console.log("Error fetching rides:", error);
      console.log("Error details:", error.response?.data || error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchMyRides(true);
  };

  const renderRide = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.title}>
        {item.startLocation?.name || item.startLocation} ➝ {item.endLocation?.name || item.endLocation}
      </Text>
      <Text style={styles.details}>
        Date: {item.rideDate ? new Date(item.rideDate).toDateString() : 'Invalid Date'}
      </Text>
      <Text style={styles.details}>
        Time: {item.rideTime || 'No time specified'}
      </Text>
      <Text style={styles.details}>Seats: {item.availableSeats}</Text>
      <Text style={styles.details}>Price: ₹{item.price}</Text>
      {item.vehicleType && (
        <Text style={styles.details}>Vehicle: {item.vehicleType}</Text>
      )}
      {item.vehicleNumber && (
        <Text style={styles.details}>Vehicle Number: {item.vehicleNumber}</Text>
      )}
      
      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={styles.updateButton}
          onPress={() => navigation.navigate('RideUpdate', { ride: item })}
        >
          <Text style={styles.updateButtonText}>✏️ Update Ride</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.bookingsButton}
          onPress={() => navigation.navigate('Booking', { rideId: item._id, ride: item })}
        >
          <Text style={styles.bookingsButtonText}>📋 View Bookings</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#2e7d32" />
        <Text style={styles.loadingText}>Loading your rides...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Rides</Text>
        <TouchableOpacity onPress={handleRefresh} style={styles.refreshButton}>
          <Text style={styles.refreshText}>Refresh</Text>
        </TouchableOpacity>
      </View>
      
      {rides.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.noRides}>No rides created yet</Text>
          <Text style={styles.noRidesSubtext}>Create your first ride to get started!</Text>
        </View>
      ) : (
        <FlatList
          data={rides}
          keyExtractor={(item) => item._id}
          renderItem={renderRide}
          refreshing={refreshing}
          onRefresh={handleRefresh}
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
    backgroundColor: "#f8f9fa"
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: { 
    fontSize: 24, 
    fontWeight: "bold",
    color: '#333'
  },
  refreshButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#2e7d32',
    borderRadius: 6,
  },
  refreshText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  listContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#2e7d32',
  },
  title: { 
    fontSize: 18, 
    fontWeight: "bold",
    color: '#333',
    marginBottom: 10,
  },
  details: { 
    fontSize: 14, 
    color: "#666",
    marginBottom: 4,
    lineHeight: 20,
  },
  tapHint: {
    fontSize: 12,
    color: "#2e7d32",
    fontStyle: 'italic',
    marginTop: 8,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 10,
  },
  updateButton: {
    flex: 1,
    backgroundColor: '#2e7d32',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  updateButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  bookingsButton: {
    flex: 1,
    backgroundColor: '#1976d2',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  bookingsButtonText: {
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
  noRides: { 
    textAlign: "center", 
    fontSize: 18, 
    color: "#666",
    fontWeight: '600',
    marginBottom: 8,
  },
  noRidesSubtext: {
    textAlign: "center", 
    fontSize: 14, 
    color: "#999",
  },
  center: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center",
    backgroundColor: "#f8f9fa"
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
});

export default DriverRidesScreen;
