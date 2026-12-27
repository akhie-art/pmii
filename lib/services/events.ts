import { EventActivity, EventStageTimeline } from "./types";
import { KEYS } from "./defaults";
import { getTableData, saveTableData, normalizeKomisariat } from "./core";

export function getDefaultEventTimeline(event?: Partial<EventActivity>): EventStageTimeline {
  const isEventOpen = event?.status === "OPEN";
  const baseDate = event?.date ? new Date(event.date) : new Date();
  const isValidDate = !isNaN(baseDate.getTime());
  const actualBase = isValidDate ? baseDate : new Date();

  const regStart = new Date(actualBase);
  regStart.setDate(regStart.getDate() - 14);

  const regEnd = new Date(actualBase);
  regEnd.setDate(regEnd.getDate() - 3);

  const screenStart = new Date(actualBase);
  screenStart.setDate(screenStart.getDate() - 2);

  const screenEnd = new Date(actualBase);
  screenEnd.setDate(screenEnd.getDate() - 1);

  const evStart = new Date(actualBase);

  const evEnd = new Date(actualBase);
  evEnd.setDate(evEnd.getDate() + 2);

  const gradDate = new Date(evEnd);

  const formatDate = (d: Date) => d.toISOString().split("T")[0];

  const defaultTimeline: EventStageTimeline = {
    registration: { isOpen: isEventOpen },
    forum: { isOpen: true },
    rtl: { isOpen: true },
    certification: { isOpen: true },
    registrationStart: formatDate(regStart),
    registrationEnd: formatDate(regEnd),
    screeningStart: formatDate(screenStart),
    screeningEnd: formatDate(screenEnd),
    eventStart: formatDate(evStart),
    eventEnd: formatDate(evEnd),
    graduationDate: formatDate(gradDate),
    activeStage: "REGISTRATION"
  };

  if (event?.timeline) {
    let parsedTimeline = event.timeline;
    if (typeof parsedTimeline === "string") {
      try {
        parsedTimeline = JSON.parse(parsedTimeline);
      } catch {
        parsedTimeline = defaultTimeline;
      }
    }

    return {
      ...defaultTimeline,
      ...parsedTimeline,
      registration: {
        ...defaultTimeline.registration,
        ...(parsedTimeline.registration || {}),
        isOpen: parsedTimeline.registration?.isOpen !== undefined 
          ? Boolean(parsedTimeline.registration.isOpen) 
          : isEventOpen
      },
      forum: {
        ...defaultTimeline.forum,
        ...(parsedTimeline.forum || {}),
        isOpen: parsedTimeline.forum?.isOpen !== undefined 
          ? Boolean(parsedTimeline.forum.isOpen) 
          : true
      },
      rtl: {
        ...defaultTimeline.rtl,
        ...(parsedTimeline.rtl || {}),
        isOpen: parsedTimeline.rtl?.isOpen !== undefined 
          ? Boolean(parsedTimeline.rtl.isOpen) 
          : true
      },
      certification: {
        ...defaultTimeline.certification,
        ...(parsedTimeline.certification || {}),
        isOpen: parsedTimeline.certification?.isOpen !== undefined 
          ? Boolean(parsedTimeline.certification.isOpen) 
          : true
      }
    };
  }

  return defaultTimeline;
}

export async function getEvents(defaultData: EventActivity[] = []): Promise<EventActivity[]> {
  const list = await getTableData<EventActivity>("kegiatan", KEYS.EVENTS, defaultData);
  let hadLegacy = false;
  const cleaned = (list || [])
    .filter((e) => {
      const isLegacy = ["act-mapaba-2026", "act-pkd-2026"].includes(e.id);
      if (isLegacy) hadLegacy = true;
      return !isLegacy;
    })
    .map((e) => {
      const sessions = (e.sessions || []).filter(
        (s) =>
          !s.includes("Sejarah & Ke-PMII-an") &&
          !s.includes("Analisis Sosial & Kebijakan Publik") &&
          !s.includes("Sesi Registrasi Awal")
      );
      if (sessions.length !== (e.sessions || []).length) {
        hadLegacy = true;
      }
      const waMatch = typeof e.description === "string" ? e.description.match(/<!--\s*WA_LINK:(.*?)\s*-->/) : null;
      const waGroupLink = e.waGroupLink || (waMatch ? waMatch[1]?.trim() : undefined);
      const cleanDescription = typeof e.description === "string" 
        ? e.description.replace(/\s*<!--\s*WA_LINK:.*?\s*-->/g, "").trim()
        : e.description;

      const parsedTwibbon = typeof (e as any).twibbon === "string"
        ? (() => {
            try {
              return JSON.parse((e as any).twibbon);
            } catch {
              return (e as any).twibbon;
            }
          })()
        : e.twibbon;

      return {
        ...e,
        timeline: e.timeline || getDefaultEventTimeline(e),
        description: cleanDescription,
        waGroupLink,
        sessions,
        formFields: e.formFields || (e as any).formfields || [],
        commissariat: normalizeKomisariat(e.commissariat),
        twibbon: parsedTwibbon
      };
    });

  if (hadLegacy && typeof window !== "undefined") {
    try {
      localStorage.setItem(KEYS.EVENTS, JSON.stringify(cleaned));
    } catch (err) {
      console.warn("Failed to sync cleaned events to localStorage", err);
    }
  }
  return cleaned;
}

function normalizeEventForSave(e: EventActivity) {
  const { formFields, ...rest } = e as any;
  const cleanDescription = typeof e.description === "string"
    ? e.description.replace(/\s*<!--\s*WA_LINK:.*?\s*-->/g, "").trim()
    : (e.description || "");
  return {
    ...rest,
    timeline: e.timeline || getDefaultEventTimeline(e),
    description: cleanDescription,
    waGroupLink: e.waGroupLink || null,
    created_at: (e as any).created_at || new Date().toISOString(),
    commissariat: normalizeKomisariat(e.commissariat)
  };
}

export async function saveEvents(eventsList: EventActivity[]): Promise<boolean> {
  const normalized = eventsList.map(normalizeEventForSave);
  return saveTableData<EventActivity>("kegiatan", KEYS.EVENTS, normalized as any);
}

export async function upsertEvent(event: EventActivity): Promise<boolean> {
  const normalized = normalizeEventForSave(event);
  return saveTableData<EventActivity>("kegiatan", KEYS.EVENTS, [normalized as any], {
    mergeLocalCache: true
  });
}

export async function deleteEvent(id: string): Promise<boolean> {
  const { deleteTableRow } = await import("./core");
  const { supabase, isSupabaseConfigured } = await import("../supabase");

  // 1. Hapus pendaftaran yang terkait dengan kegiatan ini dari Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      const { error: regErr } = await supabase.from("pendaftaran").delete().eq("eventId", id);
      if (regErr) {
        console.warn("Notice deleting event registrations from Supabase:", regErr.message);
      }
    } catch (e) {
      console.warn("Notice deleting registrations for event:", e);
    }
  }

  // 2. Bersihkan pendaftaran terkait di LocalStorage
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(KEYS.REGISTRATIONS);
      if (stored) {
        const regs = JSON.parse(stored) as any[];
        const filtered = regs.filter((r) => String(r.eventId) !== String(id));
        localStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(filtered));
      }
    } catch {}
  }

  // 3. Hapus kegiatan dari tabel kegiatan dan LocalStorage
  return deleteTableRow("kegiatan", id, KEYS.EVENTS);
}

