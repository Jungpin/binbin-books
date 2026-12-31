// webR 執行器：按下「執行」才下載並啟動 R
const WEBR_URL = 'https://webr.r-wasm.org/v0.6.0/webr.mjs';
let webR = null, booting = null;

async function boot(say) {
  if (webR) return webR;
  if (!booting) {
    booting = (async () => {
      say('第一次啟動 R，正在下載（約數十 MB，只需一次）…');
      const { WebR, ChannelType } = await import(WEBR_URL);
      const w = new WebR({ channelType: ChannelType.PostMessage });
      await w.init();
      say('正在安裝 HistData 套件…');
      await w.installPackages(['HistData']);
      webR = w;
      return w;
    })();
  }
  return booting;
}

async function runR(code, outEl, plotEl, say) {
  const w = await boot(say);
  say('R 執行中…');
  const shelter = await new w.Shelter();
  try {
    const width = Math.min(900, Math.max(480, plotEl.clientWidth || 720));
    const cap = await shelter.captureR(code, {
      withAutoprint: true, captureStreams: true, captureConditions: false,
      captureGraphics: { width, height: Math.round(width * 0.62) },
    });
    const text = cap.output.map(o => (o.type === 'stderr' ? '⚠ ' : '') + o.data).join('\n');
    outEl.textContent = text; outEl.hidden = !text;
    plotEl.innerHTML = '';
    for (const img of cap.images) {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      plotEl.appendChild(c);
    }
    say('完成。可以改程式再按一次。');
  } catch (e) {
    outEl.hidden = false; outEl.textContent = '錯誤：' + (e.message || e);
    say('出錯了，看看下方訊息，或按「還原」。');
  } finally {
    await shelter.purge();
  }
}

for (const box of document.querySelectorAll('.webr')) {
  const status = box.querySelector('.webr-s');
  const say = t => { status.textContent = t; };
  const out = box.querySelector('.webr-o');
  const plots = box.querySelector('.webr-p');
  const ta = box.querySelector('textarea');
  if (ta) {
    const original = ta.value;
    const run = box.querySelector('.run');
    run.addEventListener('click', async () => {
      run.disabled = true;
      try { await runR(ta.value, out, plots, say); } catch (e) { say('R 無法啟動：' + (e.message || e) + '（需要網路）'); }
      run.disabled = false;
    });
    box.querySelector('.reset').addEventListener('click', () => { ta.value = original; });
  }
  const sl = box.querySelector('input[type=range]');
  if (sl) {
    const o = box.querySelector('output');
    const draw = async () => {
      o.textContent = sl.value;
      const code = `set.seed(1)
y <- c(rnorm(150, 160, 6), rnorm(150, 175, 6))
h <- ${Number(sl.value)}
hist(y, breaks = seq(floor(min(y)), ceiling(max(y)) + h, by = h),
     col = "#9fc3ee", border = "white",
     main = paste0("組寬 ", h, " 公分"), xlab = "身高（公分）", ylab = "人數")`;
      try { await runR(code, out, plots, say); } catch (e) { say('R 無法啟動：' + (e.message || e) + '（需要網路）'); }
    };
    sl.addEventListener('input', () => { o.textContent = sl.value; });
    sl.addEventListener('change', draw);
    say('拖動滑桿後放開，R 就會重畫');
  }
}
