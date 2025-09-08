import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator();


import LandingScreen from "./src/Screens/LandingScreen";
import HomeScreen from "./src/Screens/HomeScreen";
import RegisterScreen from "./src/Screens/RegisterScreen";
import LoginScreen from "./src/Screens/LoginScreen";
import Maintabs from "./src/Navigation/RiderNavigation";
import Drivertabs from "./src/Navigation/DriverNavigation";
import CreateRideScreen from "./src/Screens/CreaterideScreen";
import RideupdateScreen from "./src/Screens/RideupdateScreen";
import SearchScreen from "./src/Screens/SearchScreen";
import BookrideScreen from "./src/Screens/BookrideScreen";
import BookingScreen from "./src/Screens/BookingScreen";


export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Landing" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Landing" component={LandingScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Maintabs" component={Maintabs} />
        <Stack.Screen name="Drivertabs" component={Drivertabs} />
        <Stack.Screen name="CreateRide" component={CreateRideScreen} />
        <Stack.Screen name="RideUpdate" component={RideupdateScreen} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="BookRide" component={BookrideScreen} />
        <Stack.Screen name="Booking" component={BookingScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
