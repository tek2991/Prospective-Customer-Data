import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Check, Plus, Trash2, Shield } from 'lucide-react';

// Firebase configuration - Using environment variables
const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// reCAPTCHA Site Key for App Check
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";

// User passkey from environment variable
const USER_PASSKEY = import.meta.env.VITE_USER_PASSKEY || "";

// Session storage helpers for storing user's own submissions locally
const saveSubmissionToSession = (submission) => {
  try {
    const existing = sessionStorage.getItem('mySubmissions');
    const submissions = existing ? JSON.parse(existing) : [];
    submissions.push({
      ...submission,
      id: Date.now(),
      localTimestamp: new Date().toISOString()
    });
    sessionStorage.setItem('mySubmissions', JSON.stringify(submissions));
  } catch (error) {
    console.error('Error saving to session:', error);
  }
};

const getSessionSubmissions = () => {
  try {
    const data = sessionStorage.getItem('mySubmissions');
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error reading session:', error);
    return [];
  }
};

const clearSessionSubmissions = () => {
  sessionStorage.removeItem('mySubmissions');
};

export default function DataCollectionForm() {
  const [step, setStep] = useState(1);
  const [offices, setOffices] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [filteredOffices, setFilteredOffices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);
  
  const [selectedDivision, setSelectedDivision] = useState('');
  const [selectedOffice, setSelectedOffice] = useState(null);
  const [formData, setFormData] = useState({
    villageName: '',
    gramPanchayat: '',
    houseHolderName: '',
    familyMembers: []
  });
  const [currentMember, setCurrentMember] = useState({
    name: '',
    gender: '',
    age: '',
    country: '',
    state: '',
    city: '',
    posbAc: false,
    posbAcNo: '',
    pli: false,
    pliNo: '',
    rpli: false,
    rpliNo: '',
    hasAadhaar: '',
    remarks: ''
  });
  const [lastSubmittedOffice, setLastSubmittedOffice] = useState(null);
  
  // User passkey authentication
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [enteredPasskey, setEnteredPasskey] = useState('');
  const [passkeyError, setPasskeyError] = useState(false);

  // View submissions modal
  const [showMySubmissions, setShowMySubmissions] = useState(false);
  const [mySubmissions, setMySubmissions] = useState([]);

  // Initialize Firebase with App Check
  useEffect(() => {
    const initFirebase = async () => {
      try {
        // Import Firebase modules
        const firebase = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js');
        const { getDatabase, ref, get, set, push } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-database.js');
        const { getAuth, signInAnonymously } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js');
        const { initializeAppCheck, ReCaptchaV3Provider } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-check.js');
        
        // Initialize Firebase
        const app = firebase.initializeApp(FIREBASE_CONFIG);
        const db = getDatabase(app);
        const auth = getAuth(app);
        
        // Initialize App Check if reCAPTCHA key is provided
        if (RECAPTCHA_SITE_KEY) {
          try {
            const appCheck = initializeAppCheck(app, {
              provider: new ReCaptchaV3Provider(RECAPTCHA_SITE_KEY),
              isTokenAutoRefreshEnabled: true
            });
            console.log('App Check initialized successfully');
          } catch (appCheckError) {
            console.warn('App Check initialization failed:', appCheckError);
            // Continue without App Check - will work in grace period
          }
        } else {
          console.warn('reCAPTCHA site key not configured - App Check disabled');
        }
        
        // Store Firebase instances globally
        window.firebaseApp = app;
        window.firebaseDb = db;
        window.firebaseAuth = auth;
        window.firebaseRef = ref;
        window.firebaseGet = get;
        window.firebaseSet = set;
        window.firebasePush = push;
        window.signInAnonymously = signInAnonymously;
        
        setFirebaseInitialized(true);
        
        // Check if passkey is configured
        if (!USER_PASSKEY) {
          alert('User passkey not configured. Please contact administrator.');
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Firebase initialization error:', error);
        alert('Error connecting to Firebase. Please check your configuration.');
        setLoading(false);
      }
    };

    initFirebase();
  }, []);

  const handlePasskeySubmit = async () => {
    if (enteredPasskey === USER_PASSKEY) {
      setIsAuthenticated(true);
      setPasskeyError(false);
      setLoading(true);
      
      try {
        // Sign in anonymously with Firebase Auth
        await window.signInAnonymously(window.firebaseAuth);
        console.log('Anonymous authentication successful');
        
        // Load office data
        await loadOfficeData();
      } catch (error) {
        console.error('Authentication error:', error);
        alert('Error authenticating: ' + error.message);
      }
      
      setLoading(false);
    } else {
      setPasskeyError(true);
      setEnteredPasskey('');
    }
  };

  const loadOfficeData = async () => {
    try {
      const officesRef = window.firebaseRef(window.firebaseDb, 'offices');
      const snapshot = await window.firebaseGet(officesRef);
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        setOffices(data);
        const uniqueDivisions = [...new Set(data.map(o => o.division_name).filter(Boolean))].sort();
        setDivisions(uniqueDivisions);
      } else {
        alert('No office data found in database. Please contact administrator.');
      }
    } catch (error) {
      console.error('Error loading office data:', error);
      alert('Error loading office data: ' + error.message);
    }
  };

  useEffect(() => {
    if (selectedDivision) {
      const filtered = offices.filter(o => o.division_name === selectedDivision);
      setFilteredOffices(filtered);
    } else {
      setFilteredOffices([]);
    }
  }, [selectedDivision, offices]);

  const addFamilyMember = () => {
    if (!currentMember.name || !currentMember.gender || !currentMember.age || !currentMember.country) {
      alert('Please fill in all required fields (Name, Gender, Age, Country)');
      return;
    }
    
    setFormData({
      ...formData,
      familyMembers: [...formData.familyMembers, { ...currentMember }]
    });
    
    setCurrentMember({
      name: '',
      gender: '',
      age: '',
      country: '',
      state: '',
      city: '',
      posbAc: false,
      posbAcNo: '',
      pli: false,
      pliNo: '',
      rpli: false,
      rpliNo: '',
      hasAadhaar: '',
      remarks: ''
    });
  };

  const removeFamilyMember = (index) => {
    setFormData({
      ...formData,
      familyMembers: formData.familyMembers.filter((_, i) => i !== index)
    });
  };

  const handleSubmit = async () => {
    if (formData.familyMembers.length === 0) {
      alert('Please add at least one family member');
      return;
    }

    setSubmitting(true);

    const submissionData = {
      office: selectedOffice,
      ...formData,
      submittedAt: new Date().toISOString(),
      submittedDate: new Date().toLocaleDateString('en-IN')
    };

    // console.log('Submitting data:', JSON.stringify(submissionData, null, 2));

    try {
      const submissionsRef = window.firebaseRef(window.firebaseDb, 'submissions');
      await window.firebasePush(submissionsRef, submissionData);
      
      // Track last submission time for rate limiting
      const auth = window.firebaseAuth;
      if (auth.currentUser) {
        const userRef = window.firebaseRef(window.firebaseDb, `users/${auth.currentUser.uid}/lastSubmit`);
        await window.firebaseSet(userRef, Date.now());
      }
      
      // Save to session storage for user to view locally
      saveSubmissionToSession(submissionData);
      
      alert('Data submitted successfully! You can view your submissions using the "View My Submissions" button below.');
      
      setLastSubmittedOffice(selectedOffice);
      setStep(1);
      setSelectedDivision(selectedOffice.division_name);
      setSelectedOffice(selectedOffice);
      setFormData({
        villageName: '',
        gramPanchayat: '',
        houseHolderName: '',
        familyMembers: []
      });
    } catch (error) {
      console.error('Submission error:', error);
      
      // Better error messages
      if (error.code === 'PERMISSION_DENIED') {
        alert('Permission denied. You may be submitting too quickly. Please wait a moment and try again.');
      } else {
        alert('Error submitting data: ' + error.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
          <div className="text-center mb-6">
            <Shield className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Access Required</h1>
            <p className="text-gray-600">Please enter the access passkey to continue</p>
          </div>
          
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="text-gray-600 mt-4">Loading...</p>
            </div>
          ) : (
            <>
              <input
                type="password"
                value={enteredPasskey}
                onChange={(e) => {
                  setEnteredPasskey(e.target.value);
                  setPasskeyError(false);
                }}
                onKeyPress={(e) => e.key === 'Enter' && handlePasskeySubmit()}
                placeholder="Enter passkey"
                className={`w-full border ${passkeyError ? 'border-red-500' : 'border-gray-300'} rounded-lg px-4 py-3 mb-4 focus:ring-2 focus:ring-indigo-500 focus:border-transparent`}
                autoFocus
              />
              
              {passkeyError && (
                <p className="text-red-600 text-sm mb-4">Incorrect passkey. Please try again.</p>
              )}
              
              <button
                onClick={handlePasskeySubmit}
                disabled={!USER_PASSKEY}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Access System
              </button>
              
              {!USER_PASSKEY && (
                <p className="text-amber-600 text-sm mt-4 text-center">
                  ⚠️ Passkey not configured. Please contact administrator.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading office data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl overflow-hidden">
          <div className="bg-indigo-600 text-white p-6">
            <h1 className="text-3xl font-bold">Prospective Customer Data Collection</h1>
            <p className="text-indigo-100 mt-1">Assam Circle, Dept of Post</p>
            <div className="mt-4 flex items-center justify-between">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex items-center flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                    step >= s ? 'bg-white text-indigo-600' : 'bg-indigo-500 text-white'
                  }`}>
                    {step > s ? <Check size={20} /> : s}
                  </div>
                  {s < 3 && (
                    <div className={`flex-1 h-1 mx-2 ${
                      step > s ? 'bg-white' : 'bg-indigo-500'
                    }`} />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-2 text-sm">
              {step === 1 && 'Step 1: Select Office'}
              {step === 2 && 'Step 2: Basic Information'}
              {step === 3 && 'Step 3: Family Members'}
            </div>
          </div>

          <div className="p-6">
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Division *
                  </label>
                  <select
                    value={selectedDivision}
                    onChange={(e) => {
                      setSelectedDivision(e.target.value);
                      setSelectedOffice(null);
                    }}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">-- Select Division --</option>
                    {divisions.map((div) => (
                      <option key={div} value={div}>{div}</option>
                    ))}
                  </select>
                </div>

                {selectedDivision && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Office * ({filteredOffices.length} offices)
                    </label>
                    <select
                      value={selectedOffice?.office_id || ''}
                      onChange={(e) => {
                        const office = filteredOffices.find(o => o.office_id === e.target.value);
                        setSelectedOffice(office);
                      }}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="">-- Select Office --</option>
                      {filteredOffices.map((office) => (
                        <option key={office.office_id} value={office.office_id}>
                          {office.office_name} - {office.pincode}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {selectedOffice && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-lg mb-3 text-gray-800">Office Details</h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="font-medium">Office Name:</span> {selectedOffice.office_name}</div>
                      <div><span className="font-medium">Office ID:</span> {selectedOffice.office_id}</div>
                      <div><span className="font-medium">Pincode:</span> {selectedOffice.pincode}</div>
                      <div><span className="font-medium">State:</span> {selectedOffice.state_name}</div>
                      <div><span className="font-medium">Division:</span> {selectedOffice.division_name}</div>
                      <div><span className="font-medium">Sub Division:</span> {selectedOffice.sub_division_name}</div>
                      <div className="col-span-2"><span className="font-medium">Address:</span> {selectedOffice.office_address1}</div>
                    </div>
                    <button
                      onClick={() => setStep(2)}
                      className="mt-4 w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition flex items-center justify-center"
                    >
                      Confirm & Proceed <ChevronRight className="ml-2" size={20} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Village Name *
                  </label>
                  <input
                    type="text"
                    value={formData.villageName}
                    onChange={(e) => setFormData({ ...formData, villageName: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Name of Gram Panchayat *
                  </label>
                  <input
                    type="text"
                    value={formData.gramPanchayat}
                    onChange={(e) => setFormData({ ...formData, gramPanchayat: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    House Holder's Name *
                  </label>
                  <input
                    type="text"
                    value={formData.houseHolderName}
                    onChange={(e) => setFormData({ ...formData, houseHolderName: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setStep(1)}
                    className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition flex items-center justify-center"
                  >
                    <ChevronLeft className="mr-2" size={20} /> Back
                  </button>
                  <button
                    onClick={() => {
                      if (!formData.villageName || !formData.gramPanchayat || !formData.houseHolderName) {
                        alert('Please fill in all required fields');
                        return;
                      }
                      setStep(3);
                    }}
                    className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition flex items-center justify-center"
                  >
                    Next <ChevronRight className="ml-2" size={20} />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-lg mb-2 text-blue-900">Add Family Member</h3>
                  
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                      <input
                        type="text"
                        value={currentMember.name}
                        onChange={(e) => setCurrentMember({ ...currentMember, name: e.target.value })}
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Gender *</label>
                      <select
                        value={currentMember.gender}
                        onChange={(e) => setCurrentMember({ ...currentMember, gender: e.target.value })}
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                      >
                        <option value="">Select</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Age *</label>
                      <input
                        type="number"
                        value={currentMember.age}
                        onChange={(e) => setCurrentMember({ ...currentMember, age: e.target.value })}
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Country *</label>
                      <input
                        type="text"
                        value={currentMember.country}
                        onChange={(e) => setCurrentMember({ ...currentMember, country: e.target.value })}
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                      />
                    </div>
                    {currentMember.country.toLowerCase() === 'india' && (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                          <input
                            type="text"
                            value={currentMember.state}
                            onChange={(e) => setCurrentMember({ ...currentMember, state: e.target.value })}
                            className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                          <input
                            type="text"
                            value={currentMember.city}
                            onChange={(e) => setCurrentMember({ ...currentMember, city: e.target.value })}
                            className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="border-t pt-4 space-y-3">
                    <div className="flex items-center gap-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={currentMember.posbAc}
                          onChange={(e) => setCurrentMember({ ...currentMember, posbAc: e.target.checked })}
                          className="mr-2"
                        />
                        <span className="text-sm">POSB AC</span>
                      </label>
                      {currentMember.posbAc && (
                        <input
                          type="text"
                          placeholder="Account Number"
                          value={currentMember.posbAcNo}
                          onChange={(e) => setCurrentMember({ ...currentMember, posbAcNo: e.target.value })}
                          className="flex-1 border border-gray-300 rounded px-3 py-1 text-sm"
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={currentMember.pli}
                          onChange={(e) => setCurrentMember({ ...currentMember, pli: e.target.checked })}
                          className="mr-2"
                        />
                        <span className="text-sm">PLI</span>
                      </label>
                      {currentMember.pli && (
                        <input
                          type="text"
                          placeholder="Account Number"
                          value={currentMember.pliNo}
                          onChange={(e) => setCurrentMember({ ...currentMember, pliNo: e.target.value })}
                          className="flex-1 border border-gray-300 rounded px-3 py-1 text-sm"
                        />
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={currentMember.rpli}
                          onChange={(e) => setCurrentMember({ ...currentMember, rpli: e.target.checked })}
                          className="mr-2"
                        />
                        <span className="text-sm">RPLI</span>
                      </label>
                      {currentMember.rpli && (
                        <input
                          type="text"
                          placeholder="Account Number"
                          value={currentMember.rpliNo}
                          onChange={(e) => setCurrentMember({ ...currentMember, rpliNo: e.target.value })}
                          className="flex-1 border border-gray-300 rounded px-3 py-1 text-sm"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Has Aadhaar?</label>
                      <select
                        value={currentMember.hasAadhaar}
                        onChange={(e) => setCurrentMember({ ...currentMember, hasAadhaar: e.target.value })}
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                      >
                        <option value="">Select</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                      <textarea
                        value={currentMember.remarks}
                        onChange={(e) => setCurrentMember({ ...currentMember, remarks: e.target.value })}
                        rows="2"
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <button
                    onClick={addFamilyMember}
                    className="mt-4 w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition flex items-center justify-center"
                  >
                    <Plus className="mr-2" size={20} /> Add Family Member
                  </button>
                </div>

                {formData.familyMembers.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-lg mb-3">Added Family Members ({formData.familyMembers.length})</h3>
                    <div className="space-y-3">
                      {formData.familyMembers.map((member, index) => (
                        <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-medium">{member.name}</p>
                              <p className="text-sm text-gray-600">{member.gender}, {member.age} years, {member.country}</p>
                            </div>
                            <button
                              onClick={() => removeFamilyMember(index)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                          {(member.posbAc || member.pli || member.rpli) && (
                            <div className="text-sm text-gray-700 mt-2">
                              {member.posbAc && <span className="mr-3">POSB: {member.posbAcNo}</span>}
                              {member.pli && <span className="mr-3">PLI: {member.pliNo}</span>}
                              {member.rpli && <span>RPLI: {member.rpliNo}</span>}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setStep(2)}
                    disabled={submitting}
                    className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition flex items-center justify-center disabled:opacity-50"
                  >
                    <ChevronLeft className="mr-2" size={20} /> Back
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition flex items-center justify-center disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Check className="mr-2" size={20} /> Submit
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* View My Submissions and Clear Data Buttons */}
        <div className="mt-4 flex gap-3">
          <button
            onClick={() => {
              setMySubmissions(getSessionSubmissions());
              setShowMySubmissions(true);
            }}
            className="flex-1 bg-white text-indigo-600 border-2 border-indigo-600 py-3 rounded-lg hover:bg-indigo-50 transition font-medium shadow"
          >
            View My Submissions ({getSessionSubmissions().length})
          </button>
          <button
            onClick={() => {
              if (confirm('Clear all locally stored submissions? This will not delete data from the server.')) {
                clearSessionSubmissions();
                alert('Local submissions cleared');
              }
            }}
            className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition font-medium shadow"
          >
            Clear Local Data
          </button>
        </div>

        {/* My Submissions Modal */}
        {showMySubmissions && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-indigo-600 text-white p-6 flex justify-between items-center">
                <h2 className="text-2xl font-bold">My Submissions ({mySubmissions.length})</h2>
                <button
                  onClick={() => setShowMySubmissions(false)}
                  className="text-white hover:text-indigo-200 text-3xl font-bold leading-none"
                >
                  ×
                </button>
              </div>
              <div className="p-6">
                {mySubmissions.length === 0 ? (
                  <p className="text-gray-600 text-center py-8">No submissions yet</p>
                ) : (
                  <div className="space-y-4">
                    {mySubmissions.map((submission, index) => (
                      <div key={submission.id || index} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div><span className="font-medium">Office:</span> {submission.office?.office_name}</div>
                          <div><span className="font-medium">Village:</span> {submission.villageName}</div>
                          <div><span className="font-medium">Gram Panchayat:</span> {submission.gramPanchayat}</div>
                          <div><span className="font-medium">House Holder:</span> {submission.houseHolderName}</div>
                          <div className="col-span-2"><span className="font-medium">Submitted:</span> {new Date(submission.submittedAt).toLocaleString('en-IN')}</div>
                        </div>
                        <div className="border-t pt-3 mt-3">
                          <p className="font-medium mb-2">Family Members ({submission.familyMembers?.length || 0}):</p>
                          <div className="space-y-2">
                            {submission.familyMembers?.map((member, idx) => (
                              <div key={idx} className="text-sm bg-white p-2 rounded border border-gray-200">
                                <span className="font-medium">{member.name}</span> - {member.gender}, {member.age} years, {member.country}
                                {(member.posbAc || member.pli || member.rpli) && (
                                  <div className="text-xs text-gray-600 mt-1">
                                    {member.posbAc && <span className="mr-2">POSB: {member.posbAcNo}</span>}
                                    {member.pli && <span className="mr-2">PLI: {member.pliNo}</span>}
                                    {member.rpli && <span>RPLI: {member.rpliNo}</span>}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}