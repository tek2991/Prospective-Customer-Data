# 🚀 Quick Start Guide - Office Data Collection System

## 📋 Prerequisites
- Node.js installed
- Firebase account
- Netlify account (or use Netlify CLI)
- Your offices CSV file with these columns:
  - office_id, office_name, pincode, office_address1, state_name, circle_name, division_name, sub_division_name

## ⚡ Fast Setup (10 minutes)

### Step 1: Firebase Setup (3 min)
1. Go to https://console.firebase.google.com/
2. Create new project → Enable Realtime Database
3. Get your Firebase config (Project Settings → General → Your apps → Web)
4. Download Service Account Key (Project Settings → Service Accounts → Generate new private key)
5. Save as `serviceAccountKey.json`

### Step 2: Prepare Files (2 min)
Create these files:

**1. `passwords.js`** ⚠️ **ADD TO .gitignore FIRST!**
```javascript
module.exports = {
  userPasskey: "your-secure-passkey-here",
  adminPassword: "your-admin-password-here"
};
```

**2. `convert-csv.js`** - See convert-csv artifact

**3. `upload-config.js`** - See upload-config artifact

**4. `upload-offices.js`** - See deployment guide

**CRITICAL:** Verify passwords.js is in .gitignore before committing!

### Step 3: Upload Data (2 min)
```bash
# Install dependencies
npm install firebase-admin

# IMPORTANT: Create passwords.js first!
# Make sure it's in .gitignore!

# Convert CSV to JSON
node convert-csv.js

# Upload passwords (from passwords.js)
node upload-config.js

# Upload office data
node upload-offices.js
```

### Step 4: Set Firebase Rules (1 min)
Firebase Console → Database → Rules:
```json
{
  "rules": {
    "offices": { ".read": true, ".write": false },
    "submissions": { ".read": true, ".write": true },
    "config": { ".read": true, ".write": false }
  }
}
```

### Step 5: Update React App (1 min)
In the React component, replace Firebase config:
```javascript
const FIREBASE_CONFIG = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  // ... rest of your config
  databaseURL: "https://your-project-default-rtdb.firebaseio.com"
};
```

### Step 6: Deploy (1 min)
```bash
npm install
npm run build
netlify deploy --prod
```

## 🎯 Default Credentials

You set these in `passwords.js` - they are NOT committed to git!

**File: passwords.js** (in .gitignore)
```javascript
module.exports = {
  userPasskey: "your-chosen-passkey",
  adminPassword: "your-chosen-password"
};
```

## 📊 Firebase Structure

After setup, your Firebase will have:
```
your-database/
├── offices/              [Array of ~4500 offices]
├── submissions/          [User-submitted data]
└── config/
    ├── userPasskey      [For app access]
    └── adminPassword    [For data download]
```

## 🔐 Security Levels

1. **User Passkey**: Required to even open the app
2. **Admin Password**: Required to download all submissions
3. **Firebase Rules**: Protect data modification

## 🛠️ Common Tasks

### Change Passwords
```bash
# Edit passwords.js with new passwords
nano passwords.js

# Upload to Firebase
node upload-config.js
```

### Update Office Data
```bash
# Edit offices.csv
node convert-csv.js
node upload-offices.js
```

### Download Submissions
- Click "Download All Data" button (bottom-right)
- Enter admin password
- Get JSON file with all submissions

## 📱 User Experience

1. User opens your-site.netlify.app
2. Enters **user passkey** → App loads
3. Selects Division → Selects Office → Confirms
4. Enters Village, Gram Panchayat, House Holder details
5. Adds family members (multiple)
6. Submits → Office auto-selected for next entry

## 🎨 Features

✅ Two-level security (user + admin)
✅ Auto-select office after submission
✅ 4500+ offices organized by division
✅ Real-time data storage
✅ Download all data as JSON
✅ Mobile-friendly interface
✅ No CSV upload needed (data from Firebase)

## 🆘 Troubleshooting

**"No office data found"**
- Run `node upload-offices.js`
- Check Firebase Console → Database → offices

**"User passkey not configured"**
- Run `node upload-config.js`
- Check Firebase Console → Database → config

**"Can't download data"**
- Check admin password in Firebase
- Verify you're entering correct password

**Build fails**
- Ensure all dependencies in package.json
- Check Firebase config is correct
- Run `npm install` again

## 📞 Support

Check the full deployment guide for detailed instructions!