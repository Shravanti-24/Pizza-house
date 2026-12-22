import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from './Button';
import Alert from './Alert';
import { useAuth } from '../hooks/useAuth';
import { fetchDemoStatus } from '../services/demo.service';
import { extractErrorMessage } from '../utils/errors';

const ROLE_OPTIONS = {
  customer: { label: 'Try it as a customer', variant: 'primary', redirectTo: '/dashboard' },
  admin: { label: 'Try the kitchen admin', variant: 'admin', redirectTo: '/admin' },
};

/**
 * One-click entry into the shared demo accounts. Renders nothing unless the
 * server reports demo mode, so a real deployment never shows it.
 */
export default function DemoAccess({ roles = ['customer', 'admin'], className = '' }) {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState(false);
  const [pendingRole, setPendingRole] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchDemoStatus()
      .then((res) => {
        if (active) setEnabled(Boolean(res.data.data.enabled));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!enabled) return null;

  async function handleClick(role) {
    setError('');
    setPendingRole(role);
    try {
      await demoLogin(role);
      navigate(ROLE_OPTIONS[role].redirectTo, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not open the demo account.'));
      setPendingRole(null);
    }
  }

  return (
    <section
      aria-label="Live demo"
      className={`rounded-xl border border-crust-100 bg-white/70 p-4 text-center ${className}`}
    >
      <p className="text-sm font-medium text-ink-900">Just looking around?</p>
      <p className="mt-1 text-xs text-ink-900/60">
        Shared demo accounts, no sign-up. Payments run in Razorpay test mode and demo data resets
        daily.
      </p>
      {error && (
        <div className="mt-3">
          <Alert type="error">{error}</Alert>
        </div>
      )}
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {roles.map((role) => (
          <Button
            key={role}
            variant={ROLE_OPTIONS[role].variant}
            className="w-auto px-5"
            isLoading={pendingRole === role}
            disabled={pendingRole !== null && pendingRole !== role}
            onClick={() => handleClick(role)}
          >
            {ROLE_OPTIONS[role].label}
          </Button>
        ))}
      </div>
    </section>
  );
}
