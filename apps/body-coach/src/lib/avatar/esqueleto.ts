// O esqueleto do atleta: toca movimento gravado em outro esqueleto (corrida, polichinelo…) e monta os exercícios calculados.
import * as THREE from 'three';
import type { PoseIK, P3 } from './poses';

type Q = THREE.Quaternion; const V = (p: P3) => new THREE.Vector3(...p); const qM = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion()); const pM = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
const DE: Record<string, string> = { pelvis: 'Pelvis', spine_01: 'Spine', spine_02: 'Spine1', spine_03: 'Spine2', neck_01: 'Neck', head: 'Head' };
for (const [s, L] of [['l', 'L'], ['r', 'R']]) { for (const [a, b] of [['clavicle', 'Clavicle'], ['upperarm', 'UpperArm'], ['lowerarm', 'Forearm'], ['hand', 'Hand'], ['thigh', 'Thigh'], ['calf', 'Calf'], ['foot', 'Foot'], ['ball', 'Toe0']]) DE[`${a}_${s}`] = `${L}_${b}`; ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach((d, i) => { for (const n of [1, 2, 3]) DE[`${d}_0${n}_${s}`] = `${L}_Finger${i}${n > 1 ? n - 1 : ''}`; }); }
const FILHO: Record<string, string> = { upperarm: 'lowerarm', lowerarm: 'hand', hand: 'middle_01', thigh: 'calf', calf: 'foot', foot: 'ball' }; for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky']) { FILHO[`${d}_01`] = `${d}_02`; FILHO[`${d}_02`] = `${d}_03`; }
/** Eixos a partir da direção do osso e de para onde o joelho/cotovelo aponta. */
function eixos(dir: THREE.Vector3, polo: THREE.Vector3): Q { const x = dir.clone().normalize(); const y = polo.clone().addScaledVector(x, -polo.dot(x)); if (y.lengthSq() < 1e-6) y.set(0, 1, 0).addScaledVector(x, -x.y); y.normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))); }
interface Gravado { pares: { de: THREE.Object3D; b: THREE.Object3D; inv: Q; alvo: Q }[]; quadril: THREE.Object3D; h0: THREE.Vector3; k: number }

/** Movimento gravado no esqueleto do próprio atleta (ver public/avatar3d/corpo-*.json). */
export interface Corpo { dur: number; n: number; vel: number; ossos: string[]; fixos: Record<string, number[]>; quadril: number[]; giros: string; g?: Int16Array }

export class Esqueleto {
  /** Quanto este corpo é maior que o da gravação (altura do quadril). */ escala = 1;
  readonly H: number; readonly T: number; readonly k: number; private r = new Map<string, { b: THREE.Object3D; q: Q; p: THREE.Vector3; l: Q }>(); private lig = new Map<string, Gravado>();
  constructor(raiz: THREE.Object3D) { raiz.updateMatrixWorld(true); raiz.traverse((b) => { if ((b as THREE.Bone).isBone && b.name.startsWith('Bip01_')) this.r.set(b.name.slice(6), { b, q: qM(b), p: pM(b), l: b.quaternion.clone() }); }); this.H = this.o('Pelvis').p.y; this.T = this.o('L_Foot').p.y; this.k = (this.o('L_Thigh').p.distanceTo(this.o('L_Calf').p) + this.o('L_Calf').p.distanceTo(this.o('L_Foot').p)) / 0.89; }
  private o(n: string) { return this.r.get(n)!; }
  osso(n: string) { return this.o(n).b; }
  private por(n: string, q: Q) { const b = this.o(n).b; b.parent!.updateWorldMatrix(true, false); b.quaternion.copy(qM(b.parent!).invert().multiply(q)); b.updateWorldMatrix(false, false); }
  /** Liga uma gravação: guarda a diferença entre os dois esqueletos em repouso. */
  ligar(nome: string, repouso: THREE.Object3D, animado: THREE.Object3D) {
    repouso.updateMatrixWorld(true); const pares: Gravado['pares'] = [];
    for (const [s, t] of Object.entries(DE)) { const a = repouso.getObjectByName(s); const de = animado.getObjectByName(s); const alvo = this.r.get(t); if (!a || !de || !alvo) continue; const lado = s.slice(-2); const f = FILHO[s.replace(/_[lr]$/, '')]; const C = new THREE.Quaternion(); if (f) { const ds = pM(repouso.getObjectByName(f + lado)!).sub(pM(a)).normalize(); const dt = this.o(DE[f + lado]).p.clone().sub(alvo.p).normalize(); C.setFromUnitVectors(dt, ds); } pares.push({ de, b: alvo.b, inv: qM(a).invert(), alvo: C.multiply(alvo.q) }); }
    const h0 = pM(repouso.getObjectByName('pelvis')!); this.lig.set(nome, { pares, quadril: animado.getObjectByName('pelvis')!, h0, k: this.H / h0.y });
  }
  gravado(nome: string, piso: number) {
    const g = this.lig.get(nome); if (!g) return; const v = pM(g.quadril).sub(g.h0).multiplyScalar(g.k); v.x *= 0.4; v.z = 0; v.add(this.o('Pelvis').p); v.y += piso; const pel = this.o('Pelvis').b; pel.parent!.updateWorldMatrix(true, false); pel.position.copy(pel.parent!.worldToLocal(v));
    for (const { de, b, inv, alvo } of g.pares) { b.parent!.updateWorldMatrix(true, false); b.quaternion.copy(qM(b.parent!).invert().multiply(qM(de).multiply(inv).multiply(alvo))); b.updateWorldMatrix(false, false); }
    // Mão apoiada no chão na gravação (flexão, burpee) apoia aqui também: o corpo inclina em volta da ponta do pé até encostar.
    const ms = ['hand_l', 'hand_r'].map((n) => g.quadril.parent!.getObjectByName(n)).filter(Boolean).map((o) => pM(o!).y); const apoio = ms.length ? 1 - THREE.MathUtils.smoothstep(Math.min(...ms) * g.k, 0.12, 0.34) : 0;
    if (apoio > 0) for (let volta = 0; volta < 2; volta += 1) { pel.updateWorldMatrix(true, true); const m = pM(this.osso('L_Hand')).add(pM(this.osso('R_Hand'))).multiplyScalar(0.5); const t = pM(this.osso('L_Toe0')).add(pM(this.osso('R_Toe0'))).multiplyScalar(0.5); const dz = m.z - t.z; if (Math.abs(dz) < 0.25) break; const sobe = (piso + Math.min(...ms) * g.k + 0.015 - m.y) * apoio; const R = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.asin(THREE.MathUtils.clamp(sobe / Math.hypot(dz, m.y - t.y), -0.4, 0.4)) * Math.sign(dz)); const p = pM(pel).sub(t).applyQuaternion(R).add(t); const q = R.multiply(qM(pel)); pel.position.copy(pel.parent!.worldToLocal(p)); pel.quaternion.copy(qM(pel.parent!).invert().multiply(q)); }
    pel.updateWorldMatrix(true, true);
  }
  corpo(c: Corpo, seg: number, piso: number) {
    if (!c.g) { const b = atob(c.giros); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i += 1) u[i] = b.charCodeAt(i); c.g = new Int16Array(u.buffer); for (const [n, q] of Object.entries(c.fixos)) this.r.get(n)?.b.quaternion.fromArray(q); }
    const f = ((((seg / c.dur) % 1) + 1) % 1) * c.n; const a = Math.floor(f) % c.n; const b = (a + 1) % c.n; const w = f - Math.floor(f); const [qa, qb] = [new THREE.Quaternion(), new THREE.Quaternion()]; const pel = this.o('Pelvis').b;
    c.ossos.forEach((n, j) => { const o = this.r.get(n); if (!o) return; const i = (j * c.n + a) * 4; const k = (j * c.n + b) * 4; const g = c.g!; qa.set(g[i], g[i + 1], g[i + 2], g[i + 3]).normalize(); qb.set(g[k], g[k + 1], g[k + 2], g[k + 3]).normalize(); o.b.quaternion.copy(qa.slerp(qb, w)); });
    const p = (k: number) => c.quadril[a * 3 + k] * (1 - w) + c.quadril[b * 3 + k] * w; const e = this.escala; pel.position.set(p(0) * e, p(1) * e + piso, p(2) * e);
  }
  /** Volta todos os ossos ao repouso (dedos e rosto) antes de trocar de movimento. */
  repousar() { for (const { b, l } of this.r.values()) b.quaternion.copy(l); }
  private membro(a: string, b: string, c: string, alvo: THREE.Vector3, polo: THREE.Vector3, poloRep: THREE.Vector3) {
    const [A, B, C] = [this.o(a), this.o(b), this.o(c)]; const l1 = A.p.distanceTo(B.p); const l2 = B.p.distanceTo(C.p); const s = pM(A.b); const d = alvo.clone().sub(s); const L = Math.min(l1 + l2 - 0.002, Math.max(0.08, d.length())); const u = d.normalize(); const p = polo.clone().addScaledVector(u, -polo.dot(u)).normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); const h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const meio = s.clone().addScaledVector(u, x).addScaledVector(p, h); const fim = s.clone().addScaledVector(u, L);
    const gira = (o: { q: Q }, dr: THREE.Vector3, dn: THREE.Vector3) => eixos(dn, p).multiply(eixos(dr, poloRep).invert()).multiply(o.q); this.por(a, gira(A, B.p.clone().sub(A.p), meio.clone().sub(s))); this.por(b, gira(B, C.p.clone().sub(B.p), fim.sub(meio)));
  }
  pose(p: PoseIK) {
    const X = new THREE.Vector3(1, 0, 0); const rx = (g: number) => new THREE.Quaternion().setFromAxisAngle(X, (g * Math.PI) / 180); const pel = this.o('Pelvis').b; pel.parent!.updateWorldMatrix(true, false); pel.position.copy(pel.parent!.worldToLocal(V(p.quadril)));
    const t = p.tronco; for (const [n, f] of [['Pelvis', 0.55], ['Spine', 0.7], ['Spine1', 0.85], ['Spine2', 1]] as [string, number][]) this.por(n, rx(t * f).multiply(this.o(n).q)); const cab = t + (p.cabeca ?? -t * 0.6); this.por('Neck', rx((t + cab) / 2).multiply(this.o('Neck').q)); this.por('Head', rx(cab).multiply(this.o('Head').q));
    (['L', 'R'] as const).forEach((l, i) => {
      const s = i ? -1 : 1; const pe = p.pes[i]; const abre = ((pe.abre ?? 0) * Math.PI) / 180; const polo = new THREE.Vector3(s * (p.joelhoAbre ?? 0.06) + s * Math.sin(abre), 0, 1); this.membro(`${l}_Thigh`, `${l}_Calf`, `${l}_Foot`, V(pe.p), polo, new THREE.Vector3(0, 0, 1));
      const gp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s * abre).multiply(rx(-(pe.ponta ?? 0))); this.por(`${l}_Foot`, gp.clone().multiply(this.o(`${l}_Foot`).q)); const pt = pe.ponta ?? 0; this.por(`${l}_Toe0`, (pt < -8 && p.base !== 'cena' ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s * abre) : gp).multiply(this.o(`${l}_Toe0`).q));
      this.por(`${l}_Clavicle`, rx(t).multiply(this.o(`${l}_Clavicle`).q));
    });
    const om = pM(this.osso('L_UpperArm')).add(pM(this.osso('R_UpperArm'))).multiplyScalar(0.5); const gt = rx(t);
    (['L', 'R'] as const).forEach((l, i) => {
      const alvo = p.base === 'cena' ? V(p.maos[i]) : V(p.maos[i]).applyQuaternion(p.base === 'peito' ? gt : new THREE.Quaternion()).add(om); const [M, F1, F2, F4] = ['Hand', 'Finger1', 'Finger2', 'Finger4'].map((n) => this.o(`${l}_${n}`)); this.membro(`${l}_UpperArm`, `${l}_Forearm`, `${l}_Hand`, alvo, V(p.cotovelo[i]).applyQuaternion(p.base === 'peito' ? gt : new THREE.Quaternion()), new THREE.Vector3(0, 0, -1));
      const dr = F2.p.clone().sub(M.p); const nr = new THREE.Vector3().crossVectors(F1.p.clone().sub(F4.p), dr); if (nr.y > 0) nr.negate(); const ante = pM(M.b).sub(pM(this.osso(`${l}_Forearm`))); const dn = p.dedos ? V(p.dedos[i]) : ante; const pn = p.palma ? V(p.palma[i]) : null; const giro = pn ? eixos(dn, pn).multiply(eixos(dr, nr).invert()) : qM(this.osso(`${l}_Forearm`)).multiply(this.o(`${l}_Forearm`).q.clone().invert()); this.por(`${l}_Hand`, giro.clone().multiply(M.q)); this.fechar(l, giro, p.fecha);
    });
  }
  private fechar(l: 'L' | 'R', giro: Q, g: number) {
    const f = (n: string) => this.o(`${l}_${n}`); const ax = f('Finger1').p.clone().sub(f('Finger4').p).normalize(); const nr = new THREE.Vector3().crossVectors(ax, f('Finger2').p.clone().sub(f('Hand').p)); const sinal = nr.y > 0 ? 1 : -1; const e = ax.multiplyScalar(-sinal);
    for (let d = 1; d < 5; d += 1) for (let n = 0; n < 3; n += 1) { const nome = `Finger${d}${n || ''}`; this.por(`${l}_${nome}`, giro.clone().multiply(new THREE.Quaternion().setFromAxisAngle(e, (g * [0.8, 1.75, 2.3][n] * Math.PI) / 180)).multiply(f(nome).q)); }
    for (let n = 0; n < 3; n += 1) { const nome = `Finger0${n || ''}`; this.por(`${l}_${nome}`, giro.clone().multiply(new THREE.Quaternion().setFromAxisAngle(e, (g * [0.25, 0.5, 0.8][n] * Math.PI) / 180)).multiply(f(nome).q)); }
  }
  private olhar = { y: 0, p: 0 };
  /** Vira a cabeça e o pescoço para um ponto, até onde uma pessoa vira. Passou disso (a câmera foi para trás), volta a olhar para a frente. */
  mirar(alvo: THREE.Vector3, rapidez: number, maxGrau: number) {
    const c = this.o('Head'); const n = this.o('Neck'); const t = this.o('Spine2'); const frente = new THREE.Vector3(0, 0, 1).applyQuaternion(qM(t.b).multiply(t.q.clone().invert())); const d = alvo.clone().sub(pM(c.b)); const rumo = Math.atan2(frente.x, frente.z);
    let y = Math.atan2(d.x, d.z) - rumo; y = Math.atan2(Math.sin(y), Math.cos(y)); const max = (maxGrau * Math.PI) / 180; const vale = 1 - THREE.MathUtils.smoothstep(Math.abs(y), max * 1.5, max * 2.2); const yy = THREE.MathUtils.clamp(y, -max, max) * vale; const pp = THREE.MathUtils.clamp(-Math.atan2(d.y - 0.03, Math.hypot(d.x, d.z)), -0.3, 0.3) * vale;
    this.olhar.y += (yy - this.olhar.y) * rapidez; this.olhar.p += (pp - this.olhar.p) * rapidez; const lado = new THREE.Vector3(Math.cos(rumo + this.olhar.y), 0, -Math.sin(rumo + this.olhar.y)); const cima = new THREE.Vector3(0, 1, 0);
    // Parte do pescoço (40%) e o resto na cabeça, sem perder o balanço da gravação.
    for (const [o, k] of [[n, 0.4], [c, 0.6]] as [typeof c, number][]) { const g = new THREE.Quaternion().setFromAxisAngle(lado, this.olhar.p * k).multiply(new THREE.Quaternion().setFromAxisAngle(cima, this.olhar.y * k)); o.b.parent!.updateWorldMatrix(true, false); const m = qM(o.b); o.b.quaternion.copy(qM(o.b.parent!).invert().multiply(g.multiply(m))); o.b.updateWorldMatrix(false, true); }
  }
  soltarOlhar() { this.olhar.y = 0; this.olhar.p = 0; }
  onde(n: string) { return pM(this.osso(n)); }
  /** Centro da mão fechada e a direção do cabo que ela segura. */
  mao(l: 'L' | 'R'): { p: THREE.Vector3; eixo: THREE.Vector3 } { const a = pM(this.osso(`${l}_Finger1`)); const b = pM(this.osso(`${l}_Finger4`)); const h = pM(this.osso(`${l}_Hand`)); const m = a.clone().add(b).multiplyScalar(0.5); const p1 = pM(this.osso(`${l}_Finger21`)); return { p: m.clone().lerp(h, 0.12).lerp(p1, 0.55), eixo: a.sub(b).normalize() }; }
}
