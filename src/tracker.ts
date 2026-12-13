const SUPABASE_URL = "https://ierjirtpdjwwfnxvmfkf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_XqimmktGp2w0wJkkSHfrzg_p-0K66ts
";

export function getStudentCode() {
  const codeUrl = new URLSearchParams(window.location.search).get("code");
  if (codeUrl) {
    const code = codeUrl.trim().toUpperCase();
    localStorage.setItem("portail_maths_code", code);
    return code;
  }
  return localStorage.getItem("portail_maths_code") || "ANONYME";
}
export async function envoyerScore(appId: string, score: number, durationSec = 0, details = {}) {
  await fetch(`${SUPABASE_URL}/rest/v1/resultats`, {
    method: "POST",
    headers: {
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      "Prefer": "return=minimal"
    },
    body: JSON.stringify({
      student_code: getStudentCode(),
      app_id: appId,
      score: Math.round(score),
      duration_sec: Math.round(durationSec),
      details
    })
  });
}
