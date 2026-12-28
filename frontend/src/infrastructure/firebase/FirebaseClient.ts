import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore';

export class FirebaseClient {
  readonly app: FirebaseApp | null;
  readonly auth: Auth | null;
  readonly db: Firestore | null;
  readonly isConfigured: boolean;
  readonly apiBaseUrl: string;

  constructor() {
    const config = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

    this.isConfigured = Boolean(config.apiKey && config.projectId);
    this.apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api';

    if (!this.isConfigured) {
      this.app = null;
      this.auth = null;
      this.db = null;
      return;
    }

    this.app = initializeApp(config);
    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);

    if (import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true') {
      connectAuthEmulator(this.auth, 'http://127.0.0.1:9099', {
        disableWarnings: true,
      });
      connectFirestoreEmulator(this.db, '127.0.0.1', 8080);
    }
  }
}

export const firebaseClient = new FirebaseClient();
