// ===================== STORAGE =====================
    const STORAGE_KEY = 'autocare_v3';

    const PREVENTIVAS = [
      { nome: 'Troca de óleo e filtro', intervaloKm: 10000 },
      { nome: 'Filtro de ar', intervaloKm: 20000 },
      { nome: 'Filtro de combustível', intervaloKm: 20000 },
      { nome: 'Pastilhas de freio', intervaloKm: 20000 },
      { nome: 'Correia dentada', intervaloKm: 60000 },
      { nome: 'Fluido de freio', intervaloKm: 30000 },
      { nome: 'Velas de ignição', intervaloKm: 40000 },
    ];

    /** Modelos de manual (intervalos típicos de fábrica — referência) */
    const MANUAIS_MODELO = {
      generico: {
        titulo: 'Plano genérico (padrão)',
        itens: PREVENTIVAS.map(p => ({ ...p }))
      },
      'volkswagen-golf': {
        titulo: 'VW Golf / similares (óleo longo)',
        itens: [
          { nome: 'Troca de óleo e filtro', intervaloKm: 10000, intervaloMeses: 12 },
          { nome: 'Filtro de ar', intervaloKm: 30000, intervaloMeses: 24 },
          { nome: 'Filtro de combustível', intervaloKm: 40000 },
          { nome: 'Pastilhas de freio', intervaloKm: 30000 },
          { nome: 'Fluido de freio', intervaloKm: 40000, intervaloMeses: 24 },
          { nome: 'Velas de ignição', intervaloKm: 40000 },
          { nome: 'Correia dentada', intervaloKm: 90000, intervaloMeses: 60 },
        ]
      },
      'fiat-argo': {
        titulo: 'Fiat Argo / Uno / Mobi',
        itens: [
          { nome: 'Troca de óleo e filtro', intervaloKm: 10000, intervaloMeses: 12 },
          { nome: 'Filtro de ar', intervaloKm: 20000 },
          { nome: 'Filtro de combustível', intervaloKm: 20000 },
          { nome: 'Pastilhas de freio', intervaloKm: 25000 },
          { nome: 'Fluido de freio', intervaloKm: 30000, intervaloMeses: 24 },
          { nome: 'Velas de ignição', intervaloKm: 30000 },
          { nome: 'Correia dentada', intervaloKm: 60000, intervaloMeses: 48 },
        ]
      },
      'toyota-corolla': {
        titulo: 'Toyota Corolla / Hilux (referência)',
        itens: [
          { nome: 'Troca de óleo e filtro', intervaloKm: 10000, intervaloMeses: 12 },
          { nome: 'Filtro de ar', intervaloKm: 20000 },
          { nome: 'Filtro de combustível', intervaloKm: 40000 },
          { nome: 'Pastilhas de freio', intervaloKm: 40000 },
          { nome: 'Fluido de freio', intervaloKm: 40000, intervaloMeses: 24 },
          { nome: 'Velas de ignição', intervaloKm: 100000 },
          { nome: 'Corrente / correia (inspeção)', intervaloKm: 100000 },
        ]
      },
      'chevrolet-onix': {
        titulo: 'Chevrolet Onix / Prisma',
        itens: [
          { nome: 'Troca de óleo e filtro', intervaloKm: 10000, intervaloMeses: 12 },
          { nome: 'Filtro de ar', intervaloKm: 20000 },
          { nome: 'Filtro de combustível', intervaloKm: 20000 },
          { nome: 'Pastilhas de freio', intervaloKm: 30000 },
          { nome: 'Fluido de freio', intervaloKm: 30000, intervaloMeses: 24 },
          { nome: 'Velas de ignição', intervaloKm: 40000 },
          { nome: 'Correia dentada', intervaloKm: 50000, intervaloMeses: 48 },
        ]
      },
    };

    function getPreventivas(v) {
      if (v && v.planoPreventiva && Array.isArray(v.planoPreventiva.itens) && v.planoPreventiva.itens.length) {
        return v.planoPreventiva.itens;
      }
      return PREVENTIVAS;
    }

    function exemploManualJson() {
      return {
        fonte: 'Manual do proprietário (exemplo)',
        marca: 'Volkswagen',
        modelo: 'Golf',
        ano: 2018,
        itens: [
          { nome: 'Troca de óleo e filtro', intervaloKm: 10000, intervaloMeses: 12 },
          { nome: 'Filtro de ar', intervaloKm: 30000 },
          { nome: 'Pastilhas de freio', intervaloKm: 30000 },
          { nome: 'Fluido de freio', intervaloKm: 40000, intervaloMeses: 24 },
          { nome: 'Correia dentada', intervaloKm: 90000, intervaloMeses: 60 }
        ]
      };
    }

    function baixarExemploManual() {
      const blob = new Blob([JSON.stringify(exemploManualJson(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'exemplo-manual-revisoes.json';
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Exemplo de manual baixado');
    }

    function aplicarModeloManual(veiculoId, modeloKey) {
      const v = DB.veiculos.find(x => x.id === veiculoId);
      const m = MANUAIS_MODELO[modeloKey];
      if (!v || !m) { toast('Modelo não encontrado'); return; }
      v.planoPreventiva = {
        fonte: m.titulo,
        modeloKey,
        importadoEm: new Date().toISOString().slice(0, 10),
        itens: m.itens.map(i => ({ ...i }))
      };
      save();
      toast('Plano do manual aplicado');
      renderDonoManutencao();
    }

    function importarManualJson(veiculoId, file) {
      const v = DB.veiculos.find(x => x.id === veiculoId);
      if (!v || !file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          let itens = data.itens || data.revisoes || data.preventivas || data.servicos;
          if (!Array.isArray(itens) || !itens.length) throw new Error('Sem itens');
          itens = itens.map(it => ({
            nome: String(it.nome || it.item || it.servico || '').trim(),
            intervaloKm: parseInt(it.intervaloKm || it.km || it.intervalo || 0, 10),
            intervaloMeses: it.intervaloMeses || it.meses || null
          })).filter(it => it.nome && it.intervaloKm > 0);
          if (!itens.length) throw new Error('Itens inválidos');
          aplicarItensManual(veiculoId, itens, data.fonte || data.titulo || file.name);
        } catch (e) {
          console.error(e);
          toast('JSON inválido. Use o exemplo de manual.');
        }
      };
      reader.readAsText(file);
    }

    function limparPlanoManual(veiculoId) {
      const v = DB.veiculos.find(x => x.id === veiculoId);
      if (!v) return;
      if (!confirm('Remover o plano importado e voltar ao padrão genérico?')) return;
      delete v.planoPreventiva;
      save();
      toast('Plano removido');
      renderDonoManutencao();
    }

    function aplicarItensManual(veiculoId, itens, fonte) {
      const v = DB.veiculos.find(x => x.id === veiculoId);
      if (!v) return;
      itens = (itens || []).map(it => ({
        nome: String(it.nome || '').trim(),
        intervaloKm: parseInt(it.intervaloKm || it.km || 0, 10),
        intervaloMeses: it.intervaloMeses || it.meses || null
      })).filter(it => it.nome && it.intervaloKm > 0);
      if (!itens.length) { toast('Nenhum item válido'); return; }
      v.planoPreventiva = {
        fonte: fonte || 'Manual',
        marca: v.marca,
        modelo: v.modelo,
        ano: v.ano,
        importadoEm: new Date().toISOString().slice(0, 10),
        itens
      };
      save();
      toast('Plano aplicado · ' + itens.length + ' revisões');
      renderDonoManutencao();
    }

    /** Extrai candidatos a intervalo (km) do texto do manual */
    function extrairItensDoTextoManual(texto) {
      const t = String(texto || '');
      const encontrados = [];
      const vistos = new Set();

      const nomes = [
        { re: /troca\s+de\s+[oó]leo|oil\s+change|motor\s+oil/i, nome: 'Troca de óleo e filtro', kmDefault: 10000 },
        { re: /filtro\s+de\s+ar|air\s+filter/i, nome: 'Filtro de ar', kmDefault: 20000 },
        { re: /filtro\s+de\s+combust[ií]vel|fuel\s+filter/i, nome: 'Filtro de combustível', kmDefault: 20000 },
        { re: /pastilha|brake\s+pad/i, nome: 'Pastilhas de freio', kmDefault: 30000 },
        { re: /fluido\s+de\s+freio|brake\s+fluid/i, nome: 'Fluido de freio', kmDefault: 30000 },
        { re: /correia\s+dentada|timing\s+belt/i, nome: 'Correia dentada', kmDefault: 60000 },
        { re: /vela\s+de\s+igni[cç][aã]o|spark\s+plug/i, nome: 'Velas de ignição', kmDefault: 40000 },
        { re: /filtro\s+de\s+[oó]leo|oil\s+filter/i, nome: 'Filtro de óleo', kmDefault: 10000 },
        { re: /revis[aã]o|scheduled\s+maintenance/i, nome: 'Revisão periódica', kmDefault: 10000 },
      ];

      // padrões de km: 10.000 / 10000 / 10 000 km
      function parseKmNear(idx) {
        const window = t.slice(Math.max(0, idx - 80), idx + 120);
        const m = window.match(/(\d{1,3}(?:[.\s]\d{3})+|\d{4,6})\s*(?:km|quil[oô]metros)?/i);
        if (!m) return null;
        const n = parseInt(String(m[1]).replace(/[.\s]/g, ''), 10);
        if (!n || n < 1000 || n > 300000) return null;
        return n;
      }

      nomes.forEach(def => {
        const m = t.match(def.re);
        if (!m) return;
        if (vistos.has(def.nome)) return;
        const km = parseKmNear(m.index) || def.kmDefault;
        vistos.add(def.nome);
        encontrados.push({ nome: def.nome, intervaloKm: km });
      });

      // genérico: "a cada X km" com palavra próxima
      const reCada = /a\s+cada\s+(\d{1,3}(?:[.\s]\d{3})+|\d{4,6})\s*km/gi;
      let mm;
      while ((mm = reCada.exec(t)) !== null) {
        const km = parseInt(String(mm[1]).replace(/[.\s]/g, ''), 10);
        if (!km || km < 5000) continue;
        const trecho = t.slice(Math.max(0, mm.index - 60), mm.index).toLowerCase();
        let nome = 'Item do manual';
        if (/[oó]leo/.test(trecho)) nome = 'Troca de óleo e filtro';
        else if (/freio/.test(trecho)) nome = 'Sistema de freios';
        else if (/correia/.test(trecho)) nome = 'Correia dentada';
        else if (/filtro/.test(trecho)) nome = 'Filtro';
        if (vistos.has(nome + km)) continue;
        vistos.add(nome + km);
        if (!encontrados.some(e => e.nome === nome)) {
          encontrados.push({ nome, intervaloKm: km });
        }
      }

      if (!encontrados.length) {
        // fallback: plano genérico como sugestão
        return PREVENTIVAS.map(p => ({ ...p }));
      }
      return encontrados;
    }

    async function importarManualPdf(veiculoId, file) {
      const v = DB.veiculos.find(x => x.id === veiculoId);
      if (!v || !file) return;
      if (!window.pdfjsLib) {
        toast('Leitor de PDF não carregou. Use JSON ou tente de novo.');
        return;
      }
      toast('Lendo PDF…');
      try {
        const buf = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
        const maxPages = Math.min(pdf.numPages, 40); // limita para não travar
        let texto = '';
        for (let i = 1; i <= maxPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          texto += content.items.map(it => it.str).join(' ') + '\n';
        }
        if (!texto.trim()) {
          toast('PDF sem texto legível (pode ser só imagem/scan). Use JSON ou modelo.');
          return;
        }
        const itens = extrairItensDoTextoManual(texto);
        const resumo = itens.map(i => `• ${i.nome}: ${i.intervaloKm} km`).join('\n');
        const ok = confirm(
          'Sugestão a partir do PDF (“' + file.name + '”):\n\n' +
          resumo +
          '\n\nConfirma aplicar este plano?\n(Você pode ajustar depois com JSON ou modelo.)'
        );
        if (!ok) { toast('Importação cancelada'); return; }
        aplicarItensManual(veiculoId, itens, 'PDF: ' + file.name);
      } catch (e) {
        console.error(e);
        toast('Não foi possível ler o PDF. Tente JSON ou modelo por marca.');
      }
    }

    function abrirEditorManualJson(veiculoId) {
      const v = DB.veiculos.find(x => x.id === veiculoId);
      if (!v) return;
      const base = v.planoPreventiva && v.planoPreventiva.itens
        ? {
            fonte: v.planoPreventiva.fonte || 'Manual editado',
            marca: v.marca,
            modelo: v.modelo,
            ano: v.ano,
            itens: v.planoPreventiva.itens
          }
        : {
            fonte: 'Manual do proprietário',
            marca: v.marca,
            modelo: v.modelo,
            ano: v.ano,
            itens: exemploManualJson().itens
          };
      const txt = prompt(
        'Cole ou edite o JSON do plano de revisões e confirme:',
        JSON.stringify(base, null, 2)
      );
      if (txt == null) return;
      try {
        const data = JSON.parse(txt);
        let itens = data.itens || data.revisoes || data.preventivas || data.servicos;
        if (!Array.isArray(itens)) throw new Error('sem itens');
        aplicarItensManual(veiculoId, itens, data.fonte || data.titulo || 'JSON editado');
      } catch (e) {
        toast('JSON inválido');
      }
    }
    const HORARIOS = ['08:00','09:00','10:00','11:00','14:00','15:00','16:00','17:00'];

    const PALETAS = [
      { id: 'azul', nome: 'Azul', primary: '#1e40af', light: '#dbeafe' },
      { id: 'verde', nome: 'Verde', primary: '#059669', light: '#d1fae5' },
      { id: 'laranja', nome: 'Laranja', primary: '#d97706', light: '#fef3c7' },
      { id: 'roxo', nome: 'Roxo', primary: '#7c3aed', light: '#ede9fe' },
      { id: 'vermelho', nome: 'Vermelho', primary: '#dc2626', light: '#fee2e2' },
      { id: 'teal', nome: 'Teal', primary: '#0d9488', light: '#ccfbf1' },
      { id: 'cinza', nome: 'Cinza', primary: '#475569', light: '#e2e8f0' },
    ];

    let pendingLogoOficina = null;
    let userGeo = null; // { lat, lng }

    function getPaleta(corId) {
      return PALETAS.find(p => p.id === (corId || 'azul')) || PALETAS[0];
    }

    function haversineKm(lat1, lng1, lat2, lng2) {
      const R = 6371;
      const toRad = d => d * Math.PI / 180;
      const dLat = toRad(lat2 - lat1);
      const dLng = toRad(lng2 - lng1);
      const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLng/2)**2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    }

    function distanciaOficina(o) {
      if (!userGeo || o.lat == null || o.lng == null || isNaN(o.lat) || isNaN(o.lng)) return null;
      return haversineKm(userGeo.lat, userGeo.lng, Number(o.lat), Number(o.lng));
    }

    function solicitarLocalizacao(cb) {
      if (!navigator.geolocation) {
        toast('Geolocalização não disponível neste dispositivo');
        if (cb) cb(false);
        return;
      }
      toast('Obtendo localização…');
      navigator.geolocation.getCurrentPosition(
        pos => {
          userGeo = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          toast('Localização atualizada');
          if (cb) cb(true);
        },
        err => {
          console.warn(err);
          toast('Não foi possível obter a localização');
          if (cb) cb(false);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
      );
    }

    async function previewLogoOficina(input) {
      const preview = document.getElementById('o-logo-preview');
      if (!input.files || !input.files[0]) return;
      try {
        pendingLogoOficina = await compressImageFile(input.files[0], 400);
        preview.innerHTML = `<img src="${pendingLogoOficina}" alt="logo" style="max-height:80px;border-radius:8px" />`;
      } catch (e) {
        console.error(e);
        toast('Falha ao carregar logo');
      }
    }

    function limparLogoOficina() {
      pendingLogoOficina = null;
      const preview = document.getElementById('o-logo-preview');
      if (preview) preview.innerHTML = '📷 Toque para importar logo';
      const inp = document.getElementById('o-logo');
      if (inp) inp.value = '';
    }

    function montarPaletaGrid(selected) {
      const grid = document.getElementById('o-paleta-grid');
      if (!grid) return;
      const sel = selected || 'azul';
      document.getElementById('o-cor').value = sel;
      grid.innerHTML = PALETAS.map(p => `
        <button type="button" onclick="selecionarPaleta('${p.id}')"
          style="width:36px;height:36px;border-radius:10px;border:3px solid ${sel===p.id?'#0f172a':'transparent'};
          background:${p.primary};cursor:pointer;box-shadow:0 0 0 1px ${p.light}"
          title="${p.nome}"></button>
      `).join('');
    }

    function selecionarPaleta(id) {
      document.getElementById('o-cor').value = id;
      montarPaletaGrid(id);
    }

    function logoHtml(o, size) {
      const s = size || 48;
      const pal = getPaleta(o.cor);
      if (o.logo) {
        return `<img src="${o.logo}" alt="" style="width:${s}px;height:${s}px;border-radius:12px;object-fit:cover;border:2px solid ${pal.primary};flex-shrink:0" />`;
      }
      const letra = (o.nome || '?').charAt(0).toUpperCase();
      return `<div style="width:${s}px;height:${s}px;border-radius:12px;background:${pal.primary};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:${Math.round(s*0.4)}px;flex-shrink:0">${letra}</div>`;
    }


    function uid() {
      return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }

    /** Base realmente vazia */
    function emptyData() {
      return {
        veiculos: [],
        abastecimentos: [],
        custos: [],
        oficinas: [],
        agendamentos: [],
        servicos: [],
        catalogoServicos: [],
        ultimaManutencao: {},
        notificacoes: [],
        proprietarios: {},
        acessoPins: {},
        adminPin: null
      };
    }

    /** Dados só de demonstração (opcional) */
    function demoData() {
      return {
        veiculos: [
          { id: 'v1', marca: 'Volkswagen', modelo: 'Golf', versao: 'Highline', motor: '1.4 TSI', combustivel: 'Flex', ano: 2018, placa: 'ABC1D23', km: 87450, ultimoAbastKm: 87450 },
          { id: 'v2', marca: 'Fiat', modelo: 'Argo', versao: 'Drive', motor: '1.0', combustivel: 'Flex', ano: 2021, placa: 'XYZ9K87', km: 34210, ultimoAbastKm: 34210 },
        ],
        abastecimentos: [
          { id: 'a1', veiculoId: 'v1', data: '2026-09-12', km: 87450, litros: 42.3, valor: 265.40 },
          { id: 'a2', veiculoId: 'v1', data: '2026-08-28', km: 86890, litros: 38.7, valor: 241.10 },
        ],
        oficinas: [
          { id: 'o1', nome: 'Oficina Central', razaoSocial: 'Central Serviços LTDA', cnpj: '12.345.678/0001-90', email: 'contato@central.com', contato: 'Carlos', telefone: '(11) 98888-0001', nota: 4.8, endereco: 'Rua das Oficinas, 100', cidade: 'São Paulo', uf: 'SP', especialidades: 'Motor, óleo, freios', status: 'aprovada', solicitadoPor: 'Demo', solicitadoEm: '2026-01-01', lat: -23.5505, lng: -46.6333, cor: 'azul', logo: null },
          { id: 'o2', nome: 'Auto Center Silva', razaoSocial: 'Silva Auto Center ME', cnpj: '98.765.432/0001-10', email: 'silva@auto.com', contato: 'Pedro', telefone: '(11) 97777-0002', nota: 4.6, endereco: 'Av. Brasil, 500', cidade: 'São Paulo', uf: 'SP', especialidades: 'Suspensão, alinhamento', status: 'aprovada', solicitadoPor: 'Demo', solicitadoEm: '2026-01-01', lat: -23.5610, lng: -46.6550, cor: 'verde', logo: null },
          { id: 'o3', nome: 'Mecânica do João', razaoSocial: 'João Mecânica', cnpj: '', email: '', contato: 'João', telefone: '(11) 96666-0003', nota: 4.9, endereco: 'Rua A, 20', cidade: 'Guarulhos', uf: 'SP', especialidades: 'Geral', status: 'aprovada', solicitadoPor: 'Demo', solicitadoEm: '2026-01-01', lat: -23.4540, lng: -46.5330, cor: 'laranja', logo: null },
        ],
        catalogoServicos: [
          { id: 'cs1', oficinaId: 'o1', nome: 'Troca de óleo', valor: 180 },
          { id: 'cs2', oficinaId: 'o1', nome: 'Filtro de óleo', valor: 45 },
          { id: 'cs3', oficinaId: 'o1', nome: 'Filtro de ar', valor: 55 },
          { id: 'cs4', oficinaId: 'o1', nome: 'Pastilhas de freio', valor: 320 },
          { id: 'cs5', oficinaId: 'o1', nome: 'Fluido de freio', valor: 90 },
          { id: 'cs6', oficinaId: 'o1', nome: 'Correia dentada', valor: 650 },
          { id: 'cs7', oficinaId: 'o1', nome: 'Revisão preventiva', valor: 450 },
          { id: 'cs8', oficinaId: 'o1', nome: 'Diagnóstico', valor: 120 },
        ],
        agendamentos: [
          { id: 'ag1', veiculoId: 'v1', oficinaId: 'o1', data: '2026-09-22', hora: '09:00', servico: 'Troca de óleo', status: 'em_andamento', cliente: 'Carlos Mendes', notas: '' },
          { id: 'ag2', veiculoId: 'v2', oficinaId: 'o1', data: '2026-09-22', hora: '14:30', servico: 'Freios', status: 'confirmado', cliente: 'Ana Souza', notas: '' },
        ],
        servicos: [
          { id: 's1', veiculoId: 'v1', oficinaId: 'o1', data: '2026-07-15', km: 85900, itens: ['Troca de óleo', 'Filtro de óleo'], fotos: [], observacoes: 'Óleo 5W40', cliente: 'Carlos Mendes' },
        ],
        notificacoes: [],
        proprietarios: {},
        ultimaManutencao: {
          v1: { 'Troca de óleo e filtro': 85900 },
          v2: {},
        }
      };
    }

    function load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return emptyData(); // primeira visita = vazio
    }

    function save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
      // sincroniza com GitHub se ativado (debounced)
      if (typeof agendarSyncGithub === 'function') agendarSyncGithub();
    }

    let DB = load();
    let SESSION = { role: null, nome: '', oficinaId: null, google: null };
    const SESSION_KEY = 'autocare_session_v1';
    var windowFiltroVeiculoId = null;

    function salvarSessao() {
      if (!SESSION || !SESSION.role) return;
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify({
          role: SESSION.role,
          nome: SESSION.nome || '',
          oficinaId: SESSION.oficinaId || null,
          google: SESSION.google || null,
          logadoEm: SESSION.logadoEm || new Date().toISOString()
        }));
      } catch (e) {}
    }
    function limparSessaoSalva() {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    }
    function carregarSessaoSalva() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const s = JSON.parse(raw);
        if (!s || s.role !== 'dono' || !s.nome) return null;
        return s;
      } catch (e) { return null; }
    }
    function prepararDesbloqueioSessao(s) {
      if (!s) return false;
      document.getElementById('login').style.display = 'flex';
      const cad = document.getElementById('cadastro');
      if (cad) cad.style.display = 'none';
      const nomeEl = document.getElementById('login-nome');
      if (nomeEl) { nomeEl.value = s.nome || ''; nomeEl.readOnly = true; }
      selectedRole = s.role;
      document.querySelectorAll('#role-grid .role-card').forEach(c => {
        c.classList.toggle('selected', c.dataset.role === s.role);
      });
      const wrap = document.getElementById('login-oficina-wrap');
      if (s.role === 'mecanica' || s.role === 'lavagem') {
        if (wrap) wrap.style.display = 'block';
        if (typeof atualizarSelectOficinasLogin === 'function') atualizarSelectOficinasLogin();
        const sel = document.getElementById('login-oficina');
        if (sel && s.oficinaId) sel.value = s.oficinaId;
      } else if (wrap) wrap.style.display = 'none';
      if (s.google) SESSION.google = s.google;
      let ban = document.getElementById('login-sessao-banner');
      if (!ban) {
        const box = document.querySelector('#login .login-box');
        if (box) {
          ban = document.createElement('div');
          ban.id = 'login-sessao-banner';
          ban.style.cssText = 'background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:12px 14px;margin-bottom:16px;font-size:13px;color:#1e40af;line-height:1.45';
          const after = box.querySelector('.subtitle') || box.querySelector('.login-logo');
          if (after && after.nextSibling) box.insertBefore(ban, after.nextSibling);
          else if (after) after.insertAdjacentElement('afterend', ban);
          else box.insertBefore(ban, box.firstChild);
        }
      }
      if (ban) {
        const perfilTxt = s.role === 'dono' ? 'Proprietário' : s.role === 'mecanica' ? 'Oficina' : 'Admin';
        ban.innerHTML = '👋 Bem-vindo de volta, <strong>' + String(s.nome || '').replace(/</g,'') + '</strong> (' + perfilTxt + ').<br>Informe o <strong>PIN</strong> ou use a <strong>biometria</strong> para continuar.' +
          '<div style="margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" onclick="trocarContaLogin()">Trocar de conta</button></div>';
      }
      const pinEl = document.getElementById('login-pin');
      if (pinEl) { pinEl.value = ''; setTimeout(() => pinEl.focus(), 200); }
      if (typeof atualizarBotaoBiometriaLogin === 'function') atualizarBotaoBiometriaLogin();
      return true;
    }
    function trocarContaLogin() {
      limparSessaoSalva();
      SESSION = { role: null, nome: '', oficinaId: null, google: null };
      const nomeEl = document.getElementById('login-nome');
      if (nomeEl) { nomeEl.value = ''; nomeEl.readOnly = false; }
      const ban = document.getElementById('login-sessao-banner');
      if (ban) ban.remove();
      const pinEl = document.getElementById('login-pin');
      if (pinEl) pinEl.value = '';
      selectedRole = 'dono';
      document.querySelectorAll('#role-grid .role-card').forEach(c => {
        c.classList.toggle('selected', c.dataset.role === 'dono');
      });
      const wrap = document.getElementById('login-oficina-wrap');
      if (wrap) wrap.style.display = 'none';
      toast('Escolha a conta e o perfil');
    }

    // ===================== UTILS =====================
    function toast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(window._toastTimer);
      window._toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }

    /** Comparações case-insensitive (ignora maiúsculas/minúsculas e acentos) */
    function normCI(s) {
      return String(s == null ? '' : s)
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    }
    function eqCI(a, b) {
      return normCI(a) === normCI(b);
    }
    function includesCI(haystack, needle) {
      if (!needle) return true;
      return normCI(haystack).includes(normCI(needle));
    }
    function startsWithCI(haystack, needle) {
      return normCI(haystack).startsWith(normCI(needle));
    }

    function limparBase() {
      if (!confirm('Isso apaga TODOS os dados (veículos, oficinas, agendamentos…).\nA base ficará realmente vazia.\n\nContinuar?')) return;
      localStorage.removeItem(STORAGE_KEY);
      DB = emptyData();
      save();
      toast('Base limpa — sem dados padrão');
      atualizarSelectOficinasLogin();
    }

    function carregarDemo() {
      if (DB.veiculos.length || DB.oficinas.length) {
        if (!confirm('Já existem dados. Substituir pelos dados de demonstração?')) return;
      }
      DB = demoData();
      save();
      toast('Dados de demonstração carregados');
      atualizarSelectOficinasLogin();
    }

    // ---------- Backup JSON + GitHub Gist + Google Drive ----------
    const BACKUP_CFG_KEY = 'autocare_backup_cfg';
    const APP_BACKUP_NAME = 'AutoCare';

    function loadBackupCfg() {
      try {
        return JSON.parse(localStorage.getItem(BACKUP_CFG_KEY) || '{}') || {};
      } catch (_) {
        return {};
      }
    }

    function saveBackupCfg(cfg) {
      localStorage.setItem(BACKUP_CFG_KEY, JSON.stringify(cfg));
    }

    function getBackupCfgFromForm() {
      const prev = loadBackupCfg();
      const tokenEl = document.getElementById('cfg-gh-token');
      if (!tokenEl) return prev;
      const autoEl = document.getElementById('cfg-auto-sync');
      return {
        githubToken: (tokenEl.value || '').trim(),
        gistId: (document.getElementById('cfg-gist-id')?.value || '').trim(),
        deviceName: (document.getElementById('cfg-device-name')?.value || '').trim() || 'aparelho',
        autoSync: autoEl ? !!autoEl.checked : !!prev.autoSync,
      };
    }

    function salvarConfigBackup() {
      const cfg = getBackupCfgFromForm();
      if (!cfg.deviceName) cfg.deviceName = 'aparelho';
      saveBackupCfg(cfg);
      toast('Token / Gist / aparelho salvos' + (cfg.autoSync ? ' · sync ON' : ''));
    }

    function nomeArquivoBackup() {
      const dia = new Date().toISOString().slice(0, 10);
      return `${APP_BACKUP_NAME}-backup-${dia}.json`;
    }

    function sanitizarNomeArquivo(nome) {
      return String(nome || 'aparelho')
        .trim()
        .replace(/[^\w\-À-ú]+/g, '_')
        .replace(/_+/g, '_')
        .slice(0, 40) || 'aparelho';
    }

    function nomeArquivoGistDispositivo(deviceName) {
      return `${APP_BACKUP_NAME}-${sanitizarNomeArquivo(deviceName)}.json`;
    }

    function nomeArquivoGistPrincipal() {
      return `${APP_BACKUP_NAME}-principal.json`;
    }

    function contagemResumoDB(data) {
      data = data || DB;
      const n =
        (data.veiculos || []).length +
        (data.agendamentos || []).length +
        (data.servicos || []).length +
        (data.abastecimentos || []).length +
        (data.custos || []).length;
      return n;
    }

    function montarPayloadBackup(deviceName) {
      const cfg = loadBackupCfg();
      const device = deviceName || cfg.deviceName || 'aparelho';
      return {
        app: APP_BACKUP_NAME,
        version: 3,
        exportedAt: new Date().toISOString(),
        deviceName: device,
        summary: contagemResumoDB(DB),
        data: DB
      };
    }

    function aplicarDadosBackup(data) {
      if (!data || typeof data !== 'object') throw new Error('Formato inválido');
      DB = {
        veiculos: data.veiculos || [],
        abastecimentos: data.abastecimentos || [],
        custos: data.custos || [],
        oficinas: data.oficinas || [],
        agendamentos: data.agendamentos || [],
        servicos: data.servicos || [],
        catalogoServicos: data.catalogoServicos || [],
        ultimaManutencao: data.ultimaManutencao || {},
        notificacoes: data.notificacoes || [],
        proprietarios: data.proprietarios || {},
        acessoPins: data.acessoPins || {},
        adminPin: data.adminPin || null
      };
      // evita reenviar logo após restaurar
      _syncSkipNext = true;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
    }

    function exportarBackup() {
      const payload = montarPayloadBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      const nome = nomeArquivoBackup();
      a.href = URL.createObjectURL(blob);
      a.download = nome;
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Baixado: ' + nome);
    }

    function exportarParaGoogleDrive() {
      exportarBackup();
      setTimeout(() => {
        window.open('https://drive.google.com/drive/my-drive', '_blank', 'noopener');
        toast('Envie o arquivo AutoCare-backup-….json para o Drive');
      }, 400);
    }

    function importarBackup(ev) {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          const data = parsed.data || parsed;
          aplicarDadosBackup(data);
          toast('Backup importado com sucesso');
          atualizarSelectOficinasLogin();
        } catch (e) {
          toast('Arquivo de backup inválido');
          console.error(e);
        }
        ev.target.value = '';
      };
      reader.readAsText(file);
    }

    let _syncTimer = null;
    let _syncInFlight = false;
    let _syncSkipNext = false;
    let _gistListaCache = [];

    function gistCfgOk(cfg) {
      cfg = cfg || loadBackupCfg();
      return !!(cfg.githubToken && cfg.gistId);
    }

    async function gistFetch(method, body) {
      const cfg = { ...loadBackupCfg(), ...getBackupCfgFromForm() };
      if (!cfg.githubToken) throw new Error('Informe o token do GitHub');
      if (!cfg.gistId) throw new Error('Informe o Gist ID');
      const url = 'https://api.github.com/gists/' + encodeURIComponent(cfg.gistId);
      const res = await fetch(url, {
        method,
        headers: {
          'Accept': 'application/vnd.github+json',
          'Authorization': 'Bearer ' + cfg.githubToken,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        body: body ? JSON.stringify(body) : undefined
      });
      return res;
    }

    async function testarConexaoGist() {
      try {
        salvarConfigBackup();
        const res = await gistFetch('GET');
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || ('HTTP ' + res.status));
        }
        const gist = await res.json();
        const n = Object.keys(gist.files || {}).length;
        toast('Conexão OK · Gist com ' + n + ' arquivo(s)');
        await listarBackupsGist();
      } catch (e) {
        console.error(e);
        toast('Falha: ' + (e.message || 'conexão'));
      }
    }

    function parseGistFileContent(file) {
      if (!file) return null;
      // Gist trunca conteúdo grande: truncated=true → content incompleto → precisa raw_url
      if (file.truncated || file.content == null || file.content === '') {
        if (file.raw_url) return { needsRaw: file.raw_url };
        return null;
      }
      try {
        return JSON.parse(file.content);
      } catch (_) {
        // content pode estar truncado mesmo sem flag em alguns casos
        if (file.raw_url) return { needsRaw: file.raw_url };
        return null;
      }
    }

    async function fetchRawJson(url) {
      if (!url) throw new Error('URL do arquivo Gist ausente');
      const cfg = loadBackupCfg();
      const headers = { Accept: 'application/json' };
      if (cfg.githubToken) headers.Authorization = 'Bearer ' + cfg.githubToken;
      const res = await fetch(url, { headers, cache: 'no-store' });
      if (!res.ok) throw new Error('Falha ao ler arquivo do Gist (HTTP ' + res.status + ')');
      const text = await res.text();
      try {
        return JSON.parse(text);
      } catch (_) {
        throw new Error('JSON inválido no arquivo bruto do Gist');
      }
    }

    /** Lê um arquivo do Gist (content ou raw_url se truncado) */
    async function lerArquivoGist(meta) {
      if (!meta) return null;
      let parsed = parseGistFileContent(meta);
      if (parsed && parsed.needsRaw) {
        parsed = await fetchRawJson(parsed.needsRaw);
      }
      return parsed;
    }

    function fmtDataHoraIso(iso) {
      if (!iso) return '—';
      try {
        const d = new Date(iso);
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        const hh = String(d.getHours()).padStart(2, '0');
        const mi = String(d.getMinutes()).padStart(2, '0');
        const ss = String(d.getSeconds()).padStart(2, '0');
        return `${dd}/${mm}/${yyyy}, ${hh}:${mi}:${ss}`;
      } catch (_) {
        return iso;
      }
    }

    async function listarBackupsGist() {
      const box = document.getElementById('gist-lista-backups');
      if (box) box.innerHTML = '<p style="font-size:13px;color:var(--muted)">Carregando backups do Gist…</p>';
      try {
        const res = await gistFetch('GET');
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || ('HTTP ' + res.status));
        }
        const gist = await res.json();
        const files = gist.files || {};
        const cfg = loadBackupCfg();
        const meuArquivo = nomeArquivoGistDispositivo(cfg.deviceName);
        const itens = [];

        for (const [fname, meta] of Object.entries(files)) {
          if (!/\.json$/i.test(fname)) continue;
          if (!/^AutoCare/i.test(fname) && !/autocare/i.test(fname)) {
            // ainda lista se parecer backup
            if (!/backup|principal/i.test(fname)) continue;
          }
          let parsed = null;
          try { parsed = await lerArquivoGist(meta); } catch (_) { parsed = null; }
          const device = (parsed && parsed.deviceName) || fname.replace(/^AutoCare-/i, '').replace(/\.json$/i, '');
          const exportedAt = (parsed && parsed.exportedAt) || meta.filename;
          const summary = (parsed && (parsed.summary != null ? parsed.summary : contagemResumoDB(parsed.data || {}))) || 0;
          const isMine = fname === meuArquivo;
          const isPrincipal = fname === nomeArquivoGistPrincipal() || /principal/i.test(fname);
          itens.push({
            filename: fname,
            device,
            exportedAt: typeof exportedAt === 'string' && exportedAt.includes('T') ? exportedAt : null,
            summary,
            isMine,
            isPrincipal,
            parsed
          });
        }

        itens.sort((a, b) => String(b.exportedAt || '').localeCompare(String(a.exportedAt || '')));
        _gistListaCache = itens;

        if (!box) return itens;

        const localSummary = contagemResumoDB(DB);
        const localDevice = cfg.deviceName || 'aparelho';
        let html = `
          <div style="padding:10px 0;border-bottom:1px solid var(--border);margin-bottom:8px">
            <strong style="font-size:13px">Agora neste aparelho: ${localDevice}</strong>
            <div style="font-size:12px;color:var(--muted)">${localSummary} reg. · ${fmtDataHoraIso(new Date().toISOString())}</div>
          </div>`;

        if (!itens.length) {
          html += `<p style="font-size:13px;color:var(--muted)">Nenhum backup AutoCare neste Gist ainda. Use “Enviar este aparelho”.</p>`;
        } else {
          itens.forEach((it, idx) => {
            const tags = [];
            if (it.isMine) tags.push('este');
            if (it.isPrincipal) tags.push('arquivo principal');
            const tagStr = tags.length ? ` <span style="color:var(--muted)">(${tags.join(' · ')})</span>` : '';
            html += `
              <div class="list-item" style="align-items:center">
                <div>
                  <strong style="font-size:13px">${it.device}${tagStr}</strong>
                  <div style="font-size:12px;color:var(--muted)">${it.summary} reg. · ${it.exportedAt ? fmtDataHoraIso(it.exportedAt) : it.filename}</div>
                </div>
                <button class="btn btn-sm btn-outline" onclick="trazerBackupGist(${idx})">Trazer este</button>
              </div>`;
          });
        }
        html += `
          <div style="margin-top:12px">
            <button class="btn btn-primary btn-sm" onclick="enviarBackupGithub()">Enviar este aparelho → GitHub</button>
          </div>`;
        box.innerHTML = html;
        return itens;
      } catch (e) {
        console.error(e);
        if (box) box.innerHTML = `<p style="font-size:13px;color:var(--danger)">Erro: ${e.message || 'falha'}</p>`;
        throw e;
      }
    }

    async function enviarBackupGithub(opts = {}) {
      const silent = !!opts.silent;
      if (_syncInFlight) return;
      _syncInFlight = true;
      try {
        if (!silent && document.getElementById('cfg-gh-token')) salvarConfigBackup();
        const cfg = loadBackupCfg();
        if (!gistCfgOk(cfg)) throw new Error('Configure token e Gist ID');
        const device = cfg.deviceName || 'aparelho';
        const fileDevice = nomeArquivoGistDispositivo(device);
        const filePrincipal = nomeArquivoGistPrincipal();
        const payload = montarPayloadBackup(device);
        const content = JSON.stringify(payload, null, 2);

        const body = {
          description: 'AutoCare backups (Gist secreto)',
          files: {
            [fileDevice]: { content },
            [filePrincipal]: { content }
          }
        };

        const res = await gistFetch('PATCH', body);
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || ('HTTP ' + res.status));
        }
        if (!silent) {
          toast('Backup enviado ao Gist (' + device + ')');
          await listarBackupsGist().catch(() => {});
        } else {
          console.log('AutoCare: gist sync enviado', device);
        }
      } catch (e) {
        console.error(e);
        if (!silent) toast('Gist: ' + (e.message || 'falha no envio'));
        throw e;
      } finally {
        _syncInFlight = false;
      }
    }

    async function baixarBackupGithub(opts = {}) {
      // restaura o arquivo deste aparelho, ou o principal
      const silent = !!opts.silent;
      if (_syncInFlight && !opts.force) return;
      _syncInFlight = true;
      try {
        if (!silent && document.getElementById('cfg-gh-token')) salvarConfigBackup();
        const cfg = loadBackupCfg();
        if (!gistCfgOk(cfg)) throw new Error('Configure token e Gist ID');
        const res = await gistFetch('GET');
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || ('HTTP ' + res.status));
        }
        const gist = await res.json();
        const files = gist.files || {};
        const prefer = [];
        const seen = new Set();
        const add = (f) => { if (f && files[f] && !seen.has(f)) { seen.add(f); prefer.push(f); } };
        add(nomeArquivoGistDispositivo(cfg.deviceName));
        add(nomeArquivoGistPrincipal());
        // demais arquivos AutoCare, mais recentes primeiro quando possível
        Object.keys(files)
          .filter(f => /\.json$/i.test(f) && /^AutoCare/i.test(f))
          .forEach(add);
        Object.keys(files).filter(f => /\.json$/i.test(f)).forEach(add);

        if (!prefer.length) throw new Error('Nenhum backup AutoCare no Gist');

        let parsed = null;
        let fname = null;
        const erros = [];
        for (const f of prefer) {
          try {
            const p = await lerArquivoGist(files[f]);
            if (p && (p.data || p.veiculos || p.app)) {
              parsed = p;
              fname = f;
              break;
            }
            erros.push(f + ': formato sem dados');
          } catch (e) {
            erros.push(f + ': ' + (e.message || 'erro'));
          }
        }
        if (!parsed) {
          throw new Error('Nenhum arquivo legível no Gist. ' + (erros[0] || ''));
        }
        const data = parsed.data || parsed;
        aplicarDadosBackup(data);
        if (!silent) toast('Restaurado de: ' + (parsed.deviceName || fname));
        else console.log('AutoCare: gist baixado', fname);
        atualizarSelectOficinasLogin();
        if (SESSION.role === 'admin') renderAdminConfig();
        else if (SESSION.role === 'dono' || SESSION.role === 'mecanica' || SESSION.role === 'lavagem') renderBackupUsuario();
      } catch (e) {
        console.error(e);
        if (!silent) toast('Gist: ' + (e.message || 'falha no download'));
        throw e;
      } finally {
        _syncInFlight = false;
      }
    }

    async function trazerBackupGist(idx) {
      const it = _gistListaCache[idx];
      if (!it) { toast('Item não encontrado — atualize a lista'); return; }
      if (!confirm('Restaurar o backup de “' + it.device + '” neste aparelho?\nOs dados locais serão substituídos.')) return;
      try {
        let parsed = it.parsed;
        if (!parsed || (!parsed.data && !parsed.veiculos)) {
          const res = await gistFetch('GET');
          const gist = await res.json();
          const meta = (gist.files || {})[it.filename];
          parsed = await lerArquivoGist(meta);
        }
        if (!parsed) throw new Error('Não foi possível ler o arquivo (truncado ou inválido)');
        aplicarDadosBackup(parsed.data || parsed);
        toast('Trazido: ' + it.device);
        atualizarSelectOficinasLogin();
        if (SESSION.role === 'admin') renderAdminConfig();
        else if (SESSION.role === 'dono' || SESSION.role === 'mecanica' || SESSION.role === 'lavagem') renderBackupUsuario();
        else await listarBackupsGist();
      } catch (e) {
        console.error(e);
        toast('Erro: ' + (e.message || 'falha'));
      }
    }

    function agendarSyncGithub() {
      const cfg = loadBackupCfg();
      if (!cfg.autoSync || !gistCfgOk(cfg)) return;
      if (_syncSkipNext) { _syncSkipNext = false; return; }
      clearTimeout(_syncTimer);
      _syncTimer = setTimeout(() => { enviarBackupGithub({ silent: true }); }, 2500);
    }

    async function sincronizarAoEntrar() {
      const cfg = loadBackupCfg();
      if (!cfg.autoSync || !gistCfgOk(cfg)) return;
      try {
        toast('Sincronizando com o Gist…');
        await baixarBackupGithub({ silent: true, force: true });
      } catch (e) {
        console.warn(e);
        try { await enviarBackupGithub({ silent: true }); } catch (e2) { console.warn(e2); }
      }
    }

    async function sincronizarAgora() {
      salvarConfigBackup();
      if (!gistCfgOk()) {
        toast('Configure token e Gist ID');
        return;
      }
      toast('Comparando com o Gist…');
      try {
        await listarBackupsGist();
        toast('Lista atualizada — use “Trazer este” ou envie este aparelho');
      } catch (e) {
        toast('Falha: ' + (e.message || 'sync'));
      }
    }

    function htmlCamposBackup() {
      const c = loadBackupCfg();
      const esc = (s) => String(s || '').replace(/"/g, '&quot;');
      return `
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:8px">📁 Google Drive</h3>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:12px">
            Arquivo: <strong>${APP_BACKUP_NAME}-backup-AAAA-MM-DD.json</strong>. Baixe e envie ao Drive, ou importe de volta.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button class="btn btn-primary btn-sm" onclick="exportarParaGoogleDrive()">⬇️ Baixar e abrir Drive</button>
            <button class="btn btn-outline btn-sm" onclick="exportarBackup()">Só baixar JSON</button>
            <button class="btn btn-outline btn-sm" onclick="document.getElementById('import-backup').click()">⬆️ Importar arquivo</button>
          </div>
        </div>

        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:8px">☁️ Nuvem GitHub (Gist)</h3>
          <p style="font-size:12px;color:var(--muted);margin-bottom:12px">
            Backup em um <strong>Gist secreto</strong>. Use o <strong>mesmo token e Gist ID</strong> nos aparelhos;
            cada um com um nome (ex.: iPhone, Notebook). Token: GitHub → Settings → Developer settings →
            Personal access tokens (permissão <code>gist</code>).
          </p>
          <div class="form-row">
            <div class="form-group">
              <label>Token (começa com ghp_ ou github_pat_)</label>
              <input type="password" id="cfg-gh-token" placeholder="ghp_…" autocomplete="off" value="${esc(c.githubToken)}" />
            </div>
            <div class="form-group">
              <label>Gist ID (código do Gist — não é o token)</label>
              <input type="text" id="cfg-gist-id" placeholder="ex: fe8874a4b9ac…" value="${esc(c.gistId)}" />
            </div>
          </div>
          <div class="form-group">
            <label>Nome deste aparelho</label>
            <input type="text" id="cfg-device-name" placeholder="ex: note_dell, iPhone" value="${esc(c.deviceName || '')}" />
            <p style="font-size:11px;color:var(--muted);margin-top:6px">
              Nos dois aparelhos: mesmo token + mesmo Gist ID. O nome aparece no backup para saber de qual dispositivo veio.
            </p>
          </div>
          <label style="display:flex;align-items:flex-start;gap:10px;font-size:13px;margin:12px 0;cursor:pointer">
            <input type="checkbox" id="cfg-auto-sync" ${c.autoSync ? 'checked' : ''} style="width:18px;height:18px;margin-top:2px" />
            <span>
              <strong>Sincronizar ao entrar / ao salvar</strong><br>
              <span style="color:var(--muted)">Ao login baixa o backup. Ao salvar dados e ao clicar em Sair, envia para o Gist.</span>
            </span>
          </label>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
            <button class="btn btn-outline btn-sm" onclick="salvarConfigBackup()">Salvar token / ID / aparelho</button>
            <button class="btn btn-primary btn-sm" onclick="sincronizarAgora()">Sincronizar (comparar)</button>
            <button class="btn btn-outline btn-sm" onclick="testarConexaoGist()">Testar conexão</button>
            <button class="btn btn-outline btn-sm" onclick="enviarBackupGithub()">Enviar backup ao GitHub</button>
            <button class="btn btn-outline btn-sm" onclick="baixarBackupGithub()">Baixar do GitHub e restaurar</button>
          </div>
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border)">
            <h4 style="font-size:13px;font-weight:600;margin-bottom:8px">Backups no GitHub — cada aparelho tem um arquivo. Escolha qual restaurar neste dispositivo.</h4>
            <div id="gist-lista-backups">
              <p style="font-size:13px;color:var(--muted)">Clique em “Sincronizar (comparar)” ou “Testar conexão” para listar.</p>
            </div>
          </div>
        </div>
      `;
    }

    function mostrarAjudaGithub() {
      alert([
        'AutoCare — Gist (igual ao Caixa Inteligente):',
        '',
        '1) Crie um Gist secreto no GitHub (pode ser um arquivo qualquer).',
        '2) Copie o ID do Gist (código na URL).',
        '3) Token com permissão gist.',
        '4) Mesmo token + mesmo Gist ID em todos os aparelhos.',
        '5) Nome diferente por aparelho (iPhone, note_dell…).',
        '6) Enviar este aparelho / Trazer este para restaurar.'
      ].join(String.fromCharCode(10)));
    }

    // ---------- Google Sign-In ----------
    // Substitua SEU_CLIENT_ID no data-client_id do HTML.
    // Crie OAuth 2.0 Client ID (tipo Web) em https://console.cloud.google.com/
    // Authorized JavaScript origins: http://localhost e o domínio do app.
    function onGoogleSignIn(response) {
      SESSION.google = null;
      toast('Login Google desativado até validação de token no servidor. Use apenas dados fictícios.');
    }

    // Expõe callback global para o GIS
    window.onGoogleSignIn = onGoogleSignIn;

    function fecharModal(id) {
      document.getElementById(id).classList.remove('show');
    }

    function fmtKm(n) { return (n || 0).toLocaleString('pt-BR'); }
    function fmtDate(iso) {
      if (!iso) return '—';
      const [y, m, d] = iso.split('-');
      return `${d}/${m}/${y}`;
    }

    // ---------- Identidade do dono (isolamento de dados por usuário) ----------
    // Nota: enquanto o app não tiver backend, isso separa os veículos por login
    // dentro do MESMO navegador/dispositivo. Não sincroniza entre aparelhos.
    function currentDonoId() {
      if (SESSION.google && SESSION.google.email) return 'g:' + SESSION.google.email.toLowerCase();
      return 'n:' + (SESSION.nome || '').trim().toLowerCase();
    }

    function garantirProprietarios() {
      if (!DB.proprietarios || typeof DB.proprietarios !== 'object') DB.proprietarios = {};
    }

    function perfilDonoAtual() {
      garantirProprietarios();
      const id = currentDonoId();
      if (!DB.proprietarios[id]) {
        DB.proprietarios[id] = {
          id,
          nome: SESSION.nome || '',
          telefone: '',
          email: (SESSION.google && SESSION.google.email) || '',
          cidade: '',
          uf: '',
          endereco: '',
          cpf: '',
          criadoEm: new Date().toISOString().slice(0, 10),
          atualizadoEm: null
        };
      }
      return DB.proprietarios[id];
    }

    function atualizarChipDono() {
      const el = document.getElementById('dono-user-name');
      if (el) el.textContent = SESSION.nome || 'Proprietário';
    }

    function renderDonoPerfil() {
      const el = document.getElementById('dono-perfil');
      if (!el) return;
      const p = perfilDonoAtual();
      const google = SESSION.google
        ? `<div class="card" style="background:#f8fafc;margin-bottom:12px">
            <div style="font-size:13px;color:var(--text-secondary)">
              Conta Google: <strong>${SESSION.google.email || '—'}</strong>
              ${SESSION.google.picture ? `<img src="${SESSION.google.picture}" alt="" style="width:28px;height:28px;border-radius:50%;vertical-align:middle;margin-left:8px">` : ''}
            </div>
          </div>`
        : '';
      el.innerHTML = `
        <div class="page-header">
          <div>
            <h2>Meu cadastro</h2>
            <p>Seus dados de contato como proprietário</p>
          </div>
        </div>
        ${google}
        <div class="card">
          <div class="form-group">
            <label>Nome completo *</label>
            <input type="text" id="pf-nome" value="${(p.nome || '').replace(/"/g, '&quot;')}" placeholder="Como aparece nos agendamentos" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Telefone / WhatsApp *</label>
              <input type="tel" id="pf-telefone" value="${(p.telefone || '').replace(/"/g, '&quot;')}" placeholder="(00) 90000-0000" />
            </div>
            <div class="form-group">
              <label>E-mail</label>
              <input type="email" id="pf-email" value="${(p.email || '').replace(/"/g, '&quot;')}" placeholder="seu@email.com" />
            </div>
          </div>
          <div class="form-group">
            <label>CPF (opcional)</label>
            <input type="text" id="pf-cpf" value="${(p.cpf || '').replace(/"/g, '&quot;')}" placeholder="000.000.000-00" maxlength="14" />
          </div>
          <div class="form-group">
            <label>Endereço</label>
            <input type="text" id="pf-endereco" value="${(p.endereco || '').replace(/"/g, '&quot;')}" placeholder="Rua, número, bairro" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Cidade</label>
              <input type="text" id="pf-cidade" value="${(p.cidade || '').replace(/"/g, '&quot;')}" placeholder="Sua cidade" />
            </div>
            <div class="form-group">
              <label>UF</label>
              <input type="text" id="pf-uf" value="${(p.uf || '').replace(/"/g, '&quot;')}" placeholder="RS" maxlength="2" style="text-transform:uppercase" />
            </div>
          </div>
          <p style="font-size:12px;color:var(--muted);margin:0 0 14px">
            Esses dados são usados nos agendamentos e para a oficina entrar em contato.
            ${p.atualizadoEm ? 'Última atualização: ' + p.atualizadoEm.replace('T', ' ').slice(0, 16) : 'Ainda não salvo nesta conta.'}
          </p>
          <button class="btn btn-primary btn-block" onclick="salvarPerfilDono()">Salvar meu cadastro</button>
        </div>`;
    }

    function salvarPerfilDono() {
      const nome = (document.getElementById('pf-nome')?.value || '').trim();
      const telefone = (document.getElementById('pf-telefone')?.value || '').trim();
      const email = (document.getElementById('pf-email')?.value || '').trim();
      const cpf = (document.getElementById('pf-cpf')?.value || '').trim();
      const endereco = (document.getElementById('pf-endereco')?.value || '').trim();
      const cidade = (document.getElementById('pf-cidade')?.value || '').trim();
      const uf = (document.getElementById('pf-uf')?.value || '').trim().toUpperCase();
      if (!nome) { toast('Informe seu nome'); return; }
      if (!telefone) { toast('Informe telefone ou WhatsApp'); return; }
      const idAntigo = currentDonoId();
      SESSION.nome = nome;
      // se mudou o nome e não é login Google, a chave do perfil muda
      const idNovo = currentDonoId();
      garantirProprietarios();
      let base = DB.proprietarios[idAntigo] || DB.proprietarios[idNovo] || {};
      if (idAntigo !== idNovo && DB.proprietarios[idAntigo]) {
        delete DB.proprietarios[idAntigo];
      }
      DB.proprietarios[idNovo] = {
        ...base,
        id: idNovo,
        nome,
        telefone,
        email,
        cpf,
        endereco,
        cidade,
        uf,
        atualizadoEm: new Date().toISOString()
      };
      // atualiza cliente em agendamentos pendentes deste dono
      (DB.agendamentos || []).forEach(a => {
        if (a.donoId === idAntigo || a.donoId === idNovo) {
          a.donoId = idNovo;
          a.cliente = nome;
          if (telefone) a.telefoneCliente = telefone;
        }
      });
      save();
      atualizarChipDono();
      toast('Cadastro atualizado');
      renderDonoPerfil();
    }
    function meusVeiculos() {
      const id = currentDonoId();
      // veículos sem donoId (dados antigos/demo) continuam visíveis pra não quebrar backups existentes
      return DB.veiculos.filter(v => !v.donoId || v.donoId === id);
    }

    // ---------- Fotos: compressão e leitura de odômetro por IA ----------
    function compressImageFile(file, maxW) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
          const img = new Image();
          img.onload = () => {
            const scale = Math.min(1, maxW / img.width);
            const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.6));
          };
          img.onerror = reject;
          img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    async function lerOdometroPorFoto(dataUrl) {
      try {
        const base64 = dataUrl.split(',')[1];
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'claude-sonnet-4-6',
            max_tokens: 20,
            messages: [{
              role: 'user', content: [
                { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } },
                { type: 'text', text: 'Leia o valor numérico do odômetro nesta foto. Responda apenas com o número inteiro de quilômetros, sem texto. Se não conseguir ler com confiança, responda NAO.' }
              ]
            }]
          })
        });
        const data = await res.json();
        const txt = (data.content || []).map(c => c.text || '').join('').trim();
        const n = parseInt(txt.replace(/\D/g, ''), 10);
        if (!txt || txt.toUpperCase().includes('NAO') || isNaN(n)) return null;
        return n;
      } catch (e) { return null; }
    }


    // ===================== CADASTRO + BIOMETRIA =====================
    let selectedCadRole = 'dono';
    const BIO_KEY = 'autocare_webauthn_v1';

    function temContasCadastradas() {
      garantirAcessoPins();
      if (DB.adminPin) return true;
      return Object.keys(DB.acessoPins || {}).length > 0;
    }

    function mostrarCadastro() {
      document.getElementById('login').style.display = 'none';
      document.getElementById('cadastro').style.display = 'flex';
      atualizarBioStatusCadastro();
      // reusa botão Google no cadastro se possível
      try {
        const wrap = document.getElementById('cad-google-btn');
        if (wrap && window.google && google.accounts && google.accounts.id) {
          wrap.innerHTML = '';
          google.accounts.id.renderButton(wrap, {
            type: 'standard', theme: 'outline', size: 'large', text: 'signup_with', width: 320
          });
        }
      } catch (e) {}
    }

    function mostrarLogin() {
      document.getElementById('cadastro').style.display = 'none';
      document.getElementById('login').style.display = 'flex';
      atualizarBotaoBiometriaLogin();
    }

    function selectCadRole(el) {
      document.querySelectorAll('#cad-role-grid .role-card').forEach(c => c.classList.remove('selected'));
      el.classList.add('selected');
      selectedCadRole = el.dataset.role;
      document.getElementById('cad-dono-extra').style.display = selectedCadRole === 'dono' ? 'block' : 'none';
      document.getElementById('cad-mec-extra').style.display = selectedCadRole === 'mecanica' ? 'block' : 'none';
    }

    function atualizarBioStatusCadastro() {
      const el = document.getElementById('cad-bio-status');
      const chk = document.getElementById('cad-bio');
      if (!el) return;
      if (!window.PublicKeyCredential) {
        el.textContent = 'Biometria não disponível neste navegador. Você poderá usar só o PIN.';
        if (chk) { chk.checked = false; chk.disabled = true; }
      } else {
        el.textContent = 'No iPhone/Android moderno, o sistema pode pedir Face ID ou digital ao ativar.';
        if (chk) chk.disabled = false;
      }
    }

    function loadBioStore() {
      try { return JSON.parse(localStorage.getItem(BIO_KEY) || '{}') || {}; } catch (e) { return {}; }
    }
    function saveBioStore(obj) {
      localStorage.setItem(BIO_KEY, JSON.stringify(obj));
    }

    function bufferToBase64(buf) {
      const bytes = new Uint8Array(buf);
      let s = '';
      bytes.forEach(b => s += String.fromCharCode(b));
      return btoa(s);
    }
    function base64ToBuffer(b64) {
      const s = atob(b64);
      const buf = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) buf[i] = s.charCodeAt(i);
      return buf.buffer;
    }

    async function registrarBiometria(userKey, displayName) {
      if (!window.PublicKeyCredential) return false;
      try {
        const challenge = crypto.getRandomValues(new Uint8Array(32));
        const userId = new TextEncoder().encode(userKey).slice(0, 32);
        const cred = await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: 'AutoCare', id: location.hostname || 'localhost' },
            user: { id: userId, name: userKey, displayName: displayName || userKey },
            pubKeyCredParams: [
              { alg: -7, type: 'public-key' },
              { alg: -257, type: 'public-key' }
            ],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'required',
              residentKey: 'preferred'
            },
            timeout: 90000
          }
        });
        if (!cred) return false;
        const store = loadBioStore();
        store[userKey] = {
          credId: bufferToBase64(cred.rawId),
          role: selectedCadRole || SESSION.role,
          nome: displayName,
          criadoEm: new Date().toISOString()
        };
        saveBioStore(store);
        return true;
      } catch (e) {
        console.warn('biometria', e);
        toast('Biometria não concluída: ' + (e.message || 'cancelado'));
        return false;
      }
    }

    async function verificarBiometria(userKey) {
      const store = loadBioStore();
      const entry = store[userKey];
      if (!entry || !entry.credId) return false;
      try {
        const challenge = crypto.getRandomValues(new Uint8Array(32));
        const assertion = await navigator.credentials.get({
          publicKey: {
            challenge,
            timeout: 90000,
            userVerification: 'required',
            allowCredentials: [{
              id: base64ToBuffer(entry.credId),
              type: 'public-key',
              transports: ['internal']
            }]
          }
        });
        return !!assertion;
      } catch (e) {
        console.warn('bio get', e);
        return false;
      }
    }

    function atualizarBotaoBiometriaLogin() {
      const btn = document.getElementById('login-bio-btn');
      if (!btn) return;
      const store = loadBioStore();
      const has = Object.keys(store).length > 0 && window.PublicKeyCredential;
      btn.style.display = has ? 'block' : 'none';
    }

    async function entrarComBiometria() {
      toast('Biometria desativada até implementação de autenticação segura.'); return;
      const store = loadBioStore();
      const keys = Object.keys(store);
      if (!keys.length) { toast('Nenhuma biometria cadastrada neste aparelho'); return; }
      // tenta a última / única chave
      let okKey = null;
      for (const k of keys) {
        if (await verificarBiometria(k)) { okKey = k; break; }
      }
      if (!okKey) { toast('Biometria não reconhecida ou cancelada'); return; }
      const entry = store[okKey];
      // preenche e entra sem PIN (já autenticado pelo aparelho)
      document.getElementById('login-nome').value = entry.nome || '';
      const role = entry.role || 'dono';
      selectedRole = role;
      document.querySelectorAll('#role-grid .role-card').forEach(c => {
        c.classList.toggle('selected', c.dataset.role === role);
      });
      if (role === 'mecanica') {
        document.getElementById('login-oficina-wrap').style.display = 'block';
        atualizarSelectOficinasLogin();
        if (okKey.startsWith('mec:')) {
          const ofId = okKey.slice(4);
          const sel = document.getElementById('login-oficina');
          if (sel) sel.value = ofId;
        }
      }
      // bypass PIN: marca sessão biométrica
      SESSION._bioOk = okKey;
      // pin dummy skip - call internal enter
      entrarAposAuth(entry.nome || 'Usuário', role, okKey.startsWith('mec:') ? okKey.slice(4) : null);
    }

    async function finalizarCadastro() {
      const nome = (document.getElementById('cad-nome')?.value || '').trim();
      const telefone = (document.getElementById('cad-telefone')?.value || '').trim();
      const email = (document.getElementById('cad-email')?.value || '').trim() ||
        (SESSION.google && SESSION.google.email) || '';
      const pin = (document.getElementById('cad-pin')?.value || '').trim();
      const pin2 = (document.getElementById('cad-pin2')?.value || '').trim();
      const role = selectedCadRole;
      if (role !== 'dono') { toast('Cadastro de estabelecimentos e administradores indisponível até autenticação segura no servidor.'); return; }

      if (!nome) { toast('Informe o nome'); return; }
      if (role !== 'admin' && !telefone) { toast('Informe telefone / WhatsApp'); return; }
      if (!pin || pin.length < 4) { toast('PIN com pelo menos 4 dígitos'); return; }
      if (pin !== pin2) { toast('Os PINs não conferem'); return; }

      garantirAcessoPins();
      let oficinaId = null;

      if (role === 'admin') {
        if (DB.adminPin) {
          toast('Já existe administrador. Use o login.');
          mostrarLogin();
          return;
        }
        DB.adminPin = hashPin(pin);
        DB.acessoPins['admin'] = DB.adminPin;
      } else if (role === 'mecanica') {
        const ofNome = (document.getElementById('cad-of-nome')?.value || '').trim();
        if (!ofNome) { toast('Informe o nome da oficina'); return; }
        const of = {
          id: uid(),
          nome: ofNome,
          razaoSocial: (document.getElementById('cad-of-razao')?.value || '').trim(),
          cnpj: (document.getElementById('cad-of-cnpj')?.value || '').trim(),
          email: email,
          contato: nome,
          telefone: (document.getElementById('cad-of-tel')?.value || telefone).trim(),
          endereco: (document.getElementById('cad-of-end')?.value || '').trim(),
          cidade: (document.getElementById('cad-of-cidade')?.value || '').trim(),
          uf: (document.getElementById('cad-of-uf')?.value || '').trim().toUpperCase(),
          especialidades: (document.getElementById('cad-of-esp')?.value || '').trim(),
          status: 'pendente',
          solicitadoPor: nome,
          solicitadoEm: new Date().toISOString().slice(0, 10),
          acessoPin: hashPin(pin),
          nota: null, lat: null, lng: null, cor: 'azul', logo: null
        };
        DB.oficinas.push(of);
        oficinaId = of.id;
        DB.acessoPins['mec:' + of.id] = hashPin(pin);
        toast('Oficina cadastrada — aguarde aprovação do admin para entrar na agenda');
      } else {
        // dono
        if (SESSION.google && SESSION.google.email) {
          SESSION.google = SESSION.google;
        } else if (email) {
          SESSION.google = SESSION.google || { email, name: nome };
        }
        SESSION.nome = nome;
        const p = perfilDonoAtual();
        p.nome = nome;
        p.telefone = telefone;
        p.email = email;
        p.cidade = (document.getElementById('cad-cidade')?.value || '').trim();
        p.uf = (document.getElementById('cad-uf')?.value || '').trim().toUpperCase();
        p.atualizadoEm = new Date().toISOString();
        const key = chaveAcessoLogin('dono', nome, null);
        DB.acessoPins[key] = hashPin(pin);
      }

      save();

      const userKey = role === 'admin' ? 'admin'
        : role === 'mecanica' ? ('mec:' + oficinaId)
        : chaveAcessoLogin('dono', nome, null);

      if (document.getElementById('cad-bio')?.checked) {
        const ok = await registrarBiometria(userKey, nome);
        if (ok) toast('Biometria ativada neste aparelho');
      }

      // preenche login e entra (mecânica pendente não entra na agenda)
      document.getElementById('login-nome').value = nome;
      document.getElementById('login-pin').value = pin;
      selectedRole = role;
      document.querySelectorAll('#role-grid .role-card').forEach(c => {
        c.classList.toggle('selected', c.dataset.role === role);
      });

      if (role === 'mecanica') {
        document.getElementById('cadastro').style.display = 'none';
        document.getElementById('login').style.display = 'flex';
        atualizarSelectOficinasLogin();
        toast('Cadastro enviado. Quando a oficina for aprovada, entre com PIN.');
        atualizarBotaoBiometriaLogin();
        return;
      }

      document.getElementById('cadastro').style.display = 'none';
      entrarAposAuth(nome, role, oficinaId);
    }

    /** Entrada após PIN ou biometria validados */

    // ===================== NOVIDADES + TUTORIAL =====================
    const APP_VERSION = '1.4.0';
    const NOVIDADES_KEY = 'autocare_novidades_lidas';
    const TUTORIAL_KEY = 'autocare_tutorial_feito';

    /** Sempre que houver correção ou feature nova, acrescente no TOPO com id único */
    const NOVIDADES = [
      {
        id: '2026-11-23-modo-media',
        data: '2026-11-23',
        titulo: 'Média parcial ou só tanque cheio',
        corpo: 'No cadastro de cada veículo você escolhe se a média km/L usa só tanques cheios (mais preciso) ou também abastecimentos parciais (estimativa).'
      },
      {
        id: '2026-10-29-nfe',
        data: '2026-10-29',
        titulo: 'Anexo de NF-e nas manutenções',
        corpo: 'No lançamento você pode anexar PDF ou foto da nota fiscal. Nos serviços da oficina, o proprietário também pode anexar a NF-e pelo histórico.'
      },
      {
        id: '2026-10-23-agendar-tipos',
        data: '2026-10-23',
        titulo: 'Agendar: mecânica ou lavagem',
        corpo: 'Na tela Onde agendar você filtra por Mecânica, Lavagem ou Todos e agenda no estabelecimento certo.'
      },
      {
        id: '2026-10-22-lavagem',
        data: '2026-10-22',
        titulo: 'Perfil Lavagem de carro',
        corpo: 'Novo tipo de acesso para lava-rápidos: agenda, serviços e cadastro com aprovação do admin — separado da mecânica.'
      },
      {
        id: '2026-10-22-media-cheio',
        data: '2026-10-22',
        titulo: 'Média de consumo corrigida',
        corpo: 'A média km/L agora só calcula entre dois tanques cheios, somando os litros dos parciais no intervalo. Nos parciais aparece só o km rodado.'
      },
      {
        id: '2026-10-22-data-abast',
        data: '2026-10-22',
        titulo: 'Data nos abastecimentos',
        corpo: 'Você pode lançar abastecimentos antigos escolhendo a data. O histórico fica em ordem cronológica.'
      },
      {
        id: '2026-10-16-combustivel-custos',
        data: '2026-10-16',
        titulo: 'Total de combustível em Custos',
        corpo: 'Na tela de custos aparece o total gasto com combustível no ano e no geral, sem listar cada abastecimento.'
      },
      {
        id: '2026-10-15-tanque-cheio',
        data: '2026-10-15',
        titulo: 'Marcar tanque cheio',
        corpo: 'No abastecimento há a opção Tanque cheio e a capacidade do tanque no cadastro do veículo (ex.: 60 L) para estimar autonomia.'
      },
      {
        id: '2026-10-02-novidades',
        data: '2026-10-02',
        titulo: 'Sino de novidades e tutorial',
        corpo: 'Use o 🔔 no topo para ver o que mudou no app e repetir o tutorial rápido.'
      }
    ];

    const TUTORIAL_PASSOS = [
      { icon: '👋', titulo: 'Bem-vindo ao AutoCare', texto: 'Gerencie veículos, abastecimentos, custos, manutenções e oficinas em um só lugar.' },
      { icon: '🚙', titulo: 'Cadastre seu veículo', texto: 'Em Veículos, informe marca, modelo, ano, placa, km e capacidade do tanque. Você pode buscar imagem do modelo.' },
      { icon: '⛽', titulo: 'Abastecimentos', texto: 'Lance litros, valor e km. Marque Tanque cheio quando completar — a média fica mais precisa. Pode registrar datas passadas.' },
      { icon: '💰', titulo: 'Custos', texto: 'IPVA, seguro e outros gastos. O total de combustível é calculado automaticamente a partir dos abastecimentos.' },
      { icon: '🛠️', titulo: 'Manutenções e oficinas', texto: 'Acompanhe preventivas, agende em oficinas e receba histórico com fotos quando a mecânica finalizar o serviço.' },
      { icon: '☁️', titulo: 'Backup', texto: 'Configure GitHub Gist para sincronizar entre celular e computador. Cada aparelho tem seu arquivo de backup.' }
    ];

    let _tutIdx = 0;

    function novidadesLidasIds() {
      try {
        const arr = JSON.parse(localStorage.getItem(NOVIDADES_KEY) || '[]');
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function salvarNovidadesLidas(ids) {
      try { localStorage.setItem(NOVIDADES_KEY, JSON.stringify(ids)); } catch (e) {}
    }

    function novidadesNaoLidas() {
      const lidas = new Set(novidadesLidasIds());
      return NOVIDADES.filter(n => !lidas.has(n.id));
    }

    function atualizarBadgeSino() {
      const n = novidadesNaoLidas().length;
      ['dono', 'mec', 'admin'].forEach(id => {
        const btn = document.getElementById('bell-' + id);
        const dot = document.getElementById('bell-dot-' + id);
        if (!btn || !dot) return;
        if (n > 0) {
          btn.classList.add('has-news');
          dot.textContent = n > 9 ? '9+' : String(n);
        } else {
          btn.classList.remove('has-news');
          dot.textContent = '0';
        }
      });
    }

    function abrirPainelNovidades() {
      const box = document.getElementById('lista-novidades');
      if (!box) return;
      const lidas = new Set(novidadesLidasIds());
      box.innerHTML = NOVIDADES.map(n => {
        const unread = !lidas.has(n.id);
        return `<div class="news-item${unread ? ' unread' : ''}">
          <div class="news-date">${fmtDate(n.data)}${unread ? ' · nova' : ''}</div>
          <div class="news-title">${n.titulo}</div>
          <div class="news-body">${n.corpo}</div>
        </div>`;
      }).join('');
      document.getElementById('modal-novidades').classList.add('show');
    }

    function marcarNovidadesLidas() {
      salvarNovidadesLidas(NOVIDADES.map(n => n.id));
      atualizarBadgeSino();
    }

    function tutorialFeito() {
      try { return localStorage.getItem(TUTORIAL_KEY) === '1'; } catch (e) { return false; }
    }

    function marcarTutorialFeito() {
      try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch (e) {}
    }

    function iniciarTutorial() {
      _tutIdx = 0;
      renderTutorialStep();
      document.getElementById('modal-tutorial').classList.add('show');
    }

    function renderTutorialStep() {
      const host = document.getElementById('tutorial-steps');
      const dots = document.getElementById('tutorial-dots');
      if (!host) return;
      const p = TUTORIAL_PASSOS[_tutIdx];
      host.innerHTML = `<div class="tutorial-step active">
        <div class="t-icon">${p.icon}</div>
        <h3>${p.titulo}</h3>
        <p>${p.texto}</p>
      </div>`;
      if (dots) {
        dots.innerHTML = TUTORIAL_PASSOS.map((_, i) =>
          `<span class="${i === _tutIdx ? 'on' : ''}"></span>`
        ).join('');
      }
      const prev = document.getElementById('tut-prev');
      const next = document.getElementById('tut-next');
      if (prev) prev.style.visibility = _tutIdx === 0 ? 'hidden' : 'visible';
      if (next) next.textContent = _tutIdx >= TUTORIAL_PASSOS.length - 1 ? 'Concluir' : 'Próximo';
    }

    function tutorialAnterior() {
      if (_tutIdx > 0) { _tutIdx--; renderTutorialStep(); }
    }

    function tutorialProximo() {
      if (_tutIdx >= TUTORIAL_PASSOS.length - 1) {
        marcarTutorialFeito();
        fecharModal('modal-tutorial');
        toast('Tutorial concluído');
        return;
      }
      _tutIdx++;
      renderTutorialStep();
    }

    function aposLoginNovidadesETutorial() {
      atualizarBadgeSino();
      const pendentes = novidadesNaoLidas();
      const precisaTut = !tutorialFeito();
      setTimeout(() => {
        if (pendentes.length) {
          abrirPainelNovidades();
        } else if (precisaTut) {
          iniciarTutorial();
        }
      }, 500);
    }

    function entrarAposAuth(nome, role, oficinaId) {
      if (role !== 'dono') { toast('Perfil não autorizado nesta versão de testes.'); return; }
      SESSION.role = role;
      SESSION.nome = nome;
      SESSION.oficinaId = oficinaId || null;
      SESSION.logadoEm = new Date().toISOString();
      salvarSessao();
      const _ne = document.getElementById('login-nome');
      if (_ne) _ne.readOnly = false;
      const _ban = document.getElementById('login-sessao-banner');
      if (_ban) _ban.remove();

      document.getElementById('login').style.display = 'none';
      document.getElementById('cadastro').style.display = 'none';

      if (role === 'dono') {
        document.getElementById('app-dono').classList.add('active');
        const p = perfilDonoAtual();
        if (p.nome) SESSION.nome = p.nome;
        else p.nome = nome;
        if (SESSION.google && SESSION.google.email && !p.email) p.email = SESSION.google.email;
        atualizarChipDono();
        if (!p.telefone) {
          toast('Complete seu cadastro (telefone)');
          mostrarTela('dono', 'perfil');
        } else {
          mostrarTela('dono', 'veiculos');
        }
      } else if (role === 'mecanica' || role === 'lavagem') {
        document.getElementById('app-mecanica').classList.add('active');
        document.getElementById('mec-user-name').textContent = nome;
        const of = DB.oficinas.find(o => o.id === SESSION.oficinaId);
        const lab = (typeof labelsEstabelecimento === 'function')
          ? labelsEstabelecimento(role, of)
          : { badge: '🔧 ' + (of ? of.nome : 'Oficina') };
        document.getElementById('mec-oficina-badge').textContent = lab.badge;
        mostrarTela('mecanica', 'agenda');
      } else if (role === 'admin') {
        document.getElementById('app-admin').classList.add('active');
        document.getElementById('admin-user-name').textContent = nome;
        mostrarTela('admin', 'oficinas');
      }

      if (typeof tentarSyncAoLogar === 'function') tentarSyncAoLogar();
      else if (typeof agendarSyncGithub === 'function') agendarSyncGithub();
      if (typeof aposLoginNovidadesETutorial === 'function') aposLoginNovidadesETutorial();
    }

    // ===================== LOGIN / PERFIS =====================
    let selectedRole = 'dono';

    function tipoEstabelecimentoDoRole(role) {
      if (role === 'lavagem') return 'lavagem';
      if (role === 'mecanica') return 'mecanica';
      return null;
    }

    function labelsEstabelecimento(role, of) {
      const isLav = role === 'lavagem' || (of && of.tipo === 'lavagem');
      return {
        isLav,
        badge: isLav ? ('🫧 ' + (of ? of.nome : 'Lavagem')) : ('🔧 ' + (of ? of.nome : 'Oficina'))
      };
    }

    function selectRole(el) {
      document.querySelectorAll('#role-grid .role-card').forEach(c => c.classList.remove('selected'));
      el.classList.add('selected');
      selectedRole = el.dataset.role;
      const wrap = document.getElementById('login-oficina-wrap');
      if (selectedRole === 'mecanica' || selectedRole === 'lavagem') {
        wrap.style.display = 'block';
        const lab = document.getElementById('login-oficina-label');
        const btn = document.getElementById('btn-cad-estab');
        if (selectedRole === 'lavagem') {
          if (lab) lab.textContent = 'Lavagem aprovada';
          if (btn) btn.textContent = '📝 Cadastrar minha lavagem (aguardará aprovação)';
        } else {
          if (lab) lab.textContent = 'Oficina / mecânica aprovada';
          if (btn) btn.textContent = '📝 Cadastrar minha oficina (aguardará aprovação)';
        }
        atualizarSelectOficinasLogin();
      } else {
        wrap.style.display = 'none';
      }
    }

    function oficinasAprovadas(tipoFiltro) {
      return DB.oficinas.filter(o => {
        if ((o.status || 'aprovada') !== 'aprovada') return false;
        const t = o.tipo || 'mecanica';
        if (tipoFiltro === 'lavagem') return t === 'lavagem';
        if (tipoFiltro === 'mecanica') return t === 'mecanica' || !o.tipo;
        return true;
      });
    }

    function atualizarSelectOficinasLogin() {
      const sel = document.getElementById('login-oficina');
      if (!sel) return;
      const tipo = tipoEstabelecimentoDoRole(selectedRole) || 'mecanica';
      const aprovadas = oficinasAprovadas(tipo);
      const nome = tipo === 'lavagem' ? 'lavagem' : 'oficina';
      if (aprovadas.length === 0) {
        sel.innerHTML = '<option value="">Nenhuma ' + nome + ' aprovada — cadastre a sua abaixo</option>';
      } else {
        sel.innerHTML = aprovadas.map(o =>
          `<option value="${o.id}">${o.nome}${o.cidade ? ' · ' + o.cidade : ''}</option>`
        ).join('');
      }
    }

    /** Hash simples (não é criptografia bancária — só dificulta leitura casual no localStorage) */
    function hashPin(pin) {
      const s = String(pin || '');
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return 'p' + (h >>> 0).toString(16);
    }

    function chaveAcessoLogin(role, nome, oficinaId) {
      if (role === 'admin') return 'admin';
      if (role === 'mecanica') return 'mec:' + (oficinaId || '');
      if (role === 'lavagem') return 'lav:' + (oficinaId || '');
      // dono: prioriza Google
      if (SESSION.google && SESSION.google.email) return 'dono:g:' + SESSION.google.email.toLowerCase();
      return 'dono:n:' + (nome || '').trim().toLowerCase();
    }

    function garantirAcessoPins() {
      if (!DB.acessoPins || typeof DB.acessoPins !== 'object') DB.acessoPins = {};
    }

    /** Valida ou cria PIN. Retorna false se bloqueou o login. */
    function validarPinAcesso(role, nome, oficinaId) {
      if (role !== 'dono') { toast('Acesso privilegiado indisponível.'); return false; }
      const pin = (document.getElementById('login-pin')?.value || '').trim();
      if (!pin || pin.length < 4) {
        toast('Informe um PIN com pelo menos 4 dígitos');
        return false;
      }
      garantirAcessoPins();

      if (role === 'admin') {
        if (!DB.adminPin) {
          const conf = prompt('Confirme o PIN de administrador (primeiro acesso):');
          if (conf !== pin) { toast('PIN não confere'); return false; }
          DB.adminPin = hashPin(pin);
          DB.acessoPins['admin'] = DB.adminPin;
          save();
          toast('PIN de administrador criado');
          return true;
        }
        // aceita hash novo ou PIN antigo em texto puro (migração)
        if (DB.adminPin === pin || DB.adminPin === hashPin(pin)) {
          if (DB.adminPin === pin) { DB.adminPin = hashPin(pin); save(); }
          return true;
        }
        toast('PIN de administrador incorreto');
        return false;
      }

      const key = chaveAcessoLogin(role, nome, oficinaId);
      const salvo = DB.acessoPins[key];
      if (!salvo) {
        const conf = prompt('Primeiro acesso desta conta.\nConfirme o PIN para criar:');
        if (conf !== pin) { toast('PIN não confere — tente de novo'); return false; }
        DB.acessoPins[key] = hashPin(pin);
        // PIN da oficina (mecânica) também no cadastro da oficina
        if (role === 'mecanica' && oficinaId) {
          const of = DB.oficinas.find(o => o.id === oficinaId);
          if (of) of.acessoPin = hashPin(pin);
        }
        save();
        toast('PIN criado para esta conta');
        return true;
      }
      if (salvo === hashPin(pin) || salvo === pin) {
        if (salvo === pin) { DB.acessoPins[key] = hashPin(pin); save(); }
        return true;
      }
      toast('PIN incorreto');
      return false;
    }

    function fazerLogin() {
      if (selectedRole !== 'dono') { toast('Acesso privilegiado bloqueado até implantação do servidor de autenticação.'); return; }
      const nome = (document.getElementById('login-nome').value || '').trim();
      if (!nome) { toast('Informe seu nome'); return; }

      // Proprietário: recomenda Google (não bloqueia se já tem PIN da conta)
      if (selectedRole === 'dono' && !(SESSION.google && SESSION.google.email)) {
        // aviso só informativo — PIN ainda protege
      }

      let oficinaId = null;
      if (selectedRole === 'mecanica' || selectedRole === 'lavagem') {
        oficinaId = document.getElementById('login-oficina').value;
        const nomeTipo = selectedRole === 'lavagem' ? 'lavagem' : 'oficina';
        if (!oficinaId) {
          toast('Selecione uma ' + nomeTipo + ' aprovada ou cadastre a sua');
          return;
        }
        const of = DB.oficinas.find(o => o.id === oficinaId);
        if (!of || (of.status && of.status !== 'aprovada')) {
          toast('Este estabelecimento ainda não foi aprovado pelo administrador');
          return;
        }
        const tipoOf = of.tipo || 'mecanica';
        if (selectedRole === 'lavagem' && tipoOf !== 'lavagem') {
          toast('Selecione um estabelecimento do tipo Lavagem');
          return;
        }
        if (selectedRole === 'mecanica' && tipoOf === 'lavagem') {
          toast('Selecione uma oficina/mecânica');
          return;
        }
      }

      if (!validarPinAcesso(selectedRole, nome, oficinaId)) return;

      entrarAposAuth(nome, selectedRole, oficinaId);

      // multi-dispositivo: puxa nuvem se auto-sync estiver ligado
      setTimeout(() => { sincronizarAoEntrar().catch(() => {}); }, 300);
    }

    async function sair() {
      // backup no Gist ao sair (se estiver configurado) para não esquecer
      const cfg = loadBackupCfg();
      if (gistCfgOk(cfg)) {
        try {
          toast('Salvando backup no GitHub…');
          await enviarBackupGithub({ silent: true });
          toast('Backup no GitHub ok · até logo');
        } catch (e) {
          console.warn(e);
          toast('Saída ok · backup no GitHub falhou (confira token/Gist)');
        }
      }

      document.getElementById('app-dono').classList.remove('active');
      document.getElementById('app-mecanica').classList.remove('active');
      document.getElementById('app-admin').classList.remove('active');
      document.getElementById('login').style.display = 'flex';
      SESSION = { role: null, nome: '', oficinaId: null, google: null };
      limparSessaoSalva();
      windowFiltroVeiculoId = null;
      const nomeElS = document.getElementById('login-nome');
      if (nomeElS) { nomeElS.value = ''; nomeElS.readOnly = false; }
      const banS = document.getElementById('login-sessao-banner');
      if (banS) banS.remove();
      const pinEl = document.getElementById('login-pin');
      if (pinEl) pinEl.value = '';
      atualizarSelectOficinasLogin();
      if (typeof atualizarBotaoBiometriaLogin === 'function') atualizarBotaoBiometriaLogin();
    }

    function mostrarTela(perfil, tela) {
      document.querySelectorAll(`#app-${perfil} .screen`).forEach(s => s.classList.remove('active'));
      const screen = document.getElementById(`${perfil}-${tela}`);
      if (screen) screen.classList.add('active');

      document.querySelectorAll(`#nav-${perfil} button`).forEach(b => b.classList.remove('active'));
      const btn = document.querySelector(`#nav-${perfil} button[data-tela="${tela}"]`);
      if (btn) btn.classList.add('active');

      if (perfil === 'dono') {
        if (tela === 'veiculos') renderDonoVeiculos();
        if (tela === 'oficinas') renderDonoOficinas();
        if (tela === 'abastecimento') renderDonoAbastecimento();
        if (tela === 'custos') renderDonoCustos();
        if (tela === 'manutencao') renderDonoManutencao();
        if (tela === 'agendar') renderDonoAgendar();
        if (tela === 'perfil') renderDonoPerfil();
        if (tela === 'backup') renderBackupUsuario();
      } else if (perfil === 'mecanica') {
        if (tela === 'agenda') renderMecanicaAgenda();
        if (tela === 'novo-agendamento') renderMecanicaNovoAgendamento();
        if (tela === 'catalogo') renderMecanicaCatalogo();
        if (tela === 'servicos') renderMecanicaServicos();
        if (tela === 'novo-servico') renderMecanicaNovoServico();
        if (tela === 'financeiro') renderMecanicaFinanceiro();
        if (tela === 'minha-oficina') renderMecanicaMinhaOficina();
        if (tela === 'backup') renderBackupUsuario();
      } else if (perfil === 'admin') {
        if (tela === 'oficinas') renderAdminOficinas();
        if (tela === 'resumo') renderAdminResumo();
        if (tela === 'config') renderAdminConfig();
      }
    }

    // ===================== ADMIN — OFICINAS + APROVAÇÃO =====================
    function statusBadge(st) {
      const s = st || 'aprovada';
      if (s === 'pendente') return '<span class="status warn">pendente</span>';
      if (s === 'rejeitada') return '<span class="status late">rejeitada</span>';
      return '<span class="status ok">aprovada</span>';
    }

    function renderAdminOficinas() {
      const el = document.getElementById('admin-oficinas');
      const pendentes = DB.oficinas.filter(o => o.status === 'pendente');
      const outras = DB.oficinas.filter(o => o.status !== 'pendente');
      let html = `
        <div class="page-header">
          <div>
            <h2>Oficinas</h2>
            <p>${DB.oficinas.length} no total · ${pendentes.length} aguardando aprovação</p>
          </div>
          <button class="btn btn-primary" onclick="abrirModalOficina()">+ Nova oficina</button>
        </div>`;

      if (pendentes.length) {
        html += `<div class="card" style="border-color:#fbbf24;background:#fffbeb">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px">⏳ Solicitações pendentes</h3>`;
        pendentes.forEach(o => {
          html += cardOficinaAdmin(o, true);
        });
        html += `</div>`;
      }

      if (DB.oficinas.length === 0) {
        html += `<div class="card empty-state">
          <div class="empty-icon">🏢</div>
          <p>Nenhuma oficina ainda.<br>Mecânicos podem se cadastrar pelo app; você aprova aqui.</p>
        </div>`;
      } else if (outras.length) {
        html += `<div class="page-header" style="margin-top:8px;margin-bottom:12px">
          <div><h2 style="font-size:16px">Todas as oficinas</h2></div>
        </div>`;
        outras.forEach(o => { html += `<div class="card">${cardOficinaAdmin(o, false)}</div>`; });
      }
      el.innerHTML = html;
    }

    function cardOficinaAdmin(o, inline) {
      const local = [o.endereco, o.cidade, o.uf].filter(Boolean).join(' · ') || o.distancia || '—';
      const extra = [
        o.razaoSocial ? 'Razão: ' + o.razaoSocial : '',
        o.cnpj ? 'CNPJ: ' + o.cnpj : '',
        o.email || '',
        o.solicitadoPor ? 'Solicitado por: ' + o.solicitadoPor : '',
        o.solicitadoEm ? 'em ' + fmtDate(o.solicitadoEm) : ''
      ].filter(Boolean).join(' · ');
      const acoesPend = o.status === 'pendente' ? `
        <button class="btn btn-sm btn-success" onclick="aprovarOficina('${o.id}')">Aprovar</button>
        <button class="btn btn-sm btn-outline" style="color:var(--danger);border-color:#fecaca" onclick="rejeitarOficina('${o.id}')">Rejeitar</button>
      ` : '';
      return `
        <div style="${inline ? 'padding:12px 0;border-bottom:1px solid var(--border)' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
            <div style="flex:1">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <h3 style="font-size:16px;font-weight:600">${o.nome}</h3>
                ${statusBadge(o.status)}
                ${o.nota != null && o.nota !== '' ? `<span class="status ok">${o.nota} ★</span>` : ''}
              </div>
              <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">
                ${o.contato ? o.contato + ' · ' : ''}${o.telefone || ''}
              </div>
              <div style="font-size:13px;color:var(--muted);margin-top:2px">${local}</div>
              ${extra ? `<div style="font-size:12px;color:var(--muted);margin-top:4px">${extra}</div>` : ''}
              ${o.especialidades ? `<div style="font-size:12px;color:var(--text-secondary);margin-top:4px">${o.especialidades}</div>` : ''}
              ${o.motivoRejeicao ? `<div style="font-size:12px;color:var(--danger);margin-top:4px">Motivo: ${o.motivoRejeicao}</div>` : ''}
            </div>
            <div class="actions-row" style="flex-wrap:wrap">
              ${acoesPend}
              <button class="btn btn-sm btn-outline btn-icon" title="Editar" onclick="abrirModalOficina('${o.id}')">✏️</button>
              <button class="btn btn-sm btn-outline btn-icon" title="Excluir" onclick="excluirOficina('${o.id}')">🗑️</button>
            </div>
          </div>
        </div>`;
    }

    function abrirCadastroOficinaPublico() {
      const nomeLogin = (document.getElementById('login-nome').value || '').trim();
      abrirModalOficina(null, 'publico');
      if (nomeLogin) document.getElementById('o-contato').value = nomeLogin;
      const ot = document.getElementById('o-tipo');
      if (ot) ot.value = (selectedRole === 'lavagem') ? 'lavagem' : 'mecanica';
      const tit = document.getElementById('modal-oficina-titulo');
      if (tit && selectedRole === 'lavagem') tit.textContent = 'Cadastrar minha lavagem';
    }

    function abrirModalOficina(id = null, mode = 'admin') {
      document.getElementById('o-id').value = id || '';
      document.getElementById('o-mode').value = mode;
      const titulo = document.getElementById('modal-oficina-titulo');
      const hint = document.getElementById('modal-oficina-hint');
      const notaWrap = document.getElementById('o-nota-wrap');
      const btn = document.getElementById('o-btn-salvar');

      const isPublic = mode === 'publico' && !id;
      const isMec = mode === 'mecanica';
      hint.style.display = isPublic ? 'block' : 'none';
      notaWrap.style.display = (isPublic || isMec) ? 'none' : 'block';
      btn.textContent = isPublic ? 'Enviar para aprovação' : 'Salvar';

      const fields = ['o-nome','o-razao','o-cnpj','o-email','o-contato','o-telefone','o-nota','o-endereco','o-cidade','o-uf','o-especialidades','o-lat','o-lng','o-tipo'];
      fields.forEach(f => { const el = document.getElementById(f); if (el) el.value = ''; });
      pendingLogoOficina = null;
      limparLogoOficina();
      montarPaletaGrid('azul');

      if (id) {
        const o = DB.oficinas.find(x => x.id === id);
        if (!o) return;
        titulo.textContent = mode === 'mecanica' ? 'Editar dados da oficina' : 'Editar Oficina';
        document.getElementById('o-nome').value = o.nome || '';
        const ot = document.getElementById('o-tipo'); if (ot) ot.value = o.tipo || 'mecanica';
        document.getElementById('o-razao').value = o.razaoSocial || '';
        document.getElementById('o-cnpj').value = o.cnpj || '';
        document.getElementById('o-email').value = o.email || '';
        document.getElementById('o-contato').value = o.contato || '';
        document.getElementById('o-telefone').value = o.telefone || '';
        document.getElementById('o-nota').value = o.nota ?? '';
        document.getElementById('o-endereco').value = o.endereco || o.distancia || '';
        document.getElementById('o-cidade').value = o.cidade || '';
        document.getElementById('o-uf').value = o.uf || '';
        document.getElementById('o-especialidades').value = o.especialidades || '';
        document.getElementById('o-lat').value = o.lat != null ? o.lat : '';
        document.getElementById('o-lng').value = o.lng != null ? o.lng : '';
        pendingLogoOficina = o.logo || null;
        const prev = document.getElementById('o-logo-preview');
        if (prev) {
          prev.innerHTML = o.logo
            ? `<img src="${o.logo}" alt="logo" style="max-height:80px;border-radius:8px" />`
            : '📷 Toque para importar logo';
        }
        montarPaletaGrid(o.cor || 'azul');
        // preserva mode (admin ou mecanica)
        document.getElementById('o-mode').value = mode === 'mecanica' ? 'mecanica' : 'admin';
        hint.style.display = 'none';
        notaWrap.style.display = mode === 'mecanica' ? 'none' : 'block';
        btn.textContent = 'Salvar';
      } else {
        titulo.textContent = isPublic ? 'Cadastrar minha oficina' : 'Nova oficina (admin)';
        montarPaletaGrid('azul');
      }
      document.getElementById('modal-oficina').classList.add('show');
    }

    function lerFormOficina() {
      const latRaw = document.getElementById('o-lat').value;
      const lngRaw = document.getElementById('o-lng').value;
      return {
        tipo: (document.getElementById('o-tipo')?.value || 'mecanica'),
        nome: document.getElementById('o-nome').value.trim(),
        razaoSocial: document.getElementById('o-razao').value.trim(),
        cnpj: document.getElementById('o-cnpj').value.trim(),
        email: document.getElementById('o-email').value.trim(),
        contato: document.getElementById('o-contato').value.trim(),
        telefone: document.getElementById('o-telefone').value.trim(),
        notaRaw: document.getElementById('o-nota').value,
        endereco: document.getElementById('o-endereco').value.trim(),
        cidade: document.getElementById('o-cidade').value.trim(),
        uf: document.getElementById('o-uf').value.trim().toUpperCase(),
        especialidades: document.getElementById('o-especialidades').value.trim(),
        cor: document.getElementById('o-cor').value || 'azul',
        logo: pendingLogoOficina,
        lat: latRaw === '' ? null : parseFloat(latRaw),
        lng: lngRaw === '' ? null : parseFloat(lngRaw),
      };
    }

    function salvarOficina() {
      const id = document.getElementById('o-id').value;
      const mode = document.getElementById('o-mode').value;
      const f = lerFormOficina();
      const nota = f.notaRaw === '' ? null : parseFloat(f.notaRaw);

      if (!f.nome) { toast('Informe o nome fantasia'); return; }
      if (!f.contato) { toast('Informe o responsável'); return; }
      if (!f.telefone) { toast('Informe o telefone'); return; }
      if (mode === 'publico' && !f.endereco) { toast('Informe o endereço'); return; }
      if (nota != null && (isNaN(nota) || nota < 0 || nota > 5)) {
        toast('Nota deve ser entre 0 e 5'); return;
      }

      if (id) {
        const o = DB.oficinas.find(x => x.id === id);
        if (!o) { toast('Oficina não encontrada'); return; }
        Object.assign(o, {
          tipo: f.tipo || 'mecanica', nome: f.nome, razaoSocial: f.razaoSocial, cnpj: f.cnpj, email: f.email,
          contato: f.contato, telefone: f.telefone, nota,
          endereco: f.endereco, cidade: f.cidade, uf: f.uf, especialidades: f.especialidades,
          cor: f.cor, logo: f.logo, lat: f.lat, lng: f.lng
        });
        toast('Oficina atualizada');
      } else if (mode === 'publico') {
        DB.oficinas.push({
          id: uid(),
          nome: f.nome, razaoSocial: f.razaoSocial, cnpj: f.cnpj, email: f.email,
          contato: f.contato, telefone: f.telefone, nota: null,
          endereco: f.endereco, cidade: f.cidade, uf: f.uf, especialidades: f.especialidades,
          cor: f.cor, logo: f.logo, lat: f.lat, lng: f.lng,
          status: 'pendente',
          solicitadoPor: f.contato || (document.getElementById('login-nome').value || 'Solicitante'),
          solicitadoEm: new Date().toISOString().slice(0, 10),
          motivoRejeicao: ''
        });
        toast('Cadastro enviado! Aguarde aprovação do administrador');
      } else {
        DB.oficinas.push({
          id: uid(),
          nome: f.nome, razaoSocial: f.razaoSocial, cnpj: f.cnpj, email: f.email,
          contato: f.contato, telefone: f.telefone, nota,
          endereco: f.endereco, cidade: f.cidade, uf: f.uf, especialidades: f.especialidades,
          cor: f.cor, logo: f.logo, lat: f.lat, lng: f.lng,
          status: 'aprovada',
          solicitadoPor: 'Admin',
          solicitadoEm: new Date().toISOString().slice(0, 10)
        });
        toast('Oficina cadastrada e aprovada');
      }
      save();
      fecharModal('modal-oficina');
      if (SESSION.role === 'admin') renderAdminOficinas();
      if (SESSION.role === 'mecanica') renderMecanicaMinhaOficina();
      atualizarSelectOficinasLogin();
    }

    function aprovarOficina(id) {
      const o = DB.oficinas.find(x => x.id === id);
      if (!o) return;
      o.status = 'aprovada';
      o.motivoRejeicao = '';
      save();
      toast('Oficina aprovada — já pode entrar no app');
      renderAdminOficinas();
      atualizarSelectOficinasLogin();
    }

    function rejeitarOficina(id) {
      const o = DB.oficinas.find(x => x.id === id);
      if (!o) return;
      const motivo = prompt('Motivo da rejeição (opcional):') || '';
      o.status = 'rejeitada';
      o.motivoRejeicao = motivo.trim();
      save();
      toast('Cadastro rejeitado');
      renderAdminOficinas();
      atualizarSelectOficinasLogin();
    }

    function excluirOficina(id) {
      if (!confirm('Excluir esta oficina? Agendamentos vinculados permanecem no histórico.')) return;
      DB.oficinas = DB.oficinas.filter(o => o.id !== id);
      save();
      toast('Oficina excluída');
      renderAdminOficinas();
      atualizarSelectOficinasLogin();
    }

    function renderAdminResumo() {
      const el = document.getElementById('admin-resumo');
      const pend = DB.oficinas.filter(o => o.status === 'pendente').length;
      const apr = DB.oficinas.filter(o => (o.status || 'aprovada') === 'aprovada').length;
      el.innerHTML = `
        <div class="page-header">
          <div><h2>Resumo do sistema</h2><p>Visão geral da base</p></div>
        </div>
        <div class="card">
          <div class="list-item"><div><strong>Oficinas (aprovadas)</strong></div><span class="km-badge">${apr}</span></div>
          <div class="list-item"><div><strong>Oficinas pendentes</strong></div><span class="km-badge">${pend}</span></div>
          <div class="list-item"><div><strong>Veículos</strong></div><span class="km-badge">${DB.veiculos.length}</span></div>
          <div class="list-item"><div><strong>Abastecimentos</strong></div><span class="km-badge">${DB.abastecimentos.length}</span></div>
          <div class="list-item"><div><strong>Agendamentos</strong></div><span class="km-badge">${DB.agendamentos.length}</span></div>
          <div class="list-item"><div><strong>Serviços registrados</strong></div><span class="km-badge">${DB.servicos.length}</span></div>
          <div class="list-item"><div><strong>Notificações</strong></div><span class="km-badge">${(DB.notificacoes||[]).length}</span></div>
        </div>
      `;
    }

    function renderAdminConfig() {
      const el = document.getElementById('admin-config');
      el.innerHTML = `
        <div class="page-header">
          <div><h2>Configurações do App</h2><p>Backup, dados de teste e segurança</p></div>
        </div>
        ${htmlCamposBackup()}
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px">📦 Dados de demonstração</h3>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:12px">
            Carrega oficinas, veículos e exemplos para testar o fluxo completo.
          </p>
          <button class="btn btn-outline btn-sm" onclick="carregarDemo()">Carregar demonstração</button>
        </div>
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px">🔐 PIN do administrador</h3>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:12px">
            ${DB.adminPin ? 'PIN já definido. Você pode alterá-lo.' : 'Nenhum PIN definido ainda.'}
          </p>
          <button class="btn btn-outline btn-sm" onclick="alterarAdminPin()">Alterar / definir PIN</button>
        </div>
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px">🔑 Login Google</h3>
          <p style="font-size:13px;color:var(--text-secondary)">
            Client ID Google já configurado no app.
            Origens: <code>http://localhost:5500</code> e <code>https://fernandocopatti.github.io</code>.
          </p>
        </div>
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px;color:var(--danger)">Zona de perigo</h3>
          <p style="font-size:13px;color:var(--text-secondary);margin-bottom:12px">
            Apaga todos os dados. A base fica vazia (sem exemplos).
          </p>
          <button class="btn btn-outline btn-sm" style="color:var(--danger);border-color:#fecaca" onclick="limparBase()">Limpar base (zerar tudo)</button>
        </div>
      `;
    }

    function alterarAdminPin() {
      const novo = prompt('Novo PIN do administrador (mín. 4 dígitos):');
      if (!novo || novo.trim().length < 4) { toast('PIN inválido'); return; }
      DB.adminPin = novo.trim();
      save();
      toast('PIN atualizado');
      renderAdminConfig();
    }

    
    // ===================== BACKUP (Proprietário e Mecânica) =====================
    function renderBackupUsuario() {
      const el = document.getElementById(SESSION.role === 'mecanica' ? 'mecanica-backup' : 'dono-backup');
      if (!el) return;
      el.innerHTML = `
        <div class="page-header">
          <div>
            <h2>Backup</h2>
            <p>Google Drive e GitHub — arquivo com nome AutoCare</p>
          </div>
        </div>
        ${htmlCamposBackup()}
        <div class="card">
          <p style="font-size:12px;color:var(--muted);margin:0">
            Configurações ficam neste navegador. Token do GitHub não é enviado a servidores do AutoCare —
            só para a API do GitHub quando você clica em Enviar/Baixar.
          </p>
        </div>
      `;
    }

// ===================== DONO — NOTIFICAÇÕES =====================
    function notificacoesDoDono() {
      const id = currentDonoId();
      const nome = SESSION.nome || '';
      return (DB.notificacoes || []).filter(n =>
        (n.donoId && n.donoId === id) ||
        (!n.donoId && n.cliente && nome && eqCI(n.cliente, nome))
      );
    }

    function gerarAlertasPreventivasKm() {
      if (!DB.notificacoes) DB.notificacoes = [];
      const id = currentDonoId();
      const hoje = new Date().toISOString().slice(0, 10);
      meusVeiculos().forEach(v => {
        const plano = getPreventivas(v);
        plano.forEach(p => {
          const ultima = (DB.ultimaManutencao[v.id] || {})[p.nome] || 0;
          const proxima = ultima > 0 ? ultima + p.intervaloKm : (Math.floor(v.km / p.intervaloKm) + 1) * p.intervaloKm;
          const falta = proxima - v.km;
          [500, 200].forEach(limiar => {
            if (falta > 0 && falta <= limiar) {
              const chave = 'prev-' + v.id + '-' + p.nome + '-' + limiar + '-' + proxima;
              const ja = DB.notificacoes.some(n => n.chave === chave);
              if (!ja) {
                DB.notificacoes.unshift({
                  id: uid(),
                  chave,
                  donoId: id,
                  veiculoId: v.id,
                  texto: '⚠️ Faltam ' + fmtKm(falta) + ' km para "' + p.nome + '" no ' + v.modelo + ' (vencimento aos ' + fmtKm(proxima) + ' km).',
                  lida: false,
                  criadaEm: new Date().toISOString(),
                  tipo: 'preventiva',
                  limiar
                });
              }
            }
          });
        });
      });
    }

    function bannerNotificacoes() {
      gerarAlertasPreventivasKm();
      const list = notificacoesDoDono().filter(n => !n.lida).slice(0, 8);
      if (!list.length) return '';
      return `<div class="card" style="border-color:#bfdbfe;background:#eff6ff">
        <h3 style="font-size:14px;font-weight:600;margin-bottom:8px">🔔 Notificações</h3>
        ${list.map(n => `<div style="font-size:13px;padding:6px 0;border-bottom:1px solid #dbeafe">${n.texto}</div>`).join('')}
        <button class="btn btn-sm btn-outline" style="margin-top:10px" onclick="marcarNotifsLidas()">Marcar como lidas</button>
      </div>`;
    }

    function marcarNotifsLidas() {
      const id = currentDonoId();
      const nome = (SESSION.nome || '').toLowerCase();
      (DB.notificacoes || []).forEach(n => {
        if ((n.donoId && n.donoId === id) || (!n.donoId && n.cliente && eqCI(n.cliente, nome))) n.lida = true;
      });
      save();
      toast('Notificações lidas');
      if (document.getElementById('dono-veiculos')?.classList.contains('active')) renderDonoVeiculos();
      if (document.getElementById('dono-agendar')?.classList.contains('active')) renderDonoAgendar();
    }

    // ===================== DONO — VEÍCULOS =====================
    function abrirModalVeiculo(id = null) {
      document.getElementById('v-id').value = id || '';
      const titulo = document.getElementById('modal-veiculo-titulo');
      const set = (i, val) => { const el = document.getElementById(i); if (el) el.value = val == null ? '' : val; };
      if (id) {
        const v = DB.veiculos.find(x => x.id === id);
        if (!v) return;
        titulo.textContent = 'Editar Veículo';
        set('v-marca', v.marca);
        set('v-modelo', v.modelo);
        set('v-ano', v.ano);
        set('v-versao', v.versao || '');
        set('v-motor', v.motor || '');
        set('v-combustivel', v.combustivel || '');
        set('v-cor', v.cor || '');
        set('v-placa', v.placa);
        set('v-km', v.km);
        set('v-tanque', v.capacidadeTanque != null ? v.capacidadeTanque : 60);
        const mm = document.getElementById('v-modo-media');
        if (mm) mm.value = (v.modoMedia === 'parcial') ? 'parcial' : 'somente_cheio';
        window._fotoVeiculoPendente = v.foto || null;
        const prev = document.getElementById('v-foto-preview');
        if (prev) prev.innerHTML = v.foto
          ? '<img src="' + v.foto + '" alt="foto" style="max-height:120px;border-radius:8px">'
          : '📷 Toque para enviar foto';
      } else {
        titulo.textContent = 'Cadastrar Veículo';
        set('v-marca', '');
        set('v-modelo', '');
        set('v-ano', '');
        set('v-versao', '');
        set('v-motor', '');
        set('v-combustivel', '');
        set('v-cor', '');
        set('v-placa', '');
        set('v-km', '');
        set('v-tanque', '60');
        const mm0 = document.getElementById('v-modo-media');
        if (mm0) mm0.value = 'somente_cheio';
        window._fotoVeiculoPendente = null;
        const prev = document.getElementById('v-foto-preview');
        if (prev) prev.innerHTML = '📷 Toque para enviar foto';
      }
      document.getElementById('modal-veiculo').classList.add('show');
    }

    async function previewFotoVeiculo(input) {
      if (!input.files || !input.files[0]) return;
      const dataUrl = await compressImageFile(input.files[0], 600);
      window._fotoVeiculoPendente = dataUrl;
      const prev = document.getElementById('v-foto-preview');
      if (prev) prev.innerHTML = '<img src="' + dataUrl + '" alt="foto" style="max-height:120px;border-radius:8px">';
    }

    function limparFotoVeiculo() {
      window._fotoVeiculoPendente = null;
      const prev = document.getElementById('v-foto-preview');
      if (prev) prev.innerHTML = '📷 Toque para enviar foto';
      const inp = document.getElementById('v-foto');
      if (inp) inp.value = '';
    }

    async function urlParaDataUrl(url) {
      // 1) fetch direto (Wikimedia costuma liberar CORS)
      try {
        const resp = await fetch(url, { mode: 'cors', credentials: 'omit' });
        if (resp.ok) {
          const blob = await resp.blob();
          return await new Promise((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(fr.result);
            fr.onerror = reject;
            fr.readAsDataURL(blob);
          });
        }
      } catch (e) {}

      // 2) Image + canvas com crossOrigin
      try {
        const dataUrl = await new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            try {
              const max = 640;
              let w = img.naturalWidth || img.width;
              let h = img.naturalHeight || img.height;
              if (w > max || h > max) {
                const r = Math.min(max / w, max / h);
                w = Math.round(w * r); h = Math.round(h * r);
              }
              const canvas = document.createElement('canvas');
              canvas.width = w; canvas.height = h;
              canvas.getContext('2d').drawImage(img, 0, 0, w, h);
              resolve(canvas.toDataURL('image/jpeg', 0.85));
            } catch (err) { reject(err); }
          };
          img.onerror = () => reject(new Error('img error'));
          img.src = url;
        });
        return dataUrl;
      } catch (e) {}

      // 3) Proxy público (contorna CORS no iOS/Safari)
      const bare = String(url).replace(/^https?:\/\//, '');
      const proxied = 'https://images.weserv.nl/?url=' + encodeURIComponent(bare) + '&w=640&output=jpg';
      const resp2 = await fetch(proxied, { mode: 'cors', credentials: 'omit' });
      if (!resp2.ok) throw new Error('proxy ' + resp2.status);
      const blob2 = await resp2.blob();
      return await new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.onerror = reject;
        fr.readAsDataURL(blob2);
      });
    }

    async function buscarThumbWikipedia(titulo, lang) {
      const url = 'https://' + lang + '.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(titulo.replace(/ /g, '_'));
      const r = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json();
      if (j.thumbnail && j.thumbnail.source) return j.thumbnail.source.replace(/\/\d+px-/, '/640px-');
      if (j.originalimage && j.originalimage.source) return j.originalimage.source;
      return null;
    }

    async function buscarThumbCommons(query) {
      const api = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=' +
        encodeURIComponent(query) +
        '&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=640&format=json&origin=*';
      const r = await fetch(api);
      if (!r.ok) return null;
      const j = await r.json();
      const pages = j.query && j.query.pages ? Object.values(j.query.pages) : [];
      // prefer image/jpeg or png, skip svg when possible
      pages.sort((a, b) => {
        const ma = (a.imageinfo && a.imageinfo[0] && a.imageinfo[0].mime) || '';
        const mb = (b.imageinfo && b.imageinfo[0] && b.imageinfo[0].mime) || '';
        const score = (m) => m.includes('jpeg') || m.includes('jpg') ? 0 : (m.includes('png') ? 1 : 2);
        return score(ma) - score(mb);
      });
      for (const p of pages) {
        const info = p.imageinfo && p.imageinfo[0];
        if (!info) continue;
        const mime = info.mime || '';
        if (mime.includes('svg')) continue;
        return info.thumburl || info.url;
      }
      return null;
    }

    async function buscarImagemModeloVeiculo() {
      const marca = document.getElementById('v-marca')?.value || '';
      const modelo = document.getElementById('v-modelo')?.value.trim() || '';
      const ano = document.getElementById('v-ano')?.value || '';
      const versao = document.getElementById('v-versao')?.value.trim() || '';
      const cor = document.getElementById('v-cor')?.value || '';
      if (!marca && !modelo) { toast('Informe marca e modelo'); return; }

      const prev = document.getElementById('v-foto-preview');
      if (prev) prev.innerHTML = '<span style="color:var(--info)">🔍 buscando imagem do modelo…</span>';
      toast('Buscando imagem automática…');

      const titulos = [
        [marca, modelo].filter(Boolean).join(' '),
        [marca, modelo, ano].filter(Boolean).join(' '),
        [marca, modelo, versao].filter(Boolean).join(' ')
      ].filter((t, i, arr) => t && arr.indexOf(t) === i);

      let imgUrl = null;
      // 1) Wikipedia PT / EN
      for (const t of titulos) {
        if (imgUrl) break;
        try { imgUrl = await buscarThumbWikipedia(t, 'pt'); } catch (e) {}
        if (!imgUrl) {
          try { imgUrl = await buscarThumbWikipedia(t, 'en'); } catch (e) {}
        }
      }
      // 2) Wikimedia Commons
      if (!imgUrl) {
        const qCommons = [marca, modelo, ano, 'car'].filter(Boolean).join(' ');
        try { imgUrl = await buscarThumbCommons(qCommons); } catch (e) {}
      }

      if (imgUrl) {
        try {
          let finalUrl = await urlParaDataUrl(imgUrl);
          // garante JPEG compacto em data URL (salva no aparelho, não some)
          try {
            const img = new Image();
            await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = finalUrl; });
            const max = 600;
            let w = img.width, h = img.height;
            if (w > max || h > max) {
              const ratio = Math.min(max / w, max / h);
              w = Math.round(w * ratio); h = Math.round(h * ratio);
            }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            finalUrl = canvas.toDataURL('image/jpeg', 0.82);
          } catch (e) {}
          if (!finalUrl || !String(finalUrl).startsWith('data:')) throw new Error('sem dataurl');
          window._fotoVeiculoPendente = finalUrl;
          if (prev) prev.innerHTML = '<img src="' + finalUrl + '" alt="foto" style="max-height:120px;border-radius:8px">';
          toast('Imagem importada — confira e toque em Salvar');
          return;
        } catch (e) {
          console.warn('falha importar imagem', e);
          if (prev) prev.innerHTML = '📷 Toque para enviar foto';
          toast('Não deu para importar automático. Tente de novo ou envie a foto manualmente.');
        }
      }

      if (prev) prev.innerHTML = '📷 Toque para enviar foto';
      const q = encodeURIComponent([marca, modelo, cor, versao, ano, 'carro'].filter(Boolean).join(' '));
      window.open('https://www.google.com/search?tbm=isch&q=' + q, '_blank', 'noopener');
      toast('Não achei automática — abri o Google Imagens');
    }

    function buscarDadosVeiculo() {
      const marca = document.getElementById('v-marca').value;
      const modelo = document.getElementById('v-modelo').value.trim();
      const ano = document.getElementById('v-ano').value;
      const versao = document.getElementById('v-versao')?.value.trim() || '';
      const motor = document.getElementById('v-motor')?.value.trim() || '';
      if (!marca && !modelo) { toast('Informe marca ou modelo'); return; }
      const partes = [marca, modelo, versao, motor, ano].filter(Boolean);
      const q = encodeURIComponent(partes.join(' ') + ' ficha técnica manual manutenção');
      window.open('https://www.google.com/search?q=' + q, '_blank', 'noopener');
      toast('Busca aberta em nova aba');
    }

    function salvarVeiculo() {
      const id = document.getElementById('v-id').value;
      const marca = document.getElementById('v-marca').value;
      const modelo = document.getElementById('v-modelo').value.trim();
      const ano = parseInt(document.getElementById('v-ano').value, 10);
      const versao = (document.getElementById('v-versao')?.value || '').trim();
      const motor = (document.getElementById('v-motor')?.value || '').trim();
      const combustivel = (document.getElementById('v-combustivel')?.value || '').trim();
      const cor = (document.getElementById('v-cor')?.value || '').trim();
      const placa = document.getElementById('v-placa').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const km = parseInt(document.getElementById('v-km').value, 10);
      let capacidadeTanque = parseFloat(document.getElementById('v-tanque')?.value);
      if (isNaN(capacidadeTanque) || capacidadeTanque < 20 || capacidadeTanque > 150) capacidadeTanque = 60;
      const modoMedia = (document.getElementById('v-modo-media')?.value === 'parcial') ? 'parcial' : 'somente_cheio';

      if (!marca) { toast('Selecione a marca'); return; }
      if (!modelo) { toast('Informe o modelo'); return; }
      if (!ano || ano < 1950 || ano > 2027) { toast('Ano inválido (1950–2027)'); return; }
      if (!placa || placa.length < 6) { toast('Placa inválida'); return; }
      if (isNaN(km) || km < 0) { toast('Informe o km atual'); return; }
      const placaDup = DB.veiculos.find(x => eqCI(x.placa, placa) && x.id !== id);
      if (placaDup) { toast('Já existe veículo com esta placa'); return; }

      if (id) {
        const v = DB.veiculos.find(x => x.id === id);
        if (!v) { toast('Veículo não encontrado'); return; }
        Object.assign(v, { marca, modelo, ano, versao, motor, combustivel, cor, placa, km, capacidadeTanque, modoMedia, foto: window._fotoVeiculoPendente || null });
        if (!v.ultimoAbastKm || km > v.ultimoAbastKm) v.ultimoAbastKm = km;
        toast('Veículo atualizado');
      } else {
        const novo = {
          id: uid(), marca, modelo, ano, versao, motor, combustivel, cor, placa, km, capacidadeTanque, modoMedia,
          foto: window._fotoVeiculoPendente || null,
          ultimoAbastKm: km, donoId: currentDonoId()
        };
        DB.veiculos.push(novo);
        DB.ultimaManutencao[novo.id] = {};
        toast('Veículo cadastrado');
      }
      save();
      fecharModal('modal-veiculo');
      renderDonoVeiculos();
    }

    function excluirVeiculo(id) {
      if (!confirm('Excluir este veículo e o histórico relacionado?')) return;
      DB.veiculos = DB.veiculos.filter(v => v.id !== id);
      DB.abastecimentos = DB.abastecimentos.filter(a => a.veiculoId !== id);
      DB.agendamentos = DB.agendamentos.filter(a => a.veiculoId !== id);
      DB.servicos = DB.servicos.filter(s => s.veiculoId !== id);
      delete DB.ultimaManutencao[id];
      save();
      toast('Veículo excluído');
      renderDonoVeiculos();
    }

    function calcProximaRevisao(v) {
      const plano = getPreventivas(v);
      const oleo = plano.find(p => /óleo|oleo/i.test(p.nome)) || plano[0];
      if (!oleo) return { texto: '—', cor: 'var(--muted)' };
      const ultima = (DB.ultimaManutencao[v.id] || {})[oleo.nome] || 0;
      const falta = oleo.intervaloKm - (v.km - ultima);
      if (falta <= 0) return { texto: 'Atrasada', cor: 'var(--danger)' };
      if (falta <= 2000) return { texto: `Em ${fmtKm(falta)} km`, cor: 'var(--warning)' };
      return { texto: `Em ${fmtKm(falta)} km`, cor: 'var(--success)' };
    }

    function ultimoAbastTexto(veiculoId) {
      const list = DB.abastecimentos.filter(a => a.veiculoId === veiculoId).sort((a, b) => b.data.localeCompare(a.data));
      return list[0] ? fmtDate(list[0].data) : '—';
    }

    /** Média de consumo (km/L) com base nos abastecimentos do veículo */
    function capacidadeTanqueVeiculo(v) {
      if (!v) return 60;
      const c = Number(v.capacidadeTanque);
      return (c > 0 && c < 200) ? c : 60;
    }

    /** Preferência do veículo: 'parcial' | 'somente_cheio' (padrão) */
    function modoMediaVeiculo(vOrId) {
      let v = vOrId;
      if (typeof vOrId === 'string') v = (DB.veiculos || []).find(x => x.id === vOrId);
      if (!v) return 'somente_cheio';
      return v.modoMedia === 'parcial' ? 'parcial' : 'somente_cheio';
    }

    /**
     * Intervalos tanque-cheio → tanque-cheio:
     * km = km_cheio_atual − km_cheio_anterior
     * litros = soma de TODOS os abastecimentos DEPOIS do cheio anterior até este cheio (inclusive)
     */
    function intervalosTanqueCheio(veiculoId) {
      const list = (DB.abastecimentos || [])
        .filter(a => a.veiculoId === veiculoId)
        .sort((a, b) => (a.km || 0) - (b.km || 0) || String(a.data || '').localeCompare(String(b.data || '')));
      const cheios = list.filter(a => a.tanqueCheio);
      const out = [];
      for (let i = 1; i < cheios.length; i++) {
        const prev = cheios[i - 1];
        const curr = cheios[i];
        const dist = (curr.km || 0) - (prev.km || 0);
        if (dist <= 0) continue;
        let litros = 0;
        let valor = 0;
        list.forEach(a => {
          const k = a.km || 0;
          if (k > (prev.km || 0) && k <= (curr.km || 0)) {
            litros += Number(a.litros) || 0;
            valor += Number(a.valor) || 0;
          }
        });
        if (litros <= 0) continue;
        out.push({
          de: prev,
          ate: curr,
          dist,
          litros,
          valor,
          media: dist / litros
        });
      }
      return out;
    }

    /** Média acumulada (qualquer abastecimento): (último km − primeiro) / litros após o primeiro */
    function mediaAcumuladaParcial(veiculoId) {
      const list = (DB.abastecimentos || [])
        .filter(a => a.veiculoId === veiculoId)
        .sort((a, b) => (a.km || 0) - (b.km || 0) || String(a.data || '').localeCompare(String(b.data || '')));
      if (list.length < 2) return null;
      const primeiro = list[0];
      const ultimo = list[list.length - 1];
      const dist = (ultimo.km || 0) - (primeiro.km || 0);
      let litros = 0;
      for (let i = 1; i < list.length; i++) litros += Number(list[i].litros) || 0;
      if (dist <= 0 || litros <= 0) return null;
      return dist / litros;
    }

    function mediaConsumoVeiculo(veiculoId) {
      const modo = modoMediaVeiculo(veiculoId);
      if (modo === 'parcial') {
        // prefere média geral com parciais; se houver cheios, ainda pode usar, mas prioridade é acompanhar tudo
        const acc = mediaAcumuladaParcial(veiculoId);
        if (acc != null) return acc;
        const iv = intervalosTanqueCheio(veiculoId);
        if (!iv.length) return null;
        let dist = 0, litros = 0;
        iv.forEach(x => { dist += x.dist; litros += x.litros; });
        return litros > 0 ? dist / litros : null;
      }
      // somente tanque cheio
      const iv = intervalosTanqueCheio(veiculoId);
      if (!iv.length) return null;
      let dist = 0, litros = 0;
      iv.forEach(x => { dist += x.dist; litros += x.litros; });
      if (litros <= 0) return null;
      return dist / litros;
    }

    function mediaConsumoTexto(veiculoId) {
      const m = mediaConsumoVeiculo(veiculoId);
      const modo = modoMediaVeiculo(veiculoId);
      if (m == null) {
        return modo === 'parcial' ? '— (precisa de 2+ abastecimentos)' : '— (marque tanque cheio)';
      }
      const v = (DB.veiculos || []).find(x => x.id === veiculoId);
      const cap = capacidadeTanqueVeiculo(v);
      const autonomia = Math.round(m * cap);
      const sufixo = modo === 'parcial' ? ' · estim.' : '';
      return m.toFixed(1).replace('.', ',') + ' km/L' + sufixo + ' · ~' + fmtKm(autonomia) + ' km/tanque';
    }

    /**
     * Por lançamento (respeita modoMedia do veículo):
     * - somente_cheio: média só em cheio com cheio anterior
     * - parcial: em todo trecho com km e litros (estimativa)
     */
    function mediaDoAbastecimento(a) {
      if (!a) return { rodados: null, media: null, confiavel: false, parcial: true, detalhe: '' };
      const v = (DB.veiculos || []).find(x => x.id === a.veiculoId);
      const modo = modoMediaVeiculo(v);
      const list = (DB.abastecimentos || [])
        .filter(x => x.veiculoId === a.veiculoId)
        .sort((x, y) => (x.km || 0) - (y.km || 0) || String(x.data || '').localeCompare(String(y.data || '')));
      const idx = list.findIndex(x => x.id === a.id);
      const ant = idx > 0 ? list[idx - 1] : null;
      const rodados = ant ? ((a.km || 0) - (ant.km || 0)) : null;
      const rodadosOk = rodados != null && rodados > 0 ? rodados : null;
      const L = Number(a.litros) || 0;

      // Modo parcial: média do trecho desde o lançamento anterior
      if (modo === 'parcial') {
        if (rodadosOk == null || L <= 0) {
          return { rodados: rodadosOk, media: null, confiavel: false, parcial: !a.tanqueCheio, detalhe: '' };
        }
        const media = rodadosOk / L;
        const detalhe = a.tanqueCheio ? 'trecho (tanque cheio)' : 'estimativa (parcial)';
        return {
          rodados: rodadosOk,
          media,
          confiavel: !!a.tanqueCheio,
          parcial: !a.tanqueCheio,
          detalhe,
          modo: 'parcial'
        };
      }

      // Modo somente tanque cheio
      if (!a.tanqueCheio) {
        return { rodados: rodadosOk, media: null, confiavel: false, parcial: true, detalhe: '', modo: 'somente_cheio' };
      }

      const prevCheio = list
        .filter(x => x.tanqueCheio && (x.km || 0) < (a.km || 0))
        .sort((x, y) => (y.km || 0) - (x.km || 0))[0];

      if (!prevCheio) {
        return { rodados: rodadosOk, media: null, confiavel: false, parcial: false, detalhe: '1º tanque cheio', modo: 'somente_cheio' };
      }

      const dist = (a.km || 0) - (prevCheio.km || 0);
      if (dist <= 0) {
        return { rodados: rodadosOk, media: null, confiavel: false, parcial: false, detalhe: '', modo: 'somente_cheio' };
      }

      let litros = 0;
      list.forEach(x => {
        const k = x.km || 0;
        if (k > (prevCheio.km || 0) && k <= (a.km || 0)) litros += Number(x.litros) || 0;
      });
      if (litros <= 0) {
        return { rodados: rodadosOk, media: null, confiavel: false, parcial: false, detalhe: '', modo: 'somente_cheio' };
      }

      const media = dist / litros;
      const detalhe = fmtKm(dist) + ' km / ' + litros.toFixed(1).replace('.', ',') + ' L desde ' + fmtDate(prevCheio.data);
      return { rodados: rodadosOk, media, confiavel: true, parcial: false, detalhe, distIntervalo: dist, litrosIntervalo: litros, modo: 'somente_cheio' };
    }


    function abrirLancamentosVeiculo(veiculoId, tela) {
      windowFiltroVeiculoId = veiculoId || null;
      if (!window._manutOpen) window._manutOpen = {};
      if (veiculoId) window._manutOpen[veiculoId] = true;
      mostrarTela('dono', tela || 'custos');
    }
    function limparFiltroVeiculo() {
      windowFiltroVeiculoId = null;
      const tela = document.querySelector('#nav-dono button.active');
      mostrarTela('dono', (tela && tela.dataset.tela) || 'veiculos');
    }
    function bannerFiltroVeiculo() {
      if (!windowFiltroVeiculoId) return '';
      const v = (DB.veiculos || []).find(x => x.id === windowFiltroVeiculoId);
      const nome = v ? (v.marca + ' ' + v.modelo) : 'veículo';
      return '<div class="card" style="background:#eff6ff;border-color:#bfdbfe;padding:12px 16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
        '<span style="font-size:13px;color:#1e40af">🔍 Filtrado: <strong>' + nome + '</strong></span>' +
        '<button type="button" class="btn btn-sm btn-outline" onclick="limparFiltroVeiculo()">Ver todos</button></div>';
    }

    function renderDonoVeiculos() {
      const el = document.getElementById('dono-veiculos');
      const meus = meusVeiculos();
      let html = bannerNotificacoes() + `
        <div class="page-header">
          <div>
            <h2>Meus Veículos</h2>
            <p>${meus.length} veículo${meus.length !== 1 ? 's' : ''} cadastrado${meus.length !== 1 ? 's' : ''}</p>
          </div>
          <button class="btn btn-primary" onclick="abrirModalVeiculo()">+ Novo veículo</button>
        </div>`;

      if (meus.length === 0) {
        html += `<div class="card empty-state"><div class="empty-icon">🚙</div><p>Nenhum veículo.<br>Cadastre o primeiro para começar.</p></div>`;
      } else {
        meus.forEach(v => {
          const prox = calcProximaRevisao(v);
          const thumb = v.foto
            ? `<img src="${v.foto}" alt="" style="width:56px;height:56px;border-radius:10px;object-fit:cover;border:1px solid var(--border);flex-shrink:0">`
            : `<div style="width:56px;height:56px;border-radius:10px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">🚗</div>`;
          html += `
            <div class="card vehicle-card">
              <div class="card-top">
                <div style="display:flex;gap:12px;align-items:center;min-width:0;flex:1">
                  ${thumb}
                  <div style="min-width:0">
                    <h3>${v.marca} ${v.modelo}${v.versao ? ' ' + v.versao : ''}</h3>
                    <div class="meta">${v.ano}${v.cor ? ' · ' + v.cor : ''}${v.motor ? ' · ' + v.motor : ''}${v.combustivel ? ' · ' + v.combustivel : ''} · ${v.placa}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:10px">
                  <span class="km-badge">${fmtKm(v.km)} km</span>
                  <div class="actions-row">
                    <button class="btn btn-sm btn-outline btn-icon" onclick="abrirModalVeiculo('${v.id}')">✏️</button>
                    <button class="btn btn-sm btn-outline btn-icon" onclick="excluirVeiculo('${v.id}')">🗑️</button>
                  </div>
                </div>
              </div>
              <div class="stats-row">
                <div>
                  <div class="stat-label">Próxima revisão</div>
                  <div class="stat-value" style="color:${prox.cor}">${prox.texto}</div>
                </div>
                <div>
                  <div class="stat-label">Média consumo</div>
                  <div class="stat-value">${mediaConsumoTexto(v.id)}</div>
                </div>
                <div>
                  <div class="stat-label">Último abastecimento</div>
                  <div class="stat-value">${ultimoAbastTexto(v.id)}</div>
                </div>
              </div>
              <div class="actions-row" style="margin-top:12px;flex-wrap:wrap;gap:6px">
                <button type="button" class="btn btn-sm btn-outline" onclick="abrirLancamentosVeiculo('${v.id}','abastecimento')">⛽ Abastecimentos</button>
                <button type="button" class="btn btn-sm btn-outline" onclick="abrirLancamentosVeiculo('${v.id}','custos')">💰 Custos</button>
                <button type="button" class="btn btn-sm btn-outline" onclick="abrirLancamentosVeiculo('${v.id}','manutencao')">🛠️ Manutenções</button>
              </div>
            </div>`;
        });
      }
      el.innerHTML = html;
    }

    // ===================== ABASTECIMENTO =====================
    let pendingFotoOdometro = null;

    function renderDonoAbastecimento() {
      const el = document.getElementById('dono-abastecimento');
      pendingFotoOdometro = null;
      const meus = meusVeiculos();
      if (meus.length === 0) {
        el.innerHTML = `<div class="page-header"><div><h2>Abastecimentos</h2></div></div>
          <div class="card empty-state"><div class="empty-icon">⛽</div><p>Cadastre um veículo primeiro.</p></div>`;
        return;
      }
      const options = meus.map(v =>
        `<option value="${v.id}" ${windowFiltroVeiculoId === v.id ? 'selected' : ''}>${v.marca} ${v.modelo} (${fmtKm(v.km)} km)</option>`
      ).join('');

      el.innerHTML = bannerFiltroVeiculo() + `
        <div class="page-header"><div><h2>Novo Abastecimento</h2><p>Informe a data · pode lançar histórico · média de consumo</p></div></div>
        <div class="card">
          <div class="form-group">
            <label>Veículo</label>
            <select id="ab-veiculo" onchange="atualizarKmAnterior()">${options}</select>
          </div>
          <div class="form-group">
            <label>Data do abastecimento *</label>
            <input type="date" id="ab-data" value="${new Date().toISOString().slice(0,10)}" />
            <p style="font-size:12px;color:var(--muted);margin-top:6px">Pode lançar abastecimentos antigos — o histórico ordena por data.</p>
          </div>
          <div class="form-row">
            <div class="form-group"><label>Km do odômetro *</label><input type="number" id="ab-km" placeholder="Ex: 87620" /></div>
            <div class="form-group"><label>Último km registrado</label><input type="number" id="ab-km-ant" readonly title="Maior km já lançado neste veículo" /></div>
          </div>
          <div class="form-group">
            <label>Foto do odômetro (opcional — tenta ler o km automaticamente)</label>
            <div class="photo-area" id="ab-preview" style="cursor:default">📷 Nenhuma foto ainda</div>
            <input type="file" id="ab-foto-galeria" accept="image/*" style="display:none" onchange="previewFoto(this,'ab-preview')" />
            <input type="file" id="ab-foto-camera" accept="image/*" capture="environment" style="display:none" onchange="previewFoto(this,'ab-preview')" />
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
              <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('ab-foto-galeria').click()">🖼️ Galeria</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('ab-foto-camera').click()">📷 Câmera</button>
            </div>
            <p id="ab-ocr-status" style="font-size:12px;color:var(--info);margin-top:6px;display:none"></p>
          </div>
          <div class="form-row">
            <div class="form-group"><label>Litros *</label><input type="number" id="ab-litros" step="0.01" placeholder="42.50" /></div>
            <div class="form-group"><label>Valor total (R$) *</label><input type="number" id="ab-valor" step="0.01" placeholder="268.00" /></div>
          </div>
          <label style="display:flex;align-items:flex-start;gap:10px;font-size:14px;margin:4px 0 14px;cursor:pointer">
            <input type="checkbox" id="ab-tanque-cheio" style="width:18px;height:18px;margin-top:2px;flex-shrink:0" />
            <span><strong>Tanque cheio</strong><br>
            <span style="font-size:12px;color:var(--muted)">Marque quando completar o tanque (média mais precisa). Mesmo parcial, a média geral do veículo usa todos os lançamentos.</span></span>
          </label>
          <button class="btn btn-primary btn-block" onclick="salvarAbastecimento()">Salvar abastecimento</button>
        </div>
        <div class="page-header" style="margin-top:32px"><div><h2 style="font-size:18px">Histórico recente</h2><p style="font-size:13px;color:var(--muted)">Ordenado por data · média só entre tanques cheios (soma parciais no intervalo)</p></div></div>
        <div class="card" id="lista-abastecimentos"></div>
      `;
      atualizarKmAnterior();
      renderListaAbastecimentos();
    }

    function atualizarKmAnterior() {
      const sel = document.getElementById('ab-veiculo');
      if (!sel) return;
      const v = DB.veiculos.find(x => x.id === sel.value);
      const input = document.getElementById('ab-km-ant');
      if (v && input) input.value = v.ultimoAbastKm || v.km;
    }

    async function previewFoto(input, previewId) {
      const preview = document.getElementById(previewId);
      if (!preview || !input.files || !input.files[0]) return;
      const dataUrl = await compressImageFile(input.files[0], 900);
      pendingFotoOdometro = dataUrl;
      preview.innerHTML = `<img src="${dataUrl}" alt="Preview">`;
      const status = document.getElementById('ab-ocr-status');
      if (status) {
        status.style.display = 'block';
        status.textContent = 'lendo o odômetro…';
        const km = await lerOdometroPorFoto(dataUrl);
        if (km) {
          document.getElementById('ab-km').value = km;
          status.textContent = `km lido automaticamente: ${fmtKm(km)} — confira antes de salvar`;
        } else {
          status.textContent = 'não consegui ler o número — preencha o km manualmente';
        }
      }
    }

    function salvarAbastecimento() {
      const veiculoId = document.getElementById('ab-veiculo').value;
      const km = parseInt(document.getElementById('ab-km').value, 10);
      const litros = parseFloat(document.getElementById('ab-litros').value);
      const valor = parseFloat(document.getElementById('ab-valor').value);
      const tanqueCheio = !!(document.getElementById('ab-tanque-cheio') && document.getElementById('ab-tanque-cheio').checked);
      let dataAb = (document.getElementById('ab-data')?.value || '').trim();
      if (!dataAb) dataAb = new Date().toISOString().slice(0, 10);
      const v = DB.veiculos.find(x => x.id === veiculoId);
      if (!v) { toast('Selecione um veículo'); return; }
      if (isNaN(km) || km < 0) { toast('Informe o km do odômetro'); return; }
      if (isNaN(litros) || litros <= 0) { toast('Informe os litros'); return; }
      if (isNaN(valor) || valor <= 0) { toast('Informe o valor'); return; }

      // evita duplicar mesmo km no mesmo veículo
      const dup = (DB.abastecimentos || []).find(x => x.veiculoId === veiculoId && Number(x.km) === km);
      if (dup) {
        if (!confirm('Já existe abastecimento com este km. Salvar mesmo assim?')) return;
      }

      DB.abastecimentos.unshift({
        id: uid(), veiculoId, data: dataAb, km, litros, valor,
        tanqueCheio, foto: pendingFotoOdometro
      });
      // só sobe o km do veículo se este lançamento for o mais alto
      if (km > (v.km || 0)) v.km = km;
      const maxKm = Math.max(0, ...DB.abastecimentos.filter(x => x.veiculoId === v.id).map(x => Number(x.km) || 0));
      v.ultimoAbastKm = maxKm || v.km;
      pendingFotoOdometro = null;
      save();
      toast('Abastecimento salvo · ' + fmtDate(dataAb));
      renderDonoAbastecimento();
    }

    function editarAbastecimento(id) {
      const a = DB.abastecimentos.find(x => x.id === id);
      if (!a) return;
      const dataStr = prompt('Data (AAAA-MM-DD):', String(a.data || new Date().toISOString().slice(0, 10)));
      if (dataStr == null) return;
      const kmStr = prompt('Km:', String(a.km));
      if (kmStr == null) return;
      const km = parseInt(String(kmStr).replace(/\D/g, ''), 10);
      const litrosStr = prompt('Litros:', String(a.litros));
      if (litrosStr == null) return;
      const litros = parseFloat(String(litrosStr).replace(',', '.'));
      const valorStr = prompt('Valor (R$):', String(a.valor));
      if (valorStr == null) return;
      const valor = parseFloat(String(valorStr).replace(',', '.'));
      if (isNaN(km) || isNaN(litros) || isNaN(valor)) { toast('Dados inválidos'); return; }
      const dataOk = /^\d{4}-\d{2}-\d{2}$/.test(String(dataStr).trim()) ? String(dataStr).trim() : a.data;
      a.data = dataOk;
      a.km = km;
      a.litros = litros;
      a.valor = valor;
      a.tanqueCheio = confirm('Este abastecimento foi com o tanque cheio?\n\nOK = cheio · Cancelar = parcial');
      const v = DB.veiculos.find(x => x.id === a.veiculoId);
      if (v && km > v.km) v.km = km;
      // recalcula ultimoAbastKm
      if (v) {
        const maxKm = Math.max(0, ...DB.abastecimentos.filter(x => x.veiculoId === v.id).map(x => x.km));
        v.ultimoAbastKm = maxKm || v.km;
      }
      save();
      toast('Abastecimento atualizado');
      renderDonoAbastecimento();
    }

    function excluirAbastecimento(id) {
      if (!confirm('Excluir este abastecimento?')) return;
      const a = DB.abastecimentos.find(x => x.id === id);
      DB.abastecimentos = DB.abastecimentos.filter(x => x.id !== id);
      if (a) {
        const v = DB.veiculos.find(x => x.id === a.veiculoId);
        if (v) {
          const maxKm = Math.max(0, ...DB.abastecimentos.filter(x => x.veiculoId === v.id).map(x => x.km));
          v.ultimoAbastKm = maxKm || v.km;
        }
      }
      save();
      toast('Abastecimento excluído');
      renderDonoAbastecimento();
    }

    function renderListaAbastecimentos() {
      const lista = document.getElementById('lista-abastecimentos');
      if (!lista) return;
      const meusIds = meusVeiculos().map(v => v.id);
      const abs = DB.abastecimentos
        .filter(a => meusIds.includes(a.veiculoId) && (!windowFiltroVeiculoId || a.veiculoId === windowFiltroVeiculoId))
        .slice()
        .sort((a, b) => {
          const da = String(a.data || '');
          const db = String(b.data || '');
          if (da !== db) return db.localeCompare(da); // data mais recente primeiro
          return (Number(b.km) || 0) - (Number(a.km) || 0); // empate: maior km primeiro
        })
        .slice(0, 40);
      if (abs.length === 0) {
        lista.innerHTML = '<div class="empty-state" style="padding:24px"><p>Nenhum abastecimento.</p></div>';
        return;
      }
      lista.innerHTML = abs.map(a => {
        const v = DB.veiculos.find(x => x.id === a.veiculoId);
        const info = mediaDoAbastecimento(a);
        const rodadaTxt = info.rodados != null ? fmtKm(info.rodados) + ' km' : '—';
        let linhaMedia = '';
        if (info.media != null) {
          const cor = info.confiavel ? 'var(--success)' : 'var(--text)';
          const nota = info.confiavel ? '' : (info.parcial ? ' · <em>estimativa</em>' : '');
          linhaMedia = 'Rodados: <strong style="color:var(--text)">' + rodadaTxt + '</strong> · Média: <strong style="color:' + cor + '">' +
            info.media.toFixed(1).replace('.', ',') + ' km/L</strong>' + nota +
            (info.detalhe && info.confiavel ? '<br><span style="font-size:11px">' + info.detalhe + '</span>' : '');
        } else {
          linhaMedia = 'Rodados: <strong style="color:var(--text)">' + rodadaTxt + '</strong> · Média: —' +
            (info.detalhe ? ' · <em>' + info.detalhe + '</em>' : '');
        }
        const badgeCheio = a.tanqueCheio
          ? '<span class="status ok" style="font-size:10px;margin-left:6px">cheio</span>'
          : '<span class="status warn" style="font-size:10px;margin-left:6px">parcial</span>';
        return `
          <div class="list-item" style="flex-wrap:wrap;gap:8px">
            <div style="flex:1;min-width:120px">
              <strong>${fmtDate(a.data)}</strong>${badgeCheio}
              <div style="font-size:13px;color:var(--text-secondary)">${v ? v.modelo : ''} · ${fmtKm(a.km)} km · ${a.litros} L · ${fmtMoney(a.valor)}</div>
              <div style="font-size:12px;color:var(--muted)">${linhaMedia}</div>
            </div>
            <div class="actions-row">
              <button class="btn btn-sm btn-outline" onclick="editarAbastecimento('${a.id}')">✏️</button>
              <button class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="excluirAbastecimento('${a.id}')">🗑️</button>
            </div>
          </div>`;
      }).join('');
    }

    // ===================== MANUTENÇÕES =====================
    function htmlFotosServico(fotos, servicoId) {
      if (!fotos || !fotos.length) return '';
      return `<div class="svc-fotos">` + fotos.map((src, i) =>
        `<img src="${src}" alt="Foto ${i + 1}" title="Ampliar foto"
          onclick="event.stopPropagation();abrirFotoAmpliada('${servicoId}', ${i})" />`
      ).join('') +
      (fotos.length > 1
        ? `<span style="font-size:11px;color:var(--muted);align-self:center">${fotos.length} fotos</span>`
        : '') + `</div>`;
    }

    function abrirFotoAmpliada(servicoId, index) {
      const s = (DB.servicos || []).find(x => x.id === servicoId);
      if (!s || !s.fotos || !s.fotos.length) return;
      const i = Math.max(0, Math.min(index || 0, s.fotos.length - 1));
      const bg = document.getElementById('modal-foto-bg');
      const img = document.getElementById('modal-foto-img');
      if (!bg || !img) return;
      img.src = s.fotos[i];
      bg.dataset.servicoId = servicoId;
      bg.dataset.index = String(i);
      bg.classList.add('show');
    }

    function fecharFotoAmpliada() {
      const bg = document.getElementById('modal-foto-bg');
      if (bg) {
        bg.classList.remove('show');
        const img = document.getElementById('modal-foto-img');
        if (img) img.src = '';
      }
    }

    function toggleManutVeiculo(id) {
      if (!window._manutOpen) window._manutOpen = {};
      window._manutOpen[id] = !window._manutOpen[id];
      const body = document.getElementById('manut-body-' + id);
      const chev = document.getElementById('manut-chev-' + id);
      if (body) body.classList.toggle('collapsed', !window._manutOpen[id]);
      if (chev) chev.classList.toggle('open', !!window._manutOpen[id]);
    }


    // ===================== CUSTOS (IPVA, seguro, etc.) =====================
    const TIPOS_CUSTO = [
      { id: 'ipva', nome: 'IPVA', icon: '📋' },
      { id: 'seguro', nome: 'Seguro', icon: '🛡️' },
      { id: 'licenciamento', nome: 'Licenciamento', icon: '📄' },
      { id: 'multa', nome: 'Multa', icon: '⚠️' },
      { id: 'estacionamento', nome: 'Estacionamento', icon: '🅿️' },
      { id: 'pedagio', nome: 'Pedágio', icon: '🛣️' },
      { id: 'lavagem', nome: 'Lavagem / estética', icon: '✨' },
      { id: 'documento', nome: 'Documentação / despachante', icon: '📁' },
      { id: 'manutencao', nome: 'Manutenção / serviço', icon: '🛠️' },
      { id: 'acessorio', nome: 'Acessório / peça avulsa', icon: '🔧' },
      { id: 'outro', nome: 'Outro', icon: '💳' }
    ];


    /** Cria/atualiza custo do veículo a partir de serviço finalizado com valor */
    function sincronizarCustoDeServico(servico) {
      if (!DB.custos) DB.custos = [];
      if (!servico || !servico.id || !servico.veiculoId) return;
      const valor = Number(servico.valorTotal) || 0;
      const idx = DB.custos.findIndex(c => c.servicoId === servico.id);
      // sem valor: remove custo vinculado se existir
      if (valor <= 0) {
        if (idx >= 0) DB.custos.splice(idx, 1);
        return;
      }
      const itens = (servico.itens || []).join(', ');
      const ref = itens ? itens.slice(0, 80) : 'Serviço';
      const of = servico.oficinaId ? (DB.oficinas || []).find(o => o.id === servico.oficinaId) : null;
      const payload = {
        veiculoId: servico.veiculoId,
        tipo: 'manutencao',
        valor,
        data: servico.data || new Date().toISOString().slice(0, 10),
        referencia: ref,
        formaPagamento: servico.formaPagamento || (servico.recebido ? 'Pago' : 'A definir'),
        observacoes: [
          of ? ('Oficina: ' + of.nome) : (servico.origem === 'dono' ? 'Lançado pelo proprietário' : ''),
          servico.observacoes || '',
          servico.km ? (fmtKm(servico.km) + ' km') : ''
        ].filter(Boolean).join(' · '),
        servicoId: servico.id,
        origem: 'manutencao',
        atualizadoEm: new Date().toISOString()
      };
      if (idx >= 0) {
        DB.custos[idx] = { ...DB.custos[idx], ...payload };
      } else {
        DB.custos.unshift({ id: uid(), criadoEm: new Date().toISOString(), ...payload });
      }
    }

    function removerCustoDoServico(servicoId) {
      if (!servicoId || !DB.custos) return;
      DB.custos = DB.custos.filter(c => c.servicoId !== servicoId);
    }

    function labelTipoCusto(id) {
      const t = TIPOS_CUSTO.find(x => x.id === id);
      return t ? (t.icon + ' ' + t.nome) : (id || 'Outro');
    }

    function meusCustos() {
      const ids = meusVeiculos().map(v => v.id);
      return (DB.custos || []).filter(c => ids.includes(c.veiculoId) && (!windowFiltroVeiculoId || c.veiculoId === windowFiltroVeiculoId));
    }

    function totalCustosPeriodo(lista, ano) {
      return lista.filter(c => !ano || String(c.data || '').startsWith(String(ano)))
        .reduce((s, c) => s + (Number(c.valor) || 0), 0);
    }

    function renderDonoCustos() {
      const el = document.getElementById('dono-custos');
      if (!el) return;
      if (!DB.custos) DB.custos = [];
      const meus = meusVeiculos();
      if (meus.length === 0) {
        el.innerHTML = `<div class="page-header"><div><h2>Custos do veículo</h2></div></div>
          <div class="card empty-state"><div class="empty-icon">💰</div><p>Cadastre um veículo primeiro.</p></div>`;
        return;
      }

      const editId = window._editandoCustoId || null;
      const editando = editId ? (DB.custos || []).find(c => c.id === editId) : null;
      const lista = meusCustos().slice().sort((a, b) => String(b.data).localeCompare(String(a.data)));
      const anoAtual = new Date().getFullYear();
      const totalAno = totalCustosPeriodo(lista, anoAtual);
      const totalGeral = totalCustosPeriodo(lista, null);

      // Total combustível (só soma — detalhe fica em Abastecimentos)
      const idsComb = meus.map(v => v.id).filter(id => !windowFiltroVeiculoId || id === windowFiltroVeiculoId);
      const absComb = (DB.abastecimentos || []).filter(a => idsComb.includes(a.veiculoId));
      const totalCombustivelGeral = absComb.reduce((s, a) => s + (Number(a.valor) || 0), 0);
      const totalCombustivelAno = absComb
        .filter(a => String(a.data || '').startsWith(String(anoAtual)))
        .reduce((s, a) => s + (Number(a.valor) || 0), 0);
      const litrosAno = absComb
        .filter(a => String(a.data || '').startsWith(String(anoAtual)))
        .reduce((s, a) => s + (Number(a.litros) || 0), 0);

      // resumo por tipo (ano atual)
      const porTipo = {};
      lista.filter(c => String(c.data || '').startsWith(String(anoAtual))).forEach(c => {
        const k = c.tipo || 'outro';
        porTipo[k] = (porTipo[k] || 0) + (Number(c.valor) || 0);
      });
      const resumoTipos = Object.keys(porTipo).sort((a, b) => porTipo[b] - porTipo[a])
        .map(k => `<span class="status ok" style="font-size:11px;margin:2px">${labelTipoCusto(k)} · ${fmtMoney(porTipo[k])}</span>`)
        .join(' ') || '<span style="color:var(--muted);font-size:13px">Nenhum custo em ' + anoAtual + '</span>';

      const optV = meus.map(v => {
        const sel = (editando && editando.veiculoId === v.id) || (!editando && windowFiltroVeiculoId === v.id);
        return `<option value="${v.id}" ${sel ? 'selected' : ''}>${v.marca} ${v.modelo}${v.placa ? ' · ' + v.placa : ''}</option>`;
      }).join('');
      const optT = TIPOS_CUSTO.map(t =>
        `<option value="${t.id}" ${editando && editando.tipo === t.id ? 'selected' : ''}>${t.icon} ${t.nome}</option>`
      ).join('');

      let hist = '';
      if (!lista.length) {
        hist = `<div class="empty-state" style="padding:24px"><p>Nenhum custo lançado ainda.</p></div>`;
      } else {
        // agrupa por veículo
        const porVeic = {};
        lista.forEach(c => {
          const id = c.veiculoId || '_sem';
          if (!porVeic[id]) porVeic[id] = [];
          porVeic[id].push(c);
        });
        Object.keys(porVeic).forEach(vid => {
          const v = DB.veiculos.find(x => x.id === vid);
          const grupo = porVeic[vid];
          const subtotal = grupo.reduce((s, c) => s + (Number(c.valor) || 0), 0);
          const titulo = v ? (v.marca + ' ' + v.modelo + (v.placa ? ' · ' + v.placa : '')) : 'Sem veículo';
          hist += `<div style="margin:12px 0 6px;display:flex;justify-content:space-between;align-items:baseline;gap:8px">
            <strong style="font-size:14px">🚙 ${titulo}</strong>
            <span style="font-size:13px;color:var(--primary);font-weight:600">${fmtMoney(subtotal)}</span>
          </div>`;
          grupo.forEach(c => {
            const travado = !!c.servicoId; // veio da manutenção
            hist += `
              <div class="list-item" style="flex-wrap:wrap;gap:8px">
                <div style="flex:1;min-width:140px">
                  <strong style="font-size:14px">${labelTipoCusto(c.tipo)} · ${fmtMoney(c.valor)}</strong>
                  <div style="font-size:13px;color:var(--text-secondary)">${fmtDate(c.data)}${c.referencia ? ' · ' + c.referencia : ''}${travado ? ' · <span class="status ok" style="font-size:10px">manutenção</span>' : ''}</div>
                  ${c.observacoes ? `<div style="font-size:12px;color:var(--muted);margin-top:2px">${c.observacoes}</div>` : ''}
                </div>
                <div class="actions-row">
                  ${travado ? '' : `<button class="btn btn-sm btn-outline" onclick="editarCusto('${c.id}')">✏️</button>`}
                  <button class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="excluirCusto('${c.id}')" title="${travado ? 'Também remove o vínculo; o serviço na oficina permanece' : ''}">🗑️</button>
                </div>
              </div>`;
          });
        });
      }

      el.innerHTML = bannerFiltroVeiculo() + `
        <div class="page-header">
          <div>
            <h2>Custos do veículo</h2>
            <p>IPVA, seguro, licenciamento, multas e outros</p>
          </div>
        </div>
        <div class="card" style="background:linear-gradient(135deg,#eff6ff,#f8fafc)">
          <div style="display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between">
            <div>
              <div style="font-size:12px;color:var(--muted)">Custos em ${anoAtual}</div>
              <div style="font-size:22px;font-weight:700;color:var(--primary-dark)">${fmtMoney(totalAno)}</div>
            </div>
            <div>
              <div style="font-size:12px;color:var(--muted)">Custos geral</div>
              <div style="font-size:18px;font-weight:600;color:var(--text-secondary)">${fmtMoney(totalGeral)}</div>
            </div>
          </div>
          <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:4px">${resumoTipos}</div>
        </div>
        <div class="card" style="background:linear-gradient(135deg,#fff7ed,#fffbeb);border-color:#fed7aa">
          <div style="display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:flex-start">
            <div>
              <div style="font-size:12px;color:var(--muted)">⛽ Combustível em ${anoAtual}</div>
              <div style="font-size:22px;font-weight:700;color:#c2410c">${fmtMoney(totalCombustivelAno)}</div>
              <div style="font-size:12px;color:var(--muted);margin-top:4px">${litrosAno > 0 ? litrosAno.toFixed(1).replace('.', ',') + ' L no ano' : 'Sem abastecimentos neste ano'}</div>
            </div>
            <div style="text-align:right">
              <div style="font-size:12px;color:var(--muted)">Combustível total</div>
              <div style="font-size:18px;font-weight:600;color:#9a3412">${fmtMoney(totalCombustivelGeral)}</div>
              <div style="font-size:11px;color:var(--muted);margin-top:6px">Detalhes em Abastecimentos</div>
            </div>
          </div>
        </div>
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px">${editando ? 'Editar lançamento' : 'Novo lançamento'}</h3>
          <input type="hidden" id="cu-edit-id" value="${editando ? editando.id : ''}" />
          <div class="form-group">
            <label>Veículo *</label>
            <select id="cu-veiculo">${optV}</select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Tipo *</label>
              <select id="cu-tipo" onchange="onTipoCustoChange()">${optT}</select>
            </div>
            <div class="form-group">
              <label>Valor (R$) *</label>
              <input type="number" id="cu-valor" min="0" step="0.01" placeholder="0,00" value="${editando && editando.valor != null ? editando.valor : ''}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Data *</label>
              <input type="date" id="cu-data" value="${editando && editando.data ? editando.data : new Date().toISOString().slice(0,10)}" />
            </div>
            <div class="form-group">
              <label id="cu-ref-label">Referência / exercício</label>
              <input type="text" id="cu-ref" placeholder="Ex: IPVA 2026" value="${editando && editando.referencia ? String(editando.referencia).replace(/"/g,'&quot;') : ''}" />
            </div>
          </div>
          <div class="form-group">
            <label>Forma de pagamento</label>
            <select id="cu-pag">
              ${['Pix','Cartão de crédito','Cartão de débito','Boleto','Débito automático','Dinheiro','Transferência','Outro'].map(f =>
                `<option ${editando && editando.formaPagamento === f ? 'selected' : ''}>${f}</option>`
              ).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Observações</label>
            <textarea id="cu-obs" rows="2" placeholder="Parcelas, protocolo, seguradora…">${editando && editando.observacoes ? String(editando.observacoes).replace(/</g,'&lt;') : ''}</textarea>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary btn-block" style="flex:1" onclick="salvarCusto()">${editando ? 'Salvar alterações' : 'Lançar custo'}</button>
            ${editando ? `<button class="btn btn-outline btn-block" style="flex:1" onclick="window._editandoCustoId=null;renderDonoCustos()">Cancelar edição</button>` : ''}
          </div>
        </div>
        <div class="page-header" style="margin-top:8px"><div><h2 style="font-size:18px">Histórico</h2></div></div>
        <div class="card">${hist}</div>
      `;
      onTipoCustoChange();
    }

    function onTipoCustoChange() {
      const tipo = document.getElementById('cu-tipo')?.value;
      const lab = document.getElementById('cu-ref-label');
      const inp = document.getElementById('cu-ref');
      if (!lab || !inp) return;
      const mapa = {
        ipva: 'Exercício (ex: 2026)',
        seguro: 'Apólice / vigência',
        licenciamento: 'Exercício / CRLV',
        multa: 'Auto de infração',
        pedagio: 'Trecho / tag',
        outro: 'Referência'
      };
      lab.textContent = mapa[tipo] || 'Referência';
      if (!inp.value && tipo === 'ipva') {
        inp.placeholder = 'IPVA ' + new Date().getFullYear();
      }
    }

    function salvarCusto() {
      if (!DB.custos) DB.custos = [];
      const veiculoId = document.getElementById('cu-veiculo')?.value;
      const tipo = document.getElementById('cu-tipo')?.value || 'outro';
      const valor = parseFloat(document.getElementById('cu-valor')?.value);
      const data = document.getElementById('cu-data')?.value;
      const referencia = (document.getElementById('cu-ref')?.value || '').trim();
      const formaPagamento = document.getElementById('cu-pag')?.value || '';
      const observacoes = (document.getElementById('cu-obs')?.value || '').trim();
      const editId = (document.getElementById('cu-edit-id')?.value || '').trim();

      if (!veiculoId) { toast('Selecione o veículo'); return; }
      if (isNaN(valor) || valor < 0) { toast('Informe o valor'); return; }
      if (!data) { toast('Informe a data'); return; }

      if (editId) {
        const c = DB.custos.find(x => x.id === editId);
        if (!c) { toast('Lançamento não encontrado'); return; }
        c.veiculoId = veiculoId;
        c.tipo = tipo;
        c.valor = valor;
        c.data = data;
        c.referencia = referencia;
        c.formaPagamento = formaPagamento;
        c.observacoes = observacoes;
        c.editadoEm = new Date().toISOString();
        window._editandoCustoId = null;
        toast('Custo atualizado');
      } else {
        DB.custos.unshift({
          id: uid(),
          veiculoId,
          tipo,
          valor,
          data,
          referencia,
          formaPagamento,
          observacoes,
          origem: 'dono',
          criadoEm: new Date().toISOString()
        });
        toast('Custo lançado: ' + labelTipoCusto(tipo) + ' · ' + fmtMoney(valor));
      }
      save();
      renderDonoCustos();
    }

    function editarCusto(id) {
      window._editandoCustoId = id;
      renderDonoCustos();
      const card = document.getElementById('dono-custos');
      if (card) card.scrollTop = 0;
    }

    function excluirCusto(id) {
      if (!confirm('Excluir este lançamento de custo?')) return;
      DB.custos = (DB.custos || []).filter(c => c.id !== id);
      if (window._editandoCustoId === id) window._editandoCustoId = null;
      save();
      toast('Custo removido');
      renderDonoCustos();
    }

    function renderDonoManutencao() {
      const el = document.getElementById('dono-manutencao');
      let meus = meusVeiculos();
      if (windowFiltroVeiculoId) {
        meus = meus.filter(v => v.id === windowFiltroVeiculoId);
      }
      const meusIds = meusVeiculos().map(v => v.id);
      let html = bannerFiltroVeiculo() + `
        <div class="page-header">
          <div><h2>Manutenções</h2><p>Preventivas conforme manual do veículo</p></div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button class="btn btn-outline btn-sm" onclick="baixarExemploManual()">📄 Exemplo JSON</button>
            <button class="btn btn-primary btn-sm" onclick="registrarManutencaoManual()">+ Registrar feita</button>
          </div>
        </div>
        <div class="card" style="background:#f8fafc">
          <div class="manut-acc-head" onclick="const b=document.getElementById('manut-help-body');const c=document.getElementById('manut-help-chev');if(b){b.classList.toggle('collapsed');c&&c.classList.toggle('open');}">
            <div style="display:flex;align-items:center;gap:10px">
              <span class="manut-acc-chevron" id="manut-help-chev">▶</span>
              <strong style="font-size:14px">Como obter o plano do manual</strong>
            </div>
          </div>
          <div class="manut-acc-body collapsed" id="manut-help-body">
            <p style="font-size:13px;color:var(--text-secondary);margin:0">
              1) <strong>Exemplo JSON</strong> — baixa um arquivo modelo, edite os km conforme o manual e use <strong>Importar JSON</strong>.<br>
              2) <strong>Aplicar modelo</strong> — planos típicos por marca (não é o manual oficial).<br>
              3) <strong>Importar PDF</strong> — lê o texto do manual (se não for só imagem), sugere intervalos; você confirma.<br>
              4) <strong>Editar JSON</strong> — cola o plano direto, sem arquivo.
            </p>
          </div>
        </div>`;

      if (meus.length === 0) {
        html += `<div class="card empty-state"><div class="empty-icon">🛠️</div><p>Cadastre um veículo primeiro.</p></div>`;
        el.innerHTML = html;
        return;
      }

      const modelosOpt = Object.keys(MANUAIS_MODELO).map(k =>
        `<option value="${k}">${MANUAIS_MODELO[k].titulo}</option>`
      ).join('');

      if (!window._manutOpen) window._manutOpen = {};
      // com 1 veículo deixa aberto; com vários, abre o que tiver mais itens atrasados (ou o primeiro)
      if (meus.length === 1) {
        window._manutOpen[meus[0].id] = true;
      } else {
        const algumAberto = meus.some(v => window._manutOpen[v.id]);
        if (!algumAberto) {
          let melhor = meus[0].id, piorScore = -1;
          meus.forEach(v => {
            const plano = getPreventivas(v);
            let atras = 0;
            plano.forEach(p => {
              const ultima = (DB.ultimaManutencao[v.id] || {})[p.nome] || 0;
              const intv = p.intervaloKm || 0;
              if (!intv) return;
              const prox = ultima > 0 ? ultima + intv : intv;
              if (v.km >= prox) atras++;
            });
            if (atras > piorScore) { piorScore = atras; melhor = v.id; }
          });
          window._manutOpen[melhor] = true;
        }
      }

      meus.forEach(v => {
        const plano = getPreventivas(v);
        const fonte = v.planoPreventiva
          ? (v.planoPreventiva.fonte || 'Manual importado')
          : 'Plano genérico (padrão)';
        // contagem rápida de atrasadas / ok
        let nAtras = 0, nOk = 0;
        plano.forEach(p => {
          const ultima = (DB.ultimaManutencao[v.id] || {})[p.nome] || 0;
          const intv = p.intervaloKm || 0;
          if (!intv) return;
          const prox = ultima > 0 ? ultima + intv : intv;
          if (v.km >= prox) nAtras++; else nOk++;
        });
        const aberto = !!window._manutOpen[v.id];
        const resumoBadge = nAtras
          ? `<span class="status late">${nAtras} pendente${nAtras > 1 ? 's' : ''}</span>`
          : `<span class="status ok">${plano.length} itens</span>`;
        html += `<div class="card">
          <div class="manut-acc-head" onclick="toggleManutVeiculo('${v.id}')">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
              <span class="manut-acc-chevron ${aberto ? 'open' : ''}" id="manut-chev-${v.id}">▶</span>
              <div style="min-width:0">
                <h3 style="font-size:16px;font-weight:600;margin:0">${v.marca} ${v.modelo}${v.versao ? ' ' + v.versao : ''}</h3>
                <div style="font-size:12px;color:var(--muted);margin-top:2px">📋 ${fonte}${meus.length > 1 ? ' · toque para ' + (aberto ? 'recolher' : 'expandir') : ''}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end">
              ${resumoBadge}
              <span class="km-badge">${fmtKm(v.km)} km</span>
            </div>
          </div>
          <div class="manut-acc-body ${aberto ? '' : 'collapsed'}" id="manut-body-${v.id}">
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;align-items:center">
            <select id="manual-modelo-${v.id}" style="flex:1;min-width:160px;padding:8px 10px;border-radius:8px;border:1.5px solid var(--border);font-size:13px">
              ${modelosOpt}
            </select>
            <button class="btn btn-sm btn-outline" onclick="aplicarModeloManual('${v.id}', document.getElementById('manual-modelo-${v.id}').value)">Aplicar modelo</button>
            <button class="btn btn-sm btn-outline" onclick="document.getElementById('manual-file-${v.id}').click()">Importar JSON</button>
            <input type="file" id="manual-file-${v.id}" accept="application/json,.json" style="display:none"
              onchange="importarManualJson('${v.id}', this.files[0]); this.value='';" />
            <button class="btn btn-sm btn-outline" onclick="document.getElementById('manual-pdf-${v.id}').click()">Importar PDF</button>
            <input type="file" id="manual-pdf-${v.id}" accept="application/pdf,.pdf" style="display:none"
              onchange="importarManualPdf('${v.id}', this.files[0]); this.value='';" />
            <button class="btn btn-sm btn-outline" onclick="abrirEditorManualJson('${v.id}')">Editar JSON</button>
            ${v.planoPreventiva ? `<button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="limparPlanoManual('${v.id}')">Limpar plano</button>` : ''}
          </div>`;
        plano.forEach(p => {
          const ultima = (DB.ultimaManutencao[v.id] || {})[p.nome] || 0;
          const intv = p.intervaloKm || 0;
          // km em que a manutenção atual venceu / vence
          let devidaEm;
          if (ultima > 0) {
            devidaEm = ultima + intv;
          } else if (intv > 0) {
            // sem registro: último marco do plano até o km atual
            devidaEm = Math.floor(v.km / intv) * intv;
            if (devidaEm < intv) devidaEm = intv; // primeira do plano
          } else {
            devidaEm = v.km;
          }
          const proximaKm = devidaEm + (ultima > 0 || v.km >= devidaEm ? (v.km >= devidaEm ? intv : 0) : 0);
          // simplifica: próxima prevista = devidaEm se ainda não passou; senão próximo ciclo
          let alvoKm = devidaEm;
          if (v.km >= devidaEm && intv > 0) {
            // quantos ciclos atrasados
            const ciclos = Math.floor((v.km - (ultima || 0)) / intv);
            alvoKm = (ultima || 0) + Math.max(1, ciclos) * intv;
            // se exatamente no marco, mostra este; se passou, o último vencido
            if (alvoKm > v.km) alvoKm = alvoKm - intv;
            if (alvoKm < intv && !ultima) alvoKm = intv;
          }

          const falta = alvoKm - v.km; // negativo = atrasada
          // próxima a fazer (olhando para frente)
          let proximaFazer = ultima > 0 ? ultima + intv : (Math.floor(v.km / intv) + 1) * intv;
          if (proximaFazer <= v.km) proximaFazer = v.km + (intv - (v.km % intv)) % intv || (v.km + intv);
          if (ultima > 0) proximaFazer = ultima + intv;
          else {
            const resto = v.km % intv;
            proximaFazer = resto === 0 ? v.km + intv : v.km + (intv - resto);
          }

          const atrasada = proximaFazer <= v.km || (ultima === 0 && v.km >= intv);
          // km que "deveria ter feito" = último vencimento
          let deveriaKm;
          if (ultima > 0) {
            deveriaKm = ultima + intv;
            if (deveriaKm > v.km) deveriaKm = null; // ainda não venceu
          } else {
            deveriaKm = Math.floor(v.km / intv) * intv;
            if (deveriaKm < intv) deveriaKm = null; // nem chegou na 1ª
          }

          let cls = 'ok';
          let texto;
          if (atrasada && deveriaKm) {
            cls = 'late';
            texto = `Deveria aos ${fmtKm(deveriaKm)} km`;
          } else if (proximaFazer - v.km <= Math.min(2000, intv * 0.2)) {
            cls = 'warn';
            texto = `Fazer aos ${fmtKm(proximaFazer)} km`;
          } else {
            texto = `Fazer aos ${fmtKm(proximaFazer)} km`;
          }

          const meses = p.intervaloMeses ? ` ou a cada ${p.intervaloMeses} meses` : '';
          let detalhe = `A cada ${fmtKm(intv)} km${meses}`;
          if (ultima) detalhe += ` · Última: ${fmtKm(ultima)} km`;
          else detalhe += ' · Ainda não registrada';
          if (deveriaKm && v.km >= deveriaKm) {
            detalhe += ` · Venceu em ${fmtKm(deveriaKm)} km`;
          } else {
            detalhe += ` · Próxima: ${fmtKm(proximaFazer)} km`;
          }

          const nomeEsc = String(p.nome).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
          html += `
            <div class="list-item" style="cursor:pointer" title="Toque para lançar este serviço"
              onclick="abrirModalPreventivaFeita('${v.id}', '${nomeEsc}')">
              <div style="flex:1;min-width:0">
                <strong style="font-size:14px">${p.nome}</strong>
                <div style="font-size:12px;color:var(--muted)">${detalhe}</div>
              </div>
              <span class="status ${cls}">${texto}</span>
            </div>`;
        });
        html += `</div></div>`; // body + card
      });

      html += `<div class="card"><h3 style="font-size:15px;font-weight:600;margin-bottom:12px">Histórico de serviços</h3>`;
      const meusServicos = DB.servicos.filter(s => meusIds.includes(s.veiculoId) && (!windowFiltroVeiculoId || s.veiculoId === windowFiltroVeiculoId));
      if (meusServicos.length === 0) {
        html += `<div class="empty-state" style="padding:24px"><p>Nenhum serviço ainda.</p></div>`;
      } else {
        meusServicos.forEach(s => {
          const v = DB.veiculos.find(x => x.id === s.veiculoId);
          const of = DB.oficinas.find(x => x.id === s.oficinaId);
          const doDono = s.origem === 'dono' || !s.oficinaId;
          const origemTxt = doDono ? 'Você lançou' : (of ? of.nome : 'Oficina');
          let acoes = '';
          if (doDono) {
            acoes = `<div class="actions-row" style="flex-wrap:wrap">
              <button class="btn btn-sm btn-outline" onclick="event.stopPropagation();editarServicoDono('${s.id}')">✏️ Editar</button>
              <button class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="event.stopPropagation();excluirServicoDono('${s.id}')">🗑️</button>
            </div>`;
          } else {
            acoes = `<div class="actions-row" style="flex-wrap:wrap">
              <span class="status ok" style="font-size:11px">oficina</span>
              <button class="btn btn-sm btn-outline" onclick="event.stopPropagation();anexarNfeServicoDono('${s.id}')" title="Anexar NF-e ou documento">📎 NF-e</button>
            </div>`;
          }
          const galeria = htmlFotosServico(s.fotos, s.id);
          let nfeHtml = '';
          if (s.nfe && s.nfe.dataUrl) {
            const nfeNome = (s.nfe.nome || 'NF-e').replace(/</g, '');
            nfeHtml = `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;background:#f8fafc;border-radius:10px;border:1px solid var(--border)">
              <span>📄</span>
              <span style="font-size:12px;flex:1;min-width:100px"><strong>NF-e</strong> · ${nfeNome}</span>
              <button class="btn btn-sm btn-outline" onclick="event.stopPropagation();abrirAnexoNfe(DB.servicos.find(x=>x.id==='${s.id}')?.nfe)">Abrir</button>
              <button class="btn btn-sm btn-ghost" style="color:var(--danger)" onclick="event.stopPropagation();removerNfeServicoDono('${s.id}')">Remover</button>
            </div>`;
          } else if (doDono) {
            nfeHtml = `<button class="btn btn-sm btn-outline" style="align-self:flex-start" onclick="event.stopPropagation();anexarNfeServicoDono('${s.id}')">📎 Anexar NF-e</button>`;
          }
          html += `
            <div class="list-item" style="flex-direction:column;align-items:stretch;gap:8px">
              <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start;width:100%">
                <div style="flex:1;min-width:0">
                  <strong style="font-size:14px">${fmtDate(s.data)} · ${origemTxt}</strong>
                  <div style="font-size:13px;color:var(--text-secondary)">${v ? v.modelo : ''} · ${(s.itens||[]).join(', ')} · ${fmtKm(s.km)} km</div>
                  ${s.observacoes ? `<div style="font-size:12px;color:var(--muted);margin-top:2px">${s.observacoes}</div>` : ''}
                </div>
                ${acoes}
              </div>
              ${galeria}
              ${nfeHtml}
            </div>`;
        });
      }
      html += `</div>`;
      el.innerHTML = html;
    }

    function editarServicoDono(servicoId) {
      const s = DB.servicos.find(x => x.id === servicoId);
      if (!s) return;
      if (s.origem !== 'dono' && s.oficinaId) {
        toast('Lançamento da oficina: só a oficina pode alterar (e notificar você se já estiver pago)');
        return;
      }
      abrirModalPreventivaFeita(s.veiculoId, (s.itens && s.itens[0]) || '');
      document.getElementById('pf-edit-id').value = s.id;
      document.getElementById('pf-titulo').textContent = 'Editar lançamento';
      document.getElementById('pf-subtitulo').textContent = 'Altere os dados e salve. O plano de preventivas será recalculado.';
      document.getElementById('pf-km').value = s.km;
      document.getElementById('pf-data').value = s.data || '';
      document.getElementById('pf-obs').value = s.observacoes || '';
      const pfValE = document.getElementById('pf-valor');
      if (pfValE) pfValE.value = s.valorTotal != null ? s.valorTotal : '';
      pendingFotosPreventiva = (s.fotos && s.fotos.length) ? s.fotos.slice() : [];
      const prev = document.getElementById('pf-preview');
      if (prev) {
        prev.innerHTML = pendingFotosPreventiva.length
          ? '<div class="photo-thumbs">' + pendingFotosPreventiva.map(src => `<img src="${src}" alt="foto">`).join('') + '</div>'
          : '📷 Nenhuma foto ainda';
      }
      pendingNfePreventiva = s.nfe ? { ...s.nfe } : null;
      renderPfNfePreview();
      if (s.itens && s.itens[0]) {
        const sel = document.getElementById('pf-item');
        const opt = [...sel.options].find(o => o.value === s.itens[0]);
        if (opt) sel.value = s.itens[0];
        else {
          sel.value = '__outro__';
          document.getElementById('pf-outro').value = s.itens[0];
          onPfItemChange();
        }
      }
    }

    function excluirServicoDono(servicoId) {
      const s = DB.servicos.find(x => x.id === servicoId);
      if (!s) return;
      if (s.origem !== 'dono' && s.oficinaId) {
        toast('Não é possível excluir lançamento da oficina por aqui');
        return;
      }
      if (!confirm('Excluir este lançamento? O marco de preventiva pode precisar ser ajustado manualmente.')) return;
      DB.servicos = DB.servicos.filter(x => x.id !== servicoId);
      save();
      toast('Lançamento excluído');
      renderDonoManutencao();
    }

    
    let pendingFotosPreventiva = [];

    async function previewFotosPreventiva(input) {
      if (!input.files || !input.files.length) return;
      const prev = document.getElementById('pf-preview');
      if (prev) prev.innerHTML = 'comprimindo…';
      const novas = await Promise.all(
        Array.from(input.files).slice(0, 6).map(f => compressImageFile(f, 900))
      );
      pendingFotosPreventiva = (pendingFotosPreventiva || []).concat(novas).slice(0, 12);
      if (prev) {
        prev.innerHTML = pendingFotosPreventiva.length
          ? '<div class="photo-thumbs">' + pendingFotosPreventiva.map(s => `<img src="${s}" alt="foto">`).join('') + '</div>'
          : '📷 Nenhuma foto ainda';
      }
      input.value = '';
    }

    function limparFotosPreventiva() {
      pendingFotosPreventiva = [];
      const prev = document.getElementById('pf-preview');
      if (prev) prev.innerHTML = '📷 Nenhuma foto ainda';
    }

    let pendingNfePreventiva = null; // { nome, tipo, dataUrl }

    function htmlPreviewNfe(nfe) {
      if (!nfe || !nfe.dataUrl) return '📄 Nenhum arquivo ainda';
      const nome = nfe.nome || 'NF-e';
      if ((nfe.tipo || '').includes('pdf') || /\.pdf$/i.test(nome)) {
        return `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span style="font-size:28px">📄</span>
          <div>
            <strong style="font-size:13px;color:var(--text)">${nome}</strong>
            <div style="font-size:11px;color:var(--muted)">PDF anexado</div>
          </div>
          <button type="button" class="btn btn-sm btn-outline" onclick="event.stopPropagation();abrirAnexoNfe(pendingNfePreventiva || window._nfeView)">Abrir</button>
        </div>`;
      }
      return `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <img src="${nfe.dataUrl}" alt="NF-e" style="max-height:72px;border-radius:8px;border:1px solid var(--border)" />
        <div>
          <strong style="font-size:13px;color:var(--text)">${nome}</strong>
          <div style="font-size:11px;color:var(--muted)">Imagem da nota</div>
        </div>
        <button type="button" class="btn btn-sm btn-outline" onclick="event.stopPropagation();abrirAnexoNfe(pendingNfePreventiva || window._nfeView)">Abrir</button>
      </div>`;
    }

    function renderPfNfePreview() {
      const prev = document.getElementById('pf-nfe-preview');
      if (!prev) return;
      prev.innerHTML = htmlPreviewNfe(pendingNfePreventiva);
    }

    async function previewNfePreventiva(input) {
      const file = input.files && input.files[0];
      if (!file) return;
      const maxBytes = 2.5 * 1024 * 1024;
      if (file.size > maxBytes) {
        toast('Arquivo muito grande (máx. 2,5 MB). Comprima o PDF ou use foto menor.');
        input.value = '';
        return;
      }
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      const isImg = (file.type || '').startsWith('image/');
      if (!isPdf && !isImg) {
        toast('Use PDF ou imagem (JPG/PNG)');
        input.value = '';
        return;
      }
      try {
        let dataUrl;
        if (isImg) {
          dataUrl = await compressImageFile(file, 1200);
        } else {
          dataUrl = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result);
            r.onerror = reject;
            r.readAsDataURL(file);
          });
        }
        pendingNfePreventiva = { nome: file.name, tipo: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'), dataUrl };
        renderPfNfePreview();
        toast('NF-e anexada');
      } catch (e) {
        console.error(e);
        toast('Falha ao ler o arquivo');
      }
      input.value = '';
    }

    function limparNfePreventiva() {
      pendingNfePreventiva = null;
      renderPfNfePreview();
    }

    function abrirAnexoNfe(nfe) {
      if (!nfe || !nfe.dataUrl) { toast('Nenhum anexo'); return; }
      const w = window.open('');
      if (!w) { toast('Permita pop-ups para abrir o anexo'); return; }
      const isPdf = (nfe.tipo || '').includes('pdf') || /\.pdf$/i.test(nfe.nome || '');
      if (isPdf) {
        w.document.write('<title>' + (nfe.nome || 'NF-e') + '</title><embed src="' + nfe.dataUrl + '" type="application/pdf" width="100%" height="100%" style="position:fixed;inset:0;border:0" />');
      } else {
        w.document.write('<title>' + (nfe.nome || 'NF-e') + '</title><body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="' + nfe.dataUrl + '" style="max-width:100%;max-height:100vh" /></body>');
      }
      w.document.close();
    }

    /** Anexar NF-e a um lançamento já existente (inclusive da oficina) — só o dono */
    async function anexarNfeServicoDono(servicoId) {
      const s = (DB.servicos || []).find(x => x.id === servicoId);
      if (!s) return;
      const meus = meusVeiculos().map(v => v.id);
      if (!meus.includes(s.veiculoId)) { toast('Só o dono do veículo pode anexar'); return; }
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*,application/pdf,.pdf';
      input.onchange = async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        if (file.size > 2.5 * 1024 * 1024) { toast('Arquivo muito grande (máx. 2,5 MB)'); return; }
        const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
        const isImg = (file.type || '').startsWith('image/');
        if (!isPdf && !isImg) { toast('Use PDF ou imagem'); return; }
        try {
          let dataUrl;
          if (isImg) dataUrl = await compressImageFile(file, 1200);
          else {
            dataUrl = await new Promise((resolve, reject) => {
              const r = new FileReader();
              r.onload = () => resolve(r.result);
              r.onerror = reject;
              r.readAsDataURL(file);
            });
          }
          s.nfe = { nome: file.name, tipo: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'), dataUrl };
          s.nfeAnexadoEm = new Date().toISOString();
          save();
          toast('NF-e anexada ao lançamento');
          renderDonoManutencao();
        } catch (e) {
          console.error(e);
          toast('Falha ao anexar');
        }
      };
      input.click();
    }

    function removerNfeServicoDono(servicoId) {
      const s = (DB.servicos || []).find(x => x.id === servicoId);
      if (!s || !s.nfe) return;
      if (!confirm('Remover a NF-e / documento anexado?')) return;
      delete s.nfe;
      delete s.nfeAnexadoEm;
      save();
      toast('Anexo removido');
      renderDonoManutencao();
    }

    function abrirModalPreventivaFeita(veiculoId, nomeItem) {
      const meus = meusVeiculos();
      if (meus.length === 0) { toast('Cadastre um veículo primeiro'); return; }
      const selV = document.getElementById('pf-veiculo');
      selV.innerHTML = meus.map(v =>
        `<option value="${v.id}">${v.marca} ${v.modelo}${v.versao ? ' ' + v.versao : ''} · ${fmtKm(v.km)} km</option>`
      ).join('');
      if (veiculoId && meus.some(v => v.id === veiculoId)) selV.value = veiculoId;
      atualizarOpcoesPreventiva(nomeItem || '');
      const v = DB.veiculos.find(x => x.id === selV.value) || meus[0];
      const hoje = new Date().toISOString().slice(0, 10);
      document.getElementById('pf-data').value = hoje;
      document.getElementById('pf-obs').value = '';
      document.getElementById('pf-km').value = v ? v.km : '';
      document.getElementById('pf-outro').value = '';
      document.getElementById('pf-outro-wrap').style.display = 'none';
      document.getElementById('pf-edit-id').value = '';
      pendingNfePreventiva = null;
      renderPfNfePreview();
      limparFotosPreventiva();

      const titulo = document.getElementById('pf-titulo');
      const sub = document.getElementById('pf-subtitulo');
      const dica = document.getElementById('pf-dica');
      if (nomeItem) {
        titulo.textContent = 'Lançar: ' + nomeItem;
        sub.textContent = 'Confirme a km e a data em que o serviço foi feito.';
        // sugere km: se houver vencimento no plano, usa o maior entre vencimento e km atual? prefer km atual
        if (v) {
          const plano = getPreventivas(v);
          const item = plano.find(p => p.nome === nomeItem);
          const ultima = (DB.ultimaManutencao[v.id] || {})[nomeItem] || 0;
          const intv = item ? item.intervaloKm : 0;
          let msg = 'Km atual do veículo: ' + fmtKm(v.km) + '.';
          if (ultima) msg += ' Última registrada: ' + fmtKm(ultima) + ' km.';
          if (intv) {
            const devida = ultima ? ultima + intv : Math.floor(v.km / intv) * intv;
            if (devida && devida <= v.km) msg += ' Segundo o plano, venceu em ' + fmtKm(devida) + ' km.';
          }
          dica.textContent = msg;
        } else {
          dica.textContent = '';
        }
      } else {
        titulo.textContent = 'Lançar manutenção';
        sub.textContent = 'Escolha o veículo, o serviço, a km e a data.';
        dica.textContent = v ? ('Km atual: ' + fmtKm(v.km)) : '';
      }
      document.getElementById('modal-preventiva').classList.add('show');
    }

    function onPfItemChange() {
      const sel = document.getElementById('pf-item');
      const wrap = document.getElementById('pf-outro-wrap');
      if (sel.value === '__outro__') {
        wrap.style.display = 'block';
      } else {
        wrap.style.display = 'none';
        document.getElementById('pf-outro').value = '';
      }
    }

    function atualizarOpcoesPreventiva(preselect) {
      const vid = document.getElementById('pf-veiculo').value;
      const v = DB.veiculos.find(x => x.id === vid);
      const sel = document.getElementById('pf-item');
      if (!v) { sel.innerHTML = '<option value="">—</option>'; return; }
      const plano = getPreventivas(v);
      sel.innerHTML = plano.map(p =>
        `<option value="${String(p.nome).replace(/"/g, '&quot;')}">${p.nome} (a cada ${fmtKm(p.intervaloKm)} km)</option>`
      ).join('') + '<option value="__outro__">Outro (preencher abaixo)</option>';
      if (preselect) {
        const opt = [...sel.options].find(o => o.value === preselect);
        if (opt) sel.value = preselect;
        else {
          sel.value = '__outro__';
          document.getElementById('pf-outro').value = preselect;
        }
      }
      onPfItemChange();
      document.getElementById('pf-km').value = v.km;
    }

    function marcarPreventivaFeita(veiculoId, nome) {
      abrirModalPreventivaFeita(veiculoId, nome);
    }

    function registrarManutencaoManual() {
      abrirModalPreventivaFeita(null, null);
    }

    function confirmarPreventivaFeita() {
      const vid = document.getElementById('pf-veiculo').value;
      const v = DB.veiculos.find(x => x.id === vid);
      if (!v) { toast('Selecione o veículo'); return; }
      let nome = document.getElementById('pf-item').value;
      if (nome === '__outro__') {
        nome = (document.getElementById('pf-outro').value || '').trim();
        if (!nome) { toast('Informe o nome do serviço'); return; }
      }
      const km = parseInt(document.getElementById('pf-km').value, 10);
      if (isNaN(km) || km < 0) { toast('Informe a km válida'); return; }
      const data = document.getElementById('pf-data').value || new Date().toISOString().slice(0, 10);
      const obs = (document.getElementById('pf-obs').value || '').trim();
      const valorTotal = parseFloat(document.getElementById('pf-valor')?.value) || 0;

      if (!DB.ultimaManutencao[v.id]) DB.ultimaManutencao[v.id] = {};
      DB.ultimaManutencao[v.id][nome] = km;
      if (km > v.km) v.km = km;

      const editId = (document.getElementById('pf-edit-id')?.value || '').trim();
      let servicoRef = null;
      if (editId) {
        const s = DB.servicos.find(x => x.id === editId);
        if (s && (s.origem === 'dono' || !s.oficinaId)) {
          s.veiculoId = v.id;
          s.data = data;
          s.km = km;
          s.itens = [nome];
          s.observacoes = obs;
          s.fotos = (pendingFotosPreventiva || []).slice();
          s.nfe = pendingNfePreventiva ? { ...pendingNfePreventiva } : null;
          s.valorTotal = valorTotal;
          s.editadoEm = new Date().toISOString();
          servicoRef = s;
          toast('Lançamento atualizado: ' + nome + ' · ' + fmtKm(km) + ' km');
        } else {
          toast('Não foi possível editar este registro');
        }
      } else {
        servicoRef = {
          id: uid(),
          veiculoId: v.id,
          oficinaId: null,
          data,
          km,
          itens: [nome],
          fotos: (pendingFotosPreventiva || []).slice(),
          nfe: pendingNfePreventiva ? { ...pendingNfePreventiva } : null,
          observacoes: obs,
          cliente: SESSION.nome || '',
          valorTotal,
          recebido: valorTotal > 0,
          formaPagamento: valorTotal > 0 ? 'Particular' : null,
          origem: 'dono'
        };
        DB.servicos.unshift(servicoRef);
        toast('Lançamento salvo: ' + nome + ' · ' + fmtKm(km) + ' km');
      }
      if (servicoRef) sincronizarCustoDeServico(servicoRef);

      pendingFotosPreventiva = [];
      pendingNfePreventiva = null;
      save();
      fecharModal('modal-preventiva');
      renderDonoManutencao();
    }




    // ===================== MARKETPLACE OFICINAS + AGENDAR =====================
    let bookingOficinaId = null;

    function horariosOcupados(oficinaId, data) {
      return DB.agendamentos
        .filter(a => a.oficinaId === oficinaId && a.data === data && a.status !== 'rejeitado' && a.status !== 'cancelado')
        .map(a => a.hora);
    }

    function horariosLivres(oficinaId, data) {
      const ocup = new Set(horariosOcupados(oficinaId, data));
      return HORARIOS.filter(h => !ocup.has(h));
    }

    function renderDonoOficinas() {
      const el = document.getElementById('dono-oficinas');
      if (!window._filtroTipoEstab) window._filtroTipoEstab = 'todos';
      const filtro = window._filtroTipoEstab;
      const tipoArg = filtro === 'todos' ? null : filtro;
      const lista = oficinasAprovadas(tipoArg);
      const q = (document.getElementById('of-busca')?.value || '').trim();

      let filtradas = lista.map(o => ({ ...o, _dist: distanciaOficina(o) }));
      if (q) {
        filtradas = filtradas.filter(o => {
          const blob = [o.nome, o.cidade, o.uf, o.especialidades, o.endereco, o.contato, o.tipo].join(' ');
          return includesCI(blob, q);
        });
      }
      filtradas.sort((a, b) => {
        if (a._dist == null && b._dist == null) return (a.nome || '').localeCompare(b.nome || '');
        if (a._dist == null) return 1;
        if (b._dist == null) return -1;
        return a._dist - b._dist;
      });

      const nMec = oficinasAprovadas('mecanica').length;
      const nLav = oficinasAprovadas('lavagem').length;
      const nAll = oficinasAprovadas(null).length;

      const geoLabel = userGeo
        ? `📍 Ordenado pela sua localização (${userGeo.lat.toFixed(3)}, ${userGeo.lng.toFixed(3)})`
        : 'Ative a localização para ver os mais próximos';

      const tab = (id, label, count) => {
        const on = filtro === id;
        return `<button type="button" class="btn btn-sm ${on ? 'btn-primary' : 'btn-outline'}"
          style="border-radius:20px;padding:6px 12px;font-size:12px"
          onclick="window._filtroTipoEstab='${id}';renderDonoOficinas()">${label} (${count})</button>`;
      };

      let html = `
        <div class="page-header">
          <div>
            <h2>Onde agendar</h2>
            <p>Mecânicas e lavagens aprovadas · escolha e agende</p>
          </div>
          <button class="btn btn-outline btn-sm" onclick="solicitarLocalizacao(() => renderDonoOficinas())">📍 Usar minha localização</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
          ${tab('todos', 'Todos', nAll)}
          ${tab('mecanica', '🔧 Mecânica', nMec)}
          ${tab('lavagem', '🫧 Lavagem', nLav)}
        </div>
        <div class="card" style="padding:14px 16px;margin-bottom:16px">
          <input type="search" id="of-busca" placeholder="Buscar por nome, cidade ou serviço..."
            value="${q.replace(/"/g, '&quot;')}"
            oninput="renderDonoOficinas()"
            style="margin:0" />
          <p style="font-size:12px;color:var(--muted);margin-top:10px;margin-bottom:0">${geoLabel}</p>
        </div>`;

      if (filtradas.length === 0) {
        const msgVazio = lista.length === 0
          ? (filtro === 'lavagem' ? 'Nenhuma lavagem aprovada ainda.' :
             filtro === 'mecanica' ? 'Nenhuma oficina/mecânica aprovada ainda.' :
             'Nenhum estabelecimento aprovado ainda.')
          : 'Nenhum resultado para a busca.';
        html += `<div class="card empty-state">
          <div class="empty-icon">${filtro === 'lavagem' ? '🫧' : '🏢'}</div>
          <p>${msgVazio}</p>
        </div>`;
      } else {
        filtradas.forEach(o => {
          const isLav = (o.tipo || 'mecanica') === 'lavagem';
          const pal = getPaleta(o.cor);
          const local = [o.cidade, o.uf].filter(Boolean).join('/') || o.distancia || 'Local não informado';
          const end = o.endereco || '';
          const nota = o.nota != null && o.nota !== '' ? `<span class="status ok">${o.nota} ★</span>` : '';
          const distTxt = o._dist != null
            ? (o._dist < 1 ? `${Math.round(o._dist * 1000)} m` : `${o._dist.toFixed(1)} km`)
            : null;
          const badgeTipo = isLav
            ? '<span class="status info" style="font-size:10px">🫧 Lavagem</span>'
            : '<span class="status ok" style="font-size:10px">🔧 Mecânica</span>';
          const iconEsp = isLav ? '🫧' : '🔧';
          html += `
            <div class="card" style="cursor:pointer;border-left:4px solid ${pal.primary};background:linear-gradient(90deg, ${pal.light} 0%, #fff 28%)"
              onclick="abrirAgendarNaOficina('${o.id}')">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
                <div style="display:flex;gap:12px;flex:1;min-width:0">
                  ${logoHtml(o, 52)}
                  <div style="min-width:0">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <h3 style="font-size:16px;font-weight:600">${o.nome}</h3>
                      ${badgeTipo}
                      ${nota}
                      ${distTxt ? `<span class="status info">${distTxt}</span>` : ''}
                    </div>
                    <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">📍 ${local}${end ? ' · ' + end : ''}</div>
                    ${o.especialidades ? `<div style="font-size:13px;color:var(--muted);margin-top:4px">${iconEsp} ${o.especialidades}</div>` : ''}
                    ${o.telefone ? `<div style="font-size:12px;color:var(--muted);margin-top:4px">📞 ${o.telefone}</div>` : ''}
                  </div>
                </div>
                <button class="btn btn-sm" style="background:${pal.primary};color:#fff"
                  onclick="event.stopPropagation();abrirAgendarNaOficina('${o.id}')">Agendar</button>
              </div>
            </div>`;
        });
      }
      el.innerHTML = html;
    }

    function abrirAgendarNaOficina(oficinaId) {
      bookingOficinaId = oficinaId;
      mostrarTela('dono', 'agendar');
      // renderDonoAgendar será chamado pelo mostrarTela; força modo booking
      setTimeout(() => {
        if (typeof renderFormAgendamento === 'function') renderFormAgendamento(oficinaId);
      }, 0);
    }

    function renderDonoAgendar() {
      const el = document.getElementById('dono-agendar');
      // Se veio de uma oficina específica, mostra formulário; senão lista de agendamentos + atalho
      if (bookingOficinaId) {
        renderFormAgendamento(bookingOficinaId);
        return;
      }
      el.innerHTML = `
        <div class="page-header">
          <div>
            <h2>Meus agendamentos</h2>
            <p>Acompanhe solicitações e confirmações</p>
          </div>
          <button class="btn btn-primary btn-sm" onclick="mostrarTela('dono','oficinas')">+ Agendar</button>
        </div>
        <div class="card" id="meus-agendamentos"></div>
      `;
      renderMeusAgendamentos();
    }

    function renderFormAgendamento(oficinaId) {
      const el = document.getElementById('dono-agendar');
      const meus = meusVeiculos();
      const of = DB.oficinas.find(o => o.id === oficinaId);
      if (!of) {
        bookingOficinaId = null;
        renderDonoAgendar();
        return;
      }
      if (meus.length === 0) {
        el.innerHTML = `
          <div class="page-header">
            <div><h2>Agendar em ${of.nome}</h2></div>
            <button class="btn btn-outline btn-sm" onclick="bookingOficinaId=null;mostrarTela('dono','oficinas')">Voltar</button>
          </div>
          <div class="card empty-state"><div class="empty-icon">🚙</div><p>Cadastre um veículo antes de agendar.</p></div>`;
        return;
      }

      const veiculosOpt = meus.map(v => `<option value="${v.id}">${v.marca} ${v.modelo} (${fmtKm(v.km)} km)</option>`).join('');
      const local = [of.cidade, of.uf].filter(Boolean).join('/') || '';
      const pal = getPaleta(of.cor);
      const dist = distanciaOficina(of);
      const distTxt = dist != null ? (dist < 1 ? Math.round(dist*1000)+' m' : dist.toFixed(1)+' km') : null;

      el.innerHTML = `
        <div class="page-header">
          <div>
            <h2>${(of.tipo || 'mecanica') === 'lavagem' ? 'Agendar lavagem' : 'Agendar serviço'}</h2>
            <p>Você está agendando em <strong style="color:${pal.primary}">${of.nome}</strong></p>
          </div>
          <button class="btn btn-outline btn-sm" onclick="bookingOficinaId=null;mostrarTela('dono','oficinas')">Trocar</button>
        </div>
        <div class="card" style="border-top:4px solid ${pal.primary};background:linear-gradient(180deg, ${pal.light} 0%, #fff 40%)">
          <div style="display:flex;gap:14px;align-items:center;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--border)">
            ${logoHtml(of, 56)}
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <strong style="font-size:16px;color:${pal.primary}">${of.nome}</strong>
                <span class="status ${(of.tipo || 'mecanica') === 'lavagem' ? 'info' : 'ok'}" style="font-size:10px">${(of.tipo || 'mecanica') === 'lavagem' ? '🫧 Lavagem' : '🔧 Mecânica'}</span>
                ${of.nota != null ? `<span class="status ok">${of.nota} ★</span>` : ''}
                ${distTxt ? `<span class="status info">${distTxt}</span>` : ''}
              </div>
              <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">
                ${local || ''}${of.endereco ? ' · ' + of.endereco : ''}
              </div>
              <div style="font-size:13px;color:var(--muted);margin-top:2px">
                ${of.especialidades || ((of.tipo || 'mecanica') === 'lavagem' ? 'Lavagem e estética' : 'Serviços gerais')}
                ${of.telefone ? ' · ' + of.telefone : ''}
              </div>
            </div>
          </div>
          <input type="hidden" id="ag-oficina" value="${of.id}" />
          <div class="form-group">
            <label>Veículo *</label>
            <select id="ag-veiculo">${veiculosOpt}</select>
          </div>
          <div class="form-group">
            <label>Serviços desejados * <span style="font-weight:400;color:var(--muted)">(pode marcar mais de um)</span></label>
            <div id="ag-servicos-lista" style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1.5px solid var(--border);border-radius:10px;background:#fff;max-height:220px;overflow:auto">
              <!-- preenchido em JS -->
            </div>
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-ghost btn-sm" onclick="agServicosToggleAll(true)">Marcar todos</button>
              <button type="button" class="btn btn-ghost btn-sm" onclick="agServicosToggleAll(false)">Limpar</button>
            </div>
            <p id="ag-servicos-resumo" style="font-size:12px;color:var(--muted);margin-top:6px">Nenhum selecionado</p>
          </div>
          <div class="form-group">
            <label>Data *</label>
            <input type="date" id="ag-data" onchange="atualizarHorariosLivres()" />
          </div>
          <div class="form-group">
            <label>Horários disponíveis *</label>
            <div id="ag-slots" style="display:flex;flex-wrap:wrap;gap:8px"></div>
            <input type="hidden" id="ag-hora" value="" />
            <p id="ag-slots-msg" style="font-size:12px;color:var(--muted);margin-top:8px"></p>
          </div>
          <div class="form-group">
            <label>Observações</label>
            <textarea id="ag-notas" rows="3" placeholder="Descreva o problema ou o que precisa ser feito..."></textarea>
          </div>
          <label style="display:flex;align-items:flex-start;gap:10px;margin:14px 0 8px;cursor:pointer;font-size:14px">
            <input type="checkbox" id="ag-whatsapp" checked style="width:18px;height:18px;margin-top:2px;flex-shrink:0" />
            <span>Abrir WhatsApp da oficina com os dados do agendamento (recomendado)</span>
          </label>
          <button class="btn btn-block" id="ag-btn-submit" style="background:var(--primary);color:#fff" onclick="solicitarAgendamento()">Solicitar agendamento</button>
        </div>
        <div class="page-header" style="margin-top:28px"><div><h2 style="font-size:18px">Meus agendamentos</h2></div></div>
        <div class="card" id="meus-agendamentos"></div>
      `;
      const hoje = new Date().toISOString().slice(0, 10);
      document.getElementById('ag-data').value = hoje;
      const btn = document.getElementById('ag-btn-submit');
      if (btn) btn.style.background = pal.primary;
      preencherServicosAgendamento(of.id);
      atualizarHorariosLivres();
      renderMeusAgendamentos();
    }

    function opcoesServicosAgendamento(oficinaId) {
      const cat = (typeof catalogoDaOficina === 'function' ? catalogoDaOficina(oficinaId) : null) ||
        (DB.catalogoServicos || []).filter(c => c.oficinaId === oficinaId);
      if (cat.length) {
        return cat.map(c => ({
          nome: c.nome,
          label: c.valor != null ? (c.nome + ' · ' + fmtMoney(c.valor)) : c.nome
        }));
      }
      // fallback + itens do plano do veículo selecionado (se houver)
      const padrao = [
        'Revisão preventiva', 'Troca de óleo e filtro', 'Filtro de ar', 'Filtro de combustível',
        'Freios', 'Suspensão', 'Diagnóstico', 'Alinhamento e balanceamento', 'Outro / Corretiva'
      ];
      return padrao.map(n => ({ nome: n, label: n }));
    }

    function preencherServicosAgendamento(oficinaId) {
      const box = document.getElementById('ag-servicos-lista');
      if (!box) return;
      const opts = opcoesServicosAgendamento(oficinaId);
      box.innerHTML = opts.map((o, i) => `
        <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:14px;padding:4px 0">
          <input type="checkbox" class="ag-servico-chk" value="${String(o.nome).replace(/"/g, '&quot;')}"
            onchange="atualizarResumoServicosAg()" style="width:18px;height:18px;flex-shrink:0" />
          <span>${o.label}</span>
        </label>
      `).join('');
      atualizarResumoServicosAg();
    }

    function agServicosSelecionados() {
      return [...document.querySelectorAll('.ag-servico-chk:checked')].map(c => c.value);
    }

    function agServicosToggleAll(on) {
      document.querySelectorAll('.ag-servico-chk').forEach(c => { c.checked = !!on; });
      atualizarResumoServicosAg();
    }

    function atualizarResumoServicosAg() {
      const el = document.getElementById('ag-servicos-resumo');
      if (!el) return;
      const list = agServicosSelecionados();
      if (!list.length) el.textContent = 'Nenhum selecionado';
      else if (list.length === 1) el.textContent = '1 serviço: ' + list[0];
      else el.textContent = list.length + ' serviços: ' + list.join(' · ');
    }

    function atualizarHorariosLivres() {
      const oficinaId = document.getElementById('ag-oficina')?.value;
      const data = document.getElementById('ag-data')?.value;
      const box = document.getElementById('ag-slots');
      const msg = document.getElementById('ag-slots-msg');
      const hidden = document.getElementById('ag-hora');
      if (!box || !oficinaId || !data) return;
      hidden.value = '';
      const livres = horariosLivres(oficinaId, data);
      if (livres.length === 0) {
        box.innerHTML = '';
        msg.textContent = 'Nenhum horário livre neste dia. Escolha outra data.';
        return;
      }
      msg.textContent = 'Toque em um horário para selecionar';
      box.innerHTML = livres.map(h =>
        `<button type="button" class="btn btn-outline btn-sm slot-btn" data-hora="${h}"
          onclick="selecionarHorario(this)" style="min-width:72px">${h}</button>`
      ).join('');
    }

    function selecionarHorario(btn) {
      document.querySelectorAll('.slot-btn').forEach(b => {
        b.classList.remove('btn-primary');
        b.classList.add('btn-outline');
      });
      btn.classList.remove('btn-outline');
      btn.classList.add('btn-primary');
      document.getElementById('ag-hora').value = btn.dataset.hora;
    }

    function solicitarAgendamento() {
      const veiculoId = document.getElementById('ag-veiculo')?.value;
      const servicos = typeof agServicosSelecionados === 'function' ? agServicosSelecionados() : [];
      const servico = servicos.length ? servicos.join(' · ') : '';
      const oficinaId = document.getElementById('ag-oficina')?.value;
      const data = document.getElementById('ag-data')?.value;
      const hora = document.getElementById('ag-hora')?.value;
      const notas = (document.getElementById('ag-notas')?.value || '').trim();
      if (!veiculoId || !data || !oficinaId) { toast('Preencha os campos obrigatórios'); return; }
      if (!servicos.length) { toast('Selecione pelo menos um serviço'); return; }
      if (!hora) { toast('Selecione um horário disponível'); return; }

      const livres = horariosLivres(oficinaId, data);
      if (!livres.includes(hora)) {
        toast('Este horário acabou de ser ocupado. Escolha outro.');
        atualizarHorariosLivres();
        return;
      }

      const perfil = perfilDonoAtual();
      if (!perfil.telefone) {
        toast('Preencha seu WhatsApp em Meu cadastro antes de agendar');
        mostrarTela('dono', 'perfil');
        return;
      }
      const ag = {
        id: uid(), veiculoId, oficinaId, data, hora,
        servico,
        servicos: servicos.slice(),
        status: 'pendente',
        cliente: SESSION.nome || perfil.nome || 'Você',
        telefoneCliente: perfil.telefone || '',
        donoId: currentDonoId(),
        notas
      };
      DB.agendamentos.push(ag);
      save();
      toast('Agendamento solicitado (' + servicos.length + ' serviço' + (servicos.length > 1 ? 's' : '') + ')!');
      const abrirWa = document.getElementById('ag-whatsapp')?.checked;
      if (abrirWa) whatsappOficinaAgendamento(ag);
      bookingOficinaId = null;
      renderFormAgendamento(oficinaId);
    }

    /** Abre WhatsApp da oficina com texto pronto do pedido de agendamento */
    function whatsappOficinaAgendamento(ag) {
      const of = DB.oficinas.find(o => o.id === ag.oficinaId);
      const v = DB.veiculos.find(x => x.id === ag.veiculoId);
      const telRaw = (of && (of.telefone || of.contato)) ? (of.telefone || '') : '';
      let tel = String(telRaw).replace(/\D/g, '');
      if (tel.length >= 12 && tel.startsWith('55')) tel = tel; // já com DDI
      else if (tel.length >= 10) tel = '55' + tel;
      const veiculoTxt = v
        ? (v.marca + ' ' + v.modelo + (v.versao ? ' ' + v.versao : '') + ' · ' + fmtKm(v.km) + ' km' + (v.placa ? ' · ' + v.placa : ''))
        : '—';
      const lista = (ag.servicos && ag.servicos.length) ? ag.servicos : (ag.servico ? [ag.servico] : []);
      const servTxt = lista.length ? lista.map((s, i) => (i + 1) + '. ' + s).join('\n') : (ag.servico || '—');
      const msg =
        'Olá! Gostaria de *solicitar um agendamento* no AutoCare.\n\n' +
        '*Cliente:* ' + (ag.cliente || '') + '\n' +
        '*WhatsApp:* ' + (ag.telefoneCliente || '') + '\n' +
        '*Veículo:* ' + veiculoTxt + '\n' +
        '*Data:* ' + fmtDate(ag.data) + ' às ' + (ag.hora || '') + '\n' +
        '*Serviços:*\n' + servTxt +
        (ag.notas ? '\n\n*Observações:* ' + ag.notas : '') +
        '\n\n_Mensagem enviada pelo app AutoCare._';
      const texto = encodeURIComponent(msg);
      if (tel && tel.length >= 12) {
        window.open('https://wa.me/' + tel + '?text=' + texto, '_blank', 'noopener');
        toast('WhatsApp da oficina aberto');
      } else {
        window.open('https://wa.me/?text=' + texto, '_blank', 'noopener');
        toast('Oficina sem telefone cadastrado — escolha o contato no WhatsApp');
      }
    }

    function renderMeusAgendamentos() {
      const el = document.getElementById('meus-agendamentos');
      if (!el) return;
      const meuId = currentDonoId();
      const meus = [...DB.agendamentos].filter(a => !a.donoId || a.donoId === meuId).reverse();
      if (meus.length === 0) {
        el.innerHTML = '<div class="empty-state" style="padding:24px"><p>Nenhum agendamento ainda.<br>Vá em Oficinas e escolha onde quer marcar.</p></div>';
        return;
      }
      const stMap = { pendente: 'info', confirmado: 'ok', em_andamento: 'warn', concluido: 'ok', cancelado: 'late' };
      el.innerHTML = meus.map(a => {
        const v = DB.veiculos.find(x => x.id === a.veiculoId);
        const of = DB.oficinas.find(x => x.id === a.oficinaId);
        return `
          <div class="list-item" style="flex-wrap:wrap;gap:8px">
            <div style="flex:1;min-width:140px">
              <strong style="font-size:14px">${fmtDate(a.data)} ${a.hora} · ${a.servico}</strong>
              <div style="font-size:13px;color:var(--text-secondary)">${v ? v.modelo : '—'} · ${of ? of.nome : ''}</div>
            </div>
            <span class="status ${stMap[a.status] || 'info'}">${(a.status || '').replace('_', ' ')}</span>
            <button class="btn btn-sm btn-outline" title="Enviar no WhatsApp da oficina"
              onclick="whatsappOficinaAgendamento(DB.agendamentos.find(x=>x.id==='${a.id}'))">💬 WhatsApp</button>
          </div>`;
      }).join('');
    }

    // ===================== MECÂNICA =====================
    function notificarDono(ag, acao) {
      if (!DB.notificacoes) DB.notificacoes = [];
      const of = DB.oficinas.find(o => o.id === ag.oficinaId);
      const msg = acao === 'novo'
        ? `A oficina ${of ? of.nome : ''} agendou: ${ag.servico} em ${fmtDate(ag.data)} às ${ag.hora}.`
        : acao === 'confirmado'
        ? `Seu agendamento (${ag.servico}) em ${fmtDate(ag.data)} às ${ag.hora} foi confirmado pela oficina.`
        : acao === 'cancelado'
        ? `Agendamento (${ag.servico}) em ${fmtDate(ag.data)} às ${ag.hora} foi cancelado.`
        : `Atualização no agendamento de ${fmtDate(ag.data)} ${ag.hora}.`;
      DB.notificacoes.unshift({
        id: uid(),
        donoId: ag.donoId || null,
        cliente: ag.cliente,
        texto: msg,
        lida: false,
        criadaEm: new Date().toISOString()
      });
      save();
    }

    function whatsappAgendamento(ag) {
      const of = DB.oficinas.find(o => o.id === ag.oficinaId);
      const v = DB.veiculos.find(x => x.id === ag.veiculoId);
      const tel = (ag.telefoneCliente || '').replace(/\D/g, '');
      const texto = encodeURIComponent(
        `Olá${ag.cliente ? ' ' + ag.cliente : ''}! ` +
        `Agendamento na ${of ? of.nome : 'oficina'}: ${ag.servico} ` +
        `em ${fmtDate(ag.data)} às ${ag.hora}` +
        (v ? ` — veículo ${v.marca} ${v.modelo}` : '') + '.'
      );
      if (tel) {
        window.open(`https://wa.me/55${tel}?text=${texto}`, '_blank', 'noopener');
      } else {
        window.open(`https://wa.me/?text=${texto}`, '_blank', 'noopener');
        toast('Informe o WhatsApp do cliente no agendamento para abrir o número certo');
      }
    }

    function renderMecanicaAgenda() {
      // corrige inconsistências: cancelado no app mas ainda no caixa
      if (!window._reprocCancelOk) {
        window._reprocCancelOk = true;
        reprocessarCancelamentosPendentes();
      }
      const el = document.getElementById('mecanica-agenda');
      const ofId = SESSION.oficinaId;
      const hoje = new Date();
      const d0 = hoje.toISOString().slice(0, 10);
      const d1 = new Date(hoje.getTime() + 86400000).toISOString().slice(0, 10);
      const d2 = new Date(hoje.getTime() + 2 * 86400000).toISOString().slice(0, 10);
      const dias = [
        { label: 'Hoje · ' + fmtDate(d0), data: d0 },
        { label: 'Amanhã · ' + fmtDate(d1), data: d1 },
        { label: fmtDate(d2), data: d2 },
      ];

      function slots(data) {
        const ags = DB.agendamentos.filter(a => a.data === data && a.oficinaId === ofId && a.status !== 'cancelado');
        return HORARIOS.map(h => {
          const ag = ags.find(a => a.hora === h);
          if (ag) {
            const v = DB.veiculos.find(x => x.id === ag.veiculoId);
            const nome = v ? v.modelo : (ag.notas || 'Veículo');
            const stClass = ag.status === 'em_andamento' ? 'warn' : (ag.status === 'pendente' ? 'info' : 'ok');
            return `
              <div class="slot occupied">
                <div>
                  <div class="slot-time">${h} · ${nome}</div>
                  <div class="slot-meta">${ag.cliente} · ${ag.servico}</div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end">
                  <span class="status ${stClass}">${ag.status.replace('_', ' ')}</span>
                  ${ag.status === 'pendente' ? `<button class="btn btn-sm btn-success" onclick="confirmarAg('${ag.id}')">Confirmar</button>` : ''}
                  ${ag.status === 'confirmado' ? `<button class="btn btn-sm btn-outline" onclick="iniciarAg('${ag.id}')">Iniciar</button>` : ''}
                  ${ag.status === 'em_andamento' || ag.status === 'confirmado' ? `<button class="btn btn-sm btn-primary" onclick="finalizarAgPendente('${ag.id}')">Finalizar</button>` : ''}
                  <button class="btn btn-sm btn-outline" title="WhatsApp" onclick="whatsappAgendamento(DB.agendamentos.find(x=>x.id==='${ag.id}'))">💬</button>
                  <button class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="cancelarAg('${ag.id}')">✕</button>
                </div>
              </div>`;
          }
          return `
            <div class="slot free">
              <div class="slot-time">${h} · Disponível</div>
              <button class="btn btn-sm btn-success" onclick="preencherNovoAg('${data}','${h}')">Agendar</button>
            </div>`;
        }).join('');
      }

      el.innerHTML = `
        <div class="page-header">
          <div><h2>Agenda</h2><p>Edite horários e confirme serviços</p></div>
          <button class="btn btn-primary btn-sm" onclick="mostrarTela('mecanica','novo-agendamento')">+ Novo agendamento</button>
        </div>
        ${dias.map(d => `<div class="agenda-day"><h4>${d.label}</h4>${slots(d.data)}</div>`).join('')}
      `;
    }

    function confirmarAg(id) {
      const ag = DB.agendamentos.find(a => a.id === id);
      if (ag) {
        ag.status = 'confirmado';
        notificarDono(ag, 'confirmado');
        save();
        toast('Confirmado — dono notificado no app');
        renderMecanicaAgenda();
      }
    }

    function iniciarAg(id) {
      const ag = DB.agendamentos.find(a => a.id === id);
      if (ag) {
        ag.status = 'em_andamento';
        save();
        toast('Serviço em andamento');
        renderMecanicaAgenda();
      }
    }

    /** Finaliza o serviço deixando pagamento pendente (a receber) */
    function finalizarAgPendente(id) {
      const ag = DB.agendamentos.find(a => a.id === id);
      if (!ag) return;
      const v = DB.veiculos.find(x => x.id === ag.veiculoId);
      const kmSug = v ? v.km : 0;
      const kmStr = prompt('Km do veículo ao finalizar o serviço:', String(kmSug));
      if (kmStr == null) return;
      const km = parseInt(String(kmStr).replace(/\D/g, ''), 10);
      if (isNaN(km) || km < 0) { toast('Km inválida'); return; }
      const valorStr = prompt('Valor total do serviço (R$) — pode deixar 0 e ajustar no financeiro:', '0');
      if (valorStr == null) return;
      const valorTotal = parseFloat(String(valorStr).replace(',', '.')) || 0;
      const itens = (ag.servicos && ag.servicos.length) ? ag.servicos.slice() : (ag.servico ? [ag.servico] : ['Serviço']);

      if (v) {
        if (km > v.km) v.km = km;
        if (!DB.ultimaManutencao[v.id]) DB.ultimaManutencao[v.id] = {};
        const plano = getPreventivas(v);
        itens.forEach(item => {
          const match = plano.find(p => includesCI(p.nome, String(item).split(' ')[0]) || includesCI(item, p.nome.split(' ')[0]));
          const key = match ? match.nome : item;
          DB.ultimaManutencao[v.id][key] = km;
        });
      }

      DB.servicos.unshift({
        id: uid(),
        veiculoId: ag.veiculoId,
        oficinaId: ag.oficinaId,
        agendamentoId: ag.id,
        data: new Date().toISOString().slice(0, 10),
        km,
        itens,
        fotos: [],
        observacoes: ag.notas || '',
        cliente: ag.cliente,
        donoId: ag.donoId || null,
        valorTotal,
        recebido: false,
        formaPagamento: null,
        statusFinanceiro: 'a_receber',
        origem: 'oficina',
        bloqueado: false
      });
      ag.status = 'concluido';
      notificarDonoServico(ag, 'Serviço finalizado — pagamento pendente: ' + itens.join(', ') + ' · ' + fmtKm(km) + ' km' + (valorTotal ? ' · ' + fmtMoney(valorTotal) : '') + '.');
      save();
      toast('Finalizado · a receber no financeiro');
      renderMecanicaAgenda();
    }

    function cancelarAg(id) {
      if (!confirm('Cancelar este agendamento? Se já houver lançamento no financeiro, ele também será estornado e as preventivas recalculadas.')) return;
      const ag = DB.agendamentos.find(a => a.id === id);
      if (!ag) return;
      ag.status = 'cancelado';
      // reprocessa lançamentos vinculados (financeiro + km preventiva)
      const vinculados = (DB.servicos || []).filter(s => s.agendamentoId === ag.id);
      vinculados.forEach(s => reverterServicoCompleto(s, { silencioso: true }));
      notificarDono(ag, 'cancelado');
      save();
      toast(vinculados.length
        ? 'Cancelado · ' + vinculados.length + ' lançamento(s) estornado(s) e km recalculada'
        : 'Cancelado — dono notificado');
      renderMecanicaAgenda();
      if (document.getElementById('mecanica-financeiro')?.classList.contains('active')) renderMecanicaFinanceiro();
      if (document.getElementById('mecanica-servicos')?.classList.contains('active')) renderMecanicaServicos();
    }

    function preencherNovoAg(data, hora) {
      mostrarTela('mecanica', 'novo-agendamento');
      setTimeout(() => {
        const d = document.getElementById('mag-data');
        const h = document.getElementById('mag-hora');
        if (d) d.value = data;
        if (h) {
          // rebuild hours if needed
          atualizarMagHoras();
          h.value = hora;
        }
      }, 50);
    }

    function renderMecanicaNovoAgendamento() {
      const el = document.getElementById('mecanica-novo-agendamento');
      const ofId = SESSION.oficinaId;
      const veiculos = DB.veiculos;
      const optV = veiculos.map(v =>
        `<option value="${v.id}">${v.marca} ${v.modelo} · ${v.placa}${v.donoId ? '' : ''}</option>`
      ).join('');

      el.innerHTML = `
        <div class="page-header">
          <div><h2>Novo agendamento</h2><p>Vincula a um cliente/veículo e notifica o dono</p></div>
        </div>
        <div class="card">
          <div class="form-group">
            <label>Veículo (opcional — lista do sistema)</label>
            <select id="mag-veiculo" onchange="onMagVeiculoChange()">
              <option value="">— Sem veículo cadastrado —</option>
              ${optV}
            </select>
          </div>
          <div class="form-group">
            <label>Nome do cliente / proprietário *</label>
            <input type="text" id="mag-cliente" placeholder="Ex: Maria Silva" />
          </div>
          <div class="form-group">
            <label>WhatsApp do cliente (para avisar)</label>
            <input type="tel" id="mag-tel" placeholder="11999990000" />
          </div>
          <div class="form-group">
            <label>Serviços * <span style="font-weight:400;color:var(--muted)">(pode marcar mais de um)</span></label>
            <div id="mag-servicos-lista" style="display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1.5px solid var(--border);border-radius:10px;background:#fff;max-height:220px;overflow:auto">
            </div>
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-ghost btn-sm" onclick="magServicosToggleAll(true)">Marcar todos</button>
              <button type="button" class="btn btn-ghost btn-sm" onclick="magServicosToggleAll(false)">Limpar</button>
            </div>
            <p id="mag-servicos-resumo" style="font-size:12px;color:var(--muted);margin-top:6px">Nenhum selecionado</p>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Data *</label>
              <input type="date" id="mag-data" onchange="atualizarMagHoras()" />
            </div>
            <div class="form-group">
              <label>Horário livre *</label>
              <select id="mag-hora"></select>
            </div>
          </div>
          <div class="form-group">
            <label>Observações</label>
            <textarea id="mag-notas" rows="2" placeholder="Detalhes do serviço..."></textarea>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:14px;cursor:pointer">
            <input type="checkbox" id="mag-whatsapp" checked style="width:18px;height:18px" />
            Abrir WhatsApp para notificar o cliente após salvar
          </label>
          <button class="btn btn-primary btn-block" onclick="salvarAgendamentoMecanica()">Salvar agendamento</button>
        </div>
      `;
      const hoje = new Date().toISOString().slice(0, 10);
      document.getElementById('mag-data').value = hoje;
      preencherServicosMag();
      atualizarMagHoras();
    }

    function preencherServicosMag() {
      const box = document.getElementById('mag-servicos-lista');
      if (!box) return;
      const cat = (typeof catalogoDaOficina === 'function' ? catalogoDaOficina(SESSION.oficinaId) : null)
        || (DB.catalogoServicos || []).filter(c => c.oficinaId === SESSION.oficinaId);
      let opts;
      if (cat.length) {
        opts = cat.map(c => ({
          nome: c.nome,
          label: c.valor != null ? (c.nome + ' · ' + fmtMoney(c.valor)) : c.nome
        }));
      } else {
        opts = [
          'Revisão preventiva', 'Troca de óleo', 'Freios', 'Suspensão',
          'Diagnóstico', 'Alinhamento e balanceamento', 'Outro / Corretiva'
        ].map(n => ({ nome: n, label: n }));
      }
      box.innerHTML = opts.map(o => `
        <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:14px;padding:4px 0">
          <input type="checkbox" class="mag-servico-chk" value="${String(o.nome).replace(/"/g, '&quot;')}"
            onchange="atualizarResumoServicosMag()" style="width:18px;height:18px;flex-shrink:0" />
          <span>${o.label}</span>
        </label>
      `).join('');
      atualizarResumoServicosMag();
    }

    function magServicosSelecionados() {
      return [...document.querySelectorAll('.mag-servico-chk:checked')].map(c => c.value);
    }

    function magServicosToggleAll(on) {
      document.querySelectorAll('.mag-servico-chk').forEach(c => { c.checked = !!on; });
      atualizarResumoServicosMag();
    }

    function atualizarResumoServicosMag() {
      const el = document.getElementById('mag-servicos-resumo');
      if (!el) return;
      const list = magServicosSelecionados();
      if (!list.length) el.textContent = 'Nenhum selecionado';
      else if (list.length === 1) el.textContent = '1 serviço: ' + list[0];
      else el.textContent = list.length + ' serviços: ' + list.join(' · ');
    }

    function onMagVeiculoChange() {
      const id = document.getElementById('mag-veiculo').value;
      const v = DB.veiculos.find(x => x.id === id);
      if (!v) return;
      // tenta preencher cliente se houver agendamentos anteriores desse veículo
      const ant = DB.agendamentos.find(a => a.veiculoId === id && a.cliente);
      if (ant && document.getElementById('mag-cliente')) {
        document.getElementById('mag-cliente').value = ant.cliente;
        if (ant.telefoneCliente) document.getElementById('mag-tel').value = ant.telefoneCliente;
      }
    }

    function atualizarMagHoras() {
      const ofId = SESSION.oficinaId;
      const data = document.getElementById('mag-data')?.value;
      const sel = document.getElementById('mag-hora');
      if (!sel || !data) return;
      const livres = horariosLivres(ofId, data);
      if (livres.length === 0) {
        sel.innerHTML = '<option value="">Sem horários livres</option>';
      } else {
        sel.innerHTML = livres.map(h => `<option value="${h}">${h}</option>`).join('');
      }
    }

    function salvarAgendamentoMecanica() {
      const ofId = SESSION.oficinaId;
      const veiculoId = document.getElementById('mag-veiculo').value || null;
      const cliente = document.getElementById('mag-cliente').value.trim();
      const telefoneCliente = document.getElementById('mag-tel').value.trim();
      const servicos = typeof magServicosSelecionados === 'function' ? magServicosSelecionados() : [];
      const servico = servicos.length ? servicos.join(' · ') : '';
      const data = document.getElementById('mag-data').value;
      const hora = document.getElementById('mag-hora').value;
      const notas = document.getElementById('mag-notas').value.trim();
      const abrirWa = document.getElementById('mag-whatsapp').checked;

      if (!cliente) { toast('Informe o nome do cliente'); return; }
      if (!servicos.length) { toast('Selecione pelo menos um serviço'); return; }
      if (!data || !hora) { toast('Escolha data e horário'); return; }
      if (!horariosLivres(ofId, data).includes(hora)) {
        toast('Horário indisponível'); atualizarMagHoras(); return;
      }

      let donoId = null;
      if (veiculoId) {
        const v = DB.veiculos.find(x => x.id === veiculoId);
        if (v) donoId = v.donoId || null;
      }

      const ag = {
        id: uid(),
        veiculoId,
        oficinaId: ofId,
        data, hora,
        servico,
        servicos: servicos.slice(),
        status: 'confirmado',
        cliente,
        telefoneCliente,
        donoId,
        notas,
        criadoPor: 'oficina'
      };
      DB.agendamentos.push(ag);
      notificarDono(ag, 'novo');
      save();
      toast('Agendamento criado — notificação registrada para o dono');
      if (abrirWa) whatsappAgendamento(ag);
      mostrarTela('mecanica', 'agenda');
    }

    function renderMecanicaMinhaOficina() {
      const el = document.getElementById('mecanica-minha-oficina');
      const o = DB.oficinas.find(x => x.id === SESSION.oficinaId);
      if (!o) {
        el.innerHTML = `<div class="card empty-state"><p>Oficina não encontrada.</p></div>`;
        return;
      }
      const local = [o.endereco, o.cidade, o.uf].filter(Boolean).join(' · ');
      const pal = getPaleta(o.cor);
      el.innerHTML = `
        <div class="page-header">
          <div>
            <h2>Minha oficina</h2>
            <p>Dados visíveis para os proprietários</p>
          </div>
          <button class="btn btn-sm" style="background:${pal.primary};color:#fff" onclick="abrirModalOficina('${o.id}','mecanica')">Editar dados</button>
        </div>
        <div class="card" style="border-left:4px solid ${pal.primary}">
          <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">
            ${logoHtml(o, 64)}
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <h3 style="font-size:17px;font-weight:600;color:${pal.primary}">${o.nome}</h3>
                ${statusBadge(o.status)}
              </div>
              <div style="font-size:12px;color:var(--muted);margin-top:4px">Cor: ${pal.nome}</div>
            </div>
          </div>
          ${o.razaoSocial ? `<div class="meta" style="font-size:13px;color:var(--text-secondary)">Razão social: ${o.razaoSocial}</div>` : ''}
          ${o.cnpj ? `<div style="font-size:13px;color:var(--text-secondary)">CNPJ: ${o.cnpj}</div>` : ''}
          <div style="font-size:13px;color:var(--text-secondary);margin-top:8px">
            ${o.contato || '—'} · ${o.telefone || '—'}
            ${o.email ? ' · ' + o.email : ''}
          </div>
          <div style="font-size:13px;color:var(--muted);margin-top:6px">${local || 'Endereço não informado'}</div>
          ${o.especialidades ? `<div style="font-size:13px;margin-top:8px">🔧 ${o.especialidades}</div>` : ''}
          ${o.nota != null && o.nota !== '' ? `<div style="margin-top:10px"><span class="status ok">${o.nota} ★</span></div>` : ''}
        </div>
        <div class="card">
          <p style="font-size:13px;color:var(--text-secondary)">
            Você pode atualizar telefone, endereço, especialidades e demais dados.
            Alterações de status (aprovada/pendente) só o administrador do app controla.
          </p>
        </div>
      `;
    }

    function catalogoDaOficina(ofId) {
      if (!DB.catalogoServicos) DB.catalogoServicos = [];
      return DB.catalogoServicos.filter(c => c.oficinaId === (ofId || SESSION.oficinaId));
    }

    function fmtMoney(n) {
      const v = Number(n) || 0;
      return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    function renderMecanicaCatalogo() {
      const el = document.getElementById('mecanica-catalogo');
      const lista = catalogoDaOficina();
      let html = `
        <div class="page-header">
          <div>
            <h2>Tabela de preços</h2>
            <p>Cadastre os serviços que sua oficina oferece</p>
          </div>
        </div>
        <div class="card">
          <div class="form-row">
            <div class="form-group">
              <label>Nome do serviço *</label>
              <input type="text" id="cat-nome" placeholder="Ex: Troca de óleo" />
            </div>
            <div class="form-group">
              <label>Valor (R$) *</label>
              <input type="number" id="cat-valor" min="0" step="0.01" placeholder="180,00" />
            </div>
          </div>
          <button class="btn btn-primary btn-block" onclick="salvarItemCatalogo()">Adicionar serviço</button>
        </div>
        <div class="card">`;
      if (lista.length === 0) {
        html += `<div class="empty-state" style="padding:24px"><p>Nenhum serviço cadastrado.<br>Adicione os tipos e valores acima.</p></div>`;
      } else {
        lista.forEach(c => {
          html += `
            <div class="list-item">
              <div>
                <strong style="font-size:14px">${c.nome}</strong>
                <div style="font-size:13px;color:var(--text-secondary)">${fmtMoney(c.valor)}</div>
              </div>
              <div class="actions-row">
                <button class="btn btn-sm btn-outline" onclick="editarItemCatalogo('${c.id}')">✏️</button>
                <button class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="excluirItemCatalogo('${c.id}')">🗑️</button>
              </div>
            </div>`;
        });
      }
      html += `</div>`;
      el.innerHTML = html;
    }

    function salvarItemCatalogo() {
      const nome = document.getElementById('cat-nome').value.trim();
      const valor = parseFloat(document.getElementById('cat-valor').value);
      if (!nome) { toast('Informe o nome do serviço'); return; }
      if (isNaN(valor) || valor < 0) { toast('Informe um valor válido'); return; }
      if (!DB.catalogoServicos) DB.catalogoServicos = [];
      const dup = DB.catalogoServicos.find(x => x.oficinaId === SESSION.oficinaId && eqCI(x.nome, nome));
      if (dup) { toast('Já existe serviço com esse nome (maiúsculas/minúsculas não importam)'); return; }
      DB.catalogoServicos.push({
        id: uid(),
        oficinaId: SESSION.oficinaId,
        nome,
        valor
      });
      save();
      toast('Serviço adicionado à tabela');
      renderMecanicaCatalogo();
    }

    function editarItemCatalogo(id) {
      const c = (DB.catalogoServicos || []).find(x => x.id === id);
      if (!c) return;
      const nome = prompt('Nome do serviço:', c.nome);
      if (nome == null) return;
      const valorStr = prompt('Valor (R$):', String(c.valor));
      if (valorStr == null) return;
      const valor = parseFloat(valorStr.replace(',', '.'));
      if (!nome.trim() || isNaN(valor) || valor < 0) { toast('Dados inválidos'); return; }
      c.nome = nome.trim();
      c.valor = valor;
      save();
      toast('Serviço atualizado');
      renderMecanicaCatalogo();
    }

    function excluirItemCatalogo(id) {
      if (!confirm('Remover este serviço da tabela?')) return;
      DB.catalogoServicos = (DB.catalogoServicos || []).filter(x => x.id !== id);
      save();
      toast('Removido');
      renderMecanicaCatalogo();
    }


    // ===================== ORDEM DE SERVIÇO (WhatsApp estilo oficina) =====================
    function proximoNumeroOS(oficinaId) {
      const lista = (DB.servicos || []).filter(s => s.oficinaId === oficinaId && s.numeroOS);
      let max = 0;
      lista.forEach(s => {
        const n = parseInt(String(s.numeroOS).replace(/\D/g, ''), 10);
        if (!isNaN(n) && n > max) max = n;
      });
      // também conta total da oficina para não repetir
      const totalOf = (DB.servicos || []).filter(s => s.oficinaId === oficinaId).length;
      return Math.max(max + 1, totalOf);
    }

    function montarTextoOrdemServico(servicoId) {
      const s = (DB.servicos || []).find(x => x.id === servicoId);
      if (!s) return null;
      const of = s.oficinaId ? (DB.oficinas || []).find(o => o.id === s.oficinaId) : null;
      const v = s.veiculoId ? (DB.veiculos || []).find(x => x.id === s.veiculoId) : null;
      const ag = s.agendamentoId ? (DB.agendamentos || []).find(a => a.id === s.agendamentoId) : null;

      if (!s.numeroOS) {
        s.numeroOS = proximoNumeroOS(s.oficinaId || SESSION.oficinaId);
      }

      const oficinaNome = of ? of.nome : 'Oficina';
      const cliente = s.cliente || (ag && ag.cliente) || 'Cliente';
      const telCliente = (ag && ag.telefoneCliente) || '';
      const statusTxt = s.recebido ? 'CONCLUÍDO / PAGO' : 'CONCLUÍDO — AGUARDANDO PAGAMENTO';
      const itens = s.itens || [];
      // divide itens: se tiver catalogo com valores, tenta; senão lista como serviços
      const catalogo = s.oficinaId ? catalogoDaOficina(s.oficinaId) : [];
      let linhasServ = [];
      let totalServ = 0;
      itens.forEach(nome => {
        const c = catalogo.find(x => eqCI(x.nome, nome));
        const unit = c ? Number(c.valor) || 0 : 0;
        totalServ += unit;
        linhasServ.push({
          nome,
          qtd: 1,
          unit,
          total: unit
        });
      });
      // se total do serviço informado for diferente, usa valorTotal no rodapé
      const valorTotal = Number(s.valorTotal) || totalServ || 0;

      let msg = '';
      msg += '🔧 *' + oficinaNome + '*\n';
      msg += '*Ordem de Serviço nº ' + s.numeroOS + '*\n';
      msg += '━━━━━━━━━━━━━━━━━━━━\n';
      msg += '*CLIENTE:* ' + cliente + '\n';
      if (telCliente) msg += '*CELULAR:* ' + telCliente + '\n';
      if (of && of.telefone) msg += '*OFICINA:* ' + of.telefone + '\n';
      msg += '*STATUS:* ' + statusTxt + '\n';
      msg += '*DATA:* ' + fmtDate(s.data) + '\n';
      if (s.formaPagamento) msg += '*PAGAMENTO:* ' + s.formaPagamento + '\n';
      msg += '\n';
      if (v) {
        msg += '🚗 *VEÍCULO*\n';
        if (v.placa) msg += 'Placa: *' + v.placa + '*\n';
        msg += 'Modelo: ' + (v.marca || '') + ' ' + (v.modelo || '') + (v.versao ? ' ' + v.versao : '') + '\n';
        if (v.ano) msg += 'Ano: ' + v.ano + '\n';
        if (v.cor) msg += 'Cor: ' + v.cor + '\n';
        if (v.motor) msg += 'Motor: ' + v.motor + '\n';
        if (s.km) msg += 'Km: *' + fmtKm(s.km) + '*\n';
        msg += '\n';
      } else if (s.km) {
        msg += 'Km no serviço: *' + fmtKm(s.km) + '*\n\n';
      }

      msg += '🛠️ *SERVIÇOS*\n';
      if (linhasServ.length) {
        linhasServ.forEach(l => {
          msg += '• ' + l.nome;
          if (l.unit > 0) msg += ' — ' + fmtMoney(l.unit);
          msg += '\n';
        });
      } else {
        msg += '• (conforme descrição)\n';
      }
      msg += '\n';
      msg += '💰 *TOTAL: ' + fmtMoney(valorTotal) + '*\n';
      if (s.observacoes) {
        msg += '\n📝 *Observações:*\n' + s.observacoes + '\n';
      }
      msg += '\n━━━━━━━━━━━━━━━━━━━━\n';
      msg += 'Responda *APROVO* para confirmar o recebimento do veículo / valores.\n';
      msg += '_Enviado pelo AutoCare_';
      return msg;
    }

    function telefoneClienteDoServico(s) {
      if (!s) return '';
      const ag = s.agendamentoId ? (DB.agendamentos || []).find(a => a.id === s.agendamentoId) : null;
      if (ag && ag.telefoneCliente) return ag.telefoneCliente;
      // tenta perfil do dono
      if (s.donoId && DB.proprietarios) {
        const p = Object.values(DB.proprietarios).find(x => x && (x.id === s.donoId || x.chave === s.donoId));
        // proprietarios keyed by id
        for (const k of Object.keys(DB.proprietarios || {})) {
          const pr = DB.proprietarios[k];
          if (pr && pr.telefone && (k === s.donoId || pr.nome === s.cliente)) return pr.telefone;
        }
      }
      // busca por nome do cliente em proprietarios
      for (const k of Object.keys(DB.proprietarios || {})) {
        const pr = DB.proprietarios[k];
        if (pr && pr.telefone && pr.nome && s.cliente && eqCI(pr.nome, s.cliente)) return pr.telefone;
      }
      return '';
    }

    function whatsappOrdemServico(servicoId, opts) {
      opts = opts || {};
      const s = (DB.servicos || []).find(x => x.id === servicoId);
      if (!s) { toast('Serviço não encontrado'); return; }
      const texto = montarTextoOrdemServico(servicoId);
      if (!texto) return;
      save(); // persiste numeroOS
      let tel = (opts.telefone || telefoneClienteDoServico(s) || '').replace(/\D/g, '');
      if (tel.length >= 10 && !tel.startsWith('55')) tel = '55' + tel;
      const encoded = encodeURIComponent(texto);
      if (tel.length >= 12) {
        window.open('https://wa.me/' + tel + '?text=' + encoded, '_blank', 'noopener');
        toast('WhatsApp da OS nº ' + s.numeroOS + ' aberto');
      } else {
        window.open('https://wa.me/?text=' + encoded, '_blank', 'noopener');
        toast('Escolha o contato do cliente no WhatsApp · OS nº ' + s.numeroOS);
      }
    }

    function notificarDonoServico(ref, texto) {
      if (!DB.notificacoes) DB.notificacoes = [];
      const of = ref.oficinaId ? DB.oficinas.find(o => o.id === ref.oficinaId) : null;
      DB.notificacoes.unshift({
        id: uid(),
        donoId: ref.donoId || null,
        cliente: ref.cliente || '',
        veiculoId: ref.veiculoId || null,
        texto: (of ? '[' + of.nome + '] ' : '') + texto,
        lida: false,
        criadaEm: new Date().toISOString(),
        tipo: 'servico'
      });
      save();
    }

    function servicoBloqueado(s) {
      return !!(s && s.recebido && s.origem !== 'dono');
    }

    function marcarServicoRecebido(servicoId) {
      const s = DB.servicos.find(x => x.id === servicoId);
      if (!s) return;
      if (servicoBloqueado(s)) {
        toast('Serviço já finalizado e pago — solicite alteração ao proprietário');
        return;
      }
      const forma = prompt('Forma de pagamento:', s.formaPagamento || 'Pix');
      if (forma == null) return;
      s.recebido = true;
      s.formaPagamento = forma.trim() || 'Outro';
      s.statusFinanceiro = 'recebido';
      s.bloqueado = true;
      notificarDonoServico(s, 'Pagamento registrado (' + s.formaPagamento + ') no serviço: ' + (s.itens || []).join(', ') + '.');
      save();
      toast('Marcado como recebido · dono notificado');
      renderMecanicaServicos();
      if (document.getElementById('mecanica-financeiro')?.classList.contains('active')) renderMecanicaFinanceiro();
    }

    function solicitarAlteracaoServico(servicoId) {
      const s = DB.servicos.find(x => x.id === servicoId);
      if (!s) return;
      const motivo = prompt('Descreva a alteração necessária (o proprietário será notificado):');
      if (motivo == null || !motivo.trim()) return;
      notificarDonoServico(s,
        'A oficina solicita alteração no serviço de ' + fmtDate(s.data) +
        ' (' + (s.itens || []).join(', ') + ' · ' + fmtKm(s.km) + ' km). Motivo: ' + motivo.trim()
      );
      // libera edição após notificar
      s.bloqueado = false;
      s.solicitacaoAlteracao = motivo.trim();
      s.solicitacaoEm = new Date().toISOString();
      save();
      toast('Proprietário notificado · registro liberado para ajuste');
      renderMecanicaServicos();
    }

    function editarServicoOficina(servicoId) {
      const s = DB.servicos.find(x => x.id === servicoId);
      if (!s) return;
      // Abre a mesma tela de registro para poder anexar fotos e ajustar dados
      window._editandoServicoId = s.id;
      mostrarTela('mecanica', 'novo-servico');
    }

    function renderMecanicaServicos() {
      const el = document.getElementById('mecanica-servicos');
      const lista = DB.servicos.filter(s => s.oficinaId === SESSION.oficinaId);
      let html = `
        <div class="page-header"><div><h2>Histórico de serviços</h2><p>${lista.length} registro${lista.length !== 1 ? 's' : ''}</p></div></div>
        <div class="card">`;
      if (lista.length === 0) {
        html += `<div class="empty-state"><div class="empty-icon">✅</div><p>Nenhum serviço registrado nesta oficina.</p></div>`;
      } else {
        lista.forEach(s => {
          const v = DB.veiculos.find(x => x.id === s.veiculoId);
          const bloqueado = servicoBloqueado(s) && s.bloqueado !== false;
          const pago = s.recebido
            ? `<span class="status ok">${s.formaPagamento || 'pago'}${bloqueado ? ' · 🔒' : ''}</span>`
            : `<span class="status warn">a receber</span>`;
          const valor = s.valorTotal != null ? fmtMoney(s.valorTotal) : '—';
          let acoes = `<div class="actions-row">
              <button class="btn btn-sm btn-outline" onclick="editarServicoOficina('${s.id}')">✏️ Editar</button>
              <button class="btn btn-sm btn-outline" title="Enviar ordem de serviço no WhatsApp" onclick="whatsappOrdemServico('${s.id}')">💬 OS</button>
              ${!s.recebido ? `<button class="btn btn-sm btn-outline" onclick="marcarServicoRecebido('${s.id}')">💰 Marcar pago</button>` : ''}
              ${bloqueado ? `<button class="btn btn-sm btn-outline" onclick="solicitarAlteracaoServico('${s.id}')" title="Só se precisar mudar dados do veículo do dono">🔔 Avisar dono</button>` : ''}
            </div>`;
          const galeria = htmlFotosServico(s.fotos, s.id);
          html += `
            <div class="list-item" style="flex-wrap:wrap;gap:8px;flex-direction:column;align-items:stretch">
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start;width:100%">
                <div style="flex:1;min-width:140px">
                  <strong style="font-size:14px">${s.numeroOS ? 'OS ' + s.numeroOS + ' · ' : ''}${v ? v.modelo : 'Veículo'} · ${s.cliente || ''}</strong>
                  <div style="font-size:13px;color:var(--text-secondary)">${fmtDate(s.data)} · ${(s.itens||[]).join(', ')} · ${fmtKm(s.km)} km</div>
                  <div style="font-size:12px;color:var(--muted);margin-top:2px">${valor}${s.solicitacaoAlteracao ? ' · alteração solicitada' : ''}</div>
                </div>
                ${pago}
                ${acoes}
              </div>
              ${galeria}
            </div>`;
        });
      }
      html += `</div>
        <p style="font-size:12px;color:var(--muted);margin-top:10px">
          Após finalizado e pago, o lançamento fica bloqueado. Para corrigir, use “Solicitar alteração” — o proprietário é notificado e o registro é liberado.
        </p>`;
      el.innerHTML = html;
    }

    function renderMecanicaFinanceiro() {
      const el = document.getElementById('mecanica-financeiro');
      const lista = DB.servicos.filter(s => s.oficinaId === SESSION.oficinaId);
      const total = lista.reduce((s, x) => s + (Number(x.valorTotal) || 0), 0);
      const recebido = lista.filter(x => x.recebido).reduce((s, x) => s + (Number(x.valorTotal) || 0), 0);
      const pendente = total - recebido;
      const porForma = {};
      lista.filter(x => x.recebido).forEach(x => {
        const f = x.formaPagamento || 'Outro';
        porForma[f] = (porForma[f] || 0) + (Number(x.valorTotal) || 0);
      });

      let html = `
        <div class="page-header">
          <div><h2>Financeiro</h2><p>Receitas dos serviços registrados</p></div>
          <button class="btn btn-outline btn-sm" onclick="window._reprocCancelOk=false;reprocessarCancelamentosPendentes();renderMecanicaFinanceiro()">↻ Reprocessar cancelados</button>
        </div>
        <div class="card">
          <div class="list-item"><div><strong>Total faturado</strong></div><span class="km-badge">${fmtMoney(total)}</span></div>
          <div class="list-item"><div><strong>Recebido</strong></div><span class="status ok">${fmtMoney(recebido)}</span></div>
          <div class="list-item"><div><strong>A receber</strong></div><span class="status warn">${fmtMoney(pendente)}</span></div>
        </div>
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px">Por forma de pagamento</h3>`;
      const formas = Object.keys(porForma);
      if (!formas.length) {
        html += `<p style="font-size:13px;color:var(--muted)">Nenhum pagamento registrado ainda.</p>`;
      } else {
        formas.forEach(f => {
          html += `<div class="list-item"><div>${f}</div><strong>${fmtMoney(porForma[f])}</strong></div>`;
        });
      }
      html += `</div>
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px">Últimos lançamentos</h3>`;
      if (!lista.length) {
        html += `<p style="font-size:13px;color:var(--muted)">Sem lançamentos.</p>`;
      } else {
        lista.slice(0, 30).forEach(s => {
          html += `
            <div class="list-item" style="flex-wrap:wrap;gap:8px">
              <div style="flex:1;min-width:120px">
                <strong style="font-size:13px">${fmtDate(s.data)} · ${s.cliente || 'Cliente'}</strong>
                <div style="font-size:12px;color:var(--muted)">${(s.itens||[]).slice(0,3).join(', ')}</div>
              </div>
              <div style="text-align:right">
                <div style="font-weight:600">${fmtMoney(s.valorTotal || 0)}</div>
                <div style="font-size:11px;color:var(--muted)">${s.recebido ? (s.formaPagamento || 'pago') : 'a receber'}</div>
              </div>
              <div class="actions-row">
                <button class="btn btn-sm btn-outline" onclick="editarServicoOficina('${s.id}')" title="Abrir tela completa">✏️</button>
                ${s.recebido ? `<button class="btn btn-sm btn-outline" onclick="estornarRecebimento('${s.id}')" title="Só caixa da oficina">↩ Estornar</button>` : `<button class="btn btn-sm btn-outline" onclick="marcarServicoRecebido('${s.id}')">💰</button>`}
                <button class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="cancelarLancamentoServico('${s.id}')" title="Remover do caixa">🗑️</button>
              </div>
            </div>`;
        });
      }
      html += `</div>
        <p style="font-size:12px;color:var(--muted);margin-top:8px">
          <strong>Estornar</strong> volta o valor para “a receber”. <strong>Excluir</strong> remove o lançamento e devolve a pendência de manutenção no veículo do proprietário.
        </p>`;
      el.innerHTML = html;
    }

    function editarLancamentoFinanceiro(servicoId) {
      const s = DB.servicos.find(x => x.id === servicoId);
      if (!s) return;
      const valorStr = prompt('Valor total (R$):', String(s.valorTotal != null ? s.valorTotal : 0));
      if (valorStr == null) return;
      const valor = parseFloat(String(valorStr).replace(',', '.'));
      if (isNaN(valor) || valor < 0) { toast('Valor inválido'); return; }
      const forma = prompt('Forma de pagamento (vazio = a receber):', s.formaPagamento || '');
      if (forma == null) return;
      s.valorTotal = valor;
      if (forma.trim()) {
        s.recebido = true;
        s.formaPagamento = forma.trim();
        s.statusFinanceiro = 'recebido';
        s.bloqueado = true;
      } else {
        s.recebido = false;
        s.formaPagamento = null;
        s.statusFinanceiro = 'a_receber';
        s.bloqueado = false;
      }
      s.editadoEm = new Date().toISOString();
      save();
      toast('Lançamento atualizado');
      renderMecanicaFinanceiro();
    }

    function estornarRecebimento(servicoId) {
      const s = DB.servicos.find(x => x.id === servicoId);
      if (!s) return;
      if (!s.recebido) { toast('Já está a receber'); return; }
      if (!confirm('Estornar este recebimento no caixa da oficina?\n\nO proprietário NÃO será notificado e os dados do veículo não mudam.')) return;
      s.recebido = false;
      s.formaPagamento = null;
      s.statusFinanceiro = 'a_receber';
      s.bloqueado = false;
      // estorno é só caixa da mecânica — sem notificar dono e sem mexer no carro
      save();
      toast('Estornado no caixa · a receber');
      renderMecanicaFinanceiro();
    }

    /** Remove o serviço e reconstrói marcos de preventiva a partir dos lançamentos restantes */
    function recalcularUltimaManutencaoVeiculo(veiculoId) {
      if (!veiculoId) return;
      const v = DB.veiculos.find(x => x.id === veiculoId);
      const map = {};
      (DB.servicos || []).filter(s => s.veiculoId === veiculoId).forEach(s => {
        const km = Number(s.km) || 0;
        (s.itens || []).forEach(item => {
          let key = item;
          if (v) {
            const plano = getPreventivas(v);
            const match = plano.find(p => eqCI(p.nome, item) || includesCI(p.nome, item) || includesCI(item, p.nome));
            if (match) key = match.nome;
          }
          if (!map[key] || km > map[key]) map[key] = km;
        });
      });
      DB.ultimaManutencao[veiculoId] = map;
    }

    function reverterServicoCompleto(s, opts) {
      opts = opts || {};
      if (!s || !s.id) return;
      const veiculoId = s.veiculoId;
      const jaPago = !!s.recebido;
      // remove do financeiro / histórico da oficina + custo vinculado no veículo
      removerCustoDoServico(s.id);
      DB.servicos = (DB.servicos || []).filter(x => x.id !== s.id);
      // Depois de pago: não mexe nos dados do carro (km/preventiva)
      // Antes do pagamento (ou cancelamento de agenda): reprocessa preventiva
      if (veiculoId && !jaPago && !opts.somenteCaixa) {
        recalcularUltimaManutencaoVeiculo(veiculoId);
      }
      if (s.agendamentoId && !jaPago && !opts.somenteCaixa) {
        const ainda = (DB.servicos || []).some(x => x.agendamentoId === s.agendamentoId);
        const ag = DB.agendamentos.find(a => a.id === s.agendamentoId);
        if (ag && !ainda && ag.status === 'concluido') {
          ag.status = 'confirmado';
        }
      }
      // Notifica dono só se ainda não estava pago (cancelamento até o pagamento)
      if (!opts.silencioso && !jaPago && !opts.somenteCaixa) {
        notificarDonoServico(s, 'Lançamento cancelado pela oficina: ' + (s.itens || []).join(', ') +
          '. Pendência de manutenção reaberta no veículo.');
      }
    }

    /** Cancela lançamento no caixa; só interfere no carro se ainda não estava pago */
    function cancelarLancamentoServico(servicoId) {
      const s = DB.servicos.find(x => x.id === servicoId);
      if (!s) return;
      const jaPago = !!s.recebido;
      const msg = jaPago
        ? 'Remover este lançamento só do caixa/histórico da oficina?\n\nO proprietário NÃO será notificado e os dados do veículo (km/preventivas) NÃO mudam.'
        : 'Excluir este lançamento?\n\n• Some do fluxo de caixa\n• Recalcula as km de preventiva do veículo\n• Notifica o proprietário (ainda não havia pagamento)';
      if (!confirm(msg)) return;
      reverterServicoCompleto(s, { somenteCaixa: jaPago, silencioso: jaPago });
      save();
      toast(jaPago ? 'Removido do caixa da oficina' : 'Lançamento removido · pendência reaberta no veículo');
      renderMecanicaFinanceiro();
      if (document.getElementById('mecanica-servicos')?.classList.contains('active')) renderMecanicaServicos();
      if (document.getElementById('mecanica-agenda')?.classList.contains('active')) renderMecanicaAgenda();
    }

    /** Corrige dados antigos: se agendamento está cancelado mas ainda há serviço pago vinculado */
    function reprocessarCancelamentosPendentes() {
      let n = 0;
      (DB.agendamentos || []).filter(a => a.status === 'cancelado').forEach(ag => {
        const vins = (DB.servicos || []).filter(s => s.agendamentoId === ag.id);
        vins.forEach(s => {
          reverterServicoCompleto(s, { silencioso: true });
          n++;
        });
      });
      if (n) {
        save();
        toast('Reprocessados ' + n + ' lançamento(s) de agendamentos cancelados');
      }
      return n;
    }

    function renderMecanicaNovoServico() {
      const el = document.getElementById('mecanica-novo-servico');
      const editId = window._editandoServicoId || null;
      const editando = editId ? (DB.servicos || []).find(x => x.id === editId) : null;
      if (editId && !editando) window._editandoServicoId = null;

      pendingFotosServico = (editando && editando.fotos && editando.fotos.length)
        ? editando.fotos.slice()
        : [];
      const ofId = SESSION.oficinaId;
      const ativos = DB.agendamentos.filter(a =>
        a.oficinaId === ofId && ['confirmado', 'em_andamento', 'pendente'].includes(a.status)
      );
      // em edição, inclui o agendamento original mesmo se concluído
      if (editando && editando.agendamentoId && !ativos.some(a => a.id === editando.agendamentoId)) {
        const agOrig = DB.agendamentos.find(a => a.id === editando.agendamentoId);
        if (agOrig) ativos.unshift(agOrig);
      }
      const opts = ativos.map(a => {
        const v = DB.veiculos.find(x => x.id === a.veiculoId);
        return `<option value="${a.id}">${a.cliente} · ${v ? v.modelo : a.servico} (${fmtDate(a.data)} ${a.hora})</option>`;
      }).join('');

      const catalogo = catalogoDaOficina(ofId);
      const itensEdit = (editando && editando.itens) ? editando.itens : [];
      let checksHtml = '';
      if (catalogo.length === 0) {
        const padrao = ['Troca de óleo','Filtro de óleo','Filtro de ar','Pastilhas de freio','Fluido de freio','Correia dentada'];
        // inclui itens do registro que não estão no padrão
        itensEdit.forEach(it => { if (!padrao.some(p => eqCI(p, it))) padrao.push(it); });
        checksHtml = `
          <p style="font-size:13px;color:var(--warning);margin-bottom:10px">
            Cadastre serviços em <strong>Tabela de preços</strong> para precificar automaticamente.
          </p>
          <div class="check-list" id="sv-itens">` +
          padrao.map(n => {
            const chk = (!editando && (n === 'Troca de óleo' || n === 'Filtro de óleo')) ||
              itensEdit.some(i => eqCI(i, n)) ? 'checked' : '';
            return `<label><input type="checkbox" data-valor="0" value="${n.replace(/"/g,'&quot;')}" ${chk} onchange="atualizarTotalServico()"> ${n}</label>`;
          }).join('') + `</div>`;
      } else {
        let nomesCat = catalogo.map(c => c.nome);
        itensEdit.forEach(it => { if (!nomesCat.some(n => eqCI(n, it))) nomesCat.push(it); });
        checksHtml = `<div class="check-list" id="sv-itens">` + nomesCat.map(nome => {
          const c = catalogo.find(x => eqCI(x.nome, nome));
          const valor = c ? c.valor : 0;
          const chk = itensEdit.some(i => eqCI(i, nome)) ? 'checked' : '';
          return `<label><input type="checkbox" data-valor="${valor}" value="${String(nome).replace(/"/g,'&quot;')}" ${chk} onchange="atualizarTotalServico()">
            ${nome} <span style="color:var(--muted);font-size:12px">· ${fmtMoney(valor)}</span></label>`;
        }).join('') + `</div>`;
      }

      const fotosHtml = pendingFotosServico.length
        ? '<div class="photo-thumbs">' + pendingFotosServico.map(src => `<img src="${src}" alt="foto">`).join('') + '</div>'
        : '📷 Nenhuma foto ainda';

      const titulo = editando ? 'Editar serviço' : 'Registrar Serviço';
      const sub = editando
        ? (editando.recebido
            ? 'Registro já pago — ajustes ficam no histórico/caixa da oficina (dados do veículo não mudam).'
            : 'Ajuste itens, valor e anexe fotos.')
        : 'Conclua o serviço, cobrado e recebido';

      const agSelect = editando
        ? `<select id="sv-ag" disabled>
            <option value="${editando.agendamentoId || ''}">${editando.cliente || 'Cliente'} · registro existente</option>
            ${opts}
          </select>
          <input type="hidden" id="sv-edit-id" value="${editando.id}" />`
        : `<select id="sv-ag">${opts || '<option value="">Nenhum agendamento ativo</option>'}</select>
          <input type="hidden" id="sv-edit-id" value="" />`;

      el.innerHTML = `
        <div class="page-header">
          <div><h2>${titulo}</h2><p>${sub}</p></div>
          ${editando ? `<button class="btn btn-outline btn-sm" onclick="window._editandoServicoId=null;mostrarTela('mecanica','servicos')">Voltar ao histórico</button>` : ''}
        </div>
        <div class="card">
          <div class="form-group">
            <label>Agendamento / Cliente *</label>
            ${agSelect}
          </div>
          <div class="form-group"><label>Km no momento do serviço *</label>
            <input type="number" id="sv-km" placeholder="Ex: 87620" value="${editando ? (editando.km || '') : ''}" />
          </div>
          <div class="form-group">
            <label>Serviços realizados *</label>
            ${checksHtml}
          </div>
          <div class="form-group">
            <label>Valor total (R$)</label>
            <input type="number" id="sv-valor" min="0" step="0.01" placeholder="0,00"
              value="${editando && editando.valorTotal != null ? editando.valorTotal : ''}" />
            <p style="font-size:12px;color:var(--muted);margin-top:6px">Soma automática dos itens marcados — você pode ajustar.</p>
          </div>
          <div class="form-group">
            <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:500">
              <input type="checkbox" id="sv-recebido" ${!editando || editando.recebido ? 'checked' : ''} style="width:18px;height:18px" onchange="togglePagamentoFields()" />
              Serviço concluído e valor recebido
            </label>
          </div>
          <div id="sv-pagamento-wrap" style="${editando && !editando.recebido ? 'display:none' : ''}">
            <div class="form-group">
              <label>Forma de pagamento</label>
              <select id="sv-pagamento">
                ${['Pix','Dinheiro','Cartão de crédito','Cartão de débito','Transferência','Boleto','Outro'].map(f =>
                  `<option ${editando && editando.formaPagamento === f ? 'selected' : ''}>${f}</option>`
                ).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Fotos dos itens / serviço</label>
            <div class="photo-area" id="sv-preview" style="cursor:default">${fotosHtml}</div>
            <input type="file" id="sv-fotos-galeria" accept="image/*" multiple style="display:none" onchange="previewMulti(this,'sv-preview', true)" />
            <input type="file" id="sv-fotos-camera" accept="image/*" capture="environment" style="display:none" onchange="previewMulti(this,'sv-preview', true)" />
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
              <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('sv-fotos-galeria').click()">🖼️ Galeria</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('sv-fotos-camera').click()">📷 Câmera</button>
              ${pendingFotosServico.length ? `<button type="button" class="btn btn-ghost btn-sm" onclick="pendingFotosServico=[];const p=document.getElementById('sv-preview');if(p)p.innerHTML='📷 Nenhuma foto ainda'">Remover fotos</button>` : ''}
            </div>
            <p style="font-size:12px;color:var(--muted);margin-top:6px">Galeria: várias fotos. Câmera: uma por vez. Na edição, novas fotos são adicionadas às existentes.</p>
          </div>
          <div class="form-group"><label>Observações</label>
            <textarea id="sv-obs" rows="3" placeholder="Observações técnicas...">${editando ? (editando.observacoes || '').replace(/</g,'&lt;') : ''}</textarea>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:12px;cursor:pointer">
            <input type="checkbox" id="sv-whatsapp-os" checked style="width:18px;height:18px" />
            Enviar ordem de serviço no WhatsApp ao finalizar
          </label>
          <button class="btn btn-success btn-block" onclick="finalizarServico()">${editando ? 'Salvar alterações' : 'Finalizar e registrar no financeiro'}</button>
        </div>
      `;
      if (!editando) atualizarTotalServico();
      togglePagamentoFields();
    }

    function atualizarTotalServico() {
      const inputs = document.querySelectorAll('#sv-itens input:checked');
      let total = 0;
      inputs.forEach(i => { total += parseFloat(i.dataset.valor) || 0; });
      const campo = document.getElementById('sv-valor');
      if (campo) campo.value = total ? total.toFixed(2) : '';
    }

    function togglePagamentoFields() {
      const wrap = document.getElementById('sv-pagamento-wrap');
      const chk = document.getElementById('sv-recebido');
      if (wrap && chk) wrap.style.display = chk.checked ? 'block' : 'none';
    }

    let pendingFotosServico = [];

    async function previewMulti(input, previewId, append) {
      const preview = document.getElementById(previewId);
      if (!preview || !input.files || !input.files.length) return;
      preview.innerHTML = 'comprimindo fotos…';
      const novas = await Promise.all(
        Array.from(input.files).slice(0, 6).map(f => compressImageFile(f, 900))
      );
      if (append && pendingFotosServico && pendingFotosServico.length) {
        pendingFotosServico = pendingFotosServico.concat(novas).slice(0, 12);
      } else {
        pendingFotosServico = novas;
      }
      preview.innerHTML = '<div class="photo-thumbs">' + pendingFotosServico.map(src => `<img src="${src}" alt="foto">`).join('') + '</div>';
      input.value = '';
    }

    function finalizarServico() {
      const editId = (document.getElementById('sv-edit-id')?.value || '').trim() || window._editandoServicoId || '';
      const editando = editId ? (DB.servicos || []).find(x => x.id === editId) : null;
      const agId = document.getElementById('sv-ag')?.value;
      const km = parseInt(document.getElementById('sv-km').value, 10);
      const obs = document.getElementById('sv-obs').value.trim();
      const checks = [...document.querySelectorAll('#sv-itens input:checked')].map(c => c.value);
      const valorTotal = parseFloat(document.getElementById('sv-valor').value) || 0;
      const recebido = !!(document.getElementById('sv-recebido') && document.getElementById('sv-recebido').checked);
      const formaPagamento = recebido ? (document.getElementById('sv-pagamento')?.value || 'Outro') : null;

      if (isNaN(km) || km < 0) { toast('Informe o km'); return; }
      if (checks.length === 0) { toast('Marque pelo menos um serviço'); return; }

      // ---- EDIÇÃO ----
      if (editando) {
        const jaEstavaPago = !!editando.recebido;
        editando.km = km;
        editando.itens = checks;
        editando.fotos = (pendingFotosServico || []).slice();
        editando.observacoes = obs;
        editando.valorTotal = valorTotal;
        editando.recebido = recebido;
        editando.formaPagamento = formaPagamento;
        editando.statusFinanceiro = recebido ? 'recebido' : 'a_receber';
        editando.bloqueado = !!recebido;
        editando.editadoEm = new Date().toISOString();
        // Só atualiza preventiva/km do carro se ainda NÃO estava pago
        if (!jaEstavaPago) {
          const v = DB.veiculos.find(x => x.id === editando.veiculoId);
          if (v) {
            if (km > v.km) v.km = km;
            if (!DB.ultimaManutencao[v.id]) DB.ultimaManutencao[v.id] = {};
            const plano = getPreventivas(v);
            checks.forEach(item => {
              const match = plano.find(p => includesCI(p.nome, item.split(' ')[0]) || includesCI(item, p.nome.split(' ')[0]));
              const key = match?.nome || PREVENTIVAS.find(p => includesCI(p.nome, item.split(' ')[0]))?.nome || item;
              DB.ultimaManutencao[v.id][key] = km;
            });
          }
        }
        sincronizarCustoDeServico(editando);
        pendingFotosServico = [];
        window._editandoServicoId = null;
        save();
        toast(jaEstavaPago ? 'Histórico/caixa atualizado (veículo inalterado)' : 'Serviço atualizado');
        mostrarTela('mecanica', 'servicos');
        return;
      }

      // ---- NOVO ----
      if (!agId) { toast('Selecione um agendamento'); return; }
      const ag = DB.agendamentos.find(a => a.id === agId);
      if (!ag) { toast('Agendamento não encontrado'); return; }

      const v = DB.veiculos.find(x => x.id === ag.veiculoId);
      if (v) {
        if (km > v.km) v.km = km;
        if (!DB.ultimaManutencao[v.id]) DB.ultimaManutencao[v.id] = {};
        const plano = getPreventivas(v);
        checks.forEach(item => {
          const match = plano.find(p => includesCI(p.nome, item.split(' ')[0]) || includesCI(item, p.nome.split(' ')[0]));
          const key = match?.nome || PREVENTIVAS.find(p => includesCI(p.nome, item.split(' ')[0]))?.nome || item;
          DB.ultimaManutencao[v.id][key] = km;
        });
      }

      const novoServico = {
        id: uid(),
        veiculoId: ag.veiculoId,
        oficinaId: ag.oficinaId,
        agendamentoId: ag.id,
        data: new Date().toISOString().slice(0, 10),
        km,
        itens: checks,
        fotos: pendingFotosServico,
        observacoes: obs,
        cliente: ag.cliente,
        donoId: ag.donoId || null,
        valorTotal,
        recebido,
        formaPagamento,
        statusFinanceiro: recebido ? 'recebido' : 'a_receber',
        origem: 'oficina',
        bloqueado: !!recebido
      };
      novoServico.numeroOS = proximoNumeroOS(ag.oficinaId);
      novoServico.telefoneCliente = ag.telefoneCliente || '';
      DB.servicos.unshift(novoServico);
      sincronizarCustoDeServico(novoServico);
      ag.status = 'concluido';
      notificarDonoServico(ag, recebido
        ? `OS ${novoServico.numeroOS} concluída e paga (${formaPagamento || 'pago'}): ${(checks||[]).join(', ')} · ${fmtKm(km)} km · ${fmtMoney(valorTotal)}.`
        : `OS ${novoServico.numeroOS} concluída (a receber): ${(checks||[]).join(', ')} · ${fmtKm(km)} km · ${fmtMoney(valorTotal)}.`);
      pendingFotosServico = [];
      save();
      toast(recebido
        ? `OS ${novoServico.numeroOS} · ${fmtMoney(valorTotal)} (${formaPagamento})`
        : `OS ${novoServico.numeroOS} · ${fmtMoney(valorTotal)} a receber`);
      // oferta enviar OS no WhatsApp (como oficinas profissionais)
      const querWa = document.getElementById('sv-whatsapp-os');
      if (querWa ? querWa.checked : true) {
        setTimeout(() => whatsappOrdemServico(novoServico.id), 200);
      }
      renderMecanicaNovoServico();
    }

    // Init — sessão salva: só PIN/biometria (estilo Caixa Inteligente)
    atualizarSelectOficinasLogin();
    atualizarBotaoBiometriaLogin();
    const cad = document.getElementById('cadastro');
    if (cad) cad.style.display = 'none';
    const sessSalva = carregarSessaoSalva();
    if (sessSalva) prepararDesbloqueioSessao(sessSalva);
    else document.getElementById('login').style.display = 'flex';
