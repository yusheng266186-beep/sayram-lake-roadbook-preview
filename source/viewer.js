  const viewer = byId('image-dialog');
  const viewTitle = byId('image-modal-title');
  const viewSheet = byId('image-modal-body');
  const viewImage = one('img',viewSheet);
  const viewClose = one('.dialog-close',viewer);
  const viewMode = one('.viewer-mode',viewer);
  const viewDetail = one('.viewer-detail',viewer);
  const viewSteps = one('.viewer-steps',viewer);
  const viewCount = one('.viewer-count',viewer);
  const viewPrev = one('[data-image-step="-1"]',viewer);
  const viewNext = one('[data-image-step="1"]',viewer);
  const pocketView = matchMedia('(any-pointer:coarse) and (max-width:700px), (any-pointer:coarse) and (max-height:500px)');
  let imageSet = [];
  let imageIndex = 0;
  let viewRevision = 0;
  let viewGesture;

  function syncViewerTools() {
    const wide = viewer.dataset.view === 'wide';
    const actual = viewer.dataset.scale === 'actual';
    viewMode.textContent = pocketView.matches ? (wide ? '返回预览' : '横屏看图') : (actual ? '适应屏幕' : '原尺寸');
    viewMode.setAttribute('aria-pressed',String(pocketView.matches ? wide : actual));
    viewDetail.hidden = !wide || !pocketView.matches;
    viewDetail.textContent = actual ? '适应屏幕' : '原尺寸';
    viewDetail.setAttribute('aria-pressed',String(actual));
  }

  function setViewScale(actual) {
    viewer.dataset.scale = actual ? 'actual' : 'fit';
    viewSheet.tabIndex = actual ? 0 : -1;
    viewSheet.scrollLeft = actual ? (viewSheet.scrollWidth - viewSheet.clientWidth) / 2 : 0;
    viewSheet.scrollTop = actual ? (viewSheet.scrollHeight - viewSheet.clientHeight) / 2 : 0;
    syncViewerTools();
  }

  function displayPhoto(index) {
    const selected = Math.max(0,Math.min(index,imageSet.length-1));
    const [key, caption] = imageSet[selected];
    imageIndex = selected;
    viewTitle.textContent = caption;
    viewImage.alt = caption;
    viewImage.src = imageSource(key);
    viewSteps.hidden = imageSet.length < 2;
    viewCount.textContent = (selected+1) + ' / ' + imageSet.length;
    viewPrev.disabled = selected === 0;
    viewNext.disabled = selected === imageSet.length-1;
    const revision = ++viewRevision;
    viewImage.decode().then(() => {
      if (revision !== viewRevision || !viewer.open) return;
      setViewScale(viewer.dataset.scale === 'actual');
      gently(viewImage,[{opacity:.6},{opacity:1}]);
    }).catch(() => {});
  }

  function collectedPhotos(opener) {
    if (opener.imageSet) return opener.imageSet;
    const album = opener.closest('[data-image-collection]');
    return album && all('button[data-image]',album).map(button=>[
      button.dataset.image,button.dataset.caption,
    ]);
  }

  function showImage(key, caption, opener) {
    if (!imageSource(key) || !viewer.showModal || viewer.open) return;
    const collected = collectedPhotos(opener);
    const index = collected?.findIndex(photo=>photo[0] === key) ?? -1;
    imageSet = index < 0 ? [[key,caption]] : collected;
    viewer.dataset.view = 'preview';
    openDialog(viewer,opener);
    setViewScale(false);
    displayPhoto(index);
    viewClose.focus({preventScroll:true});
  }

  function photoLabel(image) {
    return image.alt || '伊犁旅行插画';
  }

  for (const image of all('main img[data-art],.closing-image img')) {
    if (!image.closest('summary,button,a') && !one('[data-image]',image.parentElement)) {
      image.tabIndex = 0;
      image.setAttribute('role','button');
      image.setAttribute('aria-label','查看插画 · ' + photoLabel(image));
    }
  }

  document.addEventListener('click',event => {
    if (!linkFromClick(event,event.target)) return;
    const opener = event.target.closest('[data-image]');
    if (opener) {
      const {image,caption} = opener.dataset;
      showImage(image,caption || '伊犁旅行插画',opener);
      return;
    }
    const image = event.target.closest('main img[data-art], .closing-image img, .point-visual img[data-art]');
    if (!image || image.closest('button,a,summary,[data-place]')) return;
    const trigger = one('[data-image]',image.parentElement) || image;
    showImage(image.dataset.art,trigger.dataset.caption || photoLabel(image),trigger);
  });

  document.addEventListener('keydown',event => {
    const image = event.target.closest('img[role=button][data-art]');
    if (!image || !['Enter',' '].includes(event.key)) return;
    event.preventDefault();
    showImage(image.dataset.art,photoLabel(image),image);
  });

  viewMode.addEventListener('click',() => {
    if (pocketView.matches) {
      viewer.dataset.view = viewer.dataset.view === 'wide' ? 'preview' : 'wide';
      setViewScale(false);
    } else setViewScale(viewer.dataset.scale !== 'actual');
  });
  viewDetail.addEventListener('click',() => setViewScale(viewer.dataset.scale !== 'actual'));
  pocketView.addEventListener('change',() => {
    if (!pocketView.matches) viewer.dataset.view = 'preview';
    syncViewerTools();
  });

  viewSteps.addEventListener('click',event => {
    const step = event.target.closest('[data-image-step]');
    if (step) displayPhoto(imageIndex + Number(step.dataset.imageStep));
  });
  viewer.addEventListener('close',() => {
    viewGesture = null;
    viewer.dataset.view = 'preview';
    viewer.dataset.scale = 'fit';
  });
  viewer.addEventListener('keydown',event => {
    const move = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (!move || event.altKey || event.metaKey || event.ctrlKey) return;
    if (viewer.dataset.scale === 'actual' && document.activeElement === viewSheet) {
      event.preventDefault();
      viewSheet.scrollBy({left:move[0]*75,top:move[1]*75,behavior:'instant'});
    } else if (move[0] && imageSet.length > 1) {
      event.preventDefault();
      displayPhoto(imageIndex+move[0]);
    }
  });

  function viewerPointer(event) {
    const turned = viewer.dataset.view === 'wide' && matchMedia('(orientation:portrait)').matches;
    return turned ? [event.clientY,-event.clientX] : [event.clientX,event.clientY];
  }
  viewSheet.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button !== 0) return;
    const pan = viewer.dataset.scale === 'actual';
    if (!pan && event.pointerType !== 'touch') return;
    const [x,y] = viewerPointer(event);
    viewGesture = {id:event.pointerId,x,y,pan,left:viewSheet.scrollLeft,top:viewSheet.scrollTop};
    if (pan || viewer.dataset.view === 'wide') viewSheet.setPointerCapture(event.pointerId);
  });
  viewSheet.addEventListener('pointermove',event => {
    if (viewGesture?.id !== event.pointerId || !viewGesture.pan) return;
    const [x,y] = viewerPointer(event);
    viewSheet.scrollLeft = viewGesture.left + viewGesture.x - x;
    viewSheet.scrollTop = viewGesture.top + viewGesture.y - y;
  });
  viewSheet.addEventListener('pointerup',event => {
    if (viewGesture?.id !== event.pointerId) return;
    const [x,y] = viewerPointer(event);
    const distance = x-viewGesture.x;
    if (!viewGesture.pan && imageSet.length > 1 && Math.abs(distance)>40 && Math.abs(distance)>Math.abs(y-viewGesture.y)*1.5) {
      displayPhoto(imageIndex + (distance<0 ? 1 : -1));
    }
    viewGesture = null;
  });
  viewSheet.addEventListener('pointercancel',() => {viewGesture = null;});
