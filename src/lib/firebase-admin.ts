import admin from 'firebase-admin';

// Check if the app is already initialized to prevent errors
if (!admin.apps.length) {
  try {
    // When running in a Firebase or Google Cloud environment, the SDK can
    // auto-discover credentials. For local development, you'll need to
    // set the GOOGLE_APPLICATION_CREDENTIALS environment variable.
    admin.initializeApp({
        // If you have the service account key in an env var, use this
        // credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_JSON))
        // Otherwise, applicationDefault() works for many environments
        credential: admin.credential.applicationDefault(),
        databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}.firebaseio.com`,
    });
  } catch (error: any) {
    console.error('Firebase admin initialization error', error);
    // If GOOGLE_APPLICATION_CREDENTIALS is not set, try initializing with env vars
    if (error.code === 'app/invalid-credential' && process.env.FIREBASE_PROJECT_ID) {
        console.log('Attempting to initialize with environment variables...');
        try {
            admin.initializeApp({
                credential: admin.credential.cert({
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
                }),
                databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}.firebaseio.com`,
            });
        } catch(e) {
            console.error('Fallback Firebase admin initialization error', e);
        }
    }
  }
}

export default admin;
