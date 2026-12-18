// ==UserScript==
// @name         RSCM - Bypass JS
// @match        http://hisfs.rscm.co.id/*
// @run-at       document-start
// @author       Gilbert Lazarus
// @copyright    2026 Gilbert Lazarus
// @grant        unsafeWindow
// ==/UserScript==

/*
 * Copyright © 2026 Gilbert Lazarus. All rights reserved.
 *
 * Recipients may install and use this script as provided.
 * Modification, redistribution, and republication require prior
 * written permission, except where applicable law permits them.
 *
 * Retain this notice and credit Gilbert Lazarus as the original author.
 * Do not represent this script or a modified version as your own original work.
 *
 * Permission requests: drgilbertlazarus@gmail.com
 */

Object.defineProperty(unsafeWindow, 'initBlurOnIdle', {
value: function() { console.log('initBlurOnIdle blocked'); },
writable: false,
configurable: false
});

(function() {
'use strict';

// Allow native Copy in #dv_tindakan before its jQuery handler can cancel it.
const tindakanRegion = (node) =>
    (node?.nodeType === 1 ? node : node?.parentElement)?.closest('#dv_tindakan');

window.addEventListener('copy', (event) => {
    if (tindakanRegion(event.target)) {
        event.stopImmediatePropagation();
        return;
    }

    // Some copy actions target the page rather than the selected text.
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const region = tindakanRegion(selection.anchorNode);
    if (region && region === tindakanRegion(selection.focusNode)) {
        event.stopImmediatePropagation();
    }
}, true);

// Let the browser cut selected text in editable Tindakan fields.
window.addEventListener('cut', (event) => {
    const target = event.target;
    if (target?.nodeType !== 1 || !tindakanRegion(target)) return;

    if (target.matches('textarea, input')) {
        if (!target.matches(':disabled') && !target.readOnly &&
            target.type !== 'password' && target.selectionStart < target.selectionEnd) {
            event.stopImmediatePropagation();
        }
        return;
    }

    if (target.isContentEditable) {
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed &&
            target.contains(selection.anchorNode) && target.contains(selection.focusNode)) {
            event.stopImmediatePropagation();
        }
    }
}, true);

// Intercept paste and insertFromPaste input inside the editor.
const allowPaste = (e) => {
    if (e.target && e.target.closest('#dv_editor_all')) {
        if (e.type === 'paste' || e.inputType === 'insertFromPaste') {
            e.stopImmediatePropagation();
        }
    }
};

document.addEventListener('paste', allowPaste, true);
document.addEventListener('input', allowPaste, true);

// Strip inline attributes from editor fields when forms are inserted.
const cleanAttributes = (root) => {
    const fields = root.querySelectorAll('input[type="text"], textarea');
    fields.forEach((el) => {
        el.removeAttribute('onpaste');
        el.removeAttribute('ondragstart');
        el.removeAttribute('ondrop');
        el.removeAttribute('onselectstart');
        el.onpaste = null;
    });
};

const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.target.closest('#dv_editor_all')) {
            mutation.target.removeAttribute('onpaste');
            mutation.target.onpaste = null;
            continue;
        }

        for (const node of mutation.addedNodes) {
            if (node.nodeType === 1) {
                if (node.id === 'dv_editor_all' || node.closest('#dv_editor_all')) {
                    cleanAttributes(document.getElementById('dv_editor_all') || node);
                } else if (node.querySelector && node.querySelector('#dv_editor_all')) {
                    cleanAttributes(node.querySelector('#dv_editor_all'));
                }
            }
        }
    }
});

const startObserver = () => {
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['onpaste', 'ondragstart', 'ondrop', 'onselectstart']
    });
};

if (document.body) {
    startObserver();
} else {
    window.addEventListener('DOMContentLoaded', startObserver);
}

})();