// Общее для главной и страниц услуг: появление блоков, печатающиеся метки, курсор, кнопки связи на телефоне.
// assets/ кешируется на 30 дней: после правок давай файлу новое имя (ui-v3.js) и меняй ссылки.
(() => {
  const root = document.documentElement;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const targets = [...document.querySelectorAll('[data-reveal]')];
  const timers = new Map();
  let observer;
  let edgeFrame = 0;

  // После reveal возвращаем исходные hover-переходы и убираем containing block.
  document.addEventListener('transitionend', event => {
    const target = event.target;
    if (event.propertyName === 'translate' && target instanceof Element &&
        target.matches('[data-reveal], [data-modal-reveal]') && target.classList.contains('is-revealed')) {
      target.classList.add('is-reveal-complete');
    }
  });

  const enter = target => {
    if (target.classList.contains('is-revealed')) return;
    target.classList.add('is-revealed');
    target.dispatchEvent(new Event('reveal:entered'));
  };

  const reveal = target => {
    if (target.dataset.revealed) return;
    target.dataset.revealed = 'true';
    observer?.unobserve(target);
    const delay = Number(target.dataset.revealDelay) || 0;

    timers.set(target, window.setTimeout(() => {
      timers.delete(target);
      enter(target);
    }, delay));
  };

  const revealImmediately = () => {
    observer?.disconnect();
    timers.forEach(clearTimeout);
    timers.clear();
    root.classList.remove('reveal-ready');
    targets.forEach(target => {
      target.dataset.revealed = 'true';
      target.classList.add('is-reveal-complete');
      enter(target);
    });
  };

  if (!('IntersectionObserver' in window)) {
    revealImmediately();
    return;
  }

  observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
    });
  }, {
    rootMargin: '0px 0px -12% 0px',
    threshold: 0.01
  });

  const revealViewportEdges = () => {
    edgeFrame = 0;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    targets.forEach(target => {
      if (target.dataset.revealed || (!atEnd && !target.closest('.hero'))) return;
      const rect = target.getBoundingClientRect();
      // Хиро запускается в видимой части первого экрана; в конце страницы
      // учитываем весь viewport, чтобы rootMargin не скрывал последние элементы.
      if (rect.top < window.innerHeight && rect.bottom > 0) reveal(target);
    });
  };
  const queueEdgeCheck = () => {
    if (!edgeFrame) edgeFrame = requestAnimationFrame(revealViewportEdges);
  };
  window.addEventListener('scroll', queueEdgeCheck, { passive: true });
  window.addEventListener('resize', queueEdgeCheck);

  const configureReveal = () => {
    if (motionQuery.matches) {
      revealImmediately();
      return;
    }
    root.classList.add('reveal-ready');
    targets.filter(target => !target.dataset.revealed).forEach(target => observer.observe(target));
    revealViewportEdges();
  };
  configureReveal();
  motionQuery.addEventListener('change', configureReveal);
})();

(() => {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window)) return;
  const typingDelay = 90;
  const deletingDelay = 55;
  const fullTextPause = 1200;
  const emptyTextPause = 400;
  const controllers = new Map();

  const createTypewriter = label => {
    const fullText = label.textContent.trim();
    if (!fullText) return;
    const characters = Array.from(fullText);
    const revealTarget = label.closest('[data-reveal]');
    let ready = !revealTarget || revealTarget.classList.contains('is-revealed');
    let visible = false;
    let animatedText;
    let index = 0;
    let isDeleting = false;
    let timer = 0;
    let deadline = 0;
    let remaining = 0;

    const canAnimate = () => ready && visible && !motionQuery.matches && document.visibilityState !== 'hidden';
    const pause = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = 0;
      remaining = Math.max(0, deadline - performance.now());
    };
    const schedule = delay => {
      remaining = delay;
      deadline = performance.now() + delay;
      timer = window.setTimeout(() => {
        timer = 0;
        remaining = 0;
        animate();
      }, delay);
    };

    const initialize = () => {
      animatedText = document.createElement('span');
      const fallbackText = document.createElement('span');
      label.dataset.label = fullText;
      label.dataset.typewriterStarted = 'true';
      label.classList.add('section-label--typing');
      animatedText.className = 'section-label__text';
      animatedText.setAttribute('aria-hidden', 'true');
      fallbackText.className = 'section-label__fallback';
      fallbackText.textContent = fullText;
      label.replaceChildren(animatedText, fallbackText);
    };

    const animate = () => {
      if (!canAnimate()) return;
      animatedText.textContent = characters.slice(0, index).join('');

      if (!isDeleting && index < characters.length) {
        index += 1;
        schedule(typingDelay);
        return;
      }
      if (!isDeleting) {
        isDeleting = true;
        schedule(fullTextPause);
        return;
      }
      if (index > 0) {
        index -= 1;
        schedule(deletingDelay);
        return;
      }

      isDeleting = false;
      schedule(emptyTextPause);
    };

    const update = () => {
      if (!canAnimate()) {
        pause();
        if (motionQuery.matches && animatedText && animatedText.textContent !== fullText) {
          animatedText.textContent = fullText;
        }
        return;
      }
      if (!animatedText) initialize();
      if (!timer) {
        if (remaining > 0) schedule(remaining);
        else animate();
      }
    };

    if (!ready) {
      revealTarget.addEventListener('reveal:entered', () => {
        ready = true;
        update();
      }, { once: true });
    }
    controllers.set(label, {
      update,
      setVisible: value => {
        visible = value;
        update();
      }
    });
  };

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => controllers.get(entry.target)?.setVisible(entry.isIntersecting));
  });
  document.querySelectorAll('.section-label').forEach(label => {
    if (label.closest('#contacts')) return;
    createTypewriter(label);
    observer.observe(label);
  });
  const updateAll = () => controllers.forEach(controller => controller.update());
  motionQuery.addEventListener('change', updateAll);
  document.addEventListener('visibilitychange', updateAll);
})();

(() => {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const root = document.documentElement;
  const dot = document.querySelector(".cursor-dot");
  const outline = document.querySelector(".cursor-dot-outline");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const interactiveSelector = [
    "a",
    "button",
    "[role=\"button\"]",
    "input",
    "select",
    "textarea",
    "label",
    "summary",
    "[contenteditable=\"true\"]",
    "[tabindex]:not([tabindex=\"-1\"])"
  ].join(", ");
  const cursor = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    targetX: window.innerWidth / 2,
    targetY: window.innerHeight / 2,
    interactive: false,
    pressed: false
  };
  let animationFrame = 0;

  const setVisible = visible => {
    root.classList.toggle("has-custom-cursor", visible);
  };

  const updateState = () => {
    root.classList.toggle("cursor--interactive", cursor.interactive);
    root.classList.toggle("cursor--pressed", cursor.pressed);
  };

  const setInteractiveTarget = target => {
    const isInteractive = target instanceof Element && Boolean(target.closest(interactiveSelector));
    if (isInteractive === cursor.interactive) return;
    cursor.interactive = isInteractive;
    updateState();
  };

  const animate = () => {
    animationFrame = 0;
    if (!root.classList.contains("has-custom-cursor")) return;
    if (motionQuery.matches) {
      cursor.x = cursor.targetX;
      cursor.y = cursor.targetY;
      outline.style.setProperty("--cursor-x", `${cursor.x}px`);
      outline.style.setProperty("--cursor-y", `${cursor.y}px`);
      return;
    }

    cursor.x += (cursor.targetX - cursor.x) / 5;
    cursor.y += (cursor.targetY - cursor.y) / 5;
    outline.style.setProperty("--cursor-x", `${cursor.x}px`);
    outline.style.setProperty("--cursor-y", `${cursor.y}px`);

    if (Math.abs(cursor.targetX - cursor.x) + Math.abs(cursor.targetY - cursor.y) > 0.1) {
      animationFrame = requestAnimationFrame(animate);
    }
  };
  motionQuery.addEventListener('change', event => {
    if (!event.matches) return;
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    cursor.x = cursor.targetX;
    cursor.y = cursor.targetY;
    outline.style.setProperty('--cursor-x', `${cursor.x}px`);
    outline.style.setProperty('--cursor-y', `${cursor.y}px`);
  });

  window.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    cursor.targetX = event.clientX;
    cursor.targetY = event.clientY;
    dot.style.setProperty("--cursor-x", `${cursor.targetX}px`);
    dot.style.setProperty("--cursor-y", `${cursor.targetY}px`);
    setInteractiveTarget(event.target);
    if (!root.classList.contains("has-custom-cursor") || motionQuery.matches) {
      cursor.x = cursor.targetX;
      cursor.y = cursor.targetY;
      outline.style.setProperty("--cursor-x", `${cursor.x}px`);
      outline.style.setProperty("--cursor-y", `${cursor.y}px`);
    }
    setVisible(true);
    if (!motionQuery.matches && !animationFrame) animationFrame = requestAnimationFrame(animate);
  });
  window.addEventListener("pointerdown", event => {
    if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
    cursor.pressed = true;
    updateState();
  });
  window.addEventListener("pointerup", () => {
    cursor.pressed = false;
    updateState();
  });
  window.addEventListener("blur", () => {
    cursor.pressed = false;
    updateState();
    setVisible(false);
  });
  document.addEventListener("mouseleave", () => {
    cursor.pressed = false;
    updateState();
    setVisible(false);
  });
})();

// Кнопки «Позвонить» и WhatsApp внизу экрана на телефоне. Прячем их там,
// где телефон уже виден: на первом экране и в контактах.
(() => {
  const bar = document.querySelector('.callbar');
  if (!bar || !('IntersectionObserver' in window)) return;
  const inView = new Set();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    });
    bar.classList.toggle('is-visible', inView.size === 0);
  });
  document.querySelectorAll('.hero__actions, .lead__aside, #contacts').forEach(block => observer.observe(block));
})();
