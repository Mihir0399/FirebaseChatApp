import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import {  UserListScreen, ChatScreen, LoginScreen, SignupScreen } from '../screens';
import { RootStackParamList } from '../types';
import { SCREEN_NAMES } from '../constants';
import { useAuth } from '../context/AuthContext';
import { View, ActivityIndicator } from 'react-native';

const Stack = createStackNavigator<RootStackParamList>();

const StackNavigator: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      initialRouteName={isAuthenticated ? SCREEN_NAMES.USER_LIST : SCREEN_NAMES.LOGIN}
      screenOptions={{
        headerShown: false,
        gestureEnabled: true,
      }}
    >
      {isAuthenticated ? (
        <>
          <Stack.Screen
            name={SCREEN_NAMES.USER_LIST}
            component={UserListScreen}
            options={{
              title: 'Users',
            }}
          />
          <Stack.Screen
            name={SCREEN_NAMES.CHAT}
            component={ChatScreen}
            options={{
              title: 'Chat',
            }}
          />
        </>
      ) : (
        <>
          <Stack.Screen
            name={SCREEN_NAMES.LOGIN}
            component={LoginScreen}
            options={{
              title: 'Login',
            }}
          />
          <Stack.Screen
            name={SCREEN_NAMES.REGISTER}
            component={SignupScreen}
            options={{
              title: 'Sign Up',
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

export default StackNavigator;
