"use client"

import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2, User, Mail, Calendar, LogOut } from 'lucide-react';
import AppHeader from '@/components/app-header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function ProfilePage() {
    const [user, loading, error] = useAuthState(auth);
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    if (loading || !user) {
        return (
            <div className="flex justify-center items-center min-h-screen bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }
    
    const userInitial = user.displayName?.charAt(0).toUpperCase() || '?';

    const handleSignOut = () => {
        auth.signOut();
        router.push('/login');
    };

    return (
        <div className="flex flex-col min-h-screen bg-background">
            <AppHeader user={user} />
            <main className="flex-1 p-4 md:p-8">
                <div className="max-w-2xl mx-auto">
                    <Card>
                        <CardHeader className="text-center">
                            <Avatar className="mx-auto h-24 w-24 mb-4 border-2 border-primary">
                                <AvatarImage src={user.photoURL || ''} alt={user.displayName || ''} />
                                <AvatarFallback className="text-4xl">{userInitial}</AvatarFallback>
                            </Avatar>
                            <CardTitle className="text-3xl font-headline">{user.displayName}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex items-center gap-4 text-lg">
                                <User className="h-6 w-6 text-muted-foreground" />
                                <span>{user.displayName}</span>
                            </div>
                            <div className="flex items-center gap-4 text-lg">
                                <Mail className="h-6 w-6 text-muted-foreground" />
                                <span>{user.email}</span>
                            </div>
                            <div className="flex items-center gap-4 text-lg">
                                <Calendar className="h-6 w-6 text-muted-foreground" />
                                <span>Joined on {user.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'N/A'}</span>
                            </div>
                             <div className="pt-4">
                                <Button onClick={handleSignOut} variant="destructive" className="w-full">
                                    <LogOut className="mr-2 h-4 w-4"/>
                                    Sign Out
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
