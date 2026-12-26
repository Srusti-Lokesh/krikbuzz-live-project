const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { query } = require('./db');
const secret = () => process.env.JWT_SECRET || 'dev-only-change-this-secret';
async function signup(req,res) {
  const { email, password, name } = req.body || {};
  if (!email || !password || !name || password.length < 8) return res.status(400).json({error:'name, valid email and password (8+ characters) are required'});
  try {
    const role = email.toLowerCase() === (process.env.ADMIN_EMAIL || '').toLowerCase() ? 'admin' : 'fan';
    const hash = await bcrypt.hash(password, 12);
    const r = await query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role',[name.trim(),email.toLowerCase(),hash,role]);
    res.status(201).json(issue(r.rows[0]));
  } catch(e) { res.status(e.code === '23505' ? 409 : 500).json({error:e.code === '23505' ? 'Email already registered' : 'Signup failed'}); }
}
async function login(req,res) {
  const {email,password} = req.body || {};
  const r = await query('SELECT * FROM users WHERE email=$1',[String(email||'').toLowerCase()]);
  if (!r.rowCount || !(await bcrypt.compare(password||'',r.rows[0].password_hash))) return res.status(401).json({error:'Invalid email or password'});
  const {id,name,email:mail,role}=r.rows[0]; res.json(issue({id,name,email:mail,role}));
}
function issue(user) { return {token:jwt.sign({id:user.id,role:user.role,name:user.name},secret(),{expiresIn:'7d'}),user}; }
function auth(req,res,next) { const h=req.headers.authorization||''; try { req.user=jwt.verify(h.startsWith('Bearer ')?h.slice(7):'',secret()); next(); } catch { res.status(401).json({error:'Authentication required'}); } }
function admin(req,res,next) { if(req.user?.role!=='admin') return res.status(403).json({error:'Admin only'}); next(); }
module.exports={signup,login,auth,admin};
