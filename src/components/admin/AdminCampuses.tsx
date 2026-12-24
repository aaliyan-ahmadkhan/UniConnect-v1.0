import { ArrowRight, MapPin } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { BrandMark } from '../BrandMark';

export function AdminCampuses() {
  const { universityName, campuses, activeCampus, switchAdminCampus } = useUniConnect();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
          {universityName} Campuses
        </h2>
        <p className="mt-1 text-sm text-[#4B5563]">
          Manage both campuses from one administrator console. Each campus keeps its students, courses, notices, rooms, tickets, and offline cache strictly separate.
        </p>
      </div>

      <section className="grid md:grid-cols-2 gap-4">
        {campuses.map((campus) => {
          const isCurrent = campus.id === activeCampus.id;
          return (
            <div
              key={campus.id}
              className={`p-6 bg-[#FFFFFF] border rounded-xl flex flex-col justify-between gap-5 ${
                isCurrent ? 'border-[#1E3A5F]' : 'border-[#E4E7EC]'
              }`}
              style={isCurrent ? { borderColor: campus.accentColor } : undefined}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <BrandMark size={34} color={campus.accentColor} />
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#111827] truncate">
                        {campus.name}
                      </h3>
                      <p className="text-xs text-[#6B7280] truncate">
                        {universityName} · <span className="font-mono">{campus.shortName}</span>
                      </p>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="text-xs font-medium text-[#15803D] shrink-0">Active</span>
                  )}
                </div>

                <dl className="mt-4 pt-4 border-t border-[#F2F4F7] space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6B7280]">Location</dt>
                    <dd className="text-[#111827] font-medium inline-flex items-center gap-1 text-right">
                      <MapPin className="w-3 h-3 text-[#6B7280]" />
                      {campus.address}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6B7280]">Primary Department</dt>
                    <dd className="text-[#374151] text-right">{campus.department}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6B7280]">Connection</dt>
                    <dd className="text-[#374151] text-right">{campus.connectorMode}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6B7280]">Campus Server</dt>
                    <dd className="text-[#374151] font-mono truncate max-w-[60%] text-right">
                      {campus.serverEndpoint}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#F2F4F7]">
                <span className="text-xs text-[#6B7280]">{campus.term}</span>
                {isCurrent ? (
                  <span className="text-xs text-[#6B7280]">Currently managing</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchAdminCampus(campus.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium hover:underline cursor-pointer"
                    style={{ color: campus.accentColor }}
                  >
                    <span>Switch to {campus.name}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
