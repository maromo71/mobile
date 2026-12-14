/**
 * Portal Mobile - Desenvolvimento de Aplicações Mobile
 * Interações acessíveis, resilientes e modulares em JavaScript Vanilla ES6+
 */

document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    // =========================================================================
    // Helpers Utilitários (Storage Seguro, Texto, Formatação)
    // =========================================================================

    const storage = {
        get(key, fallback = null) {
            try {
                const value = window.localStorage.getItem(key);
                return value !== null ? value : fallback;
            } catch {
                return fallback;
            }
        },
        set(key, value) {
            try {
                window.localStorage.setItem(key, value);
                return true;
            } catch {
                return false;
            }
        },
        remove(key) {
            try {
                window.localStorage.removeItem(key);
                return true;
            } catch {
                return false;
            }
        },
        getJSON(key, fallback = null) {
            try {
                const raw = window.localStorage.getItem(key);
                if (raw === null) return fallback;
                return JSON.parse(raw);
            } catch {
                return fallback;
            }
        },
        setJSON(key, value) {
            try {
                window.localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch {
                return false;
            }
        }
    };

    const normalizeText = (text = '') =>
        String(text)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();

    const formatBrNumber = (num) => Number(num).toFixed(1).replace('.', ',');

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    // =========================================================================
    // 1. Tema Claro / Escuro
    // =========================================================================

    const initTheme = () => {
        const themeToggle = document.getElementById('theme-toggle');
        const darkIcon = document.getElementById('theme-toggle-dark-icon');
        const lightIcon = document.getElementById('theme-toggle-light-icon');
        const STORAGE_KEY = 'color-theme';

        const getPreferredDark = () => {
            const saved = storage.get(STORAGE_KEY);
            if (saved === 'dark') return true;
            if (saved === 'light') return false;
            return Boolean(
                window.matchMedia &&
                window.matchMedia('(prefers-color-scheme: dark)').matches
            );
        };

        const applyTheme = (isDark) => {
            document.documentElement.classList.toggle('dark', isDark);

            if (darkIcon) {
                darkIcon.classList.toggle('hidden', isDark);
            }
            if (lightIcon) {
                lightIcon.classList.toggle('hidden', !isDark);
            }
            if (themeToggle) {
                themeToggle.setAttribute('aria-pressed', String(isDark));
            }
        };

        applyTheme(getPreferredDark());

        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                const nextIsDark = !document.documentElement.classList.contains('dark');
                applyTheme(nextIsDark);
                storage.set(STORAGE_KEY, nextIsDark ? 'dark' : 'light');
            });
        }

        if (window.matchMedia) {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            const onSystemThemeChange = (event) => {
                if (storage.get(STORAGE_KEY) === null) {
                    applyTheme(event.matches);
                }
            };

            if (typeof mediaQuery.addEventListener === 'function') {
                mediaQuery.addEventListener('change', onSystemThemeChange);
            } else if (typeof mediaQuery.addListener === 'function') {
                mediaQuery.addListener(onSystemThemeChange);
            }
        }
    };

    // =========================================================================
    // 2. Menu Drawer Mobile
    // =========================================================================

    const initMobileDrawer = () => {
        const toggleBtn = document.getElementById('mobile-menu-toggle');
        const drawer = document.getElementById('mobile-drawer');
        const closeBtn = document.getElementById('mobile-menu-close');

        if (!toggleBtn || !drawer) return;

        const backdrop = drawer.querySelector('.mobile-drawer-backdrop') ||
            document.querySelector('.mobile-drawer-backdrop');
        const navLinks = drawer.querySelectorAll('.mobile-nav-link');
        let isOpen = drawer.classList.contains('is-open');

        const setDrawerState = (open, restoreFocus = false) => {
            isOpen = Boolean(open);
            drawer.classList.toggle('is-open', isOpen);
            drawer.setAttribute('aria-hidden', String(!isOpen));
            toggleBtn.setAttribute('aria-expanded', String(isOpen));
            document.body.style.overflow = isOpen ? 'hidden' : '';

            if (isOpen) {
                if (closeBtn) {
                    closeBtn.focus({ preventScroll: true });
                }
            } else if (restoreFocus) {
                toggleBtn.focus({ preventScroll: true });
            }
        };

        setDrawerState(isOpen, false);

        toggleBtn.addEventListener('click', () => {
            setDrawerState(!isOpen, isOpen);
        });

        if (closeBtn) {
            closeBtn.addEventListener('click', () => setDrawerState(false, true));
        }

        if (backdrop) {
            backdrop.addEventListener('click', () => setDrawerState(false, true));
        }

        navLinks.forEach((link) => {
            link.addEventListener('click', () => setDrawerState(false, false));
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && isOpen) {
                event.preventDefault();
                setDrawerState(false, true);
            }
        });
    };

    // =========================================================================
    // 3. Barra de Progresso de Leitura, Scroll Spy e Botão Voltar ao Topo
    // =========================================================================

    const initScrollFeatures = () => {
        const scrollProgress = document.getElementById('scroll-progress');
        const backToTop = document.getElementById('back-to-top');
        const desktopNavLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
        const mobileBottomLinks = Array.from(document.querySelectorAll('.mobile-bottom-link[href^="#"]'));
        const allSpyLinks = [...desktopNavLinks, ...mobileBottomLinks];

        const sectionIds = ['top', 'fundamentos', 'materiais', 'ambiente', 'informacoes'];
        const sections = sectionIds
            .map((id) => document.getElementById(id))
            .filter(Boolean);

        const updateScrollProgress = () => {
            if (!scrollProgress) return;
            const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
            const progress = scrollableHeight > 0
                ? clamp((window.scrollY / scrollableHeight) * 100, 0, 100)
                : 0;
            scrollProgress.style.width = `${progress.toFixed(2)}%`;
        };

        const updateBackToTop = () => {
            if (!backToTop) return;
            const shouldShow = window.scrollY > 360;
            backToTop.classList.toggle('hidden', !shouldShow);
            backToTop.classList.toggle('is-visible', shouldShow);
        };

        const updateScrollSpy = () => {
            if (sections.length === 0 || allSpyLinks.length === 0) return;

            const header = document.querySelector('.site-header');
            const headerHeight = header ? header.getBoundingClientRect().height : 72;
            const activationOffset = headerHeight + 80;
            const nearBottom =
                window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;

            let activeId = sections[0].id;

            if (nearBottom) {
                activeId = sections[sections.length - 1].id;
            } else {
                const currentPosition = window.scrollY + activationOffset;
                for (const section of sections) {
                    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
                    if (sectionTop <= currentPosition) {
                        activeId = section.id;
                    }
                }
            }

            allSpyLinks.forEach((link) => {
                const targetId = link.getAttribute('href')?.slice(1);
                const isActive = targetId === activeId;
                link.classList.toggle('is-active', isActive);
                if (isActive) {
                    link.setAttribute('aria-current', 'location');
                } else {
                    link.removeAttribute('aria-current');
                }
            });
        };

        let ticking = false;
        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(() => {
                updateScrollProgress();
                updateBackToTop();
                updateScrollSpy();
                ticking = false;
            });
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });

        if (backToTop) {
            backToTop.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        updateScrollProgress();
        updateBackToTop();
        updateScrollSpy();
    };

    // =========================================================================
    // 4. Abas da IDE no Hero & Copiar Código
    // =========================================================================

    const initHeroIde = () => {
        const tabs = Array.from(document.querySelectorAll('.ide-tab[data-tab-target]'));
        const panels = Array.from(document.querySelectorAll('.ide-panel'));

        if (tabs.length > 0 && panels.length > 0) {
            const activateTab = (targetTab, shouldFocus = false) => {
                const targetId = targetTab.dataset.tabTarget;

                tabs.forEach((tab) => {
                    const isSelected = tab === targetTab;
                    tab.classList.toggle('is-active', isSelected);
                    tab.setAttribute('aria-selected', String(isSelected));
                    tab.setAttribute('tabindex', isSelected ? '0' : '-1');
                });

                panels.forEach((panel) => {
                    const isVisible = panel.id === targetId;
                    panel.classList.toggle('hidden', !isVisible);
                    panel.setAttribute('aria-hidden', String(!isVisible));
                });

                if (shouldFocus) {
                    targetTab.focus();
                }
            };

            const initialTab = tabs.find((tab) => tab.classList.contains('is-active')) || tabs[0];
            activateTab(initialTab, false);

            tabs.forEach((tab, index) => {
                tab.addEventListener('click', () => activateTab(tab, false));

                tab.addEventListener('keydown', (event) => {
                    let nextIndex = null;
                    if (event.key === 'ArrowRight') {
                        nextIndex = (index + 1) % tabs.length;
                    } else if (event.key === 'ArrowLeft') {
                        nextIndex = (index - 1 + tabs.length) % tabs.length;
                    } else if (event.key === 'Home') {
                        nextIndex = 0;
                    } else if (event.key === 'End') {
                        nextIndex = tabs.length - 1;
                    }

                    if (nextIndex !== null) {
                        event.preventDefault();
                        activateTab(tabs[nextIndex], true);
                    }
                });
            });
        }

        const copyBtn = document.getElementById('copy-hero-code');
        const codeEl = document.getElementById('hero-code');

        if (copyBtn && codeEl) {
            const labelEl = copyBtn.querySelector('span');
            const originalLabel = labelEl ? labelEl.textContent : copyBtn.textContent;
            let resetTimer = null;

            const setButtonCopiedState = (copied) => {
                const text = copied ? 'Copiado!' : originalLabel;
                if (labelEl) {
                    labelEl.textContent = text;
                } else {
                    copyBtn.textContent = text;
                }
                copyBtn.classList.toggle('is-copied', copied);
            };

            const fallbackCopyText = (text) => {
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.setAttribute('readonly', '');
                textarea.style.position = 'fixed';
                textarea.style.top = '-9999px';
                textarea.style.left = '-9999px';
                document.body.appendChild(textarea);
                textarea.select();

                let success = false;
                try {
                    success = document.execCommand('copy');
                } catch {
                    success = false;
                }

                document.body.removeChild(textarea);
                return success;
            };

            copyBtn.addEventListener('click', async () => {
                const codeText = codeEl.textContent || '';
                let copied = false;

                if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                    try {
                        await navigator.clipboard.writeText(codeText);
                        copied = true;
                    } catch {
                        copied = fallbackCopyText(codeText);
                    }
                } else {
                    copied = fallbackCopyText(codeText);
                }

                if (copied) {
                    if (resetTimer) {
                        window.clearTimeout(resetTimer);
                    }
                    setButtonCopiedState(true);
                    resetTimer = window.setTimeout(() => {
                        setButtonCopiedState(false);
                        resetTimer = null;
                    }, 2000);
                }
            });
        }
    };

    // =========================================================================
    // 5. Flip Cards dos 4 Fundamentos (Mobile + Desktop + Teclado)
    // =========================================================================

    const initFlipCards = () => {
        const flipCards = document.querySelectorAll('.flip-card');
        if (flipCards.length === 0) return;

        flipCards.forEach((card) => {
            if (!card.hasAttribute('tabindex') && card.tagName !== 'BUTTON') {
                card.setAttribute('tabindex', '0');
            }
            if (!card.hasAttribute('role') && card.tagName !== 'BUTTON') {
                card.setAttribute('role', 'button');
            }

            const syncPressed = () => {
                const isFlipped = card.classList.contains('is-flipped');
                card.setAttribute('aria-pressed', String(isFlipped));
            };

            const toggleFlip = () => {
                card.classList.toggle('is-flipped');
                syncPressed();
            };

            syncPressed();

            card.addEventListener('click', (event) => {
                if (event.target.closest('a')) return;
                toggleFlip();
            });

            card.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggleFlip();
                }
            });
        });
    };

    // =========================================================================
    // 6. Materiais: Progresso de Estudo + Busca + Filtros
    // =========================================================================

    const initMaterials = () => {
        const STORAGE_KEY = 'mobile-studied-materials';
        const cards = Array.from(document.querySelectorAll('.material-card[data-material-id]'));
        const toggleButtons = Array.from(document.querySelectorAll('.study-toggle[data-material-toggle]'));

        const progressText = document.getElementById('progress-text');
        const progressPercent = document.getElementById('progress-percent');
        const progressBar = document.getElementById('progress-bar');
        const progressTrack = document.querySelector('.progress-track');
        const heroProgressStat = document.getElementById('hero-progress-stat');
        const resetProgressBtn = document.getElementById('reset-progress');

        const searchInput = document.getElementById('material-search');
        const filterChips = Array.from(document.querySelectorAll('.filter-chip[data-filter]'));
        const materialsCount = document.getElementById('materials-count');
        const materialsEmpty = document.getElementById('materials-empty');
        const clearFiltersBtn = document.getElementById('clear-filters');

        const totalMaterials = cards.length || 9;
        const validIds = new Set(cards.map((card) => card.dataset.materialId));

        const loadStudiedSet = () => {
            const saved = storage.getJSON(STORAGE_KEY, []);
            if (!Array.isArray(saved)) return new Set();
            const filtered = saved.filter(
                (id) => typeof id === 'string' && (validIds.size === 0 || validIds.has(id))
            );
            return new Set(filtered);
        };

        const studiedSet = loadStudiedSet();

        const saveStudiedSet = () => {
            storage.setJSON(STORAGE_KEY, Array.from(studiedSet));
        };

        const renderProgress = () => {
            const completed = studiedSet.size;
            const percent = totalMaterials > 0
                ? Math.round((completed / totalMaterials) * 100)
                : 0;

            cards.forEach((card) => {
                const id = card.dataset.materialId;
                const isDone = studiedSet.has(id);
                card.classList.toggle('is-completed', isDone);
            });

            toggleButtons.forEach((btn) => {
                const id = btn.dataset.materialToggle;
                const isDone = studiedSet.has(id);
                btn.classList.toggle('is-done', isDone);
                btn.setAttribute('aria-pressed', String(isDone));
                btn.textContent = isDone ? 'Estudado ✓' : 'Marcar estudado';
            });

            if (progressText) {
                progressText.textContent = `${completed} de ${totalMaterials} materiais concluídos`;
            }
            if (progressPercent) {
                progressPercent.textContent = `${percent}%`;
            }
            if (progressBar) {
                progressBar.style.width = `${percent}%`;
            }
            if (progressTrack) {
                progressTrack.setAttribute('aria-valuenow', String(percent));
            }
            if (heroProgressStat) {
                heroProgressStat.textContent = `${completed}/${totalMaterials}`;
            }
        };

        toggleButtons.forEach((btn) => {
            btn.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();

                const id = btn.dataset.materialToggle;
                if (!id) return;

                if (studiedSet.has(id)) {
                    studiedSet.delete(id);
                } else {
                    studiedSet.add(id);
                }

                saveStudiedSet();
                renderProgress();
            });
        });

        if (resetProgressBtn) {
            resetProgressBtn.addEventListener('click', () => {
                studiedSet.clear();
                storage.remove(STORAGE_KEY);
                renderProgress();
            });
        }

        const initialActiveChip = filterChips.find((chip) => chip.classList.contains('is-active'));
        let activeFilter = initialActiveChip ? initialActiveChip.dataset.filter : 'all';

        const cardSearchCache = cards.map((card) => {
            const title = card.querySelector('h3')?.textContent || '';
            const description = card.querySelector('p')?.textContent || '';
            const keywords = card.dataset.keywords || '';
            const id = card.dataset.materialId || '';
            const categories = (card.dataset.category || '')
                .split(/[\s,]+/)
                .map((item) => item.trim())
                .filter(Boolean);

            return {
                card,
                categories,
                searchableText: normalizeText(`${id} ${title} ${description} ${keywords}`)
            };
        });

        const applyMaterialFilters = () => {
            const query = normalizeText(searchInput ? searchInput.value : '');
            let visibleCount = 0;

            cardSearchCache.forEach(({ card, categories, searchableText }) => {
                const matchesFilter =
                    activeFilter === 'all' || categories.includes(activeFilter);
                const matchesQuery = query === '' || searchableText.includes(query);
                const isVisible = matchesFilter && matchesQuery;

                card.classList.toggle('hidden', !isVisible);
                if (isVisible) {
                    visibleCount += 1;
                }
            });

            filterChips.forEach((chip) => {
                const isActive = chip.dataset.filter === activeFilter;
                chip.classList.toggle('is-active', isActive);
                chip.setAttribute('aria-pressed', String(isActive));
            });

            if (materialsCount) {
                materialsCount.textContent = `Exibindo ${visibleCount} de ${totalMaterials} materiais`;
            }

            if (materialsEmpty) {
                materialsEmpty.classList.toggle('hidden', visibleCount > 0);
            }
        };

        if (searchInput) {
            searchInput.addEventListener('input', applyMaterialFilters);
        }

        filterChips.forEach((chip) => {
            chip.addEventListener('click', () => {
                activeFilter = chip.dataset.filter || 'all';
                applyMaterialFilters();
            });
        });

        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', () => {
                if (searchInput) {
                    searchInput.value = '';
                }
                activeFilter = 'all';
                applyMaterialFilters();
                if (searchInput) {
                    searchInput.focus({ preventScroll: true });
                }
            });
        }

        renderProgress();
        applyMaterialFilters();
    };

    // =========================================================================
    // 7. Mini-Quiz "Desafio Rápido de Mobile" (#mobile-quiz)
    // =========================================================================

    const initQuiz = () => {
        const quizRoot = document.getElementById('mobile-quiz');
        if (!quizRoot) return;

        const stepEl = document.getElementById('quiz-step');
        const scoreEl = document.getElementById('quiz-score');
        const questionEl = document.getElementById('quiz-question');
        const optionsEl = document.getElementById('quiz-options');
        const feedbackEl = document.getElementById('quiz-feedback');
        const nextBtn = document.getElementById('quiz-next');
        const restartBtn = document.getElementById('quiz-restart');

        if (!stepEl || !scoreEl || !questionEl || !optionsEl || !feedbackEl) return;

        const quizQuestions = [
            {
                question:
                    'Na programação assíncrona em JavaScript (MOBILE_002), qual recurso permite escrever código que aguarda Promises de forma sequencial e legível?',
                options: [
                    'async / await',
                    'document.querySelectorAll',
                    'localStorage.clear()',
                    'StyleSheet.create'
                ],
                correctIndex: 0,
                explanation:
                    'Funções marcadas com async permitem usar await para aguardar a resolução de uma Promise sem encadear múltiplos .then().'
            },
            {
                question:
                    'Em React e React Native (MOBILE_003 e MOBILE_004), qual Hook gerencia o estado local reativo de um componente funcional?',
                options: [
                    'useNavigation',
                    'useState',
                    'useWindowDimensions',
                    'useFocusEffect'
                ],
                correctIndex: 1,
                explanation:
                    'O Hook useState retorna o valor atual do estado e a função atualizadora para re-renderizar o componente quando o dado muda.'
            },
            {
                question:
                    'No desenvolvimento com Expo (MOBILE_007), qual API é utilizada para persistir dados simples em formato chave-valor diretamente no dispositivo?',
                options: [
                    'Supabase Realtime',
                    'Vite SPA Router',
                    'AsyncStorage',
                    'getServerSideProps'
                ],
                correctIndex: 2,
                explanation:
                    'O AsyncStorage armazena pares chave-valor de forma assíncrona e persistente no aparelho, ideal para favoritos e preferências offline.'
            },
            {
                question:
                    'Para entregar atualizações em tempo real e alertas locais no app mobile (MOBILE_008 e MOBILE_009), quais ferramentas são integradas ao Expo?',
                options: [
                    'Apenas CSS Grid e HTML5 Canvas',
                    'Supabase Realtime e Expo Notifications',
                    'React Router DOM e JFrame',
                    'Static Site Generation (SSG) exclusivo'
                ],
                correctIndex: 1,
                explanation:
                    'O Supabase Realtime escuta mudanças no banco em nuvem e o Expo Notifications dispara notificações locais imediatas para o usuário.'
            }
        ];

        let currentIndex = 0;
        let score = 0;
        let answered = false;

        const updateScoreDisplay = () => {
            scoreEl.textContent = `Pontuação: ${score}/${quizQuestions.length}`;
        };

        const renderQuestion = () => {
            const current = quizQuestions[currentIndex];
            answered = false;

            stepEl.textContent = `Pergunta ${currentIndex + 1} de ${quizQuestions.length}`;
            updateScoreDisplay();
            questionEl.textContent = current.question;

            optionsEl.innerHTML = '';
            feedbackEl.textContent = '';
            feedbackEl.className = 'quiz-feedback hidden';
            feedbackEl.setAttribute('aria-live', 'polite');

            if (nextBtn) nextBtn.classList.add('hidden');
            if (restartBtn) restartBtn.classList.add('hidden');

            current.options.forEach((optionText, index) => {
                const optionBtn = document.createElement('button');
                optionBtn.type = 'button';
                optionBtn.className = 'quiz-option';
                optionBtn.textContent = optionText;
                optionBtn.addEventListener('click', () => handleAnswer(index, optionBtn));
                optionsEl.appendChild(optionBtn);
            });
        };

        const handleAnswer = (selectedIndex, selectedBtn) => {
            if (answered) return;
            answered = true;

            const current = quizQuestions[currentIndex];
            const isCorrect = selectedIndex === current.correctIndex;
            const optionButtons = Array.from(optionsEl.querySelectorAll('.quiz-option'));

            optionButtons.forEach((btn, idx) => {
                btn.disabled = true;
                btn.setAttribute('aria-disabled', 'true');
                if (idx === current.correctIndex) {
                    btn.classList.add('is-correct');
                }
            });

            if (isCorrect) {
                score += 1;
            } else {
                selectedBtn.classList.add('is-wrong');
            }

            updateScoreDisplay();

            const isLastQuestion = currentIndex === quizQuestions.length - 1;
            const statusPrefix = isCorrect ? 'Correto! ' : 'Ops, não foi dessa vez. ';
            const finalSummary = isLastQuestion
                ? ` Resultado final: ${score} de ${quizQuestions.length} acerto(s).`
                : '';

            feedbackEl.textContent = `${statusPrefix}${current.explanation}${finalSummary}`;
            feedbackEl.classList.remove('hidden', 'is-correct', 'is-wrong');
            feedbackEl.classList.add(isCorrect ? 'is-correct' : 'is-wrong');

            if (isLastQuestion) {
                if (restartBtn) {
                    restartBtn.classList.remove('hidden');
                }
            } else if (nextBtn) {
                nextBtn.classList.remove('hidden');
            }
        };

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                if (currentIndex < quizQuestions.length - 1) {
                    currentIndex += 1;
                    renderQuestion();
                    questionEl.focus?.();
                }
            });
        }

        if (restartBtn) {
            restartBtn.addEventListener('click', () => {
                currentIndex = 0;
                score = 0;
                renderQuestion();
                questionEl.focus?.();
            });
        }

        renderQuestion();
    };

    // =========================================================================
    // 8. Simulador Interativo de Média Final (#simulador)
    // Fórmula: PRJ1 * 0,30 + PRJ2 * 0,40 + ATIV * 0,30
    // =========================================================================

    const initGradeSimulator = () => {
        const simulator = document.getElementById('simulador');
        if (!simulator) return;

        const fields = [
            {
                range: document.getElementById('grade-prj1'),
                number: document.getElementById('grade-prj1-num'),
                display: document.getElementById('val-prj1')
            },
            {
                range: document.getElementById('grade-prj2'),
                number: document.getElementById('grade-prj2-num'),
                display: document.getElementById('val-prj2')
            },
            {
                range: document.getElementById('grade-ativ'),
                number: document.getElementById('grade-ativ-num'),
                display: document.getElementById('val-ativ')
            }
        ];

        const resultEl = document.getElementById('grade-result');
        const statusEl = document.getElementById('grade-status');
        const hintEl = document.getElementById('grade-hint');

        const parseGrade = (inputEl) => {
            if (!inputEl) return 0;
            const normalized = String(inputEl.value).replace(',', '.');
            const parsed = parseFloat(normalized);
            if (Number.isNaN(parsed)) return 0;
            return clamp(parsed, 0, 10);
        };

        const getFieldValue = (field) => {
            if (field.range) return parseGrade(field.range);
            if (field.number) return parseGrade(field.number);
            return 0;
        };

        const updateGrades = () => {
            const prj1 = getFieldValue(fields[0]);
            const prj2 = getFieldValue(fields[1]);
            const ativ = getFieldValue(fields[2]);

            const values = [prj1, prj2, ativ];
            fields.forEach((field, index) => {
                if (field.display) {
                    field.display.textContent = formatBrNumber(values[index]);
                }
            });

            const rawMedia = prj1 * 0.3 + prj2 * 0.4 + ativ * 0.3;
            const media = Math.round(rawMedia * 10000) / 10000;
            const passed = media >= 6;

            if (resultEl) {
                resultEl.textContent = formatBrNumber(media);
            }

            if (statusEl) {
                statusEl.textContent = passed
                    ? 'Aprovado na média'
                    : 'Abaixo da média (6,0)';
                statusEl.classList.toggle('status-pass', passed);
                statusEl.classList.toggle('status-warn', !passed);
            }

            if (hintEl) {
                const prj2Necessaria =
                    Math.round(((6 - (prj1 * 0.3 + ativ * 0.3)) / 0.4) * 10000) / 10000;

                if (prj2Necessaria <= 0) {
                    hintEl.textContent =
                        'Com PRJ1 e ATIV atuais, você já garante média 6,0 mesmo com 0,0 no PRJ2.';
                } else if (prj2Necessaria > 10) {
                    hintEl.textContent =
                        'Com PRJ1 e ATIV atuais, mesmo com 10,0 no PRJ2 não alcança média 6,0 sem ajuste em PRJ1 ou ATIV.';
                } else {
                    const prj2MinimaArredondada = Math.ceil(prj2Necessaria * 10) / 10;
                    hintEl.textContent =
                        `Com PRJ1 e ATIV atuais, você precisa de pelo menos ${formatBrNumber(prj2MinimaArredondada)} no PRJ2 para atingir média 6,0.`;
                }
            }
        };

        fields.forEach((field) => {
            if (field.range) {
                field.range.addEventListener('input', () => {
                    const val = parseGrade(field.range);
                    if (field.number) {
                        field.number.value = val.toFixed(1);
                    }
                    updateGrades();
                });
            }

            if (field.number) {
                field.number.addEventListener('input', () => {
                    if (field.number.value === '') {
                        if (field.range) field.range.value = '0';
                        updateGrades();
                        return;
                    }
                    const val = parseGrade(field.number);
                    if (field.range) {
                        field.range.value = String(val);
                    }
                    updateGrades();
                });

                field.number.addEventListener('change', () => {
                    const val = parseGrade(field.number);
                    field.number.value = val.toFixed(1);
                    if (field.range) {
                        field.range.value = String(val);
                    }
                    updateGrades();
                });
            }
        });

        fields.forEach((field) => {
            const val = getFieldValue(field);
            if (field.range) field.range.value = String(val);
            if (field.number) field.number.value = val.toFixed(1);
        });
        updateGrades();
    };

    // =========================================================================
    // 9. Accordions Acessíveis
    // =========================================================================

    const initAccordions = () => {
        const toggles = document.querySelectorAll('.accordion-toggle');
        if (toggles.length === 0) return;

        const findAccordionContent = (toggle) => {
            const item = toggle.closest('.accordion-item');
            if (item) {
                const content = item.querySelector('.accordion-content');
                if (content) return content;
            }
            if (toggle.nextElementSibling?.classList.contains('accordion-content')) {
                return toggle.nextElementSibling;
            }
            if (toggle.parentElement?.nextElementSibling?.classList.contains('accordion-content')) {
                return toggle.parentElement.nextElementSibling;
            }
            return null;
        };

        toggles.forEach((toggle) => {
            const content = findAccordionContent(toggle);
            const initialOpen =
                toggle.classList.contains('is-open') ||
                Boolean(content && content.classList.contains('is-open'));

            toggle.classList.toggle('is-open', initialOpen);
            toggle.setAttribute('aria-expanded', String(initialOpen));

            if (content) {
                content.classList.toggle('is-open', initialOpen);
            }

            toggle.addEventListener('click', () => {
                const nextOpen = !toggle.classList.contains('is-open');
                toggle.classList.toggle('is-open', nextOpen);
                toggle.setAttribute('aria-expanded', String(nextOpen));

                if (content) {
                    content.classList.toggle('is-open', nextOpen);
                }
            });
        });
    };

    // =========================================================================
    // Inicialização dos Módulos
    // =========================================================================

    initTheme();
    initMobileDrawer();
    initScrollFeatures();
    initHeroIde();
    initFlipCards();
    initMaterials();
    initQuiz();
    initGradeSimulator();
    initAccordions();
});
