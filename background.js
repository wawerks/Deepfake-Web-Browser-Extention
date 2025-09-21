importScripts('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@latest/dist/tf.min.js');

let model;
async function loadModel() {
  try {
    model = await tf.loadLayersModel('tfjs_model/model.json');
    console.log('Model loaded successfully');
  } catch (error) {
    console.error('Error loading model:', error);
  }
}
loadModel();

chrome.runtime.onMessage.addListener(async (request, sender, sendResponse) => {
  if (request.action === 'classify') {
    try {
      // Load model if not cached
      if (!self.model) {
        self.model = await tf.loadLayersModel(chrome.runtime.getURL('model/model.json'));
      }
      const result = await runClassification(request.data);
      sendResponse({ result });
    } catch (e) {
      sendResponse({ error: e.message });
    }
    return true; // <-- Important! Keeps sendResponse alive for async
  }
});
