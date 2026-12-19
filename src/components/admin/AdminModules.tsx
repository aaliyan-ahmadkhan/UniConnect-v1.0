import { useUniConnect } from '../../context/UniConnectContext';

export function AdminModules() {
  const { db, toggleModule } = useUniConnect();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#111827]">University Modules</h2>
        <p className="mt-1 text-sm text-[#4B5563]">
          Switch which academic modules {db.university.name} exposes to students and instructors.
          Changes take effect immediately across all roles and are logged in the audit trail.
        </p>
      </div>

      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl divide-y divide-[#E4E7EC] overflow-hidden">
        {db.modules.map((mod) => (
          <div
            key={mod.key}
            className="px-6 py-5 flex items-center justify-between gap-6"
          >
            <div className="min-w-0">
              <p className="text-base font-semibold text-[#111827]">{mod.label}</p>
              <p className="mt-1 text-sm text-[#4B5563]">{mod.description}</p>
              <p
                className={`mt-1.5 text-xs font-medium ${
                  mod.enabled ? 'text-[#15803D]' : 'text-[#6B7280]'
                }`}
              >
                {mod.enabled
                  ? 'Visible to students and instructors'
                  : 'Hidden from student and instructor menus'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={mod.enabled}
              aria-label={`Toggle ${mod.label}`}
              onClick={() => toggleModule(mod.key)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] ${
                mod.enabled ? 'bg-[#1E3A5F]' : 'bg-[#D0D5DD]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  mod.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        ))}
      </section>

      <p className="text-xs text-[#6B7280]">
        Tip: Try turning off a module here, then sign out and sign in as a Student or Instructor to see the navigation adapt immediately.
      </p>
    </div>
  );
}
