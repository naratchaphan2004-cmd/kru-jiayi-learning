import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, setDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { firebaseConfig, teacherUsername, teacherAuthEmail } from "./firebase-config.js";

const $ = id => document.getElementById(id);
const configured = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('PASTE_');
let app, auth, db, currentUser = null, activeTab = 'pending', games = [];
function msg(text, type='') { $('message').textContent = text; $('message').className = 'notice ' + type; }
function setAdminControls(disabled) { $('uploadForm').querySelectorAll('input,select,textarea,button').forEach(x => x.disabled = disabled); }
if (configured) { app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app); }

$('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!configured) return msg('ยังไม่ได้ตั้งค่า Firebase API Key ใน firebase-config.js', 'error');
  const username = $('username').value.trim().toLowerCase();
  const password = $('password').value;
  if (username !== teacherUsername) return msg('ชื่อผู้ใช้ไม่ถูกต้อง', 'error');
  $('loginBtn').disabled = true;
  try { await signInWithEmailAndPassword(auth, teacherAuthEmail, password); }
  catch (err) {
    const friendly = err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' ? 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' : err.code === 'auth/operation-not-allowed' ? 'ยังไม่ได้เปิด Email/Password ใน Firebase Authentication' : err.message;
    msg('เข้าสู่ระบบไม่สำเร็จ: ' + friendly, 'error');
  } finally { $('loginBtn').disabled = false; }
});
$('logoutBtn').onclick = () => signOut(auth);

if (auth) onAuthStateChanged(auth, user => {
  currentUser = user;
  $('loginPanel').classList.toggle('hide', !!user);
  $('adminPanel').classList.toggle('hide', !user);
  if (!user) return;
  $('userEmail').textContent = 'เข้าสู่ระบบในชื่อ ' + teacherUsername;
  $('userUid').textContent = 'บัญชีผู้ดูแลได้รับการยืนยันผ่าน Firebase';
  if (user.email !== teacherAuthEmail) {
    $('setupNotice').classList.remove('hide');
    $('setupNotice').textContent = 'บัญชีนี้ไม่มีสิทธิ์เป็นผู้ดูแล';
    setAdminControls(true);
    return;
  }
  $('setupNotice').classList.add('hide');
  setAdminControls(false);
  loadGames();
});
else { $('loginBtn').disabled = true; msg('กรุณาตั้งค่า Firebase API Key ในไฟล์ firebase-config.js ก่อนใช้งาน', 'error'); }

$('uploadForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (!currentUser || currentUser.email !== teacherAuthEmail) return msg('ไม่มีสิทธิ์จัดการเกม', 'error');
  const url = $('gameUrl').value.trim(); let parsed;
  try { parsed = new URL(url); } catch { return msg('กรุณาตรวจสอบ URL เกม', 'error'); }
  if (parsed.protocol !== 'https:') return msg('ต้องใช้ลิงก์ HTTPS เท่านั้น', 'error');
  if (!parsed.hostname.endsWith('github.io') && !parsed.hostname.endsWith('pages.dev') && !parsed.hostname.endsWith('netlify.app')) { if (!confirm('ลิงก์นี้ไม่ใช่ GitHub Pages, Cloudflare Pages หรือ Netlify คุณครูตรวจสอบแล้วว่าเป็นลิงก์เกมที่ปลอดภัยและเปิดเล่นได้ใช่ไหม?')) return; }
  $('uploadBtn').disabled = true; $('uploadStatus').textContent = 'กำลังบันทึกข้อมูล…';
  try {
    const id = crypto.randomUUID();
    await setDoc(doc(db, 'games', id), { id, title: $('gameTitle').value.trim(), category: $('gameCategory').value, topic: $('gameTopic').value.trim(), emoji: $('gameEmoji').value.trim() || '🎮', description: $('gameDesc').value.trim(), publicUrl: url, status: 'pending', createdAt: serverTimestamp(), createdBy: currentUser.uid });
    $('uploadForm').reset(); $('gameEmoji').value = '🎮'; $('uploadStatus').textContent = '';
    msg('ส่งเกมเข้าคิวแล้ว เกมยังไม่แสดงให้นักเรียนจนกว่าจะอนุมัติ', 'success'); await loadGames();
  } catch (err) { msg('บันทึกไม่สำเร็จ: ' + err.message, 'error'); $('uploadStatus').textContent = ''; }
  finally { $('uploadBtn').disabled = false; }
});

async function loadGames() {
  if (!currentUser || currentUser.email !== teacherAuthEmail) return;
  try { const snap = await getDocs(collection(db, 'games')); games = snap.docs.map(d => ({ docId: d.id, ...d.data() })); games.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)); $('pendingCount').textContent = games.filter(x => x.status === 'pending').length; $('approvedCount').textContent = games.filter(x => x.status === 'approved').length; $('rejectedCount').textContent = games.filter(x => x.status === 'rejected').length; render(); }
  catch (e) { msg('อ่านคลังเกมไม่ได้: ' + e.message, 'error'); }
}
function render() {
  const list = $('gameList'); list.replaceChildren(); const arr = games.filter(g => g.status === activeTab);
  if (!arr.length) { list.textContent = 'ยังไม่มีรายการในหมวดนี้'; list.className = 'muted'; return; } list.className = '';
  arr.forEach(g => {
    const el = document.createElement('article'); el.className = 'item'; const info = document.createElement('div'); const title = document.createElement('h3'); title.textContent = (g.emoji || '🎮') + ' ' + g.title; const p = document.createElement('p'); p.textContent = [g.category, g.topic, g.publicUrl].filter(Boolean).join(' · '); const st = document.createElement('span'); st.className = 'status ' + g.status; st.textContent = g.status === 'pending' ? 'รอตรวจสอบ' : g.status === 'approved' ? 'เผยแพร่แล้ว' : 'ไม่อนุมัติ'; info.append(title,p,st); const actions = document.createElement('div'); actions.className = 'actions'; const preview = document.createElement('a'); preview.className = 'btn secondary'; preview.href = g.publicUrl; preview.target = '_blank'; preview.rel = 'noopener'; preview.textContent = 'ทดลองเปิดเกม'; actions.append(preview);
    if (g.status === 'pending' || g.status === 'rejected') { const approve = document.createElement('button'); approve.className = 'btn green'; approve.textContent = 'อนุมัติเผยแพร่'; approve.onclick = () => approveGame(g); const reject = document.createElement('button'); reject.className = 'btn secondary'; reject.textContent = 'ไม่อนุมัติ'; reject.onclick = () => changeStatus(g,'rejected'); actions.append(approve,reject); }
    else { const hide = document.createElement('button'); hide.className = 'btn secondary'; hide.textContent = 'นำออกจากหน้าเว็บ'; hide.onclick = () => changeStatus(g,'rejected'); actions.append(hide); }
    const del = document.createElement('button'); del.className = 'btn danger'; del.textContent = 'ลบข้อมูลเกม'; del.onclick = () => removeGame(g); actions.append(del); el.append(info,actions); list.append(el);
  });
}
async function approveGame(g) { try { await updateDoc(doc(db,'games',g.docId), { status:'approved', approvedAt:serverTimestamp() }); msg('อนุมัติเผยแพร่เกมแล้ว','success'); await loadGames(); } catch(e) { msg('อนุมัติไม่สำเร็จ: '+e.message,'error'); } }
async function changeStatus(g,status) { try { await updateDoc(doc(db,'games',g.docId), { status, updatedAt:serverTimestamp() }); await loadGames(); msg(status==='rejected'?'เปลี่ยนเป็นไม่อนุมัติแล้ว':'อัปเดตสถานะแล้ว','success'); } catch(e) { msg(e.message,'error'); } }
async function removeGame(g) { if (!confirm('ยืนยันลบข้อมูลเกมนี้ออกจากคลังหรือไม่? ไฟล์ที่ GitHub Pages จะไม่ถูกลบ')) return; try { await deleteDoc(doc(db,'games',g.docId)); await loadGames(); msg('ลบข้อมูลเกมออกจากคลังแล้ว (ไฟล์ต้นฉบับยังอยู่บนโฮสต์)','success'); } catch(e) { msg('ลบไม่สำเร็จ: '+e.message,'error'); } }
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { activeTab = b.dataset.tab; document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('active',x===b)); render(); });
