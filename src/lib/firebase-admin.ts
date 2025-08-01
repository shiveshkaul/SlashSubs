import admin from 'firebase-admin';

// Check if the app is already initialized to prevent errors
if (!admin.apps.length) {
  try {
    const serviceAccount = {
      "type": "service_account",
      "project_id": "slashsubs",
      "private_key_id": "2d655b35c13e51a660a1b89154f1585750475355",
      "private_key": process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      "client_email": "firebase-adminsdk-gcrg0@slashsubs.iam.gserviceaccount.com",
      "client_id": "111956973902349187346",
      "auth_uri": "https://accounts.google.com/o/oauth2/auth",
      "token_uri": "https://oauth2.googleapis.com/token",
      "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
      "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-gcrg0%40slashsubs.iam.gserviceaccount.com"
    }

    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: `https://slashsubs.firebaseio.com`,
    });
  } catch (error: any) {
    console.error('Firebase admin initialization error', error);
  }
}

export default admin;
