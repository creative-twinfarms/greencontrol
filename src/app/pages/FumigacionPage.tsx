import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { es } from "date-fns/locale";
import {
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  SprayCan,
  UserRound,
  X,
} from "lucide-react";
import clsx from "clsx";

type FumigationEvent = {
  id: string;
  recordName: string;
  date: Date;
  time: string;
  sector: string;
  product: string;
  responsible: string;
  notes: string;
};

type EventForm = {
  time: string;
  sector: string;
  product: string;
  responsible: string;
  notes: string;
};

const weekDays = ["DOM", "LUN", "MAR", "MIE", "JUE", "VIE", "SAB"];
const storageKey = "greencontrol:fumigation-events";
const referenceToday = new Date(2026, 4, 8);
const expiredSeedEvent: FumigationEvent = {
  id: "seed-expired-fumigation",
  recordName: "Fumigación #0",
  date: new Date(2026, 2, 8),
  time: "08:30",
  sector: "123456",
  product: "Tratamiento preventivo",
  responsible: "Equipo de campo",
  notes: "Registro de ejemplo vencido para validar descarga historica.",
};

const emptyForm: EventForm = {
  time: "09:00",
  sector: "",
  product: "",
  responsible: "",
  notes: "",
};

function parseStoredEvents(): FumigationEvent[] {
  const rawEvents = window.localStorage.getItem(storageKey);

  if (!rawEvents) {
    return [expiredSeedEvent];
  }

  try {
    const parsedEvents = JSON.parse(rawEvents) as Array<Omit<FumigationEvent, "date"> & { date: string }>;
    const events = parsedEvents.map((event) => ({
      ...event,
      recordName: event.id === expiredSeedEvent.id ? expiredSeedEvent.recordName : event.recordName,
      sector: event.id === expiredSeedEvent.id ? expiredSeedEvent.sector : event.sector,
      date: new Date(event.date),
    }));
    return events.some((event) => event.id === expiredSeedEvent.id) ? events : [expiredSeedEvent, ...events];
  } catch {
    return [expiredSeedEvent];
  }
}

function getExpirationDate(date: Date) {
  const expirationDate = new Date(date);
  expirationDate.setDate(expirationDate.getDate() + 30);
  return expirationDate;
}

function isEventExpired(event: FumigationEvent) {
  return getExpirationDate(event.date) < referenceToday;
}

function MiniCalendar({
  days,
  currentMonth,
  selectedDay,
  onSelectDay,
}: {
  days: Date[];
  currentMonth: Date;
  selectedDay: Date;
  onSelectDay: (day: Date) => void;
}) {
  return (
    <div className="rounded-[8px] border border-[#dfe3e8] bg-white p-[14px]">
      <div className="mb-[12px] flex items-center justify-between">
        <p className="font-['Poppins:SemiBold',sans-serif] text-[14px] text-[#161c24]">
          {format(currentMonth, "MMMM yyyy", { locale: es })}
        </p>
      </div>
      <div className="grid grid-cols-7 gap-[4px] text-center">
        {weekDays.map((day) => (
          <p key={day} className="font-['Poppins:Medium',sans-serif] text-[10px] text-[#637381]">
            {day[0]}
          </p>
        ))}
        {days.map((day) => (
          <button
            key={day.toISOString()}
            type="button"
            onClick={() => onSelectDay(day)}
            className={clsx(
              "flex h-[26px] items-center justify-center rounded-full font-['Poppins:Regular',sans-serif] text-[11px] transition-colors",
              !isSameMonth(day, currentMonth) && "text-[#c4cdd5]",
              isSameDay(day, selectedDay) && "bg-[#00512f] text-white",
              !isSameDay(day, selectedDay) && isToday(day) && "bg-[#e8f5e9] text-[#00512f]",
              !isSameDay(day, selectedDay) && "hover:bg-[#f4f6f8]"
            )}
          >
            {format(day, "d")}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function FumigacionPage() {
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(new Date(2026, 4, 1));
  const [selectedDay, setSelectedDay] = useState(new Date(2026, 4, 8));
  const [events, setEvents] = useState<FumigationEvent[]>(() => parseStoredEvents());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [createdRecord, setCreatedRecord] = useState<FumigationEvent | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);

  useEffect(() => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(events.map((event) => ({ ...event, date: event.date.toISOString() })))
    );
  }, [events]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    return eachDayOfInterval({
      start: startOfWeek(monthStart, { weekStartsOn: 0 }),
      end: endOfWeek(monthEnd, { weekStartsOn: 0 }),
    });
  }, [currentMonth]);

  const selectedDayEvents = events
    .filter((event) => isSameDay(event.date, selectedDay))
    .sort((a, b) => a.time.localeCompare(b.time));

  const monthEvents = events.filter((event) => isSameMonth(event.date, currentMonth));
  const expiredEvents = events.filter(isEventExpired);

  const openDialogForDay = (day: Date) => {
    setSelectedDay(day);
    setCurrentMonth(startOfMonth(day));
    setForm(emptyForm);
    setEditingEventId(null);
    setIsDialogOpen(true);
  };

  const openDialogForEvent = (event: FumigationEvent) => {
    setSelectedDay(event.date);
    setCurrentMonth(startOfMonth(event.date));
    setForm({
      time: event.time,
      sector: event.sector === "Contenedor sin definir" ? "" : event.sector,
      product: event.product === "Producto sin definir" ? "" : event.product,
      responsible: event.responsible === "Responsable sin definir" ? "" : event.responsible,
      notes: event.notes,
    });
    setEditingEventId(event.id);
    setIsDialogOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (editingEventId) {
      setEvents((currentEvents) =>
        currentEvents.map((currentEvent) =>
          currentEvent.id === editingEventId
            ? {
                ...currentEvent,
                date: selectedDay,
                time: form.time,
                sector: form.sector || "Contenedor sin definir",
                product: form.product || "Producto sin definir",
                responsible: form.responsible || "Responsable sin definir",
                notes: form.notes,
              }
            : currentEvent
        )
      );
      setIsDialogOpen(false);
      setEditingEventId(null);
      setForm(emptyForm);
      return;
    }
    const recordName = `Fumigación #${events.length + 1}`;
    const newEvent: FumigationEvent = {
      id: crypto.randomUUID(),
      recordName,
      date: selectedDay,
      time: form.time,
      sector: form.sector || "Contenedor sin definir",
      product: form.product || "Producto sin definir",
      responsible: form.responsible || "Responsable sin definir",
      notes: form.notes,
    };

    setEvents((currentEvents) => [...currentEvents, newEvent]);
    setIsDialogOpen(false);
    setCreatedRecord(newEvent);
    setForm(emptyForm);
  };

  const goToCertificationRecord = () => {
    if (!createdRecord) {
      return;
    }

    const params = new URLSearchParams({
      tab: "certificados",
      registro: createdRecord.id,
    });
    navigate(`/perfil?${params.toString()}`);
  };

  const goToEditingCertificationRecord = () => {
    if (!editingEventId) {
      return;
    }

    const params = new URLSearchParams({
      tab: "certificados",
      registro: editingEventId,
    });
    navigate(`/perfil?${params.toString()}`);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-[16px] md:gap-[20px]">
      <div className="flex flex-col gap-[12px] rounded-[8px] border border-[#dfe3e8] bg-white px-[16px] py-[14px] shadow-[0px_1px_2px_rgba(145,158,171,0.12)] md:flex-row md:items-center md:justify-between md:px-[20px]">
        <div className="flex items-center gap-[12px]">
          <div className="flex size-[42px] items-center justify-center rounded-[8px] bg-[#e8f5e9] text-[#00512f]">
            <SprayCan className="h-[22px] w-[22px]" />
          </div>
          <div>
            <p className="font-['Poppins:SemiBold',sans-serif] text-[20px] leading-[1.2] text-[#161c24]">
              Fumigación
            </p>
            <p className="font-['Poppins:Regular',sans-serif] text-[13px] leading-[1.5] text-[#637381]">
              Agenda mensual de aplicaciones y tratamientos
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-[8px]">
          <button
            type="button"
            onClick={() => {
              const today = new Date(2026, 4, 8);
              setCurrentMonth(startOfMonth(today));
              setSelectedDay(today);
            }}
            className="h-[38px] rounded-full border border-[#c4cdd5] px-[16px] font-['Poppins:Medium',sans-serif] text-[13px] text-[#161c24] transition-colors hover:bg-[#f4f6f8]"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth((month) => subMonths(month, 1))}
            className="flex size-[38px] items-center justify-center rounded-full text-[#637381] transition-colors hover:bg-[#f4f6f8]"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-[20px] w-[20px]" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth((month) => addMonths(month, 1))}
            className="flex size-[38px] items-center justify-center rounded-full text-[#637381] transition-colors hover:bg-[#f4f6f8]"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="h-[20px] w-[20px]" />
          </button>
          <p className="min-w-[140px] font-['Poppins:SemiBold',sans-serif] text-[18px] capitalize text-[#161c24]">
            {format(currentMonth, "MMMM yyyy", { locale: es })}
          </p>
        </div>
      </div>

      <div className="grid gap-[16px] lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-[14px]">
          <MiniCalendar
            days={calendarDays}
            currentMonth={currentMonth}
            selectedDay={selectedDay}
            onSelectDay={(day) => {
              setSelectedDay(day);
              setCurrentMonth(startOfMonth(day));
            }}
          />

          <div className="rounded-[8px] border border-[#dfe3e8] bg-white p-[14px]">
            <p className="mb-[12px] font-['Poppins:SemiBold',sans-serif] text-[14px] text-[#161c24]">
              Registros del mes
            </p>
            <div className="flex flex-col gap-[10px]">
              <div className="flex items-center justify-between rounded-[6px] bg-[#f4f6f8] px-[10px] py-[9px]">
                <span className="font-['Poppins:Regular',sans-serif] text-[12px] text-[#637381]">Citas creadas</span>
                <span className="font-['Poppins:SemiBold',sans-serif] text-[13px] text-[#00512f]">{monthEvents.length}</span>
              </div>
              <div className="rounded-[6px] bg-[#e8f5e9] px-[10px] py-[9px]">
                <p className="font-['Poppins:Regular',sans-serif] text-[12px] leading-[1.5] text-[#2f5d42]">
                  Cada cita genera un registro en Certificaciones para completar la documentación.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[8px] border border-[#dfe3e8] bg-white p-[14px]">
            <p className="font-['Poppins:SemiBold',sans-serif] text-[14px] text-[#161c24]">
              {format(selectedDay, "d 'de' MMMM", { locale: es })}
            </p>
            <div className="mt-[12px] flex flex-col gap-[8px]">
              {selectedDayEvents.length > 0 ? (
                selectedDayEvents.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => openDialogForEvent(event)}
                    className="w-full rounded-[6px] border border-[#dfe3e8] p-[10px] text-left transition-colors hover:bg-[#f8fbf8]"
                  >
                    <p className="font-['Poppins:SemiBold',sans-serif] text-[12px] text-[#161c24]">
                      {event.recordName}
                    </p>
                    <p className="mt-[2px] font-['Poppins:Regular',sans-serif] text-[11px] text-[#637381]">
                      {event.time} - {event.sector}
                    </p>
                  </button>
                ))
              ) : (
                <p className="font-['Poppins:Regular',sans-serif] text-[12px] leading-[1.5] text-[#637381]">
                  Sin fumigaciones agendadas para este dia.
                </p>
              )}
            </div>
          </div>

          {expiredEvents.length > 0 ? (
            <div className="rounded-[8px] border border-[#ffd59a] bg-white p-[14px]">
              <p className="mb-[12px] font-['Poppins:SemiBold',sans-serif] text-[14px] text-[#161c24]">
                Registros vencidos
              </p>
              <div className="flex flex-col gap-[8px]">
                {expiredEvents.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => {
                      setSelectedDay(event.date);
                      setCurrentMonth(startOfMonth(event.date));
                    }}
                    className="w-full rounded-[6px] border border-[#ffd59a] bg-[#fff8ed] p-[10px] text-left transition-colors hover:bg-[#fff4e5]"
                  >
                    <p className="font-['Poppins:SemiBold',sans-serif] text-[12px] text-[#b45309]">
                      {event.recordName}
                    </p>
                    <p className="mt-[2px] font-['Poppins:Regular',sans-serif] text-[11px] text-[#637381]">
                      {format(event.date, "dd/MM/yyyy")} - Expiró {format(getExpirationDate(event.date), "dd/MM/yyyy")}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </aside>

        <section className="overflow-hidden rounded-[8px] border border-[#dfe3e8] bg-white">
          <div className="grid grid-cols-7 border-b border-[#dfe3e8] bg-[#f9fafb]">
            {weekDays.map((day) => (
              <div key={day} className="px-[10px] py-[10px] text-center">
                <p className="font-['Poppins:SemiBold',sans-serif] text-[11px] text-[#637381]">{day}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {calendarDays.map((day) => {
              const dayEvents = events
                .filter((event) => isSameDay(event.date, day))
                .sort((a, b) => a.time.localeCompare(b.time));
              const belongsToMonth = isSameMonth(day, currentMonth);

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => openDialogForDay(day)}
                  className={clsx(
                    "group min-h-[118px] border-b border-r border-[#dfe3e8] p-[8px] text-left transition-colors hover:bg-[#f8fbf8] md:min-h-[154px]",
                    !belongsToMonth && "bg-[#fbfcfd]",
                    isSameDay(day, selectedDay) && "bg-[#f1f8f3]"
                  )}
                >
                  <div className="mb-[8px] flex items-center justify-between">
                    <span
                      className={clsx(
                        "flex size-[26px] items-center justify-center rounded-full font-['Poppins:Medium',sans-serif] text-[12px]",
                        !belongsToMonth && "text-[#c4cdd5]",
                        belongsToMonth && "text-[#161c24]",
                        isToday(day) && "bg-[#00512f] text-white",
                        isSameDay(day, selectedDay) && !isToday(day) && "bg-[#dff1e5] text-[#00512f]"
                      )}
                    >
                      {format(day, "d")}
                    </span>
                    <CalendarPlus className="h-[15px] w-[15px] text-[#919eab] opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <div className="flex flex-col gap-[5px]">
                    {dayEvents.slice(0, 3).map((event) => (
                      <div
                        key={event.id}
                        onClick={(clickEvent) => {
                          clickEvent.stopPropagation();
                          openDialogForEvent(event);
                        }}
                        className={clsx(
                          "truncate rounded-[4px] border px-[7px] py-[4px] font-['Poppins:Medium',sans-serif] text-[11px] leading-none",
                          "border-[#00512f] bg-[#00512f] text-white"
                        )}
                      >
                        {event.recordName} · {event.time}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <p className="font-['Poppins:Medium',sans-serif] text-[11px] text-[#637381]">
                        +{dayEvents.length - 3} mas
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {isDialogOpen && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 px-[12px] py-[16px] md:items-center">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-[520px] rounded-[8px] bg-white shadow-[0px_18px_50px_rgba(22,28,36,0.22)]"
          >
            <div className="flex items-center justify-between border-b border-[#dfe3e8] px-[18px] py-[14px]">
              <div>
                <p className="font-['Poppins:SemiBold',sans-serif] text-[16px] text-[#161c24]">
                  {editingEventId ? "Editar fumigación" : "Agendar fumigación"}
                </p>
                <p className="font-['Poppins:Regular',sans-serif] text-[12px] capitalize text-[#637381]">
                  {format(selectedDay, "EEEE d 'de' MMMM yyyy", { locale: es })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsDialogOpen(false);
                  setEditingEventId(null);
                }}
                className="flex size-[36px] items-center justify-center rounded-full text-[#637381] transition-colors hover:bg-[#f4f6f8]"
                aria-label="Cerrar"
              >
                <X className="h-[20px] w-[20px]" />
              </button>
            </div>

            <div className="grid gap-[12px] px-[18px] py-[16px] md:grid-cols-2">
              <label className="flex flex-col gap-[6px]">
                <span className="flex items-center gap-[6px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#637381]">
                  <Clock className="h-[15px] w-[15px]" />
                  Hora
                </span>
                <input
                  type="time"
                  value={form.time}
                  onChange={(event) => setForm((value) => ({ ...value, time: event.target.value }))}
                  className="h-[40px] rounded-[6px] border border-[#dfe3e8] px-[10px] font-['Poppins:Regular',sans-serif] text-[13px] outline-none focus:border-[#00512f]"
                />
              </label>
              <label className="flex flex-col gap-[6px]">
                <span className="flex items-center gap-[6px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#637381]">
                  <MapPin className="h-[15px] w-[15px]" />
                  Numero de Contenedor
                </span>
                <input
                  value={form.sector}
                  onChange={(event) => setForm((value) => ({ ...value, sector: event.target.value }))}
                  placeholder="Ej. 123456"
                  className="h-[40px] rounded-[6px] border border-[#dfe3e8] px-[10px] font-['Poppins:Regular',sans-serif] text-[13px] outline-none focus:border-[#00512f]"
                />
              </label>
              <label className="flex flex-col gap-[6px]">
                <span className="flex items-center gap-[6px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#637381]">
                  <SprayCan className="h-[15px] w-[15px]" />
                  Producto
                </span>
                <input
                  value={form.product}
                  onChange={(event) => setForm((value) => ({ ...value, product: event.target.value }))}
                  placeholder="Ej. Biofungicida"
                  className="h-[40px] rounded-[6px] border border-[#dfe3e8] px-[10px] font-['Poppins:Regular',sans-serif] text-[13px] outline-none focus:border-[#00512f]"
                />
              </label>
              <label className="flex flex-col gap-[6px]">
                <span className="flex items-center gap-[6px] font-['Poppins:Medium',sans-serif] text-[12px] text-[#637381]">
                  <UserRound className="h-[15px] w-[15px]" />
                  Responsable
                </span>
                <input
                  value={form.responsible}
                  onChange={(event) => setForm((value) => ({ ...value, responsible: event.target.value }))}
                  placeholder="Ej. Equipo de campo"
                  className="h-[40px] rounded-[6px] border border-[#dfe3e8] px-[10px] font-['Poppins:Regular',sans-serif] text-[13px] outline-none focus:border-[#00512f]"
                />
              </label>
              <label className="flex flex-col gap-[6px] md:col-span-2">
                <span className="font-['Poppins:Medium',sans-serif] text-[12px] text-[#637381]">Notas</span>
                <textarea
                  value={form.notes}
                  onChange={(event) => setForm((value) => ({ ...value, notes: event.target.value }))}
                  placeholder="Observaciones de clima, dosis o preparacion"
                  className="min-h-[86px] resize-none rounded-[6px] border border-[#dfe3e8] px-[10px] py-[9px] font-['Poppins:Regular',sans-serif] text-[13px] outline-none focus:border-[#00512f]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-[10px] border-t border-[#dfe3e8] px-[18px] py-[14px]">
              {editingEventId ? (
                <button
                  type="button"
                  onClick={goToEditingCertificationRecord}
                  className="mr-auto h-[38px] rounded-[4px] border border-[#00512f] px-[14px] font-['Poppins:Medium',sans-serif] text-[13px] text-[#00512f] transition-colors hover:bg-[#e8f5e9]"
                >
                  Ver Certificaciones
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setIsDialogOpen(false);
                  setEditingEventId(null);
                }}
                className="h-[38px] rounded-[4px] border border-[#c4cdd5] px-[14px] font-['Poppins:Medium',sans-serif] text-[13px] text-[#161c24] transition-colors hover:bg-[#f4f6f8]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex h-[38px] items-center gap-[8px] rounded-[4px] bg-[#00512f] px-[14px] font-['Poppins:Medium',sans-serif] text-[13px] text-white transition-colors hover:bg-[#006d3f]"
              >
                <CheckCircle2 className="h-[17px] w-[17px]" />
                {editingEventId ? "Guardar cambios" : "Agendar Cita"}
              </button>
            </div>
          </form>
        </div>
      )}

      {createdRecord && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 px-[12px] py-[16px] md:items-center">
          <div className="w-full max-w-[480px] rounded-[8px] bg-white shadow-[0px_18px_50px_rgba(22,28,36,0.22)]">
            <div className="flex flex-col items-center px-[22px] py-[24px] text-center">
              <div className="mb-[14px] flex size-[52px] items-center justify-center rounded-full bg-[#e8f5e9] text-[#00512f]">
                <CheckCircle2 className="h-[28px] w-[28px]" />
              </div>
              <p className="font-['Poppins:SemiBold',sans-serif] text-[18px] text-[#161c24]">
                Registro generado en Certificaciones
              </p>
              <p className="mt-[8px] max-w-[380px] font-['Poppins:Regular',sans-serif] text-[13px] leading-[1.6] text-[#637381]">
                Se creó el registro {createdRecord.recordName} con fecha {format(createdRecord.date, "dd/MM/yyyy")} a las {createdRecord.time}. Para cerrar el proceso, completá la documentación restante en Certificaciones.
              </p>
            </div>
            <div className="flex items-center justify-end gap-[10px] border-t border-[#dfe3e8] px-[18px] py-[14px]">
              <button
                type="button"
                onClick={() => setCreatedRecord(null)}
                className="h-[38px] rounded-[4px] border border-[#c4cdd5] px-[14px] font-['Poppins:Medium',sans-serif] text-[13px] text-[#161c24] transition-colors hover:bg-[#f4f6f8]"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={goToCertificationRecord}
                className="h-[38px] rounded-[4px] bg-[#00512f] px-[14px] font-['Poppins:Medium',sans-serif] text-[13px] text-white transition-colors hover:bg-[#006d3f]"
              >
                Ir a Certificaciones
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
