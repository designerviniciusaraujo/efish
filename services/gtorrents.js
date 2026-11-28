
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
