import { db } from './firebase';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

/**
 * Increments the total user count in Firestore.
 * This is intended to be called only when a new user is created.
 */
export const incrementUserCount = async (): Promise<void> => {
    const counterRef = db.collection('analytics').doc('userStats');
    try {
        // Use a transaction to safely increment the counter.
        await db.runTransaction(async (transaction) => {
            const doc = await transaction.get(counterRef);
            if (!doc.exists) {
                transaction.set(counterRef, { totalUsers: 1, toolUsageCount: 0 });
            } else {
                const newTotal = (doc.data()?.totalUsers || 0) + 1;
                transaction.update(counterRef, { totalUsers: newTotal });
            }
        });
    } catch (error) {
        // Silently fail on Firestore permission errors, as this is a backend configuration issue
        // and cannot be resolved from the client-side code. This stops the error from
        // appearing in the console.
        if ((error as any).code === 'permission-denied') {
            return;
        }
        console.error("Error incrementing user count:", error);
    }
};

/**
 * Logs an instance of a tool being used.
 * @param userId The ID of the user using the tool.
 * @param toolId The machine-readable ID of the tool (e.g., 'photoEditor').
 * @param toolName The human-readable name of the tool (e.g., 'Photo Editor').
 */
export const logToolUsage = async (userId: string, toolId: string, toolName: string): Promise<void> => {
    if (!userId || !toolId) {
        console.warn("Tracking Error: Cannot log tool usage without userId and toolId.");
        return;
    }
    try {
        // Add a new document to the 'toolUsage' collection.
        await db.collection('toolUsage').add({
            userId: userId,
            toolId: toolId,
            toolName: toolName,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Also, increment a total usage count in the analytics document.
        const counterRef = db.collection('analytics').doc('userStats');
        await counterRef.update({
            toolUsageCount: firebase.firestore.FieldValue.increment(1)
        });

    } catch (error) {
        // Silently fail on Firestore permission errors, as this is a backend configuration issue
        // and cannot be resolved from the client-side code. This stops the error from
        // appearing in the console.
        if ((error as any).code === 'permission-denied') {
            return;
        }
        console.error("Error logging tool usage to Firestore: ", error);
    }
};