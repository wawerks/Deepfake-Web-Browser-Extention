document.getElementById('toggleButton').addEventListener('click', () => {
  console.log('Hide button clicked');
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, { action: 'toggleFilter', hideAIGenerated: true }, (response) => {
      console.log(response.status);
    });
  });
});