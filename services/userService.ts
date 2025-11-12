import { db } from './firebase';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { incrementUserCount } from './trackingService';

interface User {
    id: string;
    name: string;
    picture: string;
}

interface GoogleCredentialResponse {
    credential?: string;
}

interface ProcessedSignInResult {
    user?: User;
    trialExpired?: boolean;
}
  
export const processGoogleSignIn = async (response: GoogleCredentialResponse): Promise<ProcessedSignInResult | null> => {
    if (!response.credential) {
        console.warn("Google Sign-In response did not contain a credential.");
        return null;
    }
    
    try {
        const base64Url = response.credential.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        
        const decoded = JSON.parse(jsonPayload);
        
        const userId = decoded.sub;
        const userName = decoded.given_name || decoded.name;
        
        if (!userId || !userName) {
            console.error("Decoded JWT token is missing 'sub' or 'name' fields.");
            return null;
        }

        const userDocRef = db.collection('users').doc(userId);
        const userDoc = await userDocRef.get();

        const THREE_DAYS_IN_MS = 3 * 24 * 60 * 60 * 1000;

        if (userDoc.exists) {
            // Returning user
            const userData = userDoc.data();
            if (userData && userData.firstLogin) {
                const firstLoginDate = userData.firstLogin.toDate();
                const now = new Date();
                
                if (now.getTime() - firstLoginDate.getTime() > THREE_DAYS_IN_MS) {
                    // Trial expired
                    return { trialExpired: true };
                } else {
                    // Trial active, update last login
                    await userDocRef.update({ lastLogin: firebase.firestore.FieldValue.serverTimestamp() });
                }
            } else {
                // Existing user without a trial start date, so start it now
                await userDocRef.update({
                    lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
                    firstLogin: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
        } else {
            // New user
            await incrementUserCount();
            await userDocRef.set({
                name: userName,
                lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
                firstLogin: firebase.firestore.FieldValue.serverTimestamp()
            });
        }

        // If we've reached here, the trial is active or just started.
        return {
            user: {
                id: userId,
                name: userName,
                picture: decoded.picture || ''
            }
        };

    } catch (error) {
        console.error("Error processing Google Sign-In:", error);
        return null;
    }
};
