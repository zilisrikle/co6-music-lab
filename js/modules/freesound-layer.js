/* ==========================================================================
   CO.6 // Ambient Texture & Freesound.org Public Sample Layer
   Zero-key procedural atmospheres (Rain / Ocean / Club Air) +
   Freesound API v2 live search & loop layering (600,000+ real CC samples!)
   ========================================================================== */

(function (global) {
  const SIXEYES = (global.SIXEYES = global.SIXEYES || {});

  const TOKEN_KEY = "co6_freesound_api_token_v1";
  let previewAudio = null;
  let activeLoopId = null;

  function getSavedToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  }

  function saveToken(val) {
    try { localStorage.setItem(TOKEN_KEY, (val || "").trim()); } catch {}
  }

  function init() {
    const texBtns = document.querySelectorAll("[data-amb-tex]");
    const texVolSlider = document.getElementById("textureVolSlider");
    const texVolVal = document.getElementById("textureVolVal");
    const tokenInput = document.getElementById("freesoundToken");
    const queryInput = document.getElementById("freesoundQuery");
    const searchBtn = document.getElementById("freesoundSearchBtn");
    const resultsBox = document.getElementById("freesoundResults");
    const stopLoopBtn = document.getElementById("stopFreesoundLoopBtn");
    const activeLabel = document.getElementById("activeFreesoundLabel");

    if (tokenInput) {
      tokenInput.value = getSavedToken();
      tokenInput.addEventListener("change", () => saveToken(tokenInput.value));
    }

    // Built-in instant zero-key ambient textures
    texBtns.forEach((btn) => {
      btn.onclick = () => {
        const mode = btn.dataset.ambTex;
        const current = SIXEYES.Store.state.ambientTexture;
        const next = current === mode ? "none" : mode;
        SIXEYES.Audio.setAmbientTexture(next);
        texBtns.forEach((b) => b.classList.toggle("btn-cobalt", b.dataset.ambTex === next));
        const names = { none: "已关闭环境氛围层", rain: "🌧 已开启雨夜窗台氛围", ocean: "🌊 已开启海洋呼吸长波", club: "🌃 已开启深夜空气底噪" };
        SIXEYES.UI.toast(names[next] || "");
      };
    });

    if (texVolSlider) {
      texVolSlider.oninput = (e) => {
        SIXEYES.Store.state.textureVol = Number(e.target.value) / 100;
        if (texVolVal) texVolVal.textContent = `${e.target.value}%`;
        SIXEYES.Audio.updateFxParams();
      };
    }

    if (stopLoopBtn) {
      stopLoopBtn.onclick = () => {
        SIXEYES.Audio.stopFreesoundLoop();
        activeLoopId = null;
        if (activeLabel) activeLabel.textContent = "未叠加外部采样";
        stopLoopBtn.style.display = "none";
        SIXEYES.UI.toast("已停止 Freesound 采样循环");
      };
    }

    async function doSearch(overrideQuery) {
      const token = (tokenInput ? tokenInput.value : getSavedToken()).trim();
      const q = (overrideQuery || (queryInput ? queryInput.value : "")).trim() || "rain ambient";
      if (queryInput && overrideQuery) queryInput.value = overrideQuery;

      if (!token) {
        if (resultsBox) {
          resultsBox.innerHTML = `
            <div style="font-size:11.5px; color:var(--ink-secondary); line-height:1.6; padding:10px; border-radius:10px; background:rgba(250,249,239,0.75);">
              请先填入你的免费 <b>Freesound API Token</b>（前往 <a href="https://freesound.org/apiv2/apply/" target="_blank" style="color:var(--cobalt); font-weight:700;">freesound.org/apiv2/apply</a> 10秒免费获取），即可实时搜索 60 万+ 真实雨声、人声切片、黑胶与打击乐采样并叠加入拼贴台！<br/>
              <span style="opacity:0.8;">（上方内置的「🌧 雨夜」「🌊 海洋」「🌃 深夜空气」与所有 ✦ HD 真乐器采样均免 Key 直接可用）</span>
            </div>
          `;
        }
        return;
      }

      saveToken(token);
      if (resultsBox) {
        resultsBox.innerHTML = `<div style="font-family:var(--font-mono); font-size:11px; color:var(--cobalt);">正在 Freesound 全球采样库检索 "${q}" ...</div>`;
      }

      try {
        const url = `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(q)}&token=${encodeURIComponent(token)}&fields=id,name,username,duration,previews&page_size=6`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const items = (data.results || []).filter((r) => r.previews && (r.previews["preview-hq-mp3"] || r.previews["preview-lq-mp3"]));

        if (!items.length) {
          resultsBox.innerHTML = `<div style="font-size:11.5px; color:var(--ink-muted);">未找到匹配的采样，换个英文关键词试试（如 vinyl / jazz vocal / rain）。</div>`;
          return;
        }

        resultsBox.innerHTML = "";
        items.forEach((item) => {
          const mp3 = item.previews["preview-hq-mp3"] || item.previews["preview-lq-mp3"];
          const row = document.createElement("div");
          row.className = "fs-result-row";
          row.innerHTML = `
            <div style="min-width:0; flex:1;">
              <div style="font-weight:700; font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.name}</div>
              <div style="font-family:var(--font-mono); font-size:9.5px; color:var(--ink-muted);">by ${item.username} · ${item.duration.toFixed(1)}s</div>
            </div>
            <div style="display:flex; gap:5px; flex-shrink:0;">
              <button class="btn btn-sm btn-pill" type="button" data-fs-prev>▶ 试听</button>
              <button class="btn btn-sm btn-cobalt btn-pill" type="button" data-fs-loop>＋ 叠入循环</button>
            </div>
          `;

          row.querySelector("[data-fs-prev]").onclick = () => {
            if (previewAudio) previewAudio.pause();
            previewAudio = new Audio(mp3);
            previewAudio.crossOrigin = "anonymous";
            previewAudio.volume = 0.65;
            previewAudio.play().catch(() => {});
          };

          row.querySelector("[data-fs-loop]").onclick = async (e) => {
            const btn = e.currentTarget;
            btn.textContent = "加载中...";
            try {
              if (previewAudio) previewAudio.pause();
              await SIXEYES.Audio.loadFreesoundLoop(mp3, item.name);
              activeLoopId = item.id;
              if (activeLabel) activeLabel.textContent = `正在循环：${item.name}`;
              if (stopLoopBtn) stopLoopBtn.style.display = "inline-flex";
              btn.textContent = "✓ 已叠加";
              SIXEYES.UI.toast(`✦ 已将 Freesound 采样叠入背景循环：${item.name}`);
            } catch {
              btn.textContent = "加载失败";
              SIXEYES.UI.toast("该音频跨域解码失败，试试另一条采样");
            }
          };

          resultsBox.appendChild(row);
        });
      } catch (err) {
        resultsBox.innerHTML = `<div style="font-size:11.5px; color:var(--warn-accent);">Freesound 检索失败（请检查 Token 是否正确或网络是否可达 freesound.org）。</div>`;
      }
    }

    if (searchBtn) searchBtn.onclick = () => doSearch();
    if (queryInput) {
      queryInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") doSearch();
      });
    }
    document.querySelectorAll("[data-fs-tag]").forEach((tag) => {
      tag.onclick = () => doSearch(tag.dataset.fsTag);
    });
  }

  SIXEYES.FreesoundLayer = { init };
})(window);
