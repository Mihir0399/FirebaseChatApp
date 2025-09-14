
export type RootStackParamList = {
  ChatList: undefined;
  UserList: undefined;
  Chat: { chatId?: string; userName?: string; userId?: string };
  Profile: undefined;
  Login: undefined;
  Register: undefined;
};

export interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: Date;
}

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export interface SignUpData {
  email: string;
  password: string;
  displayName: string;
}

export interface SignInData {
  email: string;
  password: string;
}
// Chat types
export interface ChatMessage {
  id: string;
  text: string;
  userId: string;
  userName: string;
  timestamp: Date;
  chatId: string;
}

export interface Chat {
  id: string;
  name: string;
  participants: string[];
  lastMessage?: ChatMessage;
  createdAt: Date;
} 
export interface ScreenProps {
  navigation: any;
  route: any;
}
