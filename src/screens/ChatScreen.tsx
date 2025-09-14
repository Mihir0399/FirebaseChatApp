import { useAtom } from 'jotai';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ICONS } from '../assets/icons';
import { useAuth } from '../context/AuthContext';
import { FirestoreService } from '../services';
import { messagesAtom, messagesLoadingAtom } from '../store/atoms';
import { ChatMessage, ScreenProps } from '../types';
import { IMAGES } from '../utils/images';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../constants';

const ChatScreen: React.FC<ScreenProps> = ({ navigation, route }) => {
  const { chatId, userName, userId } = route.params || {};
  const [messages, setMessages] = useAtom(messagesAtom);
  const [isLoading, setIsLoading] = useAtom(messagesLoadingAtom);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const { user } = useAuth();
  const flatListRef = useRef<FlatList>(null);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);
  const insets = useSafeAreaInsets();

  const chatMessages = React.useMemo(() => {
    return messages.filter(msg => msg.chatId === chatId);
  }, [messages, chatId]);

  const scrollToBottom = (animated: boolean = true, force: boolean = false) => {
    if (chatMessages.length > 0 && (shouldAutoScroll || force)) {
      console.log('Scrolling to bottom:', { animated, force, messageCount: chatMessages.length });
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated });
      }, 100);
    }
  };

  const forceScrollToBottom = (animated: boolean = true) => {
    setShouldAutoScroll(true);
    scrollToBottom(animated, true);
  };

  useEffect(() => {
    const keyboardDidShow = (event: any) => {
      if (Platform.OS === 'ios') {
        setKeyboardHeight(event.endCoordinates.height);
      }
      forceScrollToBottom(true);
    };
    
    const keyboardDidHide = () => {
      if (Platform.OS === 'ios') {
        setKeyboardHeight(0);
      }
    };

    const didShowListener = Keyboard.addListener('keyboardDidShow', keyboardDidShow);
    const didHideListener = Keyboard.addListener('keyboardDidHide', keyboardDidHide);

    return () => {
      didShowListener?.remove();
      didHideListener?.remove();
    };
  }, []);

  useEffect(() => {
    if (!chatId || !user?.uid) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    let unsubscribeFunction: (() => void) | null = null;
    let previousMessageCount = 0;
    
    const timer = setTimeout(() => {
      try {
        unsubscribeFunction = FirestoreService.listenToMessages(
          chatId,
          (fetchedMessages) => {
            const currentChatMessages = fetchedMessages.filter(msg => msg.chatId === chatId);
            const currentMessageCount = currentChatMessages.length;
            
            console.log('Messages updated:', {
              previous: previousMessageCount,
              current: currentMessageCount,
              total: fetchedMessages.length
            });
            
            setMessages(fetchedMessages);
            setIsLoading(false);
            if (currentMessageCount > previousMessageCount || previousMessageCount === 0) {
              console.log('Auto-scrolling to bottom...');
              setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: currentMessageCount > previousMessageCount });
              }, 200);
            }
            
            previousMessageCount = currentMessageCount;
          }
        );
      } catch (error) {
        console.error('Error setting up messages listener:', error);
        setIsLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      if (unsubscribeFunction) {
        unsubscribeFunction();
      }
    };
  }, [chatId, user?.uid, setMessages, setIsLoading]);

  useEffect(() => {
    if (chatMessages.length > 0 && !isLoading && shouldAutoScroll) {
      scrollToBottom(false);
    }
  }, [chatMessages.length, isLoading, shouldAutoScroll]);

  useEffect(() => {
    if (chatMessages.length > 0 && !isLoading) {
      console.log('Screen opened with messages, forcing scroll to bottom...');
      setTimeout(() => {
        forceScrollToBottom(false);
      }, 500);
    }
  }, [chatId]);

  const handleSendMessage = async () => {
    if (!inputText.trim() || !chatId || !user || !userId) return;

    setIsSending(true);
    const messageText = inputText.trim();
    setInputText('');

    try {
      await FirestoreService.sendMessage(
        chatId,
        user.uid,
        userId,
        messageText
      );
      
      forceScrollToBottom(true);
    } catch (error: any) {
      Alert.alert('Error', 'Failed to send message. Please try again.');
      setInputText(messageText);
    } finally {
      setIsSending(false);
    }
  };

  const formatTimestamp = (timestamp: Date): string => {
    return timestamp.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMe = item.userId === user?.uid;
    
    return (
      <View className={`mb-4 px-4 ${isMe ? 'items-end' : 'items-start'}`}>
        <View 
          className={`max-w-[80%] px-4 py-3 rounded-2xl ${
            isMe 
              ? 'bg-blue-500 rounded-br-md' 
              : 'bg-white border border-gray-200 rounded-bl-md'
          }`}
        >
          <Text className={`text-base ${isMe ? 'text-white' : 'text-gray-800'}`}>
            {item.text}
          </Text>
        </View>
        
        <View className="flex-row items-center mt-1">
          <Text className="text-gray-500 text-xs">
            {formatTimestamp(item.timestamp)}
          </Text>
          {isMe && (
            <Text className="text-xs ml-2 text-blue-500">
              ✓
            </Text>
          )}
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View className="items-center justify-center flex-1">
      {isLoading ? (
        <>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text className="text-gray-500 text-lg mt-4">Loading messages...</Text>
        </>
      ) : (
        <>
          <Text className="text-gray-500 text-lg">No messages yet</Text>
          <Text className="text-gray-400 text-base mt-2">
            Start the conversation with {userName}!
          </Text>
        </>
      )}
    </View>
  );

  const handleBackPress = () => {
    navigation.goBack();
  };

  return (
    <View style={{flex: 1, backgroundColor: COLORS.white, paddingTop: insets.top, paddingBottom: insets.bottom}}>
      <StatusBar barStyle="dark-content" backgroundColor="white" />
      
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <View className="flex-row items-center">
          <TouchableOpacity 
            onPress={handleBackPress}
            className="mr-3 p-2 -ml-2"
          >
            <Image source={ICONS.back} className='w-8 h-8' resizeMode='contain' tintColor={'blue'}/>
          </TouchableOpacity>
          <View className="relative mr-3">
            <Image
              source={IMAGES.avatar}
              className="w-10 h-10 rounded-full bg-gray-200"
            />
            <View className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-white" />
          </View>
          <View className="flex-1">
            <Text className="text-gray-900 font-semibold text-lg">
              {userName || 'Chat'}
            </Text>
            <Text className="text-gray-500 text-sm">
              Online
            </Text>
          </View>
        </View>
      </View>

      {/* Messages Area with Keyboard Avoiding */}
      <KeyboardAvoidingView 
        style={{flex: 1}} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        // keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}  
      >
    
        <View className="flex-1 bg-gray-50">
          <FlatList
            ref={flatListRef}
            data={chatMessages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingVertical: 16,
              flexGrow: 1,
              justifyContent: chatMessages.length === 0 ? 'center' : 'flex-end',
            }}
            ListEmptyComponent={renderEmptyState}
            onContentSizeChange={() => {
              if (chatMessages.length > 0 && shouldAutoScroll) {
                console.log('Content size changed, scrolling to bottom...');
                setTimeout(() => {
                  flatListRef.current?.scrollToEnd({ animated: false });
                }, 100);
              }
            }}
            onLayout={() => {
              if (chatMessages.length > 0 && shouldAutoScroll) {
                console.log('FlatList layout changed, scrolling to bottom...');
                setTimeout(() => {
                  flatListRef.current?.scrollToEnd({ animated: false });
                }, 100);
              }
            }}
            onScroll={(event) => {
              const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
              const isAtBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 50;
              setShouldAutoScroll(isAtBottom);
            }}
            scrollEventThrottle={16}
          />
        </View>

        {/* Input Area */}
        <View 
          className="bg-white px-4 py-3 border-t border-gray-100"
          // style={Platform.OS === 'ios' && Keyboard.isVisible() ? { } : {marginBottom: insets.bottom }}
        >
          <View className="flex-row items-end space-x-3 gap-4">
            <View className="flex-1 bg-gray-100 rounded-2xl px-4">
              <TextInput
                className="text-gray-800 text-base max-h-20 min-h-[45px]"
                placeholder={`Message ${userName}...`}
                placeholderTextColor="#9CA3AF"
                value={inputText}
                onChangeText={setInputText}
                multiline
                textAlignVertical="top"
                style={{ 
                  paddingTop: Platform.OS === 'ios' ? 12 : 8,
                  paddingBottom: Platform.OS === 'ios' ? 12 : 8,
                  textAlignVertical: 'center'
                }}
                onSubmitEditing={handleSendMessage}
                blurOnSubmit={false}
              />
            </View>
            
            <TouchableOpacity
              onPress={handleSendMessage}
              className={`p-3 rounded-full items-center justify-center  ${
                inputText.trim() && !isSending ? 'bg-blue-500' : 'bg-gray-300'
              }`}
              disabled={!inputText.trim() || isSending}
            >
              {isSending ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Image source={ICONS.send} className='w-6 h-6' resizeMode='contain' tintColor={'white'}/>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

export default ChatScreen;