const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const os = require('os');

// Platforma göre panodan okuma komutu
const getClipboardCommand = () => {
  const platform = os.platform();
  if (platform === 'win32') {
    return 'powershell -command "Get-Clipboard"';
  } else if (platform === 'darwin') {
    return 'pbpaste';
  } else {
    return 'xclip -selection clipboard -o';
  }
};

console.log('\x1b[36m%s\x1b[0m', '🔄 Panodan veri okunuyor...');

exec(getClipboardCommand(), { maxBuffer: 1024 * 1024 * 10 }, (err, stdout, stderr) => {
  if (err) {
    console.error('\x1b[31m%s\x1b[0m', '❌ Pano okunamadı. Lütfen sisteminizde pano erişimi olduğundan emin olun.');
    console.error(stderr);
    return;
  }

  const clipboardContent = stdout;
  
  // XML içerisindeki dosya değişikliklerini bul
  // Regex: <change> tagleri arasındaki <file> ve <content> kısımlarını CDATA ile birlikte yakalar
  const changesRegex = /<file>(.*?)<\/file>[\s\S]*?<content><!\[CDATA\[([\s\S]*?)\]\]><\/content>/gm;
  
  let match;
  let count = 0;

  while ((match = changesRegex.exec(clipboardContent)) !== null) {
    const filePath = match[1].trim();
    const content = match[2];
    const fullPath = path.resolve(process.cwd(), filePath);

    // Klasör yoksa oluştur
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    try {
      fs.writeFileSync(fullPath, content, 'utf8');
      console.log('\x1b[32m%s\x1b[0m', `✅ Güncellendi: ${filePath}`);
      count++;
    } catch (e) {
      console.error('\x1b[31m%s\x1b[0m', `❌ Hata (${filePath}): ${e.message}`);
    }
  }

  if (count === 0) {
    console.log('\x1b[33m%s\x1b[0m', '⚠️ Panoda uygun formatta XML verisi bulunamadı.');
    console.log('Lütfen yapay zekanın verdiği XML bloğunun tamamını kopyaladığınızdan emin olun.');
  } else {
    console.log('\x1b[36m%s\x1b[0m', `✨ Toplam ${count} dosya başarıyla güncellendi.`);
  }
});