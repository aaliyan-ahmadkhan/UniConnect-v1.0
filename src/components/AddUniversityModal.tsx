import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { useUniConnect } from '../context/UniConnectContext';
import { ACCENT_PRESETS } from '../data/seedData';
import { UniversityProfile } from '../types/uniconnect';

interface AddUniversityModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (uni: UniversityProfile) => void;
}

export function AddUniversityModal({ open, onClose, onCreated }: AddUniversityModalProps) {
  const { addUniversity } = useUniConnect();

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [domain, setDomain] = useState('');
  const [serverEndpoint, setServerEndpoint] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [term, setTerm] = useState('Fall Semester 2026');
  const [campus, setCampus] = useState('Main Campus');
  const [connectorMode, setConnectorMode] = useState<
    'Connector to existing system' | 'Fully hosted on UniConnect'
  >('Connector to existing system');
  const [accentColor, setAccentColor] = useState<string>(ACCENT_PRESETS[0].value);
  const [adminName, setAdminName] = useState('');
  const [adminIdentifier, setAdminIdentifier] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const derivedCode =
      shortName.trim().toUpperCase() ||
      name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4) ||
      'UNI';
    const derivedDomain =
      domain.trim().toLowerCase() ||
      `${name.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'campus'}.edu`;

    const result = addUniversity({
      name,
      shortName: derivedCode,
      domain: derivedDomain,
      serverEndpoint: serverEndpoint.trim() || `https://api.${derivedDomain}/uniconnect`,
      department,
      term,
      campus,
      connectorMode,
      accentColor,
      adminName: adminName || 'University Registrar',
      adminIdentifier: adminIdentifier || `${derivedCode}-ADM-01`,
    });

    if (!result.ok) {
      setError(result.error ?? 'Could not register university.');
      return;
    }

    setName('');
    setShortName('');
    setDomain('');
    setServerEndpoint('');
    setAdminName('');
    setAdminIdentifier('');
    onClose();
    if (result.university && onCreated) onCreated(result.university);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-uni-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#FFFFFF] rounded-xl border border-[#E4E7EC] shadow-xl">
        <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between sticky top-0 bg-[#FFFFFF]">
          <div>
            <h3 id="add-uni-title" className="text-base font-semibold text-[#111827]">
              Add University to Directory
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Registers an isolated university server tenant with starter student, faculty, and admin accounts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#6B7280] hover:text-[#111827] cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                University Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Northbridge University"
                className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Short Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={shortName}
                onChange={(e) => setShortName(e.target.value.toUpperCase())}
                placeholder="NU"
                className="w-full px-3.5 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Domain
              </label>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="northbridge.edu"
                className="w-full px-3.5 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Primary Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#111827] mb-1.5">
              University Server Endpoint (optional)
            </label>
            <input
              type="text"
              value={serverEndpoint}
              onChange={(e) => setServerEndpoint(e.target.value)}
              placeholder="https://api.northbridge.edu/uniconnect"
              className="w-full px-3.5 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Connection Option
              </label>
              <select
                value={connectorMode}
                onChange={(e) =>
                  setConnectorMode(
                    e.target.value as
                      | 'Connector to existing system'
                      | 'Fully hosted on UniConnect'
                  )
                }
                className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] focus:outline-none focus:border-[#1E3A5F]"
              >
                <option value="Connector to existing system">Connector to existing system</option>
                <option value="Fully hosted on UniConnect">Fully hosted on UniConnect</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Academic Term
              </label>
              <input
                type="text"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Campus Name
              </label>
              <input
                type="text"
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Brand Accent
              </label>
              <div className="flex items-center gap-2 pt-1.5">
                {ACCENT_PRESETS.map((preset) => {
                  const selected = accentColor === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setAccentColor(preset.value)}
                      title={preset.label}
                      aria-label={preset.label}
                      className={`w-7 h-7 rounded-lg cursor-pointer transition-transform ${
                        selected ? 'ring-2 ring-offset-2 ring-[#111827] scale-105' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset.value }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E4E7EC] grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Initial Admin Name
              </label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="e.g. Dr. Salman Ahmed"
                className="w-full px-3.5 py-2 text-sm border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#111827] mb-1.5">
                Admin Staff ID
              </label>
              <input
                type="text"
                value={adminIdentifier}
                onChange={(e) => setAdminIdentifier(e.target.value.toUpperCase())}
                placeholder="e.g. NU-ADM-01"
                className="w-full px-3.5 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg focus:outline-none focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-[#B91C1C]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-sm font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-white text-sm font-medium cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              Register University
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
