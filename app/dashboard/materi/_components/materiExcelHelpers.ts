import { exportToExcel } from "@/lib/excel";
import type {
  KaderisasiLevel,
  MaterialFile,
  SyllabusItem,
  QuizQuestion,
  FileAttachment
} from "./types";

function splitList(raw: string): string[] {
  return raw
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (Array.isArray(obj.richText)) {
      return obj.richText.map((rt: { text?: string }) => rt.text || "").join("").trim();
    }
    if (obj.text !== undefined) return String(obj.text).trim();
    if (obj.result !== undefined) return String(obj.result).trim();
    if (val instanceof Date) return val.toISOString().slice(0, 10);
  }
  return String(val).trim();
}

function worksheetToObjects(worksheet: import("exceljs").Worksheet): Record<string, string>[] {
  const rows: string[][] = [];
  const colCount = Math.max(worksheet.columnCount, 1);

  worksheet.eachRow({ includeEmpty: false }, (row) => {
    const vals: string[] = [];
    for (let i = 1; i <= colCount; i++) {
      vals.push(cellToString(row.getCell(i).value));
    }
    rows.push(vals);
  });

  if (rows.length < 2) return [];

  const headers = rows[0].map((h, idx) => h.trim() || `Column_${idx + 1}`);
  const result: Record<string, string>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row.some((v) => v.trim() !== "")) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = row[idx] ?? "";
    });
    result.push(obj);
  }
  return result;
}

function getCol(row: Record<string, string>, candidates: string[]): string {
  const entries = Object.entries(row);
  for (const candidate of candidates) {
    const target = candidate.toLowerCase();
    const found = entries.find(([k]) => k.trim().toLowerCase() === target);
    if (found && found[1]) return found[1].trim();
  }
  return "";
}

function formatTestTypeLabel(q: QuizQuestion): string {
  const raw = (q.testType || q.target || "BOTH").toUpperCase();
  if (raw === "PRE" || raw === "PRE_TEST") return "Pre";
  if (raw === "POST" || raw === "POST_TEST") return "Post";
  return "Pre & Post";
}

function parseTestType(raw: string): { testType: "PRE" | "POST" | "BOTH"; target: "PRE_TEST" | "POST_TEST" | "BOTH" } {
  const v = raw.toLowerCase().replace(/[^a-z]/g, "");
  if (v === "pre" || v === "pretest") {
    return { testType: "PRE", target: "PRE_TEST" };
  }
  if (v === "post" || v === "posttest") {
    return { testType: "POST", target: "POST_TEST" };
  }
  return { testType: "BOTH", target: "BOTH" };
}

function parseCorrectAnswerIndex(raw: string, optionsCount: number): number {
  const v = raw.trim().toUpperCase();
  const letters = ["A", "B", "C", "D"];
  const letterIdx = letters.indexOf(v);
  if (letterIdx >= 0 && letterIdx < optionsCount) return letterIdx;
  const num = Number(v);
  if (!Number.isNaN(num) && num >= 1 && num <= optionsCount) return num - 1;
  return 0;
}

export async function exportMateriWorkbook(level: KaderisasiLevel): Promise<void> {
  const modulRows = (level.materials || []).map((m, idx) => {
    const matFiles =
      m.materialFiles && m.materialFiles.length > 0
        ? m.materialFiles
        : m.fileName
        ? [{ name: m.fileName, size: m.fileSize || "-", url: m.fileUrl || m.url || "" }]
        : [];
    const refFiles = m.referensiFiles || [];

    return {
      No: idx + 1,
      "Judul Materi": m.title || m.fileName || "",
      "File Modul": matFiles.map((f) => f.name).filter(Boolean).join("; "),
      "URL Modul": matFiles.map((f) => f.url || f.fileUrl || "").filter(Boolean).join("; "),
      "File Referensi": refFiles.map((f) => f.name).filter(Boolean).join("; "),
      "URL Referensi": refFiles.map((f) => f.url || f.fileUrl || "").filter(Boolean).join("; ")
    };
  });

  const silabusRows = (level.syllabus || []).map((s, idx) => ({
    No: idx + 1,
    "Nama Materi": s.subjectName || s.title || "",
    "Durasi (Menit)": s.durationHours ?? 90,
    Tujuan: (s.tujuan && s.tujuan.length > 0 ? s.tujuan : s.goal ? [s.goal] : []).join("; "),
    "Pokok Pembahasan": (
      s.pokokPembahasan && s.pokokPembahasan.length > 0
        ? s.pokokPembahasan
        : s.description
        ? [s.description]
        : []
    ).join("; "),
    Metode: (s.metode || []).join("; "),
    "Proses Kegiatan": (s.prosesKegiatan || []).join("; "),
    Harapan: (s.harapan || []).join("; ")
  }));

  const letters = ["A", "B", "C", "D"];
  const quizRows = (level.quiz || []).map((q, idx) => ({
    No: idx + 1,
    Materi: q.subjectName || q.materialTitle || "",
    "Jenis Tes": formatTestTypeLabel(q),
    Pertanyaan: q.question || "",
    "Pilihan A": q.options?.[0] || "",
    "Pilihan B": q.options?.[1] || "",
    "Pilihan C": q.options?.[2] || "",
    "Pilihan D": q.options?.[3] || "",
    Jawaban: letters[q.correctAnswer] || "A",
    Pembahasan: q.explanation || ""
  }));

  const safeName = (level.name || "Kurikulum").replace(/[^a-zA-Z0-9_-]+/g, "_");
  const dateStr = new Date().toISOString().slice(0, 10);

  await exportToExcel(`Materi_Kurikulum_${safeName}_${dateStr}.xlsx`, [
    {
      name: "Modul",
      headers: ["No", "Judul Materi", "File Modul", "URL Modul", "File Referensi", "URL Referensi"],
      rows: modulRows,
      colWidths: [6, 30, 32, 42, 32, 42]
    },
    {
      name: "Silabus",
      headers: [
        "No",
        "Nama Materi",
        "Durasi (Menit)",
        "Tujuan",
        "Pokok Pembahasan",
        "Metode",
        "Proses Kegiatan",
        "Harapan"
      ],
      rows: silabusRows,
      colWidths: [6, 28, 15, 38, 42, 28, 38, 35]
    },
    {
      name: "Pre & Post Test",
      headers: [
        "No",
        "Materi",
        "Jenis Tes",
        "Pertanyaan",
        "Pilihan A",
        "Pilihan B",
        "Pilihan C",
        "Pilihan D",
        "Jawaban",
        "Pembahasan"
      ],
      rows: quizRows,
      colWidths: [6, 26, 14, 46, 26, 26, 26, 26, 10, 34]
    }
  ]);
}

export interface ImportedMateriResult {
  materials: MaterialFile[];
  syllabus: SyllabusItem[];
  quiz: QuizQuestion[];
  counts: {
    materials: number;
    syllabus: number;
    quiz: number;
  };
}

export async function importMateriWorkbook(
  buffer: ArrayBuffer,
  currentLevel: KaderisasiLevel
): Promise<ImportedMateriResult> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const modulSheet = workbook.worksheets.find((ws) => /modul|material/i.test(ws.name));
  const silabusSheet = workbook.worksheets.find((ws) => /silabus|syllabus/i.test(ws.name));
  const quizSheet = workbook.worksheets.find((ws) => /test|quiz|evaluasi|soal/i.test(ws.name));

  const nextMaterials = [...(currentLevel.materials || [])];
  const nextSyllabus = [...(currentLevel.syllabus || [])];
  const nextQuiz = [...(currentLevel.quiz || [])];

  let importedModulCount = 0;
  let importedSilabusCount = 0;
  let importedQuizCount = 0;

  const stamp = Date.now();

  if (modulSheet) {
    const rows = worksheetToObjects(modulSheet);
    rows.forEach((row, idx) => {
      const title = getCol(row, ["Judul Materi", "Judul", "Materi", "Title"]);
      if (!title) return;

      const fileNames = splitList(getCol(row, ["File Modul", "Nama File"]));
      const fileUrls = splitList(getCol(row, ["URL Modul", "Link Modul", "URL"]));
      const refNames = splitList(getCol(row, ["File Referensi", "Referensi"]));
      const refUrls = splitList(getCol(row, ["URL Referensi", "Link Referensi"]));

      const matCount = Math.max(fileNames.length, fileUrls.length);
      const materialFiles: FileAttachment[] = [];
      for (let i = 0; i < matCount; i++) {
        const name = fileNames[i] || `Modul_${i + 1}`;
        const url = fileUrls[i] || "";
        materialFiles.push({ name, size: "-", url });
      }

      const refCount = Math.max(refNames.length, refUrls.length);
      const referensiFiles: FileAttachment[] = [];
      for (let i = 0; i < refCount; i++) {
        const name = refNames[i] || `Referensi_${i + 1}`;
        const url = refUrls[i] || "";
        referensiFiles.push({ name, size: "-", url });
      }

      const existingIdx = nextMaterials.findIndex(
        (m) => (m.title || m.fileName || "").trim().toLowerCase() === title.toLowerCase()
      );

      const firstMat = materialFiles[0];
      const item: MaterialFile = {
        id: existingIdx >= 0 ? nextMaterials[existingIdx].id : `mat-${stamp}-${idx}`,
        title,
        fileName: firstMat?.name || title,
        fileSize: firstMat?.size || "-",
        fileUrl: firstMat?.url || "",
        downloadCount: existingIdx >= 0 ? nextMaterials[existingIdx].downloadCount : 0,
        materialFiles,
        referensiFiles
      };

      if (existingIdx >= 0) {
        nextMaterials[existingIdx] = item;
      } else {
        nextMaterials.push(item);
      }
      importedModulCount++;
    });
  }

  if (silabusSheet) {
    const rows = worksheetToObjects(silabusSheet);
    rows.forEach((row, idx) => {
      const subjectName = getCol(row, ["Nama Materi", "Materi", "Pokok Bahasan", "Subject"]);
      if (!subjectName) return;

      const durationRaw = getCol(row, ["Durasi (Menit)", "Durasi", "Menit"]);
      const durationHours = Number(durationRaw) > 0 ? Number(durationRaw) : 90;
      const tujuan = splitList(getCol(row, ["Tujuan"]));
      const pokokPembahasan = splitList(getCol(row, ["Pokok Pembahasan", "Pembahasan"]));
      const metode = splitList(getCol(row, ["Metode"]));
      const prosesKegiatan = splitList(getCol(row, ["Proses Kegiatan", "Proses"]));
      const harapan = splitList(getCol(row, ["Harapan"]));

      const existingIdx = nextSyllabus.findIndex(
        (s) => s.subjectName.trim().toLowerCase() === subjectName.toLowerCase()
      );

      const item: SyllabusItem = {
        id: existingIdx >= 0 ? nextSyllabus[existingIdx].id : `syl-${stamp}-${idx}`,
        subjectName,
        durationHours,
        tujuan,
        goal: tujuan[0] || "",
        pokokPembahasan,
        description: pokokPembahasan[0] || "",
        metode,
        prosesKegiatan,
        harapan
      };

      if (existingIdx >= 0) {
        nextSyllabus[existingIdx] = item;
      } else {
        nextSyllabus.push(item);
      }
      importedSilabusCount++;
    });
  }

  if (quizSheet) {
    const rows = worksheetToObjects(quizSheet);
    rows.forEach((row, idx) => {
      const question = getCol(row, ["Pertanyaan", "Soal", "Question"]);
      const optA = getCol(row, ["Pilihan A", "Opsi A", "A"]);
      const optB = getCol(row, ["Pilihan B", "Opsi B", "B"]);
      if (!question || !optA || !optB) return;

      const optC = getCol(row, ["Pilihan C", "Opsi C", "C"]);
      const optD = getCol(row, ["Pilihan D", "Opsi D", "D"]);
      const options = [optA, optB, ...(optC ? [optC] : []), ...(optD ? [optD] : [])];

      const answerRaw = getCol(row, ["Jawaban", "Jawaban Benar", "Kunci"]);
      const correctAnswer = parseCorrectAnswerIndex(answerRaw, options.length);

      const subjectName = getCol(row, ["Materi", "Nama Materi", "Subject"]);
      const { testType, target } = parseTestType(getCol(row, ["Jenis Tes", "Tipe Tes", "Target"]));
      const explanation = getCol(row, ["Pembahasan", "Penjelasan"]);

      const existingIdx = nextQuiz.findIndex(
        (q) => q.question.trim().toLowerCase() === question.toLowerCase()
      );

      const item: QuizQuestion = {
        id: existingIdx >= 0 ? nextQuiz[existingIdx].id : stamp + idx,
        question,
        options,
        correctAnswer,
        subjectName: subjectName || undefined,
        materialTitle: subjectName || undefined,
        explanation: explanation || undefined,
        testType,
        target
      };

      if (existingIdx >= 0) {
        nextQuiz[existingIdx] = item;
      } else {
        nextQuiz.push(item);
      }
      importedQuizCount++;
    });
  }

  return {
    materials: nextMaterials,
    syllabus: nextSyllabus,
    quiz: nextQuiz,
    counts: {
      materials: importedModulCount,
      syllabus: importedSilabusCount,
      quiz: importedQuizCount
    }
  };
}
