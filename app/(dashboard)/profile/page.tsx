import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentProfile } from '@/lib/actions/auth';
import { ProfileClientView } from '@/components/profile-client-view';

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const profile = await getCurrentProfile();

  return (
    <ProfileClientView
      profile={{
        id: user.id,
        email: user.email || '',
        full_name: profile?.full_name || '',
        storage_used: profile?.storage_used || 0,
        storage_limit: profile?.storage_limit || 20971520,
        created_at: profile?.created_at || user.created_at || new Date().toISOString(),
        updated_at: profile?.updated_at || new Date().toISOString(),
      }}
    />
  );
}
