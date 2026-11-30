import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getCurrentProfile } from '@/lib/actions/auth';
import { DashboardShell } from '@/components/dashboard-shell';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const profile = await getCurrentProfile();

  const storageUsed = profile?.storage_used || 0;
  const storageLimit = profile?.storage_limit || 20971520;
  const userName = profile?.full_name || user.email?.split('@')[0] || 'Kullanıcı';
  const userEmail = profile?.email || user.email || '';

  return (
    <DashboardShell
      storageUsed={storageUsed}
      storageLimit={storageLimit}
      userName={userName}
      userEmail={userEmail}
    >
      {children}
    </DashboardShell>
  );
}
