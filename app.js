
        // =========================================================================
        //  C8 — SILENCIAR LOGS EM PRODUÇÃO
        //  Desliga os console.log/info/warn em produção (mantém console.error, que
        //  é útil pra debugar erros de verdade). Em desenvolvimento, defina
        //  window.CZK_DEBUG = true antes deste script pra ver tudo de novo.
        // =========================================================================
        if (!window.CZK_DEBUG) {
            console.log = function(){};
            console.info = function(){};
            console.warn = function(){};
        }

        // =========================================================================
        //  CARREGAMENTO SOB DEMANDA (Leaflet e Chart.js) — otimização de performance
        //  Essas duas bibliotecas só são necessárias dentro do painel Admin/Entregador
        //  (mapa de rastreamento e aba de Relatórios). Carregá-las só quando o admin
        //  realmente abre essas telas evita que TODO cliente comum (que só quer ver
        //  o cardápio) baixe esse peso extra logo na abertura do app.
        // =========================================================================
        let _czkLeafletCarregando = null;
        function czkCarregarLeaflet() {
            if (typeof L !== "undefined") return Promise.resolve();
            if (_czkLeafletCarregando) return _czkLeafletCarregando;
            _czkLeafletCarregando = new Promise((resolve) => {
                const link = document.createElement("link");
                link.rel = "stylesheet";
                link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
                document.head.appendChild(link);
                const script = document.createElement("script");
                script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
                script.onload = () => resolve();
                script.onerror = () => { console.warn("[Leaflet] falha ao carregar — mapa ficará indisponível."); resolve(); };
                document.head.appendChild(script);
            });
            return _czkLeafletCarregando;
        }

        let _czkChartCarregando = null;
        function czkCarregarChart() {
            if (typeof Chart !== "undefined") return Promise.resolve();
            if (_czkChartCarregando) return _czkChartCarregando;
            _czkChartCarregando = new Promise((resolve) => {
                const script = document.createElement("script");
                script.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js";
                script.onload = () => resolve();
                script.onerror = () => { console.warn("[Chart.js] falha ao carregar — gráficos ficarão indisponíveis."); resolve(); };
                document.head.appendChild(script);
            });
            return _czkChartCarregando;
        }

        // =========================================================================
        //  CARREGAMENTO SOB DEMANDA — Mercado Pago e jsQR
        //  Essas duas bibliotecas só são usadas em momentos específicos:
        //  - Mercado Pago: só quando o cliente escolhe pagar com cartão pelo app
        //  - jsQR: só quando o tablet volante abre a câmera pela primeira vez
        //  Antes, as duas eram baixadas por TODO mundo que abria o app (mesmo quem
        //  só ia olhar o cardápio). Agora baixam só quando forem realmente usadas.
        // =========================================================================
        let _czkMercadoPagoCarregando = null;
        function czkCarregarMercadoPago() {
            if (typeof MercadoPago !== "undefined") {
                if (!mp && MP_PUBLIC_KEY.indexOf("COLE_AQUI") === -1) {
                    try { mp = new MercadoPago(MP_PUBLIC_KEY, { locale: "pt-BR" }); } catch(e) { console.warn("[Mercado Pago] erro ao inicializar:", e); }
                }
                return Promise.resolve();
            }
            if (_czkMercadoPagoCarregando) return _czkMercadoPagoCarregando;
            _czkMercadoPagoCarregando = new Promise((resolve) => {
                const script = document.createElement("script");
                script.src = "https://sdk.mercadopago.com/js/v2";
                script.onload = () => {
                    if (MP_PUBLIC_KEY.indexOf("COLE_AQUI") === -1) {
                        try { mp = new MercadoPago(MP_PUBLIC_KEY, { locale: "pt-BR" }); } catch(e) { console.warn("[Mercado Pago] erro ao inicializar:", e); }
                    }
                    resolve();
                };
                script.onerror = () => { console.warn("[Mercado Pago] falha ao carregar o SDK"); resolve(); };
                document.head.appendChild(script);
            });
            return _czkMercadoPagoCarregando;
        }

        let _czkJsQrCarregando = null;
        function czkCarregarJsQR() {
            if (typeof jsQR === "function") return Promise.resolve();
            if (_czkJsQrCarregando) return _czkJsQrCarregando;
            _czkJsQrCarregando = new Promise((resolve) => {
                const script = document.createElement("script");
                script.src = "https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.js";
                script.onload = () => resolve();
                script.onerror = () => {
                    // Fallback pro unpkg, igual era feito no atributo onerror do HTML original
                    const fallback = document.createElement("script");
                    fallback.src = "https://unpkg.com/jsqr@1.4.0/dist/jsQR.js";
                    fallback.onload = () => resolve();
                    fallback.onerror = () => { window._czkJsQrFalhou = true; resolve(); };
                    document.head.appendChild(fallback);
                };
                document.head.appendChild(script);
            });
            return _czkJsQrCarregando;
        }

        // =========================================================================
        //  MODAIS CUSTOMIZADOS (substituem alert()/confirm() nativos do navegador,
        //  removendo o texto padrão "A página em ... diz")
        // =========================================================================
        let _czkAlertCb = null, _czkAlertT = null, _czkConfirmT = null;
                function czkAlert(msg, cb) {
            document.getElementById("czk-alert-msg").innerText = msg;
            const modalAlert = document.getElementById("czk-modal-alert");
            // Tira o modal de dentro do #app-shell (na 1ª vez): no computador/tablet, o
            // #app-shell usa "contain: layout", que faz o "position: fixed" se referenciar
            // ao app-shell (mais alto que a tela) em vez da janela visível — daí o alerta
            // aparecer "grudado" lá embaixo, exigindo rolar pra ver. Movendo pro <body>,
            // ele centraliza de verdade.
            if (modalAlert && modalAlert.parentElement && modalAlert.parentElement.id === "app-shell") {
                document.body.appendChild(modalAlert);
            }
            modalAlert.style.display = "flex";
            clearTimeout(_czkAlertT); _czkAlertT = setTimeout(czkAlertOk, 8000);
            _czkAlertCb = typeof cb === "function" ? cb : null;
        }
        function czkAlertOk() {
            clearTimeout(_czkAlertT);
            document.getElementById("czk-modal-alert").style.display = "none";
            const cb = _czkAlertCb; _czkAlertCb = null;
            if(cb) cb();
        }
        let _czkConfirmYesCb = null, _czkConfirmNoCb = null;
                function czkConfirm(msg, cbYes, cbNo, textoSim) {
            document.getElementById("czk-confirm-msg").innerText = msg;
            document.getElementById("czk-confirm-btn-sim").innerText = textoSim || "OK";
            const modalConfirm = document.getElementById("czk-modal-confirm");
            if (modalConfirm && modalConfirm.parentElement && modalConfirm.parentElement.id === "app-shell") {
                document.body.appendChild(modalConfirm);
            }
            modalConfirm.style.display = "flex";
            clearTimeout(_czkConfirmT); _czkConfirmT = setTimeout(() => { modalConfirm.style.display = "none"; _czkConfirmYesCb = _czkConfirmNoCb = null; }, 8000);
            _czkConfirmYesCb = typeof cbYes === "function" ? cbYes : null;
            _czkConfirmNoCb = typeof cbNo === "function" ? cbNo : null;
        }
        function czkConfirmYes() {
            clearTimeout(_czkConfirmT);
            document.getElementById("czk-modal-confirm").style.display = "none";
            const cb = _czkConfirmYesCb; _czkConfirmYesCb = null; _czkConfirmNoCb = null;
            if(cb) cb();
        }
        function czkConfirmNo() {
            clearTimeout(_czkConfirmT);
            document.getElementById("czk-modal-confirm").style.display = "none";
            const cb = _czkConfirmNoCb; _czkConfirmYesCb = null; _czkConfirmNoCb = null;
            if(cb) cb();
        }

        // Substitui o prompt() nativo: mostra um campo de texto de verdade, com foco e cursor
        // visíveis assim que o modal abre (o prompt() nativo do navegador não deixa isso claro
        // em alguns apps/webviews). Uso: czkPrompt("Pergunta", "valor inicial", (valor) => { ... })
        let _czkPromptCb = null;
        function czkPrompt(msg, valorInicial, cb) {
            document.getElementById("czk-prompt-msg").innerText = msg;
            const input = document.getElementById("czk-prompt-input");
            input.value = valorInicial || "";
            document.getElementById("czk-prompt-erro").classList.add("hidden");
            document.getElementById("czk-modal-prompt").style.display = "flex";
            _czkPromptCb = typeof cb === "function" ? cb : null;
            setTimeout(() => { input.focus(); input.select(); }, 50);
        }
        function czkPromptOk() {
            const input = document.getElementById("czk-prompt-input");
            const valor = input.value.trim();
            if(!valor) { document.getElementById("czk-prompt-erro").classList.remove("hidden"); input.focus(); return; }
            document.getElementById("czk-modal-prompt").style.display = "none";
            const cb = _czkPromptCb; _czkPromptCb = null;
            if(cb) cb(valor);
        }
        function czkPromptCancelar() {
            document.getElementById("czk-modal-prompt").style.display = "none";
            _czkPromptCb = null;
        }

        // =========================================================================
        //  SUPABASE - Banco de dados compartilhado (cliente + admin + entregador)
        // =========================================================================
        const CZK_SUPABASE_URL = "https://bkhtnnxcwlfytvhyeojm.supabase.co";
        const CZK_SUPABASE_KEY = "sb_publishable_0xzMBMnTU7Glj84YuixMLw_YcwyIqgl";
        // PROTEÇÃO: se o script do Supabase não carregou (conexão ruim, bloqueador de
        // anúncios, CDN fora do ar etc.), "window.supabase" não existe e, sem essa checagem,
        // a linha abaixo quebraria e pararia a execução de TODO o resto do arquivo, deixando
        // o app com uma tela em branco/travada e sem nenhum aviso pro cliente/garçom.
        if (typeof window.supabase === "undefined" || !window.supabase.createClient) {
            document.body.innerHTML = '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;font-family:sans-serif;background:#101a2c;color:#fff;"><div><p style="font-size:40px;margin-bottom:12px;">📡</p><p style="font-size:18px;font-weight:700;margin-bottom:8px;">Sem conexão no momento</p><p style="opacity:.7;font-size:14px;max-width:320px;">Não foi possível carregar o app. Verifique sua internet e toque no botão abaixo para tentar de novo.</p><button onclick="location.reload()" style="margin-top:18px;background:#1d4ed8;color:#fff;border:none;padding:12px 24px;border-radius:10px;font-weight:700;font-size:14px;">Tentar novamente</button></div></div>';
            throw new Error("Supabase não carregou — abortando o boot do app com tela de fallback.");
        }
        const czkSupabase = window.supabase.createClient(CZK_SUPABASE_URL, CZK_SUPABASE_KEY);
        let czkRemoteData = {}; // cache em memória com o que veio do Supabase no boot

        // =========================================================================
        //  CAPTURA AUTOMÁTICA DE ERROS -> tabela czk_erros (linha por erro, ver aba Dev)
        //  Não precisa fazer nada manualmente: qualquer erro de JavaScript ou promise
        //  sem tratamento, em qualquer tela (cliente/admin/entregador) e qualquer
        //  aparelho, cai sozinho aqui. czkRegistrarErro é declarada mais abaixo neste
        //  mesmo arquivo — como é "function", funciona mesmo sendo chamada antes de
        //  aparecer no código (hoisting do JavaScript).
        // =========================================================================
        window.addEventListener('error', function(event) {
            czkRegistrarErro(event.message, event.filename ? `${String(event.filename).split('/').pop()}:${event.lineno}` : null);
        });
        window.addEventListener('unhandledrejection', function(event) {
            const motivo = event.reason;
            const msg = (motivo && motivo.message) ? motivo.message : String(motivo);
            czkRegistrarErro(msg, 'Promise sem tratamento de erro (unhandledrejection)');
        });

        // =========================================================================
        //  MERCADO PAGO - Pagamento com cartão incorporado (Card Payment Brick)
        //  A Public Key NÃO é secreta (é feita pra rodar no navegador), mas troque
        //  pela sua chave real do painel: https://www.mercadopago.com.br/developers/panel/app
        // =========================================================================
        const MP_PUBLIC_KEY = "APP_USR-a4e8cd31-c6c5-4aa2-bc74-e02841aa8952";
        // mp agora começa como null e é inicializado sob demanda — só quando o cliente
        // realmente escolher pagar com cartão pelo app (ver czkCarregarMercadoPago)
        let mp = null;
        let mpCardBrickController = null;

        // Salva local (cache offline) + remoto no Supabase, sem travar a interface.
        // Uso: czkSave("czk_produtos", produtos)  -- igual ao antigo localStorage.setItem, só sem o JSON.stringify manual.
        // =========================================================================
        //  TRAVA ANTI-PERDA DOS CHATS: os chats ficam num registro único (um por chave). Antes, cada aparelho
        //  gravava a SUA cópia inteira por cima, e quem abrisse com a cópia vazia/desatualizada apagava
        //  as conversas dos outros. Agora, antes de gravar, o app lê o que já está no banco e MESCLA
        //  (nada some; mensagem lida continua lida). Se não conseguir ler o banco, NÃO grava por cima.
        // =========================================================================
        const CZK_CHAVES_MESCLAR = ['czk_chat_suporte', 'czk_chat_suporte_meta', 'czk_chat_entregadores'];
        const czkFilaSaveChat = {};
        function czkImpressaoMsg(m) {
            if(!m || typeof m !== 'object') return JSON.stringify(m);
            const img = typeof m.imagem === 'string' ? (m.imagem.length + ':' + m.imagem.slice(-48)) : '';
            return [m.de || '', m.texto || '', img, m.hora || ''].join('|');
        }
        function czkMesclarListaMsgs(remota, local) {
            const r = Array.isArray(remota) ? remota : [];
            const l = Array.isArray(local) ? local : [];
            const resultado = r.map(m => (m && typeof m === 'object') ? { ...m } : m);
            const porImpressao = {};
            resultado.forEach(m => { const fp = czkImpressaoMsg(m); (porImpressao[fp] = porImpressao[fp] || []).push(m); });
            const vistos = {};
            l.forEach(m => {
                const fp = czkImpressaoMsg(m);
                vistos[fp] = (vistos[fp] || 0) + 1;
                const existente = (porImpressao[fp] || [])[vistos[fp] - 1];
                if(existente) {
                    if(m && typeof m === 'object' && typeof existente === 'object') {
                        ['lidoAdmin', 'lidoEntregador'].forEach(f => { if(m[f] || existente[f]) existente[f] = true; });
                    }
                } else {
                    const novo = (m && typeof m === 'object') ? { ...m } : m;
                    resultado.push(novo);
                    (porImpressao[fp] = porImpressao[fp] || []).push(novo);
                }
            });
            return resultado;
        }
        function czkMesclarChat(key, remoto, local) {
            const r = (remoto && typeof remoto === 'object') ? remoto : {};
            const l = (local && typeof local === 'object') ? local : {};
            const out = {};
            new Set([...Object.keys(r), ...Object.keys(l)]).forEach(k => {
                out[k] = (key === 'czk_chat_suporte_meta') ? { ...(r[k] || {}), ...(l[k] || {}) } : czkMesclarListaMsgs(r[k], l[k]);
            });
            return out;
        }
        function czkSave(key, value) {
            if(CZK_CHAVES_MESCLAR.includes(key) && value && typeof value === 'object') return czkSaveMesclando(key, value);
            return czkSaveBruto(key, value);
        }
        function czkSaveMesclando(key, value) {
            const anterior = czkFilaSaveChat[key] || Promise.resolve();
            const proxima = anterior.catch(() => {}).then(async () => {
                let remoto = null, ok = false, ultimoErro = null;
                for(let t = 0; t < 3 && !ok; t++) {
                    try {
                        const { data, error } = await czkSupabase.from('czk_data').select('value').eq('key', key);
                        if(error) throw error;
                        remoto = (data && data[0]) ? data[0].value : null; ok = true;
                    } catch(e) { ultimoErro = e; await new Promise(res => setTimeout(res, 1500)); }
                }
                if(!ok) {
                    console.warn('[Chat] não consegui ler o banco; NÃO gravei por cima para não perder conversas. Tente de novo.', key, ultimoErro);
                    throw ultimoErro || new Error('Falha ao ler ' + key);
                }
                const mesclado = czkMesclarChat(key, remoto, value);
                Object.keys(mesclado).forEach(k => { value[k] = mesclado[k]; });
                const promessa = czkSaveBruto(key, value);
                if(key === 'czk_chat_suporte') {
                    try {
                        if(adminLogado && typeof renderSuporteGeralAdmin === 'function') renderSuporteGeralAdmin();
                        if(document.getElementById('modal-chat-suporte')?.style.display === 'flex') renderChatSuporte();
                    } catch(e) {}
                }
                return promessa;
            });
            czkFilaSaveChat[key] = proxima;
            return proxima;
        }

        function czkSaveBruto(key, value) {
            try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) {}
            czkRemoteData[key] = value;
            // IMPORTANTE: devolve a Promise do Supabase (antes isso era "fire-and-forget" —
            // ninguém esperava o salvamento terminar de verdade). Quem só quer salvar em
            // segundo plano continua podendo chamar czkSave(...) sem "await" normalmente;
            // mas em lugares críticos (como enviar um cupom pro cliente) agora dá pra fazer
            // "await czkSave(...)" e só avisar sucesso depois que o servidor confirmar.
            const upsertPromise = czkSupabase.from('czk_data').upsert({ key, value }, { onConflict: 'key' })
                .then(({ error }) => {
                    if(error) { console.warn('[Supabase] erro ao salvar', key, error); throw error; }
                });
            // TRAVA DE SEGURANÇA: se o servidor não responder em 15s (conexão ruim, caiu no
            // meio do caminho, função travada etc.), rejeita em vez de ficar esperando pra
            // sempre. Sem isso, quem usa "await czkSave(...)" (como o envio de cupom) podia
            // ficar com o botão em "Enviando..." parado pra sempre se a rede simplesmente
            // nunca respondesse — em vez de mostrar um erro e liberar a tela de novo.
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error(`Tempo esgotado ao salvar "${key}" (sem resposta do servidor em 15s)`)), 15000);
            });
            return Promise.race([upsertPromise, timeoutPromise]);
        }

        // =========================================================================
        //  UPLOAD DE ARQUIVO GRANDE (Supabase Storage) — usado pro vídeo/imagem da
        //  notificação promocional, em vez de guardar o arquivo inteiro em base64
        //  dentro do czk_data (que travava a sincronização de arquivos grandes).
        //  Requer um bucket PÚBLICO chamado "czk-midia" já criado no painel do Supabase.
        // =========================================================================
        const CZK_STORAGE_BUCKET = "czk-midia";
        async function czkUploadArquivoStorage(file, prefixo) {
            const nomeArquivo = `${prefixo}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_')}`;
            const { error: erroUpload } = await czkSupabase.storage
                .from(CZK_STORAGE_BUCKET)
                .upload(nomeArquivo, file, { upsert: true, cacheControl: '3600' });
            if(erroUpload) throw erroUpload;
            const { data } = czkSupabase.storage.from(CZK_STORAGE_BUCKET).getPublicUrl(nomeArquivo);
            return data.publicUrl;
        }

        // Lê uma chave: prioriza o que já veio do Supabase; se não tiver (offline), cai pro localStorage.
        function czkGet(key) {
            if(czkRemoteData && Object.prototype.hasOwnProperty.call(czkRemoteData, key)) {
                return czkRemoteData[key];
            }
            try { const local = localStorage.getItem(key); return local ? JSON.parse(local) : null; }
            catch(e) { return null; }
        }

        // =========================================================================
        //  NÚMERO SEQUENCIAL DO PEDIDO (#0000, #0001, ... #9999, #10000, ...)
        // =========================================================================
        // Gera o próximo número sequencial (compartilhado entre todos os dispositivos via Supabase)
        // e já salva o contador atualizado, para o próximo pedido continuar de onde parou.
        function gerarNumeroPedido() {
            contadorPedidos = (contadorPedidos || 0) + 1;
            czkSave("czk_contador_pedidos", contadorPedidos);
            return contadorPedidos;
        }
        // Formata o número com no mínimo 4 dígitos (#0001). Se passar de 9999, mostra o 5º dígito
        // automaticamente (#10000), e assim por diante — padStart só completa com zero quando é menor.
        function formatarNumeroPedido(pedido) {
            if(!pedido) return "";
            const n = pedido.numero;
            if(n === undefined || n === null) return `#${pedido.id}`; // pedidos antigos, gerados antes dessa função existir
            return `#${String(n).padStart(4, "0")}`;
        }
        // Quanto o entregador realmente recebe por um pedido. Pedidos criados antes do campo
        // freteValorReal existir não têm esse valor salvo (fica undefined) e, sem essa função,
        // apareciam como R$ 0,00 mesmo tendo cobrado frete do cliente — daí o "contabilizado
        // errado" nas telas de Controle de Entregas/recibo. Usamos o freteValor (o que o
        // cliente pagou) como aproximação só nesses casos antigos.
        function czkTaxaRealEntregador(p) {
            if (!p) return 0;
            if (p.freteValorReal !== undefined && p.freteValorReal !== null) return p.freteValorReal;
            return p.freteValor || 0;
        }
        // Monta o trecho de HTML com troco e observações do pedido, usado nos
        // cards de admin, entregador e histórico, pra essas infos não ficarem escondidas.
        function czkStatusLabel(s) { return ({ 'Em preparo': 'Novo pedido', 'Em produção': 'Em preparo', 'Pedido finalizado': 'Pedido pronto' })[s] || s; }
        function czkItemPedidoHTML(i) { return '• ' + String(i).replace(/(\sx\d+)$/, '<span class="czk-qtd">$1</span>'); }
        function czkExtrasPedidoHTML(p, ocultarInfoEntregador) {
            let html = '';
            // Mostra DOIS valores de frete para proprietário e entregador verem claramente
            // (ocultarInfoEntregador = true nas telas do cliente, que não precisa saber
            // quanto o entregador recebe pela corrida — é uma informação só do lojista)
            if(p.tipoEntrega !== 'retirada') {
                const freteCliente = p.freteValor || 0;
                const freteEntregador = czkTaxaRealEntregador(p);
                
                if(freteCliente === 0 && freteEntregador > 0) {
                    // Frete grátis para cliente, mas entregador recebe
                    html += `<p class="text-sm czk-x-neutro mt-0.5"><i class="nxi-lu-truck"></i> Taxa (cliente): R$ 0,00 <span class="czk-x-benef">(grátis)</span></p>`;
                    if(!ocultarInfoEntregador) {
                        html += `<p class="text-sm czk-x-dim mt-0.5"><i class="ph ph-money"></i> Taxa (entregador recebe): R$ ${freteEntregador.toFixed(2)}</p>`;
                    }
                } else if(freteCliente > 0) {
                    // Cliente paga frete
                    html += `<p class="text-sm czk-x-neutro mt-0.5"><i class="nxi-lu-truck"></i> Taxa de entrega: R$ ${freteCliente.toFixed(2)}</p>`;
                    if(!ocultarInfoEntregador && freteEntregador !== freteCliente) {
                        html += `<p class="text-sm czk-x-dim mt-0.5"><i class="ph ph-money"></i> Entregador recebe: R$ ${freteEntregador.toFixed(2)}</p>`;
                    }
                }
            }
            if(p.trocoPara) html += `<p class="text-sm czk-x-atencao mt-0.5"><i class="nxi-ri-coins-line"></i> Troco para: R$ ${p.trocoPara}</p>`;
            // Mostra pro lojista, de forma explícita, se algum cupom/oferta especial foi
            // usado nesse pedido — antes disso só existia o valor do desconto sem contexto,
            // e o frete grátis ou brinde de cortesia não deixavam claro que vieram de um
            // cupom (parecia só um valor zerado por acaso).
            (p.beneficiosAplicados || []).forEach(b => {
                if (b.tipo === 'desconto') html += `<p class="text-sm czk-x-benef mt-0.5"><i class="ph ph-tag"></i> Desconto aplicado: -R$ ${Number(b.valor||0).toFixed(2)} <span class="czk-x-origem">· ${b.origem}</span></p>`;
                else if (b.tipo === 'frete') html += `<p class="text-sm czk-x-benef mt-0.5"><i class="ph ph-truck"></i> Frete grátis <span class="czk-x-origem">· ${b.origem}</span></p>`;
                else if (b.tipo === 'brinde') html += `<p class="text-sm czk-x-benef mt-0.5"><i class="ph ph-gift"></i> Brinde de cortesia: ${b.nomeItem || ''} <span class="czk-x-origem">· ${b.origem}</span></p>`;
            });
            if(p.observacoes) html += `<p class="text-sm text-white/80 mt-0.5"><i class="ph ph-note text-blue-400"></i> Obs: ${p.observacoes}</p>`;
            return html;
        }

        // Busca todas as chaves de uma vez só, no início do app
        async function czkCarregarRemoto(chaves) {
            try {
                let query = czkSupabase.from('czk_data').select('key,value');
                if (chaves && chaves.length > 0) query = query.in('key', chaves);
                const { data, error } = await query;
                if(error) throw error;
                (data || []).forEach(row => { czkRemoteData[row.key] = row.value; });
            } catch(e) {
                console.warn('[Supabase] não foi possível carregar dados remotos, usando cache local.', e);
            }
        }

        // Escuta mudanças feitas por outros dispositivos (cliente/admin/entregador) em tempo real
        function czkAssinarRealtime() {
            czkSupabase.channel('czk_data_changes')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'czk_data' }, (payload) => {
                    const { key, value } = payload.new;
                    czkRemoteData[key] = value;
                    try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) {}
                    czkAplicarDadosRecebidos(key, value);
                })
                .subscribe();
        }

        // Quando um dado muda em outro dispositivo, atualiza a variável local certa e re-renderiza
        function czkAplicarDadosRecebidos(key, value) {
            switch(key) {
                case 'czk_produtos': if(Array.isArray(value)) { produtos = value; renderCardapio("promocao"); renderCarrosselAnimado(); renderAdminProdutos(); if (document.getElementById("estoque-admin")?.classList.contains("active")) renderEstoqueReceitasAdmin(); } break; renderCarrosselAnimado(); renderAdminProdutos(); if (document.getElementById("estoque-admin")?.classList.contains("active")) renderEstoqueReceitasAdmin(); break;
                case 'czk_ingredientes': ingredientes = value || []; atualizarBadgeEstoqueBaixo(); if (document.getElementById("estoque-admin")?.classList.contains("active")) { renderEstoqueProdutosAdmin(); renderEstoqueReceitasAdmin(); } break;
                case 'czk_pedidos': {
                    const idsAntigos = new Set(historicoPedidos.map(p => p.id));
                    const pendentesAntigos = new Set(historicoPedidos.filter(p => p.cancelamentoPendente).map(p => p.id));
                    const statusAntigosMesa = new Map(historicoPedidos.filter(p => p.tipoEntrega === 'mesa').map(p => [p.id, p.status]));
                    const statusAntigosGeral = new Map(historicoPedidos.map(p => [p.id, p.status])); // avisos empilhados
                    const pedidosRecebidos = value || [];
                    const novosPedidos = pedidosRecebidos.filter(p => !idsAntigos.has(p.id));
                    const novosCancelamentos = pedidosRecebidos.filter(p => p.cancelamentoPendente && !pendentesAntigos.has(p.id));
                    // Pedidos de mesa que ACABARAM de virar "Pedido finalizado" (a cozinha apertou "Pronto" agora) —
                    // é o gatilho do alerta sonoro/visual pro garçom saber que pode ir buscar/servir.
                    const novosProntosMesa = pedidosRecebidos.filter(p => p.tipoEntrega === 'mesa' && p.status === 'Pedido finalizado' && !p.servidoEm && statusAntigosMesa.get(p.id) !== 'Pedido finalizado');
                    historicoPedidos = pedidosRecebidos;
                    if(adminLogado && typeof czkAvisosProcessar === 'function') czkAvisosProcessar(novosPedidos, novosCancelamentos, novosProntosMesa, pedidosRecebidos, statusAntigosGeral);
                    // BLOQUEADOR: essas atualizações só servem pra quem está de fato dentro do
                    // Admin/Entregador/Cozinha. Um cliente comum olhando o cardápio nunca vê essas
                    // telas — então não faz sentido reprocessar tudo isso no aparelho dele toda vez
                    // que um pedido muda em qualquer lugar do restaurante. Continua funcionando
                    // exatamente igual pra quem está logado (inclusive com várias abas/telas
                    // abertas ao mesmo tempo — cada uma decide sozinha se precisa atualizar).
                    if(adminLogado) { renderHistorico(); renderPedidosAtivos(); renderControleEntregas(); renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin(); }
                    if(entregadorLogado) { renderPedidosDisponiveis(); renderMinhasEntregas(); }
                    if(cozinhaLogada) { renderCozinhaPainel(); }
                    if(clienteAtual) atualizarHistoricoCliente();
                    if(document.getElementById("modal-suporte-cliente")?.style.display === "flex") renderListaSuporteCliente();
                    if(garcomLogado) {
                        renderGarcomPainelMesas();
                        if(garcomMesaPreview !== null) renderResumoComandaMesaCliente(document.getElementById("lista-pedidos-cliente"), garcomMesaPreview);
                    }
                    if(garcomLogado && novosProntosMesa.length > 0) {
                        czkTocarSom('garcom_pronto');
                        exibirAvisoGarcomPedidoPronto(novosProntosMesa);
                    }
                    if(adminLogado && novosPedidos.length > 0 && document.getElementById("admin-panel").style.display === "block") {
                        novosPedidos.forEach(p => exibirPopupNovoPedido(p.id));
                    } else if(adminLogado || entregadorLogado || clienteAtual) {
                        czkTocarSom('status');
                    }
                    if(adminLogado && novosCancelamentos.length > 0 && document.getElementById("admin-panel").style.display === "block") {
                        novosCancelamentos.forEach(p => exibirPopupCancelamento(p.id));
                    }
                    break;
                }
                case 'czk_chat_suporte': {
                    const chatSuporteAnterior = chatSuporte;
                    chatSuporte = value || {};
                    if(document.getElementById("modal-chat-suporte")?.style.display === "flex") {
                        renderChatSuporte();
                        if(adminLogado && !czkChatSuporteAcopladoOculto()) marcarSuporteComoLidoAdmin(chatSuportePedidoAtual);
                    }
                    if(document.getElementById("modal-suporte-cliente")?.style.display === "flex") renderListaSuporteCliente();
                    if(adminLogado && document.getElementById("admin-panel")?.style.display === "block") {
                        renderSuporteGeralAdmin();
                        // toca som só quando chega mensagem NOVA do cliente (não repete quando o próprio admin envia)
                        for(const chave in chatSuporte) {
                            const nova = (chatSuporte[chave]||[]).length > (chatSuporteAnterior[chave]||[]).length;
                            const ultima = (chatSuporte[chave]||[]).slice(-1)[0];
                            if(nova && ultima && ultima.de === 'cliente') { czkTocarSom('status'); break; }
                        }
                    }
                    atualizarBolinhaSuporte();
                    break;
                }
                case 'czk_chat_suporte_meta': {
                    chatSuporteMeta = value || {};
                    if(document.getElementById("modal-suporte-cliente")?.style.display === "flex") renderListaSuporteCliente();
                    if(adminLogado) renderSuporteGeralAdmin();
                    atualizarBolinhaSuporte();
                    break;
                }
                case 'czk_clientes': clientesCadastrados = value; break;
                case 'czk_entregadores': entregadores = value; renderizarEntregadoresAdmin(); break;
                case 'czk_mesas': mesas = value || []; renderMesasAdmin(); renderBalcaoAdmin(); if(garcomLogado) renderGarcomPainelMesas(); break;
                case 'czk_comandas': comandas = value || []; renderMesasAdmin(); renderBalcaoAdmin(); atualizarBadgeComandaMesaCliente(); if(garcomLogado) renderGarcomPainelMesas(); break;
                case 'czk_chamados_garcom': {
                    const anteriores = chamadosGarcom;
                    chamadosGarcom = value || {};
                    const chegouChamadoNovo = Object.keys(chamadosGarcom).some(n => anteriores[n]?.em !== chamadosGarcom[n]?.em);
                    if(garcomLogado) {
                        renderGarcomPainelMesas();
                        if(chegouChamadoNovo) czkTocarSom('chamado_garcom');
                    }
                    if(adminLogado && chegouChamadoNovo) {
                        Object.keys(chamadosGarcom).filter(n => anteriores[n]?.em !== chamadosGarcom[n]?.em).forEach(n => window.czkAviso?.('info', nomeMesa(n) + ' · chamando garçom', 'Atender a mesa', 'garcom-' + n + '-' + Date.now(), 8000));
                        if(!garcomLogado) czkTocarSom('chamado_garcom');
                    }
                    if(adminLogado && document.getElementById("admin-panel")?.style.display === "block") renderMesasAdmin();
                    // Se este próprio tablet é a mesa que chamou (ou deixou de chamar), sincroniza o
                    // estado visual do botão (ex: garçom verificou pelo painel dele, o botão dessa
                    // mesa para de piscar sozinho, sem precisar recarregar a página).
                    if(modoMesaAtivo && !modoGarcomAtivo && mesaAtual !== null) {
                        const btnChamarGarcom = document.getElementById("btn-chamar-garcom-mesa");
                        if(btnChamarGarcom) btnChamarGarcom.classList.toggle("czk-chamando", !!chamadosGarcom[mesaAtual]);
                    }
                    break;
                }
                case 'czk_garcons': garcons = value || []; renderizarGarconsAdmin(); break;
                case 'czk_cidades': cidadesDisponiveis = value; atualizarSelectCidades(); renderizarCidadesAdmin(); break;
                case 'czk_taxas': taxasEntrega = value; renderTaxasAdmin(); break;
                case 'czk_cupons': cupons = value; renderCuponsAdmin(); if(clienteAtual) verificarCupomPublicoDestaque(); break;
                case 'czk_ofertas_pessoais': ofertasPessoais = value || []; if(clienteAtual) verificarOfertaPessoalCliente(); break;
                case 'czk_cupom_envios': cupomEnviosClientes = value || []; if(clienteAtual) verificarCupomPublicoDestaque(); break;
                case 'czk_sorteios': sorteios = value || []; if(adminLogado) renderSorteiosAdmin(); if(clienteAtual) verificarSorteiosCliente(); break;
                case 'czk_config': configEmpresa = value; aplicarConfig(); break;
                case 'czk_logomarca': logomarca = value; aplicarLogomarcaAuth(); aplicarLogomarcaApp(); aplicarAlturaHeaderCliente(); break;
                case 'czk_licenca': licencaConfig = value && Object.keys(value).length ? czkMigrarPlanoAntigo(value) : { plano: "premium", liberacoesExtras: [] }; if(devLogado) preencherFormLicenca(); aplicarRestricoesPlano(); break;
                case 'czk_bg_config': bgConfig = value; aplicarFundo(); break;
                case 'czk_contador_pedidos': contadorPedidos = value || 0; break;
                case 'czk_promo_notif': if(value && typeof value === "object") promoNotifConfig = value; break;
                case 'czk_biscoito': biscoitoConfig = value; aplicarTamanhoBiscoitoCliente(); break;
                case 'czk_localizacoes_entregadores':
                    localizacoesEntregadores = value || {};
                    if(mapaEntregadoresLeaflet) atualizarMapaEntregadores();
                    break;
                case 'czk_chat_entregadores': {
                    const anterior = chatEntregadores;
                    chatEntregadores = value || {};
                    if(adminLogado && document.getElementById("admin-panel").style.display === "block") {
                        renderListaEntregadoresChatAdmin();
                        // toca som só se chegou mensagem NOVA vinda do entregador (não repete quando o próprio admin envia)
                        for(const login in chatEntregadores) {
                            const nova = (chatEntregadores[login]||[]).length > (anterior[login]||[]).length;
                            const ultima = (chatEntregadores[login]||[]).slice(-1)[0];
                            if(nova && ultima && ultima.de === 'entregador') { czkTocarSom('status'); break; }
                        }
                        if(entregadorSelecionadoChatAdmin) {
                            // se a conversa que chegou é a que o admin já está olhando, marca como lida na hora
                            if(document.getElementById("mapa-entregadores")?.classList.contains("active")) {
                                marcarEntregadorComoLidoAdmin(entregadorSelecionadoChatAdmin);
                            }
                            renderChatAdminConversa(entregadorSelecionadoChatAdmin);
                        }
                    }
                    if(entregadorLogado && document.getElementById("entregador-panel").style.display === "block") {
                        const nova = (chatEntregadores[entregadorLogado]||[]).length > (anterior[entregadorLogado]||[]).length;
                        const ultima = (chatEntregadores[entregadorLogado]||[]).slice(-1)[0];
                        if(nova && ultima && ultima.de === 'admin') czkTocarSom('status');
                        renderChatEntregadorConversa();
                    }
                    atualizarBolinhaEntregador();
                    break;
                }
            }
        }

        // =========================================================================
        //  PUSH NOTIFICATIONS (Web Push real — funciona com o app fechado)
        // =========================================================================
        // Chave pública VAPID (não é segredo, pode ficar no front-end).
        const CZK_VAPID_PUBLIC_KEY = "BIKKtZ2ST-ca1H9YcPXKhEKQziWm5tJaLF1-CbONn7s5F-1y445g6xIJthmeU4ixUdTy9dGC7k5RWsmc51QGSis";

        function czkUrlBase64ToUint8Array(base64String) {
            const padding = '='.repeat((4 - base64String.length % 4) % 4);
            const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
            const rawData = atob(base64);
            const outputArray = new Uint8Array(rawData.length);
            for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
            return outputArray;
        }

        // Pede permissão de notificação, registra o service worker e salva a "inscrição" no Supabase,
        // associada a um papel (cliente/admin/entregador) e um identificador (whats do cliente ou login do entregador).
        // =========================================================================
        //  ONESIGNAL — funciona tanto no navegador (Web Push) quanto dentro do
        //  app do Kodular (que usa o componente nativo OneSignal, via Android/FCM).
        // =========================================================================
        const CZK_ONESIGNAL_APP_ID = "7d70b405-2d90-483d-b729-b5fdabb19286";
        let czkOneSignalPronto = false;

        // Carrega o SDK do OneSignal (só faz sentido no navegador; dentro do Kodular
        // quem cuida da parte nativa é o componente OneSignal do próprio Kodular).
        (function czkCarregarOneSignalSDK() {
            const script = document.createElement('script');
            script.defer = true;
            script.src = "https://cdn.onesignal.com/sdks/OneSignalSDK.page.js";
            document.head.appendChild(script);
        })();

        window.OneSignalDeferred = window.OneSignalDeferred || [];
        OneSignalDeferred.push(async function(OneSignal) {
            await OneSignal.init({ appId: CZK_ONESIGNAL_APP_ID, allowLocalhostAsSecureOrigin: true });
            czkOneSignalPronto = true;
        });

        // Marca a "identidade" da pessoa (papel + identificador) tanto no OneSignal do navegador
        // quanto avisa o app do Kodular (se estiver rodando dentro dele), via ponte do WebViewer.
        async function czkConfigurarOneSignal(role, identificador) {
            // 1) Navegador (Web Push via OneSignal)
            try {
                if(window.OneSignal) {
                    await OneSignal.Notifications.requestPermission();
                    await OneSignal.User.addTag('role', role);
                    if(identificador) await OneSignal.User.addTag('identificador', String(identificador));
                }
            } catch(e) { console.warn('[OneSignal] erro no navegador:', e); }

            // 2) Ponte para o app do Kodular: manda um texto que o WebViewer1.WebViewStringChanged escuta.
            try {
                if(window.AppInventor && window.AppInventor.setWebViewString) {
                    window.AppInventor.setWebViewString(JSON.stringify({ tipo: 'onesignal_tag', role, identificador: identificador || null }));
                }
            } catch(e) { console.warn('[OneSignal] erro na ponte com o Kodular:', e); }
        }

        async function czkAtivarPush(role, identificador) {
            czkConfigurarOneSignal(role, identificador);
            try {
                if(!('serviceWorker' in navigator) || !('PushManager' in window)) {
                    console.warn('[Push] Este navegador não suporta notificações push.');
                    return;
                }
                const permissao = await Notification.requestPermission();
                if(permissao !== 'granted') return;

                const registration = await navigator.serviceWorker.register('/sw.js');
                await navigator.serviceWorker.ready;

                let subscription = await registration.pushManager.getSubscription();
                if(!subscription) {
                    subscription = await registration.pushManager.subscribe({
                        userVisibleOnly: true,
                        applicationServerKey: czkUrlBase64ToUint8Array(CZK_VAPID_PUBLIC_KEY)
                    });
                }

                await czkSupabase.from('czk_push_subscriptions').upsert({
                    endpoint: subscription.endpoint,
                    role: role,
                    identificador: identificador || null,
                    subscription: subscription.toJSON()
                }, { onConflict: 'endpoint' });
            } catch(e) {
                console.warn('[Push] Não foi possível ativar as notificações:', e);
            }
        }

        // Chama a Edge Function do Supabase, que envia o push de verdade (a chave privada VAPID
        // nunca fica no navegador, só no servidor da função).
        async function czkNotificarPush(role, identificador, titulo, corpo, dados) {
            try {
                await czkSupabase.functions.invoke('enviar-push', {
                    body: { role, identificador: identificador || null, titulo, corpo, dados: dados || {} }
                });
            } catch(e) {
                console.warn('[Push] Falha ao disparar notificação:', e);
            }
        }

        // =========================================================================
        //  MAPA DO ENDEREÇO DE ENTREGA (Google Maps, sem rastreio ao vivo)
        // =========================================================================
        function czkAbrirMapaEntrega(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido) return;
            const enderecoCompleto = `${pedido.endereco}, ${pedido.cidade}`;
            document.getElementById('mapa-entrega-iframe').src = `https://maps.google.com/maps?q=${encodeURIComponent(enderecoCompleto)}&z=15&output=embed`;
            document.getElementById('modal-mapa-entrega').style.display = 'flex';
        }

        function czkFecharMapaEntrega() {
            document.getElementById('modal-mapa-entrega').style.display = 'none';
        }

        // =========================================================================
        //  SOM DE NOTIFICAÇÃO (app aberto/em primeiro plano)
        // =========================================================================
        // Gerado por código (Web Audio), sem precisar de nenhum arquivo de áudio externo.
        // 'pedido' = som mais chamativo (novo pedido chegando); 'status' = som mais suave (atualização de status).
        let czkAvisoCfg = { off: {}, somOff: {}, mudo: false };
        try { Object.assign(czkAvisoCfg, JSON.parse(localStorage.getItem('czk_aviso_cfg')) || {}); } catch(e) {}
        function czkAvisoLigado(k) { return !czkAvisoCfg.off[k]; }
        function czkAvisoConfig(som) {
            czkKbOpcoesFechar();
            document.getElementById('kb-auto-modal')?.remove();
            const itens = som
                ? [['pedido','Novo pedido e cancelamento'],['status','Mensagens e atualizações'],['garcom_pronto','Pedido pronto (garçom)'],['chamado_garcom','Garçom chamado'],['atencao','Pedido em atenção'],['atrasado','Pedido atrasado']]
                : [['novo','Novo pedido (canto)'],['popNovo','Novo pedido (pop-up)'],['canc','Cancelamento (canto)'],['popCanc','Cancelamento (pop-up)'],['mesa','Mesa pronta'],['ent','Entrega finalizada'],['garcom','Garçom chamado'],['gpronto','Pedido pronto (tela do garçom)'],['aceite','Aceite automático'],['con','Conexão perdida e de volta'],['estoque','Estoque baixo']];
            const mapa = som ? czkAvisoCfg.somOff : czkAvisoCfg.off, titulo = som ? 'Config sons' : 'Config notificações';
            const m = document.createElement('div'); m.id = 'kb-auto-modal'; m.className = 'kb-modal';
            m.innerHTML = '<div class="kb-modal-c" role="dialog" aria-label="' + titulo + '" style="max-height:85vh;overflow:auto"><h3>' + titulo + '</h3>'
                + (som ? '<label><input type="checkbox" data-mudo' + (czkAvisoCfg.mudo ? '' : ' checked') + '> <b>Sons das notificações ativados</b></label>' : '')
                + itens.map(i => '<label><input type="checkbox" data-k="' + i[0] + '"' + (mapa[i[0]] ? '' : ' checked') + '> ' + i[1] + '</label>').join('')
                + '<button type="button" class="kb-modal-ok">Fechar</button></div>';
            document.body.appendChild(m);
            m.addEventListener('click', ev => { if(ev.target === m || ev.target.classList.contains('kb-modal-ok')) m.remove(); });
            m.addEventListener('change', ev => {
                const el = ev.target;
                if(el.dataset.k) mapa[el.dataset.k] = !el.checked; else czkAvisoCfg.mudo = !el.checked;
                try { localStorage.setItem('czk_aviso_cfg', JSON.stringify(czkAvisoCfg)); } catch(e) {}
            });
        }
        let czkEstoqueVistos = new Set();
        window.addEventListener('offline', () => window.czkAviso?.('warning', 'Conexão perdida', 'Verifique a internet', 'con-off-' + Date.now(), 8000));
        window.addEventListener('online', () => window.czkAviso?.('success', 'Conexão de volta', 'Internet restabelecida', 'con-on-' + Date.now(), 8000));

        let czkAudioCtx = null;
        document.addEventListener('click', function czkDesbloquearAudio() {
            if(!czkAudioCtx) czkAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if(czkAudioCtx.state === 'suspended') czkAudioCtx.resume();
            document.removeEventListener('click', czkDesbloquearAudio);
        }, { once: true });

        function czkTocarSom(tipo) {
            if(czkAvisoCfg.mudo || czkAvisoCfg.somOff[tipo]) return;
            try {
                if(!czkAudioCtx) czkAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
                if(czkAudioCtx.state === 'suspended') czkAudioCtx.resume();

                const agora = czkAudioCtx.currentTime;
                const notas = tipo === 'pedido' ? [880, 1108, 1318]
                    : tipo === 'atrasado' ? [523, 392, 523, 392]
                    : tipo === 'atencao' ? [740, 740]
                    : tipo === 'garcom_pronto' ? [988, 1319, 988, 1319]
                    : tipo === 'chamado_garcom' ? [1500, 950, 1500, 950, 1500, 950]
                    : [660, 880];

                notas.forEach((freq, i) => {
                    const osc = czkAudioCtx.createOscillator();
                    const gain = czkAudioCtx.createGain();
                    osc.type = 'sine';
                    osc.frequency.value = freq;
                    const inicio = agora + i * 0.14;
                    gain.gain.setValueAtTime(0.0001, inicio);
                    gain.gain.exponentialRampToValueAtTime(0.35, inicio + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.25);
                    osc.connect(gain).connect(czkAudioCtx.destination);
                    osc.start(inicio);
                    osc.stop(inicio + 0.3);
                });
            } catch(e) { console.warn('[Som] não foi possível tocar o som de notificação', e); }
        }

        // =========================================================================
        let clienteAtual = null;
        let carrinho = [];
        // Abas/categorias do cardápio: editável pelo admin (arrastar pra reordenar, criar/renomear/remover em "Gerenciar Cardápio")
        let categoriasCardapio = [
            { key:"promocao", label:"🔥 EXCLUSIVOS" },
            { key:"combinados", label:"COMBINADOS" },
            { key:"combos", label:"COMBOS" },
            { key:"hot", label:"HOT ROLLS" },
            { key:"bebidas", label:"BEBIDAS" },
            { key:"poke", label:"🥙 POKE" }
        ];
        let produtos = [
            { id:1, nome:"Combo Prime CZK", preco:189, categoria:"promocao", img:"https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=300&q=80", desc:"Salmão trufado + caviar" },
            { id:2, nome:"Nigiri Foie Gras", preco:48, categoria:"promocao", img:"https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=300&q=80", desc:"Atum selado com foie gras" },
            { id:3, nome:"Sunomono Premium", preco:29.9, categoria:"promocao", img:"https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=300&q=80", desc:"Pepino e gergelim" },
            { id:4, nome:"Combinado Omakase", preco:210, categoria:"combinados", img:"https://images.unsplash.com/photo-1583623025817-d180a2221d0a?w=300&q=80", desc:"24 peças selecionadas" },
            { id:5, nome:"Combo Galera VIP", preco:280, categoria:"combos", img:"https://images.unsplash.com/photo-1633478062482-790e3b5dd810?w=300&q=80", desc:"40 peças" },
            { id:6, nome:"Hot Philadelphia", preco:45, categoria:"hot", img:"https://images.unsplash.com/photo-1559410545-0bdcd187e0a6?w=300&q=80", desc:"Cream cheese trufado" },
            { id:7, nome:"Sake Premium", preco:120, categoria:"bebidas", img:"https://images.unsplash.com/photo-1608885898957-a599fb18de36?w=300&q=80", desc:"Garrafa 720ml" },
            { id:8, nome:"Pokemaki", preco:54.90, categoria:"poke", img:"https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80", desc:"Bowl recheado servido com ingredientes frescos.",
              tipos:[{label:"1 unidade", preco:54.90}, {label:"2 unidades (R$ 49,90 cada)", preco:99.80}],
              recheios:["Salmão cru","Salmão grelhado","Camarão","Kani"],
              acompanhamentos:[{emoji:"⚪",label:"Arroz"},{emoji:"🥟",label:"Cream cheese"},{emoji:"🥒",label:"Pepino"},{emoji:"🥭",label:"Manga"},{emoji:"🥗",label:"Sunomono"},{emoji:"🌽",label:"Milho frito"},{emoji:"🍠",label:"Batata doce frita"},{emoji:"🍅",label:"Tomate cereja"},{emoji:"🧅",label:"Cebola roxa"}] }
        ];
        let taxasEntrega = [];
        let cupons = [];
        let cupomAplicado = null;
        // Ofertas pessoais (frete grátis / brinde) enviadas pelo admin pra um cliente específico
        // via o botão "Oferecer" (clientes sumidos / clientes que mais pedem). Diferente dos
        // cupons gerais, essas são aplicadas automaticamente pro cliente certo, sem digitar código.
        let ofertasPessoais = [];
        // Registro de cupons gerais que o lojista mandou de propósito pra um cliente específico
        // (por nome ou WhatsApp), pela aba de Cupons. Controla o banner/popup pessoal desse cliente.
        let cupomEnviosClientes = [];
        let sorteios = [];
        // ===== Notificação Promocional (tela de login) =====
        let promoNotifConfig = {
            ativa: true,
            tipoNotif: "cartao", // 'cartao' (texto/emoji) ou 'video' (vídeo vertical em tela cheia)
            videoUrl: "", // link ou base64 do vídeo promocional (vertical, com som)
            emoji: "🎉",
            tipoEmoji: "emoji", // 'emoji' ou 'imagem'
            emojiImagem: "",
            emojiImagemTamanho: 64,
            titulo: "Promoção Imperdível!",
            mensagem: "Ex: Hoje é dia de Combo Salmão com 20% OFF! Peça já pelo app 🍣🔥",
            fonte: "Inter",
            corFonte: "#ffffff",
            corFundo: "#16233d",
            sombra: "media",
            tituloTamanho: 18,
            mensagemTamanho: 14,
            cardTamanho: 340
        };
        // Cópia dos valores padrão, usada para AUTO-RECUPERAÇÃO caso promoNotifConfig seja
        // corrompido (ex: por um evento remoto vazio) e vire undefined/null em algum momento.
        const PROMO_NOTIF_CONFIG_PADRAO = { ...promoNotifConfig };
        let promoNotifImagemTemp = ""; // guarda a imagem recém-escolhida até salvar
        let promoNotifTipoEmojiAtual = "emoji"; // controla qual campo (emoji/imagem) está visível no admin
        // ===== Biscoito da Sorte =====
        const FRASES_SORTE_PADRAO = [
            "A água mole na pedra dura, tanto bate até que fura.",
            "Quem planta bondade, colhe felicidade.",
            "O bambu se dobra com o vento, mas nunca se quebra.",
            "A montanha mais alta começa com um único passo.",
            "O silêncio também é uma resposta.",
            "Quem tem paciência, tem tudo o que precisa.",
            "A lua não briga com os cães que latem para ela.",
            "O rio que corre devagar chega longe.",
            "A verdadeira força mora na calma.",
            "Um coração grato encontra alegria em pequenas coisas.",
            "Quem cultiva o presente, colhe um bom futuro.",
            "A sabedoria chega para quem sabe escutar.",
            "O vento não pode ser preso, mas pode guiar as velas.",
            "Cada queda é um degrau para levantar mais forte.",
            "A flor de lótus nasce mais bela na lama.",
            "Aquele que aprende com os erros nunca perde de verdade.",
            "A gentileza é uma língua que todos compreendem.",
            "O tempo é o mestre que ensina sem falar.",
            "Quem respira fundo, pensa com clareza.",
            "A árvore forte cresce em raízes silenciosas.",
            "Onde há harmonia, há prosperidade.",
            "O sábio observa mais do que fala.",
            "A simplicidade é a mais alta forma de sofisticação.",
            "Um passo de cada vez leva a grandes conquistas.",
            "A serenidade é a maior das riquezas.",
            "Quem semeia paciência, colhe sabedoria.",
            "A chuva que cai hoje, nutre a flor de amanhã.",
            "O mar mais calmo esconde a maior profundidade.",
            "Aprenda com o bambu: flexível por fora, firme por dentro.",
            "O sucesso é a soma de pequenos esforços repetidos.",
            "A verdadeira vitória é vencer a si mesmo.",
            "Quem caminha devagar, mas sem parar, chega longe.",
            "A luz mais bela nasce depois da noite mais escura.",
            "O equilíbrio é a chave para toda a jornada.",
            "Um sorriso sincero abre qualquer porta.",
            "A gratidão transforma o pouco em suficiente.",
            "O respeito é a base de toda grande amizade.",
            "A calma é a resposta mais sábia para o caos.",
            "Quem observa a natureza, aprende a viver em paz.",
            "O presente é o único tempo que realmente possuímos.",
            "A confiança se constrói gota a gota, como o orvalho.",
            "Toda grande jornada começa com uma decisão simples.",
            "O coração leve enxerga longe.",
            "A humildade é o solo onde crescem os grandes mestres.",
            "Cada amanhecer traz uma nova chance de recomeçar.",
            "A perseverança transforma pedras em caminhos.",
            "O silêncio da montanha ensina mais que mil palavras.",
            "Quem cuida dos detalhes, constrói grandes obras.",
            "A felicidade mora nas coisas simples do dia a dia.",
            "O espírito tranquilo encontra soluções onde outros veem problemas."
        ];
        let biscoitoConfig = {
            ativo: true,
            tamanho: 200,
            frases: FRASES_SORTE_PADRAO.slice(),
            cupomSorteio: ""
        };
        let biscoitoJaExibidoNestaSessao = false;
        let configEmpresa = { nome:"CZK MAKI", whatsapp:"5547999999999", instagram:"", cnpj:"12.345.678/0001-99", endereco:"Av. Atlântica, 1500 - Centro, BC", pix:"contato@czkmaki.com", lat:-26.984715, lng:-48.627732, aberta:true, taxaPlataforma:0, incideSobreFrete:false, tempoEntregaMin:30, tempoEntregaMax:50, pinCozinha:"1234", pinQuiosque:"0000", tempoPreparoCozinha:20, alertaAntecedenciaMin:10, tempoPreparoPorCategoria:{}, taxaMaquininha:3.00 };
        let logomarca = { texto: "CZK MAKI", estilo: "tracking-tighter", imagemBase64: null, subtitulo: "", tipo: "image", tamanho: 100 };
        let historicoPedidos = [];
        let contadorPedidos = 0; // contador sequencial usado para gerar o número do pedido (#0000, #0001, ...)
        let cidadesDisponiveis = ["Penha", "Piçarras", "Navegantes"];
        let entregadores = [];
        // ===== Mesas (dine-in) e Comandas =====
        let mesas = []; // [{ id, numero, nome }]
        let comandas = []; // [{ id, mesa, status: 'aberta'|'fechada', pedidosIds:[...], total, abertaEm, fechadaEm }]
        // Controla quais comandas estão com o painel "Servir itens" aberto no balcão (pro dono
        // que trabalha sozinho, sem garçom, atender as mesas direto do balcão/tablet).
        let balcaoItensExpandidos = {};
        // Mesmo controle de "expandido/recolhido", só que pra tela "Em andamento" (por pedido,
        // não por comanda inteira como no Balcão — aqui cada card já é um pedido individual).
        let andamentoItensExpandidos = {};
        let modoMesaAtivo = false; // true quando o cardápio foi aberto via QR Code de uma mesa (?mesa=NUMERO) OU pelo painel do garçom
        let mesaAtual = null; // número/id da mesa em modo mesa (string)
        let garcons = []; // [{ id, login, senha, nome }]
        let garcomLogado = null; // { login, nome } do garçom autenticado no painel
        let modoGarcomAtivo = false; // true quando é o GARÇOM lançando o pedido em nome da mesa (não o cliente pelo tablet fixo)
        let modoMesaVolante = false; // true quando o tablet é COMPARTILHADO entre várias mesas (não fica fixo numa só) — a mesa só é identificada na hora de enviar o pedido, escaneando o QR Code impresso nela
        // Chamado de garçom: mesa aperta o botão ao lado da logo, o garçom é notificado (push) e
        // a mesa fica piscando (sirene) na grade dele até alguém verificar/atender.
        let chamadosGarcom = {}; // { [numeroMesa]: { em: timestamp } }
        let chamandoGarcomEmAndamento = false; // trava simples pra evitar clique duplo/spam
        let adminLogado = false;
        let entregadorLogado = null;
        let cozinhaLogada = false; // painel da cozinha é um monitor compartilhado, não precisa de identidade individual
        let cozinhaRelogioInterval = null;
        let cozinhaTickInterval = null; // roda a cada 1s pra "tickar" os cronômetros de contagem regressiva de cada pedido
        let devLogado = false;
        // ===== Licença / Plano contratado (Standard / Premium — o antigo Platinum foi unificado ao Premium) =====
        let licencaConfig = { plano: "premium", liberacoesExtras: [] };
        // Lojas que tinham o plano "platinum" salvo de antes da unificação passam a ser
        // tratadas como "premium" automaticamente (premium já incluía tudo que o platinum
        // tinha, então ninguém perde acesso a nada com essa migração).
        function czkMigrarPlanoAntigo(licenca) {
            if(licenca && licenca.plano === 'platinum') licenca.plano = 'premium';
            return licenca;
        }
        // Lista de recursos que podem ser liberados manualmente fora do plano padrão,
        // e a partir de qual plano cada recurso já vem liberado automaticamente.
        // "grupo" é só pra organizar visualmente a sub-aba Licença (dentro de Dev).
        // OBS: os ids abaixo, quando batem com um data-tabid do menu "Configurações"
        // do admin, controlam diretamente aquela aba (veja czkRecursoIdDaAba/CZK_TAB_RECURSO_MAP).
        const CZK_RECURSOS_EXTRAS = [
            // Módulos principais (botões da Área Restrita)
            { id: "modulo_mesas", label: "Módulo Mesas (tablet fixo na mesa)", grupo: "Módulos principais", planosPadrao: ["premium"] },
            { id: "modulo_garcom", label: "Módulo Garçom", grupo: "Módulos principais", planosPadrao: ["premium"] },
            { id: "modulo_cozinha", label: "Módulo Cozinha (KDS)", grupo: "Módulos principais", planosPadrao: ["premium"] },
            { id: "modulo_entregador", label: "Módulo Entregador", grupo: "Módulos principais", planosPadrao: ["standard", "premium"] },
            // Entrega e Logística
            { id: "controle-entrega", label: "Controle Entrega", grupo: "Entrega e Logística", planosPadrao: ["standard", "premium"] },
            { id: "mapa_ao_vivo", label: "Mapa e Chat (rastreio do entregador)", grupo: "Entrega e Logística", planosPadrao: ["premium"] },
            { id: "entregadores", label: "Gerenciar Entregadores", grupo: "Entrega e Logística", planosPadrao: ["standard", "premium"] },
            { id: "taxas-regioes", label: "Taxas por Região", grupo: "Entrega e Logística", planosPadrao: ["standard", "premium"] },
            { id: "rota-otimizada", label: "Rota Otimizada (painel do entregador)", grupo: "Entrega e Logística", planosPadrao: ["premium"] },
            // Mesas e Comandas
            { id: "mesas-config", label: "Config. de Mesas", grupo: "Mesas e Comandas", planosPadrao: ["premium"] },
            { id: "garcons-config", label: "Config. de Garçons", grupo: "Mesas e Comandas", planosPadrao: ["premium"] },
            // Identidade da Loja
            { id: "config-empresa", label: "Empresa", grupo: "Identidade da Loja", planosPadrao: ["standard", "premium"] },
            { id: "logo-config", label: "Logomarca", grupo: "Identidade da Loja", planosPadrao: ["standard", "premium"] },
            { id: "background-config", label: "Personalizar Fundo", grupo: "Identidade da Loja", planosPadrao: ["premium"] },
            { id: "aparencia-config", label: "Aparência", grupo: "Identidade da Loja", planosPadrao: ["premium"] },
            { id: "customizacao-config", label: "Customização", grupo: "Identidade da Loja", planosPadrao: ["premium"] },
            { id: "cor-painel-config", label: "Alterar Cor Painel", grupo: "Identidade da Loja", planosPadrao: ["premium"] },
            // Cardápio e Marketing
            { id: "cardapio-crud", label: "Cardápio", grupo: "Cardápio e Marketing", planosPadrao: ["standard", "premium"] },
            { id: "estoque-admin", label: "Estoque", grupo: "Cardápio e Marketing", planosPadrao: ["premium"] },
            { id: "promocional-config", label: "Promocional", grupo: "Cardápio e Marketing", planosPadrao: ["premium"] },
            { id: "cupons-admin", label: "Cupons", grupo: "Cardápio e Marketing", planosPadrao: ["premium"] },
            { id: "sorteios", label: "Sorteios", grupo: "Cardápio e Marketing", planosPadrao: ["premium"] },
            // Financeiro e Relatórios
            { id: "pedidos-list", label: "Histórico", grupo: "Financeiro e Relatórios", planosPadrao: ["standard", "premium"] },
            { id: "financas-admin", label: "Finanças", grupo: "Financeiro e Relatórios", planosPadrao: ["premium"] },
            { id: "relatorio-mesas-admin", label: "Comandas", grupo: "Financeiro e Relatórios", planosPadrao: ["premium"] },
            { id: "relatorios-admin", label: "Relatórios", grupo: "Financeiro e Relatórios", planosPadrao: ["premium"] },
            // Sistema
            { id: "impressora-config", label: "Impressora", grupo: "Sistema", planosPadrao: ["standard", "premium"] }
        ];
        // Faz a ponte entre o "data-tabid" de um botão do menu Configurações e o id do
        // recurso em CZK_RECURSOS_EXTRAS, pros poucos casos em que o nome não é idêntico.
        const CZK_TAB_RECURSO_MAP = { "mapa-entregadores": "mapa_ao_vivo", "sorteios-admin": "sorteios" };
        function czkRecursoIdDaAba(tabId) { return CZK_TAB_RECURSO_MAP[tabId] || tabId; }
        // Botões de entrada (Área Restrita) de cada módulo principal, e o recurso que cada um exige.
        const CZK_MODULOS_ACESSO = [
            { btnId: "btn-acesso-mesas", recursoId: "modulo_mesas" },
            { btnId: "btn-acesso-garcom", recursoId: "modulo_garcom" },
            { btnId: "btn-acesso-cozinha", recursoId: "modulo_cozinha" },
            { btnId: "btn-acesso-entregador", recursoId: "modulo_entregador" }
        ];
        // ===== Log de erros automático (aba Dev) =====
        let errosDevCache = [];
        let filtroDataControle = null;
        let filtroDataUnica = null;
        let buscaHistoricoTexto = "";
        let bairrosPorCidade = {};
        let clientesCadastrados = [];

        // ===== Mapa e Chat com Entregadores =====
        let localizacoesEntregadores = {}; // { login: { lat, lng, atualizadoEm } }
        let chatEntregadores = {}; // { login: [ { de:'admin'|'entregador', texto, hora, lidoAdmin, lidoEntregador } ] }
        let watchIdLocalizacao = null;       // id do navigator.geolocation.watchPosition ativo (lado entregador)
        let ultimoEnvioLocalizacao = 0;      // throttle: evita salvar a cada poucos metros
        let mapaEntregadoresLeaflet = null;  // instância do mapa Leaflet (lado admin)
        let marcadorLojaMapa = null;
        let marcadoresEntregadoresMapa = {}; // { login: marker }
        let entregadorSelecionadoChatAdmin = null;
        let mapaRotaEntregadorLeaflet = null; // instância do mapa Leaflet da aba "Rotas feitas pelo entregador"
        let camadaRotaEntregador = null;      // L.layerGroup com marcadores/linha da rota exibida
        
        // ===== BRIDGE NATIVA: Localização do Kodular (LocationSensor) =====
        let ultimaLocalizacaoNativa = null;  // { lat, lng, timestamp, confiavel } - vem do Kodular via RunJavaScript

        // ===== Cache do GPS do WebView (navigator.geolocation) =====
        // Alimentado continuamente pelo watchPosition do rastreamento (iniciarRastreamentoLocalizacao).
        // Guarda também a "accuracy" (precisão em metros) retornada pelo navegador, pois é isso que
        // permite detectar e IGNORAR localizações "de rede" (torre de celular/Wi-Fi) que podem vir
        // a centenas/milhares de km de distância da posição real — a causa mais comum de rotas
        // abrindo com origem "aleatória"/muito distante.
        let ultimaFixWebView = null; // { lat, lng, accuracy, timestamp }
        const PRECISAO_MAXIMA_CONFIAVEL_M = 300; // acima disso, tratamos como impreciso (rede, não GPS)

        // O LocationSensor do Kodular (ver receberLocalizacaoNativa abaixo) não expõe uma
        // propriedade de precisão/accuracy — só lat/lng. Então, pra pegar o mesmo tipo de fix
        // "de rede" que pode vir a centenas/milhares de km de distância, a única forma de
        // detectar é checar se o salto de posição é FISICAMENTE PLAUSÍVEL: se a velocidade
        // implícita entre a última posição confiável e essa nova ultrapassa o que um motoboy
        // conseguiria fazer, é sinal de teleporte (fix quebrado), não de deslocamento real.
        let ultimoFixConfiavel = null; // { lat, lng, timestamp } - última posição (nativa ou webview) considerada boa
        const VELOCIDADE_MAX_PLAUSIVEL_KMH = 180; // motoboy/carro em rodovia; acima disso, é fix quebrado

        function distanciaKm(lat1, lng1, lat2, lng2) {
            const R = 6371;
            const dLat = (lat2 - lat1) * Math.PI / 180;
            const dLng = (lng2 - lng1) * Math.PI / 180;
            const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
            return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        }

        // Retorna true se o salto até (lat,lng) em relação ao último fix confiável for plausível
        // (ou se não houver fix anterior pra comparar - nesse caso, aceita e deixa essa virar a base).
        function fixEhPlausivel(lat, lng, timestamp) {
            if (!ultimoFixConfiavel) return true;
            const horas = (timestamp - ultimoFixConfiavel.timestamp) / 3600000;
            if (horas <= 0) return true; // relógio/ordem estranha, não bloqueia por causa disso
            const km = distanciaKm(ultimoFixConfiavel.lat, ultimoFixConfiavel.lng, lat, lng);
            const velocidadeKmh = km / horas;
            return velocidadeKmh <= VELOCIDADE_MAX_PLAUSIVEL_KMH;
        }

        function receberLocalizacaoNativa(latitude, longitude, altitude, speed, provider) {
            const agora = Date.now();
            const confiavel = fixEhPlausivel(latitude, longitude, agora);
            ultimaLocalizacaoNativa = {
                lat: latitude,
                lng: longitude,
                altitude: altitude,
                speed: speed,
                provider: provider,
                timestamp: agora,
                confiavel: confiavel
            };
            if (confiavel) {
                ultimoFixConfiavel = { lat: latitude, lng: longitude, timestamp: agora };
            } else {
                console.warn(`[GPS NATIVO] Fix descartado por implausível (salto físico impossível):`, latitude, longitude);
            }
            console.log("[GPS NATIVO] Localização recebida do Kodular:", ultimaLocalizacaoNativa);
            // Também salva no Supabase (chave czk_localizacoes_entregadores), pra alimentar
            // o mapa em tempo real do admin — antes só era usada pra rota otimizada.
            salvarLocalizacaoEntregador(latitude, longitude);
        }
        let cacheGeocodeEnderecos = {};       // { "endereço, cidade": {lat,lng} } — evita geocodificar de novo
        let historicoRotasEntregadores = {};  // { "login_dd-mm-yyyy": [ {lat,lng,ts}, ... ] } — trilha real de GPS

        // =========================================================================
        //  FUNÇÕES AUXILIARES
        // =========================================================================
        function formatarDataHora(timestamp) { if(!timestamp) return '—'; const d = new Date(timestamp); return d.toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }); }
        function obterDataAtualFormatada() { const hoje = new Date(); return `${hoje.getDate().toString().padStart(2,'0')}/${(hoje.getMonth()+1).toString().padStart(2,'0')}/${hoje.getFullYear()}`; }
        function getClienteId() { return clienteAtual ? clienteAtual.whats : null; }
        function getPedidosDoCliente() { const id = getClienteId(); return id ? historicoPedidos.filter(p => p.clienteId === id) : []; }

        // =========================================================================
        //  GERENCIAMENTO DE CLIENTES
        // =========================================================================
        function carregarClientesCadastrados() {
            const saved = czkGet("czk_clientes");
            clientesCadastrados = Array.isArray(saved) ? saved : [];
        }
        function salvarClientesCadastrados() {
            czkSave("czk_clientes", clientesCadastrados);
        }

        // =========================================================================
        //  SESSÃO LEMBRADA (login persistente)
        // =========================================================================
        // Camada nova e isolada: só guarda um "bilhete" simples no localStorage
        // dizendo quem está logado (cliente, proprietário, garçom ou entregador).
        // Não muda nenhuma verificação de senha existente — só evita pedir login
        // de novo quando a aba é recarregada (ex: celular descarregou o app da
        // memória ao minimizar). Só é apagada quando a pessoa clica em "Sair"
        // de verdade em algum dos painéis.
        const CZK_SESSAO_CHAVE = "czk_sessao_salva";
        function czkSalvarSessao(tipo, dados) {
            try { localStorage.setItem(CZK_SESSAO_CHAVE, JSON.stringify({ tipo: tipo, dados: dados || {}, ts: Date.now() })); } catch(e) {}
        }
        function czkLimparSessao() {
            try { localStorage.removeItem(CZK_SESSAO_CHAVE); } catch(e) {}
        }
        function czkLerSessaoSalva() {
            try {
                const bruto = localStorage.getItem(CZK_SESSAO_CHAVE);
                return bruto ? JSON.parse(bruto) : null;
            } catch(e) { return null; }
        }

        // =========================================================================
        //  LOGIN
        // =========================================================================
        function validarLogin(e) {
            e.preventDefault();
            const usuario = document.getElementById("login-usuario").value.trim();
            const senha = document.getElementById("login-senha").value.trim();

            if(usuario === "acesso" && senha === "123456") {
                czkEntrarComoAdmin();
                czkSalvarSessao('admin', {});
                document.getElementById("login-usuario").value = "";
                document.getElementById("login-senha").value = "";
                return;
            }

            const cliente = clientesCadastrados.find(c => c.login === usuario && c.senha === senha);
            if(cliente) {
                czkEntrarComoCliente(cliente);
                czkSalvarSessao('cliente', { login: cliente.login, senha: cliente.senha });
                document.getElementById("login-usuario").value = "";
                document.getElementById("login-senha").value = "";
                return;
            }
            czkAlert("Login ou senha incorretos. Tente: acesso / 123456 (admin) ou use suas credenciais de cliente.");
        }

        // Ativa o painel do proprietário. Extraído do validarLogin acima pra poder ser
        // chamado tanto no login manual quanto na restauração automática de sessão salva.
        function czkEntrarComoAdmin() {
            document.getElementById("screen-login").style.display = "none";
            document.getElementById("screen-auth").style.display = "none";
            document.getElementById("modal-proprietario").style.display = "none";
            document.getElementById("admin-panel").style.display = "block";
            adminLogado = true;
            renderPedidosAtivos();
            renderControleEntregas();
            czkAtivarPush('admin', null);
            atualizarBolinhaSuporte();
            atualizarBolinhaEntregador();
        }

        // Ativa a tela do cliente a partir de um registro de "clientesCadastrados".
        // Extraído do validarLogin acima pra poder ser chamado tanto no login manual
        // quanto na restauração automática de sessão salva.
        function czkEntrarComoCliente(cliente) {
            clienteAtual = {
                nome: cliente.nome,
                whats: cliente.whats,
                enderecos: cliente.enderecos || [],
                login: cliente.login,
                senha: cliente.senha
            };
            if(clienteAtual.enderecos.length === 0) {
                if(cliente.rua && cliente.bairro && cliente.cidade) {
                    clienteAtual.enderecos.push({
                        id: Date.now(),
                        rua: cliente.rua,
                        numero: cliente.numero || '',
                        bairro: cliente.bairro,
                        cidade: cliente.cidade,
                        complemento: cliente.complemento || '',
                        apelido: 'Principal',
                        principal: true
                    });
                }
            }
            if(!clienteAtual.enderecos.some(e => e.principal)) {
                if(clienteAtual.enderecos.length > 0) {
                    clienteAtual.enderecos[0].principal = true;
                }
            }
            document.getElementById("screen-login").style.display = "none";
            document.getElementById("screen-auth").style.display = "none";
            document.getElementById("app-cliente").style.display = "block";
            czkAtualizarSaudacaoHeader(clienteAtual.nome);
            atualizarSelectEnderecos();
            czkAtivarPush('cliente', clienteAtual.whats);
            iniciarBiscoitoCliente();
            verificarOfertaPessoalCliente();
            verificarCupomPublicoDestaque();
            verificarSorteiosCliente();
        }

        // Tenta restaurar uma sessão de cliente ou proprietário salva neste aparelho.
        // Só age se ninguém já estiver logado e não estivermos em modo mesa/QR (que é
        // um fluxo à parte, sem login de cliente). Chamada durante o carregamento,
        // depois que "clientesCadastrados" já foi lido.
        function czkRestaurarSessaoClienteAdmin() {
            if(modoMesaAtivo || clienteAtual || adminLogado) return;
            const sessao = czkLerSessaoSalva();
            if(!sessao) return;
            if(sessao.tipo === 'admin') {
                czkEntrarComoAdmin();
            } else if(sessao.tipo === 'cliente' && sessao.dados) {
                const cliente = clientesCadastrados.find(c => c.login === sessao.dados.login && c.senha === sessao.dados.senha);
                if(cliente) czkEntrarComoCliente(cliente);
                else czkLimparSessao(); // credenciais salvas não existem mais (ex: cadastro removido) — descarta o bilhete
            }
        }

        function pularLogin() {
            document.getElementById("screen-login").style.display = "none";
            document.getElementById("screen-auth").style.display = "flex";
            setTimeout(inicializarAutocompleteCadastro, 500);
        }

        function voltarLogin() {
            document.getElementById("screen-auth").style.display = "none";
            document.getElementById("screen-login").style.display = "flex";
            document.getElementById("form-cliente").reset();
            atualizarBairros();
        }

        // "Bem vindo," em cima e o primeiro nome do cliente embaixo (ver CSS de
        // #cliente-nome-header). Monta via createElement/textContent (não innerHTML)
        // pra não correr risco nenhum com nomes contendo caracteres especiais.
        function czkAtualizarSaudacaoHeader(nomeCompleto) {
            const el = document.getElementById("cliente-nome-header");
            if (!el) return;
            const primeiroNome = (nomeCompleto || "").trim().split(" ")[0];
            el.innerHTML = "";
            const linha1 = document.createElement("span");
            linha1.className = "cliente-nome-header-saudacao";
            linha1.textContent = "Bem vindo,";
            const linha2 = document.createElement("span");
            linha2.className = "cliente-nome-header-nome";
            linha2.textContent = primeiroNome;
            el.appendChild(linha1);
            el.appendChild(linha2);
        }

        // =========================================================================
        //  FORMATAÇÃO DO WHATSAPP - CORREÇÃO 1
        // =========================================================================
        function formatarWhatsApp(input) {
            let valor = input.value.replace(/\D/g, '');
            
            if (valor.length > 11) valor = valor.slice(0, 11);
            
            if (valor.length > 0) {
                if (valor.length <= 2) {
                    input.value = `(${valor}`;
                } else if (valor.length <= 6) {
                    input.value = `(${valor.slice(0,2)}) ${valor.slice(2)}`;
                } else if (valor.length <= 10) {
                    input.value = `(${valor.slice(0,2)}) ${valor.slice(2,6)}-${valor.slice(6)}`;
                } else {
                    input.value = `(${valor.slice(0,2)}) ${valor.slice(2,7)}-${valor.slice(7)}`;
                }
            } else {
                input.value = '';
            }
        }

        function validarWhatsApp(whats) {
            const numeros = whats.replace(/\D/g, '');
            // Deve ter 11 dígitos: 2 do DDD + 9 do número (com o 9 na frente)
            return numeros.length === 11 && numeros[2] === '9';
        }

        // =========================================================================
        //  AUTOCOMPLETE DE ENDEREÇOS - Photon / OpenStreetMap (gratuito, sem API key)
        // =========================================================================
        // Cria uma caixa de sugestões abaixo do input, buscando no Photon (komoot),
        // que usa dados do OpenStreetMap. Sem necessidade de chave de API.
        function criarAutocompleteEndereco(inputId, onSelecionar) {
            const input = document.getElementById(inputId);
            if (!input) return;
            if (input.dataset.autocompleteAtivo) return; // evita recriar a cada chamada
            input.dataset.autocompleteAtivo = '1';
            input.setAttribute('autocomplete', 'off');

            const parent = input.parentElement;
            if (parent && getComputedStyle(parent).position === 'static') {
                parent.style.position = 'relative';
            }

            const lista = document.createElement('div');
            lista.className = 'autocomplete-lista-osm';
            lista.style.cssText = 'position:absolute; z-index:60; left:0; right:0; top:100%; background:#2b2b33; border:1px solid rgba(255,255,255,0.18); border-radius:0 0 10px 10px; max-height:220px; overflow-y:auto; display:none; box-shadow:0 10px 20px rgba(0,0,0,0.4);';
            parent.appendChild(lista);

            let timeoutBusca = null;
            let controllerAtual = null;
            let featuresAtuais = [];

            input.addEventListener('input', function() {
                const termo = input.value.trim();
                clearTimeout(timeoutBusca);
                if (termo.length < 4) {
                    lista.style.display = 'none';
                    lista.innerHTML = '';
                    return;
                }
                timeoutBusca = setTimeout(() => buscarSugestoes(termo), 350);
            });

            document.addEventListener('click', function(e) {
                if (e.target !== input && !lista.contains(e.target)) {
                    lista.style.display = 'none';
                }
            });

            async function buscarSugestoes(termo) {
                try {
                    if (controllerAtual) controllerAtual.abort();
                    controllerAtual = new AbortController();
                    // Busca com viés de localização em Balneário Camboriú/SC, mas sem travar em outras cidades
                    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(termo)}&limit=6&lang=pt&lat=-26.9847&lon=-48.6277&location_bias_scale=0.4`;
                    const resp = await fetch(url, { signal: controllerAtual.signal });
                    const data = await resp.json();
                    featuresAtuais = (data.features || []).filter(f => {
                        const cc = (f.properties.countrycode || '').toUpperCase();
                        return !cc || cc === 'BR';
                    });
                    if (featuresAtuais.length === 0) {
                        lista.style.display = 'none';
                        lista.innerHTML = '';
                        return;
                    }
                    lista.innerHTML = featuresAtuais.map((f, i) => {
                        const p = f.properties;
                        const partes = [p.name, p.street, p.housenumber, p.district, p.city, p.state].filter(Boolean);
                        const texto = [...new Set(partes)].join(', ');
                        return `<div class="autocomplete-item-osm" data-idx="${i}" style="padding:10px 12px; cursor:pointer; font-size:13px; color:#fff; border-bottom:1px solid rgba(255,255,255,0.08);"><i class="ph ph-map-pin text-blue-400" style="margin-right:6px;"></i>${texto}</div>`;
                    }).join('');
                    lista.style.display = 'block';

                    lista.querySelectorAll('.autocomplete-item-osm').forEach(item => {
                        item.addEventListener('mouseenter', () => item.style.background = 'rgba(255,255,255,0.08)');
                        item.addEventListener('mouseleave', () => item.style.background = 'transparent');
                        item.addEventListener('click', () => {
                            const idx = parseInt(item.dataset.idx, 10);
                            const p = featuresAtuais[idx].properties;
                            onSelecionar({
                                rua: p.street || p.name || '',
                                numero: p.housenumber || '',
                                bairro: p.district || p.suburb || p.neighbourhood || '',
                                cidade: p.city || p.county || ''
                            });
                            lista.style.display = 'none';
                            lista.innerHTML = '';
                        });
                    });
                } catch (err) {
                    if (err.name !== 'AbortError') console.error('Erro no autocomplete de endereço:', err);
                }
            }
        }

        function inicializarAutocompleteCadastro() {
            criarAutocompleteEndereco('cliente-rua', function(dados) {
                if (dados.rua) document.getElementById('cliente-rua').value = dados.rua;
                if (dados.numero) document.getElementById('cliente-numero').value = dados.numero;

                if (dados.bairro) {
                    const bairroSelect = document.getElementById('cliente-bairro');
                    const options = bairroSelect.options;
                    let encontrado = false;
                    for (let i = 0; i < options.length; i++) {
                        if (options[i].value.toLowerCase().includes(dados.bairro.toLowerCase()) ||
                            dados.bairro.toLowerCase().includes(options[i].value.toLowerCase())) {
                            bairroSelect.value = options[i].value;
                            encontrado = true;
                            break;
                        }
                    }
                    if (!encontrado) {
                        const sugestoes = document.getElementById('sugestoes-endereco');
                        if (sugestoes) {
                            sugestoes.innerHTML = `<span class="text-yellow-400">⚠️</span> Bairro sugerido: <strong>${dados.bairro}</strong> (selecione manualmente)`;
                            sugestoes.classList.remove('hidden');
                            setTimeout(() => sugestoes.classList.add('hidden'), 5000);
                        }
                    }
                }

                if (dados.cidade) {
                    const cidadeSelect = document.getElementById('cliente-cidade');
                    const options = cidadeSelect.options;
                    for (let i = 0; i < options.length; i++) {
                        if (options[i].value.toLowerCase() === dados.cidade.toLowerCase() ||
                            options[i].value.toLowerCase().includes(dados.cidade.toLowerCase()) ||
                            dados.cidade.toLowerCase().includes(options[i].value.toLowerCase())) {
                            cidadeSelect.value = options[i].value;
                            atualizarBairros();
                            break;
                        }
                    }
                }
            });
        }

        function inicializarAutocompleteModal() {
            criarAutocompleteEndereco('endereco-rua', function(dados) {
                if (dados.rua) document.getElementById('endereco-rua').value = dados.rua;
                if (dados.numero) document.getElementById('endereco-numero').value = dados.numero;

                if (dados.bairro) {
                    const bairroSelect = document.getElementById('endereco-bairro');
                    const options = bairroSelect.options;
                    for (let i = 0; i < options.length; i++) {
                        if (options[i].value.toLowerCase().includes(dados.bairro.toLowerCase()) ||
                            dados.bairro.toLowerCase().includes(options[i].value.toLowerCase())) {
                            bairroSelect.value = options[i].value;
                            break;
                        }
                    }
                }

                if (dados.cidade) {
                    const cidadeSelect = document.getElementById('endereco-cidade');
                    const options = cidadeSelect.options;
                    for (let i = 0; i < options.length; i++) {
                        if (options[i].value.toLowerCase() === dados.cidade.toLowerCase() ||
                            options[i].value.toLowerCase().includes(dados.cidade.toLowerCase()) ||
                            dados.cidade.toLowerCase().includes(options[i].value.toLowerCase())) {
                            cidadeSelect.value = options[i].value;
                            atualizarBairrosEndereco();
                            break;
                        }
                    }
                }
            });
        }

        // =========================================================================
        //  CADASTRO DE CLIENTE - COM VALIDAÇÃO DE WHATSAPP
        // =========================================================================
        // Validação simples de e-mail pro campo "Login" do cadastro de cliente:
        // exige um @ e que o endereço contenha (ou termine com) ".com" logo depois dele.
        function validarEmailCliente(email) {
            if(!email) return false;
            return /^[^\s@]+@[^\s@]+\.com([.\-a-z]*)?$/i.test(email.trim());
        }

        function salvarCadastro(e) {
            e.preventDefault();
            
            const whats = document.getElementById("cliente-whats").value.trim();
            const nomeCliente = document.getElementById("cliente-nome").value.trim();
            if (!nomeCliente) {
                czkAlert("⚠️ Preencha o Nome Completo.");
                document.getElementById("cliente-nome").focus();
                return;
            }
            if (!validarWhatsApp(whats)) {
                czkAlert("⚠️ WhatsApp inválido!\n\nFormato correto: (DD) 9XXXX-XXXX\nExemplo: (47) 99640-6776\n\nO número deve ter DDD + 9 dígitos.");
                document.getElementById("cliente-whats").focus();
                return;
            }
            
            const rua = document.getElementById("cliente-rua").value.trim();
            const numero = document.getElementById("cliente-numero").value.trim();
            const bairro = document.getElementById("cliente-bairro").value.trim();
            const complemento = document.getElementById("cliente-complemento").value.trim();
            const cidade = document.getElementById("cliente-cidade").value.trim();
            const login = document.getElementById("cliente-login").value.trim();
            const senha = document.getElementById("cliente-senha").value.trim();

            if(!cidade) return czkAlert("Selecione a cidade.");
            if(!login || !senha) return czkAlert("Preencha login e senha.");
            if(!validarEmailCliente(login)) {
                czkAlert("⚠️ Digite um e-mail válido no campo Login.\n\nEle precisa ter um @ e terminar com .com (ex: nome@exemplo.com).");
                document.getElementById("cliente-login").focus();
                return;
            }

            if(clientesCadastrados.some(c => c.login === login)) {
                czkAlert("Este login já está em uso. Escolha outro.");
                return;
            }

            const novoCliente = {
                login: login,
                senha: senha,
                nome: nomeCliente,
                whats: whats,
                enderecos: [{
                    id: Date.now(),
                    rua: rua,
                    numero: numero,
                    bairro: bairro,
                    cidade: cidade,
                    complemento: complemento,
                    apelido: 'Principal',
                    principal: true
                }],
                rua: rua,
                numero: numero,
                bairro: bairro,
                cidade: cidade,
                complemento: complemento
            };

            clientesCadastrados.push(novoCliente);
            salvarClientesCadastrados();
            inscreverClienteNosSorteiosAbertos(novoCliente);

            clienteAtual = {
                nome: novoCliente.nome,
                whats: novoCliente.whats,
                enderecos: novoCliente.enderecos,
                login: novoCliente.login,
                senha: novoCliente.senha
            };

            document.getElementById("screen-auth").style.display = "none";
            document.getElementById("app-cliente").style.display = "block";
            czkAtualizarSaudacaoHeader(clienteAtual.nome);
            document.getElementById("form-cliente").reset();
            atualizarBairros();
            atualizarSelectEnderecos();
            czkAtivarPush('cliente', clienteAtual.whats);
            iniciarBiscoitoCliente();
            verificarOfertaPessoalCliente();
            verificarCupomPublicoDestaque();
            verificarSorteiosCliente();
            czkAlert(`Bem-vindo(a) ${clienteAtual.nome}!`);
        }

        // =========================================================================
        //  GERENCIAR ENDEREÇOS
        // =========================================================================
        function abrirModalEnderecos() {
            if(!clienteAtual) return czkAlert("Você precisa estar logado.");
            renderizarEnderecos();
            document.getElementById("modal-enderecos").style.display = "flex";
        }
        function fecharModalEnderecos() {
            document.getElementById("modal-enderecos").style.display = "none";
        }
        function renderizarEnderecos() {
            const container = document.getElementById("lista-enderecos-container");
            if(!container) return;
            if(!clienteAtual || !clienteAtual.enderecos || clienteAtual.enderecos.length === 0) {
                container.innerHTML = `<p class="text-white/50 text-center py-4">Nenhum endereço cadastrado.</p>`;
                return;
            }
            container.innerHTML = clienteAtual.enderecos.map((e, idx) => `
                <div class="endereco-item ${e.principal ? 'principal' : ''} p-3 rounded-xl bg-black/30 border border-white/10">
                    <div class="flex justify-between items-start">
                        <div>
                            <p class="text-white font-bold">${e.apelido || 'Endereço'} ${e.principal ? '⭐' : ''}</p>
                            <p class="text-sm text-white/70">${e.rua}, ${e.numero || 's/n'} - ${e.bairro}, ${e.cidade}</p>
                            <p class="text-xs text-white/50">${e.complemento || ''}</p>
                        </div>
                        <div class="flex gap-2">
                            <button onclick="editarEndereco(${idx})" class="text-blue-400 hover:text-blue-300 text-sm"><i class="ph ph-pencil-simple"></i></button>
                            <button onclick="removerEndereco(${idx})" class="text-blue-400 hover:text-blue-300 text-sm"><i class="ph ph-trash"></i></button>
                            ${!e.principal ? `<button onclick="definirPrincipal(${idx})" class="text-green-400 hover:text-green-300 text-sm"><i class="ph ph-check-circle"></i></button>` : ''}
                        </div>
                    </div>
                </div>
            `).join('');
        }

        function abrirModalNovoEndereco() {
            document.getElementById("endereco-edit-id").value = "";
            document.getElementById("endereco-apelido").value = "";
            document.getElementById("endereco-rua").value = "";
            document.getElementById("endereco-numero").value = "";
            document.getElementById("endereco-complemento").value = "";
            document.getElementById("endereco-principal").checked = false;
            document.getElementById("endereco-modal-title").innerText = "Novo Endereço";
            const cidadeSelect = document.getElementById("endereco-cidade");
            cidadeSelect.innerHTML = '<option value="" disabled selected>Selecione a cidade</option>';
            cidadesDisponiveis.forEach(c => cidadeSelect.innerHTML += `<option value="${c}">${c}</option>`);
            document.getElementById("endereco-bairro").innerHTML = '<option value="" disabled selected>Selecione o bairro</option>';
            document.getElementById("modal-novo-endereco").style.display = "flex";
            setTimeout(inicializarAutocompleteModal, 300);
        }

        function fecharModalNovoEndereco() {
            document.getElementById("modal-novo-endereco").style.display = "none";
        }

        function atualizarBairrosEndereco() {
            const cidade = document.getElementById("endereco-cidade").value;
            const bairroSelect = document.getElementById("endereco-bairro");
            bairroSelect.innerHTML = '<option value="" disabled selected>Selecione o bairro</option>';
            if(cidade && bairrosPorCidade[cidade]) {
                bairrosPorCidade[cidade].forEach(b => bairroSelect.innerHTML += `<option value="${b}">${b}</option>`);
            }
        }

        function editarEndereco(idx) {
            const e = clienteAtual.enderecos[idx];
            document.getElementById("endereco-edit-id").value = e.id;
            document.getElementById("endereco-apelido").value = e.apelido || '';
            document.getElementById("endereco-rua").value = e.rua;
            document.getElementById("endereco-numero").value = e.numero || '';
            document.getElementById("endereco-complemento").value = e.complemento || '';
            document.getElementById("endereco-principal").checked = e.principal || false;
            document.getElementById("endereco-modal-title").innerText = "Editar Endereço";
            const cidadeSelect = document.getElementById("endereco-cidade");
            cidadeSelect.innerHTML = '<option value="" disabled>Selecione a cidade</option>';
            cidadesDisponiveis.forEach(c => cidadeSelect.innerHTML += `<option value="${c}" ${c === e.cidade ? 'selected' : ''}>${c}</option>`);
            const bairroSelect = document.getElementById("endereco-bairro");
            bairroSelect.innerHTML = '<option value="" disabled selected>Selecione o bairro</option>';
            if(e.cidade && bairrosPorCidade[e.cidade]) {
                bairrosPorCidade[e.cidade].forEach(b => bairroSelect.innerHTML += `<option value="${b}" ${b === e.bairro ? 'selected' : ''}>${b}</option>`);
            }
            document.getElementById("modal-novo-endereco").style.display = "flex";
            setTimeout(inicializarAutocompleteModal, 300);
        }

        function removerEndereco(idx) {
            czkConfirm("Remover este endereço?", function() {
                const removido = clienteAtual.enderecos[idx];
                clienteAtual.enderecos.splice(idx, 1);
                if(removido.principal && clienteAtual.enderecos.length > 0) {
                    clienteAtual.enderecos[0].principal = true;
                }
                const clienteIndex = clientesCadastrados.findIndex(c => c.login === clienteAtual.login);
                if(clienteIndex !== -1) {
                    clientesCadastrados[clienteIndex].enderecos = clienteAtual.enderecos;
                    salvarClientesCadastrados();
                }
                renderizarEnderecos();
                atualizarSelectEnderecos();
            });
        }

        function definirPrincipal(idx) {
            clienteAtual.enderecos.forEach(e => e.principal = false);
            clienteAtual.enderecos[idx].principal = true;
            const clienteIndex = clientesCadastrados.findIndex(c => c.login === clienteAtual.login);
            if(clienteIndex !== -1) {
                clientesCadastrados[clienteIndex].enderecos = clienteAtual.enderecos;
                salvarClientesCadastrados();
            }
            renderizarEnderecos();
            atualizarSelectEnderecos();
        }

        function salvarEndereco() {
            const id = document.getElementById("endereco-edit-id").value;
            const apelido = document.getElementById("endereco-apelido").value.trim() || "Endereço";
            const rua = document.getElementById("endereco-rua").value.trim();
            const numero = document.getElementById("endereco-numero").value.trim();
            const cidade = document.getElementById("endereco-cidade").value;
            const bairro = document.getElementById("endereco-bairro").value;
            const complemento = document.getElementById("endereco-complemento").value.trim();
            const principal = document.getElementById("endereco-principal").checked;

            if(!rua || !cidade || !bairro) {
                czkAlert("Preencha pelo menos Rua, Cidade e Bairro.");
                return;
            }

            const endereco = { 
                id: id ? parseInt(id) : Date.now(), 
                rua, 
                numero, 
                bairro, 
                cidade, 
                complemento, 
                apelido, 
                principal 
            };

            if(id) {
                const idx = clienteAtual.enderecos.findIndex(e => e.id === parseInt(id));
                if(idx !== -1) {
                    if(principal) {
                        clienteAtual.enderecos.forEach(e => e.principal = false);
                    }
                    clienteAtual.enderecos[idx] = endereco;
                }
            } else {
                if(principal) {
                    clienteAtual.enderecos.forEach(e => e.principal = false);
                }
                clienteAtual.enderecos.push(endereco);
            }

            const clienteIndex = clientesCadastrados.findIndex(c => c.login === clienteAtual.login);
            if(clienteIndex !== -1) {
                clientesCadastrados[clienteIndex].enderecos = clienteAtual.enderecos;
                salvarClientesCadastrados();
            }

            fecharModalNovoEndereco();
            renderizarEnderecos();
            atualizarSelectEnderecos();
        }

        // =========================================================================
        //  ENDEREÇO NO CARRINHO
        // =========================================================================
        function atualizarSelectEnderecos() {
            const select = document.getElementById("endereco-entrega-select");
            if (!select) return;
            if (!clienteAtual || !clienteAtual.enderecos || clienteAtual.enderecos.length === 0) {
                select.innerHTML = '<option value="">Nenhum endereço cadastrado</option>';
                return;
            }
            select.innerHTML = clienteAtual.enderecos.map(e =>
                `<option value="${e.id}" ${e.principal ? 'selected' : ''}>${e.apelido || 'Endereço'} - ${e.rua}, ${e.numero || 's/n'} - ${e.bairro}</option>`
            ).join('');
            const principal = clienteAtual.enderecos.find(e => e.principal);
            if (principal) select.value = principal.id;
            else if (clienteAtual.enderecos.length > 0) select.value = clienteAtual.enderecos[0].id;
            atualizarFrete();
        }

        // =========================================================================
        //  BARRA DE PROGRESSO
        // =========================================================================
        function renderProgressBar(status, tipoEntrega) {
            // Pedido de RETIRADA: não existe "corrida"/entregador, então a barra usa só 4 etapas,
            // terminando em "Cliente retirou" (em vez de "Saiu para entrega" + "Entrega finalizada",
            // que são específicas de quem recebe em casa).
            const ehRetirada = tipoEntrega === 'retirada';
            const steps = ehRetirada ? [
                { key: 'enviado', label: 'Pedido\nenviado', icon: 'ph-check' },
                { key: 'preparo', label: 'Em\npreparo', icon: 'nxi-lu-flame' },
                { key: 'finalizado', label: 'Pedido\npronto', icon: 'ph-checks' },
                { key: 'retirou', label: 'Cliente\nretirou', icon: 'nxi-lu-store' }
            ] : [
                { key: 'enviado', label: 'Pedido\nenviado', icon: 'ph-check' },
                { key: 'preparo', label: 'Em\npreparo', icon: 'nxi-lu-flame' },
                { key: 'finalizado', label: 'Pedido\npronto', icon: 'ph-checks' },
                { key: 'saiu', label: 'Saiu para\nentrega', icon: 'ph-moped' },
                { key: 'entregue', label: 'Entrega\nfinalizada', icon: 'ph-house' }
            ];
            const statusIndexMap = ehRetirada ? {
                'Em preparo': 0,
                'Em produção': 1,
                'Pedido finalizado': 2,
                'Cliente retirou': 3
            } : {
                'Em preparo': 0,
                'Em produção': 1,
                'Cliente não encontrado': 3,
                'Pedido finalizado': 2,
                'Saiu para entrega': 3,
                'Entrega finalizada': 4
            };
            let activeIndex = statusIndexMap[status] !== undefined ? statusIndexMap[status] : 0;
            const percentAlvo = (activeIndex / (steps.length - 1)) * 100;

            let html = `<div class="progress-bar-container">
                <div class="sushi-mascot" data-target="${percentAlvo}" style="left:0%;">🍣</div>`;
            steps.forEach((step, idx) => {
                let stepClass = '';
                if (idx < activeIndex) stepClass = 'completed';
                else if (idx === activeIndex) stepClass = 'active';

                html += `
                    <div class="progress-step ${stepClass}">
                        <div class="circle"><i class="ph ${step.icon}"></i></div>
                        <p>${step.label}</p>
                    </div>
                `;
                if (idx < steps.length - 1) {
                    html += `<div class="progress-line ${idx < activeIndex ? 'completed' : ''}"></div>`;
                }
            });
            html += '</div>';
            return html;
        }

        // Anima o mascote de sushi deslizando até a posição correspondente ao status do pedido
        function animarSushiMascotes(container) {
            if (!container) return;
            const mascotes = container.querySelectorAll('.sushi-mascot');
            mascotes.forEach(mascote => {
                const alvo = mascote.getAttribute('data-target');
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        mascote.style.left = alvo + '%';
                    });
                });
            });
        }

        function atualizarHistoricoCliente() {
            if (garcomMesaPreview !== null) {
                const containerPreview = document.getElementById("lista-pedidos-cliente");
                if (containerPreview) renderResumoComandaMesaCliente(containerPreview, garcomMesaPreview);
                return;
            }
            if (!clienteAtual) return;
            const container = document.getElementById("lista-pedidos-cliente");
            if (!container) return;

            // Modo mesa: em vez do histórico de pedidos de delivery (que não faz sentido
            // aqui), mostra o resumo da comanda corrente daquela mesa — todos os itens já
            // pedidos na sessão, somados, com o total que vai fechar no caixa.
            if (modoMesaAtivo) {
                renderResumoComandaMesaCliente(container);
                document.getElementById("modal-historico-cliente").style.display = "flex";
                return;
            }

            const pedidos = getPedidosDoCliente();
            if (pedidos.length === 0) {
                container.innerHTML = `<div class="text-center text-white/50 py-8">Nenhum pedido.</div>`;
            } else {
                container.innerHTML = pedidos.map((p, idx) => `
                    <div class="bg-black/40 p-4 rounded-xl border ${p.status === 'Cancelado' ? 'border-red-700/60' : 'border-blue-800/50'}">
                        <div class="flex justify-between items-start">
                            <div>
                                <p class="text-xs font-bold text-blue-800">${formatarNumeroPedido(p)}</p>
                                <p class="text-xs text-white/50">${p.data} às ${p.hora}</p>
                                <p class="text-white font-semibold">Total: R$ ${p.total.toFixed(2)}</p>
                                <p class="text-xs text-white/60">${p.metodo}</p>
                                ${p.tipoEntrega === 'retirada' ? `<p class="text-xs font-bold text-orange-400 mt-1"><i class="nxi-lu-store"></i> Retire no local</p>` : `<p class="text-xs text-white/50 mt-1"><i class="ph ph-map-pin text-blue-400"></i> ${p.endereco}, ${p.cidade}</p>`}
                                ${czkExtrasPedidoHTML(p, true)}
                            </div>
                            <button onclick="repetirPedido(${idx})" class="bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-1.5 rounded-full"><i class="ph ph-arrow-clockwise"></i> Repetir</button>
                        </div>
                        ${p.status === 'Cancelado'
                            ? `<div class="mt-3 bg-red-950/40 border border-red-700/50 rounded-xl p-3 text-center">
                                   <p class="text-red-400 font-bold text-sm"><i class="ph ph-prohibit"></i> Pedido cancelado</p>
                                   ${!(p.metodo || '').includes('na entrega') ? `<p class="text-white/50 text-xs mt-1">Aguarde até 24h para o estorno dos valores.</p>` : ''}
                               </div>`
                            : renderProgressBar(p.status || 'Em preparo', p.tipoEntrega)}
                        <div class="mt-2 text-sm text-white/80"><strong>Itens:</strong><div class="text-xs text-white/60 czk-itens-pedido-lista">${p.itens.map(i=>`• ${i}`).join('<br>')}</div></div>
                        ${renderAreaCancelamentoCliente(p)}
                    </div>
                `).join('');
            }
            document.getElementById("modal-historico-cliente").style.display = "flex";
            animarSushiMascotes(container);
            pedidos.forEach(p => { if(p.cancelamentoPendente && p.status !== 'Cancelado' && !p.cancelamentoPausado) iniciarContadorCancelamento(p.id); });
        }

        // Monta o resumo da comanda aberta da mesa atual: junta os itens de TODOS os
        // pedidos já lançados nessa sessão (podem ser vários, um por vez que o cliente
        // pediu algo a mais), soma quantidades repetidas do mesmo produto, e mostra o
        // total corrente — pro cliente acompanhar quanto já está gastando até agora.
        // Gera o bloco "status dos lançamentos" de uma mesa: pra cada pedido, mostra se ainda
        // está em preparo, pronto pra servir, ou já servido — e quando o pedido tem mais de um
        // item, quebra em uma linha (com botão "Servido" próprio) por item, pra saber exatamente
        // o que já foi levado e o que falta. Usada tanto no painel do garçom quanto no balcão
        // (pro dono que trabalha sozinho, sem garçom, e atende as mesas direto do balcão/tablet).
        // "interativo" controla se aparecem os botões de marcar como servido (só faz sentido
        // pra quem está servindo — garçom/balcão) ou só o texto de status, sem poder clicar
        // (usado na tela do próprio cliente, que só acompanha o que já chegou e o que falta).
        function gerarStatusItensPedidosMesaHTML(pedidosMesa, interativo = true) {
            return pedidosMesa.slice().reverse().map(p => {
                const itens = p.itensOriginais || [];
                const pronto = p.status === 'Pedido finalizado';
                // Status de cada item individualmente. Se ainda não existe o array novo
                // (itensServidos), usa o carimbo antigo (servidoEm) pra não perder o que já
                // tinha sido marcado como servido antes dessa mudança.
                let servidoStatus = itens.map(() => null);
                if (Array.isArray(p.itensServidos) && p.itensServidos.length === itens.length) {
                    servidoStatus = p.itensServidos;
                } else if (p.servidoEm) {
                    servidoStatus = itens.map(() => p.servidoEm);
                }
                const totalItens = itens.length;
                const qtdServidos = servidoStatus.filter(Boolean).length;
                const tudoServido = totalItens > 0 ? (qtdServidos === totalItens) : !!p.servidoEm;
                const corCabecalho = tudoServido ? 'text-emerald-400' : ((qtdServidos > 0 || pronto) ? 'text-emerald-300' : 'text-blue-300');
                // Texto do cabeçalho: mostra progresso de itens servidos assim que existir algum
                // (mesmo com o pedido ainda "Em produção" — a cozinha pode liberar um item de
                // cada vez, não precisa esperar o pedido inteiro ficar pronto pra começar a servir).
                let textoCabecalho;
                if (tudoServido) textoCabecalho = 'Servido';
                else if (totalItens > 0 && qtdServidos > 0) textoCabecalho = `🔔 ${qtdServidos} de ${totalItens} itens servidos`;
                else if (pronto) textoCabecalho = '🔔 Pronto — aguardando ser servido';
                else textoCabecalho = p.status;

                // Antes só aparecia com o pedido inteiro "Pedido finalizado" — agora aparece
                // sempre que o pedido tiver mais de um item, pra dar pra marcar cada prato
                // conforme a cozinha for liberando, sem depender do pedido inteiro estar pronto.
                const mostrarDetalheItens = totalItens > 1;

                const cabecalhoHtml = `
                <div class="flex items-center justify-between gap-2 py-1.5 ${mostrarDetalheItens ? '' : 'border-b border-white/10 last:border-0'}">
                    <div>
                        <p class="text-xs font-bold text-white">${formatarNumeroPedido(p)}</p>
                        <p class="text-[11px] ${corCabecalho}">${textoCabecalho}</p>
                    </div>
                    ${mostrarDetalheItens ? (tudoServido ? '' : (interativo ? `<button onclick="marcarTodosItensPedidoServido(${p.id})" class="text-emerald-300 text-[10px] font-semibold underline whitespace-nowrap">marcar todos</button>` : '')) : (tudoServido ? `<span class="text-emerald-500 text-[11px]"><i class="ph ph-checks"></i></span>` : (interativo ? `<button onclick="marcarPedidoServido(${p.id})" class="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg whitespace-nowrap"><i class="ph ph-check"></i> Servido</button>` : `<span class="text-amber-400 text-[11px] font-semibold">⏳ Falta</span>`))}
                </div>`;

                // Quando o pedido tem mais de um item, mostra uma linha (e um botão "Servido"
                // próprio) pra cada item, pra saber exatamente o que a cozinha já mandou e o
                // que ainda falta — em vez de só um "Servido" genérico pro pedido inteiro.
                const itensDetalheHtml = mostrarDetalheItens ? itens.map((item, idx) => {
                    const itemServido = !!servidoStatus[idx];
                    return `
                    <div class="flex items-center justify-between gap-2 py-1 pl-3 border-b border-white/10 last:border-0">
                        <p class="text-[11px] ${itemServido ? 'text-emerald-400' : 'text-emerald-300'}">${item.quantidade}x ${item.nome}</p>
                        ${itemServido ? `<span class="text-emerald-500 text-[11px]"><i class="ph ph-checks"></i></span>` : (interativo ? `<button onclick="marcarItemPedidoServido(${p.id}, ${idx})" class="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap"><i class="ph ph-check"></i> Servido</button>` : `<span class="text-amber-400 text-[11px] font-semibold">⏳ Falta</span>`)}
                    </div>`;
                }).join('') : '';

                return cabecalhoHtml + itensDetalheHtml;
            }).join('');
        }

        function renderResumoComandaMesaCliente(container, numeroMesaParam) {
            const numeroMesa = numeroMesaParam !== undefined ? numeroMesaParam : mesaAtual;
            const comanda = comandas.find(c => String(c.mesa) === String(numeroMesa) && c.status === 'aberta');
            if (!comanda || !comanda.pedidosIds || comanda.pedidosIds.length === 0) {
                container.innerHTML = `<div class="text-center text-white/50 py-8">Nenhum pedido feito ainda nesta mesa.</div>`;
                return;
            }
            const pedidosMesa = historicoPedidos.filter(p => comanda.pedidosIds.includes(p.id));

            // Junta itens repetidos (ex: pediu 1x Nigiri num pedido e mais 1x Nigiri depois)
            const itensAgrupados = {};
            pedidosMesa.forEach(p => {
                (p.itensOriginais || []).forEach(item => {
                    const chave = item.nome;
                    if (!itensAgrupados[chave]) itensAgrupados[chave] = { nome: item.nome, quantidade: 0, precoUnit: item.preco };
                    itensAgrupados[chave].quantidade += item.quantidade;
                });
            });
            const listaItens = Object.values(itensAgrupados);
            const itensHtml = listaItens.map(i => `
                <div class="flex justify-between text-sm py-1">
                    <span>${i.quantidade}x ${i.nome}</span>
                    <span class="font-mono">R$ ${(i.precoUnit * i.quantidade).toFixed(2)}</span>
                </div>
            `).join('');

            // No painel do garçom (garcomMesaPreview setado), mostra cada lançamento com seu status
            // e um botão "Servido" pra quem já saiu da cozinha e ainda não foi levado à mesa.
            // O próprio cliente também vê esse bloco (pra acompanhar o que já chegou e o que
            // falta), só que sem os botões de marcar — esses continuam só pra quem está servindo.
            const modoGarcom = garcomMesaPreview !== null;
            const pedidosStatusHtml = `
                <div class="border-t border-white/15 mt-3 pt-2">
                    <p class="text-[11px] font-bold text-white/50 mb-1 uppercase tracking-wide">Status dos lançamentos</p>
                    ${gerarStatusItensPedidosMesaHTML(pedidosMesa, modoGarcom)}
                </div>
            `;

            container.innerHTML = `
                <div class="bg-black/40 p-4 rounded-xl border border-blue-800/50">
                    <p class="text-xs font-bold text-blue-800 mb-1"><i class="ph ph-fork-knife"></i> ${nomeMesa(numeroMesa)} — comanda aberta desde ${comanda.abertaEm || ''}</p>
                    <div class="border-t border-white/15 mt-2 pt-2">${itensHtml}</div>
                    <div class="flex justify-between text-lg font-black pt-3 mt-2 border-t border-white/15">
                        <span>TOTAL ATÉ AGORA</span>
                        <span class="text-blue-800">R$ ${comanda.total.toFixed(2)}</span>
                    </div>
                    <p class="text-xs text-white/50 mt-2"><i class="ph ph-credit-card"></i> Pagamento no caixa, ao final</p>
                    ${pedidosStatusHtml}
                </div>
            `;
        }

        // Área de cancelamento exibida em cada pedido ativo do cliente:
        // - Se nada foi solicitado ainda: mostra o botão "Cancelar Pedido".
        // - Se já foi solicitado: mostra o contador de 5 minutos, botão de chat e "Cancelar mesmo assim".
        // - Se a loja entrou no chat para responder: mostra que a contagem está pausada.
        function renderAreaCancelamentoCliente(p) {
            // Cancelamento só fica disponível nas duas primeiras etapas da barra de progresso
            // ("Pedido enviado" e "Em preparo") — no pedido, isso corresponde aos status
            // "Em preparo" (recém-criado) e "Em produção" (loja já aceitou). A partir de
            // "Pedido finalizado" (loja já concluiu e vai despachar), "Saiu para entrega" e
            // "Entrega finalizada", o botão de cancelar não aparece mais.
            if(p.status !== 'Em preparo' && p.status !== 'Em produção') return '';
            if(p.cancelamentoPendente) {
                if(p.cancelamentoPausado) {
                    return `
                    <div class="mt-3 bg-blue-950/30 border border-blue-600/50 rounded-xl p-3">
                        <p class="text-blue-300 text-xs font-bold"><i class="ph ph-chats-circle"></i> O estabelecimento está te respondendo</p>
                        <p class="text-white/60 text-xs mt-1">A contagem foi pausada enquanto vocês conversam pelo chat de suporte.</p>
                        <div class="flex gap-2 mt-2">
                            <button onclick="abrirChatSuporte(${p.id})" class="flex-1 bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-chat-circle-dots"></i> Abrir chat</button>
                            <button onclick="cancelarPedidoAgora(${p.id})" class="flex-1 bg-red-700 hover:bg-red-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-x-circle"></i> Cancelar mesmo assim</button>
                        </div>
                    </div>`;
                }
                return `
                <div class="mt-3 bg-yellow-950/30 border border-yellow-600/50 rounded-xl p-3">
                    <p class="text-yellow-400 text-xs font-bold"><i class="ph ph-clock"></i> Cancelamento solicitado</p>
                    <p class="text-white/60 text-xs mt-1">Aguardando resposta do estabelecimento: <span id="contador-cancelamento-${p.id}" class="font-bold text-white">5:00</span></p>
                    <div class="flex gap-2 mt-2">
                        <button onclick="abrirChatSuporte(${p.id})" class="flex-1 bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-chat-circle-dots"></i> Falar com a loja</button>
                        <button onclick="cancelarPedidoAgora(${p.id})" class="flex-1 bg-red-700 hover:bg-red-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-x-circle"></i> Cancelar mesmo assim</button>
                    </div>
                </div>`;
            }
            return `<button onclick="confirmarSolicitarCancelamento(${p.id})" class="mt-3 w-full bg-black/30 hover:bg-red-950/40 border border-red-700/40 text-red-400 text-xs font-bold px-3 py-2 rounded-lg"><i class="ph ph-prohibit"></i> Cancelar Pedido</button>`;
        }

        function toggleMenuCliente(event) {
            event.stopPropagation();
            const dropdown = document.getElementById("menu-cliente-dropdown");
            dropdown.classList.toggle("hidden");
        }
        function fecharMenuCliente() {
            const dropdown = document.getElementById("menu-cliente-dropdown");
            if(dropdown) dropdown.classList.add("hidden");
        }
        document.addEventListener("click", function(event) {
            const wrapper = document.getElementById("menu-cliente-wrapper");
            if(wrapper && !wrapper.contains(event.target)) fecharMenuCliente();
        });

        function abrirHistoricoCliente() {
            atualizarHistoricoCliente();
        }

        function fecharModalHistoricoCliente() {
            document.getElementById("modal-historico-cliente").style.display = "none";
            if (garcomMesaPreview !== null) {
                garcomMesaPreview = null;
                const tituloEl = document.getElementById("historico-cliente-titulo");
                if (tituloEl) tituloEl.innerHTML = `<i class="ph ph-clock text-blue-500"></i> Meus Pedidos`;
            }
        }

        // ---- Prévia rápida da comanda de uma mesa, direto da grade do garçom ----
        // Permite ao garçom ver o que já foi pedido numa mesa sem precisar abrir o
        // cardápio dela (toque no ícone de recibo no card da mesa, na grade do painel).
        let garcomMesaPreview = null; // número da mesa em prévia, ou null se o modal não está sendo usado pra isso
        function verResumoMesaGarcom(numeroMesa, event) {
            if (event) event.stopPropagation(); // não deixa o toque "vazar" pro botão da mesa (que abriria o cardápio)
            garcomMesaPreview = numeroMesa;
            const tituloEl = document.getElementById("historico-cliente-titulo");
            if (tituloEl) tituloEl.innerHTML = `<i class="ph ph-receipt text-blue-800"></i> ${nomeMesa(numeroMesa)} — pedidos até agora`;
            const container = document.getElementById("lista-pedidos-cliente");
            renderResumoComandaMesaCliente(container, numeroMesa);
            document.getElementById("modal-historico-cliente").style.display = "flex";
        }

        window.repetirPedido = function(idx) {
            const pedido = getPedidosDoCliente()[idx];
            if (pedido && pedido.itensOriginais) {
                pedido.itensOriginais.forEach(item => {
                    const prodAtual = produtos.find(p => p.id === item.id);
                    if (prodAtual) {
                        let existente = carrinho.find(i => i.id === prodAtual.id);
                        if (existente) existente.quantidade += item.quantidade;
                        else carrinho.push({ ...prodAtual, quantidade: item.quantidade });
                    }
                });
                atualizarTotal();
                fecharModalHistoricoCliente();
                czkAlert("Pedido adicionado ao carrinho!");
            }
        };

        // =========================================================================
        //  IMAGEM AMPLIADA APENAS NOS ITENS
        // =========================================================================
        function abrirModalImagem(src) {
            const modal = document.getElementById("imageModal");
            modal.style.display = "flex";
            document.getElementById("modalImage").src = src;
        }
        function fecharModalImagem() {
            document.getElementById("imageModal").style.display = "none";
        }

        // =========================================================================
        //  PRODUTOS E CARDÁPIO
        // =========================================================================
        function renderCardapio(cat) {
            const container = document.getElementById("cardapio-container");
            if(!container) return;
            categoriaAtualCardapio = cat;
            const animClass = `anim-${configAparencia.animacao || 'fadeIn'}`;
            const filtrados = produtos.filter(p => p.categoria === cat);
            container.innerHTML = filtrados.map((p, idx) => {
                const temVariacao = (p.tipos && p.tipos.length) || (p.recheios && p.recheios.length);
                const precoBase = (p.tipos && p.tipos.length) ? Math.min(...p.tipos.map(t=>t.preco)) : p.preco;
                const esgotado = produtoEstaEsgotado(p);
                return `
                <div class="product-card produto-destaque-wrapper rounded-2xl p-3 flex gap-3 transition-all ${animClass} ${esgotado ? 'opacity-60' : ''}" style="animation-delay:${Math.min(idx * 0.06, 0.6)}s">
                    <div class="relative shrink-0">
                        ${cat === "promocao" && !esgotado ? `<div class="badge-destaque-3d-sm"><span class="fire-icon fire-3d">🔥</span><span class="destaque-word-3d">DESTAQUE</span></div>` : ''}
                        <img src="${p.img}" loading="lazy" decoding="async" class="w-20 h-20 object-cover rounded-xl shadow-md cursor-pointer ${esgotado ? 'grayscale' : ''}" onerror="this.src='https://placehold.co/200x200/red/white?text=Sushi'" onclick="abrirModalImagem('${p.img}')">
                    </div>
                    <div class="flex-1"><h3 class="font-bold tracking-tight text-white cursor-pointer" onclick="${(temVariacao && !esgotado) ? `abrirDetalheProduto(${p.id})` : ''}">${p.nome}</h3><p class="text-[11px] text-white/50">${p.desc}</p>
                    <div class="flex justify-between items-center mt-2"><span class="text-blue-500 font-black text-lg">${temVariacao ? 'A partir de ' : ''}R$ ${precoBase.toFixed(2)}</span>
                    ${esgotado ? `
                    <span class="text-red-400 text-xs font-bold px-3 py-1.5 rounded-full border border-red-500/40 bg-red-950/30"><i class="ph ph-prohibit mr-1"></i>Esgotado</span>
                    ` : temVariacao ? `
                    <button onclick="abrirDetalheProduto(${p.id})" class="bg-blue-700/90 hover:bg-blue-600 text-white text-xs px-4 py-1.5 rounded-full transition flex items-center gap-1">Personalizar <i class="ph ph-caret-right text-[9px]"></i></button>
                    ` : `
                    <div class="flex items-center gap-2"><div class="quantity-control"><span class="quantity-btn" onclick="alterarQuantidade(${p.id}, -1)">-</span><span id="qtd-${p.id}" class="text-sm font-bold">1</span><span class="quantity-btn" onclick="alterarQuantidade(${p.id}, 1)">+</span></div>
                    <button onclick="adicionarAoCarrinhoComQtd(event, ${p.id})" class="bg-blue-700/90 hover:bg-blue-600 text-white text-xs px-3 py-1.5 rounded-full transition">Adicionar</button></div>
                    `}</div></div></div>`;
            }).join('');
        }
        function renderCarrosselAnimado() {
            const destaques = produtos.filter(p => p.destaqueCarrossel ?? (p.categoria === "promocao"));
            const carrosselDiv = document.getElementById("carousel-destaques");
            if(carrosselDiv) carrosselDiv.innerHTML = [...destaques, ...destaques].map(p => { const esgotado = produtoEstaEsgotado(p); return `
                <div class="carousel-item produto-destaque-wrapper rounded-2xl border border-blue-700/40 p-3 ${esgotado ? 'opacity-60' : ''}">
${esgotado ? '' : `<div class="badge-destaque-3d"><span class="fire-icon fire-3d">🔥</span><span class="destaque-word-3d">${(configAparencia.chefBadgeTexto || 'DESTAQUE')}</span></div>`}
                    <img src="${p.img}" class="h-36 w-full object-cover rounded-xl cursor-pointer ${esgotado ? 'grayscale' : ''}" onclick="abrirModalImagem('${p.img}')" draggable="false">
                    <p class="carrossel-nome-produto font-bold mt-2">${p.nome}</p>
                    <p class="text-blue-400 font-bold">R$ ${p.preco.toFixed(2)}</p>
                    ${esgotado ? `<span class="block text-center text-red-400 text-xs font-bold mt-2 py-1.5 rounded-full border border-red-500/40 bg-red-950/30"><i class="ph ph-prohibit mr-1"></i>Esgotado</span>` : `<button onclick="adicionarAoCarrinhoComQtd(event, ${p.id})" class="bg-blue-600 w-full mt-2 py-1.5 rounded-full">Pedir</button>`}
                </div>`; }).join('');
            czkAtualizarLarguraCarrossel();
        }

        // ===== Carrossel de destaques: rolagem automática + arraste manual =====
        // Roda sozinho continuamente; ao tocar/arrastar, o usuário controla livremente e pode
        // parar em qualquer item; 2s depois de soltar, a rolagem automática volta sozinha.
        (function czkCarrosselDrag() {
            let track = null, wrapper = null;
            let posX = 0;              // posição atual (translateX) em px
            let halfWidth = 0;         // metade da largura total (lista duplicada) para o loop infinito
            const velocidade = 0.55;   // px por frame do modo automático
            let arrastando = false;
            let pausadoPeloUsuario = false;
            let inicioX = 0, posXNoInicio = 0;
            let moveuBastante = false;
            let timeoutRetomar = null;
            let rafId = null;

            window.czkAtualizarLarguraCarrossel = function() {
                track = document.getElementById("carousel-destaques");
                wrapper = track ? track.closest(".carousel-wrapper") : null;
                if (!track) return;
                halfWidth = track.scrollWidth / 2;
                if (halfWidth > 0 && (posX <= -halfWidth || posX > 0)) posX = 0;
                iniciarLoop();
            };

            function normalizar() {
                if (halfWidth <= 0) return;
                while (posX <= -halfWidth) posX += halfWidth;
                while (posX > 0) posX -= halfWidth;
            }

            function aplicarPosicao() {
                if (track) track.style.transform = `translateX(${posX}px)`;
            }

            function frame() {
                if (!arrastando && !pausadoPeloUsuario && track) {
                    posX -= velocidade;
                    normalizar();
                    aplicarPosicao();
                }
                rafId = requestAnimationFrame(frame);
            }

            function iniciarLoop() {
                if (rafId) return;
                rafId = requestAnimationFrame(frame);
            }

            function agendarRetomada() {
                pausadoPeloUsuario = true;
                if (timeoutRetomar) clearTimeout(timeoutRetomar);
                timeoutRetomar = setTimeout(() => { pausadoPeloUsuario = false; }, 2000);
            }

            function onInicio(clientX) {
                if (!track) return;
                arrastando = true;
                moveuBastante = false;
                inicioX = clientX;
                posXNoInicio = posX;
                if (timeoutRetomar) clearTimeout(timeoutRetomar);
                track.classList.add("dragging");
            }
            function onMover(clientX) {
                if (!arrastando) return;
                const dx = clientX - inicioX;
                if (Math.abs(dx) > 4) moveuBastante = true;
                posX = posXNoInicio + dx;
                normalizar();
                aplicarPosicao();
            }
            function onFim() {
                if (!arrastando) return;
                arrastando = false;
                if (track) track.classList.remove("dragging");
                agendarRetomada();
            }

            document.addEventListener("touchstart", (e) => {
                if (!track || !e.target.closest("#carousel-destaques")) return;
                onInicio(e.touches[0].clientX);
            }, { passive: true });
            document.addEventListener("touchmove", (e) => {
                if (!arrastando) return;
                onMover(e.touches[0].clientX);
            }, { passive: true });
            document.addEventListener("touchend", onFim);
            document.addEventListener("touchcancel", onFim);

            document.addEventListener("mousedown", (e) => {
                if (!track || !e.target.closest("#carousel-destaques")) return;
                onInicio(e.clientX);
            });
            document.addEventListener("mousemove", (e) => { if (arrastando) onMover(e.clientX); });
            document.addEventListener("mouseup", onFim);

            // Evita que um arraste dispare o clique de "Pedir"/imagem por engano
            document.addEventListener("click", (e) => {
                if (moveuBastante && e.target.closest("#carousel-destaques")) {
                    e.preventDefault();
                    e.stopPropagation();
                    moveuBastante = false;
                }
            }, true);

            window.addEventListener("resize", () => { if (track) window.czkAtualizarLarguraCarrossel(); });
        })();
        window.alterarQuantidade = function(id, delta) { let span = document.getElementById(`qtd-${id}`); if(span) { let qtd = parseInt(span.innerText) + delta; if(qtd < 1) qtd = 1; span.innerText = qtd; } };
        window.adicionarAoCarrinhoComQtd = function(event, id) {
            const prod = produtos.find(p => p.id === id);
            if(prod) {
                let qtdSpan = document.getElementById(`qtd-${id}`);
                let quantidade = qtdSpan ? parseInt(qtdSpan.innerText) : 1;
                let existente = carrinho.find(i => i.id === prod.id);
                if(existente) existente.quantidade += quantidade;
                else carrinho.push({ ...prod, quantidade });
                atualizarTotal();
                let btn = event.currentTarget, orig = btn.innerText;
                btn.innerText = `+${quantidade}`; btn.classList.add("bg-green-700");
                setTimeout(() => { btn.innerText = orig; btn.classList.remove("bg-green-700"); }, 800);
            }
        };
        function atualizarTotal() { const total = carrinho.reduce((acc,i) => acc + (i.preco * i.quantidade), 0); document.getElementById("total-carrinho-footer").innerText = `R$ ${total.toFixed(2)}`; }

        // =========================================================================
        //  DETALHE DO PRODUTO: TIPO / RECHEIO / ACOMPANHA
        // =========================================================================
        let produtoDetalheAtual = null;
        let tipoDetalheIdx = 0;
        let recheioDetalheIdxs = [0]; // um índice de recheio escolhido por unidade (ex.: [0,0] pra "2 unidades")
        let unidadesExtras = 0; // unidades extras adicionadas manualmente pelo botão "+ Adicionar outra unidade", cada uma com seu próprio recheio
        // Descobre quantas unidades o tipo escolhido representa, lendo o número no rótulo
        // (ex.: "2 unidades (R$ 49,90 cada)" -> 2, "3 unidades" -> 3). Se não houver número, é 1.
        function contarUnidadesTipo(tipo) {
            if(!tipo) return 1;
            const m = tipo.label.match(/(\d+)\s*unidade/i);
            return m ? Math.max(1, parseInt(m[1])) : 1;
        }
        window.abrirDetalheProduto = function(id) {
            const p = produtos.find(pr => pr.id === id);
            if(!p) return;
            produtoDetalheAtual = p;
            tipoDetalheIdx = 0;
            recheioDetalheIdxs = [0];
            unidadesExtras = 0;
            document.getElementById("detalhe-img").src = p.img;
            document.getElementById("detalhe-nome").innerText = p.nome;
            document.getElementById("detalhe-desc").innerText = p.desc;
            renderDetalheSecoes();
            document.getElementById("modal-detalhe-produto").style.display = "flex";
        };
        function renderDetalheSecoes() {
            const p = produtoDetalheAtual;
            if(!p) return;
            const tiposBox = document.getElementById("detalhe-tipos-container");
            const tiposWrap = document.getElementById("detalhe-tipos-wrapper");
            if(p.tipos && p.tipos.length) {
                tiposWrap.classList.remove("hidden");
                tiposBox.innerHTML = p.tipos.map((t,idx) => `<div class="opcao-chip ${idx===tipoDetalheIdx?'selecionada':''}" onclick="selecionarTipoDetalhe(${idx})">${t.label} · R$ ${t.preco.toFixed(2)}</div>`).join('');
            } else { tiposWrap.classList.add("hidden"); }
            const tipoAtual = (p.tipos && p.tipos.length) ? p.tipos[tipoDetalheIdx] : null;
            const qtdUnidades = contarUnidadesTipo(tipoAtual) + unidadesExtras;
            // Garante que exista um índice de recheio guardado pra cada unidade (preenchendo com 0 se faltar)
            while(recheioDetalheIdxs.length < qtdUnidades) recheioDetalheIdxs.push(0);
            recheioDetalheIdxs.length = qtdUnidades;
            const multiWrap = document.getElementById("detalhe-recheios-multi-wrapper");
            if(p.recheios && p.recheios.length) {
                multiWrap.classList.remove("hidden");
                let blocos = "";
                for(let u = 0; u < qtdUnidades; u++) {
                    const label = qtdUnidades > 1 ? `${u+1}º Recheio` : "Recheio";
                    const chips = p.recheios.map((r,idx) => `<div class="opcao-chip ${idx===recheioDetalheIdxs[u]?'selecionada':''}" onclick="selecionarRecheioDetalhe(${u},${idx})">${r}</div>`).join('');
                    blocos += `<div class="space-y-2"><p class="opcao-label-secao">${label}</p><div class="grid grid-cols-2 gap-2">${chips}</div></div>`;
                }
                // Lógica: mostrar botão de adicionar unidade APENAS se:
                // - For uma promoção de 1 unidade E
                // - O usuário quiser adicionar mais unidades com sabores diferentes
                // Não mostrar se for promoção de 2+ unidades (já é múltiplo)
                const qtdTiposDisponiveis = p.tipos ? p.tipos.length : 0;
                if(qtdTiposDisponiveis <= 1) {
                    blocos += `<div class="flex items-center gap-2 pt-1">
                        <div class="opcao-chip" style="flex:1;text-align:center;" onclick="adicionarUnidadeDetalhe()"><i class="ph ph-plus mr-1"></i> Adicionar outra unidade</div>
                        ${unidadesExtras > 0 ? `<div class="opcao-chip" onclick="removerUnidadeDetalhe()"><i class="ph ph-minus"></i></div>` : ''}
                    </div>`;
                }
                multiWrap.innerHTML = blocos;
            } else { multiWrap.classList.add("hidden"); multiWrap.innerHTML = ""; }
            const acompBox = document.getElementById("detalhe-acompanha-container");
            const acompWrap = document.getElementById("detalhe-acompanha-wrapper");
            if(p.acompanhamentos && p.acompanhamentos.length) {
                acompWrap.classList.remove("hidden");
                acompBox.innerHTML = p.acompanhamentos.map(a => `<span class="acompanha-item">${a.emoji} ${a.label}</span>`).join('');
            } else { acompWrap.classList.add("hidden"); }
            atualizarValorDetalhe();
        }
        window.selecionarTipoDetalhe = function(idx) { tipoDetalheIdx = idx; recheioDetalheIdxs = [0]; unidadesExtras = 0; renderDetalheSecoes(); };
        window.selecionarRecheioDetalhe = function(unidadeIdx, recheioIdx) { recheioDetalheIdxs[unidadeIdx] = recheioIdx; renderDetalheSecoes(); };
        window.adicionarUnidadeDetalhe = function() { unidadesExtras++; renderDetalheSecoes(); };
        window.removerUnidadeDetalhe = function() { if(unidadesExtras > 0) { unidadesExtras--; renderDetalheSecoes(); } };
        // Preço de uma unidade avulsa do produto (usado pra somar cada unidade extra adicionada).
        // Sempre usa o preço do tipo "1 unidade" (ou o preço base do produto se não houver tipos) —
        // unidades extras adicionadas pelo botão "+" nunca herdam o valor promocional de um combo.
        function precoUnidadeAvulsa(p) {
            if(p.tipos && p.tipos.length) {
                const tipoUnitario = p.tipos.find(t => contarUnidadesTipo(t) === 1);
                if(tipoUnitario) return tipoUnitario.preco;
            }
            return p.preco;
        }
        function atualizarValorDetalhe() {
            const p = produtoDetalheAtual;
            if(!p) return;
            const tipoAtual = (p.tipos && p.tipos.length) ? p.tipos[tipoDetalheIdx] : null;
            const precoBase = tipoAtual ? tipoAtual.preco : p.preco;
            const preco = precoBase + (unidadesExtras * precoUnidadeAvulsa(p));
            document.getElementById("detalhe-valor-texto").innerText = `R$ ${preco.toFixed(2)}`;
        }
        window.fecharModalDetalheProduto = function() { document.getElementById("modal-detalhe-produto").style.display = "none"; produtoDetalheAtual = null; };
        window.adicionarItemPersonalizado = function() {
            const p = produtoDetalheAtual;
            if(!p) return;
            const tipo = (p.tipos && p.tipos.length) ? p.tipos[tipoDetalheIdx] : null;
            const qtdUnidades = contarUnidadesTipo(tipo) + unidadesExtras;
            const preco = (tipo ? tipo.preco : p.preco) + (unidadesExtras * precoUnidadeAvulsa(p));
            let nomeFinal = p.nome;
            const detalhes = [];
            if(tipo) detalhes.push(tipo.label);
            if(p.recheios && p.recheios.length) {
                const recheiosEscolhidos = recheioDetalheIdxs.slice(0, qtdUnidades).map(idx => p.recheios[idx]).filter(Boolean);
                if(recheiosEscolhidos.length > 1) {
                    recheiosEscolhidos.forEach((r, u) => detalhes.push(`${u+1}º Recheio: ${r}`));
                } else if(recheiosEscolhidos.length === 1) {
                    detalhes.push(recheiosEscolhidos[0]);
                }
            }
            if(detalhes.length) nomeFinal += ` (${detalhes.join(' · ')})`;
            carrinho.push({ id: `${p.id}-${Date.now()}`, nome: nomeFinal, preco, quantidade: 1, img: p.img, categoria: p.categoria });
            atualizarTotal();
            fecharModalDetalheProduto();
            const btn = document.getElementById("detalhe-btn-adicionar");
            if(btn) { const orig = btn.innerHTML; btn.innerHTML = `<i class="ph ph-check"></i> Adicionado!`; setTimeout(() => { btn.innerHTML = orig; }, 1000); }
        };

        // =========================================================================
        //  CARRINHO E PEDIDO
        // =========================================================================
        // Monta a lista de benefícios (cupom digitado OU oferta especial automática) que
        // estão valendo pro pedido atual — desconto, frete grátis e/ou brinde de cortesia.
        // Usado em 3 lugares pra manter tudo consistente: a mensagem de texto do pedido,
        // a tela "Confira seu pedido" que o cliente vê, e os cards que o proprietário vê
        // no painel — assim fica claro em todo canto que um cupom/oferta foi realmente
        // aplicado, e não só "por acaso" ficou R$ 0,00.
        function montarBeneficiosAplicados(desconto, tipoEntregaValue) {
            const beneficios = [];
            const ofertaAutomatica = clienteAtual ? getOfertaAtivaCliente(getClienteId()) : null;
            if (desconto > 0) {
                if (cupomAplicado) beneficios.push({ tipo: 'desconto', origem: `cupom ${cupomAplicado.codigo}`, valor: desconto });
                else beneficios.push({ tipo: 'desconto', origem: 'oferta especial', valor: desconto });
            }
            if (cupomAplicado && cupomAplicado.tipo === 'frete') {
                beneficios.push({ tipo: 'frete', origem: `cupom ${cupomAplicado.codigo}` });
            } else if (!cupomAplicado && ofertaAutomatica && ofertaAutomatica.tipo === 'frete_gratis' && tipoEntregaValue === 'entrega') {
                beneficios.push({ tipo: 'frete', origem: 'oferta especial' });
            }
            if (cupomAplicado && cupomAplicado.tipo === 'brinde') {
                beneficios.push({ tipo: 'brinde', origem: `cupom ${cupomAplicado.codigo}`, nomeItem: cupomAplicado.itemBrinde ? cupomAplicado.itemBrinde.nome : '' });
            } else if (!cupomAplicado && ofertaAutomatica && ofertaAutomatica.tipo === 'brinde' && ofertaAutomatica.itemBrinde && carrinho.some(i => i.ofertaId === ofertaAutomatica.id)) {
                beneficios.push({ tipo: 'brinde', origem: 'oferta especial', nomeItem: ofertaAutomatica.itemBrinde.nome });
            }
            return beneficios;
        }
        function calcularDesconto(sub, frete) {
            frete = frete || 0;
            const base = sub + frete; // o desconto passa a valer também sobre a taxa de entrega, não só nos produtos
            if (cupomAplicado && (cupomAplicado.tipo === 'fixo' || cupomAplicado.tipo === 'percentual' || !cupomAplicado.tipo)) {
                let desconto = cupomAplicado.tipo === 'fixo' ? cupomAplicado.valor : base * (cupomAplicado.valor / 100);
                if (desconto > base) desconto = base;
                if (desconto < 0) desconto = 0;
                return desconto;
            }
            if (clienteAtual) {
                const oferta = getOfertaAtivaCliente(getClienteId());
                if (oferta && oferta.tipo === 'desconto_pessoal') {
                    let desconto = base * ((oferta.percentual || 0) / 100);
                    if (desconto > base) desconto = base;
                    if (desconto < 0) desconto = 0;
                    return desconto;
                }
            }
            return 0;
        }
        function atualizarLinhaDesconto(desconto) {
            const row = document.getElementById("desconto-cart-row");
            if(!row) return;
            if(desconto > 0 && cupomAplicado) {
                row.classList.remove("hidden");
                document.getElementById("desconto-cart").innerText = `-R$ ${desconto.toFixed(2)}`;
                document.getElementById("desconto-cupom-codigo").innerText = `(${cupomAplicado.codigo})`;
                return;
            }
            if(desconto > 0 && clienteAtual) {
                const oferta = getOfertaAtivaCliente(getClienteId());
                if(oferta && oferta.tipo === 'desconto_pessoal') {
                    row.classList.remove("hidden");
                    document.getElementById("desconto-cart").innerText = `-R$ ${desconto.toFixed(2)}`;
                    document.getElementById("desconto-cupom-codigo").innerText = `(oferta especial)`;
                    return;
                }
            }
            row.classList.add("hidden");
        }
        function aplicarCupom() {
            const input = document.getElementById("input-cupom");
            const msg = document.getElementById("cupom-mensagem");
            const codigo = input.value.trim().toUpperCase();
            if(!codigo) { msg.className = "text-xs text-red-400"; msg.innerText = "Digite um código."; return; }
            const cupom = cupons.find(c => (c.codigo || '').trim().toUpperCase() === codigo);
            if(!cupom) { msg.className = "text-xs text-red-400"; msg.innerText = "Cupom inválido."; return; }
            if(cupom.ativo === false) { msg.className = "text-xs text-red-400"; msg.innerText = "Cupom inativo."; return; }
            if(cupom.validade) {
                const hoje = new Date(); hoje.setHours(0,0,0,0);
                const validadeFim = new Date(cupom.validade + "T23:59:59");
                if(hoje > validadeFim) { msg.className = "text-xs text-red-400"; msg.innerText = "Cupom expirado."; return; }
            }
            if(cupom.usosMax && (cupom.usosCount || 0) >= cupom.usosMax) { msg.className = "text-xs text-red-400"; msg.innerText = "Cupom esgotado."; return; }
            const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade), 0);
            if(cupom.minimoPedido && sub < cupom.minimoPedido) { msg.className = "text-xs text-red-400"; msg.innerText = `Pedido mínimo de R$ ${cupom.minimoPedido.toFixed(2)} para este cupom.`; return; }
            if(cupom.tipo === 'brinde' && (!cupom.itemBrinde || !cupom.itemBrinde.id)) { msg.className = "text-xs text-red-400"; msg.innerText = "Este cupom de brinde ainda não tem um item configurado."; return; }
            cupomAplicado = cupom;
            let textoAplicado;
            if(cupom.tipo === 'frete') textoAplicado = `Cupom "${cupom.codigo}" aplicado! 🚚 Frete grátis.`;
            else if(cupom.tipo === 'brinde') textoAplicado = `Cupom "${cupom.codigo}" aplicado! 🎁 Brinde: ${cupom.itemBrinde.nome}.`;
            else textoAplicado = `Cupom "${cupom.codigo}" aplicado! ${cupom.tipo === 'fixo' ? 'R$ ' + cupom.valor.toFixed(2) : cupom.valor + '%'} de desconto.`;
            msg.className = "text-xs text-green-400";
            msg.innerText = textoAplicado;
            input.disabled = true;
            const btn = document.getElementById("btn-aplicar-cupom");
            btn.innerText = "Remover";
            btn.onclick = removerCupom;
            // Brinde: adiciona o item de cortesia sozinho no carrinho, marcado com o
            // código do cupom pra saber depois se ele ainda está lá na hora de fechar.
            if(cupom.tipo === 'brinde') {
                const jaTem = carrinho.some(i => i.cupomBrindeCodigo === cupom.codigo);
                if(!jaTem) {
                    carrinho.push({ id: `cupom-brinde-${cupom.codigo}-${Date.now()}`, cupomBrindeCodigo: cupom.codigo, nome: `${cupom.itemBrinde.nome} (cortesia 🎁 - cupom ${cupom.codigo})`, preco: 0, quantidade: 1, categoria: 'brinde' });
                    atualizarTotal();
                }
            }
            atualizarFrete();
            renderLembreteCupomCarrinho();
        }
        function removerCupom() {
            // Se o cupom removido era de brinde, tira o item de cortesia do carrinho também.
            if(cupomAplicado && cupomAplicado.tipo === 'brinde') {
                carrinho = carrinho.filter(i => i.cupomBrindeCodigo !== cupomAplicado.codigo);
                atualizarTotal();
            }
            cupomAplicado = null;
            const input = document.getElementById("input-cupom");
            input.disabled = false;
            input.value = "";
            document.getElementById("cupom-mensagem").innerText = "";
            const btn = document.getElementById("btn-aplicar-cupom");
            btn.innerText = "Aplicar";
            btn.onclick = aplicarCupom;
            atualizarFrete();
            renderLembreteCupomCarrinho();
        }
        function calcularFreteReal() {
            if(modoMesaAtivo) return 0;
            // Calcula o frete REAL (o que o entregador vai receber), sem nenhum desconto
            const tipo = document.querySelector('input[name="tipo-entrega"]:checked');
            if(!tipo || tipo.value === 'retirada') return 0;
            if(!clienteAtual) return 6;
            
            const select = document.getElementById("endereco-entrega-select");
            if(!select || !select.value) return 6;
            const enderecoId = parseInt(select.value);
            const endereco = clienteAtual.enderecos.find(e => e.id === enderecoId);
            if(!endereco) return 6;
            const enderecoStr = `${endereco.rua} ${endereco.bairro} ${endereco.cidade}`.toLowerCase();
            const reg = taxasEntrega.find(t => enderecoStr.includes(t.regiao.toLowerCase()));
            return reg ? reg.valor : 8;
        }

        function calcularFrete() {
            if(modoMesaAtivo) return 0;
            const tipo = document.querySelector('input[name="tipo-entrega"]:checked');
            if(!tipo || tipo.value === 'retirada') return 0;
            if(!clienteAtual) return 6;
            if(cupomAplicado && cupomAplicado.tipo === 'frete') return 0;
            
            // NOVO: Prêmio de sorteio ou brinde só tem frete grátis se for o ÚNICO item no carrinho
            const temPremioSorteio = carrinho.some(i => i.sorteioPremioId);
            const temBrinde = carrinho.some(i => i.cupomBrindeCodigo);
            const temOutrosProdutos = carrinho.some(i => !i.sorteioPremioId && !i.cupomBrindeCodigo);
            
            // Se tem prêmio/brinde E também tem outros produtos, cobra frete normal
            if((temPremioSorteio || temBrinde) && temOutrosProdutos) {
                // Continua o cálculo normal de frete
            } 
            // Se tem APENAS prêmio/brinde (sem outros produtos), frete grátis
            else if((temPremioSorteio || temBrinde) && !temOutrosProdutos) {
                return 0;
            }
            
            const ofertaFrete = getOfertaAtivaCliente(getClienteId());
            if(ofertaFrete && ofertaFrete.tipo === 'frete_gratis') return 0;
            const select = document.getElementById("endereco-entrega-select");
            if(!select || !select.value) return 6;
            const enderecoId = parseInt(select.value);
            const endereco = clienteAtual.enderecos.find(e => e.id === enderecoId);
            if(!endereco) return 6;
            const enderecoStr = `${endereco.rua} ${endereco.bairro} ${endereco.cidade}`.toLowerCase();
            const reg = taxasEntrega.find(t => enderecoStr.includes(t.regiao.toLowerCase()));
            return reg ? reg.valor : 8;
        }
        // Alterna entre "Pagamento na entrega" e "Pagamento pelo app" no carrinho.
        function alternarModoPagamento() {
            const modoEl = document.querySelector('input[name="modo-pagamento"]:checked');
            const modo = modoEl ? modoEl.value : 'entrega';
            const areaEntrega = document.getElementById("pagamento-entrega-area");
            const areaApp = document.getElementById("pagamento-app-area");
            if(areaEntrega) areaEntrega.classList.toggle("hidden", modo !== 'entrega');
            if(areaApp) areaApp.classList.toggle("hidden", modo !== 'app');
            if(modo === 'entrega') {
                pararPollingPix();
                document.getElementById("mp-cardbrick-wrap")?.classList.add("hidden");
                document.getElementById("btn-confirmar-pedido")?.classList.remove("hidden");
            } else {
                atualizarExibicaoPix();
                atualizarExibicaoBrickCartao();
            }
            atualizarTaxaMaquininha();
            atualizarCamposTroco();
        }
        // Mostra o campo "Troco para quanto?" só quando a forma de pagamento
        // escolhida (na entrega ou pelo app) for Dinheiro.
        function atualizarCamposTroco() {
            const modo = obterModoPagamento();
            const metodoEntrega = document.getElementById("tipo-pagamento-entrega")?.value;
            const metodoApp = document.getElementById("tipo-pagamento")?.value;
            const wrapEntrega = document.getElementById("troco-entrega-wrap");
            const wrapApp = document.getElementById("troco-app-wrap");
            if(wrapEntrega) wrapEntrega.classList.toggle("hidden", !(modo === 'entrega' && metodoEntrega === 'Dinheiro'));
            if(wrapApp) wrapApp.classList.toggle("hidden", !(modo === 'app' && metodoApp === 'Dinheiro'));
        }
        // Retorna o valor de troco preenchido pelo cliente, de acordo com o modo de pagamento ativo no momento.
        function obterTrocoInformado() {
            const modo = obterModoPagamento();
            const id = modo === 'entrega' ? 'input-troco-entrega' : 'input-troco-app';
            return document.getElementById(id)?.value.trim() || '';
        }
        // Atualiza a mensagem de tempo estimado exibida no carrinho, antes de confirmar o pedido.
        function atualizarEstimativaTempo() {
            const tipo = document.querySelector('input[name="tipo-entrega"]:checked');
            const el = document.getElementById("estimativa-tempo-cart");
            if(!el) return;
            const tMin = configEmpresa.tempoEntregaMin ?? 30;
            const tMax = configEmpresa.tempoEntregaMax ?? 50;
            el.innerHTML = (tipo && tipo.value === 'retirada')
                ? '<i class="nxi-lu-store text-blue-400"></i> Retirada na loja'
                : `<i class="ph ph-clock text-blue-400"></i> Tempo estimado de entrega: ${tMin} - ${tMax} minutos`;
        }
        function obterModoPagamento() {
            const modoEl = document.querySelector('input[name="modo-pagamento"]:checked');
            return modoEl ? modoEl.value : 'entrega';
        }
        function atualizarFrete() {
            const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade), 0);
            const frete = calcularFrete();
            const modo = obterModoPagamento();
            const metodo = modo === 'entrega'
                ? (document.getElementById("tipo-pagamento-entrega")?.value || '')
                : document.getElementById("tipo-pagamento").value;
            const taxaMaq = (modo === 'entrega' && metodo === "Cartão Crédito") ? 3 : 0;
            const desconto = calcularDesconto(sub, frete);
            document.getElementById("frete-cart").innerHTML = `R$ ${frete.toFixed(2)}`;
            atualizarLinhaDesconto(desconto);
            document.getElementById("total-cart").innerHTML = `R$ ${(sub + frete + taxaMaq - desconto).toFixed(2)}`;
            atualizarEstimativaTempo();
        }
        function atualizarTaxaMaquininha() {
            const modo = obterModoPagamento();
            const metodo = modo === 'entrega'
                ? (document.getElementById("tipo-pagamento-entrega")?.value || '')
                : document.getElementById("tipo-pagamento").value;
            const row = document.getElementById("taxa-maquininha-row"), valSpan = document.getElementById("taxa-maquininha-valor");
            if(modo === 'entrega' && metodo === "Cartão Crédito") { row.classList.remove("hidden"); valSpan.innerText = `R$ ${(configEmpresa.taxaMaquininha || 0).toFixed(2).replace('.', ',')}`; }
            else row.classList.add("hidden");
            atualizarFrete();
        }
        function atualizarExibicaoPix() {
            const select = document.getElementById("tipo-pagamento"), pixArea = document.getElementById("pix-info-area");
            if(select.value === "PIX") {
                pixArea.classList.remove("hidden");
                resetarTelaPix();
            } else {
                pixArea.classList.add("hidden");
                pararPollingPix();
            }
        }

        // =========================================================================
        //  MERCADO PAGO - PIX (gera QR Code de verdade e confirma o pedido sozinho
        //  quando o cliente paga, sem precisar de comprovante manual)
        // =========================================================================
        let mpPixPaymentId = null;
        let mpPixPollingInterval = null;
        let mpPixDadosPedido = null; // guarda { metodo, dadosEndereco } enquanto aguarda pagamento

        function mpFormatarCpf(input) {
            let v = input.value.replace(/\D/g, "").slice(0, 11);
            if(v.length > 9) v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, "$1.$2.$3-$4");
            else if(v.length > 6) v = v.replace(/(\d{3})(\d{3})(\d{1,3})/, "$1.$2.$3");
            else if(v.length > 3) v = v.replace(/(\d{3})(\d{1,3})/, "$1.$2");
            input.value = v;
        }

        function resetarTelaPix() {
            pararPollingPix();
            mpPixPaymentId = null;
            mpPixDadosPedido = null;
            const form = document.getElementById("mp-pix-form");
            const qrWrap = document.getElementById("mp-pix-qr-wrap");
            const erroEl = document.getElementById("mp-pix-erro");
            if(form) form.classList.remove("hidden");
            if(qrWrap) qrWrap.classList.add("hidden");
            if(erroEl) erroEl.classList.add("hidden");
            const btn = document.getElementById("mp-pix-btn-gerar");
            if(btn) { btn.disabled = false; btn.innerHTML = '<i class="ph ph-qr-code"></i> Gerar QR Code Pix'; }
        }

        function pararPollingPix() {
            if(mpPixPollingInterval) { clearInterval(mpPixPollingInterval); mpPixPollingInterval = null; }
        }

        function mostrarErroPix(msg) {
            const erroEl = document.getElementById("mp-pix-erro");
            if(erroEl) { erroEl.textContent = msg; erroEl.classList.remove("hidden"); }
        }

        async function gerarPixMercadoPago() {
            const erroEl = document.getElementById("mp-pix-erro");
            if(erroEl) erroEl.classList.add("hidden");

            const validado = validarPedidoAntesDeCobrar();
            if(!validado) return;

            const cpfInput = document.getElementById("mp-pix-cpf");
            const cpf = (cpfInput.value || "").replace(/\D/g, "");
            if(cpf.length !== 11) {
                mostrarErroPix("Digite um CPF válido (11 números).");
                return;
            }

            const btn = document.getElementById("mp-pix-btn-gerar");
            btn.disabled = true;
            btn.innerHTML = '<i class="ph ph-spinner-gap czk-ic-spin"></i> Gerando...';

            try {
                const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade),0);
                const frete = (validado.tipo && validado.tipo.value === 'entrega') ? calcularFrete() : 0;
                const desconto = calcularDesconto(sub, frete);
                const totalFinal = sub + frete - desconto;
                const externalReference = 'pedido_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

                const resp = await fetch(`${CZK_SUPABASE_URL}/functions/v1/criar-pagamento-pix-mp`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${CZK_SUPABASE_KEY}`, 'apikey': CZK_SUPABASE_KEY },
                    body: JSON.stringify({
                        transaction_amount: totalFinal,
                        description: 'Pedido CZK Maki',
                        external_reference: externalReference,
                        payer_email: clienteAtual.email || 'sememail@czkmaki.com.br',
                        payer_cpf: cpf
                    })
                });

                const data = await resp.json();

                if(!resp.ok || !data.ok) {
                    throw new Error(data.erro || 'Não foi possível gerar o Pix.');
                }

                mpPixPaymentId = data.payment_id;
                mpPixDadosPedido = { metodo: "PIX", dadosEndereco: validado, externalReference };

                document.getElementById("mp-pix-qr-img").src = "data:image/png;base64," + data.qr_code_base64;
                document.getElementById("mp-pix-qr-img").dataset.copiaCola = data.qr_code;
                document.getElementById("mp-pix-form").classList.add("hidden");
                document.getElementById("mp-pix-qr-wrap").classList.remove("hidden");
                document.getElementById("mp-pix-status").innerHTML = '<i class="ph ph-spinner-gap czk-ic-spin"></i> Aguardando pagamento...';

                pararPollingPix();
                mpPixPollingInterval = setInterval(verificarStatusPixSilencioso, 4000);
            } catch(err) {
                console.error('[Mercado Pago Pix]', err);
                mostrarErroPix('Erro ao gerar o Pix: ' + err.message);
                btn.disabled = false;
                btn.innerHTML = '<i class="ph ph-qr-code"></i> Gerar QR Code Pix';
            }
        }

        function copiarPixCopiaCola() {
            const codigo = document.getElementById("mp-pix-qr-img").dataset.copiaCola;
            if(!codigo) return czkAlert("Código Pix não disponível.");
            navigator.clipboard?.writeText(codigo).then(() => czkAlert("Código Pix copiado! Cole no app do seu banco.")).catch(() => {
                let ta = document.createElement("textarea"); ta.value = codigo; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
                czkAlert("Código Pix copiado! Cole no app do seu banco.");
            });
        }

        // Checagem automática (a cada 4s), sem alertar o cliente se ainda estiver pendente.
        async function verificarStatusPixSilencioso() {
            await checarStatusPix(false);
        }
        // Checagem manual pelo botão "Já paguei, verificar agora".
        async function verificarPixAgora() {
            await checarStatusPix(true);
        }

        async function checarStatusPix(manual) {
            if(!mpPixPaymentId) return;
            try {
                const resp = await fetch(`${CZK_SUPABASE_URL}/functions/v1/status-pagamento-mp?payment_id=${mpPixPaymentId}`, {
                    headers: { 'Authorization': `Bearer ${CZK_SUPABASE_KEY}`, 'apikey': CZK_SUPABASE_KEY }
                });
                const data = await resp.json();
                if(!resp.ok || !data.ok) throw new Error(data.erro || 'Erro ao verificar pagamento.');

                if(data.status === 'approved') {
                    pararPollingPix();
                    document.getElementById("mp-pix-status").innerHTML = '<i class="ph ph-check-circle text-green-400"></i> Pagamento aprovado!';
                    const info = mpPixDadosPedido;
                    montarESalvarPedido(info.metodo, info.dadosEndereco, {
                        mpPaymentId: mpPixPaymentId,
                        mpStatus: data.status,
                        externalReference: info.externalReference
                    });
                } else if(data.status === 'rejected' || data.status === 'cancelled') {
                    pararPollingPix();
                    document.getElementById("mp-pix-status").innerHTML = '<i class="ph ph-x-circle text-red-400"></i> Pix cancelado/expirado.';
                    if(manual) czkAlert("Esse Pix foi cancelado ou expirou. Gere um novo QR Code.");
                } else if(manual) {
                    czkAlert("Pagamento ainda não identificado. Assim que você pagar, a confirmação aparece automaticamente.");
                }
            } catch(err) {
                console.error('[Mercado Pago Pix] verificação:', err);
                if(manual) czkAlert("Não foi possível verificar o pagamento agora. Tente de novo em instantes.");
            }
        }
        // Recalcula e repinta o conteúdo do carrinho (lista de itens, subtotal, frete, desconto, total,
        // estado do cupom etc). Extraído de abrirModalCarrinho() pra poder ser chamado sozinho — por
        // exemplo quando o cliente adiciona uma oferta sem que a tela do carrinho precise reabrir do zero.
        function atualizarConteudoModalCarrinho() {
            const lista = carrinho.map((item, idx) => `<div class="flex justify-between items-center border-b border-white/15 py-2"><div><span class="text-sm">${item.nome}</span>${item.comboOferta ? '<span class="text-[9px] bg-emerald-500/30 text-emerald-600 px-1.5 py-0.5 rounded font-bold ml-2 align-middle">OFERTA</span>' : ''}<span class="text-xs text-white/40 ml-2">x${item.quantidade}</span></div><div><span class="font-mono text-blue-300">R$ ${(item.preco * item.quantidade).toFixed(2)}</span><button onclick="removerItemCarrinho(${idx})" class="ml-3 text-blue-400 text-xs"><i class="ph ph-trash"></i></button></div></div>`).join("");
            document.getElementById("lista-carrinho").innerHTML = lista;
            atualizarSelectEnderecos();
            const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade), 0);
            const frete = calcularFrete();
            const modo = obterModoPagamento();
            const metodo = modo === 'entrega'
                ? (document.getElementById("tipo-pagamento-entrega")?.value || '')
                : document.getElementById("tipo-pagamento").value;
            const taxaMaq = (modo === 'entrega' && metodo === "Cartão Crédito") ? 3 : 0;
            const desconto = calcularDesconto(sub, frete);
            document.getElementById("subtotal-cart").innerHTML = `R$ ${sub.toFixed(2)}`;
            document.getElementById("frete-cart").innerHTML = `R$ ${frete.toFixed(2)}`;
            atualizarLinhaDesconto(desconto);
            document.getElementById("total-cart").innerHTML = `R$ ${(sub + frete + taxaMaq - desconto).toFixed(2)}`;
            const inputCupom = document.getElementById("input-cupom");
            const btnCupom = document.getElementById("btn-aplicar-cupom");
            const msgCupom = document.getElementById("cupom-mensagem");
            if(cupomAplicado) {
                inputCupom.value = cupomAplicado.codigo;
                inputCupom.disabled = true;
                btnCupom.innerText = "Remover";
                btnCupom.onclick = removerCupom;
                msgCupom.className = "text-xs text-green-400";
                msgCupom.innerText = `Cupom "${cupomAplicado.codigo}" aplicado!`;
            } else {
                inputCupom.value = "";
                inputCupom.disabled = false;
                btnCupom.innerText = "Aplicar";
                btnCupom.onclick = aplicarCupom;
                msgCupom.innerText = "";
            }
            alternarModoPagamento();
            atualizarTaxaMaquininha(); atualizarExibicaoPix(); atualizarExibicaoBrickCartao(); atualizarCamposTroco(); atualizarEstimativaTempo();
            return sub;
        }
                                        function czkRemoverItensEsgotadosDoCarrinho() {
            const antes = carrinho.length;
            carrinho = carrinho.filter(item => {
                const p = produtos.find(pr => String(pr.id) === String(item.id));
                if (!p) return true;
                return !produtoEstaEsgotado(p);
            });
            if (carrinho.length !== antes) atualizarTotal();
        }

        function abrirModalCarrinhoComOferta() {
            if(carrinho.length === 0) return czkAlert("Carrinho vazio!");
            // Valida estoque ANTES de abrir ofertas/carrinho. Se algum item esgotou
            // enquanto o cliente escolhia, avisa e — ao clicar OK — remove os itens
            // esgotados e volta pro fluxo de ofertas com o que sobrou.
            const erroEstoque = validarEstoqueCarrinho();
            if(erroEstoque) {
                return czkAlert(`⚠️ ${erroEstoque}`, () => {
                    czkRemoverItensEsgotadosDoCarrinho();
                    if(carrinho.length > 0) abrirModalCarrinhoComOferta();
                });
            }
            if(!modoMesaAtivo && (!clienteAtual || !clienteAtual.enderecos || clienteAtual.enderecos.length === 0)) {
                czkAlert("Cadastre pelo menos um endereço antes de fazer um pedido.");
                abrirModalEnderecos();
                return;
            }
            if (modoMesaAtivo) { abrirModalCarrinho(); return; }
            const ofertas = czkMontarOfertasDescontoDoCarrinho().filter(o => {
                const prod = produtos.find(p => p.id === o.produtoId);
                if (!prod) return false;
                if (carrinho.some(item => item.id === o.produtoId)) return false;
                return true;
            });
            if (ofertas.length === 0) { abrirModalCarrinho(); return; }
            window._czkAbrirCarrinhoDepoisDasOfertas = true;
            renderizarOfertasDesconto(ofertas);
            const modalOfertas = document.getElementById('modal-ofertas-desconto');
            if (modalOfertas && modalOfertas.parentElement && modalOfertas.parentElement.id === "app-shell") {
                document.body.appendChild(modalOfertas);
            }
            modalOfertas.style.display = 'flex';
        }
        function abrirModalCarrinho(ignorarValidacao) {
            if(!ignorarValidacao && carrinho.length > 0) {
                const erroEstoqueAgora = validarEstoqueCarrinho();
                if(erroEstoqueAgora) return czkAlert(`⚠️ ${erroEstoqueAgora}`, () => {
                    czkRemoverItensEsgotadosDoCarrinho();
                    if(carrinho.length > 0) abrirModalCarrinhoComOferta();
                });
            }
            // Tira o modal de dentro do #app-shell (na primeira vez que abre): no computador/tablet,
            // o #app-shell usa "contain: layout", que faz o modal se centralizar dentro dele
            // (que é mais alto que a tela por causa do cardápio) em vez de na tela visível.
            const modalCarrinho = document.getElementById("modal-carrinho");
            if(modalCarrinho && modalCarrinho.parentElement && modalCarrinho.parentElement.id === "app-shell") {
                document.body.appendChild(modalCarrinho);
            }
            // Remove qualquer cópia fantasma do modal-carrinho que tenha sido criada
            // (proteção contra duplicação acidental que pode gerar faixas "Seu Carrinho" sobrepostas).
            const copias = document.querySelectorAll('#modal-carrinho');
            copias.forEach((el, idx) => { if(idx > 0) el.remove(); });
            if(carrinho.length === 0) return czkAlert("Carrinho vazio!");
            if(!modoMesaAtivo && (!clienteAtual || !clienteAtual.enderecos || clienteAtual.enderecos.length === 0)) {
                czkAlert("Cadastre pelo menos um endereço antes de fazer um pedido.");
                abrirModalEnderecos();
                return;
            }
            const sub = atualizarConteudoModalCarrinho();
            aplicarVisualCarrinhoModoMesa();
            document.getElementById("modal-carrinho").style.display = "flex";
            lembrarCupomDisponivelNoCarrinho(sub);
            // DESATIVADO: verificarOfertaComboCarrinho() - Sistema antigo de 1 produto
            // ATIVADO: Sistema novo com 3 opções de desconto
          
        }
        function fecharModalCarrinho() { document.getElementById("modal-carrinho").style.display = "none"; pararPollingPix(); }

        // Ajusta a tela do carrinho pro modo mesa: some com tudo que só faz sentido pra
        // delivery/retirada (tipo de entrega, endereço, frete, forma de pagamento) e deixa
        // só itens + observações + botão de enviar. O pagamento nunca acontece aqui dentro.
        function aplicarVisualCarrinhoModoMesa() {
            const idsParaEsconder = ["bloco-cupom-carrinho", "bloco-tipo-entrega-carrinho", "endereco-entrega-container", "linha-frete-cart", "estimativa-tempo-cart", "bloco-forma-pagamento-carrinho", "taxa-maquininha-row"];
            idsParaEsconder.forEach(id => { const el = document.getElementById(id); if(el) el.classList.toggle("hidden", modoMesaAtivo); });
            // As áreas "Pagamento na entrega" e "Pagamento pelo app" têm lógica própria
            // (só uma aparece por vez, de acordo com o que o cliente escolheu no rádio
            // "Como você quer pagar?"). No modo mesa, escondemos as duas; fora do modo
            // mesa, quem decide qual mostrar é alternarModoPagamento() — nunca as duas
            // ao mesmo tempo.
            if(modoMesaAtivo) {
                document.getElementById("pagamento-entrega-area")?.classList.add("hidden");
                document.getElementById("pagamento-app-area")?.classList.add("hidden");
            } else {
                alternarModoPagamento();
            }
            const bloco = document.getElementById("bloco-mesa-carrinho");
            if(bloco) {
                bloco.classList.toggle("hidden", !modoMesaAtivo);
                if(modoMesaAtivo) document.getElementById("bloco-mesa-carrinho-nome").innerText = (modoMesaVolante && !mesaAtual) ? "esta mesa (será identificada por QR ao enviar)" : nomeMesa(mesaAtual);
            }
            const btn = document.getElementById("btn-confirmar-pedido");
            if(btn && modoMesaAtivo) btn.innerHTML = (modoMesaVolante && !mesaAtual) ? `<i class="ph ph-qr-code"></i> ESCANEAR MESA E ENVIAR` : `<i class="ph ph-chef-hat"></i> ENVIAR PARA A COZINHA`;
        }

        // =========================================================================
        //  OFERTA DE COMBO: quando o cliente abre o carrinho pra finalizar o pedido,
        //  sugere por cima da tela um item complementar com desconto — tipo o "Deseja
        //  incluir um Hot Roll?" pra completar o pedido. Cada produto pode ter, em Admin >
        //  Cardápio > Opções avançadas, um "item para combinar" configurado
        //  (p.itemCombinarId + p.itemCombinarDesconto). Só sugere se esse item ainda não
        //  estiver no carrinho e se o cliente ainda não tiver dispensado essa sugestão
        //  nesse mesmo carrinho (o controle zera quando o carrinho é esvaziado/finalizado).
        // =========================================================================
        let ofertaComboAtual = null; // { produtoSugerido, desconto }
        let combosOfertaDispensadosSessao = []; // ids de item sugerido já dispensados nesse carrinho

        function verificarOfertaComboCarrinho() {
            const modal = document.getElementById('modal-oferta-combo');
            if (!modal || modal.style.display === 'flex') return; // já tem uma oferta na tela
            for (const item of carrinho) {
                const produtoOrigem = produtos.find(p => p.id === item.id);
                if (!produtoOrigem || !produtoOrigem.itemCombinarId) continue;
                if (combosOfertaDispensadosSessao.includes(produtoOrigem.itemCombinarId)) continue;
                if (carrinho.some(i => i.id === produtoOrigem.itemCombinarId)) continue; // já está no carrinho
                const produtoSugerido = produtos.find(p => p.id === produtoOrigem.itemCombinarId);
                if (!produtoSugerido) continue;
                ofertaComboAtual = { produtoSugerido, desconto: produtoOrigem.itemCombinarDesconto ?? 15 };
                mostrarOfertaCombo();
                return;
            }
        }
        function mostrarOfertaCombo() {
            if (!ofertaComboAtual) return;
            const { produtoSugerido, desconto } = ofertaComboAtual;
            const precoFinal = produtoSugerido.preco * (1 - desconto / 100);
            document.getElementById('oferta-combo-img').src = produtoSugerido.img || '';
            document.getElementById('oferta-combo-nome').innerText = produtoSugerido.nome;
            document.getElementById('oferta-combo-preco-original').innerText = `R$ ${produtoSugerido.preco.toFixed(2)}`;
            document.getElementById('oferta-combo-preco-final').innerText = `R$ ${precoFinal.toFixed(2)}`;
            document.getElementById('modal-oferta-combo').style.display = 'flex';
        }
        function aceitarOfertaCombo() {
            if (!ofertaComboAtual) return;
            const { produtoSugerido, desconto } = ofertaComboAtual;
            const precoFinal = Number((produtoSugerido.preco * (1 - desconto / 100)).toFixed(2));
            const existente = carrinho.find(i => i.id === produtoSugerido.id);
            if (existente) existente.quantidade += 1;
            else carrinho.push({ ...produtoSugerido, preco: precoFinal, precoOriginalCombo: produtoSugerido.preco, quantidade: 1, comboOferta: true });
            combosOfertaDispensadosSessao.push(produtoSugerido.id);
            document.getElementById('modal-oferta-combo').style.display = 'none';
            ofertaComboAtual = null;
            abrirModalCarrinho(); // re-renderiza o carrinho já com o item novo
        }
        function dispensarOfertaCombo() {
            if (ofertaComboAtual) combosOfertaDispensadosSessao.push(ofertaComboAtual.produtoSugerido.id);
            document.getElementById('modal-oferta-combo').style.display = 'none';
            ofertaComboAtual = null;
        }

        // =========================================================================
        //  NOVAS OFERTAS: 3 OPÇÕES DE DESCONTO PARA COMPLEMENTAR O PEDIDO
        //  Permite oferecer até 3 produtos diferentes com desconto. Se algum deles
        //  já estiver no carrinho, não oferece novamente. Mostra apenas os disponíveis.
        // =========================================================================
        // Antes: uma lista fixa (OFERTAS_DESCONTO_CATALOGO) com IDs de produto/desconto escritos direto no
        // código. Agora essas sugestões vêm do que o lojista configurou em Admin > Cardápio > Opções
        // avançadas > "Itens para combinar" de cada produto — dinamicamente, a partir do que está no carrinho.
        function czkMontarOfertasDescontoDoCarrinho() {
            const vistos = new Set();
            const ofertas = [];
            for (const item of carrinho) {
                const produtoOrigem = produtos.find(p => p.id === item.id);
                if (!produtoOrigem) continue;
                const sugestoes = czkMigrarItemsCombinar(produtoOrigem);
                for (const s of sugestoes) {
                    if (!s || !s.id || vistos.has(s.id)) continue;
                    vistos.add(s.id);
                    ofertas.push({ produtoId: s.id, desconto: s.desconto ?? 15 });
                }
            }
            return ofertas;
        }

        function verificarOfertasDescontoCarrinho() {
            if (modoMesaAtivo) return; // pedido de mesa não usa cupom/desconto — isso é coisa de delivery/retirada
            // Busca ofertas disponíveis (não estão no carrinho)
            const ofertasDisponiveisAgora = czkMontarOfertasDescontoDoCarrinho().filter(oferta => {
                const prod = produtos.find(p => p.id === oferta.produtoId);
                if (!prod) return false; // Produto não existe
                if (carrinho.some(item => item.id === oferta.produtoId)) return false; // Já está no carrinho
                return true;
            });

            if (ofertasDisponiveisAgora.length === 0) return; // Nenhuma oferta disponível

            // Renderizar as ofertas disponíveis
            renderizarOfertasDesconto(ofertasDisponiveisAgora);

            // Mostrar a modal depois de um pequeno delay
            setTimeout(() => {
                document.getElementById('modal-ofertas-desconto').style.display = 'flex';
            }, 500);
        }

        function renderizarOfertasDesconto(ofertasDisponiveis) {
            const container = document.getElementById('container-ofertas-desconto');
            container.innerHTML = '';

            if (ofertasDisponiveis.length === 0) {
                container.innerHTML = '<div style="text-align: center; color: rgba(22,35,61,0.6); grid-column: 1/-1;">Nenhuma oferta disponível agora</div>';
                return;
            }

            ofertasDisponiveis.forEach((oferta, index) => {
                const produto = produtos.find(p => p.id === oferta.produtoId);
                if (!produto) return;

                const precoFinal = produto.preco * (1 - oferta.desconto / 100);
                const economiza = produto.preco - precoFinal;
                const imagemProduto = produto.img && produto.img.trim() !== '' ? produto.img : 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23f0f0f0%22 width=%22300%22 height=%22300%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 fill=%22%23999%22 font-size=%2224%22%3ESem imagem%3C/text%3E%3C/svg%3E';

                const html = `
                    <div class="czk-oferta-neon-card rounded-2xl border-2 overflow-hidden transition-all hover:shadow-xl hover:scale-102" id="oferta-card-${oferta.produtoId}" style="border-color:#34e6b0; background:#fffdf6; border-radius: 14px; animation-delay: ${index * 1.1}s;">
                        <div class="relative aspect-square bg-gradient-to-b from-gray-100 to-gray-50 overflow-hidden">
                            <img src="${imagemProduto}" alt="${produto.nome}" class="w-full h-full object-cover" loading="lazy" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22300%22%3E%3Crect fill=%22%23e0e0e0%22 width=%22300%22 height=%22300%22/%3E%3C/svg%3E'">
                            
                            <!-- BADGE DE DESCONTO -->
                            <div class="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 bg-red-600 text-white px-1.5 py-1 sm:px-3 sm:py-2 rounded-full font-black text-[10px] sm:text-sm" style="box-shadow: 0 4px 12px rgba(220,38,38,0.6);">
                                -${oferta.desconto}%
                            </div>
                            
                            <!-- ECONOMIA NA IMAGEM -->
                            <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent pt-6 sm:pt-8 pb-1.5 sm:pb-3 px-1.5 sm:px-3 text-white text-center">
                                <div class="text-[10px] sm:text-sm font-bold">💰 Economiza</div>
                                <div class="text-sm sm:text-lg font-black">R$ ${economiza.toFixed(2)}</div>
                            </div>
                        </div>

                        <!-- INFORMAÇÕES -->
                        <div class="p-2 sm:p-4 space-y-1.5 sm:space-y-3">
                            <div>
                                <h4 class="font-bold text-xs sm:text-sm leading-tight" style="color:#16233d;">${produto.nome}</h4>
                            </div>
                            
                            <!-- PREÇOS -->
                            <div class="space-y-0.5 sm:space-y-1">
                                <div class="text-[10px] sm:text-xs line-through" style="color:rgba(22,35,61,0.5);">R$ ${produto.preco.toFixed(2)}</div>
                                <div class="text-base sm:text-2xl font-black" style="color:#0f9d70;">R$ ${precoFinal.toFixed(2)}</div>
                            </div>

                            <!-- BOTÃO -->
                            <button onclick="adicionarOfertoAoCarrinho(${oferta.produtoId}, ${oferta.desconto})" class="czk-oferta-btn-adicionar w-full mt-1.5 sm:mt-3 py-1.5 sm:py-3 px-2 sm:px-4 rounded-lg font-bold text-[11px] sm:text-sm bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white transition-all" style="box-shadow: 0 4px 12px rgba(16,181,129,0.3);">
                                <i class="ph ph-check-circle mr-1 sm:mr-2"></i>Adicionar
                            </button>
                        </div>
                    </div>
                `;

                container.innerHTML += html;
            });
        }

        function adicionarOfertoAoCarrinho(produtoId, desconto) {
            const produto = produtos.find(p => p.id === produtoId);
            if (!produto) return;

            const precoFinal = Number((produto.preco * (1 - desconto / 100)).toFixed(2));
            const existente = carrinho.find(i => i.id === produtoId);

            if (existente) {
                existente.quantidade += 1;
            } else {
                carrinho.push({
                    ...produto,
                    preco: precoFinal,
                    precoOriginalCombo: produto.preco,
                    quantidade: 1,
                    comboOferta: true
                });
            }

            atualizarConteudoModalCarrinho(); // atualiza os totais do carrinho por baixo

            // Assim que o cliente escolhe UMA das 3 ofertas, a janela fecha na hora — é a
            // oportunidade de desconto dele, ele já garantiu, e cai direto na tela do carrinho
            // (que já está aberta por baixo) pra conferir e finalizar o pedido.
                        document.getElementById('modal-ofertas-desconto').style.display = 'none';
            if (window._czkAbrirCarrinhoDepoisDasOfertas) {
                window._czkAbrirCarrinhoDepoisDasOfertas = false;
                abrirModalCarrinho();
            }
        }

        function fecharOfertasDesconto() {
            document.getElementById('modal-ofertas-desconto').style.display = 'none';
            if (window._czkAbrirCarrinhoDepoisDasOfertas) {
                window._czkAbrirCarrinhoDepoisDasOfertas = false;
                abrirModalCarrinho();
            }
        }
        // Junta os cupons pessoais ativos desse cliente com os cupons gerais em destaque
        // (sem repetir código), montando a lista de "cupons disponíveis" mostrada dentro
        // do carrinho — assim o cliente vê todos de uma vez e escolhe ele mesmo qual quer
        // usar no pedido (só dá pra aplicar 1 por vez, igual sempre funcionou).
        function getListaCuponsDisponiveisCarrinho() {
            const lista = [];
            const codigosUsados = new Set();
            // incluirDescartados=true: um cupom que o cliente "fechou" o aviso ainda continua
            // válido pra usar - descartar o banner só tira o aviso, não invalida o cupom.
            const alvosPessoais = clienteAtual ? getEnviosCupomClienteAtivos(getClienteId(), true) : [];
            alvosPessoais.forEach(a => {
                const cod = (a.cupom.codigo || '').toUpperCase();
                if (codigosUsados.has(cod)) return;
                codigosUsados.add(cod);
                lista.push({ cupom: a.cupom, pessoal: true });
            });
            getCuponsDestaqueAppAtivos().forEach(c => {
                const cod = (c.codigo || '').toUpperCase();
                if (codigosUsados.has(cod)) return;
                codigosUsados.add(cod);
                lista.push({ cupom: c, pessoal: false });
            });
            return lista;
        }
        // Se o cliente tem cupom(ns) válido(s) (mandado pra ele ou em destaque geral) e ainda
        // não aplicou nenhum no carrinho, pergunta se ele quer usar — pra ele não esquecer o
        // desconto/brinde/frete grátis que ganhou. Só dispara esse popup de confirmação
        // automática quando existe EXATAMENTE 1 cupom disponível: com 2 ou mais, a lista
        // dentro do carrinho (renderLembreteCupomCarrinho) já mostra todos e o cliente
        // escolhe ele mesmo, sem levar vários popups em sequência.
        function lembrarCupomDisponivelNoCarrinho(subtotalAtual) {
            if (modoMesaAtivo) return; // pedido de mesa não usa cupom/desconto — isso é coisa de delivery/retirada
            renderLembreteCupomCarrinho();
            if (cupomAplicado) return;
            const disponiveis = getListaCuponsDisponiveisCarrinho();
            if (disponiveis.length !== 1) return;
            const cupom = disponiveis[0].cupom;
            if (cupom.minimoPedido && subtotalAtual < cupom.minimoPedido) return;
            setTimeout(() => {
                if (cupomAplicado) return; // pode ter aplicado por outro caminho enquanto isso
                czkConfirm(`🎁 Você tem um cupom disponível: ${cupom.codigo}\n${descricaoCupom(cupom)}\n\nDeseja aplicar esse cupom no seu pedido agora?`, () => {
                    const input = document.getElementById("input-cupom");
                    if (input) { input.value = cupom.codigo; aplicarCupom(); }
                }, null, "Sim, aplicar");
            }, 500);
        }
        // Mostra dentro do carrinho (ao lado do campo de cupom) a lista de TODOS os cupons
        // disponíveis pra esse cliente agora — pessoais e gerais — não só um lembrete de um
        // só. Cada um tem seu próprio botão "Usar agora"; o que já estiver aplicado aparece
        // marcado, e os que ainda não batem o pedido mínimo aparecem esmaecidos com a
        // condição. Como só é permitido 1 cupom por pedido, clicar em "Usar agora" de outro
        // troca o que estava aplicado.
        function renderLembreteCupomCarrinho() {
            const div = document.getElementById('lembrete-cupom-carrinho');
            if (!div) return;
            const disponiveis = getListaCuponsDisponiveisCarrinho();
            if (!disponiveis.length) { div.classList.add('hidden'); div.innerHTML = ''; return; }

            const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade), 0);
            div.classList.remove('hidden');
            const cabecalho = disponiveis.length > 1
                ? `<div class="text-[10px] text-white/40 uppercase font-bold mb-1 tracking-wide">Cupons disponíveis — escolha 1</div>`
                : '';
            div.innerHTML = cabecalho + disponiveis.map(({ cupom, pessoal }) => {
                const tag = pessoal ? '<span class="text-[9px] bg-emerald-500/30 text-emerald-800 px-1.5 py-0.5 rounded font-bold mr-1 align-middle">PRA VOCÊ</span>' : '';
                const jaAplicado = cupomAplicado && (cupomAplicado.codigo || '').toUpperCase() === (cupom.codigo || '').toUpperCase();
                if (jaAplicado) {
                    return `<div class="flex items-center justify-between gap-2 bg-emerald-900/40 border border-emerald-500 rounded-xl px-3 py-2 mb-1.5">
                        <span class="text-xs text-emerald-800 font-semibold">${tag}<i class="ph ph-check-circle mr-1"></i> Cupom <strong>${cupom.codigo}</strong> aplicado</span>
                        <button type="button" onclick="removerCupom()" class="text-white/50 hover:text-white text-xs font-bold px-2 whitespace-nowrap shrink-0">Remover</button>
                    </div>`;
                }
                const abaixoDoMinimo = cupom.minimoPedido && sub < cupom.minimoPedido;
                if (abaixoDoMinimo) {
                    return `<div class="bg-black/30 border border-white/10 rounded-xl px-3 py-2 mb-1.5 text-xs text-white/50">${tag}Cupom <strong>${cupom.codigo}</strong> — ${descricaoCupom(cupom)} <span class="block mt-0.5">(disponível a partir de R$ ${Number(cupom.minimoPedido).toFixed(2)} em pedidos)</span></div>`;
                }
                return `<div class="flex items-center justify-between gap-2 bg-emerald-900/30 border border-emerald-600/50 rounded-xl px-3 py-2 mb-1.5">
                    <span class="text-xs text-emerald-800 font-semibold">${tag}Cupom <strong>${cupom.codigo}</strong> — ${descricaoCupom(cupom)}</span>
                    <button type="button" onclick="const i=document.getElementById('input-cupom'); i.value='${cupom.codigo.replace(/'/g, "\\'")}'; aplicarCupom();" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0">Usar agora</button>
                </div>`;
            }).join('');
        }
        window.removerItemCarrinho = function(idx) {
            const item = carrinho[idx];
            if (item && item.sorteioPremioId) {
                const sorteio = sorteios.find(s => s.id === item.sorteioPremioId);
                if (sorteio) { sorteio.premioResgatado = false; czkSave("czk_sorteios", sorteios); atualizarBannerPremioSorteioPendente(); }
            }
            carrinho.splice(idx,1); atualizarTotal(); if(carrinho.length===0) fecharModalCarrinho(); else abrirModalCarrinho();
        };

        // Validações comuns antes de gerar/cobrar um pedido. Retorna o endereço
        // escolhido (ou null + mostra alerta) sem alterar nada ainda.
        // Confere se o carrinho pede mais unidades do que existe em estoque (só olha
        // produtos com "estoqueAtivo" ligado — os demais não têm limite). Soma as
        // quantidades por produto, já que o mesmo item pode aparecer mais de uma vez
        // no carrinho (ex: combos/ofertas usando o mesmo produto).
        function validarEstoqueCarrinho() {
            const somaPorId = {};
            carrinho.forEach(i => { if (i.id != null) somaPorId[i.id] = (somaPorId[i.id] || 0) + (i.quantidade || 0); });
            for (const idStr in somaPorId) {
                const p = produtos.find(pr => String(pr.id) === String(idStr));
                if (!p) continue;
                if (produtoEstaEsgotado(p)) return `"${p.nome}" está esgotado no momento. Remova o item do carrinho pra continuar.`;
                const disponivelReceita = disponibilidadeReceita(p);
                if (disponivelReceita !== null && somaPorId[idStr] > disponivelReceita) {
                    return `Só temos insumo pra fazer ${disponivelReceita} unidade${disponivelReceita === 1 ? '' : 's'} de "${p.nome}" no momento. Ajuste a quantidade no carrinho.`;
                }
            }
            return null;
        }
        function validarPedidoAntesDeCobrar() {
            if(carrinho.length===0) return null;
            if(configEmpresa.aberta === false) { czkAlert("😴 A loja está fechada no momento. Assim que reabrir, você poderá enviar seu pedido."); return null; }
            const erroEstoque = validarEstoqueCarrinho();
            if(erroEstoque) { czkAlert(`⚠️ ${erroEstoque}`); return null; }
            if(modoMesaAtivo) return { tipo: { value: 'mesa' }, enderecoCompleto: '', cidade: '', bairro: '' };
            const tipo = document.querySelector('input[name="tipo-entrega"]:checked');
            let enderecoCompleto = '', cidade = '', bairro = '';
            if(tipo && tipo.value === 'entrega') {
                const select = document.getElementById("endereco-entrega-select");
                if(select && select.value) {
                    const endereco = clienteAtual.enderecos.find(e => e.id === parseInt(select.value));
                    if(endereco) {
                        enderecoCompleto = `${endereco.rua}, ${endereco.numero || 's/n'} - ${endereco.bairro}`;
                        cidade = endereco.cidade;
                        bairro = endereco.bairro || '';
                    }
                }
                if(!enderecoCompleto) {
                    czkAlert("Selecione um endereço para entrega.");
                    return null;
                }
            }
            return { tipo, enderecoCompleto, cidade, bairro };
        }

        // Botão "CONFIRMAR PEDIDO" -> usado só para PIX e Dinheiro.
        // Cartão é confirmado pelo próprio formulário do Mercado Pago (Brick).
        function finalizarPedido() {
            if(modoMesaAtivo) {
                const validado = validarPedidoAntesDeCobrar();
                if(!validado) return;
                if(modoMesaVolante && !mesaAtual) {
                    abrirScannerMesaVolante(validado);
                    return;
                }
                abrirConfirmacaoPedido("Mesa (pagar no caixa)", validado, {});
                return;
            }
            const modo = obterModoPagamento();
            if(modo === 'entrega') {
                const metodo = document.getElementById("tipo-pagamento-entrega").value;
                const validado = validarPedidoAntesDeCobrar();
                if(!validado) return;
                abrirConfirmacaoPedido(`${metodo} (na entrega)`, validado, {});
                return;
            }
            const metodo = document.getElementById("tipo-pagamento").value;
            if(metodo === "Cartão Crédito" || metodo === "Cartão Débito") {
                czkAlert("Preencha os dados do cartão no formulário do Mercado Pago acima e toque em pagar.");
                return;
            }
            if(metodo === "PIX") {
                czkAlert("Gere o QR Code Pix acima e finalize o pagamento no app do seu banco.");
                return;
            }
            const validado = validarPedidoAntesDeCobrar();
            if(!validado) return;
            abrirConfirmacaoPedido(metodo, validado, {});
        }

        // Guarda os dados do pedido enquanto o cliente revisa no modal de confirmação.
        let _czkPedidoPendente = null;

        // Abre a tela de "Confira seu pedido" com um resumo final (itens, endereço,
        // pagamento, troco, observações e tempo estimado) antes de enviar de verdade.
                function abrirConfirmacaoPedido(metodo, dadosEndereco, dadosPagamentoExtra) {
            const modalConfirma = document.getElementById("modal-confirmar-pedido");
            if (modalConfirma && modalConfirma.parentElement && modalConfirma.parentElement.id === "app-shell") {
                document.body.appendChild(modalConfirma);
            }
            _czkPedidoPendente = { metodo, dadosEndereco, dadosPagamentoExtra: dadosPagamentoExtra || {} };
            const { tipo, enderecoCompleto, cidade, bairro } = dadosEndereco;
            const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade), 0);
            const frete = (tipo && tipo.value === 'entrega') ? calcularFrete() : 0;
            const acrescimo = (metodo === "Cartão Crédito (na entrega)") ? (configEmpresa.taxaMaquininha || 0) : 0;
            const desconto = calcularDesconto(sub, frete);
            const totalFinal = sub + frete + acrescimo - desconto;
            const observacoes = document.getElementById("input-observacoes-pedido")?.value.trim() || '';
            const trocoValor = obterTrocoInformado();
            const estimativa = (tipo && tipo.value === 'mesa') ? "Vai direto pra cozinha" : ((tipo && tipo.value === 'retirada') ? "Retirada na loja" : `Tempo estimado: ${configEmpresa.tempoEntregaMin ?? 30} - ${configEmpresa.tempoEntregaMax ?? 50} minutos`);

            // Cupom/oferta que estão valendo nesse pedido, pra deixar claro (tanto pro
            // cliente aqui na revisão, quanto depois pro lojista no card do pedido) que um
            // benefício de verdade foi aplicado, e qual foi a origem dele.
            const beneficios = montarBeneficiosAplicados(desconto, tipo ? tipo.value : null);
            const beneficioDesconto = beneficios.find(b => b.tipo === 'desconto');
            const beneficioFrete = beneficios.find(b => b.tipo === 'frete');
            const beneficioBrinde = beneficios.find(b => b.tipo === 'brinde');

            const itensHtml = carrinho.map(i => `<div class="flex justify-between text-sm"><span>${i.quantidade}x ${i.nome}</span><span class="font-mono">R$ ${(i.preco*i.quantidade).toFixed(2)}</span></div>`).join("");

            document.getElementById("resumo-confirmacao-pedido").innerHTML = `
                <div><p class="text-xs text-white/60 font-semibold uppercase mb-2">Itens</p>${itensHtml}</div>
                ${beneficioBrinde ? `<div class="bg-pink-500/10 border border-pink-400/30 rounded-lg px-3 py-2 text-xs text-pink-300"><i class="ph ph-gift mr-1"></i> Brinde de cortesia: <strong>${beneficioBrinde.nomeItem || ''}</strong> <span class="opacity-70">(${beneficioBrinde.origem})</span></div>` : ''}
                <div class="border-t border-white/15 pt-3 space-y-1 text-sm">
                    <div class="flex justify-between"><span>Subtotal</span><span>R$ ${sub.toFixed(2)}</span></div>
                    ${desconto > 0 ? `<div class="flex justify-between text-green-400"><span>Desconto ${beneficioDesconto ? `<span class="text-[10px] opacity-70">(${beneficioDesconto.origem})</span>` : ''}</span><span>-R$ ${desconto.toFixed(2)}</span></div>` : ''}
                    ${tipo && tipo.value === 'entrega' ? `<div class="flex justify-between"><span><i class="nxi-lu-truck"></i> Entrega</span><span>${beneficioFrete ? `<span class="text-emerald-400 font-semibold">Grátis <span class="text-[10px] opacity-70">(${beneficioFrete.origem})</span></span>` : `R$ ${frete.toFixed(2)}`}</span></div>` : ''}
                    ${acrescimo > 0 ? `<div class="flex justify-between text-yellow-400"><span>Taxa maquininha</span><span>R$ ${acrescimo.toFixed(2)}</span></div>` : ''}
                    <div class="flex justify-between text-lg font-black pt-2 border-t border-white/15"><span>TOTAL</span><span class="text-blue-500">R$ ${totalFinal.toFixed(2)}</span></div>
                </div>
                <div class="border-t border-white/15 pt-3 space-y-1.5 text-sm">
                    <p><i class="ph ${tipo && tipo.value === 'mesa' ? 'ph-fork-knife' : 'ph-map-pin'} text-blue-400 mr-1"></i> ${tipo && tipo.value === 'mesa' ? nomeMesa(mesaAtual) : (tipo && tipo.value === 'retirada' ? 'Retirada na loja' : `${enderecoCompleto}, ${cidade}`)}</p>
                    <p><i class="ph ph-credit-card text-blue-400 mr-1"></i> ${tipo && tipo.value === 'mesa' ? 'Pagamento no caixa (ao final)' : metodo}</p>
                    ${trocoValor ? `<p><i class="nxi-ri-coins-line text-yellow-400 mr-1"></i> Troco para: R$ ${trocoValor}</p>` : ''}
                    <p><i class="ph ph-clock text-blue-400 mr-1"></i> ${estimativa}</p>
                    ${observacoes ? `<p class="bg-black/10 rounded-lg p-2 mt-1"><i class="ph ph-note text-blue-400 mr-1"></i> ${observacoes}</p>` : ''}
                </div>
            `;
            document.getElementById("modal-confirmar-pedido").style.display = "flex";
            verificarOfertaPendenteConfirmacao();
        }
        function fecharModalConfirmarPedido() {
            document.getElementById("modal-confirmar-pedido").style.display = "none";
        }
        // Só aqui, depois da revisão final, o pedido é de fato enviado/salvo.
        function confirmarEnvioFinalPedido() {
            if(!_czkPedidoPendente) return;
            const { metodo, dadosEndereco, dadosPagamentoExtra } = _czkPedidoPendente;
            fecharModalConfirmarPedido();
            montarESalvarPedido(metodo, dadosEndereco, dadosPagamentoExtra);
            _czkPedidoPendente = null;
        }

        // Monta a mensagem/registro do pedido e salva no histórico.
        // dadosPagamentoExtra: usado pelo fluxo do cartão (Mercado Pago) pra
        // registrar o id/status do pagamento aprovado junto com o pedido.
        function montarESalvarPedido(metodo, dadosEndereco, dadosPagamentoExtra) {
            dadosPagamentoExtra = dadosPagamentoExtra || {};
            const { tipo, enderecoCompleto, cidade, bairro } = dadosEndereco;
            const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade),0);
            const frete = (tipo && tipo.value === 'entrega') ? calcularFrete() : 0;
            let acrescimo = (metodo === "Cartão Crédito (na entrega)") ? (configEmpresa.taxaMaquininha || 0) : 0;
            const desconto = calcularDesconto(sub, frete);
            const totalFinal = sub + frete + acrescimo - desconto;
            const taxaPlataformaPercentual = configEmpresa.taxaPlataforma || 0;
            const baseCalculoTaxa = Math.max(0, (sub + (configEmpresa.incideSobreFrete ? frete : 0)) - desconto);
            const taxaPlataformaValor = baseCalculoTaxa * (taxaPlataformaPercentual / 100);
            const valorLiquidoLojista = totalFinal - taxaPlataformaValor;
            const dataHora = new Date();
            const dataFormatada = dataHora.toLocaleDateString('pt-BR');
            const horaFormatada = dataHora.toLocaleTimeString('pt-BR');
            const estimativa = (tipo && tipo.value === 'retirada') ? "Retirada na loja" : "Estimativa: 30 - 50 minutos";
            const itensMsg = carrinho.map(i => `• ${i.nome} x${i.quantidade} - R$ ${(i.preco * i.quantidade).toFixed(2)}`).join("\n");
            // Lidos direto do formulário do carrinho (ainda aberto neste momento em todos os fluxos de pagamento).
            const observacoes = document.getElementById("input-observacoes-pedido")?.value.trim() || '';
            const trocoPara = obterTrocoInformado();

            let msg = `🍣 *CZK MAKI - PEDIDO* 🍣\n\n*Cliente:* ${clienteAtual.nome}\n*WhatsApp:* ${clienteAtual.whats}\n`;
            if(tipo && tipo.value === 'mesa') msg += `*Tipo:* Mesa (salão) — ${nomeMesa(mesaAtual)}\n`;
            else if(tipo && tipo.value === 'retirada') msg += `*Tipo:* Retirada na loja\n`;
            else msg += `*Endereço:* ${enderecoCompleto}, ${cidade}\n`;
            msg += `*Pagamento:* ${metodo}`;
            if(metodo.indexOf("PIX") === 0 && !dadosPagamentoExtra.mpPaymentId) msg += `\n*Chave PIX:* ${configEmpresa.pix || "Não cadastrada"}`;
            if(dadosPagamentoExtra.mpPaymentId) msg += `\n*Pago online (Mercado Pago):* Sim ✅ - ID ${dadosPagamentoExtra.mpPaymentId}`;
            if(trocoPara) msg += `\n*Troco para:* R$ ${trocoPara}`;
            msg += `\n*Data/Hora:* ${dataFormatada} às ${horaFormatada}\n${estimativa}\n──────────────────\n*ITENS:*\n${itensMsg}\n──────────────────\n*Subtotal:* R$ ${sub.toFixed(2)}\n`;
            // Cupom digitado ou oferta pessoal automática (fidelidade/sorteio/cortesia) que
            // esteja valendo nesse pedido — usa a MESMA função de quem monta a tela de
            // revisão do cliente, pra nunca ficar divergente entre o que o cliente vê antes
            // de confirmar e o que fica registrado no pedido pro lojista.
            const beneficiosPedido = montarBeneficiosAplicados(desconto, tipo ? tipo.value : null);
            beneficiosPedido.forEach(b => {
                if (b.tipo === 'desconto') msg += `*Desconto (${b.origem}):* -R$ ${b.valor.toFixed(2)}\n`;
                else if (b.tipo === 'frete') msg += `*Cupom/Oferta (${b.origem}):* 🚚 Frete grátis\n`;
                else if (b.tipo === 'brinde') msg += `*Cupom/Oferta (${b.origem}):* 🎁 Brinde - ${b.nomeItem || ''}\n`;
            });
            if(tipo && tipo.value === 'entrega') msg += `*Taxa Entrega:* R$ ${frete.toFixed(2)}\n`;
            if(acrescimo > 0) msg += `*Taxa maquininha:* R$ ${acrescimo.toFixed(2)}\n`;
            msg += `*TOTAL:* R$ ${totalFinal.toFixed(2)}`;
            if(observacoes) msg += `\n──────────────────\n*Observações:* ${observacoes}`;

            const pedidoParaHistorico = {
                clienteId: getClienteId(), 
                clienteNome: modoMesaAtivo ? (modoGarcomAtivo ? `${nomeMesa(mesaAtual)} (lançado por ${garcomLogado?.nome || garcomLogado?.login || 'garçom'})` : `${clienteAtual.nome} (${nomeMesa(mesaAtual)})`) : clienteAtual.nome, 
                whatsapp: clienteAtual.whats,
                endereco: enderecoCompleto, 
                cidade: cidade || '',
                bairro: bairro || '',
                numeroMesa: modoMesaAtivo ? mesaAtual : null,
                origemGarcom: modoGarcomAtivo ? (garcomLogado?.login || null) : null,
                itens: carrinho.map(i => `${i.nome} x${i.quantidade}`),
                itensOriginais: carrinho.map(i => ({ id:i.id, nome:i.nome, quantidade:i.quantidade, preco:i.preco, comboOferta: i.comboOferta || false, precoOriginalCombo: i.precoOriginalCombo || null })),
                subtotalProdutos: sub,
                total: totalFinal, 
                freteValor: frete,  // O que o cliente paga (pode ser R$ 0,00)
                freteValorReal: (tipo && tipo.value === 'entrega') ? calcularFreteReal() : 0,  // O que o entregador recebe (sempre real)
                metodo, 
                cupomCodigo: cupomAplicado ? cupomAplicado.codigo : null,
                descontoValor: desconto,
                beneficiosAplicados: beneficiosPedido,
                taxaPlataformaPercentual: taxaPlataformaPercentual,
                taxaPlataformaValor: taxaPlataformaValor,
                valorLiquidoLojista: valorLiquidoLojista,
                statusRepasse: dadosPagamentoExtra.mpPaymentId ? "pago_online" : "pendente",
                pagamentoOnline: !!dadosPagamentoExtra.mpPaymentId,
                mpPaymentId: dadosPagamentoExtra.mpPaymentId || null,
                mpStatus: dadosPagamentoExtra.mpStatus || null,
                mpExternalReference: dadosPagamentoExtra.externalReference || null,
                data: dataFormatada, 
                hora: horaFormatada,
                tipoEntrega: tipo ? tipo.value : 'entrega', 
                observacoes: observacoes || null,
                trocoPara: trocoPara || null,
                status: "Em preparo"
            };
            salvarPedidoNoHistorico(pedidoParaHistorico);
            if(cupomAplicado) {
                const cIdx = cupons.findIndex(c => c.codigo === cupomAplicado.codigo);
                if(cIdx > -1) { cupons[cIdx].usosCount = (cupons[cIdx].usosCount || 0) + 1; czkSave("czk_cupons", cupons); }
            }
            consumirOfertaPessoalCliente(getClienteId(), pedidoParaHistorico);
            cupomAplicado = null;
            carrinho = [];
            combosOfertaDispensadosSessao = []; 
            const campoObs = document.getElementById("input-observacoes-pedido"); if(campoObs) campoObs.value = "";
            const campoTrocoEntrega = document.getElementById("input-troco-entrega"); if(campoTrocoEntrega) campoTrocoEntrega.value = "";
            const campoTrocoApp = document.getElementById("input-troco-app"); if(campoTrocoApp) campoTrocoApp.value = "";
            atualizarTotal(); 
            fecharModalCarrinho();
            document.getElementById("numero-pedido-enviado").innerText = formatarNumeroPedido(pedidoParaHistorico);
            if (tipo && tipo.value === 'mesa') {
                // Mesa: sem tela extra de confirmação — o "ok" já foi dado na tela "Confira seu pedido".
                // Só atualiza o total corrente da comanda (badge visível no cardápio) e volta direto pra lá.
                atualizarBadgeComandaMesaCliente();
                if (modoMesaVolante) {
                    // Exceção: no tablet volante não existiu tela de confirmação prévia (o pedido
                    // já foi enviado direto após o QR), então mostra aqui a confirmação de que
                    // deu certo e qual mesa foi identificada.
                    exibirTelaPedidoEnviado(pedidoParaHistorico);
                    document.getElementById("modal-pedido-enviado").style.display = "flex";
                }
            } else {
                exibirTelaPedidoEnviado(pedidoParaHistorico);
                document.getElementById("modal-pedido-enviado").style.display = "flex";
            }
        }
        // Preenche a tela de "pedido enviado" — no modo mesa mostra o total corrente da
        // comanda (a soma de tudo que já foi pedido naquela mesa) e o botão "Pedir mais"
        // (fica no mesmo cardápio, sem tela de acompanhamento de entrega/mapa).
                function exibirTelaPedidoEnviado(pedido) {
            const modalEnviado = document.getElementById("modal-pedido-enviado");
            if(modalEnviado && modalEnviado.parentElement && modalEnviado.parentElement.id === "app-shell") {
                document.body.appendChild(modalEnviado);
            }
            const tituloEl = document.getElementById("titulo-pedido-enviado");
            const msgEl = document.getElementById("msg-pedido-enviado");
            const blocoComanda = document.getElementById("bloco-comanda-pedido-enviado");
            const btnPedirMais = document.getElementById("btn-pedir-mais-enviado");
            const btnVoltarMesas = document.getElementById("btn-voltar-mesas-enviado");
            if(pedido.tipoEntrega === 'mesa') {
                tituloEl.innerText = modoMesaVolante ? `Pedido enviado — Mesa identificada pelo QR!` : "Pedido enviado pra cozinha!";
                if(modoGarcomAtivo) msgEl.innerText = "Já entrou na comanda dessa mesa. Você pode lançar mais itens pra ela ou voltar pra lista de mesas.";
                else if(modoMesaVolante) msgEl.innerText = `O QR Code identificou a ${nomeMesa(mesaAtual)} e o pedido já foi direto pra cozinha. Pode lançar mais itens pra essa mesa ou liberar o tablet pra próxima.`;
                else msgEl.innerText = "Já entrou na sua comanda. Quer pedir mais alguma coisa, é só continuar navegando no cardápio.";
                const comanda = comandas.find(c => String(c.mesa) === String(mesaAtual) && c.status === 'aberta');
                document.getElementById("comanda-mesa-nome-enviado").innerText = nomeMesa(mesaAtual);
                document.getElementById("comanda-total-enviado").innerText = `R$ ${(comanda ? comanda.total : pedido.total).toFixed(2)}`;
                blocoComanda.classList.remove("hidden");
                btnPedirMais.classList.toggle("hidden", modoGarcomAtivo === true);
                btnVoltarMesas.classList.toggle("hidden", modoGarcomAtivo !== true && modoMesaVolante !== true);
                if(modoMesaVolante) {
                    btnVoltarMesas.classList.remove("hidden");
                    btnVoltarMesas.innerHTML = `<i class="ph ph-camera mr-1"></i> Próxima mesa`;
                    btnVoltarMesas.onclick = function() { fecharModalPedidoEnviado(); resetarParaProximaMesaVolante(); };
                } else {
                    btnVoltarMesas.innerHTML = `<i class="ph ph-squares-four mr-1"></i> Voltar às mesas`;
                    btnVoltarMesas.onclick = function() { fecharModalPedidoEnviado(); voltarParaPainelGarcom(); };
                }
            } else {
                tituloEl.innerText = "Pedido enviado!";
                msgEl.innerText = "Seu pedido foi recebido e já está sendo preparado. Você será notificado sobre as próximas etapas.";
                blocoComanda.classList.add("hidden");
                btnPedirMais.classList.add("hidden");
                btnVoltarMesas.classList.add("hidden");
            }
        }
        function fecharModalPedidoEnviado() { document.getElementById("modal-pedido-enviado").style.display = "none"; }

        // =========================================================================
        //  MERCADO PAGO - Card Payment Brick (formulário de cartão embutido na
        //  própria tela do restaurante, sem redirecionar o cliente pra fora)
        // =========================================================================

        // Mostra/esconde o formulário de cartão de acordo com a forma de pagamento escolhida.
        async function atualizarExibicaoBrickCartao() {
            const btnConfirmar = document.getElementById("btn-confirmar-pedido");
            if(obterModoPagamento() !== 'app') {
                document.getElementById("mp-cardbrick-wrap")?.classList.add("hidden");
                if(btnConfirmar) btnConfirmar.classList.remove("hidden");
                return;
            }
            const metodo = document.getElementById("tipo-pagamento").value;
            const wrap = document.getElementById("mp-cardbrick-wrap");
            const ehCartao = metodo === "Cartão Crédito" || metodo === "Cartão Débito";
            const erroEl = document.getElementById("mp-brick-erro");
            if(erroEl) erroEl.classList.add("hidden");

            if(!ehCartao) {
                wrap.classList.add("hidden");
                if(metodo === "PIX") btnConfirmar.classList.add("hidden");
                else btnConfirmar.classList.remove("hidden");
                await desmontarCardBrick();
                return;
            }
            // Carrega o SDK do Mercado Pago só agora, na primeira vez que o cliente escolheu cartão
            if(!mp) {
                btnConfirmar.classList.add("hidden");
                wrap.classList.remove("hidden");
                const containerBrick = document.getElementById("cardPaymentBrick_container");
                if(containerBrick) containerBrick.innerHTML = `<p class="text-white/60 text-sm text-center py-6"><i class="ph ph-spinner-gap czk-ic-spin mr-2"></i> Carregando formulário de pagamento...</p>`;
                await czkCarregarMercadoPago();
            }
            if(!mp) {
                wrap.classList.add("hidden");
                btnConfirmar.classList.remove("hidden");
                czkAlert("Pagamento com cartão online ainda não configurado (falta a chave pública do Mercado Pago). Escolha PIX ou Dinheiro por enquanto.");
                document.getElementById("tipo-pagamento").value = "PIX";
                atualizarTaxaMaquininha(); atualizarExibicaoPix();
                return;
            }
            const validado = validarPedidoAntesDeCobrar();
            if(!validado) {
                document.getElementById("tipo-pagamento").value = "PIX";
                atualizarTaxaMaquininha(); atualizarExibicaoPix();
                return;
            }
            btnConfirmar.classList.add("hidden");
            wrap.classList.remove("hidden");
            await montarCardBrick(metodo, validado);
        }

        async function desmontarCardBrick() {
            if(mpCardBrickController) {
                try { await mpCardBrickController.unmount(); } catch(e) {}
                mpCardBrickController = null;
            }
        }

        async function montarCardBrick(metodo, dadosEndereco) {
            await desmontarCardBrick();
            const container = document.getElementById("cardPaymentBrick_container");
            container.innerHTML = "";

            const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade),0);
            const frete = (dadosEndereco.tipo && dadosEndereco.tipo.value === 'entrega') ? calcularFrete() : 0;
            const acrescimo = 0; // pago pelo app: sem taxa de maquininha (a taxa agora é só pra "pagamento na entrega")
            const desconto = calcularDesconto(sub, frete);
            const totalFinal = sub + frete + acrescimo - desconto;

            try {
                mpCardBrickController = await mp.bricks().create("cardPayment", "cardPaymentBrick_container", {
                    initialization: { amount: totalFinal },
                    customization: { visual: { style: { theme: "dark" } } },
                    callbacks: {
                        onReady: () => {},
                        onSubmit: (cardFormData) => processarPagamentoCartaoBrick(cardFormData, metodo, dadosEndereco),
                        onError: (error) => {
                            console.error("[Mercado Pago Brick]", error);
                            mostrarErroBrick("Não foi possível carregar o formulário de cartão. Recarregue a página e tente novamente.");
                        }
                    }
                });
            } catch(e) {
                console.error("[Mercado Pago Brick]", e);
                mostrarErroBrick("Erro ao carregar o formulário de pagamento do Mercado Pago.");
            }
        }

        function mostrarErroBrick(msg) {
            const erroEl = document.getElementById("mp-brick-erro");
            if(erroEl) { erroEl.textContent = msg; erroEl.classList.remove("hidden"); }
        }

        // Chamado pelo próprio Brick quando o cliente toca em "Pagar".
        // Precisa retornar uma Promise: se rejeitar, o Brick mostra erro e deixa tentar de novo.
        function processarPagamentoCartaoBrick(cardFormData, metodo, dadosEndereco) {
            return new Promise(async (resolve, reject) => {
                const erroEl = document.getElementById("mp-brick-erro");
                if(erroEl) erroEl.classList.add("hidden");
                try {
                    const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade),0);
                    const frete = (dadosEndereco.tipo && dadosEndereco.tipo.value === 'entrega') ? calcularFrete() : 0;
                    const acrescimo = 0; // pago pelo app: sem taxa de maquininha (a taxa agora é só pra "pagamento na entrega")
                    const desconto = calcularDesconto(sub, frete);
                    const totalFinal = sub + frete + acrescimo - desconto;
                    const externalReference = 'pedido_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

                    const resp = await fetch(`${CZK_SUPABASE_URL}/functions/v1/processar-pagamento-mp`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${CZK_SUPABASE_KEY}`, 'apikey': CZK_SUPABASE_KEY },
                        body: JSON.stringify({
                            ...cardFormData,
                            transaction_amount: totalFinal,
                            description: 'Pedido CZK Maki',
                            external_reference: externalReference,
                            payer_email: (cardFormData.payer && cardFormData.payer.email) || (clienteAtual.email || 'sememail@czkmaki.com.br')
                        })
                    });

                    const data = await resp.json();

                    if(!resp.ok || !data.ok) {
                        throw new Error(data.erro || 'Pagamento recusado. Verifique os dados do cartão.');
                    }

                    if(data.status === 'rejected') {
                        mostrarErroBrick('❌ Pagamento recusado pelo Mercado Pago. Verifique os dados do cartão e tente novamente.');
                        reject();
                        return;
                    }

                    montarESalvarPedido(metodo, dadosEndereco, {
                        mpPaymentId: data.payment_id,
                        mpStatus: data.status,
                        externalReference
                    });
                    await desmontarCardBrick();
                    resolve();
                } catch(err) {
                    console.error('[Mercado Pago]', err);
                    mostrarErroBrick('Erro ao processar pagamento: ' + err.message);
                    reject();
                }
            });
        }
        function salvarPedidoNoHistorico(pedido) { pedido.id = Date.now(); pedido.numero = gerarNumeroPedido(); pedido.clienteId = getClienteId(); pedido.clienteNome = pedido.clienteNome || clienteAtual.nome; pedido.status = "Em preparo"; pedido.entregador = null; pedido.dataHoraAceite = null; pedido.dataHoraFinalizado = null; pedido.servidoEm = null; pedido.itensServidos = null; historicoPedidos.unshift(pedido); czkSave("czk_pedidos", historicoPedidos); if(pedido.tipoEntrega === 'mesa') vincularPedidoNaComanda(pedido); renderCozinhaPainel(); baixarEstoquePorPedido(pedido); inscreverClienteEmSorteiosPorPedido(pedido.clienteId, pedido.clienteNome); verificarSorteiosCliente(); renderHistorico(); renderPedidosAtivos(); renderPedidosDisponiveis(); if(adminLogado && document.getElementById("admin-panel").style.display === "block") exibirPopupNovoPedido(pedido.id); czkNotificarPush('admin', null, 'Novo pedido! 🍣', `${pedido.clienteNome} acabou de fazer um pedido de R$ ${pedido.total.toFixed(2)}.`, { pedidoId: pedido.id }); }

        // =========================================================================
        //  ADMIN: PEDIDOS, ENTREGAS, RELATÓRIOS
        // =========================================================================
        // Retorna a linha de endereço/retirada de um pedido: se for retirada no local, mostra um
        // aviso destacado (para a cozinha não preparar como se fosse entrega); senão, mostra o endereço.
        function czkLinhaEnderecoPedido(p) {
            if(p.tipoEntrega === 'retirada') {
                return `<p class="text-sm font-bold text-orange-400"><i class="nxi-lu-store"></i> RETIRADA NO LOCAL — não sai para entrega</p>`;
            }
            return `<p class="text-sm text-white/60"><i class="ph ph-map-pin text-blue-400"></i> ${p.endereco}, ${p.cidade || ""}</p>`;
        }
        // Badge curto para exibir ao lado do número do pedido quando é retirada.
        function czkBadgeRetiradaPedido(p) {
            return p.tipoEntrega === 'retirada' ? ` <span class="bg-orange-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full align-middle"><i class="nxi-lu-store"></i> RETIRADA</span>` : '';
        }
        // ===== OPÇÕES AVANÇADAS DE PEDIDOS =====
        function abrirMenuOpcoes(pedidoId, event) {
            event.stopPropagation();
            const menu = document.getElementById(`menu-opcoes-${pedidoId}`);
            if(menu) {
                menu.style.display = menu.style.display === 'none' ? 'flex' : 'none';
            }
        }
        function fecharMenuOpcoes(pedidoId) {
            const menu = document.getElementById(`menu-opcoes-${pedidoId}`);
            if(menu) menu.style.display = 'none';
        }
        
        function renderOpcoesPedido(pedidoId) {
            return `<div id="menu-opcoes-${pedidoId}" style="display: none; position: absolute; top: 40px; right: 0; background: white; border: 1px solid #ccc; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); z-index: 100; min-width: 220px; flex-direction: column;" class="absolute">
                <button onclick="czkEditarPedido(${pedidoId})" style="padding: 10px 14px; text-align: left; border: none; background: transparent; cursor: pointer; font-size: 13px; color: #333; display: flex; align-items: center; gap: 10px;" onmouseover="this.style.background='#f0f0f0'" onmouseout="this.style.background='transparent'">
                    <span>✏️</span> Editar pedido
                </button>
                <button onclick="abrirChatCliente(${pedidoId})" style="padding: 10px 14px; text-align: left; border: none; background: transparent; cursor: pointer; font-size: 13px; color: #333; display: flex; align-items: center; gap: 10px;" onmouseover="this.style.background='#f0f0f0'" onmouseout="this.style.background='transparent'">
                    <span>💬</span> Abrir Chat c/ Cliente
                </button>
                <button onclick="abrirAjustePrazo(${pedidoId})" style="padding: 10px 14px; text-align: left; border: none; background: transparent; cursor: pointer; font-size: 13px; color: #333; display: flex; align-items: center; gap: 10px;" onmouseover="this.style.background='#f0f0f0'" onmouseout="this.style.background='transparent'">
                    <span>⏱️</span> Ajustar Prazo de Preparo
                </button>
                <button onclick="forcarCancelamentoAdmin(${pedidoId})" style="padding: 10px 14px; text-align: left; border: none; background: transparent; cursor: pointer; font-size: 13px; color: #d32f2f; display: flex; align-items: center; gap: 10px;" onmouseover="this.style.background='#ffebee'" onmouseout="this.style.background='transparent'">
                    <span>🚫</span> Forçar Cancelamento Admin
                </button>
                <button onclick="abrirNotaInterna(${pedidoId})" style="padding: 10px 14px; text-align: left; border: none; background: transparent; cursor: pointer; font-size: 13px; color: #333; display: flex; align-items: center; gap: 10px;" onmouseover="this.style.background='#f0f0f0'" onmouseout="this.style.background='transparent'">
                    <span>📝</span> Adicionar Nota Interna
                </button>
                <button onclick="definirPrioridadeAlta(${pedidoId})" style="padding: 10px 14px; text-align: left; border: none; background: transparent; cursor: pointer; font-size: 13px; color: #ff9800; display: flex; align-items: center; gap: 10px;" onmouseover="this.style.background='#fff3e0'" onmouseout="this.style.background='transparent'">
                    <span>⭐</span> Prioridade Alta
                </button>
            </div>`;
        }
        
        function abrirChatCliente(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(pedido) {
                czkAlert(`Abrindo chat com ${pedido.clienteNome}...`);
                fecharMenuOpcoes(pedidoId);
            }
        }
        function abrirAjustePrazo(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(pedido) {
                const novoPrazo = prompt(`Novo prazo de preparo (minutos):\nAtual: ${pedido.tempoPreparo || 20} min`, pedido.tempoPreparo || 20);
                if(novoPrazo && !isNaN(novoPrazo)) {
                    pedido.tempoPreparo = parseInt(novoPrazo);
                    czkAlert(`Prazo ajustado para ${novoPrazo} minutos! Cliente será notificado.`);
                    renderPedidosAtivos();
                }
                fecharMenuOpcoes(pedidoId);
            }
        }
        function forcarCancelamentoAdmin(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(pedido && confirm(`Cancelar pedido ${formatarNumeroPedido(pedido)} (${pedido.clienteNome})?`)) {
                atualizarStatusPedido(pedidoId, "Cancelado");
                czkAlert("Pedido cancelado pela administração!");
                renderPedidosAtivos();
            }
            fecharMenuOpcoes(pedidoId);
        }
        function abrirNotaInterna(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(pedido) {
                const nota = prompt("Nota interna para a cozinha:", pedido.notaInterna || "");
                if(nota !== null) {
                    pedido.notaInterna = nota;
                    czkAlert("Nota adicionada!");
                    renderPedidosAtivos();
                }
                fecharMenuOpcoes(pedidoId);
            }
        }
        function definirPrioridadeAlta(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(pedido) {
                pedido.prioridade = pedido.prioridade === 'alta' ? 'normal' : 'alta';
                czkAlert(pedido.prioridade === 'alta' ? "Pedido marcado como PRIORIDADE ALTA!" : "Prioridade removida");
                renderPedidosAtivos();
            }
            fecharMenuOpcoes(pedidoId);
        }

        // =========================================================================
        //  EM ANDAMENTO v2 — cards com cronômetro por urgência, filtro por tipo, resumo
        //  e edição de pedido. Mesmo padrão visual do Delivery (tokens --tk-*, dia/noite).
        //  Pedido novo = status "Em preparo"; em andamento = "Em produção" (ver czkStatusLabel).
        // =========================================================================
        let czkAndTipoFiltro = "todos";
        let czkAndEntSel = {}; // entregador escolhido em cada card (sobrevive ao redesenho da lista)
        const CZK_AND_NOVO_ATENCAO_MIN = 3; // "Aguardando aceite": amarelo em 3 min
        const CZK_AND_NOVO_ATRASO_MIN = 5;  // e vermelho em 5 min
        const CZK_AND_TIPOS = [["todos", "Todos"], ["entrega", "Delivery"], ["retirada", "Retirada"], ["mesa", "Balcão"]];
        const czkAndBRL = v => "R$ " + (Number(v) || 0).toFixed(2).replace(".", ",");
        function czkAndTipo(p) { return p.tipoEntrega === 'retirada' ? 'retirada' : (p.tipoEntrega === 'mesa' ? 'mesa' : 'entrega'); }
        function czkAndRotuloTipo(t) { return ({ entrega: "Delivery", retirada: "Retirada", mesa: "Balcão" })[t] || "Delivery"; }
        // Duração legível: m:ss até 1h; depois "Xh YYmin"; depois "Xd Yh" (evita 6409:20 em pedido antigo)
        function czkFmtDur(ms) {
            const s = Math.max(0, Math.floor(ms / 1000));
            if(s < 3600) return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
            const h = Math.floor(s / 3600);
            if(h < 24) return h + "h " + ("0" + Math.floor(s % 3600 / 60)).slice(-2) + "min";
            return Math.floor(h / 24) + "d " + (h % 24) + "h";
        }
        function czkAndFmt(ms) { return czkFmtDur(ms); }
        // Cronômetro do card. Novo: tempo esperando o aceite. Em preparo: usa o MESMO cálculo da cozinha
        // (tempo padrão/por categoria e aviso de antecedência das configurações da cozinha).
        function czkAndTempo(p) {
            if(p.status === "Em preparo") {
                const ms = Date.now() - p.id, min = ms / 60000;
                const atrasado = min >= CZK_AND_NOVO_ATRASO_MIN;
                return { cls: atrasado ? "and-bad" : (min >= CZK_AND_NOVO_ATENCAO_MIN ? "and-warn" : "and-ok"), txt: "Aguardando aceite " + czkAndFmt(ms), restante: -min, atrasado };
            }
            const info = czkTempoCozinha(p);
            if(info.semPrazo) return { cls: "and-ok", txt: "Em preparo há " + czkAndFmt(info.decorridoMin * 60000), restante: info.restanteMin, atrasado: false };
            const ms = Math.abs(info.restanteMin) * 60000;
            return {
                cls: info.estado === 'tempo-atrasado' ? "and-bad" : (info.estado === 'tempo-atencao' ? "and-warn" : "and-ok"),
                txt: info.restanteMin > 0 ? "Faltam " + czkAndFmt(ms) + " para o prazo" : "Atrasado " + czkAndFmt(ms),
                restante: info.restanteMin, atrasado: info.estado === 'tempo-atrasado'
            };
        }
        function czkBadgeAlterado(p) {
            if(!p || !p.alterado) return '';
            const hora = p.alterado.em ? new Date(p.alterado.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
            const vezes = p.alterado.vezes > 1 ? ` (${p.alterado.vezes}x)` : '';
            return `<span class="and-tag and-tag-alt" title="Pedido editado${hora ? ' às ' + hora : ''}${p.alterado.totalOriginal != null ? ' · valor original ' + czkAndBRL(p.alterado.totalOriginal) : ''}">✏️ Alterado${vezes}</span>`;
        }
        function czkAndRenderFiltro() {
            const box = document.getElementById("andamento-filtro-tipo");
            if(!box) return;
            box.innerHTML = CZK_AND_TIPOS.map(([k, r]) => `<button type="button" class="dlv-f${czkAndTipoFiltro === k ? " on" : ""}" onclick="czkAndSetTipo('${k}')">${r}</button>`).join("");
        }
        function czkAndSetTipo(k) { czkAndTipoFiltro = k; renderPedidosAtivos(); }
        function czkAndRenderResumo() {
            const el = document.getElementById("andamento-resumo");
            if(!el) return;
            const ativos = historicoPedidos.filter(p => p.status === "Em preparo" || p.status === "Em produção" || p.status === "Cliente não encontrado");
            const novos = ativos.filter(p => p.status === "Em preparo").length;
            const atrasados = ativos.filter(p => czkAndTempo(p).atrasado).length;
            el.innerHTML = `<span class="dlv-pill"><b>${novos}</b> novos</span><span class="dlv-pill"><b>${ativos.length - novos}</b> em preparo</span><span class="dlv-pill${atrasados ? " dlv-pill-bad" : ""}"><b>${atrasados}</b> atrasados</span>`;
        }
        function czkAndCardHTML(p) {
            const e = czkEscMini, t = czkAndTempo(p), tipo = czkAndTipo(p);
            const novo = p.status === "Em preparo", cnf = p.status === "Cliente não encontrado";
            const taxa = tipo === 'entrega' ? (Number(p.freteValor) || 0) : 0;
            const itens = (p.itens || []).map(i => '<div>• ' + e(i).replace(/(\sx\d+)$/, '<b>$1</b>') + '</div>').join('');
            const linhas = [];
            if(tipo === 'entrega') {
                const real = czkTaxaRealEntregador(p);
                if(taxa === 0 && real > 0) linhas.push(`Taxa (cliente): R$ 0,00 (grátis) · entregador recebe ${czkAndBRL(real)}`);
                else if(taxa > 0 && real !== taxa) linhas.push(`Entregador recebe ${czkAndBRL(real)}`);
            }
            if(p.trocoPara) linhas.push(`Troco para: R$ ${e(p.trocoPara)}`);
            (p.beneficiosAplicados || []).forEach(b => {
                if(b.tipo === 'desconto') linhas.push(`<span class="and-ben">Desconto aplicado: -${czkAndBRL(b.valor)} · ${e(b.origem)}</span>`);
                else if(b.tipo === 'frete') linhas.push(`<span class="and-ben">Frete grátis · ${e(b.origem)}</span>`);
                else if(b.tipo === 'brinde') linhas.push(`<span class="and-ben">Brinde: ${e(b.nomeItem || '')} · ${e(b.origem)}</span>`);
            });
            if(p.observacoes) linhas.push(`<b>Obs:</b> ${e(p.observacoes)}`);
            if(p.notaInterna) linhas.push(`<b>Nota interna:</b> ${e(p.notaInterna)}`);
            const local = tipo === 'retirada' ? 'Retirada no local — não sai para entrega'
                : (tipo === 'mesa' ? e(nomeMesa(p.numeroMesa)) + (p.nomeGarcom ? ' · garçom ' + e(p.nomeGarcom) : '')
                : e(p.endereco || '—') + (p.cidade ? ', ' + e(p.cidade) : ''));
            const ent = czkAndEntSel[p.id] || "";
            const btnPrint = `<button type="button" class="and-btn" onclick="imprimirPedido(${p.id})"><i class="ph ph-printer"></i> Imprimir</button>`;
            let acts;
            if(novo) {
                acts = `<button type="button" class="and-btn am" onclick="aceitarPedidoAdmin(${p.id})"><i class="ph ph-check"></i> Aceitar pedido</button>` + btnPrint;
            } else if(tipo === 'entrega') {
                acts = `<button type="button" class="and-btn ok" onclick="finalizarPedidoAdmin(${p.id})"><i class="ph ph-checks"></i> Pedido pronto</button>`
                    + `<select id="entregador-direto-${p.id}" class="and-btn and-sel" aria-label="Entregador" onchange="czkAndEntSel[${p.id}]=this.value"><option value="">Selecione o entregador...</option>${entregadores.map(x => `<option value="${e(x.login)}"${ent === x.login ? " selected" : ""}>${e(x.login)}</option>`).join("")}</select>`
                    + `<button type="button" class="and-btn p" onclick="entregarParaEntregadorAdmin(${p.id})"><i class="ph ph-moped"></i> Entregar p/</button>`
                    + `<button type="button" class="and-btn and-ico" title="Imprimir" aria-label="Imprimir" onclick="imprimirPedido(${p.id})"><i class="ph ph-printer"></i></button>`;
            } else if(tipo === 'mesa') {
                acts = `<button type="button" class="and-btn ok" onclick="finalizarPedidoAdmin(${p.id})"><i class="ph ph-checks"></i> Pedido pronto</button>`
                    + `<select id="garcom-direto-${p.id}" class="and-btn and-sel" aria-label="Garçom"><option value="">Selecione o garçom...</option>${garcons.map(g => `<option value="${e(g.login)}">${e(g.nome || g.login)}</option>`).join("")}</select>`
                    + `<button type="button" class="and-btn p" onclick="atribuirAoGarcomAdmin(${p.id})"><i class="nxi-lu-concierge-bell"></i> Atribuir</button>` + btnPrint;
            } else {
                acts = `<button type="button" class="and-btn ok" onclick="finalizarPedidoAdmin(${p.id})"><i class="ph ph-checks"></i> Pedido pronto</button>` + btnPrint;
            }
            const servir = (tipo === 'mesa' && !novo) ? `<div class="and-servir"><button type="button" class="and-btn" onclick="toggleItensAndamento(${p.id})"><i class="nxi-lu-concierge-bell"></i> ${andamentoItensExpandidos[p.id] ? 'Esconder itens' : 'Servir itens'}</button>${andamentoItensExpandidos[p.id] ? `<div style="margin-top:8px">${gerarStatusItensPedidosMesaHTML([p])}</div>` : ''}</div>` : '';
            return `<article class="and-card ${t.cls}" data-pid="${p.id}">`
                + `<div class="and-kb" role="button" tabindex="0" aria-label="Mais opções" onclick="abrirMenuOpcoes(${p.id}, event)">⋮${renderOpcoesPedido(p.id)}</div>`
                + (p.cancelamentoPendente ? `<p class="and-ban"><i class="ph ph-warning"></i> Cliente solicitou cancelamento — veja a aba Cancelamentos</p>` : '')
                + (cnf ? `<p class="and-ban"><i class="nxi-lu-user-x"></i> O entregador não encontrou o cliente — pedido voltou pra loja. Reatribua um entregador ou entre em contato.</p>` : '')
                + `<div class="and-hd"><p class="and-tt"><small>${e(formatarNumeroPedido(p))}</small>${e(p.clienteNome || p.cliente || '')}<span class="and-tag">${czkAndRotuloTipo(tipo)}</span>${czkBadgeAlterado(p)}${p.prioridade === 'alta' ? '<span class="and-tag and-tag-prio">⭐ Prioridade</span>' : ''}</p>`
                + `</div>`
                + `<div class="and-row"><span class="and-timer"><i></i><span class="and-tm">${t.txt}</span></span><span class="and-st">${e(czkStatusLabel(p.status))}</span></div>`
                + `<div><p class="and-addr">${local}</p><p class="and-meta"><span>${e(p.whatsapp || '—')}</span><span>${e(p.metodo || '—')}</span></p>${linhas.length ? `<p class="and-meta and-ex">${linhas.map(l => `<span>${l}</span>`).join('')}</p>` : ''}</div>`
                + `<div class="and-itens">${itens}</div>`
                + `<div class="and-tot">${taxa > 0 ? `<span>Taxa de entrega: ${czkAndBRL(taxa)}</span>` : ''}<span class="and-tot-v">${p.alterado ? `<small>antes ${czkAndBRL(p.alterado.totalOriginal)}</small>` : ''}Total<b>${czkAndBRL(p.total)}</b></span></div>`
                + `<div class="and-acts">${acts}</div>${servir}</article>`;
        }
        function renderPedidosAtivos() {
            if(typeof czkAvisosLimpar === 'function') czkAvisosLimpar();
            czkAndRenderFiltro();
            czkAndRenderResumo();
            const termoBusca = (document.getElementById("busca-pedidos-ativos")?.value || "").trim().toLowerCase();
            const bateComBusca = (p) => {
                if(!termoBusca) return true;
                const alvo = [
                    p.clienteNome || '',
                    p.whatsapp || '',
                    p.endereco || '',
                    p.cidade || '',
                    formatarNumeroPedido(p),
                    p.tipoEntrega === 'retirada' ? 'retirada' : 'entrega',
                    (p.itens || []).join(' ')
                ].join(' | ').toLowerCase();
                return alvo.includes(termoBusca);
            };
            const passa = (p) => bateComBusca(p) && (czkAndTipoFiltro === "todos" || czkAndTipo(p) === czkAndTipoFiltro);

            // mais urgentes no topo: novos = esperando há mais tempo; em andamento = menos tempo até o prazo
            const novos = historicoPedidos.filter(p => p.status === "Em preparo" && passa(p)).sort((a, b) => a.id - b.id);
            const andamento = historicoPedidos.filter(p => (p.status === "Em produção" || p.status === "Cliente não encontrado") && passa(p))
                .sort((a, b) => ((b.status === "Cliente não encontrado") - (a.status === "Cliente não encontrado")) || (czkAndTempo(a).restante - czkAndTempo(b).restante));

            const containerNovos = document.getElementById("lista-pedidos-novos");
            const contadorNovos = document.getElementById("contador-pedidos-novos");
            if(contadorNovos) contadorNovos.innerText = novos.length;
            if(containerNovos) containerNovos.innerHTML = novos.length === 0 ? "<p class='text-center text-white/50 py-4'>Nenhum pedido novo.</p>" : novos.map(czkAndCardHTML).join('');

            const container = document.getElementById("lista-pedidos-ativos");
            const contadorAndamento = document.getElementById("contador-pedidos-andamento");
            if(contadorAndamento) contadorAndamento.innerText = andamento.length;
            if(container) container.innerHTML = andamento.length === 0 ? "<p class='text-center text-white/50 py-4'>Nenhum pedido em andamento.</p>" : andamento.map(czkAndCardHTML).join('');

            if(typeof czkKbRender === 'function') czkKbRender(true);
        }

        // =====================================================================
        //  NEXO · Quadro de pedidos (kanban): Em análise · Em preparo · Pronto · Em entrega
        //  Só muda o visual/posição. Cada botão chama a MESMA função de antes:
        //  aceitarPedidoAdmin, finalizarPedidoAdmin, entregarParaEntregadorAdmin,
        //  atribuirAoGarcomAdmin, marcarPedidoRetiradoAdmin, abrirChatDelivery,
        //  imprimirPedido, forcarCancelamentoAdmin, abrirMenuOpcoes...
        // =====================================================================
        const CZK_KB_COLS = [
            { k: 'analise', n: 'Em análise', c: '#be123c' },
            { k: 'preparo', n: 'Em preparo', c: '#f2a81d' },
            { k: 'pronto',  n: 'Pronto',     c: '#1d4ed8' },
            { k: 'entrega', n: 'Em entrega', c: '#047857' }
        ];
        let czkKbSig = "";
        function czkKbColuna(p) {
            if(p.status === "Em preparo") return 'analise';          // pedido novo, aguardando aceite
            if(p.status === "Em produção") return 'preparo';
            if(p.status === "Pedido finalizado" || p.status === "Cliente não encontrado") {
                if(czkAndTipo(p) === 'mesa' && p.garcom) return null; // já foi pro garçom (aba Balcão)
                return 'pronto';
            }
            if(p.status === "Saiu para entrega") return 'entrega';
            return null;
        }
        function czkKbNoTurno(p) {
            const t = p.dataHoraAceite, w = czkJanelaTurno();
            return !t || (t >= w.inicio && t <= w.fim);
        }
        function czkKbFmt(ms) { return czkFmtDur(ms); }
        function czkKbChip(p) {
            const col = czkKbColuna(p);
            if(col === 'analise' || col === 'preparo') {
                const t = czkAndTempo(p);
                return { cls: t.cls === 'and-bad' ? 'r' : (t.cls === 'and-warn' ? 'y' : 'g'), txt: t.txt };
            }
            if(col === 'pronto') {
                if(p.status === "Cliente não encontrado") return { cls: 'r', txt: 'Cliente não encontrado' };
                if(!p.dataHoraPedidoPronto) return { cls: 'g', txt: 'Pronto' };
                return { cls: 'g', txt: 'Pronto há ' + czkKbFmt(Date.now() - p.dataHoraPedidoPronto) };
            }
            if(col === 'entrega') {
                if(!p.dataHoraAceite) return { cls: 'g', txt: 'Saiu para entrega' };
                const ms = Date.now() - p.dataHoraAceite, c = czkClasseRota(ms);
                return { cls: c === 'dlv-bad' ? 'r' : (c === 'dlv-warn' ? 'y' : 'g'), txt: czkTextoRota(ms) };
            }
            return { cls: 'g', txt: '' };
        }
        // ---- Modo dos cards (Resumido/Completo), aceite automático e popover de opções ----
        const CZK_KB_MODO_KEY = 'czkKbModoCards', CZK_KB_AUTO_KEY = 'czkKbAutoAceite';
        let czkKbModo = (() => { try { return localStorage.getItem(CZK_KB_MODO_KEY) === 'completo' ? 'completo' : 'resumido'; } catch(e) { return 'resumido'; } })();
        let czkKbExp = {};
        let czkKbAuto = (() => {
            const pad = { on: false, desde: 0, tipos: { entrega: true, retirada: true, mesa: true }, ignorarObs: true };
            try { const o = JSON.parse(localStorage.getItem(CZK_KB_AUTO_KEY) || 'null'); if(o && typeof o === 'object') return Object.assign(pad, o, { tipos: Object.assign(pad.tipos, o.tipos || {}) }); } catch(e) {}
            return pad;
        })();
        const czkKbAutoFeitos = {};
        function czkKbAutoSalvar() { try { localStorage.setItem(CZK_KB_AUTO_KEY, JSON.stringify(czkKbAuto)); } catch(e) {} }
        function czkKbAtualizarOpcoesUI() {
            const box = document.getElementById('kb-opcoes'); if(!box) return;
            box.classList.toggle('on', !!czkKbAuto.on);
            const b = document.getElementById('kb-auto-btn'); if(b) b.setAttribute('aria-pressed', czkKbAuto.on ? 'true' : 'false');
            const r = document.getElementById('kb-modo-resumido'), c = document.getElementById('kb-modo-completo');
            if(r) r.classList.toggle('on', czkKbModo === 'resumido');
            if(c) c.classList.toggle('on', czkKbModo === 'completo');
        }
        function czkKbOpcoesToggle(ev) {
            if(ev) ev.stopPropagation();
            const pop = document.getElementById('kb-opc-pop'), g = document.getElementById('kb-opc-btn'); if(!pop) return;
            const abrir = pop.hidden || pop.style.display === 'none';
            pop.hidden = !abrir; pop.style.display = abrir ? 'block' : 'none';
            if(g) g.classList.toggle('on', abrir);
        }
        function czkKbOpcoesFechar() {
            const pop = document.getElementById('kb-opc-pop'), g = document.getElementById('kb-opc-btn');
            if(pop) { pop.hidden = true; pop.style.display = 'none'; } if(g) g.classList.remove('on');
        }
        document.addEventListener('click', ev => { if(!ev.target.closest || !ev.target.closest('#kb-opcoes')) czkKbOpcoesFechar(); });
        function czkKbSetModo(m) {
            czkKbModo = m === 'completo' ? 'completo' : 'resumido';
            try { localStorage.setItem(CZK_KB_MODO_KEY, czkKbModo); } catch(e) {}
            czkKbExp = {};
            czkKbAtualizarOpcoesUI(); czkKbRender(true);
        }
        // clique no card (fora de botões/seletores/menu) expande ou recolhe os detalhes
        function czkKbToggleCard(id, ev) {
            if(ev && ev.target && ev.target.closest && ev.target.closest('button,select,input,a,label,.kb-more,[id^="menu-opcoes-"]')) return;
            if(czkKbModo === 'completo') return;
            czkKbExp[id] = !czkKbExp[id];
            czkKbRender(true);
        }
        function czkKbAutoToggle() {
            czkKbAuto.on = !czkKbAuto.on;
            if(czkKbAuto.on) czkKbAuto.desde = Date.now(); // só pedidos que chegarem depois de ligar
            czkKbAutoSalvar(); czkKbAtualizarOpcoesUI();
            if(czkKbAuto.on) czkKbAutoAceitar();
        }
        function czkKbAutoAceitar() {
            if(!czkKbAuto.on || typeof adminLogado === 'undefined' || !adminLogado || typeof historicoPedidos === 'undefined') return;
            historicoPedidos.slice().forEach(p => {
                if(czkKbColuna(p) !== 'analise' || p.id < czkKbAuto.desde || czkKbAutoFeitos[p.id]) return;
                if(!czkKbAuto.tipos[czkAndTipo(p)]) return;
                if(czkKbAuto.ignorarObs && String(p.observacoes || '').trim()) return;
                if(p.cancelamentoPendente) return;
                czkKbAutoFeitos[p.id] = 1;
                aceitarPedidoAdmin(p.id);
                window.czkAviso?.('success', 'Aceite automático', 'Pedido ' + formatarNumeroPedido(p) + ' aceito', 'aceite-' + p.id, 8000);
            });
        }
        function czkKbAutoRegras() {
            czkKbOpcoesFechar();
            const velho = document.getElementById('kb-auto-modal'); if(velho) velho.remove();
            const t = czkKbAuto.tipos, m = document.createElement('div');
            m.id = 'kb-auto-modal'; m.className = 'kb-modal';
            m.innerHTML = '<div class="kb-modal-c" role="dialog" aria-label="Config do aceite automático"><h3>Config do aceite automático</h3>'
                + '<p>Com o aceite automático ligado, só pedidos que chegarem depois de ligar são aceitos, e apenas se passarem nas regras abaixo.</p>'
                + '<div class="kb-modal-sub">Aceitar pedidos de</div>'
                + '<label><input type="checkbox" data-t="entrega"' + (t.entrega ? ' checked' : '') + '> Delivery</label>'
                + '<label><input type="checkbox" data-t="retirada"' + (t.retirada ? ' checked' : '') + '> Retirada</label>'
                + '<label><input type="checkbox" data-t="mesa"' + (t.mesa ? ' checked' : '') + '> Balcão</label>'
                + '<div class="kb-modal-sub">Exceções</div>'
                + '<label><input type="checkbox" data-o="obs"' + (czkKbAuto.ignorarObs ? ' checked' : '') + '> Não aceitar pedidos com observação do cliente</label>'
                + '<button type="button" class="kb-modal-ok">Fechar</button></div>';
            document.body.appendChild(m);
            m.addEventListener('click', ev => { if(ev.target === m || ev.target.classList.contains('kb-modal-ok')) m.remove(); });
            m.addEventListener('change', ev => {
                const el = ev.target;
                if(el.dataset.t) czkKbAuto.tipos[el.dataset.t] = el.checked;
                if(el.dataset.o === 'obs') czkKbAuto.ignorarObs = el.checked;
                czkKbAutoSalvar();
            });
        }
        setInterval(czkKbAutoAceitar, 3000);
        // ---- Quadro: ícones, nome abreviado, total e card compacto (mockup) ----
        const CZK_KB_ICO = {
            pen: '<path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4"/>',
            note: '<path d="M6 3h9l4 4v14H6V3ZM15 3v4h4M9 12h7M9 16h7"/>',
            gift: '<path d="M3 8h18v4H3V8ZM5 12v9h14v-9M12 8v13M12 8c-2 0-4-1-4-3s3-2 4 3c1-5 4-5 4-3s-2 3-4 3Z"/>',
            star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>'
        };
        function czkKbIco(nome, titulo) {
            const t = czkEscMini(titulo);
            return '<svg class="kb-fi" viewBox="0 0 24 24" role="img" aria-label="' + t + '"><title>' + t + '</title>' + CZK_KB_ICO[nome] + '</svg>';
        }
        // "Deoclides Lourenço Alves Júnior" -> "Deoclides L. A. Júnior"
        function czkKbNomeAbrev(nome) {
            const t = String(nome || '').trim().split(/\s+/).filter(Boolean);
            if(t.length <= 2) return t.join(' ');
            const lig = /^(d[aeo]s?|e)$/i;
            const meio = t.slice(1, -1).filter(x => !lig.test(x)).map(x => x.charAt(0).toUpperCase() + '.');
            return [t[0]].concat(meio, [t[t.length - 1]]).join(' ');
        }
        // total do pedido; se vier zerado/sem valor, recompõe pelos campos de valores
        function czkKbTotal(p) {
            const t = Number(p.total);
            if(t > 0) return t;
            const calc = (Number(p.subtotalProdutos) || 0) + (Number(p.freteValor) || 0) - (Number(p.descontoValor) || 0);
            return calc > 0 ? Math.round(calc * 100) / 100 : (t || 0);
        }
        function czkKbCard(p, col) {
            const e = czkEscMini, id = p.id, tipo = czkAndTipo(p), chip = czkKbChip(p);
            const completo = czkKbModo === 'completo' || !!czkKbExp[id];
            const nomeFull = String(p.clienteNome || p.cliente || '');
            const taxa = tipo === 'entrega' ? (Number(p.freteValor) || 0) : 0;
            const its = p.itens || [];
            // ícones (alterado, nota, brinde, prioridade) com dica
            const ic = [];
            if(p.alterado) {
                const hora = p.alterado.em ? new Date(p.alterado.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
                ic.push(czkKbIco('pen', 'Pedido alterado' + (hora ? ' às ' + hora : '') + (p.alterado.vezes > 1 ? ' (' + p.alterado.vezes + 'x)' : '') + (p.alterado.totalOriginal != null ? ' · valor original ' + czkAndBRL(p.alterado.totalOriginal) : '')));
            }
            const notas = [];
            if(p.observacoes) notas.push('Observação: ' + p.observacoes);
            if(p.notaInterna) notas.push('Nota interna: ' + p.notaInterna);
            if(notas.length) ic.push(czkKbIco('note', notas.join(' | ')));
            const brindes = (p.beneficiosAplicados || []).filter(b => b.tipo === 'brinde');
            if(brindes.length) ic.push(czkKbIco('gift', 'Brinde: ' + brindes.map(b => b.nomeItem || '').join(', ')));
            if(p.prioridade === 'alta') ic.push(czkKbIco('star', 'Prioridade alta'));
            // endereço / pagamento / itens
            const local = tipo === 'retirada' ? 'Retirada no local'
                : (tipo === 'mesa' ? e(nomeMesa(p.numeroMesa)) + (p.nomeGarcom ? ' · garçom ' + e(p.nomeGarcom) : '')
                : e(p.endereco || '—') + (p.cidade ? ', ' + e(p.cidade) : ''));
            const pag = tipo === 'mesa' ? 'pagar no caixa' : (p.metodo ? e(p.metodo) : '');
            const entregador = (col === 'entrega' && p.entregador) ? ' · Entregador <b>' + e(czkNomeEntregador(p.entregador)) + '</b>' : '';
            const itCompacto = !its.length ? '' : (its.length === 1 ? '• ' + e(its[0])
                : '• ' + e(String(its[0]).replace(/\s+x\d+$/, '')) + ' +' + (its.length - 1) + (its.length - 1 === 1 ? ' item' : ' itens'));
            let corpo = '<div class="kb-ln"><b>' + local + '</b>' + (pag ? ' · ' + pag : '') + entregador + '</div>';
            if(!completo) {
                if(itCompacto) corpo += '<div class="kb-ln">' + itCompacto + '</div>';
            } else {
                const meta = [];
                if(p.whatsapp) meta.push('<b>' + e(p.whatsapp) + '</b>');
                if(p.trocoPara) meta.push('Troco p/ R$ ' + e(p.trocoPara));
                const det = [];
                if(meta.length) det.push(meta.join(' · '));
                if(p.observacoes) det.push('<b>Obs.:</b> ' + e(p.observacoes));
                if(p.notaInterna) det.push('<b>Nota:</b> ' + e(p.notaInterna));
                (p.beneficiosAplicados || []).forEach(b => {
                    if(b.tipo === 'desconto') det.push('<span class="kb-ben">Desconto: -' + czkAndBRL(b.valor) + ' · ' + e(b.origem) + '</span>');
                    else if(b.tipo === 'frete') det.push('<span class="kb-ben">Frete grátis · ' + e(b.origem) + '</span>');
                    else if(b.tipo === 'brinde') det.push('<span class="kb-ben">Brinde: ' + e(b.nomeItem || '') + ' · ' + e(b.origem) + '</span>');
                });
                if(col === 'entrega' && tipo === 'entrega') det.push('Entregador recebe ' + czkAndBRL(czkTaxaRealEntregador(p)));
                else if(taxa > 0) det.push('Taxa ' + czkAndBRL(taxa));
                if(p.alterado) det.push('Antes: ' + czkAndBRL(p.alterado.totalOriginal));
                if(det.length) corpo += '<div class="kb-det">' + det.join('<br>') + '</div>';
                if(its.length) corpo += '<div class="kb-itens">' + its.map(i => '• ' + e(i).replace(/(\sx\d+)$/, '<b>$1</b>')).join('<br>') + '</div>';
            }
            // botões: uma linha só, Imprimir sempre só com ícone
            const btnImpIco = '<button type="button" class="kb-b ic" title="Imprimir" aria-label="Imprimir" onclick="imprimirPedido(' + id + ')"><i class="ph ph-printer"></i></button>';
            const btnRec = '<button type="button" class="kb-b" onclick="forcarCancelamentoAdmin(' + id + ')">Recusar</button>';
            let acts = '';
            if(col === 'analise') {
                acts = btnRec + '<button type="button" class="kb-b am" onclick="aceitarPedidoAdmin(' + id + ')">Aceitar</button>' + btnImpIco;
            } else if(col === 'preparo') {
                acts = btnRec + '<button type="button" class="kb-b p" onclick="finalizarPedidoAdmin(' + id + ')">Avançar →</button>' + btnImpIco;
            } else if(col === 'pronto') {
                if(tipo === 'entrega') {
                    const ent = czkAndEntSel[id] || "";
                    acts = '<button type="button" class="kb-b p" onclick="czkKbDespachar(' + id + ')">Despachar</button>'
                        + '<select id="entregador-direto-' + id + '" class="kb-sel" aria-label="Entregador" onchange="czkAndEntSel[' + id + ']=this.value"><option value="">Entregador...</option>'
                        + entregadores.map(x => '<option value="' + e(x.login) + '"' + (ent === x.login ? ' selected' : '') + '>' + e(x.login) + '</option>').join('') + '</select>'
                        + '<button type="button" class="kb-b p ic" title="Entregar para o entregador selecionado" aria-label="Entregar para o entregador selecionado" onclick="entregarParaEntregadorAdmin(' + id + ')"><i class="ph ph-moped"></i></button>' + btnImpIco;
                } else if(tipo === 'mesa') {
                    acts = '<select id="garcom-direto-' + id + '" class="kb-sel" aria-label="Garçom"><option value="">Selecione o garçom...</option>'
                        + garcons.map(g => '<option value="' + e(g.login) + '">' + e(g.nome || g.login) + '</option>').join('') + '</select>'
                        + '<button type="button" class="kb-b p" onclick="atribuirAoGarcomAdmin(' + id + ')">Atribuir</button>' + btnImpIco;
                } else {
                    acts = '<button type="button" class="kb-b vd" onclick="marcarPedidoRetiradoAdmin(' + id + ')">Finalizar ✓</button>' + btnImpIco;
                }
            } else if(col === 'entrega') {
                acts = '<button type="button" class="kb-b ch" onclick="abrirChatDelivery(' + id + ')">Chat</button>'
                    + '<button type="button" class="kb-b vd" onclick="czkKbFinalizarEntrega(' + id + ')">Finalizar ✓</button>';
            }
            const servir = (tipo === 'mesa' && col !== 'analise') ? '<div class="kb-extra"><button type="button" class="kb-b pr" onclick="toggleItensAndamento(' + id + ')"><i class="nxi-lu-concierge-bell"></i> ' + (andamentoItensExpandidos[id] ? 'Esconder itens' : 'Servir itens') + '</button>' + (andamentoItensExpandidos[id] ? '<div style="margin-top:8px">' + gerarStatusItensPedidosMesaHTML([p]) + '</div>' : '') + '</div>' : '';
            return '<article class="kb-card' + (completo ? ' kb-exp' : '') + '" data-pid="' + id + '" onclick="czkKbToggleCard(' + id + ', event)">'
                + '<div class="kb-r1"><span class="kb-n">' + e(formatarNumeroPedido(p)) + '</span><span class="kb-nm" title="' + e(nomeFull) + '">' + e(czkKbNomeAbrev(nomeFull)) + '</span><span class="kb-tag">' + czkAndRotuloTipo(tipo) + '</span>' + ic.join('')
                + '<div class="kb-more" role="button" tabindex="0" aria-label="Mais opções" onclick="abrirMenuOpcoes(' + id + ', event)">⋮' + renderOpcoesPedido(id) + '</div></div>'
                + (p.cancelamentoPendente ? '<p class="kb-ban">Cliente pediu cancelamento — veja a aba Cancelamentos</p>' : '')
                + '<div class="kb-r2"><span class="kb-tm kb-' + chip.cls + '">' + chip.txt + '</span><span class="kb-tt"><small>Total</small>' + czkAndBRL(czkKbTotal(p)) + '</span></div>'
                + corpo
                + '<div class="kb-ac">' + acts + '</div>' + servir + '</article>';
        }
        const czkKbAtrasoSel = {};
        function czkKbRender(forcar) {
            const box = document.getElementById("kb-board");
            if(!box || typeof historicoPedidos === "undefined") return;
            czkKbAtualizarOpcoesUI();
            const termo = (document.getElementById("busca-pedidos-ativos")?.value || "").trim().toLowerCase();
            const passa = (p) => {
                if(czkAndTipoFiltro !== "todos" && czkAndTipo(p) !== czkAndTipoFiltro) return false;
                if(!termo) return true;
                return [p.clienteNome || '', p.whatsapp || '', p.endereco || '', p.cidade || '', formatarNumeroPedido(p), (p.itens || []).join(' ')].join(' | ').toLowerCase().includes(termo);
            };
            const dados = {}; CZK_KB_COLS.forEach(c => dados[c.k] = []);
            historicoPedidos.forEach(p => {
                const k = czkKbColuna(p);
                if(!k || !passa(p)) return;
                if(k === 'entrega' && !czkKbNoTurno(p)) return;
                dados[k].push(p);
            });
            dados.analise.sort((a, b) => a.id - b.id);
            dados.preparo.sort((a, b) => czkAndTempo(a).restante - czkAndTempo(b).restante);
            dados.pronto.sort((a, b) => (a.dataHoraPedidoPronto || a.id) - (b.dataHoraPedidoPronto || b.id));
            dados.entrega.sort((a, b) => (a.dataHoraAceite || 0) - (b.dataHoraAceite || 0));
            const tMax = (configEmpresa.tempoEntregaMax ?? 50) * 60000;
            const atraso = {};
            CZK_KB_COLS.forEach(c => {
                const tarde = p => c.k === 'entrega' ? !!p.dataHoraAceite && Date.now() - p.dataHoraAceite > tMax
                    : c.k === 'pronto' ? Date.now() - p.id > tMax : czkAndTempo(p).atrasado;
                const ids = new Set(dados[c.k].filter(tarde).map(p => p.id));
                atraso[c.k] = ids;
                if(czkKbAtrasoSel[c.k]) dados[c.k].sort((a, b) => ids.has(b.id) - ids.has(a.id));
            });
            const sig = JSON.stringify([czkKbAtrasoSel, CZK_KB_COLS.map(c => [...atraso[c.k]])]) + czkAndTipoFiltro + "|" + termo + "|" + CZK_KB_COLS.map(c => dados[c.k].map(p => [p.id, p.status, p.entregador || '', p.total, p.prioridade || '', p.cancelamentoPendente ? 1 : 0, p.alterado ? p.alterado.vezes : 0, p.notaInterna || '', p.garcom || '', czkKbTotal(p)].join(':')).join(',')).join('/')
                + "|" + entregadores.length + "|" + garcons.length + "|" + czkKbModo + "|" + Object.keys(czkKbExp).filter(k => czkKbExp[k]).join(',');
            if(!forcar && sig === czkKbSig) return;
            // não redesenha enquanto o usuário escolhe algo num seletor ou com o menu ⋮ aberto
            const ae = document.activeElement;
            if(!forcar && ae && ae.tagName === "SELECT" && box.contains(ae)) return;
            if(!forcar && Array.from(box.querySelectorAll('[id^="menu-opcoes-"]')).some(m => m.style.display === 'flex')) return;
            czkKbSig = sig;
            const rolagem = Array.from(box.querySelectorAll('.kb-lista')).map(el => el.scrollTop);
            box.innerHTML = CZK_KB_COLS.map(c => {
                const lista = dados[c.k], soma = lista.reduce((s, p) => s + czkKbTotal(p), 0);
                return '<section class="kb-col" style="--c:' + c.c + '"><div class="kb-ch">' + c.n + '<span class="kb-v">' + lista.length + ' · ' + czkAndBRL(soma) + '</span>'
                    + (atraso[c.k].size ? '<button type="button" class="kb-atr" aria-pressed="' + !!czkKbAtrasoSel[c.k] + '" onclick="czkKbAtraso(\'' + c.k + '\')">' + atraso[c.k].size + (atraso[c.k].size > 1 ? ' atrasos' : ' atraso') + '</button>' : '') + '</div>'
                    + '<div class="kb-lista">' + (lista.length ? lista.map(p => czkKbCard(p, c.k)).join('') : '<div class="kb-vazio">Nenhum pedido</div>') + '</div><button type="button" class="kb-subir" aria-label="Subir coluna ' + c.n + '" onclick="this.previousElementSibling.scrollTo({top:0,behavior:\'smooth\'})"><i class="ph ph-arrow-up"></i></button></section>';
            }).join('');
            box.querySelectorAll('.kb-lista').forEach((el, i) => { if(rolagem[i]) el.scrollTop = rolagem[i]; el.nextElementSibling.classList.toggle('on', el.scrollTop > 60); });
        }
        function czkKbAtraso(k) {
            czkKbAtrasoSel[k] = !czkKbAtrasoSel[k];
            czkKbRender(true);
            const i = CZK_KB_COLS.findIndex(c => c.k === k), el = document.querySelectorAll('.kb-lista')[i];
            if(el) el.scrollTop = 0;
        }
        function czkKbDespachar(pedidoId) {
            const p = historicoPedidos.find(x => x.id == pedidoId);
            if(!p) return;
            if(!pedidoPodeIrParaEntregador(p)) return czkAlert("Este pedido não é de entrega.");
            czkNotificarPush('entregador', null, 'Novo pedido disponível 🛵', 'Há um pedido pronto para retirada e entrega.', { pedidoId: p.id });
            czkAlert("Entregadores avisados! O pedido já está disponível no app deles. Para escolher um entregador, use \"Entregar p/\".");
        }
        function czkKbFinalizarEntrega(pedidoId) {
            const p = historicoPedidos.find(x => x.id == pedidoId);
            if(!p || p.status !== "Saiu para entrega") return czkAlert("Não é possível finalizar.");
            atualizarStatusPedido(pedidoId, "Entrega finalizada", p.entregador);
            czkAlert("✅ Pedido " + formatarNumeroPedido(p) + " entregue!");
            renderPedidosAtivos();
            if(typeof renderPedidosFinalizadosAdmin === 'function') renderPedidosFinalizadosAdmin();
            if(typeof renderControleEntregas === 'function') renderControleEntregas();
            if(typeof renderHistorico === 'function') renderHistorico();
        }
        function czkKbNovoPedido() { czkAlert("Novo pedido pelo caixa: em desenvolvimento."); }
        function czkKbAltaDemanda() {
            const b = document.getElementById("kb-alta"); if(!b) return;
            b.classList.toggle("off");
            b.querySelector("span").textContent = b.classList.contains("off") ? "Alta demanda" : "Alta demanda ativa";
        }
        // cronômetro ao vivo (só atualiza texto/cor) e atualização periódica do quadro
        setInterval(() => {
            if(typeof adminLogado === "undefined" || !adminLogado) return;
            document.querySelectorAll(".kb-card[data-pid]").forEach(c => {
                const p = historicoPedidos.find(x => String(x.id) === c.dataset.pid);
                const el = c.querySelector(".kb-tm");
                if(!p || !el) return;
                const ch = czkKbChip(p);
                if(el.textContent !== ch.txt) el.textContent = ch.txt;
                const cls = "kb-tm kb-" + ch.cls;
                if(el.className !== cls) el.className = cls;
            });
        }, 1000);
        setInterval(() => { if(typeof adminLogado !== "undefined" && adminLogado) czkKbRender(); }, 3000);

        // cronômetro ao vivo: só atualiza texto/cor dos cards e o resumo (sem redesenhar a lista)
        setInterval(() => {
            if(typeof adminLogado === "undefined" || !adminLogado) return;
            const cards = document.querySelectorAll(".and-card[data-pid]");
            if(!cards.length) return;
            cards.forEach(c => {
                const p = historicoPedidos.find(x => String(x.id) === c.dataset.pid);
                if(!p) return;
                const t = czkAndTempo(p);
                c.classList.remove("and-ok", "and-warn", "and-bad");
                c.classList.add(t.cls);
                const tm = c.querySelector(".and-tm");
                if(tm && tm.textContent !== t.txt) tm.textContent = t.txt;
            });
            czkAndRenderResumo();
        }, 1000);

        // ---------- EDITAR PEDIDO (menu ⋮) ----------
        // Corrige dados que o cliente esqueceu/errou: nome, WhatsApp, endereço, pagamento, observação e itens.
        // O total é recalculado pelos preços; taxa de entrega é mantida e o desconto percentual acompanha o novo subtotal.
        let czkEd = null; // { p, itens, snap, recalc }
        function czkEdItensDoPedido(p) {
            if(Array.isArray(p.itensOriginais) && p.itensOriginais.length) {
                return p.itensOriginais.map(i => ({ id: i.id, nome: i.nome, quantidade: i.quantidade, preco: Number(i.preco) || 0, comboOferta: !!i.comboOferta, precoOriginalCombo: i.precoOriginalCombo || null }));
            }
            return (p.itens || []).map(s => {
                const m = String(s).match(/^(.*?)\s+x(\d+)$/);
                const nome = m ? m[1].trim() : String(s), pr = produtos.find(x => x.nome === nome);
                return { id: pr ? pr.id : null, nome, quantidade: m ? parseInt(m[2], 10) : 1, preco: pr ? Number(pr.preco) || 0 : 0 };
            });
        }
        function czkEdRegraDesconto(p) {
            const dv = Number(p.descontoValor) || 0;
            if(dv <= 0) return { tipo: "nenhum" };
            const cup = p.cupomCodigo ? (cupons || []).find(c => String(c.codigo).toUpperCase() === String(p.cupomCodigo).toUpperCase()) : null;
            if(cup) return cup.tipo === 'fixo' ? { tipo: "fixo", valor: dv } : { tipo: "pct", valor: Number(cup.valor) || 0 };
            const base = (Number(p.subtotalProdutos) || 0) + (Number(p.freteValor) || 0);
            if(!p.cupomCodigo && base > 0) return { tipo: "pct", valor: Math.round(dv / base * 10000) / 100 }; // oferta especial (percentual)
            return { tipo: "fixo", valor: dv };
        }
        function czkEdCalc(p, itens, metodo, recalc) {
            if(!recalc) return { sub: Number(p.subtotalProdutos) || 0, desc: Number(p.descontoValor) || 0, total: Number(p.total) || 0, regra: czkEdRegraDesconto(p) };
            const sub = itens.reduce((s, i) => s + i.preco * i.quantidade, 0);
            const frete = Number(p.freteValor) || 0, regra = czkEdRegraDesconto(p), base = sub + frete;
            let desc = regra.tipo === "pct" ? base * regra.valor / 100 : (regra.tipo === "fixo" ? regra.valor : 0);
            desc = Math.round(Math.min(Math.max(desc, 0), base) * 100) / 100;
            let acr = Math.max(0, Math.round(((Number(p.total) || 0) - ((Number(p.subtotalProdutos) || 0) + frete - (Number(p.descontoValor) || 0))) * 100) / 100);
            if(metodo !== p.metodo) acr = metodo === "Cartão Crédito (na entrega)" ? (configEmpresa.taxaMaquininha || 0) : 0;
            return { sub, frete, desc, acr, total: Math.round((sub + frete + acr - desc) * 100) / 100, regra };
        }
        function czkEditarPedido(pedidoId) {
            fecharMenuOpcoes(pedidoId);
            const p = historicoPedidos.find(x => x.id == pedidoId);
            if(!p) return;
            if(!["Em preparo", "Em produção", "Cliente não encontrado"].includes(p.status)) return czkAlert("Só é possível editar pedidos novos ou em andamento.");
            const itens = czkEdItensDoPedido(p);
            const soma = itens.reduce((s, i) => s + i.preco * i.quantidade, 0);
            const recalc = !!(p.itensOriginais && p.itensOriginais.length) || Math.abs(soma - (Number(p.subtotalProdutos) || 0)) < 0.01;
            const entrega = czkAndTipo(p) === 'entrega';
            czkEd = { p, itens, recalc, snap: JSON.stringify([p.clienteNome, p.whatsapp, p.endereco, p.cidade, p.metodo, p.observacoes || '', itens.map(i => [i.nome, i.quantidade])]) };
            const e = czkEscMini;
            const metodos = Array.from(new Set(["Cartão Crédito (na entrega)"].concat(historicoPedidos.map(x => x.metodo).filter(Boolean), [p.metodo])));
            const opts = [];
            produtos.forEach(pr => {
                if(Array.isArray(pr.tipos) && pr.tipos.length) pr.tipos.forEach(tp => opts.push({ id: pr.id, nome: pr.nome + " (" + String(tp.label).replace(/\s*\(.*\)$/, "") + ")", preco: Number(tp.preco) || 0 }));
                else opts.push({ id: pr.id, nome: pr.nome, preco: Number(pr.preco) || 0 });
            });
            czkEd.opts = opts;
            const ov = document.createElement("div");
            ov.className = "and-ov"; ov.id = "and-ed-ov";
            ov.innerHTML = `<div class="and-md" role="dialog" aria-modal="true" aria-label="Editar pedido"><h2>Editar pedido ${e(formatarNumeroPedido(p))}</h2>`
                + `<label>Nome do cliente<input id="ced-cli" value="${e(p.clienteNome || p.cliente || '')}"></label>`
                + `<label>WhatsApp<input id="ced-tel" value="${e(p.whatsapp || '')}"></label>`
                + (entrega ? `<label>Endereço<input id="ced-end" value="${e(p.endereco || '')}"></label><label>Cidade<input id="ced-cid" value="${e(p.cidade || '')}"></label>` : '')
                + `<label>Pagamento<select id="ced-pg"${p.pagamentoOnline ? ' disabled' : ''}>${metodos.map(m => `<option${m === p.metodo ? ' selected' : ''}>${e(m)}</option>`).join('')}</select></label>`
                + (p.pagamentoOnline ? `<div class="and-nt">Pago online: a forma de pagamento não pode ser trocada, e mudar valores não altera a cobrança já feita.</div>` : '')
                + `<label>Observação<textarea id="ced-obs" rows="2">${e(p.observacoes || '')}</textarea></label>`
                + `<div><div class="and-nt" style="margin-bottom:6px;font-weight:700">Itens</div><div id="ced-it" style="display:grid;gap:6px"></div></div>`
                + `<div class="and-add"><select id="ced-novo" aria-label="Item do cardápio">${opts.map((o, k) => `<option value="${k}">${e(o.nome)} — ${czkAndBRL(o.preco)}</option>`).join('')}</select><button type="button" class="and-btn" onclick="czkEdAcao('add')">Adicionar</button></div>`
                + `<div class="and-sum" id="ced-sum"></div>`
                + `<div class="and-nt">${recalc ? 'O total é recalculado pelos preços do cardápio. A taxa de entrega é mantida e o desconto percentual é recalculado sobre o novo subtotal.' : 'Este pedido é antigo e não tem os preços dos itens salvos: o total não será recalculado.'}</div>`
                + `<div class="and-ar"><button type="button" class="and-btn" onclick="czkEdFechar()">Cancelar</button><button type="button" class="and-btn p" onclick="czkEdAcao('save')">Salvar alterações</button></div></div>`;
            ov.addEventListener("click", ev => { if(ev.target === ov) czkEdFechar(); });
            document.body.appendChild(ov);
            czkEdRenderItens();
            document.getElementById("ced-cli").focus();
            document.addEventListener("keydown", czkEdTecla);
        }
        function czkEdTecla(ev) { if(ev.key === "Escape") czkEdFechar(); }
        function czkEdFechar() {
            const ov = document.getElementById("and-ed-ov");
            if(ov) ov.remove();
            document.removeEventListener("keydown", czkEdTecla);
            czkEd = null;
        }
        function czkEdRenderItens() {
            if(!czkEd) return;
            const e = czkEscMini, { p, itens, recalc } = czkEd;
            document.getElementById("ced-it").innerHTML = itens.length ? itens.map((i, k) => `<div class="and-ir"><button type="button" class="and-btn" aria-label="Diminuir" onclick="czkEdAcao('-',${k})">−</button><b>${i.quantidade}</b><button type="button" class="and-btn" aria-label="Aumentar" onclick="czkEdAcao('+',${k})">+</button><span class="and-in">${e(i.nome)}</span>${recalc ? `<span class="and-nt">${czkAndBRL(i.preco * i.quantidade)}</span>` : ''}<button type="button" class="and-btn and-rm" onclick="czkEdAcao('x',${k})">Remover</button></div>`).join('') : `<div class="and-nt">Nenhum item</div>`;
            const metodo = (document.getElementById("ced-pg") || {}).value || p.metodo;
            const c = czkEdCalc(p, itens, metodo, recalc);
            const frete = Number(p.freteValor) || 0;
            let h = '';
            if(recalc) {
                h += `<div><span>Subtotal</span><span>${czkAndBRL(c.sub)}</span></div>`;
                if(frete) h += `<div><span>Taxa de entrega</span><span>${czkAndBRL(frete)}</span></div>`;
                if(c.acr) h += `<div><span>Taxa da maquininha</span><span>${czkAndBRL(c.acr)}</span></div>`;
                if(c.desc) h += `<div><span>Desconto${c.regra.tipo === 'pct' ? ' (' + c.regra.valor + '%)' : ''}</span><span>- ${czkAndBRL(c.desc)}</span></div>`;
            }
            document.getElementById("ced-sum").innerHTML = h + `<div><b>${recalc ? 'Novo total' : 'Total (mantido)'}</b><b>${czkAndBRL(c.total)}</b></div>`;
        }
        function czkEdAcao(a, k) {
            if(!czkEd) return;
            const { itens } = czkEd;
            if(a === '-' && itens[k].quantidade > 1) itens[k].quantidade--;
            else if(a === '+') itens[k].quantidade++;
            else if(a === 'x') itens.splice(k, 1);
            else if(a === 'add') {
                const o = czkEd.opts[+document.getElementById("ced-novo").value];
                const ja = itens.find(i => i.nome === o.nome && !i.comboOferta);
                if(ja) ja.quantidade++; else itens.push({ id: o.id, nome: o.nome, quantidade: 1, preco: o.preco, comboOferta: false, precoOriginalCombo: null });
            } else if(a === 'save') return czkEdSalvar();
            czkEdRenderItens();
        }
        function czkEdSalvar() {
            if(!czkEd) return;
            const { p, itens, recalc } = czkEd;
            const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : null; };
            const cli = val("ced-cli");
            if(!cli) return czkAlert("Informe o nome do cliente.");
            if(!itens.length) return czkAlert("O pedido precisa ter ao menos um item.");
            const entrega = czkAndTipo(p) === 'entrega';
            const tel = val("ced-tel"), end = entrega ? val("ced-end") : p.endereco, cid = entrega ? val("ced-cid") : p.cidade;
            const metodo = p.pagamentoOnline ? p.metodo : (val("ced-pg") || p.metodo), obs = val("ced-obs");
            const snapNovo = JSON.stringify([cli, tel, end, cid, metodo, obs || '', itens.map(i => [i.nome, i.quantidade])]);
            if(snapNovo === czkEd.snap) { czkEdFechar(); return czkAlert("Nenhuma alteração feita."); }
            const c = czkEdCalc(p, itens, metodo, recalc), totalAntes = Number(p.total) || 0;
            p.clienteNome = cli; p.whatsapp = tel; p.metodo = metodo; p.observacoes = obs || null;
            if(entrega) { p.endereco = end; p.cidade = cid; }
            p.itensOriginais = itens.map(i => ({ id: i.id, nome: i.nome, quantidade: i.quantidade, preco: i.preco, comboOferta: i.comboOferta || false, precoOriginalCombo: i.precoOriginalCombo || null }));
            p.itens = itens.map(i => `${i.nome} x${i.quantidade}`);
            if(recalc) {
                p.subtotalProdutos = c.sub; p.descontoValor = c.desc; p.total = c.total;
                (p.beneficiosAplicados || []).forEach(b => { if(b.tipo === 'desconto') b.valor = c.desc; });
                const pct = p.taxaPlataformaPercentual || 0;
                p.taxaPlataformaValor = Math.max(0, (c.sub + (configEmpresa.incideSobreFrete ? c.frete : 0)) - c.desc) * (pct / 100);
                p.valorLiquidoLojista = p.total - p.taxaPlataformaValor;
            }
            const agora = Date.now(), a = p.alterado || { vezes: 0, totalOriginal: totalAntes, log: [] };
            a.vezes++; a.em = agora; a.log = (a.log || []).concat([{ em: agora, de: totalAntes, para: p.total }]);
            p.alterado = a;
            czkSave("czk_pedidos", historicoPedidos);
            czkEdFechar();
            renderPedidosAtivos(); renderHistorico(); renderCozinhaPainel();
            czkAlert(`Pedido ${formatarNumeroPedido(p)} atualizado e marcado como alterado.` + (recalc && p.total !== totalAntes ? ` Novo total: ${czkAndBRL(p.total)}.` : ''));
        }

        function aceitarPedidoAdmin(pedidoId) { atualizarStatusPedido(pedidoId, "Em produção"); }
        function finalizarPedidoAdmin(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            const ehRetirada = pedido && pedido.tipoEntrega === 'retirada';
            atualizarStatusPedido(pedidoId, "Pedido finalizado");
            czkAlert(ehRetirada ? "Pedido pronto! Aguardando o cliente retirar na loja (aba Retirada)." : "Pedido pronto! Agora disponível para entregador.");
            renderPedidosAtivos(); renderPedidosDisponiveis(); renderControleEntregas(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin();
        }
        // Atribui o pedido diretamente a um entregador específico, pulando o "pool" de
        // pedidos disponíveis: o pedido já finaliza e cai direto em "Minhas entregas"
        // do entregador escolhido.
        function entregarParaEntregadorAdmin(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            // Trava de segurança: pedido de retirada ou de mesa nunca pode ir pra um entregador,
            // mesmo que essa função seja chamada de algum jeito inesperado (tela desatualizada,
            // duas abas abertas, etc). Sem essa checagem aqui dentro, a única proteção era o botão
            // não aparecer na tela — o que não impede a função de rodar se for chamada mesmo assim.
            if(pedido && !pedidoPodeIrParaEntregador(pedido)) {
                czkAlert(`Pedido ${formatarNumeroPedido(pedido)} é de ${pedido.tipoEntrega === 'retirada' ? 'retirada' : 'mesa'} — não pode ser atribuído a um entregador.`);
                renderPedidosAtivos();
                return;
            }
            const select = document.getElementById(`entregador-direto-${pedidoId}`);
            const login = select ? select.value : "";
            if(!login) { czkAlert("Selecione um entregador antes de continuar."); return; }
            atualizarStatusPedido(pedidoId, "Saiu para entrega", login);
            czkNotificarPush('entregador', login, 'Nova entrega para você! 🛵', 'O admin te atribuiu um pedido diretamente. Confira em "Minhas entregas".', { pedidoId });
            czkAlert(`Pedido atribuído para ${login}! Já está na tela dele, em "Minhas entregas".`);
            renderPedidosAtivos(); renderPedidosDisponiveis(); renderMinhasEntregas(); renderControleEntregas();
        }
        
        // ===== NOVA FUNÇÃO: Atribuir pedido de mesa a um garçom =====
        function atribuirAoGarcomAdmin(pedidoId) {
            const select = document.getElementById(`garcom-direto-${pedidoId}`);
            const garcomLogin = select ? select.value : "";
            if(!garcomLogin) { czkAlert("Selecione um garçom antes de continuar."); return; }
            
            // Encontra o pedido e o garçom
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            const garcomSelecionado = garcons.find(g => g.login === garcomLogin);
            
            if(pedido) {
                // Atribui o garçom ao pedido
                pedido.garcom = garcomLogin;
                pedido.nomeGarcom = garcomSelecionado ? garcomSelecionado.nome : garcomLogin;
                
                // Finaliza o pedido (vai direto para o balcão)
                atualizarStatusPedido(pedidoId, "Pedido finalizado");
                
                // Notifica o garçom
                czkNotificarPush('garcom', garcomLogin, 'Novo pedido de mesa para você! 🍽️', `Pedido #${formatarNumeroPedido(pedido)} foi atribuído a você. Prepare para servir!`, { pedidoId });
                
                // Alerta ao admin
                czkAlert(`Pedido atribuído para ${garcomSelecionado ? garcomSelecionado.nome : garcomLogin}! O pedido foi finalizado e enviado para o balcão.`);
                
                // Re-renderiza as telas relevantes
                renderPedidosAtivos(); renderHistorico(); renderBalcaoAdmin(); renderCozinhaPainel();
            }
        }
        
        // Trava final de segurança: mesmo se alguma função (atual ou futura) tentar mandar um
        // pedido de retirada/mesa pra um status de entregador ("Saiu para entrega", "Entrega
        // finalizada" ou "Cliente não encontrado"), essa função recusa aqui — não depende só do
        // botão estar escondido na tela. É a mesma inconsistência que gerou o pedido #0016
        // aparecendo como retirada e com erro de "entregador não encontrou o cliente" ao mesmo tempo.
        // =====================================================================================
        //  REGRA DE NEGÓCIO — ATRIBUIÇÃO DE ENTREGADOR (não mexer sem ler isto)
        //  -----------------------------------------------------------------------------------
        //  • Pedido de RETIRADA nunca pode ser atribuído a um entregador. O cliente busca no
        //    balcão/loja, ponto final — não existe "corrida" nesse tipo de pedido.
        //  • Pedido de MESA nunca pode ser atribuído a um entregador. Esse tipo só pode ir pra
        //    um GARÇOM (função atribuirAoGarcomAdmin), nunca pro fluxo de entrega.
        //
        //  `pedidoPodeIrParaEntregador(pedido)` é a ÚNICA fonte de verdade dessa checagem.
        //  Qualquer função nova que for atribuir um pedido a um entregador (ou mudar o status
        //  dele pra um dos STATUS_EXCLUSIVOS_ENTREGA abaixo) TEM que chamar essa função antes.
        //  Foi a falta desse tipo de checagem "à prova de bug" — só escondendo o botão na tela,
        //  em vez de travar de verdade — que fez o pedido #0016 (retirada) aparecer com erro de
        //  "entregador não encontrou o cliente".
        // =====================================================================================
        const STATUS_EXCLUSIVOS_ENTREGA = ["Saiu para entrega", "Entrega finalizada", "Cliente não encontrado"];
        // "Cliente retirou" é o status final exclusivo de pedidos de RETIRADA — substitui, só
        // pra esse tipo de pedido, os status "Saiu para entrega"/"Entrega finalizada" (que não
        // fazem sentido pra quem vem buscar na loja, já que não tem entregador nem corrida).
        const STATUS_EXCLUSIVOS_RETIRADA = ["Cliente retirou"];
        function pedidoPodeIrParaEntregador(pedido) {
            return !!pedido && pedido.tipoEntrega !== 'retirada' && pedido.tipoEntrega !== 'mesa';
        }
        function atualizarStatusPedido(pedidoId, novoStatus, entregadorLogin = null) { const pedido = historicoPedidos.find(p => p.id == pedidoId); if(pedido) { if(STATUS_EXCLUSIVOS_ENTREGA.includes(novoStatus) && !pedidoPodeIrParaEntregador(pedido)) { console.warn(`Bloqueado: tentativa de mandar pedido ${formatarNumeroPedido(pedido)} (tipo: ${pedido.tipoEntrega}) para o status "${novoStatus}", exclusivo de entrega.`); czkAlert(`Pedido ${formatarNumeroPedido(pedido)} é de ${pedido.tipoEntrega === 'retirada' ? 'retirada' : 'mesa'} — não pode receber o status "${novoStatus}".`); return; } if(STATUS_EXCLUSIVOS_RETIRADA.includes(novoStatus) && pedido.tipoEntrega !== 'retirada') { console.warn(`Bloqueado: tentativa de mandar pedido ${formatarNumeroPedido(pedido)} (tipo: ${pedido.tipoEntrega}) para o status "${novoStatus}", exclusivo de retirada.`); czkAlert(`Pedido ${formatarNumeroPedido(pedido)} não é de retirada — não pode receber o status "${novoStatus}".`); return; } pedido.status = novoStatus; if(entregadorLogin !== null) pedido.entregador = entregadorLogin; if((novoStatus === "Pedido finalizado" || novoStatus === "Saiu para entrega" || novoStatus === "Entrega finalizada" || novoStatus === "Cliente não encontrado") && !pedido.dataHoraPedidoPronto) pedido.dataHoraPedidoPronto = Date.now(); if(novoStatus === "Saiu para entrega" && !pedido.dataHoraAceite) pedido.dataHoraAceite = Date.now(); if(novoStatus === "Entrega finalizada" || novoStatus === "Cliente não encontrado" || novoStatus === "Cliente retirou") pedido.dataHoraFinalizado = Date.now(); czkSave("czk_pedidos", historicoPedidos); renderPedidosAtivos(); renderHistorico(); renderPedidosDisponiveis(); renderMinhasEntregas(); renderControleEntregas(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin(); renderCozinhaPainel(); czkProcessarStatusPedido(pedido, novoStatus); } }

        // Dispara as notificações push certas e liga/desliga o rastreio de localização conforme o status do pedido.
        // ===== ATUALIZADO: Apenas 2 notificações ao cliente =====
        function czkProcessarStatusPedido(pedido, novoStatus) {
            /**
             * NOTIFICAÇÕES SIMPLIFICADAS (Conforme solicitação):
             * Apenas 2 notificações ao cliente:
             * 1. Quando o admin aceita o pedido (status "Em produção")
             * 2. Quando o entregador sai para entrega (status "Saiu para entrega")
             */
            
            // ✅ NOTIFICAÇÃO 1: Quando admin aceita e pedido vai para "Em produção"
            if(novoStatus === "Em produção") {
                czkNotificarPush('cliente', pedido.clienteId, 'Seu pedido foi aceito! ✅', 'Estamos preparando seu pedido. Avisaremos quando sair para entrega.', { pedidoId: pedido.id });
            } 
            // Notificar entregadores quando pedido está pronto (não se aplica a retirada nem
            // mesa — nenhum dos dois vai para a área do entregador)
            else if(novoStatus === "Pedido finalizado") {
                if(pedido.tipoEntrega === 'retirada') {
                    czkNotificarPush('cliente', pedido.clienteId, 'Seu pedido está pronto! 🛍️', 'Pode vir retirar na loja quando quiser.', { pedidoId: pedido.id });
                } else if(pedido.tipoEntrega === 'entrega') {
                    czkNotificarPush('entregador', null, 'Novo pedido disponível 🛵', 'Há um pedido pronto para retirada e entrega.', { pedidoId: pedido.id });
                }
            } 
            // ✅ NOTIFICAÇÃO 2: Quando entregador sai com o pedido
            else if(novoStatus === "Saiu para entrega") {
                czkNotificarPush('cliente', pedido.clienteId, 'Pedido a caminho! 🛵', 'Seu pedido saiu para entrega. Aguarde entre 15 a 30 minutos.', { pedidoId: pedido.id });
            } 
            // REMOVIDA: Notificação quando "Entrega finalizada" ao cliente (conforme solicitação)
            // O cliente não recebe mais notificação quando entrega é finalizada
            // Mas admin ainda recebe confirmação
            else if(novoStatus === "Entrega finalizada") {
                // Apenas notifica o admin que entrega foi concluída (sem notificar cliente)
                czkNotificarPush('admin', null, 'Entrega concluída ✅', `O pedido de ${pedido.clienteNome} foi entregue.`, { pedidoId: pedido.id });
            }
            // ✅ NOTIFICAÇÃO — pedido de retirada: avisa o cliente que a retirada foi confirmada
            // (diferente da entrega, aqui o cliente É notificado, pra ele saber que já foi
            // registrado como "retirado" caso tenha alguma dúvida/reclamação depois).
            else if(novoStatus === "Cliente retirou") {
                czkNotificarPush('cliente', pedido.clienteId, 'Retirada confirmada! ✅', 'Seu pedido foi entregue a você na loja. Bom apetite! 🍣', { pedidoId: pedido.id });
                czkNotificarPush('admin', null, 'Retirada concluída ✅', `O pedido de ${pedido.clienteNome} foi retirado na loja.`, { pedidoId: pedido.id });
            }
        }
        function exibirPopupNovoPedido(pedidoId) { if(document.querySelector(".popup-pedido")) return; czkTocarSom('pedido'); if(!czkAvisoLigado('popNovo')) return; const pedidoRef = historicoPedidos.find(p => p.id == pedidoId); const popup = document.createElement("div"); popup.className = "popup-pedido"; popup.innerHTML = `<div class="popup-pedido-content"><i class="ph ph-bell text-blue-500 text-4xl mb-3"></i><h3 class="text-xl font-bold text-white mb-2">Novo Pedido ${formatarNumeroPedido(pedidoRef)}!</h3><p class="text-white/70 mb-4">Um cliente acabou de realizar um pedido.</p><button class="btn-popup-verde" id="btn-popup-aceitar-${pedidoId}">Pedido recebido, em produção...</button><button class="btn-popup-laranja" id="btn-popup-aguardar-${pedidoId}">Aguardar</button></div>`; document.body.appendChild(popup); setTimeout(() => popup.remove(), 8000); document.getElementById(`btn-popup-aceitar-${pedidoId}`).addEventListener("click", () => { atualizarStatusPedido(pedidoId, "Em produção"); popup.remove(); }); document.getElementById(`btn-popup-aguardar-${pedidoId}`).addEventListener("click", () => { popup.remove(); }); }

        // =========================================================================
        //  CANCELAMENTO DE PEDIDO PELO CLIENTE
        // =========================================================================
        // Fluxo: cliente solicita -> loja tem 5 minutos para responder pelo chat de suporte
        // (Manter pedido / Cancelar agora) -> se não houver acordo, o cancelamento é
        // confirmado automaticamente ao fim da contagem.
        const CZK_TEMPO_CANCELAMENTO_MS = 5 * 60 * 1000; // 5 minutos - Com 3 notificações (1min, 3min, 5min)
        window.czkCancelamentoIntervals = window.czkCancelamentoIntervals || {};
        window.czkCancelamentoIntervalsAdmin = window.czkCancelamentoIntervalsAdmin || {};

        function podeCancelarPedido(pedido) {
            if(!pedido) return false;
            if(pedido.status === 'Cancelado') return false;
            if(pedido.status === 'Entrega finalizada' || pedido.status === 'Cliente retirou') return false;
            return true;
        }

        function confirmarSolicitarCancelamento(pedidoId) {
            czkConfirm("Deseja realmente solicitar o cancelamento deste pedido? O estabelecimento terá 5 minutos para entrar em contato pelo chat antes do cancelamento ser efetivado.", () => solicitarCancelamentoPedido(pedidoId), null, "Confirmar");
        }

        function solicitarCancelamentoPedido(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido || !podeCancelarPedido(pedido)) return;
            if(!pedido.cancelamentoPendente) {
                pedido.cancelamentoPendente = true;
                pedido.cancelamentoSolicitadoEm = Date.now();
                pedido.notificacoesCancelamento = 0; // Contador de notificações
                pedido.cancelamentoPausado = false;
                pedido.cancelamentoPausadoEm = null;
                pedido.cancelamentoTempoPausadoTotal = 0;
                czkSave("czk_pedidos", historicoPedidos);
                
                // 🔔 NOTIFICAÇÃO 1/3 - Imediata (0 min)
                czkNotificarPush('admin', null, '⚠️ Cancelamento solicitado! (1/3)', `${pedido.clienteNome} quer cancelar o pedido ${formatarNumeroPedido(pedido)}. Você tem 5 minutos para responder pelo chat.`, { pedidoId: pedido.id, tipo: 'cancelamento' });
                reproduzirSomAlerta();
                pedido.notificacoesCancelamento = 1;
                
                // 📢 NOTIFICAÇÃO 2/3 - Em 1 minuto
                setTimeout(() => {
                    const p = historicoPedidos.find(x => x.id == pedidoId);
                    if(p && p.cancelamentoPendente && p.status !== 'Cancelado' && !p.cancelamentoPausado) {
                        czkNotificarPush('admin', null, '⚠️ Cancelamento ainda pendente! (2/3)', `Faltam 4 minutos para confirmar o cancelamento do pedido ${formatarNumeroPedido(p)}.`, { pedidoId: p.id, tipo: 'cancelamento' });
                        reproduzirSomAlerta();
                        p.notificacoesCancelamento = 2;
                        czkSave("czk_pedidos", historicoPedidos);
                    }
                }, 1 * 60 * 1000);
                
                // 📢 NOTIFICAÇÃO 3/3 - Em 3 minutos
                setTimeout(() => {
                    const p = historicoPedidos.find(x => x.id == pedidoId);
                    if(p && p.cancelamentoPendente && p.status !== 'Cancelado' && !p.cancelamentoPausado) {
                        czkNotificarPush('admin', null, '⏰ ÚLTIMA CHANCE DE RESPONDER! (3/3)', `Faltam 2 minutos para confirmar o cancelamento do pedido ${formatarNumeroPedido(p)}. RESPONDA AGORA!`, { pedidoId: p.id, tipo: 'cancelamento' });
                        reproduzirSomAlerta();
                        p.notificacoesCancelamento = 3;
                        czkSave("czk_pedidos", historicoPedidos);
                    }
                }, 3 * 60 * 1000);
                
                if(adminLogado && document.getElementById("admin-panel").style.display === "block") {
                    exibirPopupCancelamento(pedido.id);
                }
                renderPedidosAtivos(); renderHistorico(); renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin();
            }
            atualizarHistoricoCliente();
            iniciarContadorCancelamento(pedido.id);
        }

        // Contador exibido na tela do cliente (recalcula sempre a partir do timestamp salvo,
        // então funciona corretamente mesmo se o cliente fechar e reabrir a tela).
        function iniciarContadorCancelamento(pedidoId) {
            const elId = `contador-cancelamento-${pedidoId}`;
            if(window.czkCancelamentoIntervals[pedidoId]) clearInterval(window.czkCancelamentoIntervals[pedidoId]);
            window.czkCancelamentoIntervals[pedidoId] = setInterval(() => {
                const pedido = historicoPedidos.find(p => p.id == pedidoId);
                const el = document.getElementById(elId);
                if(!pedido || !pedido.cancelamentoPendente || pedido.status === 'Cancelado') {
                    clearInterval(window.czkCancelamentoIntervals[pedidoId]);
                    delete window.czkCancelamentoIntervals[pedidoId];
                    return;
                }
                if(pedido.cancelamentoPausado) {
                    clearInterval(window.czkCancelamentoIntervals[pedidoId]);
                    delete window.czkCancelamentoIntervals[pedidoId];
                    return;
                }
                const pausadoAcumulado = pedido.cancelamentoTempoPausadoTotal || 0;
                const restanteMs = CZK_TEMPO_CANCELAMENTO_MS - (Date.now() - pedido.cancelamentoSolicitadoEm - pausadoAcumulado);
                if(restanteMs <= 0) {
                    clearInterval(window.czkCancelamentoIntervals[pedidoId]);
                    delete window.czkCancelamentoIntervals[pedidoId];
                    if(pedido.cancelamentoPendente && pedido.status !== 'Cancelado') confirmarCancelamentoDefinitivo(pedidoId);
                    return;
                }
                if(el) {
                    const m = Math.floor(restanteMs / 60000);
                    const s = Math.floor((restanteMs % 60000) / 1000);
                    el.textContent = `${m}:${s.toString().padStart(2,'0')}`;
                }
            }, 1000);
        }

        // Mesma lógica, só que atualizando o contador na aba de admin.
        function iniciarContadorCancelamentoAdmin(pedidoId) {
            const elId = `contador-cancelamento-admin-${pedidoId}`;
            if(window.czkCancelamentoIntervalsAdmin[pedidoId]) clearInterval(window.czkCancelamentoIntervalsAdmin[pedidoId]);
            window.czkCancelamentoIntervalsAdmin[pedidoId] = setInterval(() => {
                const pedido = historicoPedidos.find(p => p.id == pedidoId);
                const el = document.getElementById(elId);
                if(!pedido || !pedido.cancelamentoPendente || pedido.status === 'Cancelado') {
                    clearInterval(window.czkCancelamentoIntervalsAdmin[pedidoId]);
                    delete window.czkCancelamentoIntervalsAdmin[pedidoId];
                    return;
                }
                if(pedido.cancelamentoPausado) {
                    clearInterval(window.czkCancelamentoIntervalsAdmin[pedidoId]);
                    delete window.czkCancelamentoIntervalsAdmin[pedidoId];
                    return;
                }
                const pausadoAcumulado = pedido.cancelamentoTempoPausadoTotal || 0;
                const restanteMs = CZK_TEMPO_CANCELAMENTO_MS - (Date.now() - pedido.cancelamentoSolicitadoEm - pausadoAcumulado);
                if(el) {
                    if(restanteMs <= 0) el.textContent = "0:00";
                    else {
                        const m = Math.floor(restanteMs / 60000);
                        const s = Math.floor((restanteMs % 60000) / 1000);
                        el.textContent = `${m}:${s.toString().padStart(2,'0')}`;
                    }
                }
            }, 1000);
        }

        // Pausa a contagem regressiva quando o estabelecimento entra no chat para responder
        // ao pedido de cancelamento. A contagem só volta a correr quando a loja retomar
        // manualmente ou quando o cancelamento for resolvido (mantido ou cancelado).
        function pausarCancelamentoPedido(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido || !pedido.cancelamentoPendente || pedido.status === 'Cancelado') return;
            if(pedido.cancelamentoPausado) return;
            pedido.cancelamentoPausado = true;
            pedido.cancelamentoPausadoEm = Date.now();
            czkSave("czk_pedidos", historicoPedidos);
            if(window.czkCancelamentoIntervals[pedidoId]) { clearInterval(window.czkCancelamentoIntervals[pedidoId]); delete window.czkCancelamentoIntervals[pedidoId]; }
            if(window.czkCancelamentoIntervalsAdmin[pedidoId]) { clearInterval(window.czkCancelamentoIntervalsAdmin[pedidoId]); delete window.czkCancelamentoIntervalsAdmin[pedidoId]; }
            renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin();
            if(clienteAtual) atualizarHistoricoCliente();
        }

        // Retoma a contagem regressiva de onde parou (soma o tempo em que ficou pausada).
        function retomarCancelamentoPedido(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido || !pedido.cancelamentoPausado) return;
            const pausadoMs = Date.now() - (pedido.cancelamentoPausadoEm || Date.now());
            pedido.cancelamentoTempoPausadoTotal = (pedido.cancelamentoTempoPausadoTotal || 0) + pausadoMs;
            pedido.cancelamentoPausado = false;
            pedido.cancelamentoPausadoEm = null;
            czkSave("czk_pedidos", historicoPedidos);
            renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin();
            if(clienteAtual) atualizarHistoricoCliente();
        }

        // Botão "Cancelar mesmo assim" (cliente) ou "Cancelar agora" (admin).
        function cancelarPedidoAgora(pedidoId) {
            confirmarCancelamentoDefinitivo(pedidoId);
        }

        function confirmarCancelamentoDefinitivo(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido || pedido.status === 'Cancelado') return;
            pedido.status = 'Cancelado';
            pedido.cancelamentoPendente = false;
            pedido.cancelamentoPausado = false;
            pedido.cancelamentoPausadoEm = null;
            pedido.dataHoraCancelamento = Date.now();
            czkSave("czk_pedidos", historicoPedidos);
            if(window.czkCancelamentoIntervals[pedidoId]) { clearInterval(window.czkCancelamentoIntervals[pedidoId]); delete window.czkCancelamentoIntervals[pedidoId]; }
            if(window.czkCancelamentoIntervalsAdmin[pedidoId]) { clearInterval(window.czkCancelamentoIntervalsAdmin[pedidoId]); delete window.czkCancelamentoIntervalsAdmin[pedidoId]; }
            czkNotificarPush('cliente', pedido.clienteId, 'Pedido cancelado', (pedido.metodo || '').includes('na entrega') ? `Seu pedido ${formatarNumeroPedido(pedido)} foi cancelado.` : `Seu pedido ${formatarNumeroPedido(pedido)} foi cancelado. Aguarde 24h para o estorno.`, { pedidoId: pedido.id });
            renderPedidosAtivos(); renderHistorico(); renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin();
            if(clienteAtual) atualizarHistoricoCliente();
            if(clienteAtual && pedido.clienteId === getClienteId()) exibirMensagemPedidoCancelado(pedido);
        }

        // Admin decide manter o pedido normalmente (acordo feito pelo chat de suporte).
        function manterPedidoAdmin(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido) return;
            pedido.cancelamentoPendente = false;
            pedido.cancelamentoSolicitadoEm = null;
            pedido.cancelamentoPausado = false;
            pedido.cancelamentoPausadoEm = null;
            czkSave("czk_pedidos", historicoPedidos);
            if(window.czkCancelamentoIntervals[pedidoId]) { clearInterval(window.czkCancelamentoIntervals[pedidoId]); delete window.czkCancelamentoIntervals[pedidoId]; }
            if(window.czkCancelamentoIntervalsAdmin[pedidoId]) { clearInterval(window.czkCancelamentoIntervalsAdmin[pedidoId]); delete window.czkCancelamentoIntervalsAdmin[pedidoId]; }
            czkNotificarPush('cliente', pedido.clienteId, 'Pedido mantido ✅', `Seu pedido ${formatarNumeroPedido(pedido)} continua sendo preparado normalmente.`, { pedidoId: pedido.id });
            renderPedidosAtivos(); renderHistorico(); renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin();
            if(clienteAtual) atualizarHistoricoCliente();
        }

        function exibirMensagemPedidoCancelado(pedido) {
            const modal = document.getElementById("modal-pedido-cancelado");
            if(!modal) return;
            // Fecha "Meus Pedidos" (se estiver aberto) antes de mostrar a confirmação,
            // pra ela aparecer centralizada e na frente, em vez de atrás daquela tela.
            const modalHistorico = document.getElementById("modal-historico-cliente");
            if(modalHistorico && modalHistorico.style.display !== "none") { fecharModalHistoricoCliente(); }
            const pagoNaEntrega = (pedido.metodo || '').includes('na entrega');
            document.getElementById("texto-pedido-cancelado-msg").textContent = pagoNaEntrega
                ? `Seu pedido ${formatarNumeroPedido(pedido)} foi cancelado com sucesso. Agradecemos a preferência.`
                : `Seu pedido ${formatarNumeroPedido(pedido)} foi cancelado com sucesso. Aguarde 24 horas para o estorno dos valores. Agradecemos a preferência.`;
            modal.style.display = "flex";
        }

        function fecharModalPedidoCancelado() {
            document.getElementById("modal-pedido-cancelado").style.display = "none";
        }

        // Popup de prioridade máxima no admin quando um cancelamento é solicitado.
        function exibirPopupCancelamento(pedidoId) {
            if(document.querySelector(".popup-cancelamento")) return;
            czkTocarSom('pedido'); if(!czkAvisoLigado('popCanc')) return;
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            const popup = document.createElement("div");
            popup.className = "popup-pedido popup-cancelamento";
            popup.innerHTML = `<div class="popup-pedido-content"><i class="ph ph-warning text-red-500 text-4xl mb-3"></i><h3 class="text-xl font-bold text-white mb-2">Cancelamento solicitado!</h3><p class="text-white/70 mb-1">${pedido ? pedido.clienteNome : 'Cliente'} quer cancelar o ${pedido ? formatarNumeroPedido(pedido) : 'pedido'}.</p><p class="text-white/50 text-xs mb-4">Você tem 5 minutos para entrar em contato pelo chat de suporte.</p><div class="flex gap-2"><button class="btn-popup-verde flex-1" onclick="pausarCancelamentoPedido(${pedidoId}); abrirChatSuporte(${pedidoId}); this.closest('.popup-pedido').remove();">Responder agora</button><button class="flex-1 bg-white/10 hover:bg-white/20 text-white rounded-xl py-2.5 text-sm font-semibold" onclick="this.closest('.popup-pedido').remove();">Fechar</button></div></div>`;
            document.body.appendChild(popup); setTimeout(() => popup.remove(), 8000);
        }

        // Lista das solicitações pendentes e do histórico de pedidos cancelados, na aba "Cancelamentos" do admin.
        function renderCancelamentosAdmin() {
            if(typeof czkAvisosLimpar === 'function') czkAvisosLimpar();
            const pendentesContainer = document.getElementById("lista-cancelamentos-pendentes");
            const canceladosContainer = document.getElementById("lista-pedidos-cancelados");
            if(!pendentesContainer || !canceladosContainer) return;
            const pendentes = historicoPedidos.filter(p => p.cancelamentoPendente && p.status !== 'Cancelado');
            const termoBusca = (document.getElementById("busca-cancelamentos")?.value || "").trim().toLowerCase();
            let cancelados = historicoPedidos.filter(p => p.status === 'Cancelado');
            if(termoBusca) {
                cancelados = cancelados.filter(p => {
                    const alvo = [
                        p.clienteNome, p.whatsapp, p.endereco, p.cidade, p.metodo,
                        formatarNumeroPedido(p), (p.itens || []).join(' ')
                    ].join(' ').toLowerCase();
                    return alvo.includes(termoBusca);
                });
            }

            const badge = document.getElementById("contador-cancelamentos-badge");
            if(badge) { badge.textContent = pendentes.length; badge.classList.toggle("hidden", pendentes.length === 0); }

            // bloco "Solicitações pendentes" só aparece quando há solicitação
            const blocoPendentes = pendentesContainer.parentElement;
            if(blocoPendentes) blocoPendentes.classList.toggle("hidden", pendentes.length === 0);
            pendentesContainer.innerHTML = pendentes.length === 0
                ? ``
                : pendentes.map(p => `
                    <div class="bg-yellow-950/20 border border-yellow-600/50 rounded-xl p-4">
                        <div class="flex justify-between items-start flex-wrap gap-2">
                            <div>
                                <p class="text-sm font-bold text-yellow-400">${formatarNumeroPedido(p)} · ${p.clienteNome}</p>
                                <p class="text-xs text-white/60">${p.whatsapp || ''}</p>
                                <p class="text-xs text-white/50 mt-1">Solicitado às ${formatarDataHora(p.cancelamentoSolicitadoEm)}</p>
                            </div>
                            ${p.cancelamentoPausado
                                ? `<p class="text-xs text-blue-300 font-bold"><i class="ph ph-pause-circle"></i> Contagem pausada (em atendimento)</p>`
                                : `<p class="text-xs text-white/70">Cancela em: <span id="contador-cancelamento-admin-${p.id}" class="font-bold text-white">5:00</span></p>`}
                        </div>
                        <div class="flex gap-2 mt-3 flex-wrap">
                            ${p.cancelamentoPausado
                                ? `<button onclick="retomarCancelamentoPedido(${p.id})" class="bg-yellow-700 hover:bg-yellow-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-play"></i> Retomar contagem</button>
                                   <button onclick="abrirChatSuporte(${p.id})" class="bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-chat-circle-dots"></i> Ver chat</button>`
                                : `<button onclick="pausarCancelamentoPedido(${p.id}); abrirChatSuporte(${p.id})" class="bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-chat-circle-dots"></i> Responder no chat</button>`}
                            <button onclick="manterPedidoAdmin(${p.id})" class="bg-emerald-700 hover:bg-emerald-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-check"></i> Manter pedido</button>
                            <button onclick="cancelarPedidoAgora(${p.id})" class="bg-red-700 hover:bg-red-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-prohibit"></i> Cancelar agora</button>
                        </div>
                    </div>
                `).join('');
            pendentes.forEach(p => { if(!p.cancelamentoPausado) iniciarContadorCancelamentoAdmin(p.id); });

            canceladosContainer.innerHTML = cancelados.length === 0
                ? `<div class="text-center text-white/40 text-sm py-6">Nenhum pedido cancelado encontrado.</div>`
                : cancelados.map(p => `
                    <div class="bg-black/40 border border-red-700/40 rounded-xl p-4">
                        <div class="flex justify-between items-start flex-wrap gap-2">
                            <p class="text-sm font-bold text-red-400">${formatarNumeroPedido(p)} · ${p.clienteNome}</p>
                            <p class="text-xs text-white/50">Cancelado em: ${p.dataHoraCancelamento ? formatarDataHora(p.dataHoraCancelamento) : '—'}</p>
                        </div>
                        <p class="text-xs text-white/60 mt-1">${p.data} às ${p.hora} · Total R$ ${p.total.toFixed(2)}</p>
                        <div class="grid sm:grid-cols-2 gap-x-4 gap-y-1 mt-2 text-xs text-white/70">
                            <p><i class="nxi-ri-whatsapp-line text-green-400"></i> ${p.whatsapp || '—'}</p>
                            <p><i class="ph ph-credit-card"></i> Pagamento: ${p.metodo || '—'}</p>
                            <p class="sm:col-span-2"><i class="ph ph-map-pin text-blue-400"></i> ${p.endereco || '—'}${p.cidade ? ', ' + p.cidade : ''}</p>
                        </div>
                        <div class="mt-2 text-xs text-white/70"><strong>Itens:</strong> ${(p.itens || []).join(' · ')}</div>
                        <button onclick="abrirChatSuporte(${p.id})" class="mt-3 bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-chat-circle-dots"></i> Ver conversa</button>
                    </div>
                `).join('');
            renderSuporteGeralAdmin();
        }

        // Estado do filtro de leitura das "Conversas de suporte" (clientes): 'todas' | 'nao_lidas' | 'lidas'.
        // Clicar de novo no filtro já ativo volta para 'todas'.
        let suporteFiltroLeitura = 'todas';
        // Ao sair da tela de suporte, desliga os dois filtros (lista volta a mostrar todas as conversas).
        function czkResetarFiltroSuporte() {
            suporteFiltroLeitura = 'todas';
            ["filtro-suporte-nao-lidas", "filtro-suporte-lidas"].forEach(id => {
                document.getElementById(id)?.classList.remove("bg-blue-900/40", "text-blue-400");
            });
        }
        function filtrarSuporteLeitura(tipo) {
            suporteFiltroLeitura = (suporteFiltroLeitura === tipo) ? 'todas' : tipo;
            renderSuporteGeralAdmin();
        }

        // Lista, no painel do admin, as conversas gerais de suporte que os clientes iniciaram
        // pelo botão "Falar com o suporte" (não vinculadas a nenhum pedido específico).
        function renderSuporteGeralAdmin() {
            const container = document.getElementById("lista-suporte-geral-admin");
            if(!container) return;
            const termoBusca = (document.getElementById("busca-suporte-geral")?.value || "").trim().toLowerCase();
            let itens = Object.keys(chatSuporte).filter(k => k.indexOf('geral_') === 0 && chatSuporte[k] && chatSuporte[k].length > 0)
                .map(chave => {
                    const meta = chatSuporteMeta[chave];
                    const cliente = meta ? clientesCadastrados.find(c => c.whats === meta.clienteWhats) : null;
                    const nomeCliente = (cliente && cliente.nome) || (meta && meta.clienteNome) || 'Cliente';
                    const msgs = chatSuporte[chave] || [];
                    const ultima = msgs[msgs.length - 1];
                    const naoLidas = msgs.filter(m => m.de === 'cliente' && !m.lidoAdmin).length;
                    return { chave, meta, nomeCliente, msgs, ultima, naoLidas };
                })
                .sort((a, b) => ((b.meta && b.meta.criadoEm) || '').localeCompare((a.meta && a.meta.criadoEm) || ''));

            if(termoBusca) {
                itens = itens.filter(it => {
                    const alvo = [it.nomeCliente, (it.meta && it.meta.motivo) || ''].join(' | ').toLowerCase();
                    return alvo.includes(termoBusca);
                });
            }
            if(suporteFiltroLeitura === 'nao_lidas') itens = itens.filter(it => it.naoLidas > 0);
            else if(suporteFiltroLeitura === 'lidas') itens = itens.filter(it => it.naoLidas === 0);

            const btnNaoLidas = document.getElementById("filtro-suporte-nao-lidas");
            const btnLidas = document.getElementById("filtro-suporte-lidas");
            const classesAtivas = ["bg-blue-900/40", "text-blue-400"];
            if(btnNaoLidas) { btnNaoLidas.classList.remove(...classesAtivas); if(suporteFiltroLeitura === 'nao_lidas') btnNaoLidas.classList.add(...classesAtivas); }
            if(btnLidas) { btnLidas.classList.remove(...classesAtivas); if(suporteFiltroLeitura === 'lidas') btnLidas.classList.add(...classesAtivas); }

            const totalGeral = Object.keys(chatSuporte).filter(k => k.indexOf('geral_') === 0 && chatSuporte[k] && chatSuporte[k].length > 0).length;
            const badge = document.getElementById("contador-suporte-badge");
            if(badge) { badge.textContent = totalGeral; badge.classList.toggle("hidden", totalGeral === 0); }
            if(itens.length === 0) {
                container.innerHTML = `<div class="text-center text-white/40 text-sm py-6">${termoBusca || suporteFiltroLeitura !== 'todas' ? 'Nenhuma conversa encontrada com esse filtro.' : 'Nenhuma conversa geral de suporte no momento.'}</div>`;
                atualizarBolinhaSuporte();
                return;
            }
            container.innerHTML = itens.map(({chave, meta, nomeCliente, ultima, naoLidas}) => {
                return `<div class="bg-black/40 p-4 rounded-xl border ${naoLidas > 0 ? 'border-blue-500' : 'border-blue-800/50'} ${chave === chatSuportePedidoAtual ? 'suporte-item-ativo' : ''} cursor-pointer hover:border-blue-500" onclick="abrirChatSuporte('${chave}')">
                    <div class="flex justify-between items-start gap-2">
                        <p class="text-sm font-bold text-blue-400"><i class="ph ph-user"></i> ${nomeCliente}</p>
                        ${naoLidas > 0 ? `<span class="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">${naoLidas}</span>` : `<span class="text-white/30 text-[10px]"><i class="ph ph-checks"></i> lida</span>`}
                    </div>
                    <p class="text-xs text-yellow-400 font-semibold mt-0.5"><i class="ph ph-tag"></i> Motivo: ${meta ? meta.motivo : '—'}</p>
                    <p class="text-xs text-white/60 mt-1">${ultima ? (ultima.de === 'loja' ? 'Loja: ' : 'Cliente: ') + (ultima.texto ? String(ultima.texto).substring(0, 60) : (ultima.imagem ? '📷 Foto' : '')) : ''}</p>
                </div>`;
            }).join('');
            atualizarBolinhaSuporte();
            // ao entrar na aba, já deixa a conversa mais recente aberta no bate-papo da direita
            if(chatSuportePedidoAtual === null && czkSuporteTabVisivel()) abrirChatSuporte(itens[0].chave);
        }

        // ===== Aba "Delivery" (antiga "Finalizados"): duas colunas =====
        // Esquerda: "Pedidos em rota" (entrega em andamento, com o nome do entregador).
        // Direita: "Pedidos finalizados" (a lista que já existia).
        // A estrutura é montada por aqui (idempotente), sem depender de mudar o HTML.
        function czkMontarAbaDelivery() {
            const cont = document.getElementById("subtab-finalizados-conteudo");
            const btn = document.getElementById("subtab-btn-finalizados");
            const lista = document.getElementById("lista-pedidos-finalizados");
            if(btn && !btn.dataset.czkDelivery) {
                const w = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
                let n;
                while((n = w.nextNode())) {
                    if(n.nodeValue.indexOf("Finalizados") !== -1) { n.nodeValue = n.nodeValue.replace("Finalizados", "Delivery"); btn.dataset.czkDelivery = "1"; break; }
                }
            }
            if(document.getElementById("lista-pedidos-em-rota")) return; // colunas já estão no index.html
            if(!cont || !lista || cont.dataset.czkDelivery) return;
            // título principal da aba: "Pedidos finalizados" -> "Delivery"
            const w2 = document.createTreeWalker(cont, NodeFilter.SHOW_TEXT);
            let t;
            while((t = w2.nextNode())) {
                if(t.nodeValue.trim() === "Pedidos finalizados") { t.nodeValue = t.nodeValue.replace("Pedidos finalizados", "Delivery"); break; }
            }
            const descricao = Array.from(cont.querySelectorAll("p")).find(el => /Mostra apenas os pedidos finalizados/i.test(el.textContent));
            const grade = document.createElement("div");
            grade.id = "delivery-colunas";
            grade.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;align-items:start;margin-top:12px";
            const colRota = document.createElement("div");
            colRota.innerHTML = `
                <h3 class="flex items-center gap-2 text-sm font-bold text-yellow-400 mb-3"><i class="nxi-lu-truck"></i> Pedidos em rota <span id="contador-em-rota-badge" class="text-xs px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300">0</span></h3>
                <div id="lista-pedidos-em-rota" class="space-y-3"></div>`;
            const colFim = document.createElement("div");
            colFim.innerHTML = `<h3 class="flex items-center gap-2 text-sm font-bold text-emerald-400 mb-3"><i class="ph ph-checks"></i> Entregas finalizadas</h3>`;
            lista.parentNode.insertBefore(grade, lista);
            grade.appendChild(colRota);
            grade.appendChild(colFim);
            if(descricao) colFim.appendChild(descricao);
            colFim.appendChild(lista);
            cont.dataset.czkDelivery = "1";
        }

        // Janela do turno (Dados do Estabelecimento -> Horário do turno). Devolve o turno em andamento
        // ou o último que terminou (pra lista não "zerar" no minuto em que o turno acaba).
        // Sem turno configurado: do começo do dia (meia-noite) em diante.
        function czkJanelaTurno() {
            const agora = new Date();
            const ini = (configEmpresa.turnoInicio || "").split(":").map(Number);
            const fim = (configEmpresa.turnoFim || "").split(":").map(Number);
            if(ini.length !== 2 || fim.length !== 2 || ini.some(isNaN) || fim.some(isNaN)) {
                const d = new Date(); d.setHours(0, 0, 0, 0);
                return { inicio: d.getTime(), fim: Infinity, configurado: false };
            }
            const inicio = new Date(); inicio.setHours(ini[0], ini[1], 0, 0);
            if(inicio.getTime() > agora.getTime()) inicio.setDate(inicio.getDate() - 1);
            let dur = (fim[0] * 60 + fim[1]) - (ini[0] * 60 + ini[1]);
            if(dur <= 0) dur += 1440;
            return { inicio: inicio.getTime(), fim: inicio.getTime() + dur * 60000, configurado: true };
        }
        function czkAtualizarTextoTurno() {
            const el = document.getElementById("delivery-turno-txt");
            if(!el) return;
            el.textContent = configEmpresa.turnoInicio && configEmpresa.turnoFim
                ? `Turno configurado: ${configEmpresa.turnoInicio} às ${configEmpresa.turnoFim}.`
                : "Turno não configurado: mostrando o dia desde a meia-noite (configure em Configurações → Empresa).";
        }
        function czkToggleInfoDelivery(ev) {
            if(ev) ev.stopPropagation();
            const pop = document.getElementById("delivery-info-pop");
            if(!pop) return;
            czkAtualizarTextoTurno();
            pop.style.display = pop.style.display === "none" ? "block" : "none";
        }
        // (o "i" agora é só hover via CSS; não setar style.display inline, senão o hover nunca mais mostra a mensagem)

        // Pedidos cuja entrega já saiu e ainda não foi concluída. Mostra os mesmos dados do
        // "Controle de Entregas" (cliente, endereço, whatsapp, pagamento, status, horário, itens,
        // valor e quanto o entregador recebe) e o nome do entregador.
        // ---- Delivery: filtro por entregador, resumo, cronômetro e chat (mini cartão) ----
        const CZK_ROTA_ATENCAO_MIN = 30; // amarelo a partir daqui
        const CZK_ROTA_ATRASO_MIN = 45;  // vermelho ("atrasado") a partir daqui
        let czkDeliveryFiltro = "todos", czkDeliveryMaisAberto = false, czkDlvChat = null;

        function czkNomeEntregador(login) {
            const m = /^entregador\s*0*(\d+)$/i.exec(login || "");
            return m ? "Entregador " + ("0" + m[1]).slice(-2) : (login || "—");
        }
        function czkEntregadoresDelivery() {
            const set = new Set((entregadores || []).map(e => e.login).filter(Boolean));
            historicoPedidos.forEach(p => { if(p.entregador && (p.status === "Saiu para entrega" || p.status === "Entrega finalizada")) set.add(p.entregador); });
            return Array.from(set).sort((x, y) => x.localeCompare(y, "pt-BR", { numeric: true }));
        }
        function czkRenderFiltroDelivery() {
            const box = document.getElementById("delivery-filtro-entregadores");
            if(!box) return;
            const lista = czkEntregadoresDelivery();
            if(czkDeliveryFiltro !== "todos" && !lista.includes(czkDeliveryFiltro)) czkDeliveryFiltro = "todos";
            const btn = (login, rotulo, ativo) => `<button type="button" class="dlv-f${ativo ? " on" : ""}" data-login="${czkEscMini(login)}" onclick="czkSetFiltroDelivery(this.dataset.login)">${czkEscMini(rotulo)}</button>`;
            let h = lista.slice(0, 2).map(l => btn(l, czkNomeEntregador(l), czkDeliveryFiltro === l)).join("");
            h += btn("todos", "Todos", czkDeliveryFiltro === "todos");
            const extra = lista.slice(2); // o "Mais" só aparece se houver mais de 2 entregadores
            if(extra.length) {
                const sel = extra.includes(czkDeliveryFiltro);
                const emRotaDe = l => historicoPedidos.filter(p => p.entregador === l && p.status === "Saiu para entrega").length;
                h += `<span class="dlv-mais"><button type="button" class="dlv-f${sel ? " on" : ""}" onclick="czkToggleMaisDelivery(event)">${sel ? czkEscMini(czkNomeEntregador(czkDeliveryFiltro)) : "Mais (" + extra.length + ")"} ▾</button>`
                    + (czkDeliveryMaisAberto ? `<div class="dlv-dd">${extra.map(l => `<button type="button" data-login="${czkEscMini(l)}" onclick="czkSetFiltroDelivery(this.dataset.login)">${czkEscMini(czkNomeEntregador(l))}<small>${emRotaDe(l)} em rota</small></button>`).join("")}</div>` : "")
                    + `</span>`;
            }
            box.innerHTML = h;
        }
        function czkSetFiltroDelivery(login) { czkDeliveryFiltro = login; czkDeliveryMaisAberto = false; renderPedidosFinalizadosAdmin(); }
        function czkToggleMaisDelivery(ev) { ev.stopPropagation(); czkDeliveryMaisAberto = !czkDeliveryMaisAberto; czkRenderFiltroDelivery(); }
        document.addEventListener("click", () => { if(czkDeliveryMaisAberto) { czkDeliveryMaisAberto = false; czkRenderFiltroDelivery(); } });

        function czkFmtRota(ms) { return czkFmtDur(ms); }
        function czkClasseRota(ms) { const m = ms / 60000; return m >= CZK_ROTA_ATRASO_MIN ? "dlv-bad" : (m >= CZK_ROTA_ATENCAO_MIN ? "dlv-warn" : "dlv-ok"); }
        function czkTextoRota(ms) { return czkFmtRota(ms) + " em rota" + (ms / 60000 >= CZK_ROTA_ATRASO_MIN ? " · atrasado" : ""); }

        function czkRenderResumoDelivery(emRota) {
            const el = document.getElementById("delivery-resumo");
            if(!el) return;
            const agora = Date.now();
            const comTempo = emRota.filter(p => p.dataHoraAceite);
            const medio = comTempo.length ? Math.round(comTempo.reduce((s, p) => s + (agora - p.dataHoraAceite), 0) / comTempo.length / 60000) : 0;
            const atrasados = comTempo.filter(p => (agora - p.dataHoraAceite) / 60000 >= CZK_ROTA_ATRASO_MIN).length;
            const ativos = new Set(emRota.map(p => p.entregador)).size;
            el.innerHTML = `<span class="dlv-pill"><b>${emRota.length}</b> em rota</span><span class="dlv-pill"><b>${ativos}</b> entregadores ativos</span><span class="dlv-pill">Tempo médio <b>${medio} min</b></span><span class="dlv-pill${atrasados ? " dlv-pill-bad" : ""}"><b>${atrasados}</b> atrasados</span>`;
        }

        // Pedidos cuja entrega já saiu e ainda não foi concluída.
        function renderPedidosEmRotaAdmin() {
            czkMontarAbaDelivery();
            const container = document.getElementById("lista-pedidos-em-rota");
            if(!container) return;
            const doTurno = historicoPedidos
                .filter(p => p.status === "Saiu para entrega" && p.entregador)
                .filter(p => { const t = p.dataHoraAceite; const w = czkJanelaTurno(); return !t || (t >= w.inicio && t <= w.fim); })
                .sort((a, b) => (a.dataHoraAceite || 0) - (b.dataHoraAceite || 0)); // mais antigos (mais atrasados) primeiro
            czkRenderFiltroDelivery();
            czkRenderResumoDelivery(doTurno);
            const emRota = doTurno.filter(p => czkDeliveryFiltro === "todos" || p.entregador === czkDeliveryFiltro);
            const badge = document.getElementById("contador-em-rota-badge");
            if(badge) badge.textContent = emRota.length;
            container.innerHTML = emRota.length === 0
                ? `<div class="text-center text-white/40 text-sm py-6">Nenhum pedido em rota neste turno.</div>`
                : emRota.map(p => {
                    const ms = p.dataHoraAceite ? Date.now() - p.dataHoraAceite : 0;
                    const e = czkEscMini;
                    return `
                    <div class="dlv-card ${p.dataHoraAceite ? czkClasseRota(ms) : "dlv-ok"}" data-ini="${p.dataHoraAceite || ""}">
                        <div class="dlv-hd">
                            <p class="dlv-tt"><small>${e(formatarNumeroPedido(p))}</small>${e(p.clienteNome)}</p>
                            <p class="dlv-tot">R$ ${(p.total || 0).toFixed(2)}<small>entregador recebe R$ ${czkTaxaRealEntregador(p).toFixed(2)}</small></p>
                        </div>
                        <div class="dlv-row">
                            <span class="dlv-timer"><i></i><span class="dlv-tm">${p.dataHoraAceite ? czkTextoRota(ms) : "Saiu para entrega"}</span></span>
                            <span class="dlv-who"><span>Entregador:</span> ${e(czkNomeEntregador(p.entregador))}</span>
                        </div>
                        <div>
                            <p class="dlv-addr">${e(p.endereco || "—")}${p.cidade ? ", " + e(p.cidade) : ""}</p>
                            <p class="dlv-meta"><span>${e(p.whatsapp || "—")}</span><span>${e(p.metodo || "—")}</span><span>Aceito ${p.dataHoraAceite ? e(formatarDataHora(p.dataHoraAceite)) : "—"}</span></p>
                        </div>
                        <div class="dlv-itens"><b>Itens</b> ${(p.itens || []).map(i => e(i)).join(" · ")}</div>
                        <div class="dlv-acts">
                            <button type="button" class="dlv-btn p" onclick="abrirChatDelivery(${p.id})"><i class="ph ph-chat-circle-text"></i> Chat</button>
                            <button type="button" class="dlv-btn" onclick="imprimirPedido(${p.id})"><i class="ph ph-printer"></i> Imprimir</button>
                        </div>
                    </div>`;
                }).join('');
        }
        document.addEventListener("DOMContentLoaded", czkMontarAbaDelivery);
        setInterval(() => { if(typeof adminLogado !== "undefined" && adminLogado) renderPedidosEmRotaAdmin(); }, 60000);
        // cronômetro ao vivo: só atualiza texto e cor dos cards (sem redesenhar a lista)
        setInterval(() => {
            document.querySelectorAll("#lista-pedidos-em-rota .dlv-card[data-ini]").forEach(c => {
                const ini = Number(c.dataset.ini);
                if(!ini) return;
                const ms = Date.now() - ini;
                c.classList.remove("dlv-ok", "dlv-warn", "dlv-bad");
                c.classList.add(czkClasseRota(ms));
                const t = c.querySelector(".dlv-tm");
                if(t) t.textContent = czkTextoRota(ms);
            });
        }, 1000);

        // ---- Mini chat do Delivery (mesmo cartão do suporte): Entregador ou Cliente, sem sair da tela ----
        function czkPedidoDelivery(id) { return historicoPedidos.find(p => p.id == id); }
        function abrirChatDelivery(pedidoId) {
            czkDlvChat = { pedidoId, quem: "ent", n: -1 };
            document.getElementById("delivery-mini").style.display = "block";
            czkRenderChatDelivery();
            setTimeout(() => document.getElementById("delivery-mini-input")?.focus(), 50);
        }
        function fecharChatDelivery() {
            czkDlvChat = null;
            const el = document.getElementById("delivery-mini");
            if(el) el.style.display = "none";
        }
        function czkTrocarChatDelivery(quem) { if(!czkDlvChat) return; czkDlvChat.quem = quem; czkRenderChatDelivery(); }
        function czkMsgsChatDelivery(p) { return czkDlvChat.quem === "ent" ? (chatEntregadores[p.entregador] || []) : (chatSuporte[p.id] || []); }
        function czkRenderChatDelivery() {
            if(!czkDlvChat) return;
            const p = czkPedidoDelivery(czkDlvChat.pedidoId);
            if(!p) { fecharChatDelivery(); return; }
            const ent = czkDlvChat.quem === "ent";
            document.getElementById("delivery-mini-nome").textContent = ent ? czkNomeEntregador(p.entregador) : (p.clienteNome || "Cliente");
            document.getElementById("delivery-mini-sub").textContent = "Pedido " + formatarNumeroPedido(p) + (ent ? " · Entregador" : " · Cliente");
            document.getElementById("dlv-seg-ent").classList.toggle("on", ent);
            document.getElementById("dlv-seg-cli").classList.toggle("on", !ent);
            const msgs = czkMsgsChatDelivery(p);
            czkDlvChat.n = msgs.length;
            const box = document.getElementById("delivery-mini-msgs");
            box.innerHTML = msgs.length
                ? msgs.map(m => { const minha = ent ? m.de === "admin" : m.de === "loja"; return `<div class="suporte-mini-m ${minha ? "loja" : ""}">${m.imagem ? "📷 Foto" : czkEscMini(m.texto)}</div>`; }).join("")
                : `<div style="color:#6b7686;font-size:12px;text-align:center;margin:auto">Sem mensagens ainda.</div>`;
            box.scrollTop = box.scrollHeight;
            if(ent) marcarEntregadorComoLidoAdmin(p.entregador); else marcarSuporteComoLidoAdmin(p.id);
        }
        function enviarChatDelivery() {
            if(!czkDlvChat) return;
            const inp = document.getElementById("delivery-mini-input");
            const texto = (inp.value || "").trim();
            const p = czkPedidoDelivery(czkDlvChat.pedidoId);
            if(!texto || !p) return;
            if(czkDlvChat.quem === "ent") {
                const login = p.entregador;
                if(!login) return;
                if(!chatEntregadores[login]) chatEntregadores[login] = [];
                chatEntregadores[login].push({ de: 'admin', texto, hora: Date.now(), lidoAdmin: true, lidoEntregador: false });
                czkSave("czk_chat_entregadores", chatEntregadores);
                marcarEntregadorComoLidoAdmin(login);
                if(typeof renderChatAdminConversa === "function") renderChatAdminConversa(login);
                if(typeof renderListaEntregadoresChatAdmin === "function") renderListaEntregadoresChatAdmin();
                atualizarBolinhaEntregador();
            } else {
                const antes = chatSuportePedidoAtual;
                document.getElementById("chat-suporte-input").value = texto;
                chatSuportePedidoAtual = p.id;
                enviarMensagemSuporte(); // reaproveita envio + notificação push ao cliente
                chatSuportePedidoAtual = antes;
                if(document.getElementById("modal-chat-suporte")?.style.display === "flex") renderChatSuporte();
                marcarSuporteComoLidoAdmin(p.id);
            }
            inp.value = "";
            czkRenderChatDelivery();
        }
        // mensagens novas chegando enquanto o cartão está aberto
        setInterval(() => {
            if(!czkDlvChat) return;
            const p = czkPedidoDelivery(czkDlvChat.pedidoId);
            if(p && czkMsgsChatDelivery(p).length !== czkDlvChat.n) czkRenderChatDelivery();
        }, 2500);

        // Lista, na aba "Finalizados", todo pedido cuja entrega já foi concluída (status "Entrega
        // finalizada"). Um pedido entra automaticamente aqui assim que o entregador marca a entrega
        // como concluída, e permanece nessa aba a partir daí.
        function renderPedidosFinalizadosAdmin() {
            czkMontarAbaDelivery();
            renderPedidosEmRotaAdmin();
            const container = document.getElementById("lista-pedidos-finalizados");
            if(!container) return;
            const termoBusca = (document.getElementById("busca-finalizados")?.value || "").trim().toLowerCase();
            const janelaTurno = czkJanelaTurno();
            // só entregas finalizadas pelos entregadores, dentro do turno
            const czkHoraEntregaFim = p => p.dataHoraFinalizado || p.dataHoraPedidoPronto || 0;
            let finalizados = historicoPedidos.filter(p => p.status === "Entrega finalizada" && p.entregador && czkHoraEntregaFim(p) >= janelaTurno.inicio && czkHoraEntregaFim(p) <= janelaTurno.fim);
            if(czkDeliveryFiltro !== "todos") finalizados = finalizados.filter(p => p.entregador === czkDeliveryFiltro);
            if(termoBusca) {
                finalizados = finalizados.filter(p => {
                    const alvo = [
                        p.clienteNome, p.whatsapp, p.endereco, p.cidade, p.metodo,
                        formatarNumeroPedido(p), (p.itens || []).join(' ')
                    ].join(' ').toLowerCase();
                    return alvo.includes(termoBusca);
                });
            }
            finalizados = finalizados.slice().sort((a, b) => czkHoraEntregaFim(b) - czkHoraEntregaFim(a));
            const e = czkEscMini;
            container.innerHTML = finalizados.length === 0
                ? `<div class="text-center text-white/40 text-sm py-6">Nenhuma entrega finalizada neste turno ainda.</div>`
                : finalizados.map(p => {
                    const fim = czkHoraEntregaFim(p);
                    const dur = (p.dataHoraAceite && p.dataHoraFinalizado) ? Math.max(0, Math.round((p.dataHoraFinalizado - p.dataHoraAceite) / 60000)) : null;
                    return `
                    <div class="dlv-fin">
                        <div class="dlv-hd">
                            <p class="dlv-tt"><small>${e(formatarNumeroPedido(p))}</small>${e(p.clienteNome)}</p>
                            <span class="dlv-fin-ok">Finalizado em: ${fim ? e(formatarDataHora(fim)) : '—'}</span>
                        </div>
                        <p class="dlv-meta"><span>${e(czkNomeEntregador(p.entregador))}</span><span>R$ ${(p.total || 0).toFixed(2)}</span><span>${e(p.metodo || '—')}</span>${dur !== null ? `<span>${dur} min de rota</span>` : ''}</p>
                        <p class="dlv-meta"><span>${e(p.endereco || '—')}${p.cidade ? ', ' + e(p.cidade) : ''}</span></p>
                        <div class="dlv-row">
                            <span class="dlv-meta"><span>${(p.itens || []).map(i => e(i)).join(' · ')}</span></span>
                            <button type="button" class="dlv-btn" onclick="imprimirPedido(${p.id})"><i class="ph ph-printer"></i> Imprimir</button>
                        </div>
                    </div>`;
                }).join('');
        }

        // Pedidos de retirada que já saíram da cozinha ("Pedido finalizado") mas ainda não
        // foram buscados pelo cliente na loja. Ficam numa sub-aba própria — não aparecem
        // nem em "Finalizados" como concluídos, nem são enviados para a área do entregador
        // (retirada não tem entregador).
        function renderPedidosRetiradaAdmin() {
            const container = document.getElementById("lista-pedidos-retirada");
            if(!container) return;
            const termoBusca = (document.getElementById("busca-retirada")?.value || "").trim().toLowerCase();
            let pendentes = historicoPedidos.filter(p => p.tipoEntrega === 'retirada' && p.status === 'Pedido finalizado');
            if(termoBusca) {
                pendentes = pendentes.filter(p => {
                    const alvo = [
                        p.clienteNome, p.whatsapp, formatarNumeroPedido(p), (p.itens || []).join(' ')
                    ].join(' ').toLowerCase();
                    return alvo.includes(termoBusca);
                });
            }
            pendentes = pendentes.slice().sort((a, b) => (b.dataHoraPedidoPronto || 0) - (a.dataHoraPedidoPronto || 0));

            const badge = document.getElementById("contador-retirada-badge");
            if(badge) { badge.textContent = pendentes.length; badge.classList.toggle("hidden", pendentes.length === 0); }

            container.innerHTML = pendentes.length === 0
                ? `<div class="text-center text-white/40 text-sm py-6">Nenhum pedido aguardando retirada.</div>`
                : pendentes.map(p => `
                    <div class="bg-black/40 border border-orange-500/50 rounded-xl p-4">
                        <div class="flex justify-between items-start flex-wrap gap-2">
                            <p class="text-sm font-bold text-orange-400"><i class="ph ph-shopping-bag"></i> ${formatarNumeroPedido(p)} · ${p.clienteNome}</p>
                            <p class="text-xs text-white/50">Pronto desde: ${p.dataHoraPedidoPronto ? formatarDataHora(p.dataHoraPedidoPronto) : '—'}</p>
                        </div>
                        <p class="text-xs text-white/60 mt-1">${p.data} às ${p.hora} · Total R$ ${p.total.toFixed(2)}</p>
                        <div class="grid sm:grid-cols-2 gap-x-4 gap-y-1 mt-2 text-xs text-white/70">
                            <p><i class="nxi-ri-whatsapp-line text-green-400"></i> ${p.whatsapp || '—'}</p>
                            <p><i class="ph ph-credit-card"></i> Pagamento: ${p.metodo || '—'}</p>
                        </div>
                        <div class="mt-2 text-xs text-white/70"><strong>Itens:</strong> ${(p.itens || []).join(' · ')}</div>
                        <div class="flex gap-2 mt-3">
                            <button onclick="marcarPedidoRetiradoAdmin(${p.id})" class="bg-orange-500 hover:bg-orange-400 text-[#16233d] text-xs font-bold px-3 py-2 rounded-lg"><i class="ph ph-check-circle"></i> Cliente retirou</button>
                            <button onclick="imprimirPedido(${p.id})" class="bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-2 rounded-lg"><i class="ph ph-printer"></i> Imprimir</button>
                        </div>
                    </div>
                `).join('');
        }
        // Marca que o cliente já veio buscar o pedido na loja — tira o pedido da sub-aba
        // "Retirada" e fecha o ciclo dele (continua aparecendo em "Finalizados"/Histórico).
        function marcarPedidoRetiradoAdmin(pedidoId) {
            atualizarStatusPedido(pedidoId, "Cliente retirou");
            czkAlert("Pedido marcado como retirado pelo cliente!");
            renderPedidosRetiradaAdmin(); renderBalcaoAdmin();
        }

        // Sub-aba "Balcão": lista as comandas de mesa ainda abertas (pedidos novos e em
        // andamento vão se somando nelas conforme os clientes pedem mais), com os itens
        // já lançados e o total corrente — para fechar assim que o cliente for pagar no caixa.
        // Reaproveita o mesmo mecanismo de comandas já usado na aba Mesas.
        function renderBalcaoAdmin() {
            const container = document.getElementById("lista-pedidos-balcao");
            if(!container) return;
            const termoBusca = (document.getElementById("busca-balcao")?.value || "").trim().toLowerCase();
            let abertas = comandas.filter(c => c.status === 'aberta');
            if(termoBusca) {
                abertas = abertas.filter(c => nomeMesa(c.mesa).toLowerCase().includes(termoBusca));
            }
            abertas = abertas.slice().sort((a, b) => (b.id || 0) - (a.id || 0));

            const badge = document.getElementById("contador-balcao-badge");
            if(badge) { badge.textContent = abertas.length; badge.classList.toggle("hidden", abertas.length === 0); }

            container.innerHTML = abertas.length === 0
                ? `<div class="text-center text-white/40 text-sm py-6">Nenhuma comanda aberta no momento.</div>`
                : abertas.map(c => {
                    const pedidosMesa = historicoPedidos.filter(p => c.pedidosIds.includes(p.id));
                    const prontos = pedidosMesa.filter(p => p.status === "Pedido finalizado" || p.status === "Entrega finalizada").length;
                    const itensAgrupados = {};
                    pedidosMesa.forEach(p => (p.itensOriginais || []).forEach(item => {
                        if(!itensAgrupados[item.nome]) itensAgrupados[item.nome] = 0;
                        itensAgrupados[item.nome] += item.quantidade;
                    }));
                    const itensTexto = Object.entries(itensAgrupados).map(([nome, qtd]) => `${qtd}x ${nome}`).join(' · ');

                    // Quantos itens já foram entregues na mesa vs. quantos ainda faltam — pra mostrar
                    // um aviso destacado quando tem algo pronto esperando ser servido, mesmo sem garçom.
                    let itensProntos = 0, itensPendentes = 0;
                    pedidosMesa.forEach(p => {
                        if(p.status !== 'Pedido finalizado') return;
                        const itens = p.itensOriginais || [];
                        if(!itens.length) { if(p.servidoEm) itensProntos++; else itensPendentes++; return; }
                        const servidoStatus = (Array.isArray(p.itensServidos) && p.itensServidos.length === itens.length) ? p.itensServidos : (p.servidoEm ? itens.map(() => p.servidoEm) : itens.map(() => null));
                        servidoStatus.forEach(v => v ? itensProntos++ : itensPendentes++);
                    });
                    const expandido = !!balcaoItensExpandidos[c.id];

                    return `
                    <div class="bg-black/40 border ${itensPendentes > 0 ? 'border-emerald-400 ring-1 ring-emerald-400/50' : 'border-amber-500/50'} rounded-xl p-4">
                        <div class="flex justify-between items-start flex-wrap gap-2">
                            <p class="text-sm font-bold text-amber-400"><i class="ph ph-fork-knife"></i> ${nomeMesa(c.mesa)}</p>
                            <p class="text-xs text-white/50">Aberta às ${c.abertaEm || ''}</p>
                        </div>
                        <p class="text-xs text-white/60 mt-1">${c.pedidosIds.length} pedido(s) · ${prontos} pronto(s)</p>
                        <div class="mt-2 text-xs text-white/70"><strong>Itens:</strong> ${itensTexto || '—'}</div>
                        ${itensPendentes > 0 ? `<p class="text-[11px] text-emerald-300 font-bold mt-1"><i class="ph ph-bell"></i> ${itensPendentes} item(ns) pronto(s) pra servir</p>` : ''}
                        <div class="flex justify-between items-center mt-3">
                            <p class="font-bold text-emerald-400 text-lg">R$ ${c.total.toFixed(2)}</p>
                            <div class="flex items-center gap-2">
                                <button onclick="toggleItensBalcao(${c.id})" class="bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-lg"><i class="nxi-lu-concierge-bell"></i> ${expandido ? 'Esconder itens' : 'Servir itens'}</button>
                                <button onclick="fecharComandaAdmin(${c.id})" class="bg-amber-500 hover:bg-amber-400 text-[#16233d] text-xs font-bold px-3 py-2 rounded-lg"><i class="ph ph-storefront"></i> Fechar Comanda</button>
                            </div>
                        </div>
                        ${expandido ? `
                        <div class="border-t border-white/15 mt-3 pt-2">
                            <p class="text-[11px] font-bold text-white/50 mb-1 uppercase tracking-wide">Status dos lançamentos</p>
                            ${gerarStatusItensPedidosMesaHTML(pedidosMesa)}
                        </div>` : ''}
                    </div>
                `;
                }).join('');
        }

        // Mostra/esconde, dentro do card da mesa no balcão, o painel de status por item — pro
        // dono que trabalha sozinho (sem garçom) conseguir marcar "Servido" direto do balcão,
        // sem precisar de um segundo acesso/celular pro papel de garçom.
        function toggleItensBalcao(comandaId) {
            balcaoItensExpandidos[comandaId] = !balcaoItensExpandidos[comandaId];
            renderBalcaoAdmin();
        }

        // Mesma ideia do toggleItensBalcao, só que pra tela "Em andamento" — permite marcar os
        // itens de um pedido de mesa como servidos direto ali, sem precisar antes clicar em
        // "Finalizar Pedido" e trocar pra aba Balcão.
        function toggleItensAndamento(pedidoId) {
            andamentoItensExpandidos[pedidoId] = !andamentoItensExpandidos[pedidoId];
            renderPedidosAtivos();
        }

        // =========================================================================
        //  CHAT DE SUPORTE (cliente <-> loja), por pedido
        // =========================================================================
        let chatSuporte = {}; // { [pedidoId ou chaveGeral]: [{ de:'cliente'|'loja', texto, hora }] }
        let chatSuporteMeta = {}; // { [chaveGeral]: { motivo, clienteWhats, clienteNome, criadoEm } } - só para conversas gerais (não ligadas a pedido)
        let chatSuportePedidoAtual = null;
        let subabaSuporteClienteAtual = 'historico'; // 'historico' (todas as conversas) ou 'cancelados' (só pedidos cancelados)

        // Troca entre as sub-abas do modal de suporte do cliente: Histórico de chat / Pedidos cancelados
        function abrirSubabaSuporteCliente(aba) {
            subabaSuporteClienteAtual = aba;
            const btnHistorico = document.getElementById("subaba-suporte-historico-btn");
            const btnCancelados = document.getElementById("subaba-suporte-cancelados-btn");
            if(btnHistorico) btnHistorico.classList.toggle("ativa", aba === 'historico');
            if(btnCancelados) btnCancelados.classList.toggle("ativa", aba === 'cancelados');
            renderListaSuporteCliente();
        }

        // Na aba "Conversas de suporte" o chat fica acoplado à direita da lista (em vez de modal por cima).
        let czkChatSuporteOrigem = null;
        function czkAcoplarChatSuporte(acoplar, slotId) {
            const modal = document.getElementById("modal-chat-suporte");
            const slot = document.getElementById(slotId || "suporte-chat-slot");
            if(!modal) return;
            if(!czkChatSuporteOrigem) czkChatSuporteOrigem = modal.parentNode;
            if(acoplar) { if(!slot) return; if(modal.parentNode !== slot) slot.appendChild(modal); modal.classList.add("suporte-docado"); }
            else { if(czkChatSuporteOrigem && modal.parentNode !== czkChatSuporteOrigem) czkChatSuporteOrigem.appendChild(modal); modal.classList.remove("suporte-docado"); }
        }
        function czkChatSuporteAcopladoOculto() {
            const modal = document.getElementById("modal-chat-suporte");
            return !!(modal && modal.classList.contains("suporte-docado") && modal.getClientRects().length === 0);
        }
        function czkSuporteTabVisivel() {
            const c = document.getElementById("subtab-suporte-conteudo");
            return !!(adminLogado && c && c.style.display === "block" && document.getElementById("admin-panel")?.style.display === "block" && c.getClientRects().length > 0);
        }

        function czkCancelTabVisivel() {
            const c = document.getElementById("subtab-cancelamentos-conteudo");
            return !!(adminLogado && c && c.style.display === "block" && document.getElementById("admin-panel")?.style.display === "block" && c.getClientRects().length > 0);
        }

        function abrirChatSuporte(pedidoId) {
            chatSuportePedidoAtual = pedidoId;
            const ehGeral = typeof pedidoId === 'string' && pedidoId.indexOf('geral_') === 0;
            const pedido = ehGeral ? null : historicoPedidos.find(p => p.id == pedidoId);
            const ehSobreCancelamento = !!(pedido && (pedido.cancelamentoPendente || pedido.status === 'Cancelado'));
            const acoplarCancel = ehSobreCancelamento && window.innerWidth > 900 && czkCancelTabVisivel();
            const acoplar = (ehGeral && czkSuporteTabVisivel()) || acoplarCancel;
            czkAcoplarChatSuporte(acoplar, acoplarCancel ? "cancel-chat-slot" : "suporte-chat-slot");
            let tituloChat = pedido ? `Suporte · ${formatarNumeroPedido(pedido)}` : (ehGeral && chatSuporteMeta[pedidoId] ? `Suporte · ${chatSuporteMeta[pedidoId].motivo}` : 'Suporte');
            if(acoplar && chatSuporteMeta[pedidoId]) {
                const metaAc = chatSuporteMeta[pedidoId];
                const cliAc = clientesCadastrados.find(c => c.whats === metaAc.clienteWhats);
                tituloChat += ` · ${(cliAc && cliAc.nome) || metaAc.clienteNome || 'Cliente'}`;
            }
            document.getElementById("chat-suporte-titulo").textContent = tituloChat;
            const inputMsg = document.getElementById("chat-suporte-input");
            if(inputMsg) inputMsg.placeholder = ehSobreCancelamento ? "Digite o motivo do cancelamento do pedido..." : "Digite uma mensagem...";
            renderChatSuporte();
            document.getElementById("modal-chat-suporte").style.display = "flex";
            if(adminLogado) marcarSuporteComoLidoAdmin(pedidoId);
            atualizarBolinhaSuporte();
            if(acoplar) renderSuporteGeralAdmin();
        }

        function fecharChatSuporte() {
            document.getElementById("modal-chat-suporte").style.display = "none";
            czkAcoplarChatSuporte(false);
            chatSuportePedidoAtual = null;
            atualizarBolinhaSuporte();
        }

        function renderChatSuporte() {
            const container = document.getElementById("chat-suporte-mensagens");
            if(!container || chatSuportePedidoAtual === null) return;
            const msgs = chatSuporte[chatSuportePedidoAtual] || [];
            const souAdmin = !!adminLogado;
            if(msgs.length === 0) {
                const pedidoAtualObj = historicoPedidos.find(p => p.id == chatSuportePedidoAtual);
                const ehSobreCancelamento = !!(pedidoAtualObj && (pedidoAtualObj.cancelamentoPendente || pedidoAtualObj.status === 'Cancelado'));
                container.innerHTML = ehSobreCancelamento
                    ? `<div class="text-center text-white/40 text-xs py-6">Digite o motivo do cancelamento do pedido.</div>`
                    : `<div class="text-center text-white/40 text-xs py-6">Nenhuma mensagem ainda. Diga como podemos te ajudar.</div>`;
            } else {
                container.innerHTML = msgs.map(m => {
                    const minhaMensagem = (souAdmin && m.de === 'loja') || (!souAdmin && m.de === 'cliente');
                    const conteudo = m.imagem
                        ? `<img src="${m.imagem}" onclick="czkVerImagemChat('${m.imagem}')" style="max-width:160px;border-radius:10px;cursor:zoom-in;display:block;">`
                        : `<p>${m.texto}</p>`;
                    return `<div class="flex ${minhaMensagem ? 'justify-end' : 'justify-start'}">
                        <div class="max-w-[75%] px-3 py-2 rounded-xl text-sm ${minhaMensagem ? 'bg-blue-700 text-white' : 'bg-black/40 text-white/90'}">
                            ${conteudo}
                            <p class="text-[10px] text-white/50 mt-1 text-right">${m.hora}</p>
                        </div>
                    </div>`;
                }).join('');
            }
            container.scrollTop = container.scrollHeight;
        }

        // Envia uma foto (dataURL já comprimida) pro Supabase Storage e devolve a URL pública.
        // Se o envio falhar por qualquer motivo, devolve a própria dataURL (o chat continua funcionando como antes).
        async function czkFotoChatParaStorage(dataUrl) {
            try {
                const blob = await (await fetch(dataUrl)).blob();
                const arquivo = new File([blob], `foto-${Math.random().toString(36).slice(2, 8)}.jpg`, { type: 'image/jpeg' });
                return await czkUploadArquivoStorage(arquivo, "chat-fotos");
            } catch(e) {
                console.warn('[chat] upload da foto falhou, salvando inline', e);
                return dataUrl;
            }
        }

        // Lê a foto escolhida (câmera ou galeria), comprime (máx. 1280px, JPEG 82%), envia pro Storage e entrega
        // a URL pro callback de envio de cada chat. O registro do chat guarda só o link, não a foto inteira.
        // Se a compressão ou o upload falharem, cai pro comportamento antigo (foto em base64).
        function czkAnexarFotoChat(inputEl, callbackEnvio) {
            const file = inputEl.files && inputEl.files[0];
            if(!file) return;
            const enviarOriginal = () => {
                const reader = new FileReader();
                reader.onload = e => { callbackEnvio(e.target.result); inputEl.value = ""; };
                reader.readAsDataURL(file);
            };
            czkComprimirImagem(file, 1280, 1280, 0.82)
                .then(dataUrl => czkFotoChatParaStorage(dataUrl))
                .then(valor => { callbackEnvio(valor); inputEl.value = ""; })
                .catch(enviarOriginal);
        }

        // Abre a foto enviada no chat em tamanho grande (lightbox simples).
        function czkVerImagemChat(src) {
            const overlay = document.createElement("div");
            overlay.setAttribute("style", "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.9);display:flex;align-items:center;justify-content:center;padding:20px;cursor:zoom-out;");
            overlay.innerHTML = `<img src="${src}" style="max-width:100%;max-height:100%;border-radius:8px;">`;
            overlay.onclick = () => overlay.remove();
            document.body.appendChild(overlay);
        }

        function enviarMensagemSuporte() {
            const input = document.getElementById("chat-suporte-input");
            const texto = (input.value || "").trim();
            if(!texto || chatSuportePedidoAtual === null) return;
            const de = adminLogado ? 'loja' : 'cliente';
            if(!chatSuporte[chatSuportePedidoAtual]) chatSuporte[chatSuportePedidoAtual] = [];
            chatSuporte[chatSuportePedidoAtual].push({ de, texto, hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), lidoAdmin: adminLogado });
            czkSave("czk_chat_suporte", chatSuporte);
            input.value = "";
            renderChatSuporte();
            atualizarBolinhaSuporte();
            const ehGeral = typeof chatSuportePedidoAtual === 'string' && chatSuportePedidoAtual.indexOf('geral_') === 0;
            if(ehGeral) {
                const meta = chatSuporteMeta[chatSuportePedidoAtual];
                const whats = meta ? meta.clienteWhats : chatSuportePedidoAtual.replace('geral_', '');
                const cliente = clientesCadastrados.find(c => c.whats === whats);
                const nomeCliente = (cliente && cliente.nome) || (meta && meta.clienteNome) || whats;
                if(de === 'loja') czkNotificarPush('cliente', whats, 'Resposta do estabelecimento 💬', texto.substring(0, 80), { tipo: 'suporte_geral' });
                else czkNotificarPush('admin', null, `Mensagem de ${nomeCliente} 💬`, texto.substring(0, 80), { tipo: 'suporte_geral' });
                return;
            }
            const pedido = historicoPedidos.find(p => p.id == chatSuportePedidoAtual);
            if(pedido) {
                if(de === 'loja') czkNotificarPush('cliente', pedido.clienteId, 'Resposta do estabelecimento 💬', texto.substring(0, 80), { pedidoId: pedido.id, tipo: 'suporte' });
                else czkNotificarPush('admin', null, `Mensagem de ${pedido.clienteNome} 💬`, texto.substring(0, 80), { pedidoId: pedido.id, tipo: 'suporte' });
            }
        }

        // Mesma lógica de enviarMensagemSuporte, mas envia uma foto (base64) no lugar de texto.
        function enviarFotoSuporte(dataUrl) {
            if(chatSuportePedidoAtual === null) return;
            const de = adminLogado ? 'loja' : 'cliente';
            if(!chatSuporte[chatSuportePedidoAtual]) chatSuporte[chatSuportePedidoAtual] = [];
            chatSuporte[chatSuportePedidoAtual].push({ de, imagem: dataUrl, hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), lidoAdmin: adminLogado });
            czkSave("czk_chat_suporte", chatSuporte);
            renderChatSuporte();
            atualizarBolinhaSuporte();
            const ehGeral = typeof chatSuportePedidoAtual === 'string' && chatSuportePedidoAtual.indexOf('geral_') === 0;
            if(ehGeral) {
                const meta = chatSuporteMeta[chatSuportePedidoAtual];
                const whats = meta ? meta.clienteWhats : chatSuportePedidoAtual.replace('geral_', '');
                const cliente = clientesCadastrados.find(c => c.whats === whats);
                const nomeCliente = (cliente && cliente.nome) || (meta && meta.clienteNome) || whats;
                if(de === 'loja') czkNotificarPush('cliente', whats, 'Resposta do estabelecimento 💬', '📷 Foto', { tipo: 'suporte_geral' });
                else czkNotificarPush('admin', null, `Mensagem de ${nomeCliente} 💬`, '📷 Foto', { tipo: 'suporte_geral' });
                return;
            }
            const pedido = historicoPedidos.find(p => p.id == chatSuportePedidoAtual);
            if(pedido) {
                if(de === 'loja') czkNotificarPush('cliente', pedido.clienteId, 'Resposta do estabelecimento 💬', '📷 Foto', { pedidoId: pedido.id, tipo: 'suporte' });
                else czkNotificarPush('admin', null, `Mensagem de ${pedido.clienteNome} 💬`, '📷 Foto', { pedidoId: pedido.id, tipo: 'suporte' });
            }
        }

        // Abre uma NOVA conversa geral do cliente com o admin (não vinculada a nenhum
        // pedido específico), pedindo antes o motivo do atendimento. Cada clique nesse
        // botão sempre começa uma conversa nova e limpa — o histórico de conversas
        // antigas fica preservado, só acessível pela lista abaixo do botão.
        function abrirChatComAdmin() {
            if(!clienteAtual) return;
            document.getElementById("motivo-suporte-input").value = "";
            document.getElementById("motivo-suporte-erro").classList.add("hidden");
            document.getElementById("czk-modal-motivo-suporte").style.display = "flex";
        }
        function fecharModalMotivoSuporte() {
            document.getElementById("czk-modal-motivo-suporte").style.display = "none";
        }
        function confirmarMotivoSuporte() {
            const input = document.getElementById("motivo-suporte-input");
            const motivo = (input.value || "").trim();
            if(!motivo) { document.getElementById("motivo-suporte-erro").classList.remove("hidden"); return; }
            fecharModalMotivoSuporte();
            const chave = `geral_${Date.now()}_${clienteAtual.whats}`;
            chatSuporteMeta[chave] = { motivo, clienteWhats: clienteAtual.whats, clienteNome: clienteAtual.nome, criadoEm: new Date().toISOString() };
            czkSave("czk_chat_suporte_meta", chatSuporteMeta);
            chatSuporte[chave] = [{ de: 'cliente', texto: motivo, hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), lidoAdmin: false }];
            czkSave("czk_chat_suporte", chatSuporte);
            czkNotificarPush('admin', null, `Novo atendimento de ${clienteAtual.nome} 💬`, motivo.substring(0, 80), { tipo: 'suporte_geral' });
            abrirChatSuporte(chave);
            renderListaSuporteCliente();
            atualizarBolinhaSuporte();
        }

        // =========================================================================
        //  BOLINHA FLUTUANTE DE SUPORTE (aviso de mensagens não lidas, em qualquer
        //  tela do painel admin — igual a uma bolha de mensageiro: arrastável e com
        //  contador de mensagens não lidas)
        // =========================================================================
        let bolinhaSuporteFechadaManualmente = false; // true se o admin clicou no "x" para dispensar
        let bolinhaSuporteUltimoTotal = 0;
        let bolinhaSuportePosicionada = false;

        // Marca como lidas (pelo admin) todas as mensagens do cliente numa conversa específica.
        function marcarSuporteComoLidoAdmin(chave) {
            if(chave === null || chave === undefined) return;
            const msgs = chatSuporte[chave];
            if(!msgs || !msgs.length) return;
            let mudou = false;
            msgs.forEach(m => { if(m.de === 'cliente' && !m.lidoAdmin) { m.lidoAdmin = true; mudou = true; } });
            if(mudou) { czkSave("czk_chat_suporte", chatSuporte); atualizarBolinhaSuporte(); }
        }

        // Conta o total de mensagens de clientes ainda não lidas pelo admin, em todas as conversas.
        function contarMensagensSuporteNaoLidas() {
            let total = 0;
            for(const chave in chatSuporte) {
                total += (chatSuporte[chave] || []).filter(m => m.de === 'cliente' && !m.lidoAdmin).length;
            }
            return total;
        }

        // Retorna as chaves das conversas que possuem pelo menos 1 mensagem não lida.
        function conversasSuporteNaoLidas() {
            return Object.keys(chatSuporte).filter(chave => (chatSuporte[chave] || []).some(m => m.de === 'cliente' && !m.lidoAdmin));
        }

        // Atualiza a exibição/contador da bolinha flutuante. Chamada sempre que o
        // chat de suporte muda (mensagem enviada, recebida, aberta/fechada, etc).
        function atualizarBolinhaSuporte() {
            const bubble = document.getElementById("suporte-float-bubble");
            if(!bubble) return;
            const painelAberto = document.getElementById("admin-panel")?.style.display === "block";
            if(!adminLogado || !painelAberto) { bubble.classList.add("hidden"); return; }
            // some enquanto o próprio chat de suporte já está aberto, pra não ficar redundante
            // exceção: filtro "Lidas" ligado na aba de suporte e chegou conversa nova escondida pelo filtro -> a bolinha avisa
            let filtroEscondeNova = false;
            try { filtroEscondeNova = czkSuporteTabVisivel() && suporteFiltroLeitura === 'lidas' && conversasSuporteNaoLidas().some(k => k.indexOf('geral_') === 0); } catch(e) {}
            if(!filtroEscondeNova && document.getElementById("modal-chat-suporte")?.style.display === "flex" && !czkChatSuporteAcopladoOculto()) { bubble.classList.add("hidden"); return; }
            const total = contarMensagensSuporteNaoLidas();
            // se chegou mensagem nova, cancela um "fechei manualmente" anterior
            if(total > bolinhaSuporteUltimoTotal) bolinhaSuporteFechadaManualmente = false;
            bolinhaSuporteUltimoTotal = total;
            const miniAberto = miniChaveSuporte !== null;
            const listaPop = document.getElementById("suporte-lista-pop");
            if(total === 0 && !miniAberto) {
                bubble.classList.add("hidden"); bubble.classList.remove("suporte-pisca");
                if(listaPop) listaPop.style.display = "none";
                return;
            }
            // pisca só quando há não lidas e nenhum popup (lista/mini chat) está aberto
            const listaAberta = !!listaPop && listaPop.style.display === "block";
            bubble.classList.toggle("suporte-pisca", total > 0 && !miniAberto && !listaAberta);
            if(listaAberta) { renderListaPopSuporte(); }
            if(miniAberto) renderMiniChatSuporte();
            const badge = document.getElementById("suporte-float-badge");
            if(badge) badge.textContent = total > 99 ? "99+" : total;
            bubble.classList.remove("hidden");
            posicionarBolinhaSuporteInicial();
        }

        // Posiciona a bolinha no canto inferior direito na primeira vez que ela aparece
        // (fica visível mas não em cima de nenhum botão importante).
        function posicionarBolinhaSuporteInicial() {
            if(bolinhaSuportePosicionada) return;
            const bubble = document.getElementById("suporte-float-bubble");
            if(!bubble) return;
            bubble.style.left = "auto";
            bubble.style.top = "auto";
            bubble.style.right = "18px";
            bubble.style.bottom = "300px";
            bolinhaSuportePosicionada = true;
        }

        // O "x" fecha/dispensa a bolinha até a próxima mensagem nova chegar.
        function fecharBolinhaSuporte(event) {
            event.stopPropagation();
            bolinhaSuporteFechadaManualmente = true;
            document.getElementById("suporte-float-bubble")?.classList.add("hidden");
        }

        // Clique (sem ter arrastado) na bolinha: se só tem 1 conversa não lida, abre ela
        // direto; se tem mais de uma, abre a lista de "Conversas de suporte" no painel.
        let miniChaveSuporte = null;
        const czkEscMini = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));

        function infoConversaSuporte(chave) {
            const msgs = chatSuporte[chave] || [];
            const naoLidas = msgs.filter(m => m.de === 'cliente' && !m.lidoAdmin).length;
            if(typeof chave === 'string' && chave.indexOf('geral_') === 0) {
                const meta = chatSuporteMeta[chave];
                const cli = meta ? clientesCadastrados.find(c => c.whats === meta.clienteWhats) : null;
                return { chave, msgs, naoLidas, nome: (cli && cli.nome) || (meta && meta.clienteNome) || 'Cliente', motivo: (meta && meta.motivo) || 'Suporte' };
            }
            const p = historicoPedidos.find(p => p.id == chave);
            return { chave, msgs, naoLidas, nome: p ? p.clienteNome : 'Cliente', motivo: p ? 'Pedido ' + formatarNumeroPedido(p) : 'Pedido' };
        }

        // Posiciona um cartão (lista/mini chat) ao lado da bolinha, no lado que cabe,
        // sem nunca sair da tela.
        function czkPosicionarPopNaBolinha(el, bubbleId) {
            const bubble = document.getElementById(bubbleId);
            if(!el || !bubble) return;
            const r = bubble.getBoundingClientRect();
            const estavaOculto = getComputedStyle(el).display === "none";
            if(estavaOculto) { el.style.visibility = "hidden"; el.style.display = "block"; }
            const w = el.offsetWidth, h = el.offsetHeight;
            if(estavaOculto) { el.style.display = "none"; el.style.visibility = ""; }
            const vw = window.innerWidth, vh = window.innerHeight, m = 10;
            const lim = (v, min, max) => Math.max(min, Math.min(v, max));
            let left, top;
            const cabeDireita = vw - r.right - m >= w + m, cabeEsquerda = r.left - m >= w + m;
            if(cabeDireita || cabeEsquerda) {
                const naEsquerdaDaTela = (r.left + r.width / 2) < vw / 2;
                left = (naEsquerdaDaTela ? cabeDireita : !cabeEsquerda) ? r.right + m : r.left - m - w;
                top = r.bottom - h;
            } else {
                left = r.left + r.width / 2 - w / 2;
                top = (r.top - m - h >= m) ? r.top - m - h : r.bottom + m;
            }
            el.style.left = lim(left, m, vw - w - m) + "px";
            el.style.top = lim(top, m, vh - h - m) + "px";
            el.style.right = "auto"; el.style.bottom = "auto";
        }

        // Reposiciona os cartões abertos depois de arrastar uma bolinha.
        function czkReposicionarPopsBolinhas() {
            [["suporte-lista-pop","suporte-float-bubble"],["suporte-mini","suporte-float-bubble"],["entregador-lista-pop","entregador-float-bubble"],["entregador-mini","entregador-float-bubble"]].forEach(([id, b]) => {
                const el = document.getElementById(id);
                if(el && el.style.display === "block") czkPosicionarPopNaBolinha(el, b);
            });
        }

        function posicionarPopSuporte(el) {
            czkPosicionarPopNaBolinha(el, "suporte-float-bubble");
        }

        function renderListaPopSuporte() {
            const el = document.getElementById("suporte-lista-pop");
            el.innerHTML = conversasSuporteNaoLidas().map(infoConversaSuporte).map(i =>
                `<button class="suporte-pop-it" data-chave="${czkEscMini(i.chave)}" onclick="abrirMiniChatSuporte(this.dataset.chave)"><div style="display:flex;justify-content:space-between;gap:8px"><b style="color:#1d5fd6">${czkEscMini(i.nome)}</b><span class="suporte-pop-n">${i.naoLidas}</span></div><div class="suporte-pop-mot">Motivo: ${czkEscMini(i.motivo)}</div></button>`).join("");
        }

        function renderMiniChatSuporte() {
            if(miniChaveSuporte === null) return;
            const i = infoConversaSuporte(miniChaveSuporte);
            document.getElementById("suporte-mini-nome").textContent = i.nome;
            document.getElementById("suporte-mini-motivo").textContent = "Motivo: " + i.motivo;
            const box = document.getElementById("suporte-mini-msgs");
            box.innerHTML = i.msgs.map(m => `<div class="suporte-mini-m ${m.de === 'loja' ? 'loja' : ''}">${m.imagem ? '📷 Foto' : czkEscMini(m.texto)}</div>`).join("");
            box.scrollTop = box.scrollHeight;
        }

        function abrirMiniChatSuporte(chave) {
            miniChaveSuporte = chave;
            document.getElementById("suporte-lista-pop").style.display = "none";
            renderMiniChatSuporte();
            const mini = document.getElementById("suporte-mini");
            posicionarPopSuporte(mini);
            mini.style.display = "block";
            atualizarBolinhaSuporte();
        }

        function fecharMiniChatSuporte() {
            miniChaveSuporte = null;
            document.getElementById("suporte-mini").style.display = "none";
            atualizarBolinhaSuporte();
        }

        function enviarMiniChatSuporte() {
            const inp = document.getElementById("suporte-mini-input");
            const texto = (inp.value || "").trim();
            if(!texto || miniChaveSuporte === null) return;
            const antes = chatSuportePedidoAtual;
            document.getElementById("chat-suporte-input").value = texto;
            chatSuportePedidoAtual = miniChaveSuporte;
            enviarMensagemSuporte(); // reaproveita envio + notificação push
            chatSuportePedidoAtual = antes;
            if(document.getElementById("modal-chat-suporte")?.style.display === "flex") renderChatSuporte();
            marcarSuporteComoLidoAdmin(miniChaveSuporte); // responder = conversa lida
            inp.value = "";
            renderMiniChatSuporte();
        }

        function irParaSuporteMini() {
            const k = miniChaveSuporte;
            fecharMiniChatSuporte();
            switchTab("pedidos-ativos");
            switchSubTabPedidos("suporte");
            setTimeout(() => abrirChatSuporte(k), 60);
        }

        // Clique (sem ter arrastado) na bolinha: abre/fecha a lista de conversas não lidas
        // (ou fecha o mini chat, se estiver aberto).
        function cliqueBolinhaSuporte(event) {
            const bubble = document.getElementById("suporte-float-bubble");
            if(!bubble) return;
            if(bubble.dataset.arrastou === "1") { bubble.dataset.arrastou = "0"; return; }
            if(miniChaveSuporte !== null) { fecharMiniChatSuporte(); return; }
            const lista = document.getElementById("suporte-lista-pop");
            if(lista.style.display === "block") { lista.style.display = "none"; atualizarBolinhaSuporte(); return; }
            renderListaPopSuporte();
            posicionarPopSuporte(lista);
            lista.style.display = "block";
            atualizarBolinhaSuporte();
        }

        // Torna a bolinha arrastável (mouse e toque), e "encosta" na borda mais
        // próxima (esquerda ou direita) ao soltar, como uma bolha de mensageiro.
        (function configurarArrastarBolinhaSuporte() {
            const bubble = document.getElementById("suporte-float-bubble");
            if(!bubble) return;
            let arrastando = false, moveuBastante = false, offsetX = 0, offsetY = 0;

            function iniciar(x, y) {
                arrastando = true; moveuBastante = false;
                const rect = bubble.getBoundingClientRect();
                offsetX = x - rect.left; offsetY = y - rect.top;
                bubble.style.left = rect.left + "px";
                bubble.style.top = rect.top + "px";
                bubble.style.right = "auto";
                bubble.style.bottom = "auto";
                bubble.classList.add("arrastando");
            }
            function mover(x, y) {
                if(!arrastando) return;
                if(Math.abs(x - (offsetX + bubble.getBoundingClientRect().left)) > 3 || Math.abs(y - (offsetY + bubble.getBoundingClientRect().top)) > 3) moveuBastante = true;
                const largura = bubble.offsetWidth, altura = bubble.offsetHeight;
                let novoX = Math.max(4, Math.min(window.innerWidth - largura - 4, x - offsetX));
                let novoY = Math.max(4, Math.min(window.innerHeight - altura - 4, y - offsetY));
                bubble.style.left = novoX + "px";
                bubble.style.top = novoY + "px";
            }
            function soltar() {
                if(!arrastando) return;
                arrastando = false;
                bubble.classList.remove("arrastando");
                bubble.dataset.arrastou = moveuBastante ? "1" : "0";
                // solta onde o usuário largou (sem encostar na borda) e reposiciona cartões abertos
                if(moveuBastante) czkReposicionarPopsBolinhas();
            }
            bubble.addEventListener("pointerdown", (e) => {
                if(e.target.closest(".suporte-float-x")) return;
                iniciar(e.clientX, e.clientY); try { bubble.setPointerCapture(e.pointerId); } catch(err){}
            });
            bubble.addEventListener("pointermove", (e) => { if(arrastando) mover(e.clientX, e.clientY); });
            bubble.addEventListener("pointerup", soltar);
            bubble.addEventListener("pointercancel", soltar);
        })();

        // Lista de conversas de suporte do cliente (aparece na subaba "Suporte").
        function abrirModalSuporteCliente() {
            subabaSuporteClienteAtual = 'historico';
            document.getElementById("subaba-suporte-historico-btn")?.classList.add("ativa");
            document.getElementById("subaba-suporte-cancelados-btn")?.classList.remove("ativa");
            renderListaSuporteCliente();
            document.getElementById("modal-suporte-cliente").style.display = "flex";
        }

        function fecharModalSuporteCliente() {
            document.getElementById("modal-suporte-cliente").style.display = "none";
        }

        // Prévia da última mensagem na lista de conversas: foto não tem "texto", então mostra "📷 Foto"
        // (antes, uma foto como última mensagem quebrava a lista e o Suporte do cliente não abria).
        function czkPreviaMsgChat(m) {
            if(!m) return '';
            if(m.imagem) return '📷 Foto';
            return String(m.texto || '').substring(0, 60);
        }

        function renderListaSuporteCliente() {
            const container = document.getElementById("lista-suporte-cliente");
            if(!container) return;

            // ===== Sub-aba: Pedidos cancelados (unifica todos os pedidos cancelados do cliente) =====
            if(subabaSuporteClienteAtual === 'cancelados') {
                const pedidosCancelados = getPedidosDoCliente().filter(p => p.status === 'Cancelado');
                if(pedidosCancelados.length === 0) {
                    container.innerHTML = `<div class="text-center text-white/50 py-8">Nenhum pedido cancelado até agora.</div>`;
                    return;
                }
                container.innerHTML = pedidosCancelados.map(p => {
                    const msgs = chatSuporte[p.id] || [];
                    const ultima = msgs[msgs.length - 1];
                    return `<div class="bg-black/40 p-4 rounded-xl border border-red-800/50 cursor-pointer hover:border-red-500" onclick="abrirChatSuporte(${p.id})">
                        <div class="flex justify-between items-center">
                            <p class="text-sm font-bold text-blue-800">${formatarNumeroPedido(p)}</p>
                            <p class="text-xs text-red-400 font-semibold">Cancelado</p>
                        </div>
                        <p class="text-xs text-white/60 mt-1">${ultima ? (ultima.de === 'loja' ? 'Loja: ' : 'Você: ') + czkPreviaMsgChat(ultima) : 'Nenhuma mensagem ainda. Toque para conversar.'}</p>
                    </div>`;
                }).join('');
                return;
            }

            // ===== Sub-aba: Histórico de chat (todas as conversas de suporte do cliente) =====
            const chavesGerais = clienteAtual
                ? Object.keys(chatSuporte).filter(k => k.indexOf('geral_') === 0 && chatSuporteMeta[k] && chatSuporteMeta[k].clienteWhats === clienteAtual.whats)
                    .sort((a, b) => (chatSuporteMeta[b].criadoEm || '').localeCompare(chatSuporteMeta[a].criadoEm || ''))
                : [];
            const pedidos = getPedidosDoCliente().filter(p => p.cancelamentoPendente || p.status === 'Cancelado' || (chatSuporte[p.id] && chatSuporte[p.id].length > 0));
            if(pedidos.length === 0 && chavesGerais.length === 0) {
                container.innerHTML = `<div class="text-center text-white/50 py-8">Nenhuma conversa de suporte no momento.<br>Toque em "Falar com o suporte" acima para começar, ou uma conversa aparece aqui automaticamente ao solicitar o cancelamento de um pedido.</div>`;
                return;
            }
            const htmlGeral = chavesGerais.map(chave => {
                const msgs = chatSuporte[chave] || [];
                const ultima = msgs[msgs.length - 1];
                const meta = chatSuporteMeta[chave];
                return `<div class="bg-black/40 p-4 rounded-xl border border-blue-800/50 cursor-pointer hover:border-blue-500" onclick="abrirChatSuporte('${chave}')">
                    <div class="flex justify-between items-center">
                        <p class="text-sm font-bold text-blue-400">${meta.motivo}</p>
                    </div>
                    <p class="text-xs text-white/60 mt-1">${ultima ? (ultima.de === 'loja' ? 'Loja: ' : 'Você: ') + czkPreviaMsgChat(ultima) : ''}</p>
                </div>`;
            }).join('');
            container.innerHTML = htmlGeral + pedidos.map(p => {
                const msgs = chatSuporte[p.id] || [];
                const ultima = msgs[msgs.length - 1];
                const statusLabel = p.status === 'Cancelado' ? 'Cancelado' : (p.cancelamentoPendente ? 'Cancelamento em análise' : 'Suporte');
                const statusColor = p.status === 'Cancelado' ? 'text-red-400' : 'text-yellow-400';
                return `<div class="bg-black/40 p-4 rounded-xl border border-blue-800/50 cursor-pointer hover:border-blue-500" onclick="abrirChatSuporte(${p.id})">
                    <div class="flex justify-between items-center">
                        <p class="text-sm font-bold text-blue-400">${formatarNumeroPedido(p)}</p>
                        <p class="text-xs ${statusColor} font-semibold">${statusLabel}</p>
                    </div>
                    <p class="text-xs text-white/60 mt-1">${ultima ? (ultima.de === 'loja' ? 'Loja: ' : 'Você: ') + czkPreviaMsgChat(ultima) : 'Nenhuma mensagem ainda. Toque para conversar.'}</p>
                </div>`;
            }).join('');
        }
        function renderHistorico() { let pedidosFiltrados = historicoPedidos; if(filtroDataUnica) { const [ano,mes,dia] = filtroDataUnica.split('-'); const dataStr = `${dia}/${mes}/${ano}`; pedidosFiltrados = pedidosFiltrados.filter(p => p.data === dataStr); } if(buscaHistoricoTexto) { const termo = buscaHistoricoTexto.trim().toLowerCase(); pedidosFiltrados = pedidosFiltrados.filter(p => { const numero = (formatarNumeroPedido(p) || "").toLowerCase(); const nome = (p.clienteNome || p.cliente || "").toLowerCase(); const whatsapp = (p.whatsapp || "").toLowerCase(); const endereco = `${p.endereco || ""} ${p.cidade || ""}`.toLowerCase(); const itens = (p.itens || []).join(" ").toLowerCase(); return numero.includes(termo) || nome.includes(termo) || whatsapp.includes(termo) || endereco.includes(termo) || itens.includes(termo); }); } const container = document.getElementById("historico-pedidos"); if(!container) return; if(pedidosFiltrados.length === 0) { container.innerHTML = "<p class='text-center text-white/50'>Nenhum pedido encontrado.</p>"; return; } container.innerHTML = pedidosFiltrados.map(p => `<div class="bg-black/40 p-4 rounded-xl border border-blue-800/50"><div class="flex justify-between flex-wrap gap-2 border-b border-white/15 pb-2 mb-2"><p class="text-white font-bold"><span class="text-blue-400">${formatarNumeroPedido(p)}</span> · <i class="ph ph-user"></i> ${p.clienteNome || p.cliente}${czkBadgeAlterado(p)}</p><p class="text-sm text-white/60"><i class="ph ph-calendar-blank"></i> ${p.data} às ${p.hora}</p></div><div class="grid md:grid-cols-2 gap-3 text-sm"><div><p><i class="nxi-ri-whatsapp-line text-green-400"></i> ${p.whatsapp}</p><p><i class="ph ph-map-pin text-blue-400"></i> ${p.endereco}, ${p.cidade || ""}</p><p><i class="ph ph-credit-card"></i> Pagamento: ${p.metodo}</p>${czkExtrasPedidoHTML(p)}</div><div><p class="font-semibold">Itens:</p><ul class="text-xs text-white/70 list-disc list-inside czk-itens-pedido-lista">${p.itens.map(i=>`<li>${i}</li>`).join('')}</ul><p class="font-bold text-blue-400 mt-2">Total: R$ ${p.total.toFixed(2)}${p.alterado ? ` <span class="text-xs font-normal text-white/50">(original R$ ${Number(p.alterado.totalOriginal).toFixed(2)})</span>` : ''}</p><p class="text-xs ${(p.status === 'Entrega finalizada' || p.status === 'Cliente retirou') ? 'text-blue-400' : 'text-green-400'} mt-1">Status: ${czkStatusLabel(p.status || "Em preparo")}</p><button onclick="enviarNotificacaoEntrega('${p.whatsapp}', '${p.clienteNome || p.cliente}')" class="btn-entrega text-white px-3 py-1 rounded-lg text-xs mt-2"><i class="ph ph-moped"></i> Saindo para entrega</button> <button onclick="imprimirPedido(${p.id})" class="bg-blue-700 hover:bg-blue-600 px-3 py-1 rounded-lg text-xs mt-2"><i class="ph ph-printer"></i> Imprimir</button></div></div></div>`).join(''); }
        function enviarNotificacaoEntrega(whats, nome) { let numero = whats.replace(/\D/g,''); if(!numero.startsWith('55')) numero='55'+numero; const msg = `🍣 *${configEmpresa.nome}* 🍣\n\nOlá *${nome}*, seu pedido já saiu para entrega! 🛵\n⏱️ *Estimativa de chegada:* 15 a 30 minutos.\n\nAgradecemos pela preferência! ❤️`; const link = `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`; const aba = window.open(link, '_blank'); if(!aba) window.location.href = link; }
        function filtrarPorDataUnica() { const data = document.getElementById("filtro-data-unica").value; if(!data) return czkAlert("Selecione uma data."); filtroDataUnica = data; renderHistorico(); }
        function limparFiltroDataUnica() { filtroDataUnica = null; document.getElementById("filtro-data-unica").value = ""; renderHistorico(); }
        function filtrarBuscaHistorico() { const input = document.getElementById("busca-historico"); buscaHistoricoTexto = input ? input.value : ""; renderHistorico(); }
        function gerarRelatorio(tipo) { const hoje = new Date(); const ano = hoje.getFullYear(), mes = hoje.getMonth(); let pedidos = [], titulo = ""; if(tipo === "dia") { const dataStr = obterDataAtualFormatada(); pedidos = historicoPedidos.filter(p => p.data === dataStr); titulo = `Relatório do Dia (${dataStr})`; } else if(tipo === "mes") { pedidos = historicoPedidos.filter(p => { const [d,m,a] = p.data.split('/'); return parseInt(m) === (mes+1) && parseInt(a) === ano; }); titulo = `Relatório do Mês (${(mes+1).toString().padStart(2,'0')}/${ano})`; } else if(tipo === "ano") { pedidos = historicoPedidos.filter(p => { const [d,m,a] = p.data.split('/'); return parseInt(a) === ano; }); titulo = `Relatório do Ano (${ano})`; } exibirRelatorioFinancas(pedidos, titulo); }
        function formatarDataBR(dataISO) { if(!dataISO) return ''; const [a,m,d] = dataISO.split('-'); return `${d}/${m}/${a}`; }
        function gerarRelatorioPeriodo(fromModal) { const inicioId = fromModal ? "relatorio-modal-data-inicio" : "relatorio-data-inicio"; const fimId = fromModal ? "relatorio-modal-data-fim" : "relatorio-data-fim"; const inicio = document.getElementById(inicioId).value; const fim = document.getElementById(fimId).value; if(!inicio || !fim) return czkAlert("Selecione as duas datas (de/até)."); const dIni = new Date(inicio+"T00:00:00"); const dFim = new Date(fim+"T23:59:59"); if(dIni > dFim) return czkAlert("A data inicial não pode ser depois da data final."); const pedidos = historicoPedidos.filter(p => { const [d,m,a] = p.data.split('/'); const dataPedido = new Date(`${a}-${m.padStart(2,'0')}-${d.padStart(2,'0')}T12:00:00`); return dataPedido >= dIni && dataPedido <= dFim; }); const titulo = inicio === fim ? `Relatório do Dia (${formatarDataBR(inicio)})` : `Relatório de ${formatarDataBR(inicio)} até ${formatarDataBR(fim)}`; document.getElementById("relatorio-data-inicio").value = inicio; document.getElementById("relatorio-data-fim").value = fim; document.getElementById("relatorio-modal-data-inicio").value = inicio; document.getElementById("relatorio-modal-data-fim").value = fim; exibirRelatorioFinancas(pedidos, titulo); }
        function exibirRelatorioFinancas(pedidos, titulo) {
            window.ultimoRelatorioPedidos = pedidos;
            window.ultimoRelatorioTitulo = titulo;
            renderizarConteudoRelatorioFinancas();
            const inputWhats = document.getElementById("relatorio-whatsapp-destino");
            if (inputWhats && !inputWhats.value.trim()) inputWhats.value = configEmpresa.whatsapp || '';
            const modal = document.getElementById("modal-relatorio-financas");
            modal.classList.remove("hidden");
            modal.classList.add("flex");
        }
        function alternarTaxasRelatorio() { renderizarConteudoRelatorioFinancas(); }
        function renderizarConteudoRelatorioFinancas() {
            const pedidos = window.ultimoRelatorioPedidos || [];
            const titulo = window.ultimoRelatorioTitulo || "Relatório";
            const chkTaxas = document.getElementById("relatorio-mostrar-taxas");
            const mostrarTaxas = chkTaxas ? chkTaxas.checked : false;
            document.getElementById("relatorio-financas-titulo").innerHTML = `<i class="ph ph-chart-bar text-blue-500"></i> ${titulo}`;
            const qtd = pedidos.length, total = pedidos.reduce((acc,p)=>acc+p.total,0), media = qtd?total/qtd:0;
            const totalTaxaEntrega = pedidos.reduce((acc,p)=>acc+(p.freteValor||0),0);
            const totalSemEntrega = total - totalTaxaEntrega;
            const listaPedidosHtml = pedidos.length ? pedidos.map(p => {
                const linhaTaxa = mostrarTaxas ? `<p class="text-[11px] text-yellow-400 mt-1"><i class="nxi-lu-truck"></i> Taxa de entrega: R$ ${(p.freteValor||0).toFixed(2)}</p>` : '';
                return `<div class="bg-[#16243c] rounded-xl p-3 border border-blue-800/40 text-sm"><div class="flex justify-between flex-wrap gap-1"><span class="font-bold text-blue-300">${formatarNumeroPedido(p)} · ${p.clienteNome || p.cliente || ''}${czkBadgeAlterado(p)}</span><span class="text-white/70 text-xs">${p.data} às ${p.hora || ''}</span></div><p class="text-white/80 text-xs mt-1">${(p.itens||[]).join(', ')}</p><p class="font-bold text-emerald-400 mt-1">R$ ${p.total.toFixed(2)}${p.alterado ? ` <span class="text-xs font-normal text-white/50">(original R$ ${Number(p.alterado.totalOriginal).toFixed(2)})</span>` : ''}</p>${linhaTaxa}</div>`;
            }).join('') : `<p class="text-center text-[#16233d]/50 py-6">Nenhum pedido encontrado nesse período.</p>`;
            const cardsTaxaHtml = mostrarTaxas ? `<div class="bg-[#16243c] rounded-xl p-4 border border-yellow-700/40 text-center"><p class="text-white/70 text-xs mb-1"><i class="nxi-lu-truck"></i> Total de taxa de entrega</p><p class="text-2xl font-bold text-yellow-400">R$ ${totalTaxaEntrega.toFixed(2)}</p></div><div class="bg-[#16243c] rounded-xl p-4 border border-emerald-700/40 text-center"><p class="text-white/70 text-xs mb-1"><i class="nxi-lu-wallet"></i> Faturamento sem entrega</p><p class="text-2xl font-bold text-emerald-400">R$ ${totalSemEntrega.toFixed(2)}</p></div>` : '';
            document.getElementById("relatorio-financas-conteudo").innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-2"><div class="bg-[#16243c] rounded-xl p-4 border border-blue-800/40 text-center"><p class="text-white/70 text-xs mb-1"><i class="ph ph-chart-line"></i> Total de pedidos</p><p class="text-2xl font-bold text-white">${qtd}</p></div><div class="bg-[#16243c] rounded-xl p-4 border border-blue-800/40 text-center"><p class="text-white/70 text-xs mb-1"><i class="ph ph-currency-dollar"></i> Valor total</p><p class="text-2xl font-bold text-emerald-400">R$ ${total.toFixed(2)}</p></div><div class="bg-[#16243c] rounded-xl p-4 border border-blue-800/40 text-center"><p class="text-white/70 text-xs mb-1"><i class="ph ph-calculator"></i> Ticket médio</p><p class="text-2xl font-bold text-white">R$ ${media.toFixed(2)}</p></div>${cardsTaxaHtml}</div><div class="space-y-2">${listaPedidosHtml}</div>`;
        }
        function fecharModalRelatorioFinancas() { const modal = document.getElementById("modal-relatorio-financas"); modal.classList.add("hidden"); modal.classList.remove("flex"); const inputWhats = document.getElementById("relatorio-whatsapp-destino"); if (inputWhats) inputWhats.value = ''; }
        function enviarReciboRelatorioAtual() { enviarReciboRelatorio(window.ultimoRelatorioPedidos || [], window.ultimoRelatorioTitulo || "Relatório"); }
        function enviarReciboRelatorio(pedidos, titulo) {
            if(!pedidos.length) return czkAlert("Nenhum dado.");
            const chkTaxas = document.getElementById("relatorio-mostrar-taxas");
            const mostrarTaxas = chkTaxas ? chkTaxas.checked : false;
            const contagem = {};
            pedidos.forEach(p => { if(p.itensOriginais) p.itensOriginais.forEach(i => { contagem[i.nome] = (contagem[i.nome]||0) + i.quantidade; }); else p.itens.forEach(is => { let match = is.match(/(.+?) x(\d+)/); if(match) contagem[match[1].trim()] = (contagem[match[1].trim()]||0) + parseInt(match[2]); }); });
            const maisPedidos = Object.entries(contagem).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([n,q],idx)=>`${idx+1}º - ${n} (${q} un)`).join("\n");
            const totalPedidos = pedidos.length, valorTotal = pedidos.reduce((a,p)=>a+p.total,0);
            const totalTaxaEntrega = pedidos.reduce((a,p)=>a+(p.freteValor||0),0);
            const totalSemEntrega = valorTotal - totalTaxaEntrega;
            const linhasTaxas = mostrarTaxas ? `\n🛵 Total de taxa de entrega: R$ ${totalTaxaEntrega.toFixed(2)}\n💼 Faturamento sem entrega: R$ ${totalSemEntrega.toFixed(2)}` : '';
            const detalhes = pedidos.map(p => { const taxaTxt = mostrarTaxas ? ` (taxa de entrega: R$ ${(p.freteValor||0).toFixed(2)})` : ''; return `• Pedido ${formatarNumeroPedido(p)} - ${p.clienteNome} - R$ ${p.total.toFixed(2)}${p.alterado ? ` [ALTERADO - original R$ ${Number(p.alterado.totalOriginal).toFixed(2)}]` : ''}${taxaTxt} - ${p.endereco}, ${p.cidade}`; }).join("\n");
            const msg = `📊 *RELATÓRIO DETALHADO - ${titulo}* 📊\n\n📅 Período: ${titulo}\n🧾 Total de pedidos: ${totalPedidos}\n💰 Valor total: R$ ${valorTotal.toFixed(2)}${linhasTaxas}\n🍣 *Produtos mais pedidos:*\n${maisPedidos || "Nenhum"}\n📌 *Detalhes:*\n${detalhes}\n\nEnviado automaticamente pelo sistema.`;
            const inputDestino = document.getElementById("relatorio-whatsapp-destino");
            const numeroDigitado = inputDestino ? inputDestino.value.trim() : '';
            let numero = (numeroDigitado || configEmpresa.whatsapp || '').replace(/\D/g,'');
            if(!numero) return czkAlert("Informe um número de WhatsApp válido para o envio.");
            if(!numero.startsWith('55')) numero='55'+numero;
            const linkWhats = `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
            const abaWhats = window.open(linkWhats,'_blank');
            if(!abaWhats) window.location.href = linkWhats;
        }

        // =========================================================================
        //  ENTREGADORES - COM ROTAS E ESTATÍSTICAS
        // =========================================================================
        function renderPedidosDisponiveis() { 
            const container = document.getElementById("lista-pedidos-entregador"); 
            if(!container) return; 
            const disponiveis = historicoPedidos.filter(p => p.status === "Pedido finalizado" && pedidoPodeIrParaEntregador(p)); 
            if(disponiveis.length===0) { 
                container.innerHTML = "<p class='text-center text-white/50 py-4'>Nenhum pedido disponível.</p>"; 
                return; 
            } 
            container.innerHTML = disponiveis.map(p => `<div class="bg-black/40 p-4 rounded-xl border border-yellow-600/50"><div class="flex justify-between items-start flex-wrap gap-2"><div><p class="text-xs font-bold text-yellow-400 mb-1">${formatarNumeroPedido(p)}</p><p class="text-white font-bold"><i class="ph ph-user"></i> ${p.clienteNome}</p><p class="text-sm text-white/60"><i class="ph ph-map-pin text-yellow-400"></i> ${p.endereco}, ${p.cidade}</p><p class="text-sm text-white/60"><i class="nxi-ri-whatsapp-line text-green-400"></i> ${p.whatsapp}</p><p class="text-sm text-white/60"><i class="ph ph-credit-card"></i> ${p.metodo}</p>${czkExtrasPedidoHTML(p)}<p class="text-xs text-yellow-400 font-bold mt-1">Status: ${czkStatusLabel(p.status)}</p></div><div><p class="font-bold text-blue-400">R$ ${p.total.toFixed(2)}</p><button onclick="aceitarEntregaEntregador(${p.id})" class="btn-entrega text-white px-4 py-1.5 rounded-lg text-sm mt-2"><i class="ph ph-check-circle"></i> Aceitar entrega</button></div></div><div class="mt-2 text-sm text-white/80"><strong>Itens:</strong><div class="text-xs text-white/60 czk-itens-pedido-lista">${p.itens.map(i=>`• ${i}`).join('<br>')}</div></div></div>`).join(''); 
        }

        function aceitarEntregaEntregador(pedidoId) { 
            if(!entregadorLogado) return czkAlert("Você precisa estar logado."); 
            const pedido = historicoPedidos.find(p => p.id == pedidoId); 
            if(pedido && !pedidoPodeIrParaEntregador(pedido)) { czkAlert("Esse pedido é de retirada/mesa e não pode ser aceito por um entregador."); renderPedidosDisponiveis(); return; }
            if(pedido && pedido.status === "Pedido finalizado") { 
                atualizarStatusPedido(pedidoId, "Saiu para entrega", entregadorLogado); 
                czkAlert(`✅ Pedido ${formatarNumeroPedido(pedido)} aceito! Status: Saiu para entrega.`); 
                renderMinhasEntregas(); 
                renderRotasEntrega();
            } else czkAlert("Pedido não disponível."); 
        }

        // =========================================================================
        //  RELATÓRIO DO DIA (entregador) - só números e gráfico, sem endereços,
        //  sem nome de clientes e sem os botões de rota (isso ficou só na aba
        //  "Minhas entregas", onde o entregador realmente precisa navegar).
        // =========================================================================
        function renderRotasEntrega() {
            const container = document.getElementById("rotas-container");
            if(!container) return;

            if(!entregadorLogado) {
                container.innerHTML = "<p class='text-center text-white/50 py-4'>Faça login para ver o relatório.</p>";
                return;
            }

            // "Dia do entregador" = turno de trabalho, não o dia do calendário. Começa no
            // primeiro pedido que ele aceitou e vai até o último que ele finalizou — assim,
            // se o turno virar a meia-noite, continua contando como o mesmo dia dele. Um
            // intervalo de 4h sem aceitar nenhum pedido novo é considerado o fim daquele
            // turno (turno anterior encerrado, o próximo pedido aceito começa um turno novo).
            const LIMITE_INTERVALO_TURNO_MS = 4 * 60 * 60 * 1000;
            const pedidosDoEntregador = historicoPedidos
                .filter(p => p.entregador === entregadorLogado && p.dataHoraAceite && (p.status === "Entrega finalizada" || p.status === "Cliente não encontrado" || p.status === "Saiu para entrega"))
                .sort((a, b) => b.dataHoraAceite - a.dataHoraAceite); // mais recente primeiro

            const turnoAtual = [];
            let ultimoAceite = null;
            for (const p of pedidosDoEntregador) {
                if (ultimoAceite !== null && (ultimoAceite - p.dataHoraAceite) > LIMITE_INTERVALO_TURNO_MS) break;
                turnoAtual.push(p);
                ultimoAceite = p.dataHoraAceite;
            }

            // Corridas (entregas finalizadas OU cliente não encontrado — a taxa vale nos dois
            // casos, já que o entregador rodou até lá) dentro do turno atual.
            const corridasHoje = turnoAtual.filter(p => p.status === "Entrega finalizada" || p.status === "Cliente não encontrado");

            // Entregas ainda em andamento agora, dentro desse mesmo turno (o que está "na rua")
            const entregasAtivas = turnoAtual.filter(p => p.status === "Saiu para entrega").length;

            const inicioTurno = turnoAtual.length ? Math.min(...turnoAtual.map(p => p.dataHoraAceite)) : null;
            const fimTurno = corridasHoje.length ? Math.max(...corridasHoje.map(p => p.dataHoraFinalizado || 0)) : null;

            const totalCorridas = corridasHoje.length;
            const totalTaxas = corridasHoje.reduce((acc, p) => acc + czkTaxaRealEntregador(p), 0);

            let html = `
                <div class="entregador-stats rounded-xl p-4 border border-yellow-600/30 mb-5">
                    ${inicioTurno ? `<p class="text-xs text-white/50 text-center mb-3"><i class="ph ph-clock"></i> Turno atual: desde ${formatarDataHora(inicioTurno)}${fimTurno ? ` · última entrega às ${formatarDataHora(fimTurno).split(' ')[1]}` : ' · em andamento'}</p>` : ''}
                    <div class="grid grid-cols-3 gap-4 text-center">
                        <div><p class="text-2xl font-bold text-green-400">${totalCorridas}</p><p class="text-xs text-white/50">Corridas finalizadas</p></div>
                        <div><p class="text-2xl font-bold text-blue-400">R$ ${totalTaxas.toFixed(2)}</p><p class="text-xs text-white/50">Valor em taxas</p></div>
                        <div><p class="text-2xl font-bold text-yellow-400">${entregasAtivas}</p><p class="text-xs text-white/50">Entregas ativas</p></div>
                    </div>
                </div>
            `;

            html += `
                <div class="bg-black/30 rounded-xl p-4 border border-blue-600/20">
                    <h4 class="text-white font-semibold mb-1"><i class="ph ph-chart-bar text-blue-400"></i> Taxas por corrida (turno atual)</h4>
                    <p class="text-xs text-white/50 mb-3">Cada barra é uma corrida finalizada nesse turno, na ordem em que foi entregue</p>
                    <canvas id="grafico-taxas-dia" height="180"></canvas>
                </div>
            `;

            container.innerHTML = html;

            // Valores reais de hoje (ordenados pela hora de finalização). Se ainda
            // não tem nenhuma corrida hoje, mostra um exemplo ilustrativo para o
            // gráfico não ficar vazio.
            let valores = corridasHoje
                .slice()
                .sort((a, b) => new Date(a.dataHoraFinalizado || 0) - new Date(b.dataHoraFinalizado || 0))
                .map(p => czkTaxaRealEntregador(p));

            let exemplo = false;
            if (valores.length === 0) {
                valores = [8, 15, 25];
                exemplo = true;
            }

            desenharGraficoTaxas("grafico-taxas-dia", valores, exemplo);
        }

        // Gráfico de barras simples e leve, feito com <canvas> puro (sem depender
        // de nenhuma biblioteca externa), com barras arredondadas, gradiente e
        // rótulos de valor - visual limpo e profissional.
        function desenharGraficoTaxas(canvasId, valores, exemplo) {
            const canvas = document.getElementById(canvasId);
            if (!canvas) return;

            const dpr = window.devicePixelRatio || 1;
            const cssWidth = canvas.parentElement.clientWidth || 320;
            const cssHeight = 180;
            canvas.style.width = cssWidth + "px";
            canvas.style.height = cssHeight + "px";
            canvas.width = cssWidth * dpr;
            canvas.height = cssHeight * dpr;

            const ctx = canvas.getContext("2d");
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, cssWidth, cssHeight);

            const paddingTop = 28, paddingBottom = 28, paddingSides = 16;
            const chartW = cssWidth - paddingSides * 2;
            const chartH = cssHeight - paddingTop - paddingBottom;
            const maxValor = Math.max(...valores, 1) * 1.25; // headroom pra barra mais alta não colar no topo

            // Linhas de grade horizontais (bem discretas)
            ctx.strokeStyle = "rgba(22,35,61,0.10)";
            ctx.lineWidth = 1;
            for (let i = 0; i <= 3; i++) {
                const y = paddingTop + (chartH / 3) * i;
                ctx.beginPath();
                ctx.moveTo(paddingSides, y);
                ctx.lineTo(cssWidth - paddingSides, y);
                ctx.stroke();
            }

            const n = valores.length;
            const gap = 14;
            const barW = Math.min(56, (chartW - gap * (n - 1)) / n);
            const totalBarsW = barW * n + gap * (n - 1);
            const startX = paddingSides + (chartW - totalBarsW) / 2;

            valores.forEach((valor, i) => {
                const x = startX + i * (barW + gap);
                const barH = Math.max(4, (valor / maxValor) * chartH);
                const y = paddingTop + chartH - barH;

                const gradiente = ctx.createLinearGradient(0, y, 0, y + barH);
                gradiente.addColorStop(0, "#3b82f6");
                gradiente.addColorStop(1, "#1d4ed8");

                const raio = 8;
                ctx.beginPath();
                ctx.moveTo(x, y + barH);
                ctx.lineTo(x, y + raio);
                ctx.arcTo(x, y, x + raio, y, raio);
                ctx.lineTo(x + barW - raio, y);
                ctx.arcTo(x + barW, y, x + barW, y + raio, raio);
                ctx.lineTo(x + barW, y + barH);
                ctx.closePath();
                ctx.fillStyle = gradiente;
                ctx.fill();

                ctx.fillStyle = "#16233d";
                ctx.font = "600 12px Inter, sans-serif";
                ctx.textAlign = "center";
                ctx.fillText(`R$ ${valor.toFixed(0)}`, x + barW / 2, y - 8);

                ctx.fillStyle = "rgba(22,35,61,0.55)";
                ctx.font = "500 11px Inter, sans-serif";
                ctx.fillText(`#${i + 1}`, x + barW / 2, paddingTop + chartH + 18);
            });

            if (exemplo) {
                ctx.fillStyle = "rgba(22,35,61,0.45)";
                ctx.font = "italic 11px Inter, sans-serif";
                ctx.textAlign = "right";
                ctx.fillText("exemplo ilustrativo", cssWidth - paddingSides, 14);
            }
        }

        // =========================================================================
        //  NAVEGAÇÃO PARA O MOTOBOY - abre direto o app de mapas do celular
        //  (usa o GPS ao vivo do aparelho como origem, trânsito em tempo real,
        //  e é muito mais rápido que desenhar uma rota dentro do próprio app)
        // =========================================================================

        // Rota simples: da localização atual do motoboy até 1 endereço.
        // Não passamos "origin" de propósito - o app de navegação usa a localização
        // atual do celular automaticamente, então não precisamos pedir geolocalização
        // nem geocodificar nada aqui dentro: abre na hora.
        function iniciarRotaMotoboy(enderecoDestino, nomeCliente) {
            const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(enderecoDestino)}&travelmode=driving&dir_action=navigate`;
            window.open(url, '_blank');
        }

        // Alternativa para quem prefere navegar pelo Waze
        function abrirNoWaze(enderecoDestino) {
            const url = `https://waze.com/ul?q=${encodeURIComponent(enderecoDestino)}&navigate=yes`;
            window.open(url, '_blank');
        }

        // Rota otimizada com várias entregas em sequência, saindo de onde o motoboy
        // estiver no momento. O "optimize:true" pede para o app calcular sozinho,
        // em tempo real (com trânsito), a melhor ordem entre as paradas.
        // Mostra em tela, antes de abrir o Maps, exatamente os endereços que serão
        // enviados na rota otimizada - assim dá pra conferir que são só os pedidos
        // que estão na tela, sem nenhum endereço extra.
        function mostrarPreviaRotaOtimizada(paradas, aoConfirmar) {
            const existente = document.getElementById('modal-previa-rota');
            if (existente) existente.remove();

            const listaHTML = paradas.map((p, i) => `
                <div class="bg-black/40 p-3 rounded-lg mb-2 text-sm text-white flex gap-2">
                    <span class="text-purple-400 font-bold shrink-0">#${i + 1}</span>
                    <div>
                        <p class="font-semibold">${p.nome}</p>
                        <p class="text-white/60 text-xs">${p.endereco}</p>
                    </div>
                </div>
            `).join('');

            const modal = document.createElement('div');
            modal.id = 'modal-previa-rota';
            modal.className = 'fixed inset-0 z-50 bg-[#13223a]/98 flex items-center justify-center p-4 backdrop-blur-md';
            modal.innerHTML = `
                <div class="glass-card-solid rounded-2xl p-5 border border-purple-600/50 max-w-md w-full">
                    <h4 class="text-white font-bold mb-3"><i class="ph ph-path text-purple-400"></i> Confirmar endereços da rota (${paradas.length})</h4>
                    <div class="mb-3 max-h-72 overflow-y-auto">${listaHTML}</div>
                    <p class="text-xs text-white/50 mb-4">Confira se são exatamente os pedidos que estão na tela antes de abrir o Google Maps. Se algum endereço aqui já estiver errado, o problema é no cadastro do pedido, não na rota.</p>
                    <div class="flex gap-2">
                        <button id="btn-cancelar-previa-rota" class="flex-1 bg-white/10 hover:bg-white/20 text-white py-2 rounded-lg text-sm">Cancelar</button>
                        <button id="btn-confirmar-previa-rota" class="flex-1 btn-rota-otimizada text-white py-2 rounded-lg text-sm">Abrir no Maps</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            document.getElementById('btn-cancelar-previa-rota').onclick = () => modal.remove();
            document.getElementById('btn-confirmar-previa-rota').onclick = () => { modal.remove(); aoConfirmar(); };
        }

        function iniciarRotaOtimizadaMotoboy(paradas) {
            if (!paradas || paradas.length === 0) return;
            if (paradas.length === 1) {
                iniciarRotaMotoboy(paradas[0].endereco, paradas[0].nome);
                return;
            }

            // Antes de tudo, mostra exatamente quais endereços serão enviados
            // (só os que vieram nos pedidos - "paradas" não é tocado em nenhum
            // outro lugar do código). Só abre o Maps depois que o entregador confirmar.
            mostrarPreviaRotaOtimizada(paradas, () => {
                // Monta e abre a URL da rota otimizada, usando SOMENTE os endereços
                // que vieram nos pedidos (destino final + intermediárias). O parâmetro
                // "origin" é preenchido com as coordenadas exatas do GPS do celular
                // (quando disponíveis) para evitar que o Google Maps "adivinhe" um
                // ponto de partida impreciso e o exiba como se fosse uma parada extra.
                const abrirUrlRotaOtimizada = (origemCoords) => {
                    const destinoFinal = encodeURIComponent(paradas[paradas.length - 1].endereco);
                    const intermediarias = paradas.slice(0, -1).map(p => encodeURIComponent(p.endereco)).join('|');
                    const origemParam = origemCoords ? `&origin=${origemCoords}` : '';
                    const url = `https://www.google.com/maps/dir/?api=1${origemParam}&destination=${destinoFinal}&waypoints=optimize:true|${intermediarias}&travelmode=driving&dir_action=navigate`;
                    window.open(url, '_blank');
                };

                // Modal genérico de aviso, com botão "Abrir sem GPS" (sem parâmetro origin,
                // deixando o Google decidir) e, quando houver uma coordenada disponível mesmo
                // que não 100% confiável, um botão extra pra abrir usando ela mesmo assim.
                const mostrarAvisoGps = (titulo, motivo, coordsDisponiveis) => {
                    const modal = document.createElement('div');
                    modal.className = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50';
                    const btnUsarCoords = coordsDisponiveis ? `
                                        <button onclick="
                                            this.closest('.fixed').remove();
                                            const destinoFinal = encodeURIComponent('${paradas[paradas.length - 1].endereco}');
                                            const intermediarias = '${paradas.slice(0, -1).map(p => encodeURIComponent(p.endereco)).join('|')}';
                                            const url = 'https://www.google.com/maps/dir/?api=1&origin=${coordsDisponiveis}&destination=' + destinoFinal + '&waypoints=optimize:true|' + intermediarias + '&travelmode=driving&dir_action=navigate';
                                            window.open(url, '_blank');
                                        " class="flex-1 px-4 py-2 bg-amber-500 text-white rounded-lg font-medium hover:bg-amber-600 transition">Usar localização aproximada</button>` : '';
                    modal.innerHTML = `
                        <div class="bg-white rounded-lg p-6 max-w-sm mx-4">
                            <div class="flex items-start gap-3 mb-4">
                                <div class="text-2xl">⚠️</div>
                                <div>
                                    <h3 class="font-bold text-gray-900 mb-2">${titulo}</h3>
                                    <p class="text-sm text-gray-700">${motivo}</p>
                                </div>
                            </div>
                            <div class="flex gap-2 mt-6">
                                <button onclick="this.closest('.fixed').remove()" class="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg font-medium hover:bg-gray-300 transition">Cancelar</button>${btnUsarCoords}
                                <button onclick="
                                    this.closest('.fixed').remove();
                                    const destinoFinal = encodeURIComponent('${paradas[paradas.length - 1].endereco}');
                                    const intermediarias = '${paradas.slice(0, -1).map(p => encodeURIComponent(p.endereco)).join('|')}';
                                    const url = 'https://www.google.com/maps/dir/?api=1&destination=' + destinoFinal + '&waypoints=optimize:true|' + intermediarias + '&travelmode=driving&dir_action=navigate';
                                    window.open(url, '_blank');
                                " class="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition">Abrir sem GPS</button>
                            </div>
                        </div>
                    `;
                    document.body.appendChild(modal);
                };

                // PRIORIDADE 1: Localização nativa do Kodular (LocationSensor), se recebida
                // há menos de 2 minutos E se passou no teste de plausibilidade (sem salto
                // físico impossível) — é a mais confiável quando passa nesse teste, pois vem
                // do GPS real do aparelho e não do WebView (que em muitos apps empacotados
                // nem chama navigator.geolocation).
                if (ultimaLocalizacaoNativa && ultimaLocalizacaoNativa.confiavel !== false && (Date.now() - ultimaLocalizacaoNativa.timestamp) < 120000) {
                    console.log("[ROTA] Usando localização nativa do Kodular");
                    abrirUrlRotaOtimizada(`${ultimaLocalizacaoNativa.lat},${ultimaLocalizacaoNativa.lng}`);
                    return;
                }

                // PRIORIDADE 2: Cache do watchPosition do WebView (já rodando em segundo plano
                // desde que o entregador logou), MAS só se a precisão for boa (<= 300m). É esse
                // filtro de precisão que evita usar um fix "de rede" (torre de celular/Wi-Fi)
                // que pode estar a centenas de km de distância — a causa mais provável das
                // localizações "aleatórias"/muito distantes relatadas.
                if (ultimaFixWebView && (Date.now() - ultimaFixWebView.timestamp) < 60000 && ultimaFixWebView.accuracy <= PRECISAO_MAXIMA_CONFIAVEL_M) {
                    console.log(`[ROTA] Usando cache do GPS do WebView (precisão: ${Math.round(ultimaFixWebView.accuracy)}m)`);
                    abrirUrlRotaOtimizada(`${ultimaFixWebView.lat},${ultimaFixWebView.lng}`);
                    return;
                }

                // PRIORIDADE 3: Pede uma leitura nova via navigator.geolocation.getCurrentPosition.
                // Timeout aumentado de 10s pra 25s (10s é pouco em local fechado/sinal fraco) e
                // maximumAge de 5s (permite reaproveitar um fix bem recente do próprio sistema).
                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                        (pos) => {
                            const precisao = pos.coords.accuracy;
                            const coords = `${pos.coords.latitude},${pos.coords.longitude}`;
                            if (precisao > PRECISAO_MAXIMA_CONFIAVEL_M) {
                                // Fix impreciso (provavelmente por rede/Wi-Fi, não GPS). Em vez de
                                // abrir direto com uma origem possivelmente errada, avisa o
                                // entregador e deixa ele decidir.
                                console.warn(`[ROTA] GPS impreciso (${Math.round(precisao)}m) - pedindo confirmação`);
                                mostrarAvisoGps(
                                    "Localização imprecisa",
                                    `Seu GPS retornou uma localização com baixa precisão (~${Math.round(precisao)}m), provavelmente por sinal fraco ou por estar usando Wi-Fi/rede em vez de GPS. Você pode tentar novamente em local aberto, usar essa localização mesmo assim, ou abrir sem GPS.`,
                                    coords
                                );
                                return;
                            }
                            console.log(`[ROTA] Usando geolocalização do WebView (precisão: ${Math.round(precisao)}m)`);
                            ultimaFixWebView = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: precisao, timestamp: Date.now() };
                            ultimoFixConfiavel = { lat: pos.coords.latitude, lng: pos.coords.longitude, timestamp: Date.now() };
                            abrirUrlRotaOtimizada(coords);
                        },
                        (erro) => {
                            // GPS falhou. Se tivermos um fix anterior ainda razoavelmente recente
                            // (até 5 min), usa ele como fallback em vez de abrir sem nenhuma origem.
                            if (ultimaFixWebView && (Date.now() - ultimaFixWebView.timestamp) < 300000) {
                                console.warn("[ROTA] GPS falhou, usando última localização conhecida como fallback");
                                abrirUrlRotaOtimizada(`${ultimaFixWebView.lat},${ultimaFixWebView.lng}`);
                                return;
                            }

                            let motivo = "Não foi possível obter sua localização atual.";
                            if (erro && erro.code === erro.PERMISSION_DENIED) {
                                motivo = "Permissão de localização negada. Verifique nas configurações do app/navegador se a permissão de localização (\"Permitir sempre\" ou \"Precisa\") está ativada.";
                            } else if (erro && erro.code === erro.TIMEOUT) {
                                motivo = "O GPS demorou demais para responder. Tente em um local mais aberto (fora de prédios) e com boa vista do céu.";
                            } else if (erro && erro.code === erro.POSITION_UNAVAILABLE) {
                                motivo = "O dispositivo não conseguiu determinar a posição. Verifique se o GPS do aparelho está ligado.";
                            }
                            mostrarAvisoGps("Localização não encontrada", motivo, null);
                        },
                        { enableHighAccuracy: true, timeout: 25000, maximumAge: 5000 }
                    );
                } else {
                    // Navegador não suporta geolocalização - oferece fallback
                    const modal = document.createElement('div');
                    modal.className = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50';
                    modal.innerHTML = `
                        <div class="bg-white rounded-lg p-6 max-w-sm mx-4">
                            <div class="flex items-start gap-3 mb-4">
                                <div class="text-2xl">⚠️</div>
                                <div>
                                    <h3 class="font-bold text-gray-900 mb-2">Geolocalização não disponível</h3>
                                    <p class="text-sm text-gray-700">Este navegador não suporta GPS. Você pode abrir a rota no Google Maps mesmo assim.</p>
                                </div>
                            </div>
                            <div class="flex gap-2 mt-6">
                                <button onclick="this.closest('.fixed').remove()" class="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg font-medium hover:bg-gray-300 transition">Cancelar</button>
                                <button onclick="
                                    this.closest('.fixed').remove();
                                    const destinoFinal = encodeURIComponent('${paradas[paradas.length - 1].endereco}');
                                    const intermediarias = '${paradas.slice(0, -1).map(p => encodeURIComponent(p.endereco)).join('|')}';
                                    const url = 'https://www.google.com/maps/dir/?api=1&destination=' + destinoFinal + '&waypoints=optimize:true|' + intermediarias + '&travelmode=driving&dir_action=navigate';
                                    window.open(url, '_blank');
                                " class="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition">Abrir mesmo assim</button>
                            </div>
                        </div>
                    `;
                    document.body.appendChild(modal);
                }
            });
        }

        // =========================================================================
        //  MAPA E CHAT COM ENTREGADORES (localização em tempo real + mensagens)
        // =========================================================================

        // ----- Lado ENTREGADOR: envia a localização do celular pro Supabase -----
        // Usa watchPosition (atualiza sozinho enquanto o GPS mudar) mas só salva
        // no banco no máximo 1x a cada 15s, pra não gastar banda/gravações à toa.
        function iniciarRastreamentoLocalizacao() {
            if(!navigator.geolocation || !entregadorLogado) return;
            if(watchIdLocalizacao !== null) return; // já está rastreando
            watchIdLocalizacao = navigator.geolocation.watchPosition(
                (pos) => {
                    // Só substitui o cache se essa nova leitura for igual ou mais precisa que
                    // a anterior (ou se a anterior já estiver velha), pra não sobrescrever um
                    // fix bom de GPS com um fix ruim baseado em rede/Wi-Fi que chegou depois.
                    const anterior = ultimaFixWebView;
                    const antigo = anterior && (Date.now() - anterior.timestamp) > 30000;
                    if (!anterior || antigo || pos.coords.accuracy <= anterior.accuracy) {
                        ultimaFixWebView = {
                            lat: pos.coords.latitude,
                            lng: pos.coords.longitude,
                            accuracy: pos.coords.accuracy,
                            timestamp: Date.now()
                        };
                        if (pos.coords.accuracy <= PRECISAO_MAXIMA_CONFIAVEL_M) {
                            ultimoFixConfiavel = { lat: pos.coords.latitude, lng: pos.coords.longitude, timestamp: Date.now() };
                        }
                    }
                    salvarLocalizacaoEntregador(pos.coords.latitude, pos.coords.longitude);
                },
                (erro) => { console.warn("[Localização] não foi possível rastrear:", erro && erro.message); },
                { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
            );
        }
        function pararRastreamentoLocalizacao() {
            if(watchIdLocalizacao !== null && navigator.geolocation) {
                navigator.geolocation.clearWatch(watchIdLocalizacao);
                watchIdLocalizacao = null;
            }
        }
        // Lógica de salvar (throttle de 15s + trilha do dia), usada tanto pelo GPS
        // do navegador (watchPosition acima) quanto pelo GPS nativo do app Android
        // (ver czkReceberLocalizacaoNativa logo abaixo).
        function salvarLocalizacaoEntregador(lat, lng) {
            const agora = Date.now();
            if(agora - ultimoEnvioLocalizacao < 15000) return;
            ultimoEnvioLocalizacao = agora;
            if(!entregadorLogado) return;
            localizacoesEntregadores[entregadorLogado] = { lat, lng, atualizadoEm: agora };
            czkSave("czk_localizacoes_entregadores", localizacoesEntregadores);

            // também guarda esse ponto na trilha do dia (histórico do trajeto real),
            // para depois podermos desenhar "por onde ele passou de verdade" no mapa de rotas.
            const chaveRota = `${entregadorLogado}_${obterDataAtualFormatada().split('/').join('-')}`;
            if(!historicoRotasEntregadores[chaveRota]) historicoRotasEntregadores[chaveRota] = [];
            historicoRotasEntregadores[chaveRota].push({ lat, lng, ts: agora });
            czkSave(`czk_rota_${chaveRota}`, historicoRotasEntregadores[chaveRota]);
        }
        // ----- Lado ENTREGADOR (apps empacotados, tipo Kodular/WebView): o navigator.geolocation
        // do JavaScript NÃO funciona dentro de muitos WebViews Android (o app pede permissão de
        // localização, mas não repassa a posição pra dentro da página). Nesses casos, o app nativo
        // (ex: componente LocationSensor do Kodular) deve pegar a localização por conta própria e
        // chamar esta função a cada ~15s via WebViewer1.RunJavaScript(
        //   "czkReceberLocalizacaoNativa(" + LocationSensor1.Latitude + "," + LocationSensor1.Longitude + ")"
        // )
        // Alias com prefixo "czk" (caso seu bloco no Kodular já tenha sido remontado usando
        // esse nome) — os dois nomes funcionam e caem na mesma função acima.
        window.czkReceberLocalizacaoNativa = function(lat, lng) {
            lat = parseFloat(lat); lng = parseFloat(lng);
            if(isNaN(lat) || isNaN(lng)) return;
            receberLocalizacaoNativa(lat, lng, null, null, 'kodular');
        };


        // ----- Lado ADMIN: mapa Leaflet (OpenStreetMap, gratuito, sem API key) -----
        async function inicializarMapaEntregadoresAdmin() {
            const container = document.getElementById("mapa-entregadores-leaflet");
            if(!container) return;
            await czkCarregarLeaflet(); // carrega a biblioteca na primeira vez que o admin abre essa aba
            if(typeof L === "undefined") return;
            if(!mapaEntregadoresLeaflet) {
                const centro = [configEmpresa.lat || -26.984715, configEmpresa.lng || -48.627732];
                mapaEntregadoresLeaflet = L.map(container).setView(centro, 13);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 19,
                    attribution: '&copy; OpenStreetMap contributors'
                }).addTo(mapaEntregadoresLeaflet);
                marcadorLojaMapa = L.marker(centro, {
                    icon: L.divIcon({ className: '', html: '<div style="background:#a16207;width:16px;height:16px;border-radius:4px;border:2px solid white;box-shadow:0 0 4px rgba(0,0,0,0.5);"></div>', iconSize: [16,16] })
                }).addTo(mapaEntregadoresLeaflet).bindPopup(`<strong>${configEmpresa.nome || 'Loja'}</strong><br>Estabelecimento`);
            } else {
                // o mapa foi criado escondido (aba inativa); ao reabrir a aba, corrige o tamanho
                setTimeout(() => mapaEntregadoresLeaflet.invalidateSize(), 150);
            }
            atualizarMapaEntregadores();
        }

        // Redesenha/atualiza os marcadores de cada entregador no mapa, com base
        // no que está em localizacoesEntregadores. Chamada tanto ao abrir a aba
        // quanto sempre que chega uma localização nova em tempo real.
        function atualizarMapaEntregadores() {
            if(!mapaEntregadoresLeaflet) return;
            const agora = Date.now();
            const CINCO_MIN = 5 * 60 * 1000;

            // remove marcadores de entregadores que não têm mais localização salva
            Object.keys(marcadoresEntregadoresMapa).forEach(login => {
                if(!localizacoesEntregadores[login]) {
                    mapaEntregadoresLeaflet.removeLayer(marcadoresEntregadoresMapa[login]);
                    delete marcadoresEntregadoresMapa[login];
                }
            });

            Object.entries(localizacoesEntregadores).forEach(([login, loc]) => {
                if(!loc || typeof loc.lat !== "number" || typeof loc.lng !== "number") return;
                const online = (agora - (loc.atualizadoEm || 0)) < CINCO_MIN;
                const cor = online ? "#22c55e" : "#9ca3af";
                const icon = L.divIcon({
                    className: '',
                    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-8px);">
                                <div style="background:${online ? '#16a34a' : '#374151'};color:white;font-size:10px;font-weight:bold;padding:1px 7px;border-radius:8px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,0.5);margin-bottom:2px;">${login}</div>
                                <div style="background:${cor};width:16px;height:16px;border-radius:50%;border:2px solid white;box-shadow:0 0 4px rgba(0,0,0,0.5);"></div>
                           </div>`,
                    iconSize: [16,16],
                    iconAnchor: [8,8]
                });
                const minutosAtras = Math.max(0, Math.round((agora - (loc.atualizadoEm || 0)) / 60000));
                const popupHtml = `<strong>${login}</strong><br>${online ? "🟢 Online" : "⚪ Offline"} • atualizado há ${minutosAtras} min`;

                if(marcadoresEntregadoresMapa[login]) {
                    marcadoresEntregadoresMapa[login].setLatLng([loc.lat, loc.lng]);
                    marcadoresEntregadoresMapa[login].setIcon(icon);
                    marcadoresEntregadoresMapa[login].setPopupContent(popupHtml);
                } else {
                    marcadoresEntregadoresMapa[login] = L.marker([loc.lat, loc.lng], { icon })
                        .addTo(mapaEntregadoresLeaflet)
                        .bindPopup(popupHtml);
                }
            });
        }

        // Atualiza os textos "há X min" e as cores online/offline mesmo sem
        // nenhuma localização nova chegar (o tempo passa sozinho).
        setInterval(() => { if(mapaEntregadoresLeaflet) atualizarMapaEntregadores(); }, 60000);

        // ----- CHAT: lado ADMIN -----
        function renderListaEntregadoresChatAdmin() {
            const container = document.getElementById("lista-entregadores-chat-admin");
            if(!container) return;
            if(!entregadores.length) {
                container.innerHTML = "<p class='text-white/40 text-xs'>Nenhum entregador cadastrado ainda.</p>";
                return;
            }
            const agora = Date.now();
            container.innerHTML = entregadores.map(e => {
                const conversa = chatEntregadores[e.login] || [];
                const naoLidas = conversa.filter(m => m.de === 'entregador' && !m.lidoAdmin).length;
                const loc = localizacoesEntregadores[e.login];
                const online = loc && (agora - (loc.atualizadoEm || 0)) < 5*60*1000;
                const selecionado = entregadorSelecionadoChatAdmin === e.login;
                return `<button onclick="abrirChatAdminComEntregador('${e.login}')" class="text-left flex items-center gap-2 px-4 py-2.5 rounded-full ${selecionado ? 'bg-blue-700 border border-blue-400 shadow-lg' : 'bg-black/25 hover:bg-black/40 border border-white/10'}">
                    <span class="text-sm font-semibold text-white flex items-center gap-2"><i class="ph-fill ph-circle text-[8px] ${online ? 'text-green-400' : 'text-white/30'}"></i> ${e.login}</span>
                    ${naoLidas > 0 ? `<span class="bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">${naoLidas}</span>` : ''}
                </button>`;
            }).join('');
        }

        // Marca como lidas (pelo admin) todas as mensagens de um entregador numa conversa específica.
        function marcarEntregadorComoLidoAdmin(login) {
            const conversa = chatEntregadores[login];
            if(!conversa || !conversa.length) return;
            let mudou = false;
            conversa.forEach(m => { if(m.de === 'entregador' && !m.lidoAdmin) { m.lidoAdmin = true; mudou = true; } });
            if(mudou) { czkSave("czk_chat_entregadores", chatEntregadores); atualizarBolinhaEntregador(); }
        }

        function abrirChatAdminComEntregador(login) {
            entregadorSelecionadoChatAdmin = login;
            document.getElementById("chat-admin-conversa").classList.remove("hidden");
            document.getElementById("chat-admin-vazio").classList.add("hidden");

            marcarEntregadorComoLidoAdmin(login);

            renderListaEntregadoresChatAdmin();
            renderChatAdminConversa(login);
            atualizarBolinhaEntregador();
        }

        function renderChatAdminConversa(login) {
            if(entregadorSelecionadoChatAdmin !== login) return;
            const container = document.getElementById("chat-admin-mensagens");
            if(!container) return;
            const conversa = chatEntregadores[login] || [];
            container.innerHTML = conversa.length
                ? conversa.map(m => `
                    <div class="max-w-[85%] ${m.de === 'admin' ? 'self-end bg-blue-700 text-white' : 'self-start bg-white/10 text-white'} px-3 py-2 rounded-xl text-sm">
                        ${m.imagem ? `<img src="${m.imagem}" onclick="czkVerImagemChat('${m.imagem}')" style="max-width:160px;border-radius:10px;cursor:zoom-in;display:block;">` : `<p>${m.texto}</p>`}
                        <p class="text-[10px] opacity-60 mt-1">${formatarDataHora(m.hora)}</p>
                    </div>`).join('')
                : "<p class='text-white/40 text-xs text-center py-6'>Nenhuma mensagem ainda. Diga oi 👋</p>";
            container.scrollTop = container.scrollHeight;
        }

        function enviarMensagemAdmin() {
            const input = document.getElementById("chat-admin-input");
            const texto = input.value.trim();
            if(!texto || !entregadorSelecionadoChatAdmin) return;
            if(!chatEntregadores[entregadorSelecionadoChatAdmin]) chatEntregadores[entregadorSelecionadoChatAdmin] = [];
            chatEntregadores[entregadorSelecionadoChatAdmin].push({ de: 'admin', texto, hora: Date.now(), lidoAdmin: true, lidoEntregador: false });
            czkSave("czk_chat_entregadores", chatEntregadores);
            input.value = "";
            renderChatAdminConversa(entregadorSelecionadoChatAdmin);
            renderListaEntregadoresChatAdmin();
            atualizarBolinhaEntregador();
        }

        // Mesma lógica de enviarMensagemAdmin, mas envia uma foto (base64) no lugar de texto.
        function enviarFotoAdmin(dataUrl) {
            if(!entregadorSelecionadoChatAdmin) return;
            if(!chatEntregadores[entregadorSelecionadoChatAdmin]) chatEntregadores[entregadorSelecionadoChatAdmin] = [];
            chatEntregadores[entregadorSelecionadoChatAdmin].push({ de: 'admin', imagem: dataUrl, hora: Date.now(), lidoAdmin: true, lidoEntregador: false });
            czkSave("czk_chat_entregadores", chatEntregadores);
            renderChatAdminConversa(entregadorSelecionadoChatAdmin);
            renderListaEntregadoresChatAdmin();
            atualizarBolinhaEntregador();
        }

        // =========================================================================
        //  BOLINHA FLUTUANTE DE CHAT COM ENTREGADORES (mesma lógica da bolinha de
        //  suporte: aparece em qualquer tela do admin quando chega mensagem nova de
        //  um entregador, é arrastável e some ao abrir a conversa correspondente)
        // =========================================================================
        let bolinhaEntregadorFechadaManualmente = false;
        let miniLoginEntregador = null;
        let bolinhaEntregadorUltimoTotal = 0;
        let bolinhaEntregadorPosicionada = false;

        // Conta o total de mensagens de entregadores ainda não lidas pelo admin, em todas as conversas.
        function contarMensagensEntregadorNaoLidas() {
            let total = 0;
            for(const login in chatEntregadores) {
                total += (chatEntregadores[login] || []).filter(m => m.de === 'entregador' && !m.lidoAdmin).length;
            }
            return total;
        }

        // Retorna os logins dos entregadores que possuem pelo menos 1 mensagem não lida.
        function loginsEntregadorNaoLidos() {
            return Object.keys(chatEntregadores).filter(login => (chatEntregadores[login] || []).some(m => m.de === 'entregador' && !m.lidoAdmin));
        }

        // Atualiza a exibição/contador da bolinha flutuante de entregadores.
        function atualizarBolinhaEntregador() {
            const bubble = document.getElementById("entregador-float-bubble");
            if(!bubble) return;
            const painelAberto = document.getElementById("admin-panel")?.style.display === "block";
            if(!adminLogado || !painelAberto) { bubble.classList.add("hidden"); return; }
            // some enquanto a própria aba "Mapa e Chat" já está aberta, pra não ficar redundante
            // (a lista de entregadores já mostra o contador de não lidas ali)
            if(document.getElementById("mapa-entregadores")?.classList.contains("active")) { bubble.classList.add("hidden"); return; }
            const total = contarMensagensEntregadorNaoLidas();
            if(total > bolinhaEntregadorUltimoTotal) bolinhaEntregadorFechadaManualmente = false;
            bolinhaEntregadorUltimoTotal = total;
            const miniAbertoEnt = miniLoginEntregador !== null;
            const listaPopEnt = document.getElementById("entregador-lista-pop");
            if((total === 0 && !miniAbertoEnt) || bolinhaEntregadorFechadaManualmente) {
                bubble.classList.add("hidden"); bubble.classList.remove("entregador-pisca");
                if(listaPopEnt) listaPopEnt.style.display = "none";
                return;
            }
            // efeito de chamada só quando há não lidas e nenhum popup (lista/mini chat) está aberto
            const listaAbertaEnt = !!listaPopEnt && listaPopEnt.style.display === "block";
            bubble.classList.toggle("entregador-pisca", total > 0 && !miniAbertoEnt && !listaAbertaEnt);
            if(listaAbertaEnt) renderListaPopEntregador();
            if(miniAbertoEnt) renderMiniChatEntregador();
            const badge = document.getElementById("entregador-float-badge");
            if(badge) badge.textContent = total > 99 ? "99+" : total;
            bubble.classList.remove("hidden");
            posicionarBolinhaEntregadorInicial();
        }

        // Posiciona a bolinha na primeira vez que ela aparece, um pouco acima da
        // bolinha de suporte, pra não ficar uma em cima da outra.
        function posicionarBolinhaEntregadorInicial() {
            if(bolinhaEntregadorPosicionada) return;
            const bubble = document.getElementById("entregador-float-bubble");
            if(!bubble) return;
            bubble.style.left = "auto";
            bubble.style.top = "auto";
            bubble.style.right = "18px";
            bubble.style.bottom = "385px";
            bolinhaEntregadorPosicionada = true;
        }

        // O "x" fecha/dispensa a bolinha até a próxima mensagem nova chegar.
        function fecharBolinhaEntregador(event) {
            event.stopPropagation();
            bolinhaEntregadorFechadaManualmente = true;
            miniLoginEntregador = null;
            ["entregador-mini","entregador-lista-pop"].forEach(id => { const el = document.getElementById(id); if(el) el.style.display = "none"; });
            document.getElementById("entregador-float-bubble")?.classList.add("hidden");
        }

        // Clique (sem ter arrastado) na bolinha: se só tem 1 entregador com mensagem
        // não lida, abre a conversa direto; se tem mais de um, abre a aba "Mapa e Chat".
        function cliqueBolinhaEntregador(event) {
            const bubble = document.getElementById("entregador-float-bubble");
            if(!bubble) return;
            if(bubble.dataset.arrastou === "1") { bubble.dataset.arrastou = "0"; return; }
            if(miniLoginEntregador !== null) { fecharMiniChatEntregador(); return; }
            const lista = document.getElementById("entregador-lista-pop");
            if(lista.style.display === "block") { lista.style.display = "none"; atualizarBolinhaEntregador(); return; }
            const logins = loginsEntregadorNaoLidos();
            if(logins.length === 1) { abrirMiniChatEntregador(logins[0]); return; }
            renderListaPopEntregador();
            posicionarPopEntregador(lista);
            lista.style.display = "block";
            atualizarBolinhaEntregador();
        }

        // ===== Mini cartão de chat com entregador (abre a partir da bolinha) =====

        function posicionarPopEntregador(el) {
            czkPosicionarPopNaBolinha(el, "entregador-float-bubble");
        }

        function renderListaPopEntregador() {
            const el = document.getElementById("entregador-lista-pop");
            el.innerHTML = loginsEntregadorNaoLidos().map(login => {
                const n = (chatEntregadores[login] || []).filter(m => m.de === 'entregador' && !m.lidoAdmin).length;
                return `<button class="suporte-pop-it" data-login="${czkEscMini(login)}" onclick="abrirMiniChatEntregador(this.dataset.login)"><div style="display:flex;justify-content:space-between;gap:8px"><b style="color:#1d5fd6">${czkEscMini(login)}</b><span class="suporte-pop-n">${n}</span></div><div class="suporte-pop-mot">Entregador</div></button>`;
            }).join("");
        }

        function renderMiniChatEntregador() {
            if(miniLoginEntregador === null) return;
            document.getElementById("entregador-mini-nome").textContent = miniLoginEntregador;
            const box = document.getElementById("entregador-mini-msgs");
            box.innerHTML = (chatEntregadores[miniLoginEntregador] || []).map(m => `<div class="suporte-mini-m ${m.de === 'admin' ? 'loja' : ''}">${m.imagem ? '📷 Foto' : czkEscMini(m.texto)}</div>`).join("");
            box.scrollTop = box.scrollHeight;
        }

        function abrirMiniChatEntregador(login) {
            miniLoginEntregador = login;
            document.getElementById("entregador-lista-pop").style.display = "none";
            renderMiniChatEntregador();
            const mini = document.getElementById("entregador-mini");
            posicionarPopEntregador(mini);
            mini.style.display = "block";
            marcarEntregadorComoLidoAdmin(login);
            atualizarBolinhaEntregador();
        }

        function fecharMiniChatEntregador() {
            miniLoginEntregador = null;
            document.getElementById("entregador-mini").style.display = "none";
            atualizarBolinhaEntregador();
        }

        function enviarMiniChatEntregador() {
            const inp = document.getElementById("entregador-mini-input");
            const texto = (inp.value || "").trim();
            const login = miniLoginEntregador;
            if(!texto || login === null) return;
            if(!chatEntregadores[login]) chatEntregadores[login] = [];
            chatEntregadores[login].push({ de: 'admin', texto, hora: Date.now(), lidoAdmin: true, lidoEntregador: false });
            czkSave("czk_chat_entregadores", chatEntregadores);
            inp.value = "";
            marcarEntregadorComoLidoAdmin(login);
            renderMiniChatEntregador();
            if(typeof renderChatAdminConversa === "function") renderChatAdminConversa(login);
            if(typeof renderListaEntregadoresChatAdmin === "function") renderListaEntregadoresChatAdmin();
            atualizarBolinhaEntregador();
        }

        function irParaEntregadorMini() {
            const login = miniLoginEntregador;
            fecharMiniChatEntregador();
            switchTab("mapa-entregadores");
            if(login) setTimeout(() => abrirChatAdminComEntregador(login), 60);
        }

        // Torna a bolinha arrastável (mouse e toque), igual à bolinha de suporte.
        (function configurarArrastarBolinhaEntregador() {
            const bubble = document.getElementById("entregador-float-bubble");
            if(!bubble) return;
            let arrastando = false, moveuBastante = false, offsetX = 0, offsetY = 0;

            function iniciar(x, y) {
                arrastando = true; moveuBastante = false;
                const rect = bubble.getBoundingClientRect();
                offsetX = x - rect.left; offsetY = y - rect.top;
                bubble.style.left = rect.left + "px";
                bubble.style.top = rect.top + "px";
                bubble.style.right = "auto";
                bubble.style.bottom = "auto";
                bubble.classList.add("arrastando");
            }
            function mover(x, y) {
                if(!arrastando) return;
                if(Math.abs(x - (offsetX + bubble.getBoundingClientRect().left)) > 3 || Math.abs(y - (offsetY + bubble.getBoundingClientRect().top)) > 3) moveuBastante = true;
                const largura = bubble.offsetWidth, altura = bubble.offsetHeight;
                let novoX = Math.max(4, Math.min(window.innerWidth - largura - 4, x - offsetX));
                let novoY = Math.max(4, Math.min(window.innerHeight - altura - 4, y - offsetY));
                bubble.style.left = novoX + "px";
                bubble.style.top = novoY + "px";
            }
            function soltar() {
                if(!arrastando) return;
                arrastando = false;
                bubble.classList.remove("arrastando");
                bubble.dataset.arrastou = moveuBastante ? "1" : "0";
                // solta onde o usuário largou (sem encostar na borda) e reposiciona cartões abertos
                if(moveuBastante) czkReposicionarPopsBolinhas();
            }
            bubble.addEventListener("pointerdown", (e) => {
                if(e.target.closest(".entregador-float-x")) return;
                iniciar(e.clientX, e.clientY); try { bubble.setPointerCapture(e.pointerId); } catch(err){}
            });
            bubble.addEventListener("pointermove", (e) => { if(arrastando) mover(e.clientX, e.clientY); });
            bubble.addEventListener("pointerup", soltar);
            bubble.addEventListener("pointercancel", soltar);
        })();

        // ----- CHAT: lado ENTREGADOR -----
        function renderChatEntregadorConversa() {
            if(!entregadorLogado) return;
            const container = document.getElementById("chat-entregador-mensagens");
            if(!container) return;
            const conversa = chatEntregadores[entregadorLogado] || [];
            let mudou = false;
            conversa.forEach(m => { if(m.de === 'admin' && !m.lidoEntregador) { m.lidoEntregador = true; mudou = true; } });
            if(mudou) czkSave("czk_chat_entregadores", chatEntregadores);

            container.innerHTML = conversa.length
                ? conversa.map(m => `
                    <div class="max-w-[85%] ${m.de === 'entregador' ? 'self-end bg-purple-700 text-white' : 'self-start bg-white/10 text-white'} px-3 py-2 rounded-xl text-sm">
                        ${m.imagem ? `<img src="${m.imagem}" onclick="czkVerImagemChat('${m.imagem}')" style="max-width:160px;border-radius:10px;cursor:zoom-in;display:block;">` : `<p>${m.texto}</p>`}
                        <p class="text-[10px] opacity-60 mt-1">${formatarDataHora(m.hora)}</p>
                    </div>`).join('')
                : "<p class='text-white/40 text-xs text-center py-6'>Nenhuma mensagem ainda. Fale com a loja se precisar de algo.</p>";
            container.scrollTop = container.scrollHeight;
        }

        function enviarMensagemEntregador() {
            const input = document.getElementById("chat-entregador-input");
            const texto = input.value.trim();
            if(!texto || !entregadorLogado) return;
            if(!chatEntregadores[entregadorLogado]) chatEntregadores[entregadorLogado] = [];
            chatEntregadores[entregadorLogado].push({ de: 'entregador', texto, hora: Date.now(), lidoEntregador: true, lidoAdmin: false });
            czkSave("czk_chat_entregadores", chatEntregadores);
            input.value = "";
            renderChatEntregadorConversa();
        }

        // Mesma lógica de enviarMensagemEntregador, mas envia uma foto (base64) no lugar de texto.
        function enviarFotoEntregador(dataUrl) {
            if(!entregadorLogado) return;
            if(!chatEntregadores[entregadorLogado]) chatEntregadores[entregadorLogado] = [];
            chatEntregadores[entregadorLogado].push({ de: 'entregador', imagem: dataUrl, hora: Date.now(), lidoEntregador: true, lidoAdmin: false });
            czkSave("czk_chat_entregadores", chatEntregadores);
            renderChatEntregadorConversa();
        }

        // Geocodificação gratuita via Nominatim (OpenStreetMap) - usada apenas
        // internamente para localizar o endereço da loja quando ele é salvo em
        // Configurações (não é usada na navegação do motoboy, que já é instantânea)
        async function geocodeEndereco(endereco) {
            const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=br&q=${encodeURIComponent(endereco)}`;
            const resp = await fetch(url, { headers: { 'Accept-Language': 'pt-BR' } });
            const data = await resp.json();
            if (!data || data.length === 0) return null;
            return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
        }

        // Geocodifica um endereço usando cache local (evita bater no Nominatim de novo
        // toda vez que a mesma rua/bairro aparecer em pedidos diferentes).
        async function geocodeComCache(enderecoCompleto) {
            const chave = enderecoCompleto.trim().toLowerCase();
            if(!chave) return null;
            if(cacheGeocodeEnderecos[chave]) return cacheGeocodeEnderecos[chave];
            try {
                const coords = await geocodeEndereco(enderecoCompleto);
                if(coords) {
                    cacheGeocodeEnderecos[chave] = coords;
                    czkSave("czk_geocache_enderecos", cacheGeocodeEnderecos);
                }
                return coords;
            } catch(e) {
                console.log("Erro ao geocodificar:", enderecoCompleto, e.message);
                return null;
            }
        }

        // ===== Rotas feitas pelo entregador =====
        function renderSelectRotaEntregador() {
            const select = document.getElementById("select-rota-entregador");
            const inputData = document.getElementById("input-rota-data");
            if(!select) return;
            const valorAtual = select.value;
            if(!entregadores.length) {
                select.innerHTML = `<option value="">Nenhum entregador cadastrado</option>`;
            } else {
                select.innerHTML = entregadores.map(e => `<option value="${e.login}">${e.login}</option>`).join('');
                if(valorAtual && entregadores.some(e => e.login === valorAtual)) select.value = valorAtual;
            }
            if(inputData && !inputData.value) {
                const hoje = new Date();
                inputData.value = `${hoje.getFullYear()}-${(hoje.getMonth()+1).toString().padStart(2,'0')}-${hoje.getDate().toString().padStart(2,'0')}`;
            }
        }

        async function inicializarMapaRotaEntregador() {
            const container = document.getElementById("mapa-rota-entregador-leaflet");
            if(!container || mapaRotaEntregadorLeaflet) return;
            await czkCarregarLeaflet(); // carrega a biblioteca na primeira vez que o admin abre essa tela
            if(typeof L === "undefined") return;
            const centro = [configEmpresa.lat || -26.984715, configEmpresa.lng || -48.627732];
            mapaRotaEntregadorLeaflet = L.map(container).setView(centro, 12);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                attribution: '&copy; OpenStreetMap contributors'
            }).addTo(mapaRotaEntregadorLeaflet);
            camadaRotaEntregador = L.layerGroup().addTo(mapaRotaEntregadorLeaflet);
        }

        async function verRotaEntregador() {
            const select = document.getElementById("select-rota-entregador");
            const inputData = document.getElementById("input-rota-data");
            const statusEl = document.getElementById("rota-entregador-status");
            const listaEl = document.getElementById("lista-rota-entregador");
            if(!select || !select.value) { czkAlert("Cadastre e selecione um entregador primeiro."); return; }
            const login = select.value;

            await inicializarMapaRotaEntregador();
            setTimeout(() => mapaRotaEntregadorLeaflet && mapaRotaEntregadorLeaflet.invalidateSize(), 150);

            let dataStr = obterDataAtualFormatada();
            if(inputData && inputData.value) {
                const [ano, mes, dia] = inputData.value.split('-');
                dataStr = `${dia}/${mes}/${ano}`;
            }

            // pedidos desse entregador, nesse dia, que já saíram para entrega (com ou sem finalização ainda)
            let pedidosRota = historicoPedidos.filter(p => p.entregador === login && p.data === dataStr && (p.status === "Saiu para entrega" || p.status === "Entrega finalizada"));
            pedidosRota = pedidosRota.slice().sort((a, b) => (a.dataHoraAceite || 0) - (b.dataHoraAceite || 0));

            camadaRotaEntregador && camadaRotaEntregador.clearLayers();
            listaEl.innerHTML = "";

            // busca a trilha real de GPS gravada pelo celular do entregador nesse dia
            const chaveRota = `${login}_${dataStr.split('/').reverse().join('-')}`;
            let trilhaReal = czkGet(`czk_rota_${chaveRota}`);
            if(trilhaReal) historicoRotasEntregadores[chaveRota] = trilhaReal;
            trilhaReal = (trilhaReal || []).filter(pt => typeof pt.lat === "number" && typeof pt.lng === "number").sort((a,b) => a.ts - b.ts);

            if(!pedidosRota.length && !trilhaReal.length) {
                statusEl.innerText = `Nenhuma entrega nem localização registrada de ${login} em ${dataStr}.`;
                listaEl.innerHTML = `<p class="text-center text-white/50 text-sm py-3">Sem rotas nesse dia.</p>`;
                return;
            }

            statusEl.innerText = `Localizando ${pedidosRota.length} endereço(s) no mapa...`;

            const centro = [configEmpresa.lat || -26.984715, configEmpresa.lng || -48.627732];
            const pontos = [{ lat: centro[0], lng: centro[1], label: "Saída da loja", pedido: null }];

            for(const p of pedidosRota) {
                const enderecoCompleto = `${p.endereco || ''}, ${p.cidade || ''}`.trim();
                const coords = await geocodeComCache(enderecoCompleto);
                if(coords) pontos.push({ lat: coords.lat, lng: coords.lng, label: p.endereco, pedido: p });
                else pontos.push({ lat: null, lng: null, label: p.endereco, pedido: p, semLocalizacao: true });
                await new Promise(r => setTimeout(r, 1000)); // respeita limite de 1 req/s do Nominatim
            }
            pontos.push({ lat: centro[0], lng: centro[1], label: "Retorno à loja", pedido: null });

            // marcador da loja (saída)
            L.marker(centro, {
                icon: L.divIcon({ className: '', html: '<div style="background:#a16207;width:16px;height:16px;border-radius:4px;border:2px solid white;box-shadow:0 0 4px rgba(0,0,0,0.5);"></div>', iconSize: [16,16] })
            }).addTo(camadaRotaEntregador).bindPopup(`<strong>${configEmpresa.nome || 'Loja'}</strong><br>Saída / retorno`);

            // ----- Linha 1: trilha REAL do GPS (o caminho que ele de fato percorreu) -----
            let temTrilhaReal = false;
            if(trilhaReal.length > 1) {
                temTrilhaReal = true;
                const linhaReal = trilhaReal.map(pt => [pt.lat, pt.lng]);
                L.polyline(linhaReal, { color: '#22c55e', weight: 4, opacity: 0.9 }).addTo(camadaRotaEntregador);
                // marcador do ponto inicial e final da trilha (bem discretos, só pra referência de horário)
                const primeiro = trilhaReal[0], ultimo = trilhaReal[trilhaReal.length - 1];
                L.circleMarker([primeiro.lat, primeiro.lng], { radius: 5, color: '#22c55e', fillColor: '#22c55e', fillOpacity: 1 })
                    .addTo(camadaRotaEntregador).bindPopup(`Início do rastreamento · ${formatarDataHora(primeiro.ts)}`);
                L.circleMarker([ultimo.lat, ultimo.lng], { radius: 5, color: '#22c55e', fillColor: '#22c55e', fillOpacity: 1 })
                    .addTo(camadaRotaEntregador).bindPopup(`Última localização registrada · ${formatarDataHora(ultimo.ts)}`);
            }

            // ----- Marcadores numerados das paradas (pedidos), sobre a trilha real ou sobre a aproximação -----
            let numeroParada = 0;
            const linhaAproximada = [];
            pontos.forEach((pt) => {
                if(pt.lat === null) return; // sem coordenada, não plota, mas segue aparecendo na lista abaixo
                linhaAproximada.push([pt.lat, pt.lng]);
                if(pt.pedido) {
                    numeroParada++;
                    const icon = L.divIcon({
                        className: '',
                        html: `<div style="background:#2563eb;color:white;width:24px;height:24px;border-radius:50%;border:2px solid white;box-shadow:0 0 4px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold;">${numeroParada}</div>`,
                        iconSize: [24,24]
                    });
                    const p = pt.pedido;
                    L.marker([pt.lat, pt.lng], { icon }).addTo(camadaRotaEntregador).bindPopup(
                        `<strong>Parada ${numeroParada} · ${formatarNumeroPedido(p)}</strong><br>${p.clienteNome || p.cliente || ''}<br>${p.endereco || ''}${p.cidade ? ', ' + p.cidade : ''}<br>Status: ${czkStatusLabel(p.status)}`
                    );
                }
            });

            // se NÃO existe trilha real gravada (dia anterior a essa atualização, ou GPS desligado),
            // desenha a linha tracejada aproximada ligando loja → endereços → loja, como antes.
            if(!temTrilhaReal && linhaAproximada.length > 1) {
                L.polyline(linhaAproximada, { color: '#2563eb', weight: 3, opacity: 0.8, dashArray: '6,6' }).addTo(camadaRotaEntregador);
            }

            const todosPontosParaEnquadrar = temTrilhaReal ? trilhaReal.map(pt => [pt.lat, pt.lng]).concat(linhaAproximada) : linhaAproximada;
            if(todosPontosParaEnquadrar.length > 1) {
                mapaRotaEntregadorLeaflet.fitBounds(L.latLngBounds(todosPontosParaEnquadrar), { padding: [30,30] });
            }

            statusEl.innerHTML = temTrilhaReal
                ? `<i class="ph-fill ph-circle text-green-500 text-[8px]"></i> Rota REAL (GPS) de ${login} em ${dataStr} · ${trilhaReal.length} pontos registrados · ${pedidosRota.length} entrega(s) numeradas no caminho.`
                : `<i class="ph-fill ph-circle text-blue-400 text-[8px]"></i> ${pedidosRota.length} entrega(s) de ${login} em ${dataStr} · sem trilha de GPS gravada nesse dia — mostrando linha aproximada entre os endereços.`;

            if(!pedidosRota.length) { listaEl.innerHTML = `<p class="text-center text-white/50 text-sm py-3">Trilha de GPS encontrada, mas nenhum pedido desse entregador nesse dia.</p>`; return; }

            listaEl.innerHTML = pedidosRota.map((p, i) => `
                <div class="bg-black/40 border border-blue-800/40 rounded-xl p-3 text-sm">
                    <div class="flex justify-between flex-wrap gap-2">
                        <p class="font-bold text-blue-300">${i+1}. ${formatarNumeroPedido(p)} · ${p.clienteNome || p.cliente || ''}</p>
                        <p class="text-xs text-white/50">${p.status === "Entrega finalizada" ? `Entregue às ${p.dataHoraFinalizado ? formatarDataHora(p.dataHoraFinalizado).split(' ')[1] : (p.hora || '')}` : 'A caminho / não finalizado'}</p>
                    </div>
                    <p class="text-xs text-white/70 mt-1"><i class="ph ph-map-pin text-blue-400"></i> ${p.endereco || '—'}${p.cidade ? ', ' + p.cidade : ''}</p>
                    <p class="text-xs text-white/70"><i class="nxi-ri-restaurant-line"></i> ${(p.itens || []).join(' · ')}</p>
                    <p class="text-xs text-emerald-400 font-bold mt-1">R$ ${(p.total || 0).toFixed(2)}</p>
                </div>
            `).join('');
        }

        function renderMinhasEntregas() { 
            const container = document.getElementById("lista-minhas-entregas"); 
            if(!container) return; 
            if(!entregadorLogado) { 
                container.innerHTML = "<p class='text-center text-white/50 py-4'>Faça login.</p>"; 
                return; 
            } 
            const minhas = historicoPedidos.filter(p => p.entregador === entregadorLogado && p.status === "Saiu para entrega"); 
            if(minhas.length===0) { 
                container.innerHTML = "<p class='text-center text-white/50 py-4'>Nenhuma entrega em andamento.</p>"; 
                renderRotasEntrega();
                return; 
            } 

            let html = "";

            if (minhas.length > 1) {
                const paradas = minhas.map(p => ({ nome: p.clienteNome, endereco: `${p.endereco}, ${p.cidade}` }));
                const liberadaRota = czkRecursoLiberado('rota-otimizada');
                html += `
                    <div class="bg-purple-900/30 p-4 rounded-xl border border-purple-600/50 mb-4 ${liberadaRota ? '' : 'czk-bloqueado-plano'}" ${liberadaRota ? '' : 'title="Não disponível no seu plano atual — fale com o suporte para fazer upgrade."'}>
                        <h4 class="text-white font-semibold mb-2"><i class="ph ph-path text-purple-400"></i> Rota otimizada (${minhas.length} entregas) ${liberadaRota ? '' : '<i class="ph ph-lock czk-cadeado-plano"></i>'}</h4>
                        <p class="text-xs text-white/60 mb-3">Abre o app de navegação já com todas as entregas na melhor ordem, saindo de onde você estiver agora</p>
                        ${liberadaRota
                            ? `<button onclick='iniciarRotaOtimizadaMotoboy(${JSON.stringify(paradas)})' class="btn-rota-otimizada text-white px-5 py-3 rounded-lg text-sm flex items-center justify-center gap-2 w-full">
                                <i class="ph ph-path"></i> Iniciar rota otimizada
                               </button>`
                            : `<button onclick='czkAlertUpgradePlano()' class="btn-rota-otimizada text-white px-5 py-3 rounded-lg text-sm flex items-center justify-center gap-2 w-full">
                                <i class="ph ph-path"></i> Iniciar rota otimizada
                               </button>`
                        }
                    </div>
                `;
            }

            html += minhas.map(p => {
                const enderecoCompleto = `${p.endereco}, ${p.cidade}`;
                return `<div class="bg-black/40 p-4 rounded-xl border border-yellow-600/50">
                    <div class="flex justify-between items-start flex-wrap gap-2">
                        <div>
                            <p class="text-xs font-bold text-yellow-400 mb-1">${formatarNumeroPedido(p)}</p>
                            <p class="text-white font-bold"><i class="ph ph-user"></i> ${p.clienteNome}</p>
                            <p class="text-sm text-white/60"><i class="ph ph-map-pin text-blue-400"></i> ${p.endereco}, ${p.cidade}</p>
                            <p class="text-sm text-white/60"><i class="nxi-ri-whatsapp-line text-green-400"></i> ${p.whatsapp}</p>
                            <p class="text-sm text-white/60"><i class="ph ph-credit-card"></i> ${p.metodo}</p>
                            ${czkExtrasPedidoHTML(p)}
                            <p class="text-xs text-green-400 font-bold mt-1">Status: ${czkStatusLabel(p.status)}</p>
                            <div class="text-xs text-white/60"><i class="ph ph-clock"></i> Aceito em: ${formatarDataHora(p.dataHoraAceite)}</div>
                        </div>
                        <div class="text-right">
                            <p class="font-bold text-blue-400">R$ ${p.total.toFixed(2)}</p>
                            <p class="text-xs text-yellow-400">Você recebe: R$ ${czkTaxaRealEntregador(p).toFixed(2)}</p>
                            <button onclick="finalizarEntregaEntregador(${p.id})" class="btn-finalizar-entrega text-white px-4 py-1.5 rounded-lg text-sm mt-2"><i class="ph ph-flag-checkered"></i> Entrega finalizada</button>
                            <button onclick="marcarClienteNaoEncontrado(${p.id})" class="btn-cliente-nao-encontrado text-white px-4 py-1.5 rounded-lg text-sm mt-2"><i class="nxi-lu-user-x"></i> Cliente não encontrado</button>
                        </div>
                    </div>
                    <div class="mt-2 text-sm text-white/80"><strong>Itens:</strong><div class="text-xs text-white/60 czk-itens-pedido-lista">${p.itens.map(i=>`• ${i}`).join('<br>')}</div></div>
                    <div class="mt-3 flex gap-2">
                        <button onclick='iniciarRotaMotoboy(${JSON.stringify(enderecoCompleto)}, ${JSON.stringify(p.clienteNome)})' class="btn-rota-individual text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 flex-1 justify-center" title="Abrir no app de navegação do celular">
                            <i class="ph ph-arrow-bend-up-right"></i> Iniciar rota
                        </button>
                        <button onclick='abrirNoWaze(${JSON.stringify(enderecoCompleto)})' class="bg-[#33ccff] hover:brightness-95 text-black px-4 py-2 rounded-lg text-sm flex items-center justify-center gap-1" title="Abrir no Waze">
                            <i class="ph ph-navigation-arrow"></i>
                        </button>
                        <button onclick="enviarNotificacaoEntrega(${JSON.stringify(p.whatsapp)}, ${JSON.stringify(p.clienteNome)})" class="btn-whatsapp-czk px-4 py-2 rounded-lg text-sm flex items-center justify-center gap-1" title="Avisar cliente pelo WhatsApp (envio manual)">
                            <i class="nxi-ri-whatsapp-line"></i>
                        </button>
                    </div>
                </div>`;
            }).join('');

            container.innerHTML = html;
            
            renderRotasEntrega();
        }

        function finalizarEntregaEntregador(pedidoId) { 
            if(!entregadorLogado) return czkAlert("Faça login."); 
            const pedido = historicoPedidos.find(p => p.id == pedidoId); 
            if(pedido && pedido.entregador === entregadorLogado && pedido.status === "Saiu para entrega") { 
                atualizarStatusPedido(pedidoId, "Entrega finalizada", entregadorLogado); 
                czkAlert(`✅ Pedido ${formatarNumeroPedido(pedido)} entregue!`); 
                renderMinhasEntregas(); 
                renderControleEntregas(); 
                renderHistorico();
                renderRotasEntrega();
            } else czkAlert("Não é possível finalizar."); 
        }

        // Quando o entregador chega no endereço mas não consegue encontrar/falar com o cliente.
        // A taxa continua contando pra ele (ele já rodou até lá), mas o pedido em si volta pro
        // painel do admin como se estivesse em produção, pra decidir o que fazer (tentar de novo,
        // contatar o cliente, cancelar, etc). Fica registrado com status próprio pra aparecer
        // marcado no histórico, no controle de entregas e no relatório do entregador.
        function marcarClienteNaoEncontrado(pedidoId) {
            if(!entregadorLogado) return czkAlert("Faça login.");
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido || pedido.entregador !== entregadorLogado || pedido.status !== "Saiu para entrega") { czkAlert("Não é possível marcar esse pedido."); return; }
            czkConfirm(`Confirma que não encontrou o cliente do pedido ${formatarNumeroPedido(pedido)}? O pedido volta pra loja decidir o que fazer, e a taxa da corrida continua valendo pra você.`, () => {
                atualizarStatusPedido(pedidoId, "Cliente não encontrado", entregadorLogado);
                czkAlert(`Pedido ${formatarNumeroPedido(pedido)} marcado como cliente não encontrado. Ele voltou pra tela da loja.`);
                renderMinhasEntregas();
                renderControleEntregas();
                renderHistorico();
                renderRotasEntrega();
                renderPedidosAtivos();
            });
        }

        // =========================================================================
        //  ADMIN: TAXAS, CIDADES, EMPRESA, LOGO, FUNDO
        // =========================================================================
        function carregarTaxas() { const salvas = czkGet("czk_taxas"); if(salvas && salvas.length) taxasEntrega = salvas; else { taxasEntrega = []; for(let cidade of ["Penha","Piçarras","Navegantes"]) if(bairrosPorCidade[cidade]) bairrosPorCidade[cidade].forEach(b => taxasEntrega.push({ regiao: `${cidade} - ${b}`, valor: 8 })); czkSave("czk_taxas", taxasEntrega); } renderTaxasAdmin(); sincronizarBairrosComTaxas(); }
        function renderTaxasAdmin() { const container = document.getElementById("taxas-container"); if(!container) return; container.innerHTML = taxasEntrega.map((t,idx) => `<div class="flex gap-2"><input class="flex-1 bg-black/60 border border-blue-800 rounded p-2 text-white" value="${t.regiao}" onchange="taxasEntrega[${idx}].regiao=this.value"><input type="number" class="w-24 bg-black/60 border border-blue-800 rounded p-2 text-white" value="${t.valor}" step="0.5" onchange="taxasEntrega[${idx}].valor=parseFloat(this.value)"><button onclick="taxasEntrega.splice(${idx},1);renderTaxasAdmin()" class="text-blue-500 px-2"><i class="ph ph-trash"></i></button></div>`).join(''); }
        function adicionarRegiaoTaxa() { taxasEntrega.push({ regiao: "Nova região - Bairro", valor: 8 }); renderTaxasAdmin(); }
        function salvarTaxasEntrega() { czkSave("czk_taxas", taxasEntrega); sincronizarBairrosComTaxas(); renderTaxasAdmin(); czkAlert("Taxas salvas!"); }

        function salvarTaxaMaquininha() {
            const input = document.getElementById("empresa-taxa-maquininha");
            let valor = parseFloat((input.value || "0").replace(",", "."));
            if(isNaN(valor) || valor < 0) valor = 0;
            configEmpresa.taxaMaquininha = valor;
            czkSave("czk_config", configEmpresa);
            aplicarConfig();
            czkAlert("Taxa da maquininha atualizada!");
        }

        // =========================================================================
        //  CUPONS DE DESCONTO
        // =========================================================================
        function carregarCupons() {
            const salvos = czkGet("czk_cupons");
            cupons = Array.isArray(salvos) ? salvos : [];
            renderCuponsAdmin();
        }
        function carregarOfertasPessoais() {
            const salvos = czkGet("czk_ofertas_pessoais");
            ofertasPessoais = Array.isArray(salvos) ? salvos : [];
        }
        function carregarCupomEnvios() {
            const salvos = czkGet("czk_cupom_envios");
            cupomEnviosClientes = Array.isArray(salvos) ? salvos : [];
        }
        function renderCuponsAdmin() {
            const container = document.getElementById("cupons-container");
            if(!container) return;
            if(cupons.length === 0) { container.innerHTML = "<p class='text-center text-white/50 py-3'>Nenhum cupom cadastrado.</p>"; return; }
            container.innerHTML = cupons.map((c,idx) => {
                const tipo = c.tipo || 'percentual';
                let campoValor = '';
                if(tipo === 'percentual' || tipo === 'fixo') {
                    campoValor = `<input type="number" step="0.01" min="0" class="bg-black/60 border border-blue-800 rounded p-2 text-white text-sm" placeholder="${tipo==='fixo'?'Ex: 15 (R$)':'Ex: 10 (%)'}" value="${c.valor ?? ''}" onchange="cupons[${idx}].valor=parseFloat(this.value)||0">`;
                } else if(tipo === 'brinde') {
                    campoValor = `<select class="bg-black/60 border border-blue-800 rounded p-2 text-white text-sm" onchange="const o=this.options[this.selectedIndex]; cupons[${idx}].itemBrinde={id:o.value,nome:o.dataset.nome,preco:parseFloat(o.dataset.preco)||0}">
                        <option value="">Escolha o brinde...</option>
                        ${produtos.map(p => `<option value="${p.id}" data-nome="${(p.nome||'').replace(/"/g,'&quot;')}" data-preco="${p.preco}" ${c.itemBrinde && c.itemBrinde.id===p.id ? 'selected':''}>${p.nome} (R$ ${Number(p.preco).toFixed(2)})</option>`).join('')}
                    </select>`;
                } else {
                    campoValor = `<div class="flex items-center text-emerald-400 text-xs font-semibold px-2"><i class="ph ph-truck mr-1"></i> Zera a taxa de entrega</div>`;
                }
                return `
                <div class="bg-black/40 p-3 rounded-xl border border-blue-800/50 space-y-2">
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <input class="bg-black/60 border border-blue-800 rounded p-2 text-white text-sm uppercase" placeholder="CÓDIGO" value="${c.codigo || ''}" onchange="cupons[${idx}].codigo=this.value.toUpperCase().trim()">
                        <select class="bg-black/60 border border-blue-800 rounded p-2 text-white text-sm" onchange="cupons[${idx}].tipo=this.value; renderCuponsAdmin()">
                            <option value="percentual" ${tipo==='percentual'?'selected':''}>% Percentual</option>
                            <option value="fixo" ${tipo==='fixo'?'selected':''}>R$ Valor fixo</option>
                            <option value="frete" ${tipo==='frete'?'selected':''}>🚚 Frete grátis</option>
                            <option value="brinde" ${tipo==='brinde'?'selected':''}>🎁 Brinde/Cortesia</option>
                        </select>
                        ${campoValor}
                        <input type="number" step="0.01" min="0" class="bg-black/60 border border-blue-800 rounded p-2 text-white text-sm" placeholder="Pedido mínimo R$" value="${c.minimoPedido || ''}" onchange="cupons[${idx}].minimoPedido=parseFloat(this.value)||0">
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2 items-end">
                        <div><label class="text-white/50 text-[10px] block mb-1">Validade (opcional)</label><input type="date" class="w-full bg-black/60 border border-blue-800 rounded p-2 text-white text-sm" value="${c.validade || ''}" onchange="cupons[${idx}].validade=this.value"></div>
                        <div><label class="text-white/50 text-[10px] block mb-1">Limite de usos (opcional)</label><input type="number" min="1" class="w-full bg-black/60 border border-blue-800 rounded p-2 text-white text-sm" placeholder="Ilimitado" value="${c.usosMax ?? ''}" onchange="cupons[${idx}].usosMax=this.value?parseInt(this.value):null"></div>
                        <div class="text-white/60 text-xs">Usado <strong class="text-white/90">${c.usosCount || 0}</strong>x</div>
                        <label class="flex items-center gap-2 text-white/80 text-sm"><input type="checkbox" class="w-4 h-4 accent-blue-500" ${c.ativo !== false ? 'checked' : ''} onchange="cupons[${idx}].ativo=this.checked"> Ativo</label>
                    </div>
                    <div class="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-blue-800/30">
                        <label class="flex items-center gap-2 text-white/80 text-xs"><input type="checkbox" class="w-4 h-4 accent-emerald-500" ${c.destaqueApp !== false ? 'checked' : ''} onchange="cupons[${idx}].destaqueApp=this.checked"> <i class="ph ph-bell mr-0.5"></i> Mostrar automaticamente no app (banner/aviso)</label>
                        <div class="flex items-center gap-3">
                            <button type="button" onclick="abrirModalEnviarCupom(${idx})" class="text-blue-300 hover:text-blue-200 text-xs font-semibold"><i class="ph ph-paper-plane-tilt mr-1"></i> Enviar p/ cliente</button>
                            <button type="button" onclick="divulgarCupomWhatsapp(${idx})" class="text-green-400 hover:text-green-300 text-xs font-semibold"><i class="nxi-ri-whatsapp-line mr-1"></i> Divulgar no WhatsApp</button>
                            <button onclick="cupons.splice(${idx},1); renderCuponsAdmin()" class="text-blue-400 text-sm"><i class="ph ph-trash"></i> Remover</button>
                        </div>
                    </div>
                </div>`;
            }).join('');
        }
        function adicionarCupomAdmin() {
            cupons.push({ codigo: "NOVOCUPOM", tipo: "percentual", valor: 10, minimoPedido: 0, validade: null, usosMax: null, usosCount: 0, ativo: true, destaqueApp: true, itemBrinde: null });
            renderCuponsAdmin();
        }
        // Monta uma mensagem promocional sobre o cupom e abre o WhatsApp pra o
        // lojista escolher pra quem divulgar (grupo, lista de transmissão, cliente etc).
        // Descrição curta e amigável do benefício do cupom, reaproveitada no WhatsApp,
        // no push e no popup do cliente.
        function descricaoCupom(c) {
            if(c.tipo === 'frete') return '🚚 Frete grátis no seu pedido!';
            if(c.tipo === 'brinde') return c.itemBrinde && c.itemBrinde.nome ? `🎁 Ganhe de brinde: ${c.itemBrinde.nome}!` : '🎁 Ganhe um brinde no seu pedido!';
            if(c.tipo === 'fixo') return `💰 R$ ${Number(c.valor||0).toFixed(2)} de desconto no seu pedido!`;
            return `💰 ${c.valor || 0}% de desconto no seu pedido!`;
        }
        function divulgarCupomWhatsapp(idx) {
            const c = cupons[idx];
            if(!c || !c.codigo) return czkAlert("Preencha o código do cupom antes de divulgar.");
            const nomeLoja = (configEmpresa && configEmpresa.nome) ? configEmpresa.nome : 'CZK MAKI';
            const texto = encodeURIComponent(
                `🍣🥢 ✨ *${nomeLoja}* ✨ 🥢🍣\n` +
                `▬▬▬▬▬▬▬▬▬▬▬▬▬\n\n` +
                `🎉🎊 *PROMOÇÃO ESPECIAL* 🎊🎉\n\n` +
                `${descricaoCupom(c)}\n\n` +
                `🎟️ Use o cupom *${c.codigo}* na hora de fechar seu pedido no app!` +
                (c.minimoPedido ? `\n💵 _(pedido mínimo de R$ ${Number(c.minimoPedido).toFixed(2)})_` : '') +
                `\n\n🍱🍤🥟🍙 Peça já o seu sushi favorito e aproveite! 😋💚\n\n` +
                `▬▬▬▬▬▬▬▬▬▬▬▬▬\n📲 Peça pelo app!`
            );
            const abrirWhatsapp = () => { const link = `https://wa.me/?text=${texto}`; const aba = window.open(link, '_blank'); if(!aba) window.location.href = link; };
            // VAI DIRETO PARA O WHATSAPP, sem opção de logo/vídeo
            abrirWhatsapp();
        }

        // ===== ENVIO DIRECIONADO DE CUPOM (cliente específico ou todos) =====
        let _czkEnvioCupomIdx = null;
        let _czkEnvioClienteSelecionado = null;

        function abrirModalEnviarCupom(idx) {
            const c = cupons[idx];
            if(!c || !c.codigo) return czkAlert("Preencha o código do cupom antes de enviar.");
            _czkEnvioCupomIdx = idx;
            _czkEnvioClienteSelecionado = null;
            document.getElementById('enviar-cupom-codigo').textContent = c.codigo;
            document.getElementById('enviar-cupom-destinatario').value = 'especifico';
            document.getElementById('enviar-cupom-busca').value = '';
            document.getElementById('enviar-cupom-resultado-busca').innerHTML = '';
            document.getElementById('enviar-cupom-cliente-selecionado').innerHTML = '';
            document.getElementById('enviar-cupom-push').checked = true;
            atualizarDestinatarioEnvioCupom();
            document.getElementById('modal-enviar-cupom').style.display = 'flex';
        }
        function fecharModalEnviarCupom() {
            document.getElementById('modal-enviar-cupom').style.display = 'none';
        }
        function atualizarDestinatarioEnvioCupom() {
            const especifico = document.getElementById('enviar-cupom-destinatario').value === 'especifico';
            document.getElementById('enviar-cupom-busca-container').classList.toggle('hidden', !especifico);
        }
        // Busca por nome (mesmo que parcial) ou WhatsApp entre os clientes já cadastrados no app.
        function buscarClienteEnviarCupom() {
            const termo = document.getElementById('enviar-cupom-busca').value.trim().toLowerCase();
            const resultado = document.getElementById('enviar-cupom-resultado-busca');
            if (!termo) { resultado.innerHTML = "<p class='text-xs py-1' style='color:#16233d;opacity:0.55;'>Digite um nome ou número de WhatsApp.</p>"; return; }
            const termoDigitos = termo.replace(/\D/g, '');
            const encontrados = clientesCadastrados.filter(c =>
                (c.nome || '').toLowerCase().includes(termo) ||
                (termoDigitos && (c.whats || '').replace(/\D/g, '').includes(termoDigitos))
            ).slice(0, 8);
            if (!encontrados.length) { resultado.innerHTML = "<p class='text-xs py-1' style='color:#16233d;opacity:0.55;'>Nenhum cliente encontrado.</p>"; return; }
            resultado.innerHTML = encontrados.map(c => `<button type="button" onclick="selecionarClienteEnviarCupom('${(c.whats||'').replace(/'/g,"\\'")}')" class="w-full text-left border border-blue-700/30 rounded-lg px-3 py-2 text-sm mb-1" style="background:rgba(22,35,61,0.06);color:#16233d;"><i class="ph ph-user mr-1" style="opacity:0.5;"></i> ${c.nome} <span class="text-xs" style="opacity:0.5;">· ${c.whats || 'sem WhatsApp'}</span></button>`).join('');
        }
        function selecionarClienteEnviarCupom(whats) {
            const cliente = clientesCadastrados.find(c => c.whats === whats);
            if (!cliente) return;
            _czkEnvioClienteSelecionado = cliente;
            document.getElementById('enviar-cupom-resultado-busca').innerHTML = '';
            document.getElementById('enviar-cupom-busca').value = '';
            document.getElementById('enviar-cupom-cliente-selecionado').innerHTML = `<div class="flex items-center justify-between border border-blue-700/30 rounded-lg px-3 py-2 text-sm" style="background:rgba(22,35,61,0.06);color:#16233d;"><span><i class="ph ph-check-circle text-emerald-500 mr-1"></i> ${cliente.nome} <span class="text-xs" style="opacity:0.5;">· ${cliente.whats || 'sem WhatsApp'}</span></span><button type="button" onclick="_czkEnvioClienteSelecionado=null; document.getElementById('enviar-cupom-cliente-selecionado').innerHTML=''" class="text-xs hover:underline" style="color:#16233d;opacity:0.6;">trocar</button></div>`;
        }
        async function confirmarEnvioCupomGeral() {
            const c = cupons[_czkEnvioCupomIdx];
            if (!c) return;
            if (!c.codigo || !c.codigo.trim()) return czkAlert("Preencha o código do cupom antes de enviar.");
            c.codigo = c.codigo.trim().toUpperCase();

            const destinatario = document.getElementById('enviar-cupom-destinatario').value;
            const notificarPush = document.getElementById('enviar-cupom-push').checked;
            const titulo = '🎁 Você ganhou um cupom!';
            const corpo = `${descricaoCupom(c)} Use o cupom ${c.codigo} no app.`;

            if (destinatario === 'especifico' && !_czkEnvioClienteSelecionado) {
                return czkAlert("⚠️ Busque e selecione um cliente antes de enviar.");
            }

            // CORREÇÃO IMPORTANTE: antes disso, o salvamento no banco compartilhado (Supabase)
            // era disparado e a mensagem de "enviado com sucesso" já aparecia na hora, SEM
            // esperar o servidor confirmar de verdade. Se o painel fosse fechado ou a internet
            // oscilasse logo depois, o envio ficava só no aparelho do admin e nunca chegava a
            // existir de verdade no servidor — daí o cliente nunca via nada, mesmo com a
            // mensagem de sucesso tendo aparecido. Agora o botão trava em "Enviando..." e só
            // fecha/confirma DEPOIS que o servidor realmente salvou; se falhar, avisa o erro
            // e deixa o modal aberto pra tentar de novo, em vez de mentir que deu certo.
            const btnEnviar = document.querySelector('#modal-enviar-cupom button[onclick="confirmarEnvioCupomGeral()"]');
            const btnTextoOriginal = btnEnviar ? btnEnviar.innerHTML : '';
            if (btnEnviar) { btnEnviar.disabled = true; btnEnviar.innerHTML = '<i class="ph ph-spinner czk-ic-spin mr-1"></i> Enviando...'; }

            try {
                if (destinatario === 'especifico') {
                    const cliente = _czkEnvioClienteSelecionado;
                    cupomEnviosClientes = cupomEnviosClientes.filter(e => !(e.clienteId === cliente.whats && e.cupomCodigo === c.codigo));
                    cupomEnviosClientes.push({
                        id: Date.now(),
                        cupomCodigo: c.codigo,
                        clienteId: cliente.whats,
                        clienteNome: cliente.nome,
                        whatsapp: cliente.whats || '',
                        popupVisto: false,
                        descartado: false,
                        criadoEm: Date.now()
                    });
                    // Salva o cupom (caso tenha sido criado/editado agora e ainda não tenha
                    // passado pelo "Salvar Cupons") e o envio direcionado. Isso é o que
                    // REALMENTE importa pro cliente receber o cupom — por isso só isso é
                    // esperado antes de confirmar sucesso.
                    await czkSave("czk_cupons", cupons);
                    await czkSave("czk_cupom_envios", cupomEnviosClientes);
                    fecharModalEnviarCupom();
                    czkAlert(`✅ Cupom "${c.codigo}" enviado para ${cliente.nome}!` + (notificarPush ? ' A notificação push está sendo disparada pro celular dele.' : ' Ele vai ver o aviso assim que abrir o app.'));
                    // A notificação push é só um "toque de aviso" extra (o cupom já está salvo
                    // e vai aparecer no app de qualquer forma) — por isso NÃO trava o botão
                    // esperando ela. Uma função de push travada/lenta no servidor não pode mais
                    // segurar a tela de "Enviando..." pra sempre como estava acontecendo.
                    if (notificarPush && cliente.whats) czkNotificarPush('cliente', cliente.whats, titulo, corpo, { cupomCodigo: c.codigo });
                } else {
                    // Todos os clientes: garante que o cupom fique em destaque no app de todo
                    // mundo e marca quando foi enviado, pra esse ser sempre o destaque mostrado
                    // (mesmo que exista outro cupom mais antigo também marcado "mostrar
                    // automaticamente"). Sem esse "enviadoEm", o app podia continuar mostrando
                    // um cupom antigo e o novo envio parecia não ter feito nada.
                    c.destaqueApp = true;
                    c.enviadoEm = Date.now();
                    await czkSave("czk_cupons", cupons);
                    renderCuponsAdmin();
                    fecharModalEnviarCupom();
                    czkAlert(`✅ Cupom "${c.codigo}" enviado para todos os clientes!` + (notificarPush ? ' A notificação push está sendo disparada pro celular de todo mundo.' : ' O banner vai aparecer assim que cada um abrir o app.'));
                    if (notificarPush) czkNotificarPush('cliente', null, titulo, corpo, { cupomCodigo: c.codigo });
                }
            } catch (e) {
                console.warn('[Enviar cupom] falhou', e);
                czkAlert("❌ Não foi possível confirmar o envio (o servidor não respondeu ou a conexão falhou). O cupom NÃO foi enviado ainda — verifique sua internet e tente novamente.");
            } finally {
                if (btnEnviar) { btnEnviar.disabled = false; btnEnviar.innerHTML = btnTextoOriginal; }
            }
        }

        async function salvarCupons() {
            const codigos = cupons.map(c => (c.codigo || '').trim().toUpperCase());
            if(codigos.some(c => !c)) return czkAlert("Preencha o código de todos os cupons.");
            if(codigos.some((c,i) => codigos.indexOf(c) !== i)) return czkAlert("Há códigos de cupom duplicados.");
            cupons.forEach(c => c.codigo = c.codigo.trim().toUpperCase());
            try {
                await czkSave("czk_cupons", cupons);
                renderCuponsAdmin();
                czkAlert("Cupons salvos!");
            } catch(e) {
                console.warn('[Salvar cupons] falhou', e);
                czkAlert("❌ Não foi possível salvar (falha de conexão com o servidor). Tente novamente.");
            }
        }
        // =========================================================================
        //  SORTEIOS
        // =========================================================================
        function carregarSorteios() {
            const salvos = czkGet("czk_sorteios");
            sorteios = Array.isArray(salvos) ? salvos : [];
        }

        // Retorna, entre os clientes cadastrados, só os que têm pelo menos um pedido feito no mês/ano atual.
        function getClientesComPedidoNoMes() {
            const hoje = new Date();
            const mesAtual = hoje.getMonth() + 1;
            const anoAtual = hoje.getFullYear();
            const idsComPedido = new Set();
            (historicoPedidos || []).forEach(p => {
                if (!p.data || !p.clienteId) return;
                const partes = p.data.split('/');
                if (partes.length !== 3) return;
                const mes = parseInt(partes[1], 10);
                const ano = parseInt(partes[2], 10);
                if (mes === mesAtual && ano === anoAtual) idsComPedido.add(p.clienteId);
            });
            return (clientesCadastrados || []).filter(c => idsComPedido.has(c.whats));
        }

        // Gera os números sequenciais (1, 2, 3...) para os clientes participantes, de acordo
        // com o público escolhido: todos os clientes do app, ou só quem já pediu este mês.
        function criarSorteioAdmin() {
            const nomeInput = document.getElementById('novo-sorteio-nome');
            const premioInput = document.getElementById('novo-sorteio-premio');
            const premioProdutoSelect = document.getElementById('novo-sorteio-premio-produto');
            const nome = (nomeInput.value || '').trim();
            if (!nome) return czkAlert("Digite um nome para o sorteio.");
            const premioProdutoId = premioProdutoSelect && premioProdutoSelect.value ? parseInt(premioProdutoSelect.value) : null;
            const produtoPremio = premioProdutoId ? produtos.find(p => p.id === premioProdutoId) : null;
            const publicoSelecionado = document.querySelector('input[name="novo-sorteio-publico"]:checked');
            const publico = publicoSelecionado ? publicoSelecionado.value : 'todos';
            const clientesParticipantes = publico === 'mes' ? getClientesComPedidoNoMes() : (clientesCadastrados || []);
            if (clientesParticipantes.length === 0) {
                return czkAlert(publico === 'mes' ? "Ainda não há clientes com pedido feito este mês para participar." : "Ainda não há clientes cadastrados no app para participar do sorteio.");
            }
            const numeros = clientesParticipantes.map((c, i) => ({ clienteId: c.whats || '', clienteNome: c.nome || 'Cliente', numero: i + 1 }));
            const novoSorteio = {
                id: Date.now(),
                nome,
                premio: (premioInput.value || '').trim() || (produtoPremio ? produtoPremio.nome : ''),
                premioProdutoId: produtoPremio ? produtoPremio.id : null,
                publico, // 'todos' ou 'mes'
                criadoEm: Date.now(),
                numeros,
                sorteado: false,
                numeroVencedor: null,
                clienteVencedorId: null,
                clienteVencedorNome: null,
                dataSorteio: null,
                vencedorCelebrado: false,
                premioResgatado: false
            };
            sorteios.unshift(novoSorteio);
            czkSave("czk_sorteios", sorteios);
            renderSorteiosAdmin();
            nomeInput.value = '';
            premioInput.value = '';
            if (premioProdutoSelect) premioProdutoSelect.value = '';
            const textoPublico = publico === 'mes' ? 'clientes que já fizeram pedido este mês' : 'cliente cadastrado no app';
            czkAlert(`Sorteio "${nome}" criado! ${numeros.length} número(s) gerado(s), um para cada ${textoPublico}. ` + (publico === 'mes' ? 'Quem ainda vai fazer o primeiro pedido do mês entra automaticamente assim que pedir.' : 'Novos clientes que se cadastrarem também entram automaticamente enquanto o sorteio não for realizado.'));
        }

        // Preenche o seletor "prêmio é um item do cardápio?" com os produtos cadastrados.
        function popularSelectPremioProdutoSorteio() {
            const sel = document.getElementById('novo-sorteio-premio-produto');
            if (!sel) return;
            const atual = sel.value;
            sel.innerHTML = '<option value="">Nenhum — só o texto do prêmio acima</option>' +
                (produtos || []).map(p => `<option value="${p.id}">${p.nome} — R$ ${Number(p.preco).toFixed(2)}</option>`).join('');
            sel.value = atual;
        }

        // Sempre que um cliente novo se cadastra, ele entra automaticamente em qualquer
        // sorteio aberto para "todos os clientes" (sorteios restritos a quem pediu no mês
        // só recebem o cliente quando ele realmente fizer um pedido — veja inscreverClienteEmSorteiosPorPedido).
        function inscreverClienteNosSorteiosAbertos(cliente) {
            if (!cliente || !sorteios || sorteios.length === 0) return;
            let mudou = false;
            sorteios.forEach(s => {
                if (s.sorteado) return;
                if (s.publico === 'mes') return;
                if (!s.numeros) s.numeros = [];
                const jaTem = s.numeros.some(n => n.clienteId === cliente.whats);
                if (jaTem) return;
                const proximoNumero = s.numeros.reduce((max, n) => Math.max(max, n.numero || 0), 0) + 1;
                s.numeros.push({ clienteId: cliente.whats || '', clienteNome: cliente.nome || 'Cliente', numero: proximoNumero });
                mudou = true;
            });
            if (mudou) czkSave("czk_sorteios", sorteios);
        }

        // Quando um cliente faz um pedido, entra automaticamente em qualquer sorteio aberto
        // que seja restrito a "quem pediu este mês" (se ainda não estiver participando).
        function inscreverClienteEmSorteiosPorPedido(clienteId, clienteNome) {
            if (!clienteId || !sorteios || sorteios.length === 0) return;
            let mudou = false;
            sorteios.forEach(s => {
                if (s.sorteado || s.publico !== 'mes') return;
                if (!s.numeros) s.numeros = [];
                const jaTem = s.numeros.some(n => n.clienteId === clienteId);
                if (jaTem) return;
                const proximoNumero = s.numeros.reduce((max, n) => Math.max(max, n.numero || 0), 0) + 1;
                s.numeros.push({ clienteId, clienteNome: clienteNome || 'Cliente', numero: proximoNumero });
                mudou = true;
            });
            if (mudou) czkSave("czk_sorteios", sorteios);
        }

        function renderSorteiosAdmin() {
            popularSelectPremioProdutoSorteio();
            const container = document.getElementById("sorteios-container");
            if (!container) return;
            if (sorteios.length === 0) { container.innerHTML = "<p class='text-center text-white/50 py-3'>Nenhum sorteio criado ainda.</p>"; return; }
            container.innerHTML = sorteios.map((s, idx) => {
                const qtdParticipantes = (s.numeros || []).length;
                const produtoPremio = s.premioProdutoId ? produtos.find(p => p.id === s.premioProdutoId) : null;
                const badgeProduto = produtoPremio
                    ? `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ml-1" style="background:#d1fae5;color:#065f46;"><i class="ph ph-fork-knife"></i> Prêmio: ${produtoPremio.nome} (vai pro carrinho grátis)</span>`
                    : '';
                const badgePublico = s.publico === 'mes'
                    ? `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ml-1" style="background:#ede9fe;color:#5b21b6;"><i class="ph ph-calendar-check"></i> Só quem pediu este mês</span>`
                    : `<span class="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ml-1" style="background:#dbeafe;color:#1e40af;"><i class="ph ph-users"></i> Todos os clientes</span>`;
                if (s.sorteado) {
                    return `
                    <div class="bg-black/40 p-4 rounded-xl border border-yellow-600/50 space-y-2">
                        <div class="flex justify-between items-start flex-wrap gap-2">
                            <div>
                                <p class="text-white font-bold">${s.nome} ${s.premio ? `<span class="text-white/50 font-normal text-xs">· ${s.premio}</span>` : ''} ${badgePublico} ${badgeProduto}</p>
                                <p class="text-white/50 text-xs mt-1"><i class="ph ph-users mr-1"></i> ${qtdParticipantes} participante(s)</p>
                            </div>
                            <button onclick="sorteios.splice(${idx},1); czkSave('czk_sorteios', sorteios); renderSorteiosAdmin()" class="text-blue-400 text-sm"><i class="ph ph-trash"></i></button>
                        </div>
                        <div class="rounded-lg p-3 mt-2" style="background:#fef3c7;border:1px solid #f59e0b;">
                            <p class="font-black text-lg" style="color:#92400e;"><i class="ph ph-trophy mr-1"></i> Número sorteado: #${s.numeroVencedor}</p>
                            <p class="text-sm mt-1" style="color:#78350f;"><i class="ph ph-user mr-1"></i> Ganhador: ${s.clienteVencedorNome || 'Cliente'} ${s.clienteVencedorId ? `<span style="opacity:0.7;">· ${s.clienteVencedorId}</span>` : ''}</p>
                            <p class="text-[11px] mt-1" style="color:#92400e;opacity:0.8;">Sorteado em ${s.dataSorteio ? new Date(s.dataSorteio).toLocaleString('pt-BR') : ''}</p>
                            ${produtoPremio ? `<p class="text-[11px] mt-1 font-semibold" style="color:#065f46;"><i class="nxi-lu-shopping-cart-plus mr-1"></i> ${s.premioResgatado ? 'Já adicionou o prêmio ao carrinho' : 'Ainda não adicionou o prêmio ao carrinho'}</p>` : ''}
                        </div>
                    </div>`;
                }
                return `
                <div class="bg-black/40 p-4 rounded-xl border border-blue-800/50 space-y-3">
                    <div class="flex justify-between items-start flex-wrap gap-2">
                        <div>
                            <p class="text-white font-bold">${s.nome} ${s.premio ? `<span class="text-white/50 font-normal text-xs">· ${s.premio}</span>` : ''} ${badgePublico} ${badgeProduto}</p>
                            <p class="text-white/50 text-xs mt-1"><i class="ph ph-users mr-1"></i> ${qtdParticipantes} participante(s) · números de 1 a ${qtdParticipantes}</p>
                        </div>
                        <button onclick="sorteios.splice(${idx},1); czkSave('czk_sorteios', sorteios); renderSorteiosAdmin()" class="text-blue-400 text-sm"><i class="ph ph-trash"></i></button>
                    </div>
                    <div class="flex items-center gap-3 flex-wrap">
                        <div id="sorteio-roleta-${idx}" class="rounded-lg px-4 py-2 font-mono font-bold text-lg min-w-[90px] text-center border border-blue-700/40" style="background:#16233d;color:#93c5fd;">#--</div>
                        <button ${qtdParticipantes === 0 ? 'disabled' : ''} onclick="sortearAgora(${idx})" class="disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2 rounded-full text-sm font-bold" style="background:linear-gradient(to right,#7e22ce,#1d4ed8);color:#fff;"><i class="nxi-lu-dices mr-1"></i> Sortear agora</button>
                        <button ${qtdParticipantes === 0 ? 'disabled' : ''} onclick="abrirSorteioExpandido(${idx})" class="disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2 rounded-full text-sm font-bold border border-purple-500/50 text-purple-300 hover:bg-purple-900/30"><i class="ph ph-arrows-out mr-1"></i> Expandir</button>
                    </div>
                </div>`;
            }).join('');
        }

        // Roda uma "roleta" rápida de números antes de revelar o número sorteado de verdade,
        // pra criar suspense, e então dispara a notificação push pro cliente vencedor.
        function sortearAgora(idx) {
            const s = sorteios[idx];
            if (!s || s.sorteado) return;
            if (!s.numeros || s.numeros.length === 0) return czkAlert("Esse sorteio não tem participantes.");
            const display = document.getElementById(`sorteio-roleta-${idx}`);
            const btns = document.querySelectorAll(`#sorteios-container button`);
            btns.forEach(b => b.disabled = true);
            let tique = 0;
            const totalTiques = 22;
            const intervalo = setInterval(() => {
                const aleatorio = s.numeros[Math.floor(Math.random() * s.numeros.length)];
                if (display) display.textContent = '#' + aleatorio.numero;
                tique++;
                if (tique >= totalTiques) {
                    clearInterval(intervalo);
                    const vencedor = s.numeros[Math.floor(Math.random() * s.numeros.length)];
                    if (display) display.textContent = '#' + vencedor.numero;
                    s.sorteado = true;
                    s.numeroVencedor = vencedor.numero;
                    s.clienteVencedorId = vencedor.clienteId;
                    s.clienteVencedorNome = vencedor.clienteNome;
                    s.dataSorteio = Date.now();
                    s.vencedorCelebrado = false;
                    czkSave("czk_sorteios", sorteios);
                    renderSorteiosAdmin();
                    if (vencedor.clienteId) {
                        czkNotificarPush('cliente', vencedor.clienteId, '🎉 Você ganhou o sorteio!', `Parabéns! Seu número #${vencedor.numero} foi o sorteado em "${s.nome}". Abra o app para conferir!`, { sorteioId: s.id });
                    }
                    czkAlert(`🎉 Número sorteado: #${vencedor.numero}\nGanhador: ${vencedor.clienteNome}${vencedor.clienteId ? ' (' + vencedor.clienteId + ')' : ''}`);
                }
            }, 90);
        }

        // ===== Sorteio expandido (tela cheia) =====
        // Guarda qual sorteio está aberto na tela expandida no momento.
        let czkSorteioExpandidoIdx = null;

        function abrirSorteioExpandido(idx) {
            const s = sorteios[idx];
            if (!s) return;
            if (s.sorteado) return;
            if (!s.numeros || s.numeros.length === 0) return czkAlert("Esse sorteio não tem participantes.");
            czkSorteioExpandidoIdx = idx;
            document.getElementById('sorteio-expandido-nome').textContent = s.nome;
            document.getElementById('sorteio-expandido-premio').textContent = s.premio || '';
            document.getElementById('sorteio-expandido-resultado').classList.add('hidden');
            // Card do prêmio: busca o produto vinculado a este sorteio e preenche foto/nome/descrição
            const cardPremio = document.getElementById('sorteio-expandido-premio-card');
            const produtoPremioExpandido = s.premioProdutoId ? produtos.find(p => p.id === s.premioProdutoId) : null;
            if (cardPremio) {
                if (produtoPremioExpandido) {
                    document.getElementById('sorteio-expandido-premio-img').src = produtoPremioExpandido.img || '';
                    document.getElementById('sorteio-expandido-premio-img').alt = produtoPremioExpandido.nome || '';
                    document.getElementById('sorteio-expandido-premio-nome').textContent = produtoPremioExpandido.nome || '';
                    document.getElementById('sorteio-expandido-premio-desc').textContent = produtoPremioExpandido.desc || '';
                    cardPremio.classList.remove('hidden');
                } else {
                    cardPremio.classList.add('hidden');
                }
            }
            [0, 1, 2].forEach(i => {
                const reel = document.getElementById(`sorteio-slot-${i}`);
                if (reel) { reel.textContent = '#--'; reel.classList.remove('czk-slot-girando'); }
            });
            const btn = document.getElementById('sorteio-expandido-btn');
            if (btn) btn.disabled = false;
            const confetesContainer = document.getElementById('sorteio-expandido-confetes');
            if (confetesContainer) confetesContainer.innerHTML = '';
            document.getElementById('czk-modal-sorteio-expandido').classList.add('flex');
        }

        function fecharSorteioExpandido() {
            document.getElementById('czk-modal-sorteio-expandido').classList.remove('flex');
            const confetesContainer = document.getElementById('sorteio-expandido-confetes');
            if (confetesContainer) confetesContainer.innerHTML = '';
            czkSorteioExpandidoIdx = null;
        }

        // Mesma lógica de sorteio do botão "Sortear agora" do card pequeno, só que anima 3
        // "rolos" de caça-níquel que vão parando em cascata até os três travarem juntos no
        // número sorteado — feito pra usar em tela cheia durante uma live (Instagram, Facebook etc.).
        function sortearAgoraExpandido() {
            const idx = czkSorteioExpandidoIdx;
            const s = sorteios[idx];
            if (!s || s.sorteado) return;
            if (!s.numeros || s.numeros.length === 0) return czkAlert("Esse sorteio não tem participantes.");
            const btn = document.getElementById('sorteio-expandido-btn');
            if (btn) btn.disabled = true;
            const reels = [0, 1, 2].map(i => document.getElementById(`sorteio-slot-${i}`));
            const vencedor = s.numeros[Math.floor(Math.random() * s.numeros.length)];
            let tique = 0;
            const totalTiques = 28;
            const pararReelEm = [18, 22, 26]; // cada rolo trava em um tique diferente, dando efeito de cascata
            const intervalo = setInterval(() => {
                tique++;
                reels.forEach((reel, i) => {
                    if (!reel) return;
                    if (tique < pararReelEm[i]) {
                        const aleatorio = s.numeros[Math.floor(Math.random() * s.numeros.length)];
                        reel.textContent = '#' + aleatorio.numero;
                        reel.classList.add('czk-slot-girando');
                    } else {
                        reel.textContent = '#' + vencedor.numero;
                        reel.classList.remove('czk-slot-girando');
                    }
                });
                if (tique >= totalTiques) {
                    clearInterval(intervalo);
                    s.sorteado = true;
                    s.numeroVencedor = vencedor.numero;
                    s.clienteVencedorId = vencedor.clienteId;
                    s.clienteVencedorNome = vencedor.clienteNome;
                    s.dataSorteio = Date.now();
                    s.vencedorCelebrado = false;
                    czkSave("czk_sorteios", sorteios);
                    renderSorteiosAdmin();
                    if (vencedor.clienteId) {
                        czkNotificarPush('cliente', vencedor.clienteId, '🎉 Você ganhou o sorteio!', `Parabéns! Seu número #${vencedor.numero} foi o sorteado em "${s.nome}". Abra o app para conferir!`, { sorteioId: s.id });
                    }
                    const resultadoWrap = document.getElementById('sorteio-expandido-resultado');
                    if (resultadoWrap) {
                        document.getElementById('sorteio-expandido-resultado-nome').textContent = vencedor.clienteNome || 'Cliente';
                        resultadoWrap.classList.remove('hidden');
                    }
                    const confetesContainer = document.getElementById('sorteio-expandido-confetes');
                    if (confetesContainer) {
                        const cores = ['#facc15', '#f472b6', '#34e6b0', '#60a5fa', '#a78bfa', '#fb923c'];
                        let confetesHtml = '';
                        for (let i = 0; i < 70; i++) {
                            const esquerda = Math.random() * 100;
                            const atraso = Math.random() * 1.2;
                            const duracao = 2.5 + Math.random() * 2;
                            const cor = cores[Math.floor(Math.random() * cores.length)];
                            confetesHtml += `<div class="czk-confete" style="left:${esquerda}%; background:${cor}; animation-delay:${atraso}s; animation-duration:${duracao}s; border-radius:${Math.random() > 0.5 ? '50%' : '2px'};"></div>`;
                        }
                        confetesContainer.innerHTML = confetesHtml;
                    }
                    czkTocarSom('status');
                }
            }, 110);
        }

        // Mostra pro cliente, no topo do app, o número dele no sorteio ainda aberto mais
        // recente, dispara a animação de confetes se ele acabou de ganhar um sorteio, e
        // mantém um banner fixo caso ele tenha ganhado um prêmio-produto e ainda não
        // tenha adicionado ao carrinho.
        function verificarSorteiosCliente() {
            const banner = document.getElementById('czk-banner-sorteio');
            const meuId = getClienteId();
            if (banner && meuId) {
                const abertos = sorteios.filter(s => !s.sorteado && (s.numeros || []).some(n => n.clienteId === meuId)).sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));
                const ativo = abertos[0];
                if (ativo) {
                    const meuNumero = ativo.numeros.find(n => n.clienteId === meuId).numero;
                    banner.classList.remove('hidden');
                    banner.innerHTML = `<div class="czk-banner-neon czk-neon-roxo bg-gradient-to-r from-indigo-700/90 to-purple-700/90 flex items-center gap-2 text-white"><i class="ph ph-ticket czk-banner-neon-icon"></i><span class="flex-1">🎟️ Sorteio <strong>${ativo.nome}</strong>${ativo.premio ? ' — ' + ativo.premio : ''}: seu número da sorte é <strong>#${meuNumero}</strong>!</span></div>`;
                } else {
                    banner.classList.add('hidden');
                    banner.innerHTML = '';
                }
            }
            atualizarBannerPremioSorteioPendente();
            if (!meuId) return;
            const ganho = sorteios.find(s => s.sorteado && s.clienteVencedorId === meuId && !s.vencedorCelebrado);
            if (ganho) {
                ganho.vencedorCelebrado = true;
                czkSave("czk_sorteios", sorteios);
                setTimeout(() => mostrarCelebracaoSorteio(ganho), 500);
            }
        }

        // Sorteio(s) já sorteado(s), com prêmio-produto, que esse cliente ganhou e ainda
        // não resgatou (não adicionou ao carrinho) — usado pro banner fixo e pro carrinho.
        function getPremiosSorteioPendentesCliente() {
            const meuId = getClienteId();
            if (!meuId) return [];
            return sorteios.filter(s => s.sorteado && s.clienteVencedorId === meuId && s.premioProdutoId && !s.premioResgatado);
        }
        function atualizarBannerPremioSorteioPendente() {
            const banner = document.getElementById('czk-banner-premio-sorteio');
            if (!banner) return;
            const pendentes = getPremiosSorteioPendentesCliente();
            const pendente = pendentes[0];
            if (!pendente) { banner.classList.add('hidden'); banner.innerHTML = ''; return; }
            const produto = produtos.find(p => p.id === pendente.premioProdutoId);
            const nomeProduto = produto ? produto.nome : pendente.premio;
            banner.classList.remove('hidden');
            banner.innerHTML = `<div class="czk-banner-neon czk-neon-amarelo bg-gradient-to-r from-yellow-600/90 to-amber-600/90 flex items-center gap-2 text-white"><i class="ph ph-trophy czk-banner-neon-icon"></i><span class="flex-1">🏆 Você ganhou <strong>${nomeProduto}</strong> no sorteio — ainda não resgatou!</span><button onclick="mostrarCelebracaoSorteio(sorteios.find(s => s.id === ${pendente.id}))" class="czk-banner-neon-btn bg-white/20 hover:bg-white/30 rounded-lg font-bold whitespace-nowrap">Resgatar</button></div>`;
        }

        // Tela cheia de confetes + card comemorando o sorteio ganho. Se o prêmio for um
        // item do cardápio, mostra a foto, a descrição e o botão de adicionar ao carrinho.
        function mostrarCelebracaoSorteio(sorteio) {
            if (!sorteio) return;
            document.getElementById('czk-sorteio-ganhou-nome').innerText = sorteio.nome;
            document.getElementById('czk-sorteio-ganhou-numero').innerText = `Seu número #${sorteio.numeroVencedor} foi o sorteado! 🎟️`;
            const produtoWrap = document.getElementById('czk-sorteio-ganhou-produto-wrap');
            const produto = sorteio.premioProdutoId ? produtos.find(p => p.id === sorteio.premioProdutoId) : null;
            if (produto) {
                document.getElementById('czk-sorteio-ganhou-premio').innerText = '';
                document.getElementById('czk-sorteio-ganhou-produto-img').src = produto.img || '';
                document.getElementById('czk-sorteio-ganhou-produto-img').alt = produto.nome;
                document.getElementById('czk-sorteio-ganhou-produto-nome').innerText = produto.nome;
                document.getElementById('czk-sorteio-ganhou-produto-desc').innerText = produto.desc || '';
                produtoWrap.dataset.sorteioId = sorteio.id;
                produtoWrap.classList.remove('hidden');
                const btnAdd = document.getElementById('czk-sorteio-ganhou-btn-add');
                if (sorteio.premioResgatado) {
                    btnAdd.disabled = true;
                    btnAdd.innerHTML = '<i class="ph ph-check mr-1"></i> Já está no seu carrinho';
                } else {
                    btnAdd.disabled = false;
                    btnAdd.innerHTML = '<i class="nxi-lu-shopping-cart-plus mr-1"></i> Adicionar ao carrinho';
                }
            } else {
                document.getElementById('czk-sorteio-ganhou-premio').innerText = sorteio.premio ? `Prêmio: ${sorteio.premio}` : '';
                produtoWrap.classList.add('hidden');
            }
            const confetesContainer = document.getElementById('czk-confetes-container');
            const cores = ['#facc15', '#f472b6', '#34e6b0', '#60a5fa', '#a78bfa', '#fb923c'];
            let confetesHtml = '';
            for (let i = 0; i < 60; i++) {
                const esquerda = Math.random() * 100;
                const atraso = Math.random() * 1.2;
                const duracao = 2.5 + Math.random() * 2;
                const cor = cores[Math.floor(Math.random() * cores.length)];
                confetesHtml += `<div class="czk-confete" style="left:${esquerda}%; background:${cor}; animation-delay:${atraso}s; animation-duration:${duracao}s; border-radius:${Math.random() > 0.5 ? '50%' : '2px'};"></div>`;
            }
            confetesContainer.innerHTML = confetesHtml;
            document.getElementById('czk-modal-sorteio-ganhou').classList.add('flex');
            czkTocarSom('status');
        }
        function fecharCelebracaoSorteio() {
            document.getElementById('czk-modal-sorteio-ganhou').classList.remove('flex');
            document.getElementById('czk-confetes-container').innerHTML = '';
        }

        // Adiciona o produto-prêmio do sorteio ganho ao carrinho, de graça (R$ 0,00).
        // O frete desse pedido também sai grátis (ver calcularFrete). Deixa o botão marcado
        // como usado pra não deixar o cliente adicionar o mesmo prêmio duas vezes.
        function adicionarPremioSorteioAoCarrinho() {
            const wrap = document.getElementById('czk-sorteio-ganhou-produto-wrap');
            const sorteioId = wrap ? parseInt(wrap.dataset.sorteioId) : null;
            const sorteio = sorteios.find(s => s.id === sorteioId);
            if (!sorteio) return;
            const produto = produtos.find(p => p.id === sorteio.premioProdutoId);
            if (!produto) return;
            const jaNoCarrinho = carrinho.some(i => i.sorteioPremioId === sorteio.id);
            if (!jaNoCarrinho) {
                carrinho.push({ id: `premio-sorteio-${sorteio.id}`, sorteioPremioId: sorteio.id, nome: `${produto.nome} (prêmio do sorteio 🏆)`, preco: 0, quantidade: 1, categoria: produto.categoria, img: produto.img });
                atualizarTotal();
            }
            sorteio.premioResgatado = true;
            czkSave("czk_sorteios", sorteios);
            fecharCelebracaoSorteio();
            atualizarBannerPremioSorteioPendente();
            abrirModalCarrinho();
        }

        function carregarCidades() { const salvas = czkGet("czk_cidades"); if(salvas && salvas.length) cidadesDisponiveis = salvas; else { cidadesDisponiveis = ["Penha","Piçarras","Navegantes"]; czkSave("czk_cidades", cidadesDisponiveis); } atualizarSelectCidades(); renderizarCidadesAdmin(); }
        function renderizarCidadesAdmin() { const container = document.getElementById("lista-cidades-admin"); if(!container) return; container.innerHTML = cidadesDisponiveis.map((c,idx) => `<div class="cidade-item flex gap-2 mb-2"><input type="text" value="${c}" id="cidade-${idx}" class="flex-1 rounded-xl p-2 bg-black/50 text-white"><button onclick="removerCidadeAdmin(${idx})" class="bg-blue-700 hover:bg-blue-600 px-3 py-2 rounded-xl"><i class="ph ph-trash"></i></button></div>`).join(''); }
        function adicionarCidadeAdmin() { const nova = document.getElementById("nova-cidade").value.trim(); if(!nova || cidadesDisponiveis.includes(nova)) return czkAlert("Cidade inválida ou já existe."); cidadesDisponiveis.push(nova); if(bairrosPorCidade[nova]) bairrosPorCidade[nova].forEach(b => { if(!taxasEntrega.some(t=>t.regiao===`${nova} - ${b}`)) taxasEntrega.push({ regiao:`${nova} - ${b}`, valor:8 }); }); salvarTaxasEntrega(); renderizarCidadesAdmin(); atualizarSelectCidades(); document.getElementById("nova-cidade").value = ""; czkAlert(`Cidade ${nova} adicionada.`); }
        function removerCidadeAdmin(idx) { const cidade = cidadesDisponiveis[idx]; cidadesDisponiveis.splice(idx,1); taxasEntrega = taxasEntrega.filter(t => !t.regiao.startsWith(cidade+" - ")); salvarTaxasEntrega(); renderizarCidadesAdmin(); atualizarSelectCidades(); czkAlert(`Cidade ${cidade} removida.`); }
        function salvarCidades() { const inputs = document.querySelectorAll("#lista-cidades-admin input"); const novas = []; inputs.forEach(inp => { if(inp.value.trim()) novas.push(inp.value.trim()); }); if(novas.length===0) return czkAlert("Pelo menos uma cidade."); cidadesDisponiveis = novas; czkSave("czk_cidades", cidadesDisponiveis); atualizarSelectCidades(); czkAlert("Cidades salvas!"); sincronizarBairrosComTaxas(); }
        async function salvarConfigEmpresa() {
            configEmpresa.nome = document.getElementById("empresa-nome").value;
            configEmpresa.whatsapp = document.getElementById("empresa-whats").value;
            configEmpresa.instagram = document.getElementById("empresa-instagram").value.trim();
            configEmpresa.cnpj = document.getElementById("empresa-cnpj").value;
            const novoEndereco = document.getElementById("empresa-endereco").value;
            const enderecoMudou = novoEndereco !== configEmpresa.endereco;
            configEmpresa.endereco = novoEndereco;
            configEmpresa.pix = document.getElementById("empresa-pix").value;
            configEmpresa.aberta = document.getElementById("empresa-aberta")?.checked ?? true;
            configEmpresa.pausa = document.getElementById("empresa-pausa")?.checked ?? false;

            let tMin = parseInt(document.getElementById("empresa-tempo-min")?.value);
            let tMax = parseInt(document.getElementById("empresa-tempo-max")?.value);
            if (isNaN(tMin) || tMin < 1) tMin = 30;
            if (isNaN(tMax) || tMax < 1) tMax = 50;
            if (tMax < tMin) tMax = tMin;
            configEmpresa.tempoEntregaMin = tMin;
            configEmpresa.tempoEntregaMax = tMax;
            const pinCozinhaValor = document.getElementById("empresa-pin-cozinha")?.value.trim();
            configEmpresa.pinCozinha = pinCozinhaValor || configEmpresa.pinCozinha || "1234";
            const ti = document.getElementById("empresa-turno-inicio")?.value || "";
            const tf = document.getElementById("empresa-turno-fim")?.value || "";
            configEmpresa.turnoInicio = (ti && tf) ? ti : "";
            configEmpresa.turnoFim = (ti && tf) ? tf : "";

            let tPreparo = parseInt(document.getElementById("empresa-tempo-preparo")?.value);
            configEmpresa.tempoPreparoCozinha = (isNaN(tPreparo) || tPreparo < 1) ? 0 : tPreparo; // 0 = sem prazo padrão
            let tAlerta = parseInt(document.getElementById("empresa-alerta-antecedencia")?.value);
            configEmpresa.alertaAntecedenciaMin = (isNaN(tAlerta) || tAlerta < 1) ? 10 : tAlerta;
            const temposPorCategoria = {};
            document.querySelectorAll("#tempos-preparo-categoria-container [data-tempo-categoria]").forEach(inp => {
                const v = parseInt(inp.value);
                if (!isNaN(v) && v > 0) temposPorCategoria[inp.dataset.tempoCategoria] = v;
            });
            configEmpresa.tempoPreparoPorCategoria = temposPorCategoria;

            if (enderecoMudou && novoEndereco) {
                try {
                    const coords = await geocodeEndereco(novoEndereco);
                    if (coords) { configEmpresa.lat = coords.lat; configEmpresa.lng = coords.lng; }
                } catch (e) { console.error('Não foi possível localizar o novo endereço:', e); }
            }

            czkSave("czk_config", configEmpresa);
            aplicarConfig();
            czkAlert("Configurações salvas!");
        }
        function toggleLojaAbertaRapido() {
            configEmpresa.aberta = !(configEmpresa.aberta !== false);
            configEmpresa.pausa = false; // abrir ou fechar sempre sai do estado de pausa
            czkSave("czk_config", configEmpresa);
            aplicarConfig();
        }
        function togglePausaRapido() {
            configEmpresa.pausa = !(configEmpresa.pausa === true);
            czkSave("czk_config", configEmpresa);
            aplicarConfig();
        }
        function toggleLojaAbertaCheckbox() {
            const chk = document.getElementById("empresa-aberta");
            if(!chk) return;
            configEmpresa.aberta = chk.checked;
            czkSave("czk_config", configEmpresa);
            aplicarConfig();
        }
        function toggleLojaPausaCheckbox() {
            const chk = document.getElementById("empresa-pausa");
            if(!chk) return;
            configEmpresa.pausa = chk.checked;
            czkSave("czk_config", configEmpresa);
            aplicarConfig();
        }
        function aplicarConfig() { const elOpcaoCartaoEntrega = document.getElementById("opcao-cartao-credito-entrega"); if(elOpcaoCartaoEntrega) elOpcaoCartaoEntrega.innerText = `💳 Cartão Crédito (acréscimo de R$ ${(configEmpresa.taxaMaquininha || 0).toFixed(2).replace('.', ',')})`; const elTaxaMaquininha = document.getElementById("empresa-taxa-maquininha"); if(elTaxaMaquininha) elTaxaMaquininha.value = (configEmpresa.taxaMaquininha != null ? configEmpresa.taxaMaquininha : 3).toFixed(2); const statusTexto = document.getElementById("status-funcionamento-texto"); if(statusTexto) { const aberta = configEmpresa.aberta !== false; const pausa = configEmpresa.pausa === true; statusTexto.innerText = !aberta ? "FECHADO" : (pausa ? "PAUSA" : "ABERTO"); statusTexto.classList.toggle("status-aberto", aberta && !pausa); statusTexto.classList.toggle("status-fechado", !aberta || pausa); } const btnConfirmarPedido = document.getElementById("btn-confirmar-pedido"); if(btnConfirmarPedido) { const aberta3 = configEmpresa.aberta !== false; const pausa3 = configEmpresa.pausa === true; const podeConfirmar = aberta3 && !pausa3; btnConfirmarPedido.disabled = !podeConfirmar; btnConfirmarPedido.style.opacity = podeConfirmar ? "1" : "0.5"; btnConfirmarPedido.style.cursor = podeConfirmar ? "pointer" : "not-allowed"; btnConfirmarPedido.innerHTML = !aberta3 ? `<i class="ph ph-lock"></i> LOJA FECHADA` : (pausa3 ? `<i class="ph ph-pause-circle"></i> PEDIDOS EM PAUSA` : `<i class="ph ph-check-circle"></i> CONFIRMAR PEDIDO`); } const chkAberta = document.getElementById("empresa-aberta"); if(chkAberta) chkAberta.checked = configEmpresa.aberta !== false; const chkPausa = document.getElementById("empresa-pausa"); if(chkPausa) chkPausa.checked = configEmpresa.pausa === true; const btnToggleLoja = document.getElementById("btn-toggle-loja"); const btnToggleLojaTexto = document.getElementById("btn-toggle-loja-texto"); if(btnToggleLoja && btnToggleLojaTexto) { const aberta2 = configEmpresa.aberta !== false; btnToggleLoja.classList.toggle("toggle-aberto", aberta2); btnToggleLoja.classList.toggle("toggle-fechado", !aberta2); btnToggleLojaTexto.innerText = aberta2 ? "ABERTO" : "FECHADO"; } const btnTogglePausa = document.getElementById("btn-toggle-pausa"); const btnTogglePausaTexto = document.getElementById("btn-toggle-pausa-texto"); if(btnTogglePausa && btnTogglePausaTexto) { const pausaAtiva = configEmpresa.pausa === true; btnTogglePausa.classList.toggle("toggle-pausa-ativa", pausaAtiva); btnTogglePausaTexto.innerText = "PAUSA"; } const badgeCardapio = document.getElementById("status-cardapio-badge"); const badgeCardapioTexto = document.getElementById("status-cardapio-badge-texto"); if(badgeCardapio && badgeCardapioTexto) { const aberta4 = configEmpresa.aberta !== false; const pausa4 = configEmpresa.pausa === true; badgeCardapio.classList.toggle("badge-cardapio-aberto", aberta4 && !pausa4); badgeCardapio.classList.toggle("badge-cardapio-fechado", !aberta4 || pausa4); badgeCardapioTexto.innerText = !aberta4 ? "FECHADO" : (pausa4 ? "PAUSA" : "ABERTO"); } document.getElementById("footer-endereco-text").innerHTML = `<i class="ph ph-map-pin text-blue-400 mr-1"></i> ${configEmpresa.endereco}`; const elFooterLogo = document.getElementById("footer-logo-container"); const elFooterNome = document.getElementById("footer-nome-text"); if(elFooterLogo && elFooterNome) { if(logomarca && logomarca.imagemBase64 && logomarca.imagemBase64.trim() !== "" && logomarca.tipo !== 'video') { elFooterLogo.innerHTML = `<img src="${logomarca.imagemBase64}" alt="Logo" style="max-height:56px; width:auto; object-fit:contain; border-radius:8px;">`; elFooterNome.classList.add('hidden'); } else { elFooterLogo.innerHTML = ''; elFooterNome.classList.remove('hidden'); } } if(elFooterNome) elFooterNome.innerText = configEmpresa.nome || ''; const elFooterCnpj = document.getElementById("footer-cnpj-text"); if(elFooterCnpj) elFooterCnpj.innerText = configEmpresa.cnpj ? `CNPJ: ${configEmpresa.cnpj}` : ''; const elFooterContatoLink = document.getElementById("footer-contato-link"); if(elFooterContatoLink) { let numeroWhats = (configEmpresa.whatsapp || '').replace(/\D/g,''); if(numeroWhats && !numeroWhats.startsWith('55')) numeroWhats = '55'+numeroWhats; elFooterContatoLink.href = numeroWhats ? `https://wa.me/${numeroWhats}` : '#'; elFooterContatoLink.innerHTML = `<i class="nxi-ri-whatsapp-line text-green-500 mr-1"></i> ${configEmpresa.whatsapp || ''}`; } const elFooterInstagramP = document.getElementById("footer-instagram-p"); const elFooterInstagramLink = document.getElementById("footer-instagram-link"); const elFooterInstagramTexto = document.getElementById("footer-instagram-texto"); if(elFooterInstagramP && elFooterInstagramLink) { const instaBruto = (configEmpresa.instagram || '').trim(); if(instaBruto) { let usuario = instaBruto.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/\/$/, '').split('?')[0]; elFooterInstagramLink.href = `https://instagram.com/${usuario}`; if(elFooterInstagramTexto) elFooterInstagramTexto.innerText = `@${usuario}`; elFooterInstagramP.classList.remove('hidden'); } else { elFooterInstagramP.classList.add('hidden'); } } let iframe = document.getElementById("mapa-iframe"); if(iframe) { const lat = configEmpresa.lat || -26.984715; const lng = configEmpresa.lng || -48.627732; iframe.src = `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`; } document.getElementById("empresa-nome").value = configEmpresa.nome; document.getElementById("empresa-whats").value = configEmpresa.whatsapp; const elInstagramInput = document.getElementById("empresa-instagram"); if(elInstagramInput) elInstagramInput.value = configEmpresa.instagram || ""; document.getElementById("empresa-cnpj").value = configEmpresa.cnpj; document.getElementById("empresa-endereco").value = configEmpresa.endereco; document.getElementById("empresa-pix").value = configEmpresa.pix; const elTempoMin = document.getElementById("empresa-tempo-min"); if(elTempoMin) elTempoMin.value = configEmpresa.tempoEntregaMin ?? 30; const elTempoMax = document.getElementById("empresa-tempo-max"); if(elTempoMax) elTempoMax.value = configEmpresa.tempoEntregaMax ?? 50; const elTempoPreparo = document.getElementById("empresa-tempo-preparo"); if(elTempoPreparo) elTempoPreparo.value = (configEmpresa.tempoPreparoCozinha ?? 20) || ''; const elAlertaAntecedencia = document.getElementById("empresa-alerta-antecedencia"); if(elAlertaAntecedencia) elAlertaAntecedencia.value = configEmpresa.alertaAntecedenciaMin ?? 10; const elTurnoIni = document.getElementById("empresa-turno-inicio"); if(elTurnoIni) elTurnoIni.value = configEmpresa.turnoInicio || ""; const elTurnoFim = document.getElementById("empresa-turno-fim"); if(elTurnoFim) elTurnoFim.value = configEmpresa.turnoFim || ""; if(typeof renderPedidosFinalizadosAdmin === "function") { try { renderPedidosFinalizadosAdmin(); } catch(e) {} } renderTemposPreparoCategoria(); const elPinCozinha = document.getElementById("empresa-pin-cozinha"); if(elPinCozinha) elPinCozinha.value = configEmpresa.pinCozinha ?? "1234"; const elPinQuiosque = document.getElementById("empresa-pin-quiosque"); if(elPinQuiosque) elPinQuiosque.value = configEmpresa.pinQuiosque ?? "0000"; document.getElementById("logo-texto").value = logomarca.texto; document.getElementById("logo-estilo").value = logomarca.estilo; document.getElementById("subtitulo-texto").value = logomarca.subtitulo || ""; document.getElementById("logo-tamanho-range").value = logomarca.tamanho || 100; document.getElementById("logo-tamanho-label").innerText = (logomarca.tamanho || 100) + "%"; const elHeaderAlturaRange = document.getElementById("header-altura-range"); if(elHeaderAlturaRange) elHeaderAlturaRange.value = logomarca.alturaHeaderPct || 100; const elHeaderAlturaLabel = document.getElementById("header-altura-label"); if(elHeaderAlturaLabel) elHeaderAlturaLabel.innerText = (logomarca.alturaHeaderPct || 100) + "%"; if(logomarca.imagemBase64) {
                if(logomarca.tipo === 'video') {
                    document.getElementById("preview-logo-area").innerHTML = `<video src="${logomarca.imagemBase64}" autoplay loop muted playsinline style="max-height:80px; max-width:120px; border-radius:12px;"></video>`;
                } else {
                    document.getElementById("preview-logo-area").innerHTML = `<img src="${logomarca.imagemBase64}" class="logo-preview">`;
                }
            } else document.getElementById("preview-logo-area").innerHTML = "";
            atualizarPreviewTamanho();
        }
        function atualizarPreviewTamanho() { const container = document.getElementById("preview-logo-tamanho"); if(!container) return; const tamanho = parseInt(document.getElementById("logo-tamanho-range").value) || 100; const fator = tamanho / 100; const baseAuth = 100; const altura = Math.round(baseAuth * fator); if(logomarca.imagemBase64 && logomarca.imagemBase64.trim() !== "") { if(logomarca.tipo === 'video') { container.innerHTML = `<video src="${logomarca.imagemBase64}" autoplay loop muted playsinline style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:8px;"></video>`; } else { container.innerHTML = `<img src="${logomarca.imagemBase64}" style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:8px;">`; } } else { container.innerHTML = `<span class="text-white/50 text-sm">Nenhuma logo carregada</span>`; } }
        function atualizarTamanhoLogo(val) { document.getElementById("logo-tamanho-label").innerText = val + "%"; logomarca.tamanho = parseInt(val); atualizarPreviewTamanho(); aplicarLogomarcaAuth(); aplicarLogomarcaApp(); }
        function aplicarLogomarcaAuth() { const containerLogin = document.getElementById("logo-login-container"); const containerCadastro = document.getElementById("logo-auth-container"); const tamanho = logomarca.tamanho || 100; const fator = tamanho / 100; const alturaBase = 100; const altura = Math.round(alturaBase * fator); if(containerLogin) { if(logomarca.imagemBase64 && logomarca.imagemBase64.trim() !== "") { if(logomarca.tipo === 'video') { containerLogin.innerHTML = `<video src="${logomarca.imagemBase64}" autoplay loop muted playsinline style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:12px;"></video>`; } else { containerLogin.innerHTML = `<img src="${logomarca.imagemBase64}" alt="Logo" style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:12px;">`; } } else { containerLogin.innerHTML = `<h1 class="text-5xl font-black ${logomarca.estilo} bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">${logomarca.texto || "CZK MAKI"}</h1>`; } } if(containerCadastro) { if(logomarca.imagemBase64 && logomarca.imagemBase64.trim() !== "") { if(logomarca.tipo === 'video') { containerCadastro.innerHTML = `<video src="${logomarca.imagemBase64}" autoplay loop muted playsinline style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:12px;"></video>`; } else { containerCadastro.innerHTML = `<img src="${logomarca.imagemBase64}" alt="Logo" style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:12px;">`; } } else { containerCadastro.innerHTML = `<h1 class="text-5xl font-black ${logomarca.estilo} bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">${logomarca.texto || "CZK MAKI"}</h1>`; } } const subtLogin = document.getElementById("subtitulo-login"); const subtCadastro = document.getElementById("subtitulo-auth"); if(subtLogin) subtLogin.innerText = logomarca.subtitulo || ""; if(subtCadastro) subtCadastro.innerText = logomarca.subtitulo || ""; }
        function atualizarAlturaHeaderCliente(val) { document.getElementById("header-altura-label").innerText = val + "%"; logomarca.alturaHeaderPct = parseInt(val); aplicarAlturaHeaderCliente(); }
        function aplicarAlturaHeaderCliente() {
            const pct = (logomarca.alturaHeaderPct || 100) / 100;
            const linhaVoltar = document.getElementById("header-cliente-linha-voltar");
            const linhaLogo = document.getElementById("header-cliente-linha-logo");
            if(linhaVoltar) { linhaVoltar.style.paddingTop = Math.round(2 * pct) + "px"; linhaVoltar.style.paddingBottom = Math.round(2 * pct) + "px"; }
            if(linhaLogo) { linhaLogo.style.paddingTop = Math.round(2 * pct) + "px"; linhaLogo.style.paddingBottom = Math.round(4 * pct) + "px"; linhaLogo.style.minHeight = Math.round(34 * pct) + "px"; }
        }
        function aplicarLogomarcaApp() { const container = document.getElementById("logo-container"); const containerCozinha = document.getElementById("cozinha-logo-container"); if(!container && !containerCozinha) return; const tamanho = logomarca.tamanho || 100; const fator = tamanho / 100; const alturaBase = 28; const altura = Math.round(alturaBase * fator); const alturaCozinha = Math.round(32 * fator); let htmlApp, htmlCozinha; if(logomarca.imagemBase64 && logomarca.imagemBase64.trim() !== "") { if(logomarca.tipo === 'video') { htmlApp = `<video src="${logomarca.imagemBase64}" autoplay loop muted playsinline style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:8px;"></video>`; htmlCozinha = `<video src="${logomarca.imagemBase64}" autoplay loop muted playsinline style="max-height:${alturaCozinha}px; width:auto; object-fit:contain; border-radius:8px;"></video>`; } else { htmlApp = `<img src="${logomarca.imagemBase64}" alt="Logo" style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:8px;">`; htmlCozinha = `<img src="${logomarca.imagemBase64}" alt="Logo" style="max-height:${alturaCozinha}px; width:auto; object-fit:contain; border-radius:8px;">`; } } else { htmlApp = `<h1 class="text-xl font-black ${logomarca.estilo} bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">${logomarca.texto || "CZK MAKI"}</h1>`; if(logomarca.subtitulo) htmlApp += `<p class="text-[9px] text-white/50 tracking-[0.2em]">${logomarca.subtitulo}</p>`; htmlCozinha = `<h1 class="text-lg font-black ${logomarca.estilo} bg-gradient-to-r from-white to-teal-200 bg-clip-text text-transparent">${logomarca.texto || "CZK MAKI"}</h1>`; } if(container) container.innerHTML = htmlApp; if(containerCozinha) containerCozinha.innerHTML = htmlCozinha; }
        function aplicarLogomarcaFooter() { const elFooterLogo = document.getElementById("footer-logo-container"); const elFooterNome = document.getElementById("footer-nome-text"); if(!elFooterLogo || !elFooterNome) return; if(logomarca && logomarca.imagemBase64 && logomarca.imagemBase64.trim() !== "" && logomarca.tipo !== 'video') { elFooterLogo.innerHTML = `<img src="${logomarca.imagemBase64}" alt="Logo" style="max-height:56px; width:auto; object-fit:contain; border-radius:8px;">`; elFooterNome.classList.add('hidden'); } else { elFooterLogo.innerHTML = ''; elFooterNome.classList.remove('hidden'); } }
        // Dá feedback IMEDIATO (nome do arquivo + pré-visualização) assim que o usuário escolhe
        // o arquivo no seletor, sem precisar clicar em "Salvar" primeiro. Antes disso não existia
        // nenhum "onchange" nesse input, então nada na tela mudava ao anexar — parecia que não
        // tinha funcionado. O salvamento de verdade (localStorage + Supabase) continua acontecendo
        // só quando o usuário clica em "Salvar", em salvarLogomarca().
        function onLogoArquivoSelecionado(input) {
            const nomeEl = document.getElementById("logo-file-name");
            const file = input.files && input.files[0];
            if(!file) { if(nomeEl) nomeEl.innerText = "Nenhum arquivo"; return; }
            if(nomeEl) nomeEl.innerText = file.name;
            const reader = new FileReader();
            reader.onload = e => {
                const base64 = e.target.result;
                const tipo = file.type.startsWith('video/') ? 'video' : 'image';
                const previewArea = document.getElementById("preview-logo-area");
                if(previewArea) {
                    previewArea.innerHTML = tipo === 'video'
                        ? `<video src="${base64}" autoplay loop muted playsinline style="max-height:80px; max-width:120px; border-radius:12px;"></video>`
                        : `<img src="${base64}" class="logo-preview">`;
                }
                const tamanho = parseInt(document.getElementById("logo-tamanho-range")?.value) || 100;
                const fator = tamanho / 100;
                const altura = Math.round(100 * fator);
                const previewTamanho = document.getElementById("preview-logo-tamanho");
                if(previewTamanho) {
                    previewTamanho.innerHTML = tipo === 'video'
                        ? `<video src="${base64}" autoplay loop muted playsinline style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:8px;"></video>`
                        : `<img src="${base64}" style="max-height:${altura}px; width:auto; object-fit:contain; border-radius:8px;">`;
                }
            };
            reader.readAsDataURL(file);
        }

        function salvarLogomarca() { logomarca.texto = document.getElementById("logo-texto").value.trim() || "CZK MAKI"; logomarca.estilo = document.getElementById("logo-estilo").value; logomarca.subtitulo = document.getElementById("subtitulo-texto").value.trim(); logomarca.tamanho = parseInt(document.getElementById("logo-tamanho-range").value) || 100; logomarca.alturaHeaderPct = parseInt(document.getElementById("header-altura-range").value) || 100; const fileInput = document.getElementById("upload-logo"); if(fileInput.files.length > 0) { const file = fileInput.files[0];
            const finalizar = (base64, tipo) => { logomarca.imagemBase64 = base64; logomarca.tipo = tipo; czkSave("czk_logomarca", logomarca); aplicarLogomarcaAuth(); aplicarLogomarcaApp(); aplicarAlturaHeaderCliente(); aplicarLogomarcaFooter(); aplicarIconeAppFavicon(customizacaoConfig); czkAlert("Logomarca salva!"); if(logomarca.tipo === 'video') { document.getElementById("preview-logo-area").innerHTML = `<video src="${logomarca.imagemBase64}" autoplay loop muted playsinline style="max-height:80px; max-width:120px; border-radius:12px;"></video>`; } else { document.getElementById("preview-logo-area").innerHTML = `<img src="${logomarca.imagemBase64}" class="logo-preview">`; } atualizarPreviewTamanho(); };
            if(file.type.startsWith('video/')) { const reader = new FileReader(); reader.onload = e => finalizar(e.target.result, 'video'); reader.readAsDataURL(file); }
            else { czkComprimirImagem(file, 600, 600, 0.88).then(base64 => finalizar(base64, 'image')).catch(() => { const reader = new FileReader(); reader.onload = e => finalizar(e.target.result, 'image'); reader.readAsDataURL(file); }); }
        } else { czkSave("czk_logomarca", logomarca); aplicarLogomarcaAuth(); aplicarLogomarcaApp(); aplicarAlturaHeaderCliente(); aplicarLogomarcaFooter(); aplicarIconeAppFavicon(customizacaoConfig); czkAlert("Logomarca salva!"); atualizarPreviewTamanho(); } }

        // FUNDO
        let bgConfig = { url: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?q=80&w=2070&auto=format", overlayColor1: "#1e1e23", overlayColor2: "#141419", overlayOpacity: 0.7, brightness: 0.35, nitidez: 70 };
        const imagensGaleria = [{ nome:"Sushi", url:"https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?q=80&w=2070&auto=format" },{ nome:"Mesa", url:"https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?q=80&w=2070&auto=format" },{ nome:"Interior", url:"https://images.unsplash.com/photo-1553621042-f6e147245754?q=80&w=2070&auto=format" },{ nome:"Salmão", url:"https://images.unsplash.com/photo-1611143669185-af224c5e3252?q=80&w=2070&auto=format" },{ nome:"Uramaki", url:"https://images.unsplash.com/photo-1559410545-0bdcd187e0a6?q=80&w=2070&auto=format" },{ nome:"Temaki", url:"https://images.unsplash.com/photo-1533622597524-a1215e26c0a2?q=80&w=2070&auto=format" }];
        function renderizarGaleriaFundo() { const container = document.getElementById("bg-gallery-container"); if(container) container.innerHTML = imagensGaleria.map(img => `<div class="bg-thumb" onclick="trocarFundoRapido('${img.url}')"><img src="${img.url}" class="w-full h-full object-cover"></div>`).join(''); }
        function trocarFundoRapido(url) { bgConfig.url = url; document.getElementById("bg-url").value = url; aplicarFundo(); czkSave("czk_bg_config", bgConfig); document.getElementById("preview-bg-img").src = url; }
        function hexToRgba(hex, op) { let r=parseInt(hex.slice(1,3),16), g=parseInt(hex.slice(3,5),16), b=parseInt(hex.slice(5,7),16); return `rgba(${r},${g},${b},${op})`; }
        function aplicarFundo() { const bg = document.getElementById("dynamic-bg"); if(bg) { bg.src = bgConfig.url; const nitidez = (bgConfig.nitidez != null ? bgConfig.nitidez : 70) / 100; const contraste = 1 + nitidez * 0.5; const saturacao = 1 + nitidez * 0.3; bg.style.filter = `brightness(${bgConfig.brightness}) contrast(${contraste.toFixed(2)}) saturate(${saturacao.toFixed(2)})`; } const ov = document.getElementById("dynamic-overlay"); if(ov) ov.style.background = `linear-gradient(135deg, ${hexToRgba(bgConfig.overlayColor1,bgConfig.overlayOpacity)}, ${hexToRgba(bgConfig.overlayColor2,bgConfig.overlayOpacity)})`; }
        // =========================================================================
        //  ALTERAR COR PAINEL: fundo do painel admin/entregador — creme (dia) ou
        //  azul-marinho da NEXO (noite). Pode ser trocado manualmente pelo lojista
        //  ou de forma automática, checando o relógio a cada minuto.
        // =========================================================================
        function aplicarCorPainelModo(modo) {
            const cor = modo === 'noite' ? 'var(--nexo-painel-cor-noite)' : 'var(--nexo-painel-cor-dia)';
            document.documentElement.style.setProperty('--nexo-cor-painel-atual', cor);
            document.body.classList.toggle('modo-painel-noite', modo === 'noite');
            const btnDia = document.getElementById('cor-painel-btn-dia');
            const btnNoite = document.getElementById('cor-painel-btn-noite');
            if (btnDia && btnNoite) {
                btnDia.classList.toggle('cor-painel-ativo', modo !== 'noite');
                btnNoite.classList.toggle('cor-painel-ativo', modo === 'noite');
            }
        }
        function czkMinutosDeHorario(hhmm) {
            const partes = (hhmm || '00:00').split(':').map(Number);
            return (partes[0] || 0) * 60 + (partes[1] || 0);
        }
        function calcularModoCorPainelAutomatico(config) {
            const agora = new Date();
            const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
            const inicioDia = czkMinutosDeHorario(config.horaDia || '06:00');
            const inicioNoite = czkMinutosDeHorario(config.horaNoite || '18:00');
            if (inicioDia === inicioNoite) return 'dia';
            if (inicioDia < inicioNoite) {
                return (minutosAgora >= inicioDia && minutosAgora < inicioNoite) ? 'dia' : 'noite';
            }
            // Faixa noturna que cruza a meia-noite (ex: noite às 22:00, dia às 05:00)
            return (minutosAgora >= inicioDia || minutosAgora < inicioNoite) ? 'dia' : 'noite';
        }
        let _czkCorPainelIntervalo = null;
        function iniciarChecagemCorPainelAutomatica() {
            if (_czkCorPainelIntervalo) clearInterval(_czkCorPainelIntervalo);
            _czkCorPainelIntervalo = setInterval(() => {
                const config = czkGet('czk_cor_painel') || {};
                if (config.automatico) aplicarCorPainelModo(calcularModoCorPainelAutomatico(config));
            }, 60000);
        }
        function selecionarModoCorPainelManual(modo) {
            aplicarCorPainelModo(modo);
        }
        function atualizarVisibilidadeHorariosCorPainel() {
            const auto = document.getElementById('cor-painel-automatico');
            const blocoHorarios = document.getElementById('cor-painel-horarios-bloco');
            const blocoManual = document.getElementById('cor-painel-manual-bloco');
            if (!auto || !blocoHorarios) return;
            blocoHorarios.style.display = auto.checked ? 'block' : 'none';
            if (blocoManual) blocoManual.style.opacity = auto.checked ? '0.4' : '1';
        }
        // Carrega a config salva e aplica a cor certa assim que o app abre (não depende
        // de a aba "Alterar Cor Painel" ter sido aberta alguma vez).
        function carregarConfigCorPainel() {
            const config = czkGet('czk_cor_painel') || { automatico: false, modoManual: 'dia', horaDia: '06:00', horaNoite: '18:00' };
            const elAuto = document.getElementById('cor-painel-automatico');
            const elHoraDia = document.getElementById('cor-painel-hora-dia');
            const elHoraNoite = document.getElementById('cor-painel-hora-noite');
            if (elAuto) elAuto.checked = !!config.automatico;
            if (elHoraDia) elHoraDia.value = config.horaDia || '06:00';
            if (elHoraNoite) elHoraNoite.value = config.horaNoite || '18:00';
            atualizarVisibilidadeHorariosCorPainel();
            const modoAplicar = config.automatico ? calcularModoCorPainelAutomatico(config) : (config.modoManual || 'dia');
            aplicarCorPainelModo(modoAplicar);
            iniciarChecagemCorPainelAutomatica();
        }
        function salvarConfigCorPainel() {
            const automatico = document.getElementById('cor-painel-automatico').checked;
            const horaDia = document.getElementById('cor-painel-hora-dia').value || '06:00';
            const horaNoite = document.getElementById('cor-painel-hora-noite').value || '18:00';
            const modoManual = document.getElementById('cor-painel-btn-noite').classList.contains('cor-painel-ativo') ? 'noite' : 'dia';
            const config = { automatico, horaDia, horaNoite, modoManual };
            czkSave('czk_cor_painel', config);
            const modoAplicar = automatico ? calcularModoCorPainelAutomatico(config) : modoManual;
            aplicarCorPainelModo(modoAplicar);
            iniciarChecagemCorPainelAutomatica();
            czkAlert('Cor do painel salva!');
        }
        function carregarConfigFundo() { const saved = czkGet("czk_bg_config"); if(saved && Object.keys(saved).length) bgConfig = saved; if(bgConfig.nitidez == null) bgConfig.nitidez = 70; aplicarFundo(); document.getElementById("bg-url").value = bgConfig.url; document.getElementById("overlay-color1").value = bgConfig.overlayColor1; document.getElementById("overlay-color2").value = bgConfig.overlayColor2; document.getElementById("overlay-opacity").value = bgConfig.overlayOpacity; document.getElementById("opacity-value").innerText = bgConfig.overlayOpacity; document.getElementById("bg-brightness").value = bgConfig.brightness; document.getElementById("brightness-value").innerText = bgConfig.brightness; const campoNitidez = document.getElementById("bg-nitidez"); if(campoNitidez) campoNitidez.value = bgConfig.nitidez; const labelNitidez = document.getElementById("nitidez-value"); if(labelNitidez) labelNitidez.innerText = bgConfig.nitidez + "%"; document.getElementById("preview-bg-img").src = bgConfig.url; }
        function salvarConfigFundo() { bgConfig.url = document.getElementById("bg-url").value.trim() || bgConfig.url; bgConfig.overlayColor1 = document.getElementById("overlay-color1").value; bgConfig.overlayColor2 = document.getElementById("overlay-color2").value; bgConfig.overlayOpacity = parseFloat(document.getElementById("overlay-opacity").value); bgConfig.brightness = parseFloat(document.getElementById("bg-brightness").value); const campoNitidezSalvar = document.getElementById("bg-nitidez"); bgConfig.nitidez = campoNitidezSalvar ? parseFloat(campoNitidezSalvar.value) : 70; czkSave("czk_bg_config", bgConfig); aplicarFundo(); czkAlert("Fundo salvo!"); }
        function resetarFundoPadrao() { bgConfig = { url:"https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?q=80&w=2070&auto=format", overlayColor1:"#1e1e23", overlayColor2:"#141419", overlayOpacity:0.7, brightness:0.35, nitidez:70 }; czkSave("czk_bg_config", bgConfig); aplicarFundo(); document.getElementById("bg-url").value = bgConfig.url; document.getElementById("overlay-color1").value = bgConfig.overlayColor1; document.getElementById("overlay-color2").value = bgConfig.overlayColor2; document.getElementById("overlay-opacity").value = bgConfig.overlayOpacity; document.getElementById("bg-brightness").value = bgConfig.brightness; const campoNitidezReset = document.getElementById("bg-nitidez"); if(campoNitidezReset) campoNitidezReset.value = bgConfig.nitidez; const labelNitidezReset = document.getElementById("nitidez-value"); if(labelNitidezReset) labelNitidezReset.innerText = bgConfig.nitidez + "%"; document.getElementById("preview-bg-img").src = bgConfig.url; czkAlert("Fundo restaurado."); }
        function aplicarBgUrl() { const url = document.getElementById("bg-url").value.trim(); if(url) { bgConfig.url = url; aplicarFundo(); document.getElementById("preview-bg-img").src = url; czkAlert("Fundo atualizado. Clique em 'Salvar Fundo' para persistir."); } else czkAlert("URL inválida."); }

        // =========================================================================
        //  APARÊNCIA DO APP (fontes, sombras e animações da área do cliente)
        // =========================================================================
        let configAparencia = { fonte: "Inter", corFonte: "#16233d", sombra: "media", corSombra: "#101a2c", animacao: "fadeIn", chefBadgeCor: "#16233d", chefBadgeTexto: "DESTAQUE", chefCardCor: "#0d1424" };

        function carregarAparencia() {
            const salvo = czkGet("czk_aparencia");
            if(salvo && Object.keys(salvo).length) configAparencia = { ...configAparencia, ...salvo };
        }

        let customizacaoConfig = {};
        function carregarCustomizacao() {
            let custom = czkGet("czk_customizacao");
            if(custom && Object.keys(custom).length) {
                customizacaoConfig = custom;
                return custom;
            }
            customizacaoConfig = {
                corPrincipal: "#1d4ed8",
                iconeApp: "🍣",
                iconeAppImagem: null,
                botaoCarrinho: {
                    bg: "#1d4ed8",
                    tamanho: 60,
                    posicao: "bottom-right"
                },
                borderRadius: 12
            };
            return customizacaoConfig;
        }
        
        let iconeAppImagemPendente; // undefined = manter o que já existe; string = nova imagem; null = remover
        function removerIconeAppImagem() {
            iconeAppImagemPendente = null;
            const inputEl = document.getElementById("czk-icone-app-upload");
            if(inputEl) inputEl.value = "";
            const nomeEl = document.getElementById("czk-icone-app-upload-nome");
            if(nomeEl) nomeEl.innerText = "Nenhum arquivo";
            atualizarPreviewCustomizacao(true);
        }

        function aplicarIconeAppFavicon(custom) {
            const setLinks = (href) => {
                let iconLink = document.getElementById('czk-dynamic-favicon');
                if(!iconLink) { iconLink = document.createElement('link'); iconLink.id = 'czk-dynamic-favicon'; iconLink.rel = 'icon'; document.head.appendChild(iconLink); }
                iconLink.href = href;
                let appleLink = document.getElementById('czk-dynamic-apple-icon');
                if(!appleLink) { appleLink = document.createElement('link'); appleLink.id = 'czk-dynamic-apple-icon'; appleLink.rel = 'apple-touch-icon'; document.head.appendChild(appleLink); }
                appleLink.href = href;
            };
            if(custom.iconeAppImagem) { setLinks(custom.iconeAppImagem); return; }
            // Sem ícone customizado: usa automaticamente a logo do cliente (a mesma imagem do canto
            // superior esquerdo do app), desenhada num canvas sem cortar — mesmo tratamento
            // "object-fit: contain" usado no logo do topo — pra aparecer igual em todo lugar.
            if(logomarca && logomarca.imagemBase64 && logomarca.tipo !== 'video') {
                try {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        canvas.width = 128; canvas.height = 128;
                        const ctx = canvas.getContext('2d');
                        const escala = Math.min(128 / img.width, 128 / img.height);
                        const w = img.width * escala, h = img.height * escala;
                        ctx.drawImage(img, (128 - w) / 2, (128 - h) / 2, w, h);
                        setLinks(canvas.toDataURL('image/png'));
                    };
                    img.src = logomarca.imagemBase64;
                    return;
                } catch(e) {}
            }
            try {
                const canvas = document.createElement('canvas');
                canvas.width = 128; canvas.height = 128;
                const ctx = canvas.getContext('2d');
                ctx.font = '96px serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(custom.iconeApp || '🍣', 64, 72);
                setLinks(canvas.toDataURL('image/png'));
            } catch(e) {}
        }

        function salvarCustomizacao() {
            const corPrincipal = document.getElementById("czk-cor-principal").value;
            const iconeApp = document.getElementById("czk-icone-app").value || "🍣";
            const tamanhoCarrinho = parseInt(document.getElementById("czk-tamanho-carrinho").value) || 60;
            const borderRadius = parseInt(document.getElementById("czk-border-radius").value) || 12;

            const iconeAppImagem = iconeAppImagemPendente !== undefined ? iconeAppImagemPendente : (customizacaoConfig.iconeAppImagem || null);

            const custom = {
                corPrincipal: corPrincipal,
                iconeApp: iconeApp,
                iconeAppImagem: iconeAppImagem,
                botaoCarrinho: {
                    bg: corPrincipal,
                    tamanho: tamanhoCarrinho,
                    posicao: "bottom-right"
                },
                borderRadius: borderRadius
            };

            czkSave("czk_customizacao", custom);
            customizacaoConfig = custom;
            iconeAppImagemPendente = undefined;
            atualizarPreviewCustomizacao();
            aplicarIconeAppFavicon(custom);
            czkAlert("✓ Customizações salvas com sucesso!");
        }
        
        // Aplica a customização de verdade no app do cliente (cor, arredondamento, botão flutuante)
        // e, ao mesmo tempo, atualiza a pré-visualização — os dois usam exatamente as mesmas variáveis,
        // então preview e app real NUNCA ficam diferentes um do outro.
        function atualizarPreviewCustomizacao() {
            const custom = customizacaoConfig;
            const corPrincipal = custom.corPrincipal;
            const br = custom.borderRadius;
            const escala = (custom.botaoCarrinho.tamanho || 60) / 60;

            // Variáveis globais que o CSS do app real (e da pré-visualização) já leem
            document.documentElement.style.setProperty('--czk-cor-principal', corPrincipal);
            document.documentElement.style.setProperty('--czk-border-radius', br + 'px');
            document.documentElement.style.setProperty('--czk-cart-scale', escala);

            // Ícone (prioridade: imagem enviada aqui > logo do cliente cadastrada em Logomarca > emoji)
            const iconeImagemAtual = iconeAppImagemPendente !== undefined
                ? iconeAppImagemPendente
                : (custom.iconeAppImagem || ((logomarca && logomarca.tipo !== 'video') ? logomarca.imagemBase64 : null) || null);
            const previewIconeMini = document.getElementById("czk-preview-icone-mini");
            const previewIconeFavicon = document.getElementById("czk-preview-icone-favicon");
            const htmlIcone = iconeImagemAtual
                ? `<img src="${iconeImagemAtual}" alt="Ícone do app" style="width:100%;height:100%;object-fit:contain;border-radius:8px;">`
                : (custom.iconeApp || "🍣");
            if(previewIconeMini) previewIconeMini.innerHTML = iconeImagemAtual ? htmlIcone : "";
            if(previewIconeMini && !iconeImagemAtual) previewIconeMini.textContent = custom.iconeApp || "🍣";
            if(previewIconeFavicon) previewIconeFavicon.innerHTML = iconeImagemAtual
                ? `<img src="${iconeImagemAtual}" alt="Ícone" style="width:12px;height:12px;object-fit:contain;border-radius:2px;display:inline-block;">`
                : (custom.iconeApp || "🍣");

            // Cards mock (mesmo raio dos cards reais do cardápio)
            ["czk-preview-card-1", "czk-preview-card-2"].forEach(id => {
                const el = document.getElementById(id);
                if(el) el.style.borderRadius = br + 'px';
            });

            // Botão "Adicionar ao Carrinho" mock (mesma cor dos botões reais)
            const previewBtnAdicionar = document.getElementById("czk-preview-btn-adicionar");
            if(previewBtnAdicionar) previewBtnAdicionar.style.backgroundColor = corPrincipal;

            // Botão flutuante "MEU PEDIDO" mock (mesma cor e escala do botão real)
            const previewBtnCarrinho = document.getElementById("czk-preview-btn-carrinho");
            if(previewBtnCarrinho) {
                previewBtnCarrinho.style.backgroundColor = corPrincipal;
                previewBtnCarrinho.style.transform = `scale(${escala})`;
            }
        }
        
        function abrirAbaCustomizacao() {
            const custom = customizacaoConfig;
            iconeAppImagemPendente = undefined;
            document.getElementById("czk-cor-principal").value = custom.corPrincipal;
            document.getElementById("czk-icone-app").value = custom.iconeApp;
            document.getElementById("czk-tamanho-carrinho").value = custom.botaoCarrinho.tamanho;
            document.getElementById("czk-border-radius").value = custom.borderRadius;
            const inputEl = document.getElementById("czk-icone-app-upload");
            if(inputEl) inputEl.value = "";
            const nomeEl = document.getElementById("czk-icone-app-upload-nome");
            if(nomeEl) nomeEl.innerText = custom.iconeAppImagem ? "Imagem já cadastrada" : "Nenhum arquivo";
            
            atualizarPreviewCustomizacao();
            
            // Listeners para atualizar o app real + preview ao vivo, sem precisar salvar.
            // IMPORTANTE: só registra uma vez. Antes esses addEventListener rodavam de novo toda
            // vez que o lojista abria essa aba, empilhando um listener novo em cima do anterior a
            // cada visita — o upload de imagem (e os outros controles) chegavam a disparar várias
            // vezes seguidas, o que causava travamentos/erros silenciosos depois de algumas idas e
            // vindas na aba, dando a impressão de que o "Enviar imagem" simplesmente parou de
            // funcionar.
            if(!window._czkCustomizacaoListenersAtivos) {
                window._czkCustomizacaoListenersAtivos = true;
                document.getElementById("czk-cor-principal").addEventListener("input", atualizarPreviewCustomizacao);
                document.getElementById("czk-icone-app").addEventListener("input", atualizarPreviewCustomizacao);
                                document.getElementById("czk-icone-app-upload").addEventListener("change", function(e) {
                    const file = e.target.files[0];
                    const nomeEl = document.getElementById("czk-icone-app-upload-nome");
                    if(!file) { if(nomeEl) nomeEl.innerText = "Nenhum arquivo"; return; }
                    if(nomeEl) nomeEl.innerText = file.name;
                    czkComprimirImagem(file, 512, 512, 0.9).then(base64 => { iconeAppImagemPendente = base64; atualizarPreviewCustomizacao(); }).catch(() => { const reader = new FileReader(); reader.onload = ev => { iconeAppImagemPendente = ev.target.result; atualizarPreviewCustomizacao(); }; reader.readAsDataURL(file); });
                });
                document.getElementById("czk-tamanho-carrinho").addEventListener("input", function() {
                    document.getElementById("czk-tamanho-carrinho-valor").textContent = this.value + "px";
                    customizacaoConfig.botaoCarrinho.tamanho = parseInt(this.value);
                    atualizarPreviewCustomizacao();
                });
                document.getElementById("czk-border-radius").addEventListener("input", function() {
                    document.getElementById("czk-border-radius-valor").textContent = this.value + "px";
                    customizacaoConfig.borderRadius = parseInt(this.value);
                    atualizarPreviewCustomizacao();
                });
            }
        }

        function hexToRgbTriplet(hex) { if(!hex) return "16,26,44"; let r=parseInt(hex.slice(1,3),16), g=parseInt(hex.slice(3,5),16), b=parseInt(hex.slice(5,7),16); return `${r},${g},${b}`; }

        function aplicarAparencia() {
            const app = document.getElementById("app-cliente");
            if(!app) return;
            app.style.fontFamily = `'${configAparencia.fonte}', sans-serif`;
            app.style.setProperty("--czk-font-color", configAparencia.corFonte || "#16233d");
            app.style.setProperty("--czk-shadow-rgb", hexToRgbTriplet(configAparencia.corSombra || "#101a2c"));
            app.classList.remove("czk-shadow-nenhuma", "czk-shadow-leve", "czk-shadow-media", "czk-shadow-forte", "czk-shadow-neon");
            app.classList.add(`czk-shadow-${configAparencia.sombra}`);
            app.style.setProperty("--czk-chef-badge-bg", configAparencia.chefBadgeCor || "#16233d");
            app.style.setProperty("--czk-chef-card-bg", configAparencia.chefCardCor || "#0d1424");
        }

        function inicializarAbaAparencia() {
            document.getElementById("aparencia-fonte").value = configAparencia.fonte;
            document.getElementById("aparencia-cor-fonte").value = configAparencia.corFonte || "#16233d";
            document.getElementById("aparencia-sombra").value = configAparencia.sombra;
            document.getElementById("aparencia-cor-sombra").value = configAparencia.corSombra || "#101a2c";
            document.getElementById("aparencia-animacao").value = configAparencia.animacao;
            document.getElementById("aparencia-chef-badge-cor").value = configAparencia.chefBadgeCor || "#16233d";
            document.getElementById("aparencia-chef-badge-texto").value = configAparencia.chefBadgeTexto || "DESTAQUE";
            document.getElementById("aparencia-chef-card-cor").value = configAparencia.chefCardCor || "#0d1424";
            atualizarAparenciaPreview();
        }

        function atualizarAparenciaPreview() {
            const fonte = document.getElementById("aparencia-fonte").value;
            const corFonte = document.getElementById("aparencia-cor-fonte").value;
            const sombra = document.getElementById("aparencia-sombra").value;
            const corSombra = document.getElementById("aparencia-cor-sombra").value;
            const animacao = document.getElementById("aparencia-animacao").value;
            const frame = document.getElementById("aparencia-preview-frame");
            const card = document.getElementById("aparencia-preview-card");
            const titulo = document.getElementById("aparencia-preview-title");
            frame.style.fontFamily = `'${fonte}', sans-serif`;
            titulo.style.color = corFonte;
            document.getElementById("aparencia-cor-fonte-hex").innerText = corFonte;
            document.getElementById("aparencia-cor-sombra-hex").innerText = corSombra;

            const rgbSombra = hexToRgbTriplet(corSombra);
            const sombras = {
                nenhuma: "none",
                leve: `0 3px 8px -4px rgba(${rgbSombra},0.12)`,
                media: `0 6px 16px -8px rgba(${rgbSombra},0.12)`,
                forte: `0 16px 30px -10px rgba(${rgbSombra},0.35)`,
                neon: `0 0 16px rgba(${rgbSombra},0.5), 0 8px 18px -8px rgba(${rgbSombra},0.25)`
            };
            card.style.boxShadow = sombras[sombra] || sombras.media;

            card.classList.remove("anim-fadeIn", "anim-slideUp", "anim-slideRight", "anim-zoomIn", "anim-bounceIn", "anim-flipIn", "anim-none");
            void card.offsetWidth; // força reinício da animação
            card.classList.add(`anim-${animacao}`);

            // Seleção do Chef (carrossel de destaques): mesma prévia fiel ao card real
            const chefBadgeCor = document.getElementById("aparencia-chef-badge-cor").value;
            const chefBadgeTexto = document.getElementById("aparencia-chef-badge-texto").value.trim() || "DESTAQUE";
            const chefCardCor = document.getElementById("aparencia-chef-card-cor").value;
            document.getElementById("aparencia-chef-badge-cor-hex").innerText = chefBadgeCor;
            document.getElementById("aparencia-chef-card-cor-hex").innerText = chefCardCor;
            const chefPreviewCard = document.getElementById("aparencia-preview-chef-card");
            const chefPreviewBadge = document.getElementById("aparencia-preview-chef-badge");
            const chefPreviewBadgeTexto = document.getElementById("aparencia-preview-chef-badge-texto");
            if(chefPreviewCard) chefPreviewCard.style.background = chefCardCor;
            if(chefPreviewBadge) chefPreviewBadge.style.background = chefBadgeCor;
            if(chefPreviewBadgeTexto) chefPreviewBadgeTexto.innerText = chefBadgeTexto;
        }

        function reiniciarAnimacaoPreview() { atualizarAparenciaPreview(); }

        function salvarAparencia() {
            configAparencia.fonte = document.getElementById("aparencia-fonte").value;
            configAparencia.corFonte = document.getElementById("aparencia-cor-fonte").value;
            configAparencia.sombra = document.getElementById("aparencia-sombra").value;
            configAparencia.corSombra = document.getElementById("aparencia-cor-sombra").value;
            configAparencia.animacao = document.getElementById("aparencia-animacao").value;
            configAparencia.chefBadgeCor = document.getElementById("aparencia-chef-badge-cor").value;
            configAparencia.chefBadgeTexto = document.getElementById("aparencia-chef-badge-texto").value.trim() || "DESTAQUE";
            configAparencia.chefCardCor = document.getElementById("aparencia-chef-card-cor").value;
            czkSave("czk_aparencia", configAparencia);
            aplicarAparencia();
            renderCardapio(categoriaAtualCardapio);
            renderCarrosselAnimado();
            czkAlert("Aparência salva e aplicada no app do cliente!");
        }
        document.getElementById("upload-bg")?.addEventListener("change", e => { if(e.target.files[0]) { const file = e.target.files[0]; czkComprimirImagem(file, 1600, 1600, 0.82).then(base64 => { document.getElementById("bg-url").value = base64; bgConfig.url = base64; aplicarFundo(); document.getElementById("preview-bg-img").src = base64; czkAlert("Imagem carregada e comprimida. Salve para persistir."); }).catch(() => { const reader = new FileReader(); reader.onload = ev => { document.getElementById("bg-url").value = ev.target.result; bgConfig.url = ev.target.result; aplicarFundo(); document.getElementById("preview-bg-img").src = ev.target.result; czkAlert("Imagem carregada. Salve para persistir."); }; reader.readAsDataURL(file); }); } });
        function atualizarValores() { document.getElementById("opacity-value").innerText = document.getElementById("overlay-opacity").value; document.getElementById("brightness-value").innerText = document.getElementById("bg-brightness").value; const nEl = document.getElementById("bg-nitidez"); const nLabel = document.getElementById("nitidez-value"); if(nEl && nLabel) nLabel.innerText = nEl.value + "%"; }
        document.getElementById("overlay-opacity")?.addEventListener("input", atualizarValores); document.getElementById("bg-brightness")?.addEventListener("input", atualizarValores);
        document.getElementById("bg-nitidez")?.addEventListener("input", () => { atualizarValores(); bgConfig.nitidez = parseFloat(document.getElementById("bg-nitidez").value); aplicarFundo(); });

        // =========================================================================
        //  PROMOCIONAL: NOTIFICAÇÃO DE LOGIN
        // =========================================================================
        function getTextShadowCSS(nivel, corHex) {
            const rgb = hexToRgbTriplet(corHex || "#000000");
            const mapa = {
                nenhuma: "none",
                leve: `1px 1px 2px rgba(${rgb},0.35)`,
                media: `1px 1px 3px rgba(${rgb},0.55), 0 0 8px rgba(${rgb},0.25)`,
                forte: `2px 2px 4px rgba(${rgb},0.75), 0 0 14px rgba(${rgb},0.4)`,
                neon: `0 0 6px rgba(255,255,255,0.8), 0 0 16px rgba(${rgb},0.85), 0 0 28px rgba(${rgb},0.6)`
            };
            return mapa[nivel] || mapa.media;
        }

        function carregarPromoNotif() {
            const salvo = czkGet("czk_promo_notif");
            if(salvo && Object.keys(salvo).length) promoNotifConfig = { ...promoNotifConfig, ...salvo };
        }

        function inicializarAbaPromocional() {
            // Notificação
            document.getElementById("promo-ativa").checked = promoNotifConfig.ativa;
            document.getElementById("promo-emoji").value = promoNotifConfig.emoji;
            document.getElementById("promo-titulo").value = promoNotifConfig.titulo;
            document.getElementById("promo-mensagem").value = promoNotifConfig.mensagem;
            document.getElementById("promo-fonte").value = promoNotifConfig.fonte;
            document.getElementById("promo-cor-fonte").value = promoNotifConfig.corFonte;
            document.getElementById("promo-cor-fundo").value = promoNotifConfig.corFundo;
            document.getElementById("promo-sombra").value = promoNotifConfig.sombra;
            document.getElementById("promo-titulo-tamanho").value = promoNotifConfig.tituloTamanho || 18;
            document.getElementById("promo-mensagem-tamanho").value = promoNotifConfig.mensagemTamanho || 14;
            document.getElementById("promo-card-tamanho").value = promoNotifConfig.cardTamanho || 340;
            document.getElementById("promo-emoji-imagem-tamanho").value = promoNotifConfig.emojiImagemTamanho || 64;
            document.getElementById("promo-emoji-imagem-tamanho-valor").innerText = (promoNotifConfig.emojiImagemTamanho || 64) + "px";
            promoNotifImagemTemp = "";
            definirTipoEmojiPromo(promoNotifConfig.tipoEmoji || "emoji");
            const statusImgEl = document.getElementById("promo-emoji-imagem-status");
            if(statusImgEl) {
                statusImgEl.classList.remove("text-red-400");
                statusImgEl.innerText = promoNotifConfig.emojiImagem ? "✓ Já existe uma imagem salva." : "Nenhuma imagem enviada ainda.";
            }
            promoNotifVideoTemp = "";
            document.getElementById("promo-video-url").value = (promoNotifConfig.videoUrl || "").indexOf("data:") === 0 ? "" : (promoNotifConfig.videoUrl || "");
            const statusEl = document.getElementById("promo-video-status");
            if(statusEl) {
                statusEl.classList.remove("text-red-400");
                statusEl.innerText = promoNotifConfig.videoUrl ? "✓ Já existe um vídeo salvo." : "Nenhum vídeo enviado ainda.";
            }
            definirTipoNotifPromo(promoNotifConfig.tipoNotif || "cartao");
            atualizarPreviewVideoPromo();
            atualizarPreviewPromo();
            // Biscoito
            document.getElementById("biscoito-ativo").checked = biscoitoConfig.ativo;
            document.getElementById("biscoito-tamanho").value = biscoitoConfig.tamanho;
            document.getElementById("biscoito-frases").value = (biscoitoConfig.frases || []).join("\n");
            document.getElementById("biscoito-cupom").value = biscoitoConfig.cupomSorteio || "";
            atualizarPreviewBiscoitoTamanho();
        }

        function switchPromoSubTab(id) {
            document.querySelectorAll(".promo-sub-content").forEach(t => t.classList.add("hidden"));
            document.getElementById(id).classList.remove("hidden");
            document.querySelectorAll(".promo-sub-tab-btn").forEach(b => { b.classList.remove("ativo","bg-blue-900/40","text-blue-400"); b.classList.add("text-white/80"); });
            const btn = document.getElementById(id === 'sub-notificacao' ? 'btn-sub-notificacao' : 'btn-sub-biscoito');
            btn.classList.add("ativo","bg-blue-900/40","text-blue-400");
            btn.classList.remove("text-white/80");
        }

        // Alterna entre usar um emoji digitado ou uma imagem do aparelho como ícone da notificação
        function definirTipoEmojiPromo(tipo) {
            promoNotifTipoEmojiAtual = tipo === "imagem" ? "imagem" : "emoji";
            document.getElementById("promo-emoji-campo-emoji").classList.toggle("hidden", promoNotifTipoEmojiAtual !== "emoji");
            document.getElementById("promo-emoji-campo-imagem").classList.toggle("hidden", promoNotifTipoEmojiAtual !== "imagem");
            document.getElementById("btn-promo-tipo-emoji").classList.toggle("ativo-tipo", promoNotifTipoEmojiAtual === "emoji");
            document.getElementById("btn-promo-tipo-imagem").classList.toggle("ativo-tipo", promoNotifTipoEmojiAtual === "imagem");
            atualizarPreviewPromo();
        }

        // Lê a imagem escolhida no aparelho do lojista e ENVIA PRA NUVEM (Supabase Storage) —
        // guarda só o link público até o Salvar, em vez do arquivo inteiro em base64.
               async function carregarImagemPromoEmoji(event) {
            const file = event.target.files && event.target.files[0];
            const statusEl = document.getElementById("promo-emoji-imagem-status");
            if(!file) { if(statusEl) statusEl.innerText = "Nenhuma imagem enviada ainda."; return; }
            if(!file.type.startsWith('image/')) {
                alert("Esse campo só aceita imagens (jpg, png, etc.).");
                event.target.value = "";
                return;
            }
            if(statusEl) { statusEl.innerText = "⏳ Comprimindo imagem..."; statusEl.classList.remove("text-red-400"); }
            try {
                const base64 = await czkComprimirImagem(file, 400, 400, 0.85);
                promoNotifImagemTemp = base64;
                if(statusEl) { statusEl.innerText = "✓ Imagem comprimida e pronta. Clique em Salvar pra confirmar."; statusEl.classList.remove("text-red-400"); }
                atualizarPreviewPromo();
            } catch(erro) {
                console.error("[carregarImagemPromoEmoji]", erro);
                if(statusEl) { statusEl.innerText = "❌ Não foi possível processar essa imagem."; statusEl.classList.add("text-red-400"); }
            }
            }
        // Alterna entre notificação tipo "cartão" (texto/emoji) ou "vídeo" (tela cheia) na tela de login
        let promoNotifVideoTemp = ""; // guarda o vídeo recém-escolhido (base64) até o Salvar
        function definirTipoNotifPromo(tipo) {
            const tipoFinal = tipo === "video" ? "video" : "cartao";
            document.getElementById("bloco-notif-video").classList.toggle("hidden", tipoFinal !== "video");
            document.getElementById("bloco-notif-cartao").classList.toggle("hidden", tipoFinal === "video");
            document.getElementById("btn-tipo-notif-cartao").classList.toggle("ativo-tipo", tipoFinal === "cartao");
            document.getElementById("btn-tipo-notif-video").classList.toggle("ativo-tipo", tipoFinal === "video");
            promoNotifTipoNotifAtual = tipoFinal;
        }
        let promoNotifTipoNotifAtual = "cartao";

        // Lê o vídeo escolhido no aparelho do lojista e ENVIA PRA NUVEM (Supabase Storage) —
        // guarda só o link público até o Salvar, em vez do arquivo inteiro em base64 (que era
        // o motivo de vídeos grandes não sincronizarem pros clientes/outros aparelhos).
        async function carregarVideoPromoArquivo(event) {
            const file = event.target.files && event.target.files[0];
            const statusEl = document.getElementById("promo-video-status");
            if(!file) { if(statusEl) statusEl.innerText = "Nenhum vídeo enviado ainda."; return; }
            if(!file.type.startsWith('video/')) {
                alert("Esse campo só aceita vídeos. Pra usar uma foto, clique em \"Cartão (texto/emoji)\" acima e depois em \"🖼️ Imagem do aparelho\".");
                event.target.value = "";
                if(statusEl) statusEl.innerText = "Nenhum vídeo enviado ainda.";
                return;
            }
            // Agora o vídeo vai direto pro Storage (não vira mais um texto base64 gigante dentro
            // da configuração), então o limite pode ser bem mais folgado — 100MB cobre qualquer
            // vídeo promocional razoável e ainda evita anexo enorme por engano.
            const tamanhoMB = file.size / (1024 * 1024);
            if(tamanhoMB > 100) {
                if(statusEl) { statusEl.innerText = "❌ Vídeo muito grande (" + tamanhoMB.toFixed(1) + " MB)."; statusEl.classList.add("text-red-400"); }
                alert("Esse vídeo tem " + tamanhoMB.toFixed(1) + " MB — tente um vídeo mais curto/leve (até 100 MB), ou cole o link de um vídeo já hospedado.");
                event.target.value = "";
                return;
            }
            if(statusEl) { statusEl.innerText = "⏳ Enviando vídeo (" + tamanhoMB.toFixed(1) + " MB) pra nuvem... aguarde, pode levar alguns segundos." ; statusEl.classList.remove("text-red-400"); }
            try {
                const urlPublica = await czkUploadArquivoStorage(file, "promo-video");
                promoNotifVideoTemp = urlPublica;
                document.getElementById("promo-video-url").value = "";
                if(statusEl) { statusEl.innerText = "✓ " + file.name + " (" + tamanhoMB.toFixed(1) + " MB) enviado pra nuvem. Clique em \"Salvar Notificação\" pra confirmar."; statusEl.classList.remove("text-red-400"); }
                atualizarPreviewVideoPromo();
            } catch(erroUpload) {
                console.error("[carregarVideoPromoArquivo] erro no upload:", erroUpload);
                if(statusEl) { statusEl.innerText = "❌ Não foi possível enviar esse vídeo pra nuvem. Tente novamente ou use o link hospedado."; statusEl.classList.add("text-red-400"); }
                alert("Não foi possível enviar esse vídeo pra nuvem. Verifique sua internet e tente de novo, ou cole o link de um vídeo já hospedado. (Se o erro persistir, confirme que o bucket \"czk-midia\" existe e está marcado como Público no Supabase.)");
                event.target.value = "";
            }
        }

        // Usa o link de vídeo colado pelo lojista (em vez de um arquivo enviado do aparelho)
        function atualizarUrlVideoPromo() {
            const url = document.getElementById("promo-video-url").value.trim();
            const statusEl = document.getElementById("promo-video-status");
            if(url) {
                promoNotifVideoTemp = url;
                document.getElementById("promo-video-upload").value = "";
                if(statusEl) { statusEl.innerText = "✓ Usando link colado."; statusEl.classList.remove("text-red-400"); }
            } else if(statusEl && !promoNotifVideoTemp) {
                statusEl.innerText = "Nenhum vídeo enviado ainda.";
            }
            atualizarPreviewVideoPromo();
        }

        function atualizarPreviewVideoPromo() {
            const videoAtual = promoNotifVideoTemp || promoNotifConfig.videoUrl;
            const wrap = document.getElementById("promo-video-preview-wrap");
            const player = document.getElementById("promo-video-preview");
            if(videoAtual) {
                wrap.classList.remove("hidden");
                if(player.src !== videoAtual) player.src = videoAtual;
            } else {
                wrap.classList.add("hidden");
                player.removeAttribute("src");
            }
        }

        function atualizarPreviewPromo() {
            const emoji = document.getElementById("promo-emoji").value.trim() || "🎉";
            const titulo = document.getElementById("promo-titulo").value.trim() || "Promoção Imperdível!";
            const mensagem = document.getElementById("promo-mensagem").value.trim() || "Aproveite nossas ofertas especiais hoje!";
            const fonte = document.getElementById("promo-fonte").value;
            const corFonte = document.getElementById("promo-cor-fonte").value;
            const corFundo = document.getElementById("promo-cor-fundo").value;
            const sombra = document.getElementById("promo-sombra").value;
            const tituloTamanho = parseInt(document.getElementById("promo-titulo-tamanho").value) || 18;
            const mensagemTamanho = parseInt(document.getElementById("promo-mensagem-tamanho").value) || 14;
            const cardTamanho = parseInt(document.getElementById("promo-card-tamanho").value) || 340;
            const imagemTamanho = Math.min(200, Math.max(20, parseInt(document.getElementById("promo-emoji-imagem-tamanho").value) || 64));

            document.getElementById("promo-cor-fonte-hex").innerText = corFonte;
            document.getElementById("promo-cor-fundo-hex").innerText = corFundo;
            document.getElementById("promo-titulo-tamanho-valor").innerText = tituloTamanho + "px";
            document.getElementById("promo-mensagem-tamanho-valor").innerText = mensagemTamanho + "px";
            document.getElementById("promo-card-tamanho-valor").innerText = cardTamanho + "px de largura";
            document.getElementById("promo-emoji-imagem-tamanho-valor").innerText = imagemTamanho + "px";

            const card = document.getElementById("promo-preview-card");
            card.style.background = corFundo;
            card.style.fontFamily = `'${fonte}', sans-serif`;
            card.style.maxWidth = cardTamanho + "px";
            const tituloEl = document.getElementById("promo-preview-titulo");
            const textoEl = document.getElementById("promo-preview-texto");
            const emojiEl = document.getElementById("promo-preview-emoji");
            const imagemAtual = promoNotifImagemTemp || promoNotifConfig.emojiImagem;
            if(promoNotifTipoEmojiAtual === "imagem" && imagemAtual) {
                emojiEl.innerHTML = `<img src="${imagemAtual}" class="promo-emoji-img" alt="Ícone" style="width:${imagemTamanho}px;height:${imagemTamanho}px;">`;
            } else {
                emojiEl.innerHTML = "";
                emojiEl.innerText = emoji;
            }
            tituloEl.innerText = titulo;
            textoEl.innerText = mensagem;
            tituloEl.style.color = corFonte;
            textoEl.style.color = corFonte;
            tituloEl.style.fontSize = tituloTamanho + "px";
            textoEl.style.fontSize = mensagemTamanho + "px";
            const sombraCss = getTextShadowCSS(sombra, sombra === 'neon' ? corFundo : "#000000");
            tituloEl.style.textShadow = sombraCss;
            textoEl.style.textShadow = sombra === 'neon' ? sombraCss : 'none';
        }

        async function salvarPromoNotif() {
            // DIAGNÓSTICO: try/catch com aviso nativo garantido — se algo quebrar no meio do
            // caminho (ex: vídeo grande demais, campo inesperado), agora SEMPRE aparece um
            // aviso com o motivo, em vez de falhar em silêncio.
            try {
                // AUTO-RECUPERAÇÃO: se promoNotifConfig foi corrompido (virou undefined/null
                // por algum evento remoto malformado), reconstrói com os valores padrão antes
                // de continuar, em vez de travar.
                if(!promoNotifConfig || typeof promoNotifConfig !== "object") {
                    console.warn("[salvarPromoNotif] promoNotifConfig estava corrompido, restaurando padrão.");
                    promoNotifConfig = { ...PROMO_NOTIF_CONFIG_PADRAO };
                }
                promoNotifConfig.ativa = document.getElementById("promo-ativa").checked;
                promoNotifConfig.tipoNotif = promoNotifTipoNotifAtual || "cartao";
                if(promoNotifVideoTemp) promoNotifConfig.videoUrl = promoNotifVideoTemp;
                if(promoNotifConfig.tipoNotif === "video" && !promoNotifConfig.videoUrl) {
                    alert("Envie um vídeo do aparelho ou cole o link de um vídeo antes de salvar, ou selecione a opção Cartão.");
                    return;
                }
                promoNotifConfig.emoji = document.getElementById("promo-emoji").value.trim() || "🎉";
                promoNotifConfig.tipoEmoji = promoNotifTipoEmojiAtual || "emoji";
                if(promoNotifImagemTemp) promoNotifConfig.emojiImagem = promoNotifImagemTemp;
                if(promoNotifConfig.tipoNotif === "cartao" && promoNotifConfig.tipoEmoji === "imagem" && !promoNotifConfig.emojiImagem) {
                    alert("Escolha uma imagem do aparelho antes de salvar, ou selecione a opção Emoji.");
                    return;
                }
                promoNotifConfig.titulo = document.getElementById("promo-titulo").value.trim() || "Promoção Imperdível!";
                promoNotifConfig.mensagem = document.getElementById("promo-mensagem").value.trim() || "Aproveite nossas ofertas especiais hoje!";
                promoNotifConfig.fonte = document.getElementById("promo-fonte").value;
                promoNotifConfig.corFonte = document.getElementById("promo-cor-fonte").value;
                promoNotifConfig.corFundo = document.getElementById("promo-cor-fundo").value;
                promoNotifConfig.sombra = document.getElementById("promo-sombra").value;
                promoNotifConfig.tituloTamanho = parseInt(document.getElementById("promo-titulo-tamanho").value) || 18;
                promoNotifConfig.mensagemTamanho = parseInt(document.getElementById("promo-mensagem-tamanho").value) || 14;
                promoNotifConfig.cardTamanho = parseInt(document.getElementById("promo-card-tamanho").value) || 340;
                promoNotifConfig.emojiImagemTamanho = Math.min(200, Math.max(20, parseInt(document.getElementById("promo-emoji-imagem-tamanho").value) || 64));
                const tamanhoVideoKB = promoNotifConfig.videoUrl && promoNotifConfig.videoUrl.indexOf("data:") === 0
                    ? Math.round(promoNotifConfig.videoUrl.length / 1024) : 0;
                // CORREÇÃO: antes disso aqui era "czkSave(...)" sem esperar a resposta da nuvem —
                // a mensagem de "salvo" aparecia na hora, MESMO que o envio pro Supabase falhasse
                // (ex: vídeo grande demais) em segundo plano, sem avisar ninguém. Agora a função
                // espera a confirmação de verdade antes de dizer que salvou, e avisa claramente
                // quando só ficou salvo neste aparelho, sem ir pra nuvem.
                const btnSalvar = document.querySelector('[onclick="salvarPromoNotif()"]');
                let textoOriginalBtn = null;
                if(btnSalvar) { textoOriginalBtn = btnSalvar.innerHTML; btnSalvar.disabled = true; btnSalvar.innerHTML = '<i class="ph ph-spinner czk-ic-spin"></i> Enviando para a nuvem...'; }
                try {
                    await czkSave("czk_promo_notif", promoNotifConfig);
                    if(tamanhoVideoKB > 4000) {
                        czkAlert("Notificação salva e enviada pra nuvem! Atenção: o vídeo tem ~" + tamanhoVideoKB + " KB — se algum cliente ou aparelho não estiver recebendo, prefira colar o link de um vídeo já hospedado (mais leve e confiável) em vez de enviar o arquivo direto.");
                    } else {
                        czkAlert("Notificação promocional salva e enviada pra nuvem! Ela aparecerá para os clientes ao abrir o app.");
                    }
                } catch(erroNuvem) {
                    console.error("[salvarPromoNotif] falha ao enviar pra nuvem:", erroNuvem);
                    const dica = tamanhoVideoKB > 4000 ? ` O vídeo enviado (~${tamanhoVideoKB} KB) provavelmente é grande demais para a nuvem. Use a opção "colar o link de um vídeo hospedado" em vez de enviar o arquivo direto.` : " Verifique sua internet e tente salvar de novo.";
                    alert("⚠️ NÃO foi possível enviar pra nuvem — a notificação ficou salva só NESTE aparelho, os clientes e outros dispositivos ainda não vão ver essa mudança." + dica);
                } finally {
                    if(btnSalvar) { btnSalvar.disabled = false; btnSalvar.innerHTML = textoOriginalBtn; }
                }
            } catch(e) {
                console.error("[salvarPromoNotif] erro:", e);
                alert("Não foi possível salvar a notificação. Erro: " + (e && e.message ? e.message : e));
            }
        }

        // ==================== SISTEMA DE SINCRONIZAÇÃO DE PROMOÇÕES (OTIMIZADO) ====================
        // Versão otimizada: reduz requisições e operações DOM caras
        (function czkSistemaAtualizacaoPromocoes() {
            const STORAGE_KEY_VERSAO = 'czk-promo-versao-local';
            const INTERVALO_VERIFICACAO = 300000; // 5 minutos (ao invés de 2)
            let ultimaVersaoChecada = null;
            let verificacaoEmProgresso = false;

            console.log('✅ Sistema de sincronização de promoções iniciado (OTIMIZADO)');

            // 1. OBTER VERSÃO ATUAL DO BANCO (com cache local)
            async function obterVersaoServidor() {
                // Evitar requisição simultânea se já está buscando
                if (verificacaoEmProgresso) return null;
                
                verificacaoEmProgresso = true;
                try {
                    const { data, error } = await czkSupabase
                        .from('czk_promo_versao')
                        .select('versao')
                        .order('id', { ascending: false })
                        .limit(1);

                    if (error || !data || data.length === 0) return null;

                    return data[0].versao;
                } catch (erro) {
                    console.error('[Promo Sync] Erro:', erro);
                    return null;
                } finally {
                    verificacaoEmProgresso = false;
                }
            }

            // 2. VERSÃO OTIMIZADA: usar localStorage como cache entre abas
            async function verificarAtualizacoes() {
                const versaoLocal = localStorage.getItem(STORAGE_KEY_VERSAO);
                const versaoServidor = await obterVersaoServidor();

                if (!versaoServidor) return; // Sem internet ou erro

                // Se versão mudou, recarregar (mais eficiente que atualizar URL por URL)
                if (versaoServidor !== versaoLocal) {
                    console.log(`🔄 Nova versão: ${versaoLocal} → ${versaoServidor}`);
                    localStorage.setItem(STORAGE_KEY_VERSAO, versaoServidor);
                    
                    // Limpar cache de forma não-bloqueante
                    if ('caches' in window) {
                        caches.keys().then(names => 
                            Promise.all(names.map(name => caches.delete(name)))
                        ).catch(e => console.warn('[Promo Sync] Erro cache:', e));
                    }
                    
                    // Recarregar após 500ms
                    setTimeout(() => window.location.reload(), 500);
                }
            }

            // 3. INICIALIZAR (SEM fazer verificação inicial - apenas periódica)
            function inicializar() {
                // Primeira verificação após 30 segundos (deixa página carregar antes)
                setTimeout(() => {
                    verificarAtualizacoes();
                    // Depois verifica periodicamente a cada 5 minutos
                    setInterval(verificarAtualizacoes, INTERVALO_VERIFICACAO);
                }, 30000);
            }

            // Executar quando página carregar
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', inicializar);
            } else {
                inicializar();
            }

            // Expor funções para debug
            window.czkPromoSync = {
                verificar: verificarAtualizacoes,
                obterVersao: obterVersaoServidor
            };
        })();
        // ==================== FIM DO SISTEMA DE SINCRONIZAÇÃO ====================

        function aplicarEstiloNotifNaTela() {
            const card = document.getElementById("promo-card");
            if(!card) return;
            card.style.background = promoNotifConfig.corFundo;
            card.style.fontFamily = `'${promoNotifConfig.fonte}', sans-serif`;
            card.style.maxWidth = (promoNotifConfig.cardTamanho || 340) + "px";
            const emojiEl = document.getElementById("promo-emoji-display");
            if(promoNotifConfig.tipoEmoji === "imagem" && promoNotifConfig.emojiImagem) {
                const tam = Math.min(200, Math.max(20, promoNotifConfig.emojiImagemTamanho || 64));
                emojiEl.innerHTML = `<img src="${promoNotifConfig.emojiImagem}" class="promo-emoji-img" alt="Ícone" style="width:${tam}px;height:${tam}px;">`;
            } else {
                emojiEl.innerHTML = "";
                emojiEl.innerText = promoNotifConfig.emoji;
            }
            document.getElementById("promo-titulo-display").innerText = promoNotifConfig.titulo;
            document.getElementById("promo-texto-display").innerText = promoNotifConfig.mensagem;
            const tituloEl = document.getElementById("promo-titulo-display");
            const textoEl = document.getElementById("promo-texto-display");
            tituloEl.style.color = promoNotifConfig.corFonte;
            textoEl.style.color = promoNotifConfig.corFonte;
            tituloEl.style.fontSize = (promoNotifConfig.tituloTamanho || 18) + "px";
            textoEl.style.fontSize = (promoNotifConfig.mensagemTamanho || 14) + "px";
            const sombraCss = getTextShadowCSS(promoNotifConfig.sombra, promoNotifConfig.sombra === 'neon' ? promoNotifConfig.corFundo : "#000000");
            tituloEl.style.textShadow = sombraCss;
            textoEl.style.textShadow = promoNotifConfig.sombra === 'neon' ? sombraCss : 'none';
        }

        function exibirNotificacaoPromo() {
            if(!promoNotifConfig.ativa) return;
            if(promoNotifConfig.tipoNotif === "video" && promoNotifConfig.videoUrl) {
                exibirVideoPromo();
                return;
            }
            aplicarEstiloNotifNaTela();
            const modal = document.getElementById("modal-notificacao-promo");
            modal.classList.remove("hidden");
            modal.classList.add("flex");
        }

        function fecharNotificacaoPromo() {
            const modal = document.getElementById("modal-notificacao-promo");
            modal.classList.add("hidden");
            modal.classList.remove("flex");
        }

        // Exibe o vídeo promocional em tela cheia, na vertical, por cima da tela de login — com som
        // ligado (não mudo) sempre que o navegador permitir autoplay com áudio. Some ao tocar em
        // "Pular", ou sozinho quando o vídeo termina.
        function exibirVideoPromo() {
            const modal = document.getElementById("modal-video-promo");
            const player = document.getElementById("video-promo-player");
            const btnSom = document.getElementById("btn-som-video-promo");
            btnSom.classList.add("hidden");
            player.src = promoNotifConfig.videoUrl;
            player.muted = false;
            player.volume = 1;
            player.currentTime = 0;
            player.onended = pularVideoPromo;
            modal.classList.remove("hidden");
            modal.classList.add("flex");
            const tentativa = player.play();
            if(tentativa && tentativa.catch) {
                tentativa.catch(() => {
                    // Alguns navegadores bloqueiam autoplay com áudio: toca mudo e oferece um
                    // botão para o cliente ativar o som manualmente.
                    player.muted = true;
                    player.play().catch(() => {});
                    btnSom.classList.remove("hidden");
                });
            }
        }

        // Botão "Ativar som", exibido apenas se o navegador bloqueou o autoplay com áudio
        function alternarSomVideoPromo() {
            const player = document.getElementById("video-promo-player");
            player.muted = false;
            player.play().catch(() => {});
            document.getElementById("btn-som-video-promo").classList.add("hidden");
        }

        // Botão "Pular" no canto inferior direito do vídeo — fecha o vídeo e segue para o login
        function pularVideoPromo() {
            const modal = document.getElementById("modal-video-promo");
            const player = document.getElementById("video-promo-player");
            player.pause();
            player.removeAttribute("src");
            player.load();
            modal.classList.add("hidden");
            modal.classList.remove("flex");
        }

        function testarNotificacaoPromo() {
            try {
                salvarPromoNotif();
                if(!document.getElementById("promo-ativa").checked) {
                    alert('A notificação está desativada (caixa "Exibir notificação promocional" desmarcada), então ela não vai aparecer. Marque a caixa e toque em Salvar antes de testar.');
                    return;
                }
                exibirNotificacaoPromo();
            } catch(e) {
                console.error("[testarNotificacaoPromo] erro:", e);
                alert("Não foi possível testar a notificação. Erro: " + (e && e.message ? e.message : e));
            }
        }

        // =========================================================================
        //  PROMOCIONAL: BISCOITO DA SORTE
        // =========================================================================
        function carregarBiscoito() {
            const salvo = czkGet("czk_biscoito");
            if(salvo && Object.keys(salvo).length) {
                biscoitoConfig = { ...biscoitoConfig, ...salvo };
                if(!Array.isArray(biscoitoConfig.frases) || biscoitoConfig.frases.length === 0) {
                    biscoitoConfig.frases = FRASES_SORTE_PADRAO.slice();
                }
            }
        }

        function restaurarFrasesPadrao() {
            document.getElementById("biscoito-frases").value = FRASES_SORTE_PADRAO.join("\n");
        }

        function atualizarPreviewBiscoitoTamanho() {
            const tamanho = parseInt(document.getElementById("biscoito-tamanho").value) || 100;
            document.getElementById("biscoito-tamanho-valor").innerText = `${tamanho}px (${tamanho}x${tamanho})`;
            const preview = document.getElementById("biscoito-preview-emoji");
            if(preview) { preview.style.width = tamanho + "px"; preview.style.height = tamanho + "px"; }
        }

        function salvarBiscoitoConfig() {
            biscoitoConfig.ativo = document.getElementById("biscoito-ativo").checked;
            biscoitoConfig.tamanho = parseInt(document.getElementById("biscoito-tamanho").value) || 100;
            const linhas = document.getElementById("biscoito-frases").value.split("\n").map(l => l.trim()).filter(Boolean);
            biscoitoConfig.frases = linhas.length ? linhas : FRASES_SORTE_PADRAO.slice();
            biscoitoConfig.cupomSorteio = document.getElementById("biscoito-cupom").value.trim().toUpperCase();
            czkSave("czk_biscoito", biscoitoConfig);
            aplicarTamanhoBiscoitoCliente();
            czkAlert("Biscoito da Sorte salvo!");
        }

        function aplicarTamanhoBiscoitoCliente() {
            const emojiEl = document.getElementById("biscoito-emoji");
            if(emojiEl) { const t = (biscoitoConfig.tamanho || 100) + "px"; emojiEl.style.width = t; emojiEl.style.height = t; }
            const container = document.getElementById("biscoito-emoji-container");
            if(container) { const t = (biscoitoConfig.tamanho || 100) + "px"; container.style.width = t; container.style.height = t; }
        }

        // Chamado sempre que o cliente entra na área do app (após login ou cadastro)
        function iniciarBiscoitoCliente() {
            const wrapper = document.getElementById("biscoito-widget-wrapper");
            if(!wrapper) return;
            if(!biscoitoConfig.ativo || biscoitoJaExibidoNestaSessao) { wrapper.classList.add("hidden"); return; }
            document.getElementById("biscoito-legenda-caixa").classList.remove("hidden");
            document.getElementById("biscoito-conteudo-aberto").classList.add("hidden");
            document.getElementById("biscoito-conteudo-aberto").classList.remove("biscoito-papel-anim");
            document.getElementById("biscoito-frase-resultado").classList.remove("biscoito-papel-anim");
            document.getElementById("biscoito-emoji").classList.remove("quebrando");
            document.getElementById("biscoito-emoji").style.opacity = "1";
            document.getElementById("biscoito-close-x-fechado").classList.remove("hidden");
            document.getElementById("biscoito-close-x-aberto").classList.add("hidden");
            const esqReset = document.getElementById("biscoito-emoji-esq"), dirReset = document.getElementById("biscoito-emoji-dir");
            if(esqReset) esqReset.classList.add("hidden");
            if(dirReset) dirReset.classList.add("hidden");
            // volta pra posição inicial (centralizado no meio da tela) toda vez que aparece
            wrapper.style.left = "50%";
            wrapper.style.top = "50%";
            wrapper.style.right = "auto";
            wrapper.style.bottom = "auto";
            wrapper.style.transform = "translate(-50%, -50%)";
            aplicarTamanhoBiscoitoCliente();
            wrapper.style.display = "";
            wrapper.classList.remove("hidden");
            biscoitoJaExibidoNestaSessao = true;
            tornarBiscoitoArrastavel();
        }

        // Deixa o biscoito "solto" na tela: o cliente pode arrastar e mover pra qualquer lugar,
        // em vez de ficar preso num ponto fixo. Funciona com mouse e com toque (celular).
        let biscoitoArrastando = false;
        let biscoitoMoveuDeVerdade = false; // true só quando o arraste passou de um limiar mínimo

        function tornarBiscoitoArrastavel() {
            const wrapper = document.getElementById("biscoito-widget-wrapper");
            const caixa = document.getElementById("biscoito-caixa");
            if(!wrapper || !caixa || wrapper.dataset.arrastavelIniciado) return;
            wrapper.dataset.arrastavelIniciado = "1";

            let offsetX = 0, offsetY = 0, inicioX = 0, inicioY = 0;
            const LIMIAR_ARRASTE = 6; // px — abaixo disso, conta como clique, não arraste

            // No computador, o #app-shell vira a "moldura" do app (contain:layout no CSS), e isso
            // faz qualquer elemento com position:fixed dentro dele passar a se posicionar em relação
            // a essa moldura, e não mais à janela inteira do navegador. Só que getBoundingClientRect()
            // sempre devolve a posição em relação à janela inteira, então, sem esse ajuste, o clique
            // convertia esse valor "da janela toda" direto pra dentro do sistema "da moldura" — daí o
            // biscoito pular de lugar a cada clique no computador (o mesmo código funciona certinho no
            // celular/tablet porque lá não existe essa moldura, e os dois sistemas de coordenadas coincidem).
            const getContainerRect = () => {
                const emModoMoldura = window.matchMedia("(min-width: 992px)").matches;
                if(emModoMoldura) {
                    const appShell = document.getElementById("app-shell");
                    if(appShell) return appShell.getBoundingClientRect();
                }
                return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
            };

            let containerRect = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

            const iniciarArraste = (clientX, clientY, alvo) => {
                // Sempre reseta a cada novo toque/clique, pra nunca deixar estado "preso"
                // de uma interação anterior atrapalhando a próxima (isso causava o bug do X
                // não fechar depois de qualquer arraste).
                biscoitoMoveuDeVerdade = false;
                inicioX = clientX; inicioY = clientY;
                if(alvo.closest(".biscoito-close-x")) return; // o X nunca inicia arraste
                biscoitoArrastando = true;
                containerRect = getContainerRect(); // captura a "moldura" válida pra este arraste inteiro
                const rect = wrapper.getBoundingClientRect();
                offsetX = clientX - rect.left;
                offsetY = clientY - rect.top;
                // IMPORTANTE: não mexe em left/top/transform aqui. Isso só acontece dentro de
                // moverPara, quando o arraste é de fato confirmado (passou do LIMIAR_ARRASTE).
                // Antes, essa troca acontecia em todo clique (mesmo os que não viravam arraste),
                // e isso fazia o biscoito perder o "left:50%+transform" que o mantém centralizado
                // — daí a mensagem da sorte aparecer fora do lugar depois de um clique simples.
            };

            const moverPara = (clientX, clientY) => {
                if(!biscoitoArrastando) return;
                if(!biscoitoMoveuDeVerdade) {
                    const dist = Math.hypot(clientX - inicioX, clientY - inicioY);
                    if(dist <= LIMIAR_ARRASTE) return; // ainda é só um clique — não mexe em nada
                    biscoitoMoveuDeVerdade = true;
                    // Só agora que o arraste foi confirmado de verdade: troca a centralização
                    // automática (left:50% + transform) por coordenadas fixas em pixel.
                    const rect = wrapper.getBoundingClientRect();
                    wrapper.style.left = (rect.left - containerRect.left) + "px";
                    wrapper.style.top = (rect.top - containerRect.top) + "px";
                    wrapper.style.transform = "none";
                    wrapper.classList.add("arrastando");
                }
                let novoX = (clientX - containerRect.left) - offsetX;
                let novoY = (clientY - containerRect.top) - offsetY;
                const maxX = Math.max(containerRect.width - wrapper.offsetWidth, 0);
                const maxY = Math.max(containerRect.height - wrapper.offsetHeight, 0);
                novoX = Math.min(Math.max(novoX, 0), maxX);
                novoY = Math.min(Math.max(novoY, 0), maxY);
                wrapper.style.left = novoX + "px";
                wrapper.style.top = novoY + "px";
            };

            const finalizarArraste = () => { biscoitoArrastando = false; wrapper.classList.remove("arrastando"); };

            wrapper.addEventListener("mousedown", e => iniciarArraste(e.clientX, e.clientY, e.target));
            document.addEventListener("mousemove", e => moverPara(e.clientX, e.clientY));
            document.addEventListener("mouseup", finalizarArraste);

            wrapper.addEventListener("touchstart", e => { const t = e.touches[0]; iniciarArraste(t.clientX, t.clientY, e.target); }, { passive: true });
            document.addEventListener("touchmove", e => { if(biscoitoArrastando) { const t = e.touches[0]; moverPara(t.clientX, t.clientY); } }, { passive: true });
            document.addEventListener("touchend", finalizarArraste);
        }

        // Confirma antes de fechar, caso o cliente ainda não tenha aberto o biscoito —
        // pra não perder sem querer a chance de ver a sua sorte.
        function fecharBiscoitoWidget() {
            // Se a pessoa estava arrastando o biscoito, esse clique no X é só o "soltar"
            // do arraste, não uma intenção real de fechar — ignora e consome a flag.
            if(biscoitoMoveuDeVerdade) { biscoitoMoveuDeVerdade = false; return; }
            // Se o widget já está escondido (o cliente já fechou antes, ou ele nem chegou
            // a ser exibido), não há nada pra confirmar — evita o aviso "você ainda não
            // abriu o biscoito" reaparecer indevidamente (ex: quando outro login da mesma
            // casa faz logout depois que o cliente anterior já tinha fechado o biscoito).
            const wrapperAtual = document.getElementById("biscoito-widget-wrapper");
            if(!wrapperAtual || wrapperAtual.classList.contains("hidden")) { ocultarBiscoitoWidgetDeVez(); return; }
            const aindaNaoAbriu = !document.getElementById("biscoito-conteudo-aberto").classList.contains("hidden") ? false : true;
            if(aindaNaoAbriu) {
                czkConfirm("Você ainda não abriu o seu biscoito da sorte! 🥠\n\nTem certeza que quer fechar sem ver a sua sorte?", () => {
                    ocultarBiscoitoWidgetDeVez();
                }, null, "Fechar");
                return;
            }
            ocultarBiscoitoWidgetDeVez();
        }

        // Fecha o biscoito quando ele já está aberto (mostrando o resultado da sorte),
        // deixando o cliente seguir com o pedido normalmente.
        function fecharBiscoitoAberto(event) {
            if(event) event.stopPropagation();
            ocultarBiscoitoWidgetDeVez();
        }

        // Garante que o widget do biscoito realmente some da tela, independente
        // do estado (fechado ou aberto) em que ele estava.
        function ocultarBiscoitoWidgetDeVez() {
            const wrapper = document.getElementById("biscoito-widget-wrapper");
            if(!wrapper) return;
            wrapper.classList.add("hidden");
            wrapper.style.display = "none";
        }

        // Gera um pequeno "estalo" sonoro (Web Audio API) simulando o biscoito quebrando
        function czkTocarSomBiscoito() {
            try {
                if(!czkAudioCtx) czkAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
                if(czkAudioCtx.state === 'suspended') czkAudioCtx.resume();
                const agora = czkAudioCtx.currentTime;

                // Ruído curto (estalo/crack)
                const bufferSize = czkAudioCtx.sampleRate * 0.18;
                const buffer = czkAudioCtx.createBuffer(1, bufferSize, czkAudioCtx.sampleRate);
                const data = buffer.getChannelData(0);
                for(let i = 0; i < bufferSize; i++) { data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 3); }
                const noise = czkAudioCtx.createBufferSource();
                noise.buffer = buffer;
                const noiseFilter = czkAudioCtx.createBiquadFilter();
                noiseFilter.type = "bandpass";
                noiseFilter.frequency.value = 1800;
                const noiseGain = czkAudioCtx.createGain();
                noiseGain.gain.setValueAtTime(0.5, agora);
                noiseGain.gain.exponentialRampToValueAtTime(0.001, agora + 0.18);
                noise.connect(noiseFilter).connect(noiseGain).connect(czkAudioCtx.destination);
                noise.start(agora);
                noise.stop(agora + 0.18);

                // Dois "clicks" secos simulando a quebra
                [0, 0.08].forEach(delay => {
                    const osc = czkAudioCtx.createOscillator();
                    const gain = czkAudioCtx.createGain();
                    osc.type = "square";
                    osc.frequency.value = 220;
                    const inicio = agora + delay;
                    gain.gain.setValueAtTime(0.25, inicio);
                    gain.gain.exponentialRampToValueAtTime(0.001, inicio + 0.05);
                    osc.connect(gain).connect(czkAudioCtx.destination);
                    osc.start(inicio);
                    osc.stop(inicio + 0.06);
                });
            } catch(e) { console.warn('[Som] não foi possível tocar o som do biscoito', e); }
        }

        // Cria umas migalhinhas que se espalham e caem no instante em que o biscoito estoura ao meio.
        function criarMigalhasBiscoito() {
            const container = document.getElementById("biscoito-emoji-container");
            if(!container) return;
            const cores = ['#8a5a2b', '#a9713a', '#6b4620', '#c98f4e'];
            const qtd = 10;
            for(let i = 0; i < qtd; i++) {
                const m = document.createElement('div');
                m.className = 'biscoito-migalha';
                // Espalha as migalhas em leque para os lados e para baixo, com distâncias variadas.
                const angulo = (Math.random() * Math.PI * 0.9) + Math.PI * 0.05; // 0 a ~180°, tendendo pra baixo
                const dist = 28 + Math.random() * 50;
                const mx = Math.cos(angulo) * dist * (Math.random() < 0.5 ? -1 : 1);
                const my = Math.abs(Math.sin(angulo)) * dist * 0.6 + 30 + Math.random() * 35;
                m.style.setProperty('--mx', mx.toFixed(1) + 'px');
                m.style.setProperty('--my', my.toFixed(1) + 'px');
                m.style.width = m.style.height = (3 + Math.random() * 4).toFixed(1) + 'px';
                m.style.background = cores[Math.floor(Math.random() * cores.length)];
                m.style.animationDelay = (Math.random() * 0.06).toFixed(2) + 's';
                container.appendChild(m);
                setTimeout(() => m.remove(), 900);
            }
        }

        function abrirBiscoito() {
            // Se a pessoa estava arrastando de verdade, esse clique é só o "soltar", não uma
            // intenção de abrir — ignora e consome a flag.
            if(biscoitoMoveuDeVerdade) { biscoitoMoveuDeVerdade = false; return; }
            const emojiEl = document.getElementById("biscoito-emoji");
            if(emojiEl.classList.contains("quebrando")) return; // evita clique duplo
            czkTocarSomBiscoito();
            emojiEl.classList.add("quebrando");

            setTimeout(() => {
                // O biscoito inteiro some e no lugar aparecem as duas metades, voando pros lados
                // com força (efeito de "estouro"), como se ele tivesse acabado de explodir ao meio.
                emojiEl.style.opacity = "0";
                const esq = document.getElementById("biscoito-emoji-esq");
                const dir = document.getElementById("biscoito-emoji-dir");
                if(esq && dir) {
                    esq.src = emojiEl.src;
                    dir.src = emojiEl.src;
                    esq.classList.remove("hidden");
                    dir.classList.remove("hidden");
                }
                criarMigalhasBiscoito();
                document.getElementById("biscoito-legenda-caixa").classList.add("hidden");

                const frases = (biscoitoConfig.frases && biscoitoConfig.frases.length) ? biscoitoConfig.frases : FRASES_SORTE_PADRAO;
                const frase = frases[Math.floor(Math.random() * frases.length)];
                document.getElementById("biscoito-frase-resultado").innerHTML = `🥠 "${frase}"`;

                const cupomEl = document.getElementById("biscoito-cupom-resultado");
                if(biscoitoConfig.cupomSorteio) {
                    cupomEl.innerHTML = `<i class="ph ph-gift mr-1"></i> Cupom da sorte: ${biscoitoConfig.cupomSorteio}`;
                    cupomEl.classList.remove("hidden");
                } else {
                    cupomEl.classList.add("hidden");
                }

                // Um instante depois das metades voarem, o rolinho de papel com a sorte sai de
                // dentro do biscoito e se desenrola, revelando a mensagem sorteada.
                setTimeout(() => {
                    const aberto = document.getElementById("biscoito-conteudo-aberto");
                    const papel = document.getElementById("biscoito-frase-resultado");
                    aberto.classList.remove("hidden");
                    papel.classList.remove("biscoito-papel-anim");
                    void papel.offsetWidth; // força reflow para reiniciar a animação toda vez
                    papel.classList.add("biscoito-papel-anim");
                    // O X de fechar passa a ficar grudado no canto superior direito do papel,
                    // junto da mensagem, em vez de ficar lá em cima onde estava o biscoito.
                    document.getElementById("biscoito-close-x-fechado").classList.add("hidden");
                    document.getElementById("biscoito-close-x-aberto").classList.remove("hidden");
                }, 220);
            }, 500);
        }

        // =========================================================================
        //  ADMIN: ENTREGADORES CRUD
        // =========================================================================
        function carregarEntregadores() { const salvas = czkGet("czk_entregadores"); if(salvas && salvas.length) entregadores = salvas; else { entregadores = [{ login:"entregador1", senha:"123456", whatsapp:"" },{ login:"entregador2", senha:"123456", whatsapp:"" },{ login:"entregador3", senha:"123456", whatsapp:"" }]; czkSave("czk_entregadores", entregadores); } renderizarEntregadoresAdmin(); }
        function renderizarEntregadoresAdmin() { const container = document.getElementById("lista-entregadores-admin"); if(!container) return; container.innerHTML = entregadores.map((e,idx) => `<div class="flex flex-wrap gap-2 items-center mb-2"><input type="text" value="${e.login}" id="entregador-login-${idx}" class="flex-1 rounded-xl p-2 bg-black/50 text-white"><input type="text" value="${e.senha}" id="entregador-senha-${idx}" class="flex-1 rounded-xl p-2 bg-black/50 text-white"><input type="tel" value="${e.whatsapp||''}" id="entregador-whats-${idx}" placeholder="WhatsApp" class="flex-1 rounded-xl p-2 bg-black/50 text-white"><button onclick="removerEntregadorAdmin(${idx})" class="bg-blue-700 hover:bg-blue-600 px-3 py-2 rounded-xl"><i class="ph ph-trash"></i></button></div>`).join(''); }
        function adicionarEntregadorAdmin() { const login = document.getElementById("novo-login-entregador").value.trim(); const senha = document.getElementById("nova-senha-entregador").value.trim(); const whats = document.getElementById("novo-whats-entregador").value.trim(); if(!login || !senha) return czkAlert("Preencha login e senha."); entregadores.push({ login, senha, whatsapp:whats }); renderizarEntregadoresAdmin(); document.getElementById("novo-login-entregador").value = ""; document.getElementById("nova-senha-entregador").value = ""; document.getElementById("novo-whats-entregador").value = ""; }
        function removerEntregadorAdmin(idx) { if(entregadores.length <= 1) return czkAlert("Deve haver pelo menos um entregador."); entregadores.splice(idx,1); renderizarEntregadoresAdmin(); }
        function salvarEntregadores() { entregadores.forEach((e,idx) => { e.login = document.getElementById(`entregador-login-${idx}`).value.trim(); e.senha = document.getElementById(`entregador-senha-${idx}`).value.trim(); e.whatsapp = document.getElementById(`entregador-whats-${idx}`).value.trim(); }); czkSave("czk_entregadores", entregadores); czkAlert("Entregadores salvos!"); }

        // =========================================================================
        //  MESAS (salão) + COMANDAS — pedido de mesa via QR Code, conta acumulada,
        //  pagamento sempre presencial no caixa (nunca dentro do app).
        // =========================================================================
        function carregarMesas() { const salvas = czkGet("czk_mesas"); mesas = (salvas && salvas.length) ? salvas : []; renderMesasAdmin(); renderBalcaoAdmin(); }
        function carregarComandas() { const salvas = czkGet("czk_comandas"); comandas = salvas || []; renderMesasAdmin(); renderBalcaoAdmin(); }

        // ---- CRUD de garçons (admin) ----
        function carregarGarcons() { const salvas = czkGet("czk_garcons"); garcons = salvas || []; renderizarGarconsAdmin(); }
        function renderizarGarconsAdmin() {
            const container = document.getElementById("lista-garcons-admin");
            if(!container) return;
            container.innerHTML = garcons.length === 0 ? `<p class="text-center text-white/50 py-3 text-sm">Nenhum garçom cadastrado ainda.</p>` : garcons.map((g,idx) => `<div class="flex flex-wrap gap-2 items-center mb-2"><input type="text" value="${g.login}" id="garcom-login-${idx}" class="flex-1 rounded-xl p-2 bg-black/50 text-white min-w-[100px]"><input type="text" value="${g.senha}" id="garcom-senha-${idx}" class="flex-1 rounded-xl p-2 bg-black/50 text-white min-w-[100px]"><input type="text" value="${g.nome||''}" id="garcom-nome-${idx}" placeholder="Nome" class="flex-1 rounded-xl p-2 bg-black/50 text-white min-w-[100px]"><button onclick="removerGarcomAdmin(${idx})" class="text-blue-500 px-2"><i class="ph ph-trash"></i></button></div>`).join('');
        }
        function adicionarGarcomAdmin() {
            const loginEl = document.getElementById("novo-login-garcom"), senhaEl = document.getElementById("nova-senha-garcom"), nomeEl = document.getElementById("novo-nome-garcom");
            const login = loginEl.value.trim(), senha = senhaEl.value.trim(), nome = nomeEl.value.trim();
            if(!login || !senha) return czkAlert("Preencha login e senha.");
            if(garcons.some(g => g.login === login)) return czkAlert("Já existe um garçom com esse login.");
            garcons.push({ id: Date.now(), login, senha, nome });
            czkSave("czk_garcons", garcons);
            renderizarGarconsAdmin();
            loginEl.value = ""; senhaEl.value = ""; nomeEl.value = "";
        }
        function removerGarcomAdmin(idx) {
            garcons.splice(idx, 1);
            czkSave("czk_garcons", garcons);
            renderizarGarconsAdmin();
        }
        function salvarGarcons() {
            garcons.forEach((g,idx) => {
                g.login = document.getElementById(`garcom-login-${idx}`).value.trim();
                g.senha = document.getElementById(`garcom-senha-${idx}`).value.trim();
                g.nome = document.getElementById(`garcom-nome-${idx}`).value.trim();
            });
            czkSave("czk_garcons", garcons);
            czkAlert("Garçons salvos!");
        }
        function salvarPinQuiosque() {
            const valor = document.getElementById("empresa-pin-quiosque").value.trim();
            configEmpresa.pinQuiosque = valor || "0000";
            czkSave("czk_config", configEmpresa);
            czkAlert("PIN do modo quiosque salvo!");
        }

        // ---- Login / logout do Painel do Garçom ----
        function abrirLoginGarcom() { if(!czkRecursoLiberado('modulo_garcom')) return czkAlertUpgradePlano(); document.getElementById("modal-garcom").style.display = "flex"; }
        function fecharModalGarcom() { document.getElementById("modal-garcom").style.display = "none"; }
        function validarGarcom() {
            const login = document.getElementById("login-garcom").value.trim(), senha = document.getElementById("senha-garcom").value.trim();
            const encontrado = garcons.find(g => g.login === login && g.senha === senha);
            if(!encontrado) return czkAlert("Login ou senha incorretos!");
            document.getElementById("modal-garcom").style.display = "none";
            document.getElementById("login-garcom").value = ""; document.getElementById("senha-garcom").value = "";
            czkEntrarComoGarcom(encontrado);
            czkSalvarSessao('garcom', { login: encontrado.login, senha: encontrado.senha });
        }
        // Ativa o painel do garçom. Extraído do validarGarcom acima pra poder ser
        // chamado tanto no login manual quanto na restauração automática de sessão salva.
        function czkEntrarComoGarcom(encontrado) {
            garcomLogado = { login: encontrado.login, nome: encontrado.nome || encontrado.login };
            document.getElementById("screen-login").style.display = "none";
            document.getElementById("garcom-nome-header").innerText = `— ${garcomLogado.nome}`;
            document.getElementById("garcom-panel").style.display = "block";
            czkAtivarPush('garcom', garcomLogado.login);
            renderGarcomPainelMesas();
        }
        // Tenta restaurar uma sessão de garçom salva neste aparelho. Chamada durante o
        // carregamento, depois que a lista "garcons" já foi lida.
        function czkRestaurarSessaoGarcom() {
            if(garcomLogado) return;
            const sessao = czkLerSessaoSalva();
            if(!sessao || sessao.tipo !== 'garcom' || !sessao.dados) return;
            const encontrado = garcons.find(g => g.login === sessao.dados.login && g.senha === sessao.dados.senha);
            if(encontrado) czkEntrarComoGarcom(encontrado);
            else czkLimparSessao();
        }
        function sairGarcom() {
            garcomLogado = null;
            czkLimparSessao();
            document.getElementById("garcom-panel").style.display = "none";
            document.getElementById("screen-login").style.display = "flex";
        }
        // Grade de mesas do painel do garçom: verde = livre, âmbar = com comanda aberta (mostra o total corrente).
        // Aviso não-bloqueante (toast) que aparece pro garçom quando a cozinha finaliza
        // um pedido de mesa — some sozinho depois de alguns segundos, sem travar a tela.
        function exibirAvisoGarcomPedidoPronto(pedidosProntos) {
            if(!czkAvisoLigado('gpronto')) return;
            document.querySelectorAll(".czk-toast-garcom-pronto").forEach(el => el.remove());
            const nomesMesas = [...new Set(pedidosProntos.map(p => nomeMesa(p.numeroMesa)))];
            const texto = nomesMesas.length === 1
                ? `${nomesMesas[0]} está pronta pra servir!`
                : `${nomesMesas.join(', ')} estão prontas pra servir!`;
            const toast = document.createElement("div");
            toast.className = "czk-toast-garcom-pronto";
            toast.innerHTML = `<i class="ph ph-bell"></i><span>${texto}</span>`;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 6000);
        }

        // =========================================================================
        //  CHAMAR GARÇOM (botão ao lado da logo, mesa fixa ou tablet volante)
        // =========================================================================
        // Ponto de entrada do botão. No tablet volante, antes de a mesa enviar o primeiro
        // pedido, ainda não sabemos qual mesa é (mesaAtual só é definido no envio/QR) — nesse
        // caso abrimos o mesmo leitor de QR usado pra identificar a mesa, só que o resultado
        // dispara o chamado em vez de mandar um pedido.
        function chamarGarcom() {
            if (chamandoGarcomEmAndamento) return;
            if (modoMesaVolante && !mesaAtual) {
                abrirScannerParaChamarGarcom();
                return;
            }
            if (!mesaAtual) return;
            dispararChamadoGarcom(mesaAtual);
        }

        function dispararChamadoGarcom(numeroMesa) {
            chamandoGarcomEmAndamento = true;
            chamadosGarcom[numeroMesa] = { em: Date.now() };
            czkSave("czk_chamados_garcom", chamadosGarcom);
            czkNotificarPush('garcom', null, 'Chamado de mesa! 🔔', `${nomeMesa(numeroMesa)} está chamando o garçom.`, { numeroMesa });
            exibirToastChamadoGarcomEnviado();
            const btn = document.getElementById("btn-chamar-garcom-mesa");
            if (btn) btn.classList.add("czk-chamando");
            // Trava simples de 30s pra evitar clique repetido/spam enquanto o garçom não chega —
            // depois disso o botão volta a funcionar normalmente (a mesa pode chamar de novo se precisar).
            setTimeout(() => { chamandoGarcomEmAndamento = false; }, 30000);
        }

        // O garçom "verifica"/atende o chamado — some da grade dele e o botão da mesa volta ao normal.
        function resolverChamadoGarcom(numeroMesa) {
            if (!chamadosGarcom[numeroMesa]) return;
            delete chamadosGarcom[numeroMesa];
            czkSave("czk_chamados_garcom", chamadosGarcom);
        }

        function exibirToastChamadoGarcomEnviado() {
            document.querySelectorAll(".czk-toast-chamado-garcom").forEach(el => el.remove());
            const toast = document.createElement("div");
            toast.className = "czk-toast-chamado-garcom";
            toast.innerHTML = `<i class="ph ph-bell"></i><span>Garçom chamado! Já estamos avisando.</span>`;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 5000);
        }

        // Leitor de QR reaproveitado (mesmo modal/câmera do tablet volante), só que o resultado
        // dispara um chamado de garçom em vez de enviar um pedido pra cozinha.
        function abrirScannerParaChamarGarcom() {
            _czkScannerParaChamarGarcom = true;
            abrirScannerMesaVolante(null);
        }

        // Garçom marca que já levou o(s) prato(s) daquele pedido pra mesa. Isso não mexe no
        // status do pedido (continua "Pedido finalizado" pro fechamento de comanda funcionar
        // igual) — só guarda um carimbo separado (servidoEm) pra tirar o alerta/botão de "pronto".
        function marcarPedidoServido(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido) return;
            pedido.servidoEm = Date.now();
            const itens = pedido.itensOriginais || [];
            if(itens.length) pedido.itensServidos = itens.map(() => pedido.servidoEm);
            czkSave("czk_pedidos", historicoPedidos);
            renderGarcomPainelMesas();
            renderBalcaoAdmin();
            renderPedidosAtivos();
            if(garcomMesaPreview !== null) {
                const container = document.getElementById("lista-pedidos-cliente");
                if(container) renderResumoComandaMesaCliente(container, garcomMesaPreview);
            }
        }

        // Marca um item específico de um pedido como servido (pra pedidos com mais de um item,
        // o garçom vê e confirma cada prato separadamente, em vez de um "Servido" só pro pedido
        // inteiro — assim fica claro o que a cozinha já mandou e o que ainda falta).
        function marcarItemPedidoServido(pedidoId, itemIndex) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido) return;
            const itens = pedido.itensOriginais || [];
            if(!Array.isArray(pedido.itensServidos) || pedido.itensServidos.length !== itens.length) {
                pedido.itensServidos = itens.map(() => null);
            }
            pedido.itensServidos[itemIndex] = Date.now();
            // Quando o último item do pedido é marcado, o pedido inteiro conta como servido
            // (mantém compatível com o resto do sistema, que olha pedido.servidoEm).
            if(itens.length > 0 && pedido.itensServidos.every(v => !!v)) pedido.servidoEm = Date.now();
            czkSave("czk_pedidos", historicoPedidos);
            renderGarcomPainelMesas();
            renderBalcaoAdmin();
            renderPedidosAtivos();
            if(garcomMesaPreview !== null) {
                const container = document.getElementById("lista-pedidos-cliente");
                if(container) renderResumoComandaMesaCliente(container, garcomMesaPreview);
            }
        }

        // Botão "marcar todos" no cabeçalho do pedido — atalho pra quando o garçom já levou
        // tudo de uma vez e não precisa confirmar item por item.
        function marcarTodosItensPedidoServido(pedidoId) {
            marcarPedidoServido(pedidoId);
        }

        function renderGarcomPainelMesas() {
            const container = document.getElementById("garcom-grid-mesas");
            if(!container) return;
            if(mesas.length === 0) { container.innerHTML = `<p class="col-span-full text-center text-white/50 py-6">Nenhuma mesa cadastrada ainda. Peça pro lojista cadastrar em Admin → Mesas.</p>`; return; }
            container.innerHTML = mesas.map(m => {
                const comandaAberta = comandas.find(c => String(c.mesa) === String(m.numero) && c.status === 'aberta');
                const livre = !comandaAberta;
                const pedidosProntos = comandaAberta ? historicoPedidos.filter(p => comandaAberta.pedidosIds.includes(p.id) && p.status === 'Pedido finalizado').reduce((soma, p) => {
                    const itens = p.itensOriginais || [];
                    if(!itens.length) return soma + (p.servidoEm ? 0 : 1);
                    const servidoStatus = (Array.isArray(p.itensServidos) && p.itensServidos.length === itens.length) ? p.itensServidos : (p.servidoEm ? itens.map(() => p.servidoEm) : itens.map(() => null));
                    return soma + servidoStatus.filter(v => !v).length;
                }, 0) : 0;
                const temAlerta = pedidosProntos > 0;
                const estaChamando = !!chamadosGarcom[m.numero];
                return `<button onclick="abrirMesaComoGarcom('${m.numero}')" class="relative text-left rounded-2xl p-4 border-2 transition ${estaChamando ? 'czk-mesa-chamando-sirene' : (temAlerta ? 'border-emerald-400 bg-emerald-900/30 animate-pulse' : (livre ? 'border-emerald-600/50 bg-emerald-900/10 hover:bg-emerald-900/25' : 'border-amber-500/60 bg-amber-900/15 hover:bg-amber-900/25'))}">
                    ${estaChamando ? `<span class="czk-badge-chamando-garcom"><i class="ph ph-bell"></i> Chamando!</span>` : (temAlerta ? `<span class="absolute -top-2.5 -left-2.5 bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg flex items-center gap-1"><i class="ph ph-bell"></i> Pronto!</span>` : '')}
                    ${comandaAberta ? `<span onclick="verResumoMesaGarcom('${m.numero}', event)" title="Ver o que já foi pedido" class="absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center rounded-full bg-black/30 hover:bg-black/50 text-amber-300 text-xs"><i class="ph ph-receipt"></i></span>` : ''}
                    <div class="flex items-center justify-between mb-2 pr-6">
                        <span class="font-bold text-white">${m.nome ? m.nome : `Mesa ${m.numero}`}</span>
                        <i class="ph-fill ph-circle text-[8px] ${livre ? 'text-emerald-500' : 'text-amber-400'}"></i>
                    </div>
                    <p class="text-xs ${livre ? 'text-emerald-400' : 'text-amber-300'} font-semibold">${livre ? 'Livre' : `R$ ${comandaAberta.total.toFixed(2)}`}</p>
                    ${comandaAberta ? `<p class="text-[10px] text-white/40 mt-1">${comandaAberta.pedidosIds.length} pedido(s) · aberta às ${comandaAberta.abertaEm}</p>` : ''}
                    ${temAlerta ? `<p class="text-[11px] text-emerald-300 font-bold mt-1"><i class="ph ph-fork-knife"></i> ${pedidosProntos} item(ns) pronto(s) pra servir</p>` : ''}
                    ${estaChamando ? `<button onclick="event.stopPropagation(); resolverChamadoGarcom('${m.numero}')" class="mt-2 w-full bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold py-1.5 rounded-lg flex items-center justify-center gap-1.5"><i class="ph ph-check"></i> Verificar / Atender</button>` : ''}
                </button>`;
            }).join('');
        }
        // Garçom toca numa mesa: entra no MESMO fluxo de cardápio do cliente, só que
        // lançando em nome daquela mesa (modoMesaAtivo + modoGarcomAtivo), sem precisar do QR Code.
        function abrirMesaComoGarcom(numeroMesa) {
            // Fechamento defensivo: garante que nenhuma tela de login/Área Restrita fique por cima
            // do cardápio, não importa o motivo dela ter ficado visível.
            ["modal-proprietario", "modal-entregador", "modal-cozinha", "modal-mesas-login", "modal-garcom", "modal-desenvolvedor"].forEach(id => {
                const el = document.getElementById(id);
                if(el) el.style.display = "none";
            });
            clienteAtual = { nome: garcomLogado.nome || garcomLogado.login, whats: '', enderecos: [], login: garcomLogado.login, senha: '' };
            modoMesaAtivo = true;
            modoGarcomAtivo = true;
            mesaAtual = numeroMesa;
            carrinho = [];
            resolverChamadoGarcom(numeroMesa);
            document.getElementById("garcom-panel").style.display = "none";
            document.getElementById("app-cliente").style.display = "block";
            document.getElementById("cliente-nome-header").innerText = `Garçom: ${garcomLogado.nome || garcomLogado.login}`;
            const txtVoltar = document.getElementById("texto-voltar-header-cliente"); if(txtVoltar) txtVoltar.innerText = "Voltar às mesas";
            aplicarModoMesaNaTela();
            atualizarBadgeComandaMesaCliente();
            atualizarTotal();
        }
        // Fecha o carrinho e devolve o garçom pra grade de mesas (usado no botão "Voltar" e após enviar o pedido).
        function voltarParaPainelGarcom() {
            modoMesaAtivo = false;
            modoGarcomAtivo = false;
            mesaAtual = null;
            carrinho = [];
            clienteAtual = null;
            czkLiberarWakeLock('mesa');
            document.getElementById("app-cliente").style.display = "none";
            document.getElementById("app-cliente").classList.remove("garcom-ativo");
            document.getElementById("selo-modo-mesa").classList.add("hidden");
            document.body.classList.remove("czk-modo-mesa");
            const txtVoltar = document.getElementById("texto-voltar-header-cliente"); if(txtVoltar) txtVoltar.innerText = "Voltar";
            document.getElementById("garcom-panel").style.display = "block";
            renderGarcomPainelMesas();
        }

        // Lê ?mesa=NUMERO da URL. Se encontrar, trava o app em "modo mesa" pro resto da sessão
        // (guarda em sessionStorage pra sobreviver a um F5 mesmo se o link original não tiver mais o parâmetro).
        function detectarModoMesa() {
            const params = new URLSearchParams(window.location.search);
            const mesaUrl = params.get("mesa");
            if(mesaUrl) {
                modoMesaAtivo = true;
                mesaAtual = mesaUrl.trim();
                try { sessionStorage.setItem("czk_modo_mesa", mesaAtual); } catch(e) {}
            } else {
                try { const guardada = sessionStorage.getItem("czk_modo_mesa"); if(guardada) { modoMesaAtivo = true; mesaAtual = guardada; } } catch(e) {}
                // Tablet volante: sobrevive a um F5 sem exigir PIN de novo, voltando pronto
                // pra escanear a próxima mesa (sem cliente/mesa nenhuma ainda associada).
                if(!modoMesaAtivo) {
                    try {
                        if(sessionStorage.getItem("czk_modo_mesa_volante") === "1") {
                            modoMesaAtivo = true;
                            modoMesaVolante = true;
                            mesaAtual = null;
                            clienteAtual = { nome: 'Tablet volante', whats: '', enderecos: [], login: '', senha: '' };
                            carrinho = [];
                            document.getElementById("screen-login").style.display = "none";
                            document.getElementById("screen-auth").style.display = "none";
                            document.getElementById("app-cliente").style.display = "block";
                            document.getElementById("cliente-nome-header").innerText = "Tablet volante";
                        }
                    } catch(e) {}
                }
            }
            if(modoMesaAtivo) aplicarModoMesaNaTela();
        }
        // Ajusta a interface do cliente pro modo mesa: selo fixo no topo + esconde
        // tudo que não se aplica a pedido de salão (endereço, frete, forma de pagamento).
                function aplicarModoMesaNaTela() {
            // Garante que nenhuma tela de login/acesso (Área Restrita, login de admin,
            // entregador, garçom, etc.) fique por cima do cardápio em modo mesa/volante.
            ["screen-login","screen-auth","modal-proprietario","modal-admin-login","modal-entregador","modal-cozinha","modal-mesas-login","modal-garcom","modal-desenvolvedor"].forEach(id => {
                const el = document.getElementById(id);
                if(el) el.style.display = "none";
            });
            const selo = document.getElementById("selo-modo-mesa");
            if(selo) {
                selo.classList.remove("hidden");
                let textoSelo;
                if(modoMesaVolante && !mesaAtual) textoSelo = "Tablet volante · aponte o QR ao enviar";
                else if(modoGarcomAtivo) textoSelo = `Mesa ${mesaAtual} · lançado pelo garçom`;
                else if(modoMesaVolante) textoSelo = `Mesa ${mesaAtual} · identificada por QR`;
                else textoSelo = `Mesa ${mesaAtual}`;
                selo.querySelector("span").innerText = textoSelo;
            }
            document.body.classList.add("czk-modo-mesa");
            document.getElementById("app-cliente").classList.add("modo-mesa-ativo");
            document.getElementById("app-cliente").classList.toggle("garcom-ativo", modoGarcomAtivo === true);
            const btnQuiosque = document.getElementById("btn-modo-quiosque");
            if(btnQuiosque) btnQuiosque.classList.toggle("hidden", modoGarcomAtivo === true);
            // Botão "Chamar garçom": aparece na mesa fixa e no tablet volante (inclusive antes de
            // identificar qual mesa é, no volante), mas NÃO quando é o próprio garçom lançando o
            // pedido pelo painel dele (não faz sentido o garçom chamar a si mesmo).
            const btnChamarGarcom = document.getElementById("btn-chamar-garcom-mesa");
            if(btnChamarGarcom) {
                btnChamarGarcom.classList.toggle("hidden", modoGarcomAtivo === true);
                btnChamarGarcom.classList.toggle("czk-chamando", !modoGarcomAtivo && mesaAtual !== null && !!chamadosGarcom[mesaAtual]);
            }
            czkAtivarWakeLock('mesa'); // mantém a tela da mesa/tablet do garçom sempre acordada
        }

        // ---- Modo quiosque: tela cheia + trava de orientação (limitado pelo navegador/SO — ver aviso no chat) ----
        function alternarModoQuiosque() {
            const jaEmTelaCheia = !!(document.fullscreenElement || document.webkitFullscreenElement);
            if(!jaEmTelaCheia) {
                const el = document.documentElement;
                const pedir = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen;
                if(pedir) {
                    pedir.call(el).then(() => {
                        try { if(screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(()=>{}); } catch(e) {}
                    }).catch(() => czkAlert("Não foi possível ativar a tela cheia neste navegador. No iPhone/iPad, use 'Adicionar à Tela de Início' pelo Safari para um efeito parecido."));
                } else {
                    czkAlert("Este navegador não suporta tela cheia. No iPhone/iPad, use 'Adicionar à Tela de Início' pelo Safari.");
                }
                const icone = document.getElementById("icone-modo-quiosque"); if(icone) icone.className = "ph ph-arrows-in";
            } else {
                document.getElementById("pin-quiosque-input").value = "";
                document.getElementById("modal-pin-quiosque").style.display = "flex";
            }
        }
        function validarPinQuiosque() {
            const pin = document.getElementById("pin-quiosque-input").value.trim();
            if(pin === (configEmpresa.pinQuiosque || "0000")) {
                document.getElementById("modal-pin-quiosque").style.display = "none";
                if(document.exitFullscreen) document.exitFullscreen().catch(()=>{});
                else if(document.webkitExitFullscreen) document.webkitExitFullscreen();
                try { if(screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch(e) {}
                const icone = document.getElementById("icone-modo-quiosque"); if(icone) icone.className = "ph ph-arrows-out";
            } else {
                czkAlert("PIN incorreto.");
            }
        }

        // ===== FUNÇÕES PARA SAIR DO MODO MESA COM PIN =====
        function abrirModalPinSairMesa() {
            document.getElementById("pin-sair-mesa").value = "";
            document.getElementById("modal-pin-sair-mesa").style.display = "flex";
        }

        function fecharModalPinSairMesa() {
            document.getElementById("modal-pin-sair-mesa").style.display = "none";
            document.getElementById("pin-sair-mesa").value = "";
        }

        function validarPinSairMesa() {
            const pinDigitado = document.getElementById("pin-sair-mesa").value.trim();
            const pinCorreto = configEmpresa.pinQuiosque || "0000";
            if (pinDigitado && pinDigitado === pinCorreto) {
                fecharModalPinSairMesa();
                voltarTelaInicial();
            } else {
                czkAlert("PIN incorreto!");
                document.getElementById("pin-sair-mesa").value = "";
            }
        }
        function nomeMesa(numero) { const m = mesas.find(x => String(x.numero) === String(numero)); return m && m.nome ? m.nome : `Mesa ${numero}`; }

        // =========================================================================
        //  ACESSO MESAS — alternativa ao link/QR Code: deixa o tablet fixo numa mesa
        //  direto pela Área Restrita, digitando o mesmo PIN do modo quiosque.
        // =========================================================================
        function abrirLoginMesas() {
            if(!czkRecursoLiberado('modulo_mesas')) return czkAlertUpgradePlano();
            document.getElementById("mesas-login-passo-pin").classList.remove("hidden");
            document.getElementById("mesas-login-passo-escolha").classList.add("hidden");
            document.getElementById("pin-mesas").value = "";
            document.getElementById("modal-mesas-login").style.display = "flex";
        }
        function fecharModalMesasLogin() { document.getElementById("modal-mesas-login").style.display = "none"; }
        function validarPinMesas() {
            const pinDigitado = document.getElementById("pin-mesas").value.trim();
            const pinCorreto = configEmpresa.pinQuiosque || "0000";
            if (pinDigitado && pinDigitado === pinCorreto) {
                renderListaMesasLogin();
                document.getElementById("mesas-login-passo-pin").classList.add("hidden");
                document.getElementById("mesas-login-passo-escolha").classList.remove("hidden");
            } else {
                czkAlert("PIN incorreto!");
            }
        }
        function renderListaMesasLogin() {
            const container = document.getElementById("mesas-login-lista");
            if (!container) return;
            container.innerHTML = mesas.length ? mesas.map(m => `
                <button onclick="ativarMesaFixa('${m.numero}')" class="w-full bg-black/30 hover:bg-black/50 border border-amber-700/40 rounded-xl py-2.5 px-3 text-left font-semibold flex items-center gap-2 text-white">
                    <i class="ph ph-chair text-amber-400"></i> ${m.nome ? m.nome : `Mesa ${m.numero}`}
                </button>
            `).join('') : `<p class="text-center text-white/50 text-sm py-4">Nenhuma mesa cadastrada ainda. Cadastre em Admin → Mesas.</p>`;
        }
        // Trava este tablet fixo no cardápio daquela mesa — mesmo efeito de abrir o link/QR Code
        // da mesa, mas configurado direto na tela (sem precisar gerar/escanear nada). Depois é só
        // tocar no botão de tela cheia (canto superior direito) pra ativar o modo quiosque de vez.
        function ativarMesaFixa(numeroMesa) {
            clienteAtual = { nome: nomeMesa(numeroMesa), whats: '', enderecos: [], login: '', senha: '' };
            modoMesaAtivo = true;
            modoGarcomAtivo = false;
            modoMesaVolante = false;
            mesaAtual = numeroMesa;
            carrinho = [];
            try { sessionStorage.setItem("czk_modo_mesa", mesaAtual); sessionStorage.removeItem("czk_modo_mesa_volante"); } catch(e) {}
            fecharModalMesasLogin();
            document.getElementById("screen-login").style.display = "none";
            document.getElementById("screen-auth").style.display = "none";
            document.getElementById("app-cliente").style.display = "block";
            document.getElementById("cliente-nome-header").innerText = nomeMesa(mesaAtual);
            aplicarModoMesaNaTela();
            atualizarBadgeComandaMesaCliente();
        }
        // Tablet COMPARTILHADO entre várias mesas (ex: 2 tablets pra 10 mesas): não fica fixo
        // numa mesa só. O garçom/cliente monta o pedido normalmente e, só na hora de enviar
        // pra cozinha, a câmera abre pra escanear o QR Code impresso na mesa — o pedido já
        // sai direto pra cozinha assim que o QR for reconhecido, sem precisar de mais nenhum toque.
        function ativarMesaVolante() {
            clienteAtual = { nome: 'Tablet volante', whats: '', enderecos: [], login: '', senha: '' };
            modoMesaAtivo = true;
            modoGarcomAtivo = false;
            modoMesaVolante = true;
            mesaAtual = null;
            carrinho = [];
            try { sessionStorage.setItem("czk_modo_mesa_volante", "1"); sessionStorage.removeItem("czk_modo_mesa"); } catch(e) {}
            fecharModalMesasLogin();
            document.getElementById("screen-login").style.display = "none";
            document.getElementById("screen-auth").style.display = "none";
            document.getElementById("app-cliente").style.display = "block";
            document.getElementById("cliente-nome-header").innerText = "Tablet volante";
            aplicarModoMesaNaTela();
        }
        // Depois de enviar um pedido (ou ao cancelar o escaneamento), o tablet volante volta
        // pro estado "sem mesa ainda", pronto pra atender a próxima mesa sem exigir PIN de novo.
        function resetarParaProximaMesaVolante() {
            mesaAtual = null;
            carrinho = [];
            atualizarTotal();
            aplicarModoMesaNaTela();
        }

        // =========================================================================
        //  LEITOR DE QR CODE (tablet volante) — abre a câmera, procura o QR Code impresso
        //  na mesa (o mesmo usado pro cliente escanear com o próprio celular) e, assim que
        //  reconhece uma mesa cadastrada, dispara o envio do pedido automaticamente.
        // =========================================================================
        let _czkScannerStream = null;
        let _czkScannerRAF = null;
        let _czkScannerCanvas = null;
        let _czkValidadoMesaVolante = null;
        let _czkScannerInicioMs = null;
        let _czkScannerAvisouDemora = false;
        let _czkScannerParaChamarGarcom = false; // true quando o QR está sendo escaneado pra CHAMAR o garçom, não pra enviar um pedido

                function abrirScannerMesaVolante(validado) {
            _czkValidadoMesaVolante = validado;
            const statusEl = document.getElementById("scanner-mesa-status");
            const modal = document.getElementById("modal-scanner-mesa");
            // Tira o modal de dentro do #app-shell (na primeira vez que abre): no computador/tablet
            // grande, o #app-shell usa "contain: layout", que faz o modal se centralizar dentro dele
            // (que é mais alto que a tela por causa do cardápio) em vez de centralizar na tela visível.
            // Movendo pro <body>, ele centraliza de verdade.
            if(modal && modal.parentElement && modal.parentElement.id === "app-shell") {
                document.body.appendChild(modal);
            }
            modal.style.position = "fixed";
            modal.style.top = "0";
            modal.style.left = "0";
            modal.style.right = "0";
            modal.style.bottom = "0";
            modal.style.width = "100vw";
            modal.style.height = "100dvh";
            modal.style.alignItems = "center";
            modal.style.justifyContent = "center";
            modal.style.display = "flex";
            const video = document.getElementById("scanner-mesa-video");
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                statusEl.innerText = "Este navegador não permite acessar a câmera aqui. Peça pro lojista atualizar o app do tablet.";
                return;
            }
                        // O leitor de QR depende de uma biblioteca (jsQR) carregada da internet.
            // Ela agora é baixada só agora, na primeira vez que este leitor é aberto.
            czkCarregarJsQR();
            // Se a conexão do tablet estiver ruim ou bloqueando o CDN, a biblioteca pode
            // demorar — espera até 6s por ela antes de desistir, em vez de abrir a câmera
            // e nunca reconhecer nada.
            statusEl.innerText = "Carregando leitor de QR Code...";
            let tentativas = 0;
            const esperarJsQR = setInterval(() => {
                tentativas++;
                if (typeof jsQR === 'function') {
                    clearInterval(esperarJsQR);
                    iniciarCameraScannerMesaVolante();
                } else if (window._czkJsQrFalhou || tentativas > 12) {
                    clearInterval(esperarJsQR);
                    statusEl.innerText = "Não foi possível carregar o leitor de QR Code (sem internet ou conexão bloqueando o recurso). Verifique o Wi-Fi do tablet e tente de novo, ou lance o pedido manualmente sem escanear.";
                }
            }, 500);
        }
        function iniciarCameraScannerMesaVolante() {
            const statusEl = document.getElementById("scanner-mesa-status");
            const video = document.getElementById("scanner-mesa-video");
            statusEl.innerText = "Procurando câmera...";

            // Sem conexão segura (https ou localhost), o navegador nem chega a perguntar a permissão —
            // já barra a câmera de cara. Avisa isso antes de tentar, pra não confundir com "permissão negada".
            const contextoSeguro = window.isSecureContext || location.hostname === "localhost";
            if (!contextoSeguro) {
                statusEl.innerText = "Este site está sendo aberto sem conexão segura (https), então o navegador bloqueia a câmera. Peça pro lojista publicar o link com https.";
                return;
            }

            navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
                .then(czkIniciarStreamScanner)
                .catch(erro => {
                    console.error("[Scanner QR] getUserMedia falhou:", erro && erro.name, erro);
                    // "OverconstrainedError" = o tablet não tem/não conseguiu satisfazer a câmera traseira
                    // específica pedida; tenta de novo sem exigir facingMode antes de desistir de vez.
                    if (erro && erro.name === "OverconstrainedError") {
                        navigator.mediaDevices.getUserMedia({ video: true })
                            .then(czkIniciarStreamScanner)
                            .catch(erro2 => czkMostrarErroCameraScanner(erro2));
                        return;
                    }
                    czkMostrarErroCameraScanner(erro);
                });
        }
        function czkIniciarStreamScanner(stream) {
            const statusEl = document.getElementById("scanner-mesa-status");
            const video = document.getElementById("scanner-mesa-video");
            _czkScannerStream = stream;
            video.srcObject = stream;
            video.play();
            statusEl.innerText = _czkScannerParaChamarGarcom ? "Aponte a câmera pro QR Code da mesa que está chamando o garçom." : "Aponte a câmera pro QR Code da mesa.";
            _czkScannerCanvas = document.createElement("canvas");
            _czkScannerInicioMs = Date.now();
            _czkScannerRAF = requestAnimationFrame(tickScannerMesaVolante);
        }
        // Traduz o erro técnico da câmera (DOMException) numa mensagem específica pro tipo real de
        // problema, em vez do aviso genérico de antes — assim dá pra saber exatamente o que aconteceu.
        function czkMostrarErroCameraScanner(erro) {
            const statusEl = document.getElementById("scanner-mesa-status");
            const nome = erro && erro.name;
            let msg;
            if (nome === "NotAllowedError" || nome === "PermissionDeniedError") {
                msg = "Permissão de câmera negada pra este site. No Android: Ajustes > Apps > (o navegador/app usado aqui) > Permissões > Câmera, e libere o acesso — depois recarregue a página.";
            } else if (nome === "NotFoundError" || nome === "DevicesNotFoundError") {
                msg = "Nenhuma câmera foi encontrada neste tablet.";
            } else if (nome === "NotReadableError" || nome === "TrackStartError") {
                msg = "A câmera já está sendo usada por outro aplicativo (ou travou). Feche outros apps que usem a câmera e tente de novo.";
            } else if (nome === "SecurityError") {
                msg = "O navegador bloqueou a câmera por questão de segurança da conexão (https). Peça pro lojista revisar como o link do tablet foi publicado.";
            } else {
                msg = `Não foi possível acessar a câmera${nome ? ` (${nome})` : ""}. Verifique a permissão do navegador pra este site.`;
            }
            statusEl.innerText = msg;
        }
        function pararStreamScannerMesaVolante() {
            if (_czkScannerRAF) { cancelAnimationFrame(_czkScannerRAF); _czkScannerRAF = null; }
            if (_czkScannerStream) { _czkScannerStream.getTracks().forEach(t => t.stop()); _czkScannerStream = null; }
            const video = document.getElementById("scanner-mesa-video");
            if (video) video.srcObject = null;
        }
        function cancelarScannerMesaVolante() {
            pararStreamScannerMesaVolante();
            document.getElementById("modal-scanner-mesa").style.display = "none";
            _czkValidadoMesaVolante = null;
            _czkScannerInicioMs = null;
            _czkScannerAvisouDemora = false;
            _czkScannerParaChamarGarcom = false;
        }
        function tickScannerMesaVolante() {
            const video = document.getElementById("scanner-mesa-video");
            if (!video || video.readyState !== video.HAVE_ENOUGH_DATA) {
                _czkScannerRAF = requestAnimationFrame(tickScannerMesaVolante);
                return;
            }
            const canvas = _czkScannerCanvas;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            let codigo = null;
            try {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                if (typeof jsQR === 'function') codigo = jsQR(imageData.data, imageData.width, imageData.height);
            } catch (e) { /* frame ilegível, tenta o próximo */ }
            if (codigo && codigo.data) {
                processarTextoQrMesaVolante(codigo.data);
                return; // não agenda o próximo frame: ou parou (sucesso), ou já reagendou no erro
            }
            if (!_czkScannerAvisouDemora && _czkScannerInicioMs && (Date.now() - _czkScannerInicioMs > 8000)) {
                _czkScannerAvisouDemora = true;
                const statusEl = document.getElementById("scanner-mesa-status");
                if (statusEl) statusEl.innerText = "Ainda não achei o QR Code. Aproxime mais, garanta boa luz e mantenha o código reto na tela (sem reflexo).";
            }
            _czkScannerRAF = requestAnimationFrame(tickScannerMesaVolante);
        }
        // Extrai o número da mesa do texto lido: aceita o link completo do QR (.../?mesa=7,
        // que é o formato gerado em Admin → Mesas) ou, se alguém gerar um QR só com o número, isso também.
        function extrairNumeroMesaDoQr(texto) {
            try {
                const url = new URL(texto);
                const doParam = url.searchParams.get("mesa");
                if (doParam) return doParam.trim();
            } catch (e) { /* não é uma URL válida — tenta como texto puro abaixo */ }
            const limpo = (texto || '').trim();
            return limpo || null;
        }
        function processarTextoQrMesaVolante(texto) {
            const numero = extrairNumeroMesaDoQr(texto);
            const mesaEncontrada = numero !== null ? mesas.find(m => String(m.numero) === String(numero)) : null;
            if (!mesaEncontrada) {
                const statusEl = document.getElementById("scanner-mesa-status");
                if (statusEl) statusEl.innerText = "QR Code não corresponde a uma mesa cadastrada. Tente de novo.";
                _czkScannerRAF = requestAnimationFrame(tickScannerMesaVolante);
                return;
            }
            pararStreamScannerMesaVolante();
            document.getElementById("modal-scanner-mesa").style.display = "none";
            _czkScannerInicioMs = null;
            _czkScannerAvisouDemora = false;

            // Modo "chamar garçom": só precisávamos identificar QUAL mesa está chamando —
            // não mexe em mesaAtual/carrinho nem envia nada pra cozinha.
            if (_czkScannerParaChamarGarcom) {
                _czkScannerParaChamarGarcom = false;
                dispararChamadoGarcom(mesaEncontrada.numero);
                return;
            }

            mesaAtual = mesaEncontrada.numero;
            try { sessionStorage.setItem("czk_modo_mesa_volante", "1"); } catch(e) {}
            aplicarModoMesaNaTela();
            // Envia direto pra cozinha — a foto do QR É a confirmação, sem mais nenhum toque extra.
            montarESalvarPedido("Mesa (pagar no caixa)", _czkValidadoMesaVolante, {});
            _czkValidadoMesaVolante = null;
        }

        // ---- CRUD de mesas (admin) ----
        function renderMesasAdmin() {
            const container = document.getElementById("lista-mesas-admin");
            if(container) {
                container.innerHTML = mesas.length === 0 ? `<p class="text-center text-white/50 py-4">Nenhuma mesa cadastrada ainda.</p>` : mesas.map(m => {
                    const link = gerarLinkMesa(m.numero);
                    const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(link)}`;
                    const comandaAberta = comandas.find(c => String(c.mesa) === String(m.numero) && c.status === 'aberta');
                    const estaChamando = !!chamadosGarcom[m.numero];
                    return `<div class="bg-black/30 rounded-xl p-4 flex flex-wrap gap-4 items-center justify-between border ${estaChamando ? 'czk-mesa-chamando-sirene' : (comandaAberta ? 'border-emerald-500/60' : 'border-white/10')}">
                        <div class="flex items-center gap-4">
                            <img src="${qrSrc}" alt="QR Mesa ${m.numero}" class="w-20 h-20 rounded-lg bg-white p-1">
                            <div>
                                <p class="font-bold text-white">${m.nome ? m.nome : `Mesa ${m.numero}`}</p>
                                <p class="text-xs text-white/50 break-all max-w-xs">${link}</p>
                                ${estaChamando ? `<p class="text-xs text-red-400 font-bold mt-1"><i class="ph ph-bell"></i> Chamando o garçom!</p>` : ''}
                                ${comandaAberta ? `<p class="text-xs text-emerald-400 font-bold mt-1"><i class="ph-fill ph-circle text-[6px]"></i> Comanda aberta — R$ ${comandaAberta.total.toFixed(2)}</p>` : `<p class="text-xs text-white/40 mt-1">Livre</p>`}
                            </div>
                        </div>
                        <div class="flex flex-col gap-2 items-stretch">
                            ${estaChamando ? `<button onclick="resolverChamadoGarcom('${m.numero}')" class="bg-red-600 hover:bg-red-500 px-4 py-1.5 rounded-lg text-xs font-bold"><i class="ph ph-check"></i> Verificar</button>` : ''}
                            <a href="${qrSrc}" target="_blank" class="bg-blue-700 hover:bg-blue-600 px-4 py-1.5 rounded-lg text-xs font-bold text-center"><i class="ph ph-qr-code"></i> Abrir/Imprimir QR</a>
                            ${comandaAberta ? `<button onclick="fecharComandaAdmin(${comandaAberta.id})" class="bg-emerald-700 hover:bg-emerald-600 px-4 py-1.5 rounded-lg text-xs font-bold"><i class="ph ph-checks"></i> Fechar Comanda</button>` : ''}
                            <button onclick="removerMesaAdmin(${m.id})" class="bg-red-800/70 hover:bg-red-700 px-4 py-1.5 rounded-lg text-xs font-bold"><i class="ph ph-trash"></i> Remover</button>
                        </div>
                    </div>`;
                }).join('');
            }
            const containerComandas = document.getElementById("lista-comandas-abertas-admin");
            if(containerComandas) {
                const abertas = comandas.filter(c => c.status === 'aberta');
                containerComandas.innerHTML = abertas.length === 0 ? `<p class="text-center text-white/50 py-3 text-sm">Nenhuma comanda aberta no momento.</p>` : abertas.map(c => `<div class="flex justify-between items-center bg-black/30 rounded-xl p-3 border border-emerald-500/40"><div><p class="font-bold text-white">${nomeMesa(c.mesa)}</p><p class="text-xs text-white/50">${c.pedidosIds.length} pedido(s) · aberta às ${c.abertaEm}</p></div><div class="flex items-center gap-3"><p class="font-bold text-emerald-400">R$ ${c.total.toFixed(2)}</p><button onclick="fecharComandaAdmin(${c.id})" class="bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 rounded-lg text-xs font-bold">Fechar</button></div></div>`).join('');
            }
        }
        function gerarLinkMesa(numero) { return `${window.location.origin}${window.location.pathname}?mesa=${encodeURIComponent(numero)}`; }
        function adicionarMesaAdmin() {
            const inputNumero = document.getElementById("novo-numero-mesa");
            const inputNome = document.getElementById("novo-nome-mesa");
            const numero = inputNumero.value.trim();
            const nome = inputNome.value.trim();
            if(!numero) return czkAlert("Informe o número da mesa.");
            if(mesas.some(m => String(m.numero) === String(numero))) return czkAlert("Já existe uma mesa com esse número.");
            mesas.push({ id: Date.now(), numero, nome });
            czkSave("czk_mesas", mesas);
            renderMesasAdmin(); renderBalcaoAdmin();
            inputNumero.value = ""; inputNome.value = "";
        }
        function removerMesaAdmin(id) {
            czkConfirm("Remover esta mesa? O QR Code atual deixará de funcionar.", function() {
                mesas = mesas.filter(m => m.id !== id);
                czkSave("czk_mesas", mesas);
                renderMesasAdmin(); renderBalcaoAdmin();
            });
        }

        // ---- Comandas: abre/soma automaticamente, fecha manualmente (provisório até existir painel do garçom) ----
        // Retorna a comanda aberta da mesa, criando uma nova se não existir nenhuma.
        function obterOuCriarComandaAberta(mesaNumero) {
            let comanda = comandas.find(c => String(c.mesa) === String(mesaNumero) && c.status === 'aberta');
            if(!comanda) {
                comanda = { id: Date.now(), mesa: mesaNumero, status: 'aberta', pedidosIds: [], total: 0, data: obterDataAtualFormatada(), abertaEm: new Date().toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}), fechadaEm: null };
                comandas.unshift(comanda);
            }
            return comanda;
        }
        // Chamada logo depois que um pedido de mesa é salvo no histórico: soma o pedido na comanda aberta daquela mesa.
        function vincularPedidoNaComanda(pedido) {
            if(pedido.tipoEntrega !== 'mesa') return;
            const comanda = obterOuCriarComandaAberta(pedido.numeroMesa);
            comanda.pedidosIds.push(pedido.id);
            comanda.total += pedido.total;
            czkSave("czk_comandas", comandas);
            renderMesasAdmin(); renderBalcaoAdmin();
        }
        function fecharComandaAdmin(id) {
            czkConfirm("Confirma que o cliente já pagou no caixa e a comanda pode ser fechada?", function() {
                const comanda = comandas.find(c => c.id === id);
                if(!comanda) return;
                comanda.status = 'fechada';
                comanda.fechadaEm = new Date().toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});
                czkSave("czk_comandas", comandas);
                renderMesasAdmin(); renderBalcaoAdmin();
            });
        }
        // Atualiza, na tela do cliente em modo mesa, o total corrente da comanda (chamado após cada novo pedido e via sync remoto).
        function atualizarBadgeComandaMesaCliente() {
            if(!modoMesaAtivo) return;
            const el = document.getElementById("total-comanda-mesa-cliente");
            if(!el) return;
            const comanda = comandas.find(c => String(c.mesa) === String(mesaAtual) && c.status === 'aberta');
            el.innerText = comanda ? `R$ ${comanda.total.toFixed(2)}` : "R$ 0,00";
        }

        // ---- Relatório financeiro de comandas fechadas (aba Comandas, dentro de Financeiro) ----
        // Mesma lógica de período usada em gerarRelatorio()/gerarRelatorioPeriodo(), só que
        // filtrando `comandas` (status 'fechada') em vez de `historicoPedidos`.
        function renderRelatorioMesas(tipo) {
            const hoje = new Date();
            const ano = hoje.getFullYear(), mes = hoje.getMonth();
            let fechadas = comandas.filter(c => c.status === 'fechada');
            let titulo = "Todas as comandas fechadas";
            if(tipo === 'dia') {
                const dataStr = obterDataAtualFormatada();
                fechadas = fechadas.filter(c => c.data === dataStr);
                titulo = `Comandas fechadas hoje (${dataStr})`;
            } else if(tipo === 'mes') {
                fechadas = fechadas.filter(c => { if(!c.data) return false; const [d,m,a] = c.data.split('/'); return parseInt(m) === (mes+1) && parseInt(a) === ano; });
                titulo = `Comandas fechadas no mês (${(mes+1).toString().padStart(2,'0')}/${ano})`;
            } else if(tipo === 'ano') {
                fechadas = fechadas.filter(c => { if(!c.data) return false; const [d,m,a] = c.data.split('/'); return parseInt(a) === ano; });
                titulo = `Comandas fechadas no ano (${ano})`;
            }
            exibirRelatorioMesas(fechadas, titulo);
        }
        function renderRelatorioMesasPeriodo() {
            const inicio = document.getElementById("relatorio-mesas-data-inicio").value;
            const fim = document.getElementById("relatorio-mesas-data-fim").value;
            if(!inicio || !fim) return czkAlert("Selecione as duas datas (de/até).");
            const dIni = new Date(inicio+"T00:00:00"); const dFim = new Date(fim+"T23:59:59");
            if(dIni > dFim) return czkAlert("A data inicial não pode ser depois da data final.");
            const fechadas = comandas.filter(c => {
                if(c.status !== 'fechada' || !c.data) return false;
                const [d,m,a] = c.data.split('/');
                const dataComanda = new Date(`${a}-${m.padStart(2,'0')}-${d.padStart(2,'0')}T12:00:00`);
                return dataComanda >= dIni && dataComanda <= dFim;
            });
            const titulo = inicio === fim ? `Comandas fechadas em ${formatarDataBR(inicio)}` : `Comandas fechadas de ${formatarDataBR(inicio)} até ${formatarDataBR(fim)}`;
            exibirRelatorioMesas(fechadas, titulo);
        }
        function exibirRelatorioMesas(lista, titulo) {
            const resumo = document.getElementById("relatorio-mesas-resumo");
            const container = document.getElementById("relatorio-mesas-lista");
            if(!resumo || !container) return;
            const total = lista.reduce((s,c) => s + (c.total || 0), 0);
            const qtd = lista.length;
            const ticketMedio = qtd ? total / qtd : 0;
            resumo.innerHTML = `
                <div class="bg-black/30 rounded-xl p-4 border border-blue-800/40"><p class="text-white/50 text-xs uppercase font-semibold">Faturamento</p><p class="text-2xl font-black text-emerald-400">R$ ${total.toFixed(2)}</p></div>
                <div class="bg-black/30 rounded-xl p-4 border border-blue-800/40"><p class="text-white/50 text-xs uppercase font-semibold">Comandas fechadas</p><p class="text-2xl font-black text-blue-400">${qtd}</p></div>
                <div class="bg-black/30 rounded-xl p-4 border border-blue-800/40"><p class="text-white/50 text-xs uppercase font-semibold">Ticket médio/mesa</p><p class="text-2xl font-black text-blue-400">R$ ${ticketMedio.toFixed(2)}</p></div>
            `;
            const ordenadas = [...lista].sort((a,b) => b.id - a.id);
            container.innerHTML = `<p class="text-white/70 text-sm font-semibold mb-2">${titulo}</p>` + (ordenadas.length === 0 ? `<p class="text-center text-white/50 py-4">Nenhuma comanda fechada nesse período.</p>` : ordenadas.map(c => `<div class="flex justify-between items-center bg-black/20 rounded-xl p-3 border border-white/10"><div><p class="font-bold text-white">${nomeMesa(c.mesa)}</p><p class="text-xs text-white/50">${c.data || ''} · aberta ${c.abertaEm || ''} → fechada ${c.fechadaEm || ''} · ${c.pedidosIds.length} pedido(s)</p></div><p class="font-bold text-emerald-400">R$ ${c.total.toFixed(2)}</p></div>`).join(''));
        }

        // =========================================================================
        //  OUTRAS FUNÇÕES DE UI E NAVEGAÇÃO
        // =========================================================================
        function voltarTelaInicial() { 
            czkConfirm("Deseja sair da sua conta?", function() {
                clienteAtual = null; 
                czkLimparSessao();
                carrinho = [];
                combosOfertaDispensadosSessao = []; 
                modoMesaAtivo = false;
                modoMesaVolante = false;
                modoGarcomAtivo = false;
                mesaAtual = null;
                try { sessionStorage.removeItem("czk_modo_mesa_volante"); sessionStorage.removeItem("czk_modo_mesa"); } catch(e) {}
                czkLiberarWakeLock('mesa');
                document.getElementById("app-cliente").classList.remove("modo-mesa-ativo");
                document.getElementById("app-cliente").classList.remove("garcom-ativo");
                document.getElementById("app-cliente").style.display = "none"; 
                document.getElementById("screen-auth").style.display = "none"; 
                document.getElementById("screen-login").style.display = "flex"; 
                // O selo "Mesa X" fica fixo por cima de toda a tela (inclusive do login) até ser
                // escondido explicitamente — sem essa linha, ele continuava visível após sair da conta.
                const selo = document.getElementById("selo-modo-mesa");
                if (selo) selo.classList.add("hidden");
                document.body.classList.remove("czk-modo-mesa");
                document.getElementById("form-cliente").reset(); 
                atualizarBairros(); 
                biscoitoJaExibidoNestaSessao = false;
                ocultarBiscoitoWidgetDeVez();
            });
        }

        // =========================================================================
        //  FUNÇÃO PARA ALTERNAR VISIBILIDADE DA SENHA
        // =========================================================================
        function togglePassword(inputId, btn) {
            const input = document.getElementById(inputId);
            if (!input) return;
            if (input.type === "password") {
                input.type = "text";
                btn.innerHTML = '<i class="ph ph-eye-slash"></i>';
            } else {
                input.type = "password";
                btn.innerHTML = '<i class="ph ph-eye"></i>';
            }
        }

        // =========================================================================
        //  CONFIGURAÇÕES DA CONTA DO CLIENTE
        // =========================================================================
        function abrirConfigConta() {
            if (!clienteAtual) {
                czkAlert("Você precisa estar logado.");
                return;
            }
            document.getElementById("config-novo-login").value = clienteAtual.login || '';
            document.getElementById("config-nova-senha").value = '';
            document.getElementById("config-confirmar-senha").value = '';
            document.getElementById("modal-config-conta").style.display = "flex";
        }

        function fecharConfigConta() {
            document.getElementById("modal-config-conta").style.display = "none";
        }

        function salvarConfigConta() {
            if (!clienteAtual) return czkAlert("Nenhum cliente logado.");

            const novoLogin = document.getElementById("config-novo-login").value.trim();
            const novaSenha = document.getElementById("config-nova-senha").value.trim();
            const confirmarSenha = document.getElementById("config-confirmar-senha").value.trim();

            if (!novoLogin) return czkAlert("O login não pode ficar vazio.");

            const loginExistente = clientesCadastrados.find(c => c.login === novoLogin && c.whats !== clienteAtual.whats);
            if (loginExistente) {
                czkAlert("Este login já está em uso. Escolha outro.");
                return;
            }

            if (novaSenha && novaSenha !== confirmarSenha) {
                czkAlert("As senhas não coincidem.");
                return;
            }

            const clienteIndex = clientesCadastrados.findIndex(c => c.whats === clienteAtual.whats);
            if (clienteIndex !== -1) {
                clientesCadastrados[clienteIndex].login = novoLogin;
                if (novaSenha) {
                    clientesCadastrados[clienteIndex].senha = novaSenha;
                }
                salvarClientesCadastrados();
            }

            clienteAtual.login = novoLogin;
            if (novaSenha) {
                clienteAtual.senha = novaSenha;
            }

            czkAtualizarSaudacaoHeader(clienteAtual.nome);

            fecharConfigConta();
            czkAlert("Configurações atualizadas com sucesso!");
        }

        // =========================================================================
        //  INICIALIZAÇÃO DE BAIRROS, ETC.
        // =========================================================================
        function inicializarBairrosPadrao() { bairrosPorCidade = { "Penha": ["Centro", "Armação", "Nossa Senhora de Fátima", "Praia Alegre", "Praia Grande", "Santa Lídia", "Gravatá", "São Cristóvão", "São Nicolau"], "Piçarras": ["Centro", "Santo Antônio", "Itacolomi", "Nossa Senhora da Conceição", "Itajuba"], "Navegantes": ["Gravatá", "Meia Praia", "Pedreiras", "São Domingos", "Centro"] }; }
        function sincronizarBairrosComTaxas() { inicializarBairrosPadrao(); for(let taxa of taxasEntrega) { let partes = taxa.regiao.split(" - "); if(partes.length === 2) { let cidade = partes[0].trim(), bairro = partes[1].trim(); if(!bairrosPorCidade[cidade]) bairrosPorCidade[cidade] = []; if(!bairrosPorCidade[cidade].includes(bairro)) bairrosPorCidade[cidade].push(bairro); } } for(let cidade in bairrosPorCidade) if(!cidadesDisponiveis.includes(cidade)) cidadesDisponiveis.push(cidade); atualizarSelectCidades(); if(clienteAtual && clienteAtual.cidade) atualizarBairros(); }
        function atualizarSelectCidades() { const select = document.getElementById("cliente-cidade"); if(!select) return; select.innerHTML = '<option value="" disabled selected>Selecione a cidade</option>'; cidadesDisponiveis.forEach(c => select.innerHTML += `<option value="${c}">${c}</option>`); }
        function atualizarBairros() { const cidade = document.getElementById("cliente-cidade").value; const bairroSelect = document.getElementById("cliente-bairro"); bairroSelect.innerHTML = '<option value="" disabled selected>Selecione o bairro</option>'; if(cidade && bairrosPorCidade[cidade]) bairrosPorCidade[cidade].forEach(b => bairroSelect.innerHTML += `<option value="${b}">${b}</option>`); }

        // =========================================================================
        //  ADMIN: RELATÓRIOS E MÉTRICAS
        // =========================================================================
        let relatoriosPeriodoAtual = 30; // número de dias, 'mes' ou 'tudo'
        let relatoriosOrdemClientes = 'qtd'; // 'qtd' ou 'valor'
        let relatoriosPedidosAtuais = [];
        let relatoriosCharts = {};

        function formatarDiaBR(data) {
            const d = String(data.getDate()).padStart(2, '0');
            const m = String(data.getMonth() + 1).padStart(2, '0');
            return `${d}/${m}/${data.getFullYear()}`;
        }

        function obterPedidosValidosPeriodo(periodo) {
            return obterPedidosPeriodo(periodo, { anterior: false, incluirCancelados: false });
        }

        function pedidoNoIntervalo(p, inicioMs, fimMs) {
            return !!p.id && p.id >= inicioMs && p.id <= fimMs;
        }

        // Calcula os limites (em ms) do período atual selecionado e do período imediatamente anterior,
        // de mesma duração, usado para as comparações "vs. período anterior".
        function calcularIntervalosPeriodo(periodo) {
            const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
            const fimAtual = Date.now();
            let inicioAtual;
            if (periodo === 'mes') {
                inicioAtual = new Date(hoje.getFullYear(), hoje.getMonth(), 1).getTime();
            } else if (periodo === 'tudo') {
                inicioAtual = 0;
            } else {
                const d = new Date(hoje); d.setDate(d.getDate() - (periodo - 1));
                inicioAtual = d.getTime();
            }
            let inicioAnterior = null, fimAnterior = null;
            if (periodo === 'mes') {
                fimAnterior = inicioAtual - 1;
                inicioAnterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1).getTime();
            } else if (periodo !== 'tudo') {
                const duracao = fimAtual - inicioAtual;
                fimAnterior = inicioAtual - 1;
                inicioAnterior = fimAnterior - duracao;
            }
            return { inicioAtual, fimAtual, inicioAnterior, fimAnterior };
        }

        function obterPedidosPeriodo(periodo, { anterior = false, incluirCancelados = false } = {}) {
            const { inicioAtual, fimAtual, inicioAnterior, fimAnterior } = calcularIntervalosPeriodo(periodo);
            const base = incluirCancelados ? historicoPedidos : historicoPedidos.filter(p => p.status !== 'Cancelado');
            if (anterior) {
                if (inicioAnterior === null) return [];
                return base.filter(p => pedidoNoIntervalo(p, inicioAnterior, fimAnterior));
            }
            return base.filter(p => pedidoNoIntervalo(p, inicioAtual, fimAtual));
        }

        function construirBucketsDias(pedidosPeriodo, periodo) {
            const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
            let dataInicio;
            if (periodo === 'tudo') {
                if (!pedidosPeriodo.length) return [hoje];
                const tempos = pedidosPeriodo.map(p => p.id).filter(Boolean);
                dataInicio = tempos.length ? new Date(Math.min(...tempos)) : hoje;
                dataInicio.setHours(0, 0, 0, 0);
            } else if (periodo === 'mes') {
                dataInicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
            } else {
                dataInicio = new Date(hoje);
                dataInicio.setDate(dataInicio.getDate() - (periodo - 1));
            }
            const dias = [];
            let cursor = new Date(dataInicio);
            let protecao = 0;
            while (cursor <= hoje && protecao < 400) { dias.push(new Date(cursor)); cursor.setDate(cursor.getDate() + 1); protecao++; }
            return dias;
        }

        function calcularPrimeiraCompraPorCliente() {
            const mapa = {};
            historicoPedidos.filter(p => p.status !== 'Cancelado').forEach(p => {
                const chave = p.clienteId || p.whatsapp || p.clienteNome;
                if (!chave) return;
                if (!mapa[chave] || (p.id || 0) < mapa[chave].id) mapa[chave] = { id: p.id || 0, data: p.data };
            });
            return mapa;
        }

        // Conta quantos clientes, dentro de uma lista de pedidos já filtrada por período,
        // estão fazendo a sua primeira compra de todos os tempos nesse período.
        function contarNovosClientes(pedidosPeriodo, primeiraCompra) {
            const idsPeriodo = new Set(pedidosPeriodo.map(p => p.clienteId || p.whatsapp || p.clienteNome));
            let total = 0;
            idsPeriodo.forEach(chave => {
                const info = primeiraCompra[chave];
                if (info && pedidosPeriodo.some(p => (p.clienteId || p.whatsapp || p.clienteNome) === chave && p.id === info.id)) total++;
            });
            return total;
        }

        function extrairBairroPedido(p) {
            // Pedido de retirada na loja não tem bairro/endereço — mas isso não significa
            // que o dado está "faltando": é uma categoria própria, então mostramos como tal.
            if (p.tipoEntrega === 'retirada') return 'Retirada na loja';

            // Tenta extrair bairro de várias fontes
            
            // 1. Campo direto de bairro (se existir)
            if (p.bairro) return p.bairro.trim();
            
            // 2. Tenta extrair do endereço (formato: "Rua X - Bairro")
            if (p.endereco) {
                const partes = p.endereco.split(' - ');
                if (partes.length > 1) {
                    const bairro = partes[partes.length - 1].trim();
                    if (bairro && bairro.length > 0) return bairro;
                }
                
                // 3. Se não conseguir com " - ", tenta com ","
                const partesVirgula = p.endereco.split(',');
                if (partesVirgula.length > 1) {
                    const bairro = partesVirgula[partesVirgula.length - 1].trim();
                    if (bairro && bairro.length > 0 && bairro.toLowerCase() !== 'brasil') return bairro;
                }
            }
            
            // 4. Usa o nome da cidade como fallback
            if (p.cidade) return p.cidade;
            
            // 5. Último recurso: genérico
            return null;
        }

        function desenharChartRelatorios(canvasId, tipo, labels, datasets, horizontal) {
            const canvas = document.getElementById(canvasId);
            if (!canvas || typeof Chart === 'undefined') return;
            if (relatoriosCharts[canvasId]) relatoriosCharts[canvasId].destroy();
            const semDados = !labels.length || datasets.every(ds => (ds.data || []).every(v => !v));
            // O painel admin usa tema claro (creme) — o Chart.js desenha em <canvas>, então não é afetado
            // pelo CSS que escurece o texto do resto do painel. Por isso as cores aqui são navy escuro, não branco.
            const corTexto = 'rgba(22,35,61,0.82)';
            const corGrade = 'rgba(22,35,61,0.10)';
            const opcoes = {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: tipo === 'doughnut', labels: { color: corTexto, font: { size: 12, weight: '600' } } } },
                scales: tipo === 'doughnut' ? {} : {
                    x: { ticks: { color: corTexto, autoSkip: true, maxTicksLimit: 12, font: { size: 12, weight: '600' } }, grid: { color: corGrade } },
                    y: { ticks: { color: corTexto, font: { size: 12, weight: '600' } }, grid: { color: corGrade }, beginAtZero: true }
                }
            };
            if (horizontal) opcoes.indexAxis = 'y';
            relatoriosCharts[canvasId] = new Chart(canvas.getContext('2d'), {
                type: tipo,
                data: { labels: semDados ? [] : labels, datasets: semDados ? [] : datasets },
                options: opcoes
            });
        }

        function definirBotaoPeriodoAtivo() {
            document.querySelectorAll('#relatorios-periodo-btns .periodo-btn').forEach(b => {
                const ativo = String(b.dataset.dias) === String(relatoriosPeriodoAtual);
                b.classList.toggle('bg-blue-700', ativo);
                b.classList.toggle('text-white', ativo);
                b.classList.toggle('bg-blue-900/40', !ativo);
                b.classList.toggle('text-white/80', !ativo);
            });
        }

        function definirPeriodoRelatorios(periodo) {
            relatoriosPeriodoAtual = periodo;
            renderRelatoriosAdmin();
        }

        function alternarOrdemClientes(ordem) {
            relatoriosOrdemClientes = ordem;
            const btnQtd = document.getElementById('btn-ordem-qtd'), btnValor = document.getElementById('btn-ordem-valor');
            if (btnQtd) btnQtd.className = 'text-[11px] px-2 py-1 rounded ' + (ordem === 'qtd' ? 'bg-blue-900/40 text-blue-300' : 'text-white/50');
            if (btnValor) btnValor.className = 'text-[11px] px-2 py-1 rounded ' + (ordem === 'valor' ? 'bg-blue-900/40 text-blue-300' : 'text-white/50');
            renderRankingClientes();
        }

        function renderRankingClientes() {
            const pedidos = relatoriosPedidosAtuais;
            const mapa = {};
            pedidos.forEach(p => {
                const chave = p.clienteId || p.whatsapp || p.clienteNome;
                if (!chave) return;
                if (!mapa[chave]) { const nomeBruto = (p.clienteNome || p.cliente || '').trim(); const partesNome = nomeBruto ? nomeBruto.split(/\s+/).filter(Boolean) : []; const nomeCurto = partesNome.length > 1 ? `${partesNome[0]} ${partesNome[partesNome.length - 1]}` : (partesNome[0] || ''); const identificador = nomeCurto || (p.whatsapp ? `Cliente (${p.whatsapp})` : 'Cliente sem nome'); mapa[chave] = { id: chave, nome: identificador, nomeCompleto: nomeBruto || identificador, whatsapp: p.whatsapp || '', qtd: 0, total: 0 }; }
                mapa[chave].qtd += 1;
                mapa[chave].total += (p.total || 0);
            });
            let ranking = Object.values(mapa);
            ranking.sort((a, b) => relatoriosOrdemClientes === 'valor' ? b.total - a.total : b.qtd - a.qtd);
            ranking = ranking.slice(0, 10);
            const container = document.getElementById('rel-lista-clientes');
            if (!container) return;
            container.innerHTML = ranking.length ? ranking.map((c, i) => `<div class="flex items-center justify-between bg-[#16243c] rounded-lg px-3 py-2 text-sm gap-2 flex-wrap"><span class="text-white/80 truncate"><span class="text-blue-400 font-bold">#${i + 1}</span> ${c.nome}</span><span class="flex items-center gap-2 flex-wrap"><span class="text-white/70 text-xs whitespace-nowrap">${c.qtd} pedido${c.qtd > 1 ? 's' : ''} · <span class="text-emerald-400 font-semibold">R$ ${c.total.toFixed(2)}</span></span><button onclick="abrirModalCupomCliente('${c.id}', '${(c.nomeCompleto || c.nome).replace(/'/g, "\\'")}', '${c.whatsapp || ''}')" class="bg-blue-600/60 hover:bg-blue-500 text-white px-2 py-1 rounded-lg text-xs font-semibold transition-all"><i class="ph ph-gift mr-1"></i> Oferecer</button></span></div>`).join('') : `<p class="text-center text-white/50 text-sm py-4">Nenhum pedido no período.</p>`;
        }

        function renderListaBairros() {
            const pedidos = relatoriosPedidosAtuais;
            const mapa = {};
            let totalComBairro = 0;
            
            pedidos.forEach(p => {
                const bairro = extrairBairroPedido(p);
                if (!bairro) {
                    // Conta pedidos sem bairro
                    mapa['[Bairro não informado]'] = (mapa['[Bairro não informado]'] || 0) + 1;
                } else {
                    // Se tiver cidade, adiciona; se não, só o bairro
                    const chave = p.cidade && p.cidade !== bairro ? `${bairro} - ${p.cidade}` : bairro;
                    mapa[chave] = (mapa[chave] || 0) + 1;
                    totalComBairro++;
                }
            });
            
            const ranking = Object.entries(mapa)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 15); // Mostra até 15 em vez de 10
            
            const total = pedidos.length || 1;
            const container = document.getElementById('rel-lista-bairros');
            if (!container) return;
            
            if (ranking.length === 0) {
                container.innerHTML = `<p class="text-center text-white/50 text-sm py-4">Sem dados de bairro/região no período.</p>`;
                return;
            }
            
            container.innerHTML = ranking.map(([nome, qtd], i) => {
                const percentual = ((qtd / total) * 100).toFixed(0);
                const barraWidth = Math.max(20, Math.min(100, percentual * 1.5)); // Barra visual
                const corNome = nome === '[Bairro não informado]' ? 'text-white/50 italic' : (nome === 'Retirada na loja' ? 'text-amber-300' : 'text-white/80');
                const corBarra = nome === '[Bairro não informado]' ? 'bg-gray-600/40' : (nome === 'Retirada na loja' ? 'bg-amber-500/60' : 'bg-blue-600/60');
                const icone = nome === 'Retirada na loja' ? '<i class="nxi-lu-store mr-1"></i>' : '';
                
                return `<div class="space-y-1">
                    <div class="flex items-center justify-between">
                        <span class="text-sm"><span class="text-blue-400 font-bold">#${i + 1}</span> <span class="${corNome}">${icone}${nome}</span></span>
                        <span class="text-white/70 text-xs font-semibold">${qtd} ped · ${percentual}%</span>
                    </div>
                    <div class="h-2 bg-black/30 rounded-full overflow-hidden">
                        <div class="${corBarra} h-full rounded-full transition-all" style="width: ${barraWidth}%"></div>
                    </div>
                </div>`;
            }).join('');
        }

        // Monta o texto "+12% vs. período anterior" (ou "-8%", "novo", etc) para os cards de KPI.
        // Quanto maior é considerado melhor por padrão; passe inverterCor=true para métricas onde
        // "maior" é ruim (ex: taxa de cancelamento), invertendo o verde/vermelho.
        function formatarDelta(atual, anterior, inverterCor) {
            if (anterior === null) return '';
            if (anterior === 0) {
                if (atual === 0) return '<span class="text-white/40">sem dados no período anterior</span>';
                return `<span class="${inverterCor ? 'text-red-400' : 'text-emerald-400'}">novo vs. período anterior</span>`;
            }
            const variacao = ((atual - anterior) / anterior) * 100;
            const positivo = variacao >= 0;
            const bom = inverterCor ? !positivo : positivo;
            const cor = variacao === 0 ? 'text-white/40' : (bom ? 'text-emerald-400' : 'text-red-400');
            const seta = variacao === 0 ? '' : (positivo ? '▲ ' : '▼ ');
            return `<span class="${cor}">${seta}${positivo ? '+' : ''}${variacao.toFixed(0)}% vs. período anterior</span>`;
        }

        function renderGraficoHorarioPico(pedidos) {
            const contagem = new Array(24).fill(0);
            pedidos.forEach(p => {
                if (!p.hora) return;
                const h = parseInt(p.hora.split(':')[0], 10);
                if (!isNaN(h) && h >= 0 && h < 24) contagem[h]++;
            });
            const labels = contagem.map((_, h) => `${String(h).padStart(2, '0')}h`);
            desenharChartRelatorios('chart-horario-pico', 'bar', labels, [{ label: 'Pedidos', data: contagem, backgroundColor: '#22d3ee' }]);
        }

        // Clientes que já compraram antes, mas estão sem pedidos há mais de `diasLimite` dias.
        // Independe do seletor de período: sempre olha para o histórico completo.
        function calcularClientesSumidos(diasLimite) {
            diasLimite = diasLimite || 30;
            const mapa = {};
            historicoPedidos.filter(p => p.status !== 'Cancelado').forEach(p => {
                const chave = p.clienteId || p.whatsapp || p.clienteNome;
                if (!chave) return;
                if (!mapa[chave]) mapa[chave] = { nome: p.clienteNome || p.cliente || 'Cliente', whatsapp: p.whatsapp || '', ultimoPedidoId: 0, qtd: 0, total: 0 };
                mapa[chave].qtd += 1;
                mapa[chave].total += (p.total || 0);
                if ((p.id || 0) > mapa[chave].ultimoPedidoId) mapa[chave].ultimoPedidoId = p.id || 0;
            });
            const agora = Date.now();
            const limiteMs = diasLimite * 24 * 60 * 60 * 1000;
            return Object.values(mapa)
                .filter(c => c.ultimoPedidoId && (agora - c.ultimoPedidoId) >= limiteMs)
                .map(c => ({ ...c, diasSemPedido: Math.floor((agora - c.ultimoPedidoId) / (24 * 60 * 60 * 1000)) }))
                .sort((a, b) => b.diasSemPedido - a.diasSemPedido);
        }

        // ===== SISTEMA DE CUPOM PARA CLIENTES SUMIDOS =====
        let _czkClienteSumidoAtual = { id: '', nome: '', whatsapp: '' };
        
        function abrirModalCupomCliente(clienteId, clienteNome, clienteWhatsapp) {
            _czkClienteSumidoAtual = { id: clienteId, nome: clienteNome, whatsapp: clienteWhatsapp };
            document.getElementById('cupom-cliente-nome').textContent = clienteNome;
            document.getElementById('cupom-cliente-whats').textContent = clienteWhatsapp ? `📱 ${clienteWhatsapp}` : '(Sem WhatsApp cadastrado)';
            document.getElementById('cupom-tipo').value = 'desconto';
            document.getElementById('cupom-valor').value = '15';
            document.getElementById('cupom-cliente-mensagem').value = '';
            document.getElementById('cupom-canal-envio').value = '';
            
            // Reset dos botões de canal
            document.getElementById('btn-whatsapp').classList.remove('border-white');
            document.getElementById('btn-notificacao').classList.remove('border-white');
            document.getElementById('btn-whatsapp').classList.add('border-green-600', 'bg-green-600/60');
            document.getElementById('btn-notificacao').classList.add('border-blue-700/40', 'bg-blue-700/40');
            
            // Mostrar/ocultar campo de valor baseado no tipo
            atualizarCampoValorCupom();
            
            // Abrir modal
            document.getElementById('czk-modal-cupom-cliente').style.display = 'flex';
        }

        function fecharModalCupomCliente() {
            document.getElementById('czk-modal-cupom-cliente').style.display = 'none';
            _czkClienteSumidoAtual = { id: '', nome: '', whatsapp: '' };
        }

        function atualizarCampoValorCupom() {
            const tipo = document.getElementById('cupom-tipo').value;
            const container = document.getElementById('cupom-valor-container');
            const brindeContainer = document.getElementById('cupom-brinde-container');
            const freteInfo = document.getElementById('cupom-frete-info');
            
            if (tipo === 'desconto') {
                container.innerHTML = `<label class="text-xs text-white/70 font-semibold block mb-2">Percentual (%):</label>
                    <input type="number" id="cupom-valor" min="5" max="100" value="15" class="w-full rounded-lg p-2 text-sm bg-blue-900/30 border border-blue-700/40 text-white">`;
            } else if (tipo === 'cupom') {
                container.innerHTML = `<label class="text-xs text-white/70 font-semibold block mb-2">Código do cupom:</label>
                    <input type="text" id="cupom-valor" placeholder="Ex: VOLTANDO15" class="w-full rounded-lg p-2 text-sm bg-blue-900/30 border border-blue-700/40 text-white">`;
            } else {
                container.innerHTML = '';
            }

            if (brindeContainer) {
                if (tipo === 'brinde') {
                    brindeContainer.classList.remove('hidden');
                    const sel = document.getElementById('cupom-brinde-item');
                    if (sel) sel.innerHTML = produtos.map(p => `<option value="${p.id}" data-nome="${(p.nome || '').replace(/"/g, '&quot;')}" data-preco="${p.preco}">${p.nome} (R$ ${Number(p.preco).toFixed(2)})</option>`).join('');
                } else {
                    brindeContainer.classList.add('hidden');
                }
            }
            if (freteInfo) freteInfo.classList.toggle('hidden', tipo !== 'frete');
        }

        function selecionarCanalEnvio(canal) {
            const canalInput = document.getElementById('cupom-canal-envio');
            const btnWhatsapp = document.getElementById('btn-whatsapp');
            const btnNotificacao = document.getElementById('btn-notificacao');
            
            canalInput.value = canal;
            
            if (canal === 'whatsapp') {
                btnWhatsapp.classList.add('border-white', 'bg-green-500');
                btnWhatsapp.classList.remove('border-green-600', 'bg-green-600/60');
                btnNotificacao.classList.remove('border-white', 'bg-blue-600');
                btnNotificacao.classList.add('border-blue-700/40', 'bg-blue-700/40');
            } else {
                btnNotificacao.classList.add('border-white', 'bg-blue-600');
                btnNotificacao.classList.remove('border-blue-700/40', 'bg-blue-700/40');
                btnWhatsapp.classList.remove('border-white', 'bg-green-500');
                btnWhatsapp.classList.add('border-green-600', 'bg-green-600/60');
            }
        }

        function confirmarEnvioCupom() {
            const tipo = document.getElementById('cupom-tipo').value;
            const valorEl = document.getElementById('cupom-valor');
            const valor = valorEl ? valorEl.value : '';
            const mensagem = document.getElementById('cupom-cliente-mensagem').value;
            const canal = document.getElementById('cupom-canal-envio').value;
            
            if (!canal) {
                return czkAlert('⚠️ Selecione uma forma de envio (WhatsApp ou Notificação)');
            }

            let itemBrinde = null;
            if (tipo === 'brinde') {
                const sel = document.getElementById('cupom-brinde-item');
                if (!sel || !sel.value) return czkAlert('⚠️ Selecione o item que será dado de brinde.');
                const opt = sel.options[sel.selectedIndex];
                itemBrinde = { id: sel.value, nome: opt.dataset.nome, preco: parseFloat(opt.dataset.preco) || 0 };
            } else if ((tipo === 'desconto' || tipo === 'cupom') && !valor) {
                return czkAlert('⚠️ Preencha o valor/código do cupom');
            }
            
            // Montar mensagem de confirmação
            let tipoLabel = 'Desconto de ' + valor + '%';
            if (tipo === 'cupom') tipoLabel = 'Cupom: ' + valor;
            else if (tipo === 'brinde') tipoLabel = `Brinde/Cortesia: ${itemBrinde.nome}`;
            else if (tipo === 'frete') tipoLabel = 'Frete grátis (1 uso, no próximo pedido)';
            
            let canalLabel = canal === 'whatsapp' ? '📱 WhatsApp' : '🔔 Notificação';
            
            let msgConfirm = `Enviar para ${_czkClienteSumidoAtual.nome}?\n\n`;
            msgConfirm += `📦 Tipo: ${tipoLabel}\n`;
            msgConfirm += `📤 Via: ${canalLabel}`;
            if (mensagem) msgConfirm += `\n💬 Mensagem: "${mensagem}"`;
            if (tipo === 'frete' || tipo === 'brinde' || tipo === 'desconto') msgConfirm += `\n\n✅ Isso é aplicado sozinho: assim que o cliente abrir o app, ele vê o aviso e o benefício já entra no pedido dele.`;
            
            window._czkCupomParaEnviar = { 
                clienteId: _czkClienteSumidoAtual.id,
                clienteNome: _czkClienteSumidoAtual.nome,
                clienteWhatsapp: _czkClienteSumidoAtual.whatsapp,
                tipo, valor, itemBrinde, mensagem, canal 
            };
            
            // Fechar modal e processar o envio na hora, sem precisar clicar em nada no meio do caminho.
            fecharModalCupomCliente();
            executarEnvioCupom();
        }

        async function executarEnvioCupom() {
            const cupom = window._czkCupomParaEnviar;
            if (!cupom) return;
            
            try {
                // Frete grátis e brinde viram uma oferta pessoal de verdade, aplicada sozinha
                // pro cliente certo (por clienteId) assim que ele entra no app — não depende
                // de código digitado. Desconto/cupom continuam só como mensagem por enquanto.
                if (cupom.tipo === 'frete' || cupom.tipo === 'brinde' || cupom.tipo === 'desconto') {
                    // Se já existia uma oferta pessoal não usada pra esse cliente, ela é substituída pela nova
                    ofertasPessoais = ofertasPessoais.filter(o => !(o.clienteId === cupom.clienteId && !o.usada));
                    ofertasPessoais.push({
                        id: Date.now(),
                        clienteId: cupom.clienteId,
                        clienteNome: cupom.clienteNome,
                        whatsapp: cupom.clienteWhatsapp || '',
                        tipo: cupom.tipo === 'frete' ? 'frete_gratis' : (cupom.tipo === 'brinde' ? 'brinde' : 'desconto_pessoal'),
                        itemBrinde: cupom.itemBrinde || null,
                        percentual: cupom.tipo === 'desconto' ? (parseFloat(cupom.valor) || 0) : null,
                        mensagem: cupom.mensagem || '',
                        usada: false,
                        popupVisto: false,
                        criadoEm: Date.now()
                    });
                    czkSave("czk_ofertas_pessoais", ofertasPessoais);
                }

                let mensagemSucesso = `✅ Oferta enviada para ${cupom.clienteNome}!`;
                
                if (cupom.canal === 'whatsapp') {
                    fecharModalCupomCliente();
                    if (!cupom.clienteWhatsapp) {
                        czkAlert(`⚠️ ${cupom.clienteNome} não tem WhatsApp cadastrado, então não dá pra abrir a conversa. O benefício já foi salvo e será aplicado quando ele entrar no app.`, () => {
                            renderListaClientesSumidos();
                            renderRankingClientes();
                        });
                        return;
                    }
                    const textoWhatsapp = encodeURIComponent(
                        `Olá ${cupom.clienteNome}! 👋\n\n` +
                        `Sentimos sua falta! Preparamos uma oferta especial para você:\n\n` +
                        `🎁 ${cupom.tipo === 'desconto' ? '💰 Desconto de ' + cupom.valor + '%' : 
                               cupom.tipo === 'cupom' ? '🎟️ Cupom: ' + cupom.valor : 
                               cupom.tipo === 'brinde' ? '🎁 Brinde cortesia: ' + (cupom.itemBrinde ? cupom.itemBrinde.nome : '') : 
                               '🚚 Frete grátis no seu próximo pedido'}\n\n` +
                        (cupom.mensagem ? `${cupom.mensagem}\n\n` : '') +
                        `Abra o app pra conferir! 😋`
                    );
                    // Vai direto pro WhatsApp, sem nenhuma janela de confirmação no meio do caminho.
                    const linkCupomWhats = `https://wa.me/${(cupom.clienteWhatsapp || '').replace(/\D/g, '')}?text=${textoWhatsapp}`;
                    const abaCupomWhats = window.open(linkCupomWhats, '_blank');
                    if(!abaCupomWhats) window.location.href = linkCupomWhats;
                    renderListaClientesSumidos(); // Recarregar lista
                    renderRankingClientes();
                    return;
                }
                
                // Notificação: aqui sim mostra a confirmação de que foi enviado, com OK pro lojista fechar.
                mensagemSucesso += ` via Notificação`;
                fecharModalCupomCliente();
                czkAlert(mensagemSucesso, () => {
                    renderListaClientesSumidos(); // Recarregar lista
                    renderRankingClientes();
                });
                
            } catch (erro) {
                czkAlert('❌ Erro ao enviar oferta:\n\n' + erro.message);
            }
        }

        // Retorna a oferta pessoal ativa (frete grátis ou brinde) de um cliente, se houver.
        function getOfertaAtivaCliente(clienteId) {
            if (!clienteId) return null;
            return ofertasPessoais.find(o => o.clienteId === clienteId && !o.usada) || null;
        }

        // Roda quando o cliente entra no app: mostra o popup (só na primeira vez) + o banner
        // persistente, e já adiciona o brinde no carrinho automaticamente.
        function verificarOfertaPessoalCliente() {
            const banner = document.getElementById('czk-banner-oferta-pessoal');
            if (!banner || !clienteAtual) return;
            const oferta = getOfertaAtivaCliente(getClienteId());

            if (!oferta) { banner.classList.add('hidden'); banner.innerHTML = ''; return; }

            if (oferta.tipo === 'brinde' && oferta.itemBrinde) {
                const jaNoCarrinho = carrinho.some(i => i.ofertaId === oferta.id);
                if (!jaNoCarrinho) {
                    carrinho.push({ id: `oferta-${oferta.id}`, ofertaId: oferta.id, nome: `${oferta.itemBrinde.nome} (cortesia 🎁 - oferta especial)`, preco: 0, quantidade: 1, categoria: 'brinde' });
                    atualizarTotal();
                }
            }

            const textoOferta = oferta.tipo === 'frete_gratis'
                ? '🚚 Você ganhou <strong>frete grátis</strong> no seu próximo pedido!'
                : oferta.tipo === 'desconto_pessoal'
                ? `💰 Você ganhou <strong>${oferta.percentual}% de desconto</strong> no seu próximo pedido!`
                : `🎁 Você ganhou um brinde: <strong>${oferta.itemBrinde ? oferta.itemBrinde.nome : 'Cortesia'}</strong> — já está no seu carrinho!`;

            banner.classList.remove('hidden');
            banner.innerHTML = `<div class="czk-banner-neon czk-neon-rosa bg-gradient-to-r from-pink-600/90 to-rose-600/90 flex items-center gap-2 text-white"><i class="ph ph-gift czk-banner-neon-icon"></i><span class="flex-1">${textoOferta}</span><button onclick="abrirModalCarrinho()" class="czk-banner-neon-btn bg-white/20 hover:bg-white/30 rounded-lg font-bold whitespace-nowrap">Ver carrinho</button></div>`;

            if (!oferta.popupVisto) {
                oferta.popupVisto = true;
                czkSave("czk_ofertas_pessoais", ofertasPessoais);
                setTimeout(() => {
                    let textoPopup;
                    if (oferta.tipo === 'frete_gratis') textoPopup = '🚚 Parabéns! Você ganhou frete grátis no seu próximo pedido. O desconto entra sozinho na hora de fechar o carrinho.';
                    else if (oferta.tipo === 'desconto_pessoal') textoPopup = `💰 Parabéns! Você ganhou ${oferta.percentual}% de desconto no seu próximo pedido. Ele é aplicado sozinho na hora de fechar o carrinho.`;
                    else textoPopup = `🎁 Parabéns! Você ganhou de brinde: ${oferta.itemBrinde ? oferta.itemBrinde.nome : 'uma cortesia'}. Ele já foi adicionado ao seu carrinho!`;
                    czkAlert(textoPopup);
                }, 500);
            }
        }

        // Regras de validade compartilhadas por qualquer lugar que precise checar se um
        // cupom geral ainda pode ser usado/mostrado (ativo, dentro da validade, não esgotado).
        function cupomAindaValido(c) {
            if (!c || c.ativo === false) return false;
            if (c.usosMax && (c.usosCount || 0) >= c.usosMax) return false;
            if (c.validade) {
                const hoje = new Date(); hoje.setHours(0,0,0,0);
                const validadeFim = new Date(c.validade + "T23:59:59");
                if (hoje > validadeFim) return false;
            }
            return true;
        }

        // Igual a getCupomDestaqueApp, mas devolve TODOS os cupons gerais (marcados
        // "destaqueApp") ainda válidos, não só o mais recente — permitindo empilhar mais
        // de um (ex: mandou um cupom geral de frete grátis, depois um de brinde, depois um
        // de porcentagem, todos ativos ao mesmo tempo) do mesmo jeito que os cupons
        // pessoais. Ordenado do mais antigo pro mais recente (ordem de envio). Cupons que o
        // cliente já fechou manualmente nesta sessão do app não voltam a aparecer.
        function getCuponsDestaqueAppAtivos() {
            return cupons
                .filter(c => c.destaqueApp !== false && cupomAindaValido(c) && !cupomsGeraisDescartadosSessao.includes((c.codigo || '').toUpperCase()))
                .sort((a, b) => (a.enviadoEm || 0) - (b.enviadoEm || 0));
        }
        // Fechar um cupom geral não tem, como o pessoal, um "envio" salvo pra marcar como
        // descartado — então guardamos os códigos fechados só durante essa sessão do app
        // (zera se o cliente recarregar a página, igual sempre funcionou o banner geral).
        let cupomsGeraisDescartadosSessao = [];

        // Escolhe o cupom geral (destaqueApp) mais recente pra usos que só precisam de UM
        // cupom (ex: lembrete fixo dentro do carrinho) — o banner no topo do app usa
        // getCuponsDestaqueAppAtivos() acima pra poder mostrar mais de um empilhado.
        function getCupomDestaqueApp() {
            const ativos = getCuponsDestaqueAppAtivos();
            return ativos.length ? ativos[ativos.length - 1] : null;
        }

        // Retorna o envio direcionado (cupom mandado especificamente pra esse cliente,
        // pelo nome ou WhatsApp dele) mais recente ainda não descartado, se o cupom
        // continuar válido.
        function getEnvioCupomClienteAtivo(clienteId) {
            if (!clienteId) return null;
            const envio = [...cupomEnviosClientes].reverse().find(e => e.clienteId === clienteId && !e.descartado);
            if (!envio) return null;
            const cupom = cupons.find(c => (c.codigo || '').toUpperCase() === (envio.cupomCodigo || '').toUpperCase());
            if (!cupom || !cupomAindaValido(cupom)) return null;
            return { envio, cupom };
        }

        // Igual a getEnvioCupomClienteAtivo, mas devolve TODOS os cupons pessoais ainda
        // ativos (não descartados) pra esse cliente, não só o mais recente. Isso permite
        // mostrar, por exemplo, o cupom de frete grátis mandado antes junto com o cupom de
        // brinde mandado depois, um embaixo do outro. Ordenado do mais antigo pro mais
        // recente (ordem em que foram enviados).
        function getEnviosCupomClienteAtivos(clienteId, incluirDescartados) {
            if (!clienteId) return [];
            return cupomEnviosClientes
                .filter(e => e.clienteId === clienteId && (incluirDescartados || !e.descartado))
                .map(envio => {
                    const cupom = cupons.find(c => (c.codigo || '').toUpperCase() === (envio.cupomCodigo || '').toUpperCase());
                    return (cupom && cupomAindaValido(cupom)) ? { envio, cupom } : null;
                })
                .filter(Boolean)
                .sort((a, b) => (a.envio.enviadoEm || '').localeCompare(b.envio.enviadoEm || ''));
        }

        // Monta o HTML de um banner de cupom. `compacto` deixa o banner com metade do
        // tamanho (usado quando há mais de um cupom empilhado, pessoal OU geral).
        // `comMargem` adiciona um espacinho acima, pra separar de um banner anterior.
        // `onCloseJs` é a chamada JS exata a rodar no clique do ✕ (varia se é um cupom
        // pessoal ou geral, já que cada um é "descartado" de um jeito diferente).
        function montarHtmlBannerCupom(cupom, pessoal, compacto, comMargem, onCloseJs) {
            let texto;
            if (cupom.tipo === 'frete') texto = `🚚 Cupom <strong>${cupom.codigo}</strong>: frete grátis no seu pedido!`;
            else if (cupom.tipo === 'brinde') texto = `🎁 Cupom <strong>${cupom.codigo}</strong>: ganhe ${cupom.itemBrinde ? cupom.itemBrinde.nome : 'um brinde'}!`;
            else if (cupom.tipo === 'fixo') texto = `💰 Cupom <strong>${cupom.codigo}</strong>: R$ ${Number(cupom.valor||0).toFixed(2)} de desconto!`;
            else texto = `💰 Cupom <strong>${cupom.codigo}</strong>: ${cupom.valor || 0}% de desconto!`;
            if (pessoal) texto = `🎉 Cupom especial pra você! ` + texto;

            const classeCompacta = compacto ? ' czk-banner-neon-compact' : '';
            const estiloMargem = comMargem ? ' style="margin-top:8px;"' : '';
            return `<div class="czk-banner-neon czk-neon-verde bg-gradient-to-r from-emerald-600/90 to-teal-600/90 flex items-center gap-2 text-white${classeCompacta}"${estiloMargem}><i class="ph ph-tag czk-banner-neon-icon"></i><span class="flex-1">${texto}</span><button onclick="aplicarCupomDestaqueApp('${cupom.codigo.replace(/'/g, "\\'")}')" class="czk-banner-neon-btn bg-white/20 hover:bg-white/30 rounded-lg font-bold whitespace-nowrap">Usar agora</button><button onclick="${onCloseJs}" class="text-white/70 hover:text-white text-2xl leading-none">&times;</button></div>`;
        }

        function verificarCupomPublicoDestaque() {
            const banner = document.getElementById('czk-banner-cupom-publico');
            if (!banner) return;

            // Prioridade 1: cupom(ns) que o lojista mandou especificamente pra esse cliente.
            // Se tiver mais de um ativo (ex: mandou um segundo cupom sem o cliente ter
            // descartado o primeiro), mostra os dois empilhados em sequência de envio, cada
            // um com metade do tamanho padrão pra caberem no espaço de um banner só.
            const alvosPessoais = clienteAtual ? getEnviosCupomClienteAtivos(getClienteId()) : [];

            if (alvosPessoais.length) {
                const compacto = alvosPessoais.length > 1;
                banner.classList.remove('hidden');
                banner.innerHTML = alvosPessoais.map((alvo, i) => montarHtmlBannerCupom(alvo.cupom, true, compacto, i > 0, `fecharBannerCupomPublico('${alvo.envio.id}')`)).join('');

                // Mostra o popup de "você ganhou um cupom" pra cada envio ainda não visto,
                // um de cada vez (em sequência), sem repetir os que já foram vistos antes.
                const naoVistos = alvosPessoais.filter(a => !a.envio.popupVisto);
                if (naoVistos.length) {
                    naoVistos.forEach(a => { a.envio.popupVisto = true; });
                    czkSave("czk_cupom_envios", cupomEnviosClientes);
                    naoVistos.forEach((a, idx) => {
                        setTimeout(() => {
                            let textoPopup;
                            const cupom = a.cupom;
                            if (cupom.tipo === 'frete') textoPopup = `🎉 Você recebeu um cupom especial: ${cupom.codigo}! 🚚 Frete grátis no seu próximo pedido.`;
                            else if (cupom.tipo === 'brinde') textoPopup = `🎉 Você recebeu um cupom especial: ${cupom.codigo}! 🎁 Brinde: ${cupom.itemBrinde ? cupom.itemBrinde.nome : 'cortesia'}.`;
                            else textoPopup = `🎉 Você recebeu um cupom especial: ${cupom.codigo}! Aproveite o desconto no seu próximo pedido.`;
                            czkAlert(textoPopup);
                        }, 500 + idx * 700);
                    });
                }
                return;
            }

            // Prioridade 2: sem cupom pessoal ativo, cai pro(s) cupom(ns) de destaque geral do
            // app. Segue exatamente o mesmo protocolo dos pessoais: 1 cupom geral aparece no
            // tamanho padrão; 2 ou mais aparecem empilhados, cada um com metade do tamanho.
            const cuponsGerais = getCuponsDestaqueAppAtivos();
            if (cuponsGerais.length) {
                const compacto = cuponsGerais.length > 1;
                banner.classList.remove('hidden');
                banner.innerHTML = cuponsGerais.map((cupom, i) => montarHtmlBannerCupom(cupom, false, compacto, i > 0, `fecharBannerCupomGeralPublico('${cupom.codigo.replace(/'/g, "\\'")}')`)).join('');
                return;
            }

            banner.classList.add('hidden');
            banner.innerHTML = '';
        }

        // Fecha o banner de um cupom geral (destaqueApp). Como esse tipo de cupom não tem
        // um "envio" individual salvo, o descarte fica guardado só na sessão atual do app —
        // se sobrar outro cupom geral empilhado, ele volta a ocupar o tamanho padrão sozinho.
        function fecharBannerCupomGeralPublico(codigo) {
            const cod = (codigo || '').toUpperCase();
            if (cod && !cupomsGeraisDescartadosSessao.includes(cod)) cupomsGeraisDescartadosSessao.push(cod);
            verificarCupomPublicoDestaque();
        }

        // Fecha um banner específico. Se for um cupom enviado pessoalmente, marca esse
        // envio como descartado (pra não voltar a incomodar o cliente com ele) e re-renderiza
        // — se ainda sobrar outro cupom pessoal empilhado, ele volta a ocupar o tamanho padrão
        // sozinho.
        function fecharBannerCupomPublico(envioId) {
            if (envioId) {
                const envio = cupomEnviosClientes.find(e => String(e.id) === String(envioId));
                if (envio) { envio.descartado = true; czkSave("czk_cupom_envios", cupomEnviosClientes); }
                verificarCupomPublicoDestaque();
                return;
            }
            const banner = document.getElementById('czk-banner-cupom-publico');
            banner.classList.add('hidden');
            banner.innerHTML = '';
        }

        // Aplica o cupom em destaque sozinho (sem o cliente digitar) e abre o carrinho já com ele aplicado.
        function aplicarCupomDestaqueApp(codigo) {
            abrirModalCarrinho();
            setTimeout(() => {
                const input = document.getElementById("input-cupom");
                if (input) { input.value = codigo; aplicarCupom(); }
            }, 150);
        }

        // Marca a oferta pessoal do cliente como usada depois que o pedido é confirmado —
        // só se ela realmente foi aplicada nesse pedido (retirada não usa frete grátis, e se
        // o cliente removeu o brinde do carrinho antes de fechar, a oferta continua valendo).
        function consumirOfertaPessoalCliente(clienteId, pedido) {
            const oferta = getOfertaAtivaCliente(clienteId);
            if (!oferta || !pedido) return;
            if (oferta.tipo === 'frete_gratis' && pedido.tipoEntrega !== 'entrega') return;
            if (oferta.tipo === 'brinde') {
                const brindeAindaNoCarrinho = (pedido.itensOriginais || []).some(i => String(i.id) === `oferta-${oferta.id}`);
                if (!brindeAindaNoCarrinho) return;
            }
            if (oferta.tipo === 'desconto_pessoal') {
                if (pedido.cupomCodigo || !(pedido.descontoValor > 0)) return; // cliente usou um cupom digitado, ou não houve desconto nesse pedido
            }
            oferta.usada = true;
            oferta.usadaEm = Date.now();
            czkSave("czk_ofertas_pessoais", ofertasPessoais);
        }

        // Última checagem antes de enviar o pedido de verdade: roda toda vez que a tela
        // "Confira seu pedido" é (re)aberta e avisa, com um card piscando em neon, se o
        // cliente ainda tem algum benefício disponível e não incluído no pedido — um
        // cupom (frete grátis, desconto ou brinde) ou o brinde de cortesia que ele ganhou
        // e acabou removendo do carrinho sem querer. Se ele tocar em "Incluir no pedido",
        // o benefício é aplicado sozinho e esta mesma tela é atualizada com os novos
        // valores, pronta pra ele conferir e confirmar.
        function verificarOfertaPendenteConfirmacao() {
            const banner = document.getElementById('czk-banner-oferta-confirmacao');
            if (!banner) return;
            banner.classList.add('hidden');
            banner.innerHTML = '';
            if (modoMesaAtivo) return; // pedido de mesa: sem cupom de frete/desconto/brinde de delivery, como já combinado
            if (!clienteAtual) return;
            const clienteId = getClienteId();

            // 1) Cupom (enviado especificamente pra esse cliente, ou em destaque geral) que
            // ainda não foi digitado/aplicado no pedido.
            if (!cupomAplicado) {
                const alvoPessoal = getEnvioCupomClienteAtivo(clienteId);
                const cupom = alvoPessoal ? alvoPessoal.cupom : getCupomDestaqueApp();
                if (cupom) {
                    const sub = carrinho.reduce((s,i) => s + (i.preco * i.quantidade), 0);
                    if (!cupom.minimoPedido || sub >= cupom.minimoPedido) {
                        let texto;
                        if (cupom.tipo === 'frete') texto = `um cupom de <strong>frete grátis</strong> (${cupom.codigo})`;
                        else if (cupom.tipo === 'brinde') texto = `um cupom de <strong>brinde de cortesia</strong> (${cupom.codigo}${cupom.itemBrinde ? ': ' + cupom.itemBrinde.nome : ''})`;
                        else texto = `um cupom de <strong>desconto</strong> (${cupom.codigo})`;
                        banner.classList.remove('hidden');
                        banner.innerHTML = `<div class="czk-banner-neon czk-neon-verde bg-gradient-to-r from-emerald-600/90 to-teal-600/90 flex items-center gap-2 text-white rounded-xl p-3"><i class="ph ph-tag czk-banner-neon-icon"></i><span class="flex-1 text-sm">Ei, você tem ${texto}. Deseja incluir no pedido?</span><button onclick="incluirBeneficioNaConfirmacao('cupom', '${cupom.codigo.replace(/'/g, "\\'")}')" class="czk-banner-neon-btn bg-white/20 hover:bg-white/30 rounded-lg font-bold whitespace-nowrap text-xs px-3 py-2">Incluir</button></div>`;
                        return;
                    }
                }
            }

            // 2) Brinde de cortesia (oferta pessoal) que o cliente ganhou mas removeu do
            // carrinho — os benefícios de frete grátis/desconto pessoal são automáticos e
            // não dependem do carrinho, então só o brinde precisa desse aviso aqui.
            const oferta = getOfertaAtivaCliente(clienteId);
            if (oferta && oferta.tipo === 'brinde' && oferta.itemBrinde) {
                const jaNoCarrinho = carrinho.some(i => i.ofertaId === oferta.id);
                if (!jaNoCarrinho) {
                    banner.classList.remove('hidden');
                    banner.innerHTML = `<div class="czk-banner-neon czk-neon-rosa bg-gradient-to-r from-pink-600/90 to-rose-600/90 flex items-center gap-2 text-white rounded-xl p-3"><i class="ph ph-gift czk-banner-neon-icon"></i><span class="flex-1 text-sm">Ei, você tem um <strong>brinde de cortesia</strong> (${oferta.itemBrinde.nome}). Deseja incluir no pedido?</span><button onclick="incluirBeneficioNaConfirmacao('brinde', ${oferta.id})" class="czk-banner-neon-btn bg-white/20 hover:bg-white/30 rounded-lg font-bold whitespace-nowrap text-xs px-3 py-2">Incluir</button></div>`;
                }
            }
        }

        // Chamado ao tocar em "Incluir" no aviso acima: aplica o cupom ou repõe o brinde
        // no carrinho e, em seguida, refaz a tela de confirmação com os valores já
        // atualizados, para o cliente conferir e confirmar o pedido com o benefício incluso.
        function incluirBeneficioNaConfirmacao(tipo, valor) {
            if (tipo === 'cupom') {
                const input = document.getElementById("input-cupom");
                if (input) { input.value = valor; aplicarCupom(); }
            } else if (tipo === 'brinde') {
                const oferta = ofertasPessoais.find(o => String(o.id) === String(valor));
                if (oferta && oferta.itemBrinde && !carrinho.some(i => i.ofertaId === oferta.id)) {
                    carrinho.push({ id: `oferta-${oferta.id}`, ofertaId: oferta.id, nome: `${oferta.itemBrinde.nome} (cortesia 🎁 - oferta especial)`, preco: 0, quantidade: 1, categoria: 'brinde' });
                    atualizarTotal();
                }
            }
            if (!_czkPedidoPendente) return;
            const { metodo, dadosEndereco, dadosPagamentoExtra } = _czkPedidoPendente;
            abrirConfirmacaoPedido(metodo, dadosEndereco, dadosPagamentoExtra);
        }

        function renderListaClientesSumidos() {
            const container = document.getElementById('rel-lista-sumidos');
            if (!container) return;
            const sumidos = calcularClientesSumidos(30).slice(0, 20);
            if (!sumidos.length) { container.innerHTML = `<p class="text-center text-sm py-4" style="color:#111827;">Nenhum cliente sumido — todo mundo que já comprou fez pedido nos últimos 30 dias 🎉</p>`; return; }
            container.innerHTML = sumidos.map(c => {
                let corBadge = 'bg-yellow-900/40 text-yellow-300';
                if (c.diasSemPedido >= 90) corBadge = 'bg-red-900/40 text-red-300';
                else if (c.diasSemPedido >= 60) corBadge = 'bg-orange-900/40 text-orange-300';
                return `<div class="flex items-center justify-between bg-[#16243c] rounded-lg px-3 py-2 text-sm gap-2 flex-wrap">
                    <span class="text-white/80 flex-1"><i class="ph ph-user text-white/40 mr-1"></i>${c.nome}${c.whatsapp ? ` <span class="text-white/40 text-xs">· ${c.whatsapp}</span>` : ''}</span>
                    <span class="flex items-center gap-2 flex-wrap">
                        <span class="text-white/60 text-xs">${c.qtd} pedido${c.qtd > 1 ? 's' : ''} · R$ ${c.total.toFixed(2)}</span>
                        <span class="text-[11px] px-2 py-0.5 rounded-full font-semibold ${corBadge}">${c.diasSemPedido} dias</span>
                        <button onclick="abrirModalCupomCliente('${c.id}', '${c.nome}', '${c.whatsapp || ''}')" class="bg-blue-600/60 hover:bg-blue-500 text-white px-2 py-1 rounded-lg text-xs font-semibold transition-all">
                            <i class="ph ph-gift mr-1"></i> Oferecer
                        </button>
                    </span>
                </div>`;
            }).join('');
        }

        function renderRelatoriosAdmin() {
            czkCarregarChart(); // dispara o carregamento na primeira vez (não faz nada se já estiver carregado)
            if (typeof Chart === 'undefined') { setTimeout(renderRelatoriosAdmin, 200); return; }
            definirBotaoPeriodoAtivo();

            const pedidos = obterPedidosValidosPeriodo(relatoriosPeriodoAtual);
            relatoriosPedidosAtuais = pedidos;
            const pedidosAnteriores = obterPedidosPeriodo(relatoriosPeriodoAtual, { anterior: true });
            const semComparacao = relatoriosPeriodoAtual === 'tudo';

            const totalPedidos = pedidos.length;
            const faturamento = pedidos.reduce((acc, p) => acc + (p.total || 0), 0);
            const ticketMedio = totalPedidos ? faturamento / totalPedidos : 0;

            const totalPedidosAnt = pedidosAnteriores.length;
            const faturamentoAnt = pedidosAnteriores.reduce((acc, p) => acc + (p.total || 0), 0);
            const ticketMedioAnt = totalPedidosAnt ? faturamentoAnt / totalPedidosAnt : 0;

            const primeiraCompra = calcularPrimeiraCompraPorCliente();
            const novosClientes = contarNovosClientes(pedidos, primeiraCompra);
            const novosClientesAnt = contarNovosClientes(pedidosAnteriores, primeiraCompra);

            // Taxa de cancelamento: precisa considerar TODOS os pedidos do período (inclusive cancelados)
            const todosPedidosPeriodo = obterPedidosPeriodo(relatoriosPeriodoAtual, { incluirCancelados: true });
            const canceladosPeriodo = todosPedidosPeriodo.filter(p => p.status === 'Cancelado').length;
            const taxaCancelamento = todosPedidosPeriodo.length ? (canceladosPeriodo / todosPedidosPeriodo.length) * 100 : 0;
            const todosPedidosAnt = obterPedidosPeriodo(relatoriosPeriodoAtual, { anterior: true, incluirCancelados: true });
            const canceladosAnt = todosPedidosAnt.filter(p => p.status === 'Cancelado').length;
            const taxaCancelamentoAnt = todosPedidosAnt.length ? (canceladosAnt / todosPedidosAnt.length) * 100 : 0;

            const elNovos = document.getElementById('rel-kpi-novos-clientes');
            const elPedidos = document.getElementById('rel-kpi-pedidos');
            const elFat = document.getElementById('rel-kpi-faturamento');
            const elTicket = document.getElementById('rel-kpi-ticket');
            const elCancel = document.getElementById('rel-kpi-cancelamento');
            if (elNovos) elNovos.innerText = novosClientes;
            if (elPedidos) elPedidos.innerText = totalPedidos;
            if (elFat) elFat.innerText = 'R$ ' + faturamento.toFixed(2);
            if (elTicket) elTicket.innerText = 'R$ ' + ticketMedio.toFixed(2);
            if (elCancel) elCancel.innerText = taxaCancelamento.toFixed(0) + '%';

            // Bloco opcional de taxas: só calcula e mostra quando o checkbox "Taxas" está marcado
            const chkTaxas = document.getElementById('relatorios-mostrar-taxas');
            const blocoTaxas = document.getElementById('relatorios-kpis-taxas');
            if (blocoTaxas) {
                if (chkTaxas && chkTaxas.checked) {
                    const totalTaxaEntrega = pedidos.reduce((acc, p) => acc + (p.freteValor || 0), 0);
                    const totalSemEntrega = faturamento - totalTaxaEntrega;
                    const elTaxas = document.getElementById('rel-kpi-taxas');
                    const elLiquido = document.getElementById('rel-kpi-liquido');
                    if (elTaxas) elTaxas.innerText = 'R$ ' + totalTaxaEntrega.toFixed(2);
                    if (elLiquido) elLiquido.innerText = 'R$ ' + totalSemEntrega.toFixed(2);
                    blocoTaxas.classList.remove('hidden');
                } else {
                    blocoTaxas.classList.add('hidden');
                }
            }

            const elDeltaNovos = document.getElementById('rel-delta-novos-clientes');
            const elDeltaPedidos = document.getElementById('rel-delta-pedidos');
            const elDeltaFat = document.getElementById('rel-delta-faturamento');
            const elDeltaTicket = document.getElementById('rel-delta-ticket');
            const elDeltaCancel = document.getElementById('rel-delta-cancelamento');
            if (elDeltaNovos) elDeltaNovos.innerHTML = semComparacao ? '' : formatarDelta(novosClientes, novosClientesAnt);
            if (elDeltaPedidos) elDeltaPedidos.innerHTML = semComparacao ? '' : formatarDelta(totalPedidos, totalPedidosAnt);
            if (elDeltaFat) elDeltaFat.innerHTML = semComparacao ? '' : formatarDelta(faturamento, faturamentoAnt);
            if (elDeltaTicket) elDeltaTicket.innerHTML = semComparacao ? '' : formatarDelta(ticketMedio, ticketMedioAnt);
            if (elDeltaCancel) elDeltaCancel.innerHTML = semComparacao ? '' : formatarDelta(taxaCancelamento, taxaCancelamentoAnt, true);

            // Gráfico: faturamento por dia
            const dias = construirBucketsDias(pedidos, relatoriosPeriodoAtual);
            const labelsDias = dias.map(d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }));
            const chavesDias = dias.map(d => formatarDiaBR(d));
            const faturamentoPorDia = chavesDias.map(chave => pedidos.filter(p => p.data === chave).reduce((acc, p) => acc + (p.total || 0), 0));
            desenharChartRelatorios('chart-faturamento-dia', 'line', labelsDias, [{ label: 'Faturamento (R$)', data: faturamentoPorDia, borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,0.15)', fill: true, tension: 0.3 }]);

            // Gráfico: novos clientes por dia (considera a primeira compra de cada cliente em toda a história)
            const datasPrimeiraCompra = Object.values(primeiraCompra).map(info => info.data);
            const novosPorDia = chavesDias.map(chave => datasPrimeiraCompra.filter(d => d === chave).length);
            desenharChartRelatorios('chart-novos-clientes-dia', 'bar', labelsDias, [{ label: 'Novos clientes', data: novosPorDia, backgroundColor: '#60a5fa' }]);

            // Gráfico: produtos mais vendidos
            const mapaProdutos = {};
            pedidos.forEach(p => {
                (p.itensOriginais || []).forEach(item => {
                    const chave = item.nome || 'Item';
                    if (!mapaProdutos[chave]) mapaProdutos[chave] = { qtd: 0, total: 0 };
                    mapaProdutos[chave].qtd += item.quantidade || 0;
                    mapaProdutos[chave].total += (item.quantidade || 0) * (item.preco || 0);
                });
            });
            const rankingProdutos = Object.entries(mapaProdutos).sort((a, b) => b[1].qtd - a[1].qtd).slice(0, 10);
            desenharChartRelatorios('chart-produtos', 'bar', rankingProdutos.map(r => r[0]), [{ label: 'Unidades vendidas', data: rankingProdutos.map(r => r[1].qtd), backgroundColor: '#f59e0b' }], true);

            // Ofertas de desconto aceitas (upsell "Que tal completar seu pedido?" no carrinho)
            renderOfertasAceitasRelatorio(pedidos);

            // Gráfico: horário de pico de pedidos
            renderGraficoHorarioPico(pedidos);

            // Gráfico: formas de pagamento
            const mapaPagamentos = {};
            pedidos.forEach(p => { const m = p.metodo || 'Não informado'; mapaPagamentos[m] = (mapaPagamentos[m] || 0) + 1; });
            desenharChartRelatorios('chart-pagamentos', 'doughnut', Object.keys(mapaPagamentos), [{ data: Object.values(mapaPagamentos), backgroundColor: ['#60a5fa', '#34d399', '#f59e0b', '#f472b6', '#a78bfa', '#f87171'] }]);

            // Lista: clientes que mais pedem / mais gastam
            renderRankingClientes();

            // Lista: bairros/regiões que mais pedem
            renderListaBairros();

            // Lista: clientes que pararam de comprar (não depende do período selecionado)
            renderListaClientesSumidos();
        }

        // Levanta, dentro dos pedidos do período selecionado, todos os itens que o cliente comprou
        // através das ofertas de desconto do carrinho (i.comboOferta === true, marcado em
        // adicionarOfertoAoCarrinho). Agrupa por produto e mostra: quantas vezes cada um foi vendido
        // assim, o % de desconto que foi dado, e o faturamento que essas vendas geraram — pra o
        // lojista enxergar se a função de upsell está de fato fazendo o cliente comprar mais.
        function renderOfertasAceitasRelatorio(pedidos) {
            const mapaOfertas = {};
            let pedidosComOferta = 0;
            let totalItensOferta = 0;
            let faturamentoOfertas = 0;

            pedidos.forEach(p => {
                const itensOferta = (p.itensOriginais || []).filter(i => i.comboOferta);
                if (itensOferta.length) pedidosComOferta++;
                itensOferta.forEach(item => {
                    const chave = item.nome || 'Item';
                    if (!mapaOfertas[chave]) {
                        mapaOfertas[chave] = { qtd: 0, faturamento: 0, precoOriginal: item.precoOriginalCombo || item.preco, precoComDesconto: item.preco };
                    }
                    mapaOfertas[chave].qtd += item.quantidade || 0;
                    mapaOfertas[chave].faturamento += (item.quantidade || 0) * (item.preco || 0);
                    totalItensOferta += item.quantidade || 0;
                    faturamentoOfertas += (item.quantidade || 0) * (item.preco || 0);
                });
            });

            const elPedidos = document.getElementById('rel-ofertas-pedidos');
            const elItens = document.getElementById('rel-ofertas-itens');
            const elFat = document.getElementById('rel-ofertas-faturamento');
            if (elPedidos) elPedidos.innerText = pedidosComOferta;
            if (elItens) elItens.innerText = totalItensOferta;
            if (elFat) elFat.innerText = 'R$ ' + faturamentoOfertas.toFixed(2);

            const container = document.getElementById('rel-lista-ofertas');
            if (!container) return;
            const linhas = Object.entries(mapaOfertas).sort((a, b) => b[1].qtd - a[1].qtd);
            if (!linhas.length) {
                container.innerHTML = "<p class='text-center text-white/40 text-xs py-4'>Nenhuma oferta de desconto foi aceita nesse período ainda.</p>";
                return;
            }
            container.innerHTML = linhas.map(([nome, dados]) => {
                const descontoPct = dados.precoOriginal ? Math.round((1 - (dados.precoComDesconto / dados.precoOriginal)) * 100) : 0;
                return `<div class="flex items-center justify-between bg-black/40 rounded-lg px-3 py-2">
                    <div>
                        <p class="text-white text-sm font-semibold">${nome}</p>
                        <p class="text-white/40 text-[11px]">${dados.qtd} unidade${dados.qtd === 1 ? '' : 's'} vendida${dados.qtd === 1 ? '' : 's'} com <span class="text-emerald-400 font-semibold">-${descontoPct}%</span> de desconto</p>
                    </div>
                    <span class="font-mono text-emerald-400 text-sm">R$ ${dados.faturamento.toFixed(2)}</span>
                </div>`;
            }).join('');
        }

        // Alternativa ao envio por imagem: monta um resumo em texto do relatório (mesmos números
        // e listas da tela) e abre o WhatsApp já com a mensagem pronta — não depende de captura de
        // tela nem da API de compartilhamento de arquivos, então funciona em qualquer aparelho/app.
        function obterTituloPeriodoAtualRelatorios() {
            const mapa = { 7: 'Últimos 7 dias', 30: 'Últimos 30 dias', 90: 'Últimos 90 dias', mes: 'Este mês', tudo: 'Todo o período' };
            return mapa[relatoriosPeriodoAtual] || 'Período selecionado';
        }
        // Centraliza todo o cálculo do relatório de Métricas num único lugar, pra ser reaproveitado
        // pelas 3 formas de envio/exportação (texto, Excel, Word) sem repetir a lógica 3 vezes.
        function obterDadosRelatorioMetricas() {
            const pedidos = relatoriosPedidosAtuais || [];
            const totalPedidos = pedidos.length;
            const faturamento = pedidos.reduce((acc, p) => acc + (p.total || 0), 0);
            const ticketMedio = totalPedidos ? faturamento / totalPedidos : 0;
            const primeiraCompra = calcularPrimeiraCompraPorCliente();
            const novosClientes = contarNovosClientes(pedidos, primeiraCompra);
            const todosPedidosPeriodo = obterPedidosPeriodo(relatoriosPeriodoAtual, { incluirCancelados: true });
            const cancelados = todosPedidosPeriodo.filter(p => p.status === 'Cancelado').length;
            const taxaCancelamento = todosPedidosPeriodo.length ? (cancelados / todosPedidosPeriodo.length) * 100 : 0;

            const mapaProdutos = {};
            pedidos.forEach(p => (p.itensOriginais || []).forEach(item => {
                const chave = item.nome || 'Item';
                mapaProdutos[chave] = (mapaProdutos[chave] || 0) + (item.quantidade || 0);
            }));
            const topProdutos = Object.entries(mapaProdutos).sort((a, b) => b[1] - a[1]).slice(0, 10)
                .map(([nome, qtd]) => ({ nome, qtd }));

            const mapaOfertas = {};
            let pedidosComOferta = 0, itensOferta = 0, faturamentoOfertas = 0;
            pedidos.forEach(p => {
                const itens = (p.itensOriginais || []).filter(i => i.comboOferta);
                if (itens.length) pedidosComOferta++;
                itens.forEach(item => {
                    const chave = item.nome || 'Item';
                    if (!mapaOfertas[chave]) mapaOfertas[chave] = { qtd: 0, faturamento: 0, precoOriginal: item.precoOriginalCombo || item.preco, precoComDesconto: item.preco };
                    mapaOfertas[chave].qtd += item.quantidade || 0;
                    mapaOfertas[chave].faturamento += (item.quantidade || 0) * (item.preco || 0);
                    itensOferta += item.quantidade || 0;
                    faturamentoOfertas += (item.quantidade || 0) * (item.preco || 0);
                });
            });
            const ofertas = Object.entries(mapaOfertas).sort((a, b) => b[1].qtd - a[1].qtd).map(([nome, d]) => ({
                nome, qtd: d.qtd, faturamento: d.faturamento,
                percentual: d.precoOriginal ? Math.round((1 - (d.precoComDesconto / d.precoOriginal)) * 100) : 0
            }));

            // Taxa de entrega: total cobrado em frete e faturamento sem contar a entrega
            // (mesmo cálculo do card "Taxa de entrega" da tela de Relatórios).
            const totalTaxaEntrega = pedidos.reduce((acc, p) => acc + (p.freteValor || 0), 0);
            const totalSemEntrega = faturamento - totalTaxaEntrega;

            // Clientes que mais pedem (mesma lógica de renderRankingClientes, top 10).
            const mapaClientes = {};
            pedidos.forEach(p => {
                const chave = p.clienteId || p.whatsapp || p.clienteNome;
                if (!chave) return;
                if (!mapaClientes[chave]) {
                    const nomeBruto = (p.clienteNome || p.cliente || '').trim();
                    const partesNome = nomeBruto ? nomeBruto.split(/\s+/).filter(Boolean) : [];
                    const nomeCurto = partesNome.length > 1 ? `${partesNome[0]} ${partesNome[partesNome.length - 1]}` : (partesNome[0] || '');
                    mapaClientes[chave] = { nome: nomeCurto || (p.whatsapp ? `Cliente (${p.whatsapp})` : 'Cliente sem nome'), qtd: 0, total: 0 };
                }
                mapaClientes[chave].qtd += 1;
                mapaClientes[chave].total += (p.total || 0);
            });
            const topClientes = Object.values(mapaClientes).sort((a, b) => b.total - a.total).slice(0, 10);

            // Bairros/regiões que mais pedem (mesma lógica de renderListaBairros, top 10).
            const mapaBairros = {};
            pedidos.forEach(p => {
                const bairro = extrairBairroPedido(p);
                if (!bairro) { mapaBairros['Bairro não informado'] = (mapaBairros['Bairro não informado'] || 0) + 1; }
                else { const chave = p.cidade && p.cidade !== bairro ? `${bairro} - ${p.cidade}` : bairro; mapaBairros[chave] = (mapaBairros[chave] || 0) + 1; }
            });
            const bairros = Object.entries(mapaBairros).sort((a, b) => b[1] - a[1]).slice(0, 10)
                .map(([nome, qtd]) => ({ nome, qtd }));

            // Clientes que pararam de comprar (mesma lógica de renderListaClientesSumidos, top 10).
            const sumidos = calcularClientesSumidos(30).slice(0, 10)
                .map(c => ({ nome: c.nome, qtd: c.qtd, total: c.total, diasSemPedido: c.diasSemPedido, whatsapp: c.whatsapp || '' }));

            return {
                titulo: obterTituloPeriodoAtualRelatorios(),
                totalPedidos, faturamento, ticketMedio, novosClientes, taxaCancelamento,
                topProdutos, ofertas, pedidosComOferta, itensOferta, faturamentoOfertas,
                totalTaxaEntrega, totalSemEntrega, topClientes, bairros, sumidos
            };
        }
        function montarTextoRelatorioMetricas() {
            const d = obterDadosRelatorioMetricas();
            const topProdutosTxt = d.topProdutos.slice(0, 5).map((p, idx) => `${idx + 1}º - ${p.nome} (${p.qtd} un)`).join('\n') || 'Nenhum';
            const linhasOfertas = d.ofertas.map(o => `• ${o.nome} - ${o.qtd} un. (-${o.percentual}%) - R$ ${o.faturamento.toFixed(2)}`).join('\n') || 'Nenhuma oferta aceita nesse período';
            const linhasClientes = d.topClientes.map((c, idx) => `${idx + 1}º - ${c.nome} (${c.qtd} pedido${c.qtd > 1 ? 's' : ''} · R$ ${c.total.toFixed(2)})`).join('\n') || 'Nenhum pedido no período';
            const linhasBairros = d.bairros.map((b, idx) => `${idx + 1}º - ${b.nome} (${b.qtd} pedido${b.qtd > 1 ? 's' : ''})`).join('\n') || 'Sem dados de bairro/região no período';
            const linhasSumidos = d.sumidos.map(c => `• ${c.nome}${c.whatsapp ? ` (${c.whatsapp})` : ''} - ${c.qtd} pedido${c.qtd > 1 ? 's' : ''} · R$ ${c.total.toFixed(2)} · ${c.diasSemPedido} dias sem pedir`).join('\n') || 'Nenhum cliente sumido — todo mundo comprou nos últimos 30 dias 🎉';
            return `📊 *RELATÓRIO E MÉTRICAS - ${d.titulo}* 📊\n\n`
                + `👥 Novos clientes: ${d.novosClientes}\n`
                + `🧾 Pedidos: ${d.totalPedidos}\n`
                + `💰 Faturamento: R$ ${d.faturamento.toFixed(2)}\n`
                + `🧮 Ticket médio: R$ ${d.ticketMedio.toFixed(2)}\n`
                + `❌ Cancelamento: ${d.taxaCancelamento.toFixed(0)}%\n\n`
                + `🚚 *Taxa de entrega:*\n`
                + `Total cobrado em taxa: R$ ${d.totalTaxaEntrega.toFixed(2)} | Faturamento sem entrega: R$ ${d.totalSemEntrega.toFixed(2)}\n\n`
                + `🍣 *Produtos mais vendidos:*\n${topProdutosTxt}\n\n`
                + `🏷️ *Ofertas de desconto aceitas:*\n`
                + `Pedidos com oferta: ${d.pedidosComOferta} | Itens vendidos: ${d.itensOferta} | Faturamento gerado: R$ ${d.faturamentoOfertas.toFixed(2)}\n`
                + `${linhasOfertas}\n\n`
                + `👑 *Clientes que mais pedem:*\n${linhasClientes}\n\n`
                + `📍 *Bairros que mais pedem:*\n${linhasBairros}\n\n`
                + `👻 *Clientes que pararam de comprar (30+ dias):*\n${linhasSumidos}\n\n`
                + `Enviado automaticamente pelo sistema.`;
        }
        function enviarRelatorioMetricasComoTexto() {
            const pedidos = relatoriosPedidosAtuais || [];
            if (!pedidos.length) return czkAlert('Nenhum pedido no período selecionado pra gerar o relatório em texto. Escolha outro período (7 dias, 30 dias etc.) e tente de novo.');
            const msg = montarTextoRelatorioMetricas();
            let numeroWhats = (configEmpresa.whatsapp || '').replace(/\D/g, '');
            if (numeroWhats && !numeroWhats.startsWith('55')) numeroWhats = '55' + numeroWhats;
            const url = numeroWhats ? `https://wa.me/${numeroWhats}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
        }
        // Dispara o download de um arquivo a partir de um Blob (usado pelas exportações de Excel e Word abaixo).
        // Faz duas tentativas: o clique programático num link com "download" (funciona na maioria dos
        // navegadores) e, como reforço, abre o arquivo numa aba nova (funciona em navegadores/apps que
        // ignoram o clique automático — nesse caso, a pessoa consegue salvar pelo menu do navegador).
        function czkBaixarBlob(blob, nomeArquivo) {
            const url = URL.createObjectURL(blob);
            try {
                const a = document.createElement('a');
                a.href = url; a.download = nomeArquivo; document.body.appendChild(a); a.click(); document.body.removeChild(a);
            } catch (erroClique) { /* clique programático não suportado neste navegador/app — segue pro reforço abaixo */ }
            try { window.open(url, '_blank'); } catch (erroAbrir) { /* pop-up bloqueado — o clique acima já deve ter funcionado */ }
            setTimeout(() => URL.revokeObjectURL(url), 15000);
        }
        // Exportação em Excel: gera um arquivo .xls (formato de tabela HTML que o Excel/Google Sheets
        // abrem nativamente) sem depender de nenhuma biblioteca externa — assim não corre o risco de
        // falhar por causa de um recurso de internet que não carregou.
        function exportarRelatorioExcel() {
            const pedidos = relatoriosPedidosAtuais || [];
            if (!pedidos.length) return czkAlert('Nenhum pedido no período selecionado pra gerar a planilha. Escolha outro período e tente de novo.');
            const d = obterDadosRelatorioMetricas();
            const linhaProdutos = d.topProdutos.map(p => `<tr><td>${p.nome}</td><td>${p.qtd}</td></tr>`).join('') || '<tr><td colspan="2">Nenhum</td></tr>';
            const linhaOfertas = d.ofertas.map(o => `<tr><td>${o.nome}</td><td>${o.qtd}</td><td>${o.percentual}%</td><td>${o.faturamento.toFixed(2)}</td></tr>`).join('') || '<tr><td colspan="4">Nenhuma oferta aceita nesse período</td></tr>';
            const linhaClientes = d.topClientes.map((c, idx) => `<tr><td>${idx + 1}º</td><td>${c.nome}</td><td>${c.qtd}</td><td>${c.total.toFixed(2)}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum pedido no período</td></tr>';
            const linhaBairros = d.bairros.map((b, idx) => `<tr><td>${idx + 1}º</td><td>${b.nome}</td><td>${b.qtd}</td></tr>`).join('') || '<tr><td colspan="3">Sem dados de bairro/região no período</td></tr>';
            const linhaSumidos = d.sumidos.map(c => `<tr><td>${c.nome}</td><td>${c.whatsapp || ''}</td><td>${c.qtd}</td><td>${c.total.toFixed(2)}</td><td>${c.diasSemPedido}</td></tr>`).join('') || '<tr><td colspan="5">Nenhum cliente sumido</td></tr>';
            const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8">
                <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Relatório</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
                </head><body>
                <table border="1"><tr><td colspan="2" style="font-weight:bold;font-size:14pt;">Relatório e Métricas - ${d.titulo}</td></tr>
                <tr><td colspan="2"></td></tr>
                <tr><td style="font-weight:bold;">Novos clientes</td><td>${d.novosClientes}</td></tr>
                <tr><td style="font-weight:bold;">Pedidos</td><td>${d.totalPedidos}</td></tr>
                <tr><td style="font-weight:bold;">Faturamento</td><td>R$ ${d.faturamento.toFixed(2)}</td></tr>
                <tr><td style="font-weight:bold;">Ticket médio</td><td>R$ ${d.ticketMedio.toFixed(2)}</td></tr>
                <tr><td style="font-weight:bold;">Cancelamento</td><td>${d.taxaCancelamento.toFixed(0)}%</td></tr>
                <tr><td style="font-weight:bold;">Total de taxa de entrega</td><td>R$ ${d.totalTaxaEntrega.toFixed(2)}</td></tr>
                <tr><td style="font-weight:bold;">Faturamento sem entrega</td><td>R$ ${d.totalSemEntrega.toFixed(2)}</td></tr>
                <tr><td colspan="2"></td></tr>
                <tr><td colspan="2" style="font-weight:bold;font-size:12pt;">Produtos mais vendidos</td></tr>
                <tr><td style="font-weight:bold;">Produto</td><td style="font-weight:bold;">Unidades vendidas</td></tr>
                ${linhaProdutos}
                <tr><td colspan="2"></td></tr>
                <tr><td colspan="4" style="font-weight:bold;font-size:12pt;">Ofertas de desconto aceitas</td></tr>
                <tr><td style="font-weight:bold;">Produto</td><td style="font-weight:bold;">Unidades</td><td style="font-weight:bold;">Desconto</td><td style="font-weight:bold;">Faturamento (R$)</td></tr>
                ${linhaOfertas}
                <tr><td colspan="4"></td></tr>
                <tr><td colspan="4" style="font-weight:bold;font-size:12pt;">Clientes que mais pedem</td></tr>
                <tr><td style="font-weight:bold;">#</td><td style="font-weight:bold;">Cliente</td><td style="font-weight:bold;">Pedidos</td><td style="font-weight:bold;">Total gasto (R$)</td></tr>
                ${linhaClientes}
                <tr><td colspan="4"></td></tr>
                <tr><td colspan="3" style="font-weight:bold;font-size:12pt;">Bairros que mais pedem</td></tr>
                <tr><td style="font-weight:bold;">#</td><td style="font-weight:bold;">Bairro/Região</td><td style="font-weight:bold;">Pedidos</td></tr>
                ${linhaBairros}
                <tr><td colspan="3"></td></tr>
                <tr><td colspan="5" style="font-weight:bold;font-size:12pt;">Clientes que pararam de comprar (30+ dias)</td></tr>
                <tr><td style="font-weight:bold;">Cliente</td><td style="font-weight:bold;">WhatsApp</td><td style="font-weight:bold;">Pedidos</td><td style="font-weight:bold;">Total gasto (R$)</td><td style="font-weight:bold;">Dias sem pedir</td></tr>
                ${linhaSumidos}
                </table></body></html>`;
            const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' });
            czkBaixarBlob(blob, `relatorio-metricas-${Date.now()}.xls`);
            czkAlert('Planilha gerada! Se ela não aparecer na galeria/downloads automaticamente, deve ter aberto numa aba nova do navegador — nesse caso, toque no menu (⋮) do navegador e escolha "Baixar" ou "Salvar página".');
        }
        // Exportação em Word: gera um arquivo .doc (documento em HTML formatado, que o Word/Google
        // Docs abrem nativamente) — mesmo princípio do Excel acima, sem depender de biblioteca externa.
        function exportarRelatorioWord() {
            const pedidos = relatoriosPedidosAtuais || [];
            if (!pedidos.length) return czkAlert('Nenhum pedido no período selecionado pra gerar o documento. Escolha outro período e tente de novo.');
            const d = obterDadosRelatorioMetricas();
            const linhaProdutos = d.topProdutos.map((p, idx) => `<tr><td>${idx + 1}º</td><td>${p.nome}</td><td>${p.qtd} un</td></tr>`).join('') || '<tr><td colspan="3">Nenhum</td></tr>';
            const linhaOfertas = d.ofertas.map(o => `<tr><td>${o.nome}</td><td>${o.qtd} un</td><td>-${o.percentual}%</td><td>R$ ${o.faturamento.toFixed(2)}</td></tr>`).join('') || '<tr><td colspan="4">Nenhuma oferta aceita nesse período</td></tr>';
            const linhaClientes = d.topClientes.map((c, idx) => `<tr><td>${idx + 1}º</td><td>${c.nome}</td><td>${c.qtd}</td><td>R$ ${c.total.toFixed(2)}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum pedido no período</td></tr>';
            const linhaBairros = d.bairros.map((b, idx) => `<tr><td>${idx + 1}º</td><td>${b.nome}</td><td>${b.qtd}</td></tr>`).join('') || '<tr><td colspan="3">Sem dados de bairro/região no período</td></tr>';
            const linhaSumidos = d.sumidos.map(c => `<tr><td>${c.nome}</td><td>${c.whatsapp || ''}</td><td>${c.qtd}</td><td>R$ ${c.total.toFixed(2)}</td><td>${c.diasSemPedido} dias</td></tr>`).join('') || '<tr><td colspan="5">Nenhum cliente sumido — todo mundo comprou nos últimos 30 dias</td></tr>';
            const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
                <head><meta charset="utf-8"><title>Relatório e Métricas</title>
                
                </head><body>
                <h1>Relatório e Métricas — ${d.titulo}</h1>
                <table>
                    <tr><th>Novos clientes</th><td>${d.novosClientes}</td></tr>
                    <tr><th>Pedidos</th><td>${d.totalPedidos}</td></tr>
                    <tr><th>Faturamento</th><td>R$ ${d.faturamento.toFixed(2)}</td></tr>
                    <tr><th>Ticket médio</th><td>R$ ${d.ticketMedio.toFixed(2)}</td></tr>
                    <tr><th>Cancelamento</th><td>${d.taxaCancelamento.toFixed(0)}%</td></tr>
                    <tr><th>Total de taxa de entrega</th><td>R$ ${d.totalTaxaEntrega.toFixed(2)}</td></tr>
                    <tr><th>Faturamento sem entrega</th><td>R$ ${d.totalSemEntrega.toFixed(2)}</td></tr>
                </table>
                <h2>Produtos mais vendidos</h2>
                <table><tr><th>#</th><th>Produto</th><th>Unidades</th></tr>${linhaProdutos}</table>
                <h2>Ofertas de desconto aceitas</h2>
                <p>Pedidos com oferta: <b>${d.pedidosComOferta}</b> &nbsp;|&nbsp; Itens vendidos: <b>${d.itensOferta}</b> &nbsp;|&nbsp; Faturamento gerado: <b>R$ ${d.faturamentoOfertas.toFixed(2)}</b></p>
                <table><tr><th>Produto</th><th>Unidades</th><th>Desconto</th><th>Faturamento</th></tr>${linhaOfertas}</table>
                <h2>Clientes que mais pedem</h2>
                <table><tr><th>#</th><th>Cliente</th><th>Pedidos</th><th>Total gasto</th></tr>${linhaClientes}</table>
                <h2>Bairros que mais pedem</h2>
                <table><tr><th>#</th><th>Bairro/Região</th><th>Pedidos</th></tr>${linhaBairros}</table>
                <h2>Clientes que pararam de comprar (30+ dias)</h2>
                <table><tr><th>Cliente</th><th>WhatsApp</th><th>Pedidos</th><th>Total gasto</th><th>Dias sem pedir</th></tr>${linhaSumidos}</table>
                <p style="margin-top:20px;color:#888;font-size:9pt;">Gerado automaticamente pelo sistema.</p>
                </body></html>`;
            const blob = new Blob(['\ufeff' + html], { type: 'application/msword' });
            czkBaixarBlob(blob, `relatorio-metricas-${Date.now()}.doc`);
            czkAlert('Documento gerado! Se ele não aparecer na galeria/downloads automaticamente, deve ter aberto numa aba nova do navegador — nesse caso, toque no menu (⋮) do navegador e escolha "Baixar" ou "Salvar página".');
        }

        // =========================================================================
        //  SUB-ABA "RELATÓRIO" (Estoque) — visão geral de quanto tem de cada insumo,
        //  sem precisar contar fisicamente. Segue o mesmo padrão da aba "Relatórios e
        //  Métricas" (KPIs + botões de enviar como texto/baixar Excel/baixar Word).
        // =========================================================================
        let estoqueRelatorioBusca = "";
        function filtrarRelatorioEstoque(valor) {
            estoqueRelatorioBusca = valor || "";
            renderEstoqueRelatorio();
        }
        // Calcula o status de cada insumo (esgotado / baixo / ok) a partir da mesma
        // regra usada na sub-aba Produtos: esgotado quando qtd <= 0, baixo quando tem
        // um alerta configurado e a qtd já chegou nele.
        function obterDadosRelatorioEstoque() {
            const statusDe = (i) => {
                const qtd = Number(i.qtd) || 0;
                const alerta = Number(i.alerta) || 0;
                if (qtd <= 0) return 'esgotado';
                if (alerta > 0 && qtd <= alerta) return 'baixo';
                return 'ok';
            };
            const todos = [...ingredientes].sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
            const termo = czkNormalizarTexto(estoqueRelatorioBusca).trim();
            const listaFiltrada = termo ? todos.filter(i => czkNormalizarTexto(i.nome).includes(termo)) : todos;
            const itens = listaFiltrada.map(i => ({ nome: i.nome, qtd: Number(i.qtd) || 0, unidade: i.unidade, status: statusDe(i) }));
            const totalTodos = todos.length;
            const baixoTodos = todos.filter(i => statusDe(i) === 'baixo').length;
            const esgotadoTodos = todos.filter(i => statusDe(i) === 'esgotado').length;
            const okTodos = totalTodos - baixoTodos - esgotadoTodos;
            return { itens, todos, totalTodos, baixoTodos, esgotadoTodos, okTodos, termo };
        }
        function renderEstoqueRelatorio() {
            const d = obterDadosRelatorioEstoque();
            const elTotal = document.getElementById('rel-estoque-kpi-total'); if (elTotal) elTotal.innerText = d.totalTodos;
            const elOk = document.getElementById('rel-estoque-kpi-ok'); if (elOk) elOk.innerText = d.okTodos;
            const elBaixo = document.getElementById('rel-estoque-kpi-baixo'); if (elBaixo) elBaixo.innerText = d.baixoTodos;
            const elEsgotado = document.getElementById('rel-estoque-kpi-esgotado'); if (elEsgotado) elEsgotado.innerText = d.esgotadoTodos;
            const tbody = document.getElementById('estoque-relatorio-tbody');
            if (!tbody) return;
            if (!d.itens.length) {
                tbody.innerHTML = `<tr><td colspan="3" class="text-center text-blue-400/70 text-sm py-6">${d.termo ? 'Nenhum insumo encontrado com esse nome.' : 'Nenhum insumo cadastrado ainda. Cadastre em "Produtos" pra ver o relatório aqui.'}</td></tr>`;
                return;
            }
            const badge = (status) => {
                if (status === 'esgotado') return `<span class="text-red-400 text-[11px] font-semibold whitespace-nowrap"><i class="ph ph-prohibit mr-1"></i>Esgotado</span>`;
                if (status === 'baixo') return `<span class="text-yellow-400 text-[11px] font-semibold whitespace-nowrap"><i class="ph ph-warning mr-1"></i>Baixo</span>`;
                return `<span class="text-emerald-400 text-[11px] font-semibold whitespace-nowrap"><i class="ph ph-check-circle mr-1"></i>OK</span>`;
            };
            tbody.innerHTML = d.itens.map(i => `<tr class="border-t border-blue-800/20">
                <td class="p-3">${i.nome}</td>
                <td class="p-3 text-center font-semibold whitespace-nowrap">${i.qtd} ${unidadeAbrev(i.unidade)}</td>
                <td class="p-3 text-center">${badge(i.status)}</td>
            </tr>`).join('');
        }
        // Monta o texto do relatório de estoque (sempre com TODOS os insumos, ignorando
        // o filtro de busca da tela) pra enviar pelo WhatsApp.
        function montarTextoRelatorioEstoque() {
            const d = obterDadosRelatorioEstoque();
            if (!d.todos.length) return null;
            const emoji = { ok: '🟢', baixo: '🟡', esgotado: '🔴' };
            const linhas = d.todos.map(i => {
                const qtd = Number(i.qtd) || 0;
                const alerta = Number(i.alerta) || 0;
                const status = qtd <= 0 ? 'esgotado' : (alerta > 0 && qtd <= alerta ? 'baixo' : 'ok');
                return `${emoji[status]} ${i.nome}: ${qtd} ${unidadeAbrev(i.unidade)}`;
            }).join('\n');
            return `📦 *RELATÓRIO DE ESTOQUE - ${obterDataAtualFormatada()}* 📦\n\n`
                + `Total de insumos: ${d.totalTodos} | 🟢 OK: ${d.okTodos} | 🟡 Baixo: ${d.baixoTodos} | 🔴 Esgotado: ${d.esgotadoTodos}\n\n`
                + `${linhas}\n\n`
                + `Enviado automaticamente pelo sistema.`;
        }
        function enviarRelatorioEstoqueComoTexto() {
            const msg = montarTextoRelatorioEstoque();
            if (!msg) return czkAlert('Nenhum insumo cadastrado ainda. Cadastre em "Produtos" antes de gerar o relatório.');
            let numeroWhats = (configEmpresa.whatsapp || '').replace(/\D/g, '');
            if (numeroWhats && !numeroWhats.startsWith('55')) numeroWhats = '55' + numeroWhats;
            const url = numeroWhats ? `https://wa.me/${numeroWhats}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
        }
        // Exportação em Excel (.xls) do estoque completo — mesma técnica sem biblioteca
        // externa usada no relatório de Métricas.
        function exportarRelatorioEstoqueExcel() {
            const d = obterDadosRelatorioEstoque();
            if (!d.todos.length) return czkAlert('Nenhum insumo cadastrado ainda pra gerar a planilha.');
            const statusTexto = (i) => { const qtd = Number(i.qtd) || 0; const alerta = Number(i.alerta) || 0; return qtd <= 0 ? 'Esgotado' : (alerta > 0 && qtd <= alerta ? 'Estoque baixo' : 'OK'); };
            const linhas = d.todos.map(i => `<tr><td>${i.nome}</td><td>${Number(i.qtd) || 0}</td><td>${unidadeAbrev(i.unidade)}</td><td>${statusTexto(i)}</td></tr>`).join('');
            const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8">
                <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Estoque</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
                </head><body>
                <table border="1"><tr><td colspan="4" style="font-weight:bold;font-size:14pt;">Relatório de Estoque - ${obterDataAtualFormatada()}</td></tr>
                <tr><td colspan="4"></td></tr>
                <tr><td style="font-weight:bold;">Total de insumos</td><td>${d.totalTodos}</td><td style="font-weight:bold;">Estoque baixo</td><td>${d.baixoTodos}</td></tr>
                <tr><td style="font-weight:bold;">Esgotados</td><td>${d.esgotadoTodos}</td><td style="font-weight:bold;">Estoque normal</td><td>${d.okTodos}</td></tr>
                <tr><td colspan="4"></td></tr>
                <tr><td style="font-weight:bold;">Insumo</td><td style="font-weight:bold;">Quantidade</td><td style="font-weight:bold;">Unidade</td><td style="font-weight:bold;">Status</td></tr>
                ${linhas}
                </table></body></html>`;
            const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' });
            czkBaixarBlob(blob, `relatorio-estoque-${Date.now()}.xls`);
            czkAlert('Planilha gerada! Se ela não aparecer na galeria/downloads automaticamente, deve ter aberto numa aba nova do navegador — nesse caso, toque no menu (⋮) do navegador e escolha "Baixar" ou "Salvar página".');
        }
        // Exportação em Word (.doc), mesmo princípio do Excel acima.
        function exportarRelatorioEstoqueWord() {
            const d = obterDadosRelatorioEstoque();
            if (!d.todos.length) return czkAlert('Nenhum insumo cadastrado ainda pra gerar o documento.');
            const statusTexto = (i) => { const qtd = Number(i.qtd) || 0; const alerta = Number(i.alerta) || 0; return qtd <= 0 ? 'Esgotado' : (alerta > 0 && qtd <= alerta ? 'Estoque baixo' : 'OK'); };
            const linhas = d.todos.map(i => `<tr><td>${i.nome}</td><td>${Number(i.qtd) || 0}</td><td>${unidadeAbrev(i.unidade)}</td><td>${statusTexto(i)}</td></tr>`).join('');
            const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
                <head><meta charset="utf-8"><title>Relatório de Estoque</title>
                
                </head><body>
                <h1>Relatório de Estoque — ${obterDataAtualFormatada()}</h1>
                <p>Total de insumos: <b>${d.totalTodos}</b> &nbsp;|&nbsp; Estoque normal: <b>${d.okTodos}</b> &nbsp;|&nbsp; Estoque baixo: <b>${d.baixoTodos}</b> &nbsp;|&nbsp; Esgotados: <b>${d.esgotadoTodos}</b></p>
                <table><tr><th>Insumo</th><th>Quantidade</th><th>Unidade</th><th>Status</th></tr>${linhas}</table>
                <p style="margin-top:20px;color:#888;font-size:9pt;">Gerado automaticamente pelo sistema.</p>
                </body></html>`;
            const blob = new Blob(['\ufeff' + html], { type: 'application/msword' });
            czkBaixarBlob(blob, `relatorio-estoque-${Date.now()}.doc`);
            czkAlert('Documento gerado! Se ele não aparecer na galeria/downloads automaticamente, deve ter aberto numa aba nova do navegador — nesse caso, toque no menu (⋮) do navegador e escolha "Baixar" ou "Salvar página".');
        }

        // =========================================================================
        //  ADMIN: NAVEGAÇÃO DE ABAS
        // =========================================================================
        function switchTab(tabId) { 
            if(tabId !== "pedidos-ativos") czkResetarFiltroSuporte();
            document.querySelectorAll(".admin-tab-content").forEach(t=>t.classList.remove("active")); 
            document.getElementById(tabId).classList.add("active"); 
            // Mostra o "×" flutuante de "voltar pra Pedidos" em qualquer aba de Configurações;
            // esconde quando a aba ativa já é a de Pedidos (não faria sentido nela).
            const btnFecharAbaConfig = document.getElementById('btn-fechar-aba-config');
            if (btnFecharAbaConfig) btnFecharAbaConfig.classList.toggle('hidden', tabId === 'pedidos-ativos');
            if(tabId==='pedidos-list') renderHistorico(); 
            else if(tabId==='financas-admin') fecharModalRelatorioFinancas();
            else if(tabId==='relatorios-admin') renderRelatoriosAdmin();
            else if(tabId==='background-config') renderizarGaleriaFundo(); 
            else if(tabId==='entregadores') renderizarEntregadoresAdmin(); 
            else if(tabId==='garcons-config') renderizarGarconsAdmin();
            else if(tabId==='mesas-config') { renderMesasAdmin(); renderBalcaoAdmin(); }
            else if(tabId==='pedidos-ativos') renderPedidosAtivos(); 
            else if(tabId==='controle-entrega') renderControleEntregas(); 
            else if(tabId==='taxas-regioes') { renderTaxasAdmin(); renderizarCidadesAdmin(); }
            else if(tabId==='cupons-admin') renderCuponsAdmin();
            else if(tabId==='cardapio-crud') { renderNichosAdminTabs(); renderAdminProdutos(); }
            else if(tabId==='estoque-admin') renderEstoqueAdmin();
            else if(tabId==='sorteios-admin') renderSorteiosAdmin();
            else if(tabId==='aparencia-config') inicializarAbaAparencia();
            else if(tabId==='impressora-config') renderImpressorasAdmin();
            else if(tabId==='promocional-config') inicializarAbaPromocional();
            else if(tabId==='dev-access') atualizarDadosDev();
            else if(tabId==='mapa-entregadores') { inicializarMapaEntregadoresAdmin(); renderListaEntregadoresChatAdmin(); renderSelectRotaEntregador(); }
            else if(tabId==='pedidos-ativos') { renderPedidosAtivos(); renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin(); }
            atualizarBolinhaSuporte();
            atualizarBolinhaEntregador();
        }

        // =========================================================================
        //  NAVEGAÇÃO PRINCIPAL DO ADMIN: "Pedidos" + "Configurações"
        //  Todas as abas que antes ficavam soltas na barra do topo (Empresa, Cardápio,
        //  Aparência, Cupons, Sorteios, Relatórios, Impressora etc.) agora vivem dentro
        //  do modal de "Configurações", pra economizar espaço em qualquer tamanho de
        //  tela (celular, tablet ou notebook). Selecionar uma opção no modal continua
        //  chamando switchTab() normalmente, então nada do conteúdo das abas muda.
        // =========================================================================
        const CZK_LABELS_CONFIG_ADMIN = {
            'controle-entrega': 'Controle Entrega', 'config-empresa': 'Empresa', 'logo-config': 'Logomarca',
            'background-config': 'Personalizar Fundo', 'aparencia-config': 'Aparência', 'customizacao-config': 'Customização',
            'cor-painel-config': 'Alterar Cor Painel',
            'promocional-config': 'Promocional', 'cardapio-crud': 'Cardápio', 'estoque-admin': 'Estoque', 'taxas-regioes': 'Taxas',
            'cupons-admin': 'Cupons', 'sorteios-admin': 'Sorteios', 'pedidos-list': 'Histórico',
            'financas-admin': 'Finanças', 'relatorios-admin': 'Relatórios', 'entregadores': 'Entregadores',
            'mapa-entregadores': 'Mapa e Chat', 'impressora-config': 'Impressora', 'dev-access': 'Dev',
            'mesas-config': 'Mesas', 'relatorio-mesas-admin': 'Comandas', 'garcons-config': 'Garçons'
        };
        // Classes usadas para marcar visualmente qual botão principal ("Pedidos" ou
        // "Configurações") representa a aba atualmente aberta.
        function _czkMarcarBotaoPrincipalAtivo(botaoAtivoId) {
            document.querySelector('#kb-side .kb-big[onclick*="cardapio-crud"]')?.classList.toggle('kb-atual', botaoAtivoId === 'kb-catalogo');
            ['tab-btn-principal-pedidos', 'tab-btn-principal-config'].forEach(id => {
                const btn = document.getElementById(id);
                if (!btn) return;
                if (id === botaoAtivoId) { btn.classList.add('bg-blue-900/40','text-blue-400','font-semibold'); btn.classList.remove('text-white/80'); }
                else { btn.classList.remove('bg-blue-900/40','text-blue-400','font-semibold'); btn.classList.add('text-white/80'); }
            });
        }
        // Clique no botão "Pedidos" da barra principal.
        function abrirAbaPrincipalAdmin(tabId) {
            fecharMenuConfiguracoesAdmin();
            switchTab(tabId);
            _czkMarcarBotaoPrincipalAtivo('tab-btn-principal-pedidos');
            const label = document.getElementById('tab-btn-config-label');
            if (label) label.innerText = 'Config.';
        }
        // Abre o modal com todas as opções de configuração.
        function abrirMenuConfiguracoesAdmin() {
            const modal = document.getElementById('modal-config-admin-menu');
            if (!modal) return;
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            aplicarRestricoesPlano();
        }
        function fecharMenuConfiguracoesAdmin() {
            const modal = document.getElementById('modal-config-admin-menu');
            if (!modal) return;
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
        // Clique em uma opção dentro do modal "Configurações": fecha o modal, abre a aba
        // escolhida normalmente (mesmo switchTab de sempre) e atualiza o rótulo do botão
        // "Configurações" pra mostrar em qual seção o lojista está.
        function abrirConfigTabAdmin(tabId) {
            if(tabId !== 'dev-access' && !czkRecursoLiberado(czkRecursoIdDaAba(tabId))) {
                fecharMenuConfiguracoesAdmin();
                return czkAlertUpgradePlano();
            }
            fecharMenuConfiguracoesAdmin();
            switchTab(tabId);
            if (tabId === 'customizacao-config') abrirAbaCustomizacao();
            if (tabId === 'cor-painel-config') carregarConfigCorPainel();
            if (tabId === 'relatorio-mesas-admin') renderRelatorioMesas();
            _czkMarcarBotaoPrincipalAtivo(tabId === 'cardapio-crud' ? 'kb-catalogo' : 'tab-btn-principal-config');
            const label = document.getElementById('tab-btn-config-label');
            if (label) label.innerText = tabId === 'cardapio-crud' ? 'Config.' : (CZK_LABELS_CONFIG_ADMIN[tabId] || 'Config.');
        }
        // Fecha o modal com a tecla ESC, como os outros modais do sistema.
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                const modal = document.getElementById('modal-config-admin-menu');
                if (modal && !modal.classList.contains('hidden')) fecharMenuConfiguracoesAdmin();
            }
        });

        // Sub-abas dentro de "Pedidos": Cancelamentos (fica acima) e Em andamento.
        function switchSubTabPedidos(tab) {
            const abas = {
                cancelamentos: { render: renderCancelamentosAdmin },
                andamento: { render: renderPedidosAtivos },
                suporte: { render: renderSuporteGeralAdmin },
                retirada: { render: renderPedidosRetiradaAdmin },
                balcao: { render: renderBalcaoAdmin },
                finalizados: { render: renderPedidosFinalizadosAdmin }
            };
            const classesAtivas = ["bg-blue-600", "text-white"];
            Object.keys(abas).forEach(nomeAba => {
                const btn = document.getElementById("subtab-btn-" + nomeAba);
                const cont = document.getElementById("subtab-" + nomeAba + "-conteudo");
                if(!btn || !cont) return;
                if(nomeAba === tab) {
                    cont.style.display = "block";
                    btn.classList.add(...classesAtivas);
                } else {
                    cont.style.display = "none";
                    btn.classList.remove(...classesAtivas);
                }
            });
            if(tab !== "suporte") czkResetarFiltroSuporte();
            const modalDoc = document.getElementById("modal-chat-suporte");
            if(modalDoc && modalDoc.classList.contains("suporte-docado")) {
                const abaDona = (modalDoc.parentNode && modalDoc.parentNode.id === "cancel-chat-slot") ? 'cancelamentos' : 'suporte';
                if(tab !== abaDona) fecharChatSuporte();
            }
            if(abas[tab]) abas[tab].render();
        }

        function switchEntregadorTab(tabId) { 
            document.querySelectorAll(".entregador-tab-content").forEach(t=>t.classList.remove("active")); 
            document.getElementById(tabId).classList.add("active"); 
            if(tabId==='pedidos-disponiveis') renderPedidosDisponiveis(); 
            if(tabId==='minhas-entregas') renderMinhasEntregas();
            if(tabId==='rotas-entrega') renderRotasEntrega();
            if(tabId==='chat-loja') renderChatEntregadorConversa();
        }

        let categoriaAtualCardapio = "promocao";
        let nichoAdminAtual = "promocao";
        window.filtrarNichoAdmin = function(event, cat) {
            nichoAdminAtual = cat;
            renderNichosAdminTabs();
            renderAdminProdutos();
        };
        window.filtrarCategoria = function(event, cat) {
            categoriaAtualCardapio = cat;
            renderFiltroCategoriasCliente();
            renderCardapio(cat);
        }

        // =========================================================================
        //  ADMIN: ABAS (CATEGORIAS) DO CARDÁPIO — arrastar pra reordenar, criar/renomear/remover
        // =========================================================================

        // Desenha as abas do "Gerenciar Cardápio" (admin) a partir de categoriasCardapio, na ordem atual.
        // Cada aba é arrastável (drag&drop) pra reordenar, tem ✎ pra renomear e × pra remover.
        function renderNichosAdminTabs() {
            const container = document.getElementById("nichos-admin-tabs-container");
            if (!container) return;
            let html = categoriasCardapio.map((nc, idx) => `
                <div class="nicho-admin-wrap flex items-center gap-1 bg-black/25 border border-blue-800/30 rounded-full pl-1 pr-1.5 py-1" draggable="true" data-key="${nc.key}" data-idx="${idx}"
                     ondragstart="nichoAdminDragStart(event)" ondragover="nichoAdminDragOver(event)" ondrop="nichoAdminDrop(event)" ondragend="nichoAdminDragEnd(event)">
                    <button onclick="filtrarNichoAdmin(event,'${nc.key}')"
                        class="nicho-admin-btn ${nichoAdminAtual === nc.key ? 'nicho-admin-btn-ativo' : 'nicho-admin-btn-inativo'} text-xs font-bold pl-2 pr-1.5 py-1.5 rounded-full whitespace-nowrap cursor-grab active:cursor-grabbing flex items-center gap-1.5"
                        title="Arraste para reordenar">
                        <i class="ph ph-dots-six-vertical text-[9px] opacity-40"></i>${nc.label}
                    </button>
                    <button onclick="renomearAbaCardapio(event,'${nc.key}')" class="w-6 h-6 shrink-0 bg-blue-600 hover:bg-blue-500 rounded-full text-white text-[11px] flex items-center justify-center" title="Renomear aba"><i class="ph ph-pencil-simple"></i></button>
                    <button onclick="removerAbaCardapio(event,'${nc.key}')" class="w-6 h-6 shrink-0 bg-red-600 hover:bg-red-500 rounded-full text-white text-[12px] flex items-center justify-center" title="Remover aba"><i class="ph ph-x"></i></button>
                </div>
            `).join('');
            html += `<button onclick="filtrarNichoAdmin(event,'todos')" class="nicho-admin-btn ${nichoAdminAtual === 'todos' ? 'nicho-admin-btn-ativo' : 'nicho-admin-btn-inativo'} text-xs font-bold px-3 py-1.5 rounded-full whitespace-nowrap">TODOS</button>`;
            container.innerHTML = html;
            renderTemposPreparoCategoria();
        }

        // Desenha, dentro da config de Empresa, um campo de "tempo de preparo (min)" pra cada categoria do
        // cardápio — permite que o proprietário diga, por exemplo, que HOT ROLLS demora mais que BEBIDAS.
        // Categoria sem valor preenchido usa o tempo padrão configurado acima (configEmpresa.tempoPreparoCozinha).
        function renderTemposPreparoCategoria() {
            const container = document.getElementById("tempos-preparo-categoria-container");
            if (!container) return;
            if (!configEmpresa.tempoPreparoPorCategoria) configEmpresa.tempoPreparoPorCategoria = {};
            container.innerHTML = categoriasCardapio.map(nc => `
                <div class="flex items-center gap-2 bg-black/25 rounded-lg px-2 py-1.5">
                    <span class="text-white/70 text-xs flex-1 truncate">${nc.label}</span>
                    <input type="number" min="1" step="1" data-tempo-categoria="${nc.key}"
                        value="${configEmpresa.tempoPreparoPorCategoria[nc.key] ?? ''}"
                        placeholder="padrão" class="w-20 rounded-lg p-1.5 text-xs text-center">
                </div>
            `).join('');
        }

        // Desenha as abas de categoria que o CLIENTE vê no cardápio, na mesma ordem definida pelo admin.
        function renderFiltroCategoriasCliente() {
            const container = document.getElementById("filtro-categorias-cliente-container");
            if (!container) return;
            container.innerHTML = categoriasCardapio.map(nc => {
                const ativo = nc.key === categoriaAtualCardapio ? "filtro-btn-ativo border-b-2" : "filtro-btn-inativo";
                const conteudo = nc.key === "promocao"
                    ? `<span class="fire-3d">🔥</span> <span class="destaque-word-3d">${nc.label.replace(/^[^\w]*/, "").trim()}</span>`
                    : nc.label;
                return `<button onclick="filtrarCategoria(event, '${nc.key}')" class="filtro-btn text-sm font-bold ${ativo} pb-1.5">${conteudo}</button>`;
            }).join('');
        }

        // --- Drag & drop das abas (admin) ---
        let nichoAdminArrastadoIdx = null;
        function nichoAdminDragStart(e) {
            nichoAdminArrastadoIdx = parseInt(e.currentTarget.dataset.idx, 10);
            e.currentTarget.style.opacity = "0.4";
            e.dataTransfer.effectAllowed = "move";
        }
        function nichoAdminDragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }
        function nichoAdminDrop(e) {
            e.preventDefault();
            const alvoIdx = parseInt(e.currentTarget.dataset.idx, 10);
            if (nichoAdminArrastadoIdx === null || alvoIdx === nichoAdminArrastadoIdx) return;
            const item = categoriasCardapio.splice(nichoAdminArrastadoIdx, 1)[0];
            categoriasCardapio.splice(alvoIdx, 0, item);
            czkSave("czk_categorias_cardapio", categoriasCardapio);
            renderNichosAdminTabs();
            renderFiltroCategoriasCliente();
        }
        function nichoAdminDragEnd(e) { e.currentTarget.style.opacity = "1"; nichoAdminArrastadoIdx = null; }

        // Cria uma nova aba/categoria no cardápio (aparece pro admin e pro cliente, e no seletor de categoria dos produtos)
        function adicionarNovaAbaCardapio() {
            czkPrompt("Nome da nova aba do cardápio:\nEx: SOBREMESAS, ENTRADAS, TEMAKIS", "", (nome) => {
                const label = nome.trim().toUpperCase();
                let key = label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
                if (!key) key = "aba_" + Date.now();
                let finalKey = key, n = 2;
                while (categoriasCardapio.some(c => c.key === finalKey)) { finalKey = key + "_" + n; n++; }
                categoriasCardapio.push({ key: finalKey, label });
                czkSave("czk_categorias_cardapio", categoriasCardapio);
                nichoAdminAtual = finalKey;
                renderNichosAdminTabs();
                renderFiltroCategoriasCliente();
                renderAdminProdutos();
            });
        }

        function renomearAbaCardapio(event, key) {
            if (event) event.stopPropagation();
            const cat = categoriasCardapio.find(c => c.key === key);
            if (!cat) return;
            czkPrompt("Renomear aba:", cat.label, (novoNome) => {
                cat.label = novoNome.trim().toUpperCase();
                czkSave("czk_categorias_cardapio", categoriasCardapio);
                renderNichosAdminTabs();
                renderFiltroCategoriasCliente();
                renderAdminProdutos();
            });
        }

        function removerAbaCardapio(event, key) {
            if (event) event.stopPropagation();
            const emUso = produtos.some(p => p.categoria === key);
            if (emUso) { czkAlert("Essa aba tem produtos cadastrados nela. Mude a categoria desses produtos antes de remover a aba."); return; }
            czkConfirm("Remover essa aba do cardápio?", () => {
                categoriasCardapio = categoriasCardapio.filter(c => c.key !== key);
                czkSave("czk_categorias_cardapio", categoriasCardapio);
                if (nichoAdminAtual === key) nichoAdminAtual = "todos";
                renderNichosAdminTabs();
                renderFiltroCategoriasCliente();
                renderAdminProdutos();
            }, null, "Remover");
        }

        // =========================================================================
        //  ADMIN: CRUD PRODUTOS
        // =========================================================================
        // Migra o campo antigo (p.itemCombinarId / p.itemCombinarDesconto, 1 item só) para o novo
        // formato p.itemsCombinar = [{id, desconto}, ...], que permite até 3 sugestões por produto.
        function czkMigrarItemsCombinar(p) {
            if (!p.itemsCombinar) {
                p.itemsCombinar = p.itemCombinarId ? [{ id: p.itemCombinarId, desconto: p.itemCombinarDesconto ?? 15 }] : [];
            }
            return p.itemsCombinar;
        }
        // Gera os 3 pares de campos (item + desconto) da seção "Itens para combinar" de um produto no admin
        // PERFORMANCE: o bloco "Itens para combinar" gera 3 <select> com uma <option> pra CADA
        // outro produto do cardápio — ou seja, pra N produtos isso é da ordem de N × N elementos
        // de uma vez só. Como esse bloco fica escondido dentro do <details> "Opções avançadas" e
        // a grande maioria dos produtos nunca tem essa seção aberta, gerar isso pra TODOS os
        // produtos toda vez que a lista é desenhada (troca de aba, adicionar item, remover item)
        // era o maior peso da tela de Cardápio no admin. Agora só é montado na hora em que o
        // lojista realmente abre aquele "Opções avançadas" específico (e só uma vez — fica em
        // cache no próprio HTML depois de aberto uma vez, então reabrir não gera de novo).
        function czkCarregarSlotsCombinarPreguicoso(detailsEl, produtoId) {
            if (!detailsEl.open) return;
            const container = document.getElementById(`combinar-slots-${produtoId}`);
            if (!container || container.dataset.carregado === '1') return;
            const p = produtos.find(pr => pr.id === produtoId);
            if (!p) return;
            container.innerHTML = czkRenderCombinarSlots(p);
            container.dataset.carregado = '1';
        }
        function czkRenderCombinarSlots(p) {
            const slots = czkMigrarItemsCombinar(p);
            let html = '';
            for (let i = 0; i < 3; i++) {
                const atual = slots[i] || {};
                html += `<div style="display:grid; grid-template-columns:1fr 90px; gap:6px; align-items:end; margin-top:6px;">
                    <div><label class="text-white/40 text-[9px] block mb-0.5">Item ${i+1}</label><select id="combinar-id-${i}-${p.id}" class="w-full bg-black/60 rounded p-2 text-xs"><option value="">Nenhum</option>${produtos.filter(op => op.id !== p.id).map(op => `<option value="${op.id}" ${atual.id===op.id?'selected':''}>${op.nome}</option>`).join('')}</select></div>
                    <div><label class="text-white/40 text-[9px] block mb-0.5">Desconto (%)</label><input id="combinar-desconto-${i}-${p.id}" type="number" min="0" max="90" step="1" value="${atual.desconto ?? 15}" class="w-full bg-black/60 rounded p-2 text-xs"></div>
                </div>`;
            }
            return html;
        }
        // Mantém as duas caixas de "Tipos" (Rótulo e Preço) sempre do mesmo tamanho, crescendo
        // junto conforme o lojista digita mais linhas — antes elas ficavam fixas em 2 linhas e
        // cortavam a partir da 3ª opção (ficava escondida, precisava rolar pra ver).
        function czkSincronizarLinhasTipos(id) {
            const elLabel = document.getElementById(`tipos-label-${id}`);
            const elPreco = document.getElementById(`tipos-preco-${id}`);
            if(!elLabel || !elPreco) return;
            const linhas = Math.max(3, elLabel.value.split('\n').length, elPreco.value.split('\n').length);
            elLabel.rows = linhas;
            elPreco.rows = linhas;
        }
function czkComprimirImagem(file, maxW, maxH, qualidade) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) return reject(new Error('não é imagem'));
        if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
            const r = new FileReader();
            r.onload = e => resolve(e.target.result);
            r.onerror = reject;
            r.readAsDataURL(file);
            return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
            const img = new Image();
            img.onload = () => {
                let w = img.width, h = img.height;
                if (w > maxW || h > maxH) {
                    const escala = Math.min(maxW / w, maxH / h);
                    w = Math.round(w * escala);
                    h = Math.round(h * escala);
                }
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                const tipoSaida = (file.type === 'image/png' && file.size < 200*1024) ? 'image/png' : 'image/jpeg';
                resolve(canvas.toDataURL(tipoSaida, qualidade));
            };
            img.onerror = reject;
            img.src = ev.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}
        function renderAdminProdutos() { if(!Array.isArray(produtos)) produtos = []; const container = document.getElementById("admin-produtos-list"); if(!container) return; const listaFiltrada = nichoAdminAtual === "todos" ? produtos : produtos.filter(p => p.categoria === nichoAdminAtual); if(listaFiltrada.length === 0) { container.innerHTML = `<div class="text-center text-blue-400/70 text-sm py-8">Nenhum produto neste nicho ainda. Clique em "Novo Item" para adicionar.</div>`; return; } container.innerHTML = listaFiltrada.map(p => `<div class="bg-black/50 p-3 rounded-xl border border-blue-800"><label class="text-white/50 text-[10px] block mb-0.5">Nome do prato</label><input id="nome-${p.id}" value="${p.nome}" placeholder="Ex: Combinado Salmão 20 peças" class="w-full bg-black/60 rounded p-2 mb-1"><label class="text-white/50 text-[10px] block mb-0.5">Preço (R$)</label><input id="preco-${p.id}" value="${p.preco}" type="number" step="0.01" placeholder="Ex: 45.90" class="w-full bg-black/60 rounded p-2 mb-1"><label class="text-white/50 text-[10px] block mb-0.5">Aba / categoria do cardápio</label><select id="cat-${p.id}" class="w-full bg-black/60 rounded p-2 mb-1">${categoriasCardapio.map(nc => `<option value="${nc.key}" ${p.categoria===nc.key?'selected':''}>${nc.label}</option>`).join('')}</select><div class="flex items-center gap-2 bg-blue-950/40 border border-blue-700/40 rounded p-2 mb-1"><input type="checkbox" id="carrossel-${p.id}" ${(p.destaqueCarrossel ?? (p.categoria==='promocao')) ? 'checked' : ''} class="w-4 h-4 accent-blue-500"><label for="carrossel-${p.id}" class="text-blue-300 text-xs font-semibold"><i class="nxi-lu-flame mr-1"></i>Exibir no Carrossel de Destaques (promocional)</label></div><label class="text-white/50 text-[10px] block mb-0.5">Imagem do prato</label><div class="flex gap-2"><input id="img-url-${p.id}" value="${p.img}" class="flex-1 bg-black/60 rounded p-2 mb-1" placeholder="Cole a URL da imagem ou anexe um arquivo"><input type="file" id="img-file-${p.id}" accept="image/*" class="hidden"><button onclick="document.getElementById('img-file-${p.id}').click()" class="bg-blue-800 px-2 rounded"><i class="ph ph-paperclip"></i></button></div><label class="text-white/50 text-[10px] block mb-0.5">Descrição do prato</label><textarea id="desc-${p.id}" placeholder="Ex: 10 peças de salmão, 5 de kani e 5 hot rolls" class="w-full bg-black/60 rounded p-2 mb-1">${p.desc}</textarea><details class="mt-1" ontoggle="czkCarregarSlotsCombinarPreguicoso(this, ${p.id})"><summary class="text-blue-400 text-xs cursor-pointer">Opções avançadas (Tipo / Recheio / Acompanha)</summary><label class="text-white/50 text-[10px] block mt-2">Tipos — Rótulo e Preço lado a lado</label><div style="display:grid; grid-template-columns:minmax(0,220px) 100px; gap:6px; max-width:340px;"><span class="text-white/40 text-[9px]">Rótulo (nome da opção)</span><span class="text-white/40 text-[9px]">Preço (R$)</span><textarea id="tipos-label-${p.id}" class="w-full bg-black/60 rounded p-2 text-xs" rows="${Math.max(3, (p.tipos||[]).length + 1)}" placeholder="1 unidade&#10;2 unidades&#10;3 unidades" oninput="czkSincronizarLinhasTipos(${p.id})">${(p.tipos||[]).map(t=>t.label).join('\n')}</textarea><textarea id="tipos-preco-${p.id}" class="w-full bg-black/60 rounded p-2 text-xs" rows="${Math.max(3, (p.tipos||[]).length + 1)}" placeholder="R$ 40,50&#10;R$ 80,00&#10;R$ 129,90" oninput="czkSincronizarLinhasTipos(${p.id})">${(p.tipos||[]).map(t=>t.preco).join('\n')}</textarea></div><label class="text-white/50 text-[10px] block mt-2">Recheios — 1 por linha</label><textarea id="recheios-${p.id}" class="w-full bg-black/60 rounded p-2 text-xs" rows="2" placeholder="Salmão cru">${(p.recheios||[]).join('\n')}</textarea><label class="text-white/50 text-[10px] block mt-2">Acompanha — 1 por linha, formato: emoji Rótulo</label><textarea id="acompanha-${p.id}" class="w-full bg-black/60 rounded p-2 text-xs" rows="2" placeholder="🥒 Pepino">${(p.acompanhamentos||[]).map(a=>`${a.emoji} ${a.label}`).join('\n')}</textarea><label class="text-white/50 text-[10px] block mt-2">Itens para combinar — até 3 sugestões (exibidas ao cliente no carrinho, tipo "Deseja incluir X?"), cada uma com seu próprio desconto</label><div id="combinar-slots-${p.id}" data-carregado="0"><p class="text-white/30 text-[10px] italic mt-1">Abra esta seção pra carregar as opções de combinar.</p></div><p class="text-white/30 text-[9px] mt-1 leading-snug">Quando o cliente adicionar "${p.nome}" ao carrinho e abrir a tela pra finalizar o pedido, esses itens aparecem como sugestões com desconto — só os que ele ainda não tiver no carrinho. Deixe "Nenhum" pra não usar aquele slot.</p></details><button onclick="removerProduto(${p.id})" class="text-blue-400 text-sm mt-2">Remover</button></div>`).join(''); listaFiltrada.forEach(p => { document.getElementById(`img-file-${p.id}`)?.addEventListener("change", async (e) => { const file = e.target.files[0]; if(!file) return; try { const dataUrl = await czkComprimirImagem(file, 800, 800, 0.82); document.getElementById(`img-url-${p.id}`).value = dataUrl; } catch(err) { console.warn('[Compressão] falhou, usando original', err); const reader = new FileReader(); reader.onload = ev => { document.getElementById(`img-url-${p.id}`).value = ev.target.result; }; reader.readAsDataURL(file); } }); });
        }
// =========================================================================
        //  ESTOQUE (por ficha técnica / receita)
        //  Agora o estoque é controlado em 2 níveis:
        //  1) INSUMOS (matéria-prima que o dono compra: arroz, nori, salmão, etc.),
        //     cada um com sua unidade (unidade/g/kg/ml/l) e uma quantidade em estoque.
        //  2) RECEITA de cada prato do cardápio: quanto de cada insumo 1 unidade do
        //     prato consome (ex: Uramaki Salmão = 100g de arroz + 1 folha de nori +
        //     60g de salmão). Isso é o "ingredientes" (array de {ingredienteId, qtd}).
        //  A cada venda, os insumos usados na receita são descontados automaticamente
        //  (ver baixarEstoquePorPedido). A quantidade disponível de um prato é sempre
        //  CALCULADA a partir do estoque de insumos (não é mais digitada à mão prato a
        //  prato) — quando os insumos acabarem, o prato vira "esgotado" sozinho.
        //  "esgotadoManual" continua existindo como bloqueio manual de emergência,
        //  independente da conta (ex: ingrediente estragou, mas ainda tem no papel).
        //  Pratos sem "estoqueAtivo" ligado nunca são afetados — continuam sempre
        //  disponíveis, exatamente como antes.
        // =========================================================================
        let ingredientes = []; // catálogo de insumos: {id, nome, unidade, qtd, alerta}

        // Remove acentos e caixa pra busca funcionar mesmo digitando diferente do cadastro
        function czkNormalizarTexto(str) {
            return String(str || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        }
        function unidadeAbrev(u) {
            return { un: "un", g: "g", kg: "kg", ml: "ml", l: "l" }[u] || "un";
        }
        function unidadeLabelCompleta(u) {
            return { un: "Unidade(s)", g: "Gramas (g)", kg: "Quilos (kg)", ml: "Mililitros (ml)", l: "Litros (l)" }[u] || "Unidade(s)";
        }
        // Interpreta número digitado aceitando vírgula decimal (ex: "0,150")
        function czkParseNumero(valor) {
            const n = parseFloat(String(valor ?? "").replace(",", "."));
            return isNaN(n) ? 0 : n;
        }

        // Quantas unidades desse prato dá pra montar agora, com base no estoque de
        // insumos e na receita cadastrada. Retorna null se o prato não usa controle
        // por receita (nesse caso ele nunca é afetado/considerado esgotado por isso).
        function disponibilidadeReceita(p) {
            if (!p || !p.estoqueAtivo) return null;
            const receita = p.receita || [];
            if (!receita.length) return null;
            let disponivel = Infinity;
            receita.forEach(item => {
                const ing = ingredientes.find(i => i.id === item.ingredienteId);
                const qtdNecessaria = Number(item.qtd) || 0;
                if (!ing || qtdNecessaria <= 0) { disponivel = 0; return; }
                const possivel = Math.floor((Number(ing.qtd) || 0) / qtdNecessaria);
                disponivel = Math.min(disponivel, possivel);
            });
            if (!isFinite(disponivel)) disponivel = 0;
            return Math.max(0, disponivel);
        }
        function produtoEstaEsgotado(p) {
            if (!p) return false;
            if (p.esgotadoManual) return true;
            const disp = disponibilidadeReceita(p);
            if (disp !== null && disp <= 0) return true;
            return false;
        }
        function produtoTemEstoqueBaixo(p) {
            if (!p || !p.estoqueAtivo) return false;
            const disp = disponibilidadeReceita(p);
            if (disp === null) return false;
            const alerta = Number(p.estoqueAlerta) || 0;
            return disp > 0 && alerta > 0 && disp <= alerta;
        }
        function listaProdutosEstoqueBaixo() {
            return produtos.filter(p => produtoTemEstoqueBaixo(p));
        }
        // Desconta dos INSUMOS o que foi consumido pelos itens de um pedido recém-fechado
        // (chamado por salvarPedidoNoHistorico), com base na receita de cada prato vendido.
        // Nunca deixa a quantidade de um insumo ficar negativa.
        function baixarEstoquePorPedido(pedido) {
            const itens = pedido.itensOriginais || [];
            let mudou = false;
            itens.forEach(item => {
                const p = produtos.find(pr => pr.id === item.id);
                if (p && p.estoqueAtivo && (p.receita || []).length) {
                    p.receita.forEach(r => {
                        const ing = ingredientes.find(i => i.id === r.ingredienteId);
                        if (ing) {
                            ing.qtd = Math.max(0, (Number(ing.qtd) || 0) - (Number(r.qtd) || 0) * (item.quantidade || 0));
                            mudou = true;
                        }
                    });
                }
            });
            if (mudou) {
                czkSave("czk_ingredientes", ingredientes);
                atualizarBadgeEstoqueBaixo();
                if (document.getElementById("estoque-admin")?.classList.contains("active")) { renderEstoqueProdutosAdmin(); renderEstoqueReceitasAdmin(); }
                // Se a loja de fato ficou sem algum insumo, o cardápio do cliente precisa
                // refletir isso na hora (esconder/desabilitar o prato afetado).
                if (typeof renderCardapio === "function" && categoriaAtualCardapio) renderCardapio(categoriaAtualCardapio);
                if (typeof renderCarrosselAnimado === "function") renderCarrosselAnimado();
            }
        }
        // Atualiza o "badge" vermelho no botão de navegação "Estoque" com a contagem
        // de pratos que estão com disponibilidade calculada abaixo do limite de alerta.
        function atualizarBadgeEstoqueBaixo() {
            const badge = document.getElementById("badge-estoque-baixo");
            if (!badge) return;
            const baixos = listaProdutosEstoqueBaixo(), qtd = baixos.length;
            if(document.getElementById("admin-panel")?.style.display === "block") {
                const atuais = new Set(baixos.map(x => String(x.id ?? x.nome)));
                const novos = [...atuais].filter(k => !czkEstoqueVistos.has(k)).length;
                if(novos) window.czkAviso?.('warning', 'Estoque baixo', qtd + ' item(ns) para repor', 'estoque-' + Date.now(), 20000);
                czkEstoqueVistos = atuais;
            }
            if (qtd > 0) { badge.innerText = qtd; badge.classList.remove("hidden"); }
            else badge.classList.add("hidden");
        }

        // =========================================================================
        //  SUB-ABA "PRODUTOS" (Insumos) — cadastro do que o dono compra/tem em estoque.
        //  Inclui busca por nome, pensado pra quem tem dezenas de insumos diferentes.
        // =========================================================================
        let insumoBuscaTexto = "";
        function insumosFiltrados() {
            const termo = czkNormalizarTexto(insumoBuscaTexto).trim();
            if (!termo) return ingredientes;
            return ingredientes.filter(i => czkNormalizarTexto(i.nome).includes(termo));
        }
        function filtrarInsumosAdmin(valor) {
            insumoBuscaTexto = valor || "";
            renderEstoqueProdutosAdmin();
        }
        function adicionarNovoIngrediente() {
            const novoId = Date.now();
            ingredientes.push({ id: novoId, nome: "Novo insumo", unidade: "un", qtd: 0, alerta: 0 });
            czkSave("czk_ingredientes", ingredientes);
            renderEstoqueProdutosAdmin();
        }
        function removerIngrediente(id) {
            const emUso = produtos.some(p => (p.receita || []).some(r => r.ingredienteId === id));
            if (emUso && !confirm("Esse insumo está sendo usado na receita de um ou mais pratos. Remover mesmo assim? Essas receitas vão parar de considerá-lo.")) return;
            ingredientes = ingredientes.filter(i => i.id !== id);
            produtos.forEach(p => { if (p.receita) p.receita = p.receita.filter(r => r.ingredienteId !== id); });
            czkSave("czk_ingredientes", ingredientes);
            czkSave("czk_produtos", produtos);
            renderEstoqueProdutosAdmin();
            renderEstoqueReceitasAdmin();
        }
        // Ponto único de gravação dos campos de um insumo — salva IMEDIATAMENTE, sem
        // precisar de um botão "Salvar" separado (mesma lógica de antes).
        function atualizarCampoIngrediente(id, campo, valor) {
            const ing = ingredientes.find(i => i.id === id);
            if (!ing) return;
            if (campo === 'nome') ing.nome = valor;
            else if (campo === 'unidade') ing.unidade = valor;
            else if (campo === 'qtd') ing.qtd = Math.max(0, czkParseNumero(valor));
            else if (campo === 'alerta') ing.alerta = Math.max(0, czkParseNumero(valor));
            czkSave("czk_ingredientes", ingredientes);
            atualizarBadgeEstoqueBaixo();
            renderEstoqueReceitasAdmin(); // disponibilidade dos pratos pode ter mudado
            if (typeof renderCardapio === "function" && categoriaAtualCardapio) renderCardapio(categoriaAtualCardapio);
            if (typeof renderCarrosselAnimado === "function") renderCarrosselAnimado();
        }
        // Ajuste rápido de +1/-1 direto na lista (sem precisar abrir e salvar o formulário inteiro).
        function ajustarIngredienteRapido(id, delta) {
            const ing = ingredientes.find(i => i.id === id);
            if (!ing) return;
            atualizarCampoIngrediente(id, 'qtd', (Number(ing.qtd) || 0) + delta);
            renderEstoqueProdutosAdmin();
        }
        function renderEstoqueProdutosAdmin() {
            const container = document.getElementById("estoque-produtos-list");
            if (!container) return;
            if (!ingredientes.length) { container.innerHTML = `<div class="text-center text-blue-400/70 text-sm py-8">Nenhum insumo cadastrado ainda. Clique em "Novo insumo" pra começar (ex: Arroz, Nori, Salmão).</div>`; return; }
            const lista = insumosFiltrados();
            const contagemEl = document.getElementById("insumo-busca-contagem");
            if (contagemEl) {
                if (insumoBuscaTexto.trim()) { contagemEl.innerText = `Mostrando ${lista.length} de ${ingredientes.length} insumos`; contagemEl.classList.remove("hidden"); }
                else contagemEl.classList.add("hidden");
            }
            if (!lista.length) { container.innerHTML = `<div class="text-center text-blue-400/70 text-sm py-8">Nenhum insumo encontrado com esse nome.</div>`; return; }
            container.innerHTML = lista.map(ing => {
                const qtd = Number(ing.qtd) || 0;
                const alerta = Number(ing.alerta) || 0;
                const baixo = alerta > 0 && qtd <= alerta;
                return `<div class="bg-black/50 p-3 rounded-xl border ${qtd <= 0 ? 'border-red-600/60' : (baixo ? 'border-yellow-600/60' : 'border-blue-800')}">
                    <div class="flex items-center gap-2 mb-2">
                        <input value="${ing.nome}" onchange="atualizarCampoIngrediente(${ing.id}, 'nome', this.value)" placeholder="Ex: Arroz, Nori, Salmão" class="flex-1 bg-black/60 rounded p-2 text-sm font-semibold text-white min-w-0">
                        <button onclick="removerIngrediente(${ing.id})" class="text-red-400 hover:text-red-300 px-2 shrink-0"><i class="ph ph-trash"></i></button>
                    </div>
                    <div class="grid grid-cols-3 gap-2">
                        <div>
                            <label class="text-white/50 text-[10px] block mb-0.5">Unidade</label>
                            <select onchange="atualizarCampoIngrediente(${ing.id}, 'unidade', this.value)" class="w-full bg-black/60 rounded p-2 text-xs">
                                ${['un','g','kg','ml','l'].map(u => `<option value="${u}" ${ing.unidade === u ? 'selected' : ''}>${unidadeLabelCompleta(u)}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="text-white/50 text-[10px] block mb-0.5">Estoque atual (${unidadeAbrev(ing.unidade)})</label>
                            <div class="flex items-center gap-1">
                                <button type="button" onclick="ajustarIngredienteRapido(${ing.id}, -1)" class="bg-black/60 hover:bg-black/80 w-7 h-9 rounded-lg text-white font-bold shrink-0">-</button>
                                <input value="${qtd}" type="number" step="any" min="0" onchange="atualizarCampoIngrediente(${ing.id}, 'qtd', this.value)" class="w-full bg-black/60 rounded p-2 text-center text-xs">
                                <button type="button" onclick="ajustarIngredienteRapido(${ing.id}, 1)" class="bg-black/60 hover:bg-black/80 w-7 h-9 rounded-lg text-white font-bold shrink-0">+</button>
                            </div>
                        </div>
                        <div>
                            <label class="text-white/50 text-[10px] block mb-0.5">Avisar quando chegar a</label>
                            <input value="${alerta}" type="number" step="any" min="0" placeholder="Ex: 5" onchange="atualizarCampoIngrediente(${ing.id}, 'alerta', this.value)" class="w-full bg-black/60 rounded p-2 text-xs">
                        </div>
                    </div>
                    ${qtd <= 0 ? `<p class="text-red-400 text-[11px] mt-2"><i class="ph ph-prohibit mr-1"></i>Sem estoque</p>` : (baixo ? `<p class="text-yellow-400 text-[11px] mt-2"><i class="ph ph-warning mr-1"></i>Estoque baixo</p>` : '')}
                </div>`;
            }).join('');
        }

        // =========================================================================
        //  SUB-ABA "RECEITAS" — a ficha técnica de cada prato: quais insumos ele usa
        //  e em que quantidade. A disponibilidade do prato é calculada a partir disso.
        // =========================================================================
        let receitaBuscaTexto = "";
        function receitaProdutosFiltrados() {
            const termo = czkNormalizarTexto(receitaBuscaTexto).trim();
            if (!termo) return produtos;
            return produtos.filter(p => czkNormalizarTexto(p.nome).includes(termo));
        }
        function filtrarReceitasAdmin(valor) {
            receitaBuscaTexto = valor || "";
            renderEstoqueReceitasAdmin();
        }
        function receitaToggleAtivo(produtoId, ativo) {
            const p = produtos.find(pr => pr.id === produtoId);
            if (!p) return;
            p.estoqueAtivo = !!ativo;
            if (ativo && !p.receita) p.receita = [];
            czkSave("czk_produtos", produtos);
            renderEstoqueReceitasAdmin();
            atualizarBadgeEstoqueBaixo();
            if (typeof renderCardapio === "function" && categoriaAtualCardapio) renderCardapio(categoriaAtualCardapio);
            if (typeof renderCarrosselAnimado === "function") renderCarrosselAnimado();
        }
        function receitaAdicionarLinha(produtoId) {
            if (!ingredientes.length) { alert('Cadastre os insumos na subaba "Produtos" primeiro.'); return; }
            const p = produtos.find(pr => pr.id === produtoId);
            if (!p) return;
            p.receita = p.receita || [];
            p.receita.push({ ingredienteId: ingredientes[0].id, qtd: 0 });
            czkSave("czk_produtos", produtos);
            renderEstoqueReceitasAdmin();
        }
        function receitaRemoverLinha(produtoId, index) {
            const p = produtos.find(pr => pr.id === produtoId);
            if (!p || !p.receita) return;
            p.receita.splice(index, 1);
            czkSave("czk_produtos", produtos);
            renderEstoqueReceitasAdmin();
            atualizarBadgeEstoqueBaixo();
            if (typeof renderCardapio === "function" && categoriaAtualCardapio) renderCardapio(categoriaAtualCardapio);
        }
        function receitaAtualizarLinha(produtoId, index, campo, valor) {
            const p = produtos.find(pr => pr.id === produtoId);
            if (!p || !p.receita || !p.receita[index]) return;
            if (campo === 'ingrediente') p.receita[index].ingredienteId = Number(valor) || valor;
            else if (campo === 'qtd') p.receita[index].qtd = Math.max(0, czkParseNumero(valor));
            czkSave("czk_produtos", produtos);
            renderEstoqueReceitasAdmin();
            atualizarBadgeEstoqueBaixo();
            if (typeof renderCardapio === "function" && categoriaAtualCardapio) renderCardapio(categoriaAtualCardapio);
        }
        function receitaAtualizarAlerta(produtoId, valor) {
            const p = produtos.find(pr => pr.id === produtoId);
            if (!p) return;
            p.estoqueAlerta = Math.max(0, parseInt(valor) || 0);
            czkSave("czk_produtos", produtos);
            atualizarBadgeEstoqueBaixo();
            renderEstoqueReceitasAdmin();
        }
        function receitaToggleEsgotadoManual(produtoId, valor) {
            const p = produtos.find(pr => pr.id === produtoId);
            if (!p) return;
            p.esgotadoManual = !!valor;
            czkSave("czk_produtos", produtos);
            renderEstoqueReceitasAdmin();
            if (typeof renderCardapio === "function" && categoriaAtualCardapio) renderCardapio(categoriaAtualCardapio);
            if (typeof renderCarrosselAnimado === "function") renderCarrosselAnimado();
        }
        function renderEstoqueReceitasAdmin() {
            const container = document.getElementById("estoque-receitas-list");
            if (!container) return;
            if (!produtos.length) { container.innerHTML = `<div class="text-center text-blue-400/70 text-sm py-8">Nenhum prato cadastrado ainda. Adicione itens na aba Cardápio primeiro.</div>`; return; }
            const lista = receitaProdutosFiltrados();
            const contagemEl = document.getElementById("receita-busca-contagem");
            if (contagemEl) {
                if (receitaBuscaTexto.trim()) { contagemEl.innerText = `Mostrando ${lista.length} de ${produtos.length} pratos`; contagemEl.classList.remove("hidden"); }
                else contagemEl.classList.add("hidden");
            }
            if (!lista.length) { container.innerHTML = `<div class="text-center text-blue-400/70 text-sm py-8">Nenhum prato encontrado com esse nome.</div>`; return; }
            container.innerHTML = lista.map(p => {
                const ativo = !!p.estoqueAtivo;
                const receita = p.receita || [];
                const disp = disponibilidadeReceita(p);
                const baixo = produtoTemEstoqueBaixo(p);
                const esgotado = produtoEstaEsgotado(p);
                return `<div class="bg-black/50 p-3 rounded-xl border ${esgotado ? 'border-red-600/60' : (baixo ? 'border-yellow-600/60' : 'border-blue-800')}">
                    <div class="flex items-center justify-between gap-2 flex-wrap mb-2">
                        <div class="flex items-center gap-2 min-w-0"><img src="${p.img}" class="w-10 h-10 rounded-lg object-cover shrink-0" onerror="this.src='https://placehold.co/80x80/red/white?text=?'"><span class="text-white font-semibold truncate">${p.nome}</span></div>
                        <div class="flex items-center gap-1.5">
                            ${esgotado ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-900/50 text-red-300"><i class="ph ph-prohibit mr-1"></i>Esgotado</span>` : (baixo ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-900/50 text-yellow-300"><i class="ph ph-warning mr-1"></i>Estoque baixo</span>` : (ativo ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-900/50 text-emerald-300"><i class="ph ph-check mr-1"></i>Disponível</span>` : ''))}
                        </div>
                    </div>
                    <div class="flex items-center gap-2 bg-blue-950/30 border border-blue-700/30 rounded-lg p-2 mb-2">
                        <input type="checkbox" ${ativo ? 'checked' : ''} onchange="receitaToggleAtivo(${p.id}, this.checked)" class="w-4 h-4 accent-blue-500">
                        <label class="text-blue-300 text-xs font-semibold">Controlar estoque deste prato pela receita (ficha técnica)</label>
                    </div>
                    ${ativo ? `
                    <div class="mb-2">
                        <label class="text-white/50 text-[10px] block mb-1">Receita — o que 1 unidade desse prato consome</label>
                        <div class="space-y-1.5">
                            ${receita.length ? receita.map((r, idx) => {
                                const ing = ingredientes.find(i => i.id === r.ingredienteId);
                                return `<div class="flex items-center gap-1.5">
                                    <select onchange="receitaAtualizarLinha(${p.id}, ${idx}, 'ingrediente', this.value)" class="flex-1 bg-black/60 rounded p-1.5 text-xs min-w-0">
                                        ${ingredientes.map(i => `<option value="${i.id}" ${i.id === r.ingredienteId ? 'selected' : ''}>${i.nome}</option>`).join('')}
                                    </select>
                                    <input type="number" step="any" min="0" value="${r.qtd}" onchange="receitaAtualizarLinha(${p.id}, ${idx}, 'qtd', this.value)" class="w-16 bg-black/60 rounded p-1.5 text-xs text-center shrink-0">
                                    <span class="text-white/40 text-[10px] w-7 shrink-0">${unidadeAbrev(ing?.unidade)}</span>
                                    <button onclick="receitaRemoverLinha(${p.id}, ${idx})" class="text-red-400 hover:text-red-300 px-1 shrink-0"><i class="ph ph-x"></i></button>
                                </div>`;
                            }).join('') : `<p class="text-white/30 text-[11px]">Nenhum insumo adicionado ainda.</p>`}
                        </div>
                        <button type="button" onclick="receitaAdicionarLinha(${p.id})" class="mt-2 text-blue-400 hover:text-blue-300 text-xs font-semibold"><i class="ph ph-plus mr-1"></i>Adicionar insumo</button>
                    </div>
                    <div class="grid grid-cols-2 gap-2 mb-2">
                        <div class="bg-black/30 rounded-lg p-2">
                            <label class="text-white/50 text-[10px] block mb-0.5">Avisar quando der pra fazer só</label>
                            <input type="number" min="0" step="1" value="${Number(p.estoqueAlerta) || 0}" onchange="receitaAtualizarAlerta(${p.id}, this.value)" class="w-full bg-black/60 rounded p-2 text-sm">
                        </div>
                        <div class="bg-black/30 rounded-lg p-2 flex flex-col justify-center">
                            <label class="text-white/50 text-[10px] block mb-0.5">Dá pra fazer agora</label>
                            <span class="font-bold ${disp <= 0 ? 'text-red-400' : (baixo ? 'text-yellow-400' : 'text-emerald-400')}">${disp === null ? '—' : disp} unidade${disp === 1 ? '' : 's'}</span>
                        </div>
                    </div>` : `<p class="text-white/30 text-[11px] mb-2">Ligue o controle acima pra montar a receita desse prato com os insumos cadastrados na subaba "Produtos".</p>`}
                    <div class="flex items-center gap-2 bg-red-950/20 border border-red-700/30 rounded-lg p-2">
                        <input type="checkbox" ${p.esgotadoManual ? 'checked' : ''} onchange="receitaToggleEsgotadoManual(${p.id}, this.checked)" class="w-4 h-4 accent-red-500">
                        <label class="text-red-300 text-xs font-semibold">Marcar como esgotado agora (bloqueia na hora, sem afetar os insumos)</label>
                    </div>
                </div>`;
            }).join('');
            atualizarBadgeEstoqueBaixo();
        }

        // Alterna entre as sub-abas "Produtos" (insumos), "Receitas" e "Relatório" dentro de Estoque
        function switchEstoqueSubTab(id) {
            document.querySelectorAll(".estoque-sub-content").forEach(t => t.classList.add("hidden"));
            document.getElementById(id)?.classList.remove("hidden");
            document.querySelectorAll(".estoque-sub-tab-btn").forEach(b => { b.classList.remove("ativo", "bg-blue-900/40", "text-blue-400"); b.classList.add("text-white/80"); });
            const mapaBotoes = { 'estoque-sub-produtos': 'btn-estoque-sub-produtos', 'estoque-sub-receitas': 'btn-estoque-sub-receitas', 'estoque-sub-relatorio': 'btn-estoque-sub-relatorio' };
            const btn = document.getElementById(mapaBotoes[id]);
            if (btn) { btn.classList.add("ativo", "bg-blue-900/40", "text-blue-400"); btn.classList.remove("text-white/80"); }
            if (id === 'estoque-sub-produtos') renderEstoqueProdutosAdmin();
            else if (id === 'estoque-sub-receitas') renderEstoqueReceitasAdmin();
            else if (id === 'estoque-sub-relatorio') renderEstoqueRelatorio();
        }
        // Chamada ao abrir a aba Estoque no menu do admin — renderiza as três sub-abas
        function renderEstoqueAdmin() {
            renderEstoqueProdutosAdmin();
            renderEstoqueReceitasAdmin();
            renderEstoqueRelatorio();
        }
        function removerProduto(id) { produtos = produtos.filter(p => p.id !== id); renderAdminProdutos(); }

        function czkToggleTelaCheiaCardapio() {
            const painel = document.getElementById('cardapio-crud');
            const icone = document.getElementById('icone-cardapio-tela-cheia');
            if (!painel) return;
            const jaEstaCheio = painel.classList.contains('czk-cardapio-tela-cheia');
            if (!jaEstaCheio) {
                painel.classList.add('czk-cardapio-tela-cheia');
                if (icone) { icone.classList.remove('ph-arrows-out'); icone.classList.add('ph-arrows-in'); }
                if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{});
            } else {
                painel.classList.remove('czk-cardapio-tela-cheia');
                if (icone) { icone.classList.add('ph-arrows-out'); icone.classList.remove('ph-arrows-in'); }
                if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
            }
        }
        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement) {
                const painel = document.getElementById('cardapio-crud');
                if (painel) painel.classList.remove('czk-cardapio-tela-cheia');
                const icone = document.getElementById('icone-cardapio-tela-cheia');
                if (icone) { icone.classList.add('ph-arrows-out'); icone.classList.remove('ph-arrows-in'); }
            }
        });

        function adicionarNovoProduto() { const novoId = Date.now(); const catFallback = (categoriasCardapio.find(c => c.key === "promocao") ? "promocao" : (categoriasCardapio[0]?.key || "promocao")); const catNovoProduto = (nichoAdminAtual === "todos" || !categoriasCardapio.some(c => c.key === nichoAdminAtual)) ? catFallback : nichoAdminAtual; produtos.push({ id:novoId, nome:"Novo Produto", preco:0, categoria:catNovoProduto, img:"https://placehold.co/300x200/red/white?text=Sushi", desc:"Descrição" }); renderAdminProdutos(); }
        // Interpreta preço digitado pelo dono da loja aceitando "R$ 40,50", "40,50" ou "40.50" sem perder os centavos
        function czkParsePreco(str) {
            if(!str) return 0;
            const limpo = String(str).replace(/[^0-9,.-]/g, "").trim();
            if(!limpo) return 0;
            // Se tiver vírgula, ela é o separador decimal (formato BR): remove pontos de milhar e troca vírgula por ponto
            const normalizado = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
            const valor = parseFloat(normalizado);
            return isNaN(valor) ? 0 : valor;
        }

        function salvarCardapioCompleto() { produtos.forEach(p => { p.nome = document.getElementById(`nome-${p.id}`)?.value || p.nome; p.preco = parseFloat(document.getElementById(`preco-${p.id}`)?.value) || 0; p.categoria = document.getElementById(`cat-${p.id}`)?.value || p.categoria; p.destaqueCarrossel = document.getElementById(`carrossel-${p.id}`)?.checked ?? false; p.img = document.getElementById(`img-url-${p.id}`)?.value || p.img; p.desc = document.getElementById(`desc-${p.id}`)?.value || p.desc;
            const tiposLabelTxt = document.getElementById(`tipos-label-${p.id}`)?.value || "";
            const tiposPrecoTxt = document.getElementById(`tipos-preco-${p.id}`)?.value || "";
            const labels = tiposLabelTxt.split("\n").map(l=>l.trim()).filter(Boolean);
            const precos = tiposPrecoTxt.split("\n").map(l=>l.trim()).filter(Boolean);
            p.tipos = labels.map((label, idx) => ({ label, preco: czkParsePreco(precos[idx]) }));
            if(!p.tipos.length) delete p.tipos;
            const recheiosTxt = document.getElementById(`recheios-${p.id}`)?.value || "";
            p.recheios = recheiosTxt.split("\n").map(l=>l.trim()).filter(Boolean);
            if(!p.recheios.length) delete p.recheios;
            const acompanhaTxt = document.getElementById(`acompanha-${p.id}`)?.value || "";
            p.acompanhamentos = acompanhaTxt.split("\n").map(l=>l.trim()).filter(Boolean).map(l => { const idx = l.indexOf(" "); return idx > -1 ? { emoji: l.slice(0,idx), label: l.slice(idx+1).trim() } : { emoji: "🍽️", label: l }; });
            if(!p.acompanhamentos.length) delete p.acompanhamentos;
            // Os campos de "combinar" só existem no HTML se o lojista abriu "Opções avançadas"
            // daquele produto nesta sessão (carregamento preguiçoso, ver czkCarregarSlotsCombinarPreguicoso).
            // Se nunca abriu, não mexe em p.itemsCombinar — mantém o que já estava salvo, em vez
            // de apagar (os campos não existirem não pode significar "o lojista esvaziou tudo").
            const combinarContainer = document.getElementById(`combinar-slots-${p.id}`);
            if (combinarContainer && combinarContainer.dataset.carregado === '1') {
                const novosItemsCombinar = [];
                for (let i = 0; i < 3; i++) {
                    const idTxt = document.getElementById(`combinar-id-${i}-${p.id}`)?.value || "";
                    if (!idTxt) continue;
                    const descontoVal = parseFloat(document.getElementById(`combinar-desconto-${i}-${p.id}`)?.value);
                    novosItemsCombinar.push({ id: parseInt(idTxt), desconto: isNaN(descontoVal) ? 15 : Math.max(0, Math.min(90, descontoVal)) });
                }
                p.itemsCombinar = novosItemsCombinar;
            }
            delete p.itemCombinarId; delete p.itemCombinarDesconto; // campos antigos (sistema de 1 item só) não são mais usados
        }); czkSave("czk_produtos", produtos); renderCardapio("promocao"); renderCarrosselAnimado(); renderAdminProdutos(); czkAlert("Cardápio salvo!"); }

        // =========================================================================
        //  LOGIN ADMIN / ENTREGADOR / DESENVOLVEDOR
        // =========================================================================
        function abrirLoginProprietario() { document.getElementById("modal-proprietario").style.display = "flex"; aplicarRestricoesPlano(); }
        function czkIrParaAdmin() {
            const jaEstaNoAdmin = window.location.pathname.replace(/\/+$/, '').endsWith('/admin');
            if (jaEstaNoAdmin) { abrirLoginProprietario(); return; }
            window.location.href = '/admin/';
        }
        function fecharModalAdmin() { document.getElementById("modal-proprietario").style.display = "none"; }
        function abrirLoginAdmin() { document.getElementById("modal-admin-login").style.display = "flex"; }
        function fecharModalAdminLogin() { document.getElementById("modal-admin-login").style.display = "none"; }
        function validarAdmin() { if(document.getElementById("senha-admin").value === "admin123") { document.getElementById("modal-proprietario").style.display = "none"; document.getElementById("admin-panel").style.display = "block"; adminLogado = true; devLogado = false; document.getElementById("btn-tab-dev").style.display = "none"; renderPedidosAtivos(); renderControleEntregas(); renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin(); czkAtivarPush('admin', null); atualizarBolinhaSuporte(); atualizarBolinhaEntregador(); } else czkAlert("Senha incorreta!"); }
        function validarAdminNexo() { 
            const loginAdmin = document.getElementById("login-admin").value;
            const senhaAdmin = document.getElementById("senha-admin-new").value;
            if(loginAdmin === "admin" && senhaAdmin === "admin123") { 
                document.getElementById("modal-admin-login").style.display = "none"; 
                document.getElementById("modal-proprietario").style.display = "none"; 
                document.getElementById("admin-panel").style.display = "block"; 
                adminLogado = true; 
                devLogado = false; 
                document.getElementById("btn-tab-dev").style.display = "none"; 
                renderPedidosAtivos(); 
                renderControleEntregas(); 
                renderCancelamentosAdmin(); 
                renderPedidosFinalizadosAdmin(); 
                renderPedidosRetiradaAdmin(); 
                renderBalcaoAdmin(); 
                czkAtivarPush('admin', null); 
                atualizarBolinhaSuporte(); 
                atualizarBolinhaEntregador(); 
                document.getElementById("login-admin").value = "";
                document.getElementById("senha-admin-new").value = "";
            } else czkAlert("Login ou senha incorretos!"); 
        }
        function fecharAdmin() { document.getElementById("admin-panel").style.display = "none"; adminLogado = false; devLogado = false; czkLimparSessao(); document.getElementById("btn-tab-dev").style.display = "none"; atualizarBolinhaSuporte(); atualizarBolinhaEntregador(); document.getElementById("modal-proprietario").style.display = "flex"; aplicarRestricoesPlano(); }

        // ===================== Tela cheia da aba Pedidos =====================
        // Tela cheia "de verdade" DENTRO do próprio app: some com o cabeçalho "Painel de
        // Controle" e a barra de abas Pedidos/Configurações (classe CSS czk-pedidos-tela-cheia
        // no #admin-panel), e o cartão de pedidos passa a ocupar a tela inteira. Isso já
        // funciona sozinho, sem depender do navegador. Por cima disso, ainda tentamos acionar
        // a Fullscreen API do navegador (esconde a barra de endereço também) - se o navegador
        // não permitir, a tela cheia "de dentro do app" continua funcionando normalmente.
        // Sai tanto clicando o botão de novo quanto apertando Esc (fullscreenchange).
        // Troca o ícone/badge dos títulos "Pedidos novos" e "Em andamento" pro visual
        // claro (triângulo de alerta + documento) quando entra na tela expandida, e volta
        // pro visual escuro padrão (sino + fogo) quando sai. Só troca os ícones/classes que
        // mudam de "forma" (o resto da cor é feito por CSS, ver czk-pedidos-tela-cheia acima).
        function czkAplicarTemaColunasPedidos(cheia) {
            cheia = false; // tela cheia usa os mesmos ícones do modo normal: sempre sino + chama (e desfaz qualquer troca antiga)
            const iconeNovos = document.getElementById('icone-titulo-novos');
            const iconeAndamento = document.getElementById('icone-titulo-andamento');
            const badgeNovos = document.getElementById('contador-pedidos-novos');
            const badgeAndamento = document.getElementById('contador-pedidos-andamento');
            if (iconeNovos) { iconeNovos.classList.toggle('ph-bell', !cheia); iconeNovos.classList.toggle('ph-warning', cheia); }
            if (iconeAndamento) { iconeAndamento.classList.toggle('nxi-lu-flame', !cheia); iconeAndamento.classList.toggle('ph-file-text', cheia); }
            if (badgeNovos) badgeNovos.classList.toggle('czk-badge-cheia', cheia);
            if (badgeAndamento) badgeAndamento.classList.toggle('czk-badge-cheia', cheia);
        }
        function czkToggleTelaCheiaPedidos() {
            const painel = document.getElementById("admin-panel");
            const icone = document.getElementById('icone-tela-cheia-pedidos');
            if (!painel) return;
            const jaEstaCheia = painel.classList.contains('czk-pedidos-tela-cheia');
            if (!jaEstaCheia) {
                painel.classList.add('czk-pedidos-tela-cheia');
                if (icone) { icone.classList.remove('ph-arrows-out'); icone.classList.add('ph-arrows-in'); }
                czkAplicarTemaColunasPedidos(true);
                if (document.documentElement.requestFullscreen) {
                    document.documentElement.requestFullscreen().catch(() => {});
                }
            } else {
                painel.classList.remove('czk-pedidos-tela-cheia');
                if (icone) { icone.classList.add('ph-arrows-out'); icone.classList.remove('ph-arrows-in'); }
                czkAplicarTemaColunasPedidos(false);
                if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
            }
        }
        document.addEventListener('fullscreenchange', () => {
            // Se o navegador saiu da tela cheia (Esc, etc), a tela cheia "de dentro do app"
            // sai junto, pra não ficar um estado esquisito de um sem o outro.
            if (!document.fullscreenElement) {
                const painel = document.getElementById('admin-panel');
                if (painel) painel.classList.remove('czk-pedidos-tela-cheia');
                const icone = document.getElementById('icone-tela-cheia-pedidos');
                if (icone) { icone.classList.add('ph-arrows-out'); icone.classList.remove('ph-arrows-in'); }
                czkAplicarTemaColunasPedidos(false);
            }
        });
        function abrirLoginEntregador() { if(!czkRecursoLiberado('modulo_entregador')) return czkAlertUpgradePlano(); document.getElementById("modal-entregador").style.display = "flex"; }
        function fecharModalEntregador() { document.getElementById("modal-entregador").style.display = "none"; }
        function validarEntregador() { const login = document.getElementById("login-entregador").value.trim(), senha = document.getElementById("senha-entregador").value.trim(); const encontrado = entregadores.find(e => e.login === login && e.senha === senha); if(encontrado) { czkEntrarComoEntregador(login); czkSalvarSessao('entregador', { login: login, senha: senha }); } else czkAlert("Login ou senha incorretos!"); }
        // Ativa o painel do entregador. Extraído do validarEntregador acima pra poder ser
        // chamado tanto no login manual quanto na restauração automática de sessão salva.
        function czkEntrarComoEntregador(login) {
            entregadorLogado = login;
            document.getElementById("screen-login").style.display = "none";
            document.getElementById("modal-entregador").style.display = "none";
            document.getElementById("entregador-panel").style.display = "block";
            renderPedidosDisponiveis();
            renderMinhasEntregas();
            renderRotasEntrega();
            czkAtivarPush('entregador', login);
            iniciarRastreamentoLocalizacao();
        }
        // Tenta restaurar uma sessão de entregador salva neste aparelho. Chamada durante o
        // carregamento, depois que a lista "entregadores" já foi lida (pra validar que o
        // login salvo ainda existe/tem a mesma senha).
        function czkRestaurarSessaoEntregador() {
            if(entregadorLogado) return;
            const sessao = czkLerSessaoSalva();
            if(!sessao || sessao.tipo !== 'entregador' || !sessao.dados) return;
            const encontrado = entregadores.find(e => e.login === sessao.dados.login && e.senha === sessao.dados.senha);
            if(encontrado) czkEntrarComoEntregador(encontrado.login);
            else czkLimparSessao();
        }
        function fecharEntregador() { pararRastreamentoLocalizacao(); entregadorLogado = null; czkLimparSessao(); document.getElementById("entregador-panel").style.display = "none"; }

        // =========================================================================
        //  WAKE LOCK — mantém a tela acordada na Cozinha (KDS) e nas Mesas
        // =========================================================================
        let czkWakeLockCozinha = null;
        let czkWakeLockMesa = null;

        async function czkAtivarWakeLock(tipo) {
            if (!('wakeLock' in navigator)) return; // navegador não suporta (ex: Safari mais antigo) — segue sem travar nada
            try {
                // Se já tem um lock ativo desse tipo, não pede outro
                if (tipo === 'cozinha' && czkWakeLockCozinha) return;
                if (tipo === 'mesa' && czkWakeLockMesa) return;
                const lock = await navigator.wakeLock.request('screen');
                if (tipo === 'cozinha') czkWakeLockCozinha = lock; else czkWakeLockMesa = lock;
                lock.addEventListener('release', () => {
                    if (tipo === 'cozinha') czkWakeLockCozinha = null; else czkWakeLockMesa = null;
                });
            } catch (e) {
                console.log('Wake Lock não disponível:', e.message);
            }
        }

        function czkLiberarWakeLock(tipo) {
            const lock = tipo === 'cozinha' ? czkWakeLockCozinha : czkWakeLockMesa;
            if (lock) {
                lock.release().catch(() => {});
                if (tipo === 'cozinha') czkWakeLockCozinha = null; else czkWakeLockMesa = null;
            }
        }

        // O navegador solta o Wake Lock sozinho quando a aba vai pra segundo plano (troca de app, tela bloqueada etc).
        // Quando o usuário volta, readquire automaticamente se a Cozinha ou o Modo Mesa ainda estiverem ativos.
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState !== 'visible') return;
            const painelCozinha = document.getElementById('cozinha-panel');
            if (painelCozinha && painelCozinha.style.display === 'block') czkAtivarWakeLock('cozinha');
            if (modoMesaAtivo) czkAtivarWakeLock('mesa');
        });

        // =========================================================================
        //  PAINEL DA COZINHA (KDS) — monitor único, acesso por PIN do estabelecimento
        // =========================================================================
        function abrirLoginCozinha() { if(!czkRecursoLiberado('modulo_cozinha')) return czkAlertUpgradePlano(); document.getElementById("modal-cozinha").style.display = "flex"; document.getElementById("pin-cozinha").value = ""; }
        function fecharModalCozinha() { document.getElementById("modal-cozinha").style.display = "none"; }

        function validarCozinha() {
            const pinDigitado = document.getElementById("pin-cozinha").value.trim();
            const pinCorreto = configEmpresa.pinCozinha || "1234";
            if (pinDigitado && pinDigitado === pinCorreto) {
                cozinhaLogada = true;
                document.getElementById("modal-cozinha").style.display = "none";
                document.getElementById("modal-proprietario").style.display = "none";
                document.getElementById("cozinha-panel").style.display = "block";
                czkAtivarWakeLock('cozinha'); // mantém a tela do monitor da cozinha sempre acordada
                cozinhaIdsNovoAnteriores = null; // não tocar som pros pedidos que já estavam na fila ao abrir
                cozinhaEstadoAnteriorPorPedido = {}; // idem, pra não disparar alerta de "acabou de ficar atrasado" em pedido antigo
                renderCozinhaPainel();
                if (cozinhaRelogioInterval) clearInterval(cozinhaRelogioInterval);
                cozinhaRelogioInterval = setInterval(renderCozinhaPainel, 15000);
                if (cozinhaTickInterval) clearInterval(cozinhaTickInterval);
                cozinhaTickInterval = setInterval(atualizarCronometrosCozinhaAoVivo, 1000);
            } else {
                czkAlert("PIN incorreto!");
            }
        }

        function fecharCozinha() {
            cozinhaLogada = false;
            document.getElementById("cozinha-panel").style.display = "none";
            czkLiberarWakeLock('cozinha'); // libera a tela pra poder apagar normalmente de novo
            if (cozinhaRelogioInterval) { clearInterval(cozinhaRelogioInterval); cozinhaRelogioInterval = null; }
            if (cozinhaTickInterval) { clearInterval(cozinhaTickInterval); cozinhaTickInterval = null; }
        }

        // Guarda quais pedidos já estavam na coluna "Novo" na última renderização, só pra saber quando tocar alerta de pedido novo
        let cozinhaIdsNovoAnteriores = null;
        // Guarda o último estado (tempo-ok / tempo-atencao / tempo-atrasado) de cada pedido, pra só tocar o
        // alerta sonoro no exato momento em que ele MUDA de estado — e não em toda atualização.
        let cozinhaEstadoAnteriorPorPedido = {};

        // Descobre quantos minutos de preparo esse pedido tem, com base no tempo configurado por categoria
        // do cardápio (Admin → Empresa → Cronômetro da Cozinha). Se o pedido tiver itens de mais de uma
        // categoria, usa a categoria mais demorada — o pedido só fica pronto quando o item mais lento sair.
        // Pedidos sem itensOriginais (ou de mesa, sem categoria identificável) caem no tempo padrão.
        function czkMetaPreparoPedido(pedido) {
            const padrao = configEmpresa.tempoPreparoCozinha ?? 20;
            const porCategoria = configEmpresa.tempoPreparoPorCategoria || {};
            const itens = pedido.itensOriginais || [];
            if (!itens.length) return padrao;
            let maior = 0;
            itens.forEach(item => {
                const prod = produtos.find(pr => pr.id === item.id);
                const tempoCat = prod ? porCategoria[prod.categoria] : null;
                maior = Math.max(maior, tempoCat ?? padrao);
            });
            return maior > 0 ? maior : padrao;
        }

        // Calcula, a partir do tempo de preparo configurado (padrão ou por categoria), a contagem
        // regressiva do pedido: quanto já passou, quanto falta (ou quanto já atrasou) e em que "estado"
        // visual ele está (verde / amarelo perto do prazo / vermelho pulsando quando atrasa).
        function czkTempoCozinha(pedido) {
            const agoraMin = (Date.now() - pedido.id) / 60000;
            const metaMin = czkMetaPreparoPedido(pedido);
            const antecedenciaMin = configEmpresa.alertaAntecedenciaMin ?? 10;
            // sem tempo na categoria e sem padrão: só conta o tempo decorrido, nunca atrasa
            if (metaMin <= 0) return { minutos: Math.max(0, Math.floor(agoraMin)), decorridoMin: agoraMin, restanteMin: 1e9 - agoraMin, metaMin: 0, estado: 'tempo-ok', nivelAtraso: '', semPrazo: true };
            const restanteMin = metaMin - agoraMin;
            let estado = 'tempo-ok';
            if (restanteMin <= 0) estado = 'tempo-atrasado';
            else if (restanteMin <= antecedenciaMin) estado = 'tempo-atencao';

            // Nível de atraso: quanto mais tempo passou do prazo, mais urgente o visual fica
            // (usado pra acelerar o pulso do ticket — ver CSS .atraso-medio / .atraso-critico).
            let nivelAtraso = '';
            if (estado === 'tempo-atrasado') {
                const atrasoMin = -restanteMin;
                if (atrasoMin >= 15) nivelAtraso = 'atraso-critico';
                else if (atrasoMin >= 5) nivelAtraso = 'atraso-medio';
            }

            return { minutos: Math.max(0, Math.floor(agoraMin)), restanteMin, metaMin, estado, nivelAtraso };
        }

        // Monta o texto do cronômetro exibido no ticket, em tempo real (MM:SS): contagem regressiva
        // enquanto está no prazo, e — assim que estoura — continua contando só que negativo
        // (-00:01, -00:02... -01:00, -02:00...), exatamente como um cronômetro de cozinha de verdade.
        function czkTextoCronometro(info) {
            const totalSeg = Math.max(0, Math.round(Math.abs(info.semPrazo ? info.decorridoMin : info.restanteMin) * 60));
            const mm = Math.floor(totalSeg / 60);
            const ss = String(totalSeg % 60).padStart(2, '0');
            const tempo = `${mm}:${ss}`;
            if (info.estado === 'tempo-atrasado') {
                return `<i class="ph ph-warning"></i> -${tempo}`;
            }
            return `<i class="ph ph-clock"></i> ${tempo}`;
        }

        function cozinhaTicketHTML(p, coluna) {
            const info = czkTempoCozinha(p);
            const { estado } = info;
            const badgeTipo = p.tipoEntrega === 'mesa' ? `<span title="Mesa">🍽️ ${nomeMesa(p.numeroMesa)}</span>` : (p.tipoEntrega === 'retirada' ? '<span title="Retirada">🛍️</span>' : '<span title="Entrega">🏍️</span>');
            const itensHTML = (p.itens || []).map(i => `• ${i}`).join('<br>');
            const obsHTML = p.observacoes ? `<p class="text-xs text-yellow-300 mt-2"><i class="ph ph-note mr-1"></i>${p.observacoes}</p>` : '';
            const cancelamentoHTML = p.cancelamentoPendente ? `<p class="text-red-400 text-xs font-bold mb-1"><i class="ph ph-warning"></i> Cancelamento solicitado</p>` : '';
            let botaoHTML = '';
            if (coluna === 'novo') botaoHTML = `<button onclick="iniciarPedidoCozinha(${p.id})" class="w-full mt-3 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded-lg text-sm"><i class="ph ph-play mr-1"></i> Iniciar</button>`;
            else if (coluna === 'preparo') botaoHTML = `<button onclick="prontoPedidoCozinha(${p.id})" class="w-full mt-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-lg text-sm"><i class="ph ph-check mr-1"></i> Pronto</button>`;
            else botaoHTML = `<p class="text-center text-emerald-300/80 text-xs mt-3"><i class="nxi-lu-package-open mr-1"></i> Aguardando retirada/despacho</p>`;
            // data-pedido-id e o id do cronômetro permitem que o "tick" ao vivo (a cada segundo) atualize
            // só o texto/cor do relógio, sem precisar redesenhar o ticket inteiro (evita piscar a tela).
            return `<div class="cozinha-ticket ${estado} ${info.nivelAtraso}" data-pedido-id="${p.id}" data-coluna="${coluna}">
                <div class="flex flex-wrap justify-between items-start gap-x-2 gap-y-1">
                    <p class="font-bold text-white/90 text-sm break-words min-w-0">${formatarNumeroPedido(p)} ${badgeTipo}</p>
                    <span id="cozinha-cronometro-${p.id}" class="cozinha-cronometro ${estado} ${info.nivelAtraso} shrink-0">${czkTextoCronometro(info)}</span>
                </div>
                ${cancelamentoHTML}
                <div class="cozinha-itens text-white/90 mt-2">${itensHTML}</div>
                ${obsHTML}
                ${botaoHTML}
            </div>`;
        }

        // Roda a cada segundo enquanto o painel da cozinha está aberto: atualiza só o texto e a cor de cada
        // cronômetro (sem redesenhar os tickets), e dispara os alertas sonoros/visuais na hora exata em que
        // um pedido entra na faixa "faltam X minutos" (atenção) ou estoura o prazo (atrasado).
        function atualizarCronometrosCozinhaAoVivo() {
            const painel = document.getElementById("cozinha-panel");
            if (!painel || painel.style.display !== "block") return;

            let tocouAtencao = false, tocouAtrasado = false, algumAtrasado = false, totalAtrasados = 0;

            document.querySelectorAll("#cozinha-panel .cozinha-ticket[data-pedido-id]").forEach(ticketEl => {
                const pedidoId = Number(ticketEl.dataset.pedidoId);
                const coluna = ticketEl.dataset.coluna;
                const pedido = historicoPedidos.find(p => p.id === pedidoId);
                if (!pedido) return;
                const info = czkTempoCozinha(pedido);

                ticketEl.classList.remove('tempo-ok', 'tempo-atencao', 'tempo-atrasado', 'atraso-medio', 'atraso-critico');
                ticketEl.classList.add(info.estado);
                if (info.nivelAtraso) ticketEl.classList.add(info.nivelAtraso);
                const cronometroEl = document.getElementById(`cozinha-cronometro-${pedidoId}`);
                if (cronometroEl) {
                    cronometroEl.className = `cozinha-cronometro ${info.estado} ${info.nivelAtraso} shrink-0`;
                    cronometroEl.innerHTML = czkTextoCronometro(info);
                }

                // Só os pedidos que ainda estão sendo preparados (não os que já ficaram prontos) contam
                // pro alerta sonoro e pro banner — depois de pronto, o cronômetro de preparo não importa mais.
                if (coluna === 'novo' || coluna === 'preparo') {
                    if (info.estado === 'tempo-atrasado') { algumAtrasado = true; totalAtrasados++; }
                    const estadoAnterior = cozinhaEstadoAnteriorPorPedido[pedidoId];
                    if (estadoAnterior !== info.estado) {
                        if (info.estado === 'tempo-atencao' && estadoAnterior === 'tempo-ok') tocouAtencao = true;
                        if (info.estado === 'tempo-atrasado' && estadoAnterior !== 'tempo-atrasado' && estadoAnterior !== undefined) tocouAtrasado = true;
                        cozinhaEstadoAnteriorPorPedido[pedidoId] = info.estado;
                    }
                }
            });

            if (tocouAtrasado) czkTocarSom('atrasado');
            else if (tocouAtencao) czkTocarSom('atencao');

            const banner = document.getElementById("cozinha-banner-atrasado");
            const bannerTexto = document.getElementById("cozinha-banner-atrasado-texto");
            if (banner && bannerTexto) {
                if (algumAtrasado) {
                    bannerTexto.innerText = totalAtrasados === 1 ? "1 pedido atrasado!" : `${totalAtrasados} pedidos atrasados!`;
                    banner.classList.remove('hidden');
                } else {
                    banner.classList.add('hidden');
                }
            }
        }

        function renderCozinhaPainel() {
            const painel = document.getElementById("cozinha-panel");
            if (!painel || painel.style.display !== "block") return;

            const porId = (a, b) => a.id - b.id; // mais antigo primeiro (FIFO)
            const novos = historicoPedidos.filter(p => p.status === "Em preparo").sort(porId);
            const emPreparo = historicoPedidos.filter(p => p.status === "Em produção").sort(porId);
            const prontos = historicoPedidos.filter(p => p.status === "Pedido finalizado").sort(porId);

            // Alerta sonoro só quando surge um pedido novo que ainda não estava na coluna "Novo"
            if (cozinhaIdsNovoAnteriores) {
                const chegouAlgumNovo = novos.some(p => !cozinhaIdsNovoAnteriores.has(p.id));
                if (chegouAlgumNovo) reproduzirSomAlerta();
            }
            cozinhaIdsNovoAnteriores = new Set(novos.map(p => p.id));

            document.getElementById("cozinha-col-novo").innerHTML = novos.length ? novos.map(p => cozinhaTicketHTML(p, 'novo')).join('') : `<p class="text-center text-white/30 text-sm py-8">Nenhum pedido novo.</p>`;
            document.getElementById("cozinha-col-preparo").innerHTML = emPreparo.length ? emPreparo.map(p => cozinhaTicketHTML(p, 'preparo')).join('') : `<p class="text-center text-white/30 text-sm py-8">Nada em preparo.</p>`;
            document.getElementById("cozinha-col-pronto").innerHTML = prontos.length ? prontos.map(p => cozinhaTicketHTML(p, 'pronto')).join('') : `<p class="text-center text-white/30 text-sm py-8">Nada pronto no momento.</p>`;

            document.getElementById("cozinha-contador-novo").innerText = novos.length;
            document.getElementById("cozinha-contador-preparo").innerText = emPreparo.length;
            document.getElementById("cozinha-contador-pronto").innerText = prontos.length;

            const relogio = document.getElementById("cozinha-relogio");
            if (relogio) relogio.innerText = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        }

        function iniciarPedidoCozinha(pedidoId) { atualizarStatusPedido(pedidoId, "Em produção"); }
        function prontoPedidoCozinha(pedidoId) { atualizarStatusPedido(pedidoId, "Pedido finalizado"); }

        // =========================================================================
        //  LOGIN DESENVOLVEDOR
        // =========================================================================
        function abrirLoginDesenvolvedor() { document.getElementById("modal-desenvolvedor").style.display = "flex"; }
        function fecharModalDesenvolvedor() { document.getElementById("modal-desenvolvedor").style.display = "none"; }
        function validarDesenvolvedor() { 
            if(document.getElementById("senha-desenvolvedor").value === "dev123") { 
                document.getElementById("modal-desenvolvedor").style.display = "none"; 
                document.getElementById("admin-panel").style.display = "block"; 
                adminLogado = true; 
                devLogado = true;
                document.getElementById("btn-tab-dev").style.display = "flex";
                renderPedidosAtivos(); 
                renderControleEntregas();
                switchTab('dev-access');
                atualizarDadosDev();
                atualizarBolinhaSuporte();
                atualizarBolinhaEntregador();
            } else czkAlert("Senha de desenvolvedor incorreta!"); 
        }

        // =========================================================================
        //  FUNÇÕES DA ABA DE DESENVOLVEDOR
        // =========================================================================
        function salvarTaxaPlataformaDev() {
            configEmpresa.taxaPlataforma = parseFloat(document.getElementById("dev-taxa-plataforma")?.value) || 0;
            configEmpresa.incideSobreFrete = document.getElementById("dev-taxa-incide-frete")?.checked ?? false;
            czkSave("czk_config", configEmpresa);
            atualizarDadosDev();
            czkAlert("Taxa da plataforma salva!");
        }
        function atualizarDadosDev() {
            document.getElementById("dev-total-pedidos").innerText = historicoPedidos.length;
            document.getElementById("dev-total-clientes").innerText = clientesCadastrados.length;
            document.getElementById("dev-total-entregadores").innerText = entregadores.length;
            document.getElementById("dev-total-produtos").innerText = produtos.length;

            const totalVendido = historicoPedidos.reduce((acc,p) => acc + (p.total || 0), 0);
            const totalTaxa = historicoPedidos.reduce((acc,p) => acc + (p.taxaPlataformaValor || 0), 0);
            const totalLiquido = historicoPedidos.reduce((acc,p) => acc + (p.valorLiquidoLojista != null ? p.valorLiquidoLojista : (p.total || 0)), 0);
            const pendentes = historicoPedidos.filter(p => (p.statusRepasse || "pendente") === "pendente").length;

            const elVendido = document.getElementById("dev-fin-vendido");
            const elTaxa = document.getElementById("dev-fin-taxa");
            const elLiquido = document.getElementById("dev-fin-liquido");
            const elPendentes = document.getElementById("dev-fin-pendentes");
            const elTaxaAtual = document.getElementById("dev-fin-taxa-atual");
            if(elVendido) elVendido.innerText = "R$ " + totalVendido.toFixed(2);
            if(elTaxa) elTaxa.innerText = "R$ " + totalTaxa.toFixed(2);
            if(elLiquido) elLiquido.innerText = "R$ " + totalLiquido.toFixed(2);
            if(elPendentes) elPendentes.innerText = pendentes;
            if(elTaxaAtual) elTaxaAtual.innerText = (configEmpresa.taxaPlataforma || 0) + "%";
            const campoDevTaxaPlataforma = document.getElementById("dev-taxa-plataforma");
            if(campoDevTaxaPlataforma) campoDevTaxaPlataforma.value = configEmpresa.taxaPlataforma || 0;
            const campoDevTaxaIncideFrete = document.getElementById("dev-taxa-incide-frete");
            if(campoDevTaxaIncideFrete) campoDevTaxaIncideFrete.checked = configEmpresa.incideSobreFrete === true;

            adicionarLogDev("Dados atualizados em " + new Date().toLocaleTimeString());

            // Sub-abas novas: Licença (preenche o formulário com o que está salvo)
            // e Erros (só atualiza o contador — a lista só carrega quando o dev abre a sub-aba, pra não gastar consulta à toa)
            preencherFormLicenca();
            atualizarBadgeErrosDev();
        }

        // =========================================================================
        //  LICENÇA / PLANO (Standard / Premium) — sub-aba dentro de Dev
        //  Guardado como mais uma chave em czk_data (czk_licenca), sem tabela nova.
        // =========================================================================
        function switchDevSubTab(sub) {
            document.querySelectorAll('.dev-subtab-content').forEach(el => el.classList.add('hidden'));
            document.querySelectorAll('.dev-subtab-btn').forEach(el => { el.classList.remove('bg-purple-900/40','text-purple-300'); el.classList.add('text-white/70'); });
            const conteudo = document.getElementById('dev-subtab-' + sub);
            if(conteudo) conteudo.classList.remove('hidden');
            const btn = document.getElementById('dev-subtab-btn-' + sub);
            if(btn) { btn.classList.add('bg-purple-900/40','text-purple-300'); btn.classList.remove('text-white/70'); }
            if(sub === 'erros') carregarErrosDev();
            else if(sub === 'licenca') preencherFormLicenca();
        }

        // Monta dinamicamente os checkboxes de recursos extras (a partir de CZK_RECURSOS_EXTRAS)
        // e marca o plano/checkboxes de acordo com o que está salvo em licencaConfig.
        function preencherFormLicenca() {
            const wrapExtras = document.getElementById('dev-licenca-extras');
            if(wrapExtras && !wrapExtras.dataset.montado) {
                // Agrupa os recursos por categoria (grupo) pra ficar organizado --
                // são ~25 itens hoje (módulos + todas as abas do admin), então listar
                // tudo solto numa grade só ficaria confuso.
                const grupos = [];
                CZK_RECURSOS_EXTRAS.forEach(r => {
                    const nomeGrupo = r.grupo || 'Outros';
                    let g = grupos.find(x => x.nome === nomeGrupo);
                    if(!g) { g = { nome: nomeGrupo, itens: [] }; grupos.push(g); }
                    g.itens.push(r);
                });
                wrapExtras.className = "space-y-4 mb-5";
                wrapExtras.innerHTML = grupos.map(g => `
                    <div>
                        <p class="text-purple-300/70 text-[11px] font-bold uppercase tracking-wide mb-2">${g.nome}</p>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                            ${g.itens.map(r => `
                            <label class="flex items-center gap-2 bg-black/30 rounded-lg p-2.5 cursor-pointer">
                                <input type="checkbox" id="dev-extra-${r.id}" class="w-4 h-4 accent-purple-500">
                                <span class="text-white/80 text-sm">${r.label}</span>
                            </label>`).join('')}
                        </div>
                    </div>`).join('');
                wrapExtras.dataset.montado = "1";
            }
            const radio = document.querySelector(`input[name="dev-plano"][value="${licencaConfig.plano || 'standard'}"]`);
            if(radio) radio.checked = true;
            CZK_RECURSOS_EXTRAS.forEach(r => {
                const chk = document.getElementById('dev-extra-' + r.id);
                if(chk) chk.checked = (licencaConfig.liberacoesExtras || []).includes(r.id);
            });
            atualizarVisualPlanoDev();
        }

        // Destaca visualmente o cartão do plano selecionado (radio) na sub-aba Licença.
        function atualizarVisualPlanoDev() {
            document.querySelectorAll('.dev-plano-opcao').forEach(label => {
                const input = label.querySelector('input[type="radio"]');
                if(input && input.checked) { label.classList.add('border-purple-400','bg-purple-900/30'); }
                else { label.classList.remove('border-purple-400','bg-purple-900/30'); }
            });
        }

        async function salvarLicencaDev() {
            const planoSelecionado = document.querySelector('input[name="dev-plano"]:checked')?.value || 'standard';
            const extras = CZK_RECURSOS_EXTRAS.filter(r => document.getElementById('dev-extra-' + r.id)?.checked).map(r => r.id);
            const novaLicenca = { plano: planoSelecionado, liberacoesExtras: extras };
            const statusEl = document.getElementById('dev-licenca-status');
            try {
                if(statusEl) statusEl.innerText = "Salvando...";
                await czkSave("czk_licenca", novaLicenca);
                licencaConfig = novaLicenca;
                aplicarRestricoesPlano();
                if(statusEl) statusEl.innerText = "Salvo às " + new Date().toLocaleTimeString();
                adicionarLogDev("Licença atualizada: plano " + planoSelecionado + (extras.length ? " + extras (" + extras.join(", ") + ")" : ""));
                czkAlert("Licença salva!");
            } catch(e) {
                if(statusEl) statusEl.innerText = "Falha ao salvar — tente novamente.";
                czkAlert("Não foi possível salvar a licença agora. Confira a conexão e tente de novo.");
            }
        }

        // Função utilitária: em qualquer parte do app, chame czkRecursoLiberado('sorteios')
        // para saber se aquele recurso deve aparecer para este estabelecimento — seja porque
        // o plano contratado já inclui, seja porque foi liberado manualmente como extra.
        function czkRecursoLiberado(recursoId) {
            const plano = licencaConfig.plano || 'standard';
            const recurso = CZK_RECURSOS_EXTRAS.find(r => r.id === recursoId);
            if(recurso && recurso.planosPadrao.includes(plano)) return true;
            return (licencaConfig.liberacoesExtras || []).includes(recursoId);
        }

        // Alerta padrão mostrado quando o lojista tenta acessar um módulo/aba que o
        // plano contratado dele não inclui (e que também não foi liberado como extra).
        // Alerta mostrado quando o lojista clica num botão de exportação (Excel/Word) que
        // ainda está em atualização — o app ainda não consegue gerar/baixar esses arquivos.
        // Usar em vez de deixar o botão "morto" sem nenhuma resposta ao clique.
        function czkAlertRecursoEmAtualizacao() {
            czkAlert("🔧 Esse recurso está em atualização. Em breve estará disponível!");
        }

        function czkAlertUpgradePlano() {
            czkAlert("🔒 Esse recurso não está disponível no seu plano atual. Fale com o suporte para fazer upgrade e liberar essa função.");
        }

        // Aplica o "cinza + cadeado" visual em todos os botões de módulo/aba que o
        // estabelecimento não tem liberado, e limpa esse estado dos que estão liberados.
        // Chamar sempre que a licença mudar (carregar/salvar) ou que o menu que contém
        // esses botões for aberto (pra já nascer com o estado visual correto).
        function aplicarRestricoesPlano() {
            document.querySelectorAll('#lista-config-admin-menu .config-menu-item[data-tabid]').forEach(btn => {
                const tabId = btn.getAttribute('data-tabid');
                if(tabId === 'dev-access') return; // Dev nunca é limitado por plano
                czkAplicarEstadoBloqueioBotao(btn, czkRecursoLiberado(czkRecursoIdDaAba(tabId)));
            });
            CZK_MODULOS_ACESSO.forEach(m => {
                const btn = document.getElementById(m.btnId);
                if(btn) czkAplicarEstadoBloqueioBotao(btn, czkRecursoLiberado(m.recursoId));
            });
        }
        function czkAplicarEstadoBloqueioBotao(btn, liberado) {
            btn.classList.toggle('czk-bloqueado-plano', !liberado);
            if(liberado) {
                btn.removeAttribute('title');
                const cadeado = btn.querySelector('.czk-cadeado-plano');
                if(cadeado) cadeado.remove();
            } else {
                btn.title = "Não disponível no seu plano atual — fale com o suporte para fazer upgrade.";
                if(!btn.querySelector('.czk-cadeado-plano')) {
                    const icone = document.createElement('i');
                    icone.className = 'ph ph-lock czk-cadeado-plano';
                    btn.appendChild(icone);
                }
            }
        }

        // =========================================================================
        //  LOG DE ERROS AUTOMÁTICO — tabela czk_erros (sub-aba dentro de Dev)
        //  Escrita: acontece sozinha (window.addEventListener('error'/'unhandledrejection')
        //  lá no topo do script). Leitura: só quando o dev abre a sub-aba "Erros".
        // =========================================================================
        // Grava um erro na tabela czk_erros. Nunca deixa um erro de gravação virar
        // um novo erro capturado (senão criaria um loop) — por isso só faz console.warn.
        async function czkRegistrarErro(mensagem, contexto) {
            try {
                const agora = Date.now();
                // Evita inundar a tabela se o mesmo erro repetir várias vezes em sequência rápida
                if(czkRegistrarErro._ultimo && czkRegistrarErro._ultimo.msg === mensagem && (agora - czkRegistrarErro._ultimo.hora) < 5000) return;
                czkRegistrarErro._ultimo = { msg: mensagem, hora: agora };

                const origem = devLogado ? 'dev' : (adminLogado ? 'admin' : (typeof entregadorLogado !== 'undefined' && entregadorLogado ? 'entregador' : (typeof clienteAtual !== 'undefined' && clienteAtual ? 'cliente' : 'visitante')));
                await czkSupabase.from('czk_erros').insert({
                    origem,
                    mensagem: String(mensagem || 'Erro desconhecido').slice(0, 2000),
                    contexto: contexto ? String(contexto).slice(0, 500) : null,
                    dispositivo: (navigator.userAgent || '').slice(0, 300),
                    resolvido: false
                });
            } catch(e) {
                console.warn('[czk_erros] não foi possível registrar o erro (ignorado para não travar o app):', e);
            }
        }

        // Busca a lista de erros do Supabase (mais recentes primeiro) e renderiza na sub-aba.
        async function carregarErrosDev() {
            const lista = document.getElementById('dev-lista-erros');
            if(!lista) return;
            lista.innerHTML = '<p class="text-white/40 text-xs">Carregando...</p>';
            const ocultarResolvidos = document.getElementById('dev-erros-ocultar-resolvidos')?.checked ?? true;
            try {
                let query = czkSupabase.from('czk_erros').select('*').order('criado_em', { ascending: false }).limit(200);
                if(ocultarResolvidos) query = query.eq('resolvido', false);
                const { data, error } = await query;
                if(error) throw error;
                errosDevCache = data || [];
                renderListaErrosDev();
            } catch(e) {
                lista.innerHTML = '<p class="text-red-400 text-xs">Não foi possível carregar os erros agora. Verifique se a tabela "czk_erros" já foi criada no Supabase.</p>';
                console.warn('[czk_erros] erro ao carregar lista:', e);
            }
        }

        function renderListaErrosDev() {
            const lista = document.getElementById('dev-lista-erros');
            if(!lista) return;
            if(!errosDevCache.length) { lista.innerHTML = '<p class="text-white/40 text-xs">Nenhum erro registrado. 🎉</p>'; atualizarBadgeErrosDev(); return; }
            const corOrigem = { cliente: 'text-cyan-400', admin: 'text-blue-400', entregador: 'text-yellow-400', dev: 'text-purple-400', visitante: 'text-white/50' };
            lista.innerHTML = errosDevCache.map(erro => {
                const data = erro.criado_em ? new Date(erro.criado_em).toLocaleString('pt-BR') : '';
                const cor = corOrigem[erro.origem] || 'text-white/50';
                return `
                <div class="bg-black/30 rounded-lg p-3 border border-purple-700/10 ${erro.resolvido ? 'opacity-50' : ''}">
                    <div class="flex justify-between items-start gap-2">
                        <div class="flex-1 min-w-0">
                            <p class="text-[11px] ${cor} font-semibold uppercase">${erro.origem || 'desconhecida'} · ${data}</p>
                            <p class="text-white/90 text-sm mt-1 break-words">${czkEscaparHTML(erro.mensagem || '')}</p>
                            ${erro.contexto ? `<p class="text-white/40 text-[11px] mt-1">Contexto: ${czkEscaparHTML(erro.contexto)}</p>` : ''}
                            ${erro.dispositivo ? `<p class="text-white/30 text-[10px] mt-1 break-words">${czkEscaparHTML(erro.dispositivo)}</p>` : ''}
                        </div>
                        ${!erro.resolvido
                            ? `<button onclick="marcarErroResolvido('${erro.id}')" class="shrink-0 bg-emerald-700/60 hover:bg-emerald-600 text-white text-[11px] px-2 py-1 rounded-lg"><i class="ph ph-check"></i> Resolver</button>`
                            : `<span class="shrink-0 text-emerald-400 text-[11px]"><i class="ph ph-check-circle"></i> Resolvido</span>`}
                    </div>
                </div>`;
            }).join('');
            atualizarBadgeErrosDev();
        }

        // Pequeno helper pra não injetar HTML de dentro da mensagem de erro (pode conter < > de código) direto na tela.
        function czkEscaparHTML(txt) {
            const div = document.createElement('div');
            div.textContent = txt;
            return div.innerHTML;
        }

        async function marcarErroResolvido(id) {
            try {
                const { error } = await czkSupabase.from('czk_erros').update({ resolvido: true }).eq('id', id);
                if(error) throw error;
                adicionarLogDev("Erro marcado como resolvido.");
                carregarErrosDev();
            } catch(e) {
                czkAlert("Não foi possível marcar como resolvido agora.");
            }
        }

        // Mostra no botão "Erros" da sub-aba quantos erros ainda estão pendentes (sem abrir a lista).
        async function atualizarBadgeErrosDev() {
            const badge = document.getElementById('dev-erros-badge');
            if(!badge) return;
            try {
                const { count, error } = await czkSupabase.from('czk_erros').select('id', { count: 'exact', head: true }).eq('resolvido', false);
                if(error) throw error;
                if(count && count > 0) { badge.textContent = count > 99 ? '99+' : String(count); badge.classList.remove('hidden'); }
                else badge.classList.add('hidden');
            } catch(e) { /* silencioso: se a tabela ainda não existe, só não mostra a badge */ }
        }

        function adicionarLogDev(mensagem) {
            const consoleDiv = document.getElementById("dev-console");
            if(consoleDiv) {
                const entry = document.createElement("div");
                entry.textContent = `> ${mensagem}`;
                consoleDiv.appendChild(entry);
                consoleDiv.scrollTop = consoleDiv.scrollHeight;
            }
        }

        function limparDadosTeste() {
            czkConfirm("⚠️ ATENÇÃO: Isso irá remover TODOS os dados de teste (pedidos, clientes, etc). Deseja continuar?", function() {
                czkConfirm("TEM CERTEZA? Esta ação não pode ser desfeita!", function() {
                    historicoPedidos = [];
                    clientesCadastrados = [];
                    czkSave("czk_pedidos", historicoPedidos);
                    czkSave("czk_clientes", clientesCadastrados);
                    adicionarLogDev("🗑️ Todos os dados de teste foram removidos.");
                    czkAlert("Dados de teste removidos com sucesso!");
                    atualizarDadosDev();
                    renderPedidosAtivos();
                    renderHistorico();
                });
            });
        }

        function exportarDados() {
            const dados = {
                produtos: produtos,
                configEmpresa: configEmpresa,
                logomarca: logomarca,
                historicoPedidos: historicoPedidos,
                clientesCadastrados: clientesCadastrados,
                entregadores: entregadores,
                cidadesDisponiveis: cidadesDisponiveis,
                taxasEntrega: taxasEntrega,
                bairrosPorCidade: bairrosPorCidade,
                dataExportacao: new Date().toISOString()
            };
            
            const json = JSON.stringify(dados, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `czk_dados_${new Date().toISOString().slice(0,10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            adicionarLogDev(`📤 Dados exportados com sucesso (${new Date().toLocaleTimeString()})`);
        }

        function importarDados() {
            document.getElementById('import-file').click();
        }

        function processarImportacao(event) {
            const file = event.target.files[0];
            if(!file) return;
            
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const dados = JSON.parse(e.target.result);
                    if(!dados.produtos || !dados.configEmpresa) {
                        czkAlert("Arquivo inválido. Certifique-se de que é um arquivo de exportação do sistema.");
                        return;
                    }
                    
                    czkConfirm("Isso irá substituir todos os dados atuais. Deseja continuar?", function() {
                        produtos = dados.produtos;
                        configEmpresa = dados.configEmpresa;
                        if(dados.logomarca) logomarca = dados.logomarca;
                        if(dados.historicoPedidos) historicoPedidos = dados.historicoPedidos;
                        if(dados.clientesCadastrados) clientesCadastrados = dados.clientesCadastrados;
                        if(dados.entregadores) entregadores = dados.entregadores;
                        if(dados.cidadesDisponiveis) cidadesDisponiveis = dados.cidadesDisponiveis;
                        if(dados.taxasEntrega) taxasEntrega = dados.taxasEntrega;
                        if(dados.bairrosPorCidade) bairrosPorCidade = dados.bairrosPorCidade;

                        czkSave("czk_produtos", produtos);
                        czkSave("czk_config", configEmpresa);
                        czkSave("czk_logomarca", logomarca);
                        czkSave("czk_pedidos", historicoPedidos);
                        czkSave("czk_clientes", clientesCadastrados);
                        czkSave("czk_entregadores", entregadores);
                        czkSave("czk_cidades", cidadesDisponiveis);
                        czkSave("czk_taxas", taxasEntrega);

                        carregarDados();
                        adicionarLogDev(`📥 Dados importados com sucesso! (${new Date().toLocaleTimeString()})`);
                        czkAlert("Dados importados com sucesso!");
                    });

                } catch(err) {
                    czkAlert("Erro ao importar dados: " + err.message);
                }
            };
            reader.readAsText(file);
            event.target.value = '';
        }

        // =========================================================================
        //  CONTROLE DE ENTREGAS (ADMIN)
        // =========================================================================
        function renderControleEntregas() { 
            const container = document.getElementById("controle-entregadores-container"); 
            if(!container) return; 
            const hoje = filtroDataControle ? filtroDataControle : obterDataAtualFormatada(); 
            // Mantém o campo de data sempre preenchido com a data que está sendo exibida (o dia de
            // hoje por padrão), pra não precisar escolher a data toda vez que abrir a aba — o
            // filtro de data só serve mesmo pra quando ele quiser ver um dia anterior.
            const inputData = document.getElementById("filtro-data-controle");
            if(inputData) {
                const [diaHoje, mesHoje, anoHoje] = hoje.split('/');
                const valorIso = `${anoHoje}-${mesHoje}-${diaHoje}`;
                if(inputData.value !== valorIso) inputData.value = valorIso;
            }
            const entregasMap = {}; 
            entregadores.forEach(e => entregasMap[e.login] = { entregador:e, pedidos:[] }); 
            historicoPedidos.forEach(p => { 
                if((p.status === "Saiu para entrega" || p.status === "Entrega finalizada" || p.status === "Cliente não encontrado") && p.entregador && p.data === hoje && entregasMap[p.entregador]) 
                    entregasMap[p.entregador].pedidos.push(p); 
            }); 
            const ativos = Object.values(entregasMap).filter(e => e.pedidos.length > 0); 
            if(ativos.length===0) { 
                container.innerHTML = "<p class='text-center text-white/50 py-4'>Nenhum entregador com pedidos nessa data.</p>"; 
                return; 
            } 
            let tabs = `<div class="flex flex-wrap gap-2 mb-4 border-b border-white/20 pb-2">`, 
                contents = `<div class="relative">`; 
            ativos.forEach((item,idx) => { 
                const login = item.entregador.login; 
                const totalEntregas = item.pedidos.length; 
                tabs += `<div class="flex items-center gap-2">
                    <button class="entregador-subtab ${idx===0?'active bg-blue-900/40 text-blue-400':'text-white/70 hover:text-white'} px-3 py-1.5 rounded-full text-sm font-semibold flex items-center gap-2" data-entregador="${login}"><i class="ph ph-moped"></i> ${login} (${totalEntregas} entregas)</button>
                    <button onclick="gerarReciboEntregador('${login}', '${hoje}')" title="Enviar recibo para ${login} via WhatsApp" class="bg-green-600 hover:bg-green-500 text-white w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0"><i class="nxi-ri-whatsapp-line"></i></button>
                </div>`; 
                contents += `<div id="entregador-pedidos-${login}" class="entregador-pedidos ${idx===0?'active':''}">${item.pedidos.map(p => `<div class="bg-black/40 p-4 rounded-xl border border-yellow-600/50 mb-3"><div class="flex justify-between items-start flex-wrap gap-2"><div><p class="text-xs font-bold text-yellow-400 mb-1">${formatarNumeroPedido(p)}</p><p class="text-white font-bold"><i class="ph ph-user"></i> ${p.clienteNome}</p><p class="text-sm text-white/60"><i class="ph ph-map-pin text-blue-400"></i> ${p.endereco}, ${p.cidade}</p><p class="text-sm text-white/60"><i class="nxi-ri-whatsapp-line text-green-400"></i> ${p.whatsapp}</p><p class="text-sm text-white/60"><i class="ph ph-credit-card"></i> ${p.metodo}</p><p class="text-xs ${p.status==='Entrega finalizada'?'text-blue-400':(p.status==='Cliente não encontrado'?'text-red-400':'text-green-400')} font-bold mt-1">Status: ${czkStatusLabel(p.status)}</p></div><div><p class="font-bold text-blue-400">R$ ${p.total.toFixed(2)}</p><p class="text-xs text-yellow-400">Você recebe: R$ ${czkTaxaRealEntregador(p).toFixed(2)}</p></div></div><div class="text-xs text-white/60 mt-2"><i class="ph ph-clock"></i> Aceito em: ${formatarDataHora(p.dataHoraAceite)}</div>${p.dataHoraFinalizado?`<div class="text-xs text-white/60"><i class="ph ph-check-circle"></i> Finalizado em: ${formatarDataHora(p.dataHoraFinalizado)}</div>`:''}<div class="mt-2 text-sm text-white/80"><strong>Itens:</strong><div class="text-xs text-white/60 czk-itens-pedido-lista">${p.itens.map(i=>`• ${i}`).join('<br>')}</div></div></div>`).join('')}</div>`; 
            }); 
            tabs += `</div>`; 
            contents += `</div>`; 
            container.innerHTML = tabs + contents; 
            document.querySelectorAll('.entregador-subtab').forEach(btn => { 
                btn.addEventListener('click', () => { 
                    const login = btn.getAttribute('data-entregador'); 
                    document.querySelectorAll('.entregador-subtab').forEach(b => { b.classList.remove('active', 'bg-blue-900/40', 'text-blue-400'); b.classList.add('text-white/70'); }); 
                    btn.classList.remove('text-white/70'); 
                    btn.classList.add('active', 'bg-blue-900/40', 'text-blue-400'); 
                    document.querySelectorAll('.entregador-pedidos').forEach(div=>div.classList.remove('active')); 
                    document.getElementById(`entregador-pedidos-${login}`).classList.add('active'); 
                }); 
            }); 
        }

        // Guarda os dados do recibo enquanto o lojista revisa a prévia, antes de decidir enviar.
        let _czkReciboAtual = null;

        function gerarReciboEntregador(login, dataReferencia) { 
            const entregador = entregadores.find(e => e.login === login); 
            if(!entregador) return czkAlert("Entregador não encontrado."); 
            const hoje = dataReferencia || obterDataAtualFormatada(); 
            // Mesmo critério usado no resumo do topo (renderControleEntregas): conta tanto os pedidos
            // que já saíram para entrega quanto os que já foram finalizados, senão o total do recibo
            // fica menor que o total mostrado na aba do entregador.
            const pedidos = historicoPedidos.filter(p => p.entregador === login && (p.status === "Saiu para entrega" || p.status === "Entrega finalizada") && p.data === hoje); 
            const totalEntregas = pedidos.length, totalTaxas = pedidos.reduce((acc,p)=>acc+czkTaxaRealEntregador(p),0); 
            const enderecos = pedidos.map(p => `${p.endereco} - ${p.cidade}`);
            const msg = `📄 *COMPROVANTE DE ENTREGAS* 📄\n\n*Entregador:* ${login}\n*Data:* ${hoje}\n*Total de entregas:* ${totalEntregas}\n*Total em taxas:* R$ ${totalTaxas.toFixed(2)}\n\n*Endereços entregues:*\n${enderecos.map(e=>`• ${e}`).join('\n') || 'Nenhum'}\n\nAgradecemos pelo trabalho! 🛵✨\n${configEmpresa.nome}`; 

            _czkReciboAtual = { whatsapp: entregador.whatsapp || '', msg };

            // Mostra só os 3 primeiros endereços na tela; o resto fica atrás de um botão "ver
            // mais", pra não lotar a tela inteira quando o entregador tem muitas entregas no dia
            // (a mensagem enviada pelo WhatsApp continua completa, com todos os endereços).
            const LIMITE = 3;
            const primeiros = enderecos.slice(0, LIMITE);
            const resto = enderecos.slice(LIMITE);
            let listaHtml = `<ul class="list-disc list-inside space-y-1">${primeiros.map(e=>`<li>${e}</li>`).join('') || '<li class="list-none text-white/50">Nenhum endereço</li>'}</ul>`;
            if (resto.length > 0) {
                listaHtml += `<div id="czk-recibo-enderecos-extra" class="hidden"><ul class="list-disc list-inside space-y-1 mt-1">${resto.map(e=>`<li>${e}</li>`).join('')}</ul></div>
                <button type="button" onclick="czkExpandirEnderecosRecibo()" id="czk-recibo-btn-mais" class="text-blue-400 text-xs font-semibold mt-2 underline">+ Ver mais ${resto.length} endereço${resto.length > 1 ? 's' : ''}</button>`;
            }

            document.getElementById('czk-recibo-conteudo').innerHTML = `
                <div class="grid grid-cols-2 gap-3 text-center">
                    <div class="bg-black/10 rounded-xl p-3"><p class="text-2xl font-bold text-blue-500">${totalEntregas}</p><p class="text-xs text-white/60">Entregas</p></div>
                    <div class="bg-black/10 rounded-xl p-3"><p class="text-2xl font-bold text-emerald-600">R$ ${totalTaxas.toFixed(2)}</p><p class="text-xs text-white/60">Total em taxas</p></div>
                </div>
                <div>
                    <p class="text-xs text-white/60 font-semibold uppercase mb-2">Endereços entregues</p>
                    ${listaHtml}
                </div>
                ${!entregador.whatsapp ? `<p class="text-xs text-yellow-600"><i class="ph ph-warning"></i> Este entregador não tem WhatsApp cadastrado — ao tocar em Enviar, o texto vai aparecer pra você copiar.</p>` : ''}
            `;
            document.getElementById('czk-modal-recibo-entregador').style.display = 'flex';
        }

        function czkExpandirEnderecosRecibo() {
            const extra = document.getElementById('czk-recibo-enderecos-extra');
            const btn = document.getElementById('czk-recibo-btn-mais');
            if (extra) extra.classList.remove('hidden');
            if (btn) btn.classList.add('hidden');
        }

        function fecharModalReciboEntregador() {
            document.getElementById('czk-modal-recibo-entregador').style.display = 'none';
            _czkReciboAtual = null;
        }

        // Chamado ao tocar em "Enviar" na prévia do recibo: abre o WhatsApp do entregador já
        // com a mensagem pronta, ou mostra o texto pra copiar se ele não tiver WhatsApp cadastrado.
        function czkConfirmarEnvioReciboWhats() {
            if (!_czkReciboAtual) return;
            const { whatsapp, msg } = _czkReciboAtual;
            fecharModalReciboEntregador();
            if (whatsapp) {
                let numero = whatsapp.replace(/\D/g,''); 
                if(!numero.startsWith('55')) numero='55'+numero; 
                const linkRecibo = `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;
                const abaRecibo = window.open(linkRecibo,'_blank');
                if(!abaRecibo) window.location.href = linkRecibo;
            } else {
                czkAlert("WhatsApp não cadastrado. Copie o texto abaixo:\n\n" + msg);
            }
        }

        // Gera um recibo único, consolidando TODOS os entregadores que trabalharam numa data —
        // uma espécie de "recibo total" da equipe inteira, para conferência do proprietário
        // (não é enviado a um WhatsApp específico, já que reúne vários entregadores de uma vez).
        function gerarRelatorioTotalEntregas(dataReferencia) {
            const hoje = dataReferencia || obterDataAtualFormatada();
            const entregasMap = {};
            entregadores.forEach(e => entregasMap[e.login] = []);
            historicoPedidos.forEach(p => {
                if((p.status === "Saiu para entrega" || p.status === "Entrega finalizada" || p.status === "Cliente não encontrado") && p.entregador && p.data === hoje && entregasMap[p.entregador])
                    entregasMap[p.entregador].push(p);
            });
            const linhas = [];
            let totalGeralEntregas = 0, totalGeralTaxas = 0;
            Object.keys(entregasMap).forEach(login => {
                const pedidos = entregasMap[login];
                if(pedidos.length === 0) return;
                const totalEntregas = pedidos.length;
                const totalTaxas = pedidos.reduce((acc,p)=>acc+czkTaxaRealEntregador(p),0);
                totalGeralEntregas += totalEntregas;
                totalGeralTaxas += totalTaxas;
                linhas.push(`*${login}:* ${totalEntregas} entregas - R$ ${totalTaxas.toFixed(2)}`);
            });
            if(linhas.length === 0) return czkAlert("Nenhum entregador com pedidos nessa data.");
            const msg = `📄 *RELATÓRIO TOTAL DE ENTREGAS* 📄\n\n*Data:* ${hoje}\n\n${linhas.join('\n')}\n\n*Total geral de entregas:* ${totalGeralEntregas}\n*Total geral em taxas:* R$ ${totalGeralTaxas.toFixed(2)}\n\n${configEmpresa.nome}`;
            czkAlert(msg);
        }

        function aplicarFiltroDataControle() {
            const data = document.getElementById("filtro-data-controle").value;
            if(!data) return czkAlert("Selecione uma data.");
            const [ano, mes, dia] = data.split('-');
            filtroDataControle = `${dia}/${mes}/${ano}`;
            renderControleEntregas();
        }

        function limparFiltroDataControle() {
            filtroDataControle = null;
            document.getElementById("filtro-data-controle").value = "";
            renderControleEntregas();
        }

        // =========================================================================
        //  IMPRESSÃO EM REDE (ESC/POS) — impressoras térmicas via Wi-Fi ou cabo
        // =========================================================================
        // O navegador não consegue abrir conexão TCP bruta (porta 9100) sozinho, então os
        // dados ESC/POS são enviados para um pequeno servidor-ponte local ("print-bridge.js",
        // que roda com "node print-bridge.js" na mesma rede das impressoras), e ele repassa
        // os bytes pra impressora.
        let impressorasConfig = { bridgeUrl: "http://localhost:9123", lista: [] };

        function carregarImpressoras() {
            const cfg = czkGet("czk_impressoras");
            if(cfg && typeof cfg === "object") {
                impressorasConfig = { bridgeUrl: cfg.bridgeUrl || "http://localhost:9123", lista: Array.isArray(cfg.lista) ? cfg.lista : [] };
            }
            const inputUrl = document.getElementById("impressora-bridge-url");
            if(inputUrl) inputUrl.value = impressorasConfig.bridgeUrl;
            renderImpressorasAdmin();
        }

        function renderImpressorasAdmin() {
            const container = document.getElementById("lista-impressoras-admin");
            if(!container) return;
            if(!impressorasConfig.lista.length) {
                container.innerHTML = "<p class='text-center text-white/50 py-2 text-sm'>Nenhuma impressora cadastrada ainda.</p>";
                return;
            }
            container.innerHTML = impressorasConfig.lista.map((imp, idx) => `<div class="bg-black/30 p-3 rounded-xl flex flex-wrap justify-between items-center gap-2"><div><p class="text-white font-bold text-sm"><i class="ph ph-printer text-blue-400"></i> ${imp.nome}</p><p class="text-white/50 text-xs">${imp.ip}:${imp.porta || 9100} · ${imp.largura || 80}mm · ${imp.codificacao === "utf8" ? "UTF-8" : "Sem acentos"}</p></div><div class="flex gap-2"><button onclick="imprimirTeste(${idx})" class="bg-blue-700 hover:bg-blue-600 px-3 py-1.5 rounded-lg text-xs"><i class="ph ph-test-tube"></i> Testar</button><button onclick="removerImpressora(${idx})" class="bg-red-700 hover:bg-red-600 px-3 py-1.5 rounded-lg text-xs"><i class="ph ph-trash"></i></button></div></div>`).join("");
        }

        function adicionarImpressora() {
            const nome = document.getElementById("nova-impressora-nome").value.trim();
            const ip = document.getElementById("nova-impressora-ip").value.trim();
            const porta = parseInt(document.getElementById("nova-impressora-porta").value) || 9100;
            const largura = parseInt(document.getElementById("nova-impressora-largura").value) || 80;
            const codificacao = document.getElementById("nova-impressora-codificacao").value || "ascii";
            if(!nome || !ip) return czkAlert("Preencha ao menos o nome e o IP da impressora.");
            impressorasConfig.lista.push({ nome, ip, porta, largura, codificacao });
            czkSave("czk_impressoras", impressorasConfig);
            document.getElementById("nova-impressora-nome").value = "";
            document.getElementById("nova-impressora-ip").value = "";
            document.getElementById("nova-impressora-porta").value = "9100";
            renderImpressorasAdmin();
            czkAlert(`Impressora "${nome}" adicionada!`);
        }

        function removerImpressora(idx) {
            const imp = impressorasConfig.lista[idx];
            if(!imp) return;
            czkConfirm(`Remover a impressora "${imp.nome}"?`, () => {
                impressorasConfig.lista.splice(idx, 1);
                czkSave("czk_impressoras", impressorasConfig);
                renderImpressorasAdmin();
            });
        }

        function salvarImpressoras() {
            const bridgeUrl = (document.getElementById("impressora-bridge-url").value || "").trim() || "http://localhost:9123";
            impressorasConfig.bridgeUrl = bridgeUrl;
            czkSave("czk_impressoras", impressorasConfig);
            czkAlert("Configurações de impressora salvas!");
        }

        async function testarBridge() {
            const bridgeUrl = ((document.getElementById("impressora-bridge-url").value || "").trim() || "http://localhost:9123").replace(/\/$/, "");
            try {
                const resp = await fetch(`${bridgeUrl}/status`);
                if(!resp.ok) throw new Error("offline");
                czkAlert("Servidor-ponte encontrado e respondendo! ✅\n\nJá pode cadastrar as impressoras e imprimir.");
            } catch(e) {
                czkAlert(`Não foi possível conectar ao servidor-ponte em "${bridgeUrl}".\n\nVerifique se o "print-bridge.js" está rodando neste computador (comando: node print-bridge.js) e se o endereço acima está correto.`);
            }
        }

        // Remove acentos para garantir compatibilidade universal com qualquer impressora ESC/POS
        // (algumas usam páginas de código diferentes e "engasgam" com acentos em UTF-8).
        function czkRemoverAcentosImpressora(str) {
            return String(str).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        }

        function czkTextoParaBytesEsc(txt, codificacao) {
            let s = String(txt);
            if(codificacao !== "utf8") s = czkRemoverAcentosImpressora(s);
            return Array.from(new TextEncoder().encode(s));
        }

        // Monta uma linha "2x Produto ......... R$ 20,00" alinhando o preço à direita.
        // Se o nome for grande demais pra caber, quebra em duas linhas.
        function czkFormatarLinhaEsc(qtdStr, nomeStr, precoStr, cols) {
            const esquerda = `${qtdStr} ${nomeStr}`;
            const espacos = cols - precoStr.length;
            if(esquerda.length >= espacos) {
                return esquerda + "\n" + " ".repeat(Math.max(cols - precoStr.length, 1)) + precoStr;
            }
            return esquerda + " ".repeat(espacos - esquerda.length) + precoStr;
        }

        // Gera os bytes ESC/POS (comandos + texto) do cupom de um pedido.
        function gerarESCPOS(pedido, impressora) {
            const cols = (parseInt(impressora.largura) === 58) ? 32 : 48;
            const cod = impressora.codificacao || "ascii";
            const ESC = 0x1B, GS = 0x1D;
            let bytes = [];
            const add = arr => { bytes = bytes.concat(arr); };
            const texto = t => add(czkTextoParaBytesEsc(t, cod));
            const linha = (t = "") => { texto(t); add([0x0A]); };
            const separador = () => linha("-".repeat(cols));
            const alinhar = n => add([ESC, 0x61, n]); // 0=esq, 1=centro, 2=dir
            const negrito = on => add([ESC, 0x45, on ? 1 : 0]);
            const tamanho = (w, h) => add([GS, 0x21, ((w & 0x07) << 4) | (h & 0x07)]);

            add([ESC, 0x40]); // inicializa impressora

            alinhar(1); negrito(true); tamanho(1, 1);
            linha(configEmpresa.nome || "LOJA");
            tamanho(0, 0); negrito(false);
            if(configEmpresa.endereco) linha(configEmpresa.endereco);
            if(configEmpresa.whatsapp) linha("WhatsApp: " + configEmpresa.whatsapp);
            separador();

            alinhar(0); negrito(true); tamanho(1, 0);
            linha(formatarNumeroPedido(pedido));
            tamanho(0, 0); negrito(false);
            linha(`Data: ${pedido.data || ""} ${pedido.hora || ""}`);
            linha(`Cliente: ${pedido.clienteNome || pedido.cliente || ""}`);
            if(pedido.whatsapp) linha(`Telefone: ${pedido.whatsapp}`);
            if(pedido.tipoEntrega === "retirada") {
                negrito(true); tamanho(1, 0);
                linha("*** RETIRADA NO LOCAL ***");
                linha("NAO SAI PARA ENTREGA");
                tamanho(0, 0); negrito(false);
            } else {
                linha("Entrega:");
                linha(`${pedido.endereco || ""}${pedido.cidade ? ", " + pedido.cidade : ""}`);
            }
            linha(`Pagamento: ${pedido.metodo || ""}`);
            if(pedido.trocoPara) { negrito(true); linha(`TROCO PARA: R$ ${pedido.trocoPara}`); negrito(false); }
            separador();

            negrito(true); linha("ITENS"); negrito(false);
            const itens = (pedido.itensOriginais && pedido.itensOriginais.length) ? pedido.itensOriginais : null;
            if(itens) {
                itens.forEach(i => {
                    const totalItem = (i.preco || 0) * (i.quantidade || 1);
                    linha(czkFormatarLinhaEsc(`${i.quantidade}x`, i.nome, `R$ ${totalItem.toFixed(2)}`, cols));
                });
            } else {
                (pedido.itens || []).forEach(i => linha("- " + i));
            }
            separador();

            if(pedido.subtotalProdutos != null) linha(czkFormatarLinhaEsc("", "Subtotal:", `R$ ${pedido.subtotalProdutos.toFixed(2)}`, cols));
            if(pedido.descontoValor) linha(czkFormatarLinhaEsc("", `Desconto (${pedido.cupomCodigo || ""}):`, `-R$ ${pedido.descontoValor.toFixed(2)}`, cols));
            if(pedido.tipoEntrega !== "retirada" && (pedido.freteValor || pedido.freteValorReal)) {
                linha(czkFormatarLinhaEsc("", "Taxa (cliente paga):", `R$ ${(pedido.freteValor || 0).toFixed(2)}`, cols));
                if(pedido.freteValorReal && pedido.freteValorReal !== pedido.freteValor) {
                    linha(czkFormatarLinhaEsc("", "Taxa (entregador):", `R$ ${pedido.freteValorReal.toFixed(2)}`, cols));
                }
            }
            negrito(true); tamanho(1, 1);
            linha(czkFormatarLinhaEsc("", "TOTAL:", `R$ ${(pedido.total || 0).toFixed(2)}`, cols));
            tamanho(0, 0); negrito(false);
            separador();

            if(pedido.observacoes) {
                alinhar(0); negrito(true); linha("OBSERVACOES:"); negrito(false);
                linha(pedido.observacoes);
                separador();
            }

            alinhar(1);
            linha("Obrigado pela preferencia!");
            if(configEmpresa.nome) linha(configEmpresa.nome);
            add(Array(3).fill(0x0A)); // avança papel antes de cortar
            add([GS, 0x56, 0x00]); // corte total

            return new Uint8Array(bytes);
        }

        function czkBytesParaBase64(bytes) {
            let binary = "";
            const tam = 0x8000;
            for(let i = 0; i < bytes.length; i += tam) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + tam));
            return btoa(binary);
        }

        async function czkEnviarParaImpressora(bytes, impressora) {
            const bridgeUrl = (impressorasConfig.bridgeUrl || "http://localhost:9123").replace(/\/$/, "");
            try {
                const resp = await fetch(`${bridgeUrl}/print`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ ip: impressora.ip, porta: impressora.porta || 9100, dadosBase64: czkBytesParaBase64(bytes) })
                });
                const j = await resp.json().catch(() => ({}));
                if(!resp.ok || !j.ok) throw new Error(j.erro || "Falha ao imprimir");
                return true;
            } catch(e) {
                czkAlert(`Não foi possível imprimir em "${impressora.nome}".\n\nVerifique se:\n• O servidor-ponte (print-bridge.js) está rodando\n• A impressora está ligada e na mesma rede (IP: ${impressora.ip})\n\nErro: ${e.message}`);
                return false;
            }
        }

        function imprimirTeste(idx) {
            const imp = impressorasConfig.lista[idx];
            if(!imp) return;
            const pedidoTeste = {
                numero: 0, clienteNome: "Cliente Teste", whatsapp: "(00) 00000-0000",
                endereco: "Rua Exemplo, 123 - Bairro", cidade: "Cidade Teste", metodo: "PIX",
                tipoEntrega: "entrega", data: obterDataAtualFormatada(),
                hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
                itensOriginais: [{ nome: "Item de teste", quantidade: 1, preco: 10 }],
                subtotalProdutos: 10, freteValor: 5, total: 15
            };
            czkEnviarParaImpressora(gerarESCPOS(pedidoTeste, imp), imp).then(ok => { if(ok) czkAlert(`Impressão de teste enviada para "${imp.nome}"!`); });
        }

        // Chamado pelo botão "Imprimir" nos cards de pedido (novos, em andamento, histórico)
        function imprimirPedido(pedidoId) {
            const pedido = historicoPedidos.find(p => p.id == pedidoId);
            if(!pedido) return czkAlert("Pedido não encontrado.");
            if(!impressorasConfig.lista.length) {
                return czkAlert('Nenhuma impressora cadastrada.\n\nVá em Admin > Impressora para configurar uma impressora de rede.');
            }
            if(impressorasConfig.lista.length === 1) {
                executarImpressaoPedido(pedido, impressorasConfig.lista[0]);
                return;
            }
            window._czkPedidoParaImprimir = pedido;
            const lista = document.getElementById("czk-lista-impressoras-selecao");
            lista.innerHTML = impressorasConfig.lista.map((imp, idx) => `<button onclick="selecionarImpressoraEImprimir(${idx})" class="w-full text-left bg-black/5 hover:bg-black/10 border border-blue-700/30 rounded-xl p-3 mb-2 flex items-center gap-2"><i class="ph ph-printer text-blue-600"></i> <span class="font-semibold">${imp.nome}</span> <span class="text-xs opacity-50 ml-auto">${imp.ip}</span></button>`).join("");
            document.getElementById("czk-modal-impressora").style.display = "flex";
        }
        function selecionarImpressoraEImprimir(idx) {
            document.getElementById("czk-modal-impressora").style.display = "none";
            const pedido = window._czkPedidoParaImprimir, imp = impressorasConfig.lista[idx];
            if(pedido && imp) executarImpressaoPedido(pedido, imp);
        }
        function fecharModalImpressora() { document.getElementById("czk-modal-impressora").style.display = "none"; }
        async function executarImpressaoPedido(pedido, impressora) {
            const ok = await czkEnviarParaImpressora(gerarESCPOS(pedido, impressora), impressora);
            if(ok) czkAlert(`Pedido enviado para a impressora "${impressora.nome}"!`);
        }

        // Reproduzir som de alerta para notificações de cancelamento
        function reproduzirSomAlerta() {
            try {
                const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                oscillator.frequency.value = 880; // Nota A5
                oscillator.type = 'sine';
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.5);
            } catch(e) {
                console.log('Som não disponível:', e.message);
            }
        }

        // =========================================================================
        //  INICIALIZAÇÃO
        // =========================================================================
        async function carregarDados() {
            const czkCoverEl = document.getElementById("tela-carregamento-inicial");
            const czkEsconderCover = () => {
                if(!czkCoverEl) return;
                czkCoverEl.style.opacity = "0";
                czkCoverEl.style.pointerEvents = "none";
                setTimeout(() => { czkCoverEl.style.display = "none"; }, 260);
            };

            // 1) A notificação/vídeo é a PRIMEIRA coisa a aparecer, sempre, na hora - ela usa
            // só dados locais (carregarPromoNotif() só lê localStorage) e não espera NADA de
            // rede. Ela funciona como a própria "tela de carregamento": enquanto ela está na
            // tela (cobrindo tudo), o resto do app (marca, cardápio, dados do Supabase) é
            // carregado em paralelo, por trás dela - não espera ela fechar pra começar.
            detectarModoMesa();
            carregarPromoNotif();
            const czkEstaNoAdminUrl = window.location.pathname.replace(/\/+$/, '').endsWith('/admin');
const czkVaiMostrarPromo = !clienteAtual
    && !czkEstaNoAdminUrl
    && document.getElementById("screen-login").style.display !== "none"
    && !!promoNotifConfig.ativa;
            if(czkVaiMostrarPromo) {
                requestAnimationFrame(() => requestAnimationFrame(exibirNotificacaoPromo));
            }

            // 2) Em paralelo (não espera a notificação fechar): aplica a marca (logo/fundo/
            // cores) já com o que tiver salvo neste aparelho. Isso é reaplicado de novo, com
            // os dados definitivos, assim que o Supabase responder (mais abaixo).
            let c = czkGet("czk_config"); if(c && Object.keys(c).length) configEmpresa = c;
            let logo = czkGet("czk_logomarca"); if(logo && Object.keys(logo).length) { logomarca = logo; if(!logomarca.tamanho) logomarca.tamanho = 100; }
            carregarConfigFundo();
            carregarConfigCorPainel();
            carregarAparencia();
            carregarCustomizacao();
            aplicarIconeAppFavicon(customizacaoConfig);
            atualizarPreviewCustomizacao();
            aplicarConfig();
            aplicarAparencia();
            aplicarLogomarcaAuth();
            aplicarLogomarcaApp();
            aplicarAlturaHeaderCliente();

            // 3) Só existe cache local (marca real) neste aparelho depois que uma atualização
            // em tempo real já rodou aqui pelo menos uma vez. A notificação/vídeo tem uma
            // camada (z-index) mais alta que essa tela neutra de carregamento, então ela
            // sempre aparece por cima dela, não importa o estado da marca. Por isso a tela
            // neutra só é escondida quando a marca REAL já está confirmada (cache local
            // agora, ou os dados do Supabase mais abaixo) - nunca só porque a notificação
            // está aparecendo. Isso evita mostrar o fundo/logo padrão (errado) por baixo da
            // notificação, caso ela feche antes dos dados reais chegarem.
            const czkTemCacheLocal = ["czk_config","czk_logomarca","czk_bg_config"].some(k => {
                try { return localStorage.getItem(k) !== null; } catch(e) { return false; }
            });
            if(czkTemCacheLocal) czkEsconderCover();

            // ACELERADOR: a imagem do biscoito da sorte só existia UMA vez de verdade no
            // arquivo (no painel admin, id="biscoito-preview-emoji"); a versão que o cliente vê
            // (id="biscoito-emoji") reaproveita o mesmo base64 em vez de carregar ~36KB duplicados.
            const czkBiscoitoOrigem = document.getElementById("biscoito-preview-emoji");
            const czkBiscoitoDestino = document.getElementById("biscoito-emoji");
            if(czkBiscoitoOrigem && czkBiscoitoDestino) czkBiscoitoDestino.src = czkBiscoitoOrigem.src;

            inicializarBairrosPadrao();
            // C5 - Busca apenas o essencial para abrir a tela rápido
            const chavesEssenciais = ['czk_config', 'czk_logomarca', 'czk_produtos', 'czk_categorias_cardapio', 'czk_bg_config', 'czk_aparencia', 'czk_customizacao', 'czk_licenca'];
            await czkCarregarRemoto(chavesEssenciais);

            if(!czkTemCacheLocal) {
                // Não tinha cache local: só agora, com os dados reais do Supabase (ou o
                // padrão do sistema, no pior caso de estar offline mesmo na 1ª vez),
                // aplicamos a marca de verdade e revelamos a tela.
                c = czkGet("czk_config"); if(c && Object.keys(c).length) configEmpresa = c;
                logo = czkGet("czk_logomarca"); if(logo && Object.keys(logo).length) { logomarca = logo; if(!logomarca.tamanho) logomarca.tamanho = 100; }
                carregarConfigFundo();
                aplicarConfig();
                aplicarLogomarcaAuth();
                aplicarLogomarcaApp();
                czkEsconderCover();
            }

            // ============================= CARREGAMENTO EM ETAPAS =============================
            // 1) Notificação/vídeo promocional -> já apareceu lá em cima, sem esperar rede.
            // 2) Tela de login+senha e cadastro -> já estão na tela via CSS desde o início.
            // 3) Cardápio -> é a PRÓXIMA coisa que o cliente precisa ver. Os dados essenciais
            //    pra montar o cardápio são processados e renderizados primeiro, antes de
            //    qualquer coisa que só interessa à Área Restrita.
            // 4) Carrinho + pagamento + entrega -> processado logo em seguida, pronto quando
            //    o cliente for adicionar o primeiro item.
            // 5) Resto (entregadores, mesas, comandas, garçons, impressoras, sorteios, licença,
            //    relatórios) -> só é montado depois, com requestIdleCallback, ou quando o
            //    cliente/lojista realmente abrir aquela tela. Notificações de status de pedido
            //    ("saiu pra entrega", "em produção" etc.) continuam chegando na hora, por conta
            //    do realtime — elas não dependem de nada ter sido pré-renderizado.
            // ====================================================================================

            // ---- Etapa 3: CARDÁPIO ----
            carregarClientesCadastrados();
            czkRestaurarSessaoClienteAdmin(); // login "lembrado": pula a tela de login se já tiver sessão salva neste aparelho
            let p = czkGet("czk_produtos"); if(Array.isArray(p)) produtos = p;
            let ings = czkGet("czk_ingredientes"); if(ings && ings.length) ingredientes = ings;
            let ncat = czkGet("czk_categorias_cardapio"); if(ncat && ncat.length) categoriasCardapio = ncat;
            c = czkGet("czk_config"); if(c && Object.keys(c).length) configEmpresa = c;
            logo = czkGet("czk_logomarca"); if(logo && Object.keys(logo).length) { logomarca = logo; if(!logomarca.tamanho) logomarca.tamanho = 100; }
            carregarAparencia();
            carregarCustomizacao();
            aplicarIconeAppFavicon(customizacaoConfig);
            atualizarPreviewCustomizacao();
            carregarConfigFundo();
            aplicarConfig();
            aplicarAparencia();
            aplicarLogomarcaAuth();
            aplicarLogomarcaApp();
            aplicarAlturaHeaderCliente();
            renderFiltroCategoriasCliente();
            renderCardapio("promocao");
            renderCarrosselAnimado();

            // ---- Etapa 4: CARRINHO + PAGAMENTO + ENTREGA ----
            let h = czkGet("czk_pedidos"); if(h) historicoPedidos = h;
            let cp = czkGet("czk_contador_pedidos"); contadorPedidos = cp || 0;
            carregarCidades();
            carregarTaxas();
            carregarCupons();
            carregarOfertasPessoais();
            carregarCupomEnvios();
            carregarBiscoito();
            renderizarGaleriaFundo();
            // CORREÇÃO: quando a sessão do cliente é restaurada automaticamente ao atualizar
            // a página (czkRestaurarSessaoClienteAdmin, alguns passos acima), o banner de
            // cupom já tentava aparecer ANTES dos cupons terem sido carregados do Supabase
            // (carregarCupons()/carregarCupomEnvios() só rodam aqui embaixo) — por isso o
            // cupom "sumia" até o cliente abrir o carrinho, quando outra tela recalculava
            // tudo de novo. Re-verifica agora, com os dados já carregados de verdade.
            if (clienteAtual) verificarCupomPublicoDestaque();

            czkAssinarRealtime(); // a partir daqui, mudanças e notificações de status de pedido chegam na hora

            // ---- Etapa 5: RESTO, SOB DEMANDA (Área Restrita) ----
            // Só roda quando o navegador estiver ocioso, e cada painel abaixo já se
            // auto-renderiza de novo no momento em que é aberto (renderAdminProdutos ao
            // trocar de nicho, renderHistorico ao editar pedido, etc.), então adiar a
            // primeira renderização é seguro.
            const czkAgendarOcioso = (fn) => ('requestIdleCallback' in window) ? requestIdleCallback(fn, {timeout: 1500}) : setTimeout(fn, 200);
            czkAgendarOcioso(async () => {
                // C5 - Baixa o resto dos dados em segundo plano
                const todasAsChaves = ['czk_pedidos', 'czk_contador_pedidos', 'czk_clientes', 'czk_entregadores', 'czk_mesas', 'czk_comandas', 'czk_garcons', 'czk_cidades', 'czk_taxas', 'czk_cupons', 'czk_ofertas_pessoais', 'czk_cupom_envios', 'czk_sorteios', 'czk_chat_suporte', 'czk_chat_suporte_meta', 'czk_localizacoes_entregadores', 'czk_geocache_enderecos', 'czk_chat_entregadores', 'czk_chamados_garcom', 'czk_promo_notif', 'czk_biscoito', 'czk_impressoras', 'czk_ingredientes'];
                const chavesEssenciais = ['czk_config', 'czk_logomarca', 'czk_produtos', 'czk_categorias_cardapio', 'czk_bg_config', 'czk_aparencia', 'czk_customizacao', 'czk_licenca'];
                const chavesRestantes = todasAsChaves.filter(c => !chavesEssenciais.includes(c));
                await czkCarregarRemoto(chavesRestantes);

                // Aplica nas variáveis os dados que acabaram de chegar do Supabase
                // (sem isso, quem abre o site sem cache local via pedidos/clientes vazios)
                const pedidosRemotos = czkGet("czk_pedidos"); if(Array.isArray(pedidosRemotos)) historicoPedidos = pedidosRemotos;
                const contadorRemoto = czkGet("czk_contador_pedidos"); if(typeof contadorRemoto === "number") contadorPedidos = contadorRemoto;
                carregarClientesCadastrados();
                
                // Atualiza as telas do admin/entregador com os dados novos
                if(adminLogado) { renderHistorico(); renderPedidosAtivos(); renderControleEntregas(); renderCancelamentosAdmin(); renderPedidosFinalizadosAdmin(); renderPedidosRetiradaAdmin(); renderBalcaoAdmin(); }
                if(entregadorLogado) { renderPedidosDisponiveis(); renderMinhasEntregas(); }
                if(cozinhaLogada) { renderCozinhaPainel(); }
                if(clienteAtual) { atualizarHistoricoCliente(); renderListaSuporteCliente(); }
                let cs = czkGet("czk_chat_suporte"); if(cs) chatSuporte = cs;
                let csm = czkGet("czk_chat_suporte_meta"); if(csm) chatSuporteMeta = csm;
                let lic = czkGet("czk_licenca"); if(lic && Object.keys(lic).length) licencaConfig = czkMigrarPlanoAntigo(lic);
                let locs = czkGet("czk_localizacoes_entregadores"); if(locs) localizacoesEntregadores = locs;
                let geocache = czkGet("czk_geocache_enderecos"); if(geocache) cacheGeocodeEnderecos = geocache;
                let chats = czkGet("czk_chat_entregadores"); if(chats) chatEntregadores = chats;
                let chamados = czkGet("czk_chamados_garcom"); if(chamados) chamadosGarcom = chamados;
                atualizarBadgeEstoqueBaixo();
                carregarSorteios();
                carregarEntregadores();
                czkRestaurarSessaoEntregador(); // login "lembrado" do entregador
                carregarMesas();
                carregarComandas();
                carregarGarcons();
                czkRestaurarSessaoGarcom(); // login "lembrado" do garçom
                carregarImpressoras();
                if(adminLogado) { renderNichosAdminTabs(); renderAdminProdutos(); renderHistorico(); }
                atualizarBairros();
                atualizarPreviewTamanho();
                if(devLogado) atualizarDadosDev();
                atualizarBolinhaSuporte();
                atualizarBolinhaEntregador();
                aplicarRestricoesPlano();
            });
        }

        // Event listener para atualizar campo de valor quando tipo de cupom mudar
        document.addEventListener('DOMContentLoaded', () => {
            const selectTipo = document.getElementById('cupom-tipo');
            if (selectTipo) {
                selectTipo.addEventListener('change', atualizarCampoValorCupom);
            }
        });
        
        // Se o DOM já estiver carregado, adiciona o listener agora
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
                const selectTipo = document.getElementById('cupom-tipo');
                if (selectTipo) {
                    selectTipo.addEventListener('change', atualizarCampoValorCupom);
                }
            });
        } else {
            const selectTipo = document.getElementById('cupom-tipo');
            if (selectTipo) {
                selectTipo.addEventListener('change', atualizarCampoValorCupom);
            }
        }
        
        // =========================================================================
        //  PWA - registra o Service Worker assim que a página carrega (independente
        //  de o cliente ativar notificações push ou não). É isso que faz o navegador
        //  considerar o site "instalável" como app.
        // =========================================================================
        if('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('[PWA] Falha ao registrar sw.js:', e));
            });
        }

        // Captura o evento que o Chrome/Android dispara quando o app pode ser instalado,
        // pra podermos mostrar nosso próprio botão "Instalar app" em vez de depender
        // só do menu do navegador. (No iPhone/Safari não existe esse evento - lá a
        // instalação é manual: Compartilhar > Adicionar à Tela de Início.)
        let czkPromptInstalacao = null;
        window.addEventListener('beforeinstallprompt', (event) => {
            event.preventDefault();
            czkPromptInstalacao = event;
            const btn = document.getElementById('btn-instalar-app');
            if(btn) btn.style.display = 'flex';
        });

        async function czkInstalarApp() {
            const btn = document.getElementById('btn-instalar-app');
            if(!czkPromptInstalacao) {
                czkAlert('Pra instalar: toque no menu (⋮) do navegador e escolha "Instalar app" ou "Adicionar à tela inicial".');
                return;
            }
            czkPromptInstalacao.prompt();
            await czkPromptInstalacao.userChoice;
            czkPromptInstalacao = null;
            if(btn) btn.style.display = 'none';
        }

        window.addEventListener('appinstalled', () => {
            const btn = document.getElementById('btn-instalar-app');
            if(btn) btn.style.display = 'none';
        });

        // ===================== Sincroniza o botão flutuante "MEU PEDIDO" com a tela do cliente =====================
        // Esse botão agora vive FORA do #app-shell (ver comentário HTML dele), pra continuar flutuando de
        // verdade ao rolar a tela no computador. Só que, antes, ele "vinha de graça" escondido/mostrado
        // junto com a tela do cliente (#app-cliente) só por estar dentro dela. Como agora ele é independente,
        // esse pedacinho de código replica manualmente esse mesmo comportamento: o botão só aparece quando
        // #app-cliente está visível (nunca durante login/cadastro/admin/cozinha/garçom/entregador).
        (function czkSincronizarBotaoCarrinhoFlutuante() {
            const appCliente = document.getElementById("app-cliente");
            const wrapperBtn = document.getElementById("wrapper-cart-float-btn");
            if (!appCliente || !wrapperBtn) return;

            const idsPaineisTrabalho = ['admin-panel', 'cozinha-panel', 'garcom-panel', 'entregador-panel', 'modal-scanner-mesa'];
            const paineisTrabalho = idsPaineisTrabalho.map(id => document.getElementById(id)).filter(Boolean);

            function estaVisivel(el) {
                const d = el.style.display;
                return d === 'block' || d === 'flex' || d === 'grid';
            }

            function algumPainelDeTrabalhoAberto() {
                return paineisTrabalho.some(estaVisivel);
            }

            function atualizar() {
                wrapperBtn.style.display = (estaVisivel(appCliente) && !algumPainelDeTrabalhoAberto()) ? "" : "none";
            }

            new MutationObserver(atualizar).observe(appCliente, { attributes: true, attributeFilter: ['style'] });
            paineisTrabalho.forEach(painel => {
                new MutationObserver(atualizar).observe(painel, { attributes: true, attributeFilter: ['style', 'class'] });
            });
            atualizar();
        })();

        // ===================== Auto-reenquadramento de telas =====================
        // Problema que isso resolve: no computador (mouse), o #app-shell vira uma "moldura" de app
        // de 560px de largura (pra ficar bonito, como um celular centralizado). Isso é ótimo pras
        // telas do cliente, mas atrapalha os painéis de trabalho — cozinha (KDS), garçom, admin e
        // entregador — que têm grades/tabelas feitas pra usar a tela toda, e ficavam espremidas.
        // Aqui a gente detecta automaticamente quando um desses painéis abre (via style.display) e
        // liga a classe "app-shell-expandido" no #app-shell, que solta a largura máxima (ver CSS
        // acima). Quando o painel fecha, a classe é removida e o app volta a ficar na moldura
        // estreita. Não precisa tocar em nenhuma função abrirCozinha/fecharAdmin/etc já existente.
        (function czkAutoReenquadramento() {
            const idsPaineisAmplos = ['cozinha-panel', 'garcom-panel', 'admin-panel', 'entregador-panel'];
            const appShell = document.getElementById('app-shell');
            if (!appShell) return;

            function estaVisivel(el) {
                const d = el.style.display;
                return d === 'block' || d === 'flex' || d === 'grid';
            }

            function atualizar() {
                const algumPainelAberto = idsPaineisAmplos.some(id => {
                    const el = document.getElementById(id);
                    return el && estaVisivel(el);
                });
                appShell.classList.toggle('app-shell-expandido', algumPainelAberto);
            }

            idsPaineisAmplos.forEach(id => {
                const el = document.getElementById(id);
                if (!el) return;
                new MutationObserver(atualizar).observe(el, { attributes: true, attributeFilter: ['style'] });
            });

            atualizar();
        })();

        carregarDados();

        // Se a pessoa chegou direto em /admin/ (ex: veio do botão "Acesso Privado"
        // do site do cliente, ou colocou o link direto no navegador), já abre o
        // login de proprietário sozinho, sem precisar clicar em nada.
        (function czkAutoAbrirLoginAdmin() {
            const estaNoAdmin = window.location.pathname.replace(/\/+$/, '').endsWith('/admin');
            if (!estaNoAdmin) return;
            setTimeout(() => {
                if (typeof modoMesaAtivo !== 'undefined' && modoMesaAtivo) return;
                if (typeof adminLogado !== 'undefined' && !adminLogado
                    && typeof abrirLoginProprietario === 'function') {
                    abrirLoginProprietario();
                }
            }, 700);
        })();

        // ===================== MODO DE TESTE: preview da tela de Pedidos =====================
        // Só pra testar o visual da aba Pedidos (normal ou tela expandida) rapidamente, sem
        // precisar de login, sem depender do backend/Supabase e sem precisar publicar no
        // GitHub — dá pra abrir o arquivo .html direto no navegador (duplo clique) com esses
        // parâmetros na URL. Não interfere em nada do site normal: só roda se o parâmetro
        // "preview_pedidos" estiver presente na URL.
        //
        // Como usar (depois de abrir o arquivo .html no navegador, a URL vai ficar tipo
        // file:///C:/.../index.html — só adiciona no FINAL dela):
        //   ?preview_pedidos=1              -> abre o admin já na aba Pedidos, com 6 pedidos de exemplo
        //   ?preview_pedidos=1&cheia=1      -> igual acima, já com a tela expandida (creme) ativada
        (function czkModoTestePedidos() {
            const params = new URLSearchParams(window.location.search);
            if (params.get('preview_pedidos') !== '1') return;
            setTimeout(() => {
                historicoPedidos = [
                    { id: 64, numero: 64, clienteNome: 'Deoclides Lourenço Alves Júnior', endereco: 'rua pedro felicio da costa, 115', cidade: 'Gravatá, Navegantes', whatsapp: '(47) 99640-7503', metodo: 'PIX (na entrega)', total: 5.00, freteValor: 0, freteValorReal: 8.00, tipoEntrega: 'entrega', itens: ['Refrigerante (Mini Pepsi) x1'], status: 'Em preparo' },
                    { id: 63, numero: 63, clienteNome: 'Deoclides Lourenço Alves Júnior', endereco: 'rua pedro felicio da costa, 115', cidade: 'Gravatá, Navegantes', whatsapp: '(47) 99640-7503', metodo: 'PIX (na entrega)', total: 0.00, freteValor: 0, freteValorReal: 8.00, tipoEntrega: 'entrega', itens: ['Nigiri Foie Gras x1'], status: 'Em preparo' },
                    { id: 62, numero: 62, clienteNome: 'Deoclides Lourenço Alves Júnior', endereco: 'rua pedro felicio da costa, 115', cidade: 'Gravatá, Navegantes', whatsapp: '(47) 99640-7503', metodo: 'PIX (na entrega)', total: 0.00, freteValor: 0, freteValorReal: 8.00, tipoEntrega: 'entrega', itens: ['Refrigerante (Mini Pepsi) x1'], status: 'Em preparo' },
                    { id: 44, numero: 44, clienteNome: 'Deoclides Lourenço Alves Júnior', endereco: 'rua pedro felicio da costa, 115', cidade: 'Gravatá, Navegantes', whatsapp: '(47) 99640-7503', metodo: 'PIX', total: 1.00, freteValor: 0, freteValorReal: 8.00, tipoEntrega: 'entrega', itens: ['Nigiri Foie Gras x1'], status: 'Cliente não encontrado' },
                    { id: 61, numero: 61, clienteNome: 'Ana Costa Silva', endereco: 'rua floresta, 150', cidade: 'Navegantes', whatsapp: '(47) 99222-3333', metodo: 'PIX (na entrega)', total: 15.00, freteValor: 0, freteValorReal: 8.00, tipoEntrega: 'entrega', itens: ['Temaki x3', 'Água x2'], status: 'Em produção' },
                    { id: 60, numero: 60, clienteNome: 'Roberto Martins', endereco: 'av getúlio vargas, 800', cidade: 'Centro', whatsapp: '(47) 99444-5555', metodo: 'Débito', total: 32.50, freteValor: 5.00, freteValorReal: 10.00, tipoEntrega: 'entrega', itens: ['Combo Premium x1', 'Refrigerante x2', 'Sorvete x1'], status: 'Em produção' }
                ];
                adminLogado = true;
                const modalProprietario = document.getElementById('modal-proprietario');
                if (modalProprietario) modalProprietario.style.display = 'none';
                const painel = document.getElementById('admin-panel');
                if (painel) painel.style.display = 'block';
                if (typeof abrirAbaPrincipalAdmin === 'function') abrirAbaPrincipalAdmin('pedidos-ativos');
                if (typeof switchSubTabPedidos === 'function') switchSubTabPedidos('andamento');
                if (typeof renderPedidosAtivos === 'function') renderPedidosAtivos();
                if (params.get('cheia') === '1' && typeof czkToggleTelaCheiaPedidos === 'function') {
                    czkToggleTelaCheiaPedidos();
                }
            }, 600);
        })();
    

        (function () {
            let czkUltimoElementoRolado = null;
            const czkBtnSubir = document.getElementById('czk-btn-subir');

            function czkAoRolar(e) {
                const alvo = e.target;
                // colunas do quadro: cada uma tem o próprio botão de subir
                if (alvo.classList && alvo.classList.contains('kb-lista')) {
                    alvo.nextElementSibling?.classList.toggle('on', alvo.scrollTop > 60);
                    if (czkBtnSubir) czkBtnSubir.style.display = 'none';
                    return;
                }
                // só reage a elementos de fato roláveis (não o document inteiro sem necessidade)
                const scrollTop = (alvo === document) ? window.scrollY : (alvo.scrollTop || 0);
                if (scrollTop > 250) {
                    czkUltimoElementoRolado = alvo;
                    czkBtnSubir.style.display = 'flex';
                } else if (alvo === czkUltimoElementoRolado || alvo === document) {
                    czkBtnSubir.style.display = 'none';
                }
            }

            // "true" no final = fase de captura, necessário pra pegar o scroll de qualquer
            // painel/modal interno (eles não fazem o evento de scroll "borbulhar" normalmente)
            document.addEventListener('scroll', czkAoRolar, true);
            window.addEventListener('scroll', czkAoRolar, true);

            window.czkVoltarAoTopo = function () {
                const alvo = czkUltimoElementoRolado || document.scrollingElement || document.documentElement;
                if (alvo && typeof alvo.scrollTo === 'function') {
                    alvo.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
                czkBtnSubir.style.display = 'none';
            };
        })();
    


// =========================================================================
//  AVISOS EMPILHADOS (canto inferior direito do painel)
//  Pedido novo e cancelamento ficam até o "X" (ou até o pedido ser aceito/tratado).
//  Mesa pronta e entrega finalizada somem sozinhas em 8s. Suporte NÃO entra aqui
//  (já tem o ícone flutuante). Máximo de 12 avisos na fila; 3 visíveis na pilha.
// =========================================================================
(function () {
    var SHOWN = 3, H = 50, GAP = 10, PEEK = 14, MAX = 12, AUTO_MS = 8000;
    var fila = [];
    var ICONES = {
        success: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>',
        warning: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17v.01"/></svg>',
        info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/></svg>'
    };
    function pilha() { return document.getElementById('czk-avisos-pilha'); }
    function area() { return document.getElementById('czk-avisos'); }
    function painelAberto() { var ap = document.getElementById('admin-panel'); return !!ap && ap.style.display === 'block'; }
    function atualizarVisibilidade() {
        var ar = area(); if (!ar) return;
        ar.style.display = (painelAberto() && fila.length) ? '' : 'none';
    }
    function pos() {
        var p = pilha(); if (!p) return;
        var ab = p.hasAttribute('data-open'), vis = Math.min(fila.length, SHOWN);
        fila.forEach(function (it, k) {
            var el = it.el, oc = k >= SHOWN;
            var y = ab ? -k * (H + GAP) : -k * PEEK, s = ab ? 1 : 1 - k * 0.05;
            if (oc) { y = ab ? -(SHOWN - 1) * (H + GAP) : -(SHOWN - 1) * PEEK; s = ab ? 1 : 1 - (SHOWN - 1) * 0.05; }
            el.style.zIndex = String(100 - k);
            el.style.transform = 'translateY(' + y + 'px) scale(' + s + ')';
            el.style.opacity = oc ? '0' : '1';
            el.style.pointerEvents = (oc || (!ab && k > 0)) ? 'none' : 'auto';
            if (k === 0) el.setAttribute('data-front', ''); else el.removeAttribute('data-front');
        });
        p.style.height = (!fila.length ? 0 : ab ? vis * H + (vis - 1) * GAP : H + (vis - 1) * PEEK) + 'px';
        atualizarVisibilidade();
    }
    function tirar(it) {
        var i = fila.indexOf(it); if (i < 0) return;
        fila.splice(i, 1);
        if (it.timer) clearTimeout(it.timer);
        it.el.style.opacity = '0';
        it.el.style.transform += ' translateX(24px)';
        setTimeout(function () { if (it.el.parentNode) it.el.parentNode.removeChild(it.el); }, 260);
        pos();
    }
    function adicionar(tipo, titulo, desc, chave, autoMs) {
        var p = pilha(); if (!p) return;
        if (chave && !czkAvisoLigado(chave.split('-')[0])) return;
        if (chave && fila.some(function (it) { return it.chave === chave; })) return;
        var el = document.createElement('div');
        el.className = 'tst-toast'; el.setAttribute('data-kind', tipo);
        el.innerHTML = '<span class="tst-icon">' + (ICONES[tipo] || ICONES.info) + '</span><div class="tst-text"><b></b><span></span></div>' +
            '<button class="tst-x" type="button" aria-label="Fechar aviso"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
        el.querySelector('b').textContent = titulo;
        el.querySelector('.tst-text span').textContent = desc || '';
        var it = { el: el, chave: chave || null, timer: null, auto: false };
        el.querySelector('.tst-x').addEventListener('click', function () { tirar(it); });
        el.style.opacity = '0'; el.style.transform = 'translateY(18px) scale(.96)';
        p.appendChild(el); fila.unshift(it);
        if (autoMs) { it.auto = true; it.timer = setTimeout(function () { tirar(it); }, autoMs); }
        while (fila.length > MAX) {
            var alvo = null;
            for (var j = fila.length - 1; j >= 0; j--) { if (fila[j].auto) { alvo = fila[j]; break; } }
            tirar(alvo || fila[fila.length - 1]);
        }
        atualizarVisibilidade();
        requestAnimationFrame(function () { requestAnimationFrame(pos); });
    }
    function abrir() { var p = pilha(); if (p) { p.setAttribute('data-open', ''); pos(); } }
    function fechar() { var p = pilha(); if (p) { p.removeAttribute('data-open'); pos(); } }
    document.addEventListener('DOMContentLoaded', function () {
        var p = pilha(); if (!p) return;
        p.addEventListener('mouseenter', abrir);
        p.addEventListener('mouseleave', fechar);
        p.addEventListener('focusin', abrir);
        p.addEventListener('focusout', function (e) { if (!p.contains(e.relatedTarget)) fechar(); });
    });
    function dinheiro(v) { return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ','); }
    function tipoTxt(p) { return p.tipoEntrega === 'mesa' ? 'Mesa' : (p.tipoEntrega === 'retirada' ? 'Retirada' : 'Delivery'); }

    window.czkAviso = function (tipo, titulo, desc, chave, ms) { if (painelAberto()) adicionar(tipo, titulo, desc, chave, ms); };

    window.czkAvisosProcessar = function (novos, cancels, prontosMesa, todos, antes) {
        try {
            if (!painelAberto()) return;
            (novos || []).forEach(function (p) {
                adicionar('success', 'Novo pedido ' + formatarNumeroPedido(p),
                    tipoTxt(p) + ' · ' + dinheiro(p.total) + (p.metodo ? ' · ' + p.metodo : ''), 'novo-' + p.id, 15000);
            });
            (cancels || []).forEach(function (p) {
                adicionar('warning', 'Cancelamento pedido ' + formatarNumeroPedido(p),
                    (p.clienteNome || 'Cliente') + ' · 5 min para contato', 'canc-' + p.id, 15000);
            });
            (prontosMesa || []).forEach(function (p) {
                adicionar('success', nomeMesa(p.numeroMesa) + ' · itens prontos',
                    'Pedido ' + formatarNumeroPedido(p) + ' pronto para servir', 'mesa-' + p.id, AUTO_MS);
            });
            (todos || []).forEach(function (p) {
                var ant = antes && antes.get(p.id);
                if (p.status === 'Entrega finalizada' && ant !== undefined && ant !== p.status) {
                    adicionar('success', 'Entrega finalizada ' + formatarNumeroPedido(p),
                        (p.clienteNome || 'Cliente') + ' · ' + dinheiro(p.total), 'ent-' + p.id, AUTO_MS);
                }
            });
            czkAvisosLimpar();
        } catch (e) { console.error('Avisos:', e); }
    };

    window.czkAvisosLimpar = function () {
        try {
            fila.slice().forEach(function (it) {
                var m = it.chave && /^(novo|canc)-(.+)$/.exec(it.chave); if (!m) return;
                var p = historicoPedidos.find(function (x) { return String(x.id) === m[2]; });
                if (m[1] === 'novo' && (!p || p.status !== 'Em preparo')) tirar(it);
                else if (m[1] === 'canc' && (!p || !p.cancelamentoPendente || p.status === 'Cancelado')) tirar(it);
            });
            atualizarVisibilidade();
        } catch (e) { console.error('Avisos:', e); }
    };
})();


// =========================================================================
//  SEEK — lupa que vira campo de busca (todas as buscas da aba Pedidos)
//  Só envolve os inputs que já existem (mesmos ids e oninput): a lógica de busca
//  não muda. Uma mola controla a largura; o resto deriva dela.
// =========================================================================
(function () {
    var IDS = ['busca-pedidos-ativos', 'busca-cancelamentos', 'busca-suporte-geral', 'busca-balcao', 'busca-retirada', 'busca-finalizados'];
    // Outras abas (cartão claro): claro = paleta clara, fill = ocupa a largura toda, fim = lupa encostada à direita, novo = cria o envoltório
    var OUTRAS = [
        { id: 'insumo-busca-input', claro: true, fill: true },
        { id: 'receita-busca-input', claro: true, fill: true },
        { id: 'estoque-relatorio-busca', claro: true, fill: true },
        { id: 'busca-historico', claro: true },
        { id: 'enviar-cupom-busca', claro: true, fill: true, fim: true, novo: true }
    ];
    var LENTE = '<svg class="sek-lens" viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M12.2 12.2 16 16"/></svg>';
    function montar(input, cfg) {
        cfg = cfg || {};
        if (input.closest('.sek')) return;
        var wrap = input.parentElement;
        if (cfg.novo) { wrap = document.createElement('div'); input.parentNode.insertBefore(wrap, input); }
        if (!wrap) return;
        var icone = wrap.querySelector('.ph-magnifying-glass, .ph-magnifying-glass'); if (icone) icone.remove();
        wrap.classList.remove('relative', 'w-full', 'sm:w-80');
        wrap.classList.add('sek'); wrap.setAttribute('data-stroke', 'on');
        if (cfg.claro) wrap.classList.add('sek-claro');
        if (cfg.fill) wrap.classList.add('sek-fill');
        if (cfg.fim) wrap.classList.add('sek-fim');
        var skin = document.createElement('div'); skin.className = 'sek-skin';
        skin.innerHTML = LENTE;
        input.className = 'sek-field'; input.tabIndex = -1; input.setAttribute('autocomplete', 'off');
        if (!input.getAttribute('aria-label')) input.setAttribute('aria-label', input.getAttribute('placeholder') || 'Buscar');
        var hit = document.createElement('button'); hit.type = 'button'; hit.className = 'sek-hit';
        hit.setAttribute('aria-label', 'Abrir busca'); hit.setAttribute('aria-expanded', 'false');
        skin.appendChild(input); skin.appendChild(hit); wrap.appendChild(skin);
        animar(wrap, skin, input, hit);
    }
    function animar(sek, skin, field, hit) {
        var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var p = 0, v = 0, alvo = 0, raf = 0, ult = 0, busyT = 0;
        function fechadoPx() { return parseFloat(getComputedStyle(sek).getPropertyValue('--shut')) || 40; }
        function aberta() { return sek.getAttribute('data-open') === 'true'; }
        function aplicar() {
            var f = fechadoPx(), aberto = Math.max(f + 40, sek.clientWidth);
            var w = f + (aberto - f) * Math.max(0, p);
            var say = Math.min(1, Math.max(0, (p - 0.66) / 0.34));
            sek.style.setProperty('--w', w.toFixed(2) + 'px');
            sek.style.setProperty('--say', say.toFixed(3));
        }
        function passo(t) {
            var dt = Math.min(0.032, (t - ult) / 1000 || 0.016); ult = t;
            v += ((alvo - p) * 190 - v * 21) * dt; p += v * dt; aplicar();
            if (Math.abs(alvo - p) < 0.0015 && Math.abs(v) < 0.004) { p = alvo; v = 0; aplicar(); raf = 0; return; }
            raf = requestAnimationFrame(passo);
        }
        function mover(a) {
            alvo = a;
            if (reduz) { p = a; v = 0; aplicar(); return; }
            if (!raf) { ult = performance.now(); raf = requestAnimationFrame(passo); }
        }
        function abrir() {
            if (aberta()) return;
            sek.setAttribute('data-press', 'true');
            setTimeout(function () {
                sek.removeAttribute('data-press');
                sek.setAttribute('data-open', 'true'); field.tabIndex = 0; hit.setAttribute('aria-expanded', 'true');
                mover(1); setTimeout(function () { field.focus(); }, reduz ? 0 : 120);
            }, 90);
        }
        function fechar() {
            if (!aberta()) return;
            sek.setAttribute('data-open', 'false'); field.tabIndex = -1; hit.setAttribute('aria-expanded', 'false');
            field.blur(); mover(0);
        }
        function avisarMudanca() { field.dispatchEvent(new Event('input', { bubbles: true })); } // roda o oninput original
        hit.addEventListener('click', abrir);
        skin.addEventListener('click', function () { if (aberta()) field.focus(); });
        field.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { var tinha = !!field.value; field.value = ''; if (tinha) avisarMudanca(); fechar(); }
        });
        field.addEventListener('blur', function () { if (!field.value.trim()) fechar(); });
        field.addEventListener('input', function () {
            sek.setAttribute('data-busy', 'true'); clearTimeout(busyT);
            busyT = setTimeout(function () { sek.removeAttribute('data-busy'); }, 600);
        });
        sek.addEventListener('pointermove', function (e) {
            if (aberta() || reduz) return;
            var r = skin.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            sek.style.setProperty('--lx', Math.max(-5, Math.min(5, (e.clientX - cx) * 0.14)).toFixed(1) + 'px');
            sek.style.setProperty('--ly', Math.max(-5, Math.min(5, (e.clientY - cy) * 0.14)).toFixed(1) + 'px');
        });
        sek.addEventListener('pointerleave', function () { sek.style.setProperty('--lx', '0px'); sek.style.setProperty('--ly', '0px'); });
        window.addEventListener('resize', function () { if (aberta()) aplicar(); });
        sek.style.setProperty('--w', fechadoPx() + 'px');
        if (field.value.trim()) { sek.setAttribute('data-open', 'true'); field.tabIndex = 0; hit.setAttribute('aria-expanded', 'true'); p = alvo = 1; aplicar(); }
    }
    function iniciar() {
        try {
            IDS.forEach(function (id) { var el = document.getElementById(id); if (el) montar(el); });
            OUTRAS.forEach(function (c) { var el = document.getElementById(c.id); if (el) montar(el, c); });
        }
        catch (e) { console.error('Seek:', e); }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();


// =========================================================================
//  Animações dos ícones: PAUSA AUTOMÁTICA com a aba oculta.
//  Põe a classe "czk-ia-pausada" no <html> quando a aba sai de vista
//  (ver o CSS "animações dos ícones" em styles.css). Volta sozinho ao reabrir.
// =========================================================================
(function () {
    var raiz = document.documentElement;
    function atualizar() { raiz.classList.toggle('czk-ia-pausada', document.hidden); }
    document.addEventListener('visibilitychange', atualizar);
    atualizar();
})();


// ===== Menu lateral do admin: sempre mostra UMA aba selecionada (Pedidos por padrão; Config. quando aberto) =====
(function () {
    function alvoSelecionado(side) {
        const modal = document.getElementById('modal-config-admin-menu');
        const cfg = document.getElementById('tab-btn-principal-config');
        if (modal && !modal.classList.contains('hidden') && cfg) return cfg;
        const cat = side.querySelector('.kb-atual');
        if (cat) return cat;
        if (cfg && cfg.classList.contains('font-semibold')) return cfg;
        const sub = side.querySelector('.kb-vtabs .kb-vt.bg-blue-600:not(#tab-btn-principal-config)');
        if (sub) return sub;
        return document.getElementById('tab-btn-principal-pedidos');
    }
    function sincronizar() {
        const side = document.getElementById('kb-side');
        if (!side) return;
        const alvo = alvoSelecionado(side);
        side.querySelectorAll('.kb-big,.kb-vt').forEach(b => {
            const quer = (b === alvo);
            if (b.classList.contains('kb-aba-on') !== quer) b.classList.toggle('kb-aba-on', quer);
        });
    }
    function iniciar() {
        const side = document.getElementById('kb-side');
        if (!side) return;
        const obs = new MutationObserver(sincronizar);
        obs.observe(side, { attributes: true, attributeFilter: ['class'], subtree: true });
        const modal = document.getElementById('modal-config-admin-menu');
        if (modal) obs.observe(modal, { attributes: true, attributeFilter: ['class'] });
        sincronizar();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

// ===== Painel de conteúdo sempre até o fim da tela =====
(function () {
    let agendado = false;
    function ajustar() {
        agendado = false;
        const ap = document.getElementById('admin-panel');
        if (!ap || ap.style.display !== 'block') return;
        const alvo = ap.querySelector('.admin-tab-content.active > :first-child');
        if (!alvo) return;
        const topo = alvo.getBoundingClientRect().top + ap.scrollTop;
        const alt = Math.max(0, Math.round(window.innerHeight - topo));
        const raiz = document.documentElement;
        if (raiz.style.getPropertyValue('--kb-alt') !== alt + 'px') raiz.style.setProperty('--kb-alt', alt + 'px');
        // Quadro de pedidos (kanban) ocupa exatamente o espaço restante do painel
        const quadro = document.getElementById('kb-board');
        if (quadro && quadro.offsetParent && window.innerWidth > 1100) {
            let sobra = 0, no = quadro.parentElement;
            while (no && no !== alvo.parentElement) {
                const cs = getComputedStyle(no);
                sobra += (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0) + (parseFloat(cs.marginBottom) || 0);
                if (no === alvo) break;
                no = no.parentElement;
            }
            const hq = Math.max(420, Math.round(window.innerHeight - quadro.getBoundingClientRect().top - sobra)) + 'px';
            if (raiz.style.getPropertyValue('--kb-board-h') !== hq) raiz.style.setProperty('--kb-board-h', hq);
        }
        // Listas de Suporte e Cancelamentos ocupam o espaço restante do painel e rolam por dentro
        const padB = parseFloat(getComputedStyle(alvo).paddingBottom) || 0;
        [['subtab-suporte-conteudo', 'suporte-layout'], ['subtab-cancelamentos-conteudo', 'cancel-layout']].forEach(par => {
            const cont = document.getElementById(par[0]), lay = document.getElementById(par[1]);
            if (!cont || !lay) return;
            if (window.innerWidth <= 900 || !cont.offsetParent) { if (cont.style.getPropertyValue('--sup-h')) cont.style.removeProperty('--sup-h'); return; }
            const h = Math.max(320, Math.round(window.innerHeight - lay.getBoundingClientRect().top - padB)) + 'px';
            if (cont.style.getPropertyValue('--sup-h') !== h) cont.style.setProperty('--sup-h', h);
        });
    }
    function agendar() { if (!agendado) { agendado = true; requestAnimationFrame(ajustar); } }
    function iniciar() {
        const ap = document.getElementById('admin-panel');
        if (!ap) return;
        new MutationObserver(agendar).observe(ap, { attributes: true, attributeFilter: ['class', 'style'], subtree: true });
        window.addEventListener('resize', agendar);
        agendar();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

// ===== Status da loja (Aberta / Pausada / Fechada) no card da cápsula do menu =====
function czkLojaEstado() {
    if (typeof configEmpresa === 'undefined' || !configEmpresa) return 'aberto';
    if (configEmpresa.aberta === false) return 'fechado';
    return configEmpresa.pausa === true ? 'pausa' : 'aberto';
}
function czkLojaUI() {
    const b = document.getElementById('kb-lojast');
    if (!b) return;
    const s = czkLojaEstado();
    const rot = { aberto: ['Loja aberta', 'Recebendo<br>pedidos'], pausa: ['Loja pausada', 'Cardápio<br>em pausa'], fechado: ['Loja fechada', 'Sem receber<br>pedidos'] }[s];
    const cls = 'kb-lojast st-' + s;
    if (b.className !== cls) b.className = cls;
    const t = document.getElementById('kb-lojast-t'), sub = document.getElementById('kb-lojast-s');
    if (t && t.textContent !== rot[0]) t.textContent = rot[0];
    if (sub && sub.dataset.k !== s) { sub.innerHTML = rot[1]; sub.dataset.k = s; }
}
function czkLojaDefinir(s) {
    if (typeof configEmpresa === 'undefined' || !configEmpresa) return;
    configEmpresa.aberta = (s !== 'fechado');
    configEmpresa.pausa = (s === 'pausa');
    czkSave('czk_config', configEmpresa);
    aplicarConfig();
    czkLojaUI();
}
function czkLojaMenuFechar() { document.getElementById('kb-lojapop')?.remove(); }
function czkLojaMenu(ev) {
    if (ev) ev.stopPropagation();
    if (document.getElementById('kb-lojapop')) return czkLojaMenuFechar();
    const btn = document.getElementById('kb-lojast');
    if (!btn) return;
    const atual = czkLojaEstado();
    const ops = [['aberto', 'Abrir loja', '#10b981'], ['pausa', 'Pausar loja', '#f59e0b'], ['fechado', 'Fechar loja', '#dc2626']];
    const pop = document.createElement('div');
    pop.id = 'kb-lojapop'; pop.className = 'kb-lojapop';
    pop.innerHTML = ops.map(o => '<button type="button" data-s="' + o[0] + '"><span class="kb-lp-d" style="background:' + o[2] + '"></span>' + o[1] + (o[0] === atual ? ' ✓' : '') + '</button>').join('');
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect();
    const cap = btn.closest('.kb-capsula') || btn, rc = cap.getBoundingClientRect();
    pop.style.left = rc.left + 'px';
    pop.style.width = rc.width + 'px';
    pop.style.top = (r.bottom + 6) + 'px';
    pop.querySelectorAll('button').forEach(x => x.onclick = e => { e.stopPropagation(); czkLojaDefinir(x.dataset.s); czkLojaMenuFechar(); });
}
document.addEventListener('click', czkLojaMenuFechar);
document.addEventListener('keydown', e => { if (e.key === 'Escape') czkLojaMenuFechar(); });
(function () {
    function iniciar() {
        czkLojaUI();
        ['btn-toggle-loja', 'btn-toggle-pausa'].forEach(id => {
            const el = document.getElementById(id);
            if (el) new MutationObserver(czkLojaUI).observe(el, { attributes: true, attributeFilter: ['class'] });
        });
        setInterval(czkLojaUI, 2000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
