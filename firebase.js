// firebase.js
import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDsfz0FK31RgHbhVSl0UKHvph6dHM6QZSk",
  authDomain: "esp32temp1-5784c.firebaseapp.com",
  databaseURL: "https://esp32temp1-5784c-default-rtdb.firebaseio.com",
  projectId: "esp32temp1-5784c",
  storageBucket: "esp32temp1-5784c.firebasestorage.app",
  messagingSenderId: "933588171517",
  appId: "1:933588171517:web:4fdb66700811e50074dc94"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export { db, ref, onValue };
