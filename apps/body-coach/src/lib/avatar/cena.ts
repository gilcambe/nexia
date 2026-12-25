// Cena 3D do atleta: cenário real em 360 graus, luz, sombra, aparelho e o corpo se mexendo. Só baixa quando a tela pede.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GroundedSkybox } from 'three/examples/jsm/objects/GroundedSkybox.js';
import { criarAparelho, type AparelhoPronto } from './aparelhos';
import { Esqueleto } from './esqueleto';
import { infoDe, type Movimento, type SexoAvatar } from './movimentos';
import { poseDe } from './poses';

export interface CenaAtleta { tela: HTMLCanvasElement; mudar: (m: Movimento) => Promise<void>; lugar: (c: string) => Promise<void>; velocidade: (v: number) => void; quadro: (seg: number, giro?: number) => void; fechar: () => void }
export interface Opcoes { base: string; sexo: SexoAvatar; movimento: Movimento; cena: string; velocidade?: number; fixo?: [number, number] }
const ALTURA: Record<string, number> = { academia: 1.6, estadio: 1.7, praia: 1.7, cidade: 1.7 }; const GIRO: Record<string, number> = { academia: 3.14, estadio: 0.4, praia: 1.6, cidade: 2.6 }; const LUZ: Record<string, number> = { academia: 1.0, estadio: 1.15, praia: 1.25, cidade: 1.05 };

export async function criarCena(caixa: HTMLElement, o: Opcoes): Promise<CenaAtleta> {
  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.98; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; let fechada = false;
  const el = gl.domElement; el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab'; caixa.appendChild(el);
  const cena = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 60); const pm = new THREE.PMREMGenerator(gl); let ceu: GroundedSkybox | null = null; let amb: THREE.WebGLRenderTarget | null = null;
  const sol = new THREE.DirectionalLight('#fff4e6', 2.3); sol.position.set(1.6, 4.2, 2); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02; sol.shadow.radius = 5; Object.assign(sol.shadow.camera, { left: -1.7, right: 1.7, top: 2.3, bottom: -1.2, near: 0.5, far: 9 }); cena.add(sol);
  for (const [cor, f, x, y, z] of [['#ffb48a', 1.5, -2.5, 2.5, -2.5], ['#a9c9ff', 1.1, 2.8, 2, -2.2], ['#ffffff', 0.85, -1, 1.6, 4]] as [string, number, number, number, number][]) { const l = new THREE.DirectionalLight(cor, f); l.position.set(x, y, z); cena.add(l); }
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShadowMaterial({ opacity: 0.42 })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; cena.add(chao);
  const ler = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); const [atl, rep] = await Promise.all([ler.loadAsync(`${o.base}${o.sexo}.glb`), ler.loadAsync(`${o.base}mov-base.glb`)]);
  atl.scene.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; const mt = m.material as THREE.MeshStandardMaterial; for (const t of [mt.map, mt.normalMap]) if (t) t.anisotropy = 8; });
  const esq = new Esqueleto(atl.scene); cena.add(atl.scene); const mixers = new Map<string, { m: THREE.AnimationMixer; raiz: THREE.Object3D; dur: number }>();
  let info = infoDe(o.movimento); let ap: AparelhoPronto | null = null; let apId = ''; let vel = o.velocidade ?? 1; let tempo = 0; let giro = 0; let pedido = 0;
  const solta = (g: THREE.Object3D) => g.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((k) => k.dispose()); } });
  const mudar = async (id: Movimento) => {
    const n = infoDe(id); const eu = (pedido += 1); if (n.clipe && !mixers.has(n.clipe)) { const g = await ler.loadAsync(`${o.base}mov-${n.clipe}.glb`); if (fechada) return; if (!mixers.has(n.clipe)) { const m = new THREE.AnimationMixer(g.scene); m.clipAction(g.animations[0]).play(); esq.ligar(n.clipe, rep.scene, g.scene); mixers.set(n.clipe, { m, raiz: g.scene, dur: g.animations[0].duration }); } } if (eu !== pedido) return;
    if (apId !== (n.aparelho ?? '')) { if (ap) { cena.remove(ap.grupo); solta(ap.grupo); } ap = criarAparelho(n.aparelho, esq.k, '#ff5a1f'); if (ap) cena.add(ap.grupo); apId = n.aparelho ?? ''; } if (info.id !== n.id) tempo = 0; info = n; medir();
  };
  let cenaAtual = ''; const lugar = async (c: string) => {
    if (c === cenaAtual) return; cenaAtual = c; const t = await new THREE.TextureLoader().loadAsync(`${o.base}cena-${c}.webp`); if (fechada || cenaAtual !== c) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; t.anisotropy = 4;
    const n = pm.fromEquirectangular(t); amb?.dispose(); amb = n; cena.environment = n.texture; cena.environmentIntensity = LUZ[c] ?? 1; cena.environmentRotation.y = GIRO[c] ?? 0; if (ceu) { cena.remove(ceu); (ceu.material as THREE.MeshBasicMaterial).map?.dispose(); solta(ceu); } const h = ALTURA[c] ?? 1.6; ceu = new GroundedSkybox(t, h, 14); ceu.position.y = h - 0.012; ceu.rotation.y = GIRO[c] ?? 0; (ceu.material as THREE.MeshBasicMaterial).toneMapped = false; cena.add(ceu);
  };
  let [lw, lh] = [0, 0]; const medir = () => { const [w, h] = o.fixo ?? [caixa.clientWidth || 300, caixa.clientHeight || 300]; if (w !== lw || h !== lh) { [lw, lh] = [w, h]; gl.setPixelRatio(o.fixo ? 1 : Math.min(1.75, devicePixelRatio || 1)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
  const olhar = () => { const baixo = info.baixo ? 1 : 0; const alto = info.id === 'remo' ? 1.5 : baixo ? 1.25 : info.id === 'polichinelo' || info.id === 'desenvolvimento' ? 2.45 : 2.15; const larg = info.id === 'remo' ? 2.35 : baixo ? 2.1 : info.aparelho === 'esteira' || info.aparelho === 'bike' || info.id === 'eliptico' ? 1.75 : info.id === 'afundo' || info.id === 'burpee' || info.id === 'polichinelo' ? 1.75 : 1.35; const tg = Math.tan((cam.fov * Math.PI) / 360); const d = Math.max(alto / 2 / tg, larg / 2 / tg / cam.aspect) + 0.35; const y = info.id === 'remo' ? 0.62 : baixo ? 0.4 : alto / 2 - 0.09; const a = (info.lado ?? 0.6) + giro; const zc = info.id === 'remo' ? 0.1 : info.id === 'bike' ? 0.1 : 0; cam.position.set(Math.sin(a) * d, y + (baixo ? 0.75 : 0.42), zc + Math.cos(a) * d); cam.lookAt(0, y, zc); };
  const quadro = (seg: number, g?: number) => {
    if (g != null) giro = g; const piso = (ap?.piso ?? 0) * 0.1; let t: number; const ponta = [0, 0]; let bancoZ = 0; let bal = 0;
    const mx = info.clipe ? mixers.get(info.clipe) : null; if (info.clipe && !mx) return;
    if (mx) { mx.m.setTime(seg % mx.dur); mx.raiz.updateMatrixWorld(true); esq.gravado(info.clipe!, piso); t = (seg / mx.dur) % 1; } else { t = (seg / (info.ciclo ?? 2)) % 1; const p = poseDe(info.id, t, esq.H, esq.T, esq.k); esq.pose(p); p.pes.forEach((x, i) => { ponta[i] = x.ponta ?? 0; }); bancoZ = p.quadril[2]; if (info.id === 'kettlebell') { const s = (1 - Math.cos(t * Math.PI * 2)) / 2; bal = ((-34 + 122 * s) * Math.PI) / 180; } }
    if (ap) ap.mover({ t, seg, maos: [esq.mao('L'), esq.mao('R')], ponta, bancoZ, rapido: info.id === 'corrida', balanco: bal }); medir(); olhar(); gl.render(cena, cam);
  };
  // Girar com o dedo; solto, volta a rodar bem devagar.
  let arr: { x: number; g: number } | null = null; const desce = (e: PointerEvent) => { arr = { x: e.clientX, g: giro }; el.setPointerCapture?.(e.pointerId); }; const move = (e: PointerEvent) => { if (arr) giro = arr.g - (e.clientX - arr.x) * 0.012; }; const sobe = () => { arr = null; }; el.addEventListener('pointerdown', desce); el.addEventListener('pointermove', move); el.addEventListener('pointerup', sobe); el.addEventListener('pointercancel', sobe);
  await Promise.all([mudar(o.movimento), lugar(o.cena)]); let id = 0; let ant = performance.now(); let soma = 0;
  const laco = (agora: number) => { id = requestAnimationFrame(laco); if (document.hidden) { ant = agora; return; } const dt = Math.min(0.1, (agora - ant) / 1000); ant = agora; soma += dt; if (soma < 0.022) return; tempo += soma * vel; soma = 0; quadro(tempo); }; const vivo = !(window as { __avatarParado?: boolean }).__avatarParado; if (vivo) id = requestAnimationFrame(laco); else quadro(0);
  return { tela: el, mudar, lugar, velocidade: (v) => { vel = v; }, quadro, fechar: () => { fechada = true; cancelAnimationFrame(id); if (ap) solta(ap.grupo); solta(cena); atl.scene.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) for (const t of [m.map, m.normalMap, m.roughnessMap]) t?.dispose(); }); (ceu?.material as THREE.MeshBasicMaterial | undefined)?.map?.dispose(); amb?.dispose(); pm.dispose(); gl.dispose(); gl.forceContextLoss(); el.remove(); } };
}
