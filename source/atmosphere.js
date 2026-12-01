  const airfield = one('.airfield');
  const airPhotos = all('img',airfield);
  const readingDock = one('.head');
  const backdropChapters = [
    ['.hero','cover','water'],
    ['#stops','cover','lake'],
    ['#route','bridge','lake'],
    ['#itinerary','daylake','meadow'],
    ['#lake','daylake','lake'],
    ['#trip-points','grass','meadow'],
    ['#directory','grass','stone'],
    ['#table','bread','clay'],
    ['#stay','bay','stone'],
    ['#transport','flight','lake'],
    ['#alternates','grass','meadow'],
    ['#prep','lavender','bloom'],
    ['#return','flight','stone'],
    ['#sources','daylake','lake'],
    ['.foot','daylake','water'],
  ].map(([selector,key,tone])=>({node:one(selector),key,tone}));
  const chapterByNode = new Map(backdropChapters.map(chapter=>[chapter.node,chapter]));
  const colors = {water:'#183c4a',lake:'#e2eef0',meadow:'#e8eee2',stone:'#eeeae2',clay:'#f2e7de',bloom:'#ece7ef'};
  let airFrame = 0;
  let visiblePhoto = 0;
  let visibleKey;
  let requestedKey;
  let requestNumber = 0;

  async function showAir(key) {
    if (key === requestedKey) return;
    requestedKey = key;
    const request = ++requestNumber;
    if (key === visibleKey) return;
    const source = imageSource(key);
    if (!source) return;
    const incoming = airPhotos[1 - visiblePhoto];
    incoming.removeAttribute('data-shown');
    incoming.src = source;
    try {
      await incoming.decode();
    } catch {
      if (!incoming.naturalWidth) {
        if (request === requestNumber) requestedKey = null;
        return;
      }
    }
    if (request !== requestNumber) return;
    airPhotos[visiblePhoto].removeAttribute('data-shown');
    incoming.setAttribute('data-shown','');
    visiblePhoto = 1 - visiblePhoto;
    visibleKey = key;
    airfield.dataset.scene = key;
  }

  function refreshBackdrop() {
    if (airFrame) return;
    airFrame = requestAnimationFrame(() => {
      airFrame = 0;
      const line = Math.max(readingDock.getBoundingClientRect().bottom + 20,Math.min(innerHeight * .36,260));
      const closing = backdropChapters[backdropChapters.length-1];
      const nearBottom = scrollY+innerHeight >= root.scrollHeight - 20;
      const chapter = nearBottom ? closing :
        backdropChapters.findLast(item=>item.node.getBoundingClientRect().top <= line) || backdropChapters[0];
      if (readingDock.dataset.tonal !== chapter.tone) {
        readingDock.dataset.tonal = chapter.tone;
        airfield.dataset.tonal = chapter.tone;
        one('meta[name=theme-color]').content = colors[chapter.tone];
      }
      void showAir(chapter.key);
    });
  }

  function sceneAt(selector,key) {
    const host = typeof selector === 'string' ? one(selector) : selector;
    const chapter = chapterByNode.get(host);
    if (chapter && key) {
      chapter.key = key;
      refreshBackdrop();
    } else if (host?.id === 'place-dialog') {
      const source = imageSource(key);
      host.style.setProperty('--place-art',source ? 'url("' + source + '")' : 'none');
    }
  }

  addEventListener('scroll',refreshBackdrop,{passive:true});
  addEventListener('resize',refreshBackdrop,{passive:true});
