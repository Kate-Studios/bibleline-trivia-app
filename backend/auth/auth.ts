import { api, APIError, Header, Gateway, Query } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { authHandler } from "encore.dev/auth";
import { getAuthData } from "~encore/auth";
import { secret } from "encore.dev/config";
import { createClerkClient, verifyToken } from "@clerk/backend";

// Define secrets for Clerk. You need to set this in the Encore dashboard.
const clerkSecretKey = secret("ClerkSecretKey");

// Initialize Clerk client
const clerkClient = createClerkClient({ secretKey: clerkSecretKey() });

const db = new SQLDatabase("auth", {
  migrations: "./migrations",
});

// The User type for our application's user model in the database.
export interface User {
  id: string;
  username: string;
  email: string;
  xp: number;
  streak: number;
  isPremium: boolean;
  createdAt: Date;
  imageUrl?: string;
  lastPlayedAt?: Date | null;
}

// UserProfile is the shape of the user data returned by the getProfile API.
export interface UserProfile extends User {}

// AuthData is the data associated with an authenticated user.
// Encore automatically makes this available in endpoints that have `auth: true`.
export interface AuthData {
  userID: string;
  username: string;
  isPremium: boolean;
}

// Auth parameters interface using Header type
interface AuthParams {
  authorization?: Header<"Authorization">;
}

// The auth handler is responsible for authenticating requests.
// It's used by Encore's API gateway to protect endpoints.
export const handler = authHandler<AuthParams, AuthData>(async (params) => {
  const token = params.authorization?.replace("Bearer ", "");
  if (!token) {
    throw APIError.unauthenticated("missing token");
  }

  let claims;
  try {
    // Verify the token with Clerk
    console.log('Verifying Clerk token, length:', token.length);
    claims = await verifyToken(token, { 
      secretKey: clerkSecretKey(),
      // Don't restrict authorized parties in development mode
      // This allows tokens from any origin during development
      // In production, you should restrict this to your actual domains
    });
    console.log('Token verification successful, claims:', { sub: claims.sub, aud: claims.aud });
  } catch (err: any) {
    console.error('Clerk token verification failed:', {
      error: err.message,
      tokenLength: token.length,
      tokenStart: token.substring(0, 20) + '...',
      errorDetails: err
    });
    throw APIError.unauthenticated("invalid token", new Error(err.message));
  }

  if (!claims.sub) {
    throw APIError.unauthenticated("invalid token: missing sub");
  }

  // Get user data from database for the auth context
  const user = await db.queryRow<{ username: string; is_premium: boolean }>`
    SELECT username, is_premium FROM users WHERE id = ${claims.sub}
  `;

  // If user doesn't exist in our DB yet, use fallback values
  const username: string = user?.username || (typeof claims.username === 'string' ? claims.username : null) || (claims.email as string)?.split('@')[0] || 'Anonymous';
  const isPremium: boolean = user?.is_premium || false;

  return {
    userID: claims.sub,
    username: username,
    isPremium: isPremium,
  };
});

// Configure the API gateway to use the auth handler.
export const gateway = new Gateway({ authHandler: handler });

// syncUser is called by the frontend after a user signs in with Clerk.
// It creates or updates the user in our local database.
export const syncUser = api<void, { user: User }>(
  { auth: true, expose: true, method: "POST", path: "/auth/sync" },
  async () => {
    const auth = getAuthData()!;
    
    try {
      const clerkUser = await clerkClient.users.getUser(auth.userID);

      if (!clerkUser || !clerkUser.primaryEmailAddress) {
        console.error('Failed to fetch user from Clerk:', auth.userID);
        throw APIError.internal("failed to sync user: could not fetch user from Clerk");
      }

      // Use COALESCE to handle potentially null username from Clerk
      const username = clerkUser.username || clerkUser.firstName || clerkUser.primaryEmailAddress.emailAddress.split('@')[0];

      console.log('Syncing user to database:', { id: clerkUser.id, username, email: clerkUser.primaryEmailAddress.emailAddress });

      const user = await db.queryRow<User>`
        INSERT INTO users (id, username, email, image_url, created_at)
        VALUES (${clerkUser.id}, ${username}, ${clerkUser.primaryEmailAddress.emailAddress}, ${clerkUser.imageUrl}, ${new Date(clerkUser.createdAt)})
        ON CONFLICT (id) DO UPDATE SET
          username = EXCLUDED.username,
          email = EXCLUDED.email,
          image_url = EXCLUDED.image_url
        RETURNING id, username, email, xp, streak, is_premium as "isPremium", created_at as "createdAt", image_url as "imageUrl", last_played_at as "lastPlayedAt"
      `;

      if (!user) {
        throw APIError.internal("failed to create or update user in database");
      }

      console.log('User synced successfully:', user);
      return { user };
    } catch (error: any) {
      console.error('Error in syncUser:', error);
      if (error.code) {
        throw error; // Re-throw APIError
      }
      throw APIError.internal("failed to sync user", new Error(error.message));
    }
  }
);

// Retrieves the user's profile information.
export const getProfile = api<void, UserProfile>(
  { expose: true, method: "GET", path: "/auth/profile", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    console.log('Getting profile for user:', authData.userID);
    
    const profile = await db.queryRow<UserProfile>`
      SELECT id, username, email, xp, streak, is_premium as "isPremium", created_at as "createdAt", last_played_at as "lastPlayedAt", image_url as "imageUrl"
      FROM users WHERE id = ${authData.userID}
    `;

    if (!profile) {
      console.error('User profile not found:', authData.userID);
      throw APIError.notFound("User not found");
    }

    console.log('Profile retrieved successfully:', profile);
    return profile;
  }
);

export interface UpdateXPRequest {
  xpGained: number;
}

export interface UpdateXPResponse {
  newXP: number;
  levelUp: boolean;
}

// Updates user XP and handles level-up logic.
export const updateXP = api<UpdateXPRequest, UpdateXPResponse>(
  { expose: true, method: "POST", path: "/auth/update-xp", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    
    console.log('Updating XP for user:', authData.userID, 'XP gained:', req.xpGained);
    
    const currentUser = await db.queryRow<{ xp: number }>`
      SELECT xp FROM users WHERE id = ${authData.userID}
    `;

    if (!currentUser) {
      throw APIError.notFound("User not found");
    }

    const newXP = currentUser.xp + req.xpGained;
    const currentLevel = Math.floor(currentUser.xp / 100);
    const newLevel = Math.floor(newXP / 100);
    const levelUp = newLevel > currentLevel;

    await db.exec`
      UPDATE users 
      SET xp = ${newXP}
      WHERE id = ${authData.userID}
    `;

    console.log('XP updated successfully:', { newXP, levelUp });

    return {
      newXP,
      levelUp
    };
  }
);

export interface UpdateStreakResponse {
  newStreak: number;
}

// Helper functions for date comparison
function isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
}

function isYesterday(lastDate: Date, today: Date): boolean {
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    return isSameDay(lastDate, yesterday);
}

// Updates user streak based on last play date.
export const updateStreakAndLastPlayed = api<void, UpdateStreakResponse>(
  { expose: true, method: "POST", path: "/auth/streak", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    console.log('Updating streak for user:', authData.userID);
    
    const profile = await db.queryRow<{ streak: number, last_played_at: Date | null }>`
      SELECT streak, last_played_at FROM users WHERE id = ${authData.userID}
    `;
    if (!profile) {
      throw APIError.notFound("User not found");
    }

    const now = new Date();
    let newStreak = profile.streak;

    if (profile.last_played_at) {
      const lastPlayed = new Date(profile.last_played_at);
      if (!isSameDay(lastPlayed, now)) {
        if (isYesterday(lastPlayed, now)) {
          newStreak++;
        } else {
          newStreak = 1;
        }
        await db.exec`UPDATE users SET streak = ${newStreak}, last_played_at = NOW() WHERE id = ${authData.userID}`;
      }
    } else {
      // First time playing ever
      newStreak = 1;
      await db.exec`UPDATE users SET streak = ${newStreak}, last_played_at = NOW() WHERE id = ${authData.userID}`;
    }

    console.log('Streak updated successfully:', newStreak);

    return { newStreak };
  }
);

// Upgrades user to premium.
export const upgradeToPremium = api<void, { success: boolean }>(
  { expose: true, method: "POST", path: "/auth/upgrade-premium", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    console.log('Upgrading user to premium:', authData.userID);
    
    await db.exec`
      UPDATE users 
      SET is_premium = true
      WHERE id = ${authData.userID}
    `;

    console.log('User upgraded to premium successfully');

    return { success: true };
  }
);

export interface PublicUser {
  id: string;
  username: string;
  imageUrl?: string;
}

export interface SearchUsersRequest {
  query?: Query<string>;
  limit?: Query<number>;
}

export interface SearchUsersResponse {
  users: PublicUser[];
}

// Search for users to start chats with
export const searchUsers = api<SearchUsersRequest, SearchUsersResponse>(
  { expose: true, method: "GET", path: "/auth/search-users", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    const limit = Math.min(req.limit || 20, 50); // Max 50 users
    const query = req.query?.trim();
    
    console.log('Searching friends for:', authData.userID, 'query:', query);
    
    try {
      // First get the friend IDs from the database
      const friendIds: string[] = [];
      const friendQuery = db.query<{friend_id: string, user_id: string}>`
        SELECT user_id, friend_id FROM friends 
        WHERE (user_id = ${authData.userID} OR friend_id = ${authData.userID})
        AND status = 'accepted'
      `;
      
      for await (const rel of friendQuery) {
        if (rel.user_id === authData.userID) {
          friendIds.push(rel.friend_id);
        } else {
          friendIds.push(rel.user_id);
        }
      }
      
      if (friendIds.length === 0) {
        console.log('No friends found');
        return { users: [] };
      }
      
      // Get friend details from Clerk
      const users: PublicUser[] = [];
      for (const friendId of friendIds) {
        try {
          const clerkUser = await clerkClient.users.getUser(friendId);
          
          const username = clerkUser.username || 
                          clerkUser.firstName || 
                          clerkUser.emailAddresses[0]?.emailAddress.split('@')[0] || 
                          'Anonymous';
          
          // Apply search filter if provided
          if (query && !username.toLowerCase().includes(query.toLowerCase())) {
            continue;
          }
          
          users.push({
            id: clerkUser.id,
            username: username,
            imageUrl: clerkUser.imageUrl || undefined
          });
          
          if (users.length >= limit) break;
        } catch (error) {
          console.warn('Could not fetch friend details from Clerk:', friendId, error);
          // Continue with other friends
        }
      }
      
      // Sort by username
      users.sort((a, b) => a.username.localeCompare(b.username));
      
      console.log('Found friends:', users.length);
      
      return { users };
    } catch (error: any) {
      console.error('Error searching friends:', error);
      throw APIError.internal("Failed to search friends", new Error(error.message));
    }
  }
);

export interface FindUsersRequest {
  query?: Query<string>;
  limit?: Query<number>;
}

// Find users to send friend requests to
export const findUsers = api<FindUsersRequest, SearchUsersResponse>(
  { expose: true, method: "GET", path: "/auth/find-users", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    const limit = Math.min(req.limit || 20, 50); // Max 50 users
    const query = req.query?.trim();
    
    console.log('Finding users for:', authData.userID, 'query:', query);
    
    try {
      // Get users from Clerk
      const clerkUsers = await clerkClient.users.getUserList({
        limit: limit,
        query: query || undefined,
      });
      
      // Get existing friend relationships to exclude them
      const existingRelationships = new Set<string>();
      const friendQuery = db.query<{friend_id: string, user_id: string}>`
        SELECT user_id, friend_id FROM friends 
        WHERE (user_id = ${authData.userID} OR friend_id = ${authData.userID})
      `;
      
      for await (const rel of friendQuery) {
        if (rel.user_id === authData.userID) {
          existingRelationships.add(rel.friend_id);
        } else {
          existingRelationships.add(rel.user_id);
        }
      }
      
      // Filter and format the results
      const users: PublicUser[] = [];
      for (const clerkUser of clerkUsers.data) {
        // Skip current user and existing friends
        if (clerkUser.id === authData.userID || existingRelationships.has(clerkUser.id)) {
          continue;
        }
        
        const username = clerkUser.username || 
                        clerkUser.firstName || 
                        clerkUser.emailAddresses[0]?.emailAddress.split('@')[0] || 
                        'Anonymous';
        
        users.push({
          id: clerkUser.id,
          username: username,
          imageUrl: clerkUser.imageUrl || undefined
        });
      }
      
      console.log('Found potential friends from Clerk:', users.length);
      
      return { users };
    } catch (error: any) {
      console.error('Error searching Clerk users:', error);
      throw APIError.internal("Failed to search users", new Error(error.message));
    }
  }
);

export interface Friend {
  id: string;
  username: string;
  imageUrl?: string;
  status: 'accepted' | 'pending' | 'declined';
  requestedAt: Date;
  respondedAt?: Date;
}

export interface SendFriendRequestRequest {
  friendId: string;
}

export interface RespondToFriendRequestRequest {
  requestId: number;
  accept: boolean;
}

export interface GetFriendsResponse {
  friends: Friend[];
  pendingRequests: Friend[];
  sentRequests: Friend[];
}

// Send a friend request
export const sendFriendRequest = api<SendFriendRequestRequest, { success: boolean }>(
  { expose: true, method: "POST", path: "/auth/friend-request", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    
    if (req.friendId === authData.userID) {
      throw APIError.invalidArgument("Cannot send friend request to yourself");
    }
    
    console.log('Sending friend request from:', authData.userID, 'to:', req.friendId);
    
    // Check if target user exists
    const targetUser = await db.queryRow`
      SELECT id FROM users WHERE id = ${req.friendId}
    `;
    if (!targetUser) {
      throw APIError.notFound("User not found");
    }
    
    // Check if request already exists
    const existingRequest = await db.queryRow`
      SELECT id, status FROM friends 
      WHERE (user_id = ${authData.userID} AND friend_id = ${req.friendId})
      OR (user_id = ${req.friendId} AND friend_id = ${authData.userID})
    `;
    
    if (existingRequest) {
      if (existingRequest.status === 'accepted') {
        throw APIError.alreadyExists("You are already friends");
      } else if (existingRequest.status === 'pending') {
        throw APIError.alreadyExists("Friend request already sent");
      }
    }
    
    await db.exec`
      INSERT INTO friends (user_id, friend_id, status, requested_at)
      VALUES (${authData.userID}, ${req.friendId}, 'pending', NOW())
    `;
    
    console.log('Friend request sent successfully');
    return { success: true };
  }
);

// Respond to a friend request
export const respondToFriendRequest = api<RespondToFriendRequestRequest, { success: boolean }>(
  { expose: true, method: "POST", path: "/auth/friend-request/respond", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    
    console.log('Responding to friend request:', req.requestId, 'accept:', req.accept);
    
    // Verify the request exists and is for this user
    const friendRequest = await db.queryRow`
      SELECT id, user_id, friend_id FROM friends 
      WHERE id = ${req.requestId} AND friend_id = ${authData.userID} AND status = 'pending'
    `;
    
    if (!friendRequest) {
      throw APIError.notFound("Friend request not found");
    }
    
    const status = req.accept ? 'accepted' : 'declined';
    
    await db.exec`
      UPDATE friends 
      SET status = ${status}, responded_at = NOW()
      WHERE id = ${req.requestId}
    `;
    
    console.log('Friend request response processed:', status);
    return { success: true };
  }
);

// Get friends and friend requests
export const getFriends = api<void, GetFriendsResponse>(
  { expose: true, method: "GET", path: "/auth/friends", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    console.log('Getting friends for user:', authData.userID);
    
    try {
      // Get accepted friends
      const acceptedFriendsQuery = db.query<{id: number, user_id: string, friend_id: string, requested_at: Date, responded_at: Date}>`
        SELECT id, user_id, friend_id, requested_at, responded_at
        FROM friends 
        WHERE (user_id = ${authData.userID} OR friend_id = ${authData.userID})
        AND status = 'accepted'
      `;
      
      // Get pending requests sent TO this user
      const pendingRequestsQuery = db.query<{id: number, user_id: string, requested_at: Date}>`
        SELECT id, user_id, requested_at
        FROM friends 
        WHERE friend_id = ${authData.userID} AND status = 'pending'
      `;
      
      // Get pending requests sent BY this user
      const sentRequestsQuery = db.query<{id: number, friend_id: string, requested_at: Date}>`
        SELECT id, friend_id, requested_at
        FROM friends 
        WHERE user_id = ${authData.userID} AND status = 'pending'
      `;
      
      const friends: Friend[] = [];
      const pendingRequests: Friend[] = [];
      const sentRequests: Friend[] = [];
      
      // Process accepted friends
      for await (const rel of acceptedFriendsQuery) {
        const friendId = rel.user_id === authData.userID ? rel.friend_id : rel.user_id;
        try {
          const clerkUser = await clerkClient.users.getUser(friendId);
          const username = clerkUser.username || 
                          clerkUser.firstName || 
                          clerkUser.emailAddresses[0]?.emailAddress.split('@')[0] || 
                          'Anonymous';
          
          friends.push({
            id: friendId,
            username: username,
            imageUrl: clerkUser.imageUrl || undefined,
            status: 'accepted',
            requestedAt: rel.requested_at,
            respondedAt: rel.responded_at
          });
        } catch (error) {
          console.warn('Could not fetch friend details from Clerk:', friendId);
        }
      }
      
      // Process pending requests (TO user)
      for await (const request of pendingRequestsQuery) {
        try {
          const clerkUser = await clerkClient.users.getUser(request.user_id);
          const username = clerkUser.username || 
                          clerkUser.firstName || 
                          clerkUser.emailAddresses[0]?.emailAddress.split('@')[0] || 
                          'Anonymous';
          
          pendingRequests.push({
            id: request.id.toString(),
            username: username,
            imageUrl: clerkUser.imageUrl || undefined,
            status: 'pending',
            requestedAt: request.requested_at
          });
        } catch (error) {
          console.warn('Could not fetch user details from Clerk:', request.user_id);
        }
      }
      
      // Process sent requests (BY user)
      for await (const request of sentRequestsQuery) {
        try {
          const clerkUser = await clerkClient.users.getUser(request.friend_id);
          const username = clerkUser.username || 
                          clerkUser.firstName || 
                          clerkUser.emailAddresses[0]?.emailAddress.split('@')[0] || 
                          'Anonymous';
          
          sentRequests.push({
            id: request.id.toString(),
            username: username,
            imageUrl: clerkUser.imageUrl || undefined,
            status: 'pending',
            requestedAt: request.requested_at
          });
        } catch (error) {
          console.warn('Could not fetch user details from Clerk:', request.friend_id);
        }
      }
      
      console.log('Found friends:', friends.length, 'pending:', pendingRequests.length, 'sent:', sentRequests.length);
      
      return { friends, pendingRequests, sentRequests };
    } catch (error: any) {
      console.error('Error getting friends:', error);
      throw APIError.internal("Failed to get friends", new Error(error.message));
    }
  }
);
