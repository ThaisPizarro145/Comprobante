import { useEffect, useRef, useState } from 'react';
import UploadComprobante from '../../components/UploadComprobante/UploadComprobante';
import RecortarImagen from '../../components/RecortarImagen/RecortarImagen';
import Ticket from '../../components/Ticket/Ticket';
import { reconocerTexto } from '../../services/ocrService';
import { conectarImpresora, imprimirTexto, impresoryaConectada } from '../../services/bluetoothPrinter';
import './Inicio.css';

// Pasos del flujo
const PASO = {
  INICIO: 'INICIO',       // sin imagen
  RECORTAR: 'RECORTAR',   // eligiendo zona de recorte
  EDITAR: 'EDITAR',       // texto editable + imagen lista
};

const MENSAJE_CALIDAD_BAJA =
  'No se pudo leer correctamente la imagen. Intentá con una foto más clara.';

const MENSAJE_ERROR_MOTOR =
  'No se pudo iniciar el motor de OCR. Verificá tu conexión e intentá nuevamente.';

export default function Inicio() {
  const [imagenFile, setImagenFile] = useState(null);
  const [imagenUrl, setImagenUrl] = useState(null);         // URL de la imagen original
  const [imagenImpresion, setImagenImpresion] = useState(null); // dataURL del recorte (o imagen completa)
  const [paso, setPaso] = useState(PASO.INICIO);
  const [cargando, setCargando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [error, setError] = useState(null);
  const [textoEditable, setTextoEditable] = useState('');
  const [nombreImpresora, setNombreImpresora] = useState(null);
  const [estadoBT, setEstadoBT] = useState(''); // mensaje de estado BT

  const imagenUrlRef = useRef(null);
  imagenUrlRef.current = imagenUrl;

  useEffect(() => () => {
    if (imagenUrlRef.current) URL.revokeObjectURL(imagenUrlRef.current);
  }, []);

  // ── Selección de imagen ──────────────────────────────────────────────────
  const manejarSeleccion = (archivo) => {
    if (imagenUrl) URL.revokeObjectURL(imagenUrl);
    setImagenFile(archivo);
    setImagenUrl(URL.createObjectURL(archivo));
    setImagenImpresion(null);
    setTextoEditable('');
    setError(null);
    setPaso(PASO.RECORTAR);
  };

  const reiniciar = () => {
    if (imagenUrl) URL.revokeObjectURL(imagenUrl);
    setImagenFile(null);
    setImagenUrl(null);
    setImagenImpresion(null);
    setTextoEditable('');
    setError(null);
    setCargando(false);
    setProgreso(0);
    setPaso(PASO.INICIO);
  };

  // ── OCR ─────────────────────────────────────────────────────────────────
  const ejecutarOCR = async (fuente) => {
    setCargando(true);
    setError(null);
    setProgreso(0);
    try {
      const texto = await reconocerTexto(fuente, setProgreso);
      if (texto.trim().length < 5) {
        setError(MENSAJE_CALIDAD_BAJA);
        setCargando(false);
        return;
      }
      setTextoEditable(texto);
      setPaso(PASO.EDITAR);
    } catch (err) {
      console.error(err);
      setError(MENSAJE_ERROR_MOTOR);
    } finally {
      setCargando(false);
    }
  };

  // ── Recorte confirmado ───────────────────────────────────────────────────
  const manejarRecorte = (canvas) => {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setImagenImpresion(dataUrl);
    // Convertir canvas a Blob para pasarlo al OCR
    canvas.toBlob((blob) => ejecutarOCR(blob), 'image/jpeg', 0.92);
  };

  // ── Sin recorte: usar imagen completa ────────────────────────────────────
  const manejarOmitirRecorte = () => {
    setImagenImpresion(imagenUrl);
    ejecutarOCR(imagenFile);
  };

  const manejarImprimir = () => window.print();

  const manejarConectarBT = async () => {
    setEstadoBT('Conectando…');
    try {
      const nombre = await conectarImpresora();
      setNombreImpresora(nombre);
      setEstadoBT(`✓ Conectada: ${nombre}`);
    } catch (err) {
      setEstadoBT(`Error: ${err.message}`);
    }
  };

  const manejarImprimirBT = async () => {
    if (!textoEditable.trim()) return;
    setEstadoBT('Enviando…');
    try {
      await imprimirTexto(textoEditable);
      setEstadoBT('✓ Enviado a la impresora');
    } catch (err) {
      setEstadoBT(`Error: ${err.message}`);
    }
  };

  // ══════════════════════════════════════════════════════════════════════════

  if (paso === PASO.INICIO) {
    return (
      <div className="pagina-inicio">
        <div className="tarjeta no-imprimir">
          <header className="pagina-inicio__encabezado">
            <h1>LECTOR DE COMPROBANTES</h1>
          </header>
          <UploadComprobante onImagenSeleccionada={manejarSeleccion} disabled={false} />
        </div>
      </div>
    );
  }

  if (paso === PASO.RECORTAR) {
    return (
      <div className="pagina-inicio">
        <div className="tarjeta no-imprimir">
          <header className="pagina-inicio__encabezado">
            <h1>LECTOR DE COMPROBANTES</h1>
          </header>
          <RecortarImagen
            imagenUrl={imagenUrl}
            onRecorte={manejarRecorte}
            onOmitir={manejarOmitirRecorte}
          />
          <button type="button" className="btn btn--texto" onClick={reiniciar}>
            ← Cambiar imagen
          </button>
        </div>
      </div>
    );
  }

  // PASO.EDITAR
  return (
    <div className="pagina-inicio">
      <div className="tarjeta no-imprimir">
        <header className="pagina-inicio__encabezado">
          <h1>LECTOR DE COMPROBANTES</h1>
        </header>

        {cargando ? (
          <div className="pagina-inicio__cargando">
            <div className="spinner" />
            <p>Leyendo imagen… {progreso}%</p>
          </div>
        ) : error ? (
          <div className="pagina-inicio__error" role="alert">
            <p>{error}</p>
            <button type="button" className="btn btn--texto" onClick={reiniciar}>
              Intentar de nuevo
            </button>
          </div>
        ) : (
          <>
            {imagenImpresion && (
              <img
                src={imagenImpresion}
                alt="Vista previa"
                className="pagina-inicio__preview"
              />
            )}

            <label className="pagina-inicio__label" htmlFor="texto-ocr">
              Texto detectado — editalo si algo salió mal
            </label>
            <textarea
              id="texto-ocr"
              className="pagina-inicio__textarea"
              value={textoEditable}
              onChange={(e) => setTextoEditable(e.target.value)}
              rows={10}
              spellCheck={false}
            />

            <div className="pagina-inicio__acciones">
              <button type="button" className="btn btn--primario" onClick={manejarImprimir}>
                IMPRIMIR
              </button>
              <button type="button" className="btn btn--secundario" onClick={reiniciar}>
                NUEVA IMAGEN
              </button>
            </div>

            <div className="pagina-inicio__bt">
              <div className="pagina-inicio__bt-botones">
                <button
                  type="button"
                  className="btn btn--bt"
                  onClick={manejarConectarBT}
                >
                  {impresoryaConectada() ? '🖨 Reconectar BT' : '🔵 Conectar impresora BT'}
                </button>
                <button
                  type="button"
                  className="btn btn--bt btn--bt-imprimir"
                  onClick={manejarImprimirBT}
                  disabled={!impresoryaConectada() || !textoEditable.trim()}
                >
                  Enviar a impresora
                </button>
              </div>
              {estadoBT ? <p className="pagina-inicio__bt-estado">{estadoBT}</p> : null}
            </div>
          </>
        )}
      </div>

      <Ticket imagenImpresion={imagenImpresion} textoEditable={textoEditable} />
    </div>
  );
}
