let listening = false;

// [add] 씬북+ into: 곧 열 창, box: 닫힌 창에서 꺼낸 알림 상자. (창과 알림을 따로 옮기면 화면 전체 스타일을 두 번 계산해 폰에서 창이 늦게 열리고 닫혔음)
export function placeNotices(into = null, box = null) {
    const toast = globalThis.toastr;
    if (!toast?.getContainer) return;
    if (!listening) {
        // Move native toasts before a closing dialog is removed with its children.
        document.addEventListener('close', event => { if (!event.target?.matches?.('.ap2-dialog')) placeNotices(); }, true); /* [add] 씬북+ 씬북 창은 스스로 옮김 (ui.mjs modal) */
        listening = true;
    }
    const container = box ?? toast.getContainer(undefined, true)?.[0];
    if (!container) return;
    const parent = into ?? Array.from(document.querySelectorAll('dialog[open]:not([closing])')).at(-1) ?? document.body;
    if (container.parentElement !== parent) parent.append(container);
}

// [add] 씬북+ 이 창 안에 있는 알림 상자
export function noticesIn(dialog) {
    const box = globalThis.toastr?.getContainer?.()?.[0];
    return box && dialog.contains(box) ? box : null;
}

export function notify(message, { kind = 'info', persistent = false } = {}) {
    const toast = globalThis.toastr;
    if (toast?.[kind]) {
        placeNotices();
        const node = toast[kind](String(message), '씬북+', { // [add] 이름
            escapeHtml: true, closeButton: true, progressBar: false,
            timeOut: persistent ? 0 : kind === 'error' ? 15000 : 5000,
            extendedTimeOut: persistent ? 0 : 1500, preventDuplicates: false,
        });
        if (node) return {
            close: () => node.remove(),
            update: value => node.find('.toast-message').text(value),
        };
    }
    // SillyTavern provides toastr. Do not substitute a differently styled overlay.
    console.warn('[씬북]', String(message));
    return { close() {}, update: value => console.warn('[씬북]', String(value)) };
}

export function notice(message, error = false) { return notify(message, { kind: error ? 'error' : 'info' }); }
export function progressNotice(message) { return notify(message, { persistent: true }); }
