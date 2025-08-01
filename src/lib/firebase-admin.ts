import admin from 'firebase-admin';

// Check if the app is already initialized to prevent errors
if (!admin.apps.length) {
  try {
    const serviceAccount = {
      "projectId": "slashsubs",
      "clientEmail": "firebase-adminsdk-gcrg0@slashsubs.iam.gserviceaccount.com",
      "privateKey": process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n') || ""
    }

    // When running in a Firebase or Google Cloud environment, the SDK can
    // auto-discover credentials. For local development, you'll need to
    // set the GOOGLE_APPLICATION_CREDENTIALS environment variable.
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: `https://slashsubs.firebaseio.com`,
    });
  } catch (error: any) {
    console.error('Firebase admin initialization error', error);
  }
}

export default admin;
