// Mostra lo stato della partita. Le regole stanno in partita.js: qui si disegna soltanto.
import Phaser from 'phaser';
import { CAMPO, STEP, passo, computer, bloccato, amico } from '../regole/partita.js';
import * as D from './disegni.js';
import { campo } from './campi.js';
import { suona } from '../audio/suoni.js';

const { W, H, T } = CAMPO, K = 2;
const UMORI = ['ok', 'calcio', 'stun', 'sonno', 'gioia'];
const SCIA = { bro: [0xc0392b, 0xf2f2ee, 0x1f3a7a], doc: [0x9ff0e4, 0xffffff], doclady: [0xb3122e, 0x3b5fd0], argus: [0xffb02e, 0x5b6b3a], spritzu: [0x3fe0c8, 0xffffff], broddoris: [0xffffff, 0xd22f3d], brodij: [0x3a7bd5, 0x9fe0ff], pavone: [0x12a08f, 0x1763b8], mc: [0xffd23f, 0xfff0b0], ste: [0xffffff, 0x3a7be0], contro: [0xff5a1f, 0xffd23f, 0xfff3b0] };

const ORO = [0xffd23f, 0xfff3b0, 0xffa51f];

export default class Scena extends Phaser.Scene {
  constructor() { super('campo'); }

  create() {
    [0, 1].forEach(r => this.tex('tifo' + r, W + 40, 110, 20, 14, g => D.tifosi(g, W, r)));
    this.tex('portaD', 116, 244, 14, 0, g => D.porta(g, false)); this.tex('portaA', 116, 244, 14, 0, g => D.porta(g, true));
    this.tex('palla', 52, 52, 26, 26, g => D.pallone(g)); this.tex('ovale', 110, 80, 55, 40, g => D.ovale(g));
    this.tex('luce', 60, 60, 30, 30, g => { g.fillStyle = '#fff'; g.strokeStyle = '#2b1a1d'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill(); g.stroke(); });
    this.tex('punto', 24, 24, 12, 12, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); });
    this.tex('ombra', 100, 24, 50, 12, g => { g.fillStyle = 'rgba(20,60,30,.38)'; g.beginPath(); g.ellipse(0, 0, 48, 10, 0, 0, 7); g.fill(); });
    this.tex('stella', 30, 30, 15, 15, g => { g.fillStyle = '#ffd23f'; g.strokeStyle = '#2b1a1d'; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - 1.57, r = i % 2 ? 5 : 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); });
    this.tex('onda', 60, 160, 10, 80, g => { g.lineCap = 'round'; for (const [c, w] of [['#2b1a1d', 15], ['#f2b61c', 9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(-60, 0, 90, -.85, .85); g.stroke(); } });
    for (let n = 0; n < 4; n++) this.tex('aura' + n, 270, 325, 135, 240, g => D.aura(g, n));
    this.tex('ruota', 800, 450, 400, 405, g => { for (const [n, l] of [[13, 370], [11, 285], [9, 200]]) for (let i = 0; i < n; i++) { g.save(); g.rotate(-Math.PI + (i + .5) * Math.PI / n); D.piuma(g, l * .5, 1.5); g.translate(l * .5 - 20, 0); D.piuma(g, l * .5, 1.5); g.restore(); } });

    this.cameras.main.setZoom(this.scale.width / W).centerOn(W / 2, H / 2);
    this.sfondo = this.add.image(0, 0, 'punto').setOrigin(0).setScale(1 / K).setDepth(0);
    this.tifo = [this.img('tifo0', 0, 332, 1), this.img('tifo1', 0, 356, 2)];
    this.muro = this.add.image(0, 402, 'punto').setOrigin(0).setScale(1 / K).setDepth(3); this.terra(campo('mare'));
    // il disegno della porta è fatto per 86x200: lo si allarga sulle misure vere (CAMPO.PL, CAMPO.PH)
    const px = CAMPO.PL / 86, py = CAMPO.PH / 200;
    for (const [k, d] of [['portaD', 5], ['portaA', 14]]) for (const lato of [1, -1]) this.img(k, lato > 0 ? 0 : W, T - 222 * py, d).setScale(lato * px / K, py / K);
    this.ombre = [0, 1, 2].map(() => this.img('ombra', 0, T + 12, 6));
    this.palla = this.img('palla', 0, 0, 12); 
    this.ruota = this.img('ruota', 0, 0, 13).setVisible(false);
    this.pool = { palla: [], onda: [], luce: [] };
    this.lampo = this.add.rectangle(0, 0, W, H, 0xffffff).setOrigin(0).setDepth(15).setAlpha(0);
    this.part = Array.from({ length: 170 }, () => ({ o: this.img('punto', 0, 0, 16).setVisible(false), v: 0 })); this.np = 0;
    this.scie = Array.from({ length: 10 }, () => this.add.image(0, 0, 'punto').setDepth(9).setVisible(false)); this.nf = 0;
    this.stelle = Array.from({ length: 6 }, () => this.img('stella', 0, 0, 17).setVisible(false));
    this.zeta = this.add.text(0, 0, 'Zzz', { fontFamily: '"Lilita One", sans-serif', fontSize: '40px', color: '#fff', stroke: '#2b1a1d', strokeThickness: 7 }).setDepth(17).setVisible(false);
    this.scritte = Array.from({ length: 4 }, () => this.add.text(0, 0, '', { fontFamily: '"Lilita One", sans-serif', fontSize: '46px', color: '#fff', stroke: '#2b1a1d', strokeThickness: 9 }).setOrigin(.5).setDepth(18).setVisible(false)); this.ns = 0;
    this.segno = this.add.text(0, 0, 'Tu\n▼', { fontFamily: '"Lilita One", sans-serif', fontSize: '26px', color: '#ffd23f', stroke: '#2b1a1d', strokeThickness: 7, align: 'center', lineSpacing: -10 }).setOrigin(.5, 1).setDepth(16).setVisible(false);
    this.attori = [];
    this.acc = 0; this.trauma = 0; this.stop = 0; this.fiesta = 0; this.ora = 0;
    this.game.events.emit('pronta', this);
  }

  tex(k, w, h, ox, oy, f) {
    this.meta ??= {}; this.meta[k] = [ox / w, oy / h];
    if (!this.textures.exists(k)) this.textures.addCanvas(k, D.tela(w, h, K, g => { g.translate(ox, oy); f(g); }));
  }
  img(k, x, y, d) { return this.add.image(x, y, k).setOrigin(...this.meta[k]).setScale(1 / K).setDepth(d); }

  terra(c) { // cambia campo; le immagini di quello vecchio si buttano, pesano
    if (this.campo?.id === c.id) return; const v = this.campo; this.campo = c;
    this.tex('sfondo-' + c.id, W, H, 0, 0, g => c.sfondo(g, W, H)); this.tex('muro-' + c.id, W, 48, 0, 0, g => D.muretto(g, W, c.muro));
    this.sfondo.setTexture('sfondo-' + c.id); this.muro.setTexture('muro-' + c.id); this.tifo.forEach(t => t.setTint(c.tifo));
    if (v) for (const k of ['sfondo-', 'muro-']) this.textures.remove(k + v.id);
  }

  nuova(S, regia) { // regia: { ingressi(S), hud(S), evento(e, S), muto, campo }
    this.terra(campo(regia.campo));
    this.S = S; this.regia = regia; this.mem = [{}, {}]; this.acc = 0; this.stop = 0; this.fiesta = 0;
    this.attori.forEach(a => a.c.destroy());
    this.attori = S.p.map((p, i) => {
      const id = p.id;
      UMORI.forEach(u => this.tex(`t-${id}-${u}`, 170, 180, 85, 110, g => D.testa(g, id, u)));
      this.tex('c-' + id, 60, 50, 30, 24, g => D.corpo(g, id)); this.tex('s-' + id, 50, 34, 18, 16, g => D.scarpa(g, id));
      const c = this.add.container(0, 0).setDepth(10 + i * .1), q = (k, x, y) => { const o = this.add.image(x, y, k).setOrigin(...this.meta[k]).setScale(1 / K); c.add(o); return o; };
      const a = { c, aura: q('aura0', 0, 4), s1: q('s-' + id, -9, -10), corpo: q('c-' + id, 0, -26), testa: q(`t-${id}-ok`, 0, -68), s2: q('s-' + id, 11, -10), velo: q('aura0', 0, 4), acceso: 0, sq: 0, passo: 0 };
      a.aura.setVisible(false); a.velo.setVisible(false).setBlendMode(Phaser.BlendModes.ADD);
      c.scaleX = p.d; return a;
    });
    this.salva();
  }
  salva() { const S = this.S; this.prev = [S.p[0].x, S.p[0].y, S.p[1].x, S.p[1].y, S.b.x, S.b.y]; }

  update(_, ms) {
    const S = this.S, dt = Math.min(ms, 100) / 1000; if (!S) return;
    if (!this.regia.pausa) {
      this.ora += dt;
      if (this.stop > 0) this.stop -= dt;
      else {
        this.acc += dt;
        while (this.acc >= STEP) {
          this.acc -= STEP;
          if (this.regia.rete) { // online: avanza quando ci sono i tasti di entrambi, fino a 2 passi per recuperare
            this.regia.rete.batti();
            for (let k = 0, c; k < 2 && (c = this.regia.rete.pronti()); k++) { this.unPasso(c); this.regia.rete.fatto(S); }
            this.stop = 0; continue;
          }
          this.unPasso(this.regia.ingressi(S, this.mem));
          if (this.stop > 0) { this.acc = 0; break; }
        }
      }
      this.effetti(dt);
    }
    this.disegna(Math.min(1, this.acc / STEP), dt); this.regia.hud?.(S);
  }

  unPasso(c) { this.salva(); passo(this.S, c); for (const e of this.S.ev) this.evento(e); }

  evento(e) {
    if (!this.regia.muto) suona(e);
    const S = this.S, t = v => { this.trauma = Math.min(1, this.trauma + v); };
    if (e.e === 'tiro') { this.sbuffo(e.x, e.y, 7, [0xffffff, 0xffd23f], 260); this.schiaccia = .18; }
    if (e.e === 'testa' && e.f > 260) this.sbuffo(e.x, e.y, 4, [0xffffff], 150);
    if (e.e === 'salto') this.sbuffo(e.x, e.y, 5, this.campo.polvere, 120, -20);
    if (e.e === 'dash') this.sbuffo(e.x - e.d * 20, e.y, 9, this.campo.polvere, 210, -30);
    if (e.e === 'spinta') this.sbuffo(e.x, e.y, 5, [0xffffff], 200);
    if (e.e === 'palo') { t(.2); this.scritta('Palo!', lim(e.x, 110, W - 110), e.y - 50); }
    if (e.e === 'arma') { t(.3); this.sbuffo(e.x, e.y - 60, 24, ORO, 420); }
    if (e.e === 'svanita') this.sbuffo(e.x, e.y - 60, 10, [0xffe9a0, 0xb9a88a], 130, -60);
    if (e.e === 'contrattacco') { t(.9); this.lampo.setAlpha(this.regia.calmo ? .2 : .55); this.sbuffo(e.x, e.y, 34, SCIA.contro, 620); }
    if (e.e === 'lancio') { t(.55); this.sbuffo(e.x, e.y, 26, SCIA[e.contro ? 'contro' : S.p[e.i].id], 480); }
    if (e.e === 'botta') { t(.5); this.stop = .06; this.sbuffo(e.x, e.y, 14, [0xffffff, 0xffd23f, 0xff5a3c], 420); }
    if (e.e === 'parata') { t(.45); this.stop = .11; this.sbuffo(e.x, e.y, 22, [0xffffff, 0x9fe0ff], 460); this.scritta('Parata!', lim(e.x, 120, W - 120), e.y - 70); }
    if (e.e === 'undo') this.scritta('Ctrl+Z', W / 2, 250);
    if (e.e === 'flash') { this.lampo.setAlpha(this.regia.calmo ? .35 : .9); this.sbuffo(e.x, e.y, 14, SCIA.spritzu, 300); }
    if (e.e === 'scatto') { t(.35); this.scritta('NO.', lim(e.x, 110, W - 110), e.y - 90); this.sbuffo(e.x, e.y, 16, SCIA.ste, 380); }
    if (e.e === 'lancio' && !e.contro && S.p[e.i].id === 'ste') this.scritta('Sì fratello...', lim(e.x, 180, W - 180), e.y - 110);
    if (e.e === 'puf' || e.e === 'beat') this.sbuffo(e.x, e.y, 12, SCIA[e.e === 'puf' ? 'spritzu' : 'brodij'], 230);
    if (e.e === 'cannone') { t(.25); this.sbuffo(e.x, e.y, 9, [0x777777, 0xffb02e], 260); }
    if (e.e === 'gol') { t(.9); this.stop = .12; this.fiesta = 2; const x = e.x < W / 2 ? 90 : W - 90; for (let i = 0; i < 46; i++) this.granello(x + (Math.random() - .5) * 80, 420 - Math.random() * 90, (Math.random() - .5) * 620, -260 - Math.random() * 560, [0xff5a3c, 0xffd23f, 0x1f8fe0, 0xffffff, 0x2fb7a6][i % 5], 1.5, .55, 900); }
    if (e.e === 'fine') this.fiesta = 6;
    this.regia.evento?.(e, S);
  }

  granello(x, y, vx, vy, col, vita = .45, s = .5, g = 500) {
    const p = this.part[this.np = (this.np + 1) % this.part.length];
    Object.assign(p, { v: vita, v0: vita, vx, vy, s, g }); p.o.setPosition(x, y).setTint(col).setVisible(true).setAlpha(1).setScale(s / K);
  }
  sbuffo(x, y, n, col, f, su = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = f * (.3 + Math.random() * .7); this.granello(x, y, Math.cos(a) * v, Math.sin(a) * v + su, col[i % col.length], .25 + Math.random() * .3, .35 + Math.random() * .5); } }
  scritta(s, x, y) { const o = this.scritte[this.ns = (this.ns + 1) % 4]; o.setText(s).setPosition(x, y).setVisible(true); o.vita = .9; }

  effetti(dt) {
    if (this.lampo.alpha > 0) this.lampo.setAlpha(Math.max(0, this.lampo.alpha - dt * 1.7));
    for (const p of this.part) if (p.v > 0) { p.v -= dt; p.vy += p.g * dt; p.o.x += p.vx * dt; p.o.y += p.vy * dt; p.o.setScale(p.s / K * Math.max(0, p.v / p.v0)); if (p.v <= 0) p.o.setVisible(false); }
    for (const o of this.scritte) if (o.visible) { o.vita -= dt; o.y -= 46 * dt; const q = .9 - o.vita; o.setScale(q < .12 ? .4 + q * 6.5 : q < .22 ? 1.18 - (q - .12) * 1.8 : 1).setAlpha(Math.min(1, o.vita * 4)); if (o.vita <= 0) o.setVisible(false); }
    this.fiesta = Math.max(0, this.fiesta - dt); this.trauma = Math.max(0, this.trauma - 1.5 * dt); this.schiaccia = Math.max(0, (this.schiaccia || 0) - dt);
    const s = this.regia.calmo ? 0 : this.trauma ** 2, n = this.ora * 34; this.cameras.main.setScroll(W / 2 - this.scale.width / 2 + Math.sin(n * 1.7) * 13 * s, H / 2 - this.scale.height / 2 + Math.sin(n * 2.3) * 10 * s);
    this.tifo.forEach((f, i) => { f.y = 332 + i * 24 - Math.abs(Math.sin(this.ora * (this.fiesta ? 11 : 2.2) + i * 1.4)) * (this.regia.calmo ? 0 : this.fiesta ? 15 : 2.5); });
    for (const o of this.scie) if (o.visible) { o.alpha -= dt * 3.4; if (o.alpha <= 0) o.setVisible(false); }
    if (this.campo.fiocchi && !this.regia.calmo && Math.random() < dt * 16) this.granello(Math.random() * W, -10, -20 - Math.random() * 30, 90 + Math.random() * 60, 0xffffff, 4, .5 + Math.random() * .4, 0);
    const S = this.S, B = S.b;
    S.p.forEach((p, i) => { if (!(p.scatto > 0)) return; const a = this.attori[i], o = this.scie[this.nf = (this.nf + 1) % 10]; if (Math.abs(a.scia - p.x) < 24) return; a.scia = p.x; o.setTexture(a.testa.texture.key).setOrigin(a.testa.originX, a.testa.originY).setScale(p.d / K, 1 / K).setPosition(a.c.x, a.c.y - 68).setAlpha(.5).setVisible(true); });
    if (B.sp && !B.inv && S.fase === 'gioco' && !(B.sp.ritardo > 0)) { const c = SCIA[B.sp.id]; for (let i = 0; i < (B.sp.id === 'contro' ? 5 : 2); i++) this.granello(B.x - (B.sp.id === 'contro' ? S.p[B.sp.o].d * 32 : 0) + (Math.random() - .5) * B.r, B.y + (Math.random() - .5) * B.r * 1.4, (Math.random() - .5) * 70, 0, c[(Math.random() * c.length) | 0], .4, 1 + Math.random() * .7, 0); }
    S.p.forEach(p => { if (p.arma > 0 && Math.random() < dt * 32) this.granello(p.x + (Math.random() - .5) * 130, p.y - 10 - Math.random() * 60, 0, -240, ORO[(Math.random() * 3) | 0], .55, .5, 0); });
  }

  disegna(a, dt) {
    const S = this.S, B = S.b, q = this.prev, mix = (o, n) => Math.abs(n - o) > 140 ? n : o + (n - o) * a;
    S.p.forEach((p, i) => {
      const A = this.attori[i], x = mix(q[i * 2], p.x), y = mix(q[i * 2 + 1], p.y), d = p.d;
      const u = p.sonno > 0 ? 'sonno' : p.stun > 0 ? 'stun' : S.fase === 'gol' ? (S.ultimoGol === i ? 'gioia' : 'stun') : S.fase === 'fine' ? (S.vince === i ? 'gioia' : 'stun') : p.k > 0 || p.arma > 0 || S.fase === 'cut' && S.cut === i ? 'calcio' : 'ok';
      if (A.u !== u) { A.u = u; A.testa.setTexture(`t-${p.id}-${u}`).setOrigin(...this.meta[`t-${p.id}-${u}`]); }
      if (p.terra && !A.terra) A.sq = .16; A.terra = p.terra; A.sq = Math.max(0, A.sq - dt);
      const festa = (S.fase === 'gol' && S.ultimoGol === i) || (S.fase === 'fine' && S.vince === i), salt = festa ? Math.abs(Math.sin(this.ora * 9)) * 26 : 0;
      const z = A.sq > 0 ? Math.sin(A.sq / .16 * 3.14) * .13 : p.terra ? 0 : -lim(Math.abs(p.vy) / 9000, 0, .08);
      A.c.setPosition(x, y - salt).setScale(d * (1 + z), 1 - z);
      this.fiamme(A, p, i, dt);
      const moto = p.terra && Math.abs(p.vx) > 40; A.passo += moto ? dt * 15 : 0; const w = moto ? Math.sin(A.passo) : 0;
      A.testa.y = -68 - Math.abs(w) * 3 + (p.sonno > 0 ? 5 : 0) + (moto ? 0 : Math.sin(this.ora * 3 + i) * 1.3);
      A.testa.rotation = p.stun > 0 ? Math.sin(this.ora * 20) * .09 : p.sonno > 0 ? .22 : lim(p.vx * d / 4200, -.08, p.scatto > 0 ? .2 : .08);
      A.s1.setPosition(-9 - w * 11, -10 - Math.max(0, w) * 7);
      if (p.k > 0) { const s = Math.sin(Math.min(1, (1 - p.k / .24) * 1.35) * 2.4); A.s2.setPosition(11 + s * 33, -10 - s * 20).setRotation(-s * 1.05); A.testa.rotation -= s * .1; }
      else A.s2.setPosition(11 + w * 11, -10 - Math.max(0, -w) * 7).setRotation(p.terra ? 0 : .3);
      this.ombre[i].setPosition(x, T + 12).setScale((1 - (T - y) / 420) / K, 1 / K);
      for (let n = 0; n < 3; n++) { const s = this.stelle[i * 3 + n], g = this.ora * 5 + n * 2.1; s.setVisible(p.stun > 0 && S.fase === 'gioco'); if (s.visible) s.setPosition(x + Math.cos(g) * 48, y - 128 + Math.sin(g) * 11); }
    });
    const mio = this.regia.rete ? S.p[this.regia.rete.io] : null; this.segno.setVisible(!!mio); if (mio) this.segno.setPosition(this.attori[mio.i].c.x, this.attori[mio.i].c.y - 140 + Math.sin(this.ora * 5) * 4);
    const dorme = S.p.find(p => p.sonno > 0); this.zeta.setVisible(!!dorme); if (dorme) this.zeta.setPosition(dorme.x + 24, dorme.y - 170 + Math.sin(this.ora * 4) * 7);
    const bx = mix(q[4], B.x), by = mix(q[5], B.y), roccia = B.r > 30, k = roccia ? 'ovale' : 'palla';
    if (this.palla.texture.key !== k) this.palla.setTexture(k).setOrigin(...this.meta[k]);
    const sc = this.schiaccia > 0 && !roccia ? 1 + Math.sin(this.schiaccia / .18 * 3.14) * .16 : 1;
    this.palla.setPosition(bx, by).setRotation(roccia ? Math.sin(this.ora * 9) * .25 : B.rot).setVisible(!B.inv).setScale(sc / K); this.ombre[2].setPosition(bx, T + 12).setVisible(!B.inv).setScale(lim(.75 - (T - by) / 900, .2, 1) / K * (roccia ? 1.5 : 1), .8 / K);
    this.usa('palla', S.proj.filter(p => p.k === 'colpo' && !(p.ritardo > 0)), (o, p) => { o.setPosition(p.x, p.y).setRotation(p.x / 24); });
    const oro = B.sp?.id === 'mc' ? 0xffd23f : B.sp?.id === 'contro' ? 0xffa040 : 0; if (this.oro !== oro) { this.oro = oro; oro ? this.palla.setTint(oro) : this.palla.clearTint(); }
    const br = B.sp?.id === 'broddoris' && B.sp.t < .7 ? B.sp : null; this.usa('luce', br ? [0, 1, 2] : [], (o, n) => { o.setPosition(S.p[br.o].x + (n - 1) * 62, 150).setAlpha(br.t > .15 + n * .18 ? 1 : .25); });
    this.usa('onda', S.proj.filter(p => p.k === 'onda' && !(p.ritardo > 0)), (o, p) => { o.setPosition(p.x, p.y); o.setScale(Math.sign(p.vx) / K, (.7 + Math.sin(this.ora * 30) * .06 + p.t * .4) / K); });
    const R = S.piume; this.ruota.setVisible(!!R); if (R) { const e = Math.min(1, (2.3 - R.t) * 5, R.t * 4); this.ruota.setPosition(R.lato ? W - 230 : 230, T + 10).setScale(e * .72 / K).setRotation(Math.sin(this.ora * 5) * .05); }
  }
  // aura dorata: si accende di scatto, pulsa, e nell'ultimo secondo lampeggia per avvisare che sta finendo
  fiamme(A, p, i, dt) {
    const S = this.S, si = S.fase !== 'fine' && (p.arma > 0 || S.fase === 'cut' && S.cut === i), calmo = this.regia.calmo;
    A.acceso = si ? Math.min(1, A.acceso + dt * 7) : Math.max(0, A.acceso - dt * 6);
    A.aura.setVisible(A.acceso > 0); A.velo.setVisible(A.acceso > 0); if (!A.acceso) return;
    const n = calmo ? 0 : ((this.ora * 13) | 0) % 4, k = 'aura' + n, resta = S.fase === 'cut' ? 9 : p.arma;
    const fine = si && resta < 1 ? calmo ? .35 + .65 * resta : .62 + .38 * Math.cos(this.ora * 25) : 1;
    const g = (.7 + .3 * A.acceso) * (calmo ? 1 : 1 + Math.sin(this.ora * 11) * .025);
    A.aura.setTexture(k).setAlpha(A.acceso * fine).setScale(g / K, g * (2 - A.acceso) / K);
    A.velo.setTexture(k).setAlpha(A.acceso * fine * .2).setScale(g / K, g / K);
  }
  usa(k, dati, f) { const P = this.pool[k]; while (P.length < dati.length) P.push(this.img(k, 0, 0, k === 'luce' ? 16 : 11)); P.forEach((o, i) => { o.setVisible(i < dati.length); if (i < dati.length) f(o, dati[i], i); }); }
}
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
