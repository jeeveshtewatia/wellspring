'use client';

import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Home() {
  const { creator, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (creator) {
        router.replace('/programs');
      } else {
        router.replace('/login');
      }
    }
  }, [creator, loading, router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-gray-500">Loading...</p>
    </div>
  );
}
