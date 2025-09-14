import React from 'react';
import {
  Text,
  View,
} from 'react-native';

export const TermsAndPrivacy: React.FC = () => {
  return (
    <View className="mt-4 mb-4">
      <Text className="text-gray-600 text-center text-sm leading-5">
        By creating an account, you agree to our{' '}
        <Text className="text-blue-500 font-medium">Terms of Service</Text>
        {' '}and{' '}
        <Text className="text-blue-500 font-medium">Privacy Policy</Text>
      </Text>
    </View>
  );
};