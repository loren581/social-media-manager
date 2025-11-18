import React, { useState } from 'react';
import Card from '../../dashboard/ui/Card';
import Button from '../../dashboard/ui/Button';
import Select from '../../dashboard/ui/Select';

const timezoneOptions = [
  { value: 'GMT-12:00', label: 'International Date Line West (GMT-12:00)' },
  { value: 'GMT-11:00', label: 'Samoa Standard Time — Midway (GMT-11:00)' },
  { value: 'GMT-10:00', label: 'Hawaii-Aleutian Time — Honolulu (GMT-10:00)' },
  { value: 'GMT-09:00', label: 'Alaska Time — Anchorage (GMT-09:00)' },
  { value: 'GMT-08:00', label: 'Pacific Time — Los Angeles (GMT-08:00)' },
  { value: 'GMT-07:00', label: 'Mountain Time — Denver (GMT-07:00)' },
  { value: 'GMT-06:00', label: 'Central Time — Chicago (GMT-06:00)' },
  { value: 'GMT-05:00', label: 'Eastern Time — New York (GMT-05:00)' },
  { value: 'GMT+00:00', label: 'Greenwich Mean Time — London (GMT+00:00)' },
  { value: 'GMT+01:00', label: 'Central European Time — Berlin (GMT+01:00)' },
  { value: 'GMT+02:00', label: 'Israel Standard Time — Tel Aviv (GMT+02:00)' },
  { value: 'GMT+03:00', label: 'Moscow Time (GMT+03:00)' },
  { value: 'GMT+03:30', label: 'Iran Time — Tehran (GMT+03:30)' },
  { value: 'GMT+04:00', label: 'Gulf Standard Time — Dubai (GMT+04:00)' },
  { value: 'GMT+05:00', label: 'Pakistan Time — Karachi (GMT+05:00)' },
  { value: 'GMT+05:30', label: 'India Standard Time — New Delhi (GMT+05:30)' },
  { value: 'GMT+08:00', label: 'China Standard Time — Beijing, Singapore (GMT+08:00)' },
  { value: 'GMT+09:00', label: 'Japan Time — Tokyo, Seoul (GMT+09:00)' },
  { value: 'GMT+10:00', label: 'Australian Eastern Time — Sydney (GMT+10:00)' },
];

const Toggle = ({ label, enabled, onChange }: { label: string; enabled: boolean; onChange: (v: boolean) => void }) => (
  <div className="flex items-center justify-between">
    <span className="text-gray-300">{label}</span>
    <button
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${enabled ? 'bg-primary-600' : 'bg-gray-600'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  </div>
);

const SettingsPage: React.FC = () => {
  const [autoPosting, setAutoPosting] = useState(true);
  const [aiChoosesTime, setAiChoosesTime] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [dashboardAlerts, setDashboardAlerts] = useState(true);
  const [isInstagramConnected, setIsInstagramConnected] = useState(false);
  const [timezone, setTimezone] = useState('GMT-05:00');

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-100">Settings</h1>

      <Card title="Posting Preferences">
        <div className="space-y-4">
          <Toggle label="Auto Posting" enabled={autoPosting} onChange={setAutoPosting} />
          <p className="text-sm text-gray-400">
            When enabled, scheduled posts will be published automatically. When disabled, you will need to manually approve them.
          </p>
          <hr className="border-gray-700"/>
          <div className="space-y-4">
            <Toggle label="Auto Choose (Let AI decide best time)" enabled={aiChoosesTime} onChange={setAiChoosesTime} />
            <div>
              <h4 className="text-gray-300 font-medium">Default Posting Time</h4>
              <p className="text-sm text-gray-400 mb-2">Set a preferred time for automatic scheduling suggestions.</p>
              <div className="max-w-xs">
                <input type="time" defaultValue="09:00" disabled={aiChoosesTime} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md shadow-sm text-white focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm disabled:opacity-50" />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Notifications">
        <div className="space-y-4">
          <Toggle label="Email Notifications" enabled={emailNotifications} onChange={setEmailNotifications} />
          <Toggle label="Dashboard Alerts" enabled={dashboardAlerts} onChange={setDashboardAlerts} />
        </div>
      </Card>

      <Card title="Account">
        <div className="space-y-4">
          <Select id="timezone" label="Timezone" options={timezoneOptions} value={timezone} onChange={setTimezone} />
          <hr className="border-gray-700"/>
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-gray-200">Instagram Account</h4>
              <p className="text-sm text-gray-400">{isInstagramConnected ? '@your-business-handle' : 'Not Connected'}</p>
            </div>
            <Button 
              variant={isInstagramConnected ? 'outline' : 'primary'}
              onClick={() => setIsInstagramConnected((prev) => !prev)}
            >
              {isInstagramConnected ? 'Disconnect' : 'Connect'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SettingsPage;

