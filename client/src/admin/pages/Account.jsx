import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { TopBar, useToast, Input } from '../ui.jsx';

export default function Account() {
  const toast = useToast();
  const [me, setMe] = useState({ name: '', email: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });

  useEffect(() => { api.get('/api/admin/auth/me').then(setMe); }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/api/admin/auth/account', { name: me.name, email: me.email });
      toast('Profile saved');
    } catch (err) { toast(err.message, 'err'); }
  };

  const savePw = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast('New passwords don’t match', 'err');
    try {
      await api.put('/api/admin/auth/account', { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast('Password changed');
    } catch (err) { toast(err.message, 'err'); }
  };

  return (
    <>
      <TopBar title="Account" />
      <div className="adm-body grid-2" style={{ alignItems: 'start' }}>
        <form className="acard acard-pad fstack" onSubmit={saveProfile}>
          <h2 style={{ margin: 0, fontSize: 15 }}>Profile</h2>
          <Input label="Name" value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} />
          <Input label="Email" type="email" value={me.email} onChange={(e) => setMe({ ...me, email: e.target.value })} />
          <div><button className="abtn abtn-primary">Save profile</button></div>
        </form>
        <form className="acard acard-pad fstack" onSubmit={savePw}>
          <h2 style={{ margin: 0, fontSize: 15 }}>Change password</h2>
          <Input label="Current password" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          <div><button className="abtn abtn-primary">Update password</button></div>
        </form>
      </div>
    </>
  );
}
