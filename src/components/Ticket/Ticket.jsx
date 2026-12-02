import './Ticket.css';

/**
 * Ticket imprimible. Solo se hace visible en impresión.
 * Muestra la imagen (recorte o imagen completa) y el texto editable.
 */
export default function Ticket({ imagenImpresion, textoEditable }) {
  if (!imagenImpresion && !textoEditable) return null;

  return (
    <div id="ticket-impresion" className="ticket">
      {imagenImpresion && (
        <img
          src={imagenImpresion}
          alt="Comprobante"
          className="ticket__imagen"
        />
      )}
      {textoEditable && (
        <pre className="ticket__texto">{textoEditable}</pre>
      )}
    </div>
  );
}
