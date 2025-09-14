import React from 'react';
import {
    Text,
    TouchableOpacity
} from 'react-native';


interface AuthButtonProps {
  title: string;
  onPress: () => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export const AuthButton: React.FC<AuthButtonProps> = ({
  title,
  onPress,
  isLoading = false,
  disabled = false,
}) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || isLoading}
      className={`bg-blue-500 rounded-xl py-4 shadow-lg ${
        (isLoading || disabled) ? 'opacity-70' : ''
      }`}
      activeOpacity={0.8}
    >
      <Text className="text-white text-center font-semibold text-lg">
        {title}
      </Text>
    </TouchableOpacity>
  );
};