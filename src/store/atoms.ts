import { atom } from 'jotai';
import { User, ChatMessage, Chat } from '../types';

export const usersAtom = atom<User[]>([]);
export const selectedUserAtom = atom<User | null>(null);

export const chatsAtom = atom<Chat[]>([]);
export const currentChatAtom = atom<Chat | null>(null);
export const messagesAtom = atom<ChatMessage[]>([]);

export const usersLoadingAtom = atom<boolean>(false);
export const messagesLoadingAtom = atom<boolean>(false);

export const currentChatMessagesAtom = atom<ChatMessage[]>((get) => {
  const currentChat = get(currentChatAtom);
  const allMessages = get(messagesAtom);
  
  if (!currentChat) return [];
  
  return allMessages.filter(message => message.chatId === currentChat.id);
});

export const otherUsersAtom = atom<User[]>((get) => {
  const users = get(usersAtom);
  return users;
});
