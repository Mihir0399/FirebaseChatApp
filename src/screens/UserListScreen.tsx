import { useAtom } from 'jotai';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, SCREEN_NAMES } from '../constants';
import { useAuth } from '../context/AuthContext';
import { FirestoreService } from '../services';
import { usersAtom, usersLoadingAtom } from '../store/atoms';
import { ScreenProps, User } from '../types';
import { IMAGES } from '../utils/images';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const UserListScreen: React.FC<ScreenProps> = ({ navigation }) => {
  const [users, setUsers] = useAtom(usersAtom);
  const [isLoading, setIsLoading] = useAtom(usersLoadingAtom);
  const [searchQuery, setSearchQuery] = React.useState('');
  const { signOut, user } = useAuth();
  const insets = useSafeAreaInsets();

  const filteredUsers = React.useMemo(() => {
    if (!searchQuery.trim()) return users;
    return users.filter(u =>
      u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [users, searchQuery]);

  useEffect(() => {
    if (!user?.uid) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    let unsubscribeFunction: (() => void) | null = null;

    const testAndSetupListener = async () => {
      try {
        console.log('Current user:', user);
        const canConnect = await FirestoreService.testConnection();
        if (!canConnect) {
          console.error('Cannot connect to Firestore');
          setIsLoading(false);
          return;
        }

        unsubscribeFunction = FirestoreService.listenToUsers(
          (fetchedUsers) => {
            setUsers(fetchedUsers);
            setIsLoading(false);
          },
          user.uid
        );
      } catch (error) {
        console.error('Error setting up users listener:', error);
        setIsLoading(false);
      }
    };

    const timer = setTimeout(testAndSetupListener, 500);

    return () => {
      clearTimeout(timer);
      if (unsubscribeFunction) {
        unsubscribeFunction();
      }
    };
  }, [user?.uid, setUsers, setIsLoading]);

  const handleUserPress = async (selectedUser: User) => {
    if (!user) {
      console.error('No current user available');
      return;
    }

    console.log('User pressed:', selectedUser.displayName, 'ID:', selectedUser.id);
    console.log('Current user:', user.displayName, 'ID:', user.uid);

    try {
      const chat = await FirestoreService.createOrGetChat(user.uid, selectedUser.id);

      console.log('Chat created/retrieved:', chat);

      navigation.navigate(SCREEN_NAMES.CHAT, {
        chatId: chat.id,
        userName: selectedUser.displayName,
        userId: selectedUser.id,
      });
    } catch (error: any) {
      console.error('Error in handleUserPress:', error);
      Alert.alert('Error', 'Failed to start chat. Please try again.');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error: any) {
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <TouchableOpacity
      className="bg-white mx-4 mb-3 rounded-2xl p-4 border border-gray-100"
      onPress={() => handleUserPress(item)}
      activeOpacity={0.7}
    >
      <View className="flex-row items-center">
        <View className="relative">
          <Image
            source={item.photoURL ? { uri: item.photoURL } : IMAGES.avatar}
            className="w-14 h-14 rounded-full bg-gray-200"
          />
          <View className="absolute bottom-0 right-0 w-4 h-4 bg-green-400 rounded-full border-2 border-white" />
        </View>

        <View className="flex-1 ml-4">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-gray-900 font-semibold text-lg">
              {item.displayName}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <Text className="text-gray-600 text-base flex-1 mr-2" numberOfLines={1}>
              {item.email}
            </Text>
          </View>
        </View>

        <View className="ml-2">
          <Text className="text-blue-500 text-lg">›</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View className="items-center justify-center py-20">
      {isLoading ? (
        <>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text className="text-gray-500 text-lg mt-4">Loading users...</Text>
        </>
      ) : (
        <>
          <Text className="text-gray-500 text-lg">No users found</Text>
          <Text className="text-gray-400 text-base mt-2">
            {searchQuery ? 'Try a different search term' : 'Invite friends to join the chat'}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <View style={{ paddingTop: insets.top, paddingBottom: insets.bottom }} className='flex-1 bg-gray-50'>
      <StatusBar barStyle="dark-content" />
      <View className="bg-gray-50 px-6 py-4 border-b border-gray-100">
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-2xl font-bold text-gray-900">
              Users
            </Text>
            {user && (
              <Text className="text-sm text-gray-600 mt-1">
                Welcome, {user.displayName || user.email}
              </Text>
            )}
          </View>
          <View className="flex-row space-x-4">
            <TouchableOpacity onPress={handleLogout}>
              <Text className="text-blue-500 font-medium text-base">
                Logout
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View className="bg-gray-100 rounded-xl px-4 pb-1 ">
          <TextInput
            className="text-gray-800 text-base"
            style={{
              height: 40,
              paddingVertical: 0,
            }}
            placeholder="Search users..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

      </View>
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        renderItem={renderUserItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 20 }}
        ListEmptyComponent={renderEmptyState}
      />
    </View>
  );
};

export default UserListScreen;
