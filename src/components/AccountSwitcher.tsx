'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Avatar from '@/components/Avatar';
import { getAccounts, openAccount, MAX_ACCOUNTS, SavedAccount } from '@/lib/accounts';
import { clearPageCache } from '@/lib/pageCache';

export default function AccountSwitcher({ currentId }: { currentId: number }) {
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);
  const [adding, setAdding] = useState(false);

  useEffect(() => setAccounts(getAccounts()), [currentId]);

  function choose(account: SavedAccount) {
    if (account.user.id === currentId) return;
    clearPageCache();
    openAccount(account);
  }

  const option = 'block rounded-xl border border-line bg-black px-4 py-3 text-sm font-semibold text-fg active:scale-[0.98]';

  return (
    <div className="mb-6 rounded-2xl border border-line bg-mist p-2">
      {accounts.map((a) => (
        <button key={a.user.id} type="button" onClick={() => choose(a)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-black/40">
          <Avatar avatar={a.user.avatar} name={a.user.full_name} size={40} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-fg">{a.user.full_name}</span>
            <span className="block truncate text-xs text-muted">@{a.user.username}</span>
          </span>
          {a.user.id === currentId && <span className="text-fg">✓</span>}
        </button>
      ))}
      {accounts.length < MAX_ACCOUNTS ? (
        <button type="button" onClick={() => setAdding((v) => !v)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-black/40">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-xl text-fg">+</span>
          <span className="text-sm font-semibold text-fg">Add account</span>
        </button>
      ) : (
        <p className="px-2 py-2 text-xs text-muted">You can have up to {MAX_ACCOUNTS} accounts. Log out of one to add another.</p>
      )}
      {adding && accounts.length < MAX_ACCOUNTS && (
        <div className="space-y-2 p-2">
          <Link href="/login" className={option}>Log in to an existing account</Link>
          <Link href="/freelancer/signup" className={option}>Create a freelancer account</Link>
          <Link href="/vendor/signup" className={option}>Create a vendor account</Link>
          <Link href="/buyer/signup" className={option}>Create a buyer account</Link>
        </div>
      )}
    </div>
  );
}
