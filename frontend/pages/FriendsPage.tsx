import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Users, UserPlus, Check, X, Search, Loader2 } from 'lucide-react';
import type { Friend, PublicUser } from '~backend/auth/auth';

export function FriendsPage() {
  const { getAuthenticatedBackend, isSignedIn } = useAuth();
  const { toast } = useToast();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friend[]>([]);
  const [sentRequests, setSentRequests] = useState<Friend[]>([]);
  const [searchResults, setSearchResults] = useState<PublicUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [processingRequests, setProcessingRequests] = useState<Set<string>>(new Set());

  const loadFriends = async () => {
    if (!isSignedIn) return;
    
    const backend = getAuthenticatedBackend();
    try {
      const response = await backend.auth.getFriends();
      setFriends(response.friends);
      setPendingRequests(response.pendingRequests);
      setSentRequests(response.sentRequests);
    } catch (error: any) {
      console.error('Failed to load friends:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to load friends.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const searchUsers = async (query: string) => {
    if (!isSignedIn) return;
    
    setIsSearching(true);
    const backend = getAuthenticatedBackend();
    
    try {
      const response = await backend.auth.findUsers({ 
        query: query || undefined,
        limit: 20
      });
      setSearchResults(response.users);
    } catch (error: any) {
      console.error('Failed to search users:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to search users.",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  const sendFriendRequest = async (userId: string) => {
    if (!isSignedIn) return;
    
    setProcessingRequests(prev => new Set(prev).add(userId));
    const backend = getAuthenticatedBackend();
    
    try {
      await backend.auth.sendFriendRequest({ friendId: userId });
      toast({
        title: "Friend Request Sent",
        description: "Your friend request has been sent!",
      });
      
      // Remove from search results and refresh data
      setSearchResults(prev => prev.filter(u => u.id !== userId));
      await loadFriends();
    } catch (error: any) {
      console.error('Failed to send friend request:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to send friend request.",
        variant: "destructive"
      });
    } finally {
      setProcessingRequests(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const respondToFriendRequest = async (requestId: number, accept: boolean) => {
    if (!isSignedIn) return;
    
    setProcessingRequests(prev => new Set(prev).add(requestId.toString()));
    const backend = getAuthenticatedBackend();
    
    try {
      await backend.auth.respondToFriendRequest({ requestId, accept });
      toast({
        title: accept ? "Friend Request Accepted" : "Friend Request Declined",
        description: accept ? "You are now friends!" : "Friend request declined.",
      });
      
      await loadFriends();
    } catch (error: any) {
      console.error('Failed to respond to friend request:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to respond to friend request.",
        variant: "destructive"
      });
    } finally {
      setProcessingRequests(prev => {
        const newSet = new Set(prev);
        newSet.delete(requestId.toString());
        return newSet;
      });
    }
  };

  useEffect(() => {
    if (isSignedIn) {
      loadFriends();
    }
  }, [isSignedIn]);

  useEffect(() => {
    // Debounce search
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        searchUsers(searchQuery);
      } else {
        searchUsers(''); // Load recent users
      }
    }, 300);
    
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  if (!isSignedIn) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="text-center py-12">
          <Users className="h-16 w-16 text-slate-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2 text-slate-200">Please sign in</h2>
          <p className="text-slate-400">You need to be signed in to manage friends.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading friends...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-slate-100">Friends</h1>
        <p className="text-slate-400">Connect with fellow believers in your faith journey</p>
      </div>

      <Tabs defaultValue="friends" className="w-full">
        <TabsList className="grid w-full grid-cols-4 bg-slate-800">
          <TabsTrigger value="friends" className="data-[state=active]:bg-slate-700">
            Friends ({friends.length})
          </TabsTrigger>
          <TabsTrigger value="requests" className="data-[state=active]:bg-slate-700">
            Requests ({pendingRequests.length})
          </TabsTrigger>
          <TabsTrigger value="sent" className="data-[state=active]:bg-slate-700">
            Sent ({sentRequests.length})
          </TabsTrigger>
          <TabsTrigger value="find" className="data-[state=active]:bg-slate-700">
            Find Friends
          </TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="space-y-4">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-slate-100">Your Friends</CardTitle>
              <CardDescription className="text-slate-400">
                People you can chat with
              </CardDescription>
            </CardHeader>
            <CardContent>
              {friends.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <Users className="h-8 w-8 mx-auto mb-2 text-slate-500" />
                  <p>No friends yet. Start by finding people to connect with!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {friends.map((friend) => (
                    <div key={friend.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-700">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={friend.imageUrl} />
                          <AvatarFallback className="bg-slate-600 text-slate-200">
                            {friend.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-slate-200">{friend.username}</p>
                          <p className="text-xs text-slate-400">
                            Friends since {new Date(friend.respondedAt || friend.requestedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-green-400 border-green-600">
                        Friends
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="requests" className="space-y-4">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-slate-100">Friend Requests</CardTitle>
              <CardDescription className="text-slate-400">
                People who want to be your friend
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingRequests.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <UserPlus className="h-8 w-8 mx-auto mb-2 text-slate-500" />
                  <p>No pending friend requests</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingRequests.map((request) => (
                    <div key={request.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-700">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={request.imageUrl} />
                          <AvatarFallback className="bg-slate-600 text-slate-200">
                            {request.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-slate-200">{request.username}</p>
                          <p className="text-xs text-slate-400">
                            Sent {new Date(request.requestedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          onClick={() => respondToFriendRequest(parseInt(request.id), true)}
                          disabled={processingRequests.has(request.id)}
                          className="bg-green-600 hover:bg-green-500"
                        >
                          {processingRequests.has(request.id) ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => respondToFriendRequest(parseInt(request.id), false)}
                          disabled={processingRequests.has(request.id)}
                          className="border-slate-600 text-slate-200 hover:bg-slate-600"
                        >
                          {processingRequests.has(request.id) ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <X className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sent" className="space-y-4">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-slate-100">Sent Requests</CardTitle>
              <CardDescription className="text-slate-400">
                Friend requests you've sent
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sentRequests.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <UserPlus className="h-8 w-8 mx-auto mb-2 text-slate-500" />
                  <p>No sent friend requests</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sentRequests.map((request) => (
                    <div key={request.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-700">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={request.imageUrl} />
                          <AvatarFallback className="bg-slate-600 text-slate-200">
                            {request.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-slate-200">{request.username}</p>
                          <p className="text-xs text-slate-400">
                            Sent {new Date(request.requestedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-yellow-400 border-yellow-600">
                        Pending
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="find" className="space-y-4">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-slate-100">Find Friends</CardTitle>
              <CardDescription className="text-slate-400">
                Search for people to connect with
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by username..."
                  className="pl-10 bg-slate-700 border-slate-600 text-slate-200"
                />
              </div>
              
              {isSearching ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  <UserPlus className="h-8 w-8 mx-auto mb-2 text-slate-500" />
                  <p>{searchQuery ? 'No users found' : 'No users available'}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {searchResults.map((user) => (
                    <div key={user.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-700">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={user.imageUrl} />
                          <AvatarFallback className="bg-slate-600 text-slate-200">
                            {user.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <p className="font-medium text-slate-200">{user.username}</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => sendFriendRequest(user.id)}
                        disabled={processingRequests.has(user.id)}
                        className="bg-sky-600 hover:bg-sky-500"
                      >
                        {processingRequests.has(user.id) ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <UserPlus className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}