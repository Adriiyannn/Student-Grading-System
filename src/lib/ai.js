import { supabase } from "../supabaseClient";

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
// set model via env or use known candidate; change if your project supports a different model
const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-2.0-flash-exp";
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
const GEMINI_LIST_MODELS_URL = `https://generativelanguage.googleapis.com/v1beta/models?key=${GEMINI_API_KEY}`;

async function listAvailableModels() {
  try {
    const res = await fetch(GEMINI_LIST_MODELS_URL);
    const txt = await res.text();
    let parsed;
    try { parsed = txt ? JSON.parse(txt) : null; } catch { parsed = txt; }
    console.warn("Available models (listModels):", parsed);
    return parsed;
  } catch (e) {
    console.error("Failed to list models:", e);
    return null;
  }
}

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function callGeminiAPI(body, maxAttempts = Infinity) {
  let attempt = 0;
  while (attempt < maxAttempts) {
    attempt++;
    try {
      const res = await fetch(GEMINI_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const raw = await res.text();
      let parsed;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch (e) {
        if (res.ok) return raw;
        throw new Error(`Non-JSON error: ${raw}`);
      }

      if (res.ok) return parsed;

      // If 404 because model not found, list available models to help debug (fatal)
      if (res.status === 404) {
        console.error("Model not found:", parsed?.error || raw);
        await listAvailableModels();
        throw new Error(parsed?.error?.message || `Model ${GEMINI_MODEL} not found (Code: 404)`);
      }

      // Handle RetryInfo when rate limited — obey suggested delay if present
      const retryInfo = (parsed?.error?.details || []).find(
        (d) => typeof d["@type"] === "string" && d["@type"].includes("RetryInfo")
      );
      if (res.status === 429 && retryInfo?.retryDelay) {
        const secs = parseInt(String(retryInfo.retryDelay).replace(/\D/g, ""), 10) || 1;
        console.log(`Rate limited, waiting ${secs} seconds...`);
        await wait(secs * 1000);
        continue;
      }

      // For 429 without RetryInfo, back off exponentially and retry (unlimited attempts)
      if (res.status === 429) {
        const backoffMs = 1000 * Math.min(60, Math.pow(2, Math.min(attempt, 6))); // cap backoff
        console.log(`Rate limited (429). Backing off ${backoffMs}ms before retrying (attempt ${attempt})`);
        await wait(backoffMs);
        continue;
      }

      // Retry on server errors (5xx)
      if (res.status >= 500) {
        const backoffMs = 500 * Math.pow(2, Math.min(attempt, 6));
        console.log(`Server error ${res.status}, retry attempt ${attempt} after ${backoffMs}ms`);
        await wait(backoffMs);
        continue;
      }

      const errorMsg = parsed?.error?.message || "Unknown error";
      const errorCode = parsed?.error?.code || res.status;

      // Fatal client errors — do not retry
      if (errorCode === 403) {
        throw new Error("API key quota exceeded or access forbidden.");
      } else if (errorCode === 401) {
        throw new Error("Invalid API key. Check your .env file.");
      }

      // Other errors: surface to caller
      throw new Error(`${errorMsg} (Code: ${errorCode})`);
    } catch (err) {
      console.error(`Attempt ${attempt} failed:`, err);
      // If caller explicitly provided a finite maxAttempts, respect it
      if (isFinite(maxAttempts) && attempt >= maxAttempts) throw err;
      // otherwise continue retrying (unlimited) after backoff
      const backoffMs = 500 * Math.pow(2, Math.min(attempt, 6));
      await wait(backoffMs);
    }
  }
  throw new Error("Exceeded retry attempts");
}

export async function studentsAnalyzer(subjectId) {
  try {
    // Fetch grades (no nested student dependency)
    const { data: grades, error } = await supabase
      .from("grades")
      .select(`
        student_id,
        prelim,
        midterm,
        semi_finals,
        finals
      `)
      .eq("subject_id", subjectId);

    if (error) throw new Error(`Supabase error: ${error.message}`);
    if (!grades || grades.length === 0) {
      return { analysis: "No grades found for this subject.", passedStudents: [], failedStudents: [] };
    }

    // Fetch student names for the student_ids we have
    const studentIds = [...new Set(grades.map(g => g.student_id))];
    const { data: studentsData, error: studentsError } = await supabase
      .from("students")
      .select("id, first_name, last_name")
      .in("id", studentIds);

    if (studentsError) {
      console.warn("Could not load student names, proceeding without names:", studentsError);
    }

    const studentMap = (studentsData || []).reduce((m, s) => {
      m[s.id] = `${s.first_name} ${s.last_name}`;
      return m;
    }, {});

    // Build local data and compute GPA/pass-fail
    const rows = grades.map(g => {
      const prelim = Number(g.prelim || 0);
      const midterm = Number(g.midterm || 0);
      const semi = Number(g.semi_finals || 0);
      const finals = Number(g.finals || 0);
      const avg = ((prelim + midterm + semi + finals) / 4) || 0;
      const name = studentMap[g.student_id] || `student_${g.student_id}`;
      return { id: g.student_id, name, avg: Number(avg.toFixed(2)) };
    });

    const passed = rows.filter(r => r.avg <= 3.0).map(r => r.name);
    const failed = rows.filter(r => r.avg > 3.0).map(r => r.name);

    // API key , return local analysis immediately
    const USE_GEMINI = import.meta.env.VITE_USE_GEMINI === 'true';
    const hasKey = USE_GEMINI && typeof GEMINI_API_KEY === "string" && GEMINI_API_KEY.length > 10;
    if (!hasKey) {
      const summary = `Class of ${rows.length}: ${passed.length} passed, ${failed.length} failed. Average GPA: ${(
        rows.reduce((s, r) => s + r.avg, 0) / rows.length
      ).toFixed(2)}.`;
      return { analysis: summary, passedStudents: passed, failedStudents: failed };
    }

    // Prepare prompt for Gemini (best-effort). If Gemini call fails we'll fallback to local results.
    const dataString = rows.map(r => `${r.name}: GPA=${r.avg}`).join("\n");
    const prompt = `
You are analyzing student grades using the COLLEGE GRADING SYSTEM where:
- 1.0 = Excellent (Highest)
- 1.25 to 1.75 = Very Good
- 2.0 to 2.75 = Good
- 3.0 = Passing
- 4.0 to 5.0 = Failed (Lowest)

PASSING GRADE: 3.0 or below
FAILING GRADE: Above 3.0

Student Data:
${dataString}

Return your response in this EXACT JSON format with no markdown:
{
  "analysis": "text",
  "passedStudents": ["Student Name 1"],
  "failedStudents": ["Student Name 2"]
}
`;

    const body = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.0, maxOutputTokens: 512 }
    };

    try {
      const result = await callGeminiAPI(body, 4); // finite attempts to avoid endless loop
      const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        const parsed = JSON.parse(cleaned);
        return {
          analysis: parsed.analysis || `Class: ${passed.length} passed, ${failed.length} failed.`,
          passedStudents: parsed.passedStudents || passed,
          failedStudents: parsed.failedStudents || failed,
        };
      }
    } catch (e) {
      console.warn("Gemini call failed, returning local analysis:", e.message);
    }

    // Fallback local analysis if Gemini not available or failed
    const summary = `Class of ${rows.length}: ${passed.length} passed, ${failed.length} failed. Average GPA: ${(
      rows.reduce((s, r) => s + r.avg, 0) / rows.length
    ).toFixed(2)}.`;
    return { analysis: summary, passedStudents: passed, failedStudents: failed };

  } catch (error) {
    console.error("AI analysis error:", error);
    return {
      analysis: `Failed to generate AI report: ${error.message}`,
      passedStudents: [],
      failedStudents: [],
    };
  }
}