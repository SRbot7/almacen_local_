const API_BASE = '/api';

const AREA_UBICACIONES = {
  MTTO: ['Almacen de MTTO', 'Taller (Oficina)'],
  LIMPIEZA: ['Bodega Recepcion', 'Bodega Operativa'],
  ALMACEN: ['Bodega General'],
  OPERACIONES: ['Area Operativa'],
  SEGURIDAD: ['Cuarto de Seguridad']
};

const productForm = document.getElementById('productForm');
const movementForm = document.getElementById('movementForm');
const ocrForm = document.getElementById('ocrForm');
const ocrResult = document.getElementById('ocrResult');
const invoiceForm = document.getElementById('invoiceForm');
const invoiceResult = document.getElementById('invoiceResult');
const productsBody = document.getElementById('productsBody');
const movementsBody = document.getElementById('movementsBody');
const productSearchSelect = document.getElementById('productSearchSelect');
const productSearchCard = document.getElementById('productSearchCard');
const productFilterText = document.getElementById('productFilterText');
const productFilterArea = document.getElementById('productFilterArea');
const productFilterCategory = document.getElementById('productFilterCategory');
const productFilterStock = document.getElementById('productFilterStock');
const reqMttoBody = document.getElementById('reqMttoBody');
const reqLimpiezaBody = document.getElementById('reqLimpiezaBody');
const reqCoverageFactorInput = document.getElementById('reqCoverageFactor');
const reqRefreshBtn = document.getElementById('reqRefreshBtn');
const reqPrintBtn = document.getElementById('reqPrintBtn');
const reqPdfBtn = document.getElementById('reqPdfBtn');
const reqWhatsappBtn = document.getElementById('reqWhatsappBtn');
const reqSummary = document.getElementById('reqSummary');
const areaSelect = document.getElementById('areaSelect');
const categoriaSelect = document.getElementById('categoriaSelect');
const ubicacionSelect = document.getElementById('ubicacionSelect');
const codigoInput = document.getElementById('codigoInput');
const suggestCodeBtn = document.getElementById('suggestCodeBtn');
const movementTabButtons = Array.from(document.querySelectorAll('#movementTabHeader .tab-btn'));
const movementTabPanels = Array.from(document.querySelectorAll('#movimientoPanel, #facturaPanel'));
const productTabButtons = Array.from(document.querySelectorAll('#productsTabHeader .product-tab-btn'));
const productPanels = Array.from(document.querySelectorAll('.product-panel'));
const editProductIdInput = document.getElementById('editProductId');
const productSubmitBtn = document.getElementById('productSubmitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const productoIdSelect = document.getElementById('productoId');
const tipoSelect = document.getElementById('tipo');
const cantidadWrap = document.getElementById('cantidadWrap');
const stockNuevoWrap = document.getElementById('stockNuevoWrap');
const toast = document.getElementById('toast');
let currentProducts = [];
let lastRequisition = { factor: 2, MTTO: [], LIMPIEZA: [] };
const REQ_MIN_SOLICITAR_VISIBLE = 1;

async function suggestProductCode(force = false) {
  if (editProductIdInput.value) {
    return;
  }

  const area = String(areaSelect.value || '').trim();
  const categoria = String(categoriaSelect.value || '').trim();
  if (!area || !categoria) {
    return;
  }

  if (!force && String(codigoInput.value || '').trim()) {
    return;
  }

  try {
    const data = await request(
      `${API_BASE}/productos/sugerir-codigo?area=${encodeURIComponent(area)}&categoria=${encodeURIComponent(categoria)}`
    );
    if (data && data.codigo) {
      codigoInput.value = data.codigo;
    }
  } catch (error) {
    if (force) {
      showToast(error.message);
    }
  }
}

function switchTab(tabId) {
  for (const panel of movementTabPanels) {
    panel.classList.toggle('hidden', panel.id !== tabId);
  }

  for (const button of movementTabButtons) {
    button.classList.toggle('active', button.dataset.tab === tabId);
  }
}

function switchProductTab(tabId) {
  for (const panel of productPanels) {
    panel.classList.toggle('hidden', panel.id !== tabId);
  }

  for (const button of productTabButtons) {
    button.classList.toggle('active', button.dataset.productTab === tabId);
  }
}

function parseInvoiceLines(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items = [];
  const invalidLines = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const parts = line.split('|').map((part) => part.trim());
    if (parts.length < 2) {
      invalidLines.push({ linea: i + 1, valor: line, reason: 'sin_separador' });
      continue;
    }

    const token = parts[0];
    const cantidad = Number(parts[1]);
    if (!token || !(cantidad > 0)) {
      invalidLines.push({ linea: i + 1, valor: line, reason: 'cantidad_invalida' });
      continue;
    }

    items.push({ query: token, cantidad });
  }

  return { items, invalidLines };
}

function renderInvoiceResult(result, invalidLines) {
  const inval = invalidLines || [];
  const rejected = result.rechazados || [];
  const applied = result.aplicados || [];

  invoiceResult.classList.remove('hidden');
  invoiceResult.innerHTML = `
    <strong>Factura ${result.referencia || '-'} aplicada.</strong><br />
    Total lineas: ${result.totalRecibidos} | Aplicados: ${result.totalAplicados} | Rechazados API: ${result.totalRechazados} | Rechazados formato: ${inval.length}
  `;

  if (applied.length) {
    const appliedList = document.createElement('ul');
    appliedList.className = 'result-list';
    for (const item of applied) {
      const li = document.createElement('li');
      li.textContent = `OK L${item.linea} -> ${item.codigo} ${item.nombre} (+${item.cantidad})`;
      appliedList.appendChild(li);
    }
    invoiceResult.appendChild(appliedList);
  }

  const allRejected = [
    ...rejected.map((r) => `API L${r.linea} ${r.token || ''} (${r.reason})`),
    ...inval.map((r) => `FORMATO L${r.linea} ${r.valor} (${r.reason})`)
  ];

  if (allRejected.length) {
    const rejectedTitle = document.createElement('div');
    rejectedTitle.className = 'result-warn';
    rejectedTitle.textContent = 'Revisa estas lineas:';
    invoiceResult.appendChild(rejectedTitle);

    const rejectedList = document.createElement('ul');
    rejectedList.className = 'result-list';
    for (const text of allRejected) {
      const li = document.createElement('li');
      li.textContent = text;
      rejectedList.appendChild(li);
    }
    invoiceResult.appendChild(rejectedList);
  }
}

function renderOCRResult(result) {
  ocrResult.classList.remove('hidden');

  const lines = Array.isArray(result.lineas) ? result.lineas : [];
  const ok = lines.filter((line) => line.matchStatus === 'ok');
  const nonOk = lines.filter((line) => line.matchStatus !== 'ok');

  ocrResult.innerHTML = `
    <strong>OCR detecto ${result.totalLineasOCR || 0} lineas.</strong><br />
    Coincidencias directas: ${ok.length} | Revisar: ${nonOk.length}
  `;

  const preview = document.createElement('div');
  preview.className = 'result-preview';
  preview.textContent = `Texto OCR (preview): ${String(result.textoPreview || '').slice(0, 400)}...`;
  ocrResult.appendChild(preview);

  const previewList = document.createElement('ul');
  previewList.className = 'result-list';
  for (const line of lines.slice(0, 15)) {
    const token = line.sugerenciaCodigo || line.descripcionOCR;
    const li = document.createElement('li');
    li.textContent = `L${line.lineaOCR || '-'} ${token} | ${line.cantidad} (${line.matchStatus})`;
    previewList.appendChild(li);
  }
  ocrResult.appendChild(previewList);
}

function fillInvoiceLinesFromOCR(result) {
  const lines = Array.isArray(result.lineas) ? result.lineas : [];
  const textLines = lines.map((line) => {
    const token = line.sugerenciaCodigo || line.descripcionOCR;
    const cantidad = line.cantidad || 1;
    return `${token}|${cantidad}`;
  });

  if (!textLines.length) {
    return;
  }

  invoiceForm.elements.lineas.value = textLines.join('\n');
}

function syncUbicacionesByArea() {
  const area = areaSelect.value;
  const ubicaciones = AREA_UBICACIONES[area] || [];

  ubicacionSelect.innerHTML = '';

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = area ? 'Selecciona ubicacion' : 'Selecciona area primero';
  ubicacionSelect.appendChild(placeholder);

  for (const ubicacion of ubicaciones) {
    const option = document.createElement('option');
    option.value = ubicacion;
    option.textContent = ubicacion;
    ubicacionSelect.appendChild(option);
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 2200);
}

async function request(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.message || 'Error de API');
  }
  return data.data;
}

function renderProductsTable(items) {
  productsBody.innerHTML = '';

  for (const item of items) {
    const lowStockClass = Number(item.stock_actual) <= Number(item.stock_minimo) ? 'low-stock' : '';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.id}</td>
      <td>${item.codigo}</td>
      <td>${item.nombre}</td>
      <td class="${lowStockClass}">${item.stock_actual}</td>
      <td>${item.stock_minimo}</td>
      <td>${item.imagen_url ? '<a href="' + item.imagen_url + '" target="_blank">ver</a>' : '-'}</td>
      <td>
        <div class="table-actions">
          <button type="button" class="btn-secondary btn-small edit-btn" data-id="${item.id}">Modificar</button>
          <button type="button" class="btn-danger btn-small delete-btn" data-id="${item.id}">Eliminar</button>
        </div>
      </td>
    `;
    productsBody.appendChild(tr);
  }
}

function getFilteredProducts() {
  const q = String(productFilterText.value || '').trim().toLowerCase();
  const area = String(productFilterArea.value || '').trim();
  const category = String(productFilterCategory.value || '').trim();
  const stockMode = String(productFilterStock.value || '').trim();

  return currentProducts.filter((item) => {
    if (q) {
      const hay = `${item.codigo} ${item.nombre}`.toLowerCase().includes(q);
      if (!hay) {
        return false;
      }
    }

    if (area && item.area !== area) {
      return false;
    }

    if (category && item.categoria !== category) {
      return false;
    }

    const stockActual = Number(item.stock_actual || 0);
    const stockMinimo = Number(item.stock_minimo || 0);

    if (stockMode === 'bajo' && !(stockActual <= stockMinimo)) {
      return false;
    }
    if (stockMode === 'sin' && !(stockActual <= 0)) {
      return false;
    }

    return true;
  });
}

function applyProductFilters() {
  renderProductsTable(getFilteredProducts());
}

function renderProductSearchDetail() {
  const selectedId = Number(productSearchSelect.value || 0);
  if (!selectedId) {
    productSearchCard.classList.add('hidden');
    productSearchCard.innerHTML = '';
    return;
  }

  const item = currentProducts.find((p) => Number(p.id) === selectedId);
  if (!item) {
    productSearchCard.classList.add('hidden');
    productSearchCard.innerHTML = '';
    return;
  }

  const stockActual = Number(item.stock_actual || 0);
  const stockMinimo = Number(item.stock_minimo || 0);
  const stockDeseado = Number(item.stock_deseado || 0);
  const disponible = stockActual > 0;
  const objetivo = stockDeseado > 0 ? stockDeseado : stockMinimo;
  const faltante = Math.max(objetivo - stockActual, 0);

  productSearchCard.classList.remove('hidden');
  productSearchCard.innerHTML = `
    <strong>${item.codigo} - ${item.nombre}</strong><br />
    Estado: ${disponible ? 'Hay en existencia' : 'No hay en existencia'}<br />
    Area: ${item.area || '-'} | Categoria: ${item.categoria || '-'} | Unidad: ${item.unidad || '-'}<br />
    Ubicacion: ${item.ubicacion || '-'}<br />
    Stock actual: ${stockActual} | Stock minimo: ${stockMinimo} | Stock deseado: ${stockDeseado} | Faltante sugerido: ${faltante}
  `;
}

function renderRequisitionTable(tbody, areaCode) {
  const factorRaw = Number(reqCoverageFactorInput.value || 2);
  const factor = Number.isFinite(factorRaw) && factorRaw >= 1 ? factorRaw : 2;
  reqCoverageFactorInput.value = String(factor);

  const rows = currentProducts
    .filter((item) => item.area === areaCode)
    .filter((item) => Number(item.stock_minimo || 0) > 0)
    .map((item) => {
      const actual = Number(item.stock_actual || 0);
      const minimo = Number(item.stock_minimo || 0);
      const deseado = Number(item.stock_deseado || 0);
      const objetivo = deseado > 0 ? deseado : minimo * factor;
      const solicitar = Math.max(objetivo - actual, 0);
      return {
        codigo: item.codigo,
        nombre: item.nombre,
        actual,
        minimo,
        deseado,
        objetivo,
        solicitar
      };
    })
    .filter((item) => item.actual <= item.minimo)
    .filter((item) => item.solicitar > REQ_MIN_SOLICITAR_VISIBLE)
    .sort((a, b) => String(a.codigo).localeCompare(String(b.codigo)));

  if (areaCode === 'MTTO') {
    lastRequisition.MTTO = rows;
  }
  if (areaCode === 'LIMPIEZA') {
    lastRequisition.LIMPIEZA = rows;
  }
  lastRequisition.factor = factor;

  tbody.innerHTML = '';

  if (!rows.length) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="6">Sin faltantes para requisicion.</td>';
    tbody.appendChild(tr);
    return;
  }

  for (const item of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.codigo}</td>
      <td>${item.nombre}</td>
      <td>${item.actual}</td>
      <td>${item.minimo}</td>
      <td>${item.objetivo.toFixed(2)}</td>
      <td>${item.solicitar.toFixed(2)}</td>
    `;
    tbody.appendChild(tr);
  }
}

function renderRequisitionSummary() {
  const totalMtto = lastRequisition.MTTO.reduce((acc, item) => acc + item.solicitar, 0);
  const totalLimpieza = lastRequisition.LIMPIEZA.reduce((acc, item) => acc + item.solicitar, 0);
  const countMtto = lastRequisition.MTTO.length;
  const countLimpieza = lastRequisition.LIMPIEZA.length;

  reqSummary.classList.remove('hidden');
  reqSummary.innerHTML = `
    Factor aplicado: x${lastRequisition.factor.toFixed(2)}<br />
    MTTO: ${countMtto} productos | Total a solicitar: ${totalMtto.toFixed(2)}<br />
    LIMPIEZA: ${countLimpieza} productos | Total a solicitar: ${totalLimpieza.toFixed(2)}
  `;
}

function renderRequisitionLists() {
  renderRequisitionTable(reqMttoBody, 'MTTO');
  renderRequisitionTable(reqLimpiezaBody, 'LIMPIEZA');
  renderRequisitionSummary();
}

function buildRequisitionText() {
  const now = new Date().toLocaleString();
  const lines = [];
  lines.push(`Requisicion de materiales (${now})`);
  lines.push(`Factor de cobertura (si no hay stock deseado): x${lastRequisition.factor.toFixed(2)}`);
  lines.push('');
  lines.push('MTTO');
  if (!lastRequisition.MTTO.length) {
    lines.push('- Sin pendientes');
  }
  for (const item of lastRequisition.MTTO) {
    lines.push(`- ${item.codigo} | ${item.nombre} | pedir ${item.solicitar.toFixed(2)} (act ${item.actual}, min ${item.minimo})`);
  }
  lines.push('');
  lines.push('LIMPIEZA');
  if (!lastRequisition.LIMPIEZA.length) {
    lines.push('- Sin pendientes');
  }
  for (const item of lastRequisition.LIMPIEZA) {
    lines.push(`- ${item.codigo} | ${item.nombre} | pedir ${item.solicitar.toFixed(2)} (act ${item.actual}, min ${item.minimo})`);
  }
  return lines.join('\n');
}

function buildRequisitionTableHtml(title, rows) {
  if (!rows.length) {
    return `<h3>${title}</h3><p>Sin pendientes.</p>`;
  }

  const body = rows
    .map(
      (item) =>
        `<tr><td>${item.codigo}</td><td>${item.nombre}</td><td>${item.actual}</td><td>${item.minimo}</td><td>${item.objetivo.toFixed(2)}</td><td>${item.solicitar.toFixed(2)}</td></tr>`
    )
    .join('');

  return `
    <h3>${title}</h3>
    <table>
      <thead>
        <tr>
          <th>Codigo</th>
          <th>Producto</th>
          <th>Actual</th>
          <th>Min</th>
          <th>Objetivo</th>
          <th>Solicitar</th>
        </tr>
      </thead>
      <tbody>${body}</tbody>
    </table>
  `;
}

function openRequisitionReportWindow() {
  const reportWindow = window.open('', '_blank');
  if (!reportWindow) {
    showToast('El navegador bloqueo la ventana de reporte');
    return null;
  }

  const generatedAt = new Date().toLocaleString();
  reportWindow.document.write(`
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Requisicion</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 24px; color: #111; }
          h1 { margin: 0 0 8px; }
          h3 { margin-top: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #ddd; padding: 6px; text-align: left; font-size: 12px; }
          th { background: #f1f5f9; }
          .meta { margin-top: 6px; color: #334155; font-size: 13px; }
        </style>
      </head>
      <body>
        <h1>Requisicion de materiales</h1>
        <div class="meta">Generado: ${generatedAt}</div>
        <div class="meta">Factor de cobertura: x${lastRequisition.factor.toFixed(2)}</div>
        ${buildRequisitionTableHtml('MTTO', lastRequisition.MTTO)}
        ${buildRequisitionTableHtml('LIMPIEZA', lastRequisition.LIMPIEZA)}
      </body>
    </html>
  `);
  reportWindow.document.close();
  return reportWindow;
}

function renderProducts(items) {
  currentProducts = items;
  productoIdSelect.innerHTML = '';
  productSearchSelect.innerHTML = '<option value="">Selecciona un producto</option>';

  for (const item of items) {
    const opt = document.createElement('option');
    opt.value = item.id;
    opt.textContent = `${item.codigo} - ${item.nombre}`;
    productoIdSelect.appendChild(opt);

    const searchOpt = document.createElement('option');
    searchOpt.value = item.id;
    searchOpt.textContent = `${item.codigo} - ${item.nombre}`;
    productSearchSelect.appendChild(searchOpt);
  }

  applyProductFilters();
  renderProductSearchDetail();
  renderRequisitionLists();
}

function setEditMode(product) {
  if (!product) {
    editProductIdInput.value = '';
    productSubmitBtn.textContent = 'Guardar producto';
    cancelEditBtn.classList.add('hidden');
    return;
  }

  editProductIdInput.value = String(product.id);
  productSubmitBtn.textContent = 'Actualizar producto';
  cancelEditBtn.classList.remove('hidden');
}

function fillProductForm(product) {
  productForm.elements.codigo.value = product.codigo || '';
  productForm.elements.nombre.value = product.nombre || '';
  productForm.elements.categoria.value = product.categoria || '';
  productForm.elements.area.value = product.area || '';
  syncUbicacionesByArea();
  productForm.elements.ubicacion.value = product.ubicacion || '';
  productForm.elements.unidad.value = product.unidad || '';
  productForm.elements.stockActual.value = Number(product.stock_actual || 0);
  productForm.elements.stockMinimo.value = Number(product.stock_minimo || 0);
  productForm.elements.stockDeseado.value = Number(product.stock_deseado || 0);
}

function resetProductFormToCreateMode() {
  productForm.reset();
  setEditMode(null);
  syncUbicacionesByArea();
}

function renderMovements(items) {
  movementsBody.innerHTML = '';
  for (const item of items) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${new Date(item.created_at).toLocaleString()}</td>
      <td>${item.producto_codigo} - ${item.producto_nombre}</td>
      <td><span class="chip">${item.tipo}</span></td>
      <td>${item.cantidad}</td>
      <td>${item.stock_anterior}</td>
      <td>${item.stock_nuevo}</td>
    `;
    movementsBody.appendChild(tr);
  }
}

async function refreshData() {
  const [products, movements] = await Promise.all([
    request(`${API_BASE}/productos`),
    request(`${API_BASE}/movimientos`)
  ]);
  renderProducts(products);
  renderMovements(movements);
}

productForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const editId = editProductIdInput.value;
    const formData = new FormData(productForm);
    await request(editId ? `${API_BASE}/productos/${editId}` : `${API_BASE}/productos`, {
      method: editId ? 'PUT' : 'POST',
      body: formData
    });
    resetProductFormToCreateMode();
    showToast(editId ? 'Producto actualizado' : 'Producto guardado');
    await refreshData();
  } catch (error) {
    showToast(error.message);
  }
});

productsBody.addEventListener('click', async (event) => {
  const editButton = event.target.closest('.edit-btn');
  if (editButton) {
    const productId = Number(editButton.dataset.id);
    const product = currentProducts.find((item) => Number(item.id) === productId);
    if (!product) {
      showToast('Producto no encontrado');
      return;
    }

    fillProductForm(product);
    setEditMode(product);
    showToast('Modo edicion activado');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const deleteButton = event.target.closest('.delete-btn');
  if (!deleteButton) {
    return;
  }

  const productId = Number(deleteButton.dataset.id);
  const product = currentProducts.find((item) => Number(item.id) === productId);
  if (!product) {
    showToast('Producto no encontrado');
    return;
  }

  const confirmed = window.confirm(`Eliminar producto ${product.codigo} - ${product.nombre}?`);
  if (!confirmed) {
    return;
  }

  try {
    await request(`${API_BASE}/productos/${productId}`, {
      method: 'DELETE'
    });
    if (String(productId) === editProductIdInput.value) {
      resetProductFormToCreateMode();
    }
    showToast('Producto eliminado');
    await refreshData();
  } catch (error) {
    showToast(error.message);
  }
});

cancelEditBtn.addEventListener('click', () => {
  resetProductFormToCreateMode();
  showToast('Edicion cancelada');
});

movementForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const formData = new FormData(movementForm);
    const payload = {
      productoId: Number(formData.get('productoId')),
      tipo: formData.get('tipo'),
      cantidad: Number(formData.get('cantidad')),
      stockNuevo: Number(formData.get('stockNuevo')),
      motivo: formData.get('motivo'),
      referencia: formData.get('referencia')
    };

    await request(`${API_BASE}/movimientos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    movementForm.reset();
    tipoSelect.value = 'entrada';
    syncMovementFields();
    showToast('Movimiento registrado');
    await refreshData();
  } catch (error) {
    showToast(error.message);
  }
});

ocrForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const formData = new FormData(ocrForm);
    const result = await request(`${API_BASE}/movimientos/ocr-factura`, {
      method: 'POST',
      body: formData
    });

    renderOCRResult(result);
    fillInvoiceLinesFromOCR(result);
    showToast('OCR procesado. Revisa lineas antes de aplicar.');
  } catch (error) {
    showToast(error.message);
  }
});

invoiceForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    const formData = new FormData(invoiceForm);
    const referencia = String(formData.get('referencia') || '').trim();
    const proveedor = String(formData.get('proveedor') || '').trim();
    const lineas = String(formData.get('lineas') || '');

    const { items, invalidLines } = parseInvoiceLines(lineas);
    if (!items.length) {
      showToast('No hay lineas validas para procesar');
      return;
    }

    const result = await request(`${API_BASE}/movimientos/entrada-factura`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ referencia, proveedor, items })
    });

    renderInvoiceResult(result, invalidLines);
    showToast(`Entrada aplicada: ${result.totalAplicados} lineas`);
    await refreshData();
  } catch (error) {
    showToast(error.message);
  }
});

productSearchSelect.addEventListener('change', renderProductSearchDetail);
productFilterText.addEventListener('input', applyProductFilters);
productFilterArea.addEventListener('change', applyProductFilters);
productFilterCategory.addEventListener('change', applyProductFilters);
productFilterStock.addEventListener('change', applyProductFilters);
reqCoverageFactorInput.addEventListener('change', renderRequisitionLists);
reqRefreshBtn.addEventListener('click', renderRequisitionLists);
reqPrintBtn.addEventListener('click', () => {
  const reportWindow = openRequisitionReportWindow();
  if (!reportWindow) {
    return;
  }
  reportWindow.focus();
  reportWindow.print();
});
reqPdfBtn.addEventListener('click', () => {
  const reportWindow = openRequisitionReportWindow();
  if (!reportWindow) {
    return;
  }
  reportWindow.focus();
  reportWindow.print();
  showToast('En el dialogo de impresion elige Guardar como PDF');
});
reqWhatsappBtn.addEventListener('click', async () => {
  const text = buildRequisitionText();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    }
    showToast('Texto copiado al portapapeles');
  } catch (error) {
    showToast('No se pudo copiar, se abrira WhatsApp con el texto');
  }

  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank');
});

function syncMovementFields() {
  const isAjuste = tipoSelect.value === 'ajuste';
  cantidadWrap.classList.toggle('hidden', isAjuste);
  stockNuevoWrap.classList.toggle('hidden', !isAjuste);
}

tipoSelect.addEventListener('change', syncMovementFields);
areaSelect.addEventListener('change', () => {
  syncUbicacionesByArea();
  suggestProductCode(false);
});
categoriaSelect.addEventListener('change', () => suggestProductCode(false));
suggestCodeBtn.addEventListener('click', () => suggestProductCode(true));

for (const button of movementTabButtons) {
  button.addEventListener('click', () => switchTab(button.dataset.tab));
}

for (const button of productTabButtons) {
  button.addEventListener('click', () => switchProductTab(button.dataset.productTab));
}

syncMovementFields();
syncUbicacionesByArea();
switchTab('movimientoPanel');
switchProductTab('productoBusquedaPanel');
refreshData().catch((error) => showToast(error.message));
