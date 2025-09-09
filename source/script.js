document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('projectForm');
    const inputs = form.querySelectorAll('input, textarea');
    const submitBtn = form.querySelector('.btn-primary');

    // Validación en tiempo real
    inputs.forEach(input => {
        input.addEventListener('input', function() {
            validateField(this);
        });

        input.addEventListener('blur', function() {
            validateField(this);
        });
    });

    // Validación mejorada de presupuesto
    function validateBudget(value) {
        const budget = parseFloat(value);
        if (isNaN(budget) || budget < 0) {
            return { valid: false, message: 'Presupuesto inválido' };
        }
        if (budget < 500) {
            return { valid: false, message: 'Mínimo $500' };
        }
        return { valid: true };
    }

    // Validación mejorada de plazo
    function validateDeadline(value) {
        const deadlineWords = ['día', 'días', 'semana', 'semanas', 'mes', 'meses', 'año', 'años'];
        const hasValidWord = deadlineWords.some(word => value.toLowerCase().includes(word));

        if (value.length < 3) {
            return { valid: false, message: 'Muy corto' };
        }
        if (!hasValidWord) {
            return { valid: false, message: 'Incluye tiempo' };
        }
        return { valid: true };
    }

    // Función de validación individual - SOLO AGREGAR TOOLTIPS
    function validateField(field) {
        const value = field.value.trim();
        const fieldContainer = field.closest('.field') || field.closest('.category-field');

        // Limpiar errores previos
        const existingError = fieldContainer.querySelector('.field-error');
        if (existingError) {
            existingError.remove();
        }
        fieldContainer.classList.remove('error');

        // Validaciones específicas
        let isValid = true;
        let errorMessage = '';

        if (field.hasAttribute('required') && !value) {
            isValid = false;
            errorMessage = 'Campo obligatorio';
        } else if (field.type === 'email' && value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                isValid = false;
                errorMessage = 'Email inválido';
            }
        } else if (field.type === 'tel' && value) {
            const phoneRegex = /^[\+]?[0-9\s\-\(\)]+$/;
            if (!phoneRegex.test(value) || value.length < 7) {
                isValid = false;
                errorMessage = 'Teléfono inválido';
            }
        } else if (field.type === 'number' && value) {
            const budgetValidation = validateBudget(value);
            if (!budgetValidation.valid) {
                isValid = false;
                errorMessage = budgetValidation.message;
            }
        } else if (field.id === 'plazo' && value) {
            const deadlineValidation = validateDeadline(value);
            if (!deadlineValidation.valid) {
                isValid = false;
                errorMessage = deadlineValidation.message;
            }
        } else if (field.id === 'descripcion' && value && value.length < 10) {
            isValid = false;
            errorMessage = 'Muy corta (min 10)';
        } else if (field.id === 'nombre' && value && value.length < 2) {
            isValid = false;
            errorMessage = 'Muy corto (min 2)';
        }

        // SOLO MOSTRAR TOOLTIP SI HAY ERROR
        if (!isValid) {
            fieldContainer.classList.add('error');
            showFieldError(fieldContainer, errorMessage);
        }

        return isValid;
    }

    // Mostrar error flotante en campo - NUEVA FUNCIÓN
    function showFieldError(fieldContainer, message) {
        const errorElement = document.createElement('span');
        errorElement.className = 'field-error';
        errorElement.textContent = message;
        fieldContainer.appendChild(errorElement);

        // Auto-ocultar después de 3 segundos
        setTimeout(() => {
            if (errorElement.parentNode) {
                errorElement.style.opacity = '0';
                errorElement.style.transform = 'translateY(-10px) scale(0.8)';
                setTimeout(() => {
                    if (errorElement.parentNode) {
                        errorElement.remove();
                        fieldContainer.classList.remove('error');
                    }
                }, 300);
            }
        }, 3000);
    }

    // Prevenir envío múltiple
    let isSubmitting = false;

    // Guardar borrador en localStorage
    function saveDraft() {
        const formData = new FormData(form);
        const draft = {};
        for (let [key, value] of formData.entries()) {
            draft[key] = value;
        }
        localStorage.setItem('projectDraft', JSON.stringify(draft));
    }

    // Cargar borrador desde localStorage
    function loadDraft() {
        const draft = localStorage.getItem('projectDraft');
        if (draft) {
            const data = JSON.parse(draft);
            Object.keys(data).forEach(key => {
                const field = form.querySelector([name="${key}"]);
                if (field) {
                    if (field.type === 'checkbox') {
                        field.checked = true;
                    } else {
                        field.value = data[key];
                    }
                }
            });
        }
    }

    // Autoguardado cada 30 segundos
    setInterval(() => {
        const hasContent = Array.from(inputs).some(input => input.value.trim() !== '');
        if (hasContent) {
            saveDraft();
        }
    }, 30000);

    // Manejo del envío del formulario
    form.addEventListener('submit', function(e) {
        e.preventDefault();

        if (isSubmitting) return;

        // 🔹 Validación reCAPTCHA real (modo demo)
        const recaptchaResponse = grecaptcha.getResponse();
        if (!recaptchaResponse) {
            alert("⚠️ Por favor confirma el reCAPTCHA antes de enviar.");
            return;
        }

        // Validar todos los campos
        let isFormValid = true;
        inputs.forEach(input => {
            if (!validateField(input)) {
                isFormValid = false;
            }
        });

        // Validar categorías
        const categorias = form.querySelectorAll('input[name="categoria"]:checked');
        if (categorias.length === 0) {
            isFormValid = false;
            const categoryField = document.querySelector('.category-field');
            categoryField.classList.add('error');
            showFieldError(categoryField, 'Selecciona una categoría');
        }

        if (isFormValid) {
            submitForm(recaptchaResponse);
        } else {
            const firstError = document.querySelector('.field.error, .category-field.error');
            if (firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    });

    // Enviar formulario (simulación)
    function submitForm(recaptchaResponse) {
        isSubmitting = true;
        const formData = new FormData(form);
        const data = {};

        for (let [key, value] of formData.entries()) {
            if (data[key]) {
                if (Array.isArray(data[key])) {
                    data[key].push(value);
                } else {
                    data[key] = [data[key], value];
                }
            } else {
                data[key] = value;
            }
        }

        data.timestamp = new Date().toISOString();

        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span style="opacity: 0.7">⏳ Enviando...</span>';
        submitBtn.disabled = true;

        setTimeout(() => {
            console.log('✅ Datos del proyecto:', data);
            console.log('✅ Token reCAPTCHA:', recaptchaResponse);

            alert("Formulario enviado (simulación). Revisa la consola para ver datos y token.");

            localStorage.removeItem('projectDraft');
            form.reset();

            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            isSubmitting = false;

            document.querySelectorAll('.field, .category-field').forEach(field => {
                field.classList.remove('error', 'success');
            });

            // Resetea el reCAPTCHA
            grecaptcha.reset();
        }, 2000);
    }

    // Prevenir pérdida de datos
    window.addEventListener('beforeunload', function(e) {
        const hasContent = Array.from(inputs).some(input => input.value.trim() !== '');
        if (hasContent && !isSubmitting) {
            saveDraft();
            const message = '¿Seguro que quieres salir? Los cambios se guardaron.';
            e.returnValue = message;
            return message;
        }
    });

    // Efectos interactivos
    function addInteractiveEffects() {
        inputs.forEach(input => {
            input.addEventListener('focus', function() {
                this.parentElement.classList.add('focused');
            });

            input.addEventListener('blur', function() {
                this.parentElement.classList.remove('focused');
            });
        });

        const textInputs = form.querySelectorAll('input[type="text"], textarea');
        textInputs.forEach(input => {
            let typingTimer;
            input.addEventListener('input', function() {
                clearTimeout(typingTimer);
                this.classList.add('typing');
                typingTimer = setTimeout(() => {
                    this.classList.remove('typing');
                }, 1000);
            });
        });
    }

    // Inicialización
    function init() {
        addInteractiveEffects();
        loadDraft();
    }

    init();
});

// Manejo de errores globales
window.addEventListener('error', function(e) {
    console.error('Error en la aplicación:', e.error);
});