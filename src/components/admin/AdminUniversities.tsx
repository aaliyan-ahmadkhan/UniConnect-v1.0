import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { formatShortDate } from '../../utils/academic';
import { AddUniversityModal } from '../AddUniversityModal';
import { BrandMark } from '../BrandMark';

export function AdminUniversities() {
  const { universities, activeUniversity, selectUniversity } = useUniConnect();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
            University Directory
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            Each university runs in its own isolated database and endpoint. Add a new university to test multi-university onboarding without changing app code.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
          style={{ backgroundColor: activeUniversity.accentColor }}
        >
          <Plus className="w-4 h-4" />
          <span>Add University</span>
        </button>
      </div>

      <section className="grid md:grid-cols-2 gap-4">
        {universities.map((uni) => {
          const isCurrent = uni.id === activeUniversity.id;
          return (
            <div
              key={uni.id}
              className={`p-6 bg-[#FFFFFF] border rounded-xl flex flex-col justify-between gap-5 ${
                isCurrent ? 'border-[#1E3A5F]' : 'border-[#E4E7EC]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <BrandMark size={34} color={uni.accentColor} />
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#111827] truncate">
                        {uni.name}
                      </h3>
                      <p className="text-xs text-[#6B7280] truncate">
                        <span className="font-mono">{uni.shortName}</span> · {uni.domain}
                      </p>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="text-xs font-medium text-[#15803D] shrink-0">Active</span>
                  )}
                </div>

                <dl className="mt-4 pt-4 border-t border-[#F2F4F7] space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6B7280]">Connection</dt>
                    <dd className="text-[#111827] font-medium text-right">{uni.connectorMode}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6B7280]">Server Endpoint</dt>
                    <dd className="text-[#374151] font-mono truncate max-w-[60%] text-right">
                      {uni.serverEndpoint}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6B7280]">Department</dt>
                    <dd className="text-[#374151] text-right">{uni.department}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-[#6B7280]">Added</dt>
                    <dd className="text-[#374151] tabular-nums text-right">
                      {formatShortDate(uni.createdAt)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#F2F4F7]">
                <span className="text-xs text-[#6B7280]">{uni.term}</span>
                {isCurrent ? (
                  <span className="text-xs text-[#6B7280]">Currently signed in</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => selectUniversity(uni.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
                  >
                    <span>Switch to Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>

      <AddUniversityModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
