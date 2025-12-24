import { auth, db } from "./firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";

// SIGN UP
export async function signup(name, email, password, role) {
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  const user = userCredential.user;

  await setDoc(doc(db, "users", user.uid), {
    name,
    email,
    role
  });

  return user;
}

// LOGIN
export async function login(email, password) {
  const userCredential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  const user = userCredential.user;

  const docSnap = await getDoc(doc(db, "users", user.uid));
  const userData = docSnap.data();

  return { user, role: userData.role };
}

// GOOGLE SIGN-IN
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  const user = result.user;

  const userRef = doc(db, "users", user.uid);
  const docSnap = await getDoc(userRef);

  // If user doc doesn't exist, create one with default role 'student'
  if (!docSnap.exists()) {
    await setDoc(userRef, {
      name: user.displayName || user.email,
      email: user.email,
      role: 'student'
    });
    return { user, role: 'student' };
  }

  const userData = docSnap.data();
  return { user, role: userData.role };
}
