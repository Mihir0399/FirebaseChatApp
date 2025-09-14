import React from 'react';
import {
  Text,
  View,
} from 'react-native';


interface AuthHeaderProps {
  title: string;
  subtitle: string;
}

export const AuthHeader: React.FC<AuthHeaderProps> = ({ title, subtitle }) => {
  return (
    <View className="items-center mb-12">
      <Text className="text-3xl font-bold text-gray-800 mb-2">
        {title}
      </Text>
      <Text className="text-gray-600 text-center text-base">
        {subtitle}
      </Text>
    </View>
  );
};