
import { db } from "../firebase/config.js";

import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export async function carregarTorrents() {

    const latest = document.getElementById("latestTorrents");
    const good = document.getElementById("goodTorrents");
    const busca = document.getElementById("searchTorrents");

    if (!latest && !good && !busca) return;

    try {
        const snapshot = await getDocs(collection(db, "torrents"));

        const torrents = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        const isGold = t =>
            t.gold === true ||
            t.gold === "true" ||
            t.gold === "on";

        const renderizar = (tbody, dados) => {
            if (!tbody) return;

            tbody.innerHTML = dados.map(t => `
                <tr class="border-b border-white/5 hover:bg-white/[0.04]">

                    <td class="px-5 py-4">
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
                                ${escapeHTML(t.name || t.nome || t.fileName || t.arquivo || "—")}
                            </span>
                        </div>
                    </td>

                    <td class="text-center">
                        ${escapeHTML(t.category || t.tipo || "—")}
                    </td>

                    <td class="text-center">
                        ${escapeHTML(t.downloads ?? "—")}
                    </td>

                    <td class="text-center text-green-400">
                        ${escapeHTML(t.seeders ?? "—")}
                    </td>

                    <td class="text-center text-orange-400">
                        ${escapeHTML(t.leechers ?? "—")}
                    </td>

                    <td class="text-center">
                        ${escapeHTML(t.completed ?? t.comentarios ?? "—")}
                    </td>

                    <td class="text-center">
                        ${escapeHTML(t.tamanho || t.size || "—")}
                    </td>

                    <td class="text-center">
                        ${escapeHTML(t.teams || t.grupo || "—")}
                    </td>

                    <td class="text-center">
                        ${escapeHTML(t.uploader || "—")}
                    </td>

                </tr>
            `).join("") || `
                <tr>
                    <td colspan="9" class="text-center py-8 text-zinc-500">
                        Nenhum torrent encontrado.
                    </td>
                </tr>
            `;
        };

        function escapeHTML(value) {
            return String(value ?? "").replace(/[&<>"']/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[char]);
        }

        const atualizar = dados => {
            renderizar(latest, dados);

            const goldTorrents = dados.filter(isGold);
            renderizar(good, goldTorrents);

            const count = document.getElementById("torrentCount");
            const goldCount = document.getElementById("goodTorrentCount");

            if (count) count.textContent = dados.length;
            if (goldCount) goldCount.textContent = goldTorrents.length;
        };

        atualizar(torrents);

        if (busca) {
            busca.oninput = () => {
                const termo = busca.value.trim().toLowerCase();

                const filtrados = torrents.filter(t =>
                    [
                        t.name,
                        t.nome,
                        t.fileName,
                        t.arquivo,
                        t.category,
                        t.tipo,
                        t.teams,
                        t.grupo,
                        t.uploader
                    ].some(valor =>
                        String(valor || "").toLowerCase().includes(termo)
                    )
                );

                atualizar(filtrados);
            };
        }

        console.log("GTorrents carregados:", torrents);

        return torrents;

    } catch (error) {
        console.error("Erro ao carregar torrents:", error);
        return [];
    }
}


/* =====================================
   BUSCA INDEPENDENTE DO HEADER
===================================== */

async function inicializarBuscaHeader() {

    const input = document.getElementById("searchTorrentsHeader");
    const results = document.getElementById("searchTorrentsResults");

    // Só funciona se o campo estiver disponível
    if (!input || !results) return;

    if (input.dataset.initialized) return;
    input.dataset.initialized = "true";

    let torrents = [];

    try {
        const snapshot = await getDocs(collection(db, "torrents"));

        torrents = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

    } catch (error) {
        console.error("Erro na busca:", error);
        return;
    }

    function pesquisar(termo) {

        const texto = termo.trim().toLowerCase();

        if (texto.length < 2) {
            results.innerHTML = "";
            results.classList.add("hidden");
            return;
        }

        const encontrados = torrents.filter(torrent => {

            const nome = String(
                torrent.name || torrent.nome || ""
            ).toLowerCase();

            return nome.includes(texto) &&
                torrent.status !== "rejected";

        }).slice(0, 8);

        if (!encontrados.length) {
            results.innerHTML = `
                <div class="p-4 text-sm text-zinc-500">
                    Nenhum torrent encontrado.
                </div>
            `;
        } else {
            results.innerHTML = encontrados.map(torrent => {

                const nome = escapar(
                    torrent.name || torrent.nome || "Sem título"
                );

                const gold = [
                    true, 1, "1", "true"
                ].includes(torrent.gold);

                return `
                    <button
                        type="button"
                        data-torrent-id="${escapar(torrent.id)}"
                        class="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 border-b border-white/5"
                    >
                        <i data-lucide="film" class="w-4 h-4 text-zinc-500 shrink-0"></i>

                        <span class="flex-1 min-w-0">
                            <span class="block text-sm text-zinc-200 truncate">
                                ${nome}
                            </span>
                            <span class="text-xs text-zinc-500">
                                ${escapar(torrent.category || torrent.tipo || "Torrent")}
                            </span>
                        </span>

                        ${gold ? '<img src="assets/images/free.gif" class="w-8" alt="Gold">' : ""}
                    </button>
                `;
            }).join("");
        }

        results.classList.remove("hidden");
        window.lucide?.createIcons();
    }

    input.addEventListener("input", () => {
        pesquisar(input.value);
    });

    function abrirTorrent(id) {

        if (!id) return;

        localStorage.setItem("omdaTorrentSelecionado", id);

        results.classList.add("hidden");
        input.value = "";

        if (typeof window.loadPage === "function") {
            window.loadPage("detalhe");
        }
    }

    results.addEventListener("click", event => {
        const item = event.target.closest("[data-torrent-id]");

        if (item) {
            abrirTorrent(item.dataset.torrentId);
        }
    });

    input.addEventListener("keydown", event => {

        if (event.key === "Escape") {
            results.classList.add("hidden");
        }

        if (event.key === "Enter") {
            const primeiro = results.querySelector("[data-torrent-id]");

            if (primeiro) {
                abrirTorrent(primeiro.dataset.torrentId);
            }
        }
    });

    document.addEventListener("click", event => {
        if (!document.getElementById("torrentSearch")?.contains(event.target)) {
            results.classList.add("hidden");
        }
    });
}

// Inicialização independente
inicializarBuscaHeader();

