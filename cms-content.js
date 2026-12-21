/* Public content only. No credentials or CMS authentication are stored here. */
(() => {
  'use strict';
  const sections = ['nav','home','about','programs','teachers','news','gallery','contact','footer'];
  const base = new URL('.', document.baseURI);
  const text = (v) => typeof v === 'string' ? v : '';
  function imageUrl(value) {
    if (typeof value !== 'string' || !/^\/?uploads\/[\w%./ -]+\.(jpg|jpeg|png|webp)$/i.test(value) || value.includes('..')) return null;
    const url = new URL(value.replace(/^\//, ''), base);
    return url.origin === base.origin && url.pathname.startsWith(new URL('uploads/',base).pathname) ? url.href : null;
  }
  function externalLink(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
    catch (_) { return null; }
  }
  function applyImage(el, value) {
    const url = imageUrl(value); if (!url) return;
    const img = document.createElement('img'); img.src = url; img.alt = ''; img.loading = 'lazy';
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none';
    img.addEventListener('error', () => img.remove(), {once:true});
    if (el.classList.contains('teacher-avatar')) {
      el.style.position='relative'; el.style.overflow='hidden'; img.style.borderRadius='50%';
    } else { el.prepend(img); return; }
    el.append(img);
  }
  function applyFields(section, data) {
    const lookup = (key) => data[key.split('.')[1]];
    document.querySelectorAll('[data-cms^="'+section+'."]').forEach(el => {
      const v = lookup(el.dataset.cms);
      if (typeof v === 'string' && v !== el.textContent) el.textContent = v;
      if (v && typeof v === 'object' && typeof v.uz === 'string' && typeof v.en === 'string') {
        const lang = document.documentElement.lang === 'en' ? 'en' : 'uz';
        const changed = v[lang] !== el.dataset[lang];
        el.dataset.uz = v.uz; el.dataset.en = v.en;
        if (changed) el.textContent = v[lang];
      }
    });
    document.querySelectorAll('[data-cms-image^="'+section+'."]').forEach(el => applyImage(el,lookup(el.dataset.cmsImage)));
    document.querySelectorAll('[data-cms-link^="'+section+'."]').forEach(el => {
      const url = externalLink(lookup(el.dataset.cmsLink));
      if(url) { el.href=url; el.target='_blank'; el.rel='noopener noreferrer'; }
    });
  }
  function localized(tag, cls, uz, en) {
    const el=document.createElement(tag); el.className=cls;
    el.dataset.uz=text(uz); el.dataset.en=text(en);
    el.textContent=document.documentElement.lang==='en'?el.dataset.en:el.dataset.uz;
    return el;
  }
  function appendNews(rows) {
    const grid=document.querySelector('#news .news-grid'); if(!grid || !Array.isArray(rows))return;
    rows.forEach(row=>{
      if(!row || !text(row.title_uz) || !text(row.title_en))return;
      const card=document.createElement('div'); card.className='news-card';
      const visual=document.createElement('div'); visual.className='news-img';
      const emoji=document.createElement('div');emoji.className='news-img-icon';emoji.textContent='📰';visual.append(emoji);
      applyImage(visual,row.image);
      const stripe=document.createElement('div');stripe.className='news-img-stripe';visual.append(stripe);
      const body=document.createElement('div');body.className='news-body';
      const date=document.createElement('div');date.className='news-date';date.textContent=text(row.date);
      body.append(date,localized('div','news-title',row.title_uz,row.title_en),localized('div','news-excerpt',row.text_uz,row.text_en));
      const url=externalLink(row.link);
      if(url){const link=localized('a','news-link','Batafsil →','Read more →');link.href=url;link.target='_blank';link.rel='noopener noreferrer';body.append(link);}
      card.append(visual,body); grid.append(card);
    });
  }
  function renderGallery(rows) {
    const grid=document.getElementById('galleryGrid');
    const empty=document.getElementById('galleryEmpty');
    const dialog=document.getElementById('galleryDialog');
    const full=document.getElementById('galleryFullImage');
    const caption=document.getElementById('galleryCaption');
    const close=document.getElementById('galleryClose');
    if(!grid || !empty || !dialog || !full || !caption || !close || !Array.isArray(rows)) return;
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    dialog.addEventListener('close',()=>full.removeAttribute('src'));
    const updateEmpty=()=>{empty.hidden=grid.children.length>0};
    rows.forEach(row=>{
      if(!row || typeof row!=='object')return;
      const url=imageUrl(row.image);if(!url)return;
      const uz=text(row.caption_uz),en=text(row.caption_en);
      const figure=document.createElement('figure');figure.className='gallery-card';
      const button=document.createElement('button');button.className='gallery-photo';button.type='button';
      const img=document.createElement('img');img.src=url;img.loading='lazy';img.decoding='async';img.alt=uz||en||'JIS';
      img.addEventListener('error',()=>{figure.remove();updateEmpty()},{once:true});
      const label=localized('figcaption','gallery-caption',uz,en);
      button.setAttribute('aria-label',(uz||en||'JIS')+' — view photo');
      button.append(img);figure.append(button,label);grid.append(figure);
      button.addEventListener('click',()=>{
        full.src=url;full.alt=uz||en||'JIS';
        caption.dataset.uz=uz;caption.dataset.en=en;caption.textContent=document.documentElement.lang==='en'?en:uz;
        if(typeof dialog.showModal==='function')dialog.showModal();
      });
    });
    updateEmpty();
  }
  sections.forEach(async section => {
    try {
      const response=await fetch(new URL('content/'+section+'.json',base),{cache:'no-cache'});
      if(!response.ok)return;
      const data=await response.json(); if(!data || typeof data!=='object')return;
      applyFields(section,data);
      if(section==='news')appendNews(data.additional);
      if(section==='gallery')renderGallery(data.photos);
    } catch (_) { /* Original HTML remains usable when data cannot be loaded. */ }
  });
})();
