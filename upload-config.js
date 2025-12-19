const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');
const passwords = require('./passwords.js');

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://prospective-po-customer-default-rtdb.firebaseio.com/"
});

const db = admin.database();

// Configuration data from passwords.js
const configData = {
  userPasskey: passwords.userPasskey,
  adminPassword: passwords.adminPassword
};

// Upload config to Firebase
const configRef = db.ref('config');

configRef.set(configData)
  .then(() => {
    console.log('✓ Configuration uploaded successfully!');
    console.log('  - User Passkey: ********');
    console.log('  - Admin Password: ********');
    console.log('\n⚠️  Passwords are now stored in Firebase');
    console.log('⚠️  Make sure passwords.js is in .gitignore!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('✗ Error uploading configuration:', error);
    process.exit(1);
  });