import { getDb, firebaseReady, firebaseConfig } from '../config/firebase';
import { invitation } from '../config/content';
const ROOT = 'christmasInvitations2026';
const CACHE = 'noel2026-responses-v1';
let memoryId;
export function visitorId() {
  try { let id = localStorage.getItem('noel2026-visitor'); if (!id) { id = crypto.randomUUID(); localStorage.setItem('noel2026-visitor', id); } return id; }
  catch { return memoryId ||= crypto.randomUUID(); }
}
export function readLocal() { try { return JSON.parse(localStorage.getItem(CACHE) || '[]'); } catch { return []; } }
export function lastSelected() { return readLocal().find(x => x.visitorId === visitorId())?.day || null; }
export function lastNote() { return readLocal().find(x => x.visitorId === visitorId())?.note || ''; }
export async function saveResponse(day, note = '') {
  if (!invitation.days.includes(day)) throw new Error('Ngày hẹn không hợp lệ.');
  if (typeof note !== 'string' || note.length > 1000) throw new Error('Ghi chú tối đa 1.000 ký tự nhé.');
  const value = { day, note: note.trim(), year: invitation.year, visitorId: visitorId(), updatedAt: new Date().toISOString() };
  if (firebaseReady) {
    if (!navigator.onLine) throw new Error('Mạng đang nghỉ một chút. Cậu kết nối lại rồi xác nhận nhé.');
    // One atomic REST commit avoids downloading the realtime SDK and opening a
    // WebChannel on the first submit. Public Web API key; Firestore Rules apply.
    const database = `projects/${firebaseConfig.projectId}/databases/(default)`;
    const root = `${database}/documents/${ROOT}/${invitation.invitationId}`;
    const fields = {
      day: { integerValue: String(day) },
      year: { integerValue: String(invitation.year) },
      note: { stringValue: value.note },
      visitorId: { stringValue: value.visitorId },
    };
    const writes = [`${root}/responses/${value.visitorId}`, `${root}/history/${crypto.randomUUID()}`]
      .map(name => ({ update: { name, fields }, updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }] }));
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(`https://firestore.googleapis.com/v1/${database}/documents:commit?key=${encodeURIComponent(firebaseConfig.apiKey)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes }), signal: controller.signal,
      });
      if (response.status === 403 || response.status === 401) throw new Error('Firebase chưa cho phép lưu. Hãy kiểm tra Rules cho christmasInvitations2026.');
      if (!response.ok) throw new Error('Chưa lưu được lời hẹn trên Firebase. Cậu thử lại nhé.');
      const committed = await response.json();
      if (!committed.commitTime || committed.writeResults?.length !== 2) throw new Error('Chưa nhận đủ xác nhận lưu từ Firebase. Cậu kiểm tra kết quả trước khi gửi lại nhé.');
      value.updatedAt = committed.commitTime;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('Chưa nhận được xác nhận từ Firebase. Yêu cầu có thể đã được lưu; hãy kiểm tra kết quả trước khi gửi lại.');
      if (error instanceof TypeError) throw new Error('Kết nối bị gián đoạn. Cậu kiểm tra mạng rồi gửi lại nhé.');
      throw error;
    } finally { clearTimeout(timer); }
  }
  try { localStorage.setItem(CACHE, JSON.stringify([value, ...readLocal()].slice(0, 100))); } catch { /* Firebase save is still successful if storage is unavailable. */ }
  window.dispatchEvent(new Event('noel-response'));
  return value;
}
export function watchResults(onData, onError) {
  if (!firebaseReady) { const update = () => { const rows = readLocal(); const latest = [...new Map(rows.map(x => [x.visitorId, rows.find(r => r.visitorId === x.visitorId)])).values()]; onData({ latest, history: rows }); }; update(); window.addEventListener('noel-response', update); window.addEventListener('storage', update); return () => { window.removeEventListener('noel-response', update); window.removeEventListener('storage', update); }; }
  let state = { latest: [], history: [] }, stopped = false, unsubs = [];
  (async () => {
    const db = await getDb();
    const { collection, query, orderBy, limit, onSnapshot } = await import('firebase/firestore');
    if (stopped) return;
    unsubs = ['responses', 'history'].map((name, i) => onSnapshot(query(collection(db, ROOT, invitation.invitationId, name), orderBy('updatedAt', 'desc'), limit(50)), snap => { state = { ...state, [i === 0 ? 'latest' : 'history']: snap.docs.map(d => ({ id: d.id, ...d.data(), updatedAt: d.data().updatedAt?.toDate()?.toISOString() || null })) }; onData(state); }, onError));
  })().catch(onError);
  return () => { stopped = true; unsubs.forEach(fn => fn()); };
}
