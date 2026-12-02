import { useEffect, useRef, useState } from 'react';
import './RecortarImagen.css';

/**
 * Permite dibujar un rectángulo sobre la imagen para seleccionar una zona.
 * Llama a onRecorte(canvas) con el canvas del área recortada, o
 * onOmitir() si el usuario decide saltear el recorte.
 */
export default function RecortarImagen({ imagenUrl, onRecorte, onOmitir }) {
  const canvasRef = useRef(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [inicio, setInicio] = useState(null);
  const [rect, setRect] = useState(null);
  const imagenRef = useRef(null);

  // Dibuja la imagen y el rectángulo de selección sobre el canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const img = imagenRef.current;
    if (!img || !img.complete) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    if (rect) {
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 3]);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      ctx.fillStyle = 'rgba(29,78,216,0.08)';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
  }, [rect]);

  const escalarPunto = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const bounds = canvas.getBoundingClientRect();
    const escalaX = canvas.width / bounds.width;
    const escalaY = canvas.height / bounds.height;
    return {
      x: (clientX - bounds.left) * escalaX,
      y: (clientY - bounds.top) * escalaY,
    };
  };

  // --- Mouse ---
  const onMouseDown = (e) => {
    const p = escalarPunto(e.clientX, e.clientY);
    setInicio(p);
    setRect(null);
    setArrastrando(true);
  };

  const onMouseMove = (e) => {
    if (!arrastrando || !inicio) return;
    const p = escalarPunto(e.clientX, e.clientY);
    setRect({
      x: Math.min(inicio.x, p.x),
      y: Math.min(inicio.y, p.y),
      w: Math.abs(p.x - inicio.x),
      h: Math.abs(p.y - inicio.y),
    });
  };

  const onMouseUp = () => setArrastrando(false);

  // --- Touch ---
  const onTouchStart = (e) => {
    e.preventDefault();
    const t = e.touches[0];
    const p = escalarPunto(t.clientX, t.clientY);
    setInicio(p);
    setRect(null);
    setArrastrando(true);
  };

  const onTouchMove = (e) => {
    e.preventDefault();
    if (!arrastrando || !inicio) return;
    const t = e.touches[0];
    const p = escalarPunto(t.clientX, t.clientY);
    setRect({
      x: Math.min(inicio.x, p.x),
      y: Math.min(inicio.y, p.y),
      w: Math.abs(p.x - inicio.x),
      h: Math.abs(p.y - inicio.y),
    });
  };

  const onTouchEnd = () => setArrastrando(false);

  const confirmarRecorte = () => {
    if (!rect || rect.w < 10 || rect.h < 10) return;
    const img = imagenRef.current;
    const canvas = canvasRef.current;
    const escalaX = img.naturalWidth / canvas.width;
    const escalaY = img.naturalHeight / canvas.height;

    const recorte = document.createElement('canvas');
    recorte.width = Math.round(rect.w * escalaX);
    recorte.height = Math.round(rect.h * escalaY);
    recorte.getContext('2d').drawImage(
      img,
      rect.x * escalaX, rect.y * escalaY,
      recorte.width, recorte.height,
      0, 0,
      recorte.width, recorte.height,
    );
    onRecorte(recorte);
  };

  const cargarImagen = (img) => {
    imagenRef.current = img;
    if (!img) return;
    const canvas = canvasRef.current;
    // Escalar el canvas al tamaño real de la imagen para mantener proporción
    const maxW = Math.min(img.naturalWidth, 900);
    const escala = maxW / img.naturalWidth;
    canvas.width = maxW;
    canvas.height = Math.round(img.naturalHeight * escala);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };

  return (
    <div className="recortar">
      {/* Imagen oculta para acceder a naturalWidth/Height */}
      <img
        src={imagenUrl}
        alt=""
        style={{ display: 'none' }}
        onLoad={(e) => cargarImagen(e.currentTarget)}
      />

      <p className="recortar__instruccion">Dibujá un rectángulo sobre la zona que querés recortar</p>

      <canvas
        ref={canvasRef}
        className="recortar__canvas"
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      />

      <div className="recortar__acciones">
        <button
          type="button"
          className="btn btn--primario"
          onClick={confirmarRecorte}
          disabled={!rect || rect.w < 10 || rect.h < 10}
        >
          Confirmar recorte
        </button>
        <button type="button" className="btn btn--texto" onClick={onOmitir}>
          Sin recorte
        </button>
      </div>
    </div>
  );
}
