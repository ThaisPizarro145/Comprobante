/**
 * Servicio de impresión Bluetooth para impresoras térmicas ESC/POS
 * (ej. RP58BT, 58mm de papel).
 *
 * Usa Web Bluetooth API (disponible en Chrome Android con HTTPS).
 * El perfil que usa la RP58BT es SPP sobre BLE, expuesto como
 * un servicio GATT genérico. Los UUIDs más comunes para impresoras
 * térmicas BLE/SPP están listados abajo; se prueba con cada uno.
 */

// UUIDs conocidos de impresoras térmicas BLE (SPP o genérico)
const PRINTER_SERVICE_UUIDS = [
  '000018f0-0000-1000-8000-00805f9b34fb', // SPP genérico BLE (RP58BT y similares)
  '00001101-0000-1000-8000-00805f9b34fb', // Serial Port Profile clásico
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2', // común en impresoras chinas BLE
  '49535343-fe7d-4ae5-8fa9-9fafd205e455', // Microchip SPP BLE
];

const PRINTER_CHAR_UUIDS = [
  '00002af1-0000-1000-8000-00805f9b34fb',
  'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
  '49535343-8841-43f4-a8d4-ecbe34729bb3',
  '49535343-aca3-481c-91ec-d85e28a60318',
];

// ── Comandos ESC/POS ──────────────────────────────────────────────────────

const ESC = 0x1b;
const GS  = 0x1d;

const CMD_INIT        = [ESC, 0x40];                      // inicializar
const CMD_ALIGN_LEFT  = [ESC, 0x61, 0x00];
const CMD_FEED_CUT    = [GS, 0x56, 0x41, 0x10];          // avanzar y cortar

function textToBytes(texto) {
  // Codificación Latin-1 (CP437/CP850) básica — suficiente para español
  const bytes = [];
  for (const ch of texto) {
    const code = ch.charCodeAt(0);
    bytes.push(code <= 0xff ? code : 0x3f); // '?' para caracteres no soportados
  }
  return bytes;
}

function buildTicket(texto) {
  const lineas = texto.split('\n');
  const bytes = [
    ...CMD_INIT,
    ...CMD_ALIGN_LEFT,
  ];

  for (const linea of lineas) {
    bytes.push(...textToBytes(linea), 0x0a); // \n
  }

  bytes.push(0x0a, 0x0a, 0x0a); // espacio al final
  bytes.push(...CMD_FEED_CUT);
  return new Uint8Array(bytes);
}

// ── Conexión y escritura ──────────────────────────────────────────────────

let dispositivoGuardado = null;
let caracteristicaGuardada = null;

async function obtenerCaracteristica(dispositivo) {
  const server = await dispositivo.gatt.connect();

  for (const serviceUUID of PRINTER_SERVICE_UUIDS) {
    try {
      const service = await server.getPrimaryService(serviceUUID);
      for (const charUUID of PRINTER_CHAR_UUIDS) {
        try {
          const char = await service.getCharacteristic(charUUID);
          return char;
        } catch {
          // siguiente característica
        }
      }
      // Si encontró el servicio pero no la característica conocida,
      // intenta con la primera característica escribible disponible
      const chars = await service.getCharacteristics();
      for (const char of chars) {
        if (char.properties.write || char.properties.writeWithoutResponse) {
          return char;
        }
      }
    } catch {
      // siguiente servicio
    }
  }
  throw new Error('No se encontró una característica de escritura en la impresora.');
}

/**
 * Conecta a la impresora por Bluetooth (muestra el selector nativo del SO).
 * Reutiliza la conexión si ya está activa.
 *
 * @returns {Promise<string>} nombre del dispositivo conectado
 */
export async function conectarImpresora() {
  if (
    dispositivoGuardado?.gatt?.connected &&
    caracteristicaGuardada
  ) {
    return dispositivoGuardado.name ?? 'Impresora';
  }

  if (!navigator.bluetooth) {
    throw new Error('Tu navegador no soporta Web Bluetooth. Usá Chrome en Android.');
  }

  const dispositivo = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: PRINTER_SERVICE_UUIDS,
  });

  const caracteristica = await obtenerCaracteristica(dispositivo);

  dispositivoGuardado = dispositivo;
  caracteristicaGuardada = caracteristica;

  dispositivo.addEventListener('gattserverdisconnected', () => {
    dispositivoGuardado = null;
    caracteristicaGuardada = null;
  });

  return dispositivo.name ?? 'Impresora';
}

/**
 * Envía el texto a la impresora en chunks (el MTU BLE suele ser 20-512 bytes).
 *
 * @param {string} texto
 */
export async function imprimirTexto(texto) {
  if (!dispositivoGuardado?.gatt?.connected || !caracteristicaGuardada) {
    throw new Error('No hay impresora conectada. Conectá primero.');
  }

  const datos = buildTicket(texto);
  const CHUNK = 200; // tamaño seguro para MTU BLE

  for (let i = 0; i < datos.length; i += CHUNK) {
    const trozo = datos.slice(i, i + CHUNK);
    if (caracteristicaGuardada.properties.writeWithoutResponse) {
      await caracteristicaGuardada.writeValueWithoutResponse(trozo);
    } else {
      await caracteristicaGuardada.writeValue(trozo);
    }
  }
}

export function impresoryaConectada() {
  return Boolean(dispositivoGuardado?.gatt?.connected && caracteristicaGuardada);
}
