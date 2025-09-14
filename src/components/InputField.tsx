import React from 'react';
import {
    Text,
    TextInput,
    TextInputProps,
    View,
    Platform
} from 'react-native';

interface InputFieldProps extends TextInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  error?: string;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  ...props
}) => {
  return (
    <View className="mt-4">
      <Text className="text-gray-700 font-medium mb-2 text-sm">
        {label}
      </Text>
      <View className={`bg-white rounded-xl border ${error ? 'border-red-300' : 'border-gray-200'}`}>
        <TextInput
          className="px-4 text-gray-800 text-base"
          style={{
            height: 48,
            paddingVertical: 0,
            textAlignVertical: 'center',
          }}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          value={value}
          onChangeText={onChangeText}
          {...props}
        />
      </View>
      {error && (
        <Text className="text-red-500 text-sm mt-1 ml-1">
          {error}
        </Text>
      )}
    </View>
  );
};