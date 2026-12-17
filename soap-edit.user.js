// ==UserScript==
// @name         HIS RSCM - Edit SOAP
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  Menambahkan tombol "edit" di sebelah "lihat" dan membuka kunci form otomatis setelah pop-up OK diklik
// @match        http://hisfs.rscm.co.id/his/*
// @grant        none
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

(function () {
    'use strict';

    let pendingAutoUnlock = false;
    let unlockInterval = null;

    // 1. Fungsi utama untuk membuka kunci semua kolom & memunculkan tombol Simpan
    function forceUnlockForm() {
        const container = document.getElementById('dv_editor_all');
        if (!container) return false;

        // Buka kunci semua textarea, input, select
        container.querySelectorAll('textarea, input, select').forEach(el => {
            if (el.id !== 'btn_id_cetak' && el.id !== 'btn_id_batal') {
                el.removeAttribute('disabled');
                el.disabled = false;
                el.readOnly = false;
            }
        });

        // Pastikan tombol kontrol terpasang dan tombol Simpan terlihat
        setupEditorControls(true);
        return true;
    }

    // 2. Jalankan pembukaan kunci berulang selama beberapa detik (menunggu loading AJAX selesai)
    function startUnlockWatcher() {
        if (unlockInterval) clearInterval(unlockInterval);
        let attempts = 0;
        unlockInterval = setInterval(() => {
            attempts++;
            const unlocked = forceUnlockForm();
            // Terus pastikan tidak terkunci ulang selama 4 detik (20 x 200ms)
            if (attempts >= 20) {
                clearInterval(unlockInterval);
                unlockInterval = null;
                pendingAutoUnlock = false;
            }
        }, 200);
    }

    // 3. Sisipkan tombol "edit" di sebelah "lihat" pada dropdown titik tiga
    function injectEditMenuItems() {
        document.querySelectorAll('.dropdown-content-dashbord').forEach(menu => {
            if (menu.querySelector('.tm-edit-link')) return;

            const viewLink = Array.from(menu.querySelectorAll('a')).find(a =>
                (a.getAttribute('onclick') || '').includes('gotoMenutoForm')
            );
            if (!viewLink) return;

            const editLink = document.createElement('a');
            editLink.className = 'tm-edit-link';
            editLink.style.cssText = 'font-size:8.5pt; font-style:italic; font-family:Courier; text-align:center; color:#d9534f; font-weight:bold; cursor:pointer;';
            editLink.innerHTML = '<i class="fa fa-pencil-square-o" aria-hidden="true"></i> edit';

            editLink.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                pendingAutoUnlock = true;

                const onclickCode = viewLink.getAttribute('onclick');
                if (onclickCode) {
                    new Function(onclickCode).call(viewLink);
                }
                startUnlockWatcher();
            });

            viewLink.insertAdjacentElement('afterend', editLink);
        });
    }

    // 4. Pasang & perbarui tombol Buka Kunci dan Simpan di bawah form
    function setupEditorControls(isUnlocked = false) {
        const container = document.getElementById('dv_editor_all');
        if (!container) return;

        const cetakBtn = document.getElementById('btn_id_cetak');
        if (!cetakBtn || !cetakBtn.parentElement) return;

        // Hapus tombol lama buatan skrip sebelumnya agar tidak bentrok
        ['tm-btn-unlock', 'tm-btn-save'].forEach(id => {
            const old = document.getElementById(id);
            if (old) old.remove();
        });

        // Deteksi panelId & orderId dari div editor (misal: dv_editor_1405_195543206)
        const editorDiv = container.querySelector('[id^="dv_editor_"][id*="_"]:not(#dv_editor_all)');
        let panelId = '';
        let orderId = '';
        if (editorDiv) {
            const parts = editorDiv.id.split('_');
            if (parts.length >= 4) {
                panelId = parts[2];
                orderId = parts[3];
            }
        }

        let unlockBtn = document.getElementById('tm-custom-unlock-btn');
        if (!unlockBtn) {
            unlockBtn = document.createElement('input');
            unlockBtn.type = 'button';
            unlockBtn.id = 'tm-custom-unlock-btn';
            unlockBtn.value = '🔓 Buka Kunci Edit';
            unlockBtn.style.cssText = 'background-color:#f0ad4e; color:#fff; border:1px solid #eea236; padding:4px 10px; margin-right:6px; border-radius:4px; cursor:pointer; font-weight:bold;';
            cetakBtn.parentElement.prepend(unlockBtn);
        }

        let saveBtn = document.getElementById('tm-custom-save-btn');
        if (!saveBtn) {
            saveBtn = document.createElement('input');
            saveBtn.type = 'button';
            saveBtn.id = 'tm-custom-save-btn';
            saveBtn.value = '💾 Simpan SOAP';
            saveBtn.style.cssText = 'background-color:#28a745; color:#fff; border:1px solid #218838; padding:4px 12px; margin-right:6px; border-radius:4px; cursor:pointer; font-weight:bold; display:none;';
            cetakBtn.parentElement.prepend(saveBtn);
        }

        // Pastikan kedua tombol selalu aktif (tidak ikut ter-disable)
        unlockBtn.removeAttribute('disabled');
        unlockBtn.disabled = false;
        saveBtn.removeAttribute('disabled');
        saveBtn.disabled = false;

        // Pasang ulang event klik setiap kali agar tidak hilang saat DOM diperbarui
        unlockBtn.onclick = (e) => {
            e.preventDefault();
            forceUnlockForm();
        };

        saveBtn.onclick = (e) => {
            e.preventDefault();
            if (typeof window.saveDataPanelV2 === 'function' && panelId && orderId) {
                window.saveDataPanelV2(panelId, orderId);
            } else {
                alert('Gagal menyimpan: ID form (' + panelId + '/' + orderId + ') atau fungsi simpan tidak ditemukan.');
            }
        };

        if (isUnlocked) {
            unlockBtn.style.display = 'none';
            saveBtn.style.display = 'inline-block';
        }
    }

    // 5. Deteksi saat tombol "OK" pada pop-up SweetAlert diklik
    document.addEventListener('click', (e) => {
        if (e.target && e.target.classList.contains('swal2-confirm') && pendingAutoUnlock) {
            startUnlockWatcher();
        }
    }, true);

    // 6. Pantau perubahan halaman secara terus-menerus
    const observer = new MutationObserver(() => {
        injectEditMenuItems();
        setupEditorControls(false);
    });

    observer.observe(document.body, { childList: true, subtree: true });

    injectEditMenuItems();
    setupEditorControls(false);
})();
