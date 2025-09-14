import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AuthButton } from '../components/AuthButton';
import { AuthHeader } from '../components/AuthHeader';
import { InputField } from '../components/InputField';
import { SCREEN_NAMES } from '../constants';
import { useAuth } from '../context/AuthContext';
import { ScreenProps } from '../types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const LoginScreen: React.FC<ScreenProps> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();


  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      await signIn(email.trim(), password);
      Alert.alert('Success', 'Welcome back!', [
        {
          text: 'OK',
          onPress: () => navigation.navigate(SCREEN_NAMES.USER_LIST),
        },
      ]);
    } catch (error: any) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const navigateToSignup = () => {
    navigation.navigate(SCREEN_NAMES.REGISTER);
  };

  return (
    <View 
    style={{paddingTop: insets.top, paddingBottom: insets.bottom}}
    className='flex-1 bg-gray-50'
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          className="flex-1"
        >
          <View className="flex-1 justify-center px-8 py-12">
            <AuthHeader
              title="Welcome Back"
              subtitle="Sign in to continue to Firebase Chat"
            />
            <View className="space-y-6">
              <InputField
                label="Email Address"
                value={email}
                onChangeText={setEmail}
                placeholder="Enter your email"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <InputField
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity className="self-end mt-4 mb-4">
                <Text className="text-blue-500 font-medium text-sm">
                  Forgot Password?
                </Text>
              </TouchableOpacity>

              <AuthButton
                title={isLoading ? 'Signing In...' : 'Sign In'}
                onPress={handleLogin}
                isLoading={isLoading}
              />
            </View>
            <View className="flex-row justify-center mt-8">
              <Text className="text-gray-600 text-base">
                Don't have an account?{' '}
              </Text>
              <TouchableOpacity onPress={navigateToSignup}>
                <Text className="text-blue-500 font-semibold text-base">
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default LoginScreen;