// Aparelhos do atleta: esteira, bike, elíptico, remo, corda, halteres e kettlebell, feitos por código (sem arquivos). Medidas em decímetros.
import * as THREE from 'three';
import type { Aparelho as Id } from './movimentos';
import { ELIPTICO, ELIPTICO_MAO, PEDAL, REMO } from './poses';

/** t = fase; seg = segundos; maos = centro de cada mão e direção do cabo (metros); ponta = inclinação dos pés. */
export interface Quadro { t: number; seg: number; maos: { p: THREE.Vector3; eixo: THREE.Vector3 }[]; ponta: number[]; bancoZ: number; rapido: boolean; balanco: number }
export interface AparelhoPronto { grupo: THREE.Group; mover: (q: Quadro) => void; piso?: number }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function criarAparelho(id: Id | undefined, k: number, cor: string): AparelhoPronto | null {
  if (!id) return null;
  const grupo = new THREE.Group(); grupo.scale.setScalar(0.1); const dm = (v: THREE.Vector3) => v.clone().multiplyScalar(10);
  const preto = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.45, metalness: 0.35 }); const metal = new THREE.MeshStandardMaterial({ color: '#c3c8d0', roughness: 0.25, metalness: 0.9 });
  const destaque = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.4, emissive: cor, emissiveIntensity: 0.35 }); const borracha = new THREE.MeshStandardMaterial({ color: '#0d0e10', roughness: 0.95 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, p?: THREE.Vector3, pai: THREE.Object3D = grupo) => { const x = new THREE.Mesh(g, m); if (p) x.position.copy(p); x.castShadow = true; x.receiveShadow = true; pai.add(x); return x; };
  const caixa = (w: number, h: number, l: number, m: THREE.Material, p: THREE.Vector3, pai?: THREE.Object3D) => add(new THREE.BoxGeometry(w, h, l), m, p, pai);
  const tubo = (p1: THREE.Vector3, p2: THREE.Vector3, r: number, m: THREE.Material, pai?: THREE.Object3D) => { const d = p2.clone().sub(p1); const x = add(new THREE.CylinderGeometry(r, r, d.length(), 14), m, p1.clone().add(p2).multiplyScalar(0.5), pai); x.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return x; };
  const ligar = (x: THREE.Mesh, p1: THREE.Vector3, p2: THREE.Vector3) => { const d = p2.clone().sub(p1); x.position.copy(p1).add(p2).multiplyScalar(0.5); x.scale.y = d.length(); x.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  const barra = (r: number, m: THREE.Material) => add(new THREE.CylinderGeometry(r, r, 1, 12), m);
  const tela = (p: THREE.Vector3, w: number, h: number) => { const t = caixa(w, h, 0.18, preto, p); t.rotation.x = -0.45; const l = caixa(w * 0.86, h * 0.76, 0.05, destaque, V(0, 0, -0.1), t); l.castShadow = false; return t; };
  const TAU = Math.PI * 2;

  if (id === 'esteira') {
    const piso = 1.1; const C = 15.5;
    caixa(7.4, 0.75, C + 1.2, preto, V(0, 0.4, 0.4)); caixa(5.2, 0.12, C, borracha, V(0, piso - 0.06, 0));
    for (const s of [1, -1]) { caixa(0.8, 0.28, C + 0.6, metal, V(s * 3.05, piso + 0.02, 0)); tubo(V(s * 3.2, 0.8, 6.6), V(s * 3.1, 11.4, 7.6), 0.28, preto); tubo(V(s * 3.1, 9.6, 7.4), V(s * 3.1, 9.3, 3.6), 0.2, metal); }
    caixa(6.6, 0.9, 0.7, preto, V(0, 11.3, 7.6)); tela(V(0, 12.6, 7.7), 5.2, 2.6);
    const faixas = Array.from({ length: 9 }, (_, i) => { const f = caixa(4.9, 0.02, 0.1, new THREE.MeshStandardMaterial({ color: '#3a3e46' }), V(0, piso + 0.01, 0)); f.userData.i = i; return f; });
    let anda = 0; let ant = 0;
    return { grupo, piso, mover: ({ seg, rapido }) => { const dt = Math.min(0.1, Math.max(0, seg - ant)); ant = seg; anda += dt * (rapido ? 30 : 13); faixas.forEach((f, i) => { f.position.z = C / 2 - ((anda + (i * C) / 9) % C); }); } };
  }
  if (id === 'bike') {
    const c = V(0, PEDAL.y, PEDAL.z); const g = new THREE.Group(); grupo.add(g); g.scale.setScalar(k);
    caixa(4.6, 0.5, 0.9, preto, V(0, 0.25, -4.6), g); caixa(4.6, 0.5, 0.9, preto, V(0, 0.25, 6.6), g); tubo(V(0, 0.45, -4.6), V(0, 0.45, 6.6), 0.32, preto, g);
    tubo(V(0, 0.4, 0.6), V(0, 8.4, -2.3), 0.42, preto, g); tubo(V(0, 8, -2.15), V(0, 9.4, -2.35), 0.2, metal, g); tubo(V(0, 0.4, 5.6), V(0, 10.4, 4.6), 0.38, preto, g); tubo(c.clone(), V(0, 6, 5), 0.4, destaque, g);
    const s = add(new THREE.SphereGeometry(1, 24, 16), borracha, V(0, 9.55, -2.4), g); s.scale.set(0.95, 0.3, 1.45);
    const roda = new THREE.Group(); roda.position.set(0, 3.1, 5.2); g.add(roda); const disco = add(new THREE.CylinderGeometry(2.35, 2.35, 0.32, 48), metal, undefined, roda); disco.rotation.z = Math.PI / 2; const aro = add(new THREE.TorusGeometry(2.35, 0.2, 10, 48), preto, undefined, roda); aro.rotation.y = Math.PI / 2;
    for (let i = 0; i < 5; i += 1) { const m = add(new THREE.BoxGeometry(0.4, 1.2, 0.18), destaque, undefined, roda); const r = (i / 5) * TAU; m.position.set(0, Math.cos(r) * 1.3, Math.sin(r) * 1.3); m.rotation.x = r; }
    tubo(V(-2.3, 11.55, 4.6), V(2.3, 11.55, 4.6), 0.16, preto, g); for (const l of [1, -1]) tubo(V(l * 2.1, 11.55, 4.5), V(l * 2.1, 11.7, 5.9), 0.19, borracha, g); tubo(V(0, 10.2, 4.6), V(0, 11.55, 4.6), 0.2, metal, g);
    const pedais = [1, -1].map((l) => ({ l, m: tubo(c.clone(), c.clone().add(V(0, 1, 0)), 0.16, metal, g), b: caixa(1.05, 0.2, 0.95, preto, V(0, 0, 0), g) }));
    pedais.forEach((p) => { p.m.geometry.dispose(); p.m.geometry = new THREE.CylinderGeometry(0.16, 0.16, 1, 10); });
    return { grupo, mover: ({ t, ponta }) => { roda.rotation.x = t * TAU * 2.4; pedais.forEach(({ l, m, b }, i) => { const f = (t + i * 0.5) * TAU; const x = V(l * 0.75, PEDAL.y + PEDAL.raio * Math.cos(f), PEDAL.z + PEDAL.raio * Math.sin(f)); ligar(m, V(l * 0.75, PEDAL.y, PEDAL.z), x); b.position.set(l * 1.35, x.y, x.z); b.rotation.x = -ponta[i] * (Math.PI / 180); }); } };
  }
  if (id === 'eliptico') {
    const g = new THREE.Group(); grupo.add(g); g.scale.setScalar(k);
    caixa(5, 0.5, 1, preto, V(0, 0.25, -6.5), g); caixa(5, 0.5, 1, preto, V(0, 0.25, 7), g); tubo(V(0, 0.45, -6.5), V(0, 0.45, 7), 0.35, preto, g);
    tubo(V(0, 0.4, 6), V(0, 13, 5.2), 0.42, preto, g); const cv = add(new THREE.CylinderGeometry(2.3, 2.3, 1.5, 40), preto, V(0, 2.6, -5.6), g); cv.rotation.z = Math.PI / 2; const an = add(new THREE.TorusGeometry(2.05, 0.1, 8, 40), destaque, V(0.78, 2.6, -5.6), g); an.rotation.y = Math.PI / 2;
    const t0 = tela(V(0, 13.6, 5.2), 3.2, 2); g.add(t0);
    const ls = [1, -1].map((l) => ({ l, braco: barra(0.2, metal), pega: barra(0.24, borracha), trilho: barra(0.24, metal), pe: caixa(1.35, 0.3, 3.1, preto, V(0, 0, 0), g) })); ls.forEach((x) => g.add(x.braco, x.pega, x.trilho));
    return { grupo, mover: ({ t, ponta }) => { const M = ELIPTICO_MAO; ls.forEach((x, i) => { const f = (t + i * 0.5) * TAU; const m = V(x.l * M.x, M.y, M.z - M.vai * Math.sin(f)); const eixo = V(x.l * M.x, 6.2, 5.6); const baixo = V(x.l * 2, 2.1, 5.6 + 0.55 * M.vai * Math.sin(f)); ligar(x.braco, baixo, m); ligar(x.pega, m.clone().lerp(eixo, 0.16), m.clone().lerp(eixo, -0.1)); const pe = V(x.l * 1.15, ELIPTICO.y - 0.2 + ELIPTICO.ry * Math.cos(f), ELIPTICO.rz * Math.sin(f)); x.pe.position.copy(pe); x.pe.rotation.x = -ponta[i] * (Math.PI / 180); ligar(x.trilho, V(x.l * 1.15, 2.6 + 1.2 * Math.cos(f), -5.6 + 1.2 * Math.sin(f)), baixo); }); } };
  }
  if (id === 'remo') {
    const g = new THREE.Group(); grupo.add(g); g.scale.setScalar(k);
    caixa(0.9, 0.5, 17, metal, V(0, 3, -1.6), g); for (const z of [-9.6, 7]) caixa(4, 0.4, 0.8, preto, V(0, 0.2, z), g); tubo(V(0, 0.3, -9.6), V(0, 2.8, -9.6), 0.3, preto, g); tubo(V(0, 0.3, 7), V(0, 3, 6.6), 0.3, preto, g);
    const v = add(new THREE.CylinderGeometry(2.7, 2.7, 1.7, 48), preto, V(0, 4.6, 8.4), g); v.rotation.z = Math.PI / 2; const an = add(new THREE.TorusGeometry(2.4, 0.14, 8, 48), destaque, V(0.87, 4.6, 8.4), g); an.rotation.y = Math.PI / 2; tubo(V(0, 7, 8), V(0, 10.4, 6.8), 0.2, preto, g); g.add(tela(V(0, 11, 6.6), 2.8, 1.8));
    for (const l of [1, -1]) { const b = caixa(1.2, 0.2, 3, preto, V(l * 1.35, 3.3, REMO.pe + 0.1), g); b.rotation.x = -0.56; }
    const banco = add(new THREE.SphereGeometry(1, 24, 14), borracha, undefined, g); banco.scale.set(1.75, 0.32, 1.3); const cabo = barra(0.2, borracha); const fio = barra(0.05, metal); 
    return { grupo, mover: ({ maos, bancoZ }) => { banco.position.set(0, 3.72, (bancoZ * 10) / k); const m = dm(maos[0].p.clone().add(maos[1].p).multiplyScalar(0.5)); ligar(cabo, V(-2.6 * k, m.y, m.z), V(2.6 * k, m.y, m.z)); ligar(fio, V(0, m.y, m.z), V(0, 5.6 * k, 7 * k)); } };
  }
  if (id === 'corda') {
    const mat = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.5, emissive: cor, emissiveIntensity: 0.5 }); const N = 40; const linha = add(new THREE.BufferGeometry(), mat); 
    return { grupo, mover: ({ t, maos }) => { const f = (t + 0.02) * TAU + Math.PI * 0.75; const ms = maos.map((m) => dm(m.p)); const pts = Array.from({ length: N + 1 }, (_, i) => { const u = i / N; const s = Math.sin(u * Math.PI) ** 0.62; const y0 = ms[0].y + (ms[1].y - ms[0].y) * u; return V(ms[0].x + (ms[1].x - ms[0].x) * u, y0 + Math.cos(f) * s * (Math.cos(f) < 0 ? ms[0].y - 0.12 : 9.8), ms[0].z + (ms[1].z - ms[0].z) * u + Math.sin(f) * s * 8.6); }); linha.geometry.dispose(); linha.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.07, 6); } };
  }
  if (id === 'halter') {
    const hs = [0, 1].map(() => { const h = new THREE.Group(); add(new THREE.CylinderGeometry(0.15, 0.15, 1.5, 14), metal, undefined, h); for (const s of [1, -1]) { add(new THREE.CylinderGeometry(0.66, 0.66, 0.75, 6), borracha, V(0, s * 1.1, 0), h); add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), destaque, V(0, s * 1.5, 0), h); } grupo.add(h); return h; });
    return { grupo, mover: ({ maos }) => hs.forEach((h, i) => { h.position.copy(dm(maos[i].p)); h.quaternion.setFromUnitVectors(V(0, 1, 0), maos[i].eixo); }) };
  }
  if (id === 'kettlebell') {
    const g = new THREE.Group(); grupo.add(g); const bola = add(new THREE.SphereGeometry(1, 32, 24), borracha, V(0, -1.75, 0), g); bola.scale.set(1, 0.95, 1); const faixa = add(new THREE.CylinderGeometry(1.012, 1.012, 0.3, 40, 1, true), destaque, V(0, -1.75, 0), g); faixa.castShadow = false; const alca = add(new THREE.TorusGeometry(0.72, 0.16, 14, 32, Math.PI), metal, V(0, -0.72, 0), g); alca.receiveShadow = true;
    return { grupo, mover: ({ maos, balanco }) => { g.position.copy(dm(maos[0].p.clone().add(maos[1].p).multiplyScalar(0.5))); g.rotation.x = -balanco; } };
  }
  return null;
}
