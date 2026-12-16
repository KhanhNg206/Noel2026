export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const firebaseReady = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
let dbPromise;
// Load the realtime database SDK only when opening results.
export function getDb() {
  if (!firebaseReady) return Promise.resolve(null);
  return dbPromise ||= Promise.all([import('firebase/app'), import('firebase/firestore')])
    .then(([{ initializeApp }, { getFirestore }]) => getFirestore(initializeApp(firebaseConfig)));
}
