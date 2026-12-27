import { getCadres, saveCadres, upsertCadre, updateCadre, getAnggota, getAnggotaPaginated, saveAnggota, upsertAnggota, updateAnggota, deleteCadre, deleteAnggota } from "./anggota";
import { getEvents, saveEvents, upsertEvent, deleteEvent, getDefaultEventTimeline } from "./events";
import { getRegistrations, getRegistrationsPaginated, saveRegistrations, upsertRegistration, updateRegistration, deleteRegistration } from "./registrations";
import { getRequirements, saveRequirements, upsertRequirement, deleteRequirement } from "./requirements";
import { getBoards, saveBoards, deleteBoard, deletePengurus } from "./boards";
import { getCommissariats, saveCommissariats, upsertCommissariat, deleteCommissariat } from "./commissariats";
import { getUsers, getUsersPaginated, saveUsers } from "./users";
import { getKaderisasi, saveKaderisasi, upsertKaderisasi, upsertKaderisasiBatch, deleteKaderisasi } from "./kaderisasi";
import { getKurikulum, saveKurikulum, saveKurikulumLevel } from "./kurikulum";
import {
  getSurat,
  getSuratPaginated,
  saveSurat,
  upsertSurat,
  upsertSuratBatch,
  updateSurat,
  deleteSurat,
  getSuratTemplates,
  saveSuratTemplates,
  upsertSuratTemplate,
  deleteSuratTemplate
} from "./letters";
import { getArsip, saveArsip, deleteArsip } from "./archive";
import {
  getEvaluations,
  saveEvaluations,
  deduplicateEvaluations,
  calculateEvaluationScore,
  recalculateParticipantCumulative,
  syncEvaluationsWithRegistrations,
  ensureEvaluationForRegistration
} from "./evaluations";
import { getArticles, saveArticles, deleteArticle, likeArticle, incrementArticleViews, formatArticleDate } from "./articles";
import {
  getUserCredentials,
  setUserPassword,
  getUserPassword,
  migrateUserEmail,
  deleteUserFromAuth,
  deleteUsersFromAuth,
  createAuthUser,
  updateAuthUser,
  getMyProfile
} from "./credentials";
import { getRoles, getRoleByCode, getRoleById, upsertRole, deleteRole, DEFAULT_ROLES } from "./roles";
import { normalizeKomisariat, normalizeDateString, deleteTableRow, upsertTableRow, updateTableRow } from "./core";
import { getPengajuanSK, savePengajuanSK, deletePengajuanSK } from "./pengajuan-sk";
import {
  getGalleryItems,
  getGalleryByTenant,
  saveGalleryItems,
  upsertGalleryItem,
  deleteGalleryItem
} from "./gallery";

// Unified db facade for 100% backward compatibility
export const db = {
  // Galeri / Gallery Dokumentasi Kegiatan
  getGalleryItems,
  getGalleryByTenant,
  saveGalleryItems,
  upsertGalleryItem,
  deleteGalleryItem,

  // Cadres / Anggota
  getCadres,
  saveCadres,
  upsertCadre,
  updateCadre,
  getAnggota,
  getAnggotaPaginated,
  saveAnggota,
  upsertAnggota,
  updateAnggota,
  deleteCadre,
  deleteAnggota,
  deleteTableRow,
  upsertTableRow,
  updateTableRow,

  // Events / Kegiatan
  getEvents,
  saveEvents,
  upsertEvent,
  deleteEvent,

  // Registrations / Pendaftaran
  getRegistrations,
  getRegistrationsPaginated,
  saveRegistrations,
  upsertRegistration,
  updateRegistration,
  deleteRegistration,

  // Requirements / Persyaratan RTL
  getRequirements,
  saveRequirements,
  upsertRequirement,
  deleteRequirement,

  // Boards / Pengurus
  getBoards,
  saveBoards,
  deleteBoard,
  deletePengurus,

  // Commissariats / Komisariat
  getCommissariats,
  saveCommissariats,
  upsertCommissariat,
  deleteCommissariat,

  // Users & Auth
  getUsers,
  getUsersPaginated,
  saveUsers,
  getMyProfile,

  // Kaderisasi
  getKaderisasi,
  saveKaderisasi,
  upsertKaderisasi,
  upsertKaderisasiBatch,
  deleteKaderisasi,

  // Surat & Template
  getSurat,
  getSuratPaginated,
  saveSurat,
  upsertSurat,
  upsertSuratBatch,
  updateSurat,
  deleteSurat,
  getSuratTemplates,
  saveSuratTemplates,
  upsertSuratTemplate,
  deleteSuratTemplate,

  // Pengajuan SK
  getPengajuanSK,
  savePengajuanSK,
  deletePengajuanSK,

  // Arsip
  getArsip,
  saveArsip,
  deleteArsip,

  // Evaluations / Penilaian Instruktur
  deduplicateEvaluations,
  getEvaluations,
  saveEvaluations,
  syncEvaluationsWithRegistrations,
  ensureEvaluationForRegistration,

  // Kurikulum
  getKurikulum,
  saveKurikulum,
  saveKurikulumLevel,

  // Articles
  getArticles,
  saveArticles,
  deleteArticle,
  likeArticle,
  incrementArticleViews,

  // Roles & Multi-Tenancy Roles
  getRoles,
  getRoleByCode,
  getRoleById,
  upsertRole,
  deleteRole,

  // Auth & Credentials helpers
  getUserCredentials,
  setUserPassword,
  getUserPassword,
  migrateUserEmail,
  deleteUserFromAuth,
  deleteUsersFromAuth,
};

// Export all types and models
export * from "./types";

// Export all default constants
export * from "./defaults";

// Export all standalone helpers
export {
  getDefaultEventTimeline,
  calculateEvaluationScore,
  recalculateParticipantCumulative,
  deduplicateEvaluations,
  syncEvaluationsWithRegistrations,
  ensureEvaluationForRegistration,
  formatArticleDate,
  normalizeKomisariat,
  normalizeDateString,
  deleteTableRow,
  upsertTableRow,
  deleteCadre,
  deleteAnggota,
  deleteBoard,
  deletePengurus,
  deleteEvent,
  upsertRegistration,
  updateRegistration,
  deleteRegistration,
  upsertRequirement,
  deleteRequirement,
  upsertCadre,
  upsertAnggota,
  getUserCredentials,
  setUserPassword,
  getUserPassword,
  migrateUserEmail,
  deleteUserFromAuth,
  deleteUsersFromAuth,
  createAuthUser,
  updateAuthUser,
  getMyProfile,
  getAnggotaPaginated,
  getRegistrationsPaginated,
  getUsersPaginated,
  incrementArticleViews,
  getRoles,
  getRoleByCode,
  getRoleById,
  upsertRole,
  deleteRole,
  DEFAULT_ROLES,
  getPengajuanSK,
  savePengajuanSK,
  deletePengajuanSK,
  getGalleryItems,
  getGalleryByTenant,
  saveGalleryItems,
  upsertGalleryItem,
  deleteGalleryItem,
  deleteArsip
};

export { generateUUID, isValidUUID } from "../utils";
export * from "./certificatePdf";
export * from "./pengajuan-sk";
export * from "./archive";
export * from "./gallery";
export * from "./anggota";
