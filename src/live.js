const WebSocket = require('ws');
const { query } = require('./db');
let wss;
function initLive(server) { wss=new WebSocket.Server({server,path:'/ws'}); wss.on('connection',async(ws,req)=>{ const u=new URL(req.url,'http://localhost'); const matchId=u.searchParams.get('matchId')||'demo'; let since=Number(u.searchParams.get('since')||0); ws.matchId=matchId; try { const r=await query('SELECT * FROM balls WHERE match_id=$1 AND seq>$2 ORDER BY seq',[matchId,since]); for(const ball of r.rows) ws.send(JSON.stringify({type:'ball',ball})); } catch { ws.close(1011,'Replay failed'); return; } }); return wss; }
function broadcast(matchId,payload) { if(!wss)return; const data=JSON.stringify(payload); for(const c of wss.clients) if(c.readyState===WebSocket.OPEN && c.matchId===matchId)c.send(data); }
module.exports={initLive,broadcast};
