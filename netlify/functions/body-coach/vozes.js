'use strict';
// NEXIA Body Coach — vozes do treino (25/12/2026): frases curtas gravadas pela própria pessoa. O aluno ouve as do coach dele;
// um amigo só ouve com o código que a pessoa mandar. Um documento por pessoa (até 8 frases curtas).
const crypto = require('node:crypto');
const FRASES = ['inicio', 'serie', 'ultima', 'recorde', 'forca', 'fim'];
const limpas = (c) => Object.fromEntries(FRASES.filter((f) => typeof (c || {})[f] === 'string' && c[f].length <= 70000 && /^data:audio\/(webm|mp4|ogg|mpeg|aac);base64,[A-Za-z0-9+/=]+$/.test(c[f])).map((f) => [f, c[f]]));
async function vozes(body, uid, db, eu) {
  const col = db.collection('bc_vozes'); const meu = async (id) => (id ? (await col.doc(id).get()).data?.() || null : null);
  if (body.acao === 'voz_salvar') { const clipes = limpas(body.clipes); if (!Object.keys(clipes).length) { await col.doc(uid).delete(); return [200, { clipes: {}, codigo: '' }]; } const a = await meu(uid); const codigo = (a && a.codigo) || crypto.randomBytes(9).toString('base64url'); await col.doc(uid).set({ clipes, codigo, nome: String((eu && eu.nome) || '').slice(0, 60), alunos: body.alunos === true, em: Date.now() }); return [200, { clipes, codigo }]; }
  if (body.acao === 'voz_ver') {
    if (body.de === 'coach') { const c = eu && eu.papel === 'aluno' ? await meu(eu.coachUid) : null; return c && c.alunos ? [200, { clipes: c.clipes, nome: c.nome }] : [404, { error: 'O seu coach ainda não gravou a voz dele.' }]; }
    if (body.codigo) { if (!/^[\w-]{12}$/.test(body.codigo)) return [400, { error: 'Código inválido.' }]; const s = await col.where('codigo', '==', body.codigo).limit(1).get(); const d = s.docs[0] && s.docs[0].data(); return d ? [200, { clipes: d.clipes, nome: d.nome }] : [404, { error: 'Não achei esta voz. Peça o código de novo.' }]; }
    const m = await meu(uid); return [200, { clipes: (m && m.clipes) || {}, codigo: (m && m.codigo) || '', alunos: !!(m && m.alunos) }];
  }
  return [400, { error: 'Pedido inválido.' }];
}
module.exports = { vozes, limpas, FRASES };
