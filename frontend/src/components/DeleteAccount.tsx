import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { Input } from './ui/Input';
import { HVZButton, HVZCard } from './ui/hvz';

const PROBLEMS: Record<string, string> = {
  monthly_plan: 'You paid for a monthly plan recently, so nothing was deleted. Message us on Discord and we will make sure the payments have stopped first.',
  admin: "Admin accounts can't be deleted here. Nothing was deleted.",
};

export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const sure = typed.trim().toLowerCase() === 'delete';

  const close = () => {
    setOpen(false);
    setTyped('');
    setProblem('');
  };

  const remove = async (e: FormEvent) => {
    e.preventDefault();
    if (!sure || busy) return;
    setBusy(true);
    setProblem('');
    const { data, error } = await supabase.rpc('delete_my_account');
    if (error || !data?.deleted) {
      setProblem(PROBLEMS[data?.error] ?? "That didn't work. Refresh the page and try again.");
      setBusy(false);
      return;
    }
    // The account is gone, so only this browser is left to clear.
    await supabase.auth.signOut({ scope: 'local' });
    localStorage.clear();
    window.location.replace('/account-deleted');
  };

  return (
    <section>
      <h2
        className="font-display font-bold text-hfz-h3 text-hfz-text-primary mb-4"
        style={{ background: 'none', WebkitTextFillColor: 'unset' }}
      >
        Delete your account
      </h2>
      <HVZCard padding={24}>
        {open ? (
          <form onSubmit={remove} className="flex flex-col gap-4 text-base text-hfz-text-primary">
            <p className="m-0 font-semibold">This can't be undone. You will lose:</p>
            <ul className="m-0 list-disc space-y-1 pl-6">
              <li>Your lessons, XP, badges and certificate</li>
              <li>Your BROski$ and everything you bought with them</li>
              <li>Your pets on this site</li>
            </ul>
            <p className="m-0 text-hfz-text-secondary">A pet you minted to a crypto wallet stays in that wallet.</p>
            <div>
              <label htmlFor="confirmDelete" className="mb-2 block font-semibold">Type the word delete</label>
              <Input
                id="confirmDelete"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                autoCapitalize="off"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <HVZButton type="button" variant="primary" onClick={close} disabled={busy}>Keep my account</HVZButton>
              <HVZButton type="submit" variant="danger" disabled={!sure || busy}>
                {busy ? 'Deleting...' : 'Delete for good'}
              </HVZButton>
            </div>
            {problem && <p role="alert" className="m-0 font-medium text-hfz-danger">{problem}</p>}
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="m-0 text-base text-hfz-text-secondary">This removes your account and everything saved with it.</p>
            <HVZButton type="button" variant="ghost" onClick={() => setOpen(true)}>Delete my account</HVZButton>
          </div>
        )}
      </HVZCard>
    </section>
  );
}
