const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');
const officesData = require('./offices.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://prospective-po-customer-default-rtdb.firebaseio.com/"
});

const db = admin.database();
const ref = db.ref('offices');

ref.set(officesData)
  .then(() => {
    console.log('Offices uploaded successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error uploading offices:', error);
    process.exit(1);
  });``