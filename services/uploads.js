
import { db } from "../firebase/config.js";

import {
    collection,
    addDoc,
    query,
    orderBy,
    limit,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ESTADO
let unsubscribe = null;
let torrents = [];

// AUXILIARES
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatSize(bytes) {
    const size = Number(bytes);

    if (!Number.isFinite(size) || size <= 0) return "—";

    const units = ["B", "KB", "MB", "GB", "TB"];
    const index = Math.min(
        Math.floor(Math.log(size) / Math.log(1024)),
        units.length - 1
    );

    return `${(size / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function isGold(torrent) {
    return torrent.gold === true ||
           torrent.gold === "true" ||
           torrent.gold === "1" ||
           torrent.gold === "on";
}

// FEEDBACK
function mostrarFeedback(mensagem, sucesso = true) {
    const feedback = document.getElementById("uploadFeedback");

    if (!feedback) {
        alert(mensagem);
        return;
    }

    feedback.textContent = mensagem;
    feedback.classList.remove("hidden");

    feedback.style.borderColor = sucesso
        ? "rgba(34,197,94,.4)"
        : "rgba(239,68,68,.4)";

    feedback.style.color = sucesso
        ? "#4ade80"
        : "#f87171";
}

// NOME DO ARQUIVO
function inicializarArquivo() {
    const input = document.getElementById("torrentFile");
    const nome = document.getElementById("torrentFileName");

    if (!input || !nome || input.dataset.initialized) return;

    input.dataset.initialized = "true";

    input.addEventListener("change", () => {
        const file = input.files?.[0];

        if (!file) {
            nome.textContent = "Nenhum arquivo selecionado";
            return;
        }

        if (!file.name.toLowerCase().endsWith(".torrent")) {
            input.value = "";
            nome.textContent = "Nenhum arquivo selecionado";

            mostrarFeedback(
                "Selecione um arquivo com extensão .torrent.",
                false
            );

            return;
        }

        nome.textContent = `${file.name} (${formatSize(file.size)})`;
    });
}

// CADASTRO
function inicializarFormulario() {
    const form = document.getElementById("torrentUploadForm");

    if (!form || form.dataset.initialized) return;

    form.dataset.initialized = "true";

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const button = document.getElementById("submitTorrent");
        const fileInput = document.getElementById("torrentFile");

        if (button?.disabled) return;

        try {
            const file = fileInput?.files?.[0] || null;

            // ARQUIVO OPCIONAL
            if (file && !file.name.toLowerCase().endsWith(".torrent")) {
                throw new Error("O arquivo precisa ter a extensão .torrent.");
            }

            const formData = new FormData(form);

            const name = String(formData.get("name") || "").trim();
            const category = String(formData.get("category") || "").trim();

            if (!name || !category) {
                throw new Error("Preencha o nome e a categoria.");
            }

            if (button) {
                button.disabled = true;
                button.textContent = "Cadastrando...";
            }

            // SOMENTE METADADOS
            // Nenhum arquivo é enviado fisicamente.
            const torrentData = {
                name,
                category,

                externalLink: String(
                    formData.get("externalLink") || ""
                ).trim(),

                teams: String(
                    formData.get("teams") || ""
                ).trim(),

                tags: String(
                    formData.get("tags") || ""
                ).trim(),

                description: String(
                    formData.get("description") || ""
                ).trim(),

                gold: form.querySelector('[name="gold"]')?.checked === true,

                restricted: form.querySelector('[name="restricted"]')?.checked === true,

                fileName: file?.name || "",
                size: file?.size || 0,

                downloads: 0,
                seeders: 0,
                leechers: 0,
                completed: 0,

                status: "pending",

                createdAt: serverTimestamp()
            };

            await addDoc(
                collection(db, "torrents"),
                torrentData
            );

            form.reset();

            const fileName = document.getElementById("torrentFileName");

            if (fileName) {
                fileName.textContent = "Nenhum arquivo selecionado";
            }

            mostrarFeedback(
                "Torrent cadastrado com sucesso! Aguardando análise.",
                true
            );

        } catch (error) {
            console.error("Erro ao cadastrar torrent:", error);

            mostrarFeedback(
                error.message || "Não foi possível cadastrar o torrent.",
                false
            );

        } finally {
            if (button) {
                button.disabled = false;
                button.innerHTML = `
                    <i data-lucide="upload-cloud" class="w-4 h-4"></i>
                    Enviar torrent
                `;

                if (window.lucide) {
                    window.lucide.createIcons();
                }
            }
        }
    });
}

// LISTAGEM AUXILIAR
function renderizar(tbody, dados) {
    if (!tbody) return;

    tbody.innerHTML = dados.length
        ? dados.map(t => `
            <tr class="border-b border-white/5 hover:bg-white/[0.04] transition">
                <td class="px-5 py-4 text-left">
                    <div class="flex items-center gap-2">
                        ${isGold(t) ? `
                            <img
                                src="assets/images/free.gif"
                                alt=""
                                title="Gold"
                                class="inline-block shrink-0"
                            >
                        ` : ""}

                        <span class="text-white font-medium">
                            ${escapeHTML(t.name || t.fileName || "—")}
                        </span>
                    </div>
                </td>

                <td class="px-4 py-4 text-center text-sm text-zinc-400">
                    ${escapeHTML(t.category || "—")}
                </td>

                <td class="px-4 py-4 text-center text-zinc-400">
                    ${escapeHTML(t.downloads ?? "—")}
                </td>

                <td class="px-4 py-4 text-center text-green-400">
                    ${escapeHTML(t.seeders ?? "—")}
                </td>

                <td class="px-4 py-4 text-center text-orange-400">
                    ${escapeHTML(t.leechers ?? "—")}
                </td>

                <td class="px-4 py-4 text-center text-zinc-400">
                    ${escapeHTML(t.completed ?? "—")}
                </td>

                <td class="px-4 py-4 text-center text-zinc-400">
                    ${formatSize(t.size)}
                </td>

                <td class="px-4 py-4 text-center text-zinc-400">
                    ${escapeHTML(t.teams || "—")}
                </td>
            </tr>
        `).join("")
        : `
            <tr>
                <td colspan="8" class="text-center py-8 text-zinc-500">
                    Nenhum torrent encontrado.
                </td>
            </tr>
        `;
}

// ATUALIZAR TABELAS
function atualizarTabelas() {
    const latest = document.getElementById("latestTorrents");
    const good = document.getElementById("goodTorrents");

    const count = document.getElementById("torrentCount");
    const goldCount = document.getElementById("goodTorrentCount");

    const search = document.getElementById("searchTorrents");
    const termo = search?.value?.trim().toLowerCase() || "";

    const filtrados = torrents.filter(t =>
        [
            t.name,
            t.fileName,
            t.category,
            t.teams,
            t.uploader
        ].some(value =>
            String(value || "").toLowerCase().includes(termo)
        )
    );

    const gold = filtrados.filter(isGold);

    renderizar(latest, filtrados);
    renderizar(good, gold);

    if (count) count.textContent = filtrados.length;
    if (goldCount) goldCount.textContent = gold.length;
}

// CARREGAR LISTA
function carregarLista() {
    const latest = document.getElementById("latestTorrents");
    const good = document.getElementById("goodTorrents");

    if (!latest && !good) return;

    if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
    }

    const q = query(
        collection(db, "torrents"),
        orderBy("createdAt", "desc"),
        limit(100)
    );

    unsubscribe = onSnapshot(
        q,
        snapshot => {
            torrents = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            atualizarTabelas();
        },
        error => {
            console.error("Erro ao carregar torrents:", error);
        }
    );
}

// INICIALIZAÇÃO
export function inicializarUploads() {
    inicializarArquivo();
    inicializarFormulario();

    const search = document.getElementById("searchTorrents");

    if (search && !search.dataset.initialized) {
        search.dataset.initialized = "true";
        search.addEventListener("input", atualizarTabelas);
    }

    const refresh = document.getElementById("refreshTorrents");

    if (refresh && !refresh.dataset.initialized) {
        refresh.dataset.initialized = "true";
        refresh.addEventListener("click", carregarLista);
    }

    carregarLista();
}
