(function () {
  'use strict';
  const params = new URLSearchParams(location.search);
  const mode = params.get('live') === '1' && params.get('sim') !== '1';
  const labels = {
    disabled: 'Chưa cấu hình TikTok LIVE',
    invalid: 'Tên tài khoản TikTok không hợp lệ',
    missing: 'Chưa cài bộ kết nối TikTok',
    connecting: 'Đang kết nối TikTok LIVE…',
    offline: 'Tài khoản chưa phát LIVE. Đang chờ thử lại…',
    signing: 'Dịch vụ ký kết nối gặp lỗi. Kiểm tra khóa Euler Stream.',
    limited: 'Dịch vụ ký đang giới hạn lượt thử. Sẽ kết nối lại sau.',
    waiting: 'Chưa nhận được tín hiệu LIVE. Đang chờ thử lại…',
    live: 'Đang nhận sự kiện TikTok LIVE',
    unavailable: 'Mất kết nối với máy chủ trò chơi'
  };

  function showStatus(element, status) {
    element.textContent = (labels[status.state] || labels.unavailable) +
      (status.user ? ' · @' + status.user : '');
    element.dataset.state = status.state;
  }

  const dashboard = document.getElementById('live-status');
  const form = document.getElementById('live-config-form');
  if (form) {
    const input = document.getElementById('live-username');
    const note = document.getElementById('live-config-note');
    const buttons = [...form.querySelectorAll('button')];
    async function configure(username) {
      for (const button of buttons) button.disabled = true;
      note.textContent = '';
      try {
        const response = await fetch('api/live/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username })
        });
        if (!response.ok) {
          note.textContent = response.status === 400 ? 'Kiểm tra lại tên tài khoản TikTok.' :
            'Hãy chạy ứng dụng bằng máy chủ Node.js để cấu hình TikTok LIVE.';
          return;
        }
        const status = await response.json();
        showStatus(dashboard, status);
        input.value = status.user;
      } catch {
        note.textContent = 'Không liên lạc được với máy chủ trò chơi.';
      } finally {
        for (const button of buttons) button.disabled = false;
      }
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      void configure(input.value);
    });
    document.getElementById('live-disconnect').addEventListener('click', () => void configure(''));
  }
  if (dashboard) {
    async function refresh() {
      try {
        const response = await fetch('api/live/status');
        if (!response.ok) throw new Error();
        showStatus(dashboard, await response.json());
      } catch {
        showStatus(dashboard, { state: 'disabled' });
      } finally {
        setTimeout(refresh, 5000);
      }
    }
    refresh();
  }

  if (!mode || !window.TikLive) return;
  const badge = document.createElement('output');
  badge.id = 'tl-live-status';
  badge.setAttribute('aria-live', 'polite');
  document.body.append(badge);
  showStatus(badge, { state: 'connecting' });
  const stream = new EventSource(new URL('../../api/live/events', location.href));
  stream.addEventListener('status', event => {
    const status = JSON.parse(event.data);
    showStatus(badge, status);
  });
  stream.addEventListener('tiktok', event => TikLive.emit(JSON.parse(event.data)));
  stream.onerror = () => showStatus(badge, { state: 'unavailable' });
})();
