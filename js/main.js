        const VALID_VIEWS = ['inicio', 'simulador', 'quienes', 'deque', 'faq'];
        const VIEW_LABELS = {
            inicio: 'Inicio',
            simulador: 'Simulador Interactivo',
            quienes: '¿Quiénes Somos?',
            deque: '¿De qué Trata?',
            faq: 'Preguntas Frecuentes'
        };
        let navigationStack = ['inicio'];
        const initialDevices = [
            { id: 1, name: 'Refrigeradora', room: 'Cocina', watts: 120, hours: 8, status: 'on', mode: 'normal', icon: 'fa-snowflake' },
            { id: 2, name: 'Televisor en espera', room: 'Sala', watts: 4, hours: 24, status: 'standby', mode: 'normal', icon: 'fa-tv' },
            { id: 3, name: 'Laptop', room: 'Oficina', watts: 65, hours: 5, status: 'on', mode: 'normal', icon: 'fa-laptop' },
            { id: 4, name: 'Cargador en espera', room: 'Dormitorio', watts: 2, hours: 24, status: 'standby', mode: 'normal', icon: 'fa-plug' },
            { id: 5, name: 'Ventilador', room: 'Dormitorio', watts: 55, hours: 8, status: 'on', mode: 'normal', icon: 'fa-fan' },
            { id: 6, name: 'Consola', room: 'Sala', watts: 150, hours: 3, status: 'off', mode: 'normal', icon: 'fa-gamepad' }
        ];
        let devices = structuredClone(initialDevices);
        let tariffPerKwh = 0.68;
        let billingDays = 30;
        let peakSurchargePct = 0;
        let monthlyBudget = 120;
        let selectedRoom = 'Todos';
        let baselineSoles = null;
        let toastTimeout;
        let activeModalId = null;
        let modalOpener = null;

        function escapeText(value) {
            return value.replace(/[&<>"']/g, match => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
            })[match]);
        }
        function updateContextualBackBar(safeView) {
            const backBar = document.getElementById('contextual-back-bar');
            const backLabel = document.getElementById('back-button-label');
            const breadcrumbCurrent = document.getElementById('breadcrumb-current-section');

            if (!backBar) return;

            if (safeView === 'inicio') {
                backBar.classList.add('hidden');
            } else {
                backBar.classList.remove('hidden');
                const previousView = navigationStack.length > 1
                    ? navigationStack[navigationStack.length - 2]
                    : 'inicio';
                const prevName = VIEW_LABELS[previousView] || 'Inicio';
                if (backLabel) backLabel.textContent = `Volver a ${prevName}`;
                if (breadcrumbCurrent) breadcrumbCurrent.textContent = VIEW_LABELS[safeView] || safeView;
            }
        }

        function applyViewUI(viewId) {
            const safeView = VALID_VIEWS.includes(viewId) ? viewId : 'inicio';

            document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
            const target = document.getElementById('view-' + safeView);
            if (target) target.classList.add('active');

            updateContextualBackBar(safeView);

            // Actualizar estado activo en barra superior (Desktop)
            document.querySelectorAll('.nav-link').forEach(link => {
                link.classList.remove('border-brand-blue', 'text-brand-blue', 'font-bold');
                link.classList.add('border-transparent');
                link.removeAttribute('aria-current');
            });
            const activeDesktop = document.getElementById('nav-' + safeView);
            if (activeDesktop) {
                activeDesktop.classList.remove('border-transparent');
                activeDesktop.setAttribute('aria-current', 'page');
                activeDesktop.classList.add('border-brand-blue', 'text-brand-blue', 'font-bold');
            }

            // Actualizar estado activo en menú móvil
            document.querySelectorAll('.mob-nav-link').forEach(link => {
                link.classList.remove('bg-blue-50', 'text-brand-blue', 'font-bold');
                link.classList.add('text-slate-600', 'font-semibold');
                link.removeAttribute('aria-current');
            });
            const activeMobile = document.getElementById('mob-nav-' + safeView);
            if (activeMobile) {
                activeMobile.classList.remove('text-slate-600', 'font-semibold');
                activeMobile.setAttribute('aria-current', 'page');
                activeMobile.classList.add('bg-blue-50', 'text-brand-blue', 'font-bold');
            }

            // Cerrar menú móvil si estaba abierto
            const mobileMenu = document.getElementById('mobile-menu');
            if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
                mobileMenu.classList.add('hidden');
                document.getElementById('mobile-menu-icon').className = 'fa-solid fa-bars text-lg';
                document.getElementById('mobile-menu-toggle').setAttribute('aria-expanded', 'false');
            }

            window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }

        // Navegación SPA sincronizada con el historial del navegador
        function navigateTo(viewId, options = {}) {
            const safeView = VALID_VIEWS.includes(viewId) ? viewId : 'inicio';
            const shouldPush = options.pushHistory !== false;

            if (shouldPush) {
                const topView = navigationStack[navigationStack.length - 1];
                if (topView !== safeView) {
                    navigationStack.push(safeView);
                }
            }

            applyViewUI(safeView);

            if (shouldPush) {
                const currentStateView = window.history.state && window.history.state.view;
                if (currentStateView !== safeView) {
                    const targetHash = '#' + safeView;
                    try {
                        window.history.pushState({ view: safeView }, '', targetHash);
                    } catch (_) {
                        window.location.hash = safeView;
                    }
                }
            }
        }

        function goBackSection() {
            if (navigationStack.length > 1) {
                navigationStack.pop();
                const targetView = navigationStack[navigationStack.length - 1] || 'inicio';
                applyViewUI(targetView);
                try {
                    window.history.back();
                } catch (_) {
                    window.location.hash = targetView;
                }
            } else {
                navigateTo('inicio');
            }
        }

        window.addEventListener('popstate', (event) => {
            const stateView = event.state && event.state.view;
            const hashView = window.location.hash ? window.location.hash.replace('#', '') : 'inicio';
            const resolvedView = VALID_VIEWS.includes(stateView || hashView) ? (stateView || hashView) : 'inicio';

            if (navigationStack.length > 1 && navigationStack[navigationStack.length - 2] === resolvedView) {
                navigationStack.pop();
            } else if (navigationStack[navigationStack.length - 1] !== resolvedView) {
                navigationStack.push(resolvedView);
            }

            applyViewUI(resolvedView);
        });

        function toggleMobileMenu() {
            const menu = document.getElementById('mobile-menu');
            const icon = document.getElementById('mobile-menu-icon');
            const isHidden = menu.classList.contains('hidden');
            document.getElementById('mobile-menu-toggle').setAttribute('aria-expanded', String(isHidden));
            if (isHidden) {
                menu.classList.remove('hidden');
                icon.className = 'fa-solid fa-xmark text-lg';
            } else {
                menu.classList.add('hidden');
                icon.className = 'fa-solid fa-bars text-lg';
            }
        }

        // Escenarios rápidos desde la portada Inicio
        function applyQuickPreset(preset) {
            document.querySelectorAll('.preset-btn').forEach(btn => {
                btn.className = 'preset-btn py-2.5 px-2 rounded-xl text-xs font-bold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition';
            });
            const activeBtn = document.getElementById('preset-' + preset);
            if (activeBtn) {
                activeBtn.className = 'preset-btn py-2.5 px-2 rounded-xl text-xs font-bold border border-brand-blue bg-blue-50 text-brand-blue transition';
            }

            if (preset === 'normal') {
                devices = structuredClone(initialDevices);
                peakSurchargePct = 0;
                showToast('Perfil cargado: Uso Habitual del Hogar');
            } else if (preset === 'eco') {
                devices = structuredClone(initialDevices).map(d => {
                    if (d.status === 'standby') d.status = 'off';
                    if (d.id === 3) d.hours = 3;
                    if (d.id === 5) d.hours = 6;
                    d.mode = 'eco';
                    return d;
                });
                peakSurchargePct = 0;
                showToast('Perfil cargado: Modo Ahorro (Sin fugas fantasma)');
            } else if (preset === 'alto') {
                devices = structuredClone(initialDevices).map(d => {
                    d.status = d.status === 'off' ? 'on' : d.status;
                    if (d.id === 3) d.hours = 9;
                    if (d.id === 5) d.hours = 12;
                    d.mode = 'normal';
                    return d;
                });
                peakSurchargePct = 20;
                showToast('Perfil cargado: Hora Punta (+20% recargo)');
            }

            const peakSlider = document.getElementById('peak-slider');
            if (peakSlider) peakSlider.value = peakSurchargePct;

            renderSimulator();
        }

        function showToast(message) {
            const toast = document.getElementById('toast-notification');
            const msgEl = document.getElementById('toast-message');
            msgEl.textContent = message;
            document.getElementById('simulation-status').textContent = message;
            toast.classList.remove('hidden');
            
            requestAnimationFrame(() => {
                toast.classList.remove('translate-y-4', 'opacity-0');
            });

            if (toastTimeout) clearTimeout(toastTimeout);
            toastTimeout = setTimeout(() => {
                toast.classList.add('translate-y-4', 'opacity-0');
                toastTimeout = setTimeout(() => toast.classList.add('hidden'), 300);
            }, 3000);
        }

        function getEffectiveHours(dev) {
            const factor = dev.mode === 'eco' ? 0.8 : 1.0;
            return Math.max(0.5, dev.hours * factor);
        }

        function calcDeviceMonthly(dev) {
            if (dev.status === 'off') return { kwh: 0, soles: 0 };
            const effectiveHours = getEffectiveHours(dev);
            const kwh = (dev.watts * effectiveHours * billingDays) / 1000;
            const peakMultiplier = dev.status === 'on' ? (1 + peakSurchargePct / 100) : 1;
            const soles = kwh * tariffPerKwh * peakMultiplier;
            return { kwh, soles };
        }

        function computeTotals() {
            let totalKwh = 0;
            let totalSoles = 0;
            let vampireSoles = 0;
            let vampireCount = 0;
            let activeCount = 0;
            const roomTotals = { Todos: 0, Cocina: 0, Sala: 0, Dormitorio: 0, Oficina: 0 };

            devices.forEach(dev => {
                const { kwh, soles } = calcDeviceMonthly(dev);
                totalKwh += kwh;
                totalSoles += soles;
                roomTotals['Todos'] += soles;
                if (roomTotals[dev.room] !== undefined) {
                    roomTotals[dev.room] += soles;
                }
                if (dev.status !== 'off') activeCount++;
                if (dev.status === 'standby') {
                    vampireSoles += soles;
                    vampireCount++;
                }
            });

            return { totalKwh, totalSoles, vampireSoles, vampireCount, activeCount, roomTotals };
        }

        function renderSimulator() {
            const { totalKwh, totalSoles, vampireSoles, vampireCount, activeCount, roomTotals } = computeTotals();

            if (baselineSoles === null) {
                baselineSoles = totalSoles;
            }

            // Actualizar etiquetas de parámetros
            document.getElementById('hero-tariff-display').textContent = `S/ ${tariffPerKwh.toFixed(2)}`;
            document.getElementById('tariff-value-display').textContent = `S/ ${tariffPerKwh.toFixed(2)}`;
            document.getElementById('days-value-display').textContent = `${billingDays} días`;
            document.getElementById('peak-value-display').textContent = `+${peakSurchargePct}%`;

            // Sincronizar métricas tanto en Inicio como en Simulador
            document.getElementById('home-monthly-soles').textContent = `S/ ${totalSoles.toFixed(2)}`;
            document.getElementById('home-monthly-kwh').textContent = `${totalKwh.toFixed(1)} kWh / mes`;
            document.getElementById('home-vampire-soles').textContent = `S/ ${vampireSoles.toFixed(2)}`;
            document.getElementById('home-active-devices').textContent = `${activeCount} de ${devices.length} equipos activos`;

            document.getElementById('sim-monthly-soles').textContent = `S/ ${totalSoles.toFixed(2)}`;
            document.getElementById('sim-monthly-kwh').textContent = `${totalKwh.toFixed(1)} kWh / mes`;
            document.getElementById('sim-vampire-soles').textContent = `S/ ${vampireSoles.toFixed(2)}`;
            document.getElementById('sim-active-devices').textContent = `${activeCount} de ${devices.length} activos`;
            document.getElementById('vampire-count').textContent = vampireCount;

            // Comparador de ahorro vs línea base
            const diff = baselineSoles - totalSoles;
            document.getElementById('baseline-soles-display').textContent = `S/ ${baselineSoles.toFixed(2)}`;
            document.getElementById('compare-current-soles').textContent = `S/ ${totalSoles.toFixed(2)}`;
            const diffCard = document.getElementById('compare-diff-card');
            const diffLabel = document.getElementById('compare-diff-soles');
            const summaryEl = document.getElementById('compare-summary-text');

            if (diff > 0.005) {
                diffCard.className = 'p-3 rounded-2xl bg-emerald-50 border border-emerald-200';
                diffLabel.className = 'text-sm font-black text-emerald-700 mt-1 block';
                diffLabel.textContent = `-S/ ${diff.toFixed(2)}`;
                summaryEl.innerHTML = `Estás ahorrando <strong>S/ ${diff.toFixed(2)}</strong> respecto a tu base fijada.`;
            } else if (diff < -0.005) {
                diffCard.className = 'p-3 rounded-2xl bg-rose-50 border border-rose-200';
                diffLabel.className = 'text-sm font-black text-rose-700 mt-1 block';
                diffLabel.textContent = `+S/ ${Math.abs(diff).toFixed(2)}`;
                summaryEl.innerHTML = `Tu consumo subió <strong>S/ ${Math.abs(diff).toFixed(2)}</strong> frente a tu base fijada.`;
            } else {
                diffCard.className = 'p-3 rounded-2xl bg-slate-50 border border-slate-200';
                diffLabel.className = 'text-sm font-black text-slate-700 mt-1 block';
                diffLabel.textContent = 'S/ 0.00';
                summaryEl.innerHTML = `Sin variación frente a tu base. Usa <strong>Fijar Base</strong> para guardar un punto de partida.`;
            }

            // Botón de consumo vampiro
            const btnVampire = document.getElementById('btn-kill-vampire');
            if (vampireCount === 0) {
                btnVampire.classList.replace('bg-amber-500', 'bg-emerald-600');
                btnVampire.classList.replace('hover:bg-amber-600', 'hover:bg-emerald-700');
            } else {
                btnVampire.classList.replace('bg-emerald-600', 'bg-amber-500');
                btnVampire.classList.replace('hover:bg-emerald-700', 'hover:bg-amber-600');
            }

            // Barra y estado de presupuesto
            const pct = Math.min(100, (totalSoles / monthlyBudget) * 100);
            const bar = document.getElementById('sim-budget-bar');
            const statusLabel = document.getElementById('sim-budget-status');
            bar.style.width = `${pct}%`;

            if (totalSoles > monthlyBudget) {
                bar.className = 'bg-rose-500 h-full transition-all duration-300';
                statusLabel.className = 'text-xs font-extrabold text-rose-400 mt-1';
                statusLabel.textContent = `Excedido por S/ ${(totalSoles - monthlyBudget).toFixed(2)}`;
            } else if (pct > 80) {
                bar.className = 'bg-amber-500 h-full transition-all duration-300';
                statusLabel.className = 'text-xs font-extrabold text-amber-300 mt-1';
                statusLabel.textContent = `Cerca del límite (${pct.toFixed(0)}%)`;
            } else {
                bar.className = 'bg-emerald-500 h-full transition-all duration-300';
                statusLabel.className = 'text-xs font-extrabold text-emerald-400 mt-1';
                statusLabel.textContent = `Ahorro: S/ ${(monthlyBudget - totalSoles).toFixed(2)}`;
            }

            // Navegación de Ambientes
            const rooms = [
                { id: 'Todos', label: 'Vista General del Hogar', icon: 'fa-house' },
                { id: 'Cocina', label: 'Cocina', icon: 'fa-utensils' },
                { id: 'Sala', label: 'Sala de Estar', icon: 'fa-couch' },
                { id: 'Oficina', label: 'Oficina / Estudio', icon: 'fa-desktop' },
                { id: 'Dormitorio', label: 'Dormitorio', icon: 'fa-bed' }
            ];

            const roomsNavEl = document.getElementById('rooms-nav-list');
            roomsNavEl.innerHTML = rooms.map(r => {
                const isSelected = selectedRoom === r.id;
                const activeClasses = isSelected 
                    ? 'bg-brand-blue text-white shadow-md' 
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700';
                const badgeClasses = isSelected ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200';
                return `
                    <button onclick="selectRoom('${r.id}')" class="w-full p-3.5 rounded-2xl flex items-center justify-between text-xs font-bold transition ${activeClasses}">
                        <span class="flex items-center gap-2.5">
                            <i class="fa-solid ${r.icon} w-4 text-center"></i>
                            <span>${r.label}</span>
                        </span>
                        <span class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${badgeClasses}">
                            S/ ${(roomTotals[r.id] || 0).toFixed(2)}
                        </span>
                    </button>
                `;
            }).join('');

            // Barras de distribución por zona
            const distBarsEl = document.getElementById('room-distribution-bars');
            const zoneKeys = ['Cocina', 'Sala', 'Oficina', 'Dormitorio'];
            distBarsEl.innerHTML = zoneKeys.map(z => {
                const val = roomTotals[z] || 0;
                const share = totalSoles > 0 ? (val / totalSoles) * 100 : 0;
                return `
                    <div class="space-y-1">
                        <div class="flex justify-between text-[11px] font-semibold text-slate-600">
                            <button onclick="selectRoom('${z}')" class="hover:text-brand-blue font-bold">${z}</button>
                            <span>${share.toFixed(0)}% (S/ ${val.toFixed(2)})</span>
                        </div>
                        <div class="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div class="bg-brand-cyan h-full transition-all duration-300" style="width: ${share}%"></div>
                        </div>
                    </div>
                `;
            }).join('');

            document.getElementById('current-room-title').textContent = selectedRoom === 'Todos' ? 'Todos los Ambientes' : selectedRoom;
            document.getElementById('current-room-cost').textContent = `S/ ${(roomTotals[selectedRoom] || 0).toFixed(2)} / mes`;

            // Tarjetas de dispositivos
            const filtered = selectedRoom === 'Todos' ? devices : devices.filter(d => d.room === selectedRoom);
            const devicesContainer = document.getElementById('devices-container');

            if (filtered.length === 0) {
                devicesContainer.innerHTML = `<div class="col-span-2 text-center py-10 text-xs text-slate-400">No hay equipos en este ambiente. ¡Agrega uno nuevo!</div>`;
            } else {
                devicesContainer.innerHTML = filtered.map(dev => {
                    const { kwh, soles } = calcDeviceMonthly(dev);
                    const effHours = getEffectiveHours(dev);
                    const safeName = escapeText(dev.name);
                    const isStandby = dev.status === 'standby';
                    const isOff = dev.status === 'off';
                    const isEco = dev.mode === 'eco';

                    let cardBorder = 'border-slate-200 bg-white';
                    let badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">Encendido</span>`;
                    if (isStandby) {
                        cardBorder = 'border-amber-300 bg-amber-50/40';
                        badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800"><i class="fa-solid fa-bolt mr-1"></i>Fantasma (Standby)</span>`;
                    } else if (isOff) {
                        cardBorder = 'border-slate-200 bg-slate-50 opacity-70';
                        badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">Apagado</span>`;
                    }

                    return `
                        <div class="p-4 rounded-2xl border ${cardBorder} transition flex flex-col justify-between space-y-3">
                            <div class="flex justify-between items-start gap-2">
                                <div class="flex items-center gap-3">
                                    <div class="w-9 h-9 rounded-xl bg-blue-50 text-brand-blue flex items-center justify-center text-sm">
                                        <i class="fa-solid ${dev.icon}"></i>
                                    </div>
                                    <div>
                                        <h4 class="font-bold text-sm text-brand-navy leading-tight break-all">${safeName}</h4>
                                        <div class="flex items-center gap-1.5 mt-0.5">
                                            <span class="text-[11px] text-slate-400 font-semibold">${dev.room} •</span>
                                            <input type="number" min="1" max="5000" value="${dev.watts}" 
                                                onchange="changeDeviceWatts(${dev.id}, this.value)"
                                                aria-label="Potencia en Watts de ${safeName}"
                                                class="w-16 px-1.5 py-0.5 text-[11px] font-bold bg-slate-100 border border-slate-200 rounded text-slate-700">
                                            <span class="text-[11px] text-slate-400 font-semibold">W</span>
                                        </div>
                                    </div>
                                </div>
                                ${badge}
                            </div>

                            <div class="space-y-1">
                                <div class="flex justify-between text-[11px] font-semibold text-slate-500">
                                    <span>Uso: <strong class="text-slate-800">${effHours.toFixed(1)}h / día</strong>${isEco ? ' (Eco -20%)' : ''}</span>
                                    <span>${kwh.toFixed(1)} kWh/mes</span>
                                </div>
                                <input type="range" min="1" max="24" value="${dev.hours}" ${isOff ? 'disabled' : ''} 
                                    onchange="changeDeviceHours(${dev.id}, this.value)" data-hour-id="${dev.id}" aria-label="Horas de uso de ${safeName}"
                                    class="w-full h-1.5 bg-slate-200 rounded-lg accent-brand-blue cursor-pointer">
                            </div>

                            <div class="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
                                <span class="text-sm font-black ${isOff ? 'text-slate-400' : 'text-brand-navy'}">
                                    S/ ${soles.toFixed(2)} <span class="text-[10px] font-normal text-slate-400">/mes</span>
                                </span>

                                <div class="flex items-center gap-1.5">
                                    <button onclick="toggleDeviceEco(${dev.id})" ${isOff ? 'disabled' : ''} class="px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition ${isEco ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'} disabled:opacity-40" title="Alternar Modo Eco (-20% horas)">
                                        Eco
                                    </button>
                                    <button onclick="toggleDeviceState(${dev.id})" class="px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${isOff ? 'bg-brand-blue text-white' : 'bg-slate-100 hover:bg-rose-100 hover:text-rose-700 text-slate-700'}">
                                        ${isOff ? 'Encender' : 'Apagar'}
                                    </button>
                                    <button onclick="removeDevice(${dev.id})" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition" title="Eliminar equipo" aria-label="Eliminar ${safeName}">
                                        <i class="fa-solid fa-trash-can text-xs"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            }

            updateSmartCoach(totalSoles, vampireCount, vampireSoles);
        }

        function updateSmartCoach(totalSoles, vampireCount, vampireSoles) {
            const textEl = document.getElementById('smart-coach-text');
            if (vampireCount > 0) {
                textEl.innerHTML = `Tienes <strong>${vampireCount} equipo(s) con consumo fantasma</strong> gastando <strong>S/ ${vampireSoles.toFixed(2)}/mes</strong> sin usarse. Usa <em>Cortar Fantasma</em> para desconectarlos.`;
            } else if (totalSoles > monthlyBudget) {
                textEl.innerHTML = `Superaste tu meta por <strong>S/ ${(totalSoles - monthlyBudget).toFixed(2)}</strong>. Activa <em>Modo Eco (-20%)</em> o reduce horas en el ambiente con mayor peso.`;
            } else {
                textEl.innerHTML = `¡Excelente gestión! Estás dentro de tu presupuesto y sin fugas de consumo fantasma activas.`;
            }
        }

        function selectRoom(room) {
            selectedRoom = room;
            renderSimulator();
        }

        function toggleDeviceState(id) {
            const dev = devices.find(d => d.id === id);
            if (!dev) return;
            dev.status = dev.status === 'off' ? 'on' : 'off';
            renderSimulator();
            showToast(`${dev.name}: ${dev.status === 'off' ? 'Apagado' : 'Encendido'}`);
        }

        function toggleDeviceEco(id) {
            const dev = devices.find(d => d.id === id);
            if (!dev || dev.status === 'off') return;
            dev.mode = dev.mode === 'eco' ? 'normal' : 'eco';
            renderSimulator();
            showToast(`${dev.name}: ${dev.mode === 'eco' ? 'Modo Eco activado' : 'Modo Normal'}`);
        }

        function applyEcoModeToAll() {
            devices.forEach(dev => {
                if (dev.status !== 'off') dev.mode = 'eco';
            });
            renderSimulator();
            showToast('Modo Eco (-20% horas) aplicado a equipos activos');
        }

        function changeDeviceHours(id, hours) {
            const dev = devices.find(d => d.id === id);
            if (!dev) return;
            dev.hours = Number(hours);
            renderSimulator();
            document.querySelector('[data-hour-id="' + id + '"]')?.focus();
        }

        function changeDeviceWatts(id, watts) {
            const dev = devices.find(d => d.id === id);
            if (!dev) return;
            const parsed = parseFloat(watts);
            if (!Number.isNaN(parsed) && parsed > 0) {
                dev.watts = Math.min(5000, parsed);
                renderSimulator();
            }
        }

        function eliminateVampirePower() {
            let count = 0;
            devices.forEach(d => {
                if (d.status === 'standby') {
                    d.status = 'off';
                    count++;
                }
            });
            renderSimulator();
            if (count > 0) {
                showToast(`¡${count} equipo(s) con consumo fantasma desconectados!`);
            } else {
                showToast('No hay consumo fantasma activo.');
            }
        }

        function updateBudget(val) {
            monthlyBudget = parseFloat(val);
            document.getElementById('budget-value-display').textContent = `S/ ${monthlyBudget.toFixed(2)}`;
            renderSimulator();
        }

        function updateTariff(val) {
            tariffPerKwh = parseFloat(val);
            renderSimulator();
        }

        function updateBillingDays(val) {
            billingDays = parseInt(val, 10);
            renderSimulator();
        }

        function updatePeakSurcharge(val) {
            peakSurchargePct = parseInt(val, 10);
            renderSimulator();
        }

        function saveBaselineSnapshot() {
            const { totalSoles } = computeTotals();
            baselineSoles = totalSoles;
            renderSimulator();
            showToast(`Línea base fijada en S/ ${baselineSoles.toFixed(2)}`);
        }

        function handleAddDevice(e) {
            e.preventDefault();
            const name = document.getElementById('new-dev-name').value.trim();
            const room = document.getElementById('new-dev-room').value;
            const watts = parseFloat(document.getElementById('new-dev-watts').value);
            const hours = parseInt(document.getElementById('new-dev-hours').value, 10);

            devices.push({
                id: Date.now(),
                name,
                room,
                watts,
                hours,
                status: 'on',
                mode: 'normal',
                icon: 'fa-plug-circle-bolt'
            });

            selectedRoom = room;
            closeModal('modal-add-device');
            e.target.reset();
            renderSimulator();
            showToast(`"${name}" añadido a ${room}`);
        }

        function handleDemoSubmit(e) {
            e.preventDefault();
            closeModal('modal-demo');
            e.target.reset();
            showToast('Demostración completada. No se enviaron ni guardaron datos.');
        }

        function removeDevice(id) {
            const dev = devices.find(d => d.id === id);
            devices = devices.filter(d => d.id !== id);
            renderSimulator();
            if (dev) showToast(`"${dev.name}" eliminado`);
        }

        function resetSimulation() {
            devices = structuredClone(initialDevices);
            selectedRoom = 'Todos';
            tariffPerKwh = 0.68;
            billingDays = 30;
            peakSurchargePct = 0;
            monthlyBudget = 120;
            baselineSoles = null;

            document.getElementById('budget-slider').value = 120;
            document.getElementById('budget-value-display').textContent = 'S/ 120.00';
            document.getElementById('tariff-slider').value = 0.68;
            document.getElementById('days-select').value = '30';
            document.getElementById('peak-slider').value = 0;

            renderSimulator();
            showToast('Simulación restaurada a valores iniciales');
        }

        function toggleAccordion(button) {
            const item = button.closest('.accordion-item');
            const isOpen = item.classList.contains('open');
            document.querySelectorAll('.accordion-item').forEach(el => {
                const expanded = el === item && !isOpen;
                el.classList.toggle('open', expanded);
                el.querySelector('button').setAttribute('aria-expanded', String(expanded));
                el.querySelector('.accordion-content').inert = !expanded;
            });
        }

        function openModal(modalId, opener = document.activeElement) {
            const modal = document.getElementById(modalId);
            if (!modal) return;
            activeModalId = modalId;
            modalOpener = opener;
            modal.classList.remove('hidden');
            modal.querySelector('input, select, button')?.focus();
        }

        function closeModal(modalId) {
            const modal = document.getElementById(modalId);
            if (!modal) return;
            modal.classList.add('hidden');
            activeModalId = null;
            modalOpener?.focus();
            modalOpener = null;
        }

        window.addEventListener('click', (e) => {
            if (e.target.id && e.target.id.startsWith('modal-')) {
                closeModal(e.target.id);
            }
        });

        document.addEventListener('keydown', (event) => {
            if (!activeModalId) return;
            if (event.key === 'Escape') closeModal(activeModalId);
            if (event.key !== 'Tab') return;
            const modal = document.getElementById(activeModalId);
            const controls = [...modal.querySelectorAll('button, input, select')].filter(el => !el.disabled);
            const first = controls[0];
            const last = controls.at(-1);
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });

        document.addEventListener('DOMContentLoaded', () => {
            document.querySelectorAll('.accordion-item').forEach((item, index) => {
                const answer = item.querySelector('.accordion-content');
                const button = item.querySelector('button');
                answer.id = 'faq-answer-' + index;
                button.setAttribute('aria-controls', answer.id);
                const expanded = item.classList.contains('open');
                button.setAttribute('aria-expanded', String(expanded));
                answer.inert = !expanded;
            });
            const hashView = window.location.hash ? window.location.hash.replace('#', '') : 'inicio';
            const initialView = VALID_VIEWS.includes(hashView) ? hashView : 'inicio';
            navigationStack = initialView === 'inicio' ? ['inicio'] : ['inicio', initialView];
            try {
                window.history.replaceState({ view: initialView }, '', '#' + initialView);
            } catch (_) {}
            applyViewUI(initialView);
            renderSimulator();
            baselineSoles = computeTotals().totalSoles;
            renderSimulator();
        });
