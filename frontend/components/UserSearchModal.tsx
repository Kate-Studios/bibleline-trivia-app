import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, MessageSquare, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import type { PublicUser } from '~backend/auth/auth';

interface UserSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChatCreated: (chatId: string) => void;
}

export function UserSearchModal({ isOpen, onClose, onChatCreated }: UserSearchModalProps) {
  const { getAuthenticatedBackend } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Load initial users when modal opens
      searchUsers('');
    } else {
      // Reset state when modal closes
      setSearchQuery('');
      setUsers([]);
    }
  }, [isOpen]);

  const searchUsers = async (query: string) => {
    setIsSearching(true);
    const backend = getAuthenticatedBackend();
    
    try {
      const response = await backend.auth.searchUsers({ 
        query: query || undefined,
        limit: 20
      });
      setUsers(response.users);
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

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    // Debounce search
    const timeoutId = setTimeout(() => {
      searchUsers(query);
    }, 300);
    
    return () => clearTimeout(timeoutId);
  };

  const startChat = async (user: PublicUser) => {
    setIsCreatingChat(user.id);
    const backend = getAuthenticatedBackend();
    
    try {
      const response = await backend.auth.createChat({
        participantIds: [user.id],
        isGroupChat: false
      });
      
      toast({
        title: "Chat Created",
        description: `Started a conversation with ${user.username}`,
      });
      
      onChatCreated(response.chatId);
      onClose();
    } catch (error: any) {
      console.error('Failed to create chat:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to start chat.",
        variant: "destructive"
      });
    } finally {
      setIsCreatingChat(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-800 border-slate-700 text-slate-100 max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <MessageSquare className="h-5 w-5" />
            <span>Start a Conversation</span>
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            Search for friends to start chatting with
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search friends by username..."
              className="pl-10 bg-slate-700 border-slate-600 text-slate-200"
            />
          </div>
          
          {/* User List */}
          <div className="max-h-80 overflow-y-auto space-y-2">
            {isSearching ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <MessageSquare className="h-8 w-8 mx-auto mb-2 text-slate-500" />
                <p className="text-sm">
                  {searchQuery ? 'No friends found' : 'No friends available. Add friends first!'}
                </p>
              </div>
            ) : (
              users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.imageUrl} />
                      <AvatarFallback className="bg-slate-600 text-slate-200">
                        {user.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-slate-200">{user.username}</span>
                  </div>
                  
                  <Button
                    size="sm"
                    onClick={() => startChat(user)}
                    disabled={isCreatingChat !== null}
                    className="bg-sky-600 hover:bg-sky-500 text-white"
                  >
                    {isCreatingChat === user.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <MessageSquare className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}