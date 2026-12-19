// Local File Tools - Client-side only
document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.tab');
    const sections = document.querySelectorAll('.tool-section');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.tab).classList.add('active');
        });
    });
    document.querySelectorAll('.drop-zone').forEach(setupDropZone);
    document.querySelectorAll('input.quality').forEach(input => {
        const span = input.parentElement.querySelector('.quality-val');
        input.addEventListener('input', () => { if (span) span.textContent = input.value; });
    });
    document.querySelector('#compress-image .process-btn').addEventListener('click', compressImage);
    document.querySelector('#pdf-to-jpg .process-btn').addEventListener('click', pdfToJpg);
    document.querySelector('#image-to-pdf .process-btn').addEventListener('click', imageToPdf);
    document.querySelector('#merge-pdf .process-btn').addEventListener('click', mergePdfs);
    document.querySelector('#compress-pdf .process-btn').addEventListener('click', compressPdf);
});

function setupDropZone(zone) {
    const input = zone.querySelector('input[type="file"]');
    const info = zone.parentElement.querySelector('.file-info');
    zone.addEventListener('click', () => input.click());
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => {
        e.preventDefault(); zone.classList.remove('dragover');
        if (e.dataTransfer.files.length) { input.files = e.dataTransfer.files; showFileInfo(input, info); }
    });
    input.addEventListener('change', () => showFileInfo(input, info));
}

function showFileInfo(input, infoEl) {
    if (!input.files.length) { infoEl.textContent = ''; return; }
    const files = Array.from(input.files);
    const total = files.reduce((sum, f) => sum + f.size, 0);
    infoEl.innerHTML = files.map(f => `<div>${escapeHtml(f.name)} — ${formatSize(f.size)}</div>`).join('') + `<div><strong>Total: ${formatSize(total)}</strong></div>`;
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function escapeHtml(str) {
    return str.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function setProgress(section, text) { section.querySelector('.progress').textContent = text || ''; }
function setResult(section, html) { section.querySelector('.result').innerHTML = html; }
function getSection(id) { return document.getElementById(id); }

async function compressImage() {
    const section = getSection('compress-image');
    const input = section.querySelector('input[type="file"]');
    const file = input.files[0];
    if (!file) return alert('Pilih gambar dulu');
    const maxSizeMB = parseFloat(section.querySelector('.max-size').value) || 0.5;
    const quality = parseFloat(section.querySelector('.quality').value) || 0.8;
    const maxDim = parseInt(section.querySelector('.max-dim').value) || 1920;
    const btn = section.querySelector('.process-btn');
    btn.disabled = true;
    setProgress(section, 'Mengkompres gambar...');
    setResult(section, '');
    try {
        const options = { maxSizeMB, maxWidthOrHeight: maxDim, useWebWorker: true, initialQuality: quality, fileType: file.type.includes('png') ? 'image/png' : 'image/jpeg' };
        const compressed = await imageCompression(file, options);
        const url = URL.createObjectURL(compressed);
        const name = file.name.replace(/\.[^.]+$/, '') + '_compressed.jpg';
        setResult(section, `<a href="${url}" download="${name}">Unduh Hasil (${formatSize(compressed.size)})</a><div class="size-info">Asli: ${formatSize(file.size)} → Hasil: ${formatSize(compressed.size)} (${((1 - compressed.size / file.size) * 100).toFixed(1)}% lebih kecil)</div>`);
        setProgress(section, 'Selesai!');
    } catch (err) { console.error(err); setProgress(section, 'Error: ' + err.message); } finally { btn.disabled = false; }
}

async function pdfToJpg() {
    const section = getSection('pdf-to-jpg');
    const input = section.querySelector('input[type="file"]');
    const file = input.files[0];
    if (!file) return alert('Pilih file PDF dulu');
    const quality = parseFloat(section.querySelector('.quality').value) || 0.85;
    const scale = parseFloat(section.querySelector('.scale').value) || 1.5;
    const asZip = section.querySelector('.as-zip').checked;
    const btn = section.querySelector('.process-btn');
    btn.disabled = true;
    setProgress(section, 'Memuat PDF...');
    setResult(section, '');
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const zip = new JSZip();
        const baseName = file.name.replace(/\.pdf$/i, '');
        const blobs = [];
        for (let i = 1; i <= pdf.numPages; i++) {
            setProgress(section, `Mengonversi halaman ${i} dari ${pdf.numPages}...`);
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvasContext: ctx, viewport }).promise;
            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
            const pageName = `${baseName}_page_${i}.jpg`;
            blobs.push({ name: pageName, blob });
            if (asZip) zip.file(pageName, blob);
            canvas.width = canvas.height = 0;
        }
        if (asZip || pdf.numPages > 1) {
            setProgress(section, 'Membuat ZIP...');
            const zipBlob = await zip.generateAsync({ type: 'blob' });
            saveAs(zipBlob, `${baseName}_pages.zip`);
            setResult(section, `<div class="size-info">Berhasil mengonversi ${pdf.numPages} halaman. File ZIP diunduh.</div>`);
        } else if (blobs.length === 1) {
            const { name, blob } = blobs[0];
            const url = URL.createObjectURL(blob);
            setResult(section, `<a href="${url}" download="${name}">Unduh JPG (${formatSize(blob.size)})</a>`);
        }
        setProgress(section, 'Selesai!');
    } catch (err) { console.error(err); setProgress(section, 'Error: ' + err.message); } finally { btn.disabled = false; }
}

async function imageToPdf() {
    const section = getSection('image-to-pdf');
    const input = section.querySelector('input[type="file"]');
    const files = Array.from(input.files);
    if (!files.length) return alert('Pilih minimal satu gambar');
    const quality = parseFloat(section.querySelector('.quality').value) || 0.9;
    const compressFirst = section.querySelector('.compress-first').checked;
    const btn = section.querySelector('.process-btn');
    btn.disabled = true;
    setProgress(section, 'Memproses gambar...');
    setResult(section, '');
    try {
        const pdfDoc = await PDFLib.PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
            let file = files[i];
            setProgress(section, `Memproses gambar ${i + 1} dari ${files.length}...`);
            const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
            const isJpg = file.type === 'image/jpeg' || file.name.toLowerCase().endsWith('.jpg') || file.name.toLowerCase().endsWith('.jpeg');
            if (compressFirst || (!isPng && !isJpg)) {
                file = await imageCompression(file, { maxSizeMB: compressFirst ? 2 : 10, maxWidthOrHeight: 2500, useWebWorker: true, initialQuality: quality, fileType: 'image/jpeg' });
            }
            const bytes = await file.arrayBuffer();
            let img;
            if (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')) {
                img = await pdfDoc.embedPng(bytes);
            } else {
                img = await pdfDoc.embedJpg(bytes);
            }
            const page = pdfDoc.addPage([img.width, img.height]);
            page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
        const pdfBytes = await pdfDoc.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        setResult(section, `<a href="${url}" download="images_to_pdf.pdf">Unduh PDF (${formatSize(blob.size)})</a><div class="size-info">${files.length} gambar digabung menjadi PDF</div>`);
        setProgress(section, 'Selesai!');
    } catch (err) { console.error(err); setProgress(section, 'Error: ' + err.message); } finally { btn.disabled = false; }
}

// ==================== Merge PDF ====================
let mergeFiles = [];

function renderMergeList() {
    const list = document.getElementById('merge-file-list');
    if (!list) return;
    list.innerHTML = '';
    mergeFiles.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = 'file-item';
        item.draggable = true;
        item.dataset.index = index;
        item.innerHTML = `
            <div>
                <span class="name">${escapeHtml(file.name)}</span>
                <span class="size">${formatSize(file.size)}</span>
            </div>
            <span class="remove" title="Hapus">✕</span>
        `;
        item.querySelector('.remove').addEventListener('click', (e) => {
            e.stopPropagation();
            mergeFiles.splice(index, 1);
            renderMergeList();
        });

        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', index);
            item.classList.add('dragging');
        });
        item.addEventListener('dragend', () => item.classList.remove('dragging'));
        item.addEventListener('dragover', (e) => e.preventDefault());
        item.addEventListener('drop', (e) => {
            e.preventDefault();
            const from = parseInt(e.dataTransfer.getData('text/plain'));
            const to = parseInt(item.dataset.index);
            if (from !== to) {
                const [moved] = mergeFiles.splice(from, 1);
                mergeFiles.splice(to, 0, moved);
                renderMergeList();
            }
        });

        list.appendChild(item);
    });
}

const originalSetupDropZone = setupDropZone;
setupDropZone = function(zone) {
    originalSetupDropZone(zone);
    const section = zone.closest('.tool-section');
    if (section && section.id === 'merge-pdf') {
        const input = zone.querySelector('input[type="file"]');
        input.addEventListener('change', () => {
            mergeFiles = Array.from(input.files);
            renderMergeList();
        });
        zone.addEventListener('drop', () => {
            setTimeout(() => {
                mergeFiles = Array.from(input.files);
                renderMergeList();
            }, 50);
        });
    }
};

async function mergePdfs() {
    const section = getSection('merge-pdf');
    if (mergeFiles.length < 2) return alert('Pilih minimal 2 file PDF dan atur urutannya');

    const btn = section.querySelector('.process-btn');
    btn.disabled = true;
    setProgress(section, 'Menggabungkan PDF...');
    setResult(section, '');

    try {
        const merged = await PDFLib.PDFDocument.create();

        for (let i = 0; i < mergeFiles.length; i++) {
            setProgress(section, `Memproses ${mergeFiles[i].name} (${i + 1}/${mergeFiles.length})...`);
            const bytes = await mergeFiles[i].arrayBuffer();
            const pdf = await PDFLib.PDFDocument.load(bytes);
            const pages = await merged.copyPages(pdf, pdf.getPageIndices());
            pages.forEach(page => merged.addPage(page));
        }

        const pdfBytes = await merged.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);

        setResult(section, `
            <a href="${url}" download="merged.pdf">Unduh PDF Gabungan (${formatSize(blob.size)})</a>
            <div class="size-info">${mergeFiles.length} file digabung sesuai urutan</div>
        `);
        setProgress(section, 'Selesai!');
    } catch (err) {
        console.error(err);
        setProgress(section, 'Error: ' + err.message);
    } finally {
        btn.disabled = false;
    }
}

async function compressPdf() {
    const section = getSection('compress-pdf');
    const input = section.querySelector('input[type="file"]');
    const file = input.files[0];
    if (!file) return alert('Pilih file PDF dulu');
    const targetMB = parseFloat(section.querySelector('.max-size').value) || 1;
    const targetBytes = targetMB * 1024 * 1024;
    let quality = parseFloat(section.querySelector('.quality').value) || 0.7;
    const scale = parseFloat(section.querySelector('.scale').value) || 1.2;
    const btn = section.querySelector('.process-btn');
    btn.disabled = true;
    setProgress(section, 'Memulai kompresi...');
    setResult(section, '');
    try {
        const arrayBuffer = await file.arrayBuffer();
        const srcPdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const numPages = srcPdf.numPages;
        let bestBlob = null;
        let bestSize = Infinity;
        let attempts = 0;
        const minQuality = 0.3;
        while (attempts < 6 && quality >= minQuality) {
            attempts++;
            setProgress(section, `Percobaan ${attempts}: kualitas ${quality.toFixed(2)}, skala ${scale}...`);
            const pdfDoc = await PDFLib.PDFDocument.create();
            for (let i = 1; i <= numPages; i++) {
                setProgress(section, `Halaman ${i}/${numPages} (kualitas ${quality.toFixed(2)})`);
                const page = await srcPdf.getPage(i);
                const viewport = page.getViewport({ scale });
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);
                await page.render({ canvasContext: ctx, viewport }).promise;
                const jpgBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
                const jpgBytes = await jpgBlob.arrayBuffer();
                const img = await pdfDoc.embedJpg(jpgBytes);
                const origViewport = page.getViewport({ scale: 1 });
                const pdfPage = pdfDoc.addPage([origViewport.width, origViewport.height]);
                pdfPage.drawImage(img, { x: 0, y: 0, width: origViewport.width, height: origViewport.height });
                canvas.width = canvas.height = 0;
            }
            const pdfBytes = await pdfDoc.save();
            const blob = new Blob([pdfBytes], { type: 'application/pdf' });
            if (blob.size < bestSize) { bestSize = blob.size; bestBlob = blob; }
            if (blob.size <= targetBytes) break;
            quality = Math.max(minQuality, quality - 0.1);
        }
        if (!bestBlob) throw new Error('Gagal membuat PDF');
        const url = URL.createObjectURL(bestBlob);
        const reduction = ((1 - bestBlob.size / file.size) * 100).toFixed(1);
        setResult(section, `<a href="${url}" download="${file.name.replace(/\.pdf$/i, '')}_compressed.pdf">Unduh PDF Kompres (${formatSize(bestBlob.size)})</a><div class="size-info">Asli: ${formatSize(file.size)} → Hasil: ${formatSize(bestBlob.size)} (${reduction}% lebih kecil)<br>Kualitas akhir: ~${quality.toFixed(2)}</div>`);
        setProgress(section, 'Selesai!');
    } catch (err) { console.error(err); setProgress(section, 'Error: ' + err.message); } finally { btn.disabled = false; }
}
