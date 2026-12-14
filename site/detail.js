if (window.top === window.self) {
  const back = document.createElement('a');
  back.href = '../#library';
  back.textContent = '← Components';
  back.style.cssText = 'position:fixed;top:8px;left:8px;z-index:9999;padding:8px 14px;border-radius:24px;background:#211d35;color:white;font:600 13px system-ui;text-decoration:none';
  document.body.append(back);
}
