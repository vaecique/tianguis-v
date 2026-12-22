import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCSwI4gNkY2PCt_KbUcL69vc7k8C4ylFSc",
  authDomain: "tianguis-merida-7aef8.firebaseapp.com",
  projectId: "tianguis-merida-7aef8",
  storageBucket: "tianguis-merida-7aef8.firebasestorage.app",
  messagingSenderId: "734038979981",
  appId: "1:734038979981:web:22a5e713257ab6bc1339c4"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
