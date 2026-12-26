async function generate(prompt, fallback) {
  if (!process.env.AI_API_KEY || !process.env.AI_API_URL) return fallback;
  try { const r=await fetch(process.env.AI_API_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${process.env.AI_API_KEY}`},body:JSON.stringify({model:process.env.AI_MODEL||'openai/gpt-4o-mini',temperature:0.2,messages:[{role:'system',content:'Use only the supplied cricket data. Never invent scores, players, statistics or events. If data is insufficient, say so. Keep responses concise.'},{role:'user',content:prompt}]})}); if(!r.ok)return fallback; const j=await r.json(); return j.choices?.[0]?.message?.content?.trim()||fallback; } catch { return fallback; }
}
function ballCommentary(b) { const event=b.wicket?'WICKET!':b.runs===4?'FOUR!':b.runs===6?'SIX!':`${b.runs} run${b.runs===1?'':'s'}`; return `${b.over_no}.${b.ball_no}: ${event} ${b.batter} vs ${b.bowler}.`; }
module.exports={generate,ballCommentary};
