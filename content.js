async function processImages() {
  console.log('Processing images...');
  const images = document.querySelectorAll('img');
  console.log('Found images:', images.length);

  for (const img of images) {
    try {
      if (img.classList.contains('ai-detector-processed')) continue;

      // Load image safely via fetch
      const response = await fetch(img.src);
      const blob = await response.blob();
      const safeUrl = URL.createObjectURL(blob);

      const safeImg = await new Promise((resolve, reject) => {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = safeUrl;
      });

      // Draw into canvas
      const canvas = document.createElement('canvas');
      canvas.width = 224;
      canvas.height = 224;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(safeImg, 0, 0, 224, 224);

      // Convert to tensor-like data
      const imageData = ctx.getImageData(0, 0, 224, 224).data;
      const tensorData = Array.from(imageData).reduce((acc, val, i) => {
        const pixel = Math.floor(i / 4);
        const channel = i % 4;
        if (channel < 3) {
          acc[pixel] = acc[pixel] || [0, 0, 0];
          acc[pixel][channel] = val / 255.0;
        }
        return acc;
      }, []);

      // Send to background classifier with error handling
      const responseClass = await new Promise((resolve) => {
        if (!chrome.runtime?.id) {
          // Extension has been reloaded/unloaded
          resolve({ error: 'Extension context invalidated' });
          return;
        }

        chrome.runtime.sendMessage(
          { action: 'classify', data: [tensorData] },
          (res) => {
            if (chrome.runtime.lastError) {
              console.error('Message error:', chrome.runtime.lastError.message);
              resolve({ error: chrome.runtime.lastError.message });
            } else {
              resolve(res);
            }
          }
        );
      });

      if (responseClass.error) {
        console.error('Classification error:', responseClass.error);
        continue;
      }

      const isAIGenerated = responseClass.result > 0.5;
      img.classList.add('ai-detector-processed', isAIGenerated ? 'ai-generated' : 'real-image');
      img.title = `${isAIGenerated ? 'AI-Generated' : 'Real'} (Score: ${responseClass.result.toFixed(2)})`;
      console.log(`Classified image: ${isAIGenerated ? 'AI-Generated' : 'Real'}, Score: ${responseClass.result.toFixed(2)}`);
    } catch (error) {
      console.error('Error processing image:', error);
    }
  }
}

// Run on load
window.addEventListener('load', processImages);

// MutationObserver for dynamic content
const observer = new MutationObserver(() => processImages());
observer.observe(document.body, { childList: true, subtree: true });
