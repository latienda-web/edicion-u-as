const canvas = document.getElementById('canvas-unas');
const ctx = canvas.getContext('2d');

let fotoMano = null;
let modo = 'todas';
let activa = 2;
let arrastrando = false;

// 5 uñas iniciales ubicadas en el centro listas para arrastrar sobre la foto
const unas = [
  { nombre: 'Meñique', x: 75,  y: 230, w: 22, h: 40, rot: -12, escala: 1, hex: '#d8b4fe', color: 'Lila Pastel', forma: 'almendra', acabado: 'gloss', sticker: '' },
  { nombre: 'Anular',  x: 125, y: 185, w: 24, h: 45, rot: -5,  escala: 1, hex: '#d8b4fe', color: 'Lila Pastel', forma: 'almendra', acabado: 'gloss', sticker: '' },
  { nombre: 'Mayor',   x: 180, y: 170, w: 26, h: 48, rot: 0,   escala: 1, hex: '#d8b4fe', color: 'Lila Pastel', forma: 'almendra', acabado: 'gloss', sticker: '' },
  { nombre: 'Índice',  x: 235, y: 190, w: 24, h: 45, rot: 6,   escala: 1, hex: '#d8b4fe', color: 'Lila Pastel', forma: 'almendra', acabado: 'gloss', sticker: '' },
  { nombre: 'Pulgar',  x: 295, y: 285, w: 25, h: 42, rot: 35,  escala: 1, hex: '#d8b4fe', color: 'Lila Pastel', forma: 'almendra', acabado: 'gloss', sticker: '' }
];

function cargarFotoMano(event) {
  const archivo = event.target.files[0];
  if (!archivo) return;
  const lector = new FileReader();
  lector.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      fotoMano = img;
      dibujarTodo();
    };
    img.src = e.target.result;
  };
  lector.readAsDataURL(archivo);
}

function dibujarFormaUna(u) {
  const hw = (u.w * u.escala) / 2;
  const hh = (u.h * u.escala) / 2;
  ctx.beginPath();
  if (u.forma === 'cuadrada') {
    ctx.roundRect(-hw, -hh, hw * 2, hh * 2, [4, 4, 8, 8]);
  } else if (u.forma === 'coffin') {
    ctx.moveTo(-hw, hh);
    ctx.lineTo(-hw * 0.65, -hh);
    ctx.lineTo(hw * 0.65, -hh);
    ctx.lineTo(hw, hh);
    ctx.closePath();
  } else {
    // Almendra
    ctx.moveTo(-hw, hh);
    ctx.bezierCurveTo(-hw, -hh * 0.3, -hw * 0.5, -hh, 0, -hh);
    ctx.bezierCurveTo(hw * 0.5, -hh, hw, -hh * 0.3, hw, hh);
    ctx.quadraticCurveTo(0, hh + 5, -hw, hh);
  }
}

function dibujarTodo() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Fondo: Foto real de la mano o guía visual inicial
  if (fotoMano) {
    const ratio = Math.max(canvas.width / fotoMano.width, canvas.height / fotoMano.height);
    const nw = fotoMano.width * ratio;
    const nh = fotoMano.height * ratio;
    ctx.drawImage(fotoMano, (canvas.width - nw) / 2, (canvas.height - nh) / 2, nw, nh);
  } else {
    ctx.fillStyle = '#eef2ff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 14px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tocá "Sacar foto a mi mano" arriba', canvas.width / 2, 70);
    ctx.fillText('y arrastrá las 5 uñas sobre tus dedos', canvas.width / 2, 92);
  }

  // 2. Dibujar cada una de las 5 uñas con sombreado 3D y reflejo gloss
  unas.forEach((u, idx) => {
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.rotate((u.rot * Math.PI) / 180);

    // Color base
    dibujarFormaUna(u);
    ctx.fillStyle = u.hex;
    ctx.fill();

    // Punta French
    if (u.acabado === 'french') {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(-u.w * u.escala, -u.h * u.escala * 0.55, u.w * u.escala * 2, u.h * u.escala * 0.36);
      ctx.restore();
    }

    // Sombra de cutícula + Reflejo Gloss
    const grad = ctx.createLinearGradient(0, -u.h * u.escala / 2, 0, u.h * u.escala / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.45)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.05)');
    grad.addColorStop(1, 'rgba(30,10,20,0.32)');
    dibujarFormaUna(u);
    ctx.fillStyle = grad;
    ctx.fill();

    // Borde de selección si está activa
    ctx.lineWidth = (idx === activa) ? 2.5 : 1;
    ctx.strokeStyle = (idx === activa) ? '#4f46e5' : 'rgba(255,255,255,0.5)';
    ctx.stroke();

    // Sticker
    if (u.sticker) {
      ctx.font = `${Math.round(14 * u.escala)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(u.sticker, 0, 2);
    }

    ctx.restore();
  });
}

// Eventos táctiles y de mouse para arrastrar cada uña sobre la foto
function obtenerCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    x: (clientX - rect.left) * (canvas.width / rect.width),
    y: (clientY - rect.top) * (canvas.height / rect.height)
  };
}

function iniciarArrastre(e) {
  const pos = obtenerCoords(e);
  for (let i = 4; i >= 0; i--) {
    const dist = Math.hypot(pos.x - unas[i].x, pos.y - unas[i].y);
    if (dist < 32 * unas[i].escala) {
      activa = i;
      arrastrando = true;
      dibujarTodo();
      break;
    }
  }
}

function moverArrastre(e) {
  if (!arrastrando) return;
  e.preventDefault();
  const pos = obtenerCoords(e);
  unas[activa].x = pos.x;
  unas[activa].y = pos.y;
  dibujarTodo();
}

function soltarArrastre() { arrastrando = false; }

canvas.addEventListener('mousedown', iniciarArrastre);
canvas.addEventListener('mousemove', moverArrastre);
window.addEventListener('mouseup', soltarArrastre);
canvas.addEventListener('touchstart', iniciarArrastre, { passive: false });
canvas.addEventListener('touchmove', moverArrastre, { passive: false });
window.addEventListener('touchend', soltarArrastre);

// Controles de edición
function setModo(m) {
  modo = m;
  document.getElementById('btn-todas').classList.toggle('activo', m === 'todas');
  document.getElementById('btn-una').classList.toggle('activo', m === 'una');
}

function ajustarEscala(delta) {
  const aplicar = (i) => { unas[i].escala = Math.max(0.5, Math.min(2.2, unas[i].escala + delta)); };
  if (modo === 'todas') { for (let i = 0; i < 5; i++) aplicar(i); } else { aplicar(activa); }
  dibujarTodo();
}

function ajustarGiro(grados) {
  unas[activa].rot += grados;
  dibujarTodo();
}

function setForma(f, btn) {
  btn.parentElement.querySelectorAll('.btn-opcion').forEach(b => b.classList.remove('activo'));
  btn.classList.add('activo');
  for (let i = 0; i < 5; i++) { if (modo === 'todas' || i === activa) unas[i].forma = f; }
  dibujarTodo();
}

function setColor(hex, nombre, btn) {
  btn.parentElement.querySelectorAll('.circulo-color').forEach(b => b.classList.remove('activo'));
  btn.classList.add('activo');
  for (let i = 0; i < 5; i++) {
    if (modo === 'todas' || i === activa) { unas[i].hex = hex; unas[i].color = nombre; }
  }
  dibujarTodo();
}

function setAcabado(tipo, btn) {
  for (let i = 0; i < 5; i++) { if (modo === 'todas' || i === activa) unas[i].acabado = tipo; }
  dibujarTodo();
}

function setSticker(emoji) {
  for (let i = 0; i < 5; i++) { if (modo === 'todas' || i === activa) unas[i].sticker = emoji; }
  dibujarTodo();
}

function descargarFotoFinal() {
  const enlace = document.createElement('a');
  enlace.download = 'mis-unas-eric-studio.png';
  enlace.href = canvas.toDataURL('image/png');
  enlace.click();
}

function armarWhatsApp() {
  const detalle = unas.map(u => `• ${u.nombre}: ${u.color} (${u.forma}, ${u.acabado}${u.sticker ? ' ' + u.sticker : ''})`).join('\n');
  const txt = `¡Hola! Probé este diseño sobre la foto de mi mano (Demo Eric Studio Web):\n\n${detalle}`;
  document.getElementById('btn-wa').href = `https://whatsapp.com{encodeURIComponent(txt)}`;
}

dibujarTodo();

