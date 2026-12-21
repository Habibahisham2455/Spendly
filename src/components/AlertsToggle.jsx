import { Bell, BellOff } from 'lucide-react';
import { useToast } from './ui/Toast';
import useInstallmentAlerts from '../hooks/useInstallmentAlerts';

// Mount this ONCE in a part of the layout that is always visible (navbar or
// sidebar). It runs the installment alerts app-wide and shows the on/off button.
export default function AlertsToggle() {
  const { showToast } = useToast();

  const { enabled, permission, enable, disable, requestPermission } = useInstallmentAlerts({
    onAlert: (alerts) => alerts.forEach((a) => showToast(a.message, 'info')),
  });

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={enabled ? disable : enable}
        aria-pressed={enabled}
        title={enabled ? 'Installment alerts are on. Click to turn off.' : 'Turn on installment alerts with sound'}
        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium"
      >
        {enabled ? <Bell size={16} /> : <BellOff size={16} />}
        {enabled ? 'Alerts on' : 'Enable alerts'}
      </button>

      {enabled && permission === 'default' && (
        <button type="button" onClick={requestPermission} className="text-xs underline">
          Allow browser notifications
        </button>
      )}

      {enabled && permission === 'denied' && (
        <p className="max-w-xs text-xs">
          Browser notifications are blocked. Allow them in your browser&apos;s site settings.
          Sound and in-app alerts still work.
        </p>
      )}

      {enabled && permission === 'unsupported' && (
        <p className="max-w-xs text-xs">
          This browser doesn&apos;t support notifications. Sound and in-app alerts still work.
        </p>
      )}
    </div>
  );
}
