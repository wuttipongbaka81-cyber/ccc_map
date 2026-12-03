import * as THREE from 'three';

export function createCollegeSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Maroon-brown tiled background matching Street View photo
  ctx.fillStyle = '#5c1f1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle tile grid lines
  ctx.strokeStyle = 'rgba(255, 225, 200, 0.14)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= canvas.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Gold border trim
  ctx.strokeStyle = '#f3c65f';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  // Circular gold college crest at top center
  const cx = canvas.width / 2;
  const cy = 96;
  ctx.fillStyle = '#3b120e';
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f3c65f';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 36, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f3c65f';
  ctx.font = 'bold 24px Prompt, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CMT', cx, cy + 1);

  // Thai College Title
  ctx.fillStyle = '#f6cc68';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.font = 'bold 50px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.fillText('วิทยาลัยเทคโนโลยีพณิชยการเชียงใหม่', cx, 212);

  // English Subtitle
  ctx.shadowBlur = 3;
  ctx.fillStyle = '#e5dccb';
  ctx.font = '600 22px "Prompt", sans-serif';
  ctx.fillText('CHIANGMAI COMMERCIAL TECHNOLOGICAL COLLEGE', cx, 278);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#64707d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle asphalt speckles
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
  }

  // Edge lines
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(0, 6, canvas.width, 3);
  ctx.fillRect(0, canvas.height - 9, canvas.width, 3);

  // Dashed center line
  ctx.fillStyle = '#f8fafc';
  for (let x = 16; x < canvas.width; x += 64) {
    ctx.fillRect(x, canvas.height / 2 - 3, 34, 6);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(6, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createCourtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Vibrant emerald court floor
  ctx.fillStyle = '#1f8a4c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Inner darker green play zone
  ctx.fillStyle = '#259b56';
  ctx.fillRect(36, 36, canvas.width - 72, canvas.height - 72);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;

  // Outer boundary
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  // Center line
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 36);
  ctx.lineTo(canvas.width / 2, canvas.height - 36);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();

  // Left and Right basketball keys & 3pt arcs
  const drawEnd = (isLeft: boolean) => {
    const xBase = isLeft ? 36 : canvas.width - 36;
    const dir = isLeft ? 1 : -1;

    // Key box
    ctx.strokeRect(isLeft ? xBase : xBase - 140, canvas.height / 2 - 64, 140, 128);

    // Free throw circle
    ctx.beginPath();
    ctx.arc(xBase + dir * 140, canvas.height / 2, 46, 0, Math.PI * 2);
    ctx.stroke();

    // 3-point arc
    ctx.beginPath();
    ctx.arc(
      xBase + dir * 32,
      canvas.height / 2,
      180,
      isLeft ? -Math.PI * 0.44 : Math.PI * 0.56,
      isLeft ? Math.PI * 0.44 : Math.PI * 1.44
    );
    ctx.stroke();
  };

  drawEnd(true);
  drawEnd(false);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createThaiFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  const h = canvas.height;
  // Standard Thai flag proportions 1:1:2:1:1
  ctx.fillStyle = '#c81e2b';
  ctx.fillRect(0, 0, 256, h / 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, h / 6, 256, h / 6);
  ctx.fillStyle = '#1e2b6f';
  ctx.fillRect(0, (h * 2) / 6, 256, (h * 2) / 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, (h * 4) / 6, 256, h / 6);
  ctx.fillStyle = '#c81e2b';
  ctx.fillRect(0, (h * 5) / 6, 256, h / 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.18)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}
