require('dotenv').config();

const { query, pool } = require('../config/db');

const items = [
  'cerradura de gancho para puerta corrediza de aluminio',
  'Cerradura phillips 510, para puerta de aluminio izquierda',
  'Perillas para cuarto con llave',
  'Cemento blanco de 25 kg',
  'Galones de resina azul, sellador Fester',
  'Redimix por cubeta',
  'Seguetas',
  'Abrazaderas Omega 1/2"',
  'Abrazaderas una 1 1/2"',
  'Abrazaderas una 1/2"',
  'Apagadores sencillos',
  'Cable 10 AWG negro',
  'Cable 12 AWG blanco',
  'Cable 12 AWG negro',
  'Cable 12 AWG verde',
  'Caja Condulet Fs de 3 orificios 1/2"',
  'Canaleta 1" x 1/2" adhesiva',
  'Cinta aislante',
  'Cinta SCOTCH vulcanizada',
  'Clavijas NEMA 6-50R 250V 50A',
  'Conectores conduit 1/2"',
  'Coples conduit 1/2"',
  'Coples conduit 3/4"',
  'Coples roscados 3/4"',
  'Lamparas 200UFOLEDL65MVN 34X34X16',
  'Lamparas cuadradas sobreponer (Sobreponer) 18PTLLEDC65MVB',
  'Lamparas empotradas 18YDLED430MV65B BUCARAMANGA VIII',
  'Lamparas Tecnolite empotrar 12YDLED430MV65B BUCARAMANGA VII',
  'Placas apagador sencillo',
  'Placas contacto duplex',
  'Receptaculo NEMA 6-50R con tapa',
  'Tapa reforzada NEMA 6-50R',
  'Tapas de una ventana con chasis',
  'Tapas ciega con chasis',
  'Tapas receptaculo duplex',
  'Tapas receptaculo duplex metalica',
  'Termomagnetico 20A',
  'Termomagnetico 30A',
  'Termomagnetico 40A',
  'Tubo conduit 1/2',
  'Cinchos Volteck',
  'Niveladores 3/4"',
  'Remaches aluminio 1/8 x 1/2',
  'Remaches aluminio 1/8 x 1/4',
  'Remaches aluminio 3/16 x 5/8',
  'Percheros',
  'Pija negra #14 x 2-1/2"',
  'Pija negra #14 x 4"',
  'Pija multiusos #8 1"1/4"',
  'Pija cabeza de cruz, punta de broca #8, 1/2"',
  'Taquete muro hueco fischer #6 x 52mm. Ferreteria',
  'Tornillo hexagonal 5/16" x 1 1/2" con tuerca y rondana de seguridad.',
  'Tornillo hexagonal 5/16" x 2 1/2" con tuerca y rondana de seguridad',
  'Tornillo hexagonal 5/16" x 2" con tuerca y rondana de seguridad.',
  'Tornillo hexagonal con taquete para topes (diametro:10mm, largo: 5" cabeza hexagonal: 17mm.',
  'Broca metal 1/2"',
  'Broca metal 3/8"',
  'Broca metal 5/16"',
  'Broca concreto 5/8"',
  'Discos de corte estandar 4.5"',
  'Juego de 3 adaptadores para dados Truper Cod: 10752',
  'juego de 5 brocas de concreto multimaterial de carburo de tungsteno truper codigo:102820.',
  'Llaves torx',
  'Navajas cutter Truper',
  'Estopa',
  'Trapo industrial',
  'Carpeta 1"',
  'Carpeta 2"',
  'Hojas blancas',
  'Lapiceros azules',
  'Marcatextos',
  'Plumones negros',
  'Porta papeles',
  'Protectores hojas',
  'Tinta color para impresora Brother MCY (BT-5001)',
  'Tinta Negra para impresora Brother BK (BT-D60)',
  'Body ceal color amarillo trafico Pintura galon',
  'Brochas 2"',
  'Brochas 4"',
  'Cinta Scotch Blue',
  'Cubeta de pintura amarilla trafico esmalte estirenado',
  'Cubeta de pintura gris granito (Gris Fuerte) para la parte exterior en rampas',
  'Pintura limoncillo',
  'Cubeta pinturas gris aulada para estandarizado de paredes',
  'Pintura blanca',
  'Alcohol Isopropilico',
  'WD-40',
  'Aire Comprimido',
  'Cadena 3/16" de acero',
  'Boton pulsador NA, Schneider',
  'Boton pulsador NC, Schneider',
  'Contactor trifasico 3 polos, (127v, 25Amp) Con contacto auxciliar Siemens',
  'Baterias AAA',
  'Baterias para controles de plumas de acceso - CR2032 - Lithium Cel, 3V',
  'Espatulas de 2"',
  'Espatula de 4"',
  'Espatula de 10"',
  'Charola para redimix',
  'Googles de seguridad',
  'Impermeable amarillo 2 piezas',
  'Rodillos con felpas de microfibras, Antigoteo para todo tipo de pintura de 9 x 3/8"',
  'Rodillos con felpa para pintura de aceite 4 x 3/8"',
  'GooGone',
  'Proktive MP10X',
  'Electrodo 6010 y 6011, 3/32',
  'Electrodo 7018 en 3/32',
  'Cepillo de alambre con mango #51 byp',
  'Bulto de asfalto en frio',
  'Volteck GCU-12B, 20 Grapas curvas para cable coaxial, Blancas',
  'Faja mediana para trabajos pesados'
];

async function upsertItem(index, nombre) {
  const codigo = `MTTO-LST-${String(index + 1).padStart(3, '0')}`;

  const sql = `
    INSERT INTO productos (
      codigo,
      nombre,
      categoria,
      area,
      unidad,
      ubicacion,
      stock_actual,
      stock_minimo,
      imagen_url
    )
    VALUES ($1, $2, 'Consumible', 'MTTO', 'pz', 'Almacen de MTTO', 0, 0, NULL)
    ON CONFLICT (codigo)
    DO UPDATE SET
      nombre = EXCLUDED.nombre,
      categoria = EXCLUDED.categoria,
      area = EXCLUDED.area,
      unidad = EXCLUDED.unidad,
      ubicacion = EXCLUDED.ubicacion,
      stock_actual = EXCLUDED.stock_actual,
      stock_minimo = EXCLUDED.stock_minimo,
      updated_at = NOW()
    RETURNING id, codigo, nombre
  `;

  const { rows } = await query(sql, [codigo, nombre]);
  return rows[0];
}

async function main() {
  try {
    const normalized = items.map((item) => item.trim()).filter(Boolean);

    for (let i = 0; i < normalized.length; i += 1) {
      const saved = await upsertItem(i, normalized[i]);
      console.log(`OK ${saved.codigo} -> ${saved.nombre}`);
    }

    console.log(`Carga completada. Total items: ${normalized.length}`);
  } catch (error) {
    console.error('Error en carga masiva MTTO');
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
