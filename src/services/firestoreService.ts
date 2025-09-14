import firestore, { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';
import { User, ChatMessage, Chat, AuthUser } from '../types';

export class FirestoreService {
  static USERS_COLLECTION = 'users';
  static CHATS_COLLECTION = 'chats';
  static MESSAGES_COLLECTION = 'messages';

  static async testConnection(): Promise<boolean> {
    try {
      console.log('Testing Firestore connection...');
      const snapshot = await firestore()
        .collection('test')
        .limit(1)
        .get();
      console.log('Firestore connection test successful');
      return true;
    } catch (error) {
      console.error('Firestore connection test failed:', error);
      return false;
    }
  }

  static async deleteCorruptedChat(chatId: string): Promise<void> {
    try {
      console.log('Deleting corrupted chat document:', chatId);
      await firestore()
        .collection(this.CHATS_COLLECTION)
        .doc(chatId)
        .delete();
      console.log('Corrupted chat document deleted successfully');
    } catch (error) {
      console.error('Error deleting corrupted chat:', error);
    }
  }

  static async cleanupCorruptedChats(): Promise<void> {
    try {
      console.log('Starting cleanup of corrupted chat documents...');
      const snapshot = await firestore()
        .collection(this.CHATS_COLLECTION)
        .get();

      let cleanedCount = 0;
      const promises: Promise<void>[] = [];

      snapshot.forEach(doc => {
        const data = doc.data();
        if (!data || Object.keys(data).length === 0 || !data.participants || !data.id) {
          console.log('Found corrupted chat document:', doc.id);
          promises.push(this.deleteCorruptedChat(doc.id));
          cleanedCount++;
        }
      });

      await Promise.all(promises);
      console.log(`Cleanup completed. Removed ${cleanedCount} corrupted documents.`);
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  static async createUser(authUser: AuthUser): Promise<void> {
    try {
      console.log('Creating user in Firestore:', authUser);
      
      const userData: Partial<User> = {
        id: authUser.uid,
        email: authUser.email || '',
        displayName: authUser.displayName || '',
        createdAt: new Date(),
      };

      if (authUser.photoURL) {
        userData.photoURL = authUser.photoURL;
      }

      console.log('User data to save:', userData);

      await firestore()
        .collection(this.USERS_COLLECTION)
        .doc(authUser.uid)
        .set(userData, { merge: true });
        
      console.log('User created successfully in Firestore');
    } catch (error) {
      console.error('Error creating user:', error);
      console.error('Error code:', error?.code);
      console.error('Error message:', error?.message);
      throw new Error('Failed to create user profile');
    }
  }


  static async getUsers(excludeUserId?: string): Promise<User[]> {
    try {
      const snapshot = await firestore()
        .collection(this.USERS_COLLECTION)
        .get();

      const users: User[] = [];
      snapshot.forEach(doc => {
        const userData = doc.data() as User;
        if (excludeUserId && userData.id === excludeUserId) {
          return;
        }
        users.push({
          ...userData,
          createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(userData.createdAt),
        });
      });

      return users.sort((a, b) => a.displayName.localeCompare(b.displayName));
    } catch (error) {
      console.error('Error fetching users:', error);
      throw new Error('Failed to fetch users');
    }
  }


  static listenToUsers(
    callback: (users: User[]) => void,
    excludeUserId?: string
  ): () => void {
    console.log('Setting up users listener for user:', excludeUserId);
    
    const unsubscribe = firestore()
      .collection(this.USERS_COLLECTION)
      .onSnapshot(
        snapshot => {
          console.log('Users snapshot received, docs count:', snapshot.size);
          const users: User[] = [];
          snapshot.forEach(doc => {
            const userData = doc.data() as User;
            if (excludeUserId && userData.id === excludeUserId) {
              return;
            }
            users.push({
              ...userData,
              createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate() : new Date(userData.createdAt),
            });
          });
          console.log('Processed users count:', users.length);
          callback(users.sort((a, b) => a.displayName.localeCompare(b.displayName)));
        },
        error => {
          console.error('Error listening to users:', error);
          console.error('Error code:', error.code);
          console.error('Error message:', error.message);
        }
      );

    return unsubscribe;
  }


  static async createOrGetChat(user1Id: string, user2Id: string): Promise<Chat> {
    try {
      console.log('Creating/getting chat between:', user1Id, 'and', user2Id);
      
      const chatId = [user1Id, user2Id].sort().join('_');
      const chatRef = firestore().collection(this.CHATS_COLLECTION).doc(chatId);
      
      console.log('Chat ID:', chatId);
      
      const chatDoc = await chatRef.get();
      
      if (chatDoc.exists) {
        console.log('Chat exists, retrieving...');
        const chatData = chatDoc.data();
        
        if (!chatData || Object.keys(chatData).length === 0) {
          console.log('Chat document exists but has no data, recreating...');
          
          try {
              await this.deleteCorruptedChat(chatId);
            
            const newChat: Omit<Chat, 'lastMessage'> = {
              id: chatId,
              name: '',
              participants: [user1Id, user2Id],
              createdAt: new Date(),
            };

            await chatRef.set(newChat);
            
            console.log('Empty chat document recreated successfully');
            
            return {
              ...newChat,
            } as Chat;
          } catch (recreateError) {
            console.error('Error recreating chat document:', recreateError);
          }
        }
        
        return {
          id: chatData.id || chatId,
          name: chatData.name || '',
          participants: chatData.participants || [user1Id, user2Id],
          createdAt: chatData.createdAt?.toDate ? chatData.createdAt.toDate() : new Date(chatData.createdAt || Date.now()),
          lastMessage: chatData.lastMessage,
        };
      } else {
        console.log('Chat does not exist, creating new chat...');
        
        const newChat: Omit<Chat, 'lastMessage'> = {
          id: chatId,
          name: '',
          participants: [user1Id, user2Id],
          createdAt: new Date(),
        };

        await chatRef.set(newChat);
        
        console.log('New chat created successfully');
        
        return {
          ...newChat,
        } as Chat;
      }
    } catch (error) {
      console.error('Error creating/getting chat:', error);
      console.error('Error details:', error?.message);
      throw new Error('Failed to create or get chat');
    }
  }

  static async sendMessage(
    chatId: string,
    senderId: string,
    recipientId: string,
    text: string
  ): Promise<void> {
    try {
      const messageData: Omit<ChatMessage, 'id'> = {
        text: text.trim(),
        userId: senderId,
        userName: '',
        timestamp: new Date(),
        chatId,
      };

      await firestore()
        .collection(this.CHATS_COLLECTION)
        .doc(chatId)
        .collection(this.MESSAGES_COLLECTION)
        .add(messageData);

      await firestore()
        .collection(this.CHATS_COLLECTION)
        .doc(chatId)
        .update({
          lastMessage: {
            ...messageData,
            id: 'temp',
          },
        });
    } catch (error) {
      console.error('Error sending message:', error);
      throw new Error('Failed to send message');
    }
  }

  static listenToMessages(
    chatId: string,
    callback: (messages: ChatMessage[]) => void
  ): () => void {
    const unsubscribe = firestore()
      .collection(this.CHATS_COLLECTION)
      .doc(chatId)
      .collection(this.MESSAGES_COLLECTION)
      .orderBy('timestamp', 'asc')
      .onSnapshot(
        async snapshot => {
          const messages: ChatMessage[] = [];
          
          const userPromises: Promise<any>[] = [];
          const userCache: { [key: string]: User } = {};

          for (const doc of snapshot.docs) {
            const messageData = doc.data();
            const userId = messageData.userId;
            
            if (!userCache[userId]) {
              userPromises.push(
                firestore()
                  .collection(this.USERS_COLLECTION)
                  .doc(userId)
                  .get()
                  .then(userDoc => {
                    if (userDoc.exists) {
                      userCache[userId] = userDoc.data() as User;
                    }
                  })
              );
            }
          }

          await Promise.all(userPromises);

          snapshot.forEach(doc => {
            const messageData = doc.data();
            const user = userCache[messageData.userId];
            
            messages.push({
              id: doc.id,
              text: messageData.text,
              userId: messageData.userId,
              userName: user?.displayName || user?.email || 'Unknown User',
              timestamp: messageData.timestamp?.toDate ? messageData.timestamp.toDate() : new Date(messageData.timestamp),
              chatId: messageData.chatId,
            });
          });

          callback(messages);
        },
        error => {
          console.error('Error listening to messages:', error);
        }
      );

    return unsubscribe;
  }

  static async getUserChats(userId: string): Promise<Chat[]> {
    try {
      const snapshot = await firestore()
        .collection(this.CHATS_COLLECTION)
        .where('participants', 'array-contains', userId)
        .get();

      const chats: Chat[] = [];
      snapshot.forEach(doc => {
        const chatData = doc.data() as Chat;
        chats.push({
          ...chatData,
          createdAt: chatData.createdAt?.toDate ? chatData.createdAt.toDate() : new Date(chatData.createdAt),
        });
      });

      return chats.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } catch (error) {
      console.error('Error fetching user chats:', error);
      throw new Error('Failed to fetch chats');
    }
  }

  static listenToUserChats(
    userId: string,
    callback: (chats: Chat[]) => void
  ): () => void {
    const unsubscribe = firestore()
      .collection(this.CHATS_COLLECTION)
      .where('participants', 'array-contains', userId)
      .onSnapshot(
        snapshot => {
          const chats: Chat[] = [];
          snapshot.forEach(doc => {
            const chatData = doc.data() as Chat;
            chats.push({
              ...chatData,
              createdAt: chatData.createdAt?.toDate ? chatData.createdAt.toDate() : new Date(chatData.createdAt),
            });
          });
          callback(chats.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
        },
        error => {
          console.error('Error listening to user chats:', error);
        }
      );

    return unsubscribe;
  }
}

export default FirestoreService;
