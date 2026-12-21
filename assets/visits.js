(() => {
  'use strict';
  const id = 'G-G5XSJE7QZC';
  const key = 'radalibar.analytics.v1';
  const disable = 'ga-disable-' + id;
  let choice = null, loaded = false;
  try { choice = localStorage.getItem(key); } catch {}
  const panel = document.createElement('div');
  panel.setAttribute('role','region');
  function showPanel(show) {
    panel.hidden = !show;
    panel.style.display = show ? 'block' : 'none';
  }
  panel.setAttribute('aria-label','การวัดผู้เข้าชม');
  panel.style.cssText = 'background:#122330;color:#e7f3ff;padding:12px 16px;text-align:center;font:14px/1.6 system-ui,sans-serif';
  panel.innerHTML = '<strong>ช่วยเราพัฒนาแบบฝึกให้ดีขึ้นได้ไหม?</strong><br>ถ้าคุณอนุญาต เราจะใช้คุกกี้ Google Analytics เพื่อดูว่าบทไหนมีคนเล่นบ่อย เลือกแบบไหนก็เล่นได้ครบ<br><small>Cloudflare นับยอดเข้าชมโดยไม่ใช้คุกกี้</small> · <a style="color:#9fdeff" href="https://policies.google.com/privacy?hl=th" target="_blank" rel="noopener noreferrer">ความเป็นส่วนตัวของ Google</a><div style="margin-top:6px"></div>';
  const button = (label, action) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = 'font:14px system-ui,sans-serif;cursor:pointer;min-height:44px;background:#152b3a;border:1px solid #59798e;border-radius:10px;color:#dcf1ff;padding:6px 14px;margin:3px';
    b.onclick = action;
    return b;
  };
  const settings = button('ตั้งค่าคุกกี้', () => {
    showPanel(true);
    panel.scrollIntoView({block:'start'});
    panel.querySelector('button').focus({preventScroll:true});
  });
  settings.style.cssText += ';display:block;margin:0 auto;background:transparent;border:0;color:#acd0e7;text-decoration:underline';
  const refresh = () => {
    showPanel(choice !== 'yes' && choice !== 'no');
    settings.textContent = 'คุกกี้ Google Analytics' + (panel.hidden ? (choice === 'yes' ? ' · เปิด' : ' · ปิด') : '');
    window[disable] = choice !== 'yes';
    if (choice !== 'yes') {
      if (choice === 'no') {
        for (const name of ['_ga','_ga_' + id.slice(2)]) {
          document.cookie = name + '=; Max-Age=0; Path=/mlbb-training/; Secure; SameSite=Lax';
        }
      }
      return;
    }
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    function tag(){ window.dataLayer.push(arguments); }
    tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    tag('js',new Date());
    let source = '';
    try { source = new URL(document.referrer).origin; } catch {}
    tag('config', id, {
      page_location:location.origin + location.pathname, page_referrer:source,
      cookie_domain:'none', cookie_path:'/mlbb-training/', cookie_flags:'SameSite=Lax;Secure',
      allow_google_signals:false, allow_ad_personalization_signals:false
    });
    const s = document.createElement('script');
    s.async = true;
    s.referrerPolicy = 'origin';
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(s);
  };
  function save(value) {
    choice = value;
    try { localStorage.setItem(key,value); } catch {}
    refresh();
  }
  panel.lastElementChild.append(button('ไม่อนุญาต',()=>save('no')),button('อนุญาต',()=>save('yes')));
  document.body.prepend(panel);
  document.body.append(settings);
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) { choice = e.newValue; refresh(); }
  });
  refresh();
})();
