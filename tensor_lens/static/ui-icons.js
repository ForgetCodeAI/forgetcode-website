/* Shared inline SVGs: decorative graphics, with accessible names on their controls. */
(function(root){
  const shapes={
    play:'<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
    pause:'<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>',
    previous:'<path d="M6 5v14m12-14L8 12l10 7Z"/>',
    next:'<path d="M18 5v14M6 5l10 7-10 7Z"/>',
    volume:'<path d="M11 5 6 9H3v6h3l5 4ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    muted:'<path d="M11 5 6 9H3v6h3l5 4Zm5 4 5 6m0-6-5 6"/>',
    external:'<path d="M14 4h6v6m0-6L10 14m-2-9H4v15h15v-5"/>',
    document:'<path d="M14 3H5v18h14V8Zm0 0v5h5M8 12h8m-8 4h6"/>',
    code:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
    arrowRight:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    arrowLeft:'<path d="M20 12H4m6-6-6 6 6 6"/>'
  };
  const svg=name=>`<svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${shapes[name]||shapes.play}</svg>`;
  function set(button,name){if(button.dataset.icon!==name){button.innerHTML=svg(name);button.dataset.icon=name;}}
  const api={svg,set};if(typeof module!=='undefined')module.exports=api;else root.LensIcons=api;
})(typeof window==='undefined'?globalThis:window);
