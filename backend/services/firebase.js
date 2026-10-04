import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

const FIREBASE_PROJECT_ID = 'prajwal-app-93d3f';
const FIREBASE_CLIENT_EMAIL = 'firebase-adminsdk-fbsvc@prajwal-app-93d3f.iam.gserviceaccount.com';
const FIREBASE_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCcqpyJQ2B9M0bl
UfHCQLbE9JXHc9nHlau2BkchuKTWmr75xtO76y3l4szm4nK2sptzxjFKBOAW03UM
DTgleMw9wdcuCqM/xjPCic2ZkFTZ0BLT6QZ8qAMi2APBJ+WbHHqfXI7TNe8dw+z3
DhGrvffGZOQIJgWWYU1iuYIVIiRgYWmwJZLPYcRd3G9k3qUaFQU5uX0jWlOwCp7P
Ncf9ENys1tixDTCsCXUS1xDw/jx+s8XwaeyUtc2Eolc/j6XarM5y7aXs6YLFhuey
06ohKADHcjveyK/0+D1xLs19TjYZ0JXGNbmuoq5mgm09xquYTUpZ1sRD25kjJ3s1
bfdhuXHPAgMBAAECggEARsgYgDWmPvqvUcVTloGZcePVVe9EGhXHpi4w7g3Xv7Pb
i8smd3UaYA43qCrwTBXnAQgu1bPdMMLp03+XeeqZUF+nIgChYBti4EZVU0ev5lbJ
Yt+Z1DEudYwmKhsl9A4KYry1NLzd41NVWQuMtUzXSNXlZr8S8C3XAj8xA+5QhBBZ
6pFYfIqRPXEL7gQHgO9CwBBjGq/nDwwctni8qTcf/vd1VyTbJr3gqx60VDkdLeCe
jACr/reg6lu9XFQ7OAwjuGczB/hEjEoM/x+d72caelws/rlo/ULjsEeavvV+m0sT
isX3ihr7hnQSY7AZUZZZ/6PMjsSfGHt6QZRc7dPcuQKBgQDME6wkxam6BGEg0Z+j
Wh1zNDxrv5OquSPs2fuCBIUFnUMAOl3aw+t/LJd+1BIAVPlH/9OfxV5wqieB5PnN
zyCaDRfiRZrNtKfU1GfZnNcblnq9zJwOugSvynJkbOxYQFaqlg3UvzdAildEtnVC
gT0vG3Iv4pzFoz0tH/tHorJmeQKBgQDEhungqnrVd4uTRB+uw0R7hIr0wQRzMAOq
TAUJa3jfn7EQ4r1FKcK1XL/w2LCnHwW2MotqNysiMy9lcgTojU98mV+vDr+Yp7Ki
wZuYbk/ZpAU5LnkdGkD0uL0My3AhuLGfBO5DM1iD4bJgdxOrlpVxPW9YqYgyPGYk
Yl1vVBaohwKBgQDGpwO0C+Fq3OZ7XvKpvYfbY+bI8ATbdDtfTNXBu4qNa4cUCrzf
vkVYV1zlLaSURCMgjgw/g42p2Eh67hyo1c4jh0lPjnfhc9DHoTeyIjVWeoXiifED
eNolEMmHrmvmgEKc7VJrXPN41PGcRowgf9PCLlJaAJqg3IUpju84zUwh6QKBgHm5
VoLhFNPDB6BfQYBtUa1vmuGd67OsuZhxHW1HyUY5EuLyjWiZRRAwMnJqxH++pzsC
c3eGVCEKswCSbpfbbrAuDyXObL2QoQROBqGTMcIL5XBVaI6uBC2Pfwi9uOYqD1n/
I9RbqSeGU4WMO5K74jQRaTXxS3pSDrHaeyTJYH9hAoGAdedggoYcDKv8FESQv5hH
gXMGhK8cO6D7d7AMieXcUzUxD1wPysqopnaKV220lKDsRwXved2G7M3RHcpWGv+h
sliZOuxzQzZ99ke8M0r1kM4QwjJ6HG/+0WGzjCTXSH3lU4IwDmKv5K8Gm8LBRPIR
7vbdq+LiPD7TIJrB2dFqC/g=
-----END PRIVATE KEY-----`;

let db;

try {
  initializeApp({
    credential: cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY,
    })
  });
  db = getFirestore();
  console.log('Firebase initialized successfully');
} catch (error) {
  console.error('Firebase init error:', error.message);
  db = {
    collection: () => ({
      doc: () => ({
        set: () => Promise.resolve(),
        update: () => Promise.resolve(),
        get: () => Promise.resolve({ exists: false, data: () => ({}) }),
      })
    })
  };
}

export async function saveTransaction(transactionData) {
  try {
    const docRef = db.collection('Transactions').doc();  // FIXED: Changed from 'transactions' to 'Transactions'
    await docRef.set({
      ...transactionData,
      createdAt: FieldValue.serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error('Error saving transaction:', error);
    throw error;
  }
}

export async function updateTransaction(transactionId, updateData) {
  try {
    await db.collection('Transactions').doc(transactionId).update({  // FIXED: Changed from 'transactions' to 'Transactions'
      ...updateData,
      updatedAt: FieldValue.serverTimestamp()
    });
    return true;
  } catch (error) {
    console.error('Error updating transaction:', error);
    throw error;
  }
}

export async function getTransactionsByUserId(userId) {
  try {
    const snapshot = await db.collection('Transactions')  // FIXED: Changed from 'transactions' to 'Transactions'
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();
    const transactions = [];
    snapshot.forEach(doc => {
      transactions.push({ id: doc.id, ...doc.data() });
    });
    return transactions;
  } catch (error) {
    console.error('Error getting transactions:', error);
    throw error;
  }
}

export async function saveUser(userData) {
  try {
    const docRef = db.collection('users').doc(userData.userId);
    await docRef.set({
      ...userData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    return userData.userId;
  } catch (error) {
    console.error('Error saving user:', error);
    throw error;
  }
}

export async function getUser(userId) {
  try {
    const docRef = db.collection('users').doc(userId);
    const docSnap = await docRef.get();
    if (docSnap.exists) return docSnap.data();
    return null;
  } catch (error) {
    console.error('Error getting user:', error);
    throw error;
  }
}

export async function updateUser(userId, updateData) {
  try {
    await db.collection('users').doc(userId).update({
      ...updateData,
      updatedAt: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
}

export { db };