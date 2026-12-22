(() => {
  const $ = selector => document.querySelector(selector);
  const panel = $('#store');
  const title = $('#panel-title');
  const body = $('#panel-body');
  const bagButton = $('.bag-btn');
  const money = value => '$' + value.toFixed(2);
  const shoes = ['6','7','8','9','10','11','12','13'];
  const catalog = [
    ['MOTION', 'Black / White', 'Road running', 'A curved foam sole rolls from heel to toe on long stretches of pavement.'],
    ['FLOW', 'Black / Chalk', 'Daily running', 'A soft knit upper flexes across the forefoot as you move through the city.'],
    ['PULSE', 'Chalk / Black', 'Road to trail', 'A low collar frees the ankle. A wide tread adds grip when the sidewalk gives way to gravel.'],
    ['GRIT', 'Ember', 'Trail running', 'Deep, separated lugs bite into soft ground and leave space for mud to clear.'],
    ['RIDGE', 'Deep Teal', 'Hiking', 'A high padded collar wraps the ankle. A reinforced toe protects the front of the boot on rocky climbs.']
  ].map(([name, color, type, description], id) => {
    const card = document.querySelectorAll('.product-card')[id];
    card.querySelector('a').dataset.product = id;
    const price = Number(card.querySelector('.product-price').textContent.slice(1));
    return {name, color, type, description, price, sizes: shoes, image: id + 2};
  });
  catalog.push(
    {name:'RUN BELT',color:'Chalk / Black',type:'Accessories',description:'A zipped pouch with an adjustable strap for keys and essentials.',price:45,sizes:['One'],image:10},
    {name:'ANKLE SOCKS',color:'Ember',type:'Socks',description:'Low-cut running socks with a ribbed cuff that sits just above the shoe.',price:18,sizes:['S','M','L'],image:11}
  );

  const key = 'strata.bag.v1';
  let bag = [];
  try {
    bag = JSON.parse(localStorage.getItem(key) || '[]').filter(row =>
      Number.isInteger(row.id) && catalog[row.id]?.sizes.includes(row.size) &&
      Number.isInteger(row.qty) && row.qty > 0);
  } catch {}
  function save() {
    try { localStorage.setItem(key, JSON.stringify(bag)); } catch {}
    const count = bag.reduce((sum, row) => sum + row.qty, 0);
    if (count) bagButton.dataset.count = count;
    else delete bagButton.dataset.count;
    bagButton.setAttribute('aria-label', 'Shopping Bag' + (count ? ' (' + count + ')' : ''));
  }
  save();

  function show(heading, content) {
    title.textContent = heading;
    body.innerHTML = content;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    title.focus({preventScroll:true});
  }
  const button = (action,label) => `<button class="btn-outline" data-action="${action}">${label}</button>`;
  function menu() {
    show('STRATA', `<nav aria-label="Menu">
      <button class="link" data-action="all">Shop All</button>
      <button class="link" data-action="footwear">Footwear</button>
      <button class="link" data-product="5">Accessories</button>
      <button class="link" data-product="6">Socks</button>
      <button class="link" data-action="tech">Technology</button>
      <button class="link" data-target="strata-life">Strata Life</button>
      <button class="link" data-target="newsletter">Newsletter</button>
    </nav>`);
  }
  function list(mode = 'all') {
    const search = mode === 'search';
    show(search ? 'Search' : mode === 'footwear' ? 'Footwear' : 'Shop All',
      (search ? '<input class="newsletter-input" type="search" aria-label="Search products" placeholder="Search by product, activity or color">' : '') +
      '<div id="results" aria-live="polite"></div>');
    function filter(query) {
      const words = query.toLowerCase().trim().split(/\s+/);
      $('#results').innerHTML = catalog.map((p,id) => {
        if (mode === 'footwear' && id >= 5) return '';
        const tags = [p.name,p.color,p.type,p.description,id < 5 ? 'footwear shoes' : ''].join(' ').toLowerCase();
        if (!words.every(word => tags.includes(word))) return '';
        return `<button class="item" data-product="${id}">
          <img src="assets/${p.image}.jpg" alt="">
          <span class="details">${p.name}<span>${p.color}</span></span>${money(p.price)}
        </button>`;
      }).join('') || '<p>No products found. Try “trail” or “black”.</p>';
    }
    filter('');
    if (search) {
      const input = $('#store input');
      input.oninput = () => filter(input.value);
      input.focus();
    }
  }
  function product(id) {
    const p = catalog[id];
    show(p.name, `<img class="detail-img" src="assets/${p.image}.jpg" alt="${p.name} in ${p.color}">
      <div class="split"><span>${p.type}</span><span>${money(p.price)}</span></div>
      <p class="note">${p.color}</p><p>${p.description}</p>
      <form id="choose">
        <h3 id="size-label">${id < 5 ? 'Select US size' : 'Size'}</h3>
        <div role="group" aria-labelledby="size-label" class="sizes">
          ${p.sizes.map(size => `<label><input type="radio" name="size" value="${size}" required ${p.sizes.length === 1 ? 'checked' : ''}><span class="arrow-btn">${size}</span></label>`).join('')}
        </div>
        <button class="btn-outline primary" type="submit">Add to Bag</button>
      </form>`);
    $('#choose').onsubmit = e => {
      e.preventDefault();
      const size = new FormData(e.currentTarget).get('size');
      const row = bag.find(r => r.id === id && r.size === size);
      if (row) row.qty++;
      else bag.push({id,size,qty:1});
      save();
      viewBag();
    };
  }
  function viewBag(review = false) {
    if (!bag.length) return show('Shopping Bag','<p>Your bag is empty.</p>' + button('all','Shop All'));
    let total = 0;
    const lines = bag.map(({id,size,qty},i) => {
      const p = catalog[id];
      total += p.price * qty;
      return `<div class="item">
        <img src="assets/${p.image}.jpg" alt="">
        <div class="details">${p.name}<span>${p.color}</span><span>${id < 5 ? 'US' : 'Size'} ${size}</span>
          ${review ? 'Qty ' + qty : `<div class="qty">
            <button class="arrow-btn" data-row="${i}" data-delta="-1" aria-label="Decrease ${p.name} quantity">−</button>
            ${qty}
            <button class="arrow-btn" data-row="${i}" data-delta="1" aria-label="Increase ${p.name} quantity">+</button>
          </div>`}
        </div>
        <div class="details" style="text-align:right;justify-items:end">${money(p.price * qty)}
          ${review ? '' : `<button class="text-button" data-row="${i}" data-delta="0">Remove</button>`}
        </div>
      </div>`;
    }).join('');
    show(review ? 'Review order' : 'Shopping Bag', lines +
      `<div class="split"><span>Subtotal</span><span>${money(total)}</span></div>` +
      (review ? '<p class="note">Demo checkout. No payment will be taken and no items will ship.</p>' +
        button('finish','Complete Demo Order') + button('bag','Edit Bag') :
        button('review','Checkout') + button('all','Continue Shopping')));
  }
  function tech() {
    show('Our Technology', `<img src="assets/7.jpg" alt="The tread of the GRIT trail shoe on wet rock">
      <h3>Trail grip</h3><p>On the GRIT, deep channels separate the rubber lugs so loose soil can fall away with each step.</p>
      <h3>Road cushioning</h3><p>MOTION pairs a curved foam midsole with a flexible knit upper for the repeated impact of running on pavement.</p>
      <h3>Rock protection</h3><p>RIDGE wraps the toe and heel in reinforced material to shield the foot on uneven ground.</p>
      ${button('footwear','Explore Footwear')}`);
  }
  const actions = {
    close:()=>panel.close(), all:()=>list(), footwear:()=>list('footwear'), tech,
    bag:()=>viewBag(), review:()=>viewBag(true),
    finish:()=>{
      bag = [];
      save();
      show('Demo order complete','<p>Thanks for trying STRATA. No order was placed or payment collected.</p>' + button('close','Close'));
    }
  };
  panel.onclick = e => {
    if (e.target === panel && e.clientX < panel.getBoundingClientRect().left) return panel.close();
    const control = e.target.closest('button');
    if (!control) return;
    const {action,target,product:id,row,delta} = control.dataset;
    if (action) actions[action]();
    if (target) {
      panel.close();
      document.getElementById(target).scrollIntoView();
    }
    if (id !== undefined) product(Number(id));
    if (row !== undefined) {
      if (delta === '0' || (bag[row].qty += Number(delta)) < 1) bag.splice(row,1);
      const top = panel.scrollTop;
      save();
      viewBag();
      panel.scrollTop = top;
      panel.querySelector(`[data-row="${row}"][data-delta="${delta}"]`)?.focus({preventScroll:true});
    }
  };

  $('.menu-btn').onclick = menu;
  $('.search-trigger').onclick = () => list('search');
  bagButton.onclick = () => viewBag();
  const info = {
    'Contact':'STRATA is a concept storefront. Customer support is unavailable in this preview.',
    'FAQ':'Select a product and a size to add it to your bag. You can adjust quantities in the bag and try checkout without a payment method.',
    'Shipping':'This demo ends at order review and confirmation. Items are not shipped.',
    'Privacy Policy':'Your bag is saved in this browser. Remove the items to clear it. The newsletter demo does not save or send your email address.',
    'Terms & Conditions':'This is a design preview. Products, prices and specifications are illustrative. Checkout does not create a purchase.'
  };
  document.querySelectorAll('.product-card a, .gear-card a, .footer-links a, .band-technology a, .social-link, .newsletter-right a').forEach(link => {
    const text = link.getAttribute('aria-label') || link.textContent.trim();
    const label = link.closest('.gear-card') ? text[0] + text.slice(1).toLowerCase() : text;
    const open = {
      'Shop All':actions.all, Footwear:actions.footwear, Accessories:()=>product(5), Socks:()=>product(6),
      'Our Technology':tech, 'Technology':tech
    };
    link.onclick = e => {
      e.preventDefault();
      if (link.hasAttribute('data-product')) product(Number(link.dataset.product));
      else if (open[label]) open[label]();
      else if (info[label]) show(label,'<p>' + info[label] + '</p>');
      else if (link.matches('.social-link,.newsletter-right a')) show(label,'<p>This preview has no linked social account.</p><button class="btn-outline" data-target="strata-life">Explore Strata Life</button>');
      else location.hash = link.hash;
    };
  });
  $('#newsletterForm').onsubmit = e => {
    e.preventDefault();
    e.currentTarget.reset();
    show('Newsletter','<p>This is a demo. Your email address was not saved or subscribed.</p>' + button('close','Close'));
  };
})();
