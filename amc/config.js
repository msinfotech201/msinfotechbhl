import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {initializeAuth,browserSessionPersistence,browserPopupRedirectResolver} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
export const firebaseConfig = {
  apiKey: "AIzaSyCiAIjnkx_aLNo0mQmBBv9bAepUh-hEW3M",
  authDomain: "msinfotech-f0035.firebaseapp.com",
  projectId: "msinfotech-f0035",
  storageBucket: "msinfotech-f0035.firebasestorage.app",
  messagingSenderId: "221056338754",
  appId: "1:221056338754:web:ec176d199af1a8bac896db",
  measurementId: "G-85ND1N2WK0"
};

initializeAuth(initializeApp(firebaseConfig),{persistence:browserSessionPersistence,popupRedirectResolver:browserPopupRedirectResolver});
