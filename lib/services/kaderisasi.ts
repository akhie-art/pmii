import { Kaderisasi } from "./types";
import { KEYS } from "./defaults";
import { supabase, isSupabaseConfigured, deleteStorageFile } from "../supabase";
import { CABANG_TENANT_ID, getTenantIdByName, getTenantNameById } from "../tenancy";
import { saveTableData, deleteTableRow } from "./core";

function normalizeKaderisasiItem(k: Kaderisasi) {
  const commStr = typeof k.commissariat === "string" ? k.commissariat : "";
  const resolvedTenantId =
    k.tenant_id ||
    k.komisariat_id ||
    (commStr ? getTenantIdByName(commStr) : null) ||
    CABANG_TENANT_ID;

  return {
    id: k.id,
    nama: k.nama,
    tipe: k.tipe,
    tenant_id: resolvedTenantId,
    formFields: k.formFields || [],
    materi: k.materi || [],
    certificateTemplate: k.certificateTemplate || null,
    certificateConfig: k.certificateConfig || null,
    createdAt: k.createdAt || (k as any).created_at || new Date().toISOString()
  };
}

export async function getKaderisasi(): Promise<Kaderisasi[]> {
  let supabaseList: Kaderisasi[] = [];
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("kaderisasi")
        .select("*")
        .order("createdAt", { ascending: false });
      if (!error && data) {
        supabaseList = data.map((d: any) => {
          const tid = d.tenant_id || d.komisariat_id || null;
          return {
            ...d,
            tenant_id: tid,
            komisariat_id: tid,
            commissariat: d.commissariat || (tid ? getTenantNameById(tid) : "Pengurus Cabang Grobogan"),
            formFields: d.formFields || d.formfields || [],
            materi: d.materi || [],
            certificateTemplate: d.certificateTemplate || d.certificatetemplate || undefined,
            certificateConfig: d.certificateConfig || d.certificateconfig || undefined
          };
        });
      } else if (error) {
        console.error("Supabase read error on kaderisasi:", error.message);
      }
    } catch (err) {
      console.error("Failed to fetch from Supabase for kaderisasi:", err);
    }
  }

  // Load local storage fallback list
  let localList: Kaderisasi[] = [];
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem(KEYS.KADERISASI);
    if (stored) {
      try {
        localList = JSON.parse(stored).map((d: any) => ({
          ...d,
          formFields: d.formFields || [],
          materi: d.materi || [],
          certificateTemplate: d.certificateTemplate || undefined,
          certificateConfig: d.certificateConfig || undefined
        }));
      } catch (e) {
        console.error("Error parsing local kaderisasi", e);
      }
    }
  }

  // If we fetched successfully from Supabase, sync back to local storage
  if (supabaseList.length > 0) {
    if (typeof window !== "undefined") {
      localStorage.setItem(KEYS.KADERISASI, JSON.stringify(supabaseList));
    }
    return supabaseList;
  }

  return localList;
}

export async function saveKaderisasi(kaderisasiList: Kaderisasi[]): Promise<boolean> {
  const normalized = kaderisasiList.map(normalizeKaderisasiItem);
  return saveTableData("kaderisasi", KEYS.KADERISASI, normalized as any);
}

export async function upsertKaderisasi(item: Kaderisasi): Promise<boolean> {
  const normalized = normalizeKaderisasiItem(item);
  return saveTableData("kaderisasi", KEYS.KADERISASI, [normalized as any], {
    mergeLocalCache: true
  });
}

export async function upsertKaderisasiBatch(items: Kaderisasi[]): Promise<boolean> {
  if (items.length === 0) return true;
  const normalized = items.map(normalizeKaderisasiItem);
  return saveTableData("kaderisasi", KEYS.KADERISASI, normalized as any, {
    mergeLocalCache: true
  });
}

export async function deleteKaderisasi(id: string): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: toDelete } = await supabase
        .from("kaderisasi")
        .select('id, "certificateTemplate", syllabus, modul')
        .eq("id", id)
        .maybeSingle();

      if (toDelete) {
        if (toDelete.certificateTemplate) await deleteStorageFile(toDelete.certificateTemplate);
        if (toDelete.syllabus?.fileUrl) await deleteStorageFile(toDelete.syllabus.fileUrl);
        if (toDelete.modul?.fileUrl) await deleteStorageFile(toDelete.modul.fileUrl);
      }
    } catch (cleanupErr) {
      console.warn("Storage cleanup notice on kaderisasi deletion:", cleanupErr);
    }
  }

  return deleteTableRow("kaderisasi", id, KEYS.KADERISASI);
}
