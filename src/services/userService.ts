import {
  db,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  limit,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { UserProfile, UserOrderRecord } from '../types/user';

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (!userId) return null;
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  if (!profile.id) return;
  const path = `users/${profile.id}`;
  try {
    const cleanData: Record<string, unknown> = {
      id: profile.id,
      email: profile.email || '',
      displayName: profile.displayName || '',
      updatedAt: new Date().toISOString(),
    };
    if (profile.photoURL) cleanData.photoURL = profile.photoURL;
    if (profile.phone) cleanData.phone = profile.phone;
    if (profile.address) cleanData.address = profile.address;
    if (profile.zone) cleanData.zone = profile.zone;
    if (profile.provider) cleanData.provider = profile.provider;
    if (Array.isArray(profile.wishlist)) cleanData.wishlist = profile.wishlist.slice(0, 50);
    if (profile.createdAt) cleanData.createdAt = profile.createdAt;
    else cleanData.createdAt = new Date().toISOString();

    await setDoc(doc(db, 'users', profile.id), cleanData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  userId: string,
  partial: Partial<UserProfile>
): Promise<void> {
  if (!userId) return;
  const path = `users/${userId}`;
  try {
    const cleanPartial: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };
    if (partial.displayName !== undefined) cleanPartial.displayName = partial.displayName;
    if (partial.phone !== undefined) cleanPartial.phone = partial.phone;
    if (partial.address !== undefined) cleanPartial.address = partial.address;
    if (partial.zone !== undefined) cleanPartial.zone = partial.zone;
    if (partial.wishlist !== undefined)
      cleanPartial.wishlist = partial.wishlist.slice(0, 50);

    await updateDoc(doc(db, 'users', userId), cleanPartial);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserOrders(userId: string): Promise<UserOrderRecord[]> {
  if (!userId) return [];
  const path = `users/${userId}/orders`;
  try {
    const q = query(collection(db, 'users', userId, 'orders'), limit(50));
    const snap = await getDocs(q);
    const orders: UserOrderRecord[] = [];
    snap.forEach((d) => {
      orders.push({ id: d.id, ...(d.data() as UserOrderRecord) });
    });
    // Sort descending by creation
    orders.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return orders;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordUserOrder(
  userId: string,
  order: UserOrderRecord
): Promise<void> {
  if (!userId || !order.ref) return;
  const path = `users/${userId}/orders/${order.ref}`;
  try {
    const cleanOrder: Record<string, unknown> = {
      ref: order.ref,
      userId,
      items: order.items || '',
      total: order.total || 0,
      status: order.status || 'pending',
      createdAt: order.createdAt || new Date().toISOString(),
    };
    if (order.zone) cleanOrder.zone = order.zone;
    if (order.address) cleanOrder.address = order.address;
    if (order.phone) cleanOrder.phone = order.phone;
    if (order.lineItems) cleanOrder.lineItems = order.lineItems;

    await setDoc(doc(db, 'users', userId, 'orders', order.ref), cleanOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
