import firebase from '@react-native-firebase/app';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

firestore().settings({
  persistence: true,
});

console.log('Firebase initialized:', {
  appName: firebase.app().name,
  options: firebase.app().options,
});

export { auth, firestore };
export default firebase;
