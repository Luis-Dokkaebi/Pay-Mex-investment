/* Static content for Pay-Mex-investment. Strings are authored here, never user input. */
(function () {
  'use strict';

  const LAYERS = [
    {
      key: 'A', name: 'Ingesta y procedencia',
      purpose: 'Recibir solo información autorizada y saber de dónde viene cada dato.',
      items: ['APIs, webhooks, archivos, CFDI, estados de cuenta, ERP, órdenes de compra, logística y documentos', 'Validación de identidad de fuente, integridad (hash), fecha, esquema y permisos', 'Registro de consentimiento, finalidad y retención', 'Detección de duplicados, datos faltantes y conflictos'],
      control: 'Ningún dato entra sin fuente, consentimiento y hash registrados.',
      metric: 'Exactitud de extracción · duplicados detectados · documentos rechazados por esquema'
    },
    {
      key: 'B', name: 'Interpretación semántica',
      purpose: 'Convertir documentos heterogéneos en entidades, eventos y relaciones con incertidumbre explícita.',
      items: ['OCR y extracción estructurada', 'Clasificación documental', 'Resolución de entidades: empresa, proveedor, cliente, cuenta, factura, orden, embarque', 'Normalización de conceptos, monedas y unidades', 'Grafo semántico de entidades, eventos y relaciones', 'Detección de contradicciones y nivel de incertidumbre'],
      control: 'Toda inferencia lleva puntero a la evidencia y un nivel de confianza calibrado.',
      metric: 'Precisión/recall de clasificación · resolución correcta de entidades · contradicciones detectadas'
    },
    {
      key: 'C', name: 'Memoria y contexto operativo',
      purpose: 'Mantener el estado de la empresa con linaje, vigencia y aislamiento entre clientes.',
      items: ['Memoria de sesión, de proceso y conocimiento empresarial autorizado', 'Separación lógica y criptográfica entre tenants (clave por tenant)', 'Linaje: documento, API o evento de origen de cada dato', 'Vigencia, caducidad y versión de la información', 'Prohibición de reutilizar datos confidenciales de un cliente en beneficio de otro sin base legal y consentimiento'],
      control: 'Consultas siempre filtradas por tenant en la capa de datos, no en el prompt.',
      metric: 'Fugas entre tenants (objetivo: 0) · datos caducados usados · cobertura de linaje'
    },
    {
      key: 'D', name: 'Planificación recursiva',
      purpose: 'Convertir un objetivo operativo en un árbol de tareas acotado y terminable.',
      items: ['El orquestador recibe un objetivo y genera un plan', 'Cada tarea: entradas, salidas, dependencias, restricciones, presupuesto, riesgo y criterio de aceptación', 'Tareas complejas se dividen en subtareas', 'Profundidad máxima, presupuesto de tokens/cómputo, límite de coste y condición de terminación', 'Detección de ciclos, duplicados y delegaciones sin valor'],
      control: 'max_depth, budget_usd y deadline por nodo; el plan aborta y escala si se exceden.',
      metric: 'Profundidad media · tareas abortadas por presupuesto · coste por flujo completado'
    },
    {
      key: 'E', name: 'Malla de agentes especializados',
      purpose: 'Asignar cada subtarea a un agente con función estrecha y permisos explícitos.',
      items: ['Documental, conciliación, tesorería, pagos, riesgo FX, comercio internacional, proveedores, cumplimiento documental, soporte, auditoría y evaluación independiente', 'Entradas y salidas tipadas', 'Herramientas permitidas en lista blanca', 'Límites de gasto y de tiempo', 'Criterios de abstención'],
      control: 'Un agente no puede invocar herramientas fuera de su manifiesto de permisos.',
      metric: 'Tasa de éxito por agente · tasa de abstención · latencia p50/p95/p99'
    },
    {
      key: 'F', name: 'Validación y gobernanza',
      purpose: 'Verificar resultados con validadores independientes antes de que tengan efecto.',
      items: ['Validación determinista cuando sea posible', 'Reglas de negocio versionadas y pruebas de invariantes', 'Doble validación para operaciones sensibles', 'Evidencia ligada a cada afirmación', 'Umbrales de confianza calibrados, no inventados', 'Revisión humana para transferencias, cambios de beneficiario, crédito, cobertura y liberación de fondos', 'Kill switch y rollback'],
      control: 'El validador no comparte modelo ni prompt con el agente que produjo el resultado.',
      metric: 'Resultados con evidencia (%) · escalamiento humano (%) · errores atrapados por validador'
    },
    {
      key: 'G', name: 'Ejecución y retroalimentación',
      purpose: 'Ejecutar solo mediante APIs y proveedores autorizados y aprender de resultados medidos.',
      items: ['Separación entre recomendación, preparación y ejecución', 'Confirmación explícita para acciones irreversibles o financieras', 'Resultado observado y conciliado contra la intención', 'Aprendizaje basado en resultados medibles y datos permitidos', 'Cambios en producción solo tras pruebas, aprobación y despliegue gradual'],
      control: 'Pay Mex prepara; el proveedor autorizado ejecuta; el humano aprueba lo irreversible.',
      metric: 'Tasa de rollback · conciliación post-ejecución · reproducibilidad'
    }
  ];

  const AGENTS = [
    { name: 'Documental', level: 'N0–N1', perms: 'Leer documentos autorizados; extraer campos', tools: 'OCR, parser CFDI, clasificador', abstain: 'Campo ilegible o confianza bajo umbral calibrado' },
    { name: 'Conciliación', level: 'N2', perms: 'Leer movimientos y facturas; proponer emparejamientos', tools: 'Motor de reglas, matcher difuso', abstain: 'Montos o referencias en conflicto' },
    { name: 'Tesorería', level: 'N1–N2', perms: 'Leer saldos y obligaciones; proyectar caja', tools: 'Proyector de flujo, calendario de pagos', abstain: 'Saldo con antigüedad mayor a la política' },
    { name: 'Pagos', level: 'N2', perms: 'Preparar órdenes; nunca ejecutar sin aprobación', tools: 'API de proveedor autorizado (sandbox/prod)', abstain: 'Beneficiario nuevo o modificado' },
    { name: 'Riesgo FX', level: 'N1', perms: 'Leer exposición; solicitar cotización', tools: 'Cotizador de proveedor autorizado', abstain: 'Cotización expirada o volatilidad fuera de rango' },
    { name: 'Comercio internacional', level: 'N1–N2', perms: 'Leer PO, BL, packing list; verificar incoterm', tools: 'Parser documental, tracking logístico', abstain: 'Documento de embarque faltante' },
    { name: 'Proveedores', level: 'N1', perms: 'Leer maestro de proveedores; señalar cambios', tools: 'Verificador de datos bancarios', abstain: 'Cambio de cuenta no confirmado por canal independiente' },
    { name: 'Cumplimiento documental', level: 'N1', perms: 'Verificar presencia y vigencia de documentos', tools: 'Checklist versionado', abstain: 'Regla regulatoria no codificada' },
    { name: 'Soporte', level: 'N0–N1', perms: 'Responder sobre estado de flujos', tools: 'Lectura del registro de tareas', abstain: 'Pregunta fuera de alcance' },
    { name: 'Auditoría', level: 'N0', perms: 'Solo lectura del registro inmutable', tools: 'Ledger de eventos, hashes', abstain: '—' },
    { name: 'Evaluación independiente', level: 'N0', perms: 'Re-ejecutar validaciones con otro modelo/reglas', tools: 'Suite de evaluación, invariantes', abstain: 'Desacuerdo con agente: escala a humano' }
  ];

  const MODULES = [
    { m: 'Ingesta CFDI / estados de cuenta', phase: 'Fase 1' },
    { m: 'Grafo semántico de entidades', phase: 'Fase 1' },
    { m: 'Conciliación asistida', phase: 'Fase 1' },
    { m: 'Proyección de caja 13 semanas', phase: 'Fase 1' },
    { m: 'Planificador jerárquico con límites', phase: 'Fase 2' },
    { m: 'Registro de tareas y evidencia', phase: 'Fase 2' },
    { m: 'Validadores independientes', phase: 'Fase 2' },
    { m: 'Revisión humana y aprobaciones', phase: 'Fase 2' },
    { m: 'Evaluación offline y canary', phase: 'Fase 2' },
    { m: 'Conectores de pago vía terceros autorizados', phase: 'Fase 2 (sujeto a contrato)' },
    { m: 'Motor de políticas en Rust', phase: 'Fase 3 (sujeto a benchmark)' },
    { m: 'Portal de proveedores', phase: 'Etapa 4 comercial' }
  ];

  const RISKS = [
    { r: 'Los 52 usuarios no muestran uso recurrente ni organizaciones distintas', sev: 'Alta', mit: 'Auditoría del tracker; cohortes; definición de acción de valor' },
    { r: 'Ninguna PyME paga en 6 meses', sev: 'Alta', mit: 'Pilotos pagados desde el día 1; precio de prueba explícito' },
    { r: 'Actividad interpretada como entidad financiera regulada o transmisor de dinero', sev: 'Alta', mit: 'Opinión legal; operar solo como software + proveedores autorizados' },
    { r: 'Marca “PAYMEX BTC” asociada a activos virtuales', sev: 'Media', mit: 'Aclarar alcance; opinión legal sobre restricciones a activos virtuales en México' },
    { r: 'Propiedad de la IP Kiilonova ↔ Pay Mex no documentada', sev: 'Alta', mit: 'Cesión o licencia exclusiva por escrito antes de la ronda' },
    { r: 'Error de agente en pago (beneficiario, monto, moneda)', sev: 'Alta', mit: 'Nivel ≤ 2 para pagos; doble validación; aprobación humana' },
    { r: 'Fuga de datos entre tenants o prompt injection', sev: 'Alta', mit: 'Aislamiento en capa de datos; herramientas en lista blanca; pentest' },
    { r: 'Coste de inferencia erosiona margen bruto', sev: 'Media', mit: 'Medir coste por flujo; reglas deterministas primero; caché' },
    { r: 'Ciclo de venta PyME largo y onboarding manual', sev: 'Media', mit: 'Segmento único; paquete estándar; canal contable' },
    { r: 'Bancos o ERP lanzan función equivalente', sev: 'Media', mit: 'Profundidad vertical en importadores; neutralidad multibanco' }
  ];

  const DATAROOM = [
    { cat: 'Corporativo', items: ['Acta constitutiva y reformas', 'Lista de accionistas', 'Cap table completo (incl. opciones, SAFEs, notas)', 'Poderes vigentes', 'Diagrama de estructura (MX / EE. UU.)', 'Acuerdos de accionistas', 'Litigios y contingencias', 'Propiedad de IP: cesiones Kiilonova ↔ Pay Mex'] },
    { cat: 'Finanzas', items: ['Estados financieros (últimos 24 meses)', 'Extractos bancarios', 'Facturación emitida (CFDI)', 'Detalle de ingresos por cliente', 'Gastos y nómina', 'Deuda y obligaciones', 'Burn mensual y runway', 'Cuentas por cobrar y por pagar'] },
    { cat: 'Producto', items: ['Acceso de lectura a repositorios', 'Documento de arquitectura', 'Demo grabada del flujo completo', 'Suite de pruebas y cobertura', 'Métricas técnicas por flujo', 'Inventario de dependencias y licencias open source', 'Política y evidencia de seguridad', 'Inventario de módulos Python / Rust'] },
    { cat: 'Comercial', items: ['Lista de clientes y contratos', 'Pilotos (alcance, fechas, resultados)', 'Export del tracker de 52 usuarios (seudonimizado)', 'Cohortes de retención', 'Pipeline ponderado', 'CAC por canal', 'Cálculo de LTV con supuestos', 'Referencias de clientes'] },
    { cat: 'Regulación', items: ['Opinión legal sobre Ley Fintech / perímetro', 'Licencias aplicables o exención documentada', 'Contratos con entidades autorizadas', 'Aviso de privacidad y bases de tratamiento', 'Manual PLD/FT (si aplica)', 'Política de ciberseguridad', 'Postura sobre activos virtuales (marca BTC)'] },
    { cat: 'Equipo', items: ['Organigrama', 'Dedicación por persona (tiempo completo / parcial)', 'Experiencia verificable', 'Contratos laborales y de contratistas', 'Cesión de IP de empleados y contratistas', 'Conflictos de interés declarados'] }
  ];

  const QUESTIONS = [
    ['¿Qué producto está disponible hoy?', 'pen', 'Inventario de módulos en producción, con URL, fecha de despliegue y usuarios que lo usan. Hasta entonces, todo módulo figura como no verificado.'],
    ['¿Qué hacen exactamente los 52 usuarios?', 'rep', 'Dato reportado por el equipo. Falta el export de eventos por usuario: acción, fecha, frecuencia. Sin eso no se distingue uso de valor frente a login pasivo.'],
    ['¿Cuántos son usuarios únicos y cuántas organizaciones?', 'pen', 'Requiere identificador seudonimizado por persona y por organización en el tracker.'],
    ['¿Cuántos pagan?', 'pen', 'No hay evidencia de usuarios de pago. Se reporta como 0 verificados hasta recibir facturas/CFDI emitidos.'],
    ['¿Qué ingresos se han cobrado?', 'pen', 'Ingreso histórico: pendiente de evidencia. Requiere estados de cuenta y CFDI.'],
    ['¿Cuál es la retención D30 y D90?', 'pen', 'No calculable sin fechas de alta y eventos por usuario. El dashboard de cohortes está listo para recibir el export.'],
    ['¿Cuál es el flujo de trabajo que genera valor?', 'hip', 'Hipótesis: pago a proveedor internacional con conciliación y visibilidad de caja para importadores. Debe validarse en entrevistas y pilotos.'],
    ['¿Qué demuestra que los agentes son recursivos?', 'pen', 'Trazas de ejecución donde un nodo genera subtareas, con profundidad, presupuesto y terminación registrados. Se debe mostrar el registro, no la diapositiva.'],
    ['¿Qué significa autoevolución en el código?', 'hip', 'Ciclo gobernado: detección de error recurrente, hipótesis, prueba, evaluación offline, aprobación humana, canary, rollback. Evidencia: versiones de políticas con métricas antes/después.'],
    ['¿Qué acciones pueden ejecutar sin aprobación?', 'hip', 'Propuesta: solo Nivel 0–1 (lectura, extracción, recomendación). Nada que mueva dinero, cambie beneficiarios o contrate productos financieros.'],
    ['¿Cómo se evita que un agente invente información?', 'hip', 'Cada afirmación lleva puntero a evidencia; validador independiente; abstención por debajo de umbral calibrado; métrica de “resultados con evidencia”.'],
    ['¿Cómo se aísla la información entre clientes?', 'pen', 'Diseño propuesto: filtro por tenant en capa de datos y clave de cifrado por tenant. Falta pentest y revisión de código que lo demuestre.'],
    ['¿Cuánto cuesta completar un flujo?', 'pen', 'Requiere instrumentación de tokens, cómputo y tiempo humano por flujo.'],
    ['¿Qué módulos son Python y cuáles Rust?', 'pen', 'Requiere inventario del repositorio. La migración a Rust se plantea solo con benchmark previo.'],
    ['¿Qué benchmark demuestra la necesidad de Rust?', 'pen', 'Ninguno presentado. Sin perfilado que muestre cuello de botella, la migración no se financia.'],
    ['¿Qué IP pertenece legalmente a la empresa?', 'pen', 'Relación Kiilonova ↔ Pay Mex sin documentar. Necesaria cesión o licencia exclusiva antes de cualquier ronda.'],
    ['¿Cuál es el primer segmento con disposición a pagar?', 'hip', 'Hipótesis: importadores/distribuidores con pagos recurrentes a proveedores en USD. Validar con 20+ entrevistas y 3+ pilotos pagados.'],
    ['¿Por qué no lo resuelve un banco o ERP?', 'hip', 'Un banco ve solo sus cuentas; un ERP registra pero no coordina entre bancos, proveedores y logística. Debe probarse con clientes que ya usan ambos.'],
    ['¿Qué licencias se necesitan?', 'pen', 'Depende del perímetro. Como software sin custodia ni transmisión de fondos, posiblemente ninguna propia; requiere opinión legal formal.'],
    ['¿Qué pasa si no se levanta capital?', 'pen', 'Requiere caja actual y burn real. El modelo financiero muestra runway por escenario una vez ingresados.'],
    ['¿Cuál es el burn mensual?', 'pen', 'Pendiente de estados financieros. El simulador usa supuestos editables, no datos observados.'],
    ['¿Qué hitos desbloquea la ronda?', 'hip', 'Ver Uso de fondos: tramos ligados a pilotos pagados, retención por cohortes, auditoría de seguridad y contratos con proveedores autorizados.'],
    ['¿Qué evidencia justificaría una Serie A?', 'hip', 'Ingresos verificables, retención por cohortes, margen bruto, CAC payback, concentración controlada, auditoría de seguridad, gobierno corporativo y cumplimiento.'],
    ['¿Cuál es el mayor riesgo que puede invalidar la tesis?', 'hip', 'Que las PyMEs valoren la visibilidad pero no paguen por la coordinación más de lo que cuesta servirlas. Se prueba con precio desde el primer piloto.']
  ];

  const PLAN = [
    { phase: 'Días 1–30 · Evidencia', rows: [
      ['Auditar tracker de 52 usuarios', 'Los 52 son personas únicas con acciones de valor', 'Export seudonimizado con eventos', '≥ 60% con ≥ 1 acción de valor en 30 días', 'Fundador + datos', 1500],
      ['Entrevistas de problema', 'Importadores sufren conciliación y baja visibilidad de caja', '25 entrevistas estructuradas', '≥ 60% describe el dolor sin inducción y lo cuantifica', 'Fundador', 1500],
      ['Documentar IP y estructura', 'La IP está en la entidad que recibirá inversión', 'Cesiones firmadas', 'Cesión Kiilonova ↔ Pay Mex firmada', 'Legal', 6000],
      ['Opinión regulatoria', 'El perímetro no requiere licencia propia', 'Memo legal MX', 'Perímetro definido por escrito', 'Legal', 5000]
    ]},
    { phase: 'Días 31–60 · Pilotos', rows: [
      ['Pilotos pagados', 'Existe disposición a pagar', '5 ofertas de piloto con precio', '≥ 3 pilotos firmados y facturados', 'Fundador', 2000],
      ['Instrumentar flujo principal', 'El flujo se mide de punta a punta', 'Eventos, coste y latencia por flujo', '100% de flujos con traza y coste', 'Ingeniería', 3000],
      ['Tiempo hasta el primer valor', 'El onboarding cabe en 1 semana', 'Cronometrar onboarding', 'Mediana ≤ 7 días', 'Customer success', 0]
    ]},
    { phase: 'Días 61–90 · Decisión', rows: [
      ['Retención temprana', 'Los pilotos usan el producto cada semana', 'WAU por organización', '≥ 70% de organizaciones activas en semana 8', 'Producto', 0],
      ['Evaluación técnica', 'Los agentes son verificables', 'Suite offline con casos sintéticos y autorizados', 'Resultados con evidencia ≥ 95%; 0 acciones financieras sin aprobación', 'Ingeniería', 2500],
      ['Pentest acotado', 'El aislamiento multi-tenant funciona', 'Prueba externa', '0 hallazgos críticos abiertos', 'Seguridad', 7000],
      ['Comité de decisión', 'Continuar / cambiar / detener', 'Revisión de criterios', 'Continuar si se cumplen ≥ 4 de 6 criterios', 'Fundadores + asesores', 0]
    ]}
  ];

  window.PAYMEX = { LAYERS, AGENTS, MODULES, RISKS, DATAROOM, QUESTIONS, PLAN };
})();
