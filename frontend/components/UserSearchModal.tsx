import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MessageSquare, Construction } from 'lucide-react';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';

interface UserSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUserSelect?: (user: any) => void;
}

export function UserSearchModal({ isOpen, onClose, onUserSelect }: UserSearchModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = () => {
    toast({
      title: "Feature Coming Soon",
      description: "User search is being rebuilt for the new backend.",
      variant: "default",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-800 border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-slate-100">Search Users</DialogTitle>
          <DialogDescription className="text-slate-400">
            Find and connect with other users in the community.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="flex space-x-2">
            <Input
              placeholder="Search by username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-700 border-slate-600 text-slate-200"
            />
            <Button onClick={handleSearch} disabled>
              <Search className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="text-center py-8">
            <Construction className="h-12 w-12 mx-auto mb-4 text-slate-500" />
            <p className="text-slate-400">
              User search functionality is being rebuilt.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}