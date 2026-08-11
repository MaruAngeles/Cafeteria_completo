import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import LoginScreen from "./screens/LoginScreen";
import DashboardScreen from "./screens/DashboardScreen";
import CocinaScreen from "./screens/CocinaScreen";
import CajaScreen from "./screens/CajaScreen";
import MeseroScreen from "./screens/MeseroScreen";

const Stack = createNativeStackNavigator();

export default function App() {

  return (

    <NavigationContainer>

      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerShown:false
        }}
      >

        <Stack.Screen
          name="Login"
          component={LoginScreen}
        />

        <Stack.Screen
          name="Dashboard"
          component={DashboardScreen}
        />

        <Stack.Screen
          name="Cocina"
          component={CocinaScreen}
        />

        <Stack.Screen
          name="Caja"
          component={CajaScreen}
        />

        <Stack.Screen
          name="Mesero"
          component={MeseroScreen}
        />

      </Stack.Navigator>

    </NavigationContainer>

  );

}