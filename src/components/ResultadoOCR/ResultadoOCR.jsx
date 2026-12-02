import { useState } from 'react';
import { TIPO_COMPROBANTE } from '../../utils/clasificarComprobante';
import './ResultadoOCR.css';

const ETIQUETAS_DATOS = [
  ['monto', 'Monto'],
  ['fecha', 'Fecha'],
  ['hora', 'Hora'],
  ['numeroOperacion', 'N° Operación'],
  ['codigoSeguridad', 'Código de seguridad'],
  ['bancoPlataforma', 'Banco / Plataforma'],
];

export default function ResultadoOCR({ cargando, progreso, error, resultado }) {
  const [copiado, setCopiado] = useState(false);
  const [mostrarDatos, setMostrarDatos] = useState(false);

  const copiarTexto = () => {
    navigator.clipboard.writeText(resultado.textoOCR).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  };

  if (cargando) {
    return (
      <div className="resultado-ocr resultado-ocr--cargando">
        <div className="spinner" aria-hidden="true" />
        <p>Analizando comprobante… {progreso}%</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="resultado-ocr resultado-ocr--error" role="alert">
        <p>{error}</p>
      </div>
    );
  }

  if (!resultado) {
    return null;
  }

  const { tipo, datos, textoOCR } = resultado;
  const esDesconocido = tipo === TIPO_COMPROBANTE.DESCONOCIDO;

  return (
    <div className="resultado-ocr">
      {/* ── Texto crudo: resultado principal ── */}
      <div className="resultado-ocr__texto-header">
        <span className="resultado-ocr__texto-label">Texto detectado</span>
        <button
          type="button"
          className="btn btn--texto resultado-ocr__btn-copiar"
          onClick={copiarTexto}
        >
          {copiado ? '✓ Copiado' : 'Copiar'}
        </button>
      </div>
      <pre className="resultado-ocr__texto-crudo resultado-ocr__texto-crudo--principal">{textoOCR}</pre>

      {/* ── Datos estructurados: detalle opcional ── */}
      <button
        type="button"
        className="btn btn--texto"
        onClick={() => setMostrarDatos((v) => !v)}
      >
        {mostrarDatos ? '▲ Ocultar datos extraídos' : '▼ Ver datos extraídos'}
      </button>

      {mostrarDatos && (
        <>
          {esDesconocido && (
            <p className="resultado-ocr__aviso" role="alert">
              No se pudo identificar el tipo de comprobante.
            </p>
          )}

          <div className={`resultado-ocr__tipo resultado-ocr__tipo--${esDesconocido ? 'desconocido' : 'ok'}`}>
            <span className="resultado-ocr__tipo-etiqueta">Tipo de comprobante</span>
            <span className="resultado-ocr__tipo-valor">{tipo}</span>
          </div>

          <dl className="resultado-ocr__datos">
            {ETIQUETAS_DATOS.map(([clave, etiqueta]) => (
              <div className="resultado-ocr__dato" key={clave}>
                <dt>{etiqueta}</dt>
                <dd className={datos[clave] === 'NO DETECTADO' ? 'resultado-ocr__no-detectado' : ''}>
                  {datos[clave]}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </div>
  );
}
