import { FormEvent, useMemo, useState } from 'react';
import { CalendarDays, Plus, Trash2, X } from 'lucide-react';
import { useUniConnect } from '../../context/UniConnectContext';
import { RoomBooking, UserRole } from '../../types/uniconnect';

const BOOKING_KINDS: RoomBooking['kind'][] = [
  'Regular Class',
  'Makeup Class',
  'Exam Review',
  'Meeting',
];

const ROOM_TYPES: ('Lecture Hall' | 'Lab' | 'Seminar Room')[] = [
  'Lecture Hall',
  'Lab',
  'Seminar Room',
];

export function ScheduleView() {
  const {
    db,
    currentUser,
    activeCampus,
    bookRoom,
    cancelRoomBooking,
    addCampusRoom,
  } = useUniConnect();

  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isInstructor = currentUser?.role === UserRole.INSTRUCTOR;
  const canBook = isAdmin || isInstructor;

  const [dateFilter, setDateFilter] = useState<string>('');
  const [roomFilter, setRoomFilter] = useState<string>('all');

  // Book room modal state
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [roomId, setRoomId] = useState<string>(db.rooms[0]?.id ?? '');
  const [courseId, setCourseId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<RoomBooking['kind']>('Makeup Class');
  const [date, setDate] = useState('2026-12-24');
  const [startTime, setStartTime] = useState('09:30');
  const [endTime, setEndTime] = useState('11:00');
  const [bookError, setBookError] = useState('');

  // Add room modal state (Admin only)
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomBuilding, setNewRoomBuilding] = useState('');
  const [newRoomCapacity, setNewRoomCapacity] = useState(45);
  const [newRoomType, setNewRoomType] = useState<'Lecture Hall' | 'Lab' | 'Seminar Room'>(
    'Lecture Hall'
  );
  const [roomError, setRoomError] = useState('');

  const availableCourses = useMemo(() => {
    if (!currentUser) return [];
    if (isAdmin) return db.courses;
    if (isInstructor) return db.courses.filter((c) => c.instructorId === currentUser.id);
    return db.courses.filter((c) => c.enrolledStudentIds.includes(currentUser.id));
  }, [currentUser, db.courses, isAdmin, isInstructor]);

  const sortedBookings = useMemo(() => {
    return [...db.roomBookings]
      .filter((b) => (!dateFilter || b.date === dateFilter))
      .filter((b) => roomFilter === 'all' || b.roomId === roomFilter)
      .sort((a, b) => {
        const d = a.date.localeCompare(b.date);
        if (d !== 0) return d;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [dateFilter, db.roomBookings, roomFilter]);

  const uniqueDates = useMemo(() => {
    return Array.from(new Set(db.roomBookings.map((b) => b.date))).sort();
  }, [db.roomBookings]);

  if (!currentUser) return null;

  const openBookModal = (preselectedRoomId?: string) => {
    setBookError('');
    setRoomId(preselectedRoomId ?? db.rooms[0]?.id ?? '');
    setCourseId(availableCourses[0]?.id ?? '');
    setTitle('');
    setBookModalOpen(true);
  };

  const handleBookSubmit = (e: FormEvent) => {
    e.preventDefault();
    setBookError('');
    const result = bookRoom({
      roomId,
      courseId: courseId || undefined,
      title,
      kind,
      date,
      startTime,
      endTime,
    });
    if (!result.ok) {
      setBookError(result.error ?? 'Could not complete room booking.');
      return;
    }
    setBookModalOpen(false);
    setTitle('');
  };

  const handleAddRoomSubmit = (e: FormEvent) => {
    e.preventDefault();
    setRoomError('');
    if (!newRoomName.trim() || !newRoomBuilding.trim()) {
      setRoomError('Room name and building are required.');
      return;
    }
    const result = addCampusRoom({
      name: newRoomName,
      building: newRoomBuilding,
      capacity: Math.max(5, Number(newRoomCapacity) || 30),
      type: newRoomType,
    });
    if (!result.ok) {
      setRoomError(result.error ?? 'Could not add room.');
      return;
    }
    setNewRoomName('');
    setNewRoomBuilding('');
    setNewRoomCapacity(45);
    setRoomModalOpen(false);
  };

  const roomById = (id: string) => db.rooms.find((r) => r.id === id);
  const courseById = (id?: string) => (id ? db.courses.find((c) => c.id === id) : undefined);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
            Class Schedule & Room Booking
          </h2>
          <p className="mt-1 text-sm text-[#4B5563]">
            {canBook
              ? `View room availability and schedule classes on ${activeCampus.name}. Overlapping bookings for the same room and time are rejected automatically.`
              : `Read-only timetable of scheduled lectures, labs, and makeup classes on ${activeCampus.name}.`}
          </p>
        </div>
        {canBook && (
          <div className="flex items-center gap-2.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setRoomError('');
                  setRoomModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] hover:bg-[#F7F8FA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Room</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openBookModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: activeCampus.accentColor }}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Book Room</span>
            </button>
          </div>
        )}
      </div>

      {/* Campus rooms overview strip */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-semibold text-[#111827]">
            {activeCampus.name} Rooms ({db.rooms.length})
          </h3>
          {roomFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setRoomFilter('all')}
              className="text-xs font-medium hover:underline cursor-pointer"
              style={{ color: activeCampus.accentColor }}
            >
              Show all rooms
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {db.rooms.map((room) => {
            const count = db.roomBookings.filter((b) => b.roomId === room.id).length;
            const selected = roomFilter === room.id;
            return (
              <button
                key={room.id}
                type="button"
                onClick={() => setRoomFilter(selected ? 'all' : room.id)}
                className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#EFF4F9]'
                    : 'bg-[#F7F8FA] border-[#E4E7EC] hover:border-[#CBD5E1]'
                }`}
                style={selected ? { borderColor: activeCampus.accentColor } : undefined}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-[#111827] truncate">
                    {room.name}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-[#6B7280] shrink-0">
                    {room.capacity} seats
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#4B5563] truncate">
                  {room.building} · {room.type}
                </p>
                <p className="mt-2 text-xs font-medium tabular-nums text-[#6B7280]">
                  {count} booking{count === 1 ? '' : 's'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filters and bookings table */}
      <section className="bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#6B7280] mr-1">Date:</span>
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                dateFilter === ''
                  ? 'bg-[#EFF4F9] text-[#111827]'
                  : 'text-[#6B7280] hover:bg-[#F7F8FA]'
              }`}
              style={dateFilter === '' ? { color: activeCampus.accentColor } : undefined}
            >
              All ({db.roomBookings.length})
            </button>
            {uniqueDates.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDateFilter(d)}
                className={`px-2.5 py-1 rounded-md font-mono tabular-nums text-xs font-medium cursor-pointer transition-colors ${
                  dateFilter === d
                    ? 'bg-[#EFF4F9] text-[#111827]'
                    : 'text-[#6B7280] hover:bg-[#F7F8FA]'
                }`}
                style={dateFilter === d ? { color: activeCampus.accentColor } : undefined}
              >
                {d}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#6B7280] tabular-nums">
            Showing {sortedBookings.length} scheduled session{sortedBookings.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-xs font-medium text-[#6B7280] bg-[#F7F8FA]">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Room</th>
                <th className="py-3 px-4">Session</th>
                <th className="py-3 px-4">Booked By</th>
                {canBook && <th className="py-3 px-5 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F4F7] text-sm">
              {sortedBookings.length === 0 ? (
                <tr>
                  <td
                    colSpan={canBook ? 6 : 5}
                    className="py-10 px-5 text-center text-sm text-[#6B7280]"
                  >
                    No sessions match the selected filters.
                  </td>
                </tr>
              ) : (
                sortedBookings.map((booking) => {
                  const room = roomById(booking.roomId);
                  const course = courseById(booking.courseId);
                  const canCancel = isAdmin || booking.bookedById === currentUser.id;
                  return (
                    <tr key={booking.id} className="hover:bg-[#F9FAFB]">
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#111827] whitespace-nowrap">
                        {booking.date}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-medium text-[#111827] whitespace-nowrap">
                        {booking.startTime}–{booking.endTime}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-semibold text-[#111827]">
                          {room?.name ?? booking.roomId}
                        </div>
                        <div className="text-xs text-[#6B7280]">{room?.building ?? ''}</div>
                      </td>
                      <td className="py-3.5 px-4 min-w-[220px]">
                        <div className="text-sm font-medium text-[#111827]">{booking.title}</div>
                        <div className="text-xs text-[#6B7280] mt-0.5">
                          {booking.kind}
                          {course ? ` · ${course.code} (${course.section})` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4B5563] whitespace-nowrap">
                        {booking.bookedByName}
                      </td>
                      {canBook && (
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {canCancel ? (
                            <button
                              type="button"
                              onClick={() => cancelRoomBooking(booking.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Cancel</span>
                            </button>
                          ) : (
                            <span className="text-xs text-[#9CA3AF]">Reserved</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Book Room modal */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4">
          <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111827]">
                Book a Room · {activeCampus.name}
              </h3>
              <button
                type="button"
                onClick={() => setBookModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F7F8FA] cursor-pointer"
                aria-label="Close booking dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleBookSubmit} className="p-6 space-y-4">
              {bookError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] font-medium">
                  {bookError}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Room</label>
                  <select
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] text-[#111827]"
                    required
                  >
                    {db.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.building}, {r.capacity} seats)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Session Type
                  </label>
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value as RoomBooking['kind'])}
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] text-[#111827]"
                  >
                    {BOOKING_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Course (optional)
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] text-[#111827]"
                >
                  <option value="">General / No specific course</option>
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title} ({c.section})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Session Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CS-201 Makeup Lab Session"
                  className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg text-[#111827]"
                  required
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg text-[#111827]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Start</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg text-[#111827]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">End</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg text-[#111827]"
                    required
                  />
                </div>
              </div>

              <p className="text-xs text-[#6B7280]">
                The system checks for overlapping sessions before saving and rejects double bookings.
              </p>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setBookModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-xs font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer"
                  style={{ backgroundColor: activeCampus.accentColor }}
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Room modal (Admin only) */}
      {roomModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4">
          <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E4E7EC] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111827]">
                Add Room · {activeCampus.name}
              </h3>
              <button
                type="button"
                onClick={() => setRoomModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F7F8FA] cursor-pointer"
                aria-label="Close room dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddRoomSubmit} className="p-6 space-y-4">
              {roomError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] font-medium">
                  {roomError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Room Name</label>
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="e.g., Room 308 or Lab 4"
                  className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg text-[#111827]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Building</label>
                <input
                  type="text"
                  value={newRoomBuilding}
                  onChange={(e) => setNewRoomBuilding(e.target.value)}
                  placeholder="e.g., Academic Block B"
                  className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg text-[#111827]"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Type</label>
                  <select
                    value={newRoomType}
                    onChange={(e) =>
                      setNewRoomType(e.target.value as 'Lecture Hall' | 'Lab' | 'Seminar Room')
                    }
                    className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-lg bg-[#FFFFFF] text-[#111827]"
                  >
                    {ROOM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Capacity</label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={newRoomCapacity}
                    onChange={(e) => setNewRoomCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#D0D5DD] rounded-lg text-[#111827]"
                    required
                  />
                </div>
              </div>
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E4E7EC] text-xs font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-white text-xs font-medium cursor-pointer"
                  style={{ backgroundColor: activeCampus.accentColor }}
                >
                  Save Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
