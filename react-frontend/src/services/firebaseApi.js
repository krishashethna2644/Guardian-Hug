import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Assets API
export const firebaseAssetsAPI = {
  getByOwner: async (ownerId) => {
    const q = query(collection(db, 'assets'), where('ownerId', '==', ownerId));
    const snapshot = await getDocs(q);
    return { data: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) };
  },
  
  create: async (ownerId, assetData) => {
    const docRef = await addDoc(collection(db, 'assets'), {
      ...assetData,
      ownerId,
      createdAt: new Date()
    });
    return { data: { id: docRef.id, ...assetData } };
  },
  
  update: async (id, assetData) => {
    await updateDoc(doc(db, 'assets', id), assetData);
    return { data: { id, ...assetData } };
  },
  
  delete: async (id) => {
    await deleteDoc(doc(db, 'assets', id));
    return { data: { success: true } };
  }
};

// Beneficiaries API
export const firebaseBeneficiariesAPI = {
  getByOwner: async (ownerId) => {
    const q = query(collection(db, 'beneficiaries'), where('ownerId', '==', ownerId));
    const snapshot = await getDocs(q);
    return { data: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) };
  },
  
  create: async (ownerId, beneficiaryData) => {
    const docRef = await addDoc(collection(db, 'beneficiaries'), {
      ...beneficiaryData,
      ownerId,
      createdAt: new Date(),
      status: 'Active'
    });
    return { data: { id: docRef.id, ...beneficiaryData } };
  },
  
  delete: async (id) => {
    await deleteDoc(doc(db, 'beneficiaries', id));
    return { data: { success: true } };
  }
};

// Users API
export const firebaseUsersAPI = {
  getProfile: async (userId) => {
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return { data: { id: docSnap.id, ...docSnap.data() } };
    }
    throw new Error('User not found');
  },
  
  updateProfile: async (userId, userData) => {
    await updateDoc(doc(db, 'users', userId), userData);
    return { data: { id: userId, ...userData } };
  }
};