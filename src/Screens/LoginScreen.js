import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';
import React, { useState } from 'react';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { BACKEND_URL } from '../utils/config';

const LoginScreen = () => {
  const navigation = useNavigation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

const handleLogin = async () => {
  if (!email || !password) {
    Alert.alert('Missing Fields', 'Please enter email and password.');
    return;
  }

  try {
    const response = await axios.post(`${BACKEND_URL}/api/auth/login`, {
      email,
      password,
    });

    if (response.status === 200) {
      Alert.alert('Success', 'Login successful!');
      
      // Save token to AsyncStorage
      await AsyncStorage.setItem('token', response.data.token);
      
      // Check user type and navigate accordingly
      console.log('Login response:', response.data);
      const userType = response.data.user.role; // Fixed: Get role from user object
      
      if (userType === 'Driver') {
        navigation.replace('Drivertabs');
      } else if (userType === 'Rider') {
        navigation.replace('Maintabs');
      } else {
        // Default fallback - you might want to adjust this based on your backend response
        navigation.replace('Maintabs');
      }
    } else {
      Alert.alert('Login Failed', response.data.msg || 'Invalid credentials.');
    }
  } catch (error) {
    console.log('Login error:', error.response?.data || error.message);
    Alert.alert('Error', error.response?.data?.msg || 'An unexpected error occurred.');
  }
};

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Login</Text>

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.inputField}
          placeholder="Enter your email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.inputField}
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
          <Text style={styles.loginButtonText}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.registerLink}>Don't have an account? Register</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 24,
    color: '#333',
    textAlign: 'center',
  },
  label: {
    fontSize: 16,
    color: '#555',
    marginBottom: 8,
    marginTop: 12,
  },
  inputField: {
    height: 44,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    marginBottom: 8,
    paddingHorizontal: 12,
    backgroundColor: '#fafafa',
  },
  loginButton: {
    backgroundColor: 'green',
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 16,
  },
  loginButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  registerLink: {
    color: 'green',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
  },
});
