(function () {
  'use strict';
  const games = window.LoiDanTroChoi;
  if (!games) return;
  const select = document.getElementById('tro-chon');
  const automatic = document.getElementById('doc-tu-dong');
  const frame = document.getElementById('tro-dang-phat');
  const source = document.getElementById('dia-chi');
  const parameters = new URLSearchParams(location.search);
  for (const [slug, game] of Object.entries(games)) select.add(new Option(game.title, slug));
  if (Object.hasOwn(games, parameters.get('tro'))) select.value = parameters.get('tro');
  automatic.checked = parameters.get('giong') === '1';

  function showDescription() {
    document.getElementById('loi-dan').textContent = games[select.value].guide;
  }
  function update() {
    const slug = select.value;
    const url = new URL('games/' + slug + '/?live=1', location.href);
    if (automatic.checked) url.searchParams.set('giong', '1');
    const obs = new URL(url);
    obs.searchParams.set('clean', '1');
    frame.src = url.href;
    frame.title = games[slug].title;
    source.value = obs.href;
    document.getElementById('mo-rieng').href = url.href;
    document.getElementById('mo-mo-phong').href = 'games/' + slug + '/?sim=1';
    const page = new URL(location.href);
    page.searchParams.set('tro', slug);
    if (automatic.checked) page.searchParams.set('giong', '1');
    else page.searchParams.delete('giong');
    history.replaceState(null, '', page);
    showDescription();
  }
  select.addEventListener('change', showDescription);
  document.querySelector('form').addEventListener('submit', event => { event.preventDefault(); update(); });
  document.getElementById('sao-chep').addEventListener('click', async () => {
    const result = document.getElementById('trang-thai-sao-chep');
    try {
      await navigator.clipboard.writeText(source.value);
      result.textContent = 'Đã sao chép địa chỉ.';
    } catch {
      source.select();
      result.textContent = 'Địa chỉ đã được chọn. Nhấn phím sao chép.';
    }
  });
  update();
})();
