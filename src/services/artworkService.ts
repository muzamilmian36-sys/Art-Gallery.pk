import { Artwork } from '../types';
import { db } from '../firebase';
import { 
  collection, 
  getDocs, 
  getDoc, 
  doc, 
  query, 
  where, 
  orderBy, 
  limit as firestoreLimit,
  Query,
  DocumentData
} from 'firebase/firestore';

// Get all artworks from Firestore
export async function fetchArtworks(filters?: {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: string;
  limit?: number;
}): Promise<Artwork[]> {
  try {
    const artworksRef = collection(db, 'artworks');
    let q: Query<DocumentData> = artworksRef;

    // Apply filters
    if (filters?.category && filters.category !== 'all') {
      q = query(q, where('category', '==', filters.category));
    }

    // Apply sorting
    if (filters?.sortBy) {
      q = query(q, orderBy(filters.sortBy, 'desc'));
    } else {
      q = query(q, orderBy('createdAt', 'desc'));
    }

    // Apply limit
    if (filters?.limit) {
      q = query(q, firestoreLimit(filters.limit));
    }

    const snapshot = await getDocs(q);
    let artworks = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Artwork));

    // Client-side price filtering (to avoid composite index)
    if (filters?.minPrice !== undefined) {
      artworks = artworks.filter(a => a.price >= filters.minPrice!);
    }
    if (filters?.maxPrice !== undefined) {
      artworks = artworks.filter(a => a.price <= filters.maxPrice!);
    }

    return artworks;
  } catch (error) {
    console.error('Error fetching artworks:', error);
    return [];
  }
}

// Get single artwork by ID
export async function fetchArtworkById(id: string): Promise<Artwork | null> {
  try {
    const artworkRef = doc(db, 'artworks', id);
    const artworkSnap = await getDoc(artworkRef);
    
    if (!artworkSnap.exists()) {
      return null;
    }

    return {
      id: artworkSnap.id,
      ...artworkSnap.data()
    } as Artwork;
  } catch (error) {
    console.error('Error fetching artwork:', error);
    return null;
  }
}

// Create new artwork (requires authentication)
export async function createArtwork(
  artworkData: Omit<Artwork, 'id' | 'createdAt' | 'updatedAt'>,
  _authToken?: string
): Promise<{ success: boolean; artwork?: Artwork; error?: string }> {
  try {
    const { addDoc, collection, serverTimestamp } = await import('firebase/firestore');
    const { auth } = await import('../firebase');
    
    const user = auth.currentUser;
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    const newArtwork = {
      ...artworkData,
      sellerId: user.uid,
      status: 'active',
      views: 0,
      likes: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, 'artworks'), newArtwork);
    
    return { 
      success: true, 
      artwork: { 
        id: docRef.id, 
        ...newArtwork,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Artwork 
    };
  } catch (error: any) {
    console.error('Error creating artwork:', error);
    return { success: false, error: error.message };
  }
}

// Update artwork (requires authentication)
export async function updateArtworkInDB(
  artworkId: string,
  updates: Partial<Artwork>,
  _authToken?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { updateDoc, doc, setDoc, getDoc, serverTimestamp } = await import('firebase/firestore');
    
    const artworkRef = doc(db, 'artworks', artworkId);
    
    // Check if document exists
    const docSnap = await getDoc(artworkRef);
    
    if (!docSnap.exists()) {
      console.warn('⚠️ Document does not exist, creating new document with ID:', artworkId);
      
      // Create the document if it doesn't exist
      // Ensure id field matches document ID
      await setDoc(artworkRef, {
        ...updates,
        id: artworkId, // Explicitly set the id field
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      
      console.log('✅ Created new document in Firestore with ID:', artworkId);
      return { success: true };
    }
    
    // Document exists, update it
    await updateDoc(artworkRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });

    return { success: true };
  } catch (error: any) {
    console.error('Error updating artwork:', error);
    return { success: false, error: error.message };
  }
}

// Delete artwork (requires authentication)
export async function deleteArtwork(
  artworkId: string,
  _authToken?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { deleteDoc, doc } = await import('firebase/firestore');
    
    const artworkRef = doc(db, 'artworks', artworkId);
    await deleteDoc(artworkRef);

    return { success: true };
  } catch (error: any) {
    console.error('Error deleting artwork:', error);
    return { success: false, error: error.message };
  }
}

// Like/Unlike artwork (requires authentication)
export async function toggleArtworkLike(
  artworkId: string,
  _authToken?: string
): Promise<{ success: boolean; liked?: boolean; error?: string }> {
  try {
    const { updateDoc, doc, increment, getDoc } = await import('firebase/firestore');
    const { auth } = await import('../firebase');
    
    const user = auth.currentUser;
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    const artworkRef = doc(db, 'artworks', artworkId);
    const artworkSnap = await getDoc(artworkRef);
    
    if (!artworkSnap.exists()) {
      return { success: false, error: 'Artwork not found' };
    }

    const currentLikes = artworkSnap.data().likes || 0;
    const liked = currentLikes > 0;
    
    await updateDoc(artworkRef, {
      likes: increment(liked ? -1 : 1),
    });

    return { success: true, liked: !liked };
  } catch (error: any) {
    console.error('Error toggling like:', error);
    return { success: false, error: error.message };
  }
}
